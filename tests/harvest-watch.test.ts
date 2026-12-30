import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { makeNight, TALES } from '../src/lib/game/nights.ts';
import { newRun, RULES, step, type Pace } from '../src/lib/game/rules.ts';
import { passBotCheck } from './bot-check.ts';
import { test as base } from './page.ts';

// These tests are about the page, and all of them share one address, which the server only answers so
// often. An answer without a run is one the page plays on without.
const test = base.extend<{ alone: void }>({
	alone: [
		async ({ page }, use) => {
			await page.route('**/api/runs', (route) => route.fulfill({ status: 201, json: {} }));
			await use();
		},
		{ auto: true }
	]
});

const night = makeNight(1, TALES[0]);
/** The word the first guest brings. */
const firstWord = (() => {
	const run = newRun(night);
	while (!run.guests.length) step(run);
	return run.guests[0].word;
})();
const panel = (page: Page) => page.locator('section.panel');
const heading = (page: Page) => page.getByRole('heading', { name: 'Harvest Watch' });

/** Opens the game with fixed words, once it listens. */
async function open(page: Page, query = '?seed=1&night=1') {
	await page.goto(`/harvest-watch${query}`);
	await page.evaluate(() => document.fonts.ready);
	await expect(page.locator('html')).toHaveJSProperty('nodeName', 'HTML');
	// The canvas is given its size when the game starts.
	await expect
		.poll(() => page.locator('canvas[data-stage]').evaluate((one: HTMLCanvasElement) => one.width))
		.not.toBe(300);
}

/** Gives the page another size, and waits until the stage has it too: the names on the map go by the stage. */
async function resize(page: Page, width: number, height: number) {
	await page.setViewportSize({ width, height });
	await expect
		.poll(() =>
			page.locator('canvas[data-stage]').evaluate((one: HTMLCanvasElement) => {
				const density = Math.min(2, devicePixelRatio);
				return [
					document.documentElement.clientWidth,
					one.width - Math.round(one.clientWidth * density),
					one.height - Math.round(one.clientHeight * density)
				];
			})
		)
		.toEqual([width, 0, 0]);
}

/** Types on whichever keyboard this device plays with. */
async function say(page: Page, word: string, phone: boolean) {
	for (const letter of word)
		if (phone) await page.getByRole('button', { name: letter, exact: true }).tap();
		else await page.keyboard.press(letter);
}
/** How red the sky is, above everything that stands in the village. An empty stage has nothing there. */
const sky = (page: Page) =>
	page.locator('canvas[data-stage]').evaluate((one: HTMLCanvasElement) => {
		const above = one.getContext('2d')!.getImageData(one.width / 2, one.height / 10, 1, 1);
		return above.data[0];
	});
/** Waits until everything on the way to its place has arrived. */
const arrived = (page: Page) =>
	expect
		.poll(() =>
			page
				.locator('section.panel')
				.evaluateAll(
					(panels) =>
						panels
							.flatMap((one) => one.getAnimations({ subtree: true }))
							.filter((one) => one.effect!.getComputedTiming().endTime !== Infinity).length
				)
		)
		.toBe(0);
const press = (page: Page, name: string, phone: boolean) => {
	const button = page.getByRole('button', { name });
	return phone ? button.tap() : button.click();
};

test('the title names the game, and no night', async ({ page }) => {
	await open(page);
	await expect(heading(page)).toBeVisible();
	await expect(page.getByText('New here?')).toBeVisible();
	await expect(page.getByText('A Felterra game by Itrium')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Itrium' })).toBeVisible();
	await expect(page.getByText(/Night \d/)).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'records' })).toHaveCount(0);
});

test('the lesson teaches a chain, and leads back to the menu', async ({ page, isMobile }) => {
	await open(page);
	await press(page, 'learn', isMobile);
	await expect(page.getByRole('status')).toContainText('Type reed');
	await say(page, 'reed', isMobile);
	await say(page, 'owl', isMobile);
	await expect(page.getByRole('status')).toContainText('it ends the chain');
	for (const word of ['duck', 'kite', 'eel']) await say(page, word, isMobile);
	await expect(page.getByText('Chain of 4')).toBeVisible();
	await press(page, 'Back to the menu', isMobile);
	await expect(heading(page)).toBeVisible();
	await expect(page.getByText('New here?')).toHaveCount(0);
	await press(page, 'learn', isMobile);
	await press(page, 'Skip', isMobile);
	await expect(heading(page)).toBeVisible();
});

test('a word scores, and a pause stops everything', async ({ page, isMobile }) => {
	await open(page);
	await press(page, 'play', isMobile);
	await expect(page.getByText('Night 1')).toBeVisible();
	await expect(page.getByText(TALES[0].title)).toBeVisible();
	const word = firstWord;
	const score = page.locator('.count b');
	// Letters typed before the first guest walks in do nothing, and on a slow machine that takes a
	// while: the game slows down there instead of skipping ahead.
	await expect(async () => {
		await say(page, word, isMobile);
		await expect(score).toHaveText(String(word.length * 10), { timeout: 250 });
	}).toPass({ timeout: 20_000 });
	await press(page, 'Pause and menu', isMobile);
	await expect(page.getByRole('heading', { name: 'The lamp is waiting' })).toBeVisible();
	await press(page, 'Carry on', isMobile);
	await expect(panel(page)).toHaveCount(0);
	await press(page, 'Pause and menu', isMobile);
	await press(page, 'Leave for the menu', isMobile);
	await expect(heading(page)).toBeVisible();
	await expect(page.getByText(/Night \d/)).toHaveCount(0);
});

