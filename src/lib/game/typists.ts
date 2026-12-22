// Stand-in players, to see how a night treats different speeds and habits.
import {
	newRun,
	step,
	type,
	choose,
	offered,
	links,
	target,
	TICKS,
	FAR,
	type Guest,
	type Pace,
	type Run
} from './rules.ts';
import { seeded, type Night } from './nights.ts';

export type Habit = 'nearest' | 'chainer';
export interface Player {
	/** Words a minute. */
	speed: number;
	habit: Habit;
	typos?: number;
	/** How much the time between letters wanders, as a share of it. People wander about 0.7. */
	loose?: number;
	seed?: number;
}

const near = (guests: Guest[]) =>
	guests.reduce<Guest | null>((best, one) => (!best || one.at < best.at ? one : best), null);

/** Which guest to answer next. "nearest" ignores chains; "chainer" follows them until someone gets close. */
const HABITS: Record<Habit, (run: Run, danger: number) => Guest | null> = {
	nearest: (run) => near(run.guests),
	chainer: (run, danger) => {
		const close = near(run.guests.filter((one) => one.at < danger));
		if (close) return close;
		const linked = run.guests.filter((one) => links(run, one));
		if (!linked.length) return near(run.guests);
		// Among words that carry on, prefer one whose last letter starts another word in sight.
		const leads = (one: Guest) =>
			run.guests.some((other) => other !== one && other.word[0] === one.word.at(-1));
		return near(linked.filter(leads)) ?? near(linked);
	}
};

/** A player at the keys: call the result once a tick. */
export function makeTypist({ speed, habit, typos = 0.04, loose = 0.2, seed = 1 }: Player) {
	const random = seeded(seed + 7777);
	const every = TICKS / ((speed * 5) / 60);
	let ready = 0;
	let aim: Guest | null = null;
	const seen = new Map<number, string>();
	return (run: Run) => {
		if (run.phase === 'charm') choose(run, offered(run)[Math.floor(random() * 3)]);
		if (run.tick < ready || run.phase !== 'playing') return;
		if (!run.typed) {
			aim = HABITS[habit](run, FAR * 0.28);
			if (!aim) return;
			// Finding the next word takes a moment, a little longer when thinking about chains.
			if (seen.get(aim.id) !== aim.word) {
				seen.set(aim.id, aim.word);
				ready = run.tick + (habit === 'chainer' ? 20 : 12);
				return;
			}
		}
		const word = (target(run) ?? aim)?.word;
		if (!word) return;
		type(run, random() < typos ? 'q' : word[run.typed.length]);
		ready = run.tick + every * (1 - loose + random() * 2 * loose);
	};
}

export function play(
	night: Night,
	{ pace = 'keyboard', endless = false, ...player }: Player & { pace?: Pace; endless?: boolean }
) {
	const run = newRun(night, pace, endless);
	const typist = makeTypist(player);
	while (run.phase !== 'over') {
		step(run);
		run.events.length = 0;
		typist(run);
	}
	return run;
}
