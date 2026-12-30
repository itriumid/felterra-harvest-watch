// One visit to the game: which screen is up, the run being played, and the loop that moves it on.
// The rules (`game/rules.ts`) stay plain. The run changes 60 times a second, so it isn't reactive;
// what the page shows of it is copied out when something happens.

import { goto, replaceState } from '$app/navigation';
import { resolve } from '$app/paths';
import { read, write } from './store.ts';
import { CHARMS, RULES, TICKS } from './game/rules.ts';
import {
	accuracy,
	announce,
	choose,
	letGo,
	moving,
	newRun,
	offered,
	rebuild,
	step,
	type,
	wordsAMinute
} from './game/rules.ts';
import type { Charm, Entry, Pace, Run } from './game/rules.ts';
import { makeNight, nightAt, taleOf, type Finale, type Kind, type Night } from './game/nights.ts';
import type { Shown } from './game/picture.ts';
import { makeStage, type Before, type Stage } from './game/stage.ts';
import { LANDS, type Where } from './game/trips.ts';
import type { Box, Spot } from './game/village.ts';
import * as sound from './game/sound.ts';
import * as online from './online.ts';
import { owned, type Owned } from './kit.ts';
import { board } from './board.svelte.ts';
import { friend } from './friend.svelte.ts';
import { outdated } from './told.ts';

export type Screen =
	| 'title'
	| 'friend'
	| 'board'
	| 'join'
	| 'records'
	| 'lesson'
	| 'play'
	| 'paused'
	| 'charm'
	| 'ending';

/** Where in the village each screen is. A name is asked for wherever you are. */
const PLACES: Record<Screen, Where | null> = {
	title: 'map',
	board: 'board',
	records: 'board',
	join: null,
	friend: null,
	lesson: 'learn',
	play: 'play',
	paused: 'play',
	charm: 'evening',
	ending: 'play'
};
/** The way from one screen to the next, and how many seconds it takes. */
export interface Way {
	from: Where;
	to: Where;
	lasts: number;
}

/** A finished run, as this browser keeps it. */
export interface Result {
	night: number;
	seed: number;
	pace: Pace;
	/** Missing on runs from before there was a choice. */
	endless?: boolean;
	score: number;
	longest: number;
	dawn: boolean;
	words: number;
	charms: Charm[];
}
/** A run that was left before it ended. Its letters are enough to play it again up to that moment. */
interface Unfinished {
	id: number;
	/** Which tab is playing it. Only that one may keep it or finish it. */
	tab: number;
	rules: number;
	night: number;
	seed: number;
	pace: Pace;
	endless: boolean;
	tick: number;
	log: Entry[];
	ranked: online.Ranked | null;
	/** For the menu, which doesn't play it again. */
	scene: number;
	score: number;
}
export interface Ending extends Result {
	tale: string;
	/** Who came last, or would have. */
	guest: Finale;
	closing: string;
	crowd: Kind[];
	listeners: number;
	sacks: number;
	scenes: number;
	accuracy: number;
	/** The best score before this run: on this night, or of every endless run. */
	before: number;
}

/** The lesson: each step offers the word that carries the chain on, and one that doesn't. */
const LESSON = [
	{ words: ['reed'], right: 'reed' },
	{ words: ['owl', 'duck'], right: 'duck' },
	{ words: ['kite', 'moss'], right: 'kite' },
	{ words: ['rain', 'eel'], right: 'eel' }
];
export const LESSON_STEPS = LESSON.length;

const chance = () => crypto.getRandomValues(new Uint32Array(1))[0];

