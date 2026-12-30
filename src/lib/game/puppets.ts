// The puppets: dark shapes with holes cut for the lamp, jointed limbs, and a rod to hold them by.
// Each faces left, the way they come in, around its own middle. `sway` runs with their steps.

import type { Finale, Kind } from './nights.ts';

export const INK = '#1d100e';
const TURN = Math.PI / 180;
/** What a puppet can be drawn on: a page's canvas, or one off to the side. */
export type Drawing = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Pen = ReturnType<typeof pen>;
/** Everyone who can come. In the rules the last guest is always the rhino; the tale says who it is. */
export type Figure = Kind | Finale;
interface Spot {
	x: number;
	y: number;
	scale: number;
}

/**
 * A pen that draws on the canvas in the puppet's own terms. An empty light cuts no holes, and a puppet
 * that isn't held has no rod.
 */
export function pen(context: Drawing, light: string, held = true) {
	const fill = (path: string, color = INK) => {
		if (!color) return;
		context.fillStyle = color;
		context.fill(new Path2D(path));
	};
	const line = (path: string, width: number, color = INK) => {
		if (!color) return;
		context.strokeStyle = color;
		context.lineWidth = width;
		context.lineCap = context.lineJoin = 'round';
		context.stroke(new Path2D(path));
	};
	const dot = (x: number, y: number, radius: number, color = light) => {
		if (!color) return;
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
		if (!color) return;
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
	const rod = (x: number, y: number) => {
		if (held) line(`M${x} ${y}V${y + 900}`, 2.6, '#1d100eaa');
	};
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

/** A crow with a wing on its back, that opens at the shoulder and again at the wrist. */
function crow({ fill, line, dot, petal, rod, joint }: Pen, sway: number, light: string) {
	const beat = Math.sin(sway * 2.2);
	const late = Math.sin(sway * 2.2 - 0.9);
	rod(10, 20);
	const wing = (far: boolean) =>
		joint(14, -12, (far ? -16 : 0) - 24 - beat * 34, () => {
			// Long feathers from the wrist, short ones along the arm.
			joint(58, -34, -late * 24, () => {
				for (let index = 0; index < 7; index++) {
					const angle = -46 + index * 17;
					petal(54, -34, 92 - index * 7, 15, angle, INK);
					if (far || index === 6) continue;
					petal(
						54 + Math.cos(angle * TURN) * 34,
						-34 + Math.sin(angle * TURN) * 34,
						42 - index * 4,
						3.2,
						angle
					);
				}
			});
			for (let index = 0; index < 5; index++)
				petal(14 + index * 10, -8 - index * 6, 50, 13, 62 - index * 9, INK);
			fill('M2 -4C10 -34 38 -50 66 -42C72 -34 60 -22 46 -14C32 -4 18 4 2 -4Z');
			if (far) return;
			line('M14 -14Q34 -34 58 -36', 3, light);
			for (let index = 0; index < 4; index++) dot(22 + index * 11, -10 - index * 5.5, 2);
		});
	wing(true);
	fill(
		'M-84 4L-44 -14C-38 -36 -12 -38 4 -24C34 -14 62 2 104 12L84 20L110 30L80 31L94 46C46 46 4 40 -14 26C-30 18 -40 10 -46 6Z'
	);
	line('M-22 -32Q-24 -54 -6 -56Q6 -54 0 -44M-12 -33Q-4 -46 10 -42', 4.5);
	joint(16, 36, beat * 6 + 10, () =>
		line('M10 38L4 58M4 58l-10 5M4 58l5 8M26 40L24 60M24 60l-9 6M24 60l7 6', 4)
	);
	dot(-30, -14, 5);
	dot(-30, -14, 2, INK);
	for (let index = 0; index < 7; index++) dot(-14 + index * 14, 18 + index * 2.5, 2);
	wing(false);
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

/** Four legs, each pair stepping against the other. The shin follows a little late, and folds on its way forward. */
type Leg = [x: number, y: number, path: string, width: number, kneeX: number, kneeY: number];
function legs({ line, dot, joint }: Pen, sway: number, stride: number, swing: number, list: Leg[]) {
	list.forEach(([x, y, path, width, kneeX, kneeY], index) => {
		const phase = sway * stride + (index % 2) * Math.PI + (index > 1 ? 0.5 : 0);
		const [hip, ...shin] = path.slice(1).split('L');
		joint(x, y, Math.sin(phase) * swing, () => {
			line(`M${hip}L${shin[0]}`, width);
			joint(kneeX, kneeY, -Math.max(0, Math.cos(phase)) * swing * 2.1, () =>
				line(`M${shin.join('L')}`, width * 0.86)
			);
			dot(kneeX, kneeY, 3.6);
		});
	});
}

function boar(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod, joint } = tools;
	const step = sway * 2.6;
	rod(20, 30);
	legs(tools, sway, 1.3, 17, [
		[-34, 34, 'M-34 34L-46 72L-34 100L-48 102', 20, -46, 72],
		[-6, 40, 'M-6 40L-4 78L10 100L-4 103', 16, -4, 78],
		[66, 34, 'M66 34L88 66L74 98L60 102', 20, 88, 66],
		[96, 24, 'M96 24L116 60L108 98L96 102', 16, 116, 60]
	]);
	// It rocks as it walks, and its bristles follow in a wave.
	joint(20, 0, Math.sin(step) * 1.4, () => {
		for (let index = 0; index < 17; index++) {
			const along = index / 16;
			petal(
				-52 + along * 160,
				-36 - Math.sin(along * 2.5) * 30 + along * 26,
				38,
				7,
				-112 + along * 70 + Math.sin(step - along * 3) * 5,
				INK
			);
		}
		fill(
			'M-150 26C-154 10 -140 6 -128 2C-112 -10 -100 -26 -80 -38C-50 -66 10 -78 54 -62C98 -48 122 -18 118 14C114 44 78 58 34 56C-6 56 -36 54 -60 48C-86 48 -110 46 -128 42C-142 40 -148 34 -150 26Z'
		);
		joint(-70, -40, Math.sin(sway * 1.7) * 8, () => fill('M-78 -36L-86 -74L-56 -52Z'));
		joint(116, -2, Math.sin(sway * 3.4) * 14, () => line('M116 -2Q142 -8 138 14Q132 24 128 14', 6));
		line('M-124 34Q-134 12 -118 0', 7, '#fff3dc');
		fill('M-98 -4Q-86 -16 -74 -4Q-86 4 -98 -4Z', light);
		dot(-87, -5, 3.4, INK);
		dot(-142, 20, 3);
		flower(20, -14, 30);
		dot(20, -14, 5, INK);
		line('M-46 -34Q-26 -8 -46 26M78 -40Q58 -10 80 30', 3, light);
		for (let index = 0; index < 9; index++)
			dot(-30 + index * 12, 34 + Math.sin(index * 0.7) * 4, 2.6);
	});
}

/** The guest who won't sit down. Heavy plates of hide, each edged with cut dots. */
function rhino(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod } = tools;
	rod(30, 30);
	legs(tools, sway, 0.9, 15, [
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

// The other last guests come from folk tales. They're small animals with a large shadow, being closest to
// the lamp, and each carries something from their tale.

function rabbit(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod, joint } = tools,
		hop = Math.sin(sway * 1.1);
	rod(30, 30);
	// The mallet for pounding rice, over the shoulder.
	joint(20, 20, hop * 4, () => {
		line('M-20 60L104 -92', 11);
		line('M70 -112L142 -56', 38);
		line('M84 -101L92 -111M120 -73L128 -83', 3, light);
	});
	dot(142, 34, 21, INK);
	for (let index = 0; index < 5; index++)
		dot(146 + Math.cos(index * 1.25) * 11, 34 + Math.sin(index * 1.25) * 11, 2.2);
	joint(-30, 62, hop * 12, () => {
		line('M-30 62L-46 100L-68 112', 19);
		dot(-46, 98, 3.2);
	});
	joint(-2, 70, -hop * 12, () => {
		line('M-2 70L-6 104L-26 113', 17);
		dot(-6, 102, 3.2);
	});
	fill(
		'M-76 22C-82 -8 -52 -34 -12 -42C40 -62 108 -48 130 0C148 46 128 86 88 94C40 100 -14 92 -44 78C-64 64 -74 46 -76 22Z'
	);
	joint(96, 60, hop * 7, () => {
		line('M96 56L64 92L108 106', 25);
		line('M108 108L40 113', 17);
		dot(64, 90, 3.6);
	});
	joint(-84, -34, hop * 5, () => {
		for (const [angle, length] of [
			[-52, 122],
			[-78, 132]
		]) {
			petal(-88, -30, length, 40, angle, INK);
			petal(
				-88 + Math.cos(angle * TURN) * 34,
				-30 + Math.sin(angle * TURN) * 34,
				length * 0.6,
				11,
				angle
			);
		}
	});
	fill(
		'M-156 6C-158 -12 -140 -34 -114 -42C-86 -50 -56 -38 -52 -10C-50 18 -74 34 -104 32C-132 32 -152 22 -156 6Z'
	);
	fill('M-124 -8Q-111 -22 -98 -8Q-111 2 -124 -8Z', light);
	dot(-112, -9, 3.8, INK);
	dot(-149, 2, 3);
	line('M-146 14Q-134 20 -126 12M-120 16L-92 12M-118 22L-92 22', 2.2, light);
	// The moon they came down from.
	dot(62, 18, 33);
	dot(76, 8, 29, INK);
	flower(82, 10, 14);
	line('M-50 -14Q-30 20 -50 58', 3, light);
	for (let index = 0; index < 9; index++)
		dot(-28 + index * 15, 70 + Math.sin(index * 0.7) * 5, 2.4);
	for (let index = 0; index < 6; index++)
		petal(-26 + index * 12, -20 - Math.sin(index * 0.6) * 8, 15, 4, 62);
}

function kancil(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod, joint } = tools;
	rod(30, 30);
	legs(tools, sway, 1.5, 17, [
		[-40, 38, 'M-40 34L-54 74L-44 110L-54 113', 10, -54, 74],
		[-18, 42, 'M-18 38L-10 78L-14 111L-24 114', 9, -10, 78],
		[98, 34, 'M98 30L122 70L104 110L94 113', 11, 122, 70],
		[116, 24, 'M116 24L146 62L136 109L126 112', 9, 146, 62]
	]);
	fill('M126 -16Q152 -22 156 2Q144 0 132 8Z');
	fill(
		'M-66 10C-52 -30 -4 -48 48 -52C104 -56 142 -26 136 14C132 46 96 56 48 50C6 60 -34 56 -54 42C-64 34 -68 24 -66 10Z'
	);
	joint(-50, 10, Math.sin(sway * 1.5) * 4, () => {
		fill('M-66 32C-78 -6 -92 -34 -106 -54L-68 -72C-56 -46 -40 -30 -16 -26Z');
		petal(-74, -78, 50, 26, -46, INK);
		petal(-84, -80, 50, 26, -88, INK);
		petal(-68, -84, 32, 8, -46);
		petal(-84, -90, 32, 8, -88);
		fill(
			'M-168 -46C-158 -58 -134 -80 -106 -88C-84 -94 -64 -82 -64 -64C-66 -46 -88 -38 -110 -38C-132 -32 -156 -32 -166 -36Z'
		);
		fill('M-122 -62Q-106 -80 -90 -62Q-106 -48 -122 -62Z', light);
		dot(-107, -63, 6, INK);
		dot(-109, -65, 1.8);
		dot(-160, -43, 2.6);
		line('M-154 -36Q-138 -36 -130 -42', 2.2, light);
		line('M-94 -28Q-74 2 -58 32M-82 -34Q-62 -8 -42 20', 3.6, light);
	});
	// A rolled palm leaf: the order to count the crocodiles.
	line('M-6 -62L78 -72', 22);
	line('M8 -73L10 -53M62 -80L64 -60', 3, light);
	line('M8 -54Q14 0 28 48M64 -60Q76 0 72 48', 2.6, light);
	dot(-8, -62, 4);
	flower(44, 2, 26);
	dot(44, 2, 4.5, INK);
	flower(102, 6, 14);
	flower(-14, 8, 13);
	for (let index = 0; index < 9; index++)
		dot(-28 + index * 16, 36 + Math.sin(index * 0.8) * 3, 2.3);
}

function anansi(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, rod } = tools;
	rod(40, 30);
	const far: Leg[] = [
		[-44, 14, 'M-44 14L-108 -72L-128 112', 10, -108, -72],
		[-10, 14, 'M-10 14L-40 -98L-70 112', 10, -40, -98],
		[30, 14, 'M30 14L132 -92L118 112', 10, 132, -92],
		[50, 14, 'M50 14L186 -56L190 112', 10, 186, -56]
	];
	legs(tools, sway, 1.4, 4, far);
	// The pot with every good idea in it.
	fill('M22 -58C2 -92 24 -122 52 -128L46 -146H112L106 -128C134 -122 156 -92 136 -52Z');
	line('M50 -130H108', 3.4, light);
	for (let index = 0; index < 6; index++) petal(30 + index * 18, -84, 13, 5, index % 2 ? 60 : -60);
	line('M26 -98H132M30 -70H136', 2.4, light);
	fill('M-24 4C-24 -40 22 -72 74 -68C126 -62 150 -20 142 18C130 58 78 72 36 60C0 50 -24 34 -24 4Z');
	dot(-62, 8, 44, INK);
	legs(tools, sway + 1, 1.4, 5, [
		[-56, 34, 'M-56 34L-132 14L-166 112', 9, -132, 14],
		[-24, 40, 'M-24 40L-52 62L-36 113', 9, -52, 62],
		[36, 46, 'M36 46L76 74L62 113', 9, 76, 74],
		[80, 44, 'M80 44L146 56L156 113', 9, 146, 56]
	]);
	dot(-82, -2, 11);
	dot(-52, -4, 11);
	dot(-85, 0, 4.6, INK);
	dot(-55, -2, 4.6, INK);
	dot(-88, -21, 3.4);
	dot(-68, -25, 3.4);
	dot(-48, -23, 3.4);
	line('M-90 22Q-70 38 -46 20', 3, light);
	for (let index = 0; index < 8; index++) petal(62, -4, 46, 13, index * 45);
	dot(62, -4, 8, INK);
	dot(62, -4, 3.6);
	for (let index = 0; index < 16; index++)
		dot(62 + Math.cos(index * 0.3927) * 57, -4 + Math.sin(index * 0.3927) * 50, 2.4);
}

function tanuki(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod, joint } = tools,
		swing = Math.sin(sway * 1.2),
		beat = Math.max(0, Math.sin(sway * 3));
	rod(30, 40);
	joint(66, 70, swing * 6, () => {
		line('M60 74C116 100 150 60 134 6', 38);
		line('M112 72Q120 86 132 92M126 48Q142 56 156 52M124 18Q138 16 152 12', 4, light);
	});
	joint(-26, 86, swing * 13, () => {
		line('M-26 78L-32 108L-58 113', 24);
	});
	joint(34, 86, -swing * 13, () => {
		line('M34 78L36 108L10 113', 24);
	});
	fill('M-66 -12C-100 34 -84 92 -4 98C78 98 98 36 62 -12C44 -40 -46 -40 -66 -12Z');
	joint(58, 0, swing * 8, () => {
		line('M56 -4L98 24L74 54', 19);
		dot(98, 24, 3.4);
	});
	joint(-10, -30, swing * 3, () => {
		dot(-40, -112, 17, INK);
		dot(26, -110, 17, INK);
		dot(-40, -112, 7);
		dot(26, -110, 7);
		fill(
			'M-104 -56C-90 -66 -76 -104 -36 -112C12 -120 48 -102 54 -74C78 -58 66 -44 50 -40C24 -22 -34 -20 -62 -38C-80 -38 -100 -44 -104 -56Z'
		);
		fill('M-74 -70Q-54 -94 -34 -68Q-54 -54 -74 -70Z', light);
		fill('M-14 -70Q8 -92 26 -66Q6 -54 -14 -70Z', light);
		dot(-55, -71, 6, INK);
		dot(5, -70, 6, INK);
		dot(-96, -56, 4);
		line('M-88 -46Q-66 -36 -44 -46', 2.6, light);
		line('M30 -52L52 -56M30 -46L52 -46', 2.2, light);
		// The kettle they once were.
		fill('M-52 -112C-62 -140 -38 -160 -6 -160C26 -160 46 -140 38 -112Z');
		line('M36 -130L62 -148', 11);
		line('M-40 -152Q-6 -204 28 -152', 6);
		dot(-6, -164, 6, INK);
		for (let index = 0; index < 6; index++) dot(-40 + index * 13, -134, 2.8);
		line('M-48 -120H34', 2.4, light);
	});
	dot(-8, 36, 42);
	dot(-8, 36, 37, INK);
	flower(-8, 36, 30);
	dot(-8, 36, 5, INK);
	for (let index = 0; index < 7; index++)
		petal(-34 + index * 10, -18 - Math.sin(index * 0.5) * 3, 10, 4, 90);
	joint(-60, -2, -beat * 14, () => {
		line('M-60 -2L-108 24L-68 44', 19);
		dot(-108, 24, 3.4);
	});
}

