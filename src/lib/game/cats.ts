// The village's cats. They're cats, and not people in cat suits: four legs, and a mouth and a tail to
// hold things with. No two of them look alike.

import { INK, pen, type Drawing } from './puppets.ts';
import { clamp, lerp, type Point } from './view.ts';

const { sin, cos, max, min, abs, PI } = Math;
const TURN = PI / 180;
/** What's dark in front of the cloth, where the lamp doesn't reach. */
const NIGHT = '#0c0606';

/** A pen, and whom it draws for: `rimmed` is someone in front of the cloth. */
export type Tools = ReturnType<typeof pen> & {
	context: Drawing;
	light: string;
	rimmed?: boolean;
};
export interface Spot {
	x: number;
	y: number;
	scale: number;
	light: string;
	flip?: boolean;
	/** The color of their edge, for whoever is in front of the cloth. */
	rim?: string | null;
}

/** Draws with its own zero somewhere else. */
export function shift({ context }: Tools, x: number, y: number, draw: () => void) {
	context.save();
	context.translate(x, y);
	draw();
	context.restore();
}
/** The same, turned and in another size. */
function turned(
	{ context }: Tools,
	[x, y, angle]: [x: number, y: number, angle: number],
	draw: () => void,
	size = 1
) {
	context.save();
	context.translate(x, y);
	context.rotate(angle * TURN);
	context.scale(size, size);
	draw();
	context.restore();
}

/** Puts a drawing somewhere, with its own zero at its feet. */
export function stand(
	context: Drawing,
	{ x, y, scale, light, flip = false, rim = null }: Spot,
	draw: (tools: Tools) => void
) {
	context.save();
	context.translate(x, y);
	context.scale(flip ? -scale : scale, scale);
	if (rim) edged(context, rim, draw);
	else draw({ ...pen(context, light), context, light });
	context.restore();
}

const nothing = () => {};
/** In front of the cloth someone is only an edge of light, so they're drawn twice: wider, and then dark. */
function edged(context: Drawing, rim: string, draw: (tools: Tools) => void) {
	const own = pen(context, rim);
	const wide = 5;
	const shared = { ...own, context, light: rim, rimmed: true };
	draw({
		...shared,
		fill(path, color = INK) {
			if (color !== INK) return;
			own.line(path, wide, rim);
			own.fill(path, rim);
		},
		line: (path, width, color = INK) => color === INK && own.line(path, width + wide, rim),
		dot: (x, y, radius, color) => color === INK && own.dot(x, y, radius + wide / 2, rim),
		petal: nothing,
		flower: nothing
	});
	const dark = (color: string) => (color === INK ? NIGHT : color);
	draw({
		...shared,
		fill: (path, color = INK) => own.fill(path, dark(color)),
		line: (path, width, color = INK) => own.line(path, width, dark(color)),
		dot: (x, y, radius, color = rim) => own.dot(x, y, radius, dark(color)),
		petal: (x, y, length, width, angle, color = rim) =>
			own.petal(x, y, length, width, angle, dark(color))
	});
}

// ---- Who they are.

const COATS = ['plain', 'tabby', 'patches', 'spots', 'socks', 'pale', 'flower', 'ticked'] as const;
/** Short and bent tails are what cats in these islands are known for. */
const TAILS = ['long', 'bob', 'kink', 'plume', 'curl', 'whip'] as const;
const EARS = ['point', 'round', 'tall', 'small', 'nick'] as const;
const EYES = ['almond', 'round', 'sleepy', 'scar'] as const;
const WEARS = [
	'nothing',
	'hat',
	'headcloth',
	'bell',
	'shawl',
	'blossom',
	'kerchief',
	'basket'
] as const;
const NATURES = ['sleepy', 'busy', 'curious', 'playful', 'friendly'] as const;
/** How large each build is, how long, how high on its legs, how round, and how large its head. */
const BUILDS = {
	usual: [0.95, 1, 1, 1, 1],
	slim: [1, 1.06, 1.15, 0.8, 0.94],
	stout: [1.03, 1, 0.82, 1.46, 1.06],
	kitten: [0.68, 0.84, 0.82, 1.04, 1.28],
	long: [1, 1.24, 0.86, 0.92, 0.96],
	big: [1.18, 1.04, 1.02, 1.16, 1.02]
} as const;
export interface Look {
	coat: (typeof COATS)[number];
	tail: (typeof TAILS)[number];
	ears: (typeof EARS)[number];
	eyes: (typeof EYES)[number];
	wears: (typeof WEARS)[number];
	nature: (typeof NATURES)[number];
	build: keyof typeof BUILDS;
	size: number;
	long: number;
	legs: number;
	girth: number;
	head: number;
	/** What's left to chance in a coat, and when it blinks. */
	seed: number;
}
const TELLS = ['coat', 'tail', 'ears', 'eyes', 'wears', 'build', 'nature'] as const;

