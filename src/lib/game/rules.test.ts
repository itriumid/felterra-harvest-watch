import { test, assert } from 'vitest';
import { makeNight, TALES } from './nights.ts';
import { WORDS } from './words.ts';
import {
	newRun,
	step,
	announce,
	moving,
	type,
	letGo,
	choose,
	offered,
	links,
	promised,
	replay,
	target,
	FAR,
	SACKS,
	SACK_WORTH,
	CHARMS,
	CHARM_AFTER,
	ECHO_RESTS,
	rebuild,
	MOST,
	MOST_SENT,
	NOTICE,
	CHOOSING,
	RULES,
	type Charm,
	type Run
} from './rules.ts';
import { makeTypist, play } from './typists.ts';

const say = (run: Run, word: string) => [...word].map((letter) => type(run, letter)).at(-1);
/** A run with these words on the screen, the first nearest. */
function withWords(...words: string[]) {
	const run = newRun(makeNight(1));
	run.guests = words.map((word, index) => ({
		id: index + 1,
		kind: 'crow',
		word,
		lane: 0,
		at: 500 + index * 50,
		said: 0
	}));
	run.nextId = 50;
	return run;
}

test('the same letters score what they always did, or RULES has gone up', () => {
	// When this fails on purpose, raise RULES in rules.ts and write the new scores here.
	const scores = [1, 2, 3].flatMap((seed) =>
		(['keyboard', 'touch'] as const).map(
			(pace) => play(makeNight(seed), { pace, speed: 50, habit: 'chainer', seed }).score
		)
	);
	assert.deepEqual(
		{ rules: RULES, scores },
		{ rules: 6, scores: [27985, 44908, 58633, 29550, 32845, 34040] }
	);
});

test('words are lowercase letters, and none is listed twice', () => {
	const all = Object.values(WORDS).flat();
	for (const word of all) assert.match(word, /^[a-z]{2,}$/, word);
	assert.deepEqual(
		all.filter((word, index) => all.indexOf(word) !== index),
		[]
	);
	for (const tale of TALES) assert.match(tale.sentence, /^[a-z]{2,}( [a-z]{2,})*$/);
});

test('a night is the same for everyone, and another number is another night', () => {
	assert.deepEqual(makeNight(39), makeNight(39));
	assert.notDeepEqual(makeNight(39).scenes, makeNight(42).scenes);
});

test('no word comes back soon, and no two in sight begin the same way whole', () => {
	for (let seed = 0; seed < 40; seed++) {
		const run = newRun(makeNight(seed), 'keyboard', seed % 2 === 0);
		const typist = makeTypist({ speed: 60, habit: 'chainer', seed });
		let last = 0;
		while (run.phase !== 'over') {
			step(run);
			run.events.length = 0;
			typist(run);
			if (run.nextId === last) continue;
			last = run.nextId;
			const words = run.guests.map((guest) => guest.word);
			for (const word of words)
				for (const other of words)
					assert.ok(word === other || !word.startsWith(other), `${word} and ${other}`);
			assert.equal(new Set(words).size, words.length);
		}
		run.heard.forEach((word, index) =>
			assert.ok(!run.heard.slice(Math.max(0, index - 60), index).includes(word), word)
		);
	}
});

test('when nobody can carry the chain on, the next guest does, and soon', () => {
	for (let seed = 0; seed < 60; seed++) {
		const run = newRun(makeNight(seed));
		Object.assign(run, { next: 2, wait: 300, links: 3, chain: ['reed'] });
		run.guests = [{ id: 90, kind: 'crow', word: 'owl', lane: 0, at: 600, said: 0 }];
		for (let ticks = 0; ticks < 30; ticks++) step(run);
		assert.equal(run.guests.at(-1)!.word[0], 'd');
		assert.isAbove(run.wait, 260, 'whoever comes after waits as long as before');
	}
});

/** A run with nobody left in this scene. */
function atTheEndOf(scene: number, endless = false) {
	const run = newRun(makeNight(1), 'keyboard', endless);
	Object.assign(run, { scene, next: 99, links: 5, chain: ['reed'] });
	return run;
}

