// A puppet held away from the cloth: larger, softer and paler the closer it is to the lamp. That's how
// guests come in, and how they leave the cloth for a seat in front of it.

import { INK, puppet, type Figure } from './puppets.ts';
import { clamp } from './view.ts';

/**
 * The blur is made small: the puppet is drawn once, then a few times over with an offset, and only the
 * result is drawn large. That's much cheaper than a real blur, or than drawing every copy large.
 */
const [WIDE, HIGH, SMALL] = [150, 330, 0.36];
/** Where the puppet is in it, and where it ends. Below that is only its rod, in a strip of its own. */
const [LEFT, DOWN, FEET, ROD] = [82, 66, 112, 22];
const COPIES = 12;
let pictures: OffscreenCanvasRenderingContext2D[] | null = null;

export function shadow(
	context: CanvasRenderingContext2D,
	kind: Figure,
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
	const { x, y, scale, sway, tilt } = spot;
	const grown = scale * (1 + off * 0.75);
	if (off > 0.02) {
		pictures ??= [1, 2].map(() => new OffscreenCanvas(WIDE, HIGH).getContext('2d')!);
		const [once, soft] = pictures;
		for (const paint of pictures) paint.clearRect(0, 0, WIDE, HIGH);
		// Without holes: the light finds its way around them long before the edges blur.
		puppet(once, kind, { x: LEFT, y: DOWN, scale: SMALL, light: INK, sway, tilt });
		soft.globalAlpha = 0.2 - off * 0.11;
		for (let copy = 0; copy < COPIES; copy++) {
			const far = ((30 * off * scale * SMALL) / grown) * Math.sqrt((copy + 0.5) / COPIES);
			soft.drawImage(once.canvas, Math.cos(copy * 2.4) * far, Math.sin(copy * 2.4) * far);
		}
		context.globalAlpha = alpha;
		/** Draws one part of it large. */
		const enlarge = (left: number, top: number, wide: number, high: number) => {
			const by = grown / SMALL;
			const at = [x + (left - LEFT) * by, y + (top - DOWN) * by, wide * by, high * by] as const;
			context.drawImage(soft.canvas, left, top, wide, high, ...at);
		};
		enlarge(0, 0, WIDE, FEET);
		if (rod) enlarge(LEFT - ROD, FEET, ROD * 2, HIGH - FEET);
		context.globalAlpha = 1;
	}
	const sharp = clamp(1 - off * 1.7);
	if (sharp) puppet(context, kind, { ...spot, scale: grown, light, alpha: alpha * sharp ** 1.5 });
}
