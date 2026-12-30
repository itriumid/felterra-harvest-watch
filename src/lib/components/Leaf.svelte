<!-- The six words that bring back a player whose passkey is lost, shown this once. -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { focused } from '#lib/focus.js';
	import { saveLeaf, WARNING } from '#lib/leaf.js';

	interface Props {
		name: string;
		words: string;
		ondone: () => void;
	}
	const { name, words, ondone }: Props = $props();
	/** They're forgotten as soon as this is left, while it's still going dark. */
	const [whose, mine] = untrack(() => [name, words]);

	let said = $state('');
	async function keep(how: () => Promise<void>, done: string) {
		try {
			await how();
			said = done;
		} catch {
			said = "That didn't work here. Please write the words down.";
		}
	}
</script>

<h2>A leaf to keep</h2>
<p>If you ever lose your passkey, it brings back your name and all your runs.</p>
<div class="leaves">
	<p class="carved">{whose}</p>
	<ol>
		{#each mine.split(' ') as word (word)}<li>{word}</li>{/each}
	</ol>
	<p class="how">{WARNING}</p>
</div>
<p class="how">We only show it once, and we can't read it back to you.</p>
<div class="row">
	<button
		type="button"
		class="plaque"
		onclick={() => keep(() => saveLeaf(whose, mine), 'Saved with your downloads.')}
		{@attach focused}
	>
		Save as a picture
	</button>
	<button
		type="button"
		class="plaque quiet"
		onclick={() => keep(() => navigator.clipboard.writeText(mine), 'Copied.')}
	>
		Copy the words
	</button>
	<button type="button" class="plaque quiet" onclick={ondone}>Done</button>
</div>
<p class="how said" role="status">{said}</p>

<style>
	.leaves {
		--cords: 1.3rem;
		position: relative;
		isolation: isolate;
		display: grid;
		gap: 0.45rem;
		width: min(34rem, 100%);
		text-align: left;
	}
	/* The two cords they hang from. */
	.leaves::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0.5rem var(--cords);
		border-inline: 5px solid #a8672b;
	}
	.leaves > * {
		position: relative;
		margin: 0;
		padding: 0.55rem 3.1rem 0.65rem;
		background:
			repeating-linear-gradient(#0000 0 9px, #c9964a1f 0 10px),
			linear-gradient(90deg, #e3bb6d, #f6dfa6 9% 91%, #e3bb6d);
	}
	/* The holes the cords go through. */
	.leaves > ::before,
	.leaves > ::after {
		content: '';
		position: absolute;
		top: calc(50% - 6px);
		left: calc(var(--cords) - 3.5px);
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: #2a1510;
	}
	.leaves > ::after {
		left: auto;
		right: calc(var(--cords) - 3.5px);
	}
	.leaves .carved {
		font: 400 1.6rem/1.2 var(--carved);
		overflow-wrap: anywhere;
	}
	ol {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.1rem 0.8rem;
		counter-reset: word;
		font-size: 1.25rem;
		font-weight: 700;
		list-style: none;
		user-select: text;
	}
	li {
		counter-increment: word;
	}
	li::before {
		content: counter(word);
		margin-right: 0.45rem;
		color: #6b4334;
		font-weight: 500;
		font-size: 0.95rem;
	}
	.said:empty {
		display: none;
	}
	@media (max-width: 40rem) {
		ol {
			grid-template-columns: repeat(2, 1fr);
		}
	}
</style>