/** The toad who went up to complain, under a leaf in case it worked. */
function toad(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, rod, joint } = tools,
		step = Math.sin(sway * 1.2),
		breath = Math.sin(sway * 0.9);
	rod(30, 30);
	// The leaf, held up by the far hand.
	joint(20, 10, step * 3, () => {
		line('M20 10L52 -34L46 -72', 15);
		line('M40 -40C48 -84 44 -112 30 -140', 7);
		fill(
			'M30 -146C-18 -176 -84 -156 -112 -108C-88 -120 -72 -118 -58 -106C-36 -122 -16 -120 0 -106C20 -122 40 -120 56 -106C74 -118 94 -116 122 -100C108 -148 70 -170 30 -146Z'
		);
		line('M28 -144Q-34 -152 -84 -124M29 -143Q0 -138 -22 -118M32 -143Q34 -130 32 -116', 3, light);
		line('M36 -144Q72 -146 100 -116M34 -143Q58 -134 72 -116', 3, light);
	});
	joint(70, 60, -step * 7, () => {
		fill('M34 58C54 16 118 14 134 54C144 82 116 104 84 104C54 104 28 88 34 58Z');
		line('M112 92L136 108M112 92L112 112L74 112', 14);
	});
	fill(
		'M-140 -6C-146 -28 -128 -46 -106 -48C-104 -70 -70 -78 -58 -54C-20 -56 34 -36 74 0C112 30 122 70 92 92C50 108 -30 106 -66 92C-94 78 -100 54 -98 38C-122 34 -138 18 -140 -6Z'
	);
	// The throat it scolds with.
	joint(-96, 26, 0, () => fill(`M-128 20Q-124 ${58 + breath * 9} -78 ${54 + breath * 6}L-60 20Z`));
	line(`M-112 38Q-98 ${48 + breath * 5} -80 42`, 2.4, light);
	joint(-44, 60, step * 9, () => {
		line('M-44 54L-72 84L-58 110', 19);
		line('M-58 110L-88 113M-58 110L-74 104', 10);
		dot(-70, 84, 3.4);
	});
	dot(-84, -50, 15);
	dot(-86, -50, 9.5, INK);
	line('M-94 -50H-79', 3, light);
	line('M-136 0Q-104 20 -56 -4', 3.4, light);
	dot(-130, -14, 2.6);
	for (const [x, y, radius] of [
		[-38, -30, 5],
		[-14, -36, 3.4],
		[-20, -12, 4],
		[8, -20, 6],
		[36, -8, 4.2],
		[20, 4, 3],
		[58, 10, 5.4],
		[78, 34, 3.6]
	])
		dot(x, y, radius);
	// Rain, at last.
	for (let index = 0; index < 5; index++)
		petal(-46 + index * 26, 34 + (index % 2) * 16, 22, 5, 104);
	line('M52 62Q82 44 110 66', 3, light);
	for (let index = 0; index < 6; index++) dot(-46 + index * 17, 84 + Math.sin(index) * 3, 2.3);
}

