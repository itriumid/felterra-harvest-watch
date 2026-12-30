import { expect, type Page } from '@playwright/test';
import { passBotCheck } from './bot-check.ts';
import { test } from './page.ts';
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
	return {
		night,
		seed,
		rules: RULES,
		player: null as string | null,
		ticket: await sign('ticket', ticket, key)
	};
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
	expect(await open('ticket', first.ticket, key)).toMatchObject({
		seed: first.seed,
		night: first.night
	});

	const finish = (data: unknown) => request.post('/harvest-watch/api/results', { data });
	const { ticket, night, seed } = await handOut(minutesAgo(20));
	const run = play(makeNight(seed, taleOf(night)), { speed: 60, habit: 'chainer', seed: 3 });
	const { pace, log } = run;
	const sent = await finish({ ticket, pace, log, score: 999_999 });
	expect(await sent.json()).toMatchObject({ score: run.score });
	// The same ticket again, with less in it: the first one stands.
	expect(await (await finish({ ticket, pace, log: [] })).json()).toMatchObject({
		score: run.score
	});

	// An endless run counts as one, and only as one.
	const endless = play(makeNight(seed, taleOf(night)), {
		speed: 60,
		habit: 'chainer',
		seed: 3,
		endless: true
	});
	const long = { pace, log: endless.log, endless: true };
	const told = await finish({ ticket: (await handOut(minutesAgo(60))).ticket, ...long });
	expect(await told.json()).toMatchObject({ score: endless.score });

	// This one was handed out a moment ago.
	expect((await finish({ ticket: first.ticket, pace, log: [] })).status()).toBe(422);
	expect((await finish({ ticket: `${ticket}x`, pace, log })).status()).toBe(400);
	expect((await finish({ ticket, pace, log: 'a'.repeat(300_000) })).status()).toBe(413);
});

/**
 * Lets a test move the clock, drawing 12 pictures a second and not 60. The game still plays every step
 * in between. Without a graphics card, Safari takes a minute to draw a whole run.
 */
async function hurry(page: Page) {
	await page.clock.install();
	await page.addInitScript(() => {
		globalThis.requestAnimationFrame = (draw) =>
			window.setTimeout(() => draw(performance.now()), 80);
		globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
	});
}

/** Waits for the last screen to go dark: until then its buttons are found too, though they can't be used. */
const gone = (page: Page, left = 1) => expect(page.locator('section.panel')).toHaveCount(left);

/** Plays a run in which nobody types, so the granary is soon empty. */
async function lose(page: Page) {
	await page.clock.runFor(1100);
	await expect(page.getByText(/^Night \d+$/)).toBeVisible();
	await gone(page, 0);
	await expect(async () => {
		await page.clock.runFor(8000);
		await expect(page.getByText('The granary is empty')).toBeVisible({ timeout: 50 });
	}).toPass();
}

test('the menu asks the server for a run', async ({ page }) => {
	const answer = page.waitForResponse('**/api/runs');
	await page.goto('/harvest-watch');
	expect((await answer).status()).toBe(201);
});

test('the stage sets off at once, however long the server takes to hand out a run', async ({
	page
}) => {
	let answer = () => {};
	const asked = new Promise<void>((resolve) => (answer = resolve));
	await page.route('**/api/runs', async (route) => {
		await asked;
		await route.fulfill({ json: await handOut(minutesAgo(1)) });
	});
	await page.clock.install();
	await page.goto('/harvest-watch');
	const play = page.getByRole('button', { name: 'play' });
	await expect(play).toBeVisible();
	// The game gives up on the server after a second. On this clock that second never passes.
	await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 10_000); // slow machines need a while to ask
	await play.click();
	await page.clock.runFor(500);
	await expect(page.getByRole('heading', { name: 'Harvest Watch' })).toHaveCount(0);
	await expect(page.getByRole('navigation', { name: 'Menu' })).toHaveCount(0);
	// The menu is gone, so its words lead nowhere anymore.
	await page.keyboard.type('learn');
	answer();
	await page.clock.resume();
	await expect(page.getByText(/^Night \d+$/)).toBeVisible();
	await gone(page, 0);
	await expect(page.getByRole('button', { name: 'Skip' })).toHaveCount(0);
});

