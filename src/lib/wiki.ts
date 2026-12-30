// What the wiki says, by chapter. Numbers come from the rules themselves, so the two can't disagree.

import { BOSS_EVERY, SCENES, TALES, type Finale, type Kind } from './game/nights.ts';
import type { Figure } from './game/puppets.ts';
import {
	CHARM_AFTER,
	CHARMS,
	CHOOSING,
	CROSSING,
	HUSH,
	LARGEST_FLOCK,
	MOST,
	MOST_SENT,
	NOTICE,
	PACE,
	SACK_WORTH,
	SACKS,
	SENDS,
	SWARM_EVERY,
	TAKES,
	TICKS,
	type Charm
} from './game/rules.ts';
import { WORDS, type WordKind } from './game/words.ts';
import { GRACE } from './match.ts';
import { RULE } from './names.ts';

export interface Entry {
	id: string;
	name: string;
	/** Paragraphs. */
	says: string[];
	charm?: Charm;
	guest?: Figure | 'swarm';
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

const walks = (kind: Kind) => {
	const walk = (pace: number) => `${Math.round(CROSSING[kind] / pace)} seconds`;
	return `${walk(PACE.keyboard)}, or ${walk(PACE.touch)} by touch`;
};
function guest(kind: WordKind, name: string, says: string[]): Entry {
	return {
		id: kind,
		name,
		guest: kind,
		says,
		facts: [
			['Words', letters(kind)],
			['Reaches the granary in', walks(kind)],
			['Leaves with', sacks(TAKES[kind])]
		]
	};
}

/** Someone who comes last. They look different and are told apart by their tales, and play the same. */
const last = (id: Finale, name: string, says: string[]): Entry => ({
	id,
	name,
	guest: id,
	says,
	facts: [
		[
			'Comes for',
			TALES.filter((tale) => tale.guest === id)
				.map((tale) => tale.title)
				.join(', ')
		],
		['Reaches the granary in', walks('rhino')],
		['Leaves with', sacks(TAKES.rhino)]
	]
});

/** What else is good to know about each charm. */
const TIPS: Record<Charm, string> = {
	scarecrow:
		'It falls over once both guests have been sent away, and the cat on its rope takes a nap. The swarm never uses it up.',
	echo: 'Look for two words that share a first letter, and tell the nearer one. Then the cat takes a nap, and it works again once they wake.',
	knot: 'Once it has been used the cat on the branch naps, until the next scene begins.',
	greedy: 'It never takes your last sack.',
	gong: 'It sounds at a chain of 4, 8, 12 and so on.',
	saga: 'With the Gong, long words make it sound sooner.',
	drum: 'The right letter still has to come next, so a slip only costs time.',
	lantern: 'Its light on the ground shows where they slow down.',
	cakes: `You never have more than ${SACKS} sacks.`,
	kite: 'Break a chain of 12 and you keep 4 links, and the new word makes it 5. The words it saved stay on the thread.'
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
		about: 'Until dawn and endless have boards of their own. A match is only between two friends.',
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
				id: 'friend',
				name: 'With a friend',
				says: [
					'Send a friend a link, and you tell the same tale at the same moment. The crowd sits between you, and more of them turn to whoever is ahead.',
					`Every ${ORDINALS[SENDS]} link of a chain sends a guest across. They are announced ${NOTICE / TICKS} seconds ahead. If one is on the way to you, your chain turns them back instead of sending one.`,
					`A sent guest pays nothing, but their word can carry your chain on. There are never more than ${MOST_SENT} of them on your stage.`,
					'Whoever runs out of rice first loses. If both stories hold until dawn, the higher score wins.',
					`A match can't be paused, and an upgrade is chosen for you after ${CHOOSING / TICKS} seconds. If your connection drops, tell on: you have ${GRACE / 1000} seconds to come back.`
				],
				facts: [['Played with', 'The same as your friend: two keyboards, or two phones']]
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
		id: 'finale',
		name: 'The last guest',
		about:
			"The one who won't sit down for a single word. They carry the last sentence of the tale, and you tell it word by word. Each word sends them back a step. However long it is, the whole sentence is one link, and it always follows on from itself. Who comes depends on the tale.",
		entries: [
			last('rhino', 'Rhino', [
				'From the forest beside the paddy, like the crow, the monkey and the boar.'
			]),
			last('rabbit', 'Moon rabbit', [
				'People see a rabbit in the moon in China, Japan, Korea, India and Mexico. In Japan and Korea it pounds rice cakes, so ours brings the mallet.'
			]),
			last('kancil', 'Kancil the mouse-deer', [
				'The small, clever one of Indonesian and Malaysian tales, best known for crossing a river on the backs of crocodiles who had lined up to be counted. The rolled palm leaf is the order to count them.',
				'Tiger falls for another of their tricks: a gong that is really a nest of hornets.'
			]),
			last('anansi', 'Anansi the spider', [
				'From the Akan people of Ghana, whose word for folk tales means spider stories. Enslaved people carried them across the sea, and they are still told in the Caribbean and America.',
				'One of them is about a pot with all the wisdom in the world. Our tale is a small one of our own about that pot.'
			]),
			last('tanuki', 'Tanuki', [
				'A real animal, the Japanese raccoon dog, and a shape-changer in stories. In Bunbuku Chagama, a tanuki becomes a tea kettle to thank whoever saved them. Our tale begins there.'
			]),
			last('toad', 'Toad', [
				'From Vietnam, where a toad leads the animals up to the sky to ask why it no longer rains, and is told that grinding their teeth will be enough next time. The leaf is in case it works.'
			]),
			last('tortoise', 'Tortoise', [
				'The trickster of many West African tales. In this one, told by the Igbo people of Nigeria, Tortoise flies to a feast on borrowed feathers under the name All of You. The way down is how the shell got its cracks.'
			]),
			last('donkey', "Nasreddin's donkey", [
				'Nasreddin is the wise fool of tales told from Turkey to Central Asia, and the donkey is there for many of them. In this one a neighbor is glad to hear that a pot had a baby, and less glad to hear that it died.'
			]),
			last('hedgehog', 'Hedgehog', [
				'From a tale of northern Germany that the Brothers Grimm wrote down in the dialect it was told in. The hedgehog and his wife look just alike, so one waits at each end of the field. In ours the hare only gets tired.'
			]),
			last('crane', 'Crane', [
				'From Japan, where a crane who was saved comes back as a person and weaves cloth to say thank you. Nobody may look while she works, and of course somebody does.'
			]),
			last('firebird', 'Firebird', [
				'From Russian tales, where someone comes for the golden apples every night and one feather is enough to light a whole room. In ours nobody goes after her with a cage.'
			])
		]
	},
	{
		id: 'charms',
		name: 'Charms',
		about: `After the ${list(nights)} scene the Elder lends you one of three. You keep it for the whole run. In endless there are two more, after the ${list(later)} scene. The village's cats put it to work. Point at one, or tap it, to read what it does. The pause screen lists them all.`,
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
					'With your passkey you also get a leaf with six recovery words. If the passkey is ever lost, they bring back your name and your runs. They work once, and then you get a new leaf. Whoever has them can take your name, so keep them to yourself.',
					'We keep a random number, your name, the public half of your passkey and a scrambled copy of your recovery words that nobody can read back. With each run you put on the board we also keep its score, when it was played and the letters you typed, so it can be checked. Nothing else about you.'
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
				says: [
					'Type the letters. There is no need for a space or Enter after a word.',
					'If the page closes in the middle of a run, the menu offers to continue it from the same moment, in the same browser. If you were online when it began, it can go on the board until 12 hours after that, unless an update has changed the rules. Otherwise it only counts in your browser.'
				],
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