/** Someone new. Of a few who could come, it's the one least like anybody who's already here. */
export function deal(others: readonly Look[], random: () => number = Math.random): Look {
	const unlike = (one: Look) =>
		min(
			9,
			...others.map(
				(other) =>
					TELLS.filter((tell) => one[tell] !== other[tell]).length +
					// These two are seen first.
					(one.coat === other.coat ? 0 : 0.5) +
					(one.wears === other.wears ? 0 : 0.5)
			)
		);
	let best = maybe(others, random);
	for (let tries = 0; tries < 29; tries++) {
		const next = maybe(others, random);
		if (unlike(next) > unlike(best)) best = next;
	}
	return best;
}
function maybe(others: readonly Look[], random: () => number): Look {
	const rarest = <Key extends keyof Look>(key: Key, choices: readonly Look[Key][]) => {
		const counts = choices.map(
			(choice) => others.filter((other) => other[key] === choice).length + random() * 0.9
		);
		return choices[counts.indexOf(min(...counts))];
	};
	const build = rarest('build', Object.keys(BUILDS) as (keyof typeof BUILDS)[]);
	const [size, long, legs, girth, head] = BUILDS[build].map(
		(value) => value * (0.96 + random() * 0.08)
	);
	return {
		build,
		size,
		long,
		legs,
		girth,
		head,
		seed: random() * 99,
		coat: rarest('coat', COATS),
		tail: rarest('tail', TAILS),
		ears: rarest('ears', EARS),
		eyes: rarest('eyes', EYES),
		wears: rarest('wears', WEARS),
		nature: rarest('nature', NATURES)
	};
}
/** At work they all reach what they work with, whatever their build. */
export const atWork = (look: Look): Look => ({
	...look,
	size: 1,
	long: 1,
	legs: 1,
	girth: min(1.3, max(0.84, look.girth)),
	head: min(1.08, max(0.95, look.head))
});
/** A tail too short to fish with. */
export const isBent = ({ tail }: Look) => tail === 'bob' || tail === 'kink';

// ---- How they stand.

export interface Pose {
	is: 'walk' | 'sit' | 'nap' | 'lie' | 'stretch';
	look: Look;
	/** How far along its steps it is, and how long they are. */
	step?: number;
	stride?: number;
	/** Degrees. Up is negative. */
	head?: number;
	/** How high each front paw is held, up to 1. */
	paw?: number;
	other?: number;
	/** The way each part of the tail goes: 180 is straight back, 270 is up. */
	tail?: [number, number, number];
	blink?: boolean;
	/** Draws what it holds in its teeth. */
	mouth?: () => void;
	time?: number;
}
export const reach = (x: number, y: number, angle: number, long: number): Point => [
	x + cos(angle * TURN) * long,
	y + sin(angle * TURN) * long
];

