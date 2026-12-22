import { test, assert } from 'vitest';
import { round, ROUND, pitch, tempo } from './music.ts';

test('each round starts on the gong, stays inside its beats, and gains players through the night', () => {
	for (let number = 0; number < 16; number++) {
		let before = 0;
		for (let scene = 0; scene <= 6; scene++) {
			const notes = round(number, scene);
			assert.ok(notes.some((note) => note.voice === 'gong' && note.beat === 0));
			for (const note of notes) {
				assert.ok(note.beat >= 0 && note.beat < ROUND);
				assert.ok(Number.isFinite(pitch(note.step)) && note.volume > 0);
			}
			const voices = new Set(notes.map((note) => note.voice).filter((voice) => voice !== 'flute'))
				.size;
			assert.ok(voices >= before);
			before = voices;
		}
	}
	assert.ok(tempo(6) > tempo(0));
});
