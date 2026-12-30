import { error, json } from '@sveltejs/kit';
import { nightAt } from '#lib/game/nights.js';
import { readBoard, saveRun } from '#lib/server/board.js';
import { isPace } from '#lib/server/check.js';
import { person } from '#lib/server/person.js';
import { notTooOften, readJson, ticketKey, welcome } from '#lib/server/request.js';
import { open } from '#lib/server/tickets.js';
import type { RequestHandler } from './$types';

/** Tonight's board or the one of all time, until dawn or endless. */
export const GET: RequestHandler = async (event) => {
	await notTooOften('board', event.getClientAddress());
	const pace = event.url.searchParams.get('pace');
	if (!isPace(pace)) error(400, 'There is a board for keyboard and one for touch.');
	const span = event.url.searchParams.get('span') ?? 'tonight';
	if (span !== 'tonight' && span !== 'ever')
		error(400, 'There is a board for tonight and one of all time.');
	const endless = event.url.searchParams.get('endless') === 'true';
	const you = await welcome(event);
	const night = nightAt(Date.now());
	const which = { span: span === 'ever' ? ('ever' as const) : night, pace, endless };
	const rows = await readBoard(which, you?.player ?? null);
	return json({ night, player: you?.name ?? null, rows });
};

/** Puts a checked run on the board. Its ticket shows whose run it was. */
export const POST: RequestHandler = async (event) => {
	await notTooOften('save', event.getClientAddress());
	const you = await welcome(event);
	if (!you) error(401, 'Sign in first.');
	const { ticket: signed, token } = await readJson(event.request, 8 * 1024);
	const ticket = typeof signed === 'string' ? await open('ticket', signed, ticketKey()) : null;
	if (!ticket) error(400, 'That is not a run.');
	await person(token, 'save', event.url);
	const saved = await saveRun(ticket.id, you.player);
	if (!saved) error(404, 'That run is no longer here.');
	return json(saved === 'held' ? { held: true } : saved);
};
