// What goes on in the village by itself: cats with errands, birds, clouds, and whoever comes to see the show.
// It's never the same twice and never counts for anything, so this is the one place that draws real chance.

import { back, cat, deal, isBent, stand, type Look, type Pose, type Tools } from './cats.ts';
import { INK, listener, pen, sack, type Drawing, type Listener } from './puppets.ts';
import { clamp, lerp, placed, type Point, type View } from './view.ts';
import { horizonOf, layoutOf, nodeAt, roadsOf, signAt, type Standing } from './village.ts';

const { sin, max, min, abs, PI, floor, ceil, hypot, random } = Math;
const between = (low: number, high: number) => low + random() * (high - low);
const pick = <Choice>(list: readonly Choice[]) => list[floor(random() * list.length)];

type Doing =
	| 'walk'
	| 'sit'
	| 'groom'
	| 'nap'
	| 'stretch'
	| 'greet'
	| 'look'
	| 'fish'
	| 'plant'
	| 'read'
	| 'chase'
	| 'load';
/** Somewhere to stop, for one at a time. */
interface Place {
	node: string;
	x: number;
	y: number;
	/** The side there's something to look at. */
	toward: -1 | 0 | 1;
	taken: Villager | null;
}
interface Villager {
	look: Look;
	x: number;
	y: number;
	/** Where it's going, step by step, and where it stops when it gets there. */
	path: Point[];
	node: string;
	before: string;
	place: Place | null;
	doing: Doing;
	next: Doing | null;
	since: number;
	until: number;
	speed: number;
	step: number;
	/** Which way it wants to face, and how far it has turned. */
	right: boolean;
	facing: number;
	pose: string;
	posed: number;
	carries: boolean;
	/** Seconds until it stops for somebody again, and until somebody comes back over the hills. */
	wary: number;
	gone: number;
	heading: Point;
}
const villagers: Villager[] = [];
let places: Place[] = [];
let settledFor = '';

/** What there is to do in each place. */
const HERE: Record<string, Doing[]> = {
	hub: ['look', 'look', 'sit', 'groom'],
	west: ['look', 'sit', 'groom'],
	east: ['look', 'sit', 'groom'],
	fork: ['sit', 'groom', 'nap'],
	board: ['look', 'look', 'sit'],
	wiki: ['read', 'read', 'nap'],
	records: ['load', 'load', 'nap', 'sit'],
	learn: ['look', 'look', 'groom'],
	bridge: ['fish', 'fish', 'look'],
	endless: ['sit', 'look', 'groom'],
	field: ['plant', 'plant', 'nap'],
	paddy: ['plant', 'plant', 'nap']
};
/** What each kind of cat would rather do, and how fast it goes there. */
const LIKES: Record<Look['nature'], Doing[]> = {
	sleepy: ['nap', 'sit'],
	busy: ['plant', 'load', 'fish'],
	curious: ['look', 'read'],
	playful: ['groom', 'fish'],
	friendly: ['look', 'sit']
};
const PACE: Record<Look['nature'], number> = {
	sleepy: 24,
	busy: 42,
	curious: 34,
	playful: 46,
	friendly: 36
};
const LASTS: Record<Doing, [number, number]> = {
	walk: [0, 0],
	sit: [4, 10],
	groom: [3, 7],
	nap: [10, 22],
	stretch: [1.2, 1.4],
	greet: [1.4, 2.1],
	look: [4, 11],
	fish: [9, 20],
	plant: [9, 20],
	read: [8, 17],
	chase: [2.5, 5],
	load: [1.1, 1.5]
};
const isStill = ({ doing }: Villager) => doing !== 'walk' && doing !== 'chase';
const isAway = ({ gone }: Villager) => gone > 0;
/** Whoever is further away is smaller. */
function scaleAt(view: View, y: number) {
	const horizon = horizonOf(view);
	const near = clamp((y - horizon) / (view.bottom - horizon));
	return lerp(0.3, 0.52, near) * (view.tall ? 1.02 : 1);
}
/** How far its nose is ahead of its middle. */
const nose = (view: View, { y, look }: Villager) =>
	scaleAt(view, y) * look.size * (34 * look.long + 45 * look.head);
