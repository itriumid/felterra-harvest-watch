// Harvest Watch's rules, apart from drawing, sound and the page, so a test or a server can run them.
// Time moves in ticks, 60 a second. The same night, the same pace and the same recorded letters
// always end in the same score: that's what lets a server check one.

import { chooseWord, makeScene, roll, type Coming, type Kind, type Night } from './nights.ts';

export type Pace = 'keyboard' | 'touch';
export type Charm = keyof typeof CHARMS;
export interface Guest extends Pick<Coming, 'kind' | 'sentence' | 'lane'> {
	id: number;
	word: string;
	/** How far they still have to go. */
	at: number;
	/** How much of their sentence has been told. */
	said: number;
	/** The other storyteller sent them over, in a match. Their word pays nothing. */
	sent?: boolean;
}
/** What a match adds to a run. */
export interface Match {
	/** Guests on their way from the other stage, each with the ticks until they may walk in. */
	due: number[];
	/** Ticks left to choose an upgrade, because a match waits for nobody. */
	choosing: number;
	/** How many this run has sent across, and how many it turned back before they came in. */
	sent: number;
	turned: number;
}
/** Something that happened, for the page to show and play. The rules never read these. */
export type Happening =
	| { type: 'miss'; letter: string }
	| { type: 'gong' | 'charm' | 'swarm' | 'dawn' | 'empty' }
	| { type: 'word'; id: number; word: string; worth: number; links: number; linked: boolean }
	| { type: 'broke'; links: number; kept: number }
	| { type: 'lit'; charm: Charm }
	| { type: 'echo'; id: number; word: string; worth: number }
	| { type: 'sat'; id: number; kind: Kind }
	| { type: 'turned' | 'stole' | 'passed'; id: number }
	| { type: 'send' | 'return' | 'announced' }
	| { type: 'scene'; scene: number };
/**
 * A letter, "-" for letting go of a word, "guest" for one the other storyteller sent, or a charm that
 * was chosen; each at its tick.
 */
export type Entry = [tick: number, letter: string] | [tick: number, what: 'charm', charm: Charm];
export interface Run {
	night: Night;
	pace: Pace;
	/** Scene after scene until the granary is empty, with no dawn. */
	endless: boolean;
	/** Only while two storytellers play each other. */
	match: Match | null;
	tick: number;
	phase: 'playing' | 'charm' | 'over';
	scene: number;
	coming: Coming[];
	/** Crows of the swarm still to come, or null when there's no swarm. */
	swarm: number | null;
	/** Which of the scene's guests comes next. */
	next: number;
	wait: number;
	/** Ticks the last guest came early by, which the next one waits on top. */
	early: number;
	guests: Guest[];
	/** Every word so far, and where the draw of the next one stands. */
	heard: string[];
	luck: { state: number };
	typed: string;
	sloppy: boolean;
	chain: string[];
	links: number;
	longest: number;
	score: number;
	sacks: number;
	listeners: Kind[];
	correct: number;
	misses: number;
	charms: Charm[];
	scarecrows: number;
	knot: boolean;
	/** Ticks until Echo can answer again. */
	rest: number;
	hush: number;
	dawn: boolean;
	log: Entry[];
	events: Happening[];
	nextId: number;
}

/**
 * Goes up by one whenever the same letters could score differently: a change here, in the words, or in
 * how a night is made. The server refuses runs played by other rules. A test notices a missed one.
 */
export const RULES = 6;
/** The first rules whose scores compare with today's. The boards leave out runs from before. */
export const COMPARES_SINCE = 5;
export const TICKS = 60;
/** The way a guest walks: from FAR, where they come in, down to 0, the granary's door. */
export const FAR = 1000;
export const SACKS = 4;
export const SACK_WORTH = 400;
/** A word pays as many times over as its chain is long, up to this. */
export const MOST = 20;
/** Ticks everyone stops to listen when a word carries the chain on. */
export const HUSH = 45;
/** Charms are offered after these scenes, counted from 0. Only an endless telling gets to the last two. */
export const CHARM_AFTER = [0, 2, 4, 7, 10];
/** How often a new guest's word follows one that's in sight, when the chain doesn't need them more. */
const LINKED = 0.8;
/** With nobody left to carry the chain on, the next guest hurries, unless someone is this near. */
const NEAR = 0.25;
/** How soon a guest who hurries comes. */
const SOON = 24;

