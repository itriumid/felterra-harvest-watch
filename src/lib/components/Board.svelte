<script lang="ts">
	import { board } from '#lib/board.svelte.js';
	import { focused } from '#lib/focus.js';
	import { session } from '#lib/session.svelte.js';
	import { swings } from '#lib/ways.js';
	import Pace from './Pace.svelte';
	import Stand from './Stand.svelte';
	import Switch from './Switch.svelte';

	const SPANS = [
		['tonight', 'Tonight', 'Runs that began tonight. It starts over at midnight UTC.'],
		['ever', 'All time', 'The best run of each player on any night.']
	] as const;
	const TELLINGS = [
		['dawn', 'Until dawn', "Runs of a night's tale, from Play."],
		['endless', 'Endless', 'Runs that go on until the granary is empty.']
	] as const;
	$effect(() => (board.live ? board.watch() : undefined));
	const ever = $derived(board.span === 'ever');
</script>

<Stand title={ever ? 'The best tellers of all time' : "Tonight's best tellers"}>
	<div class="choices">
		<Switch
			legend="Which telling"
			choices={TELLINGS}
			value={board.endless ? 'endless' : 'dawn'}
			onchoose={(telling) => board.read({ endless: telling === 'endless' })}
			small
		/>
		<Switch
			legend="Which board"
			choices={SPANS}
			value={board.span}
			onchoose={(span) => board.read({ span })}
			small
		/>
		<Pace value={board.pace} onchoose={(pace) => board.read({ pace })} small />
	</div>
	{#if board.problem}
		<p class="cut note" role="alert">{board.problem}</p>
		<button type="button" class="plaque quiet" onclick={() => board.read()}> Try again </button>
	{:else if !board.rows}
		<p class="cut note">Fetching the board.</p>
	{:else if !board.rows.length}
		<p class="cut note">
			Nobody has told {ever ? 'a' : "tonight's"} story yet. You could be first.
		</p>
	{:else}
		<!-- A long board scrolls by itself, so it has to be reachable without a mouse. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="rows" role="region" aria-label="The board" tabindex="0">
			<table class="slats">
				<thead>
					<tr><th>Place</th><th>Name</th><th>Score</th><th>Chain</th></tr>
				</thead>
				<tbody>
					{#each board.rows as row, index (row.place)}
						{#if index && row.place > board.rows[index - 1].place + 1}
							<tr class="gap" aria-hidden="true"><td colspan="4">⋮</td></tr>
						{/if}
						<tr class={{ you: row.you }} in:swings|global={{ index }}>
							<td class="number">{row.place.toLocaleString('en-US')}</td>
							<td>
								{row.name + (row.you ? ' (you)' : '')}
							</td>
							<td class="number">{row.score.toLocaleString('en-US')}</td>
							<td class="number">{row.longest}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	<div class="cut foot">
		{#if board.rows}
			<p class="fresh">
				<button
					type="button"
					class="link"
					role="switch"
					aria-checked={board.live}
					aria-label="Live updates"
					onclick={() => board.setLive(!board.live)}
				>
					Live updates: {board.live ? 'on' : 'off'}
				</button>
				<button type="button" class="link" aria-label="Refresh" onclick={() => board.refresh()}>
					{board.fresh || 'Refresh'}
				</button>
				<span class="said" role="status">{board.fresh}</span>
			</p>
		{/if}
		<p class="how">
			{ever
				? 'Your best run on any night counts. Scores by earlier rules are kept, but not shown.'
				: 'A new board opens at midnight UTC. Your best run of the night counts.'}
		</p>
		{#if board.player}
			<p>
				You're {board.player}.
				<button type="button" class="link" onclick={() => session.join()}>Change name</button>
				<button type="button" class="link" onclick={() => session.join('words')}>
					Recovery words
				</button>
				<button type="button" class="link" onclick={() => board.leave()}>Sign out</button>
			</p>
		{/if}
	</div>
	<div class="row">
		<button type="button" class="plaque" onclick={() => session.leaveBoard()} {@attach focused}>
			{session.origin === 'ending' ? 'Back to your run' : 'Back to the menu'}
		</button>
		{#if !board.player}
			<button type="button" class="plaque quiet" onclick={() => session.join()}>Sign in</button>
		{/if}
	</div>
</Stand>

<style>
	.choices {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.4rem 0.7rem;
	}
	.note {
		padding: 0.8rem 1.5rem 0.9rem;
		margin-block: 1.2rem;
	}
	.rows {
		width: 100%;
		min-height: 9rem;
		max-height: calc(100cqh - var(--crowd) - 24.5rem);
		overflow-y: auto;
		scrollbar-color: #6b4334 transparent;
		perspective: 1200px;
	}
	/* On a short screen the whole board scrolls. Two things that scroll would leave no room for either. */
	@media (max-height: 40rem) {
		.rows {
			max-height: none;
			overflow: visible;
		}
	}
	table :is(th, td):nth-child(2) {
		width: 60%;
		text-align: left;
	}
	/* Whoever is first hangs on the best wood. */
	tbody tr:first-child:not(.you) {
		--face: var(--ink);
	}
	tbody tr:first-child {
		font-size: 1.15em;
	}
	/* What's written under the slats. */
	.foot {
		display: grid;
		justify-items: center;
		gap: 0.1rem;
		width: 100%;
		padding: 0.5rem 1rem 0.65rem;
	}
	.fresh {
		display: flex;
		justify-content: center;
		gap: 1.5rem;
	}
	/* The button shows it. This is for screen readers. */
	.said {
		position: absolute;
		clip-path: inset(50%);
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	/* Everyone between the hundredth and the player. */
	.gap td {
		padding-block: 0;
		text-align: center;
		line-height: 1;
	}
	@media (max-width: 40rem) {
		.choices {
			gap: 0.3rem;
		}
		.rows {
			max-height: calc(100cqh - var(--crowd) - 27rem);
		}
	}
	@media (max-width: 40rem) and (max-height: 48rem) {
		.rows {
			max-height: none;
			overflow: visible;
		}
	}
</style>