class Session {
	/** How often the screen has changed. Opening the menu on the menu doesn't count. */
	turn = $state(0);
	screen = $state<Screen>('title');
	/** How this screen was reached. The page's own parts move along with the stage. */
	way = $state.raw<Way>({ from: 'map', to: 'map', lasts: 0 });
	/** On the way to a run that isn't there yet, because the server is still being asked for it. */
	off = $state(false);
	/** The whole page is going, to the wiki. Nothing on it takes its time then, or it would stay beside the wiki. */
	going = false;
	/** Goes up whenever the stage has another size, so that names and tooltips find their places again. */
	sized = $state(0);
	/** The stage is lit and the menu answers. Until then the page is only a picture of itself. */
	ready = $state(false);
	pace = $state<Pace>('keyboard');
	/** Which evening it is, and so which tale. */
	number = $state(1);
	tale = $state('');
	score = $state(0);
	links = $state(0);
	scene = $state(0);
	endless = $state(false);
	/** The run has ended, though its last moment may still be on stage. */
	over = $state(false);
	/** This run is one half of a match, so it can't wait. */
	live = $state(false);
	/** Whole seconds until a match begins, or until an upgrade is chosen for whoever doesn't. */
	seconds = $state(0);
	/** The upgrades this run has, and what each is doing. */
	kit = $state.raw<Owned[]>([]);
	offers = $state.raw<Charm[]>([]);
	/** The upgrade that was just picked, while it lights up in the village. */
	taken = $state<Charm | null>(null);
	ending = $state.raw<Ending | null>(null);
	lessonStep = $state(0);
	/** The last word in the lesson ended the chain. */
	lessonMissed = $state(false);
	/** Letters typed toward a word on a menu or a card. */
	spelled = $state('');
	learned = $state(false);
	best = $state(0);
	results = $state.raw<Result[]>([]);
	/** The run that can be continued. */
	unfinished = $state.raw<Unfinished | null>(null);
	soundOn = $state(true);
	musicOn = $state(true);

	/** The words that can be typed to choose something on this screen. */
	words = $derived.by<string[]>(() => {
		if (this.screen === 'charm') return this.offers;
		if (this.screen !== 'title') return [];
		return [
			...(this.unfinished ? ['continue'] : []),
			'play',
			'friend',
			'endless',
			'learn',
			'board',
			'wiki',
			...(this.results.length ? ['records'] : [])
		];
	});
	/** Where the board leads back to. A run that just ended is still there after a look at it. */
	origin = $state<'title' | 'ending'>('title');
	/** The night and its tale are only named while one is being told. */
	telling = $derived(['play', 'paused', 'charm', 'ending'].includes(this.screen));
	keysShown = $derived(this.pace === 'touch' && ['play', 'paused', 'lesson'].includes(this.screen));

	#flags = new URLSearchParams();
	#night: Night = makeNight(1);
	#run: Run | null = null;
	/** The server's ticket for this run, if it handed it out. */
	#ranked: online.Ranked | null = null;
	/** Tells this run from every other, and this tab from other tabs. */
	#id = 0;
	#tab = chance();
	/** How many screens there have been. */
	#shown = 0;
	/** The name was asked for from the board, and not from the ending. */
	#fromBoard = false;
	#stage: Stage | null = null;
	#spare = 0; // time not yet turned into ticks
	#typist: ((run: Run) => void) | null = null;
	#calm: MediaQueryList | null = null;
	/** Which match on this link the run belongs to. */
	#round = 0;
	/** It began as a match, so its score doesn't count anywhere. */
	#shared = false;

