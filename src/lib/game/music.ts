// PLACEHOLDER music, until a musician writes the real thing. A small band inspired by Javanese
// gamelan: a gong marks each round, low metal keys carry the tune, small gongs run ahead of it,
// a drum joins later and a bamboo flute drifts over the top. More of them play as the night deepens.
//
// Everything is a list of notes made from a round's number, so it can be rendered or replaced whole.

/** Five tones of a pelog tuning, as cents above the first. The chain's notes use them too. */
export const TONES = [0, 120, 270, 670, 785];
export const pitch = (step: number, base = 294) =>
	base * 2 ** ((TONES[((step % 5) + 5) % 5] + 1200 * Math.floor(step / 5)) / 1200);

/** The tunes: sixteen beats to a round, null for a rest. Each round ends on the gong's tone. */
const TUNES: (number | null)[][] = [
	[2, 1, 0, 1, 2, 3, 2, 1, 3, 4, 3, 2, 1, 2, 1, 0],
	[null, 0, 1, 2, null, 3, 2, 1, 2, 1, 0, -1, 0, 1, -1, 0],
	[3, 2, 3, 4, 5, 4, 3, 2, 3, 2, 1, 0, 1, 2, 1, 0],
	[null, 2, null, 1, null, 2, 3, 4, null, 3, null, 2, 1, 0, 1, 0]
];
const ORDER = [0, 1, 0, 2, 1, 3, 2, 0];
/** The flute's lines: [beat, tone, beats held]. */
const FLUTES: [beat: number, step: number, beats: number][][] = [
	[
		[2, 7, 1.5],
		[3.5, 8, 0.5],
		[4, 7, 3],
		[9, 6, 1],
		[10, 5, 1],
		[11, 6, 4]
	],
	[
		[1, 5, 1],
		[2, 6, 1],
		[3, 7, 4],
		[8, 8, 1.5],
		[9.5, 7, 0.5],
		[10, 6, 2],
		[12, 5, 3.5]
	]
];
const DRUMS: [beat: number, hit: 'low' | 'high'][][] = [
	[
		[0, 'low'],
		[6, 'low'],
		[7, 'high'],
		[8, 'low'],
		[14, 'low'],
		[14.5, 'high'],
		[15, 'low']
	],
	[
		[0, 'low'],
		[1.5, 'high'],
		[3, 'low'],
		[3.5, 'high'],
		[5, 'high'],
		[6, 'low'],
		[7, 'high'],
		[8, 'low'],
		[9.5, 'high'],
		[11, 'low'],
		[11.5, 'high'],
		[13, 'high'],
		[14, 'low'],
		[14.5, 'high'],
		[15, 'low'],
		[15.5, 'high']
	]
];

type Metal = 'gong' | 'keys' | 'kenong' | 'bonang';
export interface Note {
	beat: number;
	voice: Metal | 'low' | 'high' | 'flute';
	step: number;
	volume: number;
	/** How long a flute holds it. */
	beats: number;
}

export const tempo = (scene: number) => 66 + Math.min(scene, 6) * 5;
export const ROUND = 16;

/** Every note of one round: { beat, voice, step, volume, beats }. */
export function round(number: number, scene: number) {
	const notes: Note[] = [];
	const add = (beat: number, voice: Note['voice'], step: number, volume: number, beats = 1) =>
		notes.push({ beat, voice, step, volume, beats });
	const tune = TUNES[ORDER[number % ORDER.length]];
	add(0, 'gong', 0, 0.28);
	tune.forEach(
		(step, beat) => step !== null && add(beat, 'keys', step, beat % 4 === 3 ? 0.3 : 0.24)
	);
	if (scene >= 1) for (const beat of [3, 7, 11, 15]) add(beat, 'kenong', tune[beat] ?? 0, 0.13);
	if (scene >= 2)
		for (let beat = 0; beat < ROUND; beat += 2) {
			// The small gongs play around the note the tune is about to reach.
			const next = tune[beat + 1] ?? 0;
			const now = tune[beat] ?? next;
			const run =
				scene >= 4
					? [now, next, now, next, now, next, null, next]
					: [now, null, next, null, now, null, next, null];
			run.forEach(
				(step, index) =>
					step !== null && add(beat + index / 4, 'bonang', step + 5, 0.05 + (index % 2 ? 0 : 0.02))
			);
		}
	if (scene >= 3)
		for (const [beat, hit] of DRUMS[scene >= 5 ? 1 : 0])
			add(beat, hit, 0, hit === 'low' ? 0.34 : 0.1);
	if (number % 2 === 1 || scene === 0)
		for (const [beat, step, beats] of FLUTES[Math.floor(number / 2) % 2])
			add(beat, 'flute', step, 0.055, beats);
	return notes;
}

type Partial = [ratio: number, share: number, fade: number];
const METAL: Record<Metal, { base: number; length: number; partials: Partial[] }> = {
	gong: {
		base: 73.5,
		length: 5.5,
		partials: [
			[1, 1, 1],
			[1.007, 0.8, 1],
			[1.52, 0.3, 0.5],
			[2.03, 0.3, 0.4],
			[2.72, 0.12, 0.25]
		]
	},
	keys: {
		base: 147,
		length: 2.1,
		partials: [
			[1, 1, 1],
			[2.01, 0.3, 0.55],
			[2.76, 0.22, 0.3],
			[5.4, 0.07, 0.12]
		]
	},
	kenong: {
		base: 294,
		length: 1.8,
		partials: [
			[1, 1, 1],
			[1.5, 0.25, 0.5],
			[2.02, 0.3, 0.4]
		]
	},
	bonang: {
		base: 294,
		length: 0.65,
		partials: [
			[1, 1, 1],
			[2.1, 0.3, 0.5],
			[3.4, 0.1, 0.25]
		]
	}
};

