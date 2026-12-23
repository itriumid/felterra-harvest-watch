// Works out what a finished run was worth, from its ticket and its recording alone. Whatever the
// browser thinks its score is never comes into it.

import { makeNight, taleOf } from '../game/nights.ts';
import {
	replay,
	RULES,
	TICKS,
	wordsAMinute,
	type Entry,
	type Pace,
	type Run
} from '../game/rules.ts';
import type { Ticket } from './tickets.ts';

/** A run until dawn is about 10 KB. Half an hour of endless at full speed is about 130. */
export const LARGEST = 256 * 1024;
/** Long enough to pause for dinner. */
const LASTS = 12 * 60 * 60 * 1000;
/** Clocks and connections aren't exact. */
const SLACK = 1000;

export type Refusal =
	| 'the ticket is too old'
	| 'the rules have changed'
	| "the recording doesn't play"
	| 'the run was faster than time';

/** Faster than nearly anyone alive, over a whole run. */
const TOO_FAST = 200;
/** The spread of the time between letters, as a share of its average. People are never this even. */
const TOO_EVEN = 0.18;
const ENOUGH = 60;

/**
 * Whether a person should look at this run before it's shown. It's a reason to look, not a verdict:
 * fast people exist.
 */
export function strange(run: Run) {
	if (wordsAMinute(run) > TOO_FAST) return true;
	// The log of the replay, not the one that was sent: it leaves out whatever did nothing.
	const all = run.log
		.slice(1)
		.map(([tick], index) => tick - run.log[index][0])
		.sort((first, second) => first - second);
	// The pauses to find the next word are left out: the rhythm within words is what gives a script away.
	const middle = all[Math.floor(all.length / 2)];
	if (middle === 0) return true; // half the letters came at the very same moment as another
	const gaps = all.filter((gap) => gap < 2 * middle);
	if (gaps.length < ENOUGH) return false;
	const average = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
	const spread = Math.sqrt(gaps.reduce((sum, gap) => sum + (gap - average) ** 2, 0) / gaps.length);
	return spread < average * TOO_EVEN;
}

const isEntry = (entry: unknown): entry is Entry =>
	Array.isArray(entry) &&
	Number.isSafeInteger(entry[0]) &&
	entry[0] >= 0 &&
	(entry[1] === 'charm'
		? entry.length === 3 && typeof entry[2] === 'string'
		: entry.length === 2 && typeof entry[1] === 'string' && /^[a-z-]$/.test(entry[1]));

export const isPace = (pace: unknown): pace is Pace => pace === 'keyboard' || pace === 'touch';
export const isRecording = (log: unknown): log is Entry[] =>
	Array.isArray(log) && log.every(isEntry);

export function check(
	ticket: Ticket,
	{ pace, log, endless }: { pace: Pace; log: Entry[]; endless: boolean },
	now: number
): Run | Refusal {
	if (ticket.rules !== RULES) return 'the rules have changed';
	if (now - ticket.began > LASTS) return 'the ticket is too old';
	// The last letter alone can show it, before anything is played.
	const played = now - ticket.began + SLACK;
	if (((log.at(-1)?.[0] ?? 0) / TICKS) * 1000 > played) return 'the run was faster than time';
	const run = replay(makeNight(ticket.seed, taleOf(ticket.night)), pace, log, endless);
	if (run?.phase !== 'over') return "the recording doesn't play";
	if ((run.tick / TICKS) * 1000 > played) return 'the run was faster than time';
	return run;
}
