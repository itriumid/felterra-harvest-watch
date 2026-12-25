// What the village's places are made of: the library, the notice board, the open pavilion and the Elder in
// it. Cut in the same hand as the puppets, and drawn around their own foot.

import { stand, type Spot } from './cats.ts';
import { still } from './kept.ts';
import { INK, pen, type Drawing } from './puppets.ts';
import type { View } from './view.ts';

const { sin, cos, abs, min } = Math;
const TURN = Math.PI / 180;
/** The pavilion's floor is this high above the ground. */
export const FLOOR = 38;

/** The Elder: gray, in a batik headcloth with white brows. He's lost his voice, so his tail does the pointing. */
export function elder(context: Drawing, spot: Spot, time: number) {
	stand(context, spot, ({ fill, line, dot, petal, flower, joint, light }) => {
		// The tail goes up behind him and over, with the pointer in its curl.
		joint(-50, -14, sin(time * 0.9) * 2.4, () => {
			line('M-46 -12C-112 -16 -118 -128 -84 -178C-66 -206 -40 -226 -12 -226', 12);
			joint(-12, -226, sin(time * 1.6) * 3, () => {
				line('M-34 -222L150 -236', 4.6);
				line('M-20 -214Q-2 -214 -4 -232Q-10 -240 -20 -234', 8);
			});
		});
		fill('M-58 0C-72 -40 -56 -78 -30 -98C-16 -116 10 -124 26 -112C48 -96 46 -58 44 -30L46 0Z');
		line('M34 -76L42 -4l10 1M20 -70L24 -4l10 1', 13);
		// His cloth, with its pattern cut out.
		fill('M-64 0C-74 -34 -60 -62 -40 -76C-20 -62 -2 -34 2 0Z');
		line('M-42 -74C-20 -58 -4 -32 0 -2', 3, light);
		for (const [x, y, angle] of [
			[-52, -12, 40],
			[-36, -14, -40],
			[-20, -12, 40],
			[-54, -34, -40],
			[-36, -36, 40],
			[-46, -54, -30]
		])
			petal(x, y, 12, 3.6, angle);
		flower(18, -88, 13);
		dot(18, -88, 2.8, INK);
		joint(6, -112, sin(time * 1.3) * 1.6, () => {
			fill('M-18 -166L-26 -206L4 -186Z');
			fill('M22 -184L40 -216L50 -176Z');
			fill(
				'M-26 -130C-36 -162 -12 -186 14 -186C40 -186 56 -170 60 -152L75 -143C79 -137 73 -129 62 -127C54 -110 30 -104 8 -106C-10 -108 -22 -116 -26 -130Z'
			);
			// The headcloth, tied behind.
			fill('M-33 -152C-40 -188 -8 -204 20 -201C46 -198 60 -182 59 -166C30 -178 -4 -174 -33 -152Z');
			dot(-39, -152, 10, INK);
			fill('M-42 -150L-62 -134L-50 -132L-54 -116L-34 -142Z');
			line('M-31 -153C-2 -175 32 -178 58 -167', 3.2, light);
			for (const [x, y] of [
				[-16, -176],
				[2, -186],
				[21, -189],
				[39, -184]
			])
				flower(x, y, 6.6);
			line('M24 -160Q36 -169 49 -160', 6, '#fff3dc');
			line('M28 -147Q37 -140 46 -147', 3, light);
			line('M52 -122Q60 -118 68 -124', 2.4, light);
			line('M66 -132L98 -126M66 -136L100 -138M64 -128L92 -114', 2.2);
			fill('M22 -110L34 -78L48 -114Z');
		});
	});
}

/** A bamboo pole that bows over, with a lantern hanging from it. */
export function lantern(context: Drawing, spot: Spot, time: number) {
	stand(context, spot, ({ fill, line, petal, joint }) => {
		const glow = context.createRadialGradient(104, -298, 0, 104, -298, 230);
		const lit = 0.55 + sin(time * 7) * 0.02 + sin(time * 11.3) * 0.02;
		glow.addColorStop(0, `rgb(255 226 150 / ${lit})`);
		glow.addColorStop(0.4, `rgb(255 200 110 / ${lit * 0.36})`);
		glow.addColorStop(1, 'rgb(255 200 110 / 0)');
		context.fillStyle = glow;
		context.fillRect(-130, -530, 470, 470);
		line('M0 0C-6 -140 -4 -260 26 -340C44 -384 84 -392 104 -364', 9);
		line('M-10 -80H3M-10 -170H3M1 -262H14', 3, '#5a3626');
		for (const [x, y, angle] of [
			[30, -346, -150],
			[52, -374, -120],
			[78, -386, -70]
		])
			petal(x, y, 40, 9, angle, INK);
		joint(104, -364, sin(time * 1.1 + spot.x) * 5, () => {
			line('M104 -364V-338', 3);
			fill('M76 -336H132L124 -322H84Z');
			fill('M80 -322C70 -302 70 -284 82 -266H126C138 -284 138 -302 128 -322Z', '#ffe9b0');
			line('M80 -322C70 -302 70 -284 82 -266M128 -322C138 -302 138 -284 126 -266M104 -322V-266', 4);
			line('M94 -322C88 -302 88 -284 95 -266M114 -322C120 -302 120 -284 113 -266', 2.4);
			fill('M80 -266H128L122 -254H86Z');
			line('M94 -252V-236M104 -252V-236M114 -252V-236', 2.4);
		});
	});
}