test('whoever leaves for the library while a run is on its way finds the menu again', async ({
	page
}) => {
	let answer = () => {};
	const asked = new Promise<void>((resolve) => (answer = resolve));
	await page.route('**/api/runs', async (route) => {
		await asked;
		await route.fulfill({ json: await handOut(minutesAgo(1)) });
	});
	const play = page.getByRole('button', { name: 'Play', exact: true });
	await page.clock.install();
	await page.goto('/harvest-watch/wiki');
	await page.getByRole('link', { name: 'Back to the game' }).click();
	await expect(play).toBeVisible();
	// As above: the run can't come before it's allowed to.
	await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 10_000); // slow machines need a while to ask
	await play.click();
	await page.clock.runFor(100);
	await page.goBack();
	await page.getByRole('link', { name: 'Back to the game' }).click();
	// Changing pages takes a tick of the clock, and far less than the wait for the server.
	await expect(async () => {
		await page.clock.runFor(10);
		await expect(play).toBeVisible({ timeout: 100 });
	}).toPass({ timeout: 5000 });
	answer();
	await page.clock.resume();
	// The run that was given up doesn't come after all, and the menu listens again.
	await page.keyboard.type('learn');
	await expect(page.getByRole('button', { name: 'Skip' })).toBeVisible();
});

for (const [name, answers] of [
	['a run from the server is checked at the end', true],
	['a run without the server can still be played', false]
] as const)
	test(name, async ({ page, forgive }) => {
		if (!answers) forgive(/Failed to load resource|api\/runs/);
		await hurry(page);
		await page.route('**/api/runs', async (route) =>
			answers ? route.fulfill({ json: await handOut(minutesAgo(20)) }) : route.abort()
		);
		await page.goto('/harvest-watch');
		await page.getByRole('button', { name: 'play' }).click();
		await lose(page);
		await expect(
			page.getByText(answers ? 'Put it on the board' : "This one wasn't checked")
		).toBeVisible();
	});

test("a run that was left is nobody else's to put on the board", async ({ page }) => {
	await hurry(page);
	await page.route('**/api/runs', async (route) =>
		route.fulfill({ json: await handOut(minutesAgo(20)) })
	);
	// It was handed out to someone who has signed out since.
	const { night, seed, rules, ticket } = await handOut(minutesAgo(20));
	const left = {
		...{ id: 7, tab: 7, rules, night, seed, pace: 'keyboard', endless: false, tick: 0 },
		...{ log: [], scene: 0, score: 0, ranked: { night, seed, rules, ticket, player: 'Tompel' } }
	};
	await page.goto('/harvest-watch');
	await page.evaluate(
		(run) => (localStorage['harvest-watch:unfinished'] = JSON.stringify(run)),
		left
	);
	await page.reload();
	await page.getByRole('button', { name: 'continue' }).click();
	await page.clock.runFor(1100);
	await page.getByRole('button', { name: 'Carry on' }).click();
	await lose(page);
	await expect(page.getByRole('button', { name: 'Put it on the board' })).toBeVisible();
	expect(await page.evaluate(() => localStorage['harvest-watch:unfinished'])).toBe('null');
});

test('a page older than the game says so, and renews itself at the menu', async ({
	page,
	forgive
}) => {
	forgive(/status of 422/);
	await hurry(page);
	await page.route('**/api/runs', async (route) =>
		route.fulfill({ json: await handOut(minutesAgo(20)) })
	);
	await page.route('**/api/results', (route) => route.fulfill({ status: 422, json: {} }));
	await page.goto('/harvest-watch');
	await page.getByRole('button', { name: 'play' }).click();
	await page.route('**/_app/version.json', (route) => route.fulfill({ json: { version: 'new' } }));
	await lose(page);
	await expect(page.getByText('The game was updated while you played')).toBeVisible();
	await page.unroute('**/_app/version.json');
	let asked = 0;
	await page.route('**/_app/version.json', (route) =>
		asked++ ? route.continue() : route.fulfill({ json: { version: 'new' } })
	);
	const reloaded = page.waitForEvent('load');
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	await reloaded;
	await expect(page.getByRole('heading', { name: 'Harvest Watch' })).toBeVisible();
});