/** Tortoise in everyone else's feathers. No two of them match. */
function tortoise(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod, joint } = tools,
		flap = Math.sin(sway * 1.8);
	rod(30, 30);
	legs(tools, sway, 1, 14, [
		[-44, 56, 'M-44 52L-60 84L-56 108L-70 111', 24, -60, 84],
		[-18, 60, 'M-18 56L-14 86L-10 109L-24 112', 21, -14, 86],
		[78, 56, 'M78 52L94 84L88 108L74 111', 25, 94, 84],
		[104, 50, 'M104 46L122 80L118 107L104 110', 21, 122, 80]
	]);
	fill('M124 44L166 60L126 66Z');
	const wing = (x: number, y: number, lean: number, far: boolean) =>
		joint(x, y, lean - flap * 9, () => {
			for (const [angle, length, width] of [
				[-128, 92, 30],
				[-106, 124, 24],
				[-84, 104, 38],
				[-62, 128, 26],
				[-40, 96, 34],
				[-18, 106, 22]
			]) {
				petal(x, y, length, width, angle, INK);
				if (far) continue;
				const [cos, sin] = [Math.cos(angle * TURN), Math.sin(angle * TURN)];
				if (width > 32) dot(x + cos * length * 0.68, y + sin * length * 0.68, 6);
				else petal(x + cos * length * 0.4, y + sin * length * 0.4, length * 0.46, 4, angle);
			}
		});
	wing(66, -28, 14, true);
	joint(-70, 26, Math.sin(sway) * 3, () => {
		line('M-62 34C-92 34 -96 -4 -112 -28', 28);
		fill(
			'M-172 -36C-172 -58 -150 -74 -124 -72C-98 -70 -88 -50 -94 -32C-100 -14 -124 -10 -146 -14C-162 -16 -172 -24 -172 -36Z'
		);
		fill('M-142 -46Q-128 -60 -114 -46Q-128 -36 -142 -46Z', light);
		dot(-131, -46, 4, INK);
		dot(-164, -42, 2.6);
		line('M-166 -28Q-144 -16 -122 -30', 2.8, light);
		line('M-104 -8L-88 -14M-98 8L-82 0M-90 22L-74 12', 2.6, light);
	});
	fill('M-82 58C-86 -2 -40 -54 26 -56C94 -56 140 -6 138 54C100 74 -40 76 -82 58Z');
	// The plates, put back together in a hurry.
	line('M-74 42Q28 62 130 40', 3.4, light);
	line(
		'M-22 -34L-6 2L-28 46M28 -50L34 -36L58 -12L48 50M84 -36L70 0L58 -12M-6 2L34 -36M94 46L104 14L70 0',
		3,
		light
	);
	flower(22, 18, 19);
	dot(22, 18, 4, INK);
	dot(-42, 6, 4);
	dot(96, -10, 4);
	for (let index = 0; index < 12; index++)
		dot(-64 + index * 17, 56 + Math.sin((index / 11) * Math.PI) * 7, 2.4);
	wing(34, -32, -6, false);
	dot(34, -32, 5);
}

