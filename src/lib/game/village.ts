// The village seen from the hill: the land like tooled leather, with the river and the paths cut out for the
// light, the places standing on it, and the little stage in the middle.

import { stand } from './cats.ts';
import { still } from './kept.ts';
import { library, noticeBoard, smallPavilion } from './places.ts';
import { INK, granary, pen, sack, type Drawing } from './puppets.ts';
import type { Charm } from './rules.ts';
import { DAY, EYE, mix, weave } from './scenery.ts';
import { lerp, placed, type Point, type View } from './view.ts';

const { sin, cos, max, min, PI, round, hypot } = Math;

/** Where the map leads. Each is a word on the menu. */
export type Spot = 'play' | 'endless' | 'learn' | 'board' | 'wiki' | 'records';
interface Road {
	from: string;
	to: string;
	points: Point[];
}
interface Layout {
	horizon: number;
	spots: Record<Spot, [x: number, y: number, scale: number]>;
	/** The lit cloth of the little stage, in units. */
	cloth: [width: number, height: number];
	river: Point[];
	/** How wide it is at its source and in front. */
	banks: [number, number];
	roads: Road[];
	bridge: [x: number, y: number, angle: number];
	terraces: [x: number, y: number, wide: number, high: number, rings: number, seed: number][];
	trees: [x: number, y: number, scale: number, kind: 'palm' | 'round'][];
	/** Where each upgrade would stand. */
	charms: Record<Charm, Point>;
}

