import { json } from '@sveltejs/kit';
import { askKnown } from '#lib/server/passkeys.js';
import { notTooOften } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/** Begins signing in with a passkey made before. */
export const POST: RequestHandler = async ({ url, getClientAddress }) => {
	await notTooOften('enter', getClientAddress());
	return json(await askKnown(url));
};
