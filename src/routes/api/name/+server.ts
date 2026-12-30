import { error, json } from '@sveltejs/kit';
import { readName } from '#lib/server/names.js';
import { rename } from '#lib/server/passkeys.js';
import { notTooOften, readJson, signIn, welcome } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/** Gives whoever is signed in another name. Their passkey and their runs stay theirs. */
export const POST: RequestHandler = async (event) => {
	await notTooOften('name', event.getClientAddress());
	const you = await welcome(event);
	if (!you) error(401, 'Sign in first.');
	const read = readName((await readJson(event.request, 1024)).name);
	if ('problem' in read) error(422, read.problem);
	await rename(you.player, read.name);
	await signIn(event, { ...you, name: read.name });
	return json({ name: read.name });
};
