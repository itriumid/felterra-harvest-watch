// What a player may be called, on a board everyone can see.

import { LEAST, LETTERS, MOST, RULE } from '../names.ts';

const SHAPE = new RegExp(`^${LETTERS}$`);

const LOOK_ALIKES: Record<string, string> = {
	0: 'o',
	1: 'i',
	3: 'e',
	4: 'a',
	5: 's',
	7: 't',
	8: 'b',
	l: 'i'
};
/**
 * The name with everything taken off that could make it pass for another. Names from before the rule was
 * letters and digits only still have accents and signs, so those are taken off as well.
 */
export const likeness = (name: string) =>
	name
		.normalize('NFKD')
		.toLowerCase()
		.replace(/[^\p{Script=Latin}\d]/gu, '')
		.replace(/[0134578l]/g, (letter) => LOOK_ALIKES[letter]);

/** Names that would speak for the game. */
const OURS = ['admin', 'administrator', 'moderator', 'itrium', 'felterra', 'elder', 'theelder'].map(
	likeness
);
/** Insults that are refused anywhere in a name. Short on purpose: names can be hidden by hand as well. */
const FOUL =
	'fuck shit cunt bitch nigger nigga faggot whore slut rapist hitler nazi pussy penis dildo wank asshole kontol memek ngentot anjing bangsat pepek jembut goblok lonte perek kimak pantek'
		.split(' ')
		.map(likeness);

/** The name to keep, or why it can't be. */
export function readName(raw: unknown): { name: string } | { problem: string } {
	const name = typeof raw === 'string' ? raw : '';
	if (name.length < LEAST || name.length > MOST || !SHAPE.test(name)) return { problem: RULE };
	const like = likeness(name);
	if (OURS.includes(like) || FOUL.some((word) => like.includes(word)))
		return { problem: 'Please choose another name.' };
	return { name };
}