/** How far one full step takes it. */
const stepOf = (view: View, { y, look }: Villager) => 11 * scaleAt(view, y) * look.size * look.legs;

function newcomer(node: string): Villager {
	const look = deal(villagers.map((one) => one.look));
	return {
		look,
		x: 0,
		y: 0,
		path: [],
		node,
		before: '',
		place: null,
		doing: 'walk',
		next: null,
		since: 0,
		until: 0,
		speed: PACE[look.nature] * between(0.85, 1.15),
		step: random() * 6,
		right: random() < 0.5,
		facing: 1,
		pose: '',
		posed: 9,
		carries: false,
		wary: 0,
		gone: 0,
		heading: [0, 0]
	};
}
function begin(one: Villager, doing: Doing) {
	one.doing = doing;
	one.since = 0;
	const long = doing === 'nap' && one.look.nature === 'sleepy' ? 1.7 : 1;
	one.until = between(...LASTS[doing]) * long;
}
/** Off to somewhere else, or on through if there's no room to stop. */
function onward(view: View, one: Villager, through = false) {
	if (one.place) one.place.taken = null;
	one.place = null;
	one.next = null;
	const ways = roadsOf(view).flatMap(({ from, to, points }) => {
		if (from === one.node) return [{ to, points: [...points] }];
		return to === one.node ? [{ to: from, points: [...points].reverse() }] : [];
	});
	const fresh = ways.filter(({ to }) => to !== one.before);
	const { to, points } = pick(fresh.length && random() < 0.88 ? fresh : ways);
	const [start] = nodeAt(view, one.node);
	const [goal] = nodeAt(view, to);
	// Straight onto the road from where it is, without going back to the middle first.
	const beside = one.x - start;
	const passed = ([x]: Point) => (x - start) * beside > 0 && abs(x - start) < abs(beside);
	while (points.length > 2 && passed(points[0])) points.shift();
	one.before = one.node;
	one.node = to;
	const free = places.filter((place) => place.node === to && !place.taken);
	if (free.length && !(through && random() < 0.3) && random() < 0.86) {
		const place = pick(free);
		one.place = place;
		place.taken = one;
		const by = place.x - goal;
		const beyond = ([x]: Point) => (x - goal) * by > 0 && abs(x - goal) < abs(by);
		while (points.length > 2 && beyond(points[points.length - 1])) points.pop();
		points.push([place.x, place.y]);
		const wishes = HERE[to].flatMap((doing) =>
			LIKES[one.look.nature].includes(doing) ? [doing, doing, doing] : [doing]
		);
		one.next = one.carries ? 'load' : pick(wishes);
	}
	one.path = points;
	begin(one, 'walk');
}
function arrive(view: View, one: Villager) {
	// Over the hills. Somebody else comes back.
	if (one.node === 'pass') {
		one.gone = between(2, 7);
		return;
	}
	if (!one.next || !one.place) return onward(view, one, true);
	begin(one, one.next);
	// A tail that's a rod has to point at the water, and a paw has to reach it.
	const turnsAway = one.next === 'fish' && !isBent(one.look);
	if (one.place.toward) one.right = one.place.toward > 0 !== turnsAway;
	if (one.next === 'load') one.carries = !one.carries;
}