/** The donkey who had to carry the pot home, twice. */
function donkey(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod, joint } = tools,
		nod = Math.sin(sway * 1.1);
	rod(30, 30);
	legs(tools, sway, 1.2, 15, [
		[-46, 40, 'M-46 36L-54 76L-46 110L-58 112', 17, -54, 76],
		[-20, 44, 'M-20 40L-14 80L-14 111L-26 113', 15, -14, 80],
		[88, 38, 'M88 34L108 74L94 110L82 112', 18, 108, 74],
		[110, 30, 'M110 26L132 68L124 109L112 111', 15, 132, 68]
	]);
	joint(126, -10, nod * 9, () => {
		line('M124 -12Q152 0 148 44', 6);
		petal(148, 34, 42, 20, 92, INK);
	});
	fill(
		'M-74 8C-70 -26 -30 -34 24 -30C78 -38 128 -32 132 6C134 42 100 54 52 52C8 62 -38 60 -60 46C-72 36 -76 22 -74 8Z'
	);
	joint(-54, 8, nod * 4, () => {
		// A mane that stands up, down the back of the neck.
		for (let index = 0; index < 8; index++)
			petal(-78 + index * 9, -74 + index * 9, 26, 9, -44 + index * 3, INK);
		fill('M-76 32C-88 -10 -104 -40 -112 -62L-72 -82C-54 -54 -34 -30 -10 -24Z');
		joint(-84, -80, -nod * 6, () => {
			for (const [x, angle] of [
				[-78, -58],
				[-92, -92]
			]) {
				petal(x, -78, 84, 32, angle, INK);
				petal(x + Math.cos(angle * TURN) * 18, -78 + Math.sin(angle * TURN) * 18, 54, 9, angle);
			}
		});
		fill(
			'M-174 -22C-178 -36 -166 -48 -150 -58C-134 -76 -116 -92 -92 -92C-72 -90 -64 -74 -70 -60C-80 -44 -104 -40 -124 -26C-138 -12 -166 -8 -174 -22Z'
		);
		fill('M-122 -66Q-108 -80 -94 -66Q-108 -54 -122 -66Z', light);
		dot(-110, -66, 4, INK);
		dot(-164, -32, 3);
		line('M-166 -18Q-148 -18 -138 -30', 2.6, light);
		// The halter.
		line('M-146 -58Q-134 -44 -132 -24M-138 -46Q-104 -48 -78 -58', 3, light);
	});
	// The pot, and the little one it had.
	joint(36, -30, -nod * 2, () => {
		line('M-14 -90Q-10 -112 4 -118M88 -90Q84 -112 70 -118', 5);
		fill('M12 -138H60L56 -131C66 -118 60 -98 36 -98C12 -98 6 -118 16 -131Z');
		line('M20 -138Q36 -164 52 -138', 4);
		fill('M-26 -96H98L92 -84C104 -58 88 -30 36 -30C-16 -30 -32 -58 -20 -84Z');
		line('M-16 -86H88', 3, light);
		line('M18 -130H54', 2.4, light);
		for (let index = 0; index < 3; index++) petal(26 + index * 10, -120, 10, 4, 90);
		for (let index = 0; index < 7; index++) petal(-6 + index * 14, -66, 14, 5, 90);
		dot(-14, -92, 3);
		dot(86, -92, 3);
	});
	// A woven blanket under it, with a fringe.
	fill('M-10 -32H84L90 24H-16Z');
	line('M-12 -20H86M-15 14H89', 3, light);
	for (let index = 0; index < 5; index++) {
		const x = 0 + index * 18.5;
		fill(`M${x} -12L${x + 8} -2L${x} 8L${x - 8} -2Z`, light);
	}
	for (let index = 0; index < 10; index++) line(`M${-13 + index * 11} 24V34`, 3, light);
	flower(110, 2, 15);
	line('M-62 8Q-42 26 -50 46', 3, light);
	for (let index = 0; index < 4; index++) dot(-34 + index * 3, 4 + index * 12, 2.4);
}

