// Builds the Worker with a class of our own in it. SvelteKit's adapter for Cloudflare can't export one
// yet, and a match needs `Match` (`src/lib/server/match.ts`), so this puts it beside what the adapter wrote.

import cloudflare from '@sveltejs/adapter-cloudflare';
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'vite';

export default function adapter(): ReturnType<typeof cloudflare> {
	const made = cloudflare();
	return {
		...made,
		async adapt(builder) {
			await made.adapt(builder);
			const worker = `${builder.getBuildDirectory('cloudflare')}/worker`;
			await build({
				configFile: false,
				logLevel: 'warn',
				ssr: { noExternal: true },
				build: {
					ssr: 'src/lib/server/match.ts',
					outDir: worker,
					emptyOutDir: false,
					copyPublicDir: false,
					rollupOptions: { external: /^cloudflare:/, output: { entryFileNames: 'match.js' } }
				}
			});
			writeFileSync(
				`${worker}/entry.js`,
				`export { default } from './index.js';\nexport { Match } from './match.js';\n`
			);
			const file = `${worker}/wrangler.json`;
			const configuration = JSON.parse(readFileSync(file, 'utf8'));
			writeFileSync(file, JSON.stringify({ ...configuration, main: 'entry.js' }, null, 2));
		}
	};
}
