import { test, assert } from 'vitest';
import { makeNight, taleOf } from '../game/nights.ts';
import { announce, moving, newRun, RULES, step, TICKS, type Run } from '../game/rules.ts';
import { makeTypist } from '../game/typists.ts';
import { GRACE, LEAD, QUIET, type Heard, type Said } from '../match.ts';
import { Referee, type Kept } from './referee.ts';

const START = Date.UTC(2027, 0, 5, 12);
const hello = (key: string): Extract<Said, { say: 'hello' }> => ({
	say: 'hello',
	key,
	rules: RULES,
	pace: 'keyboard',
	opens: true
});

/** Two friends at one table, and the referee between them. */
function table(speeds: [number, number] = [60, 50]) {
	let now = START;
	const heard: Heard[][] = [[], []];
	const tell = (seat: 0 | 1, message: Heard) => heard[seat].push(structuredClone(message));
	let referee = new Referee(tell, now);
	referee.hello(hello('first'), 'Tompel', now);
	referee.hello(hello('second'), null, now);
	for (const seat of [0, 1] as const) referee.hear(seat, { say: 'ready', delay: 40 }, now);
	const { seed, night, begins } = referee.kept;
	const runs = [0, 1].map(() => newRun(makeNight(seed, taleOf(night)), 'keyboard', false, true));
	const typists = speeds.map((speed, seat) => makeTypist({ speed, habit: 'chainer', seed: seat }));
	const last = <Kind extends Heard['hear']>(seat: 0 | 1, hear: Kind) =>
		heard[seat].findLast((one) => one.hear === hear) as Extract<Heard, { hear: Kind }> | undefined;
	const have = [0, 0];
	/** Sends what the referee doesn't have yet. */
	const tellOf = (seat: 0 | 1) => {
		const run = runs[seat];
		const before = heard[seat].length;
		referee.hear(
			seat,
			{ say: 'told', from: have[seat], tick: run.tick, log: run.log.slice(have[seat]) },
			now
		);
		const asked = heard[seat].slice(before).find((one) => one.hear === 'have');
		have[seat] = asked?.hear === 'have' ? asked.log : run.log.length;
	};
	const table = {
		heard,
		last,
		runs,
		tellOf,
		get referee() {
			return referee;
		},
		get now() {
			return now;
		},
		wait: (milliseconds: number) => (now += milliseconds),
		/** The server is moved, with only what it last kept. */
		move: (kept: Kept) => (referee = new Referee(tell, now, structuredClone(kept))),
		/** Both play on for a while. Whoever is cut off types on, unheard. */
		play(seconds: number, cut: (0 | 1)[] = []) {
			for (let tick = 0; tick < seconds * TICKS && !referee.kept.verdict; tick++) {
				now += 1000 / TICKS;
				if (now < begins!) continue;
				for (const seat of [0, 1] as const) {
					const run: Run = runs[seat];
					const here = !cut.includes(seat);
					if (moving(run)) step(run);
					const sent = here ? (last(seat, 'guests')?.sent ?? 0) : 0;
					while (run.log.filter(([, what]) => what === 'guest').length < sent)
						if (!announce(run)) break;
					typists[seat](run);
					run.events.length = 0;
					// A run that's over still has its end to tell.
					if (here && tick % 15 === seat) tellOf(seat);
				}
			}
		}
	};
	return table;
}

test('a match begins for both at one moment, once both are here and measured', () => {
	const { heard, last, referee } = table();
	assert.equal(referee.kept.begins, START + LEAD);
	assert.equal(last(0, 'begins')!.begins, last(1, 'begins')!.begins);
	assert.equal(last(0, 'seat')!.seed, last(1, 'seat')!.seed);
	assert.equal(last(1, 'rival')!.rival!.name, 'Tompel');
	assert.equal(last(0, 'rival')!.rival!.name, null);
	assert.ok(!heard.flat().some((one) => one.hear === 'verdict'));
	assert.equal(referee.hello(hello('third'), null, START), 'full');
	const waiting = new Referee(() => {}, START);
	waiting.hello(hello('first'), null, START);
	const thumbs = { ...hello('second'), pace: 'touch' as const };
	assert.equal(waiting.hello(thumbs, null, START), 'keyboard', 'thumbs only play thumbs');
	assert.equal(referee.hello({ ...hello('first'), rules: RULES - 1 }, null, START), 'rules');
});

test('a friend who comes while the other is away takes the seat beside theirs', () => {
	const waiting = new Referee(() => {}, START);
	waiting.hello(hello('first'), null, START);
	waiting.away(0, START);
	assert.equal(waiting.seatOf(hello('second')), 1);
	assert.equal(waiting.hello(hello('second'), null, START), 1);
	assert.equal(waiting.seatOf(hello('first')), 0);
	waiting.away(1, START);
	assert.equal(waiting.seatOf(hello('third')), 0, 'nobody is in it, and it has not begun');
});

