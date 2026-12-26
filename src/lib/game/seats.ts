// The strip in front of the cloth, where everyone sits with their back to us.

import { back, stand, type Look } from './cats.ts';
import { listener, type Drawing, type Listener } from './puppets.ts';
import type { View } from './view.ts';

const { ceil, floor, max, sin } = Math;
export const ROWS = 3;

/** How many sit beside each other. The players have the left side of the strip, up to `from`. */
export const seatsAcross = ({ width, tall }: View, from = 0) =>
	max(3, floor((width - from) / (tall ? 88 : 92)));
/** Seats fill from the middle out, each row between the heads of the one in front. */
export function seatAt(view: View, index: number, from = 0) {
	const { width, height, tall } = view;
	const across = seatsAcross(view, from);
	const row = floor(index / across) % ROWS;
	const order = index % across;
	const seat = floor(across / 2) + (order % 2 ? -1 : 1) * ceil(order / 2);
	const shift = (across % 2 ? 0.5 : 0) + (row % 2) * 0.5;
	return {
		x: from + ((seat + shift) / across) * (width - from),
		y: height - (tall ? 40 : 48) + row * 17,
		row
	};
}

interface Sitting {
	x: number;
	y: number;
	/** The light on their edge. */
	rim: string;
	/** 0 when nothing moves. */
	clock: number;
	/** From 0, still out of sight, to 1. */
	up?: number;
	hop?: number;
	turn?: number;
	/** Which cat it is. */
	look?: Look;
}
/** Someone in their seat. */
export function sit(
	context: Drawing,
	view: View,
	who: Listener,
	{ x, y, rim, clock, up = 1, hop = 0, turn = 0, look }: Sitting
) {
	const nod = clock ? sin(clock * 1.1 + x) * 1.5 : 0;
	const scale = view.tall ? 0.72 : 0.84;
	context.save();
	context.translate(x, y + (1 - up) * 110 + nod - hop + 90);
	context.rotate(turn);
	const spot = { x: 0, y: -90, scale };
	if (look) stand(context, { ...spot, light: rim, rim }, (tools) => back(tools, look, clock));
	else listener(context, who, { ...spot, rim });
	context.restore();
}