/** The places to stop at a node. They're beside its name, and never on it. */
function placesAt(view: View, node: string): Place[] {
	const { width, bottom, size, tall } = view;
	const [x, y] = nodeAt(view, node);
	const sign = signAt(node);
	const place = (across: number, down: number, toward: Place['toward'] = 0): Place => ({
		node,
		x: min(width - 34, max(34, x + across)),
		y: min(bottom - 4, y + down),
		toward,
		taken: null
	});
	if (node === 'hub') {
		const across = (tall ? 236 : 262) * size;
		return [place(-across, -26, 1), place(across, -26, -1)];
	}
	// By the water, one on each bank.
	if (node === 'bridge')
		return tall ? [place(62, -34, -1), place(-44, 40, 1)] : [place(-6, 50, -1), place(-92, 26, 1)];
	if (node === 'field' || node === 'paddy') return [place(0, 0), place(76, tall ? -14 : 14)];
	if (node === 'west') return [place(-4, -6, 1)];
	if (node === 'east') return [place(4, -6, -1)];
	if (node === 'fork' || !sign) return [place(-12, -18)];
	return ([-1, 1] as const).flatMap((side) => {
		const edge = side < 0 ? sign.left - x - 38 : sign.right - x + 38;
		const toward = side < 0 ? 1 : -1;
		const beside = place(edge, 2, toward);
		if (node !== 'board' && node !== 'learn') return [beside];
		return [beside, place(edge + side * 66, 9, toward)];
	});
}
/** Moves everyone in, and again whenever the size of the stage or the names on it change. */
function settle(view: View) {
	const key = [view.width, view.height, JSON.stringify(signAt('board') ?? 0)].join();
	if (key === settledFor) return;
	settledFor = key;
	const nodes = [...new Set(roadsOf(view).flatMap(({ from, to }) => [from, to]))].filter(
		(node) => node in HERE
	);
	places = [];
	for (const place of nodes.flatMap((node) => placesAt(view, node))) {
		// Two places next to each other are one place.
		const isNear = (other: Place) => abs(other.x - place.x) < 62 && abs(other.y - place.y) < 44;
		if (!places.some(isNear)) places.push(place);
	}
	if (!villagers.length)
		for (let index = 0; index < (view.tall ? 6 : 9); index++) villagers.push(newcomer(pick(nodes)));
	for (const one of villagers) {
		if (!nodes.includes(one.node)) one.node = pick(nodes);
		[one.x, one.y] = nodeAt(view, one.node);
		one.gone = 0;
		onward(view, one);
		// Everyone is in the middle of something already.
		if (one.place && random() < 0.55) {
			[one.x, one.y] = [one.place.x, one.place.y];
			one.path = [];
			arrive(view, one);
			one.since = random() * one.until * 0.8;
		} else {
			one.path = one.path.slice(floor(random() * one.path.length * 0.8));
			[one.x, one.y] = one.path[0];
		}
		one.right = (one.path[1]?.[0] ?? view.width) > one.x;
		one.facing = one.right ? 1 : -1;
	}
}