/** Everything in shares of the stage, so it holds at any size. */
const WIDE: Layout = {
	horizon: 0.3,
	spots: {
		play: [0.49, 0.8, 1],
		endless: [0.655, 0.44, 0.8],
		learn: [0.155, 0.6, 0.15],
		board: [0.735, 0.83, 1],
		wiki: [0.865, 0.58, 0.78],
		records: [0.265, 0.9, 0.5]
	},
	cloth: [330, 148],
	// prettier-ignore
	river: [[0.4, 0.29], [0.385, 0.36], [0.33, 0.43], [0.335, 0.53], [0.3, 0.62], [0.2, 0.7], [0.12, 0.78], [0.06, 0.9], [-0.06, 1.02], [-0.2, 1.1]],
	banks: [7, 62],
	// prettier-ignore
	roads: [
		{ from: 'hub', to: 'board', points: [[0.49, 0.988], [0.6, 0.97], [0.735, 0.885]] },
		{ from: 'board', to: 'wiki', points: [[0.735, 0.88], [0.85, 0.82], [0.9, 0.7], [0.865, 0.61]] },
		{ from: 'hub', to: 'fork', points: [[0.49, 0.988], [0.45, 0.98], [0.4, 0.955]] },
		{ from: 'fork', to: 'records', points: [[0.4, 0.955], [0.33, 0.955], [0.265, 0.93]] },
		{ from: 'fork', to: 'bridge', points: [[0.4, 0.955], [0.365, 0.82], [0.36, 0.66], [0.318, 0.575]] },
		{ from: 'bridge', to: 'learn', points: [[0.318, 0.575], [0.24, 0.63], [0.155, 0.63]] },
		{ from: 'board', to: 'endless', points: [[0.735, 0.88], [0.672, 0.8], [0.695, 0.68], [0.722, 0.58], [0.64, 0.46]] },
		{ from: 'endless', to: 'pass', points: [[0.64, 0.46], [0.6, 0.39], [0.575, 0.34], [0.58, 0.3]] },
		{ from: 'learn', to: 'field', points: [[0.155, 0.63], [0.09, 0.72], [0.03, 0.66]] },
		{ from: 'records', to: 'paddy', points: [[0.265, 0.93], [0.21, 0.975], [0.14, 0.965]] }
	],
	bridge: [0.318, 0.575, 12],
	// prettier-ignore
	terraces: [
		[0.03, 0.5, 0.13, 0.13, 4, 1], [0.24, 0.42, 0.09, 0.08, 3, 2.2], [0.49, 0.45, 0.1, 0.075, 3, 4], [0.77, 0.45, 0.085, 0.07, 3, 5.1],
		[1.0, 0.52, 0.1, 0.13, 4, 0.4], [0.6, 0.72, 0.065, 0.09, 3, 2.9], [0.12, 0.95, 0.12, 0.09, 4, 3.4], [0.93, 0.95, 0.13, 0.13, 5, 1.8],
		[0.45, 1.04, 0.13, 0.08, 3, 4.6], [-0.2, 0.7, 0.12, 0.2, 4, 2], [1.2, 0.75, 0.12, 0.2, 4, 3]
	],
	// prettier-ignore
	trees: [
		[0.075, 0.42, 0.5, 'palm'], [0.105, 0.44, 0.42, 'round'], [0.27, 0.37, 0.36, 'round'], [0.44, 0.37, 0.34, 'palm'], [0.71, 0.375, 0.36, 'palm'],
		[0.8, 0.38, 0.4, 'round'], [0.95, 0.43, 0.5, 'palm'], [0.975, 0.45, 0.42, 'round'], [0.01, 0.84, 0.8, 'palm'], [0.775, 0.64, 0.55, 'palm'],
		[1.0, 0.76, 0.8, 'palm'], [0.045, 1.0, 0.8, 'round'], [0.965, 0.99, 0.75, 'round'], [0.905, 1.03, 0.85, 'palm']
	],
	charms: {
		kite: [0.745, 0.315],
		gong: [0.725, 0.53],
		cakes: [0.17, 0.89],
		scarecrow: [0.47, 0.375],
		lantern: [0.835, 0.78],
		echo: [0.275, 0.41],
		saga: [0.945, 0.8],
		drum: [0.045, 0.7],
		knot: [0.56, 0.375],
		greedy: [0.265, 0.8]
	}
};
const TALL: Layout = {
	horizon: 0.255,
	spots: {
		play: [0.5, 0.7, 1],
		endless: [0.565, 0.325, 0.95],
		learn: [0.24, 0.46, 0.195],
		board: [0.78, 0.885, 1.02],
		wiki: [0.805, 0.52, 0.86],
		records: [0.22, 0.9, 0.62]
	},
	cloth: [340, 176],
	// prettier-ignore
	river: [[0.34, 0.25], [0.36, 0.3], [0.5, 0.35], [0.48, 0.42], [0.5, 0.49], [0.3, 0.55], [0.12, 0.6], [0.06, 0.7], [-0.1, 0.8], [-0.25, 0.84]],
	banks: [8, 58],
	// prettier-ignore
	roads: [
		{ from: 'hub', to: 'board', points: [[0.5, 0.79], [0.6, 0.875], [0.78, 0.895]] },
		{ from: 'board', to: 'wiki', points: [[0.78, 0.915], [0.92, 0.82], [0.9, 0.62], [0.805, 0.54]] },
		{ from: 'hub', to: 'fork', points: [[0.5, 0.79], [0.44, 0.875], [0.385, 0.885]] },
		{ from: 'fork', to: 'records', points: [[0.385, 0.885], [0.37, 0.9], [0.22, 0.925]] },
		{ from: 'records', to: 'bridge', points: [[0.22, 0.925], [0.045, 0.86], [0.06, 0.76], [0.17, 0.69], [0.165, 0.645], [0.1, 0.628]] },
		{ from: 'bridge', to: 'learn', points: [[0.1, 0.628], [0.045, 0.6], [0.05, 0.53], [0.09, 0.485], [0.24, 0.49]] },
		{ from: 'wiki', to: 'endless', points: [[0.805, 0.54], [0.7, 0.51], [0.735, 0.42], [0.565, 0.34]] },
		{ from: 'endless', to: 'pass', points: [[0.565, 0.34], [0.61, 0.29], [0.6, 0.255]] },
		{ from: 'learn', to: 'field', points: [[0.24, 0.49], [0.09, 0.45], [0.05, 0.4]] },
		{ from: 'board', to: 'paddy', points: [[0.78, 0.915], [0.63, 0.965], [0.52, 0.97]] }
	],
	bridge: [0.1, 0.628, 24],
	// prettier-ignore
	terraces: [
		[0.06, 0.37, 0.18, 0.05, 3, 1], [0.95, 0.4, 0.16, 0.05, 3, 2.2], [0.36, 0.385, 0.09, 0.03, 2, 4], [0.98, 0.72, 0.13, 0.08, 4, 5.1],
		[0.0, 0.8, 0.14, 0.05, 3, 0.4], [0.5, 0.97, 0.2, 0.06, 4, 2.9], [0.98, 1.0, 0.16, 0.05, 3, 3.4], [0.02, 0.5, 0.1, 0.04, 3, 3.4],
		[-0.2, 0.7, 0.12, 0.2, 4, 2], [1.25, 0.7, 0.12, 0.2, 4, 3]
	],
	// prettier-ignore
	trees: [
		[0.08, 0.32, 0.6, 'palm'], [0.18, 0.31, 0.46, 'round'], [0.9, 0.315, 0.56, 'round'], [0.5, 0.3, 0.4, 'palm'], [0.95, 0.47, 0.7, 'palm'],
		[0.33, 0.985, 0.7, 'round'], [0.7, 1.01, 0.8, 'round'], [0.97, 1.0, 0.8, 'palm']
	],
	charms: {
		kite: [0.36, 0.265],
		gong: [0.9, 0.595],
		cakes: [0.09, 0.545],
		scarecrow: [0.72, 0.31],
		lantern: [0.1, 0.3],
		echo: [0.27, 0.3],
		saga: [0.9, 0.35],
		drum: [0.47, 0.42],
		knot: [0.09, 0.655],
		greedy: [0.09, 0.42]
	}
};
export const layoutOf = (view: View) => (view.tall ? TALL : WIDE);
/** Where the land ends and the sky begins. */
export const horizonOf = (view: View) => view.top + view.span * layoutOf(view).horizon;
/** The land goes on this far past the edges, for when the camera moves. */
const MARGIN = 0.3;

