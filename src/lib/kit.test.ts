import { test, assert } from 'vitest';
import { makeNight } from './game/nights.ts';
import { CHARMS, ECHO_RESTS, newRun, type Charm } from './game/rules.ts';
import { owned } from './kit.ts';

const now = (charm: Charm, changes = {}) => {
	const run = Object.assign(newRun(makeNight(1)), { charms: [charm] }, changes);
	return owned(run)[0];
};

test('every upgrade says what it is doing', () => {
	for (const charm of Object.keys(CHARMS) as Charm[]) assert.isNotEmpty(now(charm).now, charm);
});

test('one that is used up or resting says so', () => {
	assert.deepInclude(now('scarecrow', { scarecrows: 2 }), {
		spent: false,
		now: 'Ready for 2 more guests'
	});
	assert.equal(now('scarecrow', { scarecrows: 1 }).now, 'Ready for 1 more guest');
	assert.deepInclude(now('scarecrow'), { spent: true, now: 'Used up' });
	assert.deepInclude(now('knot', { knot: true }), { spent: false, now: 'Ready' });
	assert.deepInclude(now('knot'), { spent: true, now: 'Used until the next scene' });
	assert.deepInclude(now('echo', { rest: ECHO_RESTS }), {
		spent: true,
		now: 'Resting for 3 more seconds'
	});
	assert.equal(now('echo', { rest: 1 }).now, 'Resting for 1 more second');
	assert.equal(now('gong', { links: 7 }).now, 'Sounds in 1 more link');
});
