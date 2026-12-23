import { env } from 'cloudflare:workers';
import { COMPARES_SINCE, type Pace } from '../game/rules.ts';

/** Every board there is: until dawn or endless, for each way of typing, tonight's and all time. */
export interface Which {
	span: Span;
	pace: Pace;
	endless: boolean;
}

export interface Row {
	place: number;
	name: string;
	score: number;
	longest: number;
	you: boolean;
}
const ROWS = 100;

/** One night's board, or the one of all time. */
export type Span = number | 'ever';

/**
 * Every player's best shown run: of one night, or of any. The first to reach a score stays ahead. Runs by
 * rules that paid differently are kept, but aren't on it.
 */
const bests = (span: Span) => `WITH bests AS (
	SELECT player, name, score, longest, finished_at,
		ROW_NUMBER() OVER (PARTITION BY player ORDER BY score DESC, finished_at) AS nth
	FROM results JOIN players ON players.id = results.player
	WHERE endless = ?3 AND pace = ?1 AND state = 'shown' AND hidden = 0
		AND rules >= ${COMPARES_SINCE}
		${span === 'ever' ? '' : 'AND night = ?4'}
), board AS (
	SELECT player, name, score, longest,
		ROW_NUMBER() OVER (ORDER BY score DESC, finished_at) AS place
	FROM bests WHERE nth = 1
)`;

async function read({ span, pace, endless }: Which, player: string | null, rows: string) {
	const { results } = await env.DATABASE.prepare(
		`${bests(span)} SELECT * FROM board WHERE ${rows} ORDER BY place`
	)
		.bind(pace, player, Number(endless), ...(span === 'ever' ? [] : [span]))
		.all<{ player: string; name: string; score: number; longest: number; place: number }>();
	return results;
}

/** The best of a night or of all time, and the player's own row when it's further down. */
export async function readBoard(which: Which, player: string | null): Promise<Row[]> {
	const rows = await read(which, player, `place <= ${ROWS} OR player = ?2`);
	return rows.map(({ player: whose, ...row }) => ({ ...row, you: whose === player }));
}

export type Saved = { place: number; best: number; name: string } | 'held' | null;

/** Puts a checked run on the board for this player, or holds it when someone should look at it first. */
export async function saveRun(id: string, player: string): Promise<Saved> {
	// In one step, so a run belongs to whoever saves it first and never changes hands. One by earlier
	// rules, checked just before they changed, has no board to go to and stays nobody's.
	await env.DATABASE.prepare(
		`UPDATE results SET player = ?1, state = CASE strange WHEN 1 THEN 'held' ELSE 'shown' END
		WHERE id = ?2 AND player IS NULL AND rules >= ${COMPARES_SINCE} AND EXISTS (SELECT 1 FROM players WHERE id = ?1)`
	)
		.bind(player, id)
		.run();
	const run = await env.DATABASE.prepare(
		`SELECT night, pace, endless, state FROM results
		WHERE id = ? AND player = ? AND rules >= ${COMPARES_SINCE}`
	)
		.bind(id, player)
		.first<{ night: number; pace: Pace; endless: number; state: string }>();
	if (!run) return null;
	const which = { span: run.night, pace: run.pace, endless: !!run.endless };
	const [best] = run.state === 'shown' ? await read(which, player, 'player = ?2') : [];
	return best ? { place: best.place, best: best.score, name: best.name } : 'held';
}
