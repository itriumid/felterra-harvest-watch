// Draws the night: the village and its places, and in a run the guests and their words, the chain's
// thread and whoever is listening. It only looks at the run; the rules never depend on it.
import {
	FAR,
	GONG,
	GREEDY,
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
import {
	bandEnd,
	FETCHED,
	hands,
	hire,
	players,
	sackAt,
	sacks,
	spotOf,
	store,
	threadFrom,
	under,
	wave,
	type Crew
} from './crew.ts';
import { emblem } from './charms.ts';
import { live } from './life.ts';
import { seeded, type Finale, type Kind } from './nights.ts';
import { INK, puppet, sack, TOP, type Figure } from './puppets.ts';
import { DAWN, lightOf, rimOf, skyAt } from './scenery.ts';
import { ROWS, seatAt, seatsAcross, sit } from './seats.ts';
import { shadow } from './shadows.ts';
import {
	arrived,
	between,
	cameraTo,
	land,
	LANDS,
	lastsFor,
	momentOf,
	turned,
	type Scene,
	type Trip,
	type Where
} from './trips.ts';
import { clamp, eased, lerp, placed, travels, viewOf, type View } from './view.ts';
import { hang, layoutOf, type Box as Sign, type Spot } from './village.ts';

const CREAM = '#fff3dc';
const GOLD = '#ffc04d';
/** The typeface for words, and the one for the title and the scores. As in `app.css`. */
const WORDS = '"Atkinson Hyperlegible Next Variable"';
const CARVED = 'Skranji';
const SIZE: Record<Kind, number> = { crow: 0.98, monkey: 0.95, boar: 1.08, rhino: 1.32 };
/** Where each kind walks, as shares of the screen's height, one for each lane. */
const LANES: Record<Kind, number[]> = {
	crow: [0.25, 0.5, 0.37],
	monkey: [0.66, 0.58],
	boar: [0.79],
	rhino: [0.73]
};
/** Where the lesson's guests are, as shares of the cloth. The Elder has the other side. */
const TAUGHT: Record<'wide' | 'tall', Partial<Record<Kind, [x: number, y: number]>>> = {
	wide: { crow: [0.6, 0.55], monkey: [0.79, 0.72] },
	tall: { crow: [0.62, 0.45], monkey: [0.74, 0.7] }
};

/** What a charm says when it does its work. The rest only flare up. */
const SAYS: Partial<Record<Charm, string>> = {
	scarecrow: 'Turned away',
	knot: 'The knot held',
	drum: 'Steady',
	cakes: 'A sack came back',
	echo: 'Echo'
};

/** Seconds a guest takes to come up to the cloth, and to leave it for a seat. */
const [COMES, LEAVES] = [0.75, 0.75];
/** What's told while the swarm passes, and from which second. */
const FLIGHT: [number, string][] = [
	[0, 'A great flock is flying south.'],
	[2, 'The cats carry the rice away, to be safe.'],
	[5.2, 'They only pass over. Catch any words you can.']
];
/** How long after the first words the cats come. */
const COMING = 1.3;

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
/** Something passing: a guest leaving, a mark floating up, or a thread between two guests. */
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
			/** It's a sentence, and stays until it can be read. */
			said?: boolean;
	  }
	| { is: 'thread'; x: number; y: number; to: Point }
	| { is: 'tap'; x: number; y: number }
);
interface Box extends Point {
	width: number;
	height: number;
}
/** The other storyteller in a match, as far as the stage shows them. */
export interface Other {
	name: string;
	here: boolean;
	score: number;
	listeners: number;
}
/** Whoever leans to the other storyteller is lit in their color. */
const THEIRS = { rim: '#c583bd', wood: '#5d2f5b', night: '#1c0c1e', post: '#e0a24d' };
/** Whoever has no name on the board. */
export const NOBODY = 'Your friend';
/** Points both start with when the crowd is divided, so the first word doesn't decide it. */
const EVEN = 2500;
/** Who sits down over there. Only how many is known. */
const STRANGERS: Kind[] = ['monkey', 'crow', 'boar', 'crow', 'monkey'];

/** Who was where just before something happened, and the chain they left. */
export interface Before {
	guests: Map<number, Guest>;
	chain: string[];
}
export type Stage = NonNullable<ReturnType<typeof makeStage>>;

