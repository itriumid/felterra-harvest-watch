<script lang="ts">
	import { board } from '#lib/board.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import Panel from './Panel.svelte';

	let name = $state('');

	async function join(event: SubmitEvent) {
		event.preventDefault();
		if (await board.join(name)) session.joined();
	}
	async function enter() {
		if (await board.enter()) session.joined();
	}
</script>

<Panel>
	<h2>Who told the story?</h2>
	<form onsubmit={join}>
		<label for="name">Your name on the board</label>
		<input
			id="name"
			bind:value={name}
			required
			minlength="3"
			maxlength="16"
			autocomplete="nickname"
			autocapitalize="words"
			spellcheck="false"
			aria-describedby="passkey problem"
		/>
		<button type="submit" class="plaque" disabled={board.busy}>Save with a passkey</button>
	</form>
	<p id="problem" role="alert">{board.problem}</p>
	<p class="how" id="passkey">
		A passkey is your fingerprint, your face or your screen lock. There's no email address to give
		and no password to remember.
	</p>
	<div class="row">
		<button type="button" class="plaque quiet" disabled={board.busy} onclick={enter}>
			I have a passkey
		</button>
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
		border-radius: 1rem;
	}
	#problem:empty {
		display: none;
	}
</style>
