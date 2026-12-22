import { json } from '@sveltejs/kit';
import { nightAt } from '#lib/game/nights.js';
import { RULES } from '#lib/game/rules.js';
import { notTooOften, signedIn, ticketKey } from '#lib/server/request.js';
import { sign, type Ticket } from '#lib/server/tickets.js';
import type { RequestHandler } from './$types';

/** Hands out a run. The number is drawn here, so nobody can go looking for a lucky one. */
export const POST: RequestHandler = async (event) => {
	const key = ticketKey();
	await notTooOften('begin', event.getClientAddress());
	const now = Date.now();
	const ticket: Ticket = {
		id: crypto.randomUUID(),
		night: nightAt(now),
		seed: crypto.getRandomValues(new Uint32Array(1))[0],
		began: now,
		rules: RULES
	};
	const { night, seed, rules } = ticket;
	const player = (await signedIn(event))?.name ?? null;
	return json(
		{ night, seed, rules, player, ticket: await sign('ticket', ticket, key) },
		{ status: 201 }
	);
};
