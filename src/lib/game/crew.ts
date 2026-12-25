// The upgrades at work. Each is something in the village that does its job, and a cat who works it: at the
// granary, at the thread, at the edge of the field, or with the players in front of the cloth.

import { emblem } from './charms.ts';
import {
	atWork,
	cat,
	deal,
	reach,
	shift,
	stand,
	type Look,
	type Spot,
	type Tools
} from './cats.ts';
import { still } from './kept.ts';
import { seeded } from './nights.ts';
import { lantern } from './places.ts';
import { INK, granary, pen, sack, type Drawing } from './puppets.ts';
import { CHARMS, FAR, LIT, SACKS, type Charm } from './rules.ts';
import { clamp, eased, lerp, type Point, type View } from './view.ts';

const { sin, max, min, abs, PI } = Math;
const TURN = PI / 180;
const NIGHT = '#0c0606';
const CREAM = '#fff3dc';
const GOLD = '#ffc04d';

/** How a worker is doing: how long ago they last did their job, and how ready they are to do it again. */
interface Work {
	look: Look;
	time: number;
	since: number;
	wound?: number;
	spent?: boolean;
	/** How often they've done it: which paw comes next, or how far the scroll has turned. */
	turns?: number;
}
export type Worker = Charm | 'porter' | 'friend' | `carrier${number}`;
/** Everyone at work in a run, for as long as it lasts. */
export interface Crew {
	view: View;
	charms: readonly Charm[];
	light: string;
	time: number;
	calm: boolean;
	since: (charm: Charm) => number;
	wound: (charm: Charm) => number;
	spent: (charm: Charm) => boolean;
	turns: (charm: Charm) => number;
	looks: Record<Worker, Look>;
}
const at = (crew: Crew, charm: Charm): Work => ({
	look: crew.looks[charm],
	time: crew.time,
	since: crew.since(charm),
	wound: crew.wound(charm),
	spent: crew.spent(charm),
	turns: crew.turns(charm)
});

/** Who works in this run. They come from its number, so a run that's continued has the same cats. */
export function hire(seed: number): Record<Worker, Look> {
	const random = seeded(seed + 77);
	const workers: Worker[] = [...(Object.keys(CHARMS) as Charm[]), 'porter', 'friend'];
	for (let index = 0; index < SACKS; index++) workers.push(`carrier${index}`);
	const looks: Look[] = [];
	for (let index = 0; index < workers.length; index++) looks.push(atWork(deal(looks, random)));
	return Object.fromEntries(workers.map((worker, index) => [worker, looks[index]])) as Record<
		Worker,
		Look
	>;
}

// ---- What each of them does. Everything is drawn around its own foot.

/** Beaten with both front paws, once for every letter. */
function drummer(tools: Tools, { look, time, since, turns = 0 }: Work) {
	const { fill, line, dot, light } = tools;
	const left = turns % 2 === 0;
	const hit = 1 - eased(since / 0.16, 3);
	const rests = since > 1.2;
	const lift = (mine: boolean) => (rests ? 0.42 : mine ? lerp(0.95, 0.44, hit) : 0.86);
	const head = rests ? 6 : 4 + (left ? -3 : 5) + hit * 6;
	shift(tools, -40, 0, () =>
		cat(tools, { look, is: 'sit', time, paw: lift(left), other: lift(!left), head })
	);
	shift(tools, 0, since < 0.12 ? 1.6 : 0, () => {
		line('M4 0L20 -20M66 0L50 -20', 6);
		fill('M2 -50C16 -58 54 -58 68 -50V-20C54 -12 16 -12 2 -20Z');
		line('M9 -51L21 -18L33 -53L45 -17L57 -53L63 -20', 2.4, light);
		line('M3 -49V-21M67 -49V-21', 3.4, light);
		if (hit <= 0.1) return;
		for (const angle of [-120, -90, -60]) {
			const [x, y] = reach(left ? 8 : 22, -62, angle, 10 + (1 - hit) * 16);
			dot(x, y, 2.6 * hit, light);
		}
	});
}

