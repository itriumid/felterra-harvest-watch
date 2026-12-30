// The charms' pictures: small shadow puppets, each moving a little. Drawn around their own middle,
// about 100 across. The cards, the stage and the ending all use these.
import { pen, granary, puppet, sack, INK, type Drawing, type Figure } from './puppets.ts';
import type { Charm } from './rules.ts';

const { sin, cos, abs, PI } = Math;

type Draw = (tools: ReturnType<typeof pen>, time: number, context: Drawing, light: string) => void;
const DRAW: Record<Charm, Draw> = {
	scarecrow({ fill, line, dot, petal, joint }, time) {
		line('M0 52V-8', 7);
		joint(0, -6, sin(time * 1.6) * 5, () => {
			line('M-40 -8H40', 7);
			for (const side of [-1, 1])
				for (const lean of [-28, 0, 28])
					petal(side * 36, -8, 20, 4, (side < 0 ? 180 : 0) + lean, INK);
			fill('M-30 -16H30L26 0H18L22 32L10 26L0 34L-10 26L-22 32L-18 0H-26Z');
			dot(0, -28, 13, INK);
			fill('M-30 -33Q0 -43 30 -33L13 -39L6 -60L-12 -41Z');
			dot(-5, -27, 2.4);
			dot(5, -27, 2.4);
		});
		for (const [x, y] of [
			[-7, 2],
			[6, 10],
			[-4, 18]
		])
			petal(x, y, 9, 2.4, 45);
	},
	echo({ fill, line, dot, petal }, time) {
		const bird = (x: number, y: number, size: number, flip: 1 | -1) => {
			const at = (dx: number, dy: number) => `${x + dx * size * flip} ${y + dy * size}`;
			fill(
				`M${at(-24, 14)}Q${at(-22, -10)} ${at(-2, -12)}Q${at(4, -26)} ${at(16, -20)}L${at(30, -14)}L${at(18, -9)}Q${at(18, 14)} ${at(-4, 16)}L${at(-34, 24)}Z`
			);
			dot(x + 12 * size * flip, y - 15 * size, 2.6 * size);
			petal(x - 8 * size * flip, y + 1 * size, 15 * size, 4 * size, flip > 0 ? 8 : 172);
		};
		bird(-27, 20, 1, 1);
		bird(36, 28, 0.62, -1);
		for (let index = 0; index < 3; index++) {
			const radius = 14 + ((index * 12 + time * 14) % 36);
			const [x, y] = [-2, 4];
			line(
				`M${x + radius * cos(-1.25)} ${y + radius * sin(-1.25)}A${radius} ${radius} 0 0 1 ${x + radius * cos(-0.25)} ${y + radius * sin(-0.25)}`,
				4.5
			);
		}
	},
	knot({ line }, time) {
		const pull = sin(time * 1.8) * 3;
		const over = `M${-52 - pull} 16C-24 16 26 -2 20 -26C16 -44 -14 -44 -18 -24C-22 0 26 20 18 34C10 46 -12 38 -8 20`;
		const under = `M-8 20C-4 4 26 14 ${52 + pull} 12`;
		for (const path of [over, under]) {
			line(path, 13);
			line(path, 2.4, '#ffc04d');
		}
	},
	greedy(tools, time, context, light) {
		const bite = abs(sin(time * 2));
		granary(context, { x: 0, y: 0, scale: 0.36, light });
		for (const x of [-5, 0, 5]) tools.fill(`M${x - 2.6} -8L${x} ${-2 + bite * 4}L${x + 2.6} -8Z`);
		for (const x of [-41, 41]) sack(context, { x, y: 32, scale: 0.6, light, full: true });
	},
	gong({ line, dot, joint }, time) {
		line('M-42 50V-34M42 50V-34M-52 50H-32M32 50H52', 7);
		line('M-54 -46Q-48 -36 -40 -37H40Q48 -36 54 -46', 8);
		joint(0, -36, sin(time * 2.4) * 6, () => {
			line('M-14 -36V-16M14 -36V-16', 3);
			dot(0, 7, 28, INK);
			dot(0, 7, 21);
			dot(0, 7, 17.5, INK);
			dot(0, 7, 7);
		});
	},
	saga({ fill, line }, time, context, light) {
		fill('M-40 -28H40V28H-40Z');
		context.save();
		context.beginPath();
		context.rect(-36, -26, 72, 52);
		context.clip();
		const along = (time * 9) % 32;
		for (const y of [-15, 0, 15])
			for (let x = -68; x < 60; x += 32) line(`M${x + along + y * 0.4} ${y}h${20}`, 3.6, light);
		context.restore();
		for (const x of [-44, 44]) {
			line(`M${x} -36V36`, 13);
			line(`M${x} -46V46`, 5);
		}
	},
	drum({ fill, line, joint }, time, context, light) {
		fill('M-34 -14C-42 6 -36 26 -26 44H26C36 26 42 6 34 -14Z');
		context.fillStyle = INK;
		context.beginPath();
		context.ellipse(0, -14, 35, 11, 0, 0, 7);
		context.fill();
		context.fillStyle = light;
		context.beginPath();
		context.ellipse(0, -14, 29, 7, 0, 0, 7);
		context.fill();
		line('M-33 6L-22 28L-11 6L0 28L11 6L22 28L33 6', 3, light);
		for (const side of [-1, 1])
			joint(
				side * 46,
				-40,
				side * (abs(sin(time * 3.2 + (side > 0 ? PI / 2 : 0))) * 24 - 6),
				() => {
					line(`M${side * 46} -42L${side * 13} -22`, 5);
					line(`M${side * 14} -22.6L${side * 13} -22`, 11);
				}
			);
	},
	lantern({ fill, line, dot, petal }, time, context, light) {
		line('M0 -56V-38', 3.5);
		fill('M-15 -38H15L22 -28H-22Z');
		fill('M-22 -28C-38 -12 -38 14 -22 30H22C38 14 38 -12 22 -28Z');
		fill('M-15 -22C-27 -8 -27 10 -15 24H15C27 10 27 -8 15 -22Z', light);
		line('M-7 -22C-12 -8 -12 10 -7 24M7 -22C12 -8 12 10 7 24', 2.6);
		fill('M-20 30H20L14 38H-14Z');
		for (const x of [-7, 0, 7]) line(`M${x} 40V50`, 2.6);
		for (let index = 0; index < 5; index++) {
			const angle = time * (0.5 + index * 0.07) + index * 1.26;
			const [x, y] = [cos(angle) * 45, sin(angle * 1.3) * 32];
			dot(x, y, 3.4, INK);
			petal(x, y, 9, 2.4, -60 + sin(time * 14 + index) * 20, INK);
		}
	},
	cakes({ fill, line, dot, petal }, time) {
		for (const [x, y, size] of [
			[-23, 26, 0.72],
			[23, 26, 0.72],
			[0, 24, 1.05]
		]) {
			fill(
				`M${x - 24 * size} ${y}Q${x - 6 * size} ${y - 50 * size} ${x} ${y - 52 * size}Q${x + 6 * size} ${y - 50 * size} ${x + 24 * size} ${y}Z`
			);
			for (const [dx, dy] of [
				[0, -34],
				[-6, -20],
				[6, -20],
				[-11, -7],
				[0, -8],
				[11, -7]
			])
				petal(x + dx * size, y + dy * size, 7 * size, 2.2 * size, 90);
		}
		fill('M-52 24H52L38 40H-38Z');
		for (let x = -36; x <= 36; x += 12) dot(x, 32, 2.2);
		for (const x of [-15, 0, 15]) {
			const drift = sin(time * 2 + x) * 4;
			line(`M${x} -36Q${x + drift + 5} -43 ${x} -49T${x + drift} -58`, 3);
		}
	},
	kite({ fill, line, petal, joint }, time, context, light) {
		joint(0, 0, 18 + sin(time * 1.5) * 7, () => {
			line(`M0 22Q${14 + sin(time * 3) * 6} 34 0 42T${sin(time * 3 + 1) * 8} 60`, 3);
			for (const y of [34, 46]) for (const angle of [15, 165]) petal(4, y, 12, 4, angle, INK);
			fill('M0 -56L31 -18L0 26L-31 -18Z');
			line('M0 -47V16M-23 -18H23', 2.6, light);
			for (const angle of [-135, -45, 45, 135])
				petal(cos((angle * PI) / 180) * 5, -18 + sin((angle * PI) / 180) * 5, 13, 4, angle);
		});
	}
};

