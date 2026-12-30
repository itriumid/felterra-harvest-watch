<script lang="ts">
	import { focused } from '#lib/focus.js';
	import { CHARMS } from '#lib/game/rules.js';
	import { session } from '#lib/session.svelte.js';
	import Panel from './Panel.svelte';
	import Picture from './Picture.svelte';
</script>

<Panel>
	{#if session.live}
		<h2>The tale goes on</h2>
		<p>A match waits for nobody. If you leave it, your friend wins.</p>
	{:else}
		<h2>The lamp is waiting</h2>
	{/if}
	{#if session.kit.length}
		<ul class="cut" aria-label="Your upgrades">
			{#each session.kit as { charm, spent, now } (charm)}
				<li class={{ spent }}>
					<Picture {charm} />
					<div>
						<b>{CHARMS[charm].name}</b>
						<span>{CHARMS[charm].does}</span>
					</div>
					<span class="now">{now}</span>
				</li>
			{/each}
		</ul>
	{/if}
	<div class="row">
		<button type="button" class="plaque" onclick={() => session.resume()} {@attach focused}>
			Carry on
		</button>
		<button type="button" class="plaque quiet" onclick={() => session.menu()}>
			{session.live ? 'Leave the match' : 'Leave for the menu'}
		</button>
	</div>
</Panel>

<style>
	ul {
		width: 100%;
		padding: 0.5rem 1.1rem;
		list-style: none;
		text-align: left;
	}
	li {
		display: grid;
		grid-template-columns: 3.75rem 1fr 7rem;
		align-items: center;
		gap: 0.9rem;
		padding-block: 0.6rem;
	}
	li + li {
		border-top: 1px solid #6b4334;
	}
	li :global(canvas) {
		width: 3.75rem;
		height: 3.75rem;
	}
	.spent :global(canvas) {
		filter: brightness(0.5);
	}
	b {
		display: block;
		font: 400 1.2rem/1.25 var(--carved);
	}
	span {
		color: #f0d9b8;
		line-height: 1.35;
	}
	.now {
		color: var(--cream);
		font-weight: 650;
		text-align: right;
		text-wrap: balance;
	}
	/* With little room the buttons come first, so carrying on never takes a scroll. */
	@media (max-width: 40rem), (max-height: 46rem) {
		ul {
			order: 1;
		}
	}
	@media (max-width: 40rem) {
		ul {
			padding-inline: 0.8rem;
		}
		li {
			grid-template-columns: 3.25rem 1fr;
			column-gap: 0.8rem;
			row-gap: 0;
		}
		li :global(canvas) {
			grid-row: span 2;
			width: 3.25rem;
			height: 3.25rem;
		}
		span {
			font-size: 0.9375rem;
		}
		.now {
			grid-column: 2;
			text-align: left;
		}
	}
</style>