/** The mallet is in its teeth. It leans further back with every link, and swings at the fourth. */
function gongPlayer(tools: Tools, { look, time, since, wound = 0 }: Work) {
	const { fill, line, dot, joint } = tools;
	const strike =
		since >= 0.5 ? 0 : since < 0.09 ? since / 0.09 : 1 - eased((since - 0.12) / 0.38, 3);
	const swing = since < 3 ? sin(since * 11) * 17 * Math.exp(-since * 1.5) : sin(time * 1.1) * 1.2;
	line('M22 0V-108M84 0V-108', 6.5);
	line('M10 -116Q18 -106 28 -108H78Q88 -106 96 -116', 7);
	line('M14 0H30M76 0H92', 7);
	joint(53, -106, swing, () => {
		line('M42 -106V-88M64 -106V-88', 2.6);
		dot(53, -64, 29, INK);
		dot(53, -64, 22);
		dot(53, -64, 18.5, INK);
		dot(53, -64, 7.5);
	});
	shift(tools, -42, 0, () =>
		cat(tools, {
			look,
			is: 'sit',
			time,
			head: lerp(-6 - wound * 46, 16, strike),
			tail: [180, 214 + wound * 30, 262 + wound * 40],
			mouth() {
				line('M-6 0L25 7', 5);
				fill('M20 0C24 -8 38 -6 38 5C38 16 22 17 19 9Z');
			}
		})
	);
}

/** Calls through a horn, then has to sleep it off. */
function caller(tools: Tools, { look, time, since, spent = false }: Work) {
	const { fill, line, dot, light } = tools;
	const calls = since < 0.9;
	line('M52 0V-70M52 -70L40 -86M52 -70L64 -84', 6);
	fill('M8 -84L10 -73L80 -84C92 -96 90 -122 76 -128Z');
	fill('M76 -124C88 -118 88 -96 80 -88C72 -96 70 -112 76 -124Z', light);
	line('M30 -88L32 -78M48 -99L51 -82', 2.4, light);
	if (calls)
		for (let ring = 0; ring < 3; ring++) {
			const share = (since / 0.9 + ring / 3) % 1;
			const radius = 16 + share * 46;
			const [from, to] = [reach(80, -108, -62, radius), reach(80, -108, 8, radius)];
			line(`M${from.join(' ')}A${radius} ${radius} 0 0 1 ${to.join(' ')}`, 4.5 * (1 - share));
		}
	shift(tools, -34, 0, () => {
		if (!spent || calls) {
			const head = calls ? -9 + sin(since * 40) * 1.6 : -3;
			return cat(tools, { look, is: 'sit', time, head });
		}
		cat(tools, { look, is: 'nap', time });
		for (let puff = 0; puff < 2; puff++) {
			const share = (time * 0.4 + puff / 2) % 1;
			dot(40 + share * 16, -46 - share * 34, 2 + share * (1 - share) * 6.8, light);
		}
	});
}

/** Turns the long tale on its two rollers. Every long word turns it on. */
function scroller(tools: Tools, { look, time, since, turns = 0 }: Work) {
	const { context, fill, line, dot, light } = tools;
	const turn = turns * 0.9 + (since < 0.7 ? eased(since / 0.7, 3) * 0.9 - 0.9 : 0);
	line('M12 0V-116M96 0V-116M2 0H22M86 0H106', 6);
	fill('M12 -104H96V-44H12Z');
	context.save();
	context.beginPath();
	context.rect(15, -101, 78, 54);
	context.clip();
	fill('M12 -104H96V-44H12Z', light);
	const passed = (turn * 62 + time * 1.5) % 186;
	for (let copy = 0; copy < 3; copy++) {
		const x = 12 - passed + copy * 186;
		// A hill and the sun, a boat, and a bird over a house.
		fill(
			`M${x} -50L${x + 22} -82L${x + 44} -50ZM${x + 66} -62H${x + 104}L${x + 96} -50H${x + 74}ZM${x + 84} -64V-92L${x + 100} -68ZM${x + 128} -50V-66H${x + 122}L${x + 141} -86L${x + 160} -66H${x + 154}V-50Z`,
			NIGHT
		);
		dot(x + 46, -88, 6, NIGHT);
		line(`M${x + 164} -90q6 -7 10 0q4 -7 10 0`, 2.6, NIGHT);
	}
	context.restore();
	for (const x of [12, 96]) {
		line(`M${x} -108V-40`, 13);
		line(`M${x} -100V-48`, 2, light);
	}
	line(`M12 -116L${12 + sin(turn * 7) * 15} -122`, 5);
	shift(tools, -42, 0, () =>
		cat(tools, { look, is: 'sit', time, paw: 0.72 + sin(turn * 7) * 0.2, head: -6 })
	);
}

