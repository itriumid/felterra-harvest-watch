import { json } from '@sveltejs/kit';
import { nightAt } from '#lib/game/nights.js';
import { RULES } from '#lib/game/rules.js';
import { notTooOften, ticketKey } from '#lib/server/request.js';
import { sign, type Ticket } from '#lib/server/tickets.js';
import type { RequestHandler } from './$types';

/** Hands out a run. The number is drawn here, so nobody can go looking for a lucky one. */
export const POST: RequestHandler = async ({ getClientAddress }) => {
	const key = ticketKey();
	await notTooOften('begin', getClientAddress());
	const now = Date.now();
	const ticket: Ticket = {
		id: crypto.randomUUID(),
		night: nightAt(now),
		seed: crypto.getRandomValues(new Uint32Array(1))[0],
		began: now,
		rules: RULES
	};
	const { night, seed, rules } = ticket;
	return json({ night, seed, rules, ticket: await sign(ticket, key) }, { status: 201 });
};
