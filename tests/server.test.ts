import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { makeNight, nightAt, taleOf } from '../src/lib/game/nights.ts';
import { RULES } from '../src/lib/game/rules.ts';
import { play } from '../src/lib/game/typists.ts';
import { open, sign } from '../src/lib/server/tickets.ts';

// The built site with its real server code, and a local copy of the database.
const key = /^TICKET_KEY=(.+)$/m.exec(readFileSync('.dev.vars', 'utf8'))![1];
const minutesAgo = (minutes: number) => Date.now() - minutes * 60_000;
const handOut = async (began: number, seed = 39) => {
	const night = nightAt(Date.now());
	const ticket = { id: crypto.randomUUID(), night, seed, began, rules: RULES };
	return { night, seed, rules: RULES, ticket: await sign(ticket, key) };
};

test('the server hands out runs, and counts only what it can play again', async ({
	playwright,
	baseURL
}, { project }) => {
	test.skip(project.name !== 'chrome', 'No page is involved');
	const stranger = await playwright.request.newContext({ baseURL });
	expect((await stranger.post('/harvest-watch/api/runs')).status()).toBe(403);
	const request = await playwright.request.newContext({
		baseURL,
		extraHTTPHeaders: { Origin: baseURL! }
	});
	const begin = async () => (await request.post('/harvest-watch/api/runs')).json();
	const [first, second] = [await begin(), await begin()];
	expect(first).toMatchObject({ night: nightAt(Date.now()), rules: RULES });
	expect(first.seed).not.toBe(second.seed);
	expect(await open(first.ticket, key)).toMatchObject({ seed: first.seed, night: first.night });

	const finish = (data: unknown) => request.post('/harvest-watch/api/results', { data });
	const { ticket, night, seed } = await handOut(minutesAgo(20));
	const run = play(makeNight(seed, taleOf(night)), { speed: 60, habit: 'chainer', seed: 3 });
	const { pace, log } = run;
	const sent = await finish({ ticket, pace, log, score: 999_999 });
	expect(await sent.json()).toEqual({ score: run.score });
	// The same ticket again, with less in it: the first one stands.
	expect(await (await finish({ ticket, pace, log: [] })).json()).toEqual({ score: run.score });

	// This one was handed out a moment ago.
	expect((await finish({ ticket: first.ticket, pace, log: [] })).status()).toBe(422);
	expect((await finish({ ticket: `${ticket}x`, pace, log })).status()).toBe(400);
	expect((await finish({ ticket, pace, log: 'a'.repeat(70_000) })).status()).toBe(413);
});

test('the menu asks the server for a run', async ({ page }) => {
	const answer = page.waitForResponse('**/api/runs');
	await page.goto('/harvest-watch');
	expect((await answer).status()).toBe(201);
});

for (const [name, answers] of [
	['a run from the server is checked at the end', true],
	['a run without the server can still be played', false]
] as const)
	test(name, async ({ page }) => {
		await page.clock.install();
		await page.route('**/api/runs', async (route) =>
			answers ? route.fulfill({ json: await handOut(minutesAgo(20)) }) : route.abort()
		);
		await page.goto('/harvest-watch');
		await page.getByRole('button', { name: 'play' }).click();
		await page.clock.runFor(1100);
		await expect(page.getByText('Night')).toBeVisible();
		// Nobody types, so the granary is soon empty.
		await expect(async () => {
			await page.clock.runFor(8000);
			await expect(page.getByText('The granary is empty')).toBeVisible({ timeout: 50 });
		}).toPass();
		await expect(
			page.getByText(answers ? 'The Elder counted too' : "This one wasn't checked")
		).toBeVisible();
	});