/** Treads the pounder: its end goes down, the other goes up, and falls into the mortar. */
function pounder(tools: Tools, { look, time }: Work) {
	const { fill, line, petal, joint, light } = tools;
	const beat = (time * 0.8) % 1;
	const up = beat < 0.45 ? eased(beat / 0.45, 3) : max(0, 1 - ((beat - 0.45) / 0.12) ** 2);
	fill('M34 -26H70L63 0H41Z');
	line('M38 -19H66', 2.2, light);
	line('M-6 0V-22', 7);
	joint(-6, -24, -up * 15, () => {
		line('M-54 -24H54', 6.5);
		line('M52 -26V-6', 9);
	});
	for (const x of [48, 56]) petal(x, -30 - (1 - up) * 8, 9, 2.4, -70 - x, INK);
	const hop = beat > 0.45 && beat < 0.6 ? 5 : 0;
	shift(tools, -48, -21 + up * 13 - hop, () =>
		cat(tools, { look, is: 'walk', stride: 0.35, step: up * 1.6, time, head: 8 - up * 8 })
	);
}

/** How hard the scarecrow's rope is pulled, from 0 to 1. */
const tug = (since: number) => (since < 1.3 ? abs(sin(since * 13)) * (1 - since / 1.3) : 0);
/** Holds the scarecrow's rope in its teeth, as they do at the edge of every rice field. */
function guard(tools: Tools, { look, time, since, spent = false }: Work) {
	if (spent) return cat(tools, { look, is: 'nap', time });
	const pull = tug(since);
	const tail: [number, number, number] = [184, 214 + pull * 40, 268 + pull * 40];
	shift(tools, -pull * 13, 0, () =>
		cat(tools, { look, is: 'sit', time, head: -2 - pull * 30, tail })
	);
}
/** The scarecrow itself. It jumps at whoever comes too near, and lies down once it's used up. */
function scarecrow(
	context: Drawing,
	{ x, y, scale, light }: Spot,
	{ time, since, spent = false }: Work,
	jump = 0
) {
	const shake = since < 1.3 ? (1 - since / 1.3) * sin(since * 26) : 0;
	const leap = since < 0.9 ? sin((since / 0.9) * PI) : 0;
	const pull = tug(since);
	context.save();
	context.translate(x - leap * jump, y - leap * 60 * scale);
	context.rotate((spent ? 58 : shake * 15 - leap * 12 + sin(time * 0.9) * 1.2) * TURN);
	context.scale(scale * (1 + pull * 0.08), scale * (1 + pull * 0.16));
	pen(context, light).line('M0 0V-56', 7);
	const flaps = since < 1.3 ? time * 9 : time * 0.7;
	emblem(context, 'scarecrow', { x: 0, y: -84, scale: 1, light, time: flaps });
	context.restore();
}