/** Plays one note into `out` at `time`. */
export function sound(
	context: BaseAudioContext,
	out: AudioNode,
	noise: AudioBuffer,
	{ voice, step, volume, beats }: Note,
	time: number,
	beat: number
) {
	const level = (peak: number, attack: number, length: number) => {
		const gain = context.createGain();
		gain.gain.setValueAtTime(0, time);
		gain.gain.linearRampToValueAtTime(peak, time + attack);
		gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
		gain.connect(out);
		return gain;
	};
	const tone = (frequency: number, into: AudioNode, length: number) => {
		const source = context.createOscillator();
		source.frequency.setValueAtTime(frequency, time);
		source.connect(into);
		source.start(time);
		source.stop(time + length + 0.05);
		return source;
	};
	if (voice in METAL) {
		const { base, length, partials } = METAL[voice as Metal];
		for (const [ratio, share, fade] of partials)
			tone(
				pitch(step, base) * ratio,
				level(volume * share, voice === 'gong' ? 0.03 : 0.005, length * fade),
				length * fade
			);
	} else if (voice === 'low') {
		tone(125, level(volume, 0.004, 0.34), 0.34).frequency.exponentialRampToValueAtTime(
			68,
			time + 0.16
		);
	} else if (voice === 'high') {
		const source = context.createBufferSource();
		source.buffer = noise;
		const band = context.createBiquadFilter();
		band.type = 'bandpass';
		band.frequency.value = 1500;
		band.Q.value = 1.4;
		source.connect(band).connect(level(volume, 0.002, 0.09));
		source.start(time, 0.1, 0.12);
	} else if (voice === 'flute') {
		const length = beats * beat;
		const breath = context.createGain();
		breath.gain.setValueAtTime(0, time);
		breath.gain.linearRampToValueAtTime(volume, time + 0.12);
		breath.gain.setValueAtTime(volume, time + Math.max(0.13, length - 0.15));
		breath.gain.linearRampToValueAtTime(0, time + length + 0.12);
		breath.connect(out);
		const frequency = pitch(step);
		const body = tone(frequency * 0.985, breath, length + 0.15);
		body.frequency.linearRampToValueAtTime(frequency, time + 0.1);
		// The wavering starts once the note has settled.
		const waver = context.createOscillator();
		const depth = context.createGain();
		waver.frequency.value = 5.2;
		depth.gain.setValueAtTime(0, time + 0.2);
		depth.gain.linearRampToValueAtTime(frequency * 0.008, time + 0.6);
		waver.connect(depth).connect(body.frequency);
		waver.start(time);
		waver.stop(time + length + 0.15);
	}
}

/** Noise for the drum's skin, and a room for the band to sit in. */
export function rooms(context: BaseAudioContext) {
	const noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
	const grains = noise.getChannelData(0);
	for (let index = 0; index < grains.length; index++) grains[index] = Math.random() * 2 - 1;
	const echo = context.createBuffer(2, context.sampleRate * 1.8, context.sampleRate);
	for (const side of [0, 1]) {
		const data = echo.getChannelData(side);
		for (let index = 0; index < data.length; index++)
			data[index] = (Math.random() * 2 - 1) * (1 - index / data.length) ** 3.2;
	}
	return { noise, echo };
}

/** The band: `play()` starts it, `scene` says how far into the night it is. */
export function makeBand(context: AudioContext, destination: AudioNode) {
	const { noise, echo } = rooms(context);
	const out = context.createGain();
	const room = context.createConvolver();
	const wet = context.createGain();
	out.gain.value = 0;
	room.buffer = echo;
	wet.gain.value = 0.3;
	out.connect(destination);
	out.connect(room).connect(wet).connect(destination);
	let timer: ReturnType<typeof setInterval> | undefined;
	let scene = 0;
	let [number, starts, beat] = [0, 0, 1];
	let notes: Note[] = [];

	function open() {
		beat = 60 / tempo(scene);
		notes = round(number, scene).sort((first, second) => first.beat - second.beat);
	}
	function ahead() {
		// A little ahead of the clock, so a busy page never makes the band stumble.
		while (timer) {
			if (!notes.length) {
				if (starts + ROUND * beat > context.currentTime + 0.4) return;
				starts += ROUND * beat;
				number++;
				open();
			}
			const time = starts + notes[0].beat * beat;
			if (time > context.currentTime + 0.4) return;
			const note = notes.shift()!;
			if (time >= context.currentTime - 0.02)
				sound(context, out, noise, note, Math.max(time, context.currentTime), beat);
		}
	}
	const fade = (value: number, seconds: number) => {
		out.gain.cancelScheduledValues(context.currentTime);
		out.gain.setTargetAtTime(value, context.currentTime, seconds / 3);
	};
	return {
		play(from = 0) {
			scene = from;
			if (timer) return;
			number = 0;
			starts = context.currentTime + 0.15;
			open();
			timer = setInterval(ahead, 90);
			ahead();
		},
		stop() {
			clearInterval(timer);
			timer = undefined;
		},
		setScene(value: number) {
			scene = value;
		},
		fade
	};
}
