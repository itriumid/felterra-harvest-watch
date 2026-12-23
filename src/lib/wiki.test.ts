import { assert, test } from 'vitest';
import { TALES } from './game/nights.ts';
import { CROSSING, CHARMS } from './game/rules.ts';
import { CHAPTERS } from './wiki.ts';

const entries = CHAPTERS.flatMap((chapter) => chapter.entries);

test('every guest and every charm is in the wiki', () => {
	assert.sameMembers(
		entries.flatMap((entry) => entry.guest ?? []),
		[...new Set([...Object.keys(CROSSING), ...TALES.map((tale) => tale.guest), 'swarm'])]
	);
	assert.sameMembers(
		entries.flatMap((entry) => entry.charm ?? []),
		Object.keys(CHARMS)
	);
});

test('every address in the wiki leads to one thing', () => {
	const all = [...CHAPTERS, ...entries].map((one) => one.id);
	assert.lengthOf(all, new Set(all).size);
});

test('no number or scene is missing from what it says', () => {
	const said = JSON.stringify(CHAPTERS);
	assert.notMatch(said, /undefined|NaN|null|Infinity/);
	assert.include(said, 'After the first, third and fifth scene');
	assert.include(said, 'after the eighth and eleventh scene');
});