// Once a night, after its last guest, a whole flock passes over at once, more than anyone can answer.
// It's all to win: they take no rice, and a word that doesn't follow leaves the chain as it was and
// pays only for itself. An endless telling has no last guest, so there it comes every few scenes.
export const SWARM_EVERY = 5;
const FLOCK = 14;
export const LARGEST_FLOCK = 20;
const FLOCK_APART = 22;
/** Seconds the flock takes to reach the granary. */
const FLOCK_CROSSING = 5;
export const PAUSE = 110;
/** Guests to keep in sight, for whoever types fast enough to clear the field. */
const COMPANY = 3;
/** The gong sounds every time a chain grows by this much, and sends everyone this far back. */
export const GONG = 4;
const GONG_SENDS = 130;
/** How long a chain the greedy granary asks for, and how many times over it pays then. */
export const GREEDY = 4;
const GREEDY_PAYS = 1.5;
/** Ticks Echo rests once it has answered. */
export const ECHO_RESTS = 3 * TICKS;
/** In a match, a chain sends a guest to the other stage every time it grows by this much. */
export const SENDS = 4;
/** Ticks between hearing of a sent guest and seeing them, which is the time to turn them back. */
export const NOTICE = 3 * TICKS;
/** No more sent guests than this are on a stage at once. The others wait their turn. */
export const MOST_SENT = 2;
/** Ticks to choose an upgrade in a match. After that it's the first one. */
export const CHOOSING = 10 * TICKS;
/** The lantern's light reaches this far from the granary. */
export const LIT = 320;

/** Seconds each kind takes to reach the granary, before the scenes quicken. */
export const CROSSING: Record<Kind, number> = { crow: 17, monkey: 23, boar: 36, rhino: 46 };
/** How many sacks each kind leaves with. */
export const TAKES: Record<Kind, number> = { crow: 1, monkey: 1, boar: 1, rhino: 2 };
/** How far one finished word of the finale's sentence sends its guest back. */
const TAKEN_ABACK = 34;
/** Thumbs are slower: guests walk and arrive at this share of the pace. */
export const PACE: Record<Pace, number> = { keyboard: 1, touch: 0.68 };

export const CHARMS = {
	scarecrow: {
		name: 'The Scarecrow',
		does: 'Turns away the next two guests who reach the granary.'
	},
	echo: {
		name: 'Echo',
		does: 'A word also wins another guest whose word starts with the same letter, for the same pay. Then it rests for three seconds.'
	},
	knot: { name: 'Loose Knot', does: 'Forgives one broken chain in every scene.' },
	greedy: {
		name: 'Greedy Granary',
		does: 'Chains of four or more pay one and a half times as much. Costs one sack now.'
	},
	gong: { name: 'The Gong', does: 'Every fourth link sends everyone back a good way.' },
	saga: { name: 'Long Saga', does: 'Words of seven letters or more count as two links.' },
	drum: { name: 'Steady Drum', does: 'A wrong letter no longer halves what a word pays.' },
	lantern: {
		name: 'Firefly Lantern',
		does: "Guests walk at half speed once they're near the granary."
	},
	cakes: { name: 'Rice Cakes', does: 'One lost sack comes back at the start of every scene.' },
	kite: { name: 'Kite String', does: 'A broken chain keeps a third of its links.' }
};

export function newRun(night: Night, pace: Pace = 'keyboard', endless = false, match = false): Run {
	return {
		night,
		pace,
		endless,
		match: match ? { due: [], choosing: 0, sent: 0, turned: 0 } : null,
		tick: 0,
		phase: 'playing',
		scene: 0,
		coming: night.scenes[0],
		swarm: null,
		next: 0,
		wait: PAUSE,
		early: 0,
		guests: [],
		heard: [],
		luck: { state: night.seed >>> 0 },
		typed: '',
		sloppy: false,
		chain: [],
		links: 0,
		longest: 0,
		score: 0,
		sacks: SACKS,
		listeners: [],
		correct: 0,
		misses: 0,
		charms: [],
		scarecrows: 0,
		knot: false,
		rest: 0,
		hush: 0,
		dawn: false,
		log: [],
		events: [],
		nextId: 1
	};
}