/** Points along a curve that goes through all of these. */
function along(points: Point[], step: number): Point[] {
	const found: Point[] = [];
	for (let index = 0; index < points.length - 1; index++) {
		const before = points[max(0, index - 1)];
		const [from, to] = [points[index], points[index + 1]];
		const after = points[min(points.length - 1, index + 2)];
		const steps = max(2, round(hypot(to[0] - from[0], to[1] - from[1]) / step));
		for (let at = index ? 1 : 0; at <= steps; at++) {
			const share = at / steps;
			const [x, y] = [0, 1].map((axis) => {
				const [a, b, c, d] = [before[axis], from[axis], to[axis], after[axis]];
				return (
					0.5 *
					(2 * b +
						(c - a) * share +
						(2 * a - 5 * b + 4 * c - d) * share ** 2 +
						(3 * b - a - 3 * c + d) * share ** 3)
				);
			});
			found.push([x, y]);
		}
	}
	return found;
}
/** The same line, with a point every so often. */
function evenly(points: Point[], gap: number): Point[] {
	const found: Point[] = [points[0]];
	let left = gap;
	for (let index = 1; index < points.length; index++) {
		let from = points[index - 1];
		const to = points[index];
		let long = hypot(to[0] - from[0], to[1] - from[1]);
		while (long >= left) {
			from = [lerp(from[0], to[0], left / long), lerp(from[1], to[1], left / long)];
			found.push(from);
			long -= left;
			left = gap;
		}
		left -= long;
	}
	return [...found, points[points.length - 1]];
}

// ---- The paths, which go around the names, so that nobody disappears behind one.

