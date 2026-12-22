import { env } from 'cloudflare:workers';
import type { Pace } from '../game/rules.ts';

export interface Row {
	place: number;
	name: string;
	score: number;
	longest: number;
	you: boolean;
}
const ROWS = 20;

const SHOWN = `FROM results JOIN players ON players.id = results.player
	WHERE night = ? AND pace = ? AND state = 'shown' AND hidden = 0`;

/** How many are ahead of this score, and so its place. Whoever got there first stays ahead. */
const placeOf = (night: number, pace: Pace, score: number, finished: number) =>
	env.DATABASE.prepare(
		`SELECT COUNT(*) + 1 AS place ${SHOWN} AND (score > ? OR (score = ? AND finished_at < ?))`
	)
		.bind(night, pace, score, score, finished)
		.first<number>('place');

const bestOf = (player: string, night: number, pace: Pace) =>
	env.DATABASE.prepare(`SELECT name, score, longest, finished_at ${SHOWN} AND player = ?`)
		.bind(night, pace, player)
		.first<{ name: string; score: number; longest: number; finished_at: number }>();

/** A night's best, and the player's own row when it's further down. */
export async function readBoard(night: number, pace: Pace, player: string | null): Promise<Row[]> {
	const { results } = await env.DATABASE.prepare(
		`SELECT player, name, score, longest ${SHOWN} ORDER BY score DESC, finished_at LIMIT ${ROWS}`
	)
		.bind(night, pace)
		.all<{ player: string; name: string; score: number; longest: number }>();
	const rows = results.map(({ player: whose, ...row }, index) => ({
		place: index + 1,
		...row,
		you: whose === player
	}));
	if (!player || rows.length < ROWS || rows.some((row) => row.you)) return rows;
	const own = await bestOf(player, night, pace);
	if (!own) return rows;
	const { finished_at, ...row } = own;
	const place = await placeOf(night, pace, own.score, finished_at);
	return [...rows, { place: place!, ...row, you: true }];
}

export type Saved = { place: number; best: number; name: string } | 'held' | null;

/** Puts a checked run on the board, unless the player has done better that night. */
export async function saveRun(id: string, player: string): Promise<Saved> {
	const run = await env.DATABASE.prepare(
		'SELECT night, pace, player, state, strange FROM results WHERE id = ?'
	)
		.bind(id)
		.first<{ night: number; pace: Pace; player: string | null; state: string; strange: number }>();
	if (!run || (run.player && run.player !== player)) return null;
	if (run.strange && run.state === 'held') {
		await env.DATABASE.prepare('UPDATE results SET player = ? WHERE id = ?').bind(player, id).run();
		return 'held';
	}
	const { night, pace } = run;
	if (run.state === 'held')
		// All of it happens or none does: the lesser of the two runs goes, then what's left is shown.
		await env.DATABASE.batch([
			env.DATABASE.prepare(
				`DELETE FROM results WHERE state = 'shown' AND player = ? AND night = ? AND pace = ?
				AND score < (SELECT score FROM results WHERE id = ?)`
			).bind(player, night, pace, id),
			env.DATABASE.prepare(
				`UPDATE results SET state = 'shown', player = ?1 WHERE id = ?2 AND NOT EXISTS
				(SELECT 1 FROM results WHERE state = 'shown' AND player = ?1 AND night = ?3 AND pace = ?4)`
			).bind(player, id, night, pace)
		]);
	const best = await bestOf(player, night, pace);
	if (!best) return 'held'; // a hidden player
	const { name, score, finished_at } = best;
	return { place: (await placeOf(night, pace, score, finished_at))!, best: score, name };
}
