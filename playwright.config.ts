import { defineConfig, devices } from '@playwright/test';

// Browser tests run against the built site, the way players get it.
export default defineConfig({
	testDir: 'tests',
	fullyParallel: true,
	// Continuous Integration has no graphics card, so every page draws on the processor. One at a time
	// there, with longer to finish, or they starve each other.
	workers: process.env.CI ? 1 : 3,
	timeout: process.env.CI ? 60_000 : 30_000,
	forbidOnly: !!process.env.CI,
	reporter: process.env.CI ? [['github'], ['list']] : 'list',
	use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
	projects: [
		{ name: 'chrome', use: { ...devices['Desktop Chrome'] } },
		{ name: 'safari', use: { ...devices['Desktop Safari'] } },
		{ name: 'android', use: { ...devices['Pixel 7'] } },
		{ name: 'iphone', use: { ...devices['iPhone 15'] } }
	],
	webServer: {
		// CI has just built the site in an earlier step.
		command: `pnpm database && ${process.env.CI ? '' : 'pnpm build && '}pnpm preview --port 4173 --strictPort`,
		url: 'http://localhost:4173/harvest-watch',
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	}
});
