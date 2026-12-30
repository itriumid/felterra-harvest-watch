// The board: who is signed in, tonight's best, and where the run that just ended stands. All of it is
// extra. When any of it fails, the game goes on without it.

import { resolve } from '$app/paths';
import type { Pace, Run } from './game/rules.ts';
import { finish, type Ranked } from './online.ts';
import { read, write } from './store.ts';
import { outdated, Told, tell } from './told.ts';
import { prove } from './turnstile.ts';

export interface Row {
	place: number;
	name: string;
	score: number;
	longest: number;
	you: boolean;
}
export type Standing =
	| { is: 'checking' | 'unchecked' | 'outdated' | 'checked' | 'saving' | 'held' }
	| { is: 'shown'; place: number; best: number; name: string }
	| { is: 'failed'; problem: string };

/** Tonight's board starts empty every night. The other one never does. */
export type Span = 'tonight' | 'ever';

type Address =
	| `/api/${'join' | 'enter' | 'recover'}${'' | '/finish'}`
	| '/api/words'
	| '/api/leave'
	| '/api/name'
	| `/api/board${'' | `?pace=${Pace}&span=${Span}&endless=${boolean}`}`;

/** The server's no, in words for the player. */
class Refused extends Told {
	constructor(
		readonly status: number,
		message = 'Something went wrong. Please try again.'
	) {
		super(message);
	}
}

async function ask<Answer>(address: Address, body?: unknown): Promise<Answer> {
	let answer: Response;
	try {
		answer = await fetch(resolve(address), {
			...(body !== undefined && {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			}),
			headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
			signal: AbortSignal.timeout(20_000)
		});
	} catch {
		throw new Told("The server can't be reached. Check your connection and try again.");
	}
	if (answer.status === 204) return undefined as Answer;
	const said = (await answer.json().catch(() => null)) as Answer & { message?: string };
	if (!answer.ok || !said) throw new Refused(answer.status, said?.message);
	return said;
}

/** Who signed in, and their recovery words if new ones were made. */
interface Signed {
	name: string;
	words?: string;
}

class Board {
	player = $state<string | null>(null);
	pace = $state<Pace>('keyboard');
	span = $state<Span>('tonight');
	endless = $state(false);
	/** The board's rows, or null while they're on their way. */
	rows = $state.raw<Row[] | null>(null);
	/** What went wrong on the board or while signing in, in words for the player. */
	problem = $state('');
	busy = $state(false);
	/** New recovery words are being made. Whoever left now would never see them, and the ones before are gone. */
	making = $state(false);
	/** The recovery words that were just made. They're only here until the leaf is put away. */
	words = $state('');
	standing = $state.raw<Standing>({ is: 'checking' });

	/** The run that just ended, once it's checked. */
	#last: Ranked | null = null;
	/** The bot check for a new player, begun before it's needed. */
	#proof: { token: Promise<string | null>; ends: number } | null = null;
	/** Stops the bot check when the player leaves the name. */
	#until: AbortSignal | undefined;
	#asked = 0;
	/** Looks at the open board are numbered, so a slow one can't replace what a later one brought. */
	#turn = 0;
	#newest = 0;
	/** Goes up whenever someone signs in or out, so an answer from before can be told apart. */
	#who = 0;

	/** Asks who is signed in now, for a run that was handed out some time ago. */
	meet() {
		if (this.#who) return;
		const who = this.#who;
		this.#met = this.#fetch().then(
			({ player }) => void (who === this.#who && this.#is(player)),
			() => {} // then nobody is, until they say so
		);
	}
	#met: Promise<void> = Promise.resolve();

	#is(player: string | null) {
		this.player = player;
		this.#who++;
	}