export interface Box {
	left: number;
	right: number;
	top: number;
	bottom: number;
}
/** Where each name hangs, in units, and how much room a cat needs around it. */
let signs: Partial<Record<Spot, Box>> = {};
const [HALF, HIGH] = [30, 52];
let roads: Road[] = [];
let roadsFor = '';
/** The page says where its names are. The land is drawn again if that changes. */
export function hang(boxes: Partial<Record<Spot, Box>>) {
	if (JSON.stringify(boxes) === JSON.stringify(signs)) return;
	signs = boxes;
	hung++;
	roadsFor = '';
	drawn.clear();
}
/** How often the names have moved. Whatever goes around them is out of date after that. */
export let hung = 0;
export const signAt = (node: string) => signs[(node === 'hub' ? 'play' : node) as Spot];

/** Where a road ends: at the foot of a place, so whoever stands there is above its name. The stage's is passed below. */
export function nodeAt(view: View, node: string): Point {
	const { spots, roads } = layoutOf(view);
	const [x, y] = placed(view, spots.play);
	const sign = signs.play;
	if (node === 'west' || node === 'east') {
		const half = max(sign ? sign.right - x + HALF : 0, 236 * view.size);
		return [x + (node === 'west' ? -half : half), min(view.bottom - 6, y + 92 * view.size)];
	}
	if (node === 'hub') return [x, min(view.bottom - 4, max(y + 90, (sign?.bottom ?? 0) + HIGH))];
	if (node in spots) {
		const [middle, foot] = placed(view, spots[node as Spot]);
		return [middle, foot + 6];
	}
	const road = roads.find(({ from, to }) => from === node || to === node)!;
	return placed(view, road.from === node ? road.points[0] : road.points[road.points.length - 1]);
}

/** Leads the end of a path around its sign and up to the place from the side. */
function around(way: Point[], sign: Box, goal: Point): Point[] {
	const enters = way.findIndex(
		([x, y]) =>
			x > sign.left - HALF && x < sign.right + HALF && y > sign.top && y < sign.bottom + HIGH
	);
	if (enters <= 0) return way;
	const last = way[enters - 1];
	const side = last[0] < goal[0] ? sign.left - HALF : sign.right + HALF;
	let corner: Point[] = [last, [side, last[1]], [side, goal[1]], goal];
	// Twice through, each corner is cut in two.
	for (let pass = 0; pass < 2; pass++)
		corner = corner.flatMap((point, index): Point[] => {
			const next = corner[index + 1];
			if (!next) return [point];
			const [near, far] = [0.25, 0.75].map((share): Point => [
				lerp(point[0], next[0], share),
				lerp(point[1], next[1], share)
			]);
			if (index === 0) return [point, far];
			return index === corner.length - 2 ? [near, next] : [near, far];
		});
	return [...way.slice(0, enters - 1), ...corner];
}
export function roadsOf(view: View): Road[] {
	const key = [view.width, view.height, view.unit].join();
	if (key === roadsFor) return roads;
	roadsFor = key;
	const { play } = signs;
	// On a phone held sideways nobody fits under the stage's name, so its two sides aren't connected.
	const cramped = !!play && play.bottom + HIGH * 0.8 > view.bottom;
	const clear = ([x]: Point) => !cramped || x < play.left - HALF || x > play.right + HALF;
	roads = layoutOf(view).roads.map(({ from: start, to, points }) => {
		const from = start !== 'hub' || !cramped ? start : to === 'board' ? 'east' : 'west';
		const between = points.slice(1, -1).map((point) => placed(view, point));
		let way = along([nodeAt(view, from), ...between.filter(clear), nodeAt(view, to)], 6);
		const [first, last] = [from, to].map((node) => (node === 'hub' ? undefined : signAt(node)));
		if (first) way = around(way.reverse(), first, nodeAt(view, from)).reverse();
		if (last) way = around(way, last, nodeAt(view, to));
		return { from, to, points: evenly(way, 6) };
	});
	return roads;
}

// ---- The land.