/** One of the two hedgehogs who won a race by standing still, with a turnip from the field. */
function hedgehog(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, rod, joint } = tools,
		step = Math.sin(sway * 1.3);
	rod(30, 30);
	joint(46, 84, -step * 14, () => line('M46 78L50 106L24 112', 21));
	joint(-14, 84, step * 14, () => line('M-14 78L-16 106L-42 112', 21));
	// Three rows of spines, that settle a little after every step.
	for (const [row, reach, length] of [
		[0, 74, 62],
		[1, 60, 54],
		[2, 40, 46]
	])
		for (let index = 0; index < 17 - row * 2; index++) {
			const angle = -138 + index * (row ? 13.8 : 12.6) + row * 5;
			const along = angle * TURN;
			petal(
				26 + Math.cos(along) * reach,
				4 + Math.sin(along) * reach * 1.08,
				length,
				13,
				angle + Math.sin(sway * 2.6 - index * 0.5) * 3,
				INK
			);
		}
	fill(
		'M-40 -44C-10 -88 74 -84 104 -26C126 28 104 90 44 98C-14 102 -58 84 -62 40C-64 4 -56 -20 -40 -44Z'
	);
	for (const [row, reach] of [
		[0, 86],
		[1, 62],
		[2, 38]
	])
		for (let index = 0; index < 11 - row * 2; index++) {
			const angle = -104 + index * 15.5 + row * 11;
			const along = angle * TURN;
			petal(30 + Math.cos(along) * reach * 0.86, 4 + Math.sin(along) * reach, 20, 4.4, angle);
		}
	joint(-30, -30, Math.sin(sway * 1.1) * 3, () => {
		dot(-26, -72, 14, INK);
		fill(
			'M-160 -24C-160 -32 -150 -34 -140 -36C-120 -44 -104 -72 -66 -76C-26 -78 2 -52 -2 -22C-6 8 -44 18 -80 8C-108 0 -130 -10 -148 -14C-156 -14 -160 -18 -160 -24Z'
		);
		dot(-26, -72, 7);
		dot(-156, -26, 9, INK);
		fill('M-104 -42Q-90 -56 -76 -42Q-90 -32 -104 -42Z', light);
		dot(-92, -42, 4, INK);
		line('M-136 -19Q-112 -5 -90 -14', 2.8, light);
	});
	line('M-52 22Q-36 56 -44 82', 3, light);
	// The turnip, held by its leaves.
	joint(-36, 30, step * 5, () => {
		for (const angle of [-112, -90, -68]) petal(-112, 56, 38, 15, angle, INK);
		fill('M-142 68C-142 46 -82 46 -82 68C-82 88 -103 94 -110 116C-116 94 -142 88 -142 68Z');
		line('M-135 67Q-112 77 -89 67', 3, light);
		line('M-124 83H-105M-117 93H-106', 2.4, light);
		line('M-38 30L-72 54L-108 42', 15);
		dot(-72, 53, 3.4);
	});
}

