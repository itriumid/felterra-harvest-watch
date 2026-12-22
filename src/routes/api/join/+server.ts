import { error, json } from '@sveltejs/kit';
import { readName } from '#lib/server/names.js';
import { askNew } from '#lib/server/passkeys.js';
import { notTooOften, readJson } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/** Begins making a passkey for a new player. */
export const POST: RequestHandler = async ({ request, url, getClientAddress }) => {
	await notTooOften('join', getClientAddress());
	const read = readName((await readJson(request, 1024)).name);
	if ('problem' in read) error(422, read.problem);
	return json(await askNew(read.name, url));
};
