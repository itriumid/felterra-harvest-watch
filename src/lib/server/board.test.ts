import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { env } from 'cloudflare:workers';
import { assert, beforeEach, test } from 'vitest';
import { COMPARES_SINCE, RULES, type Pace } from '../game/rules.ts';
import { readBoard, saveRun, type Span } from './board.ts';

// The real tables, in the same kind of database Cloudflare runs.
let database: DatabaseSync;

beforeEach(() => {
	database = new DatabaseSync(':memory:');
	for (const file of readdirSync('migrations').sort())
		database.exec(readFileSync(`migrations/${file}`, 'utf8'));
	const cloud = {
		prepare: (query: string) => ({
			bind: (...values: SQLInputValue[]) => ({
				all: async () => ({ results: database.prepare(query).all(...values) }),
				first: async () => database.prepare(query).get(...values) ?? null,
				run: async () => database.prepare(query).run(...values)
			})
		})
	};
	Object.assign(env, { DATABASE: cloud });
});

let runs = 0;
function tell(player: string, night: number, score: number, more: Record<string, unknown> = {}) {
	const { state = 'shown', pace = 'keyboard', hidden = 0, endless = 0, rules = RULES } = more;
	database
		.prepare(
			'INSERT OR IGNORE INTO players (id, name, likeness, joined_at, hidden) VALUES (?, ?, ?, 0, ?)'
		)
		.run(player, player, player, hidden as number);
	database
		.prepare(
			`INSERT INTO results (id, night, seed, pace, score, longest, listeners, dawn, state, began_at,
			finished_at, recording, player, endless, rules) VALUES (?, ?, 1, ?, ?, 3, 1, 1, ?, 0, ?, '[]', ?, ?, ?)`
		)
		.run(
			`run ${++runs}`,
			night,
			pace as string,
			score,
			state as string,
			runs,
			player,
			endless as number,
			rules as number
		);
}
const board = (span: Span, pace: Pace, player: string | null, endless = false) =>
	readBoard({ span, pace, endless }, player);
const places = async (...asked: Parameters<typeof board>) =>
	(await board(...asked)).map((row) => `${row.place} ${row.name} ${row.score}`);

test('a night shows its own runs, and all time shows the best of each player', async () => {
	tell('Tompel', 1, 900);
	tell('Tompel', 2, 500);
	tell('Siti', 1, 300);
	tell('Siti', 2, 700);
	tell('Wira', 2, 700); // as good as Siti, but later
	tell('Wira', 1, 9000, { pace: 'touch' });
	tell('Wira', 3, 8000, { state: 'held' });
	tell('Nobody', 2, 9999, { hidden: 1 });

	assert.deepEqual(await places(1, 'keyboard', null), ['1 Tompel 900', '2 Siti 300']);
	assert.deepEqual(await places(2, 'keyboard', null), ['1 Siti 700', '2 Wira 700', '3 Tompel 500']);
	assert.deepEqual(await places(3, 'keyboard', null), []);
	const ever = ['1 Tompel 900', '2 Siti 700', '3 Wira 700'];
	assert.deepEqual(await places('ever', 'keyboard', null), ever);
	assert.deepEqual(await places('ever', 'touch', null), ['1 Wira 9000']);
});

test('runs by rules that paid differently are kept, but stay off the boards', async () => {
	tell('Tompel', 1, 84_000, { rules: COMPARES_SINCE - 1 });
	const id = `run ${runs}`;
	tell('Siti', 1, 900);
	tell('Wira', 1, 800, { rules: COMPARES_SINCE });
	assert.deepEqual(await places('ever', 'keyboard', null), ['1 Siti 900', '2 Wira 800']);
	assert.deepEqual(await places(1, 'keyboard', null), ['1 Siti 900', '2 Wira 800']);
	assert.isNull(await saveRun(id, 'Tompel'), 'nobody is told to wait for it');
	database.prepare("UPDATE results SET state = 'held', player = NULL WHERE id = ?").run(id);
	assert.isNull(await saveRun(id, 'Tompel'));
	const { player } = database.prepare('SELECT player FROM results WHERE id = ?').get(id)!;
	assert.isNull(player, 'it is still nobody’s');
});

test('endless runs stand on boards of their own', async () => {
	tell('Tompel', 1, 900);
	tell('Tompel', 1, 5000, { endless: 1 });
	tell('Siti', 2, 7000, { endless: 1 });
	assert.deepEqual(await places('ever', 'keyboard', null), ['1 Tompel 900']);
	assert.deepEqual(await places(1, 'keyboard', null, true), ['1 Tompel 5000']);
	assert.deepEqual(await places('ever', 'keyboard', null, true), ['1 Siti 7000', '2 Tompel 5000']);
	const waits = database.prepare("UPDATE results SET state = 'held', player = NULL WHERE id = ?");
	waits.run(`run ${runs}`);
	assert.deepEqual(await saveRun(`run ${runs}`, 'Siti'), { place: 1, best: 7000, name: 'Siti' });
});

test('a player far down still finds their own row', async () => {
	for (let index = 1; index <= 130; index++) tell(`Teller ${index}`, index % 3, 1000 - index);
	const rows = await board('ever', 'keyboard', 'Teller 127');
	assert.lengthOf(rows, 101);
	assert.include(rows[100], { place: 127, name: 'Teller 127', you: true });
	assert.lengthOf(await board('ever', 'keyboard', 'Teller 5'), 100);
	assert.lengthOf(await board('ever', 'keyboard', null), 100);
});

test('a run belongs to whoever saves it first', async () => {
	tell('Tompel', 1, 900);
	tell('Siti', 1, 100);
	const wait = database.prepare(
		"UPDATE results SET state = 'held', player = NULL WHERE score = 900"
	);
	wait.run();
	const id = `run ${runs - 1}`;
	assert.isNull(await saveRun(id, 'Nobody')); // no such player
	const saved = await Promise.all([saveRun(id, 'Siti'), saveRun(id, 'Tompel')]);
	assert.deepEqual(saved, [{ place: 1, best: 900, name: 'Siti' }, null]);
	assert.isNull(await saveRun(id, 'Tompel'));
	assert.deepEqual(await saveRun(id, 'Siti'), saved[0]);
	assert.deepEqual(await places(1, 'keyboard', null), ['1 Siti 900']);
});

test('a strange run waits, and can be approved beside a better or worse one', async () => {
	tell('Siti', 1, 500);
	tell('Siti', 1, 900);
	const id = `run ${runs}`;
	database
		.prepare("UPDATE results SET state = 'held', player = NULL, strange = 1 WHERE id = ?")
		.run(id);
	assert.equal(await saveRun(id, 'Siti'), 'held');
	assert.deepEqual(await places(1, 'keyboard', null), ['1 Siti 500']);
	database.prepare("UPDATE results SET state = 'shown' WHERE id = ?").run(id);
	assert.deepEqual(await places(1, 'keyboard', null), ['1 Siti 900']);
});
