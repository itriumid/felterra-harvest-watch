import { env } from 'cloudflare:workers';
import { error, json } from '@sveltejs/kit';
import { check, isPace, isRecording, LARGEST, strange } from '#lib/server/check.js';
import { notTooOften, readJson, ticketKey } from '#lib/server/request.js';
import { open } from '#lib/server/tickets.js';
import type { RequestHandler } from './$types';

const DAY = 24 * 60 * 60 * 1000;

/** Checks a finished run by playing its recording again, and holds the result for a day. */
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const key = ticketKey();
	await notTooOften('finish', getClientAddress());
	const { ticket: signed, pace, log, endless = false } = await readJson(request, LARGEST);
	const ticket = typeof signed === 'string' ? await open('ticket', signed, key) : null;
	if (!ticket || !isPace(pace) || !isRecording(log) || typeof endless !== 'boolean')
		error(400, 'That is not a run.');

	// Sending a run twice is harmless, so a browser can try again when the answer got lost. The first one
	// stands, even if its ticket has run out since.
	const database = env.DATABASE;
	const known = database.prepare('SELECT score FROM results WHERE id = ?').bind(ticket.id);
	const before = await known.first<{ score: number }>();
	if (before) return json(before);

	const now = Date.now();
	const run = check(ticket, { pace, log, endless }, now);
	if (typeof run === 'string') error(422, `Not counted: ${run}.`);

	const [, , stored] = await database.batch<{ score: number }>([
		database
			.prepare(`DELETE FROM results WHERE state = 'held' AND player IS NULL AND finished_at < ?`)
			.bind(now - DAY),
		database
			.prepare(
				`INSERT INTO results
					(id, night, seed, pace, score, longest, listeners, dawn, began_at, finished_at, recording, strange, endless, rules)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`
			)
			.bind(
				ticket.id,
				ticket.night,
				ticket.seed,
				pace,
				run.score,
				run.longest,
				run.listeners.length,
				Number(run.dawn),
				ticket.began,
				now,
				JSON.stringify(log),
				Number(strange(run)),
				Number(endless),
				ticket.rules
			),
		known
	]);
	return json({ score: stored.results[0].score });
};