const has = (run: Run, charm: Charm) => run.charms.includes(charm);
/** Has this charm done all it can for now? */
export const spent = (run: Run, charm: Charm) =>
	(charm === 'scarecrow' && !run.scarecrows) ||
	(charm === 'knot' && !run.knot) ||
	(charm === 'echo' && run.rest > 0);
export const lastLetter = (run: Run) => run.chain.at(-1)?.at(-1) ?? null;
/** Would this guest's word carry the chain on? A sentence always follows on from itself. */
export const links = (run: Run, guest: Guest) =>
	run.links > 0 && (guest.word[0] === lastLetter(run) || (!!guest.sentence && guest.said > 0));
export const multiplier = (run: Run, count = run.links) =>
	Math.min(MOST, Math.max(1, count)) * (has(run, 'greedy') && count >= GREEDY ? GREEDY_PAYS : 1);
/** How many links a guest's word adds. However long a sentence is, all of it is one link. */
const weight = (run: Run, { word, sentence, said }: Guest) =>
	sentence && said ? 0 : has(run, 'saga') && word.length >= 7 ? 2 : 1;
/** How many times over this guest's word would pay if it were finished next, carrying the chain on. */
export const promised = (run: Run, guest: Guest) => multiplier(run, run.links + weight(run, guest));

/** The guest being typed: the nearest whose word starts with what's typed so far. */
export function target(run: Run, typed = run.typed): Guest | null {
	if (!typed) return null;
	let nearest: Guest | null = null;
	for (const guest of run.guests)
		if (guest.word.startsWith(typed) && (!nearest || guest.at < nearest.at)) nearest = guest;
	return nearest;
}

/** One letter. Returns "hit", "word", "miss" or "ignored". */
export function type(run: Run, letter: string): 'hit' | 'word' | 'miss' | 'ignored' {
	if (run.phase !== 'playing') return 'ignored';
	run.log.push([run.tick, letter]);
	const typed = run.typed + letter;
	const guest = target(run, typed);
	if (!guest) {
		run.misses++;
		if (run.typed) run.sloppy = true;
		run.events.push({ type: 'miss', letter });
		return 'miss';
	}
	run.typed = typed;
	run.correct++;
	if (typed !== guest.word) return 'hit';
	finish(run, guest);
	return 'word';
}

/** Lets go of the word being typed. */
export function letGo(run: Run) {
	if (run.phase !== 'playing' || !run.typed) return;
	run.log.push([run.tick, '-']);
	run.typed = '';
	run.sloppy = false;
}

/** Says that a charm just did its work, so it can be seen doing it. */
const lit = (run: Run, charm: Charm) => run.events.push({ type: 'lit', charm });