test('the swarm takes no rice, breaks no chain, and passes on into dawn', () => {
	const run = atTheEndOf(6);
	step(run);
	assert.equal(run.swarm, 20);
	while (!run.guests.length) step(run);
	run.guests[0].word = 'owl'; // it doesn't follow
	say(run, 'owl');
	assert.equal(run.links, 5);
	assert.deepEqual(run.chain, ['reed'], 'a word with d still carries it on');
	assert.equal(run.score, 30, 'it pays only for itself');
	while (!run.guests.length) step(run);
	run.guests[0].word = 'reef'; // this does, after "her"
	run.chain = ['her'];
	say(run, 'reef');
	assert.equal(run.links, 6);
	assert.equal(run.score, 30 + 40 * 6);
	run.events.length = 0;
	while (run.phase === 'playing') step(run);
	assert.equal(run.events.filter((event) => event.type === 'passed').length, 18);
	assert.ok(!run.events.some((event) => event.type === 'stole' || event.type === 'turned'));
	assert.equal(run.dawn, true);
	assert.equal(run.sacks, SACKS);
	assert.equal(run.links, 6);
	assert.equal(run.score, 30 + 40 * 6 + SACKS * SACK_WORTH);
});

test('the swarm comes once a night, and every fifth scene of an endless telling', () => {
	const after = (endless: boolean, scenes: number) =>
		Array.from({ length: scenes }, (_, scene) => scene).filter((scene) => {
			const run = atTheEndOf(scene, endless);
			step(run);
			return run.swarm !== null;
		});
	assert.deepEqual(after(false, 7), [6]);
	assert.deepEqual(after(true, 20), [4, 9, 14, 19]);
});

test('the last guest leads every tenth scene of an endless telling', () => {
	const run = newRun(makeNight(1), 'keyboard', true);
	const led: number[] = [];
	for (let scene = 1; scene < 30; scene++) {
		Object.assign(run, { next: 99, guests: [], swarm: null, phase: 'playing' });
		while (run.scene < scene) {
			step(run);
			run.guests = [];
			if (run.phase === 'charm') choose(run, offered(run)[0]);
		}
		const leaders = run.coming.filter((coming) => coming.sentence);
		if (leaders.length) led.push(scene + 1);
		assert.isAtMost(leaders.length, 1);
	}
	assert.deepEqual(led, [10, 20, 30]);
});

test('every charm is offered before any comes back, whatever is chosen', () => {
	for (let path = 0; path < 3 ** CHARM_AFTER.length; path++) {
		const run = newRun(makeNight(path), 'keyboard', true);
		const seen = new Set<Charm>();
		let before: Charm[] = [];
		for (let stop = 0; stop < CHARM_AFTER.length; stop++) {
			run.phase = 'charm';
			const cards = offered(run);
			assert.equal(new Set(cards).size, 3);
			for (const charm of cards) {
				assert.ok(!run.charms.includes(charm));
				if (stop < 3) assert.ok(!seen.has(charm));
				assert.ok(!before.includes(charm), 'the same card twice in a row');
			}
			for (const charm of cards) seen.add(charm);
			before = cards;
			choose(run, cards[Math.floor(path / 3 ** stop) % 3]);
			if (stop === 3) assert.equal(seen.size, run.night.offers.length);
		}
	}
});

test('an endless telling goes on past dawn, and ends with the rice', () => {
	const run = play(makeNight(3), { speed: 70, habit: 'chainer', seed: 3, endless: true });
	assert.isAbove(run.scene, 7);
	assert.equal(run.dawn, false);
	assert.equal(run.sacks, 0);
	assert.equal(new Set(run.charms).size, CHARM_AFTER.length);
	const again = replay(makeNight(3), 'keyboard', run.log, true);
	assert.equal(again?.score, run.score);
	assert.notEqual(replay(makeNight(3), 'keyboard', run.log)?.score, run.score);
});

test("a word that starts with the last one's last letter carries the chain", () => {
	const run = withWords('reed', 'duck', 'kite', 'owl');
	say(run, 'reed');
	assert.ok(
		links(
			run,
			run.guests.find((guest) => guest.word === 'duck')!
		)
	);
	say(run, 'duck');
	say(run, 'kite');
	assert.equal(run.links, 3);
	assert.equal(run.score, 40 + 80 + 120);
	say(run, 'owl');
	assert.equal(run.links, 1);
	assert.equal(run.longest, 3);
});

