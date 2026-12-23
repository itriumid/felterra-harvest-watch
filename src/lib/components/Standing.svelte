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
		{standing.name}, you're number <b class="number">{standing.place.toLocaleString('en-US')}</b>
		tonight.
		{@render look()}
	</p>
{:else if standing.is === 'outdated'}
	<p>
		The game was updated while you played, so this one only counts here.
		<button type="button" class="link" onclick={() => location.reload()}>
			Get the new version
		</button>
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
