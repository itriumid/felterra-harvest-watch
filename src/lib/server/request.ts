import { env } from 'cloudflare:workers';
import { error, type RequestEvent } from '@sveltejs/kit';
import { nameOf } from './passkeys.ts';
import { open, sign, type Pass } from './tickets.ts';

/** Slows a flood from one address. The address is only counted, never kept. */
export async function notTooOften(what: string, address: string) {
	const { success } = await env.OFTEN.limit({ key: `${what}:${address}` });
	if (!success) error(429, 'Too many at once. Wait a minute.');
}

/** The key notes are signed with. Without one nothing can be checked, so nothing is handed out. */
export function ticketKey() {
	if (!env.TICKET_KEY) error(503, 'Runs are not being checked right now.');
	return env.TICKET_KEY;
}

/** Reads JSON, but gives up as soon as there's more of it than there should be. */
export async function readJson(
	request: Request,
	largest: number
): Promise<Record<string, unknown>> {
	const parts: Uint8Array[] = [];
	let size = 0;
	for await (const part of request.body ?? []) {
		size += part.byteLength;
		if (size > largest) error(413, 'That is too long.');
		parts.push(part);
	}
	try {
		const read = JSON.parse(Buffer.concat(parts).toString());
		if (read && typeof read === 'object') return read;
	} catch {
		// Answered below, like anything else that isn't an object.
	}
	error(400, 'That could not be read.');
}

const COOKIE = 'harvest-watch';
const KEEPS = 90 * 24 * 60 * 60;

/** Who is signed in, going by the cookie alone. `welcome` asks the database too. */
export async function signedIn({ cookies }: RequestEvent): Promise<Pass | null> {
	const signed = cookies.get(COOKIE);
	const pass = signed ? await open('pass', signed, ticketKey()) : null;
	return pass && pass.ends > Date.now() ? pass : null;
}

/** Who is signed in and still may be, under the name they have now. Losing a passkey ends every sign-in. */
export async function welcome(event: RequestEvent) {
	const pass = await signedIn(event);
	const name = pass && (await nameOf(pass.player, pass.since ?? 0));
	return name ? { player: pass.player, name, since: pass.since ?? 0 } : null;
}

/** `since` comes from the same look at the database that proved who it is, so a recovery meanwhile ends this, too. */
export async function signIn(
	{ cookies, url }: RequestEvent,
	{ player, name, since }: { player: string; name: string; since: number }
) {
	const pass = { player, name, since, ends: Date.now() + KEEPS * 1000 };
	cookies.set(COOKIE, await sign('pass', pass, ticketKey()), {
		path: '/harvest-watch/api',
		maxAge: KEEPS,
		httpOnly: true,
		secure: url.protocol === 'https:',
		sameSite: 'strict'
	});
}

export const signOut = ({ cookies }: RequestEvent) =>
	cookies.delete(COOKIE, { path: '/harvest-watch/api' });
