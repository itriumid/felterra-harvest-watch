// The puppets: dark shapes with holes cut for the lamp, jointed limbs, and a rod to hold them by.
// Each faces left, the way they come in, around its own middle. `sway` runs with their steps.

import type { Kind } from './nights.ts';

export const INK = '#1d100e';
const TURN = Math.PI / 180;
/** What a puppet can be drawn on: a page's canvas, or one off to the side. */
export type Drawing = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Pen = ReturnType<typeof pen>;
interface Spot {
	x: number;
	y: number;
	scale: number;
}

/** A pen that draws on the canvas in the puppet's own terms. */
export function pen(context: Drawing, light: string) {
	const fill = (path: string, color = INK) => {
		context.fillStyle = color;
		context.fill(new Path2D(path));
	};
	const line = (path: string, width: number, color = INK) => {
		context.strokeStyle = color;
		context.lineWidth = width;
		context.lineCap = context.lineJoin = 'round';
		context.stroke(new Path2D(path));
	};
	const dot = (x: number, y: number, radius: number, color = light) => {
		context.fillStyle = color;
		context.beginPath();
		context.arc(x, y, radius, 0, 7);
		context.fill();
	};
	const petal = (
		x: number,
		y: number,
		length: number,
		width: number,
		angle: number,
		color = light
	) => {
		const [cos, sin] = [Math.cos(angle * TURN), Math.sin(angle * TURN)];
		const [px, py] = [-sin * width, cos * width];
		const [mx, my] = [x + (cos * length) / 2, y + (sin * length) / 2];
		context.fillStyle = color;
		context.beginPath();
		context.moveTo(x, y);
		context.quadraticCurveTo(mx - px, my - py, x + cos * length, y + sin * length);
		context.quadraticCurveTo(mx + px, my + py, x, y);
		context.fill();
	};
	const flower = (x: number, y: number, radius: number) => {
		for (let angle = 0; angle < 360; angle += 60) petal(x, y, radius, radius * 0.3, angle);
	};
	const rod = (x: number, y: number) => line(`M${x} ${y}V${y + 900}`, 2.6, '#1d100eaa');
	/** Draws something swung around a joint. */
	const joint = (x: number, y: number, angle: number, draw: () => void) => {
		context.save();
		context.translate(x, y);
		context.rotate(angle * TURN);
		context.translate(-x, -y);
		draw();
		context.restore();
	};
	return { fill, line, dot, petal, flower, rod, joint };
}

function crow({ fill, line, dot, petal, rod }: Pen, sway: number) {
	const wing = -38 - Math.sin(sway * 2.2) * 34;
	rod(10, 20);
	for (let index = 0; index < 8; index++) {
		const angle = wing - index * 13;
		const length = 98 - index * 5;
		petal(8, -6, length, 17, angle, INK);
		petal(
			8 + Math.cos(angle * TURN) * 34,
			-6 + Math.sin(angle * TURN) * 34,
			length * 0.5,
			3.6,
			angle
		);
	}
	fill(
		'M-84 4L-44 -14C-38 -36 -12 -38 4 -24C34 -14 62 2 104 12L84 20L110 30L80 31L94 46C46 46 4 40 -14 26C-30 18 -40 10 -46 6Z'
	);
	line('M-22 -32Q-24 -54 -6 -56Q6 -54 0 -44M-12 -33Q-4 -46 10 -42', 4.5);
	line('M10 38L4 58M4 58l-10 5M4 58l5 8M26 40L24 60M24 60l-9 6M24 60l7 6', 4);
	dot(-30, -14, 5);
	dot(-30, -14, 2, INK);
	for (let index = 0; index < 5; index++) petal(-8 + index * 17, 2 + index * 5, 13, 4, 18);
	for (let index = 0; index < 7; index++) dot(-14 + index * 14, 18 + index * 2.5, 2);
}

