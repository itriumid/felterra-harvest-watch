// One telling of a tale: every guest who will come, their words and the charms on offer, all made
// from one number. Every run draws a new number; the same number always makes the same telling.

import { WORDS, type WordKind } from './words.ts';
import type { Charm } from './rules.ts';

export type Kind = WordKind | 'rhino';
export interface Tale {
	title: string;
	opening: string;
	sentence: string;
	closing: string;
}
/** A guest who will come: their word, or a whole sentence, and the ticks until the next one. */
export interface Coming {
	kind: Kind;
	word: string;
	sentence?: string[];
	lane: number;
	after: number;
}
export interface Night {
	seed: number;
	tale: Tale;
	scenes: Coming[][];
	offers: Charm[];
}

/** The tales. The finale's sentence is typed word by word. */
export const TALES: Tale[] = [
	{
		title: 'The Moon in the Paddy',
		opening:
			'One night the moon came down to the water, and everyone who saw it wanted it for supper.',
		sentence: 'nobody owns the moon but there is plenty of water to see it from',
		closing: 'So they sat along the bank, and each of them had a whole moon.'
	},
	{
		title: 'The Drum That Ate Thunder',
		opening: 'There was a drum so hungry that it swallowed a storm, and then nobody could sleep.',
		sentence: 'then the smallest frog knocked twice and politely asked for the rain back',
		closing: 'It rained until morning, and the drum has been empty and cheerful ever since.'
	},
	{
		title: "The Scarecrow's Day Off",
		opening: 'The scarecrow asked for one day to see the sea, and left his hat to do the work.',
		sentence: 'when he came home the crows had kept his hat warm and counted every grain',
		closing: 'He stayed, but on feast days it is still the crows who watch the rice.'
	}
];

const FIRST_NIGHT = Date.UTC(2026, 11, 22);
/** Which night it is at this time. A new one begins at midnight UTC, 7 in the morning in Jakarta. */
export const nightAt = (time: number) =>
	Math.max(1, Math.floor((time - FIRST_NIGHT) / 86_400_000) + 1);
/** The tale told on this night. */
export const taleOf = (night: number) => TALES[(night - 1) % TALES.length];

/** A repeatable source of numbers from 0 up to 1. */
export function seeded(seed: number) {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
	};
}

/** How each scene goes: who comes, and how many ticks apart on average. */
export const SCENES = [
	{ crow: 8, monkey: 0, boar: 0, every: 146 },
	{ crow: 7, monkey: 3, boar: 0, every: 140 },
	{ crow: 7, monkey: 4, boar: 1, every: 134 },
	{ crow: 7, monkey: 5, boar: 1, every: 127 },
	{ crow: 7, monkey: 5, boar: 2, every: 121 },
	{ crow: 8, monkey: 6, boar: 2, every: 115 }
];
/** Guests come in groups this big, close together, so there is always a choice of words. */
const GROUPS = [3, 3, 4, 4, 5, 5];
const CLOSE = 40;
const LANES: Record<Kind, number> = { crow: 3, monkey: 2, boar: 1, rhino: 1 };
/** How often a new guest's word continues one of the last few, so there is a chain to find. */
const LINKED = 0.72;

const clash = (first: string, second: string) =>
	first.startsWith(second) || second.startsWith(first);

/** Each kind's words by their first letter. */
const STARTING: Record<string, Partial<Record<string, string[]>>> = Object.fromEntries(
	Object.entries(WORDS).map(([kind, words]) => [kind, Object.groupBy(words, (word) => word[0])])
);

export function makeNight(seed: number, tale: Tale = TALES[seed % TALES.length]): Night {
	const random = seeded(seed);
	const used: string[] = [];
	const taken = new Set<string>();
	const lanes: Record<Kind, number> = { crow: 0, monkey: 0, boar: 0, rhino: 0 };
	const sentence = tale.sentence.split(' ');

	const recent = () => used.slice(-16);
	function word(kind: WordKind, avoid: string[] = []): string {
		const near = [...recent(), ...avoid];
		const free = (one: string) => !taken.has(one) && !near.some((other) => clash(one, other));
		/** A free word from these, tried at random; if luck runs out, the whole list is looked through. */
		const pick = (words: string[]) => {
			if (!words.length) return null;
			for (let tries = 0; tries < 12; tries++) {
				const one = words[Math.floor(random() * words.length)];
				if (free(one)) return one;
			}
			const left = words.filter(free);
			return left.length ? left[Math.floor(random() * left.length)] : null;
		};
		const ends = new Set(used.slice(-4).map((one) => one.slice(-1)));
		let picked: string | null = null;
		if (random() < LINKED)
			picked = pick([...ends].flatMap((letter) => STARTING[kind][letter] ?? []));
		picked ??= pick(WORDS[kind]);
		if (!picked) throw new Error(`No ${kind} words left`);
		used.push(picked);
		taken.add(picked);
		return picked;
	}
	const guest = (kind: WordKind, every: number, avoid?: string[]): Coming => ({
		kind,
		word: word(kind, avoid),
		lane: lanes[kind]++ % LANES[kind],
		after: Math.round(every * (0.8 + random() * 0.4))
	});

	const scenes = SCENES.map((scene, number) => {
		// The bigger guests are spread through the scene, never first.
		const kinds: WordKind[] = Array(scene.crow).fill('crow');
		for (const kind of ['monkey', 'boar'] as const)
			for (let index = 0; index < scene[kind]; index++)
				kinds.splice(1 + Math.floor(random() * kinds.length), 0, kind);
		const group = GROUPS[number];
		// A group's members come one right after another; the time saved is the pause before the next group.
		return kinds.map((kind, index) => ({
			...guest(kind, scene.every),
			after:
				index % group
					? CLOSE
					: Math.round((scene.every * group - CLOSE * (group - 1)) * (0.9 + random() * 0.2))
		}));
	});
	const helpers = Array.from({ length: 6 }, () => guest('crow', 330, sentence));
	const finale: Coming[] = [
		{ kind: 'rhino', word: sentence[0], sentence, lane: 0, after: 60 },
		...helpers
	];
	const offers: Charm[] = [
		'scarecrow',
		'echo',
		'knot',
		'greedy',
		'gong',
		'saga',
		'drum',
		'lantern',
		'cakes',
		'kite'
	];
	for (let index = offers.length - 1; index > 0; index--) {
		const other = Math.floor(random() * (index + 1));
		[offers[index], offers[other]] = [offers[other], offers[index]];
	}
	return { seed, tale, scenes: [...scenes, finale], offers };
}
