// Runs the server hands out and checks. The game never waits long for it: with no connection there's
// still a run to play, only not one that counts.

import { resolve } from '$app/paths';
import { RULES, type Run } from './game/rules.ts';
import { nightAt } from './game/nights.ts';

export interface Ranked {
	night: number;
	seed: number;
	rules: number;
	ticket: string;
	/** Who is signed in. */
	player: string | null;
}

/** A run waiting to be played gets old: the server gives it only so long. */
const FRESH = 60 * 60 * 1000;
const PATIENCE = 1000;

let next: { asked: number; run: Promise<Ranked | null> } | null = null;

async function send<Answer>(
	what: '/api/runs' | '/api/results',
	body?: unknown
): Promise<Answer | null> {
	try {
		const answer = await fetch(resolve(what), {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body ?? {}),
			signal: AbortSignal.timeout(10_000)
		});
		if (answer.ok) return await answer.json();
		// Asked too often, or the server's own trouble: worth another try. Anything else isn't.
		if (answer.status !== 429 && answer.status < 500) return null;
	} catch {
		// No connection.
	}
	throw new Error('Not answered');
}

async function ask() {
	try {
		const run = await send<Ranked>('/api/runs');
		// This page may be older than the server's rules. Its runs can't count until it's reloaded.
		return run?.rules === RULES ? run : null;
	} catch {
		return null;
	}
}

/** Asks for the next run ahead of time, so "play" can start at once. */
export function prepare() {
	const now = Date.now();
	if (next && now - next.asked < FRESH) return;
	const asked = { asked: now, run: ask() };
	next = asked;
	// After a failure the next one to ask starts over.
	void asked.run.then((run) => !run && next === asked && (next = null));
}

/** The run to play now, or null when there's none in time. */
export async function take(): Promise<Ranked | null> {
	const late = new Promise<null>((give) => setTimeout(give, PATIENCE, null));
	if (next && Date.now() - next.asked >= FRESH) next = null;
	prepare();
	let run = await Promise.race([next!.run, late]);
	// It was asked for last night. The new one is right even if this browser's clock isn't.
	if (run && run.night !== nightAt(Date.now())) {
		next = null;
		prepare();
		run = await Promise.race([next!.run, late]);
	}
	if (run) next = null;
	return run;
}

/** Has the server check a finished run. Answers with the key for the bot check, or null. */
export async function finish({ ticket }: Ranked, { pace, log }: Run) {
	for (const wait of [0, 1500, 5000]) {
		await new Promise((go) => setTimeout(go, wait));
		try {
			return await send<{ sitekey: string }>('/api/results', { ticket, pace, log });
		} catch {
			// Tried again after a while.
		}
	}
	return null;
}
