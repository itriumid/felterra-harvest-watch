<script lang="ts">
	import { untrack } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import Board from '#lib/components/Board.svelte';
	import Charms from '#lib/components/Charms.svelte';
	import Friend from '#lib/components/Friend.svelte';
	import Ending from '#lib/components/Ending.svelte';
	import Header from '#lib/components/Header.svelte';
	import Join from '#lib/components/Join.svelte';
	import Keys from '#lib/components/Keys.svelte';
	import Kit from '#lib/components/Kit.svelte';
	import Lesson from '#lib/components/Lesson.svelte';
	import Paused from '#lib/components/Paused.svelte';
	import Records from '#lib/components/Records.svelte';
	import Together from '#lib/components/Together.svelte';
	import Title from '#lib/components/Title.svelte';
	import { friend } from '#lib/friend.svelte.js';
	import { LESSON_STEPS, session } from '#lib/session.svelte.js';

	let main: HTMLElement;

	onNavigate(() => {
		session.going = true;
	});

	/** Moves between a panel's buttons with the arrow keys. */
	function walk(by: 1 | -1) {
		const buttons = [...main.querySelectorAll<HTMLElement>('button, a')].filter(
			(button) => !button.closest('[inert]') // a panel on its way out
		);
		const at = buttons.findIndex((button) => button === document.activeElement);
		buttons[(at + (at < 0 && by < 0 ? 0 : by) + buttons.length) % buttons.length]?.focus();
	}

	function onkeydown(event: KeyboardEvent) {
		const { key, target } = event;
		const { screen } = session;
		const typing = screen === 'play' || screen === 'lesson';
		const held = event.metaKey || event.ctrlKey || event.altKey;
		// With one of those keys Backspace takes a whole word, and here it always does.
		if ((held && !(typing && key === 'Backspace')) || event.repeat) return;
		if (key === 'Escape') {
			if (screen === 'play' || screen === 'paused') session.leave();
		} else if (typing && ['Backspace', ' ', 'Enter', 'Tab'].includes(key)) {
			if (screen === 'lesson' && key !== 'Backspace') {
				// The lesson has a button of its own to reach.
				if (key === 'Enter' && session.lessonStep === LESSON_STEPS) {
					event.preventDefault();
					session.endLesson();
				}
				return;
			}
			event.preventDefault();
			if (key === 'Backspace') session.letGo();
		} else if (/^Arrow/.test(key)) {
			if (typing || target instanceof HTMLInputElement) return;
			// A long board scrolls with them.
			if (target instanceof Element && target.closest('[role="region"]')) return;
			event.preventDefault();
			walk(key === 'ArrowDown' || key === 'ArrowRight' ? 1 : -1);
		} else if (/^[a-z]$/i.test(key)) {
			// Touch has its own pace and its own board, so a keyboard sits those runs out.
			if (!typing || session.pace === 'keyboard') session.letter(key.toLowerCase());
		}
	}
</script>

<svelte:head>
	<title>Harvest Watch</title>
	<meta
		name="description"
		content="A typing game. Tell the story word by word, and the hungry animals sit down to listen instead of taking the rice."
	/>
</svelte:head>
<svelte:window
	{onkeydown}
	ononline={() => friend.hurry()}
	onpagehide={() => session.keep()}
	onstorage={() => session.noticed()}
/>
<svelte:document
	onvisibilitychange={() => {
		if (!document.hidden) return friend.hurry();
		if (!session.live) session.pause();
		session.keep(); // a phone may close it from here without another word
	}}
/>

<Header />
<!-- Any press may be the first, and sound can only start with one. -->
<main bind:this={main} onclickcapture={session.wake}>
	<!-- Starting reads the game's state, which mustn't start it over whenever that changes. -->
	<canvas data-stage {@attach (canvas) => untrack(() => session.start(canvas))}>
		The shadow play: guests walk toward the granary, each carrying a word to type.
	</canvas>
	<!-- New every time. Otherwise a screen that comes back while it's still going dark is the old one, with
	     whatever it held. -->
	{#key session.turn}
		{#if session.screen === 'title'}
			<Title />
		{:else if session.screen === 'friend'}
			<Friend />
		{:else if session.screen === 'board'}
			<Board />
		{:else if session.screen === 'join'}
			<Join />
		{:else if session.screen === 'records'}
			<Records />
		{:else if session.screen === 'lesson'}
			<Lesson />
		{:else if session.screen === 'play'}
			<Kit />
		{:else if session.screen === 'charm'}
			<Charms />
		{:else if session.screen === 'paused'}
			<Paused />
		{:else if session.screen === 'ending' && session.ending}
			<Ending ending={session.ending} />
		{/if}
	{/key}
	{#if session.live}<Together />{/if}
</main>
{#if session.keysShown}<Keys />{/if}

<style>
	main {
		position: relative;
		min-height: 0;
		container-type: size;
	}
	/* The evening sky from scenery.ts, in the same place, so there's a lit stage before the game has
	   loaded and the drawing takes over without a jump. */
	canvas {
		display: block;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		background:
			linear-gradient(to top, var(--night) var(--crowd), transparent 0),
			radial-gradient(
				circle max(60cqw, 95cqh) at 50% 24%,
				#fff0c4,
				#fcd88f 24%,
				#e99a4e 56%,
				#a44a35 86%,
				#5c2630
			);
	}
	/* How high the strip is where everyone sits. The stage has the same in its own steps (`viewOf`). */
	main > :global(*) {
		--crowd: min(8.54cqw, 16.42cqh);
	}
	@container (max-aspect-ratio: 1.15) {
		main > :global(*) {
			--crowd: 13.34cqw;
		}
	}
</style>
