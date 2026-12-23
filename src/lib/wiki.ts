// What the wiki says, by chapter. Numbers come from the rules themselves, so the two can't disagree.

import { BOSS_EVERY, SCENES, type Kind } from './game/nights.ts';
import {
	CHARM_AFTER,
	CHARMS,
	CROSSING,
	HUSH,
	LARGEST_FLOCK,
	MOST,
	PACE,
	SACK_WORTH,
	SACKS,
	SWARM_EVERY,
	TAKES,
	TICKS,
	type Charm
} from './game/rules.ts';
import { WORDS, type WordKind } from './game/words.ts';
import { RULE } from './names.ts';

export interface Entry {
	id: string;
	name: string;
	/** Paragraphs. */
	says: string[];
	charm?: Charm;
	guest?: Kind | 'swarm';
	/** Short facts, each with its name. */
	facts?: [name: string, value: string][];
}
export interface Chapter {
	id: string;
	name: string;
	about: string;
	entries: Entry[];
}

const ORDINALS =
	'zeroth first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(
		' '
	);
/** "first, third and fifth" */
const list = (scenes: number[]) =>
	scenes
		.map((scene) => ORDINALS[scene + 1])
		.join(', ')
		.replace(/, (?=[^,]*$)/, ' and ');
const nights = CHARM_AFTER.filter((scene) => scene < SCENES.length);
const later = CHARM_AFTER.filter((scene) => scene >= SCENES.length);

const letters = (kind: WordKind) => {
	const lengths = WORDS[kind].map((word) => word.length);
	return `${Math.min(...lengths)} to ${Math.max(...lengths)} letters`;
};
const sacks = (count: number) => (count === 1 ? '1 sack' : `${count} sacks`);
const pays = (length: number, chain: number) =>
	(length * 10 * Math.min(MOST, chain)).toLocaleString('en-US');

function guest(kind: Kind, name: string, says: string[]): Entry {
	const walk = (pace: number) => `${Math.round(CROSSING[kind] / pace)} seconds`;
	return {
		id: kind,
		name,
		guest: kind,
		says,
		facts: [
			['Words', kind === 'rhino' ? 'The last sentence of the tale' : letters(kind)],
			['Reaches the granary in', `${walk(PACE.keyboard)}, or ${walk(PACE.touch)} by touch`],
			['Leaves with', sacks(TAKES[kind])]
		]
	};
}

/** What else is good to know about each charm. */
const TIPS: Record<Charm, string> = {
	scarecrow: 'It dims once both guests have been sent away. The swarm never uses it up.',
	echo: 'Look for two words that share a first letter, and tell the nearer one. It dims while it rests.',
	knot: 'It dims when it has been used, and is tied again when the next scene begins.',
	greedy: 'It never takes your last sack.',
	gong: 'It sounds at a chain of 4, 8, 12 and so on.',
	saga: 'With the Gong, long words make it sound sooner.',
	drum: 'The right letter still has to come next, so a slip only costs time.',
	lantern: 'Its light on the ground shows where they slow down.',
	cakes: `You never have more than ${SACKS} sacks.`,
	kite: 'Break a chain of 12 and you keep 4 links, and the new word makes it 5.'
};