/** A cat, facing right, with its feet at 0. About 100 long and 105 high. */
export function cat(tools: Tools, pose: Pose) {
	if (pose.look.coat !== 'pale' || tools.rimmed) return body(tools, pose);
	// A pale one is cut out of the leather, so only its edge is left.
	const { light } = tools;
	body(
		{
			...tools,
			fill(path, color = INK) {
				if (color !== INK) return;
				tools.line(path, 5, INK);
				tools.fill(path, INK);
			},
			line: (path, width, color = INK) => color === INK && tools.line(path, width + 1.6, INK),
			dot: (x, y, radius, color) => color === INK && tools.dot(x, y, radius + 1.4, INK),
			petal: nothing,
			flower: nothing
		},
		{ ...pose, mouth: undefined }
	);
	const swapped = (color: string) => (color === INK ? light : INK);
	body(
		{
			...tools,
			fill: (path, color = INK) => tools.fill(path, swapped(color)),
			line(path, width, color = INK) {
				if (color !== INK) tools.line(path, width, INK);
				else if (width > 2.4) tools.line(path, max(1.4, width - 3.2), light);
			},
			dot: (x, y, radius, color = light) => tools.dot(x, y, radius, swapped(color)),
			petal: (x, y, length, width, angle, color = light) =>
				tools.petal(x, y, length, width, angle, swapped(color)),
			flower(x, y, size) {
				for (let angle = 0; angle < 360; angle += 72)
					tools.petal(...reach(x, y, angle, size * 0.55), size * 0.9, size * 0.34, angle, INK);
			}
		},
		pose
	);
}