	async read({ pace = this.pace, span = this.span, endless = this.endless } = {}) {
		const asked = ++this.#asked;
		this.pace = pace;
		this.span = span;
		this.endless = endless;
		this.rows = null;
		this.problem = '';
		try {
			const board = await this.#fetch();
			if (asked !== this.#asked) return;
			this.#is(board.player);
			this.rows = board.rows;
		} catch (problem) {
			if (asked === this.#asked) this.problem = tell(problem);
		}
	}

	/** New scores appear by themselves. */
	live = $state(read('live') !== false);
	/** How the refresh the player asked for is going. */
	fresh = $state<'' | 'Refreshing' | 'Up to date' | "Couldn't refresh">('');

	setLive(on: boolean) {
		this.live = on;
		write('live', on);
		if (on) void this.#refresh();
	}

	/** Reads the open board again now, and says how that went. */
	async refresh() {
		if (this.fresh) return;
		this.fresh = 'Refreshing';
		this.fresh = (await this.#refresh()) ? 'Up to date' : "Couldn't refresh";
		setTimeout(() => (this.fresh = ''), 3000); // also keeps anyone from asking too often
	}

	/** Keeps the board that's open up to date. Returns what stops it. */
	watch() {
		const look = () => document.hidden || void this.#refresh();
		const timer = setInterval(look, 30_000);
		document.addEventListener('visibilitychange', look);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', look);
		};
	}

	/** Reads the same board again behind the rows. If that fails, the old rows stay. True when it worked. */
	async #refresh() {
		if (!this.rows || this.busy) return false;
		const [asked, who, turn] = [this.#asked, this.#who, ++this.#turn];
		const board = await this.#fetch().catch(() => null);
		if (!board) return false;
		if (turn < this.#newest) return true; // a later look has already answered
		// The player has moved on to another board, or signed in or out, and that read its own.
		if (asked !== this.#asked || who !== this.#who) return true;
		this.#newest = turn;
		if (board.player !== this.player) this.#is(board.player);
		this.rows = board.rows;
		return true;
	}

	#fetch = () =>
		ask<{ player: string | null; rows: Row[] }>(
			`/api/board?pace=${this.pace}&span=${this.span}&endless=${this.endless}`
		);

	/** Settles once every run that ended here is checked and saved, or can't be. */
	sent: Promise<unknown> = Promise.resolve();
	#send(work: Promise<void>) {
		// An earlier run may still be waiting for its bot check when the next one ends.
		this.sent = Promise.allSettled([this.sent, work]);
		return work;
	}

	/** Has the run that just ended checked, and shown if its player is signed in. */
	stand = (ranked: Ranked | null, run: Run) => this.#send(this.#stand(ranked, run));
	save = () => this.#send(this.#save());

	async #stand(ranked: Ranked | null, run: Run) {
		this.#last = null;
		this.standing = { is: ranked ? 'checking' : 'unchecked' };
		if (!ranked) {
			const mine = this.standing;
			if ((await outdated()) && this.standing === mine) this.standing = { is: 'outdated' };
			return;
		}
		// The run may have been handed out before its player signed in or out here.
		if (!this.#who) this.player = ranked.player;
		const mine = this.standing;
		const checked = await finish(ranked, run);
		await this.#met;
		if (this.standing !== mine) return; // another run has ended since
		if (!checked) {
			const old = await outdated();
			if (this.standing === mine) this.standing = { is: old ? 'outdated' : 'unchecked' };
			return;
		}
		this.#last = ranked;
		this.standing = { is: 'checked' };
		if (this.player) await this.#save();
	}

	async #save() {
		const last = this.#last;
		if (!last || this.standing.is === 'saving') return;
		const mine: Standing = (this.standing = { is: 'saving' });
		const who = this.#who;
		let next: Standing;
		try {
			const token = await prove('save');
			const saved = await ask<{ held: true } | { place: number; best: number; name: string }>(
				'/api/board',
				{
					ticket: last.ticket,
					token
				}
			);
			if ('held' in saved) next = { is: 'held' };
			else {
				if (who === this.#who) this.player = saved.name;
				next = { is: 'shown', ...saved };
			}
		} catch (problem) {
			next = { is: 'failed', problem: tell(problem) };
			if (problem instanceof Refused && problem.status === 401) {
				// Signed out in the meantime, maybe in another tab. The run is still there to save.
				if (who === this.#who) this.#is(null);
				next = { is: 'checked' };
			}
		}
		if (this.standing === mine) this.standing = next;
	}

	/**
	 * Begins the bot check while the name is still being typed. Safari wants a passkey made soon after
	 * the tap that asks for it. Returns what stops the check again.
	 */
	expect() {
		const leaving = new AbortController();
		this.#until = leaving.signal;
		this.#prove();
		return () => {
			leaving.abort();
			this.#proof = null;
		};
	}

	#prove() {
		// A failure is nobody's concern until the name is sent. Then it's tried again, and told.
		const token = prove('join', this.#until).catch(() => null);
		this.#proof = { token, ends: Date.now() + 4 * 60_000 };
	}

	/** An answer to the bot check. Each works once. */
	async #proven() {
		const proof = this.#proof;
		this.#proof = null;
		const token = proof && Date.now() < proof.ends ? await proof.token : null;
		return token ?? prove('join');
	}

	/** Makes a passkey for a new name. True when it worked. */
	join = (name: string) => this.#make('/api/join', { name });
	/** Makes a new passkey for whoever has these recovery words. True when it worked. */
	recover = (words: string) => this.#make('/api/recover', { words });

	async #make(address: '/api/join' | '/api/recover', whose: { name: string } | { words: string }) {
		const joined = await this.#sign(async () => {
			const { startRegistration } = await import('@simplewebauthn/browser');
			const optionsJSON = await ask<Parameters<typeof startRegistration>[0]['optionsJSON']>(
				address,
				{ ...whose, token: await this.#proven() }
			);
			const passkey = await startRegistration({ optionsJSON });
			this.making = true;
			return ask<Signed>(`${address}/finish`, passkey);
		});
		// Ready for the next try, unless the player has left.
		if (!joined && !this.#until?.aborted) this.#prove();
		return joined;
	}

	/** Signs in with a passkey made before. True when it worked. */
	enter = () => this.#sign(() => this.#show('/api/enter/finish'));
	/** Has new recovery words made, for whoever shows their passkey once more. True when it worked. */
	renew = () => this.#sign(() => this.#show('/api/words'));

	/** Shows a passkey to this address. */
	async #show(address: '/api/enter/finish' | '/api/words') {
		const { startAuthentication } = await import('@simplewebauthn/browser');
		const optionsJSON = await ask<Parameters<typeof startAuthentication>[0]['optionsJSON']>(
			'/api/enter',
			{}
		);
		const shown = await startAuthentication({ optionsJSON });
		this.making = address === '/api/words';
		return ask<Signed>(address, shown);
	}

	/** Changes the name of whoever is signed in. True when it worked. */
	rename = (name: string) => this.#sign(() => ask('/api/name', { name }));

	async #sign(how: () => Promise<Signed>) {
		if (this.busy) return false;
		this.busy = true;
		this.problem = '';
		try {
			const { name, words = '' } = await how();
			this.#is(name);
			this.words = words;
			return true;
		} catch (problem) {
			// The browser says the same whether it was closed, timed out, or there's no passkey.
			this.problem =
				(problem as Error).name === 'NotAllowedError'
					? 'No passkey was used. You can try again.'
					: tell(problem);
			return false;
		} finally {
			this.busy = this.making = false;
		}
	}

	async leave() {
		try {
			await ask('/api/leave', {});
			this.#is(null);
			await this.read();
		} catch (problem) {
			this.problem = tell(problem);
		}
	}
}

export const board = new Board();
