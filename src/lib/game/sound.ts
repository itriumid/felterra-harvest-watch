// The night's sounds, made on the spot: bronze for words, wood for letters, a gong for the scenes.
// Each word in a chain rings the next tone up, so a long chain is a melody.

import { makeBand, pitch as degree } from './music.ts';

let context: AudioContext | null = null;
let out: GainNode | null = null;
let on = true;
let band: ReturnType<typeof makeBand> | null = null;
let musicOn = true;
let loudness = 0;

export const isOn = () => on;
export function setOn(value: boolean) {
	on = value;
	if (out) out.gain.value = on ? 0.5 : 0;
}
/** Browsers only allow sound after a key press or a tap. */
export function wake() {
	if (!context) {
		context = new AudioContext({ latencyHint: 'interactive' });
		out = context.createGain();
		out.gain.value = on ? 0.5 : 0;
		const limit = context.createDynamicsCompressor();
		out.connect(limit).connect(context.destination);
		band = makeBand(context, limit);
	}
	if (context.state === 'suspended') context.resume();
}

function ring(pitch: number, volume: number, length: number, partials: number[][], delay = 0) {
	if (!context || !out || !on) return;
	const from = context.currentTime + delay;
	for (const [ratio, share, fade] of partials) {
		const tone = context.createOscillator();
		const level = context.createGain();
		tone.frequency.value = pitch * ratio;
		level.gain.setValueAtTime(0, from);
		level.gain.linearRampToValueAtTime(volume * share, from + 0.004);
		level.gain.exponentialRampToValueAtTime(0.0001, from + length * fade);
		tone.connect(level).connect(out);
		tone.start(from);
		tone.stop(from + length * fade + 0.02);
	}
}
const BRONZE = [
	[1, 1, 1],
	[2.02, 0.35, 0.6],
	[2.76, 0.28, 0.4],
	[5.4, 0.12, 0.18]
];
const GONG = [
	[1, 1, 1],
	[1.006, 0.7, 1],
	[1.52, 0.35, 0.6],
	[2.1, 0.25, 0.4]
];
const WOOD = [
	[1, 1, 1],
	[2.6, 0.4, 0.5]
];

export const letter = () => ring(760 + Math.random() * 60, 0.1, 0.05, WOOD);
export const miss = () => ring(150, 0.3, 0.09, WOOD);
export const word = (links: number) => ring(degree(Math.min(links - 1, 12)), 0.32, 1.3, BRONZE);
export const broke = () =>
	[3, 1, 0].forEach((step, index) => ring(degree(step) / 2, 0.16, 0.5, BRONZE, index * 0.07));
export const stole = () => ring(98, 0.5, 0.7, WOOD);
export const gong = () => ring(82, 0.6, 3.2, GONG);
export const gain = () =>
	[0, 2, 5].forEach((step, index) => ring(degree(step), 0.26, 1.6, BRONZE, index * 0.09));
/** A charm doing its work: two quick high notes, unlike any word's. */
export const charm = () =>
	[7, 9].forEach((step, index) => ring(degree(step), 0.12, 0.6, BRONZE, index * 0.06));
export const dawn = () =>
	[0, 1, 2, 3, 5, 6, 7, 10].forEach((step, index) =>
		ring(degree(step), 0.26, 2.2, BRONZE, index * 0.16)
	);

// The band sits well under the words. It hushes while you choose, and goes quiet when the game waits.
const LEVELS = { play: 0.36, hush: 0.17, quiet: 0 };
export const isMusicOn = () => musicOn;
export function setMusicOn(value: boolean) {
	musicOn = value;
	band?.fade(musicOn ? loudness : 0, 0.4);
}
export function music(how: keyof typeof LEVELS, scene?: number) {
	if (!band) return;
	loudness = LEVELS[how];
	if (how === 'play') band.play(scene ?? 0);
	if (scene !== undefined) band.setScene(scene);
	band.fade(musicOn ? loudness : 0, how === 'quiet' ? 1.2 : 0.6);
}
export const newSong = () => band?.stop();