test('a page older than the game waits for its last run to be saved', async ({ page }) => {
	await hurry(page);
	await passBotCheck(page);
	await page.route('**/api/runs', async (route) =>
		route.fulfill({ json: { ...(await handOut(minutesAgo(20))), player: 'Tompel' } })
	);
	await page.route('**/api/results', (route) => route.fulfill({ json: { score: 0 } }));
	let answer = () => {};
	const held = new Promise<void>((resolve) => (answer = resolve));
	await page.route('**/api/board', async (route) => {
		await held;
		await route.fulfill({ json: { place: 1, best: 10, name: 'Tompel' } });
	});
	await page.goto('/harvest-watch');
	await page.getByRole('button', { name: 'play' }).click();
	let asked = 0;
	await page.route('**/_app/version.json', (route) => {
		asked++;
		return route.fulfill({ json: { version: 'new' } });
	});
	const saving = page.waitForRequest('**/api/board');
	await lose(page);
	await saving;
	let loads = 0;
	page.on('load', () => loads++);
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	await expect.poll(() => asked).toBeGreaterThan(0);
	await page.waitForTimeout(300);
	expect(loads).toBe(0);
	answer();
	await expect.poll(() => loads).toBe(1);
});

test("a problem that isn't ours is never shown word for word", async ({ page }) => {
	await hurry(page);
	await page.route('**/api/runs', async (route) =>
		route.fulfill({ json: { ...(await handOut(minutesAgo(20))), player: 'Tompel' } })
	);
	await page.route('https://challenges.cloudflare.com/**', (route) =>
		route.fulfill({
			contentType: 'text/javascript',
			body: `turnstile = { render() { throw new Error('[Cloudflare Turnstile] Invalid sitekey') }, remove() {} }`
		})
	);
	await page.goto('/harvest-watch');
	await page.getByRole('button', { name: 'play' }).click();
	await lose(page);
	await expect(page.getByText('Something went wrong. Please try again.')).toBeVisible();
	await expect(page.getByText('sitekey')).toHaveCount(0);
});

/** Lends Chrome a passkey device that always says yes. */
async function lendPasskeys(page: Page) {
	const devtools = await page.context().newCDPSession(page);
	await devtools.send('WebAuthn.enable');
	const { authenticatorId } = await devtools.send('WebAuthn.addVirtualAuthenticator', {
		options: {
			protocol: 'ctap2',
			transport: 'internal',
			hasResidentKey: true,
			hasUserVerification: true,
			isUserVerified: true,
			automaticPresenceSimulation: true
		}
	});
	return { devtools, authenticatorId };
}

/** The six words on the leaf that's shown now. */
const wordsOn = (page: Page) => page.locator('section.panel:not([inert]) li').allTextContents();

