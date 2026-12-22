<script lang="ts">
	import { focused } from '#lib/focus.js';
	import { session } from '#lib/session.svelte.js';
	import Panel from './Panel.svelte';
	import Word from './Word.svelte';
</script>

<Panel tone="bare">
	<h1>Harvest<br />Watch</h1>
	<nav aria-label="Menu">
		<!-- A menu entry is a word, like everything else here: type it, tap it, or walk to it. -->
		{#each session.words as word, index (word)}
			<button
				type="button"
				class={['entry', { main: !index }]}
				onclick={() => session.pick(word)}
				{@attach index ? undefined : focused}
			>
				<Word {word} />
			</button>
		{/each}
	</nav>
	<p>
		{#if !session.learned}
			New here? Start with <b>learn</b>.
		{:else if session.best}
			Your best tonight is <b>{session.best.toLocaleString('en-US')}</b>
		{:else if session.pace === 'keyboard'}
			Type a word to choose it
		{:else}
			Tap a word to choose it
		{/if}
	</p>
	<fieldset>
		<legend>How you'll type</legend>
		{#each [['keyboard', 'Keyboard'], ['touch', 'Touch']] as const as [pace, name] (pace)}
			<label>
				<input
					type="radio"
					name="pace"
					value={pace}
					checked={session.pace === pace}
					onchange={() => session.choosePace(pace)}
				/>{name}
			</label>
		{/each}
	</fieldset>
</Panel>

<style>
	h1 {
		align-self: end;
		white-space: nowrap;
		font-size: clamp(3.25rem, min(9vw, 14vh), 7rem);
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.03em;
	}
	nav {
		display: grid;
		justify-items: center;
		gap: 0.9rem;
		margin-top: clamp(1.75rem, 6vh, 3.5rem);
	}
	.entry {
		min-width: 11rem;
		background: var(--ink);
		color: var(--cream);
		border-radius: 3rem;
		padding: 0.3rem 2rem 0.5rem;
		font-size: 1.35rem;
		font-weight: 650;
		line-height: 1.4;
		transition:
			background-color 0.2s,
			scale 0.2s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.main {
		font-size: 1.75rem;
		min-width: 14rem;
	}
	.entry:is(:hover, :focus-visible) {
		background: var(--gold);
		color: var(--ink);
		outline-color: transparent;
		scale: 1.04;
	}
	.entry:is(:hover, :focus-visible) :global(mark) {
		color: #7d4710;
	}
	p {
		color: var(--cream);
		margin-top: clamp(1.1rem, 3.5vh, 2rem);
	}
	fieldset {
		align-self: end;
		border: 0;
		display: flex;
		gap: 0.25rem;
		background: var(--ink);
		color: var(--cream);
		border-radius: 2rem;
		padding: 0.25rem;
	}
	legend {
		float: left;
		position: absolute;
		clip-path: inset(50%);
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	label {
		position: relative;
		padding: 0.45rem 1.1rem;
		border-radius: 2rem;
		font-weight: 650;
		cursor: pointer;
	}
	input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
	label:has(:checked) {
		background: var(--cream);
		color: var(--ink);
	}
	label:has(:focus-visible) {
		outline: 2px solid currentColor;
		outline-offset: -5px;
	}
	@media (max-height: 30rem) {
		h1 {
			align-self: center;
			font-size: min(8vw, 24vh);
		}
		nav {
			gap: 0.5rem;
			margin: 0;
		}
		.entry {
			font-size: 1.15rem;
			padding-block: 0.2rem 0.35rem;
		}
		p {
			margin: 0;
			font-size: 0.9375rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.entry {
			transition: none;
		}
	}
</style>