/** The crane at her loom, with the thread still in her beak. */
function crane(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, rod, joint } = tools,
		drift = Math.sin(sway * 1.1);
	rod(30, 30);
	legs(tools, sway, 1, 13, [
		[22, 44, 'M22 40L40 78L26 111L4 113', 6, 40, 78],
		[40, 42, 'M40 38L62 76L50 110L28 112', 6, 62, 76]
	]);
	// The long feathers she can spare, for now.
	for (let index = 0; index < 7; index++)
		petal(66, -4, 112 - index * 5, 24, 4 + index * 11 + drift * 2, INK);
	fill(
		'M-56 -6C-44 -40 6 -58 54 -44C104 -32 134 0 150 34C104 40 74 58 28 54C-16 52 -58 34 -56 -6Z'
	);
	joint(-40, -6, drift * 3, () => {
		line('M-36 4C-82 -14 -30 -72 -58 -112C-64 -124 -74 -128 -82 -128', 17);
		fill('M-52 -28C-46 -6 -30 0 -10 4L-22 30C-48 26 -58 6 -60 -14Z');
		dot(-82, -130, 17, INK);
		fill('M-92 -142L-162 -120L-90 -118Z');
		// Her crown.
		fill('M-94 -142Q-82 -152 -69 -141Q-82 -136 -94 -142Z', light);
		dot(-88, -130, 3.6);
		line('M-104 -127L-140 -121', 2, light);
		line('M-52 -98C-44 -72 -70 -48 -60 -22', 3, light);
		// The cloth she's making, woven with holes.
		const swing = Math.sin(sway * 0.9) * 6;
		fill(
			`M-158 -124L-118 -120C-124 -84 ${-108 + swing} -56 ${-116 + swing} -18L${-122 + swing} 34L${-172 + swing} 30C${-160 + swing} -20 -172 -72 -158 -124Z`
		);
		for (let row = 0; row < 5; row++) {
			const [x, y] = [-141 + swing * (row / 5) - (row > 3 ? 4 : 0), -92 + row * 26];
			fill(`M${x} ${y - 9}L${x + 11} ${y}L${x} ${y + 9}L${x - 11} ${y}Z`, light);
		}
		for (let index = 0; index < 5; index++) line(`M${-168 + swing + index * 10.5} 33v13`, 2.6);
	});
	// The wing over her back, feather by feather.
	for (let index = 0; index < 6; index++)
		petal(-22 + index * 19, -28 + index * 5, 66, 6, 38 - index * 4);
	line('M-36 2Q20 34 100 26', 3, light);
	for (let index = 0; index < 7; index++)
		dot(-20 + index * 13, 31 + Math.sin(index * 0.5) * 13, 2.3);
}

