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

const DRAW = { crow, monkey, boar, rhino, rabbit, kancil, anansi, tanuki };
/** Where the top of each puppet is, for the word it carries. */
export const TOP: Record<Figure, number> = {
	crow: 104,
	monkey: 130,
	boar: 100,
	rhino: 104,
	rabbit: 176,
	kancil: 138,
	anansi: 156,
	tanuki: 200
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