test('a player makes a passkey, stands on the board, and comes back to it', async ({
	page,
	playwright,
	baseURL,
	forgive
}, { project }) => {
	test.skip(project.name !== 'chrome', 'Only Chrome lends tests a passkey');
	forgive(/status of (409|422)/); // names that are refused on purpose
	await lendPasskeys(page);
	await passBotCheck(page);
	const name = `Crow${Date.now().toString(36)}`;
	const night = nightAt(Date.now());
	const [poor, good] = [35, 80].map((speed) =>
		play(makeNight(39, taleOf(night)), { speed, habit: 'chainer', seed: 3, loose: 0.7 })
	);
	expect(good.score).toBeGreaterThan(poor.score);

	// The page sends its own short run; these stand in for it, so there's a score worth showing.
	const runs = [poor, good, poor];
	let player: string | null = null;
	await page.route('**/api/runs', async (route) =>
		route.fulfill({ json: { ...(await handOut(minutesAgo(20))), player } })
	);
	await page.route('**/api/results', (route) =>
		route.continue({
			postData: JSON.stringify({ ...route.request().postDataJSON(), log: runs.shift()!.log })
		})
	);
	const row = page.locator('section.panel:not([inert]) tr.you');

	await hurry(page);
	await page.goto('/harvest-watch');
	await page.getByRole('button', { name: 'play' }).click();
	await lose(page);
	// Anyone can look at the board, and the run is still there afterward.
	await page.getByRole('button', { name: 'See the board' }).click();
	await expect(page.getByRole('heading', { name: "Tonight's best tellers" })).toBeVisible();
	await expect(row).toHaveCount(0);
	await page.getByRole('button', { name: 'Back to your run' }).click();
	await page.clock.runFor(3000);
	await gone(page);
	await page.getByRole('button', { name: 'Put it on the board' }).click();
	await page.getByLabel('Your name on the board').fill('admin');
	await page.getByRole('button', { name: 'Save with a passkey' }).click();
	await expect(page.getByRole('alert')).toHaveText('Please choose another name.');
	await page.getByLabel('Your name on the board').fill(name);
	await page.getByRole('button', { name: 'Save with a passkey' }).click();
	await expect(page.getByRole('heading', { name: 'A leaf to keep' })).toBeVisible();
	await page.getByRole('button', { name: 'Done' }).click();
	await page.clock.runFor(200);
	await expect(page.getByText(`${name}, you're number`)).toBeVisible();
	await page.getByRole('button', { name: 'See the board' }).click();
	await expect(row).toContainText(poor.score.toLocaleString('en-US'));

	// The next runs go up by themselves, but only the best one stays.
	player = name;
	for (const shown of [good, good]) {
		await page.getByRole('button', { name: 'Back to your run' }).click();
		await page.clock.runFor(3000);
		await gone(page);
		await page.getByRole('button', { name: 'Tell it again' }).click();
		await lose(page);
		await page.clock.runFor(200);
		await expect(page.getByText(`${name}, you're number`)).toBeVisible();
		await page.getByRole('button', { name: 'See the board' }).click();
		await expect(row).toContainText(shown.score.toLocaleString('en-US'));
		await expect(page.getByRole('cell', { name })).toHaveCount(1);
	}

	await page.getByRole('button', { name: 'Sign out' }).click();
	await expect(row).toHaveCount(0);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await page.getByRole('button', { name: 'I have a passkey' }).click();
	await expect(row).toContainText(name);

	// Tonight is part of all time.
	await gone(page);
	await page.getByText('All time', { exact: true }).click();
	await expect(page.getByRole('heading', { name: 'The best tellers of all time' })).toBeVisible();
	await expect(row).toContainText(good.score.toLocaleString('en-US'));
	await page.getByText('Tonight', { exact: true }).click();
	await expect(page.getByRole('heading', { name: "Tonight's best tellers" })).toBeVisible();
	await expect(row).toContainText(name);

	// Another name, for the same player and the same run.
	const other = name.replace('Crow', 'Heron');
	const change = async (to: string) => {
		await page.getByRole('button', { name: 'Change name' }).click();
		await page.getByLabel('Your name on the board').fill(to);
		await page.getByRole('button', { name: 'Save', exact: true }).click();
	};
	await change(other);
	await expect(row).toContainText(other);
	await expect(row).toContainText(good.score.toLocaleString('en-US'));
	await expect(page.getByRole('cell', { name })).toHaveCount(0);
	await page.getByRole('button', { name: 'Sign out' }).click();
	// The old name is free. Whoever takes it can't take the new one too.
	await page.getByRole('button', { name: 'Sign in' }).click();
	await page.getByLabel('Your name on the board').fill(name);
	await page.getByRole('button', { name: 'Save with a passkey' }).click();
	await page.getByRole('button', { name: 'Done' }).click();
	await change(other.toUpperCase());
	await expect(page.getByRole('alert')).toHaveText('That name is taken.');

	// Nobody else can take the name, or put anything up without signing in.
	const stranger = await playwright.request.newContext({
		baseURL,
		extraHTTPHeaders: { Origin: baseURL! }
	});
	const same = name.toUpperCase().replace('O', '0');
	const token = 'XXXX.DUMMY.TOKEN.XXXX';
	const taken = await stranger.post('/harvest-watch/api/join', { data: { name: same, token } });
	expect(taken.status()).toBe(409);
	// Nor does a script get a name without the bot check.
	const unproven = await stranger.post('/harvest-watch/api/join', {
		data: { name: 'SomeScript' }
	});
	expect(unproven.status()).toBe(403);
	const { ticket } = await handOut(minutesAgo(20));
	const saved = await stranger.post('/harvest-watch/api/board', { data: { ticket, token: 'x' } });
	expect(saved.status()).toBe(401);
	const renamed = await stranger.post('/harvest-watch/api/name', { data: { name: 'Nobody' } });
	expect(renamed.status()).toBe(401);
});

