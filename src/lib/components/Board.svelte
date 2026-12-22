<script lang="ts">
	import { board } from '#lib/board.svelte.js';
	import { focused } from '#lib/focus.js';
	import { session } from '#lib/session.svelte.js';
	import Pace from './Pace.svelte';
	import Panel from './Panel.svelte';
</script>

<Panel>
	<h2>Tonight's best tellers</h2>
	<Pace value={board.pace} onchoose={(pace) => board.read(pace)} />
	{#if board.problem}
		<p role="alert">{board.problem}</p>
		<button type="button" class="plaque quiet" onclick={() => board.read(board.pace)}>
			Try again
		</button>
	{:else if !board.rows}
		<p class="how">Fetching the board.</p>
	{:else if !board.rows.length}
		<p>Nobody has told tonight's story yet. You could be first.</p>
	{:else}
		<!-- A long board scrolls by itself, so it has to be reachable without a mouse. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="rows" role="region" aria-label="The board" tabindex="0">
			<table>
				<thead>
					<tr><th>Place</th><th>Name</th><th>Score</th><th>Chain</th></tr>
				</thead>
				<tbody>
					{#each board.rows as row (row.place)}
						<tr class={{ you: row.you }}>
							<td class="number">{row.place}</td>
							<td>
								{row.name}{#if row.you}<span class="unseen"> (you)</span>{/if}
							</td>
							<td class="number">{row.score.toLocaleString('en-US')}</td>
							<td class="number">{row.longest}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
	<p class="how">A new board opens at midnight UTC. Your best run of the night counts.</p>
	<div class="row">
		<button type="button" class="plaque" onclick={() => session.leaveBoard()} {@attach focused}>
			{session.origin === 'ending' ? 'Back to your run' : 'Back to the menu'}
		</button>
		{#if board.player}
			<button type="button" class="plaque quiet" onclick={() => session.join()}>Change name</button>
			<button type="button" class="plaque quiet" onclick={() => board.leave()}>
				Sign out {board.player}
			</button>
		{:else}
			<button type="button" class="plaque quiet" onclick={() => session.join()}>Sign in</button>
		{/if}
	</div>
</Panel>

<style>
	.rows {
		width: min(30rem, 100%);
		max-height: 46vh;
		overflow-y: auto;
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
	.you {
		background: var(--gold);
	}
	.unseen {
		position: absolute;
		clip-path: inset(50%);
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	@media (max-width: 40rem) {
		th,
		td {
			padding-inline: 0.45rem;
		}
	}
</style>