/** The land without what stands on it, and where its river catches the light. */
interface Ground {
	land: OffscreenCanvas;
	ripples: Point[][];
}
/** Drawn once for each size of the stage. */
const drawn = new Map<string, Ground>();
export function river(context: CanvasRenderingContext2D, view: View, time: number) {
	const { ripples } = ground(view);
	context.strokeStyle = mix(DAY[2], DAY[3], 0.35);
	context.lineCap = 'round';
	ripples.forEach((points, index) => {
		const share = (time * 0.55 + index * 0.37) % 1;
		const [from, bend, to] = [0, 0.3, 0.6].map((ahead): Point => {
			const at = min(2.99, (share + ahead * 0.5) * 2.4);
			const [before, after] = [points[Math.floor(at)], points[Math.floor(at) + 1]];
			return [lerp(before[0], after[0], at % 1), lerp(before[1], after[1], at % 1)];
		});
		context.globalAlpha = sin(share * PI);
		context.lineWidth = 1.4 + (index / ripples.length) * 2.2;
		context.beginPath();
		context.moveTo(...from);
		context.quadraticCurveTo(...bend, ...to);
		context.stroke();
	});
	context.globalAlpha = 1;
}

/** The same land after dark, for the map between two scenes. */
function dusk(day: OffscreenCanvas) {
	const night = new OffscreenCanvas(day.width, day.height);
	const paint = night.getContext('2d')!;
	paint.drawImage(day, 0, 0);
	paint.globalCompositeOperation = 'source-atop';
	paint.fillStyle = 'rgb(34 12 44 / 0.5)';
	paint.fillRect(0, 0, day.width, day.height);
	return night;
}
function ground(view: View, evening = false): Ground {
	const key = [view.width, view.height, view.scale, evening].join();
	const before = drawn.get(key);
	if (before) return before;
	if (drawn.size > 3) drawn.clear();
	const day = evening ? ground(view) : survey(view);
	const made = evening ? { ...day, land: dusk(day.land) } : day;
	drawn.set(key, made);
	return made;
}
function survey(view: View): Ground {
	const { width, bottom, tall, scale } = view;
	const layout = layoutOf(view);
	const far = horizonOf(view);
	const canvas = new OffscreenCanvas(
		round(width * (1 + MARGIN * 2) * scale),
		round((bottom - far + 60) * scale)
	);
	const paint = canvas.getContext('2d')!;
	paint.scale(scale, scale);
	paint.translate(width * MARGIN, 30 - far);
	/** How near something is, from 0 at the horizon. */
	const near = (y: number) => (y - far) / (bottom - far);

	const earth = paint.createLinearGradient(0, far, 0, bottom);
	earth.addColorStop(0, mix(DAY[2], DAY[3], 0.45));
	earth.addColorStop(0.35, mix(DAY[2], DAY[3], 0.9));
	earth.addColorStop(1, mix(DAY[3], DAY[4], 0.8));
	paint.fillStyle = earth;
	paint.beginPath();
	paint.moveTo(-width * MARGIN, bottom + 60);
	for (let x = -width * MARGIN; x <= width * (1 + MARGIN); x += 24)
		paint.lineTo(x, far + sin((x / width) * 9) * 6 + sin((x / width) * 23 + 1) * 3);
	paint.lineTo(width * (1 + MARGIN), bottom + 60);
	paint.fill();
	paint.clip();
	// The show lights up the village around it.
	const [x, y] = placed(view, layout.spots.play);
	const reach = tall ? width * 0.75 : width * 0.36;
	const glow = paint.createRadialGradient(x, y - 60, 0, x, y - 60, reach);
	glow.addColorStop(0, '#ffcf82b0');
	glow.addColorStop(0.45, '#f6a45a50');
	glow.addColorStop(1, '#f6a45a00');
	paint.fillStyle = glow;
	paint.fillRect(x - reach, y - reach - 60, reach * 2, reach * 2);

	const light = mix(DAY[1], DAY[0], 0.3);
	for (const terrace of layout.terraces) terraced(paint, view, terrace, near, light);
	const ripples = stream(paint, view, light);
	// Paths are rows of small holes, the way leather is worked.
	for (const road of roadsOf(view))
		for (const [x, y] of evenly(road.points, tall ? 21 : 16)) {
			const size = 2 + max(0, near(y)) * 3;
			for (const [color, radius, down] of [
				['#1d100e70', size + 2, 1.6],
				[light, size, 0]
			] as const) {
				paint.fillStyle = color;
				paint.beginPath();
				paint.arc(x, y + down, radius, 0, 7);
				paint.fill();
			}
		}
	const [bridgeX, bridgeY] = placed(view, layout.bridge);
	paint.translate(bridgeX, bridgeY);
	paint.rotate((layout.bridge[2] * PI) / 180);
	paint.fillStyle = INK;
	paint.fillRect(-46, -15, 92, 30);
	paint.fillStyle = mix(DAY[3], DAY[2], 0.6);
	for (let plank = -40; plank < 40; plank += 10) paint.fillRect(plank, -10, 6, 20);
	paint.setTransform(scale, 0, 0, scale, 0, 0);
	weave(paint as unknown as CanvasRenderingContext2D, {
		width: width * (1 + MARGIN * 2),
		top: 0,
		bottom: bottom - far + 60
	});
	return { land: canvas, ripples };
}
/** Every step of the hill has its own edge and its own row of rice. */
function terraced(
	paint: Drawing,
	view: View,
	[across, down, wide, high, rings, seed]: Layout['terraces'][number],
	near: (y: number) => number,
	light: string
) {
	const [x, y] = placed(view, [across, down]);
	const edge = (angle: number, share: number): Point => {
		const wobble = 1 + 0.13 * sin(angle * 3 + seed) + 0.07 * sin(angle * 5 + seed * 2.3);
		return [
			x + cos(angle) * wide * view.width * share * wobble,
			y + sin(angle) * high * view.span * share * wobble - (1 - share) * 16
		];
	};
	const size = 0.6 + near(y) * 0.6;
	for (let ring = 0; ring < rings; ring++) {
		const share = 1 - (ring / rings) * 0.86;
		paint.beginPath();
		for (let step = 0; step <= 60; step++) paint.lineTo(...edge((step / 60) * PI * 2, share));
		paint.closePath();
		paint.fillStyle = `rgb(255 196 112 / ${0.07 + ring * 0.035})`;
		paint.fill();
		paint.strokeStyle = '#1d100e66';
		paint.lineWidth = 2.6;
		paint.stroke();
		paint.strokeStyle = ring % 2 ? '#1d100e88' : `${light}9a`;
		paint.lineWidth = 2;
		paint.beginPath();
		const blades = round((wide * view.width * share * 5) / (15 * size));
		for (let blade = 0; blade < blades; blade++) {
			const [bladeX, bladeY] = edge((blade / blades) * PI * 2, share - 0.45 / rings);
			paint.moveTo(bladeX, bladeY + 3);
			paint.quadraticCurveTo(bladeX, bladeY - 5 * size, bladeX + 5 * size, bladeY - 9 * size);
		}
		paint.stroke();
	}
}
/** The river is cut out, so it's as bright as the lamp. Says where it catches the light. */
function stream(paint: Drawing, view: View, light: string) {
	const { river, banks } = layoutOf(view);
	const middle = along(
		river.map((point) => placed(view, point)),
		14
	);
	const side = (index: number, way: number): Point => {
		const before = middle[max(0, index - 1)];
		const after = middle[min(middle.length - 1, index + 1)];
		const long = hypot(after[0] - before[0], after[1] - before[1]) || 1;
		const half = (lerp(...banks, (index / middle.length) ** 1.25) / 2) * way;
		return [
			middle[index][0] - ((after[1] - before[1]) / long) * half,
			middle[index][1] + ((after[0] - before[0]) / long) * half
		];
	};
	for (const [grown, color] of [
		[1.45, '#1d100e88'],
		[1, light]
	] as const) {
		paint.fillStyle = color;
		paint.beginPath();
		for (let index = 0; index < middle.length; index++) paint.lineTo(...side(index, grown));
		for (let index = middle.length - 1; index >= 0; index--) paint.lineTo(...side(index, -grown));
		paint.fill();
	}
	const ripples: Point[][] = [];
	for (let index = 2; index < middle.length - 3; index += 3) {
		const across = ((index * 7) % 5) / 5 - 0.4;
		ripples.push([0, 1, 2, 3].map((ahead) => side(min(middle.length - 1, index + ahead), across)));
	}
	return ripples;
}

