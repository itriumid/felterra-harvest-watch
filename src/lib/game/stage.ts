// Draws the night: the lit cloth, the terraces, the guests and their words, the chain's thread and
// whoever is listening. It only looks at the run; the rules never depend on it.
import {
	ECHO_RESTS,
	FAR,
	LIT,
	SACKS,
	links,
	promised,
	spent,
	target,
	type Charm,
	type Guest,
	type Happening,
	type Run
} from './rules.ts';
import { cat, puppet, granary, sack, listener, INK, TOP, type Figure } from './puppets.ts';
import { emblem } from './charms.ts';
import { seeded, type Finale, type Kind } from './nights.ts';

const CREAM = '#fff3dc';
const GOLD = '#ffc04d';
/** The typeface for words, and the one for the title and the scores. As in `app.css`. */
const WORDS = '"Atkinson Hyperlegible Next Variable"';
const CARVED = 'Skranji';
// The lamp's light through the night, from its middle out. The last is dawn.
const SKIES = [
	['#fff0c4', '#fcd88f', '#e99a4e', '#a44a35', '#5c2630'],
	['#ffeabc', '#fac77c', '#df7f45', '#963b35', '#4d1f2e'],
	['#ffe2b0', '#f3ab68', '#c95f45', '#7c2d3b', '#3a1930'],
	['#ffdba6', '#e6975f', '#a94c55', '#5d2848', '#29142f'],
	['#fffaf0', '#fdecd2', '#f6cfb4', '#d9a7a6', '#a88596']
];
const DAWN = SKIES.length - 1;
const SIZE: Record<Kind, number> = { crow: 0.98, monkey: 0.95, boar: 1.08, rhino: 1.32 };
/** Where each kind walks, as shares of the screen's height, one for each lane. */
const LANES: Record<Kind, number[]> = {
	crow: [0.25, 0.5, 0.37],
	monkey: [0.66, 0.58],
	boar: [0.79],
	rhino: [0.73]
};

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const mix = (first: string, second: string, share: number) => {
	const [a, b] = [rgb(first), rgb(second)];
	return `#${a
		.map((value, index) =>
			Math.round(value + (b[index] - value) * share)
				.toString(16)
				.padStart(2, '0')
		)
		.join('')}`;
};
const ease = (share: number) => 1 - (1 - Math.min(1, Math.max(0, share))) ** 4;

/** What a charm says when it does its work. The rest only flare up. */
const SAYS: Partial<Record<Charm, string>> = {
	scarecrow: 'Turned away',
	knot: 'The knot held',
	drum: 'Steady',
	cakes: 'A sack came back',
	echo: 'Echo'
};

/** Seconds the title's company takes to walk off, and the lamp to go down. */
const [WALK_OFF, DIMS] = [0.45, 0.38];
/** Seconds a sack takes to come back. */
const HOPS = 0.75;
/** The most listeners drawn. Even on a wide screen the rows are full long before, and newer ones sit in front. */
const SEATS = 240;
/** What's told while the swarm passes, and from which second. */
const FLIGHT: [number, string][] = [
	[0, 'A great flock is flying south.'],
	[2, 'The cats carry the rice away, to be safe.'],
	[5.2, 'They only pass over. Catch any words you can.']
];
/** How fast a cat goes, how fast with a sack, and how long after the first words they come. */
const [LIGHT, LADEN, COMING] = [480, 270, 1.3];

interface Place {
	x: number;
	y: number;
	level: number;
	scale: number;
	sway: number;
	tilt: number;
}
interface Point {
	x: number;
	y: number;
}
/** Something passing: a guest leaving, a mark floating up, a wave, or a thread between two guests. */
type Passing = { from: number; lasts: number } & (
	| { is: 'guest'; guest: Guest; place: Place; to?: Point; sack?: boolean; on?: boolean }
	| {
			is: 'mark';
			mark: string;
			x: number;
			y: number;
			scale?: number;
			gold?: boolean;
			earned?: boolean;
	  }
	| { is: 'wave'; x: number; y: number }
	| { is: 'thread'; x: number; y: number; to: Point }
	| { is: 'scarecrow' }
	| { is: 'tap'; x: number; y: number }
);
interface Box extends Point {
	width: number;
	height: number;
}
interface View {
	width: number;
	height: number;
	unit: number;
	tall: boolean;
	scale: number;
	top: number;
	bottom: number;
	span: number;
	size: number;
	door: number;
	legible: number;
}
/** Who was where just before something happened, and the chain they left. */
export interface Before {
	guests: Map<number, Guest>;
	chain: string[];
}
/** How a telling opens: the title's company walks off, the lamp goes down first, or it's dark already. */
interface Lamp {
	company?: boolean;
	dims?: boolean;
	dark?: boolean;
}
export type Stage = NonNullable<ReturnType<typeof makeStage>>;

