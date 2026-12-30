// One telling of a tale: every guest who will come, their words and the charms on offer, all made
// from one number. Every run draws a new number; the same number always makes the same telling.

import { WORDS, type WordKind } from './words.ts';
import type { Charm } from './rules.ts';

export type Kind = WordKind | 'rhino';
/** Who the last guest is. It changes how they look and nothing else: to the rules they're all the rhino. */
export type Finale =
	| 'rhino'
	| 'rabbit'
	| 'kancil'
	| 'anansi'
	| 'tanuki'
	| 'toad'
	| 'tortoise'
	| 'donkey'
	| 'hedgehog'
	| 'crane'
	| 'firebird';
export interface Tale {
	title: string;
	opening: string;
	sentence: string;
	closing: string;
	guest: Finale;
}
/** A guest who will come, and the ticks until the next one. Their word is chosen when they arrive. */
export interface Coming {
	kind: Kind;
	/** The finale's guest brings a whole sentence. */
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
		closing: 'So they sat along the bank, and each of them had a whole moon.',
		guest: 'rabbit'
	},
	{
		title: 'The Toad Who Scolded the Sky',
		opening: 'It had not rained for so long that a toad went up to the sky to complain in person.',
		sentence: 'the sky still listens and it rains whenever any toad so much as coughs',
		closing: 'So when you hear one at night, bring in the washing.',
		guest: 'toad'
	},
	{
		title: 'The Drum That Ate Thunder',
		opening: 'There was a drum so hungry that it swallowed a storm, and then nobody could sleep.',
		sentence: 'then the smallest frog knocked twice and politely asked for the rain back',
		closing: 'It rained until morning, and the drum has been empty and cheerful ever since.',
		guest: 'rhino'
	},
	{
		title: 'All of You',
		opening:
			'Every bird lent Tortoise a feather for the feast in the sky, and he told them his new name was All of You.',
		sentence: 'so when they said the food was for all of you he ate it',
		closing: 'The birds took their feathers home, and he took the short way down.',
		guest: 'tortoise'
	},
	{
		title: "The Scarecrow's Day Off",
		opening: 'The scarecrow asked for one day to see the sea, and left his hat to do the work.',
		sentence: 'when he came home the crows had kept his hat warm and counted every grain',
		closing: 'He stayed, but on feast days it is still the crows who watch the rice.',
		guest: 'rhino'
	},
	{
		title: 'A Gong Full of Hornets',
		opening:
			"Tiger was about to have Kancil for supper, but Kancil was busy guarding the king's best gong.",
		sentence: 'tiger hit it once and has been very fond of drums ever since',
		closing: 'The hornets were not told about any king.',
		guest: 'kancil'
	},
	{
		title: 'The Pot of Good Ideas',
		opening:
			'Anansi put every good idea in the world in one pot, and looked for a tree tall enough to hide it in.',
		sentence: 'then the pot tipped over and everybody went home with some of it',
		closing: 'Nobody has them all, and that is why we still ask each other.',
		guest: 'anansi'
	},
	{
		title: 'The Race in the Furrows',
		opening:
			"The hare laughed at the hedgehog's short legs, so the hedgehog named a morning and a field.",
		sentence: 'the hare ran all day and the hedgehog was always there before him',
		closing: 'There were two of them, and they walked home together.',
		guest: 'hedgehog'
	},
	{
		title: 'Counting Crocodiles',
		opening:
			'The river was wide, the fruit was on the other side, and the crocodiles had never been counted.',
		sentence: 'the last crocodile was counted twice because he smiled so nicely the first time',
		closing: 'There were thirty-one, and each of them got a piece of the fruit.',
		guest: 'kancil'
	},
	{
		title: 'The Loom Behind the Door',
		opening: 'A stranger came in from the snow, sat down at the loom, and asked that nobody look.',
		sentence: 'he opened the door and saw the crane weaving with her own feathers',
		closing: 'She flew off that evening, and the cloth is still warm.',
		guest: 'crane'
	},
	{
		title: 'The Kettle That Danced',
		opening:
			'A tanuki turned into a tea kettle to repay a kindness, and then somebody lit the fire.',
		sentence: 'he jumped off the fire and danced so well that the tea made itself',
		closing: 'He keeps his tail out now, so that nobody pours him by mistake.',
		guest: 'tanuki'
	},
	{
		title: 'One Warm Feather',
		opening:
			'Somebody was taking the golden apples, and all they left behind was a feather that lit the whole room.',
		sentence: 'she only wanted an apple and left her light so you could find yours',
		closing: 'They leave the window open now, and a bowl on the sill.',
		guest: 'firebird'
	},
	{
		title: 'The Night That Came Too Early',
		opening: 'One day the night arrived before supper, and was too embarrassed to go home again.',
		sentence: 'the rhino made room on the mat and asked if it had eaten',
		closing: 'It has come a little early every winter since, for the soup.',
		guest: 'rhino'
	},
	{
		title: 'The Pot That Had a Baby',
		opening:
			"Nasreddin brought back his neighbor's pot with a little one inside, and congratulated him.",
		sentence: 'if you believe pots can have babies then you believe that they can die',
		closing: 'The donkey carried it home both times, and nobody asked the donkey.',
		guest: 'donkey'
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
	const luck = { state: seed >>> 0 };
	return () => roll(luck);
}
/** The next number from this state, which moves on. */
export function roll(luck: { state: number }) {
	const state = (luck.state = (luck.state + 0x6d2b79f5) >>> 0);
	let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
	mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
	return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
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
/** Past the last of them, in an endless telling, every scene brings more guests, closer together. */
const sceneAt = (number: number) => {
	const over = number - SCENES.length + 1;
	if (over <= 0) return SCENES[number];
	let { every } = SCENES[SCENES.length - 1];
	const { crow, monkey, boar } = SCENES[SCENES.length - 1];
	// Multiplied step by step: browsers may round a power differently, and the server has to agree.
	for (let step = 0; step < over; step++) every *= 0.88;
	return {
		crow: crow + over,
		monkey: monkey + over,
		boar: boar + Math.floor(over / 2),
		every
	};
};
/** Guests come in groups this big, close together, so there is always a choice of words. */
const GROUPS = [3, 3, 4, 4, 5, 5];
const CLOSE = 40;
const LANES: Record<Kind, number> = { crow: 3, monkey: 2, boar: 1, rhino: 1 };

/** In an endless telling, every scene that ends a stretch this long is led by the last guest. */
export const BOSS_EVERY = 10;
/** The last guest, who carries the tale's sentence. */
const boss = (tale: Tale): Coming => ({
	kind: 'rhino',
	sentence: tale.sentence.split(' '),
	lane: 0,
	after: 60
});

/** The guests of one scene, in the order they come. */
export function makeScene(seed: number, number: number, tale: Tale): Coming[] {
	const random = seeded(seed + (number + 1) * 7_919);
	const lanes: Record<Kind, number> = { crow: 0, monkey: 0, boar: 0, rhino: 0 };
	const scene = sceneAt(number);
	// The bigger guests are spread through the scene, never first.
	const kinds: WordKind[] = Array(scene.crow).fill('crow');
	for (const kind of ['monkey', 'boar'] as const)
		for (let index = 0; index < scene[kind]; index++)
			kinds.splice(1 + Math.floor(random() * kinds.length), 0, kind);
	const group = GROUPS[Math.min(number, GROUPS.length - 1)];
	// A group's members come one right after another; the time saved is the pause before the next group.
	const guests = kinds.map((kind, index) => ({
		kind,
		lane: lanes[kind]++ % LANES[kind],
		after:
			index % group
				? CLOSE
				: Math.round((scene.every * group - CLOSE * (group - 1)) * (0.9 + random() * 0.2))
	}));
	return (number + 1) % BOSS_EVERY ? guests : [boss(tale), ...guests];
}

export function makeNight(seed: number, tale: Tale = TALES[seed % TALES.length]): Night {
	const random = seeded(seed);
	const helpers = Array.from({ length: 6 }, (_, index) => ({
		kind: 'crow' as const,
		lane: index % LANES.crow,
		after: Math.round(330 * (0.8 + random() * 0.4))
	}));
	const finale = [boss(tale), ...helpers];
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
	const scenes = SCENES.map((_, number) => makeScene(seed, number, tale));
	return { seed, tale, scenes: [...scenes, finale], offers };
}

const clash = (first: string, second: string) =>
	first.startsWith(second) || second.startsWith(first);
/** A word can come back once this many others have been heard. */
const FORGOTTEN = 60;

/** Each kind's words by their first letter. */
const STARTING: Record<string, Partial<Record<string, string[]>>> = Object.fromEntries(
	Object.entries(WORDS).map(([kind, words]) => [kind, Object.groupBy(words, (word) => word[0])])
);

/**
 * A word for someone of this kind, starting with one of these letters if there is one. It's never one
 * heard lately, and never one that begins like another in sight.
 */
export function chooseWord(
	kind: WordKind,
	letters: string[],
	{ heard, sight, random }: { heard: string[]; sight: string[]; random: () => number }
) {
	const lately = heard.slice(-FORGOTTEN);
	const free = (word: string) =>
		!lately.includes(word) && !sight.some((other) => clash(word, other));
	const pick = (words: string[]) => {
		const from = Math.floor(random() * words.length);
		for (let index = 0; index < words.length; index++) {
			const word = words[(from + index * 31) % words.length];
			if (free(word)) return word;
		}
		return words.find(free);
	};
	const word = pick(letters.flatMap((letter) => STARTING[kind][letter] ?? [])) ?? pick(WORDS[kind]);
	if (!word) throw new Error(`No ${kind} words left`);
	return word;
}