function finish(run: Run, guest: Guest) {
	const { word } = guest;
	const linked = links(run, guest);
	const spared = !linked && run.links > 0 && run.swarm !== null;
	let forgiven = false;
	if (run.links && !linked && !spared && has(run, 'knot') && run.knot) {
		run.knot = false;
		forgiven = true;
		lit(run, 'knot');
	}
	if (!linked && !forgiven && !spared) {
		const kept = has(run, 'kite') ? Math.floor(run.links / 3) : 0;
		if (run.links > 1) run.events.push({ type: 'broke', links: run.links, kept });
		if (kept) lit(run, 'kite');
		// The first of its words stay too, as many as the links that are left.
		run.chain = run.chain.slice(0, Math.ceil((run.chain.length * kept) / (run.links || 1)));
		run.links = kept;
	}
	const before = run.links;
	const added = spared ? 0 : weight(run, guest);
	run.links += added;
	if (before && added) run.hush = HUSH;
	// A spared word isn't part of the chain, so the letter it needs next stays the same.
	if (!spared) run.chain.push(word);
	run.longest = Math.max(run.longest, run.links);
	// A stumble on the way halves the word, but doesn't break the chain.
	const halved = run.sloppy && !has(run, 'drum');
	const worth = guest.sent
		? 0
		: Math.round((word.length * 10 * (spared ? 1 : multiplier(run))) / (halved ? 2 : 1));
	run.score += worth;
	run.events.push({
		type: 'word',
		id: guest.id,
		word,
		worth,
		links: run.links,
		linked: linked || forgiven
	});
	if (run.sloppy && !halved) lit(run, 'drum');
	if (has(run, 'greedy') && run.links >= GREEDY && !spared) lit(run, 'greedy');
	if (added > 1) lit(run, 'saga');
	run.typed = '';
	run.sloppy = false;
	if (has(run, 'gong') && Math.floor(run.links / GONG) > Math.floor(before / GONG)) {
		for (const other of run.guests) other.at = Math.min(FAR, other.at + GONG_SENDS);
		run.events.push({ type: 'gong' });
		lit(run, 'gong');
	}
	if (run.match && Math.floor(run.links / SENDS) > Math.floor(before / SENDS)) send(run, run.match);
	if (guest.sentence && ++guest.said < guest.sentence.length) {
		guest.word = guest.sentence[guest.said];
		guest.at = Math.min(FAR, guest.at + TAKEN_ABACK);
		return;
	}
	seat(run, guest);
	if (has(run, 'echo') && !run.rest) {
		const other = run.guests
			.filter((one) => !one.sentence && one.word[0] === word[0])
			.sort((first, second) => first.at - second.at)[0];
		if (other) {
			const same = other.sent ? 0 : other.word.length * 10 * (spared ? 1 : multiplier(run));
			run.score += same;
			run.rest = ECHO_RESTS;
			run.events.push({ type: 'echo', id: other.id, word: other.word, worth: same });
			lit(run, 'echo');
			seat(run, other);
		}
	}
}

/** A long chain helps its own stage first: it turns back a guest on the way here, or sends one across. */
function send(run: Run, match: Match) {
	const back = match.due.shift() !== undefined;
	match[back ? 'turned' : 'sent']++;
	run.events.push({ type: back ? 'return' : 'send' });
}

/** The other storyteller sent a guest. They're announced now and walk in a little later. */
export function announce(run: Run) {
	if (!run.match || run.phase === 'over') return false;
	run.log.push([run.tick, 'guest']);
	run.match.due.push(NOTICE);
	run.events.push({ type: 'announced' });
	return true;
}

function seat(run: Run, guest: Guest) {
	run.guests = run.guests.filter((one) => one !== guest);
	run.listeners.push(guest.kind);
	run.events.push({ type: 'sat', id: guest.id, kind: guest.kind });
}

/** Three charms at a time. One that was passed over only comes back once there are no new ones left. */
export function offered({ night, charms }: Run) {
	const first = charms.length * 3;
	if (first + 3 <= night.offers.length) return night.offers.slice(first, first + 3);
	const seen = Math.floor(night.offers.length / 3) * 3;
	const left = [...night.offers.slice(seen), ...night.offers.slice(0, seen)].filter(
		(charm) => !charms.includes(charm)
	);
	// The last time brings those the time before left out.
	return charms.length * 3 === seen ? left.slice(0, 3) : left.slice(-3);
}

export function choose(run: Run, charm: Charm) {
	if (run.phase !== 'charm' || !offered(run).includes(charm)) return false;
	run.log.push([run.tick, 'charm', charm]);
	take(run, charm);
	return true;
}

function take(run: Run, charm: Charm) {
	run.charms.push(charm);
	if (charm === 'scarecrow') run.scarecrows = 2;
	if (charm === 'greedy') run.sacks = Math.max(1, run.sacks - 1);
	run.phase = 'playing';
	openScene(run);
}