/** Nobody walks through the one in front. */
function slowed(one: Villager, grown: number) {
	let share = 1;
	for (const other of villagers) {
		if (other === one || isAway(other) || isStill(other)) continue;
		// Only for someone going the same way, and never to a standstill: two who wait for each other wait forever.
		const [[x, y], [otherX, otherY]] = [one.heading, other.heading];
		if (x * otherX + y * otherY < 0.3) continue;
		const [across, down] = [other.x - one.x, other.y - one.y];
		const front = across * x + down * y;
		if (front > 0.5 && hypot(across, down) < 74 * grown)
			share *= lerp(0.3, 0.85, clamp((front - 30) / 44));
	}
	return share;
}
function walk(view: View, one: Villager, elapsed: number) {
	const grown = view.tall ? 0.8 : 1;
	const far = lerp(0.62, 1, (scaleAt(view, one.y) - 0.3) / 0.22);
	const runs = one.doing === 'chase' ? 2.1 : 1;
	const pace = one.speed * runs * grown * far * min(1, 0.25 + one.since * 2.4);
	let left = pace * slowed(one, grown) * elapsed;
	one.step += left / stepOf(view, one);
	while (left > 0 && one.path.length) {
		const [x, y] = one.path[0];
		const away = hypot(x - one.x, y - one.y);
		if (away > left) {
			one.x += ((x - one.x) / away) * left;
			one.y += ((y - one.y) / away) * left;
			break;
		}
		left -= away;
		[one.x, one.y] = [x, y];
		one.path.shift();
	}
	if (!one.path.length) return arrive(view, one);
	const [x, y] = one.path[min(4, one.path.length - 1)];
	const away = hypot(x - one.x, y - one.y) || 1;
	one.heading = [(x - one.x) / away, (y - one.y) / away];
	if (abs(x - one.x) > 4) one.right = x > one.x;
	// With nobody around and a way to go, something may catch its eye.
	if (one.doing !== 'walk' || one.path.length <= 14) return;
	const plays = one.look.nature === 'playful';
	if (random() > elapsed * (plays ? 0.12 : 0.035)) return;
	const isAlone = villagers.every(
		(other) => other === one || hypot(other.x - one.x, other.y - one.y) >= 100
	);
	if (isAlone) begin(one, plays || random() < 0.4 ? 'chase' : 'look');
}
function stay(view: View, one: Villager) {
	if (one.doing === 'plant' && one.place) {
		const x = one.place.x + sin(one.since * 0.42) * 30;
		one.right = x > one.x;
		one.step += abs(x - one.x) / stepOf(view, one);
		one.x = x;
	}
	if (one.since < one.until) return;
	// Nobody gets up from a nap without a good stretch.
	if (one.doing === 'nap') begin(one, 'stretch');
	else if (one.path.length) begin(one, 'walk');
	else onward(view, one);
}
/** Two who meet on the way touch noses. */
function greet(view: View) {
	const free = villagers.filter((one) => one.doing === 'walk' && !isAway(one) && !one.wary);
	for (const [index, one] of free.entries())
		for (const other of free.slice(index + 1)) {
			if (one.wary || other.wary || one.right === other.right) continue;
			const [left, right] = one.x < other.x ? [one, other] : [other, one];
			if (!left.right || abs(one.y - other.y) > 12) continue;
			const [apart, touch] = [right.x - left.x, nose(view, left) + nose(view, right)];
			if (apart > touch || apart < touch * 0.8) continue;
			begin(one, 'greet');
			const friends = one.look.nature === 'friendly' || other.look.nature === 'friendly';
			one.until *= friends ? 1.6 : 1;
			one.wary = 9;
			begin(other, 'greet');
			other.until = one.until;
			other.wary = 9;
		}
}

// ---- Birds: a few on the ground until a cat comes by, and flocks that pass over.

interface Bird {
	x: number;
	y: number;
	seed: number;
	/** Seconds since it took off, and where to. */
	up: number;
	across: number;
	climb: number;
}
let pecking: { birds: Bird[]; from: number; startled: boolean } | null = null;
let nextPeck = 1.5;
let flock: {
	birds: { behind: number; aside: number; seed: number }[];
	y: number;
	way: 1 | -1;
	from: number;
	lasts: number;
	rise: number;
} | null = null;
let nextFlock = between(0.5, 5);

