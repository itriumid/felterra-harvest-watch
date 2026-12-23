<script lang="ts">
	import { focused } from '#lib/focus.js';
	import { session } from '#lib/session.svelte.js';
	import Panel from './Panel.svelte';

	const latest = $derived(session.results.slice(-8).reverse());
</script>

<Panel>
	<h2>Your last nights</h2>
	<table>
		<thead>
			<tr><th>Night</th><th>Score</th><th>Chain</th><th>Words a minute</th></tr>
		</thead>
		<tbody>
			{#each latest as result, index (index)}
				<tr>
					<!-- The prototype's practice runs had numbers from 1,000 up. -->
					<td>
						{result.night >= 1000 ? 'Practice' : result.night}{result.endless
							? ', endless'
							: result.dawn
								? ''
								: ', lost'}
					</td>
					<td class="number">{result.score.toLocaleString('en-US')}</td>
					<td class="number">{result.longest}</td>
					<td class="number">{result.words}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="how">These are kept in this browser only.</p>
	<button type="button" class="plaque" onclick={() => session.menu()} {@attach focused}>
		Back to the menu
	</button>
</Panel>

<style>
	table {
		border-collapse: collapse;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 0.35rem 0.9rem;
		text-align: right;
	}
	th {
		font-weight: 500;
		font-size: 0.9375rem;
	}
	:is(th, td):first-child {
		text-align: left;
	}
	tbody tr {
		border-top: 1.5px solid #1d100e2e;
	}
	@media (max-width: 40rem) {
		th,
		td {
			padding-inline: 0.5rem;
		}
	}
</style>