test('the stage is lit while the game loads, and the menu waits until it answers', async ({
	page
}) => {
	let arrive = () => {};
	const held = new Promise<void>((resolve) => (arrive = resolve));
	await page.route(/\.(js|woff2?)$/, async (route) => {
		await held;
		await route.continue();
	});
	await page.goto('/harvest-watch?seed=1&night=1', { waitUntil: 'commit' });
	await expect(heading(page)).toBeVisible();
	await expect(page.getByRole('status')).toContainText('Lighting the lamp');
	await expect(page.getByRole('button', { name: 'play' })).toBeHidden();
	await expect(page.locator('canvas[data-stage]')).toHaveCSS('background-image', /radial-gradient/);
	arrive();
	await expect(page.getByRole('button', { name: 'play' })).toBeVisible();
	await expect(page.getByRole('status')).toHaveCount(0);
});

test('the game starts before its typefaces arrive', async ({ page }) => {
	await page.route(/\.woff2?$/, () => {}); // never answered
	await page.goto('/harvest-watch?seed=1&night=1', { waitUntil: 'commit' });
	await expect(page.getByRole('button', { name: 'play' })).toBeVisible();
	await expect.poll(() => sky(page)).toBeGreaterThan(200);
});

test('the game starts without its title typeface', async ({ page, isMobile }) => {
	// A file that isn't a font. A missing one would log an error, which fails every test here.
	await page.route(/skranji.*woff/, (route) => route.fulfill({ body: 'not a font' }));
	await open(page);
	await press(page, 'play', isMobile);
	await expect(async () => {
		await say(page, firstWord, isMobile);
		await expect(page.locator('.count b')).not.toHaveText('0', { timeout: 250 });
	}).toPass({ timeout: 20_000 });
});

test('what a menu word means comes up on hover, on focus and when held', async ({
	page,
	isMobile
}) => {
	await open(page);
	const tip = page.getByRole('tooltip');
	const endless = page.getByRole('button', { name: 'endless' });
	await expect(tip).toHaveCount(0);
	await expect(endless).toHaveAccessibleDescription(/until the granary is empty/);
	if (isMobile) {
		await endless.dispatchEvent('pointerdown', { pointerType: 'touch' });
		await expect(tip).toContainText('until the granary is empty');
		await expect(tip).toBeInViewport({ ratio: 1 });
		await endless.dispatchEvent('pointerup', { pointerType: 'touch' });
		await endless.dispatchEvent('click');
		await expect(heading(page), 'letting go chooses nothing').toBeVisible();
		await endless.tap();
		await expect(heading(page)).toHaveCount(0);
		return;
	}
	await endless.hover();
	await expect(tip).toContainText('until the granary is empty');
	await tip.hover();
	await page.waitForTimeout(300);
	await expect(tip, 'the mouse can rest on it').toBeVisible();
	await page.keyboard.press('Escape');
	await expect(tip).toHaveCount(0);
	await page.mouse.move(2, 2);
	for (let steps = 0; steps < 3; steps++) await page.keyboard.press('ArrowDown');
	await expect(tip).toContainText('how a chain works');
	// The mouse passing by doesn't take it from the keyboard.
	await page.getByRole('button', { name: 'learn' }).hover();
	await page.mouse.move(2, 2);
	await page.waitForTimeout(300);
	await expect(tip).toContainText('how a chain works');
	// Nor does the keyboard leaving take it from the mouse.
	await page.getByRole('button', { name: 'learn' }).hover();
	await page.waitForTimeout(300);
	await page.evaluate(() => (document.activeElement as HTMLElement).blur());
	await expect(tip).toContainText('how a chain works');
	await page.mouse.move(2, 2);
	await expect(tip).toHaveCount(0);

	// Escape puts it away without carrying on a stopped game.
	await page.keyboard.type('play');
	await expect(page.getByText('Night 1')).toBeVisible();
	await page.keyboard.press('Escape');
	const paused = page.getByRole('heading', { name: 'The lamp is waiting' });
	await expect(paused).toBeVisible();
	await page.getByRole('button', { name: 'Music' }).hover();
	await expect(tip).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(tip).toHaveCount(0);
	await expect(paused).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(paused).toHaveCount(0);
});

