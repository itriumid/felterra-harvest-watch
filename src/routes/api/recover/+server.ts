import { json } from '@sveltejs/kit';
import { askAgain } from '#lib/server/passkeys.js';
import { person } from '#lib/server/person.js';
import { notTooOften, readJson } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/** Begins making a new passkey for whoever has a player's recovery words. */
export const POST: RequestHandler = async ({ request, url, getClientAddress }) => {
	await notTooOften('recover', getClientAddress());
	const { words, token } = await readJson(request, 8 * 1024);
	// The page has the same bot check ready for a new player and for this.
	await person(token, 'join', url);
	return json(await askAgain(words, url));
};
