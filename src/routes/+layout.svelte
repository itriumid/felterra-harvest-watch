<script lang="ts">
	import '../app.css';
	import { onNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { door } from '#lib/door.js';

	const { children } = $props();

	/** How far the door comes toward the middle, in percent, before the map's own edge would show. */
	const CLOSER = 0.7; // as much as `closer` in `app.css` adds to its size
	const toward = (at: number) =>
		100 * Math.max(-CLOSER * (1 - at), Math.min(CLOSER * at, 0.5 - at));

	// The wiki is the village's library. On the way in the map comes closer until its walls close around
	// us, and on the way out they open again (`app.css`). A browser that can't do that just changes the page.
	onNavigate(({ from, to, complete }) => {
		if (!document.startViewTransition || from?.url.pathname === to?.url.pathname) return;
		const page = document.documentElement;
		page.dataset.trip = to?.url.pathname === resolve('/wiki') ? 'inside' : 'outside';
		page.style.setProperty('--door', `${door.x * 100}% ${door.y * 100}%`);
		page.style.setProperty('--toward', `${toward(door.x)}vw ${toward(door.y)}vh`);
		return new Promise((changed) => {
			const trip = document.startViewTransition(async () => {
				changed();
				await complete;
			});
			// Whoever moves on before it's over skips the rest, which is no problem.
			trip.ready.catch(() => {});
			trip.finished.catch(() => {});
		});
	});
</script>

{@render children()}
