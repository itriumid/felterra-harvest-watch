<script lang="ts">
	import { board } from '#lib/board.svelte.js';
	import { focused } from '#lib/focus.js';
	import { session } from '#lib/session.svelte.js';
	import Pace from './Pace.svelte';
	import Panel from './Panel.svelte';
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

<Panel>
	<h2>{ever ? 'The best tellers of all time' : "Tonight's best tellers"}</h2>
	<div class="choices">
		<Switch
			legend="Which telling"
			choices={TELLINGS}
			value={board.endless ? 'endless' : 'dawn'}
			onchoose={(telling) => board.read({ endless: telling === 'endless' })}
		/>
		<Switch
			legend="Which board"
			choices={SPANS}
			value={board.span}
			onchoose={(span) => board.read({ span })}
		/>
		<Pace value={board.pace} onchoose={(pace) => board.read({ pace })} />
	</div>
	{#if board.problem}
		<p role="alert">{board.problem}</p>
		<button type="button" class="plaque quiet" onclick={() => board.read()}> Try again </button>
	{:else if !board.rows}
		<p class="how">Fetching the board.</p>
	{:else if !board.rows.length}
		<p>Nobody has told {ever ? 'a' : "tonight's"} story yet. You could be first.</p>
	{:else}
		<!-- A long board scrolls by itself, so it has to be reachable without a mouse. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="rows" role="region" aria-label="The board" tabindex="0">
			<table>
				<thead>
					<tr><th>Place</th><th>Name</th><th>Score</th><th>Chain</th></tr>
				</thead>
				<tbody>
					{#each board.rows as row, index (row.place)}
						{#if index && row.place > board.rows[index - 1].place + 1}
							<tr class="gap" aria-hidden="true"><td colspan="4">⋮</td></tr>
						{/if}
						<tr class={{ you: row.you }}>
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
	<div class="row">
		<button type="button" class="plaque" onclick={() => session.leaveBoard()} {@attach focused}>
			{session.origin === 'ending' ? 'Back to your run' : 'Back to the menu'}
		</button>
		{#if !board.player}
			<button type="button" class="plaque quiet" onclick={() => session.join()}>Sign in</button>
		{/if}
	</div>
	{#if board.player}
		<p>
			You're {board.player}.
			<button type="button" class="link" onclick={() => session.join()}>Change name</button>
			<button type="button" class="link" onclick={() => board.leave()}>Sign out</button>
		</p>
	{/if}
</Panel>

<style>
	.choices {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem 0.75rem;
	}
	.rows {
		width: min(30rem, 100%);
		min-height: 9rem;
		max-height: 46vh;
		overflow-y: auto;
	}
	/* On a short screen the whole panel scrolls. Two things that scroll would leave no room for either. */
	@media (max-height: 30rem) {
		.rows {
			max-height: none;
			overflow: visible;
		}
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
	table {
		width: 100%;
		border-collapse: collapse;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 0.35rem 0.7rem;
		text-align: right;
	}
	th {
		font-weight: 500;
		font-size: 0.9375rem;
	}
	:is(th, td):nth-child(2) {
		text-align: left;
		width: 60%;
		overflow-wrap: anywhere;
	}
	tbody tr {
		border-top: 1.5px solid #1d100e2e;
	}
	/* Everyone between the hundredth and the player. */
	.gap td {
		text-align: center;
		line-height: 1;
	}
	.you {
		background: var(--gold);
	}
	@media (max-width: 40rem) and (min-height: 30rem) {
		.rows {
			max-height: 30vh;
		}
	}
	@media (max-width: 40rem) {
		th,
		td {
			padding-inline: 0.45rem;
		}
	}
</style>
