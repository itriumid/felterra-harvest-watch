import { json } from '@sveltejs/kit';
import { finishNew } from '#lib/server/passkeys.js';
import { notTooOften, readJson, signIn } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/** The new passkey: its player exists from here on, and is signed in. */
export const POST: RequestHandler = async (event) => {
	await notTooOften('join', event.getClientAddress());
	const answer = await readJson(event.request, 16 * 1024);
	const { player, name, words } = await finishNew(
		answer as unknown as Parameters<typeof finishNew>[0],
		event.url
	);
	await signIn(event, player, name);
	return json({ name, words }, { status: 201 });
};
