// How nights treat typists of different speeds and habits: node tools/balance.js
// What each charm is worth: node tools/balance.js charms
import { makeNight, seeded } from '../src/lib/game/nights.ts';
import {
	TICKS,
	CHARMS,
	newRun,
	step,
	choose,
	offered,
	type Charm,
	type Run
} from '../src/lib/game/rules.ts';
import { play, makeTypist } from '../src/lib/game/typists.ts';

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

/**
 * What each charm is worth: the same night by the same typist, once taking it as soon as it's offered
 * and once taking another one from the same offer.
 */
function charms() {
	for (const [endless, speeds, count] of [
		[false, [28, 40, 70, 100], 200],
		[true, [28, 40, 60, 80], 100]
	] as const) {
		console.log(`\n${endless ? 'endless' : 'until dawn'}, gain and margin, in percent`);
		console.log(`charm      ${speeds.map((speed) => `${speed} wpm`.padStart(11)).join('')}`);
		for (const charm of Object.keys(CHARMS) as Charm[]) {
			const gains = speeds.map((speed) => {
				const pairs = Array.from({ length: count }, (_, seed) => {
					const taken = telling(seed, { speed, endless, charm, take: true });
					return taken.charms.includes(charm)
						? [taken.score, telling(seed, { speed, endless, charm, take: false }).score]
						: null;
				}).filter((pair) => pair !== null);
				const without = mean(pairs.map(([, score]) => score));
				const differences = pairs.map(([first, second]) => first - second);
				const gain = mean(differences);
				const spread = Math.sqrt(mean(differences.map((one) => (one - gain) ** 2)));
				const margin = (1.96 * spread) / Math.sqrt(pairs.length);
				const percent = (value: number) => ((value / without) * 100).toFixed(0);
				return `${gain > 0 ? '+' : ''}${percent(gain)} ±${percent(margin)}`.padStart(11);
			});
			console.log(charm.padEnd(11) + gains.join(''));
		}
	}
}

function telling(
	seed: number,
	{ speed, endless, charm, take }: { speed: number; endless: boolean; charm: Charm; take: boolean }
) {
	const run = newRun(makeNight(5000 + seed), 'keyboard', endless);
	const typist = makeTypist({ speed, habit: 'chainer', seed });
	const random = seeded(seed + 31);
	while (run.phase !== 'over') {
		step(run);
		run.events.length = 0;
		if (offering(run)) {
			const cards = offered(run);
			const others = cards.filter((card) => card !== charm);
			const other = others[Math.floor(random() * others.length)];
			choose(run, take && cards.includes(charm) ? charm : other);
		}
		typist(run);
	}
	return run;
}
function offering(run: Run) {
	return run.phase === 'charm';
}