function monkey({ fill, line, dot, flower, rod, joint }: Pen, sway: number, light: string) {
	const swing = Math.sin(sway * 1.5);
	rod(6, 20);
	joint(36, 40, swing * 7, () =>
		line('M36 40C80 56 104 20 86 -14C74 -36 46 -26 54 -8C58 2 70 -2 68 -10', 9)
	);
	joint(20, 36, swing * 20, () => {
		line('M20 36L46 70L22 98L4 100', 15);
		dot(46, 70, 3.2);
	});
	joint(4, 38, -swing * 20, () => {
		line('M4 38L-28 62L-20 96L-38 100', 14);
		dot(-28, 62, 3.2);
	});
	line('M-20 -46L4 -10', 24);
	fill('M-24 -26C0 -44 34 -28 40 6C46 40 24 58 2 54C-20 50 -24 28 -20 10Z');
	joint(20, -20, swing * 16, () => {
		line('M20 -20L48 -52L24 -86L14 -92', 12);
		dot(48, -52, 3.2);
	});
	joint(-14, -14, -swing * 18, () => {
		line('M-14 -14L-56 -4L-88 -30L-98 -28', 12);
		dot(-56, -4, 3.2);
	});
	dot(20, -20, 3.2);
	dot(-14, -14, 3.2);
	joint(-14, -40, swing * 4, () => {
		fill(
			'M-68 -56C-66 -68 -58 -70 -54 -80C-46 -100 -12 -102 -4 -78C4 -58 -8 -34 -28 -32C-44 -30 -52 -38 -64 -42C-72 -46 -70 -50 -68 -56Z'
		);
		fill('M-48 -90L-52 -116L-38 -104L-30 -126L-20 -104L-4 -114L-10 -88Z');
		dot(0, -68, 11);
		dot(0, -68, 6, INK);
		fill('M-50 -72Q-40 -82 -30 -70Q-40 -64 -50 -72Z', light);
		dot(-41, -72, 3, INK);
		line('M-62 -48Q-50 -44 -42 -52', 2.4, light);
		dot(-30, -104, 3);
	});
	flower(8, 6, 15);
	line('M-14 24Q8 32 34 20', 2.4, light);
	for (let index = 0; index < 6; index++) dot(-12 + index * 8, 34 + Math.sin(index) * 2, 2.2);
}

/** Four legs, each pair stepping against the other. */
type Leg = [x: number, y: number, path: string, width: number, kneeX: number, kneeY: number];
function legs({ line, dot, joint }: Pen, sway: number, stride: number, list: Leg[]) {
	list.forEach(([x, y, path, width, kneeX, kneeY], index) =>
		joint(x, y, Math.sin(sway * stride + (index % 2) * Math.PI) * 15, () => {
			line(path, width);
			dot(kneeX, kneeY, 3.6);
		})
	);
}

function boar(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod } = tools;
	rod(20, 30);
	for (let index = 0; index < 17; index++) {
		const along = index / 16;
		petal(
			-52 + along * 160,
			-36 - Math.sin(along * 2.5) * 30 + along * 26,
			38,
			7,
			-112 + along * 70,
			INK
		);
	}
	legs(tools, sway, 1.3, [
		[-34, 34, 'M-34 34L-46 72L-34 100L-48 102', 20, -46, 72],
		[-6, 40, 'M-6 40L-4 78L10 100L-4 103', 16, -4, 78],
		[66, 34, 'M66 34L88 66L74 98L60 102', 20, 88, 66],
		[96, 24, 'M96 24L116 60L108 98L96 102', 16, 116, 60]
	]);
	fill(
		'M-150 26C-154 10 -140 6 -128 2C-112 -10 -100 -26 -80 -38C-50 -66 10 -78 54 -62C98 -48 122 -18 118 14C114 44 78 58 34 56C-6 56 -36 54 -60 48C-86 48 -110 46 -128 42C-142 40 -148 34 -150 26Z'
	);
	fill('M-78 -36L-86 -74L-56 -52Z');
	line('M116 -2Q142 -8 138 14Q132 24 128 14', 6);
	line('M-124 34Q-134 12 -118 0', 7, '#fff3dc');
	fill('M-98 -4Q-86 -16 -74 -4Q-86 4 -98 -4Z', light);
	dot(-87, -5, 3.4, INK);
	dot(-142, 20, 3);
	flower(20, -14, 30);
	dot(20, -14, 5, INK);
	line('M-46 -34Q-26 -8 -46 26M78 -40Q58 -10 80 30', 3, light);
	for (let index = 0; index < 9; index++)
		dot(-30 + index * 12, 34 + Math.sin(index * 0.7) * 4, 2.6);
}