/** Flies the kite from the roof, with the string in its teeth. */
function flyer(tools: Tools, { look, time, since }: Work) {
	const pull = since < 1.6 ? sin(clamp(since / 1.6) * PI) : 0;
	cat(tools, { look, is: 'sit', time, head: -16 - pull * 16, paw: pull * 0.7 });
}
/** Keeps the loose end of the thread, up on its perch, and sleeps once it's used. */
function keeper(tools: Tools, { look, time, since, spent = false }: Work) {
	const { line, dot } = tools;
	if (spent && since > 1.2) return cat(tools, { look, is: 'nap', time });
	const pull = since < 1.2 ? sin(clamp(since / 0.5) * PI) : 0;
	shift(tools, -pull * 12, 0, () => cat(tools, { look, is: 'lie', time, head: -pull * 26 }));
	if (spent) return;
	// What's left of its yarn.
	dot(-26, 16, 13, INK);
	line('M-37 12Q-26 4 -16 11M-38 19Q-26 12 -14 18M-33 26Q-26 20 -18 25', 1.8, GOLD);
}
/** The granary's own mouth and eyes, wider the longer the chain. Drawn over it, in its own units. */
function greed({ fill, line, dot, light }: Tools, { time, since, wound = 0 }: Work) {
	const bite = since < 0.7 ? abs(sin(since * 14)) * (1 - since / 0.7) : 0;
	const open = lerp(0.12, 1, wound) * (1 - bite * 0.85);
	fill('M-62 -36H62V43H-62Z');
	for (const side of [-34, 34]) {
		dot(side, -12, 13, light);
		// It looks at whatever is coming, and closes its eyes to chew.
		if (bite > 0.4) {
			line(`M${side - 13} -11q13 9 26 0`, 14);
			line(`M${side - 11} -9q11 7 22 0`, 3, light);
		} else dot(side + 4, -11 + sin(time * 0.7) * 1.5, 6.5, INK);
	}
	const high = 5 + 19 * open;
	const [wide, deep] = [36 - open * 4, 12 + high * 1.5];
	fill(
		`M-34 12Q0 ${20 - open * 4} 34 12Q${wide} ${deep} 0 ${14 + high * 1.45}Q${-wide} ${deep} -34 12Z`,
		light
	);
	for (const x of [-10, 2]) fill(`M${x} 13H${x + 8}V${19 + open * 5}H${x}Z`);
}
/** Walks with a sack in its teeth. */
const porter = (tools: Tools, look: Look, step: number) =>
	cat(tools, {
		look,
		is: 'walk',
		step,
		head: -8,
		mouth: () => sack(tools.context, { x: 7, y: 20, scale: 0.66, light: tools.light, full: true })
	});

// ---- Where they do it.

/** The granary, by its middle. */
export const homeOf = ({ tall, bottom, size }: View) => ({
	x: tall ? 104 : 142,
	y: bottom - 150 * size - 14 - (tall ? 46 : 0),
	scale: size * (tall ? 0.95 : 1)
});
/** Everything on the ground beside it. */
function yard(view: View) {
	const { tall, size, bottom, door, width } = view;
	return {
		/** How large everyone is who works on the cloth. */
		scale: size * (tall ? 1.18 : 1),
		ground: bottom - 9,
		lantern: tall ? 236 : 486,
		guard: tall ? 272 : 224,
		scarecrow: tall ? 352 : 566,
		/** The middle of the lantern's light, and how far it goes to each side. */
		light: door + ((LIT / FAR) * (width - 120 - door)) / 2,
		spread: ((LIT / FAR) * (width - 120 - door)) / 2 + 40
	};
}
export const sackAt = ({ tall }: View, index: number) =>
	tall ? 40 + index * 50 : 278 + index * 56;
/** Where the chain begins: a little further in when someone keeps its loose end. */
export const threadFrom = ({ tall }: View, charms: readonly Charm[]) =>
	tall ? 74 + (charms.includes('knot') ? 84 : 0) : 110 + (charms.includes('knot') ? 76 : 0);

/** The players in front of the cloth, and the room each needs to both sides. */
const BAND: [Charm, left: number, right: number][] = [
	['drum', 88, 74],
	['gong', 92, 98],
	['echo', 84, 96],
	['saga', 84, 108]
];
function band(view: View, charms: readonly Charm[]) {
	const playing = BAND.filter(([charm]) => charms.includes(charm));
	const wide = playing.reduce((sum, [, left, right]) => sum + left + right, 0);
	// On a phone all four would leave no room for anyone to listen.
	const scale = view.tall ? min(0.72, (view.width * 0.55) / (wide || 1)) : 0.9;
	let end = view.tall ? 10 : 26;
	const players = playing.map(([charm, left, right]) => {
		const x = end + left * scale;
		end = x + right * scale;
		return { charm, x };
	});
	return { players, scale, end: playing.length ? end : 0 };
}
/** How much of the strip in front the players take. The audience has the rest. */
export const bandEnd = (view: View, charms: readonly Charm[]) => band(view, charms).end;

