// What the upgrades a player has are doing right now, in words: beside the granary and on the pause screen.

import { ECHO_RESTS, GONG, GREEDY, TICKS, spent, type Charm, type Run } from './game/rules.ts';

export interface Owned {
	charm: Charm;
	/** Used up or resting: it can't do anything for now. */
	spent: boolean;
	now: string;
}

const count = (number: number, one: string, many = `${one}s`) =>
	`${number} more ${number === 1 ? one : many}`;

const NOW: Record<Charm, (run: Run) => string> = {
	scarecrow: ({ scarecrows }) =>
		scarecrows ? `Ready for ${count(scarecrows, 'guest')}` : 'Used up',
	echo: ({ rest }) =>
		rest
			? `Resting for ${count(Math.ceil(Math.min(rest, ECHO_RESTS) / TICKS), 'second')}`
			: 'Ready',
	knot: ({ knot }) => (knot ? 'Ready' : 'Used until the next scene'),
	greedy: ({ links }) => (links >= GREEDY ? 'Paying more now' : 'Waiting for a chain of four'),
	gong: ({ links }) => `Sounds in ${count(GONG - (links % GONG), 'link')}`,
	saga: () => 'Always at work',
	drum: () => 'Always at work',
	lantern: () => 'Always at work',
	cakes: () => 'Works when a scene begins',
	kite: () => 'Ready'
};

export const owned = (run: Run): Owned[] =>
	run.charms.map((charm) => ({ charm, spent: spent(run, charm), now: NOW[charm](run) }));
