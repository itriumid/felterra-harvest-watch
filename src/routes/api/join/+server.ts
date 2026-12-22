import { error, json } from '@sveltejs/kit';
import { readName } from '#lib/server/names.js';
import { askNew } from '#lib/server/passkeys.js';
import { person } from '#lib/server/person.js';
import { notTooOften, readJson } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/** Begins making a passkey for a new player. */
export const POST: RequestHandler = async ({ request, url, getClientAddress }) => {
	const address = getClientAddress();
	await notTooOften('join', address);
	const { name, token } = await readJson(request, 8 * 1024);
	const read = readName(name);
	if ('problem' in read) error(422, read.problem);
	await person(token, 'join', address, url);
	return json(await askNew(read.name, url));
};
