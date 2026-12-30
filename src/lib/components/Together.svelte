<!-- What a match adds over the stage: the last seconds before it begins, and word of a broken line. -->
<script lang="ts">
	import { board } from '#lib/board.svelte.js';
	import { friend } from '#lib/friend.svelte.js';
	import { session } from '#lib/session.svelte.js';

	const soon = $derived(session.screen === 'play' && session.seconds > 0 && !friend.verdict);
	const gone = $derived(!!friend.rival && !friend.rival.here && !friend.verdict);
</script>

{#if soon}
	<div class="cut soon">
		<p>{board.player ?? 'You'} and {friend.rival?.name ?? 'your friend'}</p>
		<b class="number">{session.seconds}</b>
		{#if friend.rival?.slow}
			<p class="how">
				The line to {friend.rival.name ?? 'your friend'} is slow. It should still work.
			</p>
		{/if}
	</div>
{/if}
<div class="word" role="status">
	{#if !friend.verdict && !friend.open}
		<p class="cut">Your connection is gone. Keep telling, we're bringing it back.</p>
	{:else if gone}
		<p class="cut">{friend.name} is reconnecting.</p>
	{/if}
</div>

<style>
	.soon {
		position: absolute;
		inset: 0;
		margin: auto;
		width: fit-content;
		height: fit-content;
		max-width: calc(100% - 1.5rem);
		padding: 1rem 2.4rem 1.3rem;
		display: grid;
		justify-items: center;
		text-align: center;
		font-weight: 650;
	}
	.soon .number {
		color: var(--gold);
		font-size: 4.5rem;
		line-height: 1.1;
	}
	.word {
		position: absolute;
		inset: auto 0 calc(var(--crowd) + 0.75rem);
		display: grid;
		justify-items: center;
		padding-inline: 0.75rem;
		pointer-events: none;
	}
	.word p {
		padding: 0.35rem 1.2rem 0.5rem;
		font-weight: 650;
		text-align: center;
	}
</style>