test('six words bring back a player whose passkey is lost, once', async ({
	page,
	playwright,
	baseURL,
	forgive
}, { project }) => {
	test.skip(project.name !== 'chrome', 'Only Chrome lends tests a passkey');
	forgive(/status of 422/); // words that are refused on purpose
	const { devtools, authenticatorId } = await lendPasskeys(page);
	await passBotCheck(page);
	const name = `Toad${Date.now().toString(36)}`;
	const lost = async (words: string) => {
		await page.getByRole('button', { name: 'Sign in' }).click();
		await page.getByRole('button', { name: 'I lost my passkey' }).click();
		await page.getByLabel('Type the six words on your leaf').fill(words);
		await page.getByRole('button', { name: 'Make a new passkey' }).click();
	};
	const leaf = page.getByRole('heading', { name: 'A leaf to keep' });
	const done = () => page.getByRole('button', { name: 'Done' }).click();

	await page.goto('/harvest-watch');
	await page.getByRole('button', { name: 'board' }).click();
	await page.getByRole('button', { name: 'Sign in' }).click();
	await page.getByLabel('Your name on the board').fill(name);
	await page.getByRole('button', { name: 'Save with a passkey' }).click();
	await expect(leaf).toBeVisible();
	const first = await wordsOn(page);
	expect(first).toHaveLength(6);
	const saved = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Save as a picture' }).click();
	expect((await saved).suggestedFilename()).toBe(`harvest-watch-recovery-${name}.png`);
	await done();
	await expect(page.getByText(`You're ${name}.`)).toBeVisible();

	// Another device that's still signed in, and then the passkey is gone.
	const elsewhere = await playwright.request.newContext({
		baseURL,
		extraHTTPHeaders: { Origin: baseURL! },
		storageState: await page.context().storageState()
	});
	const whoElsewhere = async () =>
		(await (await elsewhere.get('/harvest-watch/api/board?pace=keyboard')).json()).player;
	expect(await whoElsewhere()).toBe(name);
	await devtools.send('WebAuthn.clearCredentials', { authenticatorId });
	await page.getByRole('button', { name: 'Sign out' }).click();
	await expect(page.getByText(`You're ${name}.`)).toHaveCount(0);

	await lost([...first].reverse().join(' '));
	await expect(page.getByRole('alert')).toContainText("We don't know those six words.");
	await page.getByLabel('Type the six words on your leaf').fill(first.join(', ').toUpperCase());
	await page.getByRole('button', { name: 'Make a new passkey' }).click();
	await expect(leaf).toBeVisible();
	const second = await wordsOn(page);
	expect(second).not.toEqual(first);
	await done();
	await expect(page.getByText(`You're ${name}.`)).toBeVisible();

	// Every sign-in from before has ended, for reading and for changing anything.
	expect(await whoElsewhere()).toBeNull();
	const renamed = await elsewhere.post('/harvest-watch/api/name', { data: { name: 'Thief' } });
	expect(renamed.status()).toBe(401);

	// New words, for whoever still has their passkey. The ones before stop working, used or not.
	await page.getByRole('button', { name: 'Recovery words' }).click();
	let answer = () => {};
	const held = new Promise<void>((resolve) => (answer = resolve));
	await page.route('**/api/words', async (route) => {
		await held;
		await route.continue();
	});
	const making = page.waitForRequest('**/api/words');
	await page.getByRole('button', { name: 'Get a new leaf' }).click();
	await making;
	// Leaving now would leave them with neither the old words nor the new ones.
	await expect(page.getByRole('button', { name: 'Not now' })).toBeDisabled();
	answer();
	await expect(leaf).toBeVisible();
	const third = await wordsOn(page);
	await done();
	for (const [words, status] of [
		[first, 422],
		[second, 422],
		[third, 200]
	] as const) {
		const data = { words: words.join(' '), token: 'XXXX.DUMMY.TOKEN.XXXX' };
		expect((await elsewhere.post('/harvest-watch/api/recover', { data })).status()).toBe(status);
	}
	const unproven = await elsewhere.post('/harvest-watch/api/recover', {
		data: { words: third.join(' ') }
	});
	expect(unproven.status()).toBe(403);
});
