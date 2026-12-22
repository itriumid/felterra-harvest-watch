// What a player may be called, on a board everyone can see.

/** Letters of the Latin alphabet with their accents, digits, and single spaces, dots, dashes or underscores. */
const SHAPE =
	/^(?:[\p{Script=Latin}\d]\p{M}{0,2})+(?:(?:\.? |[._-])(?:[\p{Script=Latin}\d]\p{M}{0,2})+)*$/u;
const LEAST = 3;
const MOST = 16;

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
/** The name with everything taken off that could make it pass for another. */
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
	const name = typeof raw === 'string' ? raw.normalize('NFC').trim().replace(/\s+/g, ' ') : '';
	const length = [...name].length;
	if (length < LEAST || length > MOST)
		return { problem: `A name has ${LEAST} to ${MOST} characters.` };
	if (!SHAPE.test(name))
		return { problem: 'A name has letters and digits, with a space, dot or dash between them.' };
	const like = likeness(name);
	if (OURS.includes(like) || FOUL.some((word) => like.includes(word)))
		return { problem: 'Please choose another name.' };
	return { name };
}
