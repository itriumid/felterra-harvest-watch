<!-- The menu is the village itself: every place has its name at its foot. A name is a word, like everything
     else here: type it, tap it, or walk to it. -->
<script lang="ts">
	import { door } from '#lib/door.js';
	import { focused } from '#lib/focus.js';
	import { pointing } from '#lib/pointing.js';
	import { resolve } from '$app/paths';
	import { SWARM_EVERY } from '#lib/game/rules.js';
	import { BOSS_EVERY } from '#lib/game/nights.js';
	import type { Spot } from '#lib/game/village.js';
	import { session } from '#lib/session.svelte.js';
	import { comes, follows, leaves } from '#lib/ways.js';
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
		friend: 'Send a friend a link, and tell the same tale side by side. The crowd takes sides.',
		endless: `Scene after scene until the granary is empty. The swarm comes every ${SWARM_EVERY}, and the last guest every ${BOSS_EVERY}.`,
		learn: 'Four words that show how a chain works. It takes a minute.',
		board: 'The best tellers, tonight and of all time.',
		wiki: 'Everything in the game, explained: guests, charms, chains and the board.',
		records: 'Your own last runs, kept in this browser only.'
	});
	const pointed = pointing(session.point);
	/** The run that was left waits beside the new one, at the little stage, and so does a match. */
	const spotOf = (word: string) => (['continue', 'friend'].includes(word) ? 'play' : word) as Spot;

	let width = $state(0);
	/** Half of the widest tooltip and a little air, in pixels: how near the edge one may be centered. */
	const ROOM = 144;
	/** The stage knows where the places are, once it's there. */
	const signs = $derived(session.ready && session.sized && width ? session.signs() : null);
	const names = $derived(
		[...new Set(signs ? session.words.map(spotOf) : [])].map((spot) => ({
			spot,
			words: session.words.filter((word) => spotOf(word) === spot),
			...signs![spot]
		}))
	);
	const aside = (x: number) => Math.max(ROOM, Math.min(width - ROOM, x)) - x;

	/** The way into the library starts at its door, a little above its name. */
	function mark(menu: HTMLElement) {
		if (!signs) return;
		const { left, top } = menu.getBoundingClientRect();
		door.stands(left + signs.wiki.x, top + signs.wiki.y - 60);
	}
	/** The paths on the map go around the names, so it's told how much room each one takes. */
	function hang(menu: HTMLElement) {
		if (!signs) return;
		const at = signs;
		const signed = [...menu.querySelectorAll<HTMLElement>('[data-spot]')];
		const measure = () => {
			if (!menu.isConnected || !signed[0]?.offsetWidth) return;
			const boxes = signed.map((name) => {
				const spot = name.dataset.spot as Spot;
				const { x, y } = at[spot];
				const half = name.offsetWidth / 2;
				const bottom = y + name.offsetHeight;
				return [spot, { left: x - half, right: x + half, top: y, bottom }];
			});
			session.hang(Object.fromEntries(boxes));
		};
		// They change with their letters, too.
		const observer = new ResizeObserver(measure);
		for (const name of signed) observer.observe(name);
		return () => observer.disconnect();
	}
</script>