function openScene(run: Run) {
	run.scene++;
	run.coming =
		run.endless && run.scene >= run.night.scenes.length - 1
			? makeScene(run.night.seed, run.scene, run.night.tale)
			: run.night.scenes[run.scene];
	run.next = 0;
	run.wait = PAUSE;
	run.knot = has(run, 'knot');
	run.events.push({ type: 'scene', scene: run.scene });
	if (has(run, 'cakes') && run.sacks < SACKS) {
		run.sacks++;
		lit(run, 'cakes');
	}
}

function finishNight(run: Run, dawn: boolean) {
	run.phase = 'over';
	run.dawn = dawn;
	if (dawn) run.score += run.sacks * SACK_WORTH;
	run.events.push({ type: dawn ? 'dawn' : 'empty' });
}

/** Does anyone in sight carry the chain on, or will they once the word being typed is done? */
function carried(run: Run, letter: string | null) {
	return run.guests.some(
		(guest) => guest.word[0] === letter || (!!guest.sentence && guest.said > 0)
	);
}
/** The letter the chain needs next: after the word being typed, if there is one. */
const needed = (run: Run) => target(run)?.word.at(-1) ?? (run.links ? lastLetter(run) : null);

/** Someone comes in, with a word that carries the chain on if nobody else has one. */
function arrive(run: Run, coming: Pick<Coming, 'kind' | 'lane' | 'sentence'>, sent = false) {
	const { kind, lane, sentence } = coming;
	const random = () => roll(run.luck);
	let word = sentence?.[0];
	if (kind !== 'rhino') {
		const letter = needed(run);
		const follow = random() < LINKED;
		const letters =
			letter && !carried(run, letter)
				? [letter]
				: follow
					? [...new Set(run.guests.map((guest) => guest.word.slice(-1)))]
					: [];
		// The words still to come of a sentence in sight count too.
		const sight = run.guests.flatMap((guest) => [
			guest.word,
			...(guest.sentence?.slice(guest.said) ?? [])
		]);
		word = chooseWord(kind, letters, { heard: run.heard, sight, random });
		run.heard.push(word);
	}
	const guest: Guest = { kind, lane, sentence, word: word!, id: run.nextId++, at: FAR, said: 0 };
	run.guests.push(sent ? { ...guest, sent } : guest);
}

/** Sent guests come nearer, and walk in once there's room. They stay out of the swarm's way. */
function welcome(run: Run, match: Match) {
	match.due = match.due.map((ticks) => Math.max(0, ticks - 1));
	if (run.swarm !== null || match.due[0] !== 0) return;
	if (run.guests.filter((guest) => guest.sent).length >= MOST_SENT) return;
	match.due.shift();
	arrive(run, { kind: 'monkey', lane: run.nextId % 2 }, true);
}

/** Does time move? In a match it does while an upgrade is chosen, too. */
export const moving = (run: Run) =>
	run.phase === 'playing' || (!!run.match && run.phase === 'charm');

