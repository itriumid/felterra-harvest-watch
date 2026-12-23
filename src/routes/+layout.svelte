<script lang="ts">
	import '../app.css';
	import { onNavigate } from '$app/navigation';

	const { children } = $props();

	// Between the game and the wiki the lamp goes down on one page and comes up on the other. A browser
	// that can't do that just changes the page.
	onNavigate(({ from, to, complete }) => {
		if (!document.startViewTransition || from?.url.pathname === to?.url.pathname) return;
		return new Promise((changed) => {
			const lamp = document.startViewTransition(async () => {
				changed();
				await complete;
			});
			// Whoever moves on before it's over skips the rest, which is no problem.
			lamp.ready.catch(() => {});
			lamp.finished.catch(() => {});
		});
	});
</script>

{@render children()}
