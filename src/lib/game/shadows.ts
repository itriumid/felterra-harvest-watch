// A puppet held away from the cloth: larger, softer and paler the closer it is to the lamp. That's how
// guests come in, and how they leave the cloth for a seat in front of it.

import { puppet, type Figure } from './puppets.ts';
import { clamp } from './view.ts';

/**
 * The blur is made small: the puppet is drawn once, then a few times over with an offset, and only the
 * result is drawn large. That's much cheaper than a real blur, or than drawing every copy large.
 */
const SMALL = 0.36;
const COPIES = 12;
/** How far the blur spreads at most, and a little more. */
const [EDGE, MORE] = [17, 3];
/** How many steps there are from sharp to soft. Each is painted once for every way someone stands. */
const STEPS = 6;
const MOST = 60;
/** How far each of them reaches around its middle, however it moves. No picture is larger than it has to be. */
const REACH: Record<Figure, [left: number, top: number, right: number, bottom: number]> = {
	crow: [96, 160, 154, 82],
	monkey: [114, 134, 108, 124],
	boar: [160, 96, 154, 128],
	rhino: [204, 94, 177, 142],
	rabbit: [165, 168, 173, 135],
	kancil: [180, 140, 185, 135],
	anansi: [184, 154, 227, 132],
	tanuki: [126, 188, 168, 138],
	toad: [150, 170, 156, 132],
	tortoise: [183, 164, 179, 136],
	donkey: [185, 171, 175, 136],
	hedgehog: [173, 145, 169, 140],
	crane: [187, 156, 185, 136],
	firebird: [169, 151, 232, 135]
};
/** Below its feet there's only its rod, which looks the same all the way down. Every rod is between these. */
const ROD = [-16, 62];
const LONG = 620;

interface Soft {
	picture: OffscreenCanvas;
	/** How far it goes around the puppet's middle. */
	reach: number[];
}
const softened = new Map<string, Soft>();
function soften(kind: Figure, { sway, rod, step }: { sway: number; rod: boolean; step: number }) {
	const key = [kind, sway, rod, step].join();
	const before = softened.get(key);
	if (before) return before;
	const off = step / STEPS;
	const reach = REACH[kind].map((far) => Math.ceil((far + EDGE * off + MORE) * SMALL));
	const [left, top, right, bottom] = reach;
	const [once, picture] = [1, 2].map(() => new OffscreenCanvas(left + right, top + bottom));
	// Without holes: the light finds its way around them long before the edges blur.
	const spot = { x: left, y: top, scale: SMALL, light: '', sway, rod };
	puppet(once.getContext('2d')!, kind, spot);
	const paint = picture.getContext('2d')!;
	paint.globalAlpha = 0.2 - off * 0.1;
	for (let copy = 0; copy < COPIES; copy++) {
		const far = ((30 * off * SMALL) / (1 + off * 0.75)) * Math.sqrt((copy + 0.5) / COPIES);
		paint.drawImage(once, Math.cos(copy * 2.4) * far, Math.sin(copy * 2.4) * far);
	}
	const made = { picture, reach };
	softened.set(key, made);
	if (softened.size > MOST) {
		const [oldest, { picture }] = softened.entries().next().value!;
		softened.delete(oldest);
		// Phones would hold on to its memory for a while.
		picture.width = picture.height = 0;
	}
	return made;
}

export function shadow(
	context: CanvasRenderingContext2D,
	kind: Figure,
	/** Whoever is carried holds still: `sway` shouldn't change on the way, or every step is painted again. */
	spot: { x: number; y: number; scale: number; sway?: number; tilt?: number },
	{
		off,
		light,
		alpha = 1,
		rod = true
	}: {
		/** How far from the cloth, from 0 to 1. */
		off: number;
		light: string;
		alpha?: number;
		/** Whoever has left the cloth has left their rod behind too. */
		rod?: boolean;
	}
) {
	const { x, y, scale, sway = 0, tilt = 0 } = spot;
	const grown = scale * (1 + off * 0.75);
	if (off > 0.02) {
		const { picture, reach } = soften(kind, { sway, rod, step: Math.ceil(off * STEPS) });
		const [left, top, , bottom] = reach;
		const { height } = picture;
		const by = grown / SMALL;
		context.save();
		context.globalAlpha = alpha;
		context.translate(x, y);
		context.rotate(tilt);
		context.scale(by, by);
		context.drawImage(picture, -left, -top);
		if (rod) {
			// One row of it, drawn out.
			const [from, to] = ROD.map((side) => Math.round(side * SMALL));
			const row = [left + from, height - 2, to - from, 1] as const;
			context.drawImage(picture, ...row, from, bottom, to - from, LONG * SMALL);
		}
		context.restore();
	}
	const sharp = clamp(1 - off * 1.7);
	if (sharp)
		puppet(context, kind, { ...spot, scale: grown, light, alpha: alpha * sharp ** 1.5, rod });
}