test('what a link promises is what it pays', () => {
	for (const charms of [[], ['greedy'], ['saga'], ['greedy', 'saga']] as Charm[][]) {
		const run = withWords('reed', 'duck', 'kite', 'evening', 'gate');
		run.charms = charms;
		for (const word of ['reed', 'duck', 'kite', 'evening', 'gate']) {
			const guest = run.guests.find((one) => one.word === word)!;
			const promise = links(run, guest) ? promised(run, guest) : null;
			const before = run.score;
			say(run, word);
			if (promise) assert.equal(run.score - before, word.length * 10 * promise);
		}
	}
});

test('two words may share a first letter: the second letter tells them apart', () => {
	const run = withWords('eel', 'echo');
	type(run, 'e');
	assert.equal(target(run)?.word, 'eel');
	type(run, 'c');
	assert.equal(target(run)?.word, 'echo');
});

test('a stumble halves the word and keeps the chain', () => {
	const run = withWords('reed', 'duck');
	say(run, 'reed');
	type(run, 'd');
	assert.equal(type(run, 'x'), 'miss');
	say(run, 'uck');
	assert.equal(run.links, 2);
	assert.equal(run.score, 40 + 40);
});

test('letting go starts the word over', () => {
	const run = withWords('reed');
	type(run, 'r');
	letGo(run);
	assert.equal(run.typed, '');
	assert.equal(say(run, 'reed'), 'word');
});

test('a guest who reaches the granary takes a sack, and the last sack ends the night', () => {
	const run = withWords('reed');
	run.guests[0].at = 0.1;
	type(run, 'r');
	step(run);
	assert.equal(run.sacks, SACKS - 1);
	assert.equal(run.typed, '');
	run.sacks = 1;
	run.guests = [{ id: 9, kind: 'crow', word: 'duck', lane: 0, at: 0.1, said: 0 }];
	step(run);
	assert.equal(run.phase, 'over');
	assert.equal(run.dawn, false);
});

test("the finale's sentence is said word by word, and always carries on", () => {
	const run = withWords('reed');
	run.guests = [
		{
			id: 1,
			kind: 'rhino',
			word: 'nobody',
			sentence: ['nobody', 'owns'],
			lane: 0,
			said: 0,
			at: 500
		}
	];
	say(run, 'nobody');
	assert.equal(run.guests[0].word, 'owns');
	assert.ok(run.guests[0].at > 500);
	say(run, 'owns');
	assert.equal(run.guests.length, 0);
	assert.equal(run.links, 1, 'the whole sentence is one link');
});

test('each charm does what it says', () => {
	assert.deepEqual([...makeNight(1).offers].sort(), Object.keys(CHARMS).sort());
	let run = withWords('reed');
	run.charms = ['scarecrow'];
	run.scarecrows = 1;
	run.guests[0].at = 0.1;
	step(run);
	assert.equal(run.sacks, SACKS);

	run = withWords('reed', 'robin');
	run.charms = ['echo'];
	say(run, 'reed');
	assert.equal(run.guests.length, 0);
	assert.equal(run.listeners.length, 2);

	run = withWords('reed', 'robin', 'rice', 'rope');
	run.charms = ['echo'];
	say(run, 'reed');
	say(run, 'rice');
	assert.equal(run.guests.length, 1, 'it rests after an echo');
	for (let ticks = 0; ticks < ECHO_RESTS; ticks++) step(run);
	run.guests = withWords('duck', 'dune').guests;
	say(run, 'duck');
	assert.equal(run.guests.length, 0, 'and answers again after that');

	run = withWords('reed', 'duck', 'owl', 'tin');
	run.charms = ['knot'];
	run.knot = true;
	for (const word of ['reed', 'duck', 'owl']) say(run, word);
	assert.equal(run.links, 3);
	say(run, 'tin');
	assert.equal(run.links, 1);

	run = withWords('reed', 'duck', 'kite', 'eel', 'lamb');
	run.charms = ['greedy'];
	for (const word of ['reed', 'duck', 'kite', 'eel', 'lamb']) say(run, word);
	assert.equal(run.score, 40 + 80 + 120 + 3 * 4 * 1.5 * 10 + 4 * 5 * 1.5 * 10);

	run = withWords('reed', 'duck', 'owl');
	run.charms = ['gong'];
	run.links = 2;
	run.chain = ['er'];
	say(run, 'reed');
	const before = run.guests[1].at;
	say(run, 'duck');
	assert.ok(run.guests[0].at > before);

	run = withWords('harvest');
	run.charms = ['saga'];
	say(run, 'harvest');
	assert.equal(run.links, 2);

	run = withWords('reed');
	run.charms = ['drum'];
	type(run, 'r');
	type(run, 'x');
	say(run, 'eed');
	assert.equal(run.score, 40);

	run = withWords('reed', 'owl');
	run.charms = ['lantern'];
	run.guests[0].at = 200;
	step(run);
	const [slow, quick] = [200 - run.guests[0].at, 550 - run.guests[1].at];
	assert.ok(Math.abs(slow * 2 - quick) < 1e-9);

	run = withWords();
	run.night.offers.unshift('cakes');
	run.phase = 'charm';
	run.sacks = 2;
	choose(run, 'cakes');
	assert.equal(run.sacks, 3);

	run = withWords('reed', 'owl');
	run.charms = ['kite'];
	run.links = 7;
	run.chain = ['er'];
	say(run, 'owl');
	assert.equal(run.links, 3);

	// The words of the links that are left stay on the thread, and no others.
	for (const [length, kept] of [
		[9, 3],
		[4, 1],
		[2, 0]
	]) {
		run = withWords('owl');
		run.charms = ['kite'];
		const chain = Array.from({ length }, (_, index) => `${index}er`);
		Object.assign(run, { links: length, chain });
		say(run, 'owl');
		assert.deepEqual(run.chain, [...chain.slice(0, kept), 'owl']);
		assert.equal(run.links, kept + 1);
	}
});

