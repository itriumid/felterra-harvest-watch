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

/** One night's board, or the one of all time. */
export type Span = number | 'ever';

/** Every player's best shown run: of one night, or of any. The first to reach a score stays ahead. */
const bests = (span: Span) => `WITH bests AS (
	SELECT player, name, score, longest, finished_at,
		ROW_NUMBER() OVER (PARTITION BY player ORDER BY score DESC, finished_at) AS nth
	FROM results JOIN players ON players.id = results.player
	WHERE pace = ?1 AND state = 'shown' AND hidden = 0 ${span === 'ever' ? '' : 'AND night = ?3'}
), board AS (
	SELECT player, name, score, longest,
		ROW_NUMBER() OVER (ORDER BY score DESC, finished_at) AS place
	FROM bests WHERE nth = 1
)`;

async function read(span: Span, pace: Pace, player: string | null, which: string) {
	const { results } = await env.DATABASE.prepare(
		`${bests(span)} SELECT * FROM board WHERE ${which} ORDER BY place`
	)
		.bind(pace, player, ...(span === 'ever' ? [] : [span]))
		.all<{ player: string; name: string; score: number; longest: number; place: number }>();
	return results;
}

/** The best of a night or of all time, and the player's own row when it's further down. */
export async function readBoard(span: Span, pace: Pace, player: string | null): Promise<Row[]> {
	const rows = await read(span, pace, player, `place <= ${ROWS} OR player = ?2`);
	return rows.map(({ player: whose, ...row }) => ({ ...row, you: whose === player }));
}

export type Saved = { place: number; best: number; name: string } | 'held' | null;

/** Puts a checked run on the board for this player, or holds it when someone should look at it first. */
export async function saveRun(id: string, player: string): Promise<Saved> {
	// In one step, so a run belongs to whoever saves it first and never changes hands.
	await env.DATABASE.prepare(
		`UPDATE results SET player = ?1, state = CASE strange WHEN 1 THEN 'held' ELSE 'shown' END
		WHERE id = ?2 AND player IS NULL AND EXISTS (SELECT 1 FROM players WHERE id = ?1)`
	)
		.bind(player, id)
		.run();
	const run = await env.DATABASE.prepare(
		'SELECT night, pace, state FROM results WHERE id = ? AND player = ?'
	)
		.bind(id, player)
		.first<{ night: number; pace: Pace; state: string }>();
	if (!run) return null;
	const [best] =
		run.state === 'shown' ? await read(run.night, run.pace, player, 'player = ?2') : [];
	return best ? { place: best.place, best: best.score, name: best.name } : 'held';
}