export function makeStage(canvas: HTMLCanvasElement, { sized }: { sized: () => void }) {
	const context = canvas.getContext('2d', { alpha: false })!;
	const calm = matchMedia('(prefers-reduced-motion: reduce)');
	let view: View = viewOf(0, 0, 1);
	let clock = 0;
	let sky = 0;

	/** Where the stage is, and the way it's on. */
	let where: Where = 'map';
	let trip: Trip | null = null;
	const isNear = (place: Where) => [where, trip?.from, trip?.to].includes(place);
	/** The last picture of a trip that was left for a third place. It fades while the new one begins. */
	let left: { picture: OffscreenCanvas; at: number } | null = null;
	/** The place on the map that was chosen last, and the one that's pointed at. */
	let aim: Spot = 'play';
	let pointed: Spot | null = null;
	/** What the Elder offers between two scenes. */
	let offers: readonly Charm[] = [];
	let wanted: Charm | null = null;
	let taken: Charm | null = null;

	/** The run that was drawn last. On the way home it's still the one that's left behind. */
	let told: Run | null = null;
	/** The cats who work in it, and the number they come from. */
	let hired = { seed: 0, looks: hire(0) };
	/** The other storyteller, and the share of the crowd that's on this side. */
	let other: Other | null = null;
	let share = 0.5;
	let going: Passing[] = []; // guests on their way out of the play, and short-lived marks
	let seats: { kind: Kind; from: number }[] = [];
	/** When each guest came in. */
	const born = new Map<number, number>();
	const bornAt = (id: number) => born.get(id) ?? born.set(id, clock).get(id)!;
	/** Who plays the last guest tonight. */
	let last: Finale = 'rhino';
	const figure = (kind: Kind): Figure => (kind === 'rhino' ? last : kind);
	let fallen: { words: string[]; from: number; after: number } | null = null; // after: how many didn't fall
	let held: { word: number; from: number } | null = null; // the last word the kite holds on to
	let caught: { word: number; from: number } | null = null; // the word the loose knot tied on
	let doubled: { word: number; from: number } | null = null; // a long word that counted twice
	let fetched: { sack: number; from: number } | null = null; // a sack on its way back
	/** When the cats came for the rice, and when they brought it back. */
	let haul: { from: number; home: number | null } | null = null;
	let spoken: Point | null = null; // where the last finished word was
	const flares = new Map<Charm, number>(); // when each charm last did something
	const turns = new Map<Charm, number>(); // and how often it has
	let beat = { letters: 0, from: -9 }; // the last letter the drum was beaten for
	const pushed = new Map<number, { by: number; from: number }>(); // guests still sliding back from a push
	let missed: { letter: string; id: number | null; from: number } | null = null; // the last wrong letter, and the word it was meant for
	const lifts = new Map<number, number>(); // how far each word is nudged up, so words never cover each other

	/** Fits the drawing to the canvas. Says whether that emptied it. */
	function measure() {
		const { clientWidth, clientHeight } = canvas;
		// Mid-resize a page can have no size at all: keep the last one until it does.
		if (clientWidth < 2 || clientHeight < 2) return false;
		const density = Math.min(2, devicePixelRatio || 1);
		const pixels = [clientWidth, clientHeight].map((side) => Math.round(side * density));
		// Setting a canvas's size empties it, even to the size it has, and that would show for a frame.
		if (view.width && canvas.width === pixels[0] && canvas.height === pixels[1]) return false;
		view = viewOf(clientWidth, clientHeight, density);
		[canvas.width, canvas.height] = pixels;
		sized();
		return true;
	}
	/** Paints the last picture once more. */
	let again = () => {};
	// A new size empties the canvas, and the next frame would come one too late to hide it.
	const observer = new ResizeObserver(() => {
		if (measure()) again();
	});
	observer.observe(canvas);
	measure();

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
		const share = (guest.at + (push ? push.by * (1 - eased((clock - push.from) / 0.7)) : 0)) / FAR;
		const still = calm.matches ? 0 : 1;
		const since = clock - bornAt(guest.id);
		// Whoever is carried to the cloth holds still until they're there, and then walks at their own pace.
		const walked = Math.max(0, since - (guest.kind === 'rhino' ? 0 : COMES));
		const bob =
			guest.kind === 'crow'
				? Math.sin(clock * 2.6 + guest.id) * 7
				: -Math.abs(Math.sin(clock * 3.2 + guest.id)) * (guest.kind === 'monkey' ? 9 : 3);
		// Every word sends the last guest back to the edge, so they stand where all of them can be seen. They
		// walk in from outside first.
		let edge = width + 40;
		if (guest.kind === 'rhino') {
			const inside = calm.matches ? 1 : eased(since / 1.6);
			edge -= inside * (40 + SIZE.rhino * size * (view.tall ? 130 : 175));
		}
		// The lesson's guests have their own places in the pavilion, and the thread hangs lower there.
		const taught = where === 'learn' ? TAUGHT[view.tall ? 'tall' : 'wide'][guest.kind] : undefined;
		const level = top + span * (taught?.[1] ?? LANES[guest.kind][guest.lane]);
		return {
			x: taught ? width * taught[0] : door + share * (edge - door),
			y: level + bob * still,
			level, // without the bobbing, so words hold still to be read
			scale: SIZE[guest.kind] * size,
			sway: walked * (3 + (guest.id % 5) * 0.12) * still,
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
		const from =
			guest.sent && other
				? `from ${other.name === NOBODY ? NOBODY.toLowerCase() : other.name}`
				: '';
		const tag = from ? size * 0.92 : 0;
		// What a link would pay, so the chain is worth looking for.
		const pays = carries && !guest.sent ? `×${promised(run, guest)}` : '';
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
					y - tag < box.y + box.height + 5 &&
					box.y < y + height + 5
			);
			if (!hit) break;
			// Up first; once there's no room above, down from there.
			if (!down && hit.y - height - 6 - tag < view.top + 6) down = true;
			y = down ? hit.y + hit.height + 6 + tag : hit.y - height - 6;
		}
		boxes.push({ x, y: y - tag, width, height: height + tag });
		const lift = lifts.get(guest.id) ?? y - wanted;
		const eased = lift + (y - wanted - lift) * 0.25;
		lifts.set(guest.id, eased);
		y = wanted + eased;
		const shake = calm.matches ? 0 : Math.sin(slip * 60) * 9 * Math.max(0, 1 - slip / 0.3);
		const paint = () => {
			context.save();
			context.translate(shake, 0);
			// First, because the word's own outline is used again further down.
			if (from) sender(from, x + width, y, size);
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

	/** Who sent a guest, on a small sign that stands on their word. */
	function sender(from: string, right: number, low: number, size: number) {
		context.save();
		context.font = `650 ${Math.max(size * 0.68, view.legible)}px ${WORDS}`;
		const [width, height] = [context.measureText(from).width + 24, size * 0.96];
		context.fillStyle = THEIRS.wood;
		carve(right - width - 8, low - height + 2, width, height);
		context.fill();
		context.fillStyle = CREAM;
		context.textAlign = 'left';
		context.textBaseline = 'middle';
		context.fillText(from, right - width + 4, low - height / 2 + 3);
		context.restore();
	}

	/** How the chain's thread hangs: where it begins, how far apart its words are, and how many are in sight. */
	function thread() {
		const { tall, top, span, width } = view;
		const taught = where === 'learn';
		return {
			x: taught ? width * (tall ? 0.14 : 0.13) : threadFrom(view, told?.charms ?? []),
			y: top + (taught ? span * (tall ? 0.24 : 0.29) : 58),
			gap: tall ? 128 : 138,
			count: tall ? 4 : 6
		};
	}
	/** Where a word is on the thread, counted from its beginning. */
	function knotAt(index: number): Point {
		const { x, y, gap } = thread();
		return { x: x + index * gap, y: y + Math.sin(index * 1.3) * 7 };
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
		const { gap } = thread();
		const shown = words.slice(-thread().count);
		const points = shown.map((word, index) => {
			const { x, y } = knotAt(index + after);
			const pulled = slack * (index === shown.length - 1 ? 40 : index * 5);
			return { word, x, y: y + drop * (1 + index * 0.35) + pulled };
		});
		context.globalAlpha = alpha;
		const string = new Path2D();
		points.forEach(({ x, y }, index) =>
			index ? string.quadraticCurveTo(x - gap / 2, y + 20, x, y) : string.moveTo(x, y)
		);
		if (toward) {
			const last = points[points.length - 1];
			string.quadraticCurveTo(
				(last.x + toward.x) / 2,
				Math.max(last.y, toward.y) + 34,
				toward.x,
				toward.y
			);
		}
		context.lineCap = 'round';
		context.strokeStyle = '#1d100e';
		context.lineWidth = 9;
		context.stroke(string);
		context.strokeStyle = GOLD;
		context.lineWidth = 5;
		context.stroke(string);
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
				const pull = calm.matches ? 1 : eased((share - 0.15) / 0.3);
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

	/** The short texts that float up: what words earned, or everything else. */
	function marks(earned: boolean) {
		context.textAlign = 'center';
		for (const one of going) {
			if (one.is !== 'mark' || !!one.earned !== earned) continue;
			const share = (clock - one.from) / one.lasts;
			context.globalAlpha = 1 - share ** (one.said ? 9 : 2);
			// It lands a little too large, then settles.
			const pop = calm.matches ? 1 : 1 + 0.35 * Math.max(0, 1 - (clock - one.from) / 0.14);
			context.font = `${(view.tall ? 36 : 32) * (one.scale ?? 1) * pop}px ${CARVED}`;
			context.lineWidth = one.gold ? 9 : 7;
			context.lineJoin = 'round';
			context.strokeStyle = one.gold ? INK : CREAM;
			context.fillStyle = one.gold ? GOLD : INK;
			const half = context.measureText(one.mark).width / 2 + 12;
			const x = Math.min(view.width - half, Math.max(half, one.x));
			context.strokeText(one.mark, x, one.y - eased(share) * 60);
			context.fillText(one.mark, x, one.y - eased(share) * 60);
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
		if (event.type === 'send' || event.type === 'return' || event.type === 'announced') {
			const name = other?.name ?? NOBODY;
			const says = {
				send: `A guest goes to ${name === NOBODY ? NOBODY.toLowerCase() : name}`,
				return: 'You turned a guest back',
				announced: `${name} sends you a guest`
			}[event.type];
			const comes = event.type === 'announced';
			going = going.filter((one) => one.is !== 'mark' || one.mark !== says);
			going.push({
				is: 'mark',
				mark: says,
				scale: 0.85,
				said: true,
				gold: !comes,
				x: comes ? view.width - 200 : view.width / 2,
				y: view.bottom - (comes ? 40 : 100),
				from: clock,
				lasts: comes ? 2.4 : 1.6
			});
		}
		if (event.type === 'word' && guest) {
			const place = placeOf(guest);
			spoken = place;
			missed = null;
			if (event.worth)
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
				to: seatFor(seats.length + 1),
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
			const seen = before.chain.slice(-thread().count);
			const saved = event.kept ? run.chain.length - 1 : 0;
			// In a long chain the first words were out of sight, and come back as all the others fall.
			const hidden = before.chain.length - seen.length;
			const stay = Math.max(0, saved - hidden);
			const grip = Math.min(saved, thread().count - 1) - 1; // where the kite holds on
			fallen = { words: seen.slice(stay), from: clock, after: stay };
			held = saved ? { word: saved - 1, from: clock } : null;
			if (held) flares.set('kite', clock);
			going.push({
				is: 'mark',
				mark: event.kept
					? `The kite kept ${event.kept} of ${event.links}`
					: `Chain of ${event.links} ended`,
				// Beside the kite, if it caught any, and not over the links it holds.
				x: saved ? Math.min(view.width - 185, knotAt(grip).x + 300) : thread().x + 145,
				y: thread().y + (saved ? 157 : 92),
				from: clock,
				lasts: 1.4
			});
		}
		if (event.type === 'lit') {
			flares.set(event.charm, clock);
			turns.set(event.charm, (turns.get(event.charm) ?? 0) + 1);
			const word = run.chain.length - 1;
			// It says so where it does its work.
			const spot = spotOf(view, run.charms, event.charm);
			let place = { x: spot.x, y: Math.min(spot.y - spot.radius - 26, view.bottom - 26) };
			if (event.charm === 'knot') {
				caught = { word, from: clock };
				const { count, gap } = thread();
				place = {
					x: knotAt(Math.min(run.chain.length, count) - 1).x - gap / 2,
					y: thread().y + 142
				};
			}
			if (event.charm === 'saga') doubled = { word, from: clock };
			if (event.charm === 'drum' && spoken)
				going.push({ is: 'tap', x: spoken.x, y: spoken.y, from: clock, lasts: 0.45 });
			if (event.charm === 'cakes') {
				// Unless the cats are only just bringing the rice home.
				const busy = haul && (haul.home === null || clock - haul.home < 4);
				const sack = run.sacks - 1;
				if (!busy && !calm.matches) fetched = { sack, from: clock };
				place = { x: sackAt(view, sack), y: view.bottom - 92 };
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
			if (event.charm === 'gong')
				for (const one of run.guests) {
					const was = before.guests.get(one.id);
					if (was) pushed.set(one.id, { by: was.at - one.at, from: clock });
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

	/** Where someone who sat down is. The players have the left side of the strip. */
	const seatFor = (index: number) => seatAt(view, index, bandFrom());
	const bandFrom = () => {
		// In the pavilion the Elder's words are there instead.
		if (isNear('learn')) return view.tall ? 0 : view.width * 0.7;
		return told ? bandEnd(view, told.charms) : 0;
	};

	/** Everyone at work, and how they're doing. */
	function crewOf(run: Run | null, light: string): Crew {
		const seed = run?.night.seed ?? hired.seed;
		if (seed !== hired.seed) hired = { seed, looks: hire(seed) };
		if (run && run.correct !== beat.letters) beat = { letters: run.correct, from: clock };
		return {
			view,
			light,
			charms: run?.charms ?? [],
			looks: hired.looks,
			calm: calm.matches,
			time: calm.matches ? 0 : clock,
			since(charm) {
				if (calm.matches) return 99;
				return clock - (charm === 'drum' ? beat.from : (flares.get(charm) ?? -99));
			},
			wound(charm) {
				if (!run) return 0;
				if (charm === 'gong') return (run.links % GONG) / (GONG - 1);
				return Math.min(1, run.links / GREEDY);
			},
			spent: (charm) => !!run && spent(run, charm),
			turns: (charm) => (charm === 'drum' ? beat.letters : (turns.get(charm) ?? 0))
		};
	}

	/** What stands by the granary: the rice, and whoever looks after it. */
	function yard(run: Run | null, crew: Crew, seen: boolean) {
		under(context, crew);
		store(context, crew);
		if (run && run.swarm !== null) haul ??= { from: clock - 9, home: null };
		else if (haul && haul.home === null) haul.home = clock;
		if (run && seen) skeins();
		if (fetched && clock - fetched.from > FETCHED) fetched = null;
		sacks(context, crew, {
			count: run?.sacks ?? SACKS,
			back: fetched && { sack: fetched.sack, since: clock - fetched.from },
			haul: haul && {
				away: haul.home === null,
				since: clock - (haul.home ?? haul.from + COMING)
			}
		});
	}

	/** The run on its cloth. Without a run it's only the granary in its fields. */
	function play(scene: Scene, run: Run | null, seen: boolean) {
		const light = lightOf(scene.colors);
		const crew = crewOf(run, light);
		land(scene, scene.colors);
		yard(run, crew, seen);
		if (!run) return;
		const { x, y } = knotAt(0);
		if (held && clock - held.from > 1.9) held = null;
		const end = held && held.word - Math.max(0, run.chain.length - thread().count);
		const hold = end !== null && end >= 0 ? knotAt(end) : null;
		hands(context, crew, { thread: [x, y], hold: hold && [hold.x, hold.y] });
		wave(context, crew);
		if (!seen) return;
		people(run, light);
		if (hold) grips(end!);
	}
	/** A ring around each word the kite holds, except the last, which it holds itself. */
	function grips(end: number) {
		context.strokeStyle = CREAM;
		context.lineWidth = 4;
		for (let index = 0; index < end; index++) {
			const { x, y } = knotAt(index);
			context.beginPath();
			context.arc(x, y, 13, 0, 7);
			context.stroke();
		}
	}

	/** The guests, their words and the chain. */
	function people(run: Run, light: string) {
		// The heavy guests are drawn first, so the small ones pass in front.
		const order: Record<Kind, number> = { rhino: 0, boar: 1, monkey: 2, crow: 3 };
		const guests = [...run.guests].sort(
			(first, second) => order[first.kind] - order[second.kind] || second.at - first.at
		);
		const places = new Map(guests.map((guest) => [guest.id, placeOf(guest)]));
		for (const guest of guests) {
			const place = places.get(guest.id)!;
			const since = clock - bornAt(guest.id);
			// The last guest walks in. Everyone else comes up to the cloth from the lamp.
			if (guest.kind === 'rhino' || calm.matches || since > COMES)
				puppet(context, figure(guest.kind), { ...place, light });
			else
				shadow(context, figure(guest.kind), place, {
					off: 1 - eased(since / COMES),
					light,
					alpha: clamp(since / 0.16)
				});
		}
		for (const one of going) if (one.is === 'guest' && !one.to) leaving(one, light);
		settling(light);
		for (const one of going) passing(one);
		const boxes: Box[] = [];
		const aimed = target(run);
		const near = [...run.guests].sort(
			(first, second) => Number(second === aimed) - Number(first === aimed) || first.at - second.at
		);
		const plaques = near.map((guest) =>
			plaque(guest, places.get(guest.id)!, boxes, run, guest === aimed)
		);
		const toward = aimed && links(run, aimed) ? plaques[0] : null;
		for (const id of lifts.keys()) if (!places.has(id)) lifts.delete(id);
		if (fallen) {
			const share = (clock - fallen.from) / 0.8;
			if (share < 1) garland(fallen.words, share ** 2 * 260, 1 - share, { after: fallen.after });
			else fallen = null;
		}
		garland(run.chain, 0, 1, { toward });
		// Whatever floats up goes behind the words still to be typed.
		marks(false);
		marks(true);
		// Farthest first, so the word being typed is always on top.
		for (const one of plaques.reverse()) one.paint();
		context.textAlign = 'center';
		flight();
	}

	type Leaving = Extract<Passing, { is: 'guest' }>;
	/** A guest who goes away, with a sack or without, or one of the swarm who only passes over. */
	function leaving({ guest, place, from, lasts, sack: takes, on }: Leaving, light: string) {
		const share = (clock - from) / lasts;
		const who = figure(guest.kind);
		if (on)
			return puppet(context, who, {
				...place,
				light,
				x: place.x - share * (view.door + 220),
				y: place.y - share ** 2 * 70 + (calm.matches ? 0 : Math.sin(clock * 2.6 + guest.id) * 7)
			});
		context.save();
		context.translate(place.x + share * 260, place.y);
		context.scale(-1, 1);
		puppet(context, who, { ...place, x: 0, y: 0, light, alpha: 1 - share ** 3 });
		if (takes) sack(context, { x: -60, y: -30, scale: 0.8, light, full: true });
		context.restore();
	}
	/**
	 * Whoever sits down comes off the cloth toward us, over its hem, and settles in front of it. On the
	 * cloth they're drawn behind the words, so that nothing covers what's still to be typed.
	 */
	function settling(light: string) {
		for (const one of going) {
			if (one.is !== 'guest' || !one.to) continue;
			const { guest, place, to } = one;
			const share = (clock - one.from) / LEAVES;
			const who = figure(guest.kind);
			if (calm.matches) puppet(context, who, { ...place, light, alpha: 1 - share });
			if (calm.matches || share >= 0.8) continue;
			const way = travels(share / 0.78);
			const spot = {
				...place,
				x: lerp(place.x, to.x, way),
				y: lerp(place.y, to.y - 10, way) - Math.sin(way * Math.PI) * 70,
				scale: place.scale * lerp(1, 0.62, way)
			};
			shadow(context, who, spot, {
				off: Math.sin(clamp(share / 0.8) * Math.PI * 0.62) * 0.55,
				light,
				alpha: 1 - clamp((share - 0.62) / 0.18),
				rod: false
			});
		}
	}
	/** The drum's beats beside a word, and Echo's thread from one word to another. */
	function passing(one: Passing) {
		const share = (clock - one.from) / one.lasts;
		context.strokeStyle = CREAM;
		context.lineCap = 'round';
		if (one.is === 'tap') {
			// Two short beats to each side of the word that was kept whole.
			context.globalAlpha = 1 - share;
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

	/** Whoever is listening, back row first, and the players beside them. */
	function crowd(scene: Scene, run: Run) {
		const rim = rimOf(scene.colors);
		const from = bandFrom();
		// Three rows are all there's room for. In a long night the newest take the oldest's seats.
		const first = Math.max(
			0,
			seats.length + 1 + (other?.listeners ?? 0) - seatsAcross(view, from) * ROWS
		);
		const strangers = Array.from({ length: other?.listeners ?? 0 }, (_, index) => ({
			kind: STRANGERS[index % STRANGERS.length],
			from: -9
		}));
		const all = [...seats, ...strangers].map((seat, index) => ({
			...seat,
			index: index + 1,
			look: undefined
		}));
		const split = from + share * (view.width - from);
		if (other) {
			context.fillStyle = THEIRS.night;
			context.fillRect(split, view.bottom + 14, view.width - split, view.height);
		}
		// Tompel's village always sends one cat.
		const friend = { kind: 'cat' as const, from: -9, index: 0, look: hired.looks.friend };
		const drawn = [friend, ...all]
			.slice(first)
			.map((seat) => ({ ...seat, ...seatAt(view, seat.index, from) }));
		for (const seat of drawn.sort((one, other) => one.row - other.row)) {
			if (clock < seat.from) continue;
			const { kind, x, y, look } = seat;
			const up = calm.matches ? 1 : eased((clock - seat.from) / 0.7);
			const who = kind === 'cat' ? 'cat' : figure(kind);
			const light = other && x > split ? THEIRS.rim : rim;
			sit(context, view, who, { x, y, rim: light, up, look, clock: scene.clock });
		}
		if (other) sides(split, from);
		if (!isNear('learn')) players(context, crewOf(run, lightOf(scene.colors)), rim);
	}

	/** The post between the two halves of the crowd, and whose they are. */
	function sides(split: number, from: number) {
		if (!other) return;
		context.fillStyle = THEIRS.post;
		context.fillRect(split - 4, view.bottom, 8, view.height - view.bottom);
		const size = Math.max(view.tall ? 26 : 22, view.legible);
		context.font = `650 ${size}px ${WORDS}`;
		context.textAlign = 'center';
		context.textBaseline = 'middle';
		const sign = (text: string, left: number, right: number, wood: string) => {
			const width = Math.min(right - left - 12, context.measureText(text).width + 30);
			const x = (left + right) / 2;
			context.fillStyle = wood;
			carve(x - width / 2, view.height - size * 1.6 - 5, width, size * 1.6);
			context.fill();
			context.fillStyle = CREAM;
			context.fillText(text, x, view.height - size * 0.8 - 4, width - 16);
		};
		sign('You', from, split, INK);
		const name = other.name === NOBODY ? 'Friend' : other.name;
		sign(other.here ? name : `${name} is away`, split, view.width, THEIRS.wood);
	}

	function draw(
		run: Run | null,
		elapsed: number,
		{ shade, seen = true, rival = null }: { shade: number; seen?: boolean; rival?: Other | null }
	) {
		if (!view.width) return;
		again = () => draw(run, 0, { shade, seen, rival });
		clock += elapsed;
		sky += (shade - sky) * Math.min(1, elapsed * 0.8);
		if (Math.abs(shade - sky) < 0.01) sky = shade;
		other = rival;
		if (rival && run) {
			const leans = (run.score + EVEN) / (run.score + rival.score + 2 * EVEN);
			// Both always keep some, and their name has to fit.
			const wanted = Math.min(0.72, Math.max(0.28, leans));
			share += (wanted - share) * (calm.matches ? 1 : Math.min(1, elapsed * 1.5));
		} else share = 0.5;
		if (trip && clock - trip.at >= trip.lasts) trip = null;
		if (run) {
			told = run;
			last = run.night.tale.guest;
		} else if (told && where === 'map' && !trip) {
			told = null;
			clear();
		}
		going = going.filter((one) => clock - one.from < one.lasts);
		const time = calm.matches ? 0 : clock;
		// A lesson isn't on the little stage, so there it's as empty as before.
		const shown = isNear('learn') ? null : told;
		const crew = hired.looks;
		const scene: Scene = {
			context,
			view,
			clock: time,
			elapsed: calm.matches ? 0 : elapsed,
			// In small steps, so that the light can be kept between them.
			colors: skyAt(Math.round(sky * 24) / 24),
			play: () => play(scene, shown, seen && !!run),
			yard: () => yard(shown, crewOf(shown, lightOf(scene.colors)), false),
			crowd: () => told && crowd(scene, told),
			practice: () => run && people(run, lightOf(scene.colors)),
			gifts: { has: told?.charms ?? [], offers, wanted, taken, looks: crew },
			pointed,
			aim
		};
		if (scene.elapsed && (isNear('map') || isNear('evening'))) live(view, scene.elapsed, clock);
		const way = trip ? momentOf(trip, clock) : 1;
		context.setTransform(view.scale, 0, 0, view.scale, 0, 0);
		if (trip && !calm.matches) {
			// The notice board comes down hard enough to shake the ground.
			const lands = trip.to === 'board' && !trip.back;
			const since = lands ? clock - trip.at - trip.lasts * LANDS : -1;
			const shake = since < 0 ? 0 : Math.max(0, 1 - since / 0.22);
			if (shake) {
				context.fillStyle = '#140b0b';
				context.fillRect(0, 0, view.width, view.height);
				context.translate(0, Math.sin(shake * 14) * shake * 5);
			}
			between(scene, trip.from, trip.to, way);
		} else arrived(scene, where);
		if (run && seen && !calm.matches) {
			context.save();
			context.beginPath();
			context.rect(0, view.bottom, view.width, view.height - view.bottom);
			context.clip();
			settling(lightOf(scene.colors));
			context.restore();
		}
		if (calm.matches && way < 1) {
			context.fillStyle = `rgb(20 11 11 / ${(1 - way) * 0.7})`;
			context.fillRect(0, 0, view.width, view.height);
		}
		if (left) {
			const fades = 1 - (clock - left.at) / 0.18;
			if (fades > 0) {
				context.globalAlpha = fades;
				context.drawImage(left.picture, 0, 0, view.width, view.height);
				context.globalAlpha = 1;
			} else left = null;
		}
	}

	/** Forgets everything that belonged to a run. */
	function clear() {
		going = [];
		seats = [];
		fallen = held = caught = doubled = fetched = spoken = missed = haul = null;
		beat = { letters: 0, from: -9 };
		for (const memory of [lifts, flares, turns, pushed, born]) memory.clear();
	}

	return {
		draw,
		notice,
		/** Sets off for another place, and says how many seconds that takes. Nobody has to wait for it. */
		go(to: Where, spot?: Spot) {
			// The camera of a show doesn't aim at a name on the map.
			const sameWay = !spot || spot === aim || to === 'play';
			if (spot) aim = spot;
			if (to === where) return 0;
			if (where === 'map') told = null;
			const lasts = lastsFor(where, to, calm.matches);
			pointed = wanted = taken = null;
			if (trip && !calm.matches) {
				if (sameWay && isNear(to)) {
					// Back to where it came from: the same way, from right here.
					trip = turned(trip, clock, lasts);
					where = to;
					return Math.max(0, trip.at + lasts - clock);
				}
				left = { picture: new OffscreenCanvas(canvas.width, canvas.height), at: clock };
				left.picture.getContext('2d')!.drawImage(canvas, 0, 0);
			}
			trip = { from: where, to, at: clock, lasts, back: false };
			where = to;
			return lasts;
		},
		/** Lights up a place on the map. */
		point(spot: Spot | null) {
			pointed = spot;
		},
		/** What the Elder offers, and which of it is pointed at or chosen. */
		offer(charms: readonly Charm[]) {
			offers = charms;
		},
		want(charm: Charm | null) {
			wanted = charm;
		},
		take(charm: Charm | null) {
			taken = charm;
		},
		/** Where the names of the map's places hang, in pixels of the page. */
		signs(): Record<Spot, Point> {
			const { spots } = layoutOf(view);
			const names = Object.keys(spots) as Spot[];
			return Object.fromEntries(
				names.map((spot) => {
					const [x, y] = placed(view, spots[spot]);
					const low = y + (spot === 'play' ? 15 : 9) * view.size;
					return [spot, { x: x * view.unit, y: low * view.unit }];
				})
			) as Record<Spot, Point>;
		},
		/** The place the camera goes for, in pixels of the page, and how far that moves to the side. */
		ahead() {
			const { from, to } = cameraTo({ view, aim }, 'board', 1);
			const [x, y, by] = [from[0], from[1], to[0] - from[0]].map((value) => value * view.unit);
			return { x, y, by };
		},
		/** Tells the map how much room each name takes, so the paths go around it. */
		hang(boxes: Partial<Record<Spot, Sign>>) {
			const units = Object.entries(boxes).map(([spot, box]) => [
				spot,
				Object.fromEntries(Object.entries(box).map(([side, at]) => [side, at / view.unit]))
			]);
			hang(Object.fromEntries(units));
		},
		/** Where a charm does its work, in pixels of the page. */
		spotFor(index: number) {
			const charm = told?.charms[index];
			if (!charm) return { x: 0, y: 0, radius: 0 };
			const { x, y, radius } = spotOf(view, told!.charms, charm);
			return { x: x * view.unit, y: y * view.unit, radius: radius * view.unit };
		},
		/** Seats these listeners at once, without their walk. */
		fill(kinds: Kind[], shade: number) {
			sky = shade;
			seats = kinds.map((kind) => ({ kind, from: clock - 9 }));
		},
		reset() {
			told = null;
			clear();
		},
		close: () => observer.disconnect(),
		DAWN
	};
}
