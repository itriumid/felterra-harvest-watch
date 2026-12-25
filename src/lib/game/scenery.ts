// The lit cloth behind everything: the lamp, the volcanoes, the rice fields and the red hem. The stage
// draws it anew for every frame, so the wind can go over the rice, and the picture people share hangs it too.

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
	{ width, top, span }: Cloth,
	colors: string[]
) {
	const reach = max(width * 0.6, span * 0.95);
	const [x, y] = [width / 2, top + span * 0.24];
	const lamp = context.createRadialGradient(x, y, 0, x, y, reach);
	[0, 0.24, 0.56, 0.86, 1].forEach((stop, index) => lamp.addColorStop(stop, colors[index]));
	context.fillStyle = lamp;
	context.fillRect(0, top, width, span);
}
/** The last few that stood still. Without a graphics card that light is the slowest thing on the stage. */
let kept: { key: string; picture: OffscreenCanvas | null }[] = [];
/** The same light, painted once and kept for as long as nothing about it changes. */
export function lit(
	context: CanvasRenderingContext2D,
	cloth: Cloth,
	colors: string[],
	/** How much brighter it is right now, from 0 to 1. A flame is never quite still. */
	flicker = 0
) {
	const { a: scale, e, f } = context.getTransform();
	const { width, top, span } = cloth;
	const key = [width, top, span, scale, ...colors].join();
	let now = kept.find((one) => one.key === key);
	if (!now) {
		// On the way from one place to another every moment has its own light, so that isn't kept.
		now = { key, picture: null };
		kept = [...kept.slice(-2), now];
		glow(context, cloth, colors);
	} else {
		if (!now.picture) {
			now.picture = new OffscreenCanvas(ceil(width * scale), ceil(span * scale));
			const paint = now.picture.getContext('2d') as unknown as CanvasRenderingContext2D;
			paint.scale(scale, scale);
			glow(paint, { ...cloth, top: 0 }, colors);
		}
		context.save();
		context.setTransform(1, 0, 0, 1, round(e), round(f + top * scale));
		context.drawImage(now.picture, 0, 0);
		context.restore();
	}
	if (!flicker) return;
	context.save();
	context.globalAlpha *= flicker;
	context.fillStyle = colors[0];
	context.fillRect(0, top, width, span);
	context.restore();
}

/** Two volcanoes: slopes that steepen to a broken top. From the hill they're smaller, and stand on the horizon. */
export function volcanoes(
	context: CanvasRenderingContext2D,
	{ width, top, span }: Cloth,
	colors: string[],
	{ level, size }: { level: number; size: number } = { level: 0, size: 1 }
) {
	const wide = max(420, width * 0.36);
	for (const [middle, peak, share, reach] of [
		[0.74, 0.3, 0.18, wide],
		[0.36, 0.42, 0.36, wide * 0.8]
	]) {
		const [x, y, base] = [width * middle, top + span * peak, top + span * 0.72];
		context.save();
		if (level) {
			context.translate(x, level);
			context.scale(size, size);
			context.translate(-x, -(top + span * EYE));
		}
		context.fillStyle = mix(colors[2], colors[3], share) + '99';
		context.beginPath();
		context.moveTo(x - reach, base);
		context.bezierCurveTo(x - reach * 0.45, base - 10, x - reach * 0.16, y + 50, x - 26, y);
		context.quadraticCurveTo(x - 8, y + 12, x + 4, y + 5);
		context.quadraticCurveTo(x + 14, y - 4, x + 24, y + 2);
		context.bezierCurveTo(x + reach * 0.18, y + 55, x + reach * 0.5, base - 12, x + reach, base);
		context.fill();
		context.restore();
	}
}
/** Where the horizon is for someone standing in the village, as a share of the cloth. */
export const EYE = 0.61;

/** The rice in front, with the wind going over it in gusts. It comes up to eye level as `rise` gets to 1. */
export function paddies(
	context: CanvasRenderingContext2D,
	{ width, height, top, span }: Cloth,
	colors: string[],
	{ clock = 0, rise = 1 }: { clock?: number; rise?: number } = {}
) {
	[
		[EYE, 20, 0.12],
		[0.72, 17, 0.42],
		[0.84, 12, 0.74]
	].forEach(([share, wave, dark], layer) => {
		const low = top + span * share + (1 - rise) * span * (0.42 + layer * 0.12);
		const edge = (x: number) => low + sin((x / width) * 7 + layer * 1.9) * wave * 0.7;
		context.fillStyle = context.strokeStyle = mix(colors[3], mix(colors[4], INK, 0.35), dark);
		context.beginPath();
		context.moveTo(0, height);
		for (let x = 0; x <= width + 30; x += 30) context.lineTo(x, edge(x));
		context.lineTo(width, height);
		context.fill();
		context.lineCap = 'round';
		context.lineWidth = 2.4;
		context.beginPath();
		for (let blade = 0; blade * 24 < width; blade++) {
			const x = blade * 24 + 6;
			// The same for this blade every time.
			const chance = abs(sin(blade * 12.9898 + layer * 78.233) * 43758.5453) % 1;
			const wind = max(0, sin(clock * 1.2 - blade * 0.16 + layer)) ** 2 * 9;
			const gust = clock ? wind + sin(clock * 2.3 + blade) * 1.2 : 0;
			const [lean, tall] = [6 + chance * 6 + gust, 14 + chance * 11 - gust * 0.25];
			context.moveTo(x, edge(x) + 4);
			context.quadraticCurveTo(x + 1, edge(x) - tall * 0.6, x + lean, edge(x) - tall);
		}
		context.stroke();
	});
}

const weaves = new Map<number, CanvasPattern>();
/** The threads of the cloth, over everything painted on it. They lie on whole pixels, which is much quicker. */
export function weave(context: CanvasRenderingContext2D, { width, top, span }: Cloth) {
	const { a: scale, e, f } = context.getTransform();
	const apart = max(2, round(4 * scale));
	let pattern = weaves.get(apart);
	if (!pattern) {
		const patch = new OffscreenCanvas(apart, apart);
		const paint = patch.getContext('2d')!;
		const thick = max(1, round(apart * 0.35));
		paint.fillStyle = '#3a120a0c';
		paint.fillRect(0, 0, apart, thick);
		paint.fillRect(0, 0, thick, apart);
		pattern = context.createPattern(patch, 'repeat')!;
		if (weaves.size > 40) weaves.clear();
		weaves.set(apart, pattern);
	}
	context.save();
	context.setTransform(1, 0, 0, 1, round(e), round(f + top * scale));
	context.fillStyle = pattern;
	context.fillRect(0, 0, ceil(width * scale), ceil(span * scale));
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
	paddies(paint, cloth, colors);
	weave(paint, cloth);
	hem(paint, cloth);
	return { picture, light: lightOf(colors), rim: rimOf(colors) };
}
