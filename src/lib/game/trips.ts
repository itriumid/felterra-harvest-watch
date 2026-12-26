// The places of the village and the ways between them. The map is home: the camera comes down from the
// hill to the notice board or the pavilion, or the little stage in the middle grows into the real one.

import { deal, type Look } from './cats.ts';
import { sample } from './crew.ts';
import { audience, clouds, flying, passersby } from './life.ts';
import { elder, FLOOR, lantern, pavilion, sheaf, trunk } from './places.ts';
import { INK, puppet, type Figure, type Listener } from './puppets.ts';
import type { Charm } from './rules.ts';
import {
	behindHills,
	blend,
	EYE,
	fields,
	hem,
	lightOf,
	LIGHTS,
	mix,
	painted,
	rice,
	rimOf,
	volcanoes
} from './scenery.ts';
import { seatAt, sit } from './seats.ts';
import { clamp, eased, lerp, placed, travels, type Point, type View } from './view.ts';
import {
	buildings,
	hung,
	lay,
	layoutOf,
	river,
	STILL,
	theater,
	through,
	type Camera,
	type Spot,
	type Standing
} from './village.ts';

const { abs, max, min, sin } = Math;
const CREAM = '#fff3dc';
const GOLD = '#ffc04d';

/** Where the stage is: on the hill by day or in the evening, at the show, or in one of the places. */
export type Where = 'map' | 'evening' | 'play' | 'board' | 'learn';
const isMap = (where: Where) => where === 'map' || where === 'evening';

/** Seconds each way takes, and how much quicker the way home is. */
const LASTS: Record<Where, number> = {
	map: 0.62,
	evening: 0.66,
	play: 0.74,
	board: 0.62,
	learn: 0.62
};
const HOME = 0.78;
/** How far along the way the notice board comes down. */
export const LANDS = 0.6;
export function lastsFor(from: Where, to: Where, calm: boolean) {
	if (from === to) return 0;
	if (calm) return 0.15;
	return to === 'map' ? LASTS[from] * HOME : LASTS[to];
}

/** The way the stage is on. */
export interface Trip {
	from: Where;
	to: Where;
	/** When it began, and how many seconds it takes. */
	at: number;
	lasts: number;
	/** It turned around, and is drawn from its end to its beginning. */
	back: boolean;
}
/** Which moment of it to draw, from 0 to 1. */
export function momentOf({ at, lasts, back }: Trip, clock: number) {
	const share = clamp((clock - at) / lasts);
	return back ? 1 - share : share;
}
/** The same way back from wherever it is, as if it had been on its way there for a while. */
export function turned(trip: Trip, clock: number, lasts: number): Trip {
	const share = clamp((clock - trip.at) / trip.lasts);
	return { ...trip, at: clock - (1 - share) * lasts, lasts, back: !trip.back };
}

/** What the village has so far, and what the Elder offers. */
export interface Gifts {
	has: readonly Charm[];
	offers: readonly Charm[];
	/** The one that's pointed at, and the one that was chosen. */
	wanted: Charm | null;
	taken: Charm | null;
	looks: Record<Charm, Look>;
}
/** Everything a moment on the stage is made of. */
export interface Scene {
	context: CanvasRenderingContext2D;
	view: View;
	/** Seconds. It stands at 0 for anyone who'd rather have nothing move. */
	clock: number;
	elapsed: number;
	/** The run's own light, which changes through the night. */
	colors: string[];
	/** Draws the run on its cloth, whoever watches it, and what stands by the granary. */
	play: () => void;
	crowd: () => void;
	yard: () => void;
	/** Draws the lesson's guests and their words. */
	practice: () => void;
	gifts: Gifts;
	/** The place that's pointed at on the map, and the one that was chosen last. */
	pointed: Spot | null;
	aim: Spot;
}

const colorsOf = (scene: Scene, where: Where) => (where === 'play' ? scene.colors : LIGHTS[where]);
const shineOf = (colors: string[]) => (colors === LIGHTS.evening ? '#ffdf9c' : lightOf(colors));

