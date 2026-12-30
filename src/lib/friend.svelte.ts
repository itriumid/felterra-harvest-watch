// The line to a friend in a live match. It keeps the socket open, opens it again when it breaks, and
// knows what the server's clock says. What the news means for the stage is up to the session.

import { resolve } from '$app/paths';
import { NOBODY } from './game/stage.ts';
import { WORDS } from './game/words.ts';
import { RULES, TICKS, type Entry, type Pace, type Run } from './game/rules.ts';
import {
	isInvitation,
	QUIET,
	type Closed,
	type Heard,
	type Rival,
	type Said,
	type Verdict
} from './match.ts';

type Seat = Extract<Heard, { hear: 'seat' }>;
/** What this tab remembers of its match, and what was played of it when the page closed. */
interface Remembered {
	words: string;
	key: string;
	opens: boolean;
	played?: { round: number; log: Entry[]; tick: number };
}
/** What the session does with the news. */
export interface Listens {
	seated: (seat: Seat) => void;
	begins: () => void;
	decided: () => void;
	/** Once a second, also while the page is hidden and draws nothing. */
	beat: () => void;
}

/** Pings before the match may begin, how far apart, and how far apart after that. */
const [FIRST, APART, BEAT] = [5, 120, 1000];
/** Letters wait this long for company, and silence is never longer than a beat. */
const GATHERS = 200;
/** Waits before each new try, in milliseconds. */
const TRIES = [300, 1000, 2000, 4000];
const KEY = 'harvest-watch:seat';

class Friend {
	/** The words of the invitation, or an empty text when there's no match. */
	words = $state('');
	rival = $state.raw<Rival | null>(null);
	verdict = $state.raw<Verdict | null>(null);
	/** Why there's no match, if the server said so. */
	closed = $state<Closed | null>(null);
	/** The words of a friend's link that was opened, until it's answered with a press. */
	asked = $state('');
	/** The line is open right now. */
	open = $state(false);
	/** It was open before, so it's worth telling when it isn't. */
	met = $state(false);
	begins = $state<number | null>(null);
	again = $state(false);
	seat: 0 | 1 = 0;
	/** Guests sent this way since the beginning. */
	sent = 0;

	#listens: Listens | null = null;
	#pace: Pace = 'keyboard';
	#opens = false;
	#key = '';
	#socket: WebSocket | null = null;
	#tries = 0;
	#timer = 0;
	#beats = 0;
	#heard = 0;
	/** The quickest round trip so far, and how far the server's clock is ahead by it. */
	#clock = { trip: Infinity, ahead: 0 };
	#pongs = 0;
	/** How many letters have gone out, and when the last of them did. */
	#told = 0;
	#toldAt = 0;
	#round = 0;
	/** Played before a reload. The server may not have heard all of it. */
	#played: Remembered['played'];

	/** Makes three words nobody will guess. */
	static invitation() {
		const all = [...WORDS.crow, ...WORDS.monkey];
		const draw = () => all[crypto.getRandomValues(new Uint32Array(1))[0] % all.length];
		return `${draw()}-${draw()}-${draw()}`;
	}
	get link() {
		return `${location.origin}${resolve('/')}?with=${this.words}`;
	}

