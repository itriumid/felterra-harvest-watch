import { test, assert } from 'vitest';
import { deal, type Look } from './cats.ts';
import { hire, spotOf } from './crew.ts';
import { live, watch } from './life.ts';
import { seeded } from './nights.ts';
import { CHARMS, type Charm } from './rules.ts';
import { momentOf, turned, type Trip } from './trips.ts';
import { viewOf } from './view.ts';
import { hang, layoutOf, nodeAt } from './village.ts';

const SIZES = {
	'a computer': viewOf(1440, 810, 1),
	'a tablet': viewOf(820, 1106, 2),
	'a phone': viewOf(390, 844, 3),
	'a small phone': viewOf(360, 566, 2),
	'a phone held sideways': viewOf(844, 336, 3)
};
const TELLS = ['coat', 'tail', 'ears', 'eyes', 'wears', 'build', 'nature'] as const;

test('no two cats in the village are alike', () => {
	for (let seed = 1; seed <= 20; seed++) {
		const random = seeded(seed);
		const cats: Look[] = [];
		for (let count = 0; count < 12; count++) cats.push(deal(cats, random));
		for (const [index, one] of cats.entries())
			for (const other of cats.slice(index + 1)) {
				const apart = TELLS.filter((tell) => one[tell] !== other[tell]).length;
				assert.isAtLeast(apart, 3, `village ${seed}`);
			}
	}
});

test('a run that goes on has the cats it had before', () => {
	assert.deepEqual(hire(5), hire(5));
	assert.notDeepEqual(hire(5), hire(6));
});

test('every place and every upgrade is on the stage at any size', () => {
	const charms = Object.keys(CHARMS) as Charm[];
	for (const [size, view] of Object.entries(SIZES)) {
		for (const [spot, [x, y]] of Object.entries(layoutOf(view).spots)) {
			assert.isTrue(x > 0 && x < 1, `${spot} on ${size}`);
			assert.isTrue(y > 0 && y < 1, `${spot} on ${size}`);
		}
		for (const charm of charms) {
			const { x, y, radius } = spotOf(view, [charm], charm);
			assert.isTrue(x > 0 && x < view.width, `${charm} on ${size}`);
			assert.isTrue(y > 0 && y < view.height && radius > 0, `${charm} on ${size}`);
		}
	}
});

test('a trip that turns around goes on from where it is', () => {
	const trip: Trip = { from: 'play', to: 'map', at: 10, lasts: 0.6, back: false };
	const back = turned(trip, 10.15, 0.8);
	assert.closeTo(momentOf(trip, 10.15), 0.25, 1e-9);
	assert.closeTo(momentOf(back, 10.15), 0.25, 1e-9);
	// A quarter of the way there is a quarter of the way back.
	assert.closeTo(momentOf(back, 10.25), 0.125, 1e-9);
	assert.closeTo(momentOf(back, 10.35), 0, 1e-9);
	const again = turned(back, 10.25, 0.6);
	assert.closeTo(momentOf(again, 10.25), 0.125, 1e-9);
	assert.closeTo(momentOf(again, 10.25 + 0.6 * 0.875), 1, 1e-9);
});

test("a new name on the map moves the cats' places out of its way", () => {
	const view = SIZES['a computer'];
	const boxAt = (spot: string) => {
		const [x, y] = nodeAt(view, spot);
		return { left: x - 70, right: x + 70, top: y, bottom: y + 50 };
	};
	const board = boxAt('board');
	hang({ board });
	live(view, 1 / 60, 0);
	// The first finished run brings the records.
	const records = boxAt('records');
	hang({ board, records });
	live(view, 1 / 60, 0);
	const beside = watch().places.filter(({ node }) => node === 'records');
	assert.isNotEmpty(beside);
	for (const { x } of beside) assert.isTrue(x < records.left || x > records.right, `${x}`);
	hang({});
});

test('the cats walk without a jump, and nobody stays where they are for good', () => {
	for (const size of ['a computer', 'a phone'] as const) {
		const view = SIZES[size];
		const busy = new Map<object, Set<string>>();
		let before = new Map<object, { x: number; y: number }>();
		for (let tick = 0; tick < 60 * 180; tick++) {
			live(view, 1 / 60, tick / 60);
			const now = new Map<object, { x: number; y: number }>();
			for (const one of watch().villagers) {
				const { x, y, doing } = one;
				assert.isTrue(Number.isFinite(x) && Number.isFinite(y), size);
				const last = before.get(one);
				if (last && tick > 1)
					assert.isBelow(Math.hypot(x - last.x, y - last.y), 8, `${doing} on ${size}`);
				now.set(one, { x, y });
				busy.set(one, (busy.get(one) ?? new Set()).add(doing));
			}
			before = now;
		}
		for (const one of watch().villagers) {
			// Whoever has only just come may still be on their way in.
			const did = busy.get(one)!;
			assert.isTrue(did.size > 1 || did.has('walk'), [...did].join());
		}
	}
});
