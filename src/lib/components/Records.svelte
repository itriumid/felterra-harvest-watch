<script lang="ts">
	import { focused } from '#lib/focus.js';
	import { session } from '#lib/session.svelte.js';
	import { swings } from '#lib/ways.js';
	import Stand from './Stand.svelte';

	const latest = $derived(session.results.slice(-8).reverse());
</script>

<Stand title="Your last nights">
	<table class="slats">
		<thead>
			<tr><th>Night</th><th>Score</th><th>Chain</th><th>Words a minute</th></tr>
		</thead>
		<tbody>
			{#each latest as result, index (index)}
				<tr in:swings|global={{ index }}>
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
	<p class="cut how">These are kept in this browser only.</p>
	<button type="button" class="plaque" onclick={() => session.menu()} {@attach focused}>
		Back to the menu
	</button>
</Stand>

<style>
	table :is(th, td):first-child {
		text-align: left;
	}
	p {
		padding: 0.3rem 1rem 0.45rem;
	}
</style>
