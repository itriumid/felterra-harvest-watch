// What two browsers and the server say to each other in a match. Both sides read this file, so they
// can't disagree about it.

import type { Entry, Pace, Run } from './game/rules.ts';

/** How long someone may be gone before the match goes on without them, in milliseconds. */
export const GRACE = 30_000;
/** Silence for this long counts as gone. */
export const QUIET = 5_000;
/** Between "you're both here" and the first guest. */
export const LEAD = 4_000;
/** A round trip slower than this is worth a warning, in milliseconds. */
export const SLOW = 400;

/** The words at the end of an invitation. */
export const isInvitation = (words: string) => /^[a-z]{2,12}(-[a-z]{2,12}){2}$/.test(words);

export type Said =
	/** `key` is a secret this browser keeps, so a page that's opened again gets its own seat back. */
	| { say: 'hello'; key: string; rules: number; pace: Pace; opens: boolean }
	| { say: 'ping'; at: number }
	| { say: 'ready'; delay: number }
	/** The letters since the server's `have`, and how far this side has got. */
	| { say: 'told'; from: number; tick: number; log: Entry[] }
	| { say: 'again' }
	| { say: 'leave' };

/** The other stage, as much of it as is shown. */
export interface Rival {
	/** Null when they have no name on the board. */
	name: string | null;
	pace: Pace;
	here: boolean;
	slow: boolean;
	score: number;
	links: number;
	sacks: number;
	/** How many sit in front of their stage. */
	listeners: number;
	/** They'd like another. */
	again: boolean;
}
export interface Verdict {
	/** Null when nobody won. */
	won: 0 | 1 | null;
	because: 'empty' | 'score' | 'left' | 'nobody' | 'rules';
	scores: [number, number];
	/** Guests each of them sent across. */
	sent: [number, number];
}
/** Why there's no seat. The last two say what the friend plays with. */
export type Closed = 'gone' | 'full' | 'rules' | Pace;
export type Heard =
	| {
			hear: 'seat';
			seat: 0 | 1;
			/** Which match on this link it is. */
			round: number;
			/** How this match is played. Keyboards play keyboards, and thumbs play thumbs. */
			pace: Pace;
			night: number;
			seed: number;
			/** When the first tick is, on the server's clock. */
			begins: number | null;
			/** Everything the server has of this side's letters. */
			log: Entry[];
			tick: number;
	  }
	| { hear: 'pong'; at: number; now: number }
	| { hear: 'begins'; begins: number }
	| { hear: 'rival'; rival: Rival | null }
	/** How many guests have been sent this way since the beginning. */
	| { hear: 'guests'; sent: number }
	/** How many letters the server has. Sent when some are missing. */
	| { hear: 'have'; log: number }
	| { hear: 'verdict'; verdict: Verdict }
	| { hear: 'closed'; because: Closed };

/** Who won, or undefined while it can still change. The first to run out of rice loses. */
export function verdictOf([first, second]: [Run, Run]):
	Pick<Verdict, 'won' | 'because'> | undefined {
	const empty = (run: Run) => run.phase === 'over' && !run.dawn;
	// Whoever is behind may still turn out to have been empty sooner.
	if (empty(first) && empty(second)) {
		if (first.tick === second.tick) return { won: null, because: 'empty' };
		return { won: first.tick < second.tick ? 1 : 0, because: 'empty' };
	}
	if (empty(first) && (second.phase === 'over' || second.tick >= first.tick))
		return { won: 1, because: 'empty' };
	if (empty(second) && (first.phase === 'over' || first.tick >= second.tick))
		return { won: 0, because: 'empty' };
	if (first.phase !== 'over' || second.phase !== 'over') return undefined;
	const by = first.score - second.score;
	return { won: by ? (by > 0 ? 0 : 1) : null, because: 'score' };
}