test('charms are offered three at a time, and none is offered twice in a night', () => {
	const run = newRun(makeNight(5));
	const seen: Charm[] = [];
	for (let pick = 0; pick < 3; pick++) {
		run.phase = 'charm';
		assert.equal(offered(run).length, 3);
		seen.push(...offered(run));
		assert.equal(choose(run, 'nothing' as Charm), false);
		assert.equal(choose(run, offered(run)[1]), true);
	}
	assert.equal(new Set(seen).size, seen.length);
});

test("a recorded run plays back to the same score, and a tampered one doesn't", () => {
	for (const pace of ['keyboard', 'touch'] as const)
		for (let seed = 1; seed <= 12; seed++) {
			const night = makeNight(seed);
			const run = play(night, {
				speed: 25 + seed * 6,
				habit: seed % 2 ? 'chainer' : 'nearest',
				seed,
				pace
			});
			const again = replay(night, pace, JSON.parse(JSON.stringify(run.log)));
			assert.ok(again);
			assert.equal(again.score, run.score);
			assert.equal(again.tick, run.tick);
			assert.deepEqual(again.listeners, run.listeners);
			const cut = replay(
				night,
				pace,
				run.log.filter((_, index) => index % 9)
			);
			assert.notEqual(cut?.score, run.score);
		}
});

test('a run that was left goes on from the same moment', () => {
	for (const endless of [false, true])
		for (const share of [0.1, 0.4, 0.75]) {
			const night = makeNight(7);
			const whole = play(night, { speed: 50, habit: 'chainer', seed: 7, endless });
			const until = Math.floor(whole.tick * share);
			const run = rebuild(
				night,
				'keyboard',
				whole.log.filter(([tick]) => tick <= until),
				{ endless, until }
			);
			assert.ok(run);
			assert.equal(run.tick, until);
			for (const [tick, what, charm] of whole.log.filter(([tick]) => tick > until)) {
				while (run.tick < tick) step(run);
				if (what === 'charm') choose(run, charm!);
				else if (what === '-') letGo(run);
				else type(run, what);
			}
			while (run.phase === 'playing') step(run);
			assert.equal(run.score, whole.score);
			assert.deepEqual(run.log, whole.log);
		}
});

test('a thin crowd brings guests sooner, but not once someone has come some way in', () => {
	const arrives = (at: number) => {
		const run = withWords('reed');
		Object.assign(run, { next: 1, wait: 200 });
		run.guests[0].at = at;
		let ticks = 0;
		while (run.guests.length < 2) {
			step(run);
			ticks++;
		}
		return ticks;
	};
	assert.ok(arrives(900) < 30);
	assert.ok(arrives(400) > 150);
});

test("a link makes everyone stop to listen, and a word that breaks the chain doesn't", () => {
	const moves = (word: string) => {
		const run = withWords('reed', word, 'tin');
		say(run, 'reed');
		say(run, word);
		const before = run.guests[0].at;
		step(run);
		return run.guests[0].at !== before;
	};
	assert.equal(moves('duck'), false);
	assert.equal(moves('owl'), true);
});