function peck(view: View, elapsed: number, clock: number) {
	if (!pecking) {
		if (clock < nextPeck) return;
		const { points } = pick(roadsOf(view));
		const [x, y] = points[floor(between(0.25, 0.75) * points.length)];
		const birds = Array.from({ length: 3 + floor(random() * 3) }, () => ({
			x: x + between(-34, 34),
			y: y + between(-12, 14),
			seed: random() * 9,
			up: 0,
			across: between(-1, 1),
			climb: between(0.7, 1.2)
		}));
		pecking = { birds, from: clock, startled: false };
	}
	const { birds, from } = pecking;
	const [{ x, y }] = birds;
	pecking.startled ||=
		clock - from > 14 ||
		villagers.some(
			(one) => !isStill(one) && !isAway(one) && hypot(one.x - x, (one.y - y) * 1.6) < 86
		);
	if (!pecking.startled) return;
	for (const bird of birds) bird.up += elapsed;
	if (birds[0].up < 3) return;
	pecking = null;
	nextPeck = clock + between(4, 12);
}
function pass(clock: number) {
	if (flock && clock - flock.from > flock.lasts) {
		flock = null;
		nextFlock = clock + between(5, 16);
	}
	if (flock || clock < nextFlock) return;
	flock = {
		way: random() < 0.5 ? 1 : -1,
		y: between(0.05, 0.19),
		from: clock,
		lasts: between(11, 17),
		rise: between(-0.05, 0.05),
		birds: Array.from({ length: 3 + floor(random() * 6) }, (_, index) => ({
			behind: ceil(index / 2) * 34 + between(-7, 7),
			aside: (index % 2 ? 1 : -1) * ceil(index / 2) * 13 + between(-5, 5),
			seed: random() * 6
		}))
	};
}
function wings(
	context: Drawing,
	[x, y]: Point,
	{ size, flap, color }: { size: number; flap: number; color: string }
) {
	const tip = y - flap * 9 * size;
	const bend = y - 5 * size - flap * 3 * size;
	context.strokeStyle = color;
	context.lineWidth = 3 * size;
	context.lineCap = context.lineJoin = 'round';
	context.beginPath();
	context.moveTo(x - 13 * size, tip);
	context.quadraticCurveTo(x - 6 * size, bend, x, y);
	context.quadraticCurveTo(x + 6 * size, bend, x + 13 * size, tip);
	context.stroke();
}
/** The flock overhead. */
export function flying(context: Drawing, view: View, clock: number, color: string) {
	if (!flock) return;
	const { from, lasts, way, y: height, rise, birds } = flock;
	const share = (clock - from) / lasts;
	const x = lerp(-160, view.width + 320, way === 1 ? share : 1 - share);
	const y = view.top + view.span * (height + share * rise);
	for (const { behind, aside, seed } of birds) {
		// Flap a while, then glide.
		const flap = sin(clock * 1.1 + seed) > -0.35 ? sin(clock * 11 + seed) : 0.35;
		const at: Point = [x - behind * way, y + aside + sin(clock * 1.3 + seed) * 5];
		wings(context, at, { size: view.tall ? 1 : 0.92, flap, color });
	}
}

/** Moves the village on. */
export function live(view: View, elapsed: number, clock: number) {
	settle(view);
	for (const [index, one] of villagers.entries()) {
		if (isAway(one)) {
			one.gone -= elapsed;
			if (isAway(one)) continue;
			const other = newcomer('pass');
			villagers[index] = other;
			[other.x, other.y] = nodeAt(view, 'pass');
			onward(view, other);
			continue;
		}
		one.since += elapsed;
		one.posed += elapsed;
		one.wary = max(0, one.wary - elapsed);
		// Turning takes a moment, as it does for a puppet on its rod.
		one.facing += min(1, elapsed * 13) * ((one.right ? 1 : -1) - one.facing);
		if (isStill(one)) {
			stay(view, one);
			continue;
		}
		if (one.doing === 'chase' && one.since > one.until) begin(one, 'walk');
		walk(view, one, elapsed);
	}
	greet(view);
	peck(view, elapsed, clock);
	pass(clock);
}

// ---- How they look while they do it.