test('the wiki opens from the menu, and leads back', async ({ page, isMobile }) => {
	await open(page);
	if (isMobile) await page.getByRole('link', { name: 'wiki' }).tap();
	else await page.keyboard.type('wiki');
	await expect(page.getByRole('heading', { name: 'Harvest Watch wiki' })).toBeVisible();
	const gong = page.getByRole('button', { name: 'The Gong' });
	await expect(gong).toHaveAttribute('aria-expanded', 'false');
	await gong.click();
	await expect(gong).toHaveAttribute('aria-expanded', 'true');
	await expect(page.locator('#about-gong')).toBeInViewport();
	await expect(page.locator('#about-scarecrow')).toBeHidden();
	await expect(page).toHaveURL(/wiki#gong$/);
	await page.reload();
	await expect(page.locator('#about-gong')).toBeInViewport();
	const wider = await page
		.locator('.wiki')
		.evaluate((wiki) => wiki.scrollWidth - document.documentElement.clientWidth);
	expect(wider).toBeLessThanOrEqual(0);
	await page.getByRole('link', { name: 'Back to the game' }).click();
	await expect(page).toHaveURL(/harvest-watch\/?$/);
	// The address changes before the page does, and the wiki has a "Fair play" of its own.
	await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
	await expect(heading(page)).toBeVisible();
});

test('the book that is open shows when the keyboard is on it', async ({ page }) => {
	await page.goto('/harvest-watch/wiki');
	const book = page.locator('.bundle').first();
	await book.focus();
	if ((await book.getAttribute('aria-expanded')) !== 'true') await page.keyboard.press('Enter');
	await expect(book).toHaveAttribute('aria-expanded', 'true');
	await page.keyboard.press('Shift+Tab');
	await book.focus();
	// Cream on the dark wall, and not the book's own dark ink.
	await expect(book).toHaveCSS('outline-color', 'rgb(255, 243, 220)');
});

test('a scroll that arrives after leaving the library does no harm', async ({ page }) => {
	await page.goto('/harvest-watch/wiki');
	const library = (await page.locator('.wiki').elementHandle())!;
	await page.getByRole('link', { name: 'Back to the game' }).click();
	await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
	expect(await library.evaluate((one) => one.isConnected)).toBe(false);
	// Every test fails on an error in the page.
	await library.evaluate((one) => one.dispatchEvent(new Event('scroll')));
});

test('the wiki meets level AA', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/harvest-watch/wiki#swarm');
	await expect(page.locator('#about-swarm')).toBeVisible();
	const { violations } = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
		.analyze();
	expect(
		violations.map((one) => `${one.id}: ${one.nodes.map((node) => node.target).join(', ')}`)
	).toEqual([]);
});