/** The firebird, leaving with an apple. Every feather of the tail has its own lamp. */
function firebird(tools: Pen, sway: number, light: string) {
	const { fill, line, dot, petal, flower, rod, joint } = tools,
		beat = Math.sin(sway * 1.6);
	rod(30, 30);
	for (const [index, [angle, length]] of [
		[-58, 150],
		[-34, 178],
		[-11, 188],
		[12, 176],
		[34, 146]
	].entries()) {
		const late = angle + Math.sin(sway * 1.3 - index * 0.7) * 4;
		joint(34, 20, late, () => {
			line(`M34 20Q${34 + length * 0.5} ${2} ${34 + length * 0.8} 20`, 9);
			for (let barb = 0; barb < 5; barb++)
				for (const side of [-1, 1]) petal(56 + barb * length * 0.12, 16, 30, 8, side * 38, INK);
			petal(34 + length * 0.56, 20, length * 0.46, 50, 0, INK);
			petal(34 + length * 0.66, 20, length * 0.28, 25, 0);
			dot(34 + length * 0.79, 20, 6.5, INK);
			line(`M52 16Q${34 + length * 0.34} 8 ${34 + length * 0.54} 16`, 2.6, light);
		});
	}
	const wing = (far: boolean) =>
		joint(6, -12, (far ? 16 : -4) - beat * 13, () => {
			for (let index = 0; index < 7; index++) {
				const angle = -118 + index * 15;
				const long = 132 - index * 9;
				petal(6, -12, long, 25, angle, INK);
				if (far) continue;
				petal(
					6 + Math.cos(angle * TURN) * long * 0.44,
					-12 + Math.sin(angle * TURN) * long * 0.44,
					long * 0.44,
					5,
					angle
				);
			}
		});
	wing(true);
	legs(tools, sway, 1.2, 13, [
		[-8, 50, 'M-8 46L4 80L-8 110L-28 113', 8, 4, 80],
		[14, 50, 'M14 46L28 78L16 109L-4 112', 8, 28, 78]
	]);
	fill('M-64 -18C-50 -44 -6 -46 28 -22C58 0 66 26 44 44C14 64 -30 60 -50 36C-62 20 -68 2 -64 -18Z');
	joint(-46, -10, Math.sin(sway * 1.1) * 4, () => {
		for (const angle of [-122, -98, -74]) {
			petal(-78, -78, 50, 10, angle, INK);
			dot(-78 + Math.cos(angle * TURN) * 50, -78 + Math.sin(angle * TURN) * 50, 7, INK);
			dot(-78 + Math.cos(angle * TURN) * 50, -78 + Math.sin(angle * TURN) * 50, 3);
		}
		fill('M-66 12C-84 -10 -62 -34 -92 -56C-116 -74 -92 -102 -68 -92C-38 -82 -44 -44 -20 -28Z');
		fill('M-98 -86L-128 -68L-98 -58Z');
		fill('M-90 -74Q-79 -86 -68 -74Q-79 -65 -90 -74Z', light);
		dot(-80, -74, 3.4, INK);
		for (let index = 0; index < 4; index++) petal(-62 + index * 6, -46 + index * 13, 16, 5, 62);
		// The apple, by its stalk.
		line('M-122 -68Q-134 -62 -134 -50', 4);
		petal(-134, -54, 26, 12, -160, INK);
		fill(
			'M-134 -46C-112 -60 -98 -28 -118 -8Q-126 0 -134 -5Q-142 0 -150 -8C-170 -28 -156 -60 -134 -46Z'
		);
		line('M-154 -28Q-154 -14 -144 -10', 3, light);
	});
	flower(-4, 8, 24);
	dot(-4, 8, 4.5, INK);
	for (let index = 0; index < 8; index++)
		dot(-44 + index * 11, 32 + Math.sin((index / 7) * Math.PI) * 14, 2.4);
	wing(false);
}