/** Draws only where the cloth is. */
function onCloth({ context, view }: Scene, draw: () => void) {
	context.save();
	context.beginPath();
	context.rect(0, 0, view.width, view.bottom);
	context.clip();
	draw();
	context.restore();
}

/** The land at eye level, from the lamp to the rice in front. */
export function land({ context, view, clock }: Scene, colors: string[]) {
	const level = view.top + view.span * EYE;
	// The rice covers what's below, and is too dark for the threads to show.
	const low = level + 16;
	painted(context, view, colors, {
		name: 'land',
		low,
		paint(on) {
			volcanoes(on, view, colors);
			fields(on, view, colors);
		}
	});
	behindHills(context, view, { level: 0, size: 1 }, () =>
		clouds(context, view, { clock, level, near: false })
	);
	clouds(context, view, { clock, level, near: true });
	rice(context, view, colors, { clock });
}

// ---- What stands in each place.

/** One cut-out on its rods. It knows which side it comes from, and how long it waits. */
interface Piece {
	from: [across: number, down: number];
	wait?: number;
	/** In front of the cloth. */
	seated?: boolean;
	draw: (light: string) => void;
}
/** Who reads the board. They're never the same cats. */
const readers = (
	['cat', 'monkey', 'boar', 'crow', 'kancil', 'cat', 'rabbit', 'tanuki'] as Listener[]
).reduce<{ kind: Listener; look?: Look }[]>((all, kind) => {
	const looks = all.flatMap(({ look }) => look ?? []);
	return [...all, kind === 'cat' ? { kind, look: deal(looks) } : { kind }];
}, []);

function piecesOf(scene: Scene, where: Where): Piece[] {
	const { context, view, clock } = scene;
	const { width, bottom, size, tall, unit } = view;
	if (where === 'play')
		return [
			{ from: [-0.4, 0], draw: scene.yard },
			{ from: [0, 0.3], seated: true, draw: scene.crowd }
		];
	if (where === 'board') {
		// Only where there's room beside the board.
		const poles = width * unit > 1080 ? [0.1, 0.9] : [];
		return [
			...poles.map((x, index) => ({
				from: [index ? 0.25 : -0.25, 0.9] as [number, number],
				wait: 0.1 + index * 0.06,
				draw(light: string) {
					const spot = { x: width * x, y: bottom + 6, scale: size * 1.22, light };
					lantern(context, { ...spot, flip: !!index }, clock);
				}
			})),
			{
				from: [0, 0.3],
				wait: 0.24,
				seated: true,
				draw() {
					const rim = rimOf(LIGHTS.board);
					for (const [index, { kind, look }] of readers.slice(0, tall ? 5 : 8).entries())
						sit(context, view, kind, {
							...seatAt(view, index),
							rim,
							clock,
							look,
							// Now and then they look at each other, or hop to see over somebody.
							turn: clock ? sin(clock * 0.7 + index * 2.1) * 0.05 : 0,
							hop: clock ? max(0, sin(clock * 0.9 + index * 1.7) - 0.92) * 70 : 0
						});
				}
			}
		];
	}
	if (where !== 'learn') return [];
	// On a phone the Elder's words cover the bottom of the stage, so there the hall stands on a plinth.
	const plinth = tall ? 110 : 0;
	const hall = { ...view, bottom: bottom - plinth, span: view.span - plinth };
	const floor = hall.bottom - FLOOR;
	return [
		{
			from: [0, 1],
			wait: 0.02,
			draw: (light) => pavilion.pillars(context, hall, light, mix(LIGHTS.learn[4], INK, 0.5))
		},
		{
			from: [0, 0.3],
			draw(light) {
				context.fillStyle = INK;
				if (plinth) context.fillRect(width * 0.04, hall.bottom - 1, width * 0.92, plinth + 1);
				pavilion.floor(context, hall, light);
			}
		},
		{
			from: [0.7, 0],
			wait: 0.16,
			draw(light) {
				const from = width * (tall ? 0.5 : 0.55);
				trunk(context, { x: from, y: floor, scale: 1, light }, width * (tall ? 0.36 : 0.27));
			}
		},
		{
			from: [-0.6, 0],
			wait: 0.14,
			draw(light) {
				const x = width * (tall ? 0.27 : 0.285);
				elder(context, { x, y: floor, scale: size * (tall ? 1.6 : 1.42), light }, clock);
			}
		},
		{
			from: [0, 1],
			wait: 0.05,
			draw: (light) => pavilion.pillars(context, hall, light)
		},
		{
			from: [0, -0.45],
			draw(light) {
				pavilion.roof(context, hall, light);
				pavilion.lamp(context, hall, light, clock);
			}
		},
		{ from: [0.7, 0], wait: 0.16, draw: scene.practice },
		{ from: [0, 0.3], seated: true, draw: scene.crowd }
	];
}
/** Draws a place's pieces, each as far from where it stands as `away` says: from 0 to 1, when it's gone. */
function pieces(
	scene: Scene,
	where: Where,
	{ light, seated, away }: { light: string; seated: boolean; away?: (wait: number) => number }
) {
	const { context, view } = scene;
	for (const piece of piecesOf(scene, where)) {
		if (!!piece.seated !== seated) continue;
		const share = away?.(piece.wait ?? 0) ?? 0;
		if (share >= 1) continue;
		const [across, down] = piece.from;
		context.save();
		const high = seated ? 420 : view.span;
		if (share) context.translate(across * share * view.width, down * share * high);
		piece.draw(light);
		context.restore();
	}
}
/** Pulled away on its rods, or set up behind the lamp. */
const leaves = (share: number) => (wait: number) => clamp((share - wait * 0.4) / 0.5) ** 2.6;
const comes = (share: number) => (wait: number) =>
	1 - eased((share - 0.3 - wait * 0.8) / (0.7 - wait * 0.8));

