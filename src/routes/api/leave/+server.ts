import { signOut } from '#lib/server/request.js';
import type { RequestHandler } from './$types';

/** Signs out of this browser. */
export const POST: RequestHandler = (event) => {
	signOut(event);
	return new Response(null, { status: 204 });
};
