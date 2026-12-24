<!-- The moving picture of a charm or a guest, on a small lit cloth of its own. -->
<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { portrait, poster } from '#lib/game/charms.js';
	import type { Figure } from '#lib/game/puppets.js';
	import type { Charm } from '#lib/game/rules.js';

	const { charm, guest }: { charm?: Charm; guest?: Figure | 'swarm' } = $props();

	function draw(canvas: HTMLCanvasElement) {
		let request = 0;
		const frame = (now: number) => {
			request = requestAnimationFrame(frame);
			const time = prefersReducedMotion.current ? 0 : now / 1000;
			if (charm) poster(canvas, charm, time);
			else if (guest) portrait(canvas, guest, time);
		};
		// Only what can be seen moves: the wiki has many of these.
		const watch = new IntersectionObserver((seen) => {
			cancelAnimationFrame(request);
			if (seen.at(-1)?.isIntersecting) frame(performance.now());
		});
		frame(performance.now());
		watch.observe(canvas);
		return () => {
			watch.disconnect();
			cancelAnimationFrame(request);
		};
	}
</script>

<canvas {@attach draw} data-picture={charm ?? guest} aria-hidden="true"></canvas>