/** A place, once everyone has arrived. */
export function arrived(scene: Scene, where: Where) {
	const { context, view } = scene;
	const colors = colorsOf(scene, where);
	const light = shineOf(colors);
	if (isMap(where)) {
		const evening = where === 'evening' ? 1 : 0;
		onCloth(scene, () => overlook(scene, STILL, { colors, light, evening }));
		return hem(context, view);
	}
	onCloth(scene, () => {
		if (where === 'play') return scene.play();
		land(scene, colors);
		pieces(scene, where, { light, seated: false });
	});
	hem(context, view);
	pieces(scene, where, { light, seated: true });
}

// ---- The map.

/** Where the little stage's cloth is, or how far it has grown into the real one. */
function clothAt(view: View, share: number) {
	const { width, bottom, span, size } = view;
	const { spots, cloth } = layoutOf(view);
	const [x, y] = placed(view, spots.play);
	const [wide, high] = cloth.map((value) => value * size);
	const grown = (from: number, to: number) => from * (to / from) ** share;
	const [clothWidth, clothHeight] = [grown(wide, width), grown(high, span + 14)];
	return {
		// Straight out of its place.
		x: lerp(x, width / 2, (clothWidth - wide) / (width - wide)),
		y: lerp(y, bottom, (clothHeight - high) / (span + 14 - high)),
		width: clothWidth,
		height: clothHeight,
		zoom: clothWidth / wide,
		from: [x, y - high / 2] as Point
	};
}
/** Who walks over the little stage while nobody plays: how far across, how high, and how large. */
const WALKERS: Record<'wide' | 'tall', [Figure, number, number, number][]> = {
	wide: [
		['crow', 0.62, 0.3, 1.2],
		['monkey', 0.8, 0.6, 1.2],
		['boar', 0.55, 0.78, 1.25]
	],
	tall: [
		['crow', 0.72, 0.5, 1.25],
		['boar', 0.6, 0.68, 1.2]
	]
};
/** The little stage with its show, so far grown into the real one. `idle` is how much the walkers have it to themselves. */
function show(scene: Scene, share: number, light: string, idle: number) {
	const { context, view, clock } = scene;
	const { width, top, bottom, span, size, tall } = view;
	const box = clothAt(view, share);
	const scale = max(box.width / width, box.height / (span + 14));
	theater(context, { ...box, scale: box.zoom * size }, light, () => {
		// A tall stage doesn't fit, so its middle shows until it's large enough.
		const shown = clamp((box.height / (span + 14) - 0.15) / 0.85);
		const foot = tall ? lerp(top + span * 0.8, bottom, shown) : bottom;
		context.translate(box.x - (width / 2) * scale, box.y - foot * scale);
		context.scale(scale, scale);
		scene.play();
		if (!idle) return;
		for (const [who, across, down, large] of WALKERS[tall ? 'tall' : 'wide']) {
			const pace = ((across - clock * 0.018 + 1100) % 1.1) - 0.05;
			puppet(context, who, {
				x: width * (max(0.3, pace) + (1 - idle) * 0.9),
				y: top + span * down - abs(sin(clock * 3 + across * 9)) * 5,
				scale: large * size,
				light: lightOf(scene.colors),
				sway: clock * 3 + across * 9
			});
		}
	});
}
/** Which way the camera goes for each place, and how far it has come. */
export function cameraTo(
	{ view, aim }: Pick<Scene, 'view' | 'aim'>,
	where: Where,
	share: number
): Camera {
	const { width } = view;
	if (where === 'play') {
		const box = clothAt(view, share);
		return { from: box.from, to: [box.x, box.y - box.height / 2], zoom: box.zoom, tilt: 0 };
	}
	const [x, y] = placed(view, layoutOf(view).spots[aim]);
	const zoom = lerp(1, 1.9, share);
	// The land goes on past the edges, but not forever.
	const reach = width * 0.28 * zoom;
	const goal = min(x * zoom + reach, max(width - (width - x) * zoom - reach, width / 2));
	return { from: [x, y], to: [lerp(x, goal, share), y], zoom, tilt: share };
}

