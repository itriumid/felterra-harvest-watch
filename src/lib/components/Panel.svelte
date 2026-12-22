<!-- Whatever is said over the stage: menus, cards, the pause and the ending. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { session } from '#lib/session.svelte.js';

	interface Props {
		tone?: 'lit' | 'dark' | 'bare';
		/** It cuts into typing, and its buttons come up where the letters were. */
		interrupts?: boolean;
		children: Snippet;
	}
	const { tone = 'lit', interrupts = false, children }: Props = $props();

	let settled = $state(false);
	const guarded = $derived(interrupts && session.pace === 'touch' && !settled);

	/** Waits for thumbs that are still typing: a moment at least, and longer while they go on. */
	function settle() {
		const opened = performance.now();
		let timer = setTimeout(() => (settled = true), 900);
		const again = () => {
			const since = performance.now() - opened;
			if (settled || since > 2000) return; // by then it's meant
			clearTimeout(timer);
			timer = setTimeout(() => (settled = true), Math.max(900 - since, 500));
		};
		addEventListener('pointerdown', again);
		return () => {
			clearTimeout(timer);
			removeEventListener('pointerdown', again);
		};
	}
</script>

<section class={['panel', tone, { guarded }]} aria-live="polite" {@attach settle}>
	{@render children()}
</section>

<style>
	.panel {
		position: absolute;
		inset: 0;
		overflow-y: auto;
		display: grid;
		align-content: safe center;
		justify-items: center;
		gap: 1rem;
		padding: 2rem 1.25rem;
		text-align: center;
		color: var(--ink);
		background: radial-gradient(ellipse 33rem 72% at 50% 46%, #fbdc9cf2 62%, #fbdc9c00);
		animation: lit 0.5s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.panel > :global(*) {
		max-width: 34rem;
		animation: lit 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	.panel :global(p) {
		font-size: 1.125rem;
		font-weight: 600;
		text-wrap: pretty;
	}
	.guarded {
		pointer-events: none;
	}
	.guarded :global(button) {
		opacity: 0.45;
	}
	.panel :global(.how) {
		font-size: 1rem;
	}
	@keyframes lit {
		from {
			opacity: 0;
			filter: blur(8px);
		}
	}
	@media (max-width: 40rem) {
		.panel {
			background: linear-gradient(#fbdc9c99, #fbdc9cf2 18%, #fbdc9cf2 78%, #fbdc9c00 96%);
			gap: 0.8rem;
			padding-block: 1.25rem;
		}
		.panel :global(p) {
			font-size: 1rem;
		}
	}
	/* On a short screen the words reach the edges, so the light does too. */
	@media (max-height: 30rem) {
		.panel {
			background: #fbdc9cf5;
		}
	}
	.dark {
		background: #140b0be0;
		color: var(--cream);
	}
	.dark :global(.plaque) {
		background: var(--cream);
		color: var(--ink);
	}
	.dark :global(.plaque:is(:hover, :focus-visible)) {
		background: var(--gold);
	}
	.dark :global(.plaque.quiet:not(:hover, :focus-visible)) {
		background: none;
		color: var(--cream);
		box-shadow: inset 0 0 0 2px var(--cream);
	}
	/* The title screen: the lit stage itself, a name and a few words. */
	.bare {
		background: none;
		grid-template-rows: 1fr auto auto 1fr;
		align-content: stretch;
		gap: 0;
		padding-block: 1.5rem 0.9rem;
	}
	@media (max-height: 30rem) {
		.bare {
			grid-template: 1fr auto / 1.1fr 1fr;
			align-items: center;
			gap: 0.25rem 1.5rem;
			padding: 0.5rem 1.5rem 0.5rem 9.5rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.panel,
		.panel > :global(*) {
			animation: none;
		}
	}
</style>