/** Where an upgrade does its work, and how much room it takes there. */
export function spotOf(view: View, charms: readonly Charm[], charm: Charm) {
	const { ground, scale, lantern: foot, scarecrow: field } = yard(view);
	const home = homeOf(view);
	const { players, scale: large } = band(view, charms);
	const player = players.find((one) => one.charm === charm);
	if (player) return { x: player.x, y: view.height - 7 - 56 * large, radius: 56 * large };
	if (charm === 'scarecrow') return { x: field, y: ground - 70 * scale, radius: 58 * scale };
	if (charm === 'lantern')
		return { x: foot - 64 * scale, y: ground - 184 * scale, radius: 46 * scale };
	if (charm === 'cakes')
		return { x: home.x + 10 * home.scale, y: home.y + 112 * home.scale, radius: 46 * home.scale };
	if (charm === 'greedy') return { x: home.x, y: home.y - 2, radius: 58 * home.scale };
	if (charm === 'knot') return { x: 56, y: view.top + 66, radius: 46 };
	const [x, y] = kiteAt(view, 0);
	return { x, y, radius: 58 };
}
const kiteAt = (view: View, time: number): Point => [
	homeOf(view).x + (view.tall ? 170 : 236) + sin(time * 0.7) * 16,
	view.top + (view.tall ? 190 : 176) + sin(time * 1.1) * 11
];

// ---- All of them, from the back to the front.

/** What the lantern does to the ground, under everything else. */
export function under(context: CanvasRenderingContext2D, crew: Crew) {
	const { view, charms, light, time, since } = crew;
	if (!charms.includes('lantern')) return;
	const { scale, ground, lantern: foot, light: middle, spread } = yard(view);
	const flare = 1 + 0.5 * (1 - clamp(since('lantern') / 1.4)) + sin(time * 5) * 0.02;
	const top = ground - 180 * scale;
	// A cone of light down from the lantern, and the pool it makes.
	const cone = context.createLinearGradient(0, top, 0, ground);
	cone.addColorStop(0, `rgb(255 226 150 / ${0.3 * flare})`);
	cone.addColorStop(1, `rgb(255 206 120 / ${0.03 * flare})`);
	context.fillStyle = cone;
	context.beginPath();
	context.moveTo(foot - 80 * scale, top);
	context.lineTo(foot - 50 * scale, top);
	context.lineTo(middle + spread * 0.86, ground - 6);
	context.lineTo(middle - spread * 0.86, ground - 6);
	context.fill();
	context.save();
	context.translate(middle, ground - 4);
	context.scale(1, 0.24);
	const pool = context.createRadialGradient(0, 0, 0, 0, 0, spread);
	pool.addColorStop(0, `rgb(255 222 140 / ${0.75 * flare})`);
	pool.addColorStop(0.7, `rgb(255 206 120 / ${0.42 * flare})`);
	pool.addColorStop(1, 'rgb(255 206 120 / 0)');
	context.fillStyle = pool;
	context.beginPath();
	context.arc(0, 0, spread, PI, 0);
	context.lineTo(spread, 18);
	context.lineTo(-spread, 18);
	context.fill();
	context.restore();
	lantern(context, { x: foot, y: ground, scale: 0.62 * scale, light, flip: true }, time);
	context.fillStyle = '#fff6c8';
	for (let fly = 0; fly < 9; fly++) {
		const x = middle + sin(time * (0.31 + fly * 0.043) + fly * 2.4) * spread * 0.8;
		const high = 60 + sin(time * (0.47 + fly * 0.031) + fly * 1.7) * 48;
		context.globalAlpha = 0.45 + 0.55 * sin(time * 2.6 + fly * 1.9) ** 2;
		context.beginPath();
		context.arc(x, ground - high * scale, 3.2, 0, 7);
		context.fill();
	}
	context.globalAlpha = 1;
}