interface Outlook {
	colors: string[];
	light: string;
	/** From day to evening. */
	evening: number;
	/** How far what stands there has been pulled off to the sides. */
	away?: number;
	/** How far the little stage has grown. */
	grown?: number;
}
function overlook(
	scene: Scene,
	camera: Camera,
	{ colors, light, evening, away = 0, grown = 0 }: Outlook
) {
	const { context, view, clock, elapsed, pointed } = scene;
	const { width, size, tall } = view;
	const flat = camera.tilt === 0;
	const seen = through(view, flat ? STILL : camera);
	const large = flat ? size : size * camera.zoom ** 0.8;
	/** Walking up to something makes everything larger. Coming down from the hill doesn't. */
	const zoomed = (draw: () => void) => {
		context.save();
		if (flat && camera.zoom !== 1) {
			context.translate(...camera.to);
			context.scale(camera.zoom, camera.zoom);
			context.translate(-camera.from[0], -camera.from[1]);
		}
		draw();
		context.restore();
	};
	const aside = (x: number) => (x < camera.from[0] ? -1 : 1) * away * width * 0.95;
	const put = ({ x, y, scale, draw }: Standing) => {
		context.save();
		context.translate(seen.x(x) + aside(x), seen.y(y));
		context.scale(scale * large, scale * large);
		draw();
		context.restore();
	};
	zoomed(() => {
		const { level } = seen;
		const size = lerp(tall ? 0.42 : 0.66, 1, camera.tilt);
		// Down at eye level the land is behind the rice, and takes the light of the place.
		const near = 1 - clamp((camera.tilt - 0.45) / 0.4);
		const lens = flat ? STILL : camera;
		painted(context, view, colors, {
			name: `map ${[evening, camera.tilt, hung]}`,
			// From up here the land covers everything below the horizon, and has threads of its own.
			low: flat ? level + 12 : view.bottom,
			paint(on) {
				volcanoes(on, view, colors, { level, size });
				const { globalAlpha } = on;
				on.globalAlpha = globalAlpha * near;
				if (near && evening < 1) lay(on, view, lens);
				on.globalAlpha = globalAlpha * near * evening;
				if (near && evening) lay(on, view, lens, true);
				on.globalAlpha = globalAlpha;
			}
		});
		behindHills(context, view, { level, size }, () =>
			clouds(context, view, { clock, level, near: false })
		);
		clouds(context, view, { clock, level, near: true });
		flying(context, view, clock, mix(colors[4], INK, 0.5));
		if (flat) river(context, view, clock);
		const tint = mix(mix(colors[3], colors[4], 0.6), INK, 0.62);
		const everyone = [
			...buildings(context, view, { light, tint, time: clock, pointed }),
			...passersby(context, view, { clock, light, evening: evening > 0.5 })
		];
		for (const one of everyone.sort((first, second) => first.y - second.y)) put(one);
	});
	const idle = (1 - evening) * (1 - clamp(grown * 2.2));
	if (flat) show(scene, grown, light, idle);
	else if (away < 1) {
		const [x, y] = placed(view, layoutOf(view).spots.play);
		context.save();
		context.translate(seen.x(x) + aside(x), seen.y(y));
		context.scale(large / size, large / size);
		context.translate(-x, -y);
		show(scene, 0, light, idle);
		context.restore();
	}
	zoomed(() => {
		if (grown < 0.4)
			for (const one of audience(context, view, { clock, elapsed, still: !clock })) put(one);
		if (evening) gifts(scene, light, evening);
	});
}
/** Between two scenes: what the village has, where it belongs, and what the Elder offers. */
function gifts({ context, view, clock, gifts }: Scene, light: string, alpha: number) {
	const { charms } = layoutOf(view);
	const { has, offers, wanted, taken, looks } = gifts;
	const size = view.size * (view.tall ? 0.86 : 0.8);
	const shine = ([x, y]: Point, reach: number, strength: number) => {
		const lit = context.createRadialGradient(x, y, 0, x, y, reach);
		lit.addColorStop(0, `rgb(255 236 176 / ${strength * alpha})`);
		lit.addColorStop(0.35, `rgb(255 214 130 / ${strength * 0.55 * alpha})`);
		lit.addColorStop(1, 'rgb(255 214 130 / 0)');
		context.fillStyle = lit;
		context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
	};
	const at = (charm: Charm, light: string, scale: number, busy: boolean) => {
		const [x, y] = placed(view, charms[charm]);
		context.globalAlpha = alpha;
		sample(context, charm, { x, y, scale, light }, { look: looks[charm], time: clock, busy });
		context.globalAlpha = 1;
	};
	for (const charm of has) {
		if (charm === taken) continue;
		shine(placed(view, charms[charm]), 74 * size, 0.7);
		at(charm, light, size * 0.8, false);
	}
	for (const charm of offers) {
		if (taken && taken !== charm) continue;
		const [x, y] = placed(view, charms[charm]);
		const chosen = wanted === charm || taken === charm;
		const beat = clock ? sin(clock * 3 + x) * 0.06 : 0;
		shine([x, y], (chosen ? 170 : 118) * size * (1 + beat), 1);
		context.globalAlpha = alpha;
		context.strokeStyle = chosen ? GOLD : CREAM;
		context.lineWidth = chosen ? 6 : 3.5;
		context.setLineDash(chosen ? [] : [9, 8]);
		context.beginPath();
		context.arc(x, y, (chosen ? 80 : 68) * size, 0, 7);
		context.stroke();
		context.setLineDash([]);
		at(charm, CREAM, size * (chosen ? 1.12 : 0.92), chosen);
	}
}

