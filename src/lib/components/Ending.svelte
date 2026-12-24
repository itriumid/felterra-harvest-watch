<script lang="ts">
	import { focused } from '#lib/focus.js';
	import { CHARMS } from '#lib/game/rules.js';
	import { session, type Ending } from '#lib/session.svelte.js';
	import { copy, hand, hands } from '#lib/share.js';
	import Panel from './Panel.svelte';
	import Picture from './Picture.svelte';
	import Standing from './Standing.svelte';

	const { ending }: { ending: Ending } = $props();
	const phone = hands();
	let shared = $state(phone ? 'Share picture' : 'Copy picture');
	let busy = false;

	const count = (value: number) => value.toLocaleString('en-US');
	async function share() {
		const shown = session.shown();
		if (!shown || busy) return;
		busy = true;
		try {
			if (!phone) shared = (await copy(shown)) === 'copied' ? 'Copied' : 'Saved';
			else if (await hand(shown)) shared = 'Shared';
		} catch {
			shared = phone ? "Couldn't share" : "Couldn't copy";
		}
		busy = false;
	}
</script>

<Panel tone={ending.dawn ? 'lit' : 'dark'} interrupts>
	<h2>{ending.dawn ? 'The story held until dawn' : 'The granary is empty'}</h2>
	<p>
		{ending.dawn
			? ending.closing
			: ending.endless
				? `You kept them listening for ${ending.scenes} ${ending.scenes === 1 ? 'scene' : 'scenes'}. Everyone went home, some of them with rice.`
				: 'The story stopped before the night did. Everyone went home, some of them with rice.'}
	</p>
	<div class="total number">{count(ending.score)}</div>
	<p class="how">
		{#if ending.score <= ending.before}
			Your best is <span class="number">{count(ending.before)}</span>.
		{:else if ending.before}
			Your best yet. It was <span class="number">{count(ending.before)}</span>.
		{:else}
			{ending.endless ? 'Your first endless score.' : 'Your first score on this night.'}
		{/if}
	</p>
	<Standing />
	<dl>
		<dt>Longest chain</dt>
		<dd class="number">{ending.longest}</dd>
		<dt>Listeners</dt>
		<dd class="number">{ending.listeners}</dd>
		<dt>{ending.endless ? 'Scenes' : 'Sacks left'}</dt>
		<dd class="number">{ending.endless ? ending.scenes : ending.sacks}</dd>
		<dt>Words a minute</dt>
		<dd class="number">{ending.words}</dd>
		<dt>Accuracy</dt>
		<dd class="number">{Math.floor(ending.accuracy * 100)}%</dd>
	</dl>
	{#if ending.charms.length}
		<ul>
			{#each ending.charms as charm (charm)}
				<li><Picture {charm} />{CHARMS[charm].name}</li>
			{/each}
		</ul>
	{/if}
	<div class="row">
		<button
			type="button"
			class="plaque"
			onclick={() => session.begin(ending.endless)}
			{@attach focused}
		>
			Tell it again
		</button>
		<button type="button" class="plaque quiet" onclick={share}>{shared}</button>
		<button type="button" class="plaque quiet" onclick={() => session.menu()}>Menu</button>
	</div>
</Panel>

<style>
	.total {
		font-size: clamp(3rem, 12vw, 5rem);
		line-height: 1;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(2, auto);
		gap: 0.15rem 1.5rem;
		font-weight: 600;
	}
	dt {
		text-align: right;
	}
	dd {
		text-align: left;
	}
	ul {
		list-style: none;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem 1.4rem;
		font-weight: 650;
	}
	li {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
		font-size: 0.9375rem;
	}
	li :global(canvas) {
		width: 4rem;
		height: 4rem;
		border: 3px solid var(--ink);
	}
</style>
