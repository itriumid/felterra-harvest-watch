// The picture of a finished run, to send to friends: the stage once more, with the score on it.

import { emblem } from './charms.ts';
import type { Finale, Kind } from './nights.ts';
import { granary, INK, listener, puppet, TOP, type Figure } from './puppets.ts';
import type { Charm } from './rules.ts';
import { DAWN, scenery } from './scenery.ts';

export interface Shown {
	score: number;
	/** Which night and tale, or how far an endless run got. */
	told: string;
	/** Who told it, when they're signed in, and where that puts them. */
	who: string;
	facts: string[];
	charms: Charm[];
	dawn: boolean;
	guest: Finale;
	/** Who listened, the newest last. */
	crowd: Kind[];
}

const CARVED = 'Skranji';
const WORDS = '"Atkinson Hyperlegible Next Variable"';
const ADDRESS = 'play.itrium.id/harvest-watch';

/**
 * Tall for a phone's stories, square for a chat. Stories cover their first and last 250 pixels with
 * buttons, so nothing to be read goes there.
 */
const SHAPES = {
	tall: {
		pixels: [1080, 1920],
		width: 780,
		bottom: 1090,
		lines: { title: 238, address: 276, told: 338, score: 492, who: 548, facts: 588, charms: 672 },
		sizes: { title: 70, score: 172, who: 36, small: 25, charm: 44 },
		house: { x: 128, scale: 1.04 },
		guest: { x: 520, scale: 1.42 },
		seats: 7
	},
	square: {
		pixels: [1200, 1200],
		width: 900,
		bottom: 800,
		lines: { title: 92, address: 126, told: 174, score: 306, who: 354, facts: 390, charms: 448 },
		sizes: { title: 58, score: 148, who: 34, small: 23, charm: 36 },
		house: { x: 150, scale: 0.98 },
		guest: { x: 622, scale: 1.22 },
		seats: 9
	}
};
export type Shape = keyof typeof SHAPES;

export async function picture(shape: Shape, shown: Shown): Promise<Blob> {
	const { pixels, width, bottom, lines, sizes, house, guest, seats } = SHAPES[shape];
	// A canvas doesn't wait for typefaces, and draws with another one instead.
	await Promise.all([
		document.fonts.load(`400 80px ${CARVED}`),
		document.fonts.load(`650 40px ${WORDS}`)
	]);
	const scale = pixels[0] / width;
	const height = pixels[1] / scale;
	const {
		picture: canvas,
		light,
		rim
	} = scenery({ width, height, top: 14, bottom, scale }, shown.dawn ? DAWN : 0);
	const context = canvas.getContext('2d')!;
	const middle = width / 2;

	/** A line of text in the middle, smaller when it wouldn't fit. */
	function line(text: string, y: number, size: number, font = `650 1px ${WORDS}`) {
		const at = (pixels: number) => font.replace('1px', `${pixels}px`);
		context.font = at(size);
		const fits = Math.min(1, (width - 90) / context.measureText(text).width);
		context.font = at(size * fits);
		context.textAlign = 'center';
		context.fillStyle = INK;
		context.fillText(text, middle, y);
	}

	granary(context, { ...house, y: bottom - 150 * house.scale - 8, light });
	context.save();
	// The rod ends where the cloth does.
	context.beginPath();
	context.rect(0, 0, width, bottom);
	context.clip();
	// The tall ones are smaller, to stay clear of the charms.
	const room = bottom - lines.charms - sizes.charm - 12;
	const size = Math.min(guest.scale, room / (122 + TOP[shown.guest]));
	puppet(context, shown.guest, {
		x: guest.x,
		y: bottom - 122 * size,
		scale: size,
		light,
		sway: 0.6
	});
	context.restore();

	const carved = `400 1px ${CARVED}`;
	line('Harvest Watch', lines.title, sizes.title, carved);
	line(ADDRESS, lines.address, sizes.small);
	line(shown.told, lines.told, sizes.who * 0.86);
	line(shown.score.toLocaleString('en-US'), lines.score, sizes.score, carved);
	// Without a name the facts move up into its place.
	const [first, second] = shown.who
		? [shown.who, shown.facts.join('  ·  ')]
		: [shown.facts.join('  ·  ')];
	line(first, lines.who, shown.who ? sizes.who : sizes.small);
	if (second) line(second, lines.facts, sizes.small);

	const gap = sizes.charm * 2.6;
	shown.charms.forEach((charm, index) => {
		const x = middle + (index - (shown.charms.length - 1) / 2) * gap;
		const y = lines.charms;
		for (const [color, radius] of [
			[INK, sizes.charm + 4],
			[light, sizes.charm]
		] as const) {
			context.fillStyle = color;
			context.beginPath();
			context.arc(x, y, radius, 0, 7);
			context.fill();
		}
		emblem(context, charm, { x, y, scale: (sizes.charm / 42) * 0.62, light });
	});

	// Whoever listened, back row first, with the village's cat in the middle of it.
	const rows = Math.ceil((height - bottom) / 84);
	const crowd: (Figure | 'cat')[] = shown.crowd.slice(-(rows * seats - 1));
	crowd.splice(Math.min(crowd.length, seats >> 1), 0, 'cat');
	for (let seat = 0; seat < crowd.length; seat++) {
		const row = Math.floor(seat / seats);
		const across = seat % seats;
		// A row that isn't full sits in the middle.
		const sits = Math.min(seats, crowd.length - row * seats);
		const kind = crowd[seat];
		listener(context, kind === 'rhino' ? shown.guest : kind, {
			x: middle + (across - (sits - 1) / 2) * (width / seats) + (row % 2 ? 24 : -24),
			y: bottom + 86 + row * 84,
			scale: 0.8,
			rim
		});
	}
	return canvas.convertToBlob({ type: 'image/png' });
}