test('no chain pays more than its limit', () => {
	const run = withWords('reed');
	run.links = 30;
	run.chain = ['er'];
	say(run, 'reed');
	assert.equal(run.score, 40 * MOST);
	assert.ok(FAR > 0);
});

test('every letter that words often end in has plenty of words to carry on with', () => {
	const all = Object.values(WORDS).flat();
	const starts = (letter: string) => all.filter((word) => word[0] === letter).length;
	const ends = Object.entries(Object.groupBy(all, (word) => word.slice(-1))).filter(
		([, words]) => words!.length > all.length / 50
	);
	for (const [letter] of ends)
		assert.ok(starts(letter) >= 15, `only ${starts(letter)} words start with ${letter}`);
});

/** Two typists against each other. A guest one of them sends takes a moment to get across. */
function playMatch(seed: number, speeds: [number, number]) {
	const LATE = 12;
	const sides = speeds.map((speed, index) => ({
		run: newRun(makeNight(seed), 'keyboard', false, true),
		typist: makeTypist({ speed, habit: 'chainer', seed: seed * 2 + index }),
		coming: [] as number[]
	}));
	for (let tick = 1; sides.every(({ run }) => run.phase !== 'over'); tick++)
		sides.forEach(({ run, typist, coming }, index) => {
			step(run);
			while (coming[0] <= tick) {
				coming.shift();
				announce(run);
			}
			typist(run);
			for (const event of run.events.splice(0))
				if (event.type === 'send') sides[1 - index].coming.push(tick + LATE);
		});
	return sides.map(({ run }) => run);
}

test('in a match, every fourth link sends a guest across, or turns one back first', () => {
	const run = withWords('reed', 'duck');
	run.match = newRun(makeNight(1), 'keyboard', false, true).match;
	Object.assign(run, { links: 3, chain: ['er'] });
	announce(run);
	say(run, 'reed');
	assert.deepEqual(run.match, { due: [], choosing: 0, sent: 0, turned: 1 });
	run.links = 7;
	say(run, 'duck');
	assert.equal(run.match!.sent, 1);
	assert.deepEqual(
		run.events.map((event) => event.type).filter((what) => ['return', 'send'].includes(what)),
		['return', 'send']
	);
});

test('sent guests come after their notice, two at most, and pay nothing', () => {
	const run = newRun(makeNight(1), 'keyboard', false, true);
	run.wait = 1e6;
	for (let sent = 0; sent < 3; sent++) announce(run);
	for (let ticks = 1; ticks < NOTICE; ticks++) step(run);
	assert.equal(run.guests.length, 0);
	for (let ticks = 0; ticks < 10; ticks++) step(run);
	assert.equal(run.guests.filter((guest) => guest.sent).length, MOST_SENT);
	say(run, run.guests[0].word);
	assert.equal(run.score, 0);
	assert.equal(run.links, 1);
	step(run);
	assert.equal(run.guests.length, MOST_SENT, 'the one who waited comes in');
	assert.deepEqual(run.match!.due, []);
});

test('a match waits for nobody who chooses, and takes the first upgrade for them', () => {
	const run = newRun(makeNight(1), 'keyboard', false, true);
	Object.assign(run, { next: 99 });
	step(run);
	assert.equal(run.phase, 'charm');
	const [first] = offered(run);
	for (let ticks = 1; ticks < CHOOSING; ticks++) step(run);
	assert.equal(run.phase, 'charm');
	step(run);
	assert.equal(run.phase, 'playing');
	assert.deepEqual(run.charms, [first]);
	assert.equal(run.tick, CHOOSING + 1);
});

test('a match plays back the same, whoever was sent and however an upgrade was chosen', () => {
	for (let seed = 1; seed <= 12; seed++)
		for (const run of playMatch(seed, [45 + seed * 3, 60])) {
			const again = rebuild(makeNight(seed), 'keyboard', JSON.parse(JSON.stringify(run.log)), {
				match: true,
				until: run.tick
			});
			assert.ok(again);
			assert.equal(again.score, run.score);
			assert.equal(again.tick, run.tick);
			assert.equal(again.phase, run.phase);
			assert.deepEqual(again.match, run.match);
			assert.equal(moving(again), moving(run));
		}
});