/** A pose for what it's doing, and what it needs for that. */
function posed(
	context: Drawing,
	one: Villager,
	{ clock, light, evening }: { clock: number; light: string; evening: boolean }
): { pose: Pose; tool?: (tools: Tools) => void; hop?: number } {
	const { look, doing, step, since, until, carries } = one;
	const time = clock + look.seed;
	const usual = { is: 'sit', time, look } as const;
	if (doing === 'walk' || doing === 'chase') {
		const pose: Pose = { ...usual, is: 'walk', step, stride: doing === 'chase' ? 1.3 : 1 };
		if (carries) pose.mouth = () => sack(context, { x: 6, y: 20, scale: 0.62, light, full: true });
		else if (evening)
			pose.mouth = () => {
				const { line, fill } = pen(context, light);
				line('M0 0V14', 3);
				fill('M-9 14H9L12 32H-12Z');
				fill('M-6 17H6L8 29H-8Z', '#ffe9b0');
			};
		if (doing === 'walk') return { pose };
		// A butterfly, always a little ahead, and off when the cat gives up.
		return {
			pose,
			hop: abs(sin(step * 0.5)) * 9 * clamp(since * 3) * clamp((until - since) * 3),
			tool({ petal }) {
				const off = clamp(since - until + 0.6) / 0.6;
				const x = 70 + sin(time * 3) * 9 + off * 40;
				const y = -92 + sin(time * 5.3) * 14 - off * 60 - (1 - clamp(since * 2)) * 40;
				const wing = 5 + abs(sin(time * 13)) * 9;
				petal(x, y, 17, wing, -58, INK);
				petal(x, y, 13, wing, -112, INK);
			}
		};
	}
	if (doing === 'groom')
		return {
			pose: {
				...usual,
				paw: 0.86 + sin(time * 6) * 0.1,
				head: 16 + sin(time * 6) * 7,
				blink: true
			}
		};
	if (doing === 'nap') return { pose: { ...usual, is: 'nap' } };
	if (doing === 'stretch')
		return { pose: { ...usual, is: 'stretch', head: -6 + sin(since * 5) * 5, blink: true } };
	if (doing === 'greet')
		return {
			pose: {
				...usual,
				is: 'walk',
				step,
				stride: 0,
				head: 2 + sin(time * 5) * 4,
				tail: [240, 272, 285 + sin(time * 5) * 12]
			}
		};
	if (doing === 'look')
		return {
			pose: {
				...usual,
				head: -14 + sin(time * 0.8) * 7,
				paw: sin(time * 0.37 + look.seed) > 0.75 ? 0.9 : 0
			}
		};
	if (doing === 'read')
		return {
			pose: { ...usual, head: 20 + sin(time * 0.9) * 5, blink: sin(time * 0.9) > 0.6 },
			tool({ fill, line }) {
				fill('M26 -5L70 -15L74 -3L30 7Z', light);
				line('M26 -5L70 -15L74 -3L30 7Z', 2.4);
				line('M36 -4L64 -10M39 0L66 -6', 1.8);
			}
		};
	if (doing === 'fish') return fishing(usual, time);
	if (doing === 'plant')
		return {
			pose: {
				...usual,
				is: 'walk',
				stride: 0.5,
				step,
				head: 24 + sin(time * 1.7) * 16,
				mouth: () => pen(context, light).line('M0 2L4 16M0 2L10 13M0 2L-3 15', 2.6)
			}
		};
	if (doing === 'load')
		return { pose: { ...usual, head: 4 + sin(clamp(since / until) * PI) * 30 } };
	return { pose: usual };
}
/** A long tail makes a rod. A short one means doing it by paw. Now and then something bites. */
function fishing(usual: Pose, time: number): { pose: Pose; tool?: (tools: Tools) => void } {
	const bent = isBent(usual.look);
	const beat = (time * 0.23) % 1;
	const bites = beat > 0.9;
	const paw = beat > 0.8 ? 0.2 + abs(sin(time * 9)) * 0.5 : 0.3;
	const pose: Pose = bent
		? { ...usual, head: 20, paw }
		: { ...usual, head: bites ? -12 : 14, tail: bites ? [200, 268, 330] : [186, 236, 262] };
	if (!bites) return { pose };
	return {
		pose,
		tool({ fill, dot }) {
			const leap = (beat - 0.9) / 0.1;
			const [x, y] = [(bent ? 58 : -74) + leap * 14, -sin(leap * PI) * 58 + 10];
			fill(
				`M${x - 13} ${y}Q${x} ${y - 10} ${x + 11} ${y}Q${x} ${y + 10} ${x - 13} ${y}L${x - 22} ${y - 8}V${y + 8}Z`
			);
			dot(x + 5, y - 1, 1.6);
		}
	};
}

