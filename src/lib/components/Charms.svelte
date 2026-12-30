<!-- Between two scenes the camera goes back up the hill. The village shows where each upgrade would stand,
     and these cards say what it does. -->
<script lang="ts">
	import { CHARMS } from '#lib/game/rules.js';
	import { pointing } from '#lib/pointing.js';
	import { session } from '#lib/session.svelte.js';
	import { comes, leaves } from '#lib/ways.js';
	import Panel from './Panel.svelte';
	import Word from './Word.svelte';

	const wanted = pointing(session.want);
</script>

<Panel tone="bare" interrupts>
	<div class="offers">
		<h2 class="cut" in:comes|global={{ down: '-60cqh' }} out:leaves|global={{ down: '-60cqh' }}>
			The Elder lends you something
			<span>
				{session.pace === 'touch'
					? 'Tap the one you want'
					: 'Type its word, or click it'}{#if session.live}, or take the first in {session.seconds}{/if}
			</span>
		</h2>
		<div class="cards">
			{#each session.offers as charm, index (charm)}
				<div
					in:comes|global={{ down: '70cqh', wait: index * 0.06 }}
					out:leaves|global={{ down: '70cqh' }}
				>
					<button
						type="button"
						class={[
							'cut offer',
							{ taken: session.taken === charm, passed: session.taken && session.taken !== charm }
						]}
						onclick={() => session.pick(charm)}
						{...wanted(charm)}
					>
						{#if session.pace === 'keyboard'}
							<span class="word"><Word word={charm} /></span>
						{/if}
						<b>{CHARMS[charm].name}</b>
						<span class="does">{CHARMS[charm].does}</span>
					</button>
				</div>
			{/each}
		</div>
	</div>
</Panel>

<style>
	/* It scrolls where the stage is too low for all three cards. */
	.offers {
		position: absolute;
		inset: 0;
		overflow-x: clip;
		overflow-y: auto;
		scrollbar-width: none;
		display: grid;
		grid-template-rows: auto 1fr;
		justify-items: center;
		align-items: end;
		gap: 1rem;
		padding: 1.4rem 1rem 0.9rem;
	}
	h2 {
		--face: var(--ink);
		padding: 0.45rem 1.6rem 0.65rem;
		color: var(--cream);
		font-size: clamp(1.3rem, 3.4vw, 2rem);
		text-align: center;
	}
	h2 span {
		display: block;
		color: var(--lamp);
		font:
			600 1rem/1.4 'Atkinson Hyperlegible Next Variable',
			sans-serif;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.8rem;
		width: min(66rem, 100%);
	}
	.cards > div {
		display: grid;
	}
	.offer {
		--step: 5px;
		display: grid;
		grid-template-columns: auto 1fr;
		align-content: start;
		align-items: center;
		gap: 0.35rem 0.8rem;
		padding: 0.8rem 1rem 0.95rem;
		text-align: left;
		transition: opacity 0.2s;
	}
	.offer:is(:hover, :focus-visible, .taken) {
		--face: var(--gold);
		color: var(--ink);
		outline-color: transparent;
	}
	.passed {
		opacity: 0;
	}
	.word {
		padding: 0.15rem 0.7rem 0.25rem;
		background: var(--cream);
		color: var(--ink);
		font-size: 1.125rem;
		font-weight: 650;
	}
	.word :global(mark) {
		background: var(--ink);
		color: var(--cream);
		box-shadow: 0 0 0 0.12em var(--ink);
	}
	.word :global(mark:empty) {
		display: none;
	}
	b {
		font: 400 1.2rem/1.2 var(--carved);
	}
	.does {
		grid-column: 1 / -1;
		color: #f0d9b8;
		font-weight: 500;
		line-height: 1.4;
		text-wrap: pretty;
	}
	.offer:is(:hover, :focus-visible, .taken) .does {
		color: inherit;
	}
	@media (max-width: 48rem) {
		.offers {
			gap: 0.6rem;
			padding: 1rem 0.6rem 0.5rem;
		}
		h2 span {
			font-size: 0.875rem;
		}
		.cards {
			grid-template-columns: 1fr;
			gap: 0.4rem;
		}
		.offer {
			gap: 0.1rem 0.7rem;
			padding: 0.5rem 0.8rem 0.6rem;
		}
		.word {
			font-size: 1rem;
		}
		b {
			font-size: 1.05rem;
		}
		.does {
			font-size: 0.875rem;
			line-height: 1.3;
		}
	}
	@media (max-height: 30rem) {
		h2 {
			padding-block: 0.2rem 0.35rem;
			font-size: 1.15rem;
		}
		h2 span {
			display: none;
		}
	}
	/* Beside each other on a phone held sideways, so the village stays in sight. */
	@media (max-height: 30rem) and (min-width: 34rem) {
		.cards {
			grid-template-columns: repeat(3, 1fr);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.offer {
			transition: none;
		}
	}
</style>
