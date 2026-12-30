// Where a match lives: one of Cloudflare's Durable Objects for each invitation, with both friends'
// sockets. The referee decides everything; this only passes messages on and keeps its notes.

import { DurableObject } from 'cloudflare:workers';
import type { Closed, Heard, Said } from '../match.ts';
import { isPace } from './check.ts';
import { Referee, type Kept } from './referee.ts';

/** The largest message, in characters. A whole match sent again after a move is about 40,000. */
const LARGEST = 512 * 1024;
/** Notes are kept this often. Whoever plays sends the rest again if the match is moved. */
const KEEPS = 5_000;

interface Attached {
	seat: 0 | 1 | null;
	name: string | null;
}

export class Match extends DurableObject {
	#referee: Referee | null = null;
	#kept = 0;

	constructor(context: DurableObjectState, environment: Env) {
		super(context, environment);
		void context.blockConcurrencyWhile(async () => {
			const kept = await context.storage.get<Kept>('match');
			if (kept) this.#referee = new Referee(this.#tell, Date.now(), kept);
		});
	}

	#sockets = (seat: 0 | 1) =>
		this.ctx
			.getWebSockets()
			.filter((socket) => (socket.deserializeAttachment() as Attached).seat === seat);
	#tell = (seat: 0 | 1, heard: Heard) => {
		for (const socket of this.#sockets(seat)) this.#send(socket, heard);
	};
	#send(socket: WebSocket, heard: Heard) {
		try {
			socket.send(JSON.stringify(heard));
		} catch {
			// It closed a moment ago, and `webSocketClose` is about to say so.
		}
	}

	/** Only our own route can reach this, and it has already asked who it is. */
	async fetch(request: Request) {
		const { 0: theirs, 1: ours } = new WebSocketPair();
		this.ctx.acceptWebSocket(ours);
		const name = decodeURIComponent(request.headers.get('X-Name') ?? '') || null;
		ours.serializeAttachment({ seat: null, name } satisfies Attached);
		return new Response(null, { status: 101, webSocket: theirs });
	}

	async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer) {
		const now = Date.now();
		let said: Said;
		try {
			if (typeof message !== 'string' || message.length > LARGEST) throw new Error('Too long');
			said = JSON.parse(message);
		} catch {
			return socket.close(1008, 'That could not be read.');
		}
		const attached = socket.deserializeAttachment() as Attached;
		if (attached.seat === null) {
			if (said?.say !== 'hello') return socket.close(1008, 'Say hello first.');
			return this.#hello(socket, attached, said, now);
		}
		if (!this.#referee) return this.#refuse(socket, 'gone');
		const before = this.#milestone();
		this.#referee.hear(attached.seat, said, now);
		// Letters can be sent again, so they're kept now and then. Anything else is kept at once.
		if (before !== this.#milestone() || now - this.#kept > KEEPS) await this.#keep(now);
	}
	#milestone() {
		const { round, begins, verdict } = this.#referee!.kept;
		return `${round} ${begins} ${!!verdict}`;
	}

	async #hello(
		socket: WebSocket,
		{ name }: Attached,
		said: Extract<Said, { say: 'hello' }>,
		now: number
	) {
		const { key, pace, opens } = said;
		if (typeof key !== 'string' || key.length < 16 || key.length > 64)
			return socket.close(1008, 'That could not be read.');
		if (!isPace(pace)) return socket.close(1008, 'That could not be read.');
		if (!this.#referee && !opens) return this.#refuse(socket, 'gone');
		this.#referee ??= new Referee(this.#tell, now);
		// The seat is told everything on the way in, so its socket has to be known by then.
		const { seats } = this.#referee.kept;
		const known = seats.findIndex((seat) => seat.key === key);
		if (known >= 0) for (const old of this.#sockets(known as 0 | 1)) this.#forget(old);
		for (const guess of [0, 1] as const) {
			if (known >= 0 ? guess !== known : this.#sockets(guess).length) continue;
			socket.serializeAttachment({ seat: guess, name } satisfies Attached);
			break;
		}
		const seat = this.#referee.hello(said, name, now);
		if (typeof seat === 'string') return this.#refuse(socket, seat);
		await this.#keep(now);
	}
	/** A page that was opened again leaves its old socket behind. */
	#forget(socket: WebSocket) {
		socket.serializeAttachment({ seat: null, name: null } satisfies Attached);
		socket.close(1000, 'Opened again.');
	}
	#refuse(socket: WebSocket, because: Closed) {
		socket.serializeAttachment({ seat: null, name: null } satisfies Attached);
		this.#send(socket, { hear: 'closed', because });
		socket.close(1000, because);
	}

	async webSocketClose(socket: WebSocket) {
		const { seat } = socket.deserializeAttachment() as Attached;
		if (seat === null || !this.#referee) return;
		const others = this.#sockets(seat).filter((other) => other !== socket);
		if (!others.length) this.#referee.away(seat, Date.now());
		await this.#keep(Date.now());
	}
	webSocketError = (socket: WebSocket) => this.webSocketClose(socket);

	async alarm() {
		const now = Date.now();
		if (!this.#referee) return;
		this.#referee.look(now);
		if (!this.#referee.done(now)) return this.#keep(now);
		for (const socket of this.ctx.getWebSockets()) this.#refuse(socket, 'gone');
		this.#referee = null;
		await this.ctx.storage.deleteAll();
	}

	async #keep(now: number) {
		if (!this.#referee) return;
		this.#kept = now;
		await this.ctx.storage.put('match', this.#referee.kept);
		await this.ctx.storage.setAlarm(this.#referee.next(now));
	}
}