// ---- The ways between them.

/** One moment on the way, from 0 to 1. */
export function between(scene: Scene, from: Where, to: Where, share: number) {
	const { context, view } = scene;
	if (isMap(from) && isMap(to)) {
		const way = travels(share);
		const colors = blend(LIGHTS[from as 'map'], LIGHTS[to as 'map'], way);
		const evening = to === 'evening' ? way : 1 - way;
		onCloth(scene, () => overlook(scene, STILL, { colors, light: lightOf(colors), evening }));
		return hem(context, view);
	}
	if (!isMap(from) && !isMap(to)) return across(scene, from, to, share);
	const opening = isMap(from);
	const [map, place] = opening ? [from, to] : [to, from];
	const evening = map === 'evening' ? 1 : 0;
	if (place === 'play') {
		const way = opening ? travels(share) : 1 - travels(share);
		const colors = colorsOf(scene, map);
		const light = shineOf(colors);
		onCloth(scene, () =>
			overlook(scene, cameraTo(scene, 'play', way), { colors, light, evening, grown: way })
		);
		hem(context, view);
		pieces(scene, 'play', {
			light: lightOf(scene.colors),
			seated: true,
			away: () => 1 - clamp((way - 0.45) / 0.55)
		});
		return sweep(scene, opening && !evening ? share : 1);
	}
	const way = opening ? travels(share / 0.86) : 1 - travels((share - 0.08) / 0.92);
	const colors = blend(colorsOf(scene, map), colorsOf(scene, place), way);
	const light = lightOf(colors);
	const away = opening ? comes(share) : leaves(share);
	onCloth(scene, () => {
		const rise = clamp((way - 0.12) / 0.88);
		if (rise < 1) {
			const camera = cameraTo(scene, place, way);
			const pulled = clamp((way - 0.04) / 0.8) ** 1.7;
			overlook(scene, camera, { colors, light, evening, away: pulled });
			fields(context, view, colors, { rise });
			rice(context, view, colors, { clock: scene.clock, rise });
		} else land(scene, colors);
		pieces(scene, place, { light, seated: false, away });
	});
	hem(context, view);
	pieces(scene, place, { light, seated: true, away });
}
/** From one place straight to another: what isn't needed is pulled away, and what is comes in behind it. */
function across(scene: Scene, from: Where, to: Where, share: number) {
	const { context, view } = scene;
	const colors = blend(colorsOf(scene, from), colorsOf(scene, to), travels(share));
	const light = lightOf(colors);
	onCloth(scene, () => {
		land(scene, colors);
		pieces(scene, from, { light, seated: false, away: leaves(share) });
		pieces(scene, to, { light, seated: false, away: comes(share) });
	});
	hem(context, view);
	pieces(scene, from, { light, seated: true, away: leaves(share) });
	pieces(scene, to, { light, seated: true, away: comes(share) });
}