// ---- The camera, which comes down from the hill.

/** This point of the map there, so much larger, and how far it has come down to eye level. */
export interface Camera {
	from: Point;
	to: Point;
	zoom: number;
	tilt: number;
}
export const STILL: Camera = { from: [0, 0], to: [0, 0], zoom: 1, tilt: 0 };
export function through(view: View, { from, to, zoom, tilt }: Camera) {
	const { top, bottom, span } = view;
	const far = horizonOf(view);
	const level = lerp(far, top + span * EYE, tilt);
	const press = (bottom - level) / (bottom - far);
	// Coming down keeps the front of the land where it is. Walking up to something doesn't.
	const flat = (y: number) => to[1] + (y - from[1]) * zoom;
	const down = tilt > 0;
	return {
		level: down ? level : flat(far),
		x: (x: number) => to[0] + (x - from[0]) * zoom,
		y: (y: number) => (down ? level + (y - far) * press : flat(y)),
		zoom,
		press: down ? press : zoom
	};
}
/** Lays the land under everything. */
export function lay(
	context: CanvasRenderingContext2D,
	view: View,
	camera: Camera,
	evening = false
) {
	const { land } = ground(view, evening);
	const seen = through(view, camera);
	const { scale } = view;
	// On whole pixels while it stands still, which is much quicker.
	const whole = (at: number) => (seen.zoom === 1 ? round(at * scale) / scale : at);
	context.drawImage(
		land,
		whole(seen.x(-view.width * MARGIN)),
		whole(seen.y(horizonOf(view) - 30)),
		(land.width / scale) * seen.zoom,
		(land.height / scale) * seen.press
	);
}

