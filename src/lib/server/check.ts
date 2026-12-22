// Works out what a finished run was worth, from its ticket and its recording alone. Whatever the
// browser thinks its score is never comes into it.

import { makeNight, taleOf } from '../game/nights.ts';
import { replay, RULES, TICKS, type Entry, type Pace, type Run } from '../game/rules.ts';
import type { Ticket } from './tickets.ts';

/** A long, busy run is about 6 KB. */
export const LARGEST = 64 * 1024;
/** Long enough to pause for dinner. */
const LASTS = 12 * 60 * 60 * 1000;
/** Clocks and connections aren't exact. */
const SLACK = 1000;

export type Refusal =
	| 'the ticket is too old'
	| 'the rules have changed'
	| "the recording doesn't play"
	| 'the run was faster than time';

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

export function check(ticket: Ticket, pace: Pace, log: Entry[], now: number): Run | Refusal {
	if (ticket.rules !== RULES) return 'the rules have changed';
	if (now - ticket.began > LASTS) return 'the ticket is too old';
	const run = replay(makeNight(ticket.seed, taleOf(ticket.night)), pace, log);
	if (run?.phase !== 'over') return "the recording doesn't play";
	if ((run.tick / TICKS) * 1000 > now - ticket.began + SLACK) return 'the run was faster than time';
	return run;
}
