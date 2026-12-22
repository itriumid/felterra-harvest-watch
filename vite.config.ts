import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter(),
			// It lives at play.itrium.id/harvest-watch, beside later games.
			paths: { base: '/harvest-watch' },
			// The page is prerendered, so the policy goes out in its <meta> tag, with a hash for the one
			// inline script SvelteKit starts it with. `frame-ancestors` can't go there; it's in `_headers`.
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['none'],
					// The bot check, Turnstile, is loaded only when a name is asked for or a score goes to the board. It can only come
					// from Cloudflare's own address, and it shows itself in a frame.
					'script-src': ['self', 'https://challenges.cloudflare.com'],
					'frame-src': ['https://challenges.cloudflare.com'],
					'style-src': ['self'],
					// SvelteKit's route announcer, a hidden line for screen readers, has this one inline style.
					'style-src-attr': [
						'unsafe-hashes',
						'sha256-S8qMpvofolR8Mpjy4kQvEm7m1q8clzU4dfDH0AmvZjo='
					],
					'font-src': ['self'],
					'img-src': ['self'],
					'connect-src': ['self'],
					'base-uri': ['none'],
					'form-action': ['none']
				}
			}
		})
	],
	// Never inline files as data: URLs; the policy above only allows files served from the site itself.
	build: { assetsInlineLimit: 0 },
	server: { port: 3939 },
	test: {
		expect: { requireAssertions: false },
		include: ['src/**/*.test.ts'],
		environment: 'node',
		alias: { 'cloudflare:workers': fileURLToPath(new URL('tests/cloudflare.ts', import.meta.url)) }
	}
});
