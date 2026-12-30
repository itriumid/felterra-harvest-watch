// One match between two friends: who is here, what each of them typed, and who won. It plays both runs
// again from their letters, so nobody can send a score. It knows nothing of sockets or storage, and
// the time is handed in, so a test can run a whole match in a moment.

import { makeNight, nightAt, taleOf } from '../game/nights.ts';
import {
	newRun,
	rebuild,
	RULES,
	TICKS,
	type Entry,
	type Pace,
	type Run,
	playOn
} from '../game/rules.ts';
import {
	GRACE,
	LEAD,
	type Closed,
	QUIET,
	SLOW,
	verdictOf,
	type Heard,
	type Rival,
	type Said,
	type Verdict
} from '../match.ts';
import { isRecording } from './check.ts';

/** An invitation nobody answers, and a match that's over, are forgotten after these. */
const WAITS = 60 * 60 * 1000;
const LINGERS = 10 * 60 * 1000;
/** No match lasts this long. */
const LONGEST = 30 * 60 * 1000;
/** Clocks and connections aren't exact. */
const SLACK = 1000;
/** More letters than anyone types in a match. */
const MOST_ENTRIES = 20_000;

interface Seat {
	key: string;
	name: string | null;
	pace: Pace;
	here: boolean;
	/** When they were last heard, or left. */
	heard: number;
	/** Their connection has been measured. */
	delay: number | null;
	again: boolean;
	left: boolean;
	log: Entry[];
	tick: number;
}
/** What's kept, in case the server moves the match elsewhere midway. */
export interface Kept {
	rules: number;
	round: number;
	night: number;
	seed: number;
	/** When this round was set up. */
	made: number;
	begins: number | null;
	seats: Seat[];
	verdict: Verdict | null;
	/** When the verdict was reached. */
	ended: number;
}
type Seated = 0 | 1;
/** Who is told what. */
export type Tell = (seat: Seated, heard: Heard) => void;

const isEntries = (log: unknown): log is Entry[] =>
	Array.isArray(log) &&
	log.length <= MOST_ENTRIES &&
	isRecording(log.filter((entry) => !(Array.isArray(entry) && isGuest(entry)))) &&
	log.every((entry, index) => !index || entry[0] >= log[index - 1][0]);
const isGuest = (entry: unknown[]) =>
	entry.length === 2 &&
	entry[1] === 'guest' &&
	Number.isSafeInteger(entry[0]) &&
	Number(entry[0]) >= 0;

export class Referee {
	kept: Kept;
	#runs: Run[] = [];
	#tell: Tell;

	constructor(tell: Tell, now: number, kept?: Kept) {
		this.#tell = tell;
		this.kept = kept ?? { ...Referee.#round(now, 1), seats: [] };
		if (this.kept.rules !== RULES && !this.kept.verdict) this.#decide(null, 'rules', now);
		else this.kept.seats.forEach((_, seat) => this.#again(seat as Seated));
	}

	static #round(now: number, round: number): Omit<Kept, 'seats'> {
		return {
			rules: RULES,
			round,
			night: nightAt(now),
			seed: crypto.getRandomValues(new Uint32Array(1))[0],
			made: now,
			begins: null,
			verdict: null,
			ended: 0
		};
	}

	get #night() {
		return makeNight(this.kept.seed, taleOf(this.kept.night));
	}
	/** Plays what's kept of someone's run once more. */
	#again(seat: Seated) {
		const { pace, log, tick } = this.kept.seats[seat];
		const run = rebuild(this.#night, pace, log, { match: true, until: tick });
		this.#runs[seat] = run ?? newRun(this.#night, pace, false, true);
		if (!run) Object.assign(this.kept.seats[seat], { log: [], tick: 0 });
	}

	/** Which seat is theirs, or why there's none. */
	seatOf(said: Extract<Said, { say: 'hello' }>): Seated | Closed {
		const { seats } = this.kept;
		if (said.rules !== RULES || this.kept.rules !== RULES) return 'rules';
		let seat = seats.findIndex(({ key }) => key === said.key);
		if (seat >= 0) return seat as Seated;
		// Before the first guest, whoever has gone makes room.
		if (seats.length === 2 && this.kept.begins === null)
			seat = seats.findIndex(({ here }) => !here);
		if (seat < 0 && seats.length === 2) return 'full';
		if (seat < 0) seat = seats.length;
		const other = seats[1 - seat];
		return other && other.pace !== said.pace ? other.pace : (seat as Seated);
	}

