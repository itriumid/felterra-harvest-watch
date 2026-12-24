<script lang="ts">
	import { onMount } from 'svelte';
	import { board } from '#lib/board.svelte.js';
	import { LEAST, LETTERS, MOST, RULE } from '#lib/names.js';
	import { session } from '#lib/session.svelte.js';
	import Panel from './Panel.svelte';

	/** Whoever is signed in already is here for another name. */
	const known = board.player;
	let name = $state(known ?? '');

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
		};
	});

	// Whoever left before the answer came stays where they went.
	async function join(event: SubmitEvent) {
		event.preventDefault();
		if ((await (known ? board.rename(name) : board.join(name))) && stays()) session.joined();
	}
	async function enter() {
		if ((await board.enter()) && stays()) session.joined();
	}
</script>

<Panel>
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
	<p id="problem" role="alert">{board.problem}</p>
	<p class="how" id="passkey">
		{#if known}
			Your runs and your passkey stay yours. Your device may still list the passkey under the old
			name, and anyone can take that name once you leave it.
		{:else}
			A passkey is your fingerprint, your face or your screen lock. There's no email address to give
			and no password to remember.
		{/if}
	</p>
	<div class="row">
		{#if !known}
			<button type="button" class="plaque quiet" disabled={board.busy} onclick={enter}>
				I have a passkey
			</button>
		{/if}
		<button type="button" class="plaque quiet" onclick={() => session.joined()}>Not now</button>
	</div>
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
	#problem:empty {
		display: none;
	}
</style>
