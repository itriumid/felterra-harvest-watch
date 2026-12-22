import { json } from '@sveltejs/kit';
import { finishKnown } from '#lib/server/passkeys.js';
import { notTooOften, readJson, signIn } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	await notTooOften('enter', event.getClientAddress());
	const answer = await readJson(event.request, 16 * 1024);
	const { player, name } = await finishKnown(
		answer as unknown as Parameters<typeof finishKnown>[0],
		event.url
	);
	await signIn(event, player, name);
	return json({ name });
};
