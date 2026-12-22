<!-- Where the run that just ended stands on tonight's board, and the way onto it. -->
<script lang="ts">
	import { board } from '#lib/board.svelte.js';
	import { session } from '#lib/session.svelte.js';

	const { standing } = $derived(board);
</script>

{#snippet look()}
	<button type="button" class="link" onclick={() => session.showBoard()}>See the board</button>
{/snippet}

{#if standing.is === 'checked'}
	<button type="button" class="plaque" onclick={() => session.join()}>Put it on the board</button>
	{@render look()}
{:else if standing.is === 'shown'}
	<p>
		{board.player}, you're number <b class="number">{standing.place}</b> tonight.
		{@render look()}
	</p>
{:else if standing.is === 'failed'}
	<p>
		{standing.problem}
		<button
			type="button"
			class="link"
			onclick={() => (board.player ? board.save() : session.join())}
		>
			Try again
		</button>
	</p>
{:else}
	<p class="how">
		{#if standing.is === 'checking'}
			The Elder is counting the grains.
		{:else if standing.is === 'saving'}
			The Elder is writing it down.
		{:else if standing.is === 'held'}
			What a run. Someone will look at it before it goes on the board.
		{:else}
			This one wasn't checked, so it only counts here.
		{/if}
		{#if standing.is === 'held' || standing.is === 'unchecked'}{@render look()}{/if}
	</p>
{/if}

<style>
	.link {
		font-weight: 650;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		padding: 0.35rem 0.25rem;
	}
</style>
