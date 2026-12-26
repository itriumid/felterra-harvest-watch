<!-- Whatever is said over the stage: menus, cards, the pause and the ending. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { dims } from '#lib/lamp.js';
	import { session } from '#lib/session.svelte.js';

	interface Props {
		tone?: 'lit' | 'dark' | 'bare';
		/** It cuts into typing, and its buttons come up where the letters were. */
		interrupts?: boolean;
		children: Snippet;
	}
	const { tone = 'lit', interrupts = false, children }: Props = $props();

	/** It moves with the stage, part by part, and needs no lamp of its own. */
	const bare = $derived(tone === 'bare');
	/** The light only has an edge while it spreads. After that nothing may be cut off, like a tooltip. */
	let lighting = $state(true);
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

<section
	class={['panel', tone, { guarded }]}
	aria-live="polite"
	onanimationend={({ animationName }) => {
		if (animationName === 'lamp-up') lighting = false;
	}}
	{@attach settle}
	out:dims|global={{
		duration: session.going ? 0 : bare ? Math.max(150, session.way.lasts * 580) : 120,
		bare
	}}
>
	{#if bare}
		{@render children()}
	{:else}
		<div class={['cut cloth', { lamplit: lighting }]}>{@render children()}</div>
	{/if}
</section>

<style>
	.panel {
		position: absolute;
		inset: 0;
		overflow-y: auto;
		display: grid;
		align-content: safe center;
		justify-items: center;
		padding: 1rem;
		text-align: center;
		color: var(--ink);
		background: #140b0b66;
		animation: dusk 0.24s;
	}
	/* A lit cloth in a carved frame, with the stage's red hem above and below. */
	.cloth {
		--step: 8px;
		--lit: radial-gradient(ellipse at 50% 35%, #fdeabd, #fbdc9c 70%);
		display: grid;
		justify-items: center;
		gap: 1rem;
		width: fit-content;
		min-width: min(34rem, 100%);
		max-width: min(42rem, 100%);
		padding: 2.6rem 2.75rem 2.5rem;
		color: inherit;
	}
	.cloth::after {
		content: '';
		position: absolute;
		inset: 9px;
		z-index: -1;
		clip-path: var(--shape);
		background:
			conic-gradient(from 150deg at 50% 0, #e0a24d 60deg, #0000 0) 50% 2px / 20px 9px repeat-x,
			conic-gradient(from 150deg at 50% 0, #e0a24d 60deg, #0000 0) 50% calc(100% - 2px) / 20px 9px
				repeat-x,
			linear-gradient(#7c1f2a 13px, #0000 0 calc(100% - 13px), #7c1f2a 0),
			var(--lit);
	}
	.cloth > :global(*) {
		max-width: min(34rem, 100%);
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
	.lamplit {
		animation: lamp-up 0.22s 0.06s cubic-bezier(0.3, 0.7, 0.4, 1) backwards;
	}
	@keyframes dusk {
		from {
			background-color: transparent;
		}
	}
	@media (max-width: 40rem) {
		.panel {
			padding: 0.6rem;
		}
		.cloth {
			--step: 6px;
			gap: 0.8rem;
			padding: 2.1rem 1.2rem 2rem;
		}
		.panel :global(p) {
			font-size: 1rem;
		}
	}
	.dark {
		background: #140b0ba6;
		color: var(--cream);
	}
	.dark .cloth {
		--lit: #2b1613;
	}
	.dark :global(.plaque) {
		--face: var(--cream);
		color: var(--ink);
	}
	.dark :global(.plaque:is(:hover, :focus-visible)) {
		--face: var(--gold);
	}
	.dark :global(.plaque.quiet:not(:hover, :focus-visible)) {
		--face: #6b4334;
		color: var(--cream);
	}
	/* A place in the village: the lit stage itself, with whatever stands or hangs there. */
	.bare {
		display: block;
		padding: 0;
		overflow: clip;
		background: none;
		animation: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.panel {
			animation: none;
		}
		.lamplit {
			mask: none;
			animation: fade-in 0.15s;
		}
	}
</style>