/** The library, on its stilts. Through its windows are the ends of the bundles. */
export function library(context: Drawing, spot: Spot) {
	stand(context, spot, ({ fill, line, petal, light }) => {
		line('M-78 0V-44M-36 0V-44M36 0V-44M78 0V-44', 9);
		fill('M-98 -46H98V-36H-98Z');
		fill('M-84 -44V-116H84V-44Z');
		fill(
			'M-134 -106C-92 -126 -66 -156 -56 -186L-70 -210L-40 -194H40L70 -210L56 -186C66 -156 92 -126 134 -106C90 -114 -90 -114 -134 -106Z'
		);
		for (let index = -4; index <= 4; index++) petal(index * 16, -146, 13, 3.4, 90);
		for (let index = -5; index <= 5; index++) petal(index * 17, -124, 12, 3, 90);
		fill('M-23 -46V-86Q0 -120 23 -86V-46Z', light);
		for (let row = 0; row < 3; row++)
			line(`M-70 ${-90 + row * 14}H-38M38 ${-90 + row * 14}H70`, 4, light);
	});
}

/** The notice board, seen from afar. */
export function noticeBoard(context: Drawing, spot: Spot) {
	stand(context, spot, ({ fill, line, light }) => {
		line('M-44 0V-104M44 0V-104', 7);
		fill(
			'M-66 -92C-40 -100 -24 -112 -18 -124L-28 -138L0 -128L28 -138L18 -124C24 -112 40 -100 66 -92Z'
		);
		for (let row = 0; row < 5; row++)
			line(`M-34 ${-76 + row * 13}H34`, 8.5, row ? '#6b4334' : light);
	});
}

/** A sheaf of rice, tied at the waist. Held close to the lamp it sweeps the whole cloth. */
export function sheaf(context: Drawing, spot: Spot) {
	stand(context, spot, ({ fill, line, petal, light }) => {
		for (let index = 0; index < 27; index++) {
			const lean = (index - 13) / 13;
			const angle = (-90 + lean * 44) * TURN;
			const long = 300 - abs(lean) * 40 + (index % 3) * 22;
			const [x, y] = [cos(angle) * long, 40 + sin(angle) * long];
			const droop = lean >= 0 ? 1 : -1;
			line(`M${lean * 26} 40Q${x * 0.5} ${40 + sin(angle) * long * 0.62} ${x} ${y}`, 9);
			line(`M${x} ${y}q${droop * 26} -14 ${droop * 44} 34`, 6);
			for (let grain = 0; grain < 6; grain++)
				petal(
					x + droop * (6 + grain * 7),
					y - 6 + grain * grain * 1.3,
					27,
					9,
					droop > 0 ? 40 + grain * 9 : 140 - grain * 9,
					INK
				);
		}
		for (let index = 0; index < 15; index++) {
			const lean = (index - 7) / 7;
			line(`M${lean * 24} 40Q${lean * 40} 150 ${lean * 96} ${268 - abs(lean) * 16}`, 11);
		}
		fill('M-40 6Q0 -8 40 6L36 76Q0 88 -36 76Z');
		line('M-36 26Q0 14 36 26M-35 56Q0 68 35 56', 5, light);
	});
}

/** A banana trunk on the ground, for standing puppets in. */
export function trunk(context: Drawing, spot: Spot, length: number) {
	stand(context, spot, ({ fill, line, light }) => {
		fill(`M0 -26H${length}Q${length + 14} -13 ${length} 0H0Q-14 -13 0 -26Z`);
		line(`M8 -18H${length - 8}M20 -9H${length - 26}`, 2, light);
	});
}

