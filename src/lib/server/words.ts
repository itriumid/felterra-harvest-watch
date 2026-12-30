// The six words that bring back a player whose passkey is lost: made here, shown once, never kept.

import { WORDS } from '../game/words.ts';

const COUNT = 6;
/** Short enough to write down. There are over a thousand, so six of them can't be guessed. */
const SHORT = Object.values(WORDS)
	.flat()
	.filter((word) => word.length >= 3 && word.length <= 7);

/** A number below this one, each as likely as the others. */
function draw(below: number) {
	const most = 2 ** 32 - (2 ** 32 % below);
	for (;;) {
		const [number] = crypto.getRandomValues(new Uint32Array(1));
		if (number < most) return number % below;
	}
}

export function makeWords() {
	const words = new Set<string>();
	while (words.size < COUNT) words.add(SHORT[draw(SHORT.length)]);
	return [...words].join(' ');
}

/** The words someone typed, however they spaced or numbered them, or null when there aren't six. */
export function readWords(raw: unknown) {
	if (typeof raw !== 'string' || raw.length > 200) return null;
	const words = raw.toLowerCase().match(/[a-z]+/g) ?? [];
	return words.length === COUNT ? words.join(' ') : null;
}

/** What we keep of them. They're drawn by chance, so they need no slower hash than this. */
export async function hashWords(words: string) {
	const said = new TextEncoder().encode(`recovery:${words}`);
	return Buffer.from(await crypto.subtle.digest('SHA-256', said)).toString('base64url');
}