/** The granary, with a workshop under its floor when there's rice to pound, and a face when it's greedy. */
export function store(context: Drawing, crew: Crew) {
	const { charms, light, view } = crew;
	const home = homeOf(view);
	const { x, y, scale } = home;
	const reach = [x - 134 * scale, y - 206 * scale, x + 134 * scale, y + 160 * scale] as const;
	if (charms.includes('cakes')) {
		const low = y + 110 * scale;
		const hearth = context.createRadialGradient(x, low, 0, x, low, 84 * scale);
		hearth.addColorStop(0, 'rgb(255 206 120 / 0.85)');
		hearth.addColorStop(1, 'rgb(255 190 100 / 0)');
		context.fillStyle = hearth;
		context.fillRect(x - 58 * scale, y + 56 * scale, 116 * scale, 98 * scale);
		// Without its two middle posts, or nobody would fit.
		context.save();
		context.beginPath();
		context.rect(x - 200 * scale, y - 260 * scale, 400 * scale, 316 * scale);
		context.rect(x - 200 * scale, y + 56 * scale, 150 * scale, 120 * scale);
		context.rect(x + 50 * scale, y + 56 * scale, 150 * scale, 120 * scale);
		context.clip();
		granary(context, { ...home, light });
		context.restore();
		const floor = { x: x + 10 * scale, y: y + 152 * scale, scale: 0.66 * scale, light };
		stand(context, floor, (tools) => pounder(tools, at(crew, 'cakes')));
	} else
		still(context, `granary ${light} ${scale}`, reach, (paint) =>
			granary(paint, { ...home, light })
		);
	if (charms.includes('greedy'))
		stand(context, { ...home, light }, (tools) => greed(tools, at(crew, 'greedy')));
}

/** What's happening to the sacks. */
export interface Rice {
	count: number;
	/** Seconds since a lost one was sent back, and which it is. */
	back: { sack: number; since: number } | null;
	/** While the swarm passes, the cats carry them away: seconds since they came, or since they came home. */
	haul: { away: boolean; since: number } | null;
}
/** How fast a cat goes, and how fast with a sack. */
const [LIGHT, LADEN] = [480, 270];
export const FETCHED = 3;
/** The rice by the granary, and whoever carries it. */
export function sacks(context: Drawing, crew: Crew, { count, back, haul }: Rice) {
	const { view, light, looks, calm } = crew;
	const { tall, bottom } = view;
	const { ground, scale: large } = yard(view);
	const scale = tall ? 0.78 : 0.9;
	const paws = 0.72 * large;
	const one = (index: number, full: boolean) =>
		sack(context, { x: sackAt(view, index), y: bottom - 34, scale, light, full });
	for (let index = 0; index < SACKS; index++) {
		const fetched = back?.sack === index && back.since < 1.5;
		const full = index < count && !fetched;
		if (!haul || !full) {
			one(index, full);
			continue;
		}
		if (calm) {
			if (!haul.away) one(index, true);
			continue;
		}
		const stands = sackAt(view, index);
		const time = haul.since - index * 0.14;
		// The way is shorter on a tall screen, so they take their time.
		const pace = tall ? 0.5 : 1;
		const [empty, laden] = [LIGHT * pace, LADEN * pace];
		const wait = (stands + 70) / (haul.away ? empty : laden);
		const there = time >= wait;
		// Out with nothing and back with a sack, or the other way around.
		const x = there
			? stands - (time - wait) * (haul.away ? laden : empty)
			: max(0, time) * (haul.away ? empty : laden) - 70;
		if (haul.away !== there) one(index, true);
		if (x < -100) continue;
		const look = looks[`carrier${index}`];
		const step = x / (11 * paws);
		stand(context, { x, y: ground, scale: paws, light, flip: there }, (tools) =>
			haul.away === there
				? porter(tools, look, step)
				: cat(tools, { look, is: 'walk', step, stride: 1.2 })
		);
	}
	if (!back || back.since < 0 || back.since > FETCHED) return;
	const [near, from] = [sackAt(view, back.sack) + 62 * large, sackAt(view, 3) + 330 * large];
	const { since } = back;
	const leaves = since > 1.7;
	const x = leaves ? lerp(near, from, (since - 1.7) / 1.3) : lerp(from, near, min(1, since / 1.5));
	const step = since * 23;
	context.globalAlpha = min(1, since * 5, (FETCHED - since) * 4);
	stand(context, { x, y: ground, scale: paws, light, flip: !leaves }, (tools) =>
		leaves
			? cat(tools, { look: looks.porter, is: 'walk', step })
			: porter(tools, looks.porter, step)
	);
	context.globalAlpha = 1;
}

