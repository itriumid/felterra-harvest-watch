import { assert, test } from 'vitest';
import { makeNight, nightAt, taleOf } from '../game/nights.ts';
import { replay, RULES, TICKS, type Entry } from '../game/rules.ts';
import { play } from '../game/typists.ts';
import { check, isRecording, strange } from './check.ts';
import { open, sign, type Ticket } from './tickets.ts';

const now = Date.UTC(2026, 11, 30, 12);
const ticket = (more: Partial<Ticket> = {}): Ticket => ({
	id: 'one',
	night: 9,
	seed: 39,
	began: now - 20 * 60 * 1000,
	rules: RULES,
	...more
});
const run = play(makeNight(39, taleOf(9)), { speed: 60, habit: 'chainer', seed: 3 });

test('a ticket comes back as it was written, and only if the server wrote it', async () => {
	const signed = await sign('ticket', ticket(), 'key');
	assert.deepEqual(await open('ticket', signed, 'key'), ticket());
	assert.isNull(await open('ticket', signed, 'another key'));

	const lucky = Buffer.from(JSON.stringify(ticket({ seed: 7 }))).toString('base64url');
	assert.isNull(await open('ticket', `${lucky}.${signed.split('.')[1]}`, 'key'));
	const pass = { player: 'one', name: 'Tompel', ends: now };
	assert.isNull(await open('ticket', await sign('pass', pass, 'key'), 'key'));
	for (const nonsense of ['', '.', 'a.b', `${signed}.more`, signed.split('.')[0]])
		assert.isNull(await open('ticket', nonsense, 'key'), nonsense);
});

test('an honest run gets the score it had', () => {
	const checked = check(ticket(), { pace: 'keyboard', log: run.log, endless: false }, now);
	assert.isObject(checked);
	assert.deepInclude(checked, { score: run.score, longest: run.longest, dawn: run.dawn });
});

test("a run can't be faster than time, late, or played by other rules", () => {
	const length = (run.tick / TICKS) * 1000;
	const finished = (began: number, rules = RULES) =>
		check(ticket({ began, rules }), { pace: 'keyboard', log: run.log, endless: false }, now);
	assert.isObject(finished(now - length));
	assert.equal(finished(now - length + 2000), 'the run was faster than time');
	assert.equal(finished(now - 13 * 60 * 60 * 1000), 'the ticket is too old');
	assert.equal(finished(now - length, RULES + 1), 'the rules have changed');
});

test('an edited recording changes the score or is refused, and never brings one along', () => {
	const cut = check(ticket(), { pace: 'keyboard', log: run.log.slice(0, 5), endless: false }, now);
	assert.isObject(cut);
	assert.isBelow((cut as typeof run).score, run.score);

	// This one stops at the cards, so it never ended.
	const cards = run.log.findIndex(([, what]) => what === 'charm');
	assert.isAbove(cards, 0);
	assert.equal(
		check(ticket(), { pace: 'keyboard', log: run.log.slice(0, cards), endless: false }, now),
		"the recording doesn't play"
	);

	const backward = [...run.log].reverse() as Entry[];
	assert.equal(
		check(ticket(), { pace: 'keyboard', log: backward, endless: false }, now),
		"the recording doesn't play"
	);
	const greedy: Entry[] = [[10, 'charm', 'greedy'], ...run.log];
	assert.equal(
		check(ticket(), { pace: 'keyboard', log: greedy, endless: false }, now),
		"the recording doesn't play"
	);
});

test('only letters and charms, each at a whole tick, make a recording', () => {
	assert.isTrue(isRecording(run.log));
	assert.isTrue(isRecording([]));
	for (const bad of [
		null,
		{},
		[1],
		[[1]],
		[[1, 'ab']],
		[[1, 'A']],
		[[1.5, 'a']],
		[[-1, 'a']],
		[[1, 'charm']],
		[[1, 'a', 'more']]
	])
		assert.isFalse(isRecording(bad), JSON.stringify(bad));
});

test('a night begins at midnight UTC', () => {
	assert.equal(nightAt(Date.UTC(2026, 11, 22)), 1);
	assert.equal(nightAt(Date.UTC(2026, 11, 22, 23, 59, 59)), 1);
	assert.equal(nightAt(Date.UTC(2026, 11, 23)), 2);
	assert.equal(nightAt(0), 1);
});

test('a run too fast or too even for a person is looked at first', () => {
	for (let seed = 1; seed <= 24; seed++) {
		const player = { speed: 50 + seed * 5, habit: 'chainer', seed } as const;
		const script = play(makeNight(seed), player);
		assert.isTrue(strange(script), `a script, seed ${seed}`);
		const someone = play(makeNight(seed), { ...player, loose: 0.7 });
		assert.isFalse(strange(someone), `a person, seed ${seed}`);
	}
	const loose = play(makeNight(39), { speed: 60, habit: 'chainer', loose: 0.7 });
	const fast = { ...loose, tick: loose.tick / 8 };
	assert.isTrue(strange(fast));

	// Padding that does nothing in the game can't hide a script's rhythm.
	const script = play(makeNight(39), { speed: 60, habit: 'chainer' });
	const padding = Array.from({ length: 2000 }, () => [0, '-'] as Entry);
	const padded = replay(makeNight(39), 'keyboard', [...padding, ...script.log]);
	assert.isTrue(strange(padded!));
	assert.isTrue(strange({ ...loose, log: loose.log.flatMap((entry) => [entry, entry, entry]) }));
});
