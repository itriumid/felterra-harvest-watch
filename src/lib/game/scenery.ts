// The lit cloth behind everything: the lamp, the volcanoes, the rice fields and the red hem. The stage keeps
// what stands still on it in one picture and draws the rice anew for every frame, so the wind can go over it.
// The picture people share hangs the same cloth.

import { shelf } from './kept.ts';
import { INK } from './puppets.ts';
import { clamp, type View } from './view.ts';

const { sin, max, min, floor, abs, round, ceil } = Math;

// The lamp's light through the night, from its middle out. The last is dawn.
const SKIES = [
	['#fff0c4', '#fcd88f', '#e99a4e', '#a44a35', '#5c2630'],
	['#ffeabc', '#fac77c', '#df7f45', '#963b35', '#4d1f2e'],
	['#ffe2b0', '#f3ab68', '#c95f45', '#7c2d3b', '#3a1930'],
	['#ffdba6', '#e6975f', '#a94c55', '#5d2848', '#29142f'],
	['#fffaf0', '#fdecd2', '#f6cfb4', '#d9a7a6', '#a88596']
];
export const DAWN = SKIES.length - 1;
/** The village by day. The land on the map is always lit like this. */
export const DAY = SKIES[0];
/** Every other place has a light of its own. */
export const LIGHTS = {
	map: DAY,
	evening: ['#ffd596', '#cf7f56', '#84404e', '#47213f', '#22122b'],
	board: ['#ffdca4', '#ee9d61', '#bd5748', '#6d2a3c', '#321730'],
	learn: ['#fffdee', '#faf3cb', '#e6dd9c', '#a3ad6d', '#4f6f52']
};

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
export const mix = (first: string, second: string, share: number) => {
	const [a, b] = [rgb(first), rgb(second)];
	return `#${a
		.map((value, index) =>
			round(value + (b[index] - value) * share)
				.toString(16)
				.padStart(2, '0')
		)
		.join('')}`;
};
export const blend = (first: string[], second: string[], share: number) =>
	first.map((color, index) => mix(color, second[index], share));

/** The sky at this point of the night. Between two skies it only changes in small steps. */
let skies = { shade: -1, colors: DAY };
export function skyAt(shade: number) {
	const step = round(shade * 24) / 24;
	if (skies.shade !== step) {
		const from = min(DAWN - 1, floor(step));
		skies = { shade: step, colors: blend(SKIES[from], SKIES[from + 1], step - from) };
	}
	return skies.colors;
}
/** What shines through the holes in a puppet, and the edge of whoever sits in front of the cloth. */
export const lightOf = (colors: string[]) => mix(colors[1], colors[0], 0.35);
export const rimOf = (colors: string[]) => mix('#d98a4a', colors[2], 0.3);

type Cloth = Pick<View, 'width' | 'height' | 'top' | 'bottom' | 'span'>;

