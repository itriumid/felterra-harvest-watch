<script lang="ts">
	import { CHARMS } from '#lib/game/rules.js';
	import { session } from '#lib/session.svelte.js';
	import Panel from './Panel.svelte';
	import Picture from './Picture.svelte';
	import Word from './Word.svelte';
</script>

<Panel interrupts>
	<h2>The Elder lends you something</h2>
	<p class="how">
		{session.pace === 'touch' ? 'Tap the one you want.' : 'Type its word, or click it.'}
	</p>
	<div class="offers">
		{#each session.offers as charm (charm)}
			<button
				type="button"
				class={[
					'offer',
					{ taken: session.taken === charm, passed: session.taken && session.taken !== charm }
				]}
				onclick={() => session.pick(charm)}
			>
				<Picture {charm} />
				<span class="about">
					<b>{CHARMS[charm].name}</b>
					<span class="does">{CHARMS[charm].does}</span>
				</span>
				{#if session.pace === 'keyboard'}
					<span class="word"><Word word={charm} /></span>
				{/if}
			</button>
		{/each}
	</div>
</Panel>

<style>
	.offers {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 1rem;
		width: min(56rem, 100%);
		max-width: none;
	}
	.offer {
		display: flex;
		flex-direction: column;
		background: var(--ink);
		color: var(--cream);
		border-radius: 1.4rem;
		padding: 0.6rem 0.6rem 1.1rem;
		transition:
			translate 0.25s cubic-bezier(0.16, 1, 0.3, 1),
			background-color 0.2s,
			opacity 0.25s,
			scale 0.35s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.offer :global(canvas) {
		width: 100%;
		height: clamp(8rem, 27vh, 13rem);
		border-radius: 0.95rem;
	}
	.offer:is(:hover, :focus-visible) {
		translate: 0 -0.4rem;
	}
	.offer:is(:hover, :focus-visible, .taken) {
		background: var(--gold);
		color: var(--ink);
		outline-color: transparent;
	}
	.offer:is(:hover, :focus-visible, .taken) :is(.does, :global(mark)) {
		color: inherit;
	}
	.taken {
		scale: 1.05;
	}
	.passed {
		opacity: 0;
		scale: 0.94;
	}
	.about {
		flex: 1;
		display: grid;
		align-content: start;
		gap: 0.2rem;
		padding: 0.8rem 0.6rem 0.9rem;
	}
	b {
		font: 400 1.3rem/1.2 var(--carved);
	}
	.does {
		color: #f0d9b8;
		font-weight: 500;
		text-wrap: balance;
	}
	.word {
		align-self: center;
		border-radius: 2rem;
		box-shadow: inset 0 0 0 2px #a07d68;
		padding: 0.25rem 1.1rem 0.35rem;
		font-size: 1.2rem;
		font-weight: 650;
	}
	@media (max-width: 40rem) {
		.offers {
			grid-template-columns: 1fr;
			gap: 0.7rem;
		}
		.offer {
			flex-flow: row wrap;
			align-items: center;
			text-align: left;
			padding: 0.5rem;
		}
		.offer :global(canvas) {
			width: 6.5rem;
			height: 6.5rem;
		}
		.about {
			padding: 0.3rem 0.5rem 0.3rem 0.9rem;
		}
		b {
			font-size: 1.15rem;
		}
		.does {
			font-size: 0.9375rem;
			text-wrap: wrap;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.offer {
			transition: none;
		}
	}
</style>