	/** Someone came in, and is told everything. */
	hello(said: Extract<Said, { say: 'hello' }>, name: string | null, now: number): Seated | Closed {
		const { seats } = this.kept;
		const seat = this.seatOf(said);
		if (typeof seat === 'string') return seat;
		if (seats[seat]?.key !== said.key) {
			seats[seat] = {
				key: said.key,
				name,
				pace: said.pace,
				here: true,
				heard: now,
				delay: null,
				again: false,
				left: false,
				log: [],
				tick: 0
			};
			this.#again(seat);
		}
		const mine = seats[seat];
		// Until it begins, whoever left can still think better of it.
		if (this.kept.begins === null) mine.left = false;
		Object.assign(mine, { here: !mine.left, heard: now });
		if (this.kept.begins === null) mine.name = name; // they may have signed in since
		this.#seated(seat);
		this.#show();
		return seat;
	}

	#seated(seat: Seated) {
		const { round, night, seed, begins, seats, verdict } = this.kept;
		const { log, tick, pace } = seats[seat];
		this.#tell(seat, { hear: 'seat', seat, round, pace, night, seed, begins, log, tick });
		if (this.#runs[1 - seat]) this.#guests(seat);
		if (verdict) this.#tell(seat, { hear: 'verdict', verdict });
	}
	/** A total rather than each one, so none is lost or counted twice when a connection drops. */
	#guests(seat: Seated) {
		this.#tell(seat, { hear: 'guests', sent: this.#runs[1 - seat].match!.sent });
	}
	/** Shows each of them the other's stage. */
	#show(to: Seated[] = [0, 1]) {
		for (const seat of to) {
			if (!this.kept.seats[seat]) continue;
			const other = this.kept.seats[1 - seat];
			const run = this.#runs[1 - seat];
			const rival: Rival | null = other
				? {
						name: other.name,
						pace: other.pace,
						here: other.here,
						slow: (other.delay ?? 0) > SLOW,
						score: run.score,
						links: run.links,
						sacks: run.sacks,
						listeners: run.listeners.length,
						again: other.again
					}
				: null;
			this.#tell(seat, { hear: 'rival', rival });
		}
	}

	/** Something one of them said. */
	hear(seat: Seated, said: Said, now: number) {
		const mine = this.kept.seats[seat];
		if (!mine) return;
		const back = !mine.here && !mine.left;
		Object.assign(mine, { heard: now, here: !mine.left });
		if (back) this.#show([(1 - seat) as Seated]);
		if (said.say === 'ping') this.#tell(seat, { hear: 'pong', at: Number(said.at), now });
		else if (said.say === 'ready') {
			mine.delay = Math.max(0, Number(said.delay) || 0);
			this.#show();
			this.#begin(now);
		} else if (said.say === 'told') this.#told(seat, said, now);
		else if (said.say === 'again' && this.kept.verdict) {
			mine.again = true;
			this.#show();
			this.#rematch(now);
		} else if (said.say === 'leave') {
			mine.left = true;
			this.away(seat, now);
		}
		this.look(now);
	}

	#begin(now: number) {
		const { seats, begins, verdict } = this.kept;
		if (begins !== null || verdict || seats.length < 2) return;
		if (!seats.every(({ here, delay }) => here && delay !== null)) return;
		this.kept.begins = now + LEAD;
		for (const seat of [0, 1] as const)
			this.#tell(seat, { hear: 'begins', begins: this.kept.begins });
	}

	#rematch(now: number) {
		const { seats, round } = this.kept;
		if (seats.length < 2 || !seats.every(({ again, here }) => again && here)) return;
		Object.assign(this.kept, Referee.#round(now, round + 1));
		for (const seat of [0, 1] as const) {
			Object.assign(seats[seat], { again: false, log: [], tick: 0 });
			this.#again(seat);
		}
		for (const seat of [0, 1] as const) this.#seated(seat);
		this.#show();
		this.#begin(now);
	}

	/** Letters. Whatever doesn't fit is asked for again rather than guessed at. */
	#told(seat: Seated, { from, tick, log }: Extract<Said, { say: 'told' }>, now: number) {
		const { begins, verdict, seats } = this.kept;
		const [mine, run, other] = [seats[seat], this.#runs[seat], this.#runs[1 - seat]];
		if (begins === null || verdict || !other) return;
		const have = () => this.#tell(seat, { hear: 'have', log: mine.log.length });
		if (!Number.isSafeInteger(from) || !Number.isSafeInteger(tick) || !isEntries(log))
			return have();
		if (from < 0 || from > mine.log.length || from + log.length > MOST_ENTRIES) return have();
		const fresh = log.slice(mine.log.length - from);
		// Nobody is ahead of the clock.
		const latest = ((now - begins + SLACK) * TICKS) / 1000;
		if (tick > latest || (fresh.at(-1)?.[0] ?? 0) > tick) return have();
		if (fresh.length && fresh[0][0] < run.tick) return have();
		// They can't have met more guests than were sent. After a move, the other's letters may still be on
		// their way here, so this waits for them.
		const met = [...mine.log, ...fresh].filter(([, what]) => what === 'guest').length;
		if (met > other.match!.sent) return have();
		const sent = run.match!.sent;
		if (!playOn(run, fresh, tick)) {
			this.#again(seat); // some of it was played already
			return have();
		}
		mine.log.push(...fresh);
		mine.tick = run.tick;
		if (run.match!.sent !== sent) this.#guests((1 - seat) as Seated);
		this.#show([(1 - seat) as Seated]);
		const decided = verdictOf(this.#runs as [Run, Run]);
		if (decided) this.#decide(decided.won, decided.because, now);
	}

	#decide(won: Verdict['won'], because: Verdict['because'], now: number) {
		const [first, second] = this.#runs;
		this.kept.verdict = {
			won,
			because,
			scores: [first?.score ?? 0, second?.score ?? 0],
			sent: [first?.match?.sent ?? 0, second?.match?.sent ?? 0]
		};
		this.kept.ended = now;
		this.kept.seats.forEach((_, seat) =>
			this.#tell(seat as Seated, { hear: 'verdict', verdict: this.kept.verdict! })
		);
	}

	/** Their connection closed. */
	away(seat: Seated, now: number) {
		const mine = this.kept.seats[seat];
		if (!mine?.here) return;
		Object.assign(mine, { here: false, heard: now });
		this.#show([(1 - seat) as Seated]);
	}

	/** Has anyone been gone too long? Asked whenever something happens, and by the clock. */
	look(now: number) {
		const { seats, begins, verdict } = this.kept;
		if (begins === null || verdict || seats.length < 2) return;
		for (const seat of [0, 1] as const)
			if (seats[seat].here && now - seats[seat].heard > QUIET) {
				seats[seat].here = false;
				this.#show([(1 - seat) as Seated]);
			}
		// A run that's over has nothing more to say, so it doesn't count as gone.
		const gone = seats.map(
			({ here, heard, left }, seat) =>
				left || (!here && now - heard > GRACE && this.#runs[seat].phase !== 'over')
		);
		if (gone[0] && gone[1]) this.#decide(null, 'nobody', now);
		else if (gone[0] || gone[1]) this.#decide(gone[0] ? 1 : 0, 'left', now);
		else if (now - begins > LONGEST) this.#decide(null, 'nobody', now);
	}

	/** Is there nothing left to keep? */
	done(now: number) {
		const { verdict, ended, begins, made } = this.kept;
		return verdict ? now - ended > LINGERS : begins === null && now - made > WAITS;
	}
	/** When to look again. */
	next(now: number) {
		const { verdict, ended, begins, made } = this.kept;
		if (verdict) return ended + LINGERS + 1000;
		return begins === null ? made + WAITS + 1000 : now + QUIET;
	}
}