/** Everyone who is up and about, to be drawn among what stands in the village. */
export function passersby(
	context: CanvasRenderingContext2D,
	view: View,
	{ clock, light, evening }: { clock: number; light: string; evening: boolean }
): Standing[] {
	settle(view);
	const [passX, passY] = nodeAt(view, 'pass');
	const list: Standing[] = [];
	for (const one of villagers) {
		if (isAway(one)) continue;
		const { pose, tool, hop = 0 } = posed(context, one, { clock, light, evening });
		const scale = scaleAt(view, one.y) * one.look.size;
		// Between two poses it gathers itself, so it never just turns into the next one.
		if (pose.is !== one.pose) {
			one.posed = one.pose ? 0 : 9;
			one.pose = pose.is;
		}
		const share = clamp(one.posed / 0.26);
		const gather = sin(share * PI) * (1 - share) * 0.34;
		const { facing } = one;
		const carriesLight = evening && one.doing === 'walk' && !one.carries;
		const draw = () => {
			// Over the hills it goes down behind the ridge.
			const far = clamp(hypot(one.x - passX, one.y - passY) / 46);
			if (far < 1) {
				context.beginPath();
				context.rect(-90, -200, 180, 201);
				context.clip();
				context.translate(0, (1 - far) * 40);
			}
			if (carriesLight) {
				const x = 34 * scale * facing;
				const lit = context.createRadialGradient(x, -14, 0, x, -14, 46);
				lit.addColorStop(0, 'rgb(255 226 150 / 0.6)');
				lit.addColorStop(1, 'rgb(255 226 150 / 0)');
				context.fillStyle = lit;
				context.fillRect(-80, -70, 160, 120);
			}
			const way = facing < 0 ? -1 : 1;
			context.scale(way * max(0.16, abs(facing)) * (1 + gather * 0.5), 1 - gather);
			stand(context, { x: 0, y: 0, scale, light }, (tools) => {
				cat(tools, pose);
				tool?.(tools);
			});
		};
		list.push({ x: one.x, y: one.y - hop, scale: 1, draw });
	}
	for (const { x, y, up, across, climb, seed } of pecking?.birds ?? [])
		list.push({
			x,
			y,
			scale: 1,
			draw() {
				if (up > 0) {
					const at: Point = [across * up * 90, -climb * up * (110 + up * 40)];
					return wings(context, at, { size: 0.75, flap: sin(clock * 24 + seed), color: INK });
				}
				const dip = sin(clock * 5 + seed * 3) > 0.45 ? 5 : 0;
				const { fill, line } = pen(context, INK);
				fill(`M-9 -9Q-2 -16 6 ${dip - 13}L13 ${dip * 1.7 - 12}L6 ${dip - 9}Q2 -2 -4 -4L-14 -5Z`);
				line('M-1 -4V0', 1.5);
			}
		});
	return list;
}

// ---- Who sits in front of the little stage. They come and go.

const KINDS: Listener[] = [
	'cat',
	'cat',
	'cat',
	'monkey',
	'boar',
	'kancil',
	'crow',
	'rabbit',
	'tanuki'
];
/** The light on whoever sits before the stage. */
const EDGE = '#e39a52';
const seats = [-1.12, -0.86, -0.6, 0.6, 0.86, 1.12].map((share) => {
	const here = random() < 0.8;
	return {
		share,
		kind: pick(KINDS),
		look: deal([]),
		here,
		up: here ? 1 : 0,
		stays: between(4, 26)
	};
});
export function audience(
	context: CanvasRenderingContext2D,
	view: View,
	{ clock, elapsed, still }: { clock: number; elapsed: number; still: boolean }
): Standing[] {
	const { spots, cloth } = layoutOf(view);
	const [x, y] = placed(view, spots.play);
	return seats.map((seat, index) => {
		seat.stays -= elapsed;
		if (seat.stays < 0) {
			seat.here = !seat.here;
			seat.stays = seat.here ? between(9, 30) : between(1.5, 6);
			if (seat.here) {
				seat.kind = pick(KINDS);
				seat.look = deal(seats.map((other) => other.look));
			}
		}
		seat.up = clamp(seat.up + (seat.here ? 1 : -1) * elapsed * 3.2);
		const draw = () => {
			if (!seat.up) return;
			context.beginPath();
			context.rect(-60, -110, 120, 116);
			context.clip();
			const hop = still ? 0 : max(0, sin(clock * 1.1 + index * 1.9) - 0.93) * 60;
			context.rotate(still ? 0 : sin(clock * 0.8 + index * 2.3) * 0.04);
			const spot = { x: 0, y: -28 - hop + (1 - seat.up) * 62, scale: 0.36 };
			if (seat.kind === 'cat')
				stand(context, { ...spot, light: EDGE, rim: EDGE }, (tools) =>
					back(tools, seat.look, clock)
				);
			else listener(context, seat.kind, { ...spot, rim: EDGE });
		};
		return {
			x: x + seat.share * cloth[0] * 0.5,
			y: y + 56 - abs(seat.share) * 4,
			scale: 1,
			draw
		};
	});
}

