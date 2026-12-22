import { env } from 'cloudflare:workers';
import { error } from '@sveltejs/kit';

/** Slows a flood from one address. The address is only counted, never kept. */
export async function notTooOften(what: string, address: string) {
	const { success } = await env.OFTEN.limit({ key: `${what}:${address}` });
	if (!success) error(429, 'Too many at once. Wait a minute.');
}

/** The key tickets are signed with. Without one nothing can be checked, so nothing is handed out. */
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
	error(400, 'That is not a run.');
}
