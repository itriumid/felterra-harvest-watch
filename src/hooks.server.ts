import type { Handle } from '@sveltejs/kit/hooks';

/**
 * The game's page is a file, and `_headers` covers it. Only pages made on request come through here,
 * which are the ones for errors, and Cloudflare must leave those alone too.
 */
export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	if (response.status === 101) return response; // a socket for a match, whose headers are fixed
	response.headers.set('Cache-Control', 'no-store, no-transform');
	return response;
};
