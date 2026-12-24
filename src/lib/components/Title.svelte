<script lang="ts">
	import { focused } from '#lib/focus.js';
	import { resolve } from '$app/paths';
	import { SWARM_EVERY } from '#lib/game/rules.js';
	import { BOSS_EVERY } from '#lib/game/nights.js';
	import { session } from '#lib/session.svelte.js';
	import Pace from './Pace.svelte';
	import Panel from './Panel.svelte';
	import Tip from './Tip.svelte';
	import Word from './Word.svelte';

	const left = $derived(session.unfinished);
	const ABOUT: Record<string, string> = $derived({
		continue: left
			? `Go on with the ${left.endless ? 'endless run' : 'run'} you left, at scene ${left.scene + 1} with ${left.score.toLocaleString('en-US')} points.`
			: '',
		play: "Tell tonight's tale until dawn: six scenes, a last guest, and then the swarm.",
		endless: `Scene after scene until the granary is empty. The swarm comes every ${SWARM_EVERY}, and the last guest every ${BOSS_EVERY}.`,
		learn: 'Four words that show how a chain works. It takes a minute.',
		board: 'The best tellers, tonight and of all time.',
		wiki: 'Everything in the game, explained: guests, charms, chains and the board.',
		records: 'Your own last runs, kept in this browser only.'
	});
	/** The first word and the one left over at the end take a whole row. */
	const wide = (index: number) => !index || (index === session.words.length - 1 && index % 2 === 1);
	const side = (index: number) => (wide(index) || index % 2 === 0 ? 'right' : 'left');
</script>

<Panel tone="bare">
	<h1>Harvest<br />Watch</h1>
	<nav aria-label="Menu" class={['cut', { waiting: !session.ready }]}>
		{#if !session.ready}
			<p class="wait" role="status">
				Lighting the lamp
				<span aria-hidden="true"><i></i><i></i><i></i></span>
			</p>
		{/if}
		<!-- A menu entry is a word, like everything else here: type it, tap it, or walk to it. -->
		{#each session.words as word, index (word)}
			<div class={{ wide: wide(index) }}>
				<Tip text={ABOUT[word]} side={side(index)}>
					{#snippet children(about)}
						{#if word === 'wiki'}
							<a class="cut entry" href={resolve('/wiki')} aria-describedby={about}>
								<Word {word} />
							</a>
						{:else}
							<button
								type="button"
								class={['cut', 'entry', { main: !index }]}
								aria-describedby={about}
								onclick={() => session.pick(word)}
								{@attach index || !session.ready ? undefined : focused}
							>
								<Word {word} />
							</button>
						{/if}
					{/snippet}
				</Tip>
			</div>
		{/each}
	</nav>
	<p class={{ waiting: !session.ready }}>
		{#if !session.learned}
			New here? Start with <b>Learn</b>.
		{:else if session.best}
			Your best tonight is <b class="number">{session.best.toLocaleString('en-US')}</b>
		{:else if session.pace === 'keyboard'}
			Type a word to choose it
		{:else}
			Tap a word to choose it, or hold it to read more
		{/if}
	</p>
	<div class={['pace', { waiting: !session.ready }]}>
		<Pace value={session.pace} onchoose={(pace) => session.choosePace(pace)} />
	</div>
</Panel>

<style>
	h1 {
		align-self: end;
		white-space: nowrap;
		font: 400 clamp(3.25rem, min(9vw, 14vh), 7rem) / 0.95 var(--carved);
	}
	/* Room is kept for what can't be used yet, so the title doesn't move when it comes. */
	.waiting {
		visibility: hidden;
	}
	/* Most visits are ready sooner than this shows. */
	.wait {
		visibility: visible;
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.9rem;
		margin: 0;
		color: var(--ink);
		animation: come 0.4s 0.5s both;
	}
	/* Three grains of rice, lit in turn. */
	.wait span {
		display: flex;
		gap: 0.7rem;
	}
	i {
		width: 0.6rem;
		height: 1.15rem;
		border-radius: 60% 60% 50% 50% / 75% 75% 35% 35%;
		rotate: 18deg;
		background: var(--ink);
		animation: glow 1.2s infinite ease-in-out;
	}
	i:nth-child(2) {
		animation-delay: 0.2s;
	}
	i:nth-child(3) {
		animation-delay: 0.4s;
	}
	@keyframes come {
		from {
			opacity: 0;
		}
	}
	@keyframes glow {
		30% {
			background: var(--cream);
			translate: 0 -0.35rem;
		}
		60% {
			background: var(--ink);
			translate: 0;
		}
	}
	/* One wall of joined panels. */
	nav {
		--face: var(--bark);
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.45rem;
		width: min(25rem, 100%);
		padding: 0.8rem;
		margin-top: clamp(1.25rem, 4.5vh, 2.75rem);
	}
	.wide {
		grid-column: 1 / -1;
	}
	.entry {
		display: grid;
		grid-auto-flow: column;
		place-content: center;
		width: 100%;
		min-height: 3.4rem;
		padding: 0.3rem 1rem 0.4rem;
		font-size: 1.35rem;
		font-weight: 550;
		line-height: 1.4;
		text-decoration: none;
		white-space: pre;
	}
	/* A thin line cut along the edge. */
	.entry::after {
		content: '';
		position: absolute;
		inset: 5px 14px;
		border-block: 1.5px solid #a07d68;
		opacity: 0.75;
		pointer-events: none;
	}
	.main {
		min-height: 4.4rem;
		font-size: 1.8rem;
	}
	.wide:not(:first-of-type) .entry {
		min-height: 2.75rem;
		font-size: 1.15rem;
	}
	.entry:is(:hover, :focus-visible) {
		--face: var(--gold);
		color: var(--ink);
		outline-color: transparent;
	}
	.entry:is(:hover, :focus-visible)::after {
		border-color: #7d4710;
	}
	.entry:is(:hover, :focus-visible) :global(mark) {
		color: #7d4710;
	}
	/* With no room beside the wall, what's said about an entry goes under it. */
	@media (max-width: 62rem) {
		nav :global(.about) {
			position: static;
		}
		/* Named closely enough to win over the place the tooltip gives itself. */
		nav :global(.about .tip.cut) {
			inset: calc(100% + 0.5rem) 0 auto;
			width: auto;
			max-width: none;
		}
	}
	p {
		color: var(--cream);
		margin-top: clamp(1.1rem, 3.5vh, 2rem);
	}
	.pace {
		align-self: end;
	}
	@media (max-height: 30rem) {
		h1 {
			align-self: center;
			font-size: min(8vw, 24vh);
		}
		nav {
			gap: 0.3rem;
			margin: 0;
			padding: 0.6rem;
		}
		.entry,
		.wide:not(:first-of-type) .entry {
			min-height: 2.5rem;
			font-size: 1.1rem;
			padding-block: 0.1rem 0.2rem;
		}
		.main {
			min-height: 3rem;
			font-size: 1.4rem;
		}
		p {
			margin: 0;
			font-size: 0.9375rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		i {
			animation: none;
		}
	}
</style>