/** Whoever works on the cloth itself: at the thread, on the roof and at the edge of the field. */
export function hands(
	context: CanvasRenderingContext2D,
	crew: Crew,
	/** Where the chain begins, and the word the kite holds on to while it does. */
	{ thread, hold }: { thread: Point; hold: Point | null }
) {
	const { view, charms, light, time, since } = crew;
	const { scale, ground, guard: watcher, scarecrow: field } = yard(view);
	const home = homeOf(view);
	context.lineCap = 'round';
	if (charms.includes('knot')) {
		const y = view.top + 82;
		const { line, petal } = pen(context, INK);
		line(`M-10 ${y + 12}Q40 ${y - 2} 128 ${y + 3}`, 9);
		for (const [x, angle] of [
			[118, -24],
			[126, 26],
			[98, 60]
		])
			petal(x, y + 3, 30, 8, angle, INK);
		const work = at(crew, 'knot');
		const pull = work.since < 1.2 ? sin(clamp(work.since / 0.5) * PI) * 12 : 0;
		context.strokeStyle = GOLD;
		context.lineWidth = 4;
		context.beginPath();
		context.moveTo(104 - pull, y - 26);
		context.quadraticCurveTo((104 + thread[0]) / 2, y - 4 - pull, ...thread);
		context.stroke();
		stand(context, { x: 48, y, scale: 0.62, light }, (tools) => keeper(tools, work));
	}
	if (charms.includes('kite')) {
		const size = 0.56 * home.scale;
		const [x, y] = [home.x - 3 * home.scale, home.y - 172 * home.scale];
		const holds = hold ? (crew.calm ? 1 : sin(clamp(since('kite') / 1.9) * PI) ** 0.5) : 0;
		const rest = kiteAt(view, time);
		const kite: Point = [
			lerp(rest[0], (hold?.[0] ?? 0) + 34, holds),
			lerp(rest[1], (hold?.[1] ?? 0) + 62, holds)
		];
		context.strokeStyle = '#1d100ecc';
		context.lineWidth = 2.4;
		context.beginPath();
		context.moveTo(x + 46 * size, y - 88 * size);
		const low = max(kite[1], y - 100 * size) + 24 * (1 - holds);
		context.quadraticCurveTo(lerp(x, kite[0], 0.6), low, kite[0], kite[1] + 22);
		context.stroke();
		if (hold && holds > 0.2) {
			context.strokeStyle = CREAM;
			context.lineWidth = 4;
			context.beginPath();
			context.moveTo(kite[0], kite[1] - 30);
			context.lineTo(...hold);
			context.moveTo(hold[0] + 13, hold[1]);
			context.arc(...hold, 13, 0, 7);
			context.stroke();
		}
		const large = view.tall ? 0.9 : 0.98;
		emblem(context, 'kite', { x: kite[0], y: kite[1], scale: large, light, time });
		stand(context, { x, y, scale: size, light }, (tools) => flyer(tools, at(crew, 'kite')));
	}
	if (charms.includes('scarecrow')) {
		const work = at(crew, 'scarecrow');
		// By the granary, or behind the sacks where there's no room.
		const small = (view.tall ? 0.7 : 0.62) * scale;
		if (!work.spent) {
			const pull = tug(work.since);
			const [from, to] = [ground - 68 * small, ground - 92 * scale];
			context.strokeStyle = INK;
			context.lineWidth = 2.6;
			context.beginPath();
			context.moveTo(watcher + (42 - pull * 14) * small, from);
			const sag = view.tall ? 54 : 74;
			context.quadraticCurveTo(
				(watcher + field) / 2,
				ground - (sag + pull * 16) * scale,
				field - 6 * scale,
				to
			);
			context.stroke();
		}
		const spot = { x: field, y: ground, scale: 0.98 * scale, light };
		scarecrow(context, spot, work, (field - view.door) * 0.55);
		stand(context, { x: watcher, y: ground, scale: small, light }, (tools) => guard(tools, work));
	}
}

