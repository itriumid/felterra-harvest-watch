// The page's own parts move along with the stage. Each comes in on its rods from one side while the
// camera travels, and is pulled away again when it leaves. What a screen says over the stage, like the
// pause, is lit by the lamp instead (`lamp.ts`).

import type { TransitionConfig } from 'svelte/transition';
import { arrives, clamp, departs, travels } from './game/view.ts';
import { calm } from './lamp.ts';
import { session } from './session.svelte.ts';

interface Rods {
	/** Which side it comes from, and how far. */
	across?: string;
	down?: string;
	tilt?: number;
	/** How long it waits for the others, as a share of the way. */
	wait?: number;
	/** It's only lit, and doesn't move. */
	still?: boolean;
}
/** Seconds the light takes where nothing travels. */
const LIT = 0.15;

function rods(share: number, { across = '0px', down = '0px', tilt = 0, still }: Rods) {
	if (still) return `opacity: ${1 - share}`;
	return `transform: translate(calc(${across} * ${share}), calc(${down} * ${share})) rotate(${tilt * share}deg)`;
}
export function comes(_: Element, how: Rods = {}) {
	const { lasts } = session.way;
	if (calm() || !lasts) return { duration: LIT * 1000, css: (lit: number) => `opacity: ${lit}` };
	const wait = 0.3 + (how.wait ?? 0) * 0.8;
	return {
		delay: wait * lasts * 1000,
		duration: (1 - wait) * lasts * 1000,
		easing: arrives,
		css: (_: number, left: number) => rods(left, how)
	};
}
/** The same way back, and quicker. */
export function leaves(_: Element, how: Rods = {}) {
	if (session.going) return { duration: 0 };
	const { lasts } = session.way;
	if (calm() || !lasts) return { duration: LIT * 1000, css: (lit: number) => `opacity: ${lit}` };
	return {
		duration: 0.58 * lasts * 1000,
		easing: departs,
		css: (_: number, left: number) => rods(left, how)
	};
}

/** The names on the map go with the land, and out of the way of what's coming. */
export const follows: (names: Element) => TransitionConfig = () => {
	// The keyboard takes a part of the stage for itself, so the names aren't above their places anymore.
	if (session.going || session.keysShown) return { duration: 0 };
	const { lasts, from, to } = session.way;
	if (calm() || !lasts) return { duration: LIT * 1000, css: (lit: number) => `opacity: ${lit}` };
	const { x, y, by } = session.ahead();
	const other = to === 'map' ? from : to;
	const moves = other === 'board' || other === 'learn';
	return {
		duration: lasts * 1000,
		easing: travels,
		css(_: number, left: number) {
			const lit = `opacity: ${clamp(1 - left * 5)}`;
			if (!moves) return lit;
			return `${lit}; transform-origin: ${x}px ${y}px; transform: translate(${by * left}px) scale(${1 + left * 0.5})`;
		}
	};
};

/** Whatever hangs from cords swings a little once it has arrived. Each one after the one above it. */
export function swings(_: Element, { index }: { index: number }) {
	const { lasts } = session.way;
	if (calm() || !lasts || index > 8) return { duration: 0 };
	// A list that changes once everything stands doesn't have to wait for the board to come down.
	const wait = session.arriving ? 0.42 : 0;
	return {
		delay: (wait + index * 0.075) * lasts * 1000,
		duration: 0.95 * lasts * 1000,
		css: (share: number) =>
			`opacity: ${clamp(share * 3)}; transform: rotateX(${-88 * Math.exp(-4.4 * share) * Math.cos(share * 9)}deg)`
	};
}