export const CHAPTERS: Chapter[] = [
	{
		id: 'basics',
		name: 'The basics',
		about: 'The Elder has lost his voice, so you tell the tale, word by word.',
		entries: [
			{
				id: 'words',
				name: 'Words',
				says: [
					'Every guest comes with a word. Type it, and they sit down in front of the screen to listen.',
					'The first letter chooses whose word it is. If two begin alike, it is the nearer one, until your next letter says otherwise.'
				],
				facts: [['A word pays', '10 for every letter']]
			},
			{
				id: 'chains',
				name: 'Chains',
				says: [
					`Begin a word with the last letter of the one before, and the two are linked. Every link pays more: a word pays as many times over as its chain is long, up to ${MOST} times.`,
					`Words that would carry your chain on turn gold and show what they would pay. Each link also makes everyone stop and listen for ${HUSH / TICKS} seconds.`,
					'Any other word still counts, but the chain starts over.'
				],
				facts: [
					['Five letters alone', pays(5, 1)],
					['In a chain of 4', pays(5, 4)],
					['In a chain of 10', pays(5, 10)],
					[`In a chain of ${MOST} or more`, pays(5, MOST)]
				]
			},
			{
				id: 'slips',
				name: 'Wrong letters',
				says: [
					'A wrong letter in the middle of a word halves what that word pays. It never breaks the chain, and you can go straight on with the right letter.',
					'If it was the wrong word altogether, let go of it with Backspace, or with the key at the end of the letters on a phone.'
				]
			},
			{
				id: 'rice',
				name: 'Rice',
				says: [
					`You begin with ${SACKS} sacks. A guest who reaches the granary before you tell their word leaves with rice, and once there is none left the tale is over.`,
					`At dawn, every sack still there pays ${SACK_WORTH}.`
				]
			}
		]
	},
	{
		id: 'tellings',
		name: 'Ways to play',
		about: 'Each of these has boards of its own.',
		entries: [
			{
				id: 'dawn',
				name: 'Until dawn',
				says: [
					`Play tells one night: ${SCENES.length} scenes, each busier than the last, then the last guest, then the swarm. If there is rice left after that, it is dawn.`,
					'Every night has a tale that everyone shares. The words, the guests and the charms are drawn anew for every run.'
				],
				facts: [['A new night begins at', 'Midnight UTC, 7 in the morning in Jakarta']]
			},
			{
				id: 'endless',
				name: 'Endless',
				says: [
					'Scene after scene, each with more guests, until the granary is empty. There is no dawn, so sacks pay nothing: they only keep you going.',
					`After every ${ORDINALS[SWARM_EVERY]} scene the swarm passes over. Every ${ORDINALS[BOSS_EVERY]} scene is led by the last guest, with the swarm right behind.`
				]
			},
			{
				id: 'paces',
				name: 'Keyboard and touch',
				says: [
					`Thumbs are slower than fingers, so by touch the guests walk and arrive at ${Math.round(PACE.touch * 100)}% of the speed.`,
					'A real keyboard does nothing in a run by touch, which keeps its boards fair.'
				]
			}
		]
	},
	{
		id: 'guests',
		name: 'Guests',
		about:
			'Their forest is shrinking, and they are hungry. Nobody here is wicked, and nobody gets hurt. In later scenes all but the last guest walk faster.',
		entries: [
			guest('crow', 'Crow', ['Quick, with short words. Good for keeping a chain alive.']),
			guest('monkey', 'Monkey', ['A little slower than a crow, with longer words.']),
			guest('boar', 'Boar', [
				'Slow, with the longest words. Late in a chain, a boar is worth the most of anyone.'
			]),
			guest('rhino', 'Rhino, the last guest', [
				"The one who won't sit down for a single word. The rhino carries the last sentence of the tale, and you tell it word by word. Each word sends them back a step.",
				'However long it is, the whole sentence is one link, and it always follows on from itself.'
			]),
			{
				id: 'swarm',
				name: 'The swarm',
				guest: 'swarm',
				says: [
					'A great flock on its way south, more than anyone can answer. They pass over and fly on, and take no rice at all. The cats carry the sacks away first, only to be safe, and bring every one back.',
					'It is all to win. A word that follows carries your chain on. One that does not leaves the chain as it was, and pays only for itself.'
				],
				facts: [
					[
						'Comes',
						`At the end of a night, and after every ${ORDINALS[SWARM_EVERY]} scene of endless`
					],
					['How many', `Up to ${LARGEST_FLOCK} crows`],
					['Leaves with', 'Nothing']
				]
			}
		]
	},
	{
		id: 'charms',
		name: 'Charms',
		about: `After the ${list(nights)} scene the Elder lends you one of three. You keep it for the whole run. In endless there are two more, after the ${list(later)} scene. Point at one beside the granary, or tap it, to read what it does. The pause screen lists them all.`,
		entries: (Object.keys(CHARMS) as Charm[]).map((charm) => ({
			id: charm,
			name: CHARMS[charm].name,
			charm,
			says: [CHARMS[charm].does, TIPS[charm]]
		}))
	},
	{
		id: 'boards',
		name: 'The board',
		about: 'Playing needs no name. A place on the board does.',
		entries: [
			{
				id: 'places',
				name: 'Places',
				says: [
					'Your best run counts, tonight and of all time. Every board shows the top hundred, and your own place if it is further down.',
					'When the rules change what words pay, the boards start over, because the scores no longer compare. Earlier runs are kept, but not shown.'
				]
			},
			{
				id: 'names',
				name: 'Names',
				says: [
					RULE,
					'Two names that look alike count as the same one. You can change yours whenever you like, and the old one is then free for anyone.'
				]
			},
			{
				id: 'passkeys',
				name: 'Passkeys',
				says: [
					'You sign in with your fingerprint, your face or your screen lock. There is no password to remember.',
					'We keep a random number, your name and the public half of your passkey. With each run you put on the board we also keep its score, when it was played and the letters you typed, so it can be checked. Nothing else about you.'
				]
			},
			{
				id: 'checks',
				name: 'Fair play',
				says: [
					'Our server plays every run again from its letters and works out the score itself. A very unusual run waits until someone has looked at it.',
					'Without a connection you can still play. The run then only counts in your browser.'
				]
			}
		]
	},
	{
		id: 'keys',
		name: 'Keys',
		about: 'Everything can be done without a mouse.',
		entries: [
			{
				id: 'playing',
				name: 'While playing',
				says: ['Type the letters. There is no need for a space or Enter after a word.'],
				facts: [
					['Backspace', 'Lets go of a word'],
					['Escape', 'Stops the game, and carries on again']
				]
			},
			{
				id: 'choosing',
				name: 'In menus',
				says: [
					'Type a word to choose it, whether it is on the menu or on a charm. On a phone, tap it.',
					'Rest the mouse on something to read more about it, or hold it down with a finger.'
				],
				facts: [
					['Arrows', 'Walk between the choices'],
					['Enter', 'Chooses']
				]
			}
		]
	}
];