type Hall = Pick<View, 'width' | 'top' | 'bottom' | 'span' | 'tall'>;
/** The open pavilion, as large as the stage. Its roof goes on above it, for when it's seen from afar. */
export const pavilion = {
	floor(context: Drawing, { width, bottom }: Hall, light: string) {
		const { fill, line, dot } = pen(context, light);
		const x = (share: number) => width * share;
		fill(
			`M${x(0.02)} ${bottom - 38}H${x(0.98)}V${bottom - 24}H${x(0.96)}V${bottom}H${x(0.04)}V${bottom - 24}H${x(0.02)}Z`
		);
		line(`M${x(0.05)} ${bottom - 12}H${x(0.95)}`, 2.6, light);
		for (let at = x(0.05); at < x(0.95); at += 26) dot(at, bottom - 31, 2.4);
	},
	/** The two in front, carved, or the two behind in this color. */
	pillars(context: Drawing, { width, top, bottom, span, tall }: Hall, light: string, far = '') {
		const { fill, line, petal, dot } = pen(context, light);
		const color = far || INK;
		const wide = far ? (tall ? 13 : 17) : tall ? 24 : 30;
		const from = far ? (tall ? 0.2 : 0.17) : 0.055;
		const [low, head, arm] = [bottom - FLOOR, top + span * 0.13, far ? 58 : 92];
		for (const side of [1, -1]) {
			const x = width * (side > 0 ? from : 1 - from);
			fill(`M${x - wide / 2} ${low}V${head}H${x + wide / 2}V${low}Z`, color);
			fill(
				`M${x - wide} ${low}L${x - wide * 0.72} ${low - 28}H${x + wide * 0.72}L${x + wide} ${low}Z`,
				color
			);
			fill(
				`M${x} ${head + arm * 1.05}C${x + side * 12} ${head + arm * 0.5} ${x + side * arm * 0.5} ${head + 22} ${x + side * arm} ${head + 10}V${head - 6}H${x}Z`,
				color
			);
			if (far) continue;
			for (let y = head + 130; y < bottom - 96; y += 54) {
				petal(x, y, 20, 5, -90);
				petal(x, y, 20, 5, 90);
				dot(x, y + 27, 2.2);
			}
			line(`M${x - wide * 0.6} ${bottom - 74}H${x + wide * 0.6}`, 3, light);
		}
	},
	roof(context: Drawing, { width, top, span }: Hall, light: string) {
		const { fill, line, dot } = pen(context, light);
		const high = min(span, width * 0.8);
		const x = (share: number) => width * share;
		const y = (share: number) => top - high * share;
		const low = (at: number) => top + span * (0.097 + 0.1 * (2 * (at / width - 0.5)) ** 4);
		const corner = top + span * 0.21;
		const middle = top + span * 0.08;
		fill(
			`M${x(-0.07)} ${corner}C${x(0.1)} ${y(0.06)} ${x(0.24)} ${y(0.2)} ${x(0.3)} ${y(0.3)}L${x(0.4)} ${y(0.78)}L${x(0.36)} ${y(0.92)}L${x(0.46)} ${y(0.84)}H${x(0.54)}L${x(0.64)} ${y(0.92)}L${x(0.6)} ${y(0.78)}L${x(0.7)} ${y(0.3)}C${x(0.76)} ${y(0.2)} ${x(0.9)} ${y(0.06)} ${x(1.07)} ${corner}L${width} ${low(width)}C${x(0.75)} ${middle} ${x(0.25)} ${middle} 0 ${low(0)}Z`
		);
		// The carved edge of the eaves.
		for (let at = x(0.02); at < x(0.985); at += 34) {
			const edge = low(at + 17) - 12;
			fill(
				`M${at} ${edge}H${at + 34}L${at + 26} ${edge + 20}L${at + 17} ${edge + 34}L${at + 8} ${edge + 20}Z`
			);
			dot(at + 17, edge + 12, 3.4);
		}
		line(`M${x(0.11)} ${top + span * 0.035}H${x(0.89)}`, 3, light);
	},
	lamp(context: Drawing, { width, top, span }: Hall, light: string, time: number) {
		const { fill, line, dot, petal, joint } = pen(context, light);
		const [x, y] = [width / 2, top + span * 0.24];
		joint(x, top, sin(time * 0.8) * 1.6, () => {
			line(`M${x - 26} ${y}L${x} ${top + span * 0.08}L${x + 26} ${y}`, 3);
			fill(
				`M${x - 40} ${y}H${x + 40}C${x + 34} ${y + 24} ${x + 14} ${y + 32} ${x} ${y + 32}C${x - 14} ${y + 32} ${x - 34} ${y + 24} ${x - 40} ${y}Z`
			);
			petal(x, y, 34 + sin(time * 9) * 3, 15, -90 + sin(time * 5) * 5, '#fff6d8');
			dot(x, y + 40, 4, INK);
		});
	}
};
/** The stage the small pavilion on the map was drawn for. */
const FAR_HALL: Hall = { width: 1500, top: 14, bottom: 652, span: 638, tall: false };
/** The whole of it, with the Elder inside, as it stands on the map. */
export function smallPavilion(context: CanvasRenderingContext2D, spot: Spot, time: number) {
	const { light } = spot;
	stand(context, spot, () => {
		context.translate(-FAR_HALL.width / 2, -FAR_HALL.bottom);
		still(context, `pavilion behind ${light}`, [0, 0, 1500, 654], (paint) => {
			pavilion.pillars(paint, FAR_HALL, light, '#3a3a2c');
			pavilion.floor(paint, FAR_HALL, light);
		});
		const inside = { x: 428, y: FAR_HALL.bottom - FLOOR, scale: 1.42, light };
		elder(context, inside, time);
		still(context, `pavilion ${light}`, [-112, -580, 1612, 654], (paint) => {
			pavilion.pillars(paint, FAR_HALL, light);
			pavilion.roof(paint, FAR_HALL, light);
		});
		pavilion.lamp(context, FAR_HALL, light, time);
	});
}
