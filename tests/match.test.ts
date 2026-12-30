import AxeBuilder from '@axe-core/playwright';
import {
	devices,
	expect,
	type Browser,
	type BrowserContext,
	type Page,
	type WebSocketRoute
} from '@playwright/test';
import { test } from './page.ts';

// Two browsers and the real server, on the server's own clock, so these take as long as they take.
// `?types=70` lets the page type by itself, which it only does here.
const HOME = '/harvest-watch';

test.skip(({ isMobile }) => isMobile, 'Everyone here brings a friend of their own');
test.describe.configure({ timeout: 90_000 });

async function invite(page: Page, types = 70) {
	await page.goto(`${HOME}?types=${types}`);
	await page.getByRole('button', { name: 'friend' }).click();
	const link = `http://${await page.getByText('?with=').textContent()}`;
	await expect(page.getByText('Waiting for your friend')).toBeVisible();
	return link;
}
/** Someone else, in a browser of their own. */
async function other(browser: Browser, like = {}) {
	const theirs = await browser.newContext(like);
	others.push(theirs);
	return theirs.newPage();
}
const others: BrowserContext[] = [];
// Or they'd play on behind every test that comes after, and slow it down.
test.afterEach(() => Promise.all(others.splice(0).map((one) => one.close())));
async function accept(friend: Page, link: string, types = 60) {
	await friend.goto(`${link}&types=${types}`);
	await expect(friend.getByRole('heading', { name: 'A friend is waiting' })).toBeVisible();
	await friend.getByRole('button', { name: "I'm ready" }).click();
}
const scoreOf = async (page: Page) =>
	Number((await page.locator('header .count .number').textContent())?.replace(/\D/g, ''));
const tellsOn = (page: Page, from = 0) =>
	expect.poll(() => scoreOf(page), { timeout: 30_000 }).toBeGreaterThan(from);

test('two friends begin together, and whoever leaves loses', async ({ page, browser }) => {
	const friend = await other(browser);
	await accept(friend, await invite(page));
	for (const one of [page, friend])
		await expect(one.getByText(/^You and your friend$/)).toBeVisible({ timeout: 10_000 });
	await Promise.all([tellsOn(page), tellsOn(friend)]);
	// A match can't be paused: the tale goes on behind the question.
	await friend.keyboard.press('Escape');
	await expect(friend.getByText('The tale goes on')).toBeVisible();
	await tellsOn(friend, await scoreOf(friend));
	await friend.getByRole('button', { name: 'Leave the match' }).click();
	await expect(friend).toHaveURL(/harvest-watch\/?$/);
	await expect(page.getByRole('heading', { name: 'The crowd stayed with you' })).toBeVisible();
	await expect(page.getByText('Your friend left before the end.')).toBeVisible();
	const before = Number(
		(await page.locator('.scores .number').first().textContent())!.replace(/\D/g, '')
	);
	await page.getByRole('button', { name: 'Tell it to the end' }).click();
	await tellsOn(page, before);
	// It's nobody's record, and nothing to continue.
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'Leave for the menu' }).click();
	await expect(page.getByRole('button', { name: 'play' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'continue' })).toHaveCount(0);
});