/** Lights the cloth with the lamp behind it. */
export function glow(
	context: CanvasRenderingContext2D,
	{ width, top, bottom, span }: Cloth,
	colors: string[],
	low = bottom
) {
	const reach = max(width * 0.6, span * 0.95);
	const [x, y] = [width / 2, top + span * 0.24];
	const lamp = context.createRadialGradient(x, y, 0, x, y, reach);
	[0, 0.24, 0.56, 0.86, 1].forEach((stop, index) => lamp.addColorStop(stop, colors[index]));
	context.fillStyle = lamp;
	context.fillRect(0, top, width, low - top);
}
/** On the map there's one of it, and one on the little stage. */
const cloths = shelf(2);
/** What's painted on the cloth and stands still, all in one picture: its light down to `low`, and `paint` over it. */
export function painted(
	context: CanvasRenderingContext2D,
	view: Cloth,
	colors: string[],
	{ name, low, paint }: { name: string; low: number; paint: (on: CanvasRenderingContext2D) => void }
) {
	const { width, top, bottom } = view;
	cloths(context, `${name} ${colors}`, [0, top, width, bottom], (on) => {
		// Nobody sees the threads while everything moves, only that they make it a little darker.
		const moving = on === context;
		glow(on, view, moving ? colors.map((color) => mix(color, THREAD, 0.035)) : colors, low);
		paint(on);
		if (!moving) weave(on, view, low);
	});
}
/** Seen from the hill they're smaller, and stand on the horizon at `level`. */
interface Hills {
	level: number;
	size: number;
}
/** The outlines of two volcanoes: slopes that steepen to a broken top. */
function hills({ width, top, span }: Cloth, { level, size }: Hills) {
	const wide = max(420, width * 0.36);
	return [
		[0.74, 0.3, 0.18, wide],
		[0.36, 0.42, 0.36, wide * 0.8]
	].map(([middle, peak, share, reach]) => {
		const [x, y, base] = [width * middle, top + span * peak, top + span * 0.72];
		const outline = new Path2D();
		const slopes = new Path2D();
		slopes.moveTo(x - reach, base);
		slopes.bezierCurveTo(x - reach * 0.45, base - 10, x - reach * 0.16, y + 50, x - 26, y);
		slopes.quadraticCurveTo(x - 8, y + 12, x + 4, y + 5);
		slopes.quadraticCurveTo(x + 14, y - 4, x + 24, y + 2);
		slopes.bezierCurveTo(x + reach * 0.18, y + 55, x + reach * 0.5, base - 12, x + reach, base);
		const from = level ? level - (top + span * EYE) * size : 0;
		outline.addPath(slopes, { a: size, d: size, e: x * (1 - size), f: from });
		return { outline, share };
	});
}
export function volcanoes(
	context: CanvasRenderingContext2D,
	view: Cloth,
	colors: string[],
	where: Hills = { level: 0, size: 1 }
) {
	for (const { outline, share } of hills(view, where)) {
		context.fillStyle = mix(colors[2], colors[3], share) + '99';
		context.fill(outline);
	}
}
/** Draws only what the volcanoes don't hide. */
export function behindHills(
	context: CanvasRenderingContext2D,
	view: Cloth,
	where: Hills,
	draw: () => void
) {
	context.save();
	for (const { outline } of hills(view, where)) {
		const sky = new Path2D();
		sky.rect(-view.width, 0, view.width * 3, view.height);
		sky.addPath(outline);
		context.clip(sky, 'evenodd');
	}
	draw();
	context.restore();
}
/** Where the horizon is for someone standing in the village, as a share of the cloth. */
export const EYE = 0.61;

interface Rice {
	clock?: number;
	/** It comes up to eye level as this gets to 1. */
	rise?: number;
}
const rows = ({ width, top, span }: Cloth, colors: string[], rise = 1) =>
	[
		[EYE, 20, 0.12],
		[0.72, 17, 0.42],
		[0.84, 12, 0.74]
	].map(([share, wave, dark], layer) => {
		const low = top + span * share + (1 - rise) * span * (0.42 + layer * 0.12);
		return {
			color: mix(colors[3], mix(colors[4], INK, 0.35), dark),
			edge: (x: number) => low + sin((x / width) * 7 + layer * 1.9) * wave * 0.7
		};
	});