// ---- What stands on the land. Everything is drawn around its own foot.

export interface Standing {
	x: number;
	y: number;
	scale: number;
	draw: () => void;
}

function tree(context: Drawing, kind: 'palm' | 'round', time: number, color: string) {
	const { line, petal, fill, joint } = pen(context, color);
	const palm = kind === 'palm';
	const sway = sin(time * 0.9 + (palm ? 0 : 2)) * 1.6;
	joint(0, 0, sway * (palm ? 1 : 0.7), () => {
		if (!palm) {
			line('M0 0V-52M0 -30L-20 -54M0 -36L18 -58', 7, color);
			return fill(
				'M-52 -56C-66 -84 -40 -104 -24 -98C-18 -124 22 -126 30 -100C54 -104 64 -76 48 -56C36 -46 -40 -46 -52 -56Z',
				color
			);
		}
		line('M0 0C-6 -44 -2 -84 14 -118', 8, color);
		for (const [angle, long] of [
			[-170, 62],
			[-145, 66],
			[-112, 56],
			[-72, 56],
			[-38, 66],
			[-8, 62],
			[22, 44],
			[158, 44]
		])
			petal(14, -118, long, 12, angle + sway * 2, color);
	});
}
/** Points both ways: the endless road. */
function signpost(context: Drawing, scale: number, light: string) {
	stand(context, { x: 0, y: 0, scale, light }, ({ line, fill }) => {
		line('M0 0V-92', 8);
		fill('M-10 -90H46L62 -77L46 -64H-10Z');
		fill('M10 -58H-42L-56 -46L-42 -34H10Z');
		line('M4 -77H42M-36 -46H0', 4, light);
	});
}
/** The little stage, with whatever plays on its cloth. */
export function theater(
	context: CanvasRenderingContext2D,
	{
		x,
		y,
		width,
		height,
		scale
	}: { x: number; y: number; width: number; height: number; scale: number },
	light: string,
	play: () => void
) {
	const { fill, line, petal } = pen(context, light);
	const [left, right, high] = [x - width / 2, x + width / 2, y - height];
	const by = (steps: number) => steps * scale;
	// Its frame and its roof.
	fill(`M${left - by(46)} ${y + by(14)}H${right + by(46)}V${y + by(30)}H${left - by(46)}Z`);
	for (let post = 0; post < 5; post++) {
		const at = lerp(left - by(30), right + by(30), post / 4);
		line(`M${at} ${y + by(28)}V${y + by(46)}`, by(10));
	}
	// Nothing is painted where the cloth will hang.
	const hole = `M${left + 2} ${high + 2}V${y - 2}H${right - 2}V${high + 2}Z`;
	fill(
		`M${left - by(16)} ${high - by(10)}H${right + by(16)}V${y + by(16)}H${left - by(16)}Z${hole}`
	);
	fill(
		`M${left - by(74)} ${high + by(8)}C${left} ${high - by(8)} ${left + by(40)} ${high - by(34)} ${left + by(66)} ${high - by(66)}L${left + by(48)} ${high - by(92)}L${left + by(96)} ${high - by(74)}H${right - by(96)}L${right - by(48)} ${high - by(92)}L${right - by(66)} ${high - by(66)}C${right - by(40)} ${high - by(34)} ${right} ${high - by(8)} ${right + by(74)} ${high + by(8)}C${right} ${high} ${left} ${high} ${left - by(74)} ${high + by(8)}Z`
	);
	for (let index = -5; index <= 5; index++)
		petal(x + by(index * 19), high - by(42), by(16), by(4), 90);
	context.save();
	context.beginPath();
	context.rect(left, high, width, height);
	context.clip();
	play();
	context.restore();
}