/** How far the sheaf goes around its middle, and how small it's painted to make it soft. */
const SHEAF = 330;
const SOFT = 132;
/**
 * Its ears and its stalks, a little over each other so no line shows between them. The corners around them
 * are empty, and empty pixels take as long as others.
 */
const PARTS = [
	[-300, -SHEAF, 300, 62],
	[-124, 60, 124, 290]
];
let sheaves: OffscreenCanvas | null = null;
/** Painted small, then made larger with care, once: a picture that large takes long to do well. */
function softly() {
	const [small, large] = [SOFT, SOFT * 4].map((size) => new OffscreenCanvas(size, size));
	const paint = small.getContext('2d')!;
	paint.scale(SOFT / SHEAF / 2, SOFT / SHEAF / 2);
	paint.translate(SHEAF, SHEAF);
	sheaf(paint, { x: 0, y: 0, scale: 1, light: '#a65a2c' });
	const over = large.getContext('2d')!;
	over.imageSmoothingQuality = 'high';
	over.drawImage(small, 0, 0, large.width, large.height);
	return large;
}
/** A sheaf of rice crosses the lamp when a show begins: too close to it to be more than a soft shape. */
function sweep({ context, view }: Scene, share: number) {
	const { width, height } = view;
	if (share <= 0 || share >= 0.98) return;
	sheaves ??= softly();
	const pace = share < 0.5 ? 0.5 * (share * 2) ** 1.15 : 1 - 0.5 * ((1 - share) * 2) ** 1.15;
	context.save();
	context.translate(lerp(width + height * 0.75, -height * 0.75, pace), height * 0.62);
	context.rotate(lerp(0.28, -0.28, share));
	const large = (height / 560) * 1.35;
	const small = sheaves.width / SHEAF / 2;
	context.scale(large, large);
	for (const [left, top, right, bottom] of PARTS) {
		const [wide, high] = [right - left, bottom - top];
		const from = [
			(left + SHEAF) * small,
			(top + SHEAF) * small,
			wide * small,
			high * small
		] as const;
		context.drawImage(sheaves, ...from, left, top, wide, high);
	}
	context.restore();
}