function body(tools: Tools, pose: Pose) {
	const { fill, line, dot, petal, flower, joint, light } = tools;
	const { is, look, step = 0, stride = 1, head = 0, paw = 0, other = 0, mouth, time = 0 } = pose;
	const { long, legs, girth, seed, wears, tail: kind } = look;
	const coat = look.coat === 'pale' && tools.rimmed ? 'socks' : look.coat;
	const blink = pose.blink || (is !== 'nap' && (time * 0.31 + seed) % 1 > 0.965);
	/** The same for this cat every time it's asked. */
	const chance = (index: number) => abs(sin(seed * 12.9898 + index * 78.233) * 43758.5453) % 1;

	const limb = (
		x: number,
		y: number,
		[first, second]: [thigh: number, shin: number],
		size: number,
		width: number
	) => {
		const knee = reach(x, y, first, size);
		const foot = reach(...knee, second, size * 0.98);
		line(`M${x} ${y}L${knee.join(' ')}L${foot.join(' ')}l5 1`, width);
		if (coat !== 'socks') return;
		const ankle = [lerp(knee[0], foot[0], 0.6), lerp(knee[1], foot[1], 0.6)];
		line(`M${ankle.join(' ')}L${foot.join(' ')}l5 1`, width - 4, light);
	};
	const tail = (x: number, y: number, [low, middle, high]: [number, number, number]) => {
		const size = kind === 'whip' ? 26 : kind === 'curl' ? 17 : 21;
		if (kind === 'bob')
			return line(`M${x} ${y}L${reach(x, y, lerp(low, middle, 0.4), 13).join(' ')}`, 11);
		const one = reach(x, y, low, size);
		if (kind === 'kink') {
			const bend = reach(...one, middle, 13);
			const tip = reach(...bend, middle + 100, 11);
			return line(`M${x} ${y}Q${one.join(' ')} ${bend.join(' ')}L${tip.join(' ')}`, 7.5);
		}
		const two = reach(...one, middle, size);
		const end = reach(...two, high, size);
		const between = `${(one[0] + two[0]) / 2} ${(one[1] + two[1]) / 2}`;
		line(
			`M${x} ${y}Q${one.join(' ')} ${between}Q${two.join(' ')} ${end.join(' ')}`,
			kind === 'whip' ? 5.4 : 7.5
		);
		if (kind === 'plume') line(`M${one.join(' ')}Q${two.join(' ')} ${end.join(' ')}`, 15);
		if (kind === 'curl') {
			const three = reach(...end, high + 62, 12);
			const four = reach(...three, high + 138, 11);
			const five = reach(...four, high + 214, 8);
			line(`M${end.join(' ')}Q${three.join(' ')} ${four.join(' ')}L${five.join(' ')}`, 6.5);
		}
		if (coat !== 'tabby' && coat !== 'ticked') return;
		for (const [point, angle] of [
			[one, (low + middle) / 2],
			[two, (middle + high) / 2]
		] as const)
			line(
				`M${reach(...point, angle + 90, 4).join(' ')}L${reach(...point, angle - 90, 4).join(' ')}`,
				2.6,
				light
			);
	};
	/** Its coat, wherever its back (0) and its belly (1) are, from its tail (0) to its shoulder (1). */
	const marks = (at: (along: number, down: number) => Point) => {
		const point = (along: number, down: number) => at(along, down).join(' ');
		const blob = (along: number, down: number, size: number) => {
			const [x, y] = at(along, down);
			const flat = size * 0.72;
			fill(
				`M${x - size} ${y}a${size} ${flat} 0 1 0 ${size * 2} 0a${size} ${flat} 0 1 0 ${-size * 2} 0ZM${x} ${y + flat * 0.4}a${size * 0.7} ${flat * 0.8} 0 1 0 ${size * 1.4} 0a${size * 0.7} ${flat * 0.8} 0 1 0 ${-size * 1.4} 0Z`,
				light
			);
		};
		if (coat === 'plain') petal(...at(0.12, 0.55), 15, 4, -60);
		if (coat === 'tabby')
			for (const along of [0.1, 0.3, 0.5, 0.7])
				line(`M${point(along, 0.06)}Q${point(along + 0.07, 0.32)} ${point(along, 0.64)}`, 3, light);
		if (coat === 'ticked') {
			line(`M${point(0.04, 0.24)}Q${point(0.5, 0.12)} ${point(0.9, 0.22)}`, 2.6, light);
			for (const along of [0.12, 0.27, 0.42, 0.57, 0.72])
				line(`M${point(along, 0.4)}L${point(along - 0.04, 0.62)}`, 2.2, light);
		}
		if (coat === 'spots')
			for (let spot = 0; spot < 8; spot++)
				dot(
					...at(0.06 + (spot / 8) * 0.86, 0.22 + (spot % 2) * 0.34 + chance(spot) * 0.14),
					2.3 + chance(spot + 9) * 1.3,
					light
				);
		if (coat === 'patches') {
			blob(0.14 + chance(1) * 0.14, 0.34 + chance(2) * 0.16, 8 + chance(3) * 3);
			blob(0.62 + chance(4) * 0.16, 0.34 + chance(5) * 0.2, 6 + chance(6) * 3);
		}
		if (coat === 'flower') {
			flower(...at(0.17, 0.48), 13);
			petal(...at(0.5, 0.36), 12, 3, 0);
			petal(...at(0.72, 0.4), 12, 3, 0);
		}
		if (coat === 'socks') blob(0.98, 0.72, 6);
	};
	/** Carried on its back, with its foot at 0. */
	const basket = (x: number, y: number, angle: number) =>
		turned(tools, [x, y, angle], () => {
			for (const lean of [-112, -92, -70]) petal(...reach(-1, -26, lean, 6), 24, 5, lean, INK);
			fill('M-15 2L-19 -26H17L13 2Z');
			line('M-16 -18H14M-15 -9H13', 2.2, light);
		});
	const ears = () => {
		if (look.ears === 'round')
			return fill(
				'M0 -20C-5 -38 -1 -47 5 -45C11 -43 15 -37 18 -31ZM18 -32C22 -40 27 -47 31 -45C35 -42 35 -32 34 -23Z'
			);
		const up = look.ears === 'tall' ? 12 : look.ears === 'small' ? -8 : 0;
		fill(
			look.ears === 'nick'
				? 'M2 -24L0 -48L6 -42L7 -34L11 -39L17 -32Z'
				: `M2 -24L${-up / 3} ${-48 - up}L17 -32Z`
		);
		fill(`M17 -32L${29 + up / 4} ${-50 - up}L33 -24Z`);
	};
	const headwear = () => {
		if (wears === 'hat') {
			fill('M-20 -17Q6 -34 16 -57Q28 -34 54 -19Q18 -30 -20 -17Z');
			line('M1 -30Q17 -38 34 -31', 1.8, light);
		}
		if (wears === 'headcloth') {
			fill('M-4 -18C-6 -42 30 -46 36 -24C24 -31 10 -29 -4 -18Z');
			line('M-2 -19C10 -30 24 -32 35 -25', 2, light);
			dot(-7, -19, 5, INK);
			for (const [x, y] of [
				[6, -31],
				[16, -35],
				[26, -33]
			])
				dot(x, y, 1.6, light);
		}
		if (wears === 'bell') {
			line('M-5 0Q8 9 22 2', 2.6, light);
			dot(9, 11, 3.6, light);
		}
		if (wears === 'blossom') {
			flower(3, -27, 15);
			dot(3, -27, 2.6, INK);
		}
		if (wears === 'kerchief') {
			fill('M-7 -1Q8 9 24 1L11 25Z', light);
			for (const [x, y] of [
				[8, 9],
				[14, 9],
				[11, 15]
			])
				dot(x, y, 1.7, INK);
		}
	};
	const covered = wears === 'hat' || wears === 'headcloth';
	const face = (x: number, y: number) =>
		turned(
			tools,
			[x, y, 0],
			() =>
				joint(0, 0, head, () => {
					if (wears !== 'hat') ears();
					fill(
						'M-6 4C-9 -18 1 -33 17 -33C30 -33 36 -22 38 -15L43 -11C43 -4 36 -1 28 -1C20 8 4 12 -6 4Z'
					);
					line('M35 -8L51 -10M35 -6L50 -2', 1.5);
					if (blink) line('M18 -16q5 4 10 0', 2.2, light);
					else if (look.eyes === 'round') {
						dot(23, -17, 5, light);
						dot(24.5, -17, 2.3, INK);
					} else if (look.eyes === 'sleepy') {
						line('M17 -18L29 -16', 3, light);
						line('M20 -13h7', 1.6, light);
					} else petal(17, -16, 12, 5, -12);
					if (look.eyes === 'scar') line('M19 -27L21 -22M25 -11L27 -6', 2.2, light);
					if (coat === 'tabby' && !covered)
						line('M9 -30L11 -23M16 -32L16 -25M23 -31L22 -25', 2, light);
					if (coat === 'socks') petal(30, -5, 11, 4, -8);
					if (coat === 'patches' && !covered)
						fill('M1 -23C4 -30 9 -32 13 -31C14 -25 9 -18 2 -17Z', light);
					headwear();
					if (mouth) shift(tools, 40, -6, mouth);
				}),
			look.head
		);

	if (is === 'nap') {
		const high = lerp(1, girth, 0.4) * (1 + sin(time * 1.6) * 0.035);
		fill(
			`M${-44 * long} 0C${-56 * long} ${-26 * high} -28 ${-42 * high} 2 ${-40 * high}C32 ${-38 * high} 50 -22 45 0Z`
		);
		marks((along, down) => [
			lerp(-42 * long, 4, along),
			lerp((-39 + (along - 0.8) ** 2 * 34) * high, -8, down)
		]);
		if (look.ears === 'round') fill('M9 -29C9 -45 21 -46 25 -34ZM26 -33C28 -45 41 -43 40 -26Z');
		else fill('M10 -30L13 -46L25 -34ZM27 -33L38 -44L40 -26Z');
		if (isBent(look)) dot(-42 * long, -7, 6, INK);
		else line(`M${-42 * long} -6Q-30 3 6 0`, kind === 'plume' ? 14 : 8);
		line('M25 -16q5 4 10 0', 2.2, light);
		if (wears === 'hat') fill('M-8 -24Q18 -38 28 -62Q38 -40 62 -20Q28 -36 -8 -24Z');
		if (wears === 'headcloth') line('M8 -28Q24 -40 41 -26', 2.4, light);
		if (wears === 'blossom') {
			flower(12, -33, 14);
			dot(12, -33, 2.4, INK);
		}
		return;
	}
	if (is === 'lie') {
		const sweep = sin(time * 1.2);
		tail(-42, -8, pose.tail ?? [130, 92 + sweep * 14, 60 + sweep * 30]);
		fill('M-46 0C-54 -24 -30 -34 0 -33C26 -33 42 -26 42 -8L42 0Z');
		marks((along, down) => [lerp(-40, 26, along), lerp(-31, -5, down)]);
		line('M30 -4L37 14', 8);
		return face(30, -24);
	}
	if (is === 'stretch') {
		// Down in front and up behind, the way every nap ends.
		limb(-24, -38, [96, 78], 19.5, 8);
		tail(-34, -52, [236, 262, 292 + sin(time * 6) * 8]);
		fill(
			'M-40 -48C-38 -66 -20 -64 -4 -52C10 -42 26 -32 36 -28C42 -20 36 -10 24 -10C6 -14 -10 -26 -26 -30C-36 -32 -40 -38 -40 -48Z'
		);
		marks((along, down) => [lerp(-32, 30, along), lerp(-58, -26, along) + down * 20]);
		limb(-28, -38, [92, 74], 19.5, 9.5);
		limb(26, -18, [28, 6], 18, 8);
		return face(34, -20);
	}
	if (is === 'sit') {
		// Whoever is rounder is so behind.
		const x = (value: number) => (value < 0 ? value * girth : value);
		const sweep = sin(time * 1.4);
		tail(x(-30), -7, pose.tail ?? [176, 206 + sweep * 10, 262 + sweep * 26]);
		limb(16, -38, [lerp(84, -14, other), lerp(92, -56, other)], 19.5, 8);
		fill(
			`M${x(-32)} 0C${x(-46)} -16 ${x(-40)} -42 ${x(-22)} -52C${x(-10)} -64 0 -78 12 -78C28 -76 30 -54 27 -36C24 -20 20 -10 8 0Z`
		);
		marks((along, down) => {
			const half = lerp(21, 11, along) * (1 - 2 * down);
			return [x(lerp(-18, 9, along) - 0.86 * half), lerp(-18, -62, along) - 0.5 * half];
		});
		limb(14, -38, [lerp(88, -4, paw), lerp(90, -48, paw)], 19.5, 9);
		if (wears === 'shawl') {
			fill(`M${x(-39)} -30Q${x(-28)} -52 -2 -68L8 -58Q${x(-10)} -34 ${x(-20)} -14Z`, light);
			line(`M${x(-33)} -32Q${x(-16)} -40 2 -60`, 2.4);
		}
		if (wears === 'basket') basket(x(-31), -44, -58);
		return face(10, -70);
	}
	const leg = 19.5 * legs;
	const bob = -abs(sin(step)) * 2 * stride - (2 * leg - 39);
	const x = (value: number) => value * long;
	const y = (value: number) => bob - 45 + (value + 45) * girth;
	const paces = (at: number, phase: number, hind: boolean, width: number) => {
		const swing = sin(phase) * 27 * stride;
		const fold = max(0, cos(phase)) * 46 * stride;
		const bend: [number, number] = [
			90 - swing + (hind ? 10 : 0),
			90 - swing + fold - (hind ? 12 : 0)
		];
		limb(x(at), -38 + bob, bend, leg, width);
	};
	paces(-22, step + PI, true, 8);
	paces(28, step + 0.5, false, 8);
	const wag = step * 0.5 + time;
	tail(
		x(-34),
		y(-52),
		pose.tail ?? [218 + sin(wag) * 8, 262 + sin(wag) * 14, 312 + sin(time * 2) * 18]
	);
	fill(
		`M${x(-38)} ${y(-48)}C${x(-38)} ${y(-66)} ${x(-14)} ${y(-61)} ${x(4)} ${y(-61)}C${x(20)} ${y(-62)} ${x(36)} ${y(-68)} ${x(42)} ${y(-56)}C${x(46)} ${y(-42)} ${x(36)} ${y(-32)} ${x(22)} ${y(-31)}C${x(4)} ${y(-28)} ${x(-12)} ${y(-26)} ${x(-26)} ${y(-29)}C${x(-36)} ${y(-32)} ${x(-40)} ${y(-38)} ${x(-38)} ${y(-48)}Z`
	);
	marks((along, down) => [x(lerp(-34, 36, along)), y(lerp(-60, -31, down))]);
	if (wears === 'shawl') {
		fill(
			`M${x(-15)} ${y(-62)}Q${x(-11)} ${y(-44)} ${x(-15)} ${y(-26)}H${x(13)}Q${x(17)} ${y(-44)} ${x(13)} ${y(-62)}Z`,
			light
		);
		for (const at of [-7, 0, 7]) petal(x(at), y(-36), 14, 3, -90, INK);
	}
	if (wears === 'basket') basket(x(-10), y(-59), -4);
	paces(-27, step, true, 9.5);
	paces(24, step + PI + 0.5, false, 9);
	face(x(34), y(-58));
}