	/** Opens the game on this canvas. Returns what closes it again. */
	start(canvas: HTMLCanvasElement) {
		this.going = false;
		this.#flags = new URLSearchParams(location.search);
		this.#calm = matchMedia('(prefers-reduced-motion: reduce)');
		const stage = (this.#stage = makeStage(canvas, { sized: () => this.sized++ }));
		// Only at first: whoever comes back from the wiki keeps what they chose.
		if (!this.ready && matchMedia('(pointer: coarse)').matches) this.pace = 'touch';
		if (read('sound') === false) this.toggleSound(false);
		if (read('music') === false) this.toggleMusic(false);
		this.menu();

		let last = performance.now();
		let request = 0;
		const frame = (now: number) => {
			request = requestAnimationFrame(frame); // first, so one bad frame can't end the show
			// The first frame can be from before the game had even started.
			const elapsed = Math.max(0, Math.min(0.1, (now - last) / 1000));
			last = now;
			this.#advance(elapsed);
			stage.draw(this.#run, elapsed, {
				shade: this.#shade(),
				seen: this.screen === 'play' || this.screen === 'lesson',
				rival: this.live ? friend.rival && { ...friend.rival, name: friend.name } : null
			});
		};
		// The first picture is drawn at once, so the canvas is never seen empty. It doesn't wait for the
		// typefaces: words are measured on every frame, so they settle when their letters arrive.
		frame(last);
		this.ready = true;
		if (this.#flags.has('auto')) this.#playItself();
		else if (this.#flags.has('with')) this.invite(this.#flags.get('with'));
		return () => {
			this.keep();
			this.#hangUp();
			cancelAnimationFrame(request);
			stage.close();
			sound.music('quiet');
			this.#gone(); // to the wiki, which is no screen of its own
		};
	}

	menu() {
		// A page that was just opened is as new as it gets. For a moment after an update the server may
		// still hand out the old one, and it mustn't reload that over and over.
		if (this.#shown) void this.#renew();
		this.keep(); // first, while this is still the run's own night
		this.#hangUp();
		this.number = Number(this.#flags.get('night')) || nightAt(Date.now());
		this.#run = null;
		this.unfinished = this.#left();
		this.#shuffle();
		this.learned = !!read('learned');
		this.results = read<Result[]>('runs') ?? [];
		this.best = this.#bestScore();
		this.#show('title');
		sound.music('hush', 0);
		if (!this.#fixed()) online.prepare();
	}

	/** Reloads a page older than the game, while nothing is being played and nothing can be lost. */
	async #renew() {
		const shown = this.#shown + 1; // the menu, about to be shown
		if (!(await outdated())) return;
		await board.sent; // the last run may still be on its way to the board
		if (this.#shown === shown) location.reload();
	}

	choosePace(pace: Pace) {
		this.pace = pace;
		this.best = this.#bestScore();
	}

	records() {
		this.#show('records', 'records');
	}

	/** Starts a fresh telling of tonight's tale: until dawn, or until the granary is empty. */
	async begin(endless = false) {
		if (this.off) return;
		this.#hangUp();
		this.off = true;
		sound.wake();
		const from = this.#shown;
		// The way there starts at once, whoever hands out the run.
		this.#stage?.reset();
		this.#travel('play', endless ? 'endless' : 'play');
		const ranked = this.#fixed() ? null : await online.take();
		if (this.#shown !== from) return; // gone elsewhere, even if back by now
		this.#ranked = ranked;
		if (this.#ranked) {
			this.number = this.#ranked.night;
			this.best = this.#bestScore();
		}
		this.endless = endless;
		this.#shuffle(this.#ranked?.seed);
		this.#run = newRun(this.#night, this.pace, endless);
		this.#id = chance();
		this.#shared = false;
		this.tale = this.#night.tale.title;
		this.over = false;
		this.#spare = 0;
		this.#tally();
		this.#show('play');
		sound.newSong();
		sound.music('play', 0);
	}

	/** Opens a match and shows the link to it, or answers a friend's. */
	invite(words: string | null = null) {
		if (words && words !== friend.asked && !friend.knows(words)) {
			// Whoever opens the link says when they're ready. Browsers want a press before any sound, too.
			friend.asked = words;
			return this.#show('friend');
		}
		this.#round = 0;
		friend.call(words, this.pace, {
			seated: (seat) => {
				if (seat.round === this.#round && this.#run) return; // only the line was gone
				this.#round = seat.round;
				this.number = seat.night;
				this.pace = seat.pace;
				this.#shuffle(seat.seed);
				this.#run = null;
				if (seat.begins !== null) this.#meet(seat.log, seat.tick);
				else if (this.screen !== 'friend') this.#show('friend');
			},
			begins: () => this.#meet(),
			decided: () => this.#decided(),
			beat: () => document.hidden && this.#advance(0)
		});
		this.#address(friend.words);
		this.#show('friend');
	}
	/** Puts the match in the page's address, so that a reload finds it again. */
	#address(words: string | null) {
		if (new URLSearchParams(location.search).get('with') === words) return;
		if (words) replaceState(resolve(`/?with=${words}`), {});
		else replaceState(resolve('/'), {});
	}
	#hangUp() {
		if (!friend.words && !friend.asked) return;
		this.#typist = null;
		if (friend.words && !friend.verdict && !friend.closed && !this.going) friend.leave();
		else friend.hangUp();
		this.live = false;
		if (!this.going) this.#address(null);
	}

	/** Both are here. The stage is set while the last seconds go by. */
	#meet(log: Entry[] = [], tick = 0) {
		sound.wake();
		this.endless = false;
		this.#ranked = null;
		this.#shared = this.live = true;
		this.#run =
			rebuild(this.#night, this.pace, log, { match: true, until: tick }) ??
			newRun(this.#night, this.pace, false, true);
		void this.#rehearse();
		this.tale = this.#night.tale.title;
		this.over = false;
		this.ending = null;
		this.#stage?.reset();
		this.#stage?.fill(this.#run.listeners, this.#shade());
		this.#tally();
		this.#show('play');
		sound.newSong();
		sound.music('play', this.#run.scene);
		if (this.#run.phase === 'charm') this.#offer(this.#run);
	}
	/** For development: ?types=60 types in a match by itself. Only here, or it would play for people. */
	async #rehearse() {
		const speed = Number(this.#flags.get('types'));
		if (!speed || location.hostname !== 'localhost') return;
		const { makeTypist } = await import('./game/typists.ts');
		this.#typist = makeTypist({ speed, habit: 'chainer', seed: speed });
	}
	/** The match is over, for whatever reason. The last moment stays on stage a little longer. */
	#decided() {
		const run = this.#run;
		sound.music('quiet');
		if (friend.verdict?.won === friend.seat) sound.dawn();
		setTimeout(() => this.#run === run && friend.verdict && this.#show('friend'), run ? 900 : 0);
	}
	/** Whose friend has left can still tell the tale to its end. */
	finishAlone() {
		const run = this.#run;
		if (!run || run.phase === 'over') return this.menu();
		friend.hangUp();
		this.#address(null);
		this.live = false;
		run.match = null;
		this.#spare = 0;
		if (run.phase === 'charm') this.#offer(run);
		else this.resume();
	}
	/** Can it? */
	get unfinishedTale() {
		return !!this.#run && this.#run.phase !== 'over';
	}

	/** Remembers the run being played, in case the page closes. One without a letter isn't worth it. */
	keep() {
		const run = this.#run;
		if (run && this.live && !friend.verdict) return friend.keep(run);
		if (!run?.log.length || this.#flags.has('auto') || this.#shared || this.#moved()) return;
		if (!['play', 'paused', 'charm'].includes(this.screen)) return;
		const { tick, log, pace, endless, scene, score } = run;
		const kept: Unfinished = {
			id: this.#id,
			tab: this.#tab,
			rules: RULES,
			night: this.number,
			seed: run.night.seed,
			pace,
			endless,
			tick,
			log,
			ranked: this.#ranked,
			scene,
			score
		};
		write('unfinished', kept);
	}

	/** Has another tab gone on with this run? Then it's that one's to keep and to finish. */
	#moved() {
		if (this.#shared) return false; // the run that's kept is another one
		const kept = read<Unfinished>('unfinished');
		return !!this.#run && kept?.id === this.#id && kept.tab !== this.#tab;
	}

	/** Another tab changed what this browser remembers. */
	noticed() {
		if (this.#moved() && ['play', 'paused', 'charm'].includes(this.screen)) this.menu();
		else if (this.screen === 'title') this.unfinished = this.#left();
	}

	/** The run that was left, if it can still be played the same way. */
	#left() {
		const left = this.#flags.has('auto') ? null : read<Unfinished>('unfinished');
		return left?.rules === RULES ? left : null;
	}

	/** Goes on with the run that was left, from the very moment it was. */
	continue() {
		if (this.off) return;
		const left = this.#left(); // another tab may have gone further, or finished it
		if (!left) return this.menu();
		sound.wake();
		this.number = left.night;
		this.#shuffle(left.seed);
		const { pace, endless, tick } = left;
		const run = rebuild(this.#night, pace, left.log, { endless, until: tick });
		if (!run) {
			write('unfinished', null);
			return this.menu();
		}
		this.#id = left.id;
		this.#shared = false;
		write('unfinished', { ...left, tab: this.#tab });
		this.pace = pace;
		this.endless = endless;
		this.best = this.#bestScore();
		this.tale = this.#night.tale.title;
		this.over = false;
		// Someone else may be signed in by now than when the run was handed out.
		this.#ranked = left.ranked && { ...left.ranked, player: null };
		if (this.#ranked) board.meet();
		this.#run = run;
		this.#stage?.reset();
		this.#stage?.fill(run.listeners, this.#shade());
		this.#tally();
		sound.newSong();
		if (run.phase === 'charm') this.#offer(run);
		else if (run.phase === 'over') {
			this.over = true;
			this.#finish(run);
		} else this.#show('paused');
	}

	pause() {
		if (this.screen !== 'play' || this.over || (this.#typist && !this.#shared)) return;
		this.#show('paused');
		if (!this.live) sound.music('quiet');
	}

	resume() {
		this.#spare = 0;
		// A match went on meanwhile, and may have come to an upgrade.
		if (this.#run?.phase === 'charm') return this.#offer(this.#run);
		this.#show('play');
		sound.music('play', this.#run?.scene);
	}

	/** The button in the corner. */
	leave() {
		if (this.screen === 'lesson') this.endLesson();
		else if (this.screen === 'charm' && !this.live) this.menu();
		else if (this.screen === 'charm') this.#show('paused');
		else if (this.screen === 'paused') this.resume();
		else this.pause();
	}

	learn() {
		sound.wake();
		this.#run = newRun(this.#night, this.pace);
		this.#stage?.reset();
		this.#teach(0);
		this.#show('lesson', 'learn');
		sound.newSong();
		sound.music('play', 0);
	}

	endLesson() {
		write('learned', true);
		this.menu();
	}

	/** Sets the lesson's stage: the chain so far, and guests who stand still. */
	#teach(index: number, missed = false) {
		const run = this.#run;
		if (!run) return;
		const done = LESSON.slice(0, index).map((part) => part.right);
		Object.assign(run, { chain: done, links: done.length, typed: '', sloppy: false });
		run.guests = (LESSON[index]?.words ?? []).map((word, place) => ({
			id: 900 + index * 10 + place,
			kind: place ? 'monkey' : 'crow',
			word,
			lane: 0,
			at: 330 + place * 270,
			said: 0
		}));
		this.lessonStep = index;
		this.lessonMissed = missed;
		if (index === LESSON.length) write('learned', true);
		this.#tally();
	}

	/** Chooses by its word, whether it was typed, tapped or clicked. */
	pick(word: string) {
		if (this.screen === 'charm') this.#take(word as Charm);
		else if (word === 'continue') this.continue();
		else if (word === 'play') this.begin();
		else if (word === 'friend') this.invite();
		else if (word === 'endless') this.begin(true);
		else if (word === 'learn') this.learn();
		else if (word === 'board') this.showBoard();
		else if (word === 'wiki') void goto(resolve('/wiki'));
		else if (word === 'records') this.records();
	}

	/** One letter from a key or a thumb. It counts now, not at the next frame. */
	letter(character: string) {
		// The menu is gone and the run isn't there yet, so there's no word that it could belong to.
		if (this.off) return;
		if (this.words.length) return this.#spell(character);
		const run = this.#run;
		if (!run || (this.screen !== 'play' && this.screen !== 'lesson')) return;
		// A match that hasn't begun, or is decided, takes no letters.
		if (this.live && (friend.verdict || friend.tick() < 0)) return;
		const before = this.#snapshot(run);
		const word = run.typed + character;
		const result = type(run, character);
		if (result === 'hit') sound.letter();
		this.#react(run, before);
		if (result === 'word' && this.screen === 'lesson') {
			const right = LESSON[this.lessonStep]?.right === word;
			this.#teach(this.lessonStep + (right ? 1 : 0), !right);
		}
	}

	letGo() {
		if (this.#run && (this.screen === 'play' || this.screen === 'lesson')) letGo(this.#run);
	}

	/** Typing toward one of the words on a screen; a finished word chooses it. */
	#spell(letter: string) {
		const starts = (text: string) => this.words.some((word) => word.startsWith(text));
		this.spelled = [this.spelled + letter, letter, ''].find(starts) ?? '';
		if (this.words.includes(this.spelled)) this.pick(this.spelled);
		else sound.letter();
	}

	/** The upgrade that was picked lights up in the village, and then the show goes on with it. */
	#take(charm: Charm) {
		const run = this.#run;
		if (this.taken || run?.phase !== 'charm' || !offered(run).includes(charm)) return;
		this.taken = charm;
		this.#stage?.take(charm);
		sound.gain();
		// A match doesn't wait for the light, and might choose for them meanwhile.
		const { live } = this;
		if (live) choose(run, charm);
		setTimeout(
			() => {
				this.taken = null;
				if (this.#run !== run) return;
				if (live) {
					if (this.screen === 'charm') this.#show('play');
					return;
				}
				const before = this.#snapshot(run);
				choose(run, charm);
				this.#spare = 0;
				this.#show('play');
				this.#react(run, before);
			},
			this.#calm?.matches ? 0 : 420
		);
	}

	#offer(run: Run) {
		this.offers = offered(run);
		this.#stage?.offer(this.offers);
		this.#show('charm');
		this.keep();
		sound.music('hush');
		if (this.#typist) setTimeout(() => this.#take(this.offers[0]), 1200);
	}

	#finish(run: Run) {
		if (this.#run !== run || this.live) return; // the server says how a match ends
		const ranked = this.#moved() ? null : this.#ranked;
		const own = !this.#shared && ranked === this.#ranked;
		if (own && read<Unfinished>('unfinished')?.id === this.#id) write('unfinished', null);
		const before = this.#bestScore(run.endless);
		// Anyone can send a link where the game plays itself. Such a run is shown, but it isn't the
		// player's, so it's only kept while developing.
		const kept = !this.#shared && (!this.#flags.has('auto') || location.hostname === 'localhost');
		if (kept && run.score > before) write(this.#bestKey(run.endless), run.score);
		const result: Result = {
			night: this.number,
			seed: run.night.seed,
			pace: run.pace,
			endless: run.endless,
			score: run.score,
			longest: run.longest,
			dawn: run.dawn,
			words: Math.round(wordsAMinute(run)),
			charms: run.charms
		};
		if (kept) write('runs', [...(read<Result[]>('runs') ?? []), result].slice(-50));
		this.ending = {
			...result,
			tale: run.night.tale.title,
			guest: run.night.tale.guest,
			closing: run.night.tale.closing,
			crowd: run.listeners,
			listeners: run.listeners.length,
			sacks: run.sacks,
			scenes: run.scene + 1,
			accuracy: accuracy(run),
			before
		};
		this.#show('ending');
		void board.stand(ranked, run);
		if (!this.#fixed()) online.prepare();
	}

	/** Anyone can look at the board, signed in or not. */
	showBoard() {
		if (this.screen === 'title' || this.screen === 'ending') this.origin = this.screen;
		void board.read({
			pace: this.pace,
			endless: this.screen === 'ending' ? this.endless : board.endless
		});
		this.#show('board', 'board');
	}

	leaveBoard() {
		if (this.origin === 'ending') this.#show('ending');
		else this.menu();
	}

	/** Asks for a name and a passkey. Whoever is signed in is here for another name, or for new words. */
	join(aim: 'name' | 'words' = 'name') {
		board.problem = '';
		this.aim = aim;
		this.#claimed = false;
		if (this.screen === 'ending') this.origin = 'ending';
		this.#fromBoard = this.screen === 'board';
		this.#show('join');
	}

	/** What they came to the name for. */
	aim: 'name' | 'words' = 'name';
	#claimed = false;
	/** Someone who has just signed in wants the run they came with on the board, before anything else. */
	claim() {
		const unsaved = ['checked', 'failed'].includes(board.standing.is);
		if (this.origin !== 'ending' || !board.player || !unsaved) return;
		this.#claimed = true;
		void board.save();
	}

	/** Leaves the name and passkey, whether it worked or not. */
	joined() {
		this.claim();
		if (this.#claimed) this.#show('ending');
		else if (this.#fromBoard) this.showBoard();
		else this.#show('ending');
	}

	/** The run that ended, for the picture people share. */
	shown(): Shown | null {
		const { ending } = this;
		if (!ending) return null;
		const { score, dawn, charms, tale, guest, crowd } = ending;
		const { standing, player } = board;
		// The board has everyone's best. After a lesser run, that place isn't this score's. And whoever has
		// signed out since isn't named.
		const placed = standing.is === 'shown' && standing.best === score && standing.name === player;
		return {
			score,
			dawn,
			charms,
			guest,
			crowd,
			told: ending.endless
				? `Endless, ${ending.scenes} ${ending.scenes === 1 ? 'scene' : 'scenes'}`
				: `Night ${ending.night}, ${tale}`,
			who: placed
				? `${standing.name}, number ${standing.place.toLocaleString('en-US')} tonight`
				: (player ?? ''),
			facts: [
				`Chain of ${ending.longest}`,
				`${ending.listeners} ${ending.listeners === 1 ? 'listener' : 'listeners'}`,
				`${ending.words} words a minute`
			]
		};
	}

	toggleSound(on = !this.soundOn) {
		this.soundOn = on;
		sound.setOn(on);
		write('sound', on);
	}

	toggleMusic(on = !this.musicOn) {
		this.musicOn = on;
		sound.setMusicOn(on);
		write('music', on);
	}

	/** Browsers only allow sound after a key press or a tap. */
	wake = () => sound.wake();

	/** Whatever was on its way to the screen that's left now comes too late. */
	#gone() {
		this.#shown++;
		this.off = false;
	}
	#show(screen: Screen, spot?: Spot) {
		this.spelled = '';
		this.#gone();
		if (screen !== this.screen) this.turn++;
		this.#travel(PLACES[screen] ?? this.way.to, spot);
		this.screen = screen;
	}
	/** Sends the stage on its way. Nothing waits for it to arrive. */
	#travel(to: Where, spot?: Spot) {
		const from = this.way.to;
		const lasts = this.#stage?.go(to, spot) ?? 0;
		// Already on the way there: the screen that comes now still moves along with it.
		if (from === to) {
			if (!this.#arriving) this.way = { from, to, lasts: 0 };
			return;
		}
		this.way = { from, to, lasts };
		clearTimeout(this.#arriving);
		this.#arriving = window.setTimeout(() => (this.#arriving = 0), lasts * 1000);
		if (to === 'board' && !this.#calm?.matches)
			setTimeout(() => this.way.to === 'board' && sound.stole(), lasts * LANDS * 1000);
	}
	/** Set until the stage has arrived. */
	#arriving = 0;
	get arriving() {
		return !!this.#arriving;
	}

	/** Lights up a place on the map, or an upgrade in the village. */
	point = (spot: Spot | null) => this.#stage?.point(spot);
	want = (charm: Charm | null) => this.#stage?.want(charm);
	/** Where the names on the map go, and how much room they take there. */
	signs = () => this.#stage?.signs() ?? null;
	ahead = () => this.#stage?.ahead() ?? { x: 0, y: 0, by: 0 };
	hang = (boxes: Partial<Record<Spot, Box>>) => this.#stage?.hang(boxes);

	/** Other words, other guests, other charms: every run draws its own number. */
	#shuffle(ranked?: number) {
		const seed = ranked ?? (Number(this.#flags.get('seed')) || chance());
		this.#night = makeNight(seed, taleOf(this.number));
	}

	/** Development flags choose the run themselves, so it isn't one of the server's. */
	#fixed = () => ['seed', 'night', 'auto'].some((flag) => this.#flags.has(flag));

	/** Endless isn't about the night's tale, so its best is of any night. */
	#bestKey = (endless: boolean) => `best:${endless ? 'endless' : this.number}:${this.pace}`;
	#bestScore = (endless = false) => read<number>(this.#bestKey(endless)) ?? 0;

	#tally() {
		this.score = this.#run?.score ?? 0;
		this.links = this.#run?.links ?? 0;
		this.scene = this.#run?.scene ?? 0;
		this.#equip();
	}

	/** Echo's rest runs out by itself, so this is asked every frame, and only passes on what's new. */
	#equip() {
		const kit = this.#run ? owned(this.#run) : [];
		const same = (one: Owned, index: number) =>
			one.charm === this.kit[index]?.charm && one.now === this.kit[index].now;
		if (kit.length !== this.kit.length || !kit.every(same)) this.kit = kit;
	}

	/** Where an upgrade stands on the stage, in the page's pixels. */
	spotFor = (index: number) => this.#stage?.spotFor(index) ?? { x: 0, y: 0, radius: 0 };

	/** Who was where before something happened, so the stage can show them leaving. */
	#snapshot = (run: Run): Before => ({
		guests: new Map(run.guests.map((guest) => [guest.id, { ...guest }])),
		chain: [...run.chain]
	});

	#advance(elapsed: number) {
		const run = this.#run;
		if (run && this.live) return this.#follow(run);
		if (!run || this.screen !== 'play' || run.phase !== 'playing') return;
		this.#spare += elapsed * TICKS;
		while (this.#spare >= 1 && run.phase === 'playing') {
			this.#spare--;
			const before = this.#snapshot(run);
			step(run);
			if (run.phase === 'playing') this.#typist?.(run);
			if (run.events.length) this.#react(run, before);
		}
		this.#equip();
	}

	/** A match goes by the server's clock, whatever is on this screen. */
	#follow(run: Run) {
		if (friend.verdict) return; // it stays as it was, for whoever tells it to the end
		const tick = friend.tick();
		// After an upgrade the tick may be a little ahead of the last one drawn, but never by much.
		const late = tick - run.tick > 2 * TICKS;
		const met = run.log.filter(([, what]) => what === 'guest').length;
		for (let more = friend.sent - met; more > 0 && tick >= 0; more--) announce(run);
		if (run.events.length) this.#react(run, this.#snapshot(run));
		const before = this.screen;
		while (run.tick < tick && moving(run)) {
			const was = late ? null : this.#snapshot(run);
			step(run);
			if (run.phase === 'playing') this.#typist?.(run);
			if (was && run.events.length) this.#react(run, was);
			// The page was away. What was missed isn't played back, only how it turned out.
			else if (late) run.events.length = 0;
		}
		if (late) this.#caughtUp(run);
		else if (
			before === 'charm' &&
			this.screen === 'charm' &&
			run.phase === 'playing' &&
			!this.taken
		)
			this.#show('play');
		const left = run.phase === 'charm' ? (run.match?.choosing ?? 0) : Math.max(0, -tick);
		this.seconds = Math.ceil(left / TICKS);
		friend.tell(run);
		this.#equip();
	}
	#caughtUp(run: Run) {
		this.#stage?.fill(run.listeners, this.#shade());
		this.#tally();
		if (run.phase === 'over') this.over = true;
		else if (this.screen === 'friend') return;
		else if (run.phase === 'charm') this.#offer(run);
		else if (this.screen === 'charm') this.#show('play');
	}

	/** Shows and plays whatever just happened. */
	#react(run: Run, before: Before) {
		for (const event of run.events.splice(0)) {
			this.#stage?.notice(run, event, before);
			if (event.type === 'word') sound.word(event.links);
			else if (event.type === 'echo') sound.word(3);
			else if (event.type === 'miss') sound.miss();
			else if (event.type === 'broke') sound.broke();
			else if (event.type === 'stole') sound.stole();
			else if (event.type === 'gong') sound.gong();
			else if (event.type === 'swarm') sound.gong();
			else if (event.type === 'charm') this.#offer(run);
			else if (event.type === 'scene') {
				sound.gong();
				sound.music('play', event.scene);
				this.keep();
			} else if (event.type === 'lit') {
				// These four are heard already: in the words, or as the gong itself.
				if (!['gong', 'echo', 'greedy', 'saga'].includes(event.charm)) sound.charm();
			} else if (event.type === 'dawn' || event.type === 'empty') {
				this.over = true;
				if (event.type === 'dawn') sound.dawn();
				sound.music('quiet');
				setTimeout(() => this.#finish(run), event.type === 'dawn' ? 1400 : 900);
			}
		}
		this.#tally();
	}

	/** How far the night has gone, as the stage's sky. */
	#shade() {
		const [run, stage] = [this.#run, this.#stage];
		if (!run || !stage) return 0;
		if (run.dawn) return stage.DAWN;
		return Math.min(1, run.scene / (run.night.scenes.length - 1)) * (stage.DAWN - 1);
	}

	/**
	 * For development: ?auto=60 plays by itself at 60 words a minute. &from=3000 skips ahead that many
	 * ticks, &charm stops at the first cards, &endless plays without a dawn, and &kit=gong,echo starts with those charms taken.
	 */
	async #playItself() {
		const { makeTypist } = await import('./game/typists.ts');
		const flags = this.#flags;
		if (flags.has('touch')) this.pace = 'touch';
		await this.begin(flags.has('endless'));
		const run = this.#run;
		if (!run) return;
		const typist = makeTypist({
			speed: Number(flags.get('auto')) || 60,
			habit: 'chainer',
			seed: 3
		});
		const kit = (flags.get('kit')?.split(',') ?? []).filter((id): id is Charm => id in CHARMS);
		if (kit.length) {
			run.charms = kit;
			const rest = run.night.offers.filter((charm) => !kit.includes(charm));
			run.night.offers = [...kit.flatMap((charm) => [charm, charm, charm]), ...rest, ...rest];
			if (kit.includes('scarecrow')) run.scarecrows = 2;
		}
		while (run.tick < Number(flags.get('from')) && run.phase !== 'over') {
			step(run);
			if (run.phase === 'charm' && flags.has('charm')) break;
			typist(run);
		}
		run.events.length = 0;
		this.#stage?.fill(run.listeners, this.#shade());
		this.#tally();
		this.#typist = flags.has('charm') ? null : typist;
		if (run.phase === 'charm') this.#offer(run);
		if (run.phase === 'over') {
			this.over = true;
			this.#finish(run);
		}
	}
}

export const session = new Session();
