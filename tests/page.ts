import { test as base } from '@playwright/test';

/** Any error in the page fails the test that met it, except the ones it says it's after. */
export const test = base.extend<{ forgive: (error: RegExp) => void }>({
	forgive: [
		async ({ page }, use) => {
			const errors: string[] = [];
			const forgiven: RegExp[] = [];
			page.on('pageerror', (error) => errors.push(String(error)));
			page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
			await use((error) => forgiven.push(error));
			base.expect(errors.filter((one) => !forgiven.some((error) => error.test(one)))).toEqual([]);
		},
		{ auto: true }
	]
});