/** Everything that stands in the village, except the little stage and whoever is up and about. */
export function buildings(
	context: CanvasRenderingContext2D,
	view: View,
	{
		light,
		tint,
		time,
		pointed
	}: { light: string; tint: string; time: number; pointed: Spot | null }
): Standing[] {
	const { trees, spots } = layoutOf(view);
	const list: Standing[] = trees.map(([across, down, scale, kind], index) => {
		const [x, y] = placed(view, [across, down]);
		return { x, y, scale, draw: () => tree(context, kind, time + index, tint) };
	});
	const place = (spot: Spot, draw: (light: string, scale: number) => void) => {
		const [x, y] = placed(view, spots[spot]);
		const chosen = pointed === spot;
		const lit = () => {
			// The one that's pointed at is lit up.
			if (chosen) {
				const halo = context.createRadialGradient(0, -60, 0, 0, -60, 190);
				halo.addColorStop(0, '#fff3c9e0');
				halo.addColorStop(1, '#fff3c900');
				context.fillStyle = halo;
				context.fillRect(-190, -250, 380, 380);
			}
			draw(chosen ? '#fffbe8' : light, spots[spot][2]);
		};
		list.push({ x, y, scale: 1, draw: lit });
	};
	/** One that never moves, and how far it reaches around its foot at its own size. */
	const standing = (
		spot: Spot,
		reach: readonly [number, number, number, number],
		draw: (paint: Drawing, spot: { x: number; y: number; scale: number; light: string }) => void
	) =>
		place(spot, (light, scale) => {
			const [left, top, right, bottom] = reach.map((far) => far * scale);
			const at = { x: 0, y: 0, scale, light };
			still(context, `${spot} ${light}`, [left, top, right, bottom], (paint) => draw(paint, at));
		});
	standing('endless', [-64, -98, 70, 8], (paint, { scale, light }) =>
		signpost(paint, scale, light)
	);
	standing('wiki', [-140, -218, 140, 8], library);
	standing('board', [-72, -146, 72, 8], noticeBoard);
	place('learn', (light, scale) => smallPavilion(context, { x: 0, y: 0, scale, light }, time));
	standing('records', [-134, -356, 330, 12], (paint, { scale, light }) => {
		granary(paint, { x: 0, y: -150 * scale, scale, light });
		for (let index = 0; index < 3; index++) {
			const x = 86 * scale + 24 + index * 27;
			sack(paint, { x, y: -14, scale: 0.5, light, full: true });
		}
	});
	return list;
}
