// The lit cloth behind everything: the sky, the volcanoes, the terraces and the red hem. The stage hangs
// it, and so does the picture people share.

import { INK } from './puppets.ts';
import { seeded } from './nights.ts';

// The lamp's light through the night, from its middle out. The last is dawn.
const SKIES = [
	['#fff0c4', '#fcd88f', '#e99a4e', '#a44a35', '#5c2630'],
	['#ffeabc', '#fac77c', '#df7f45', '#963b35', '#4d1f2e'],
	['#ffe2b0', '#f3ab68', '#c95f45', '#7c2d3b', '#3a1930'],
	['#ffdba6', '#e6975f', '#a94c55', '#5d2848', '#29142f'],
	['#fffaf0', '#fdecd2', '#f6cfb4', '#d9a7a6', '#a88596']
];
export const DAWN = SKIES.length - 1;

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
export const mix = (first: string, second: string, share: number) => {
	const [a, b] = [rgb(first), rgb(second)];
	return `#${a
		.map((value, index) =>
			Math.round(value + (b[index] - value) * share)
				.toString(16)
				.padStart(2, '0')
		)
		.join('')}`;
};

interface Room {
	width: number;
	height: number;
	/** Where the cloth hangs. Its hem goes a little past both. */
	top: number;
	bottom: number;
	/** Pixels to one step of the drawing. */
	scale: number;
}

/** The cloth and everything painted on it that doesn't move, kept until the light changes. */
export function scenery({ width, height, top, bottom, scale }: Room, shade: number) {
	const span = bottom - top;
	const from = Math.min(DAWN - 1, Math.floor(shade));
	const colors = SKIES[from].map((color, index) =>
		mix(color, SKIES[from + 1][index], shade - from)
	);
	const picture = new OffscreenCanvas(Math.round(width * scale), Math.round(height * scale));
	const paint = picture.getContext('2d')!;
	paint.scale(scale, scale);
	paint.fillStyle = '#140b0b';
	paint.fillRect(0, 0, width, height);
	paint.save();
	paint.beginPath();
	paint.rect(0, top, width, span);
	paint.clip();
	const lamp = paint.createRadialGradient(
		width / 2,
		top + span * 0.24,
		0,
		width / 2,
		top + span * 0.24,
		Math.max(width * 0.6, span * 0.95)
	);
	[0, 0.24, 0.56, 0.86, 1].forEach((stop, index) => lamp.addColorStop(stop, colors[index]));
	paint.fillStyle = lamp;
	paint.fillRect(0, top, width, span);

	// Volcanoes: slopes that steepen to a broken top, with a band of cloud across each.
	const cone = (middle: number, peak: number, reach: number, color: string) => {
		const [x, y, base] = [width * middle, top + span * peak, top + span * 0.72];
		paint.fillStyle = color;
		paint.beginPath();
		paint.moveTo(x - reach, base);
		paint.bezierCurveTo(x - reach * 0.45, base - 10, x - reach * 0.16, y + 50, x - 26, y);
		paint.quadraticCurveTo(x - 8, y + 12, x + 4, y + 5);
		paint.quadraticCurveTo(x + 14, y - 4, x + 24, y + 2);
		paint.bezierCurveTo(x + reach * 0.18, y + 55, x + reach * 0.5, base - 12, x + reach, base);
		paint.fill();
	};
	const reach = Math.max(420, width * 0.36);
	cone(0.74, 0.3, reach, mix(colors[2], colors[3], 0.18) + '99');
	cone(0.36, 0.42, reach * 0.8, mix(colors[2], colors[3], 0.36) + '99');
	paint.strokeStyle = colors[1] + '77';
	paint.lineCap = 'round';
	for (const [x, y, length, thick] of [
		[0.62, 0.45, 0.2, 13],
		[0.7, 0.485, 0.14, 8],
		[0.28, 0.53, 0.15, 10],
		[0.37, 0.56, 0.1, 7]
	]) {
		paint.lineWidth = thick;
		paint.beginPath();
		paint.moveTo(width * x, top + span * y);
		paint.lineTo(width * (x + length), top + span * y);
		paint.stroke();
	}
	const random = seeded(39);
	[
		[0.61, 20, 0.12],
		[0.72, 17, 0.42],
		[0.84, 12, 0.74]
	].forEach(([share, wave, dark], layer) => {
		const color = mix(colors[3], mix(colors[4], INK, 0.35), dark);
		const edge = (x: number) =>
			top + span * share + Math.sin((x / width) * 7 + layer * 1.9) * wave * 0.7;
		paint.fillStyle = paint.strokeStyle = color;
		paint.beginPath();
		paint.moveTo(0, bottom);
		for (let x = 0; x <= width + 30; x += 30) paint.lineTo(x, edge(x));
		paint.lineTo(width, bottom);
		paint.fill();
		paint.lineWidth = 2.4;
		for (let x = 6; x < width; x += 24) {
			const [lean, tall] = [6 + random() * 6, 14 + random() * 11];
			paint.beginPath();
			paint.moveTo(x, edge(x) + 4);
			paint.quadraticCurveTo(x + 1, edge(x) - tall * 0.6, x + lean, edge(x) - tall);
			paint.stroke();
		}
	});
	// The weave of the cloth.
	paint.fillStyle = '#3a120a0b';
	for (let y = top; y < bottom; y += 4) paint.fillRect(0, y, width, 1.4);
	for (let x = 0; x < width; x += 4) paint.fillRect(x, top, 1.4, span);
	paint.restore();
	// Its red hem.
	paint.fillStyle = '#7c1f2a';
	paint.fillRect(0, top - 14, width, 14);
	paint.fillRect(0, bottom, width, 18);
	paint.fillStyle = '#e0a24d';
	for (let x = 4; x < width; x += 24)
		for (const [y, tall] of [
			[top - 2, 9],
			[bottom + 14, 10]
		]) {
			paint.beginPath();
			paint.moveTo(x, y);
			paint.lineTo(x + 8, y - tall);
			paint.lineTo(x + 16, y);
			paint.fill();
		}
	return {
		picture,
		shade,
		light: mix(colors[1], colors[0], 0.35),
		rim: mix('#d98a4a', colors[2], 0.3)
	};
}