test('whoever leaves before it begins can come back, and then it begins', () => {
	const waiting = new Referee(() => {}, START);
	waiting.hello(hello('first'), null, START);
	waiting.hello(hello('second'), null, START);
	waiting.hear(1, { say: 'leave' }, START);
	waiting.hear(0, { say: 'ready', delay: 40 }, START);
	assert.equal(waiting.hello(hello('second'), null, START), 1);
	assert.equal(waiting.kept.begins, null);
	waiting.hear(1, { say: 'ready', delay: 40 }, START);
	assert.equal(waiting.kept.begins, START + LEAD);
	waiting.hear(1, { say: 'leave' }, START);
	waiting.hello(hello('second'), null, START);
	assert.deepInclude(waiting.kept.verdict, { won: 0, because: 'left' }, 'but not after that');
});

test('the referee comes to the same scores as both browsers, and names the winner', () => {
	const match = table([75, 45]);
	match.play(600);
	const { verdict } = match.last(0, 'verdict')!;
	assert.deepEqual(match.last(1, 'verdict')!.verdict, verdict);
	assert.equal(verdict.because, 'score');
	assert.deepEqual(
		verdict.scores,
		match.runs.map((run) => run.score)
	);
	assert.deepEqual(
		verdict.sent,
		match.runs.map((run) => run.match!.sent)
	);
	assert.isAbove(verdict.sent[0] + verdict.sent[1], 4);
	assert.equal(verdict.won, verdict.scores[0] > verdict.scores[1] ? 0 : 1);
});

test('a connection that drops for a while loses nothing', () => {
	const match = table();
	match.play(30);
	match.referee.away(1, match.now);
	assert.equal(match.last(0, 'rival')!.rival!.here, false);
	match.play(GRACE / 1000 - 5, [1]);
	assert.equal(match.referee.kept.verdict, null);
	match.referee.hello(hello('second'), null, match.now);
	assert.equal(match.last(0, 'rival')!.rival!.here, true);
	match.play(600);
	assert.deepEqual(
		match.referee.kept.verdict!.scores,
		match.runs.map((run) => run.score)
	);
});

test('whoever is gone for longer has left, and the other wins', () => {
	const match = table();
	match.play(30);
	match.play(QUIET / 1000 + 1, [1]);
	assert.equal(match.last(0, 'rival')!.rival!.here, false, 'silence counts, too');
	match.play(GRACE / 1000, [1]);
	assert.deepInclude(match.referee.kept.verdict, { won: 0, because: 'left' });
});

test('leaving ends it at once, and with nobody left nobody wins', () => {
	const left = table();
	left.play(20);
	left.referee.hear(0, { say: 'leave' }, left.now);
	assert.deepInclude(left.referee.kept.verdict, { won: 1, because: 'left' });
	const both = table();
	both.play(20);
	for (const seat of [0, 1] as const) both.referee.away(seat, both.now);
	both.wait(GRACE + 1);
	both.referee.look(both.now);
	assert.deepInclude(both.referee.kept.verdict, { won: null, because: 'nobody' });
});

test('a match that is moved midway goes on from what was kept, and asks for the rest', () => {
	const match = table();
	match.play(40);
	const kept = structuredClone(match.referee.kept);
	match.play(4.5); // these letters were never written down
	match.move(kept);
	match.play(600);
	assert.deepEqual(
		match.referee.kept.verdict!.scores,
		match.runs.map((run) => run.score)
	);
	assert.deepEqual(
		match.referee.kept.verdict!.sent,
		match.runs.map((run) => run.match!.sent)
	);
});

test('newer rules end a match without a winner', () => {
	const match = table();
	match.play(10);
	match.move({ ...match.referee.kept, rules: RULES - 1 });
	assert.deepInclude(match.referee.kept.verdict, { won: null, because: 'rules' });
});

test('nobody types ahead of the clock, or meets a guest who was never sent', () => {
	const match = table();
	match.play(10);
	const { log, tick } = match.referee.kept.seats[0];
	const [had, at] = [log.length, tick];
	const say = (more: object) =>
		match.referee.hear(
			0,
			{ say: 'told', from: had, tick: at + 5, log: [], ...more } as Said,
			match.now
		);
	say({ tick: at + 5000 });
	say({ log: [[at + 1, 'guest']] });
	say({ log: [[at + 1, 'whole']] });
	say({ log: [[at + 3, 'a'], [at + 1, 'b']] }); // prettier-ignore
	say({ from: had + 9 });
	say({ log: 'nonsense' });
	assert.equal(match.referee.kept.seats[0].log.length, had);
	assert.equal(match.referee.kept.seats[0].tick, at);
	assert.equal(match.last(0, 'have')!.log, had);
});

test('another match needs both of them, and draws another number', () => {
	const match = table([90, 90]);
	match.play(600);
	const { seed } = match.referee.kept;
	match.referee.hear(0, { say: 'again' }, match.now);
	assert.equal(match.last(1, 'rival')!.rival!.again, true);
	assert.equal(match.referee.kept.round, 1);
	match.referee.hear(1, { say: 'again' }, match.now);
	assert.equal(match.referee.kept.round, 2);
	assert.notEqual(match.referee.kept.seed, seed);
	assert.equal(match.referee.kept.verdict, null);
	assert.equal(match.referee.kept.begins, match.now + LEAD);
	assert.deepEqual(match.referee.kept.seats[0].log, []);
});