test('a slow line that breaks comes back, and so does a page that was reloaded', async ({
	page,
	browser
}) => {
	const lines: WebSocketRoute[] = [];
	let cut = false;
	const friend = await other(browser);
	// 150 milliseconds each way, which is Jakarta to the far side of the world.
	await friend.routeWebSocket('**/api/match/*', (line) => {
		if (cut) return void line.close();
		lines.push(line);
		const server = line.connectToServer();
		line.onMessage((said) => void setTimeout(() => server.send(said), 150));
		server.onMessage((said) => void setTimeout(() => line.send(said), 150));
		// Whatever was said before it closes still arrives.
		line.onClose(() => void setTimeout(() => server.close(), 200));
	});
	const link = await invite(page);
	await accept(friend, link);
	await Promise.all([tellsOn(page), tellsOn(friend)]);

	cut = true;
	await lines.at(-1)!.close();
	await expect(friend.getByText(/^Your connection is gone/)).toBeVisible();
	await expect(page.getByText('Your friend is reconnecting.')).toBeVisible({ timeout: 10_000 });
	await tellsOn(friend, await scoreOf(friend)); // unheard, they tell on
	cut = false;
	await expect(friend.getByText(/^Your connection is gone/)).toHaveCount(0, { timeout: 10_000 });
	await expect(page.getByText('Your friend is reconnecting.')).toHaveCount(0);

	const before = await scoreOf(friend);
	cut = true;
	await lines.at(-1)!.close();
	await tellsOn(friend, before + 100);
	// A reload while nobody hears them keeps what was typed, and typing goes on.
	const unheard = await scoreOf(friend);
	await friend.goto(link.replace('?', '?types=60&'));
	cut = false;
	await tellsOn(friend, unheard);
	await expect(page.getByText('Your friend is reconnecting.')).toHaveCount(0);
	await expect(page.getByRole('heading', { name: /crowd/ })).toHaveCount(0);
	// The server counted all of it.
	const last = await scoreOf(friend);
	await friend.waitForTimeout(1500);
	const leave = friend.getByRole('button', { name: 'Leave the match' });
	await expect(async () => {
		// It does nothing while an upgrade is chosen, and a second press would put the question away again.
		if (!(await leave.isVisible())) await friend.keyboard.press('Escape');
		await leave.click({ timeout: 5000 });
	}).toPass({ timeout: 30_000 });
	await expect(page.getByRole('heading', { name: 'The crowd stayed with you' })).toBeVisible();
	const theirs = (await page.locator('.scores .number').last().textContent())!.replace(/\D/g, '');
	expect(Number(theirs)).toBeGreaterThanOrEqual(last);
});

test('a link that leads nowhere says why', async ({ page, browser }) => {
	await page.goto(`${HOME}?with=nobody-is-here`);
	await page.getByRole('button', { name: "I'm ready" }).click();
	await expect(page.getByRole('heading', { name: 'This match is over' })).toBeVisible();
	await page.getByRole('button', { name: 'Invite a friend' }).click();
	const link = `http://${await page.getByText('?with=').textContent()}`;
	await expect(page.getByText('Waiting for your friend')).toBeVisible();

	const { viewport, hasTouch } = devices['iPhone 15'];
	const phone = await other(browser, { viewport, hasTouch });
	await phone.addInitScript(() => {
		const real = matchMedia;
		globalThis.matchMedia = (asked) => real(asked === '(pointer: coarse)' ? 'all' : asked);
	});
	await phone.goto(link);
	await phone.getByRole('button', { name: "I'm ready" }).click();
	await expect(
		phone.getByRole('heading', { name: 'Your friend plays with a keyboard' })
	).toBeVisible();
	await expect(page.getByText('Waiting for your friend')).toBeVisible();
});

test('the screens of a match meet level AA', async ({ page, browser }, { project }) => {
	test.skip(project.name !== 'chrome', 'Colors and names are the same everywhere');
	const meets = async (one: Page) => {
		await one.waitForTimeout(400); // the light has spread
		const { violations } = await new AxeBuilder({ page: one })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(violations.map(({ id, nodes }) => [id, nodes[0].html])).toEqual([]);
	};
	const link = await invite(page);
	await meets(page);
	const friend = await other(browser);
	await friend.goto(link);
	await meets(friend);
	await friend.getByRole('button', { name: "I'm ready" }).click();
	await expect(page.getByText(/^You and your friend$/)).toBeVisible({ timeout: 10_000 });
	await meets(page);
	await friend.keyboard.press('Escape');
	await friend.getByRole('button', { name: 'Leave the match' }).click();
	await expect(page.getByRole('heading', { name: 'The crowd stayed with you' })).toBeVisible();
	await meets(page);
});