const DRAW = {
	crow,
	monkey,
	boar,
	rhino,
	rabbit,
	kancil,
	anansi,
	tanuki,
	toad,
	tortoise,
	donkey,
	hedgehog,
	crane,
	firebird
};
/** Where the top of each puppet is, for the word it carries. */
export const TOP: Record<Figure, number> = {
	crow: 104,
	monkey: 130,
	boar: 100,
	rhino: 104,
	rabbit: 176,
	kancil: 138,
	anansi: 156,
	tanuki: 200,
	toad: 178,
	tortoise: 172,
	donkey: 180,
	hedgehog: 154,
	crane: 166,
	firebird: 162
};

export function puppet(
	context: Drawing,
	kind: Figure,
	{
		x,
		y,
		scale,
		sway = 0,
		tilt = 0,
		light,
		alpha = 1,
		rod = true
	}: Spot & { sway?: number; tilt?: number; light: string; alpha?: number; rod?: boolean }
) {
	context.save();
	context.translate(x, y);
	context.rotate(tilt);
	context.scale(scale, scale);
	context.globalAlpha = alpha;
	DRAW[kind](pen(context, light, rod), sway, light);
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

export type Listener = Figure | 'cat';
const BACKS: Record<Listener, string> = {
	crow: 'M-34 90C-40 52 -32 26 -18 14C-26 4 -28 -8 -22 -18L-50 -10L-24 -30C-14 -44 -6 -42 -4 -44L-8 -60L4 -47L14 -58L12 -42C26 -34 28 -10 18 12C34 26 42 54 36 90Z',
	monkey:
		'M-48 90C-50 30 -34 12 -22 4C-30 -4 -32 -14 -32 -20C-50 -18 -50 -44 -32 -42C-26 -66 26 -66 32 -42C50 -44 50 -18 32 -20C32 -14 30 -4 22 4C34 12 50 30 48 90Z',
	boar: 'M-70 90C-76 34 -54 2 -40 -4L-44 -36L-22 -16Q0 -22 22 -16L44 -36L40 -4C54 2 76 34 70 90Z',
	rhino:
		'M-96 90C-104 20 -72 -20 -50 -28L-56 -62L-30 -42Q-12 -46 -8 -48L0 -84L8 -48Q12 -46 30 -42L56 -62L50 -28C72 -20 104 20 96 90Z',
	rabbit:
		'M-58 90C-66 36 -44 8 -30 0C-40 -16 -36 -34 -26 -42C-46 -84 -40 -116 -30 -118C-16 -116 -8 -80 -8 -50H8C8 -80 16 -116 30 -118C40 -116 46 -84 26 -42C36 -34 40 -16 30 0C44 8 66 36 58 90Z',
	kancil:
		'M-36 90C-42 44 -26 20 -14 10L-16 -16C-24 -22 -24 -32 -20 -38C-44 -44 -50 -60 -46 -70C-30 -72 -16 -62 -12 -48H12C16 -62 30 -72 46 -70C50 -60 44 -44 20 -38C24 -32 24 -22 16 -16L14 10C26 20 42 44 36 90Z',
	anansi:
		'M-54 90C-62 50 -50 24 -30 14L-62 -16L-84 44L-90 42L-64 -34L-22 2C-34 -20 -20 -46 0 -46C20 -46 34 -20 22 2L64 -34L90 42L84 44L62 -16L30 14C50 24 62 50 54 90Z',
	tanuki:
		'M-74 90C-82 34 -58 6 -40 -2C-56 -12 -58 -34 -44 -46C-56 -64 -36 -78 -22 -62Q0 -68 22 -62C36 -78 56 -64 44 -46C58 -34 56 -12 40 -2C58 6 82 34 74 90Z',
	toad: 'M-86 90C-96 40 -74 6 -50 -4C-60 -18 -58 -42 -40 -46C-26 -48 -18 -40 -14 -32Q0 -36 14 -32C18 -40 26 -48 40 -46C58 -42 60 -18 50 -4C74 6 96 40 86 90Z',
	tortoise:
		'M-80 90C-92 36 -62 -8 -20 -18C-26 -36 -20 -58 0 -58C20 -58 26 -36 20 -18C62 -8 92 36 80 90Z',
	donkey:
		'M-62 90C-68 38 -46 10 -26 2C-34 -16 -32 -34 -24 -46C-52 -58 -86 -82 -88 -100C-66 -104 -30 -82 -14 -60L-6 -74L0 -62L6 -74L14 -60C30 -82 66 -104 88 -100C86 -82 52 -58 24 -46C32 -34 34 -16 26 2C46 10 68 38 62 90Z',
	hedgehog:
		'M-78 90L-90 62L-74 60L-88 30L-68 32L-76 0L-54 8L-56 -24L-34 -10L-30 -44L-12 -24L0 -56L12 -24L30 -44L34 -10L56 -24L54 8L76 0L68 32L88 30L74 60L90 62L78 90Z',
	crane:
		'M-54 90C-64 40 -46 6 -18 -6C-12 -36 -20 -66 -14 -92C-14 -108 -6 -114 0 -114C6 -114 14 -108 14 -92L34 -84L13 -80C8 -56 12 -30 18 -6C46 6 64 40 54 90Z',
	firebird:
		'M-52 90C-60 44 -44 14 -20 2C-30 -14 -28 -36 -14 -44L-32 -78L-10 -54L0 -92L10 -54L32 -78L14 -44C28 -36 30 -14 20 2C44 14 60 44 52 90Z',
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
