// How large the stage is, in steps of the drawing, and the few sums that every drawing on it needs.

/** The stage. Everything is measured in units, so a drawing holds at any size of the page. */
export interface View {
	width: number;
	height: number;
	/** Pixels of the page to one unit, and pixels of the canvas. */
	unit: number;
	scale: number;
	/** Taller than it's wide, like a phone. */
	tall: boolean;
	/** Where the cloth hangs. Below it is the strip where everyone sits. */
	top: number;
	bottom: number;
	span: number;
	/** How large the puppets are. */
	size: number;
	/** Where the granary begins for whoever walks up to it. */
	door: number;
	/** 16 pixels. No word is ever smaller. */
	legible: number;
}
export type Point = [x: number, y: number];

export function viewOf(clientWidth: number, clientHeight: number, density: number): View {
	const tall = clientWidth < clientHeight * 1.15;
	const unit = tall ? clientWidth / 780 : Math.min(clientWidth / 1500, clientHeight / 780);
	const [width, height] = [clientWidth / unit, clientHeight / unit];
	const [top, bottom] = [14, height - (tall ? 104 : 128)];
	const span = bottom - top;
	return {
		width,
		height,
		unit,
		scale: unit * density,
		tall,
		top,
		bottom,
		span,
		size: (tall ? 0.8 : 1) * Math.min(1, span / 600),
		door: tall ? 190 : 270,
		legible: 16 / unit
	};
}

/** A place given in shares of the cloth. */
export const placed = ({ width, top, span }: View, [x, y]: readonly number[]): Point => [
	width * x,
	top + span * y
];

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const lerp = (from: number, to: number, share: number) => from + (to - from) * share;
/** Quick at first, then settling. */
export const eased = (share: number, power = 4) => 1 - (1 - clamp(share)) ** power;

/** A curve like the page's own, so the stage and the page move as one. */
function curve(x1: number, y1: number, x2: number, y2: number) {
	const at = (first: number, second: number, u: number) =>
		3 * first * u * (1 - u) ** 2 + 3 * second * u * u * (1 - u) + u ** 3;
	return (share: number) => {
		if (share <= 0) return 0;
		if (share >= 1) return 1;
		let [low, high] = [0, 1];
		for (let tries = 0; tries < 18; tries++) {
			const middle = (low + high) / 2;
			if (at(x1, x2, middle) < share) low = middle;
			else high = middle;
		}
		return at(y1, y2, low);
	};
}
/** The way from one place to another, the way something comes in, and the way it leaves. */
export const travels = curve(0.65, 0, 0.35, 1);
export const arrives = curve(0.16, 1, 0.3, 1);
export const departs = curve(0.5, 0, 0.9, 0.4);