test('menus and cards can be typed, and walked with the arrows', async ({ page, isMobile }) => {
	test.skip(isMobile, 'Phones tap');
	await open(page);
	await page.keyboard.press('ArrowDown');
	await expect(page.getByRole('button', { name: 'friend' })).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(page.getByRole('button', { name: 'endless' })).toBeFocused();
	await page.keyboard.type('play');
	await expect(page.getByText('Night 1')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('heading', { name: 'The lamp is waiting' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(panel(page)).toHaveCount(0);

	await open(page, '?seed=1&auto=60&from=99999&charm');
	await expect(page.locator('.offer')).toHaveCount(3);
	await page.keyboard.press('ArrowRight');
	await page.keyboard.type(night.offers[1]);
	await expect(panel(page)).toHaveCount(0);
	await expect(page.getByText(/^Night \d+$/)).toBeVisible();
});

test('a card can be tapped', async ({ page, isMobile }) => {
	await open(page, `?seed=1&auto=40&from=99999&charm${isMobile ? '&touch' : ''}`);
	const card = page.locator('.offer').nth(2);
	await (isMobile ? card.tap() : card.click());
	await expect(panel(page)).toHaveCount(0);
});

test('an upgrade says what it does, beside the granary and on the pause screen', async ({
	page,
	isMobile
}) => {
	const kit = '&kit=gong,lantern,knot,saga';
	await open(page, `?seed=1&auto=40&from=99999&charm${kit}${isMobile ? '&touch' : ''}`);
	const card = page.locator('.offer').first();
	const taken = await card.locator('b').innerText();
	await (isMobile ? card.tap() : card.click());
	const mine = page.getByRole('group', { name: 'Your upgrades' });
	await expect(mine.getByRole('button')).toHaveCount(5);
	const tip = page.locator('[role="tooltip"]:visible');
	// The first and the last stand nearest the edges.
	for (const [name, says] of [
		['Firefly Lantern', 'Always at work'],
		[taken, taken]
	]) {
		const emblem = mine.getByRole('button', { name });
		await (isMobile ? emblem.tap() : emblem.hover());
		await expect(tip).toContainText(name);
		await expect(tip).toContainText(says);
		const { x, width } = (await tip.boundingBox())!;
		expect(x).toBeGreaterThanOrEqual(0);
		expect(x + width).toBeLessThanOrEqual(page.viewportSize()!.width);
		// The next letter puts it away, so it never lies over the words for long.
		if (isMobile) await page.getByRole('button', { name: 'q', exact: true }).tap();
		else await page.keyboard.press('q');
		await expect(tip).toHaveCount(0);
		if (!isMobile) await page.mouse.move(2, 2);
	}
	await press(page, 'Pause and menu', isMobile);
	const list = page.getByRole('list', { name: 'Your upgrades' });
	await expect(list.getByRole('listitem')).toHaveCount(5);
	await expect(list).toContainText('Forgives one broken chain in every scene.');
	await expect(page.getByRole('button', { name: 'Carry on' })).toBeInViewport();
	await press(page, 'Carry on', isMobile);
	await expect(list).toHaveCount(0);
});

test('screens come and go with the village, and nobody waits for them', async ({
	page,
	isMobile
}) => {
	await page.route('**/api/board*', (route) =>
		route.fulfill({ json: { night: 1, player: null, rows: [] } })
	);
	await passBotCheck(page); // signing in loads it
	await open(page);
	// The menu on its way out can't be pressed or read out, and the next screen is there at once.
	await press(page, 'board', isMobile);
	await expect(page.getByRole('heading', { name: "Tonight's best tellers" })).toBeVisible();
	await expect(page.locator('section.panel:not([inert])')).toHaveCount(1);
	await expect(panel(page)).toHaveCount(1);
	// What's said over the stage is on a cloth. Once lit it's a light one, and nothing on it is cut off.
	await press(page, 'Sign in', isMobile);
	await expect(page.locator('.cloth')).toBeVisible();
	await expect(page.locator('section.panel:not([inert])')).toHaveCount(1);
	await expect(page.locator('.lamplit')).toHaveCount(0);
	const cloth = await page
		.locator('.cloth')
		.evaluate((one) => getComputedStyle(one, '::after').backgroundImage);
	expect(cloth).toContain('rgb(253, 234, 189)');
	await press(page, 'Not now', isMobile);
	await press(page, 'Back to the menu', isMobile);
	await expect(heading(page)).toBeVisible();
	if (isMobile) return;
	// A screen that comes back before it's gone is a new one, and not the old one turning around.
	const same = await page.evaluate(async () => {
		const shown = () => document.querySelector<HTMLElement>('section.panel:not([inert])')!;
		const type = (word: string) => {
			for (const key of word) dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
		};
		const frame = () => new Promise(requestAnimationFrame);
		// A slow computer could be done pulling it away before anyone looks, so that waits.
		const { animate } = Element.prototype;
		const waiting: Animation[] = [];
		Element.prototype.animate = function (...how) {
			const one = animate.apply(this, how);
			one.pause();
			waiting.push(one);
			return one;
		};
		type('board');
		await frame();
		const first = shown();
		first.querySelector<HTMLElement>('.row button')!.click();
		await frame();
		type('board');
		await frame();
		const found = [!!first.querySelector('.stand'), first.isConnected, first === shown()];
		Element.prototype.animate = animate;
		for (const one of waiting) one.play();
		return found;
	});
	expect(same, 'the first board is still on its way out, beside a new one').toEqual([
		true,
		true,
		false
	]);
	await page.getByRole('button', { name: 'Back to the menu' }).last().click();
	await expect(panel(page)).toHaveCount(1);
	// Letters typed while the menu goes dark belong to the run.
	await page.keyboard.type(`play${firstWord[0]}`);
	await expect(page.getByText('Night 1', { exact: true })).toBeVisible();
	await expect(panel(page)).toHaveCount(0);
});

test('the way to the wiki and back works with the browser too', async ({ page }) => {
	await open(page);
	await page.getByRole('link', { name: 'wiki' }).click();
	await expect(page.getByRole('heading', { name: 'Harvest Watch wiki' })).toBeVisible();
	await page.goBack();
	await expect(panel(page)).toHaveCount(1);
	await page.goForward();
	await expect(page.getByRole('heading', { name: 'Harvest Watch wiki' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(panel(page)).toHaveCount(1);
});

test('a run that was closed can be continued', async ({ page, isMobile }) => {
	const score = page.locator('.count .number');
	const left = () => page.evaluate(() => JSON.parse(localStorage['harvest-watch:unfinished']));
	await open(page);
	await press(page, 'play', isMobile);
	await expect(page.getByText('Night 1', { exact: true })).toBeVisible();
	await expect(panel(page)).toHaveCount(0);
	// The first guest needs a moment to come in.
	await expect(async () => {
		await say(page, firstWord, isMobile);
		await expect(score).not.toHaveText('0', { timeout: 100 });
	}).toPass();
	const before = await score.innerText();
	await page.reload();
	const again = page.getByRole('button', { name: 'continue' });
	await expect(again).toBeVisible();
	await (isMobile ? again.tap() : again.click());
	await expect(page.getByRole('heading', { name: 'The lamp is waiting' })).toBeVisible();
	await expect(score).toHaveText(before);
	const { tick } = await left();
	await press(page, 'Carry on', isMobile);
	await expect(panel(page)).toHaveCount(0);
	// Another one replaces it only once something has been typed.
	await press(page, 'Pause and menu', isMobile);
	await press(page, 'Leave for the menu', isMobile);
	await expect(again).toBeVisible();
	const { seed, tick: later } = await left();
	expect(later).toBeGreaterThan(tick);
	await page.goto('/harvest-watch/?seed=2&night=1');
	await press(page, 'play', isMobile);
	await expect(page.getByText('Night 1', { exact: true })).toBeVisible();
	await page.reload();
	await expect(again).toBeVisible();
	expect((await left()).seed).toBe(seed);
	// One played by other rules can't be.
	await page.evaluate(() => {
		const run = JSON.parse(localStorage['harvest-watch:unfinished']);
		localStorage['harvest-watch:unfinished'] = JSON.stringify({ ...run, rules: 1 });
	});
	await page.reload();
	await expect(page.getByRole('button', { name: 'play' })).toBeVisible();
	await expect(again).toHaveCount(0);
});

/** A run that was left on another night than the one the address asks for. */
const leftOn = (night: number, pace: Pace) => ({
	id: 7,
	tab: 7,
	rules: RULES,
	night,
	seed: 5,
	pace,
	endless: false,
	tick: 0,
	log: [[0, '-']],
	ranked: null,
	scene: 0,
	score: 0
});

test('a run keeps its night, and belongs to the tab that went on with it last', async ({
	page,
	isMobile
}) => {
	await open(page);
	const slot = (tab: Page) =>
		tab.evaluate(() => JSON.parse(localStorage['harvest-watch:unfinished']));
	await page.evaluate(
		(run) => (localStorage['harvest-watch:unfinished'] = JSON.stringify(run)),
		leftOn(3, isMobile ? 'touch' : 'keyboard')
	);
	await page.reload();
	const paused = (tab: Page) => tab.getByRole('heading', { name: 'The lamp is waiting' });
	await press(page, 'continue', isMobile);
	await expect(paused(page)).toBeVisible();
	await expect(page.getByText('Night 3', { exact: true })).toBeVisible();
	// The menu is about tonight, and the run is still about its own night.
	await press(page, 'Carry on', isMobile);
	await expect(panel(page)).toHaveCount(0);
	const { tick } = await slot(page);
	await say(page, 'e', isMobile);
	await press(page, 'Pause and menu', isMobile);
	await press(page, 'Leave for the menu', isMobile);
	await expect(page.getByRole('button', { name: 'continue' })).toBeVisible();
	const kept = await slot(page);
	expect(kept).toMatchObject({ id: 7, night: 3 });
	expect(kept.tick).toBeGreaterThan(tick);

	await press(page, 'continue', isMobile);
	await expect(paused(page)).toBeVisible();
	const other = await page.context().newPage();
	await other.route('**/api/runs', (route) => route.fulfill({ status: 201, json: {} }));
	await open(other);
	await press(other, 'continue', isMobile);
	await expect(paused(other)).toBeVisible();
	const { tab } = await slot(other);
	await expect(paused(page), 'the first tab lets go of it').toHaveCount(0);
	await page.close({ runBeforeUnload: true });
	expect((await slot(other)).tab).toBe(tab);
	await expect(paused(other)).toBeVisible();
});

test('Backspace lets go of a word, with Control too', async ({ page, isMobile }) => {
	test.skip(isMobile, 'Phones have a key of their own');
	await open(page);
	await page.keyboard.type('play');
	await expect(page.getByText('Night 1', { exact: true })).toBeVisible();
	const letters = () =>
		page.evaluate(() => {
			dispatchEvent(new Event('pagehide'));
			const run = JSON.parse(localStorage['harvest-watch:unfinished'] ?? '{"log":[]}');
			return run.log.map(([, what]: [number, string]) => what).join('');
		});
	// The first guest needs a moment to come in, and until then there's no word to let go of.
	await expect(async () => {
		await page.keyboard.press(firstWord[0]);
		await page.keyboard.press('Backspace');
		expect(await letters()).toMatch(/-$/);
	}).toPass();
	for (const keys of ['Control+Backspace', 'Alt+Backspace']) {
		await page.keyboard.press(firstWord[0]);
		expect(await letters()).not.toMatch(/-$/);
		await page.keyboard.press(keys);
		expect(await letters(), keys).toMatch(/-$/);
	}
});

test('thumbs still typing choose nothing', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'Only thumbs type where the cards come up');
	await open(page, '?seed=1&auto=40&from=99999&charm&touch');
	const card = page.locator('.offer').nth(2);
	await expect(card).toBeVisible();
	// Where it's going to be: it's still on its way up.
	const { x, y } = await card.evaluate((one: HTMLElement) => {
		const middle = { x: one.offsetWidth / 2, y: one.offsetHeight / 2 };
		for (let at: Element | null = one; at instanceof HTMLElement; at = at.offsetParent) {
			middle.x += at.offsetLeft;
			middle.y += at.offsetTop;
		}
		return middle;
	});
	for (let tap = 0; tap < 4; tap++) {
		await page.touchscreen.tap(x, y);
		await page.waitForTimeout(150);
	}
	await expect(page.locator('.taken')).toHaveCount(0);
	await expect(page.locator('.offer')).toHaveCount(3);
	// Once they rest, the same tap chooses it.
	await expect(page.locator('.guarded')).toHaveCount(0);
	await page.touchscreen.tap(x, y);
	await expect(panel(page)).toHaveCount(0);
});

test('every upgrade can be read on a small stage', async ({ page }) => {
	for (const [width, height] of [
		[568, 320],
		[320, 400]
	]) {
		await page.setViewportSize({ width, height });
		await open(page, '?seed=1&auto=40&from=99999&charm');
		await expect(page.locator('.offer')).toHaveCount(3);
		await arrived(page);
		for (const card of await page.locator('.offer').all()) {
			await card.evaluate((one) => one.scrollIntoView({ block: 'nearest' }));
			// Browsers scroll by whole pixels, so an edge may be off by a part of one.
			const { y, height: high } = (await card.boundingBox())!;
			expect(y, `${width} by ${height}`).toBeGreaterThan(-1);
			expect(y + high, `${width} by ${height}`).toBeLessThan(height + 1);
		}
	}
});

test('a finished run is kept, and shown in the records', async ({ page, isMobile }) => {
	await open(page, '?seed=1&night=1&auto=60&from=99999');
	await expect(page.getByText('Longest chain')).toBeVisible();
	await expect(panel(page).getByRole('listitem')).toHaveCount(3);
	const score = await page.locator('.total').textContent();
	await press(page, 'Menu', isMobile);
	await expect(heading(page)).toBeVisible();
	await press(page, 'records', isMobile);
	await expect(page.getByRole('cell', { name: score! })).toBeVisible();
});

test('a run that played itself is not kept, except while developing', async ({ page }) => {
	// The same files from another address, the way players get them.
	await page.route('https://play.test/**', async (route) => {
		const url = route.request().url().replace('https://play.test', 'http://localhost:4173');
		await route.fulfill({ response: await route.fetch({ url }) });
	});
	await page.goto('https://play.test/harvest-watch/?seed=1&night=1&auto=60&from=99999');
	await expect(page.getByText('Longest chain')).toBeVisible();
	expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
});

test('the picture of a run can be shared, or copied', async ({ page, isMobile }) => {
	// What the page hands over is looked at here, as a browser under test has nobody to hand it to.
	await page.addInitScript(() => {
		const look = async (blob: Blob, name = '') => {
			const { width, height } = await createImageBitmap(blob);
			Object.assign(globalThis, { handed: [blob.type, width, height, name] });
		};
		navigator.canShare = () => true;
		navigator.share = async ({ files } = {}) => look(files![0], files![0].name);
		navigator.clipboard.write = async ([item]) => look(await item.getType('image/png'));
	});
	const handed = () => page.evaluate(() => (globalThis as { handed?: unknown }).handed);
	await open(page, '?seed=1&night=1&auto=60&from=99999');
	const score = (await page.locator('.total').innerText()).replace(',', '');
	await press(page, isMobile ? 'Share picture' : 'Copy picture', isMobile);
	await expect(page.getByRole('button', { name: isMobile ? 'Shared' : 'Copied' })).toBeVisible();
	expect(await handed()).toEqual(
		isMobile
			? ['image/png', 1080, 1920, `harvest-watch-${score}.png`]
			: ['image/png', 1200, 1200, '']
	);
});

test('a browser that copies no pictures saves it instead', async ({ page, isMobile }) => {
	test.skip(isMobile, 'Phones have a menu for it');
	await page.addInitScript(() => {
		navigator.clipboard.write = () => Promise.reject(new Error('Not here'));
	});
	await open(page, '?seed=1&night=1&auto=60&from=99999');
	const saved = page.waitForEvent('download');
	await press(page, 'Copy picture', isMobile);
	expect((await saved).suggestedFilename()).toMatch(/^harvest-watch-\d+\.png$/);
	await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible();
});

test('an endless run is counted in scenes, and starts another endless one', async ({
	page,
	isMobile
}) => {
	await open(page, '?seed=1&night=1&auto=30&from=99999&endless');
	await expect(page.getByText(/You kept them listening for \d+ scenes?/)).toBeVisible();
	await expect(page.getByText('Your first endless score.')).toBeVisible();
	await press(page, 'Menu', isMobile);
	await press(page, 'records', isMobile);
	await expect(page.getByRole('cell', { name: '1, endless' })).toBeVisible();
	await press(page, 'Back to the menu', isMobile);
	await press(page, 'endless', isMobile);
	await expect(page.getByText('Scene 1')).toBeVisible();
});

test('every run draws other words', async ({ page }) => {
	const seeds = [];
	for (let run = 0; run < 2; run++) {
		await open(page, '?auto=60&from=99999');
		await expect(page.getByText('Longest chain')).toBeVisible();
		seeds.push(
			await page.evaluate(() => JSON.parse(localStorage['harvest-watch:runs']).at(-1).seed)
		);
	}
	expect(seeds[0]).not.toBe(seeds[1]);
});

test('the stage survives having no size', async ({ page }) => {
	await open(page);
	const stage = page.locator('canvas[data-stage]');
	for (const style of ['width:0', 'height:0', 'display:none', '']) {
		// Through the object model: the policy blocks inline styles written as attributes.
		await stage.evaluate((canvas: HTMLElement, text) => (canvas.style.cssText = text), style);
		await page.waitForTimeout(100);
	}
	await page.setViewportSize({ width: 390, height: 844 });
	await expect.poll(() => sky(page)).toBeGreaterThan(200);
});

test('the stage is never empty, and a chain leaves its size alone', async ({ page, isMobile }) => {
	await page.clock.install();
	await open(page, `?seed=1&auto=60${isMobile ? '&touch' : ''}`);
	const stage = page.locator('canvas[data-stage]');
	const chain = page.getByText(/^Chain of/);
	const height = () => stage.evaluate((one: HTMLCanvasElement) => one.height);
	await page.clock.runFor(1000);
	await expect(chain).toHaveCount(0);
	await expect(page.getByText(/^Night \d+$/)).toBeVisible();
	const before = await height();
	await expect(async () => {
		await page.clock.runFor(500);
		await expect(chain).toBeVisible({ timeout: 50 });
	}).toPass({ timeout: 15_000 });
	expect(await height()).toBe(before);
	// With the clock stopped, no frame comes to paint it again.
	await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 10_000); // slow machines need a while to ask
	const { width, height: tall } = page.viewportSize()!;
	await page.setViewportSize({ width, height: tall - 40 });
	await expect.poll(height).not.toBe(before);
	const alpha = await stage.evaluate(
		(one: HTMLCanvasElement) =>
			one.getContext('2d')!.getImageData(one.width / 2, one.height / 3, 1, 1).data[3]
	);
	expect(alpha).toBe(255);
});

test('nothing spills out of the page at any size', async ({ page }) => {
	await open(page);
	for (const [width, height] of [
		[360, 640],
		[390, 844],
		[844, 390],
		[820, 1180],
		[1440, 810]
	]) {
		await resize(page, width, height);
		const spill = await panel(page).evaluate((one) => [
			one.scrollHeight - one.clientHeight,
			document.documentElement.scrollWidth - innerWidth
		]);
		expect(Math.max(...spill), `${width} by ${height}`).toBeLessThanOrEqual(1);
	}
});

test('every name on the map has room of its own', async ({ page }) => {
	await page.addInitScript((rules) => {
		const run = { night: 1, seed: 1, pace: 'keyboard', scene: 2, score: 900 };
		const left = { ...run, id: 1, tab: 1, rules, endless: false, tick: 0, log: [], ranked: null };
		const told = { ...run, longest: 5, dawn: true, words: 40, charms: [] };
		localStorage['harvest-watch:unfinished'] = JSON.stringify(left);
		localStorage['harvest-watch:runs'] = JSON.stringify([told]);
	}, RULES);
	await open(page);
	const names = page.getByRole('navigation', { name: 'Menu' }).locator('button, a');
	for (const [width, height] of [
		[360, 640],
		[390, 844],
		[740, 340],
		[844, 390],
		[820, 1180],
		[1440, 810]
	]) {
		await resize(page, width, height);
		await arrived(page);
		await expect(names).toHaveCount(8);
		const boxes = await names.evaluateAll((all) =>
			all.map((one) => {
				const { left, right, top, bottom } = one.getBoundingClientRect();
				return { name: one.textContent!.trim(), left, right, top, bottom };
			})
		);
		for (const [index, one] of boxes.entries()) {
			const at = `${one.name} at ${width} by ${height}`;
			expect(
				Math.min(one.left, one.top, width - one.right, height - one.bottom),
				at
			).toBeGreaterThan(0);
			expect(one.bottom - one.top, at).toBeGreaterThanOrEqual(44);
			const covered = boxes
				.slice(index + 1)
				.filter(
					(other) =>
						one.left < other.right &&
						other.left < one.right &&
						one.top < other.bottom &&
						other.top < one.bottom
				);
			expect(
				covered.map(({ name }) => name),
				at
			).toEqual([]);
		}
	}
});

test('the switches are remembered', async ({ page, isMobile }) => {
	await open(page);
	await press(page, 'Music', isMobile);
	await page.reload();
	await expect(page.getByRole('button', { name: 'Music' })).toHaveAttribute(
		'aria-pressed',
		'false'
	);
	await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'true');
});

for (const [name, query] of [
	['title', ''],
	['board', ''],
	['join', ''],
	['rename', ''],
	['new words', ''],
	['lost passkey', ''],
	['leaf', ''],
	['cards', '?seed=1&auto=60&from=99999&charm'],
	['paused', '?seed=1&auto=60&from=99999&charm&kit=gong,echo,knot'],
	['upgrades', '?seed=1&auto=60&from=99999&charm&kit=gong,echo,knot'],
	['ending', '?seed=1&auto=60&from=99999'],
	['lost ending', '?seed=1&auto=9&from=99999'],
	['endless ending', '?seed=1&auto=30&from=99999&endless']
])
	test(`the ${name} screen meets level AA`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await passBotCheck(page);
		await page.route('**/api/board*', (route) => {
			const row = { score: 1200, longest: 6, you: false };
			const rows = ['Tompel', 'Siti'].map((who, index) => ({
				...row,
				name: who,
				place: index + 1
			}));
			return route.fulfill({
				json: { night: 1, player: ['rename', 'new words'].includes(name) ? 'Tompel' : null, rows }
			});
		});
		await open(page, query);
		if (['board', 'join', 'rename', 'new words', 'lost passkey', 'leaf'].includes(name)) {
			await page.getByRole('button', { name: 'board' }).click();
			await expect(page.getByRole('cell', { name: 'Tompel' })).toBeVisible();
		}
		if (['paused', 'upgrades'].includes(name)) {
			await page.locator('.offer').first().click();
			await expect(panel(page)).toHaveCount(0);
			if (name === 'paused') await page.keyboard.press('Escape');
			else await page.locator('.kit button').first().hover();
		}
		if (['join', 'lost passkey', 'leaf'].includes(name))
			await page.getByRole('button', { name: 'Sign in' }).click();
		if (name === 'lost passkey')
			await page.getByRole('button', { name: 'I lost my passkey' }).click();
		if (name === 'new words') await page.getByRole('button', { name: 'Recovery words' }).click();
		if (name === 'leaf') {
			// Any answer with words in it brings the leaf, so no passkey is needed to look at one.
			await page.route('**/api/enter', (route) =>
				route.fulfill({ json: { challenge: 'AAAA', rpId: 'localhost' } })
			);
			await page.route('**/api/enter/finish', (route) =>
				route.fulfill({
					json: { name: 'Tompel', words: 'lantern copper mango drift seven harbor' }
				})
			);
			await page.evaluate(() => {
				const answer = new ArrayBuffer(4);
				const response = {
					authenticatorData: answer,
					clientDataJSON: answer,
					signature: answer,
					userHandle: answer
				};
				const get = async () =>
					({
						...{ id: 'AAAA', rawId: answer, type: 'public-key', response },
						getClientExtensionResults: () => ({})
					}) as unknown as Credential;
				// All of it is replaced: Safari may make its own anew, and on Linux it has none.
				Object.defineProperty(navigator, 'credentials', { value: { get } });
				globalThis.PublicKeyCredential ??= class {} as typeof PublicKeyCredential;
			});
			await page.getByRole('button', { name: 'I have a passkey' }).click();
			await expect(page.getByRole('heading', { name: 'A leaf to keep' })).toBeVisible();
		}
		if (name === 'rename') await page.getByRole('button', { name: 'Change name' }).click();
		await page.waitForTimeout(300);
		const { violations } = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(
			violations.map((one) => `${one.id}: ${one.nodes.map((node) => node.target).join(', ')}`)
		).toEqual([]);
	});

test('the board keeps its rows on a phone held sideways', async ({ page }) => {
	await page.setViewportSize({ width: 740, height: 340 });
	const rows = Array.from({ length: 20 }, (_, index) => ({
		place: index + 1,
		name: `Teller ${index + 1}`,
		score: 2000 - index,
		longest: 5,
		you: false
	}));
	await page.route('**/api/board*', (route) =>
		route.fulfill({ json: { night: 1, player: 'Tompel', rows } })
	);
	await open(page);
	await page.getByRole('button', { name: 'board' }).click();
	await arrived(page);
	for (const cell of ['Teller 1', 'Teller 20']) {
		const row = page.getByRole('cell', { name: cell, exact: true });
		await row.scrollIntoViewIfNeeded();
		await expect(row).toBeInViewport({ ratio: 0.9 });
	}
});

test('a player far below the top hundred still sees their place', async ({ page }) => {
	const rows = [...Array.from({ length: 100 }, (_, index) => index + 1), 13_654_282].map(
		(place) => ({ place, name: `Teller ${place}`, score: 900, longest: 5, you: place > 100 })
	);
	await page.route('**/api/board*', (route) =>
		route.fulfill({ json: { night: 1, player: 'Teller 13654282', rows } })
	);
	await open(page);
	await page.getByRole('button', { name: 'board' }).click();
	const own = page.locator('tr.you');
	await own.scrollIntoViewIfNeeded();
	await expect(own).toContainText('13,654,282');
	await expect(own).toBeInViewport({ ratio: 0.9 });
	const spill = await page
		.locator('.rows')
		.evaluate((one) => Math.max(one.scrollWidth - one.clientWidth, 0));
	expect(spill).toBeLessThanOrEqual(1);
});

test('an open board brings new scores by itself', async ({ page }) => {
	await page.clock.install();
	let [score, works] = [1200, true];
	await page.route('**/api/board*', (route) => {
		const rows = [{ place: 1, name: 'Tompel', score, longest: 5, you: false }];
		// Not JSON, so it can't be read.
		return route.fulfill(works ? { json: { night: 1, player: null, rows } } : { body: '<html>' });
	});
	await open(page);
	await page.getByRole('button', { name: 'board' }).click();
	await expect(page.getByRole('cell', { name: '1,200' })).toBeVisible();
	score = 3400;
	// Jumps ahead. Running the clock would draw every frame on the way, too slow without a graphics card.
	await page.clock.fastForward(31_000);
	await expect(page.getByRole('cell', { name: '3,400' })).toBeVisible();
	// Switched off, it only changes when asked, and that's remembered.
	const live = page.getByRole('switch', { name: 'Live updates' });
	await live.click();
	await expect(live).toHaveAttribute('aria-checked', 'false');
	score = 5600;
	await page.clock.fastForward(61_000);
	await expect(page.getByRole('cell', { name: '3,400' })).toBeVisible();
	await page.getByRole('button', { name: 'Refresh' }).click();
	await expect(page.getByRole('cell', { name: '5,600' })).toBeVisible();
	await expect(page.locator('.said')).toHaveText('Up to date');
	await page.reload();
	await page.getByRole('button', { name: 'board' }).click();
	await expect(live).toHaveAttribute('aria-checked', 'false');
	await live.click();
	// A failure is nobody's concern while there's something to show.
	works = false;
	await page.clock.fastForward(31_000);
	await expect(page.getByRole('cell', { name: '5,600' })).toBeVisible();
	await expect(page.getByRole('alert')).toHaveCount(0);
});