/** The fields in front, without what grows on them. */
export function fields(
	context: CanvasRenderingContext2D,
	view: Cloth,
	colors: string[],
	{ rise }: Rice = {}
) {
	const { width, height } = view;
	for (const { color, edge } of rows(view, colors, rise)) {
		context.fillStyle = color;
		context.beginPath();
		context.moveTo(0, height);
		for (let x = 0; x <= width + 30; x += 30) context.lineTo(x, edge(x));
		context.lineTo(width, height);
		context.fill();
	}
}
/** The rice on the fields, with the wind going over it in gusts. */
export function rice(
	context: CanvasRenderingContext2D,
	view: Cloth,
	colors: string[],
	{ clock = 0, rise }: Rice = {}
) {
	for (const [layer, { color, edge }] of rows(view, colors, rise).entries()) {
		context.fillStyle = color;
		context.beginPath();
		// Filled, because lines take three times as long.
		for (let blade = 0; blade * 24 < view.width; blade++) {
			const x = blade * 24 + 6;
			// The same for this blade every time.
			const chance = abs(sin(blade * 12.9898 + layer * 78.233) * 43758.5453) % 1;
			const wind = max(0, sin(clock * 1.2 - blade * 0.16 + layer)) ** 2 * 9;
			const gust = clock ? wind + sin(clock * 2.3 + blade) * 1.2 : 0;
			const [lean, tall] = [6 + chance * 6 + gust, 14 + chance * 11 - gust * 0.25];
			const foot = edge(x);
			context.moveTo(x - 1.6, foot + 4);
			context.quadraticCurveTo(x - 0.4, foot - tall * 0.6, x + lean, foot - tall);
			context.quadraticCurveTo(x + 2.8, foot - tall * 0.56, x + 1.8, foot + 4);
		}
		context.fill();
	}
}

const THREAD = '#3a120a';
const weaves = new Map<number, CanvasPattern>();
/** The threads of the cloth, over what's painted on it. They lie on whole pixels, which is much quicker. */
export function weave(
	context: CanvasRenderingContext2D,
	{ width, top, bottom }: Pick<Cloth, 'width' | 'top' | 'bottom'>,
	low = bottom
) {
	const { a: scale, e, f } = context.getTransform();
	const apart = max(2, round(4 * scale));
	let pattern = weaves.get(apart);
	if (!pattern) {
		const patch = new OffscreenCanvas(apart, apart);
		const paint = patch.getContext('2d')!;
		const thick = max(1, round(apart * 0.35));
		paint.fillStyle = `${THREAD}0c`;
		paint.fillRect(0, 0, apart, thick);
		paint.fillRect(0, 0, thick, apart);
		pattern = context.createPattern(patch, 'repeat')!;
		if (weaves.size > 40) weaves.clear();
		weaves.set(apart, pattern);
	}
	context.save();
	context.setTransform(1, 0, 0, 1, round(e), round(f + top * scale));
	context.fillStyle = pattern;
	context.fillRect(0, 0, ceil(width * scale), ceil((low - top) * scale));
	context.restore();
}

/** The dark in front of the cloth, and its red hem above and below. */
export function hem(context: CanvasRenderingContext2D, { width, height, top, bottom }: Cloth) {
	context.fillStyle = '#140b0b';
	context.fillRect(0, bottom, width, height - bottom);
	context.fillStyle = '#7c1f2a';
	context.fillRect(0, top - 14, width, 14);
	context.fillRect(0, bottom, width, 18);
	context.fillStyle = '#e0a24d';
	context.beginPath();
	for (let x = 4; x < width; x += 24)
		for (const [y, tall] of [
			[top - 2, 9],
			[bottom + 14, 10]
		]) {
			context.moveTo(x, y);
			context.lineTo(x + 8, y - tall);
			context.lineTo(x + 16, y);
		}
	context.fill();
}

/** The cloth and everything painted on it, standing still. */
export function scenery(
	{ width, height, top, bottom, scale }: Omit<Cloth, 'span'> & { scale: number },
	shade: number
) {
	const cloth = { width, height, top, bottom, span: bottom - top };
	const colors = skyAt(clamp(shade / DAWN) * DAWN);
	const picture = new OffscreenCanvas(round(width * scale), round(height * scale));
	// It draws the same way, only it isn't on the page.
	const paint = picture.getContext('2d') as unknown as CanvasRenderingContext2D;
	paint.scale(scale, scale);
	glow(paint, cloth, colors);
	volcanoes(paint, cloth, colors);
	fields(paint, cloth, colors);
	rice(paint, cloth, colors);
	weave(paint, cloth);
	hem(paint, cloth);
	return { picture, light: lightOf(colors), rim: rimOf(colors) };
}