export function makeStage(canvas: HTMLCanvasElement) {
	const context = canvas.getContext('2d', { alpha: false })!;
	const calm = matchMedia('(prefers-reduced-motion: reduce)');
	let view: View = {
		width: 0,
		height: 0,
		unit: 1,
		tall: false,
		scale: 1,
		top: 14,
		bottom: 0,
		span: 0,
		size: 1,
		door: 270,
		legible: 16
	};
	let backdrop: { picture: OffscreenCanvas; shade: number; light: string; rim: string } | null =
		null;
	let sky = 0;
	let clock = 0;
	let going: Passing[] = []; // guests on their way out of the play, and short-lived marks
	let seats: { kind: Kind | 'cat'; from: number }[] = [];
	/** When each last guest came in. */
	const arrived = new Map<number, number>();
	/** Who plays the last guest tonight. */
	let last: Finale = 'rhino';
	const figure = (kind: Kind): Figure => (kind === 'rhino' ? last : kind);
	let fallen: { words: string[]; from: number; after: number } | null = null; // after: how many didn't fall
	let held: { word: number; from: number } | null = null; // the last word the kite holds on to
	let caught: { word: number; from: number } | null = null; // the word the loose knot tied on
	let doubled: { word: number; from: number } | null = null; // a long word that counted twice
	let cakes = 0; // where the rice cakes stand
	let hop: { sack: number; from: number } | null = null; // a sack on its way back from the rice cakes
	/** When the cats came for the rice, and when they brought it back. */
	let haul: { from: number; home: number | null } | null = null;
	let spoken: Point | null = null; // where the last finished word was
	let lamp: ({ from: number } & Lamp) | null = null; // since it last went down or came up
	const gained = new Map<Charm, Point & { from: number }>(); // when each charm was taken, and from where on the page
	const flares = new Map<Charm, number>(); // when each charm last did something
	const pushed = new Map<number, { by: number; from: number }>(); // guests still sliding back from a push
	let missed: { letter: string; id: number | null; from: number } | null = null; // the last wrong letter, and the word it was meant for
	const lifts = new Map<number, number>(); // how far each word is nudged up, so words never cover each other

	function measure() {
		const { clientWidth, clientHeight } = canvas;
		// Mid-resize a page can have no size at all: keep the last one until it does.
		if (clientWidth < 2 || clientHeight < 2) return;
		const density = Math.min(2, devicePixelRatio || 1);
		const pixels = [clientWidth, clientHeight].map((side) => Math.round(side * density));
		// Setting a canvas's size empties it, even to the size it has, and that would show for a frame.
		if (view.width && canvas.width === pixels[0] && canvas.height === pixels[1]) return;
		const tall = clientWidth < clientHeight * 1.15;
		const unit = tall ? clientWidth / 780 : Math.min(clientWidth / 1500, clientHeight / 780);
		const [width, height] = [clientWidth / unit, clientHeight / unit];
		const crowd = tall ? 104 : 128;
		const [top, bottom] = [14, height - crowd];
		const span = bottom - top;
		view = {
			width,
			height,
			unit,
			tall,
			top,
			bottom,
			span,
			scale: unit * density,
			size: (tall ? 0.8 : 1) * Math.min(1, span / 600),
			door: tall ? 190 : 270,
			legible: 16 / unit // no word is ever smaller than 16 pixels
		};
		[canvas.width, canvas.height] = pixels;
		backdrop = null;
	}
	/** Paints the last picture once more. */
	let again = () => {};
	// A new size empties the canvas, and the next frame would come one too late to hide it.
	const observer = new ResizeObserver(() => {
		measure();
		if (!backdrop) again();
	});
	observer.observe(canvas);
	measure();

	/** The cloth and everything painted on it that doesn't move, kept until the light changes. */
	function paintBackdrop(shade: number) {
		const { width, top, bottom, span, scale } = view;
		const from = Math.min(DAWN - 1, Math.floor(shade));
		const colors = SKIES[from].map((color, index) =>
			mix(color, SKIES[from + 1][index], shade - from)
		);
		const picture = new OffscreenCanvas(canvas.width, canvas.height);
		const paint = picture.getContext('2d')!;
		paint.scale(scale, scale);
		paint.fillStyle = '#140b0b';
		paint.fillRect(0, 0, width, view.height);
		paint.save();
		paint.beginPath();
		paint.rect(0, top, width, span);
		paint.clip();
		const lamp = paint.createRadialGradient(
			width / 2,
			top + span * 0.24,
			0,
			width / 2,
			top + span * 0.24,
			Math.max(width * 0.6, span * 0.95)
		);
		[0, 0.24, 0.56, 0.86, 1].forEach((stop, index) => lamp.addColorStop(stop, colors[index]));
		paint.fillStyle = lamp;
		paint.fillRect(0, top, width, span);

		// Volcanoes: slopes that steepen to a broken top, with a band of cloud across each.
		const cone = (middle: number, peak: number, reach: number, color: string) => {
			const [x, y, base] = [width * middle, top + span * peak, top + span * 0.72];
			paint.fillStyle = color;
			paint.beginPath();
			paint.moveTo(x - reach, base);
			paint.bezierCurveTo(x - reach * 0.45, base - 10, x - reach * 0.16, y + 50, x - 26, y);
			paint.quadraticCurveTo(x - 8, y + 12, x + 4, y + 5);
			paint.quadraticCurveTo(x + 14, y - 4, x + 24, y + 2);
			paint.bezierCurveTo(x + reach * 0.18, y + 55, x + reach * 0.5, base - 12, x + reach, base);
			paint.fill();
		};
		const reach = Math.max(420, width * 0.36);
		cone(0.74, 0.3, reach, mix(colors[2], colors[3], 0.18) + '99');
		cone(0.36, 0.42, reach * 0.8, mix(colors[2], colors[3], 0.36) + '99');
		paint.strokeStyle = colors[1] + '77';
		paint.lineCap = 'round';
		for (const [x, y, length, thick] of [
			[0.62, 0.45, 0.2, 13],
			[0.7, 0.485, 0.14, 8],
			[0.28, 0.53, 0.15, 10],
			[0.37, 0.56, 0.1, 7]
		]) {
			paint.lineWidth = thick;
			paint.beginPath();
			paint.moveTo(width * x, top + span * y);
			paint.lineTo(width * (x + length), top + span * y);
			paint.stroke();
		}
		const random = seeded(39);
		[
			[0.61, 20, 0.12],
			[0.72, 17, 0.42],
			[0.84, 12, 0.74]
		].forEach(([share, wave, dark], layer) => {
			const color = mix(colors[3], mix(colors[4], INK, 0.35), dark);
			const edge = (x: number) =>
				top + span * share + Math.sin((x / width) * 7 + layer * 1.9) * wave * 0.7;
			paint.fillStyle = paint.strokeStyle = color;
			paint.beginPath();
			paint.moveTo(0, bottom);
			for (let x = 0; x <= width + 30; x += 30) paint.lineTo(x, edge(x));
			paint.lineTo(width, bottom);
			paint.fill();
			paint.lineWidth = 2.4;
			for (let x = 6; x < width; x += 24) {
				const [lean, tall] = [6 + random() * 6, 14 + random() * 11];
				paint.beginPath();
				paint.moveTo(x, edge(x) + 4);
				paint.quadraticCurveTo(x + 1, edge(x) - tall * 0.6, x + lean, edge(x) - tall);
				paint.stroke();
			}
		});
		// The weave of the cloth.
		paint.fillStyle = '#3a120a0b';
		for (let y = top; y < bottom; y += 4) paint.fillRect(0, y, width, 1.4);
		for (let x = 0; x < width; x += 4) paint.fillRect(x, top, 1.4, span);
		paint.restore();
		// Its red hem.
		paint.fillStyle = '#7c1f2a';
		paint.fillRect(0, top - 14, width, 14);
		paint.fillRect(0, bottom, width, 18);
		paint.fillStyle = '#e0a24d';
		for (let x = 4; x < width; x += 24)
			for (const [y, tall] of [
				[top - 2, 9],
				[bottom + 14, 10]
			]) {
				paint.beginPath();
				paint.moveTo(x, y);
				paint.lineTo(x + 8, y - tall);
				paint.lineTo(x + 16, y);
				paint.fill();
			}
		return {
			picture,
			shade,
			light: mix(colors[1], colors[0], 0.35),
			rim: mix('#d98a4a', colors[2], 0.3)
		};
	}

	/** A label's outline, its corners cut square like the carved menus. */
	function carve(x: number, y: number, width: number, height: number) {
		const cut = height * 0.13;
		const [right, low] = [x + width, y + height];
		context.beginPath();
		context.moveTo(x + cut, y);
		for (const [px, py] of [
			[right - cut, y],
			[right - cut, y + cut],
			[right, y + cut],
			[right, low - cut],
			[right - cut, low - cut],
			[right - cut, low],
			[x + cut, low],
			[x + cut, low - cut],
			[x, low - cut],
			[x, y + cut],
			[x + cut, y + cut]
		])
			context.lineTo(px, py);
		context.closePath();
	}

	/** The rice cakes send a sack over to its place. */
	function hopping(
		x: number,
		y: number,
		{ back, scale, light }: { back: number; scale: number; light: string }
	) {
		const from = placeFor(cakes);
		context.save();
		context.translate(
			from.x + (x - from.x) * back,
			from.y + (y - from.y) * back - Math.sin(back * Math.PI) * 190
		);
		context.rotate((back - 1) * 0.5);
		sack(context, { x: 0, y: 0, scale, light, full: true });
		context.restore();
	}

	/** The rice by the granary. While the swarm passes, the cats carry it off to the left and back again. */
	function rice(count: number, light: string) {
		const { tall, bottom } = view;
		const scale = tall ? 0.78 : 0.9;
		for (let index = 0; index < SACKS; index++) {
			const stands = tall ? 40 + index * 50 : 278 + index * 56;
			const y = bottom - 34;
			const back = hop?.sack === index ? (clock - hop.from) / HOPS : 1;
			const full = index < count && back >= 1;
			const put = (x: number, up = 0) => sack(context, { x, y: y - up, scale, light, full: true });
			if (!haul || !full) {
				sack(context, { x: stands, y, scale, light, full });
				if (back < 1) hopping(stands, y, { back, scale, light });
				continue;
			}
			const away = haul.home === null;
			if (calm.matches) {
				if (!away) put(stands);
				continue;
			}
			const time = clock - (haul.home ?? haul.from + COMING) - index * 0.14;
			// The way is shorter on a tall screen, so they take their time.
			const [empty, loaded] = tall ? [LIGHT / 2, LADEN / 2] : [LIGHT, LADEN];
			const reach = (stands + 70) / (away ? empty : loaded);
			const there = time >= reach;
			// Out with empty paws and back laden, or the other way around.
			const x = there
				? stands - (time - reach) * (away ? loaded : empty)
				: Math.max(0, time) * (away ? empty : loaded) - 70;
			const laden = away === there;
			if (away ? !there : there) put(stands);
			if (x < -100) continue;
			const step = Math.abs(Math.sin(clock * 9 + index)) * 5;
			if (laden) put(x + (there ? 24 : -24) * scale, 34 + step);
			context.save();
			context.translate(x, y - 24 * scale - step);
			if (!there) context.scale(-1, 1);
			cat(context, { x: 0, y: 0, scale, light, sway: clock * 9 + index });
			context.restore();
		}
	}

	/** The rest of the swarm, far off and without words: long skeins crossing the whole sky. */
	function skeins() {
		if (!haul || calm.matches) return;
		const time = clock - haul.from;
		const random = seeded(7);
		context.save();
		context.strokeStyle = INK;
		context.lineCap = context.lineJoin = 'round';
		for (let skein = 0; skein < 13; skein++) {
			const [start, high] = [skein * 0.85 + random(), 0.06 + random() * 0.42];
			const [speed, size] = [190 + random() * 130, 9 + random() * 9];
			for (let bird = 0; bird < 9; bird++) {
				const [row, side] = [Math.ceil(bird / 2), bird % 2 ? 1 : -1];
				const x = view.width + 60 - (time - start) * speed + row * size * 3.4;
				if (x < -60 || x > view.width + 60) continue;
				const y = view.top + view.span * high + side * row * size * 1.3;
				const flap = Math.sin(clock * 8 + bird * 1.3 + skein) * size * 0.6;
				context.globalAlpha = 0.2 + size / 50;
				context.lineWidth = size * 0.26;
				context.beginPath();
				context.moveTo(x - size, y - flap);
				context.quadraticCurveTo(x - size * 0.4, y - flap * 0.3, x, y);
				context.quadraticCurveTo(x + size * 0.4, y - flap * 0.3, x + size, y - flap);
				context.stroke();
			}
		}
		context.restore();
	}

	/** The tale's words for the swarm, clear of the birds and their words. */
	function flight() {
		if (!haul) return;
		const time = clock - (haul.home ?? haul.from);
		const [from, line] =
			haul.home === null
				? FLIGHT.findLast(([since]) => time >= since)!
				: time < 1.8
					? [0, 'And every sack comes home.']
					: [0, ''];
		if (!line) return;
		context.save();
		context.globalAlpha = Math.min(1, (time - from) / 0.3 + 0.01);
		context.textAlign = 'center';
		context.textBaseline = 'middle';
		context.font = `${view.tall ? 34 : 36}px ${CARVED}`;
		const width = context.measureText(line).width + 56;
		const y = view.top + view.span * (view.tall ? 0.63 : 0.7);
		context.fillStyle = INK;
		carve(view.width / 2 - width / 2, y - 32, width, 64);
		context.fill();
		context.fillStyle = CREAM;
		context.fillText(line, view.width / 2, y + 1);
		context.restore();
	}

	function placeOf(guest: Pick<Guest, 'id' | 'kind' | 'at' | 'lane'>): Place {
		const { width, door, top, span, size } = view;
		const push = pushed.get(guest.id);
		const share = (guest.at + (push ? push.by * (1 - ease((clock - push.from) / 0.7)) : 0)) / FAR;
		const still = calm.matches ? 0 : 1;
		const bob =
			guest.kind === 'crow'
				? Math.sin(clock * 2.6 + guest.id) * 7
				: -Math.abs(Math.sin(clock * 3.2 + guest.id)) * (guest.kind === 'monkey' ? 9 : 3);
		// Every word sends the last guest back to the edge, so they stand where all of them can be seen. They
		// walk in from outside first.
		let edge = width + 40;
		if (guest.kind === 'rhino') {
			const since = clock - (arrived.get(guest.id) ?? arrived.set(guest.id, clock).get(guest.id)!);
			const inside = calm.matches ? 1 : ease(since / 1.6);
			edge -= inside * (40 + SIZE.rhino * size * (view.tall ? 130 : 175));
		}
		return {
			x: door + share * (edge - door),
			y: top + span * LANES[guest.kind][guest.lane] + bob * still,
			level: top + span * LANES[guest.kind][guest.lane], // without the bobbing, so words hold still to be read
			scale: SIZE[guest.kind] * size,
			sway: (clock * 3 + guest.id * 1.7) * still,
			tilt: guest.kind === 'crow' ? Math.sin(clock * 1.4 + guest.id) * 0.06 * still : 0
		};
	}

	function plaque(guest: Guest, place: Place, boxes: Box[], run: Run, aimed: boolean) {
		const size = Math.max(view.tall ? 40 : 39, view.legible) * (guest.sentence ? 1.15 : 1);
		context.font = `600 ${size}px ${WORDS}`;
		const typed = aimed ? run.typed : '';
		const slip = missed?.id === guest.id ? clock - missed.from : 9;
		const ahead = guest.sentence
			? guest.sentence.slice(guest.said + 1, guest.said + (view.tall ? 2 : 4)).join(' ')
			: '';
		const wordWidth = context.measureText(guest.word).width;
		const aheadWidth = ahead ? context.measureText(` ${ahead}`).width : 0;
		const carries = links(run, guest);
		// What a link would pay, so the chain is worth looking for.
		const pays = carries ? `×${promised(run, guest)}` : '';
		const paysWidth = pays ? size * 0.3 + context.measureText(pays).width * 0.8 : 0;
		const [width, height] = [wordWidth + aheadWidth + paysWidth + 36, size * 1.5];
		const x = Math.min(view.width - width - 10, Math.max(10, place.x - width / 2));
		const wanted = Math.max(
			view.top + 6,
			place.level - TOP[figure(guest.kind)] * place.scale - height * 0.75
		);
		// Whoever is nearest keeps their place; anyone behind moves their word clear of it.
		let y = wanted;
		let down = false;
		for (let tries = 0; tries < 12; tries++) {
			const hit = boxes.find(
				(box) =>
					x < box.x + box.width + 8 &&
					box.x < x + width + 8 &&
					y < box.y + box.height + 5 &&
					box.y < y + height + 5
			);
			if (!hit) break;
			// Up first; once there's no room above, down from there.
			if (!down && hit.y - height - 6 < view.top + 6) down = true;
			y = down ? hit.y + hit.height + 6 : hit.y - height - 6;
		}
		boxes.push({ x, y, width, height });
		const lift = lifts.get(guest.id) ?? y - wanted;
		const eased = lift + (y - wanted - lift) * 0.25;
		lifts.set(guest.id, eased);
		y = wanted + eased;
		const shake = calm.matches ? 0 : Math.sin(slip * 60) * 9 * Math.max(0, 1 - slip / 0.3);
		const paint = () => {
			context.save();
			context.translate(shake, 0);
			context.font = `600 ${size}px ${WORDS}`;
			// Light, so it stands clear of the dark puppets. Gold is only ever the chain: here, a word
			// that would carry it on.
			context.fillStyle = carries ? GOLD : CREAM;
			carve(x, y, width, height);
			context.fill();
			const typedWidth = wordWidth - context.measureText(guest.word.slice(typed.length)).width;
			if (typed) {
				// The word being typed wears a ring, and what's typed of it is dark, up to a bar where the
				// next letter goes.
				context.strokeStyle = INK;
				context.lineWidth = 5;
				context.stroke();
				context.save();
				context.clip();
				context.fillStyle = INK;
				context.fillRect(x, y, 18 + typedWidth + 3, height);
				context.restore();
			}
			context.textAlign = 'left';
			context.textBaseline = 'middle';
			const line = y + height * 0.52;
			context.fillStyle = carries ? GOLD : CREAM;
			context.fillText(typed, x + 18, line);
			context.fillStyle = INK;
			context.fillText(guest.word.slice(typed.length), x + 18 + typedWidth, line);
			if (pays) {
				context.fillStyle = '#6b3a08';
				context.font = `650 ${size * 0.8}px ${WORDS}`;
				context.fillText(pays, x + 18 + wordWidth + aheadWidth + size * 0.3, line);
				context.font = `600 ${size}px ${WORDS}`;
			}
			if (ahead) {
				context.fillStyle = carries ? '#6b3a08' : '#8a5f45';
				context.fillText(` ${ahead}`, x + 18 + wordWidth, line);
			}
			if (typed && slip < 1.6) {
				// Which letter was wrong, and the way out when it's the wrong word.
				context.textAlign = 'center';
				context.font = `650 ${size * 0.72}px ${WORDS}`;
				const says =
					run.pace === 'keyboard'
						? `not ${missed!.letter}  ·  Backspace lets go`
						: `not ${missed!.letter}  ·  ⌫ lets go`;
				const half = context.measureText(says).width / 2;
				const middle = Math.min(view.width - half - 22, Math.max(half + 22, x + width / 2));
				const low = y + height + size * 0.7;
				context.fillStyle = INK;
				carve(middle - half - 14, low - size * 0.52, half * 2 + 28, size);
				context.fill();
				context.fillStyle = CREAM;
				context.fillText(says, middle, low);
			}
			context.restore();
		};
		return { x: x + 4, y: y + height / 2, paint };
	}

	/** The chain's last words, strung from the granary's roof. */
	function garland(
		words: string[],
		drop: number,
		alpha: number,
		{ toward, after = 0 }: { toward?: Point | null; after?: number } = {}
	): Point[] {
		if (!words.length) return [];
		const current = toward !== undefined;
		const slack = current && caught && !calm.matches ? slackness(clock - caught.from) : 0;
		const count = view.tall ? 4 : 6;
		const shown = words.slice(-count);
		const [startX, gap] = [view.tall ? 74 : 110, view.tall ? 128 : 138];
		const points = shown.map((word, index) => ({
			word,
			x: startX + (index + after) * gap,
			y:
				view.top +
				58 +
				Math.sin((index + after) * 1.3) * 7 +
				drop * (1 + index * 0.35) +
				slack * (index === shown.length - 1 ? 40 : index * 5)
		}));
		context.globalAlpha = alpha;
		const thread = new Path2D();
		points.forEach(({ x, y }, index) =>
			index ? thread.quadraticCurveTo(x - gap / 2, y + 20, x, y) : thread.moveTo(x, y)
		);
		if (toward) {
			const last = points[points.length - 1];
			thread.quadraticCurveTo(
				(last.x + toward.x) / 2,
				Math.max(last.y, toward.y) + 34,
				toward.x,
				toward.y
			);
		}
		context.lineCap = 'round';
		context.strokeStyle = '#1d100e';
		context.lineWidth = 9;
		context.stroke(thread);
		context.strokeStyle = GOLD;
		context.lineWidth = 5;
		context.stroke(thread);
		if (current) ties(points, words.length - shown.length);
		context.font = `600 ${Math.max(view.tall ? 25 : 22, view.legible * 0.75)}px ${WORDS}`;
		context.textAlign = 'center';
		context.textBaseline = 'alphabetic';
		points.forEach(({ word, x, y }, index) => {
			if (current && index === points.length - 1) {
				// The last word holds the letter the next one must start with, so that letter is lit up.
				context.font = `600 ${Math.max(view.tall ? 32 : 29, view.legible)}px ${WORDS}`;
				context.textAlign = 'left';
				const [head, tail] = [word.slice(0, -1), word.slice(-1)];
				const headWidth = context.measureText(head).width;
				const tailWidth = context.measureText(tail).width;
				const height = view.tall ? 50 : 46;
				const left = Math.max(8, x - (headWidth + tailWidth) / 2 - 16);
				context.fillStyle = INK;
				carve(left, y - height / 2, headWidth + tailWidth + 38, height);
				context.fill();
				context.fillStyle = GOLD;
				context.beginPath();
				context.roundRect(
					left + 16 + headWidth,
					y - height / 2 + 5,
					tailWidth + 16,
					height - 10,
					3
				);
				context.fill();
				context.textBaseline = 'middle';
				context.fillStyle = CREAM;
				context.fillText(head, left + 14, y + 2);
				context.fillStyle = INK;
				context.fillText(tail, left + 24 + headWidth, y + 2);
				return;
			}
			context.fillStyle = INK;
			context.beginPath();
			context.arc(x, y, 9, 0, 7);
			context.fill();
			context.fillStyle = GOLD;
			context.beginPath();
			context.arc(x, y, 5, 0, 7);
			context.fill();
			context.fillStyle = INK;
			context.fillText(word, x, y - 17);
		});
		context.globalAlpha = 1;
		return points;
	}

	/** The new word drops, and the loose knot pulls it back up. */
	const slackness = (since: number) => (since < 0.55 ? Math.sin((since / 0.55) * Math.PI) : 0);

	/** What the upgrades did to the thread: the loose knot in it, and the second link of a long word. */
	function ties(points: Point[], hidden: number) {
		const before = (word: number) => {
			const [first, second] = [points[word - hidden - 1], points[word - hidden]];
			if (!second) return null;
			// The first word has nothing before it, so there it hangs below.
			if (!first) return { x: second.x, y: second.y + 38 };
			return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 + 9 };
		};
		if (caught) {
			const share = (clock - caught.from) / 1.7;
			const place = before(caught.word);
			if (share < 1 && place) {
				context.globalAlpha = Math.min(1, (1 - share) * 4);
				const pull = calm.matches ? 1 : ease((share - 0.15) / 0.3);
				emblem(context, 'knot', { ...place, scale: 1 - pull * 0.45, light: CREAM });
				context.globalAlpha = 1;
			} else if (share >= 1) caught = null;
		}
		if (doubled) {
			const share = (clock - doubled.from) / 1.2;
			const place = before(doubled.word);
			if (share < 1 && place) {
				const pop = calm.matches ? 0 : Math.max(0, 1 - share * 5) * 6;
				for (const [color, radius] of [
					[INK, 9 + pop],
					[GOLD, 5 + pop]
				] as const) {
					context.fillStyle = color;
					context.globalAlpha = Math.min(1, (1 - share) * 4);
					context.beginPath();
					context.arc(place.x, place.y, radius, 0, 7);
					context.fill();
				}
				context.globalAlpha = 1;
			} else if (share >= 1) doubled = null;
		}
	}

	/** The kite comes over to hold the links it saved, and goes back to its place. */
	function kite(run: Run, points: Point[]) {
		if (!held) return;
		const share = (clock - held.from) / 1.9;
		if (share >= 1) return void (held = null);
		const hidden = run.chain.length - points.length;
		const end = points[held.word - hidden];
		if (!end) return;
		const near = calm.matches
			? 1
			: ease(share / 0.35) * (1 - Math.max(0, (share - 0.72) / 0.28) ** 2);
		const fade = Math.min(1, (1 - share) * 4);
		const from = placeFor(run.charms.indexOf('kite'));
		const rest = { x: end.x + (view.tall ? 70 : 90), y: end.y + 100 };
		const [x, y] = [from.x + (rest.x - from.x) * near, from.y + (rest.y - from.y) * near];
		context.globalAlpha = fade;
		// A ring around each knot it holds.
		context.strokeStyle = CREAM;
		context.lineWidth = 4;
		for (const point of points.slice(0, held.word - hidden + 1)) {
			context.beginPath();
			context.arc(point.x, point.y, 13, 0, 7);
			context.stroke();
		}
		context.strokeStyle = INK;
		context.lineWidth = 3;
		context.beginPath();
		context.moveTo(x, y);
		context.quadraticCurveTo((x + end.x) / 2, Math.max(y, end.y) + 24, end.x, end.y);
		context.stroke();
		emblem(context, 'kite', {
			x,
			y,
			scale: view.tall ? 0.9 : 1.1,
			light: CREAM,
			time: calm.matches ? 0 : clock * 2
		});
		context.globalAlpha = 1;
	}

	/** The scarecrow comes up out of the field at the door, and goes down again. */
	function scarecrow(from: number, light: string) {
		const since = clock - from;
		const up = calm.matches ? 1 : ease(since / 0.4) * (1 - Math.max(0, (since - 1.4) / 0.4) ** 2);
		const ground = view.bottom - 104;
		const scale = 1.75 * view.size;
		context.save();
		context.beginPath();
		context.rect(0, view.top, view.width, ground - view.top);
		context.clip();
		emblem(context, 'scarecrow', {
			x: view.door + 14,
			y: ground - 54 * scale + (1 - up) * 116 * scale,
			scale,
			light,
			time: calm.matches ? 0 : clock * 2
		});
		context.restore();
	}

	function seatFor(index: number) {
		const { width, tall } = view;
		const across = Math.max(6, Math.floor(width / (tall ? 88 : 92)));
		const row = Math.floor(index / across) % 3;
		// Seats fill from the middle out, each row between the heads of the one in front.
		const order = index % across;
		const seat = Math.floor(across / 2) + (order % 2 ? -1 : 1) * Math.ceil(order / 2);
		return {
			x: ((seat + (across % 2 ? 0.5 : 0) + (row % 2) * 0.5) / across) * width,
			y: view.height - (tall ? 40 : 48) + row * 17,
			row
		};
	}

	/** Where a charm stands once it's taken: beside the sacks, on a small round of lit cloth. */
	const placeFor = (index: number) => ({
		x: (view.tall ? 262 : 548) + index * (view.tall ? 88 : 100),
		y: view.bottom - (view.tall ? 50 : 54),
		radius: view.tall ? 38 : 42
	});

	function kit(run: Run, light: string) {
		run.charms.forEach((charm, index) => {
			const place = placeFor(index);
			const flare = Math.max(0, 1 - (clock - (flares.get(charm) ?? -9)) / 0.7);
			let { x, y, radius } = place;
			const flight = gained.get(charm);
			const share = flight ? ease((clock - flight.from) / 0.9) : 1;
			if (flight && share < 1) {
				const from = { x: flight.x / view.unit, y: flight.y / view.unit };
				x = from.x + (x - from.x) * share;
				y = from.y + (y - from.y) * share - Math.sin(share * Math.PI) * 60;
				radius *= 1 + (1 - share) * 1.2;
			}
			radius *= 1 + flare * 0.22;
			if (flare) {
				context.strokeStyle = CREAM;
				context.globalAlpha = flare;
				context.lineWidth = 6 * flare;
				context.beginPath();
				context.arc(x, y, radius + (1 - flare) * 46, 0, 7);
				context.stroke();
				context.globalAlpha = 1;
			}
			context.fillStyle = INK;
			context.beginPath();
			context.arc(x, y, radius + 4, 0, 7);
			context.fill();
			const bright = mix(light, '#fff8e6', 0.35 + flare * 0.5);
			/** The emblem on its cloth, from the bottom up to this share of it. */
			const cloth = (color: string, share = 1) => {
				context.save();
				context.beginPath();
				context.rect(x - radius, y + radius - radius * 2 * share, radius * 2, radius * 2 * share);
				context.clip();
				context.fillStyle = color;
				context.beginPath();
				context.arc(x, y, radius, 0, 7);
				context.fill();
				emblem(context, charm, {
					x,
					y,
					scale: (radius / 42) * 0.62,
					light: color,
					time: calm.matches ? 0 : clock
				});
				context.restore();
			};
			// One that's used up goes dark. One that rests lights up again from the bottom.
			if (!spent(run, charm) || flare) return cloth(bright);
			cloth(mix(bright, INK, 0.5));
			if (charm === 'echo') cloth(bright, 1 - run.rest / ECHO_RESTS);
		});
	}

	/** Who keeps the title screen company, or how far they've walked off. Small phones have room for fewer. */
	function company(light: string, away = 0) {
		const { width, top, span, tall } = view;
		if (canvas.clientHeight <= 420) return;
		const cast: [Kind, number, number, number][] = tall
			? [
					['crow', 0.8, 0.09, 1],
					['boar', 0.74, 0.86, 3]
				]
			: [
					['crow', 0.77, 0.24, 1],
					['monkey', 0.93, 0.62, 2],
					['boar', 0.83, 0.82, 3]
				];
		const room = tall && canvas.clientHeight <= 700 ? 1 : cast.length;
		cast.slice(0, room).forEach(([kind, x, y, id], index) => {
			// One after another, slowly at first.
			const gone = Math.max(0, Math.min(1, (away - index * 0.12) / 0.76)) ** 3;
			const place = placeOf({ kind, id, at: 0, lane: 0 });
			puppet(context, kind, {
				...place,
				x: width * x + gone * width * 0.5,
				y: top + span * y - (kind === 'crow' ? gone * 90 : 0),
				sway: place.sway + gone * 14,
				light
			});
		});
	}

	/** The lamp going down and coming up again. The words are drawn after it, so they're never in the dark. */
	function glow(since: number, { dims, dark }: Lamp) {
		if (!dims && !dark) return;
		const rises = dims ? since - DIMS : since;
		const lit =
			rises < 0 ? 1 - 0.94 * (since / DIMS) ** 2 : 0.06 + 0.94 * ease(rises / (dims ? 0.5 : 0.45));
		if (lit > 0.995) return;
		const { width, top, span } = view;
		const reach = 100 + lit * width * 0.8;
		const [x, y] = [width / 2, top + span * 0.24];
		const shadow = context.createRadialGradient(x, y, reach * 0.15, x, y, reach);
		const deep = (1 - lit) * 0.94;
		shadow.addColorStop(0, `rgb(20 11 11 / ${deep * 0.35})`);
		shadow.addColorStop(1, `rgb(20 11 11 / ${deep})`);
		context.fillStyle = shadow;
		context.fillRect(0, top, width, span);
	}

	/** The short texts that float up: what words earned, or everything else. */
	function marks(earned: boolean) {
		context.textAlign = 'center';
		for (const one of going) {
			if (one.is !== 'mark' || !!one.earned !== earned) continue;
			const share = (clock - one.from) / one.lasts;
			context.globalAlpha = 1 - share ** 2;
			// It lands a little too large, then settles.
			const pop = calm.matches ? 1 : 1 + 0.35 * Math.max(0, 1 - (clock - one.from) / 0.14);
			context.font = `${(view.tall ? 36 : 32) * (one.scale ?? 1) * pop}px ${CARVED}`;
			context.lineWidth = one.gold ? 9 : 7;
			context.lineJoin = 'round';
			context.strokeStyle = one.gold ? INK : CREAM;
			context.fillStyle = one.gold ? GOLD : INK;
			const half = context.measureText(one.mark).width / 2 + 12;
			const x = Math.min(view.width - half, Math.max(half, one.x));
			context.strokeText(one.mark, x, one.y - ease(share) * 60);
			context.fillText(one.mark, x, one.y - ease(share) * 60);
			context.globalAlpha = 1;
		}
	}

	/** What a word earned, larger the more it was. */
	const earned = (worth: number) => ({
		mark: `+${worth.toLocaleString('en-US')}`,
		scale: 1.15 + Math.min(1.25, worth / 800),
		earned: true
	});

	/** What just happened, turned into something to see. */
	function notice(run: Run, event: Happening, before: Before) {
		const guest = 'id' in event ? before.guests.get(event.id) : undefined;
		if (event.type === 'miss') {
			missed = { letter: event.letter, id: target(run)?.id ?? null, from: clock };
			// No word in sight starts with it.
			if (missed.id === null) {
				going = going.filter((one) => one.is !== 'mark' || !one.mark.startsWith('No word'));
				going.push({
					is: 'mark',
					mark: `No word starts with ${event.letter}`,
					scale: 0.8,
					x: view.width / 2,
					y: view.bottom - 90,
					from: clock,
					lasts: 1
				});
			}
		}
		if (event.type === 'swarm') haul = { from: clock, home: null };
		if (event.type === 'word' && guest) {
			const place = placeOf(guest);
			spoken = place;
			missed = null;
			going.push({
				is: 'mark',
				...earned(event.worth),
				gold: event.linked && event.links > 1,
				x: place.x,
				y: place.y - 40,
				from: clock,
				lasts: 1.2
			});
		}
		if (event.type === 'sat' && guest) {
			going.push({
				is: 'guest',
				guest,
				place: placeOf(guest),
				to: seatFor(seats.length),
				from: clock,
				lasts: 0.75
			});
			seats.push({ kind: guest.kind, from: clock + 0.6 });
		}
		if (event.type === 'stole' && guest)
			going.push({
				is: 'guest',
				guest,
				place: placeOf(guest),
				from: clock,
				lasts: 1.1,
				sack: true
			});
		if (event.type === 'passed' && guest)
			going.push({ is: 'guest', guest, place: placeOf(guest), from: clock, lasts: 1.9, on: true });
		if (event.type === 'turned' && guest)
			going.push({ is: 'guest', guest, place: placeOf(guest), from: clock, lasts: 1.1 });
		if (event.type === 'broke') {
			// The words the kite saved stay on the thread, the new one follows them, and the others fall.
			const seen = before.chain.slice(view.tall ? -4 : -6);
			const saved = event.kept ? run.chain.length - 1 : 0;
			const stay = Math.min(saved, seen.length - 1);
			fallen = { words: seen.slice(stay), from: clock, after: stay };
			held = saved ? { word: saved - 1, from: clock } : null;
			going.push({
				is: 'mark',
				mark: event.kept
					? `The kite kept ${event.kept} of ${event.links}`
					: `Chain of ${event.links} ended`,
				// Beside the kite, if it caught any, and not over the links it holds.
				x: saved
					? Math.min(
							view.width - 185,
							(view.tall ? 74 + 290 : 110 + 310) + (stay - 1) * (view.tall ? 128 : 138)
						)
					: view.tall
						? 210
						: 260,
				y: view.top + (saved ? 215 : 150),
				from: clock,
				lasts: 1.4
			});
		}
		if (event.type === 'lit') {
			flares.set(event.charm, clock);
			const { x, y } = placeFor(run.charms.indexOf(event.charm));
			const word = run.chain.length - 1;
			// Where it does its work, and so where it says it.
			let place = { x, y: y - 62 };
			if (event.charm === 'scarecrow') {
				going.push({ is: 'scarecrow', from: clock, lasts: 1.8 });
				place = { x: view.door + 14, y: view.bottom - 104 - 245 * view.size };
			}
			if (event.charm === 'knot') {
				caught = { word, from: clock };
				const count = Math.min(run.chain.length, view.tall ? 4 : 6);
				place = {
					x: (view.tall ? 74 : 110) + (count - 1.5) * (view.tall ? 128 : 138),
					y: view.top + 200
				};
			}
			if (event.charm === 'saga') doubled = { word, from: clock };
			if (event.charm === 'drum' && spoken)
				going.push({ is: 'tap', x: spoken.x, y: spoken.y, from: clock, lasts: 0.45 });
			if (event.charm === 'cakes') {
				// Unless the cats are only just bringing the rice home.
				const busy = haul && (haul.home === null || clock - haul.home < 4);
				if (!busy && !calm.matches) {
					hop = { sack: run.sacks - 1, from: clock };
					cakes = run.charms.indexOf('cakes');
				}
				place = { x: view.tall ? 160 : 390, y: view.bottom - 92 };
			}
			const says = SAYS[event.charm];
			if (says)
				going.push({
					is: 'mark',
					mark: says,
					scale: 0.8,
					...place,
					from: clock,
					lasts: 1.2
				});
			if (event.charm === 'gong') {
				going.push({ is: 'wave', x, y, from: clock, lasts: 0.9 });
				for (const one of run.guests) {
					const was = before.guests.get(one.id);
					if (was) pushed.set(one.id, { by: was.at - one.at, from: clock });
				}
			}
		}
		if (event.type === 'echo' && guest && spoken) {
			const place = placeOf(guest);
			going.push({
				is: 'mark',
				...earned(event.worth),
				gold: true,
				x: place.x,
				y: place.y - 40,
				from: clock,
				lasts: 1.2
			});
			going.push({
				is: 'thread',
				x: spoken.x,
				y: spoken.y,
				to: place,
				from: clock,
				lasts: 0.7
			});
		}
	}

	function draw(
		run: Run | null,
		elapsed: number,
		{ shade, seen = true }: { shade: number; seen?: boolean }
	) {
		if (!view.width) return;
		again = () => draw(run, 0, { shade, seen });
		if (run) last = run.night.tale.guest;
		clock += elapsed;
		sky += (shade - sky) * Math.min(1, elapsed * 0.8);
		if (Math.abs(shade - sky) < 0.01) sky = shade;
		const step = Math.round(sky * 24) / 24;
		if (!backdrop || backdrop.shade !== step) backdrop = paintBackdrop(step);
		const { light, rim } = backdrop;
		const { width, top, bottom, span, size, tall } = view;
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.drawImage(backdrop.picture, 0, 0);
		context.setTransform(view.scale, 0, 0, view.scale, 0, 0);

		context.save();
		context.beginPath();
		context.rect(0, top, width, span);
		context.clip();
		if (run?.charms.includes('lantern')) {
			// The lantern's reach, behind everything, so it's plain where guests slow down.
			const reach = (LIT / FAR) * (width + 40 - view.door);
			const glow = context.createRadialGradient(
				view.door,
				top + span * 0.6,
				0,
				view.door,
				top + span * 0.6,
				reach
			);
			['#fff3c98c', '#fff3c966', '#fff3c92e', '#fff3c900'].forEach((color, index) =>
				glow.addColorStop(index / 3, color)
			);
			context.fillStyle = glow;
			context.fillRect(0, top, view.door + reach, span);
		}
		const house = {
			x: tall ? 104 : 142,
			y: bottom - 150 * size - 14 - (tall ? 46 : 0),
			scale: size * (tall ? 0.95 : 1)
		};
		// The greedy granary gulps whenever it's paid.
		const gulp = calm.matches ? 0 : Math.max(0, 1 - (clock - (flares.get('greedy') ?? -9)) / 0.35);
		context.save();
		context.translate(house.x, bottom);
		context.scale(1 - Math.sin(gulp * Math.PI) * 0.03, 1 + Math.sin(gulp * Math.PI) * 0.045);
		context.translate(-house.x, -bottom);
		granary(context, { ...house, light });
		context.restore();
		if (run && run.swarm !== null) haul ??= { from: clock - 9, home: null };
		else if (haul && haul.home === null) haul.home = clock;
		if (run && seen) skeins();
		going = going.filter((one) => clock - one.from < one.lasts);
		for (const one of going) if (one.is === 'scarecrow') scarecrow(one.from, light);
		rice(run?.sacks ?? SACKS, light);

		if (run && seen) kit(run, light);
		// The title screen's company, who walk off when a telling begins.
		const since = lamp ? clock - lamp.from : 9;
		if (!run) company(light);
		else if (lamp?.company && since < WALK_OFF) company(light, since / WALK_OFF);
		if (lamp) glow(since, lamp);
		if (run && seen) {
			// The heavy guests are drawn first, so the small ones pass in front.
			const order: Record<Kind, number> = { rhino: 0, boar: 1, monkey: 2, crow: 3 };
			const guests = [...run.guests].sort(
				(first, second) => order[first.kind] - order[second.kind] || second.at - first.at
			);
			const places = new Map(guests.map((guest) => [guest.id, placeOf(guest)]));
			for (const guest of guests)
				puppet(context, figure(guest.kind), { ...places.get(guest.id)!, light });
			for (const one of going) {
				if (one.is !== 'guest') continue;
				const share = (clock - one.from) / one.lasts;
				const { place } = one;
				if (one.to)
					puppet(context, figure(one.guest.kind), {
						...place,
						light,
						x: place.x + (one.to.x - place.x) * ease(share) * 0.5,
						y: place.y + (bottom + 60 - place.y) * share ** 2,
						scale: place.scale * (1 - share * 0.35)
					});
				else if (one.on)
					// Straight on, over the granary's roof and away.
					puppet(context, figure(one.guest.kind), {
						...place,
						light,
						x: place.x - share * (view.door + 220),
						y:
							place.y -
							share ** 2 * 70 +
							(calm.matches ? 0 : Math.sin(clock * 2.6 + one.guest.id) * 7)
					});
				else {
					context.save();
					context.translate(place.x + share * 260, place.y);
					context.scale(-1, 1);
					puppet(context, figure(one.guest.kind), {
						...place,
						x: 0,
						y: 0,
						light,
						alpha: 1 - share ** 3
					});
					if (one.sack) sack(context, { x: -60, y: -30, scale: 0.8, light, full: true });
					context.restore();
				}
			}
			for (const one of going) {
				const share = (clock - one.from) / one.lasts;
				if (one.is === 'wave')
					for (const lag of [0, 0.16, 0.32]) {
						const spread = Math.max(0, share - lag) / (1 - lag);
						if (!spread) continue;
						context.globalAlpha = (1 - spread) * 0.8;
						context.strokeStyle = CREAM;
						context.lineWidth = 16 * (1 - spread) + 2;
						context.beginPath();
						context.arc(one.x, one.y, 40 + ease(spread) * width * 0.8, 0, 7);
						context.stroke();
					}
				if (one.is === 'tap') {
					// Two short beats to each side of the word that was kept whole.
					context.globalAlpha = 1 - share;
					context.strokeStyle = CREAM;
					context.lineCap = 'round';
					context.lineWidth = 6;
					context.beginPath();
					for (const side of [-1, 1])
						for (const tilt of [-14, 14]) {
							context.moveTo(one.x + side * (70 + share * 26), one.y + tilt);
							context.lineTo(one.x + side * (92 + share * 34), one.y + tilt * 1.7);
						}
					context.stroke();
				}
				if (one.is === 'thread') {
					context.globalAlpha = 1 - share ** 2;
					context.strokeStyle = CREAM;
					context.lineCap = 'round';
					context.lineWidth = 7;
					context.setLineDash([2, 16]);
					context.lineDashOffset = -share * 90;
					context.beginPath();
					context.moveTo(one.x, one.y);
					context.quadraticCurveTo(
						(one.x + one.to.x) / 2,
						Math.min(one.y, one.to.y) - 90,
						one.to.x,
						one.to.y
					);
					context.stroke();
					context.setLineDash([]);
				}
				context.globalAlpha = 1;
			}
			const boxes: Box[] = [];
			const aimed = target(run);
			let toward: Point | null = null;
			const near = [...run.guests].sort(
				(first, second) =>
					Number(second === aimed) - Number(first === aimed) || first.at - second.at
			);
			const plaques = near.map((guest) =>
				plaque(guest, places.get(guest.id)!, boxes, run, guest === aimed)
			);
			if (aimed && links(run, aimed)) toward = plaques[0];
			for (const id of lifts.keys()) if (!places.has(id)) lifts.delete(id);
			if (fallen) {
				const share = (clock - fallen.from) / 0.8;
				if (share < 1) garland(fallen.words, share ** 2 * 260, 1 - share, { after: fallen.after });
				else fallen = null;
			}
			kite(run, garland(run.chain, 0, 1, { toward }));
			// Whatever floats up goes behind the words still to be typed.
			marks(false);
			marks(true);
			// Farthest first, so the word being typed is always on top.
			for (const one of plaques.reverse()) one.paint();
			context.textAlign = 'center';
			flight();
		}
		context.restore();

		// Whoever is listening, back row first. Tompel's village always sends one cat.
		// Three rows are all there's room for. In a long night the newest take the oldest's seats.
		const first = Math.max(0, seats.length - SEATS);
		const drawn = seats
			.slice(first)
			.map((seat, index) => ({ ...seat, ...seatFor(first + index + 1) }));
		if (run && !first) drawn.unshift({ kind: 'cat', from: -9, ...seatFor(0) });
		for (const seat of drawn.sort((one, other) => one.row - other.row)) {
			const up = ease((clock - seat.from) / 0.7);
			if (clock < seat.from) continue;
			const nod = calm.matches ? 0 : Math.sin(clock * 1.1 + seat.x) * 1.5;
			listener(context, seat.kind === 'cat' ? 'cat' : figure(seat.kind), {
				x: seat.x,
				y: seat.y + (1 - up) * 90 + nod,
				scale: tall ? 0.72 : 0.84,
				rim
			});
		}
	}

	return {
		draw,
		notice,
		/** A charm was taken: it flies from this point on the canvas to its place. */
		gain(charm: Charm, x: number, y: number) {
			if (!calm.matches) gained.set(charm, { x, y, from: clock });
		},
		/** Lights the stage for what comes next. Nobody has to wait for it: guests only come in later. */
		light(how: Lamp) {
			if (!calm.matches) lamp = { ...how, from: clock };
		},
		/** Where a charm stands, in pixels of the page. */
		spotFor(index: number) {
			const { x, y, radius } = placeFor(index);
			return { x: x * view.unit, y: y * view.unit, radius: (radius + 4) * view.unit };
		},
		/** Seats these listeners at once, without their walk. */
		fill(kinds: Kind[], shade: number) {
			sky = shade;
			lamp = null;
			seats = kinds.map((kind) => ({ kind, from: clock - 9 }));
		},
		reset() {
			going = [];
			seats = [];
			fallen = held = caught = doubled = hop = spoken = missed = haul = lamp = null;
			for (const memory of [lifts, gained, flares, pushed, arrived]) memory.clear();
		},
		close: () => observer.disconnect(),
		DAWN
	};
}
