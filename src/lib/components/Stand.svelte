<!-- The village's notice board: two posts, a roof, and whatever hangs between them. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { comes, leaves } from '#lib/ways.js';
	import Panel from './Panel.svelte';

	const { title, children }: { title: string; children: Snippet } = $props();
</script>

<Panel tone="bare">
	<div class="yard">
		<div class="stand" in:comes|global={{ down: '112%' }} out:leaves|global={{ down: '112%' }}>
			<svg viewBox="0 0 800 110" preserveAspectRatio="none" aria-hidden="true">
				<path
					class="eaves"
					d="M0 104C110 92 236 66 296 28L276 2L400 16L524 2L504 28C564 66 690 92 800 104C650 92 150 92 0 104Z"
				/>
				<path
					class="holes"
					d="M400 34q7 11 0 24q-7-13 0-24M356 38q7 11 0 22q-7-11 0-22M444 38q7 11 0 22q-7-11 0-22M312 50q6 10 0 20q-6-10 0-20M488 50q6 10 0 20q-6-10 0-20M264 64q6 8 0 17q-6-9 0-17M536 64q6 8 0 17q-6-9 0-17M212 74q5 7 0 14q-5-7 0-14M588 74q5 7 0 14q-5-7 0-14"
				/>
			</svg>
			<h2 class="cut">{title}</h2>
			{@render children()}
		</div>
	</div>
</Panel>

<style>
	/* It stands on the ground, and scrolls where the stage is too low for all of it. */
	.yard {
		position: absolute;
		inset: 0 0 var(--crowd);
		display: grid;
		align-content: safe end;
		justify-items: center;
		padding: 0.6rem 1rem 0;
		overflow-y: auto;
		overflow-x: clip;
		scrollbar-width: none;
	}
	.stand {
		--roof: clamp(3.4rem, 12cqh, 6.4rem);
		--post: clamp(14px, 2.4vw, 24px);
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		gap: 0.65rem;
		width: min(45rem, 100%);
		padding: 0 clamp(1.6rem, 5vw, 3.2rem) 1rem;
		text-align: center;
	}
	.stand::before,
	.stand::after {
		content: '';
		position: absolute;
		z-index: -1;
		top: calc(var(--roof) * 0.88);
		bottom: 0;
		left: clamp(2px, 1.4vw, 14px);
		width: var(--post);
		background: var(--ink);
	}
	.stand::after {
		left: auto;
		right: clamp(2px, 1.4vw, 14px);
	}
	svg {
		width: calc(100% + clamp(4.4rem, 14vw, 10rem));
		height: var(--roof);
		margin-bottom: -0.3rem;
	}
	.eaves {
		fill: var(--ink);
	}
	.holes {
		fill: #fbd998;
	}
	h2 {
		width: calc(100% + 1.2rem);
		padding: 0.45rem 1rem 0.65rem;
		font-size: clamp(1.35rem, 3.2vw, 2rem);
	}
	@media (max-height: 30rem) {
		.stand {
			--roof: 2.6rem;
			gap: 0.4rem;
		}
	}
</style>