/** The players, who sit in front of the cloth. */
export function players(context: Drawing, crew: Crew, rim: string) {
	const { view, charms, light } = crew;
	const { players: all, scale } = band(view, charms);
	for (const { charm, x } of all)
		stand(context, { x, y: view.height - 7, scale, light, rim }, (tools) => {
			const work = at(crew, charm);
			if (charm === 'drum') drummer(tools, work);
			else if (charm === 'gong') gongPlayer(tools, work);
			else if (charm === 'echo') caller(tools, work);
			else scroller(tools, work);
		});
}
/** The gong's sound, going out over the whole stage. */
export function wave(context: Drawing, { view, charms, since }: Crew) {
	const passed = since('gong') - 0.09;
	if (!charms.includes('gong') || passed < 0 || passed > 1) return;
	const { players: all, scale } = band(view, charms);
	const x = all.find((one) => one.charm === 'gong')!.x + 53 * scale;
	for (const late of [0, 0.09, 0.18]) {
		const share = clamp((passed - late) / 0.8);
		if (!share || share === 1) continue;
		context.strokeStyle = `rgb(255 246 214 / ${(1 - share) * (0.8 - late * 2)})`;
		context.lineWidth = lerp(20, 5, share);
		context.beginPath();
		context.arc(x, view.bottom + 20, 40 + eased(share, 3) * view.width * 1.05, PI, 0);
		context.stroke();
	}
}

/** The same cats out in the village, for the map between two scenes. `busy` shows them at it. */
export function sample(
	context: Drawing,
	charm: Charm,
	{ x, y, scale, light }: Spot,
	{ look, time, busy }: { look: Look; time: number; busy: boolean }
) {
	const work: Work = {
		look,
		time,
		since: busy ? time % 1.1 : 9,
		wound: busy ? 0.7 : 0.15,
		turns: busy ? Math.floor(time / 1.1) : 0
	};
	const beside = (by: number, large = 0.8) => ({
		x: x + by * scale,
		y: y + 44 * scale,
		scale: scale * large,
		light
	});
	if (charm === 'drum') {
		const beats = { ...work, since: busy ? time % 0.26 : 9, turns: Math.floor(time / 0.26) };
		stand(context, beside(4), (tools) => drummer(tools, beats));
	}
	if (charm === 'gong') stand(context, beside(0), (tools) => gongPlayer(tools, work));
	if (charm === 'echo') stand(context, beside(-4), (tools) => caller(tools, work));
	if (charm === 'saga') stand(context, beside(-8), (tools) => scroller(tools, work));
	if (charm === 'cakes') stand(context, beside(14), (tools) => pounder(tools, work));
	if (charm === 'scarecrow') {
		scarecrow(context, beside(46, 0.86), work);
		stand(context, beside(-34), (tools) => guard(tools, work));
	}
	if (charm === 'lantern') {
		lantern(context, beside(-40, 0.4), time);
		stand(context, beside(10, 0.6), (tools) => cat(tools, { is: 'sit', time, head: -14, look }));
	}
	if (charm === 'kite') {
		const kite: Point = [x + 34 * scale + sin(time) * 5, y - 60 * scale + sin(time * 1.3) * 6];
		context.strokeStyle = light;
		context.lineWidth = 2;
		context.beginPath();
		context.moveTo(x - 22 * scale, y - 12 * scale);
		context.quadraticCurveTo(x + 10 * scale, y + 14 * scale, kite[0], kite[1] + 12 * scale);
		context.stroke();
		emblem(context, 'kite', { x: kite[0], y: kite[1], scale: scale * 0.6, light, time });
		stand(context, beside(-46, 0.72), (tools) => flyer(tools, work));
	}
	if (charm === 'knot') {
		pen(context, light).line(`M${x - 62 * scale} ${y + 18 * scale}H${x + 62 * scale}`, 8 * scale);
		const perch = { x: x - 6 * scale, y: y + 16 * scale, scale: scale * 0.92, light };
		stand(context, perch, (tools) => keeper(tools, work));
	}
	if (charm === 'greedy') {
		const home = { x, y: y + 2 * scale, scale: scale * 0.4, light };
		granary(context, home);
		stand(context, home, (tools) => greed(tools, { ...work, wound: busy ? 1 : 0.2 }));
	}
}