/** Moves time on by one tick. */
export function step(run: Run) {
	if (!moving(run)) return;
	run.tick++;
	if (run.match && run.phase === 'charm') {
		// Nobody chose in time. A replay comes to the same choice, so it isn't recorded.
		if (--run.match.choosing <= 0) take(run, offered(run)[0]);
		return;
	}
	if (run.rest) run.rest--;
	const pace = PACE[run.pace];
	const quicker = 1 + run.scene * 0.07;
	const listening = run.hush > 0;
	if (listening) run.hush--;
	// Leaving swaps in a new list, so this walk through the old one stays whole.
	for (const guest of listening ? [] : run.guests) {
		guest.at -=
			(FAR / ((run.swarm === null ? CROSSING[guest.kind] : FLOCK_CROSSING) * TICKS)) *
			pace *
			(guest.kind === 'rhino' || run.swarm !== null ? 1 : quicker) *
			(has(run, 'lantern') && guest.at < LIT ? 0.5 : 1);
		if (guest.at > 0) continue;
		const dropped = target(run) === guest;
		run.guests = run.guests.filter((one) => one !== guest);
		if (dropped) {
			run.typed = '';
			run.sloppy = false;
		}
		if (run.swarm !== null) {
			run.events.push({ type: 'passed', id: guest.id });
			continue;
		}
		if (run.scarecrows > 0) {
			run.scarecrows--;
			run.events.push({ type: 'turned', id: guest.id });
			lit(run, 'scarecrow');
			continue;
		}
		run.sacks = Math.max(0, run.sacks - TAKES[guest.kind]);
		run.events.push({ type: 'stole', id: guest.id });
		if (!run.sacks) return finishNight(run, false);
	}
	if (run.match) welcome(run, run.match);
	run.wait -= pace;
	if (run.swarm !== null) {
		if (run.swarm && run.wait <= 0) {
			run.swarm--;
			arrive(run, { kind: 'crow', lane: run.swarm % 3 });
			run.wait = FLOCK_APART;
		} else if (!run.swarm && !run.guests.length) {
			run.swarm = null;
			endScene(run);
		}
	} else if (run.next < run.coming.length) {
		// A thin crowd brings the next guest sooner, so there's a choice of words to chain. Not once
		// anyone has come some way in, though: whoever is struggling isn't sent more.
		// Whoever was sent isn't company: they come on top of the scene's own guests.
		const own = run.match ? run.guests.filter((guest) => !guest.sent) : run.guests;
		const clear = (share: number) => own.every((guest) => guest.at > FAR * share);
		if (run.next > 0 && run.wait > SOON) {
			const thin = own.length < COMPANY && clear(0.78);
			const stranded = run.links > 1 && clear(NEAR) && !carried(run, needed(run));
			// Whoever hurries only for the chain's sake leaves the rest of the scene when it was.
			if (!thin && stranded) run.early += run.wait - SOON;
			if (thin || stranded) run.wait = SOON;
		}
		if (run.wait <= 0) {
			arrive(run, run.coming[run.next++]);
			run.wait = (run.coming[run.next]?.after ?? 0) + run.early;
			run.early = 0;
		}
	} else if (!run.guests.length) {
		if (!swarms(run)) return endScene(run);
		run.swarm = Math.min(LARGEST_FLOCK, FLOCK + run.scene);
		run.wait = PAUSE;
		run.events.push({ type: 'swarm' });
	}
}

const last = (run: Run) => !run.endless && run.scene === run.night.scenes.length - 1;
/** Does the swarm come once this scene's guests are gone? */
const swarms = (run: Run) => (run.endless ? (run.scene + 1) % SWARM_EVERY === 0 : last(run));

function endScene(run: Run) {
	if (last(run)) return finishNight(run, true);
	if (!CHARM_AFTER.includes(run.scene)) return openScene(run);
	run.phase = 'charm';
	if (run.match) run.match.choosing = CHOOSING;
	run.events.push({ type: 'charm' });
}

export const accuracy = (run: Run) =>
	run.correct + run.misses ? run.correct / (run.correct + run.misses) : 1;
/** Words a minute, five letters to a word, over the time guests were on their way. */
export const wordsAMinute = (run: Run) =>
	run.tick ? run.correct / 5 / (run.tick / TICKS / 60) : 0;

/** Goes on with a run by what was recorded next, and then up to a moment. Answers whether all of it fits. */
export function playOn(run: Run, log: Entry[], until = 0) {
	for (const [tick, what, charm] of log) {
		while (run.tick < tick && moving(run)) step(run);
		if (run.tick !== tick) return false;
		if (what === 'charm') {
			if (!charm || !choose(run, charm)) return false;
		} else if (what === '-') letGo(run);
		else if (what === 'guest') {
			if (!announce(run)) return false;
		} else if (type(run, what) === 'ignored') return false;
	}
	while (run.tick < until && moving(run)) step(run);
	run.events.length = 0;
	return true;
}

/** Plays a recording again up to its last letter, and then to this moment. */
export function rebuild(
	night: Night,
	pace: Pace,
	log: Entry[],
	{ endless = false, match = false, until = 0 } = {}
): Run | null {
	const run = newRun(night, pace, endless, match);
	return playOn(run, log, until) ? run : null;
}

/** Plays a recorded run again from its letters alone, the way a server would check a score. */
export function replay(night: Night, pace: Pace, log: Entry[], endless = false): Run | null {
	return rebuild(night, pace, log, { endless, until: Infinity });
}