/** One charm's picture. `time` in seconds keeps it moving; leave it still for calm screens. */
export function emblem(
	context: Drawing,
	charm: Charm,
	{
		x,
		y,
		scale,
		light,
		time = 0
	}: { x: number; y: number; scale: number; light: string; time?: number }
) {
	context.save();
	context.translate(x, y);
	context.scale(scale, scale);
	DRAW[charm](pen(context, light), time, context, light);
	context.restore();
}

/** A small lit cloth filling a page's canvas, ready to be drawn on. */
function litCloth(canvas: HTMLCanvasElement) {
	const density = Math.min(2, devicePixelRatio || 1);
	const [width, height] = [
		Math.round(canvas.clientWidth * density),
		Math.round(canvas.clientHeight * density)
	];
	if (!width) return;
	if (canvas.width !== width || canvas.height !== height)
		[canvas.width, canvas.height] = [width, height];
	const context = canvas.getContext('2d');
	if (!context) return;
	const reach = Math.max(width, height);
	const lamp = context.createRadialGradient(
		width / 2,
		height * 0.42,
		0,
		width / 2,
		height * 0.42,
		reach * 0.62
	);
	lamp.addColorStop(0, '#fff0c4');
	lamp.addColorStop(0.5, '#fbcf84');
	lamp.addColorStop(1, '#dd8547');
	context.fillStyle = lamp;
	context.fillRect(0, 0, width, height);
	return { context, width, height, unit: Math.min(width, height) / 134 };
}
const LIGHT = '#fbdc9c';