/** One of them seen from behind, in the audience. Drawn around its neck, like every other listener. */
export function back(tools: Tools, look: Look, time: number) {
	const { fill, line, dot, petal, flower, light } = tools;
	const { ears, wears, coat, tail, seed } = look;
	const girth = clamp((look.girth - 0.84) / 0.4) * 0.4 + 0.84;
	const point = (x: number, y: number) => `${x * girth} ${y}`;
	if (tail !== 'bob') {
		const tip = point(56 + sin(time * 1.3 + seed) * 7, tail === 'kink' ? 34 : 8);
		const hook = tail === 'kink' || tail === 'curl' ? 'l-13 5' : '';
		line(
			`M${point(38, 84)}Q${point(64, 60)} ${tip}${hook}`,
			tail === 'plume' ? 16 : tail === 'whip' ? 7 : 10
		);
	}
	fill(
		`M${point(-46, 90)}C${point(-50, 36)} ${point(-36, 14)} -28 4C-38 -14 -38 -36 -30 -44Q0 -56 30 -44C38 -36 38 -14 28 4C${point(36, 14)} ${point(50, 36)} ${point(46, 90)}Z`
	);
	if (wears === 'hat') {
		fill('M-54 -30Q-14 -48 0 -84Q14 -48 54 -30Q0 -42 -54 -30Z');
		line('M-20 -47Q0 -54 20 -47', 2.6, light);
	} else
		for (const side of [-1, 1]) {
			const [x, tip] = [side * 35, ears === 'tall' ? -76 : ears === 'small' ? -55 : -62];
			if (ears === 'round')
				fill(
					`M${side * 34} -26C${side * 41} -52 ${side * 32} -62 ${side * 26} -58C${side * 20} -55 ${side * 15} -50 ${side * 12} -46Z`
				);
			else
				fill(
					`M${x} -28L${x} ${tip}${ears === 'nick' && side < 0 ? 'L-28 -52L-26 -58' : ''}L${side * 12} -45Z`
				);
		}
	if (coat === 'tabby' || coat === 'ticked')
		line('M-9 -44V-32M0 -47V-31M9 -44V-32M-24 34Q0 26 24 34M-28 52Q0 44 28 52', 2.8, light);
	if (coat === 'patches')
		fill(
			'M8 -48C24 -48 32 -38 30 -24C18 -22 8 -34 8 -48ZM-30 44a13 11 0 1 0 26 0a13 11 0 1 0 -26 0Z',
			light
		);
	if (coat === 'spots')
		for (const [x, y] of [
			[-20, 30],
			[-6, 42],
			[12, 32],
			[24, 46],
			[-24, 54]
		])
			dot(x, y, 3, light);
	if (coat === 'flower') flower(0, 42, 18);
	if (wears === 'headcloth') {
		line('M-34 -26Q0 -12 34 -26', 3, light);
		dot(0, -15, 6, INK);
		line('M-3 -12L-12 6M3 -12L10 8', 5);
	}
	if (wears === 'bell' || wears === 'kerchief') line('M-27 3Q0 12 27 3', 3, light);
	if (wears === 'kerchief') fill('M-24 6Q0 14 24 6L0 34Z', light);
	if (wears === 'blossom') {
		flower(26, -40, 17);
		dot(26, -40, 3, INK);
	}
	if (wears === 'shawl') {
		line(`M${point(-40, 30)}Q0 12 ${point(40, 30)}`, 3, light);
		for (const x of [-18, 0, 18]) petal(x, 48, 18, 5, -90);
	}
}
