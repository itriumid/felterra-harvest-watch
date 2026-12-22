<!-- A charm's moving picture, on a small lit cloth of its own. -->
<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { poster } from '#lib/game/charms.js';
	import type { Charm } from '#lib/game/rules.js';

	const { charm }: { charm: Charm } = $props();

	function draw(canvas: HTMLCanvasElement) {
		let request = 0;
		const frame = (now: number) => {
			request = requestAnimationFrame(frame);
			poster(canvas, charm, prefersReducedMotion.current ? 0 : now / 1000);
		};
		frame(performance.now());
		return () => cancelAnimationFrame(request);
	}
</script>

<canvas {@attach draw} data-picture={charm} aria-hidden="true"></canvas>