	/** Opens a match, or joins the one a link leads to. */
	call(words: string | null, pace: Pace, listens: Listens) {
		this.hangUp();
		const known = this.#remembered();
		// Whoever made the invitation can open it again after a reload, even if the server has to start over.
		this.#opens = !words || (known?.words === words && known.opens);
		this.words = words ?? Friend.invitation();
		if (!isInvitation(this.words)) {
			this.closed = 'gone';
			return;
		}
		this.#key = known?.words === this.words ? known.key : crypto.randomUUID();
		this.#listens = listens;
		this.#pace = pace;
		this.#played = known?.words === this.words ? known.played : undefined;
		this.#remember(this.#played);
		this.#beats = window.setInterval(() => this.#beat(), BEAT);
		this.#connect();
	}
	/** Is this tab already part of that match? Then a reload goes straight on with it. */
	knows = (words: string) => this.#remembered()?.words === words;
	#remember(played: Remembered['played']) {
		try {
			// Only this tab's. A friend may well try it from the same browser.
			const seat: Remembered = { words: this.words, key: this.#key, opens: this.#opens, played };
			sessionStorage.setItem(KEY, JSON.stringify(seat));
		} catch {
			// Then a reload can't go on with it.
		}
	}
	/** The page may be closing, and the server may not have heard everything yet. */
	keep({ log, tick }: Run) {
		this.#remember({ round: this.#round, log, tick });
	}
	/** Goes on from what was played before a reload, if that's more than the server knows. */
	#restored(seat: Seat): Seat {
		const played = this.#played;
		this.#played = undefined;
		if (played?.round !== seat.round || played.log.length <= seat.log.length) return seat;
		const same = JSON.stringify(played.log.slice(0, seat.log.length)) === JSON.stringify(seat.log);
		return same ? { ...seat, log: played.log, tick: played.tick } : seat;
	}
	#remembered(): Remembered | null {
		try {
			return JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
		} catch {
			return null;
		}
	}

	#connect() {
		clearTimeout(this.#timer);
		this.#drop();
		const way = resolve('/api/match/[words]', { words: this.words });
		const address = location.origin.replace('http', 'ws') + way;
		const socket = (this.#socket = new WebSocket(address));
		this.#heard = performance.now();
		socket.onopen = () => {
			this.#pongs = 0;
			this.#say({
				say: 'hello',
				key: this.#key,
				rules: RULES,
				pace: this.#pace,
				opens: this.#opens
			});
			for (let ping = 0; ping < FIRST; ping++) setTimeout(() => this.#ping(), ping * APART);
		};
		socket.onmessage = ({ data }) => {
			if (this.#socket === socket) this.#hear(JSON.parse(data));
		};
		socket.onclose = () => {
			if (this.#socket !== socket) return;
			this.#drop();
			const wait = TRIES[Math.min(this.#tries++, TRIES.length - 1)];
			this.#timer = window.setTimeout(() => this.#connect(), wait);
		};
	}
	#drop() {
		const socket = this.#socket;
		this.#socket = null;
		this.open = false;
		socket?.close();
	}
	#say(said: Said) {
		if (this.#socket?.readyState === WebSocket.OPEN) this.#socket.send(JSON.stringify(said));
	}
	#ping() {
		this.#say({ say: 'ping', at: performance.now() });
	}
	#beat() {
		this.#ping();
		this.check();
		this.#listens?.beat();
	}
	/** A phone that was locked, or changed networks, finds its socket dead without having been told. */
	check() {
		if (!this.words || this.closed) return;
		if (this.#socket && performance.now() - this.#heard > QUIET) this.#connect();
	}
	/** The page is back in front, or the network is: there's no reason to wait for the next try. */
	hurry() {
		if (this.words && !this.closed && !this.#socket) this.#connect();
		else this.check();
	}

	#hear(heard: Heard) {
		this.#heard = performance.now();
		if (heard.hear === 'pong') {
			const trip = performance.now() - heard.at;
			if (trip < this.#clock.trip) this.#clock = { trip, ahead: heard.now - (heard.at + trip / 2) };
			if (++this.#pongs === FIRST) this.#say({ say: 'ready', delay: this.#clock.trip });
		} else if (heard.hear === 'seat') {
			this.#tries = 0;
			this.open = this.met = true;
			this.seat = heard.seat;
			this.begins = heard.begins;
			this.verdict = null;
			this.again = false;
			this.sent = 0;
			this.#told = heard.log.length;
			this.#round = heard.round;
			this.#listens?.seated(this.#restored(heard));
		} else if (heard.hear === 'begins') {
			this.begins = heard.begins;
			this.#listens?.begins();
		} else if (heard.hear === 'rival') this.rival = heard.rival;
		else if (heard.hear === 'guests') this.sent = heard.sent;
		else if (heard.hear === 'have') this.#told = heard.log;
		else if (heard.hear === 'verdict') {
			this.verdict = heard.verdict;
			this.#listens?.decided();
		} else if (heard.hear === 'closed') {
			this.#end();
			this.closed = heard.because;
		}
	}

	/** Which tick it is on the server's clock. Below zero while everyone gets ready. */
	tick() {
		if (this.begins === null) return -Infinity;
		const now = performance.now() + this.#clock.ahead;
		return Math.floor(((now - this.begins) * TICKS) / 1000);
	}

	/** Sends the letters the server doesn't have yet. Without any it still hears how far this side is. */
	tell({ log, tick }: Run) {
		const now = performance.now();
		if (!this.open || this.verdict) return;
		if (now - this.#toldAt < (log.length > this.#told ? GATHERS : BEAT)) return;
		this.#say({ say: 'told', from: this.#told, tick, log: log.slice(this.#told) });
		this.#told = log.length;
		this.#toldAt = now;
	}

	another() {
		this.again = true;
		this.#say({ say: 'again' });
	}

	#end() {
		clearTimeout(this.#timer);
		clearInterval(this.#beats);
		this.#drop();
	}
	/** Ends it for this side. The friend is told at once. */
	leave() {
		this.#say({ say: 'leave' });
		this.hangUp();
	}
	hangUp() {
		this.#end();
		this.words = this.asked = '';
		this.rival = this.verdict = this.closed = this.begins = null;
		this.met = this.again = false;
		this.sent = this.#told = this.#tries = 0;
		this.#clock = { trip: Infinity, ahead: 0 };
	}

	/** What to call them. */
	get name() {
		return this.rival?.name ?? NOBODY;
	}
}

export const friend = new Friend();