// ---- Clouds, cut in steps the way they are on batik. Each is drawn once.

/** Every cloud's own bumps: where each is, and how large. */
const BUMPS: [x: number, y: number, radius: number][][] = [
	[
		[70, 104, 26],
		[116, 82, 36],
		[172, 62, 46],
		[236, 70, 40],
		[288, 90, 32],
		[338, 106, 24]
	],
	[
		[64, 108, 22],
		[104, 94, 28],
		[150, 78, 34],
		[196, 92, 28],
		[252, 84, 34],
		[304, 100, 26],
		[346, 110, 20]
	],
	[
		[90, 104, 24],
		[138, 86, 32],
		[192, 78, 36],
		[240, 98, 26]
	]
];
const CLOUD: [width: number, height: number] = [420, 150];
const cutClouds = new Map<number, OffscreenCanvas>();
function cloud(kind: number) {
	const before = cutClouds.get(kind);
	if (before) return before;
	const canvas = new OffscreenCanvas(...CLOUD);
	const paint = canvas.getContext('2d')!;
	const bumps = BUMPS[kind];
	const [left, right] = [bumps[0][0] - 44, bumps[bumps.length - 1][0] + 52];
	const [pale, warm] = ['rgb(255 243 214)', 'rgb(243 184 110)'];
	for (const [inset, color] of [
		[0, pale],
		[9, warm],
		[13, pale],
		[22, warm],
		[26, pale]
	] as const) {
		paint.fillStyle = color;
		paint.beginPath();
		for (const [x, y, radius] of bumps) {
			if (radius <= inset + 2) continue;
			paint.moveTo(x + radius - inset, y);
			paint.arc(x, y, radius - inset, 0, 7);
		}
		const long = right - left - inset * 4.4;
		paint.roundRect(left + inset * 2.2, 104 + inset * 0.5, long, max(2, 25 - inset), 12);
		paint.fill();
	}
	cutClouds.set(kind, canvas);
	return canvas;
}
const drifting = Array.from({ length: 7 }, (_, index) => ({
	kind: index % 3,
	x: (index + random() * 0.8) / 7,
	y: random(),
	size: between(0.45, 1),
	pace: between(3.5, 9)
}));
/** They never stop, but nobody should catch them moving. The near ones pass in front of the hills. */
export function clouds(
	context: CanvasRenderingContext2D,
	view: View,
	{ clock, level, alpha, near }: { clock: number; level: number; alpha: number; near: boolean }
) {
	for (const [index, { kind, x: from, y: high, size: large, pace }] of drifting.entries()) {
		if (index >= (view.tall ? 5 : 7) || (index % 3 === 0) !== near) continue;
		const size = large * (near ? 0.62 : 0.9);
		const wide = CLOUD[0] * size;
		const way = view.width + wide * 2;
		const x = ((from * way + clock * pace) % way) - wide;
		const y = near ? level - 60 - high * 50 : lerp(view.top + 6, level - 110, high);
		context.globalAlpha = alpha * (near ? 0.5 : 0.36);
		context.drawImage(cloud(kind), x, y, wide, CLOUD[1] * size);
	}
	context.globalAlpha = 1;
}

/** Everyone who lives here and every place to stop, for checking how they behave. */
export const watch = () => ({ villagers, places });
