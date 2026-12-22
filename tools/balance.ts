// How nights treat typists of different speeds and habits: node tools/balance.js
// What each charm is worth: node tools/balance.js charms
import { makeNight } from '../src/lib/game/nights.ts';
import { TICKS, CHARMS, type Charm } from '../src/lib/game/rules.ts';
import { play } from '../src/lib/game/typists.ts';

const nights = Array.from({ length: 40 }, (_, index) => makeNight(100 + index));
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
if (process.argv[2] === 'charms') charms();
else speeds();

function speeds() {
	for (const [pace, speeds] of [
		['keyboard', [20, 30, 40, 60, 80, 100]],
		['touch', [15, 20, 30, 40, 50]]
	] as const) {
		console.log(`\n${pace}\nspeed  habit    dawn   score  longest  sacks  minutes`);
		for (const speed of speeds)
			for (const habit of ['nearest', 'chainer'] as const) {
				const runs = nights.map((night, seed) => play(night, { speed, habit, seed, pace }));
				const column = (value: number, width: number, digits = 0) =>
					value.toFixed(digits).padStart(width);
				console.log(
					`${column(speed, 5)}  ${habit}  ${column(mean(runs.map((run) => +run.dawn)) * 100, 3)}% ` +
						`${column(mean(runs.map((run) => run.score)), 7)}  ${column(mean(runs.map((run) => run.longest)), 7, 1)}` +
						`  ${column(mean(runs.map((run) => run.sacks)), 5, 1)}  ${column(mean(runs.map((run) => run.tick)) / TICKS / 60, 7, 1)}`
				);
			}
	}
}

function charms() {
	// What each charm is worth: the average score of the runs that took it, against all of them.
	console.log('\ncharm       28 words a minute   40 words a minute   70 words a minute');
	const rows: Record<string, number[]> = {};
	for (const speed of [28, 40, 70]) {
		const runs = Array.from({ length: 300 }, (_, seed) =>
			play(makeNight(5000 + seed), { speed, habit: 'chainer', seed })
		);
		const all = mean(runs.map((run) => run.score));
		const spread = Math.sqrt(mean(runs.map((run) => (run.score - all) ** 2)));
		for (const charm of Object.keys(CHARMS) as Charm[])
			(rows[charm] ??= []).push(
				(mean(runs.filter((run) => run.charms.includes(charm)).map((run) => run.score)) / all - 1) *
					100
			);
		(rows['(spread)'] ??= []).push((spread / all) * 100);
	}
	for (const [charm, values] of Object.entries(rows))
		console.log(
			`${charm.padEnd(11)} ${values.map((value) => `${value.toFixed(0).padStart(16)}%`).join('   ')}`
		);
}