/** The guest who won't sit down. Heavy plates of hide, each edged with cut dots. */
function rhino(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod } = tools;
	rod(30, 30);
	legs(tools, sway, 0.9, [
		[-40, 40, 'M-40 40L-48 80L-42 112L-56 114', 30, -48, 80],
		[-6, 44, 'M-6 44L-2 84L4 112L-10 115', 25, -2, 84],
		[84, 40, 'M84 40L102 76L92 112L78 114', 32, 102, 76],
		[118, 26, 'M118 26L134 70L128 110L114 113', 25, 134, 70]
	]);
	fill(
		'M-176 34C-184 18 -178 4 -166 -4C-150 -14 -132 -20 -118 -30C-104 -48 -84 -58 -62 -62C-30 -84 20 -92 66 -80C116 -70 146 -34 144 8C142 44 108 62 52 62C10 64 -30 62 -62 54C-88 54 -112 60 -134 58C-156 56 -170 48 -176 34Z'
	);
	fill('M-168 2C-178 -22 -182 -40 -196 -60C-168 -50 -146 -32 -140 -10Z'); // the horn
	fill('M-104 -36C-112 -58 -104 -72 -94 -76C-84 -64 -82 -52 -84 -40Z'); // the ear
	petal(-97, -46, 20, 4, -84);
	line('M142 -6Q164 6 158 34L166 46', 6);
	fill('M-132 2Q-120 -9 -108 2Q-120 10 -132 2Z', light);
	dot(-121, 1, 3.6, INK);
	dot(-170, 24, 3.4);
	line('M-160 40Q-146 34 -128 40', 2.6, light);
	line('M-66 -58Q-40 -20 -66 48M-16 -78Q8 -30 -12 58M76 -76Q56 -20 84 56', 3.2, light);
	for (const [x, bend] of [
		[-56, 22],
		[-4, 20],
		[66, -18]
	])
		for (let index = 0; index < 7; index++)
			dot(x + Math.sin((index / 6) * Math.PI) * bend + 7, -48 + index * 15, 2.4);
	flower(34, -14, 28);
	dot(34, -14, 5, INK);
	flower(108, -8, 17);
	flower(-40, 0, 13);
}

/** A cat of the village, upright and leaning into a load on their back. */
export function cat(
	context: Drawing,
	{ x, y, scale, light, sway }: Spot & { light: string; sway: number }
) {
	context.save();
	context.translate(x, y);
	context.scale(scale, scale);
	const tools = pen(context, light);
	const { fill, line, dot, petal, flower, joint } = tools;
	const swing = Math.sin(sway) * 26;
	line('M16 26Q46 34 48 8Q48 -8 60 -10', 7);
	for (const [hip, angle] of [
		[10, swing],
		[-4, -swing]
	])
		joint(hip, 28, angle, () => line(`M${hip} 28L${hip + 2} 52L${hip - 10} 55`, 10));
	fill('M-20 -24C-28 6 -22 34 2 38C26 34 26 4 12 -24Z');
	// Arms up and back, holding on to the sack.
	line('M-12 -12L-32 -20L-14 -40', 7);
	fill(
		'M-58 -46C-58 -60 -50 -68 -52 -88L-36 -72Q-26 -76 -16 -72L-2 -88C-2 -70 4 -62 2 -46C0 -30 -14 -22 -28 -22C-44 -22 -58 -30 -58 -46Z'
	);
	petal(-50, -50, 16, 4, -8);
	dot(-42, -51, 2.4, INK);
	line('M-56 -36L-42 -36M-55 -30L-43 -32', 1.8, light);
	flower(0, 10, 13);
	context.restore();
}

const DRAW = { crow, monkey, boar, rhino };
/** Where the top of each puppet is, for the word it carries. */
export const TOP: Record<Kind, number> = { crow: 104, monkey: 130, boar: 100, rhino: 104 };

