import type { Page } from '@playwright/test';

/** Turnstile's page part, saying what its test key says. The server still asks the real one. */
export const passBotCheck = (page: Page) =>
	page.route('https://challenges.cloudflare.com/**', (route) =>
		route.fulfill({
			contentType: 'text/javascript',
			body: `turnstile = {
				render: (place, { callback }) => (setTimeout(callback, 50, 'XXXX.DUMMY.TOKEN.XXXX'), 'one'),
				remove() {}
			}`
		})
	);
