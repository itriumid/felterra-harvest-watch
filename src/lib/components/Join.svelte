<script lang="ts">
	import { onMount } from 'svelte';
	import { board } from '#lib/board.svelte.js';
	import { focused } from '#lib/focus.js';
	import { LEAST, LETTERS, MOST, RULE } from '#lib/names.js';
	import { session } from '#lib/session.svelte.js';
	import Leaf from './Leaf.svelte';
	import Panel from './Panel.svelte';

	/** Whoever is signed in already is here for another name, or for new recovery words. */
	const known = board.player;
	const { aim } = session;
	let name = $state(known ?? '');
	/** They have no passkey anymore, only their recovery words. */
	let lost = $state(false);
	let words = $state('');

	// Changing a name needs no bot check: whoever does it has passed one.
	let here = true;
	/** The screen goes dark for a moment after it's left, and is over by then. */
	const turn = session.turn;
	const stays = () => here && session.turn === turn;
	onMount(() => {
		const stop = known ? undefined : board.expect();
		return () => {
			here = false;
			stop?.();
			board.words = '';
		};
	});

	// Whoever left before the answer came stays where they went.
	async function after(signed: Promise<boolean>) {
		if (!(await signed) || !stays()) return;
		// There's a leaf to keep first. The run they came with doesn't wait for that.
		if (board.words) session.claim();
		else session.joined();
	}
	function join(event: SubmitEvent) {
		event.preventDefault();
		void after(known ? board.rename(name) : board.join(name));
	}
	function recover(event: SubmitEvent) {
		event.preventDefault();
		void after(board.recover(words));
	}
	function look(at: boolean) {
		board.problem = '';
		lost = at;
	}
</script>

{#snippet notNow()}
	<button
		type="button"
		class="plaque quiet"
		disabled={board.making}
		onclick={() => session.joined()}
	>
		Not now
	</button>
{/snippet}
{#snippet problem()}
	<p id="problem" role="alert">{board.problem}</p>
{/snippet}

<Panel>
	{#if board.words && board.player}
		<Leaf name={board.player} words={board.words} ondone={() => session.joined()} />
	{:else if known && aim === 'words'}
		<h2>Recovery words</h2>
		<p>
			Six words that bring back your name and your runs if you ever lose your passkey. If you have a
			leaf already, its words stop working.
		</p>
		{@render problem()}
		<div class="row">
			<button
				type="button"
				class="plaque"
				disabled={board.busy}
				onclick={() => after(board.renew())}
				{@attach focused}
			>
				Get a new leaf
			</button>
			{@render notNow()}
		</div>
		<p class="how">We ask for your passkey first, to be sure it's you.</p>
	{:else if lost}
		<h2>Lost your passkey?</h2>
		<form onsubmit={recover}>
			<label for="words">Type the six words on your leaf</label>
			<input
				id="words"
				class="long"
				bind:value={words}
				required
				maxlength="200"
				autocomplete="off"
				autocapitalize="off"
				autocorrect="off"
				spellcheck="false"
				aria-describedby="after problem"
				{@attach focused}
			/>
			<button type="submit" class="plaque" disabled={board.busy}>Make a new passkey</button>
		</form>
		{@render problem()}
		<p class="how" id="after">
			You then get a new leaf. The old passkey stops working, and other devices are signed out.
		</p>
		<div class="row">
			<button type="button" class="plaque quiet" onclick={() => look(false)}>Back</button>
		</div>
	{:else}
		<h2>{known ? 'Change your name' : 'Who told the story?'}</h2>
		<form onsubmit={join}>
			<label for="name">Your name on the board</label>
			<input
				id="name"
				bind:value={name}
				required
				minlength={LEAST}
				maxlength={MOST}
				pattern={LETTERS}
				title={RULE}
				autocomplete="nickname"
				autocapitalize="off"
				spellcheck="false"
				aria-describedby="rule passkey problem"
			/>
			<p class="how" id="rule">{RULE}</p>
			<button type="submit" class="plaque" disabled={board.busy}>
				{known ? 'Save' : 'Save with a passkey'}
			</button>
		</form>
		{@render problem()}
		<p class="how" id="passkey">
			{#if known}
				Your runs and your passkey stay yours. Your device may still list the passkey under the old
				name, and anyone can take that name once you leave it.
			{:else}
				A passkey is your fingerprint, your face or your screen lock. There's no email address to
				give and no password to remember.
			{/if}
		</p>
		<div class="row">
			{#if !known}
				<button
					type="button"
					class="plaque quiet"
					disabled={board.busy}
					onclick={() => after(board.enter())}
				>
					I have a passkey
				</button>
			{/if}
			{@render notNow()}
		</div>
		{#if !known}
			<button type="button" class="link" disabled={board.busy} onclick={() => look(true)}>
				I lost my passkey
			</button>
		{/if}
	{/if}
</Panel>

<style>
	form {
		display: grid;
		justify-items: center;
		gap: 0.7rem;
	}
	label {
		font-weight: 600;
	}
	input {
		font: inherit;
		font-size: 1.35rem;
		font-weight: 600;
		text-align: center;
		width: min(18rem, 78vw);
		padding: 0.5rem 1rem 0.6rem;
		color: var(--ink);
		caret-color: var(--ink);
		background: var(--cream);
		border: 2px solid var(--ink);
	}
	.long {
		width: min(30rem, 78vw);
		font-size: 1.15rem;
	}
	#problem:empty {
		display: none;
	}
</style>
