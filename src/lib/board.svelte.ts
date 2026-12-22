// The board: who is signed in, tonight's best, and where the run that just ended stands. All of it is
// extra. When any of it fails, the game goes on without it.

import { resolve } from '$app/paths';
import type { Pace, Run } from './game/rules.ts';
import { finish, type Ranked } from './online.ts';
import { prove } from './turnstile.ts';

export interface Row {
	place: number;
	name: string;
	score: number;
	longest: number;
	you: boolean;
}
export type Standing =
	| { is: 'checking' | 'unchecked' | 'checked' | 'saving' | 'held' }
	| { is: 'shown'; place: number; best: number }
	| { is: 'failed'; problem: string };

type Address =
	| `/api/${'join' | 'enter'}${'' | '/finish'}`
	| '/api/leave'
	| '/api/name'
	| `/api/board${'' | `?pace=${Pace}`}`;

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
		throw new Error("The server can't be reached. Check your connection and try again.");
	}
	if (answer.status === 204) return undefined as Answer;
	const said = (await answer.json().catch(() => null)) as Answer & { message?: string };
	if (!answer.ok || !said)
		throw new Error(said?.message ?? 'Something went wrong. Please try again.');
	return said;
}

class Board {
	player = $state<string | null>(null);
	pace = $state<Pace>('keyboard');
	/** Tonight's rows, or null while they're on their way. */
	rows = $state.raw<Row[] | null>(null);
	night = $state(0);
	/** What went wrong on the board or while signing in, in words for the player. */
	problem = $state('');
	busy = $state(false);
	standing = $state.raw<Standing>({ is: 'checking' });

	/** The run that just ended, once it's checked. */
	#last: Ranked | null = null;
	/** The bot check for a new player, begun before it's needed. */
	#proof: { token: Promise<string | null>; ends: number } | null = null;
	/** Stops the bot check when the player leaves the name. */
	#until: AbortSignal | undefined;
	#asked = 0;

	async read(pace: Pace) {
		const asked = ++this.#asked;
		this.pace = pace;
		this.rows = null;
		this.problem = '';
		try {
			const board = await ask<{ night: number; player: string | null; rows: Row[] }>(
				`/api/board?pace=${pace}`
			);
			if (asked === this.#asked) Object.assign(this, board);
		} catch (problem) {
			if (asked === this.#asked) this.problem = (problem as Error).message;
		}
	}

	/** Has the run that just ended checked, and shown if its player is signed in. */
	async stand(ranked: Ranked | null, run: Run) {
		this.#last = null;
		this.standing = { is: ranked ? 'checking' : 'unchecked' };
		if (!ranked) return;
		this.player = ranked.player ?? this.player;
		const mine = this.standing;
		const checked = await finish(ranked, run);
		if (this.standing !== mine) return; // another run has ended since
		if (!checked) return void (this.standing = { is: 'unchecked' });
		this.#last = ranked;
		this.standing = { is: 'checked' };
		if (this.player) await this.save();
	}

	async save() {
		const last = this.#last;
		if (!last || this.standing.is === 'saving') return;
		const mine: Standing = (this.standing = { is: 'saving' });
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
				const { name, ...place } = saved;
				this.player = name;
				next = { is: 'shown', ...place };
			}
		} catch (problem) {
			next = { is: 'failed', problem: (problem as Error).message };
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
	async join(name: string) {
		const joined = await this.#sign(async () => {
			const { startRegistration } = await import('@simplewebauthn/browser');
			const optionsJSON = await ask<Parameters<typeof startRegistration>[0]['optionsJSON']>(
				'/api/join',
				{ name, token: await this.#proven() }
			);
			return ask('/api/join/finish', await startRegistration({ optionsJSON }));
		});
		// Ready for the next try, unless the player has left.
		if (!joined && !this.#until?.aborted) this.#prove();
		return joined;
	}

	/** Signs in with a passkey made before. True when it worked. */
	enter = () =>
		this.#sign(async () => {
			const { startAuthentication } = await import('@simplewebauthn/browser');
			const optionsJSON = await ask<Parameters<typeof startAuthentication>[0]['optionsJSON']>(
				'/api/enter',
				{}
			);
			return ask('/api/enter/finish', await startAuthentication({ optionsJSON }));
		});

	/** Changes the name of whoever is signed in. True when it worked. */
	rename = (name: string) => this.#sign(() => ask('/api/name', { name }));

	async #sign(how: () => Promise<{ name: string }>) {
		if (this.busy) return false;
		this.busy = true;
		this.problem = '';
		try {
			this.player = (await how()).name;
			return true;
		} catch (problem) {
			const { name, message } = problem as Error;
			if (name !== 'Error') console.warn(problem);
			// The browser says the same whether it was closed, timed out, or there's no passkey.
			this.problem =
				name === 'NotAllowedError'
					? 'No passkey was used. You can try again.'
					: name === 'Error'
						? message
						: "This browser couldn't use a passkey.";
			return false;
		} finally {
			this.busy = false;
		}
	}

	async leave() {
		try {
			await ask('/api/leave', {});
			this.player = null;
			await this.read(this.pace);
		} catch (problem) {
			this.problem = (problem as Error).message;
		}
	}
}

export const board = new Board();