<Panel tone="bare">
	{#if !session.off}
		<h1
			in:comes|global={{ down: '-70cqh', tilt: -2 }}
			out:leaves|global={{ down: '-70cqh', tilt: -2 }}
		>
			Harvest <br />Watch
		</h1>
		<nav
			aria-label="Menu"
			bind:clientWidth={width}
			{@attach hang}
			{@attach mark}
			in:follows|global
			out:follows|global
		>
			{#if !session.ready}
				<p class="cut wait" role="status">
					Lighting the lamp
					<span aria-hidden="true"><i></i><i></i><i></i></span>
				</p>
			{/if}
			{#each names as { spot, words, x, y } (spot)}
				<div
					class={['name', { main: spot === 'play' }]}
					data-spot={spot}
					role="presentation"
					style:left="{x}px"
					style:top="{y}px"
					style:--shift="{aside(x)}px"
					{...pointed(spot)}
				>
					{#each words as word (word)}
						<Tip text={ABOUT[word]}>
							{#snippet children(about)}
								{#if word === 'wiki'}
									<a class="cut place" href={resolve('/wiki')} aria-describedby={about}>
										<Word {word} />
									</a>
								{:else}
									<button
										type="button"
										class="cut place"
										aria-describedby={about}
										onclick={() => session.pick(word)}
										{@attach word === session.words[0] ? focused : undefined}
									>
										<Word {word} />
									</button>
								{/if}
							{/snippet}
						</Tip>
					{/each}
				</div>
			{/each}
		</nav>
		<div
			class={['say', { waiting: !session.ready }]}
			in:comes|global={{ still: true }}
			out:leaves|global={{ still: true }}
		>
			<p>
				{#if !session.learned}
					New here? Start with <b>Learn</b>.
				{:else if session.best}
					Your best tonight is <b class="number">{session.best.toLocaleString('en-US')}</b>
				{:else if session.pace === 'keyboard'}
					Type the name of a place to go there
				{:else}
					Tap a place to go there, or hold it to read more
				{/if}
			</p>
			<Pace value={session.pace} onchoose={(pace) => session.choosePace(pace)} small />
		</div>
	{/if}
</Panel>

<style>
	h1 {
		position: absolute;
		z-index: 1;
		inset: 1.4rem 0 auto;
		font: 400 clamp(3rem, min(7.4vw, 13.5cqh), 6.2rem) / 0.95 var(--carved);
		pointer-events: none;
	}
	h1 br {
		display: none;
	}
	nav {
		position: absolute;
		inset: 0;
	}
	.waiting {
		visibility: hidden;
	}
	/* Most visits are ready sooner than this shows. */
	.wait {
		--face: var(--cream);
		position: absolute;
		inset: 0;
		margin: auto;
		width: fit-content;
		height: fit-content;
		display: grid;
		justify-items: center;
		gap: 0.9rem;
		padding: 1.1rem 2rem 1.4rem;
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
			background: #b8791f;
			translate: 0 -0.35rem;
		}
		60% {
			background: var(--ink);
			translate: 0;
		}
	}
	/* Each name hangs at the foot of its place. */
	.name {
		position: absolute;
		translate: -50% 0;
		display: flex;
		gap: 0.4rem;
	}
	.name:is(:hover, :focus-within) {
		z-index: 2;
	}
	.place {
		--face: var(--cream);
		--step: 4px;
		display: grid;
		grid-auto-flow: column;
		place-content: center;
		min-height: 2.75rem;
		padding: 0.35rem 1.1rem 0.5rem;
		color: var(--ink);
		font-size: 1.3125rem;
		font-weight: 650;
		line-height: 1.3;
		text-decoration: none;
		white-space: pre;
	}
	.main {
		z-index: 1;
	}
	.main .place {
		min-height: 3.4rem;
		padding-inline: 2rem;
		font-size: 1.75rem;
	}
	.place:is(:hover, :focus-visible) {
		--face: var(--gold);
		outline-color: transparent;
	}
	.place :global(mark) {
		background: var(--ink);
		color: var(--cream);
		box-shadow: 0 0 0 0.12em var(--ink);
	}
	.place :global(mark:empty) {
		display: none;
	}
	/* In front of the cloth, where the audience sits during a run. */
	.say {
		position: absolute;
		inset: auto 0 0;
		height: calc(var(--crowd) - var(--crowd) * 0.14);
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem 2rem;
		padding-inline: 1rem;
		color: var(--cream);
	}
	@media (min-width: 48rem) and (max-aspect-ratio: 1) {
		h1 {
			font-size: min(11vw, 9cqh);
		}
	}
	@media (max-width: 48rem) {
		h1 {
			inset-block-start: 1.1rem;
			font-size: clamp(2.6rem, min(15vw, 9cqh), 5rem);
		}
		h1 br {
			display: inline;
		}
		.place {
			padding-inline: 0.8rem;
			font-size: 1.125rem;
		}
		.main .place {
			min-height: 3rem;
			padding-inline: 1.6rem;
			font-size: 1.5rem;
		}
		.main:has(:global(.about + .about)) .place {
			padding-inline: 1rem;
		}
		.say {
			gap: 0.75rem;
		}
		.say p {
			font-size: 0.9375rem;
			line-height: 1.2;
			text-align: left;
			text-wrap: balance;
		}
	}
	/* On a phone held sideways the places are nearer to each other than their names are long. */
	@media (max-height: 30rem) {
		.place {
			padding-inline: 0.8rem;
			font-size: 1.125rem;
		}
		.main .place {
			min-height: 3rem;
			padding-inline: 1.1rem;
			font-size: 1.375rem;
		}
		/* With a run to go on with there are three of them. */
		.main:has(:global(.about + .about + .about)) {
			gap: 0.2rem;
		}
		.main:has(:global(.about + .about + .about)) .place {
			min-height: 2.75rem;
			padding-inline: 0.6rem;
			font-size: 1.125rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		i {
			animation: none;
		}
	}
</style>
