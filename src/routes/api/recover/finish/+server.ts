import { json } from '@sveltejs/kit';
import { finishAgain } from '#lib/server/passkeys.js';
import { notTooOften, readJson, signIn } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/** The new passkey takes the place of the old ones, and new words that of the used ones. */
export const POST: RequestHandler = async (event) => {
	await notTooOften('recover', event.getClientAddress());
	const answer = await readJson(event.request, 16 * 1024);
	const { player, name, words } = await finishAgain(
		answer as unknown as Parameters<typeof finishAgain>[0],
		event.url
	);
	await signIn(event, player, name);
	return json({ name, words });
};