/** The same picture on a small lit cloth of its own. */
export function poster(canvas: HTMLCanvasElement, charm: Charm, time: number) {
	const cloth = litCloth(canvas);
	if (!cloth) return;
	const { context, width, height, unit } = cloth;
	emblem(context, charm, { x: width / 2, y: height * 0.52, scale: unit, light: LIGHT, time });
}

/** A guest on a cloth like it. The swarm is several crows. */
export function portrait(canvas: HTMLCanvasElement, guest: Figure | 'swarm', time: number) {
	const cloth = litCloth(canvas);
	if (!cloth) return;
	const { context, width, height, unit } = cloth;
	const draw = (kind: Figure, x: number, y: number, scale: number, step = 0) =>
		puppet(context, kind, {
			x: width / 2 + x * unit,
			y: height / 2 + y * unit,
			scale: scale * unit,
			light: LIGHT,
			sway: time * 3 + step
		});
	if (guest !== 'swarm') return draw(guest, ...FITS[guest]);
	for (const [step, [x, y]] of [
		[30, -26],
		[-26, -8],
		[36, 20],
		[-14, 38]
	].entries())
		draw('crow', x, y, 0.26, step * 1.7);
}
/** Where each puppet sits on its cloth, and how large. */
const FITS: Record<Figure, [x: number, y: number, scale: number]> = {
	crow: [0, 12, 0.6],
	monkey: [0, 4, 0.47],
	boar: [0, 2, 0.4],
	rhino: [6, 2, 0.32],
	rabbit: [2, 10, 0.34],
	kancil: [2, 4, 0.36],
	anansi: [-3, 5, 0.33],
	tanuki: [-4, 15, 0.34],
	toad: [0, 7, 0.36],
	tortoise: [0, 7, 0.35],
	donkey: [2, 8, 0.34],
	hedgehog: [0, 2, 0.36],
	crane: [0, 4, 0.36],
	firebird: [-9, 3, 0.33]
};
