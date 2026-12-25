<!-- The village's library: everything in the game, explained. The chapters are on the shelf at the side, and
     each has a pile of palm leaf books, tied between their covers. Choosing one hangs up its leaves. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { goto, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Picture from '#lib/components/Picture.svelte';
	import { CHAPTERS, type Chapter } from '#lib/wiki.js';

	/** What's open in each chapter. */
	const opened = $state(Object.fromEntries(CHAPTERS.map(({ id, entries }) => [id, entries[0].id])));
	let reading = $state(CHAPTERS[0].id);
	let page: HTMLElement | undefined;

	async function open(chapter: Chapter, id: string) {
		opened[chapter.id] = id;
		replaceState(resolve(`/wiki#${id}`), {});
		await tick();
		// On a phone it opens above the panels, which may be out of sight.
		document.getElementById(`about-${id}`)?.scrollIntoView({ block: 'nearest' });
	}
	/** Opens whatever the address names, so anything here can be linked to. */
	async function follow() {
		const id = location.hash.slice(1);
		const chapter = CHAPTERS.find((one) => one.entries.some((entry) => entry.id === id));
		if (!chapter) return;
		opened[chapter.id] = id;
		await tick();
		// At once: gliding past every chapter on the way takes long, and longer on a slow phone.
		document.getElementById(chapter.id)?.scrollIntoView({ behavior: 'instant' });
	}
	/** The chapter being read is the last one that has reached the top. */
	function mark() {
		// The last scroll can still arrive when the reader has already left.
		if (!page?.isConnected) return;
		const reached = CHAPTERS.filter(
			({ id }) => document.getElementById(id)!.getBoundingClientRect().top < innerHeight * 0.35
		);
		const end = page.scrollTop + page.clientHeight >= page.scrollHeight - 2;
		reading = (end ? CHAPTERS : reached).at(-1)?.id ?? CHAPTERS[0].id;
	}
	onMount(() => {
		void follow().then(mark);
	});
</script>

<svelte:head>
	<title>Harvest Watch wiki</title>
	<meta
		name="description"
		content="How to play Harvest Watch: chains, guests, charms, the swarm, endless and the board."
	/>
</svelte:head>
<svelte:window
	onhashchange={follow}
	onkeydown={(event) => event.key === 'Escape' && goto(resolve('/'))}
/>

<div class="wiki" bind:this={page} onscroll={mark}>
	<header>
		<h1>Harvest Watch wiki</h1>
		<nav aria-label="Chapters">
			{#each CHAPTERS as { id, name } (id)}
				<a href="#{id}" aria-current={reading === id ? 'true' : undefined}>{name}</a>
			{/each}
		</nav>
		<a class="plaque quiet" href={resolve('/')}>Back to the game</a>
	</header>
	<main>
		{#each CHAPTERS as chapter (chapter.id)}
			<section id={chapter.id} aria-labelledby="{chapter.id}-name">
				<h2 id="{chapter.id}-name">{chapter.name}</h2>
				<p class="intro">{chapter.about}</p>
				<div class="wall">
					<div class="pile">
						{#each chapter.entries as entry (entry.id)}
							<button
								type="button"
								class="bundle"
								aria-expanded={opened[chapter.id] === entry.id}
								aria-controls="about-{entry.id}"
								onclick={() => open(chapter, entry.id)}
							>
								{entry.name}
							</button>
						{/each}
					</div>
					{#each chapter.entries as entry (entry.id)}
						<article id="about-{entry.id}" hidden={opened[chapter.id] !== entry.id}>
							<h3 class="leaf">{entry.name}</h3>
							{#if entry.charm || entry.guest}
								<div class="leaf"><Picture charm={entry.charm} guest={entry.guest} /></div>
							{/if}
							{#each entry.says as text (text)}<p class="leaf">{text}</p>{/each}
							{#if entry.facts}
								<dl class="leaf">
									{#each entry.facts as [name, value] (name)}
										<dt>{name}</dt>
										<dd>{value}</dd>
									{/each}
								</dl>
							{/if}
						</article>
					{/each}
				</div>
			</section>
		{/each}
	</main>
</div>

<style>
	/* The walls are wood, with the lamp behind whoever reads. They stay while the books go by. */
	.wiki {
		grid-row: 1 / -1;
		overflow-y: auto;
		scroll-behavior: smooth;
		scrollbar-color: #6b4334 #241210;
		display: grid;
		grid-template-columns: 15.5rem minmax(0, 1fr);
		align-items: start;
		color: var(--cream);
		background:
			repeating-linear-gradient(90deg, #0000 0 5.9rem, #1d100e38 0 6.1rem),
			radial-gradient(circle at 56% 26%, #8f4f30, #7c4229 24%, #5f2e20 56%, #41201a 86%, #241210);
	}
	header {
		position: sticky;
		top: 0;
		height: 100dvh;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 1.2rem;
		padding: 2rem 1rem 1.3rem max(1.4rem, env(safe-area-inset-left));
		background: #241210e0;
	}
	h1 {
		font: 400 1.75rem/1.1 var(--carved);
	}
	nav {
		display: grid;
		gap: 0.2rem;
	}
	/* Each chapter lies on a shelf board. */
	nav a {
		padding: 0.6rem 0.8rem 0.5rem;
		border-bottom: 9px solid var(--ink);
		color: inherit;
		font-weight: 600;
		font-size: 1.0625rem;
		text-decoration: none;
	}
	nav a:hover {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}
	nav a:focus-visible {
		outline-offset: -3px;
	}
	nav a[aria-current] {
		background: var(--gold);
		color: var(--ink);
	}
	header .plaque {
		margin-top: auto;
		text-align: center;
		text-decoration: none;
		padding-inline: 0.8rem;
	}
	main {
		width: min(66rem, 100%);
		padding: 0 clamp(1rem, 4vw, 3.5rem) 5rem;
	}
	/* On the way in the shelf slides along its wall, and the books settle after it. */
	:global([data-trip='inside']:active-view-transition) header {
		animation: slide 0.5s 0.12s cubic-bezier(0.16, 1, 0.3, 1) backwards;
	}
	:global([data-trip='inside']:active-view-transition) main {
		animation: settle 0.4s 0.22s cubic-bezier(0.16, 1, 0.3, 1) backwards;
	}
	@keyframes slide {
		from {
			transform: translateX(-100%);
		}
	}
	@keyframes settle {
		from {
			transform: translateY(1.6rem);
			opacity: 0;
		}
	}
	section {
		padding-top: 2.5rem;
	}
	h2 {
		font-size: clamp(2rem, 4vw, 2.75rem);
	}
	.intro {
		max-width: 38rem;
		margin: 0.4rem 0 1.4rem;
		font-size: 1.125rem;
		font-weight: 600;
		text-wrap: pretty;
	}
	.wall {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
		gap: 1.6rem;
		align-items: start;
	}
	.pile {
		display: grid;
		gap: 0.3rem;
	}
	/* A closed book: two wooden covers with the leaves between them, tied with two cords. */
	.bundle {
		--wood: #6f412e;
		--edge: #4d2c20;
		--cord: #e0a24d;
		position: relative;
		min-height: 3.3rem;
		padding: 0.45rem 3.4rem 1.15rem;
		color: var(--cream);
		font-weight: 650;
		font-size: 1.0625rem;
		line-height: 1.25;
		background:
			linear-gradient(to top, var(--edge) 0 5px, #0000 0 15px, var(--wood) 0),
			repeating-linear-gradient(#f7e2ae 0 2px, #a97d4c 0 3px);
		transition: translate 0.2s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.bundle::before,
	.bundle::after {
		content: '';
		position: absolute;
		inset-block: -2px;
		left: 2.1rem;
		width: 5px;
		background: var(--cord);
	}
	.bundle::after {
		left: auto;
		right: 2.1rem;
	}
	.bundle:is(:hover, :focus-visible) {
		translate: 0.4rem 0;
	}
	/* Around the open one, too: its own letters are as dark as the wall. */
	.bundle:focus-visible {
		outline-color: var(--cream);
	}
	/* The one that's open is pulled out of the pile. */
	.bundle[aria-expanded='true'] {
		--wood: var(--gold);
		--edge: #b8791f;
		--cord: #7c1f2a;
		color: var(--ink);
		translate: 1rem 0;
	}
	/* Its leaves hang from the same two cords, one under the other. */
	article {
		--cords: 2.1rem;
		position: sticky;
		top: 1.5rem;
		isolation: isolate;
		display: grid;
		gap: 0.5rem;
		color: var(--ink);
	}
	article[hidden] {
		display: none;
	}
	article::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0.5rem var(--cords);
		border-inline: 5px solid #e0a24d;
	}
	.leaf {
		position: relative;
		padding: 0.75rem 3.9rem 0.85rem;
		font-size: 1.0625rem;
		font-weight: 500;
		line-height: 1.5;
		text-wrap: pretty;
		background:
			repeating-linear-gradient(#0000 0 9px, #c9964a1f 0 10px),
			linear-gradient(90deg, #e9c67f, #f8e3b0 9% 91%, #e9c67f);
		animation: unfold 0.24s cubic-bezier(0.16, 1, 0.3, 1) backwards;
	}
	.leaf:nth-child(2) {
		animation-delay: 0.03s;
	}
	.leaf:nth-child(n + 3) {
		animation-delay: 0.06s;
	}
	.leaf:nth-child(n + 4) {
		animation-delay: 0.09s;
	}
	@keyframes unfold {
		from {
			transform: translateY(-70%);
			opacity: 0;
		}
	}
	/* The holes the cords go through. */
	.leaf::before,
	.leaf::after {
		content: '';
		position: absolute;
		top: calc(50% - 7px);
		left: calc(var(--cords) - 4.5px);
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: #2a1510;
	}
	.leaf::after {
		left: auto;
		right: calc(var(--cords) - 4.5px);
	}
	h3 {
		font-family: var(--carved);
	}
	h3.leaf {
		font-size: 1.6rem;
		font-weight: 400;
		line-height: 1.15;
	}
	.leaf :global(canvas) {
		display: block;
		width: 100%;
		height: clamp(8rem, 24vh, 11rem);
	}
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.3rem 1.1rem;
	}
	dt {
		color: #6b3a08;
	}
	dd {
		font-weight: 700;
	}
	@media (max-width: 56rem) {
		.wiki {
			display: block;
		}
		header {
			position: static;
			height: auto;
			padding-block: 1.25rem;
		}
		nav {
			grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
			column-gap: 0.6rem;
		}
		/* Nothing is being read yet while the list is in view. */
		nav a[aria-current] {
			background: none;
			color: inherit;
		}
	}
	/* One under the other, with what's open first, where it can be seen changing. */
	@media (max-width: 48rem) {
		.wall {
			grid-template-columns: minmax(0, 1fr);
			gap: 1rem;
		}
		article {
			--cords: 1.1rem;
			position: relative;
			top: 0;
			grid-row: 1;
		}
		.leaf {
			padding-inline: 2.5rem;
			font-size: 1rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wiki {
			scroll-behavior: auto;
		}
		.leaf,
		header,
		main {
			animation: none !important;
		}
		.bundle {
			transition: none;
		}
	}
</style>
