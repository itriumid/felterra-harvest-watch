import { json } from '@sveltejs/kit';
import { finishKnown, renewWords } from '#lib/server/passkeys.js';
import { notTooOften, readJson, signIn } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/**
 * New recovery words, instead of the ones before. It asks for the passkey again, or anyone who finds a
 * page open could take the player with them.
 */
export const POST: RequestHandler = async (event) => {
	await notTooOften('words', event.getClientAddress());
	const answer = await readJson(event.request, 16 * 1024);
	const known = await finishKnown(
		answer as unknown as Parameters<typeof finishKnown>[0],
		event.url
	);
	const words = await renewWords(known.player, known.since);
	await signIn(event, known);
	return json({ name: known.name, words });
};
