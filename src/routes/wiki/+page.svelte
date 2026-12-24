<!-- Everything in the game, explained. Chapters at the side, and a wall of carved panels in each: choosing
     one opens it beside the others. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { goto, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Picture from '#lib/components/Picture.svelte';
	import { CHAPTERS, type Chapter } from '#lib/wiki.js';

	/** What's open in each chapter. */
	const opened = $state(Object.fromEntries(CHAPTERS.map(({ id, entries }) => [id, entries[0].id])));
	let reading = $state(CHAPTERS[0].id);
	let page: HTMLElement;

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
					<div class="tiles">
						{#each chapter.entries as entry (entry.id)}
							<button
								type="button"
								class={['cut', 'tile', { pictured: entry.charm || entry.guest }]}
								aria-expanded={opened[chapter.id] === entry.id}
								aria-controls="about-{entry.id}"
								onclick={() => open(chapter, entry.id)}
							>
								{#if entry.charm || entry.guest}
									<Picture charm={entry.charm} guest={entry.guest} />
								{/if}
								{entry.name}
							</button>
						{/each}
					</div>
					{#each chapter.entries as entry (entry.id)}
						<article id="about-{entry.id}" class="cut" hidden={opened[chapter.id] !== entry.id}>
							{#if entry.charm || entry.guest}
								<div class="large"><Picture charm={entry.charm} guest={entry.guest} /></div>
							{/if}
							<h3>{entry.name}</h3>
							{#each entry.says as text (text)}<p>{text}</p>{/each}
							{#if entry.facts}
								<dl>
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
	.wiki {
		grid-row: 1 / -1;
		overflow-y: auto;
		scroll-behavior: smooth;
		scrollbar-color: var(--bark) #fbdc9c;
		display: grid;
		grid-template-columns: 16rem minmax(0, 1fr);
		align-items: start;
		color: var(--ink);
		background: #fbdc9c;
	}
	header {
		position: sticky;
		top: 0;
		height: 100dvh;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding: 2rem 1.25rem 1.5rem max(1.25rem, env(safe-area-inset-left));
		background: var(--ink);
		color: var(--cream);
		/* The stage's red hem, hung on its side. */
		border-right: 10px solid #7c1f2a;
	}
	h1 {
		font: 400 1.9rem/1.1 var(--carved);
	}
	nav {
		display: grid;
		gap: 0.15rem;
		margin-inline: -0.7rem;
	}
	nav a {
		padding: 0.5rem 0.7rem;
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
		padding-inline: 1rem;
	}
	main {
		width: min(66rem, 100%);
		padding: 1rem clamp(1rem, 4vw, 3.5rem) 5rem;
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
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 0.6rem;
		align-items: start;
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
		gap: 0.6rem;
	}
	.tile {
		min-height: 5.5rem;
		padding: 0.8rem;
		font-weight: 650;
		font-size: 1.0625rem;
		line-height: 1.25;
	}
	.pictured {
		display: grid;
		gap: 0.6rem;
		align-content: start;
		justify-items: stretch;
	}
	.tile :global(canvas) {
		width: 100%;
		aspect-ratio: 1.15;
	}
	.tile:is(:hover, :focus-visible, [aria-expanded='true']) {
		--face: var(--gold);
		color: var(--ink);
	}
	article {
		--step: 8px;
		position: sticky;
		top: 1.5rem;
		padding: 1.9rem 2rem 2.1rem;
	}
	/* What's opened lights up: its picture from the middle, then its words. */
	.large {
		animation: open 0.22s cubic-bezier(0.3, 0.7, 0.4, 1);
	}
	.large ~ * {
		animation: fade-in 0.16s 0.06s backwards;
	}
	@keyframes open {
		from {
			clip-path: circle(8% at 50% 45%);
			filter: brightness(1.15);
		}
		to {
			clip-path: circle(75% at 50% 45%);
		}
	}
	article[hidden] {
		display: none;
	}
	.large :global(canvas) {
		width: 100%;
		height: clamp(8rem, 26vh, 13rem);
		margin-bottom: 1.2rem;
	}
	h3 {
		font: 400 1.75rem/1.15 var(--carved);
		color: var(--gold);
		margin-bottom: 0.7rem;
	}
	article p {
		font-size: 1.0625rem;
		line-height: 1.55;
		text-wrap: pretty;
	}
	article p + p {
		margin-top: 0.8rem;
	}
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.4rem 1.2rem;
		margin-top: 1.2rem;
		padding-top: 1rem;
		border-top: 1.5px solid #a07d68;
	}
	dt {
		color: var(--lamp);
	}
	dd {
		font-weight: 650;
	}
	@media (max-width: 56rem) {
		.wiki {
			display: block;
		}
		header {
			position: static;
			height: auto;
			gap: 1rem;
			padding-block: 1.25rem;
			border-right: 0;
			border-bottom: 10px solid #7c1f2a;
		}
		nav {
			grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
		}
		/* Nothing is being read yet while the list is in view. */
		nav a[aria-current] {
			background: none;
			color: inherit;
		}
		nav a {
			padding-block: 0.65rem;
		}
	}
	/* One under the other, with what's open first, where it can be seen changing. */
	@media (max-width: 48rem) {
		.wall {
			grid-template-columns: minmax(0, 1fr);
		}
		article {
			position: relative;
			top: 0;
			grid-row: 1;
			padding: 1.5rem 1.4rem 1.7rem;
		}
		.tiles {
			grid-template-columns: repeat(auto-fill, minmax(6.2rem, 1fr));
		}
		.tile {
			min-height: 3.5rem;
			padding: 0.65rem;
			font-size: 1rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.wiki {
			scroll-behavior: auto;
		}
		.large {
			animation: none;
		}
	}
</style>