export function puppet(
	context: Drawing,
	kind: Kind,
	{
		x,
		y,
		scale,
		sway = 0,
		tilt = 0,
		light,
		alpha = 1
	}: Spot & { sway?: number; tilt?: number; light: string; alpha?: number }
) {
	context.save();
	context.translate(x, y);
	context.rotate(tilt);
	context.scale(scale, scale);
	context.globalAlpha = alpha;
	DRAW[kind](pen(context, light), sway, light);
	context.restore();
}

export function granary(context: Drawing, { x, y, scale, light }: Spot & { light: string }) {
	context.save();
	context.translate(x, y);
	context.scale(scale, scale);
	const { fill, line, petal, flower } = pen(context, light);
	line('M-62 150V44M62 150V44M-20 150V44M22 150V44', 13);
	fill('M-86 44H86V56H-86Z');
	fill('M-66 46L-82 -40H82L66 46Z');
	fill(
		'M-124 -30C-84 -58 -40 -108 -22 -168L-34 -196L0 -176L34 -196L22 -168C40 -108 84 -58 124 -30C80 -40 -80 -40 -124 -30Z'
	);
	for (let row = 0; row < 4; row++)
		for (let index = -row - 1; index <= row + 1; index++)
			petal(index * 20, -128 + row * 24, 15, 4, 90);
	fill('M-20 42V-14Q0 -34 20 -14V42Z', light);
	flower(-46, 4, 15);
	flower(46, 4, 15);
	context.restore();
}

export function sack(
	context: Drawing,
	{ x, y, scale, light, full }: Spot & { light: string; full: boolean }
) {
	context.save();
	context.translate(x, y);
	context.scale(scale, scale);
	context.globalAlpha = full ? 1 : 0.25;
	const { fill, line, petal } = pen(context, light);
	fill('M-24 28C-34 4 -22 -14 -9 -20L-14 -32L0 -27L14 -32L9 -20C22 -14 34 4 24 28Z');
	line('M-10 -20H10', 3, light);
	petal(0, 14, 18, 4, -90);
	petal(0, 14, 14, 3.4, -130);
	petal(0, 14, 14, 3.4, -50);
	context.restore();
}

export type Listener = Kind | 'cat';
const BACKS: Record<Listener, string> = {
	crow: 'M-34 90C-40 52 -32 26 -18 14C-26 4 -28 -8 -22 -18L-50 -10L-24 -30C-14 -44 -6 -42 -4 -44L-8 -60L4 -47L14 -58L12 -42C26 -34 28 -10 18 12C34 26 42 54 36 90Z',
	monkey:
		'M-48 90C-50 30 -34 12 -22 4C-30 -4 -32 -14 -32 -20C-50 -18 -50 -44 -32 -42C-26 -66 26 -66 32 -42C50 -44 50 -18 32 -20C32 -14 30 -4 22 4C34 12 50 30 48 90Z',
	boar: 'M-70 90C-76 34 -54 2 -40 -4L-44 -36L-22 -16Q0 -22 22 -16L44 -36L40 -4C54 2 76 34 70 90Z',
	rhino:
		'M-96 90C-104 20 -72 -20 -50 -28L-56 -62L-30 -42Q-12 -46 -8 -48L0 -84L8 -48Q12 -46 30 -42L56 -62L50 -28C72 -20 104 20 96 90Z',
	cat: 'M-46 90C-50 36 -36 14 -28 4C-38 -14 -36 -44 -33 -62L-14 -44Q0 -48 14 -44L33 -62C36 -44 38 -14 28 4C36 14 50 36 46 90Z'
};
/** Someone who sat down to listen, seen from behind. */
export function listener(
	context: Drawing,
	kind: Listener,
	{ x, y, scale, rim }: Spot & { rim: string }
) {
	context.save();
	context.translate(x, y);
	context.scale(scale, scale);
	const path = new Path2D(BACKS[kind]);
	context.fillStyle = '#0c0606';
	context.fill(path);
	context.strokeStyle = rim;
	context.lineWidth = 2.5;
	context.lineJoin = 'round';
	context.stroke(path);
	context.restore();
}
