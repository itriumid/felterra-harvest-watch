import { env } from 'cloudflare:workers';
import { error } from '@sveltejs/kit';
import { isInvitation } from '#lib/match.js';
import { notTooOften, welcome } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/** Opens the socket for a match. Whose name it is gets asked here, so nobody can come as someone else. */
export const GET: RequestHandler = async (event) => {
	const { request, url, params } = event;
	if (request.headers.get('Upgrade') !== 'websocket') error(426, 'This is only for matches.');
	// Browsers let any page open a socket anywhere, so this has to ask where it comes from.
	if (request.headers.get('Origin') !== url.origin) error(403, 'This is only for our own page.');
	if (!isInvitation(params.words)) error(404, 'There is no such match.');
	await notTooOften('match', event.getClientAddress());
	const who = await welcome(event);
	const passed = new Request(request);
	passed.headers.set('X-Name', encodeURIComponent(who?.name ?? ''));
	return env.MATCHES.get(env.MATCHES.idFromName(params.words)).fetch(passed);
};
