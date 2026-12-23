<script lang="ts">
	import { session } from '#lib/session.svelte.js';
	import Tip from './Tip.svelte';

	const running = $derived(['lesson', 'play', 'paused', 'charm'].includes(session.screen));

	/** Lets go of the button, so the next key goes to the game and not to it. */
	function press(event: MouseEvent, does: () => void) {
		(event.currentTarget as HTMLElement).blur();
		session.wake();
		does();
	}
</script>

<header>
	{#if running && !session.over}
		<Tip text="Stops the game. Escape does it too." side="under-left">
			{#snippet children(about)}
				<button
					type="button"
					class="leave"
					aria-label="Pause and menu"
					aria-describedby={about}
					onclick={(event) => press(event, () => session.leave())}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
				</button>
			{/snippet}
		</Tip>
	{/if}
	<p class="night">
		{#if session.telling && session.endless}
			<b>Endless</b> <span>Scene {session.scene + 1}</span>
		{:else if session.telling}
			<b>Night {session.number}</b> <span>{session.tale}</span>
		{:else if session.screen === 'title'}
			A Felterra game by <a href="https://itrium.id">Itrium</a>
		{/if}
	</p>
	{#if session.telling || session.screen === 'lesson'}
		<p class="count">
			{#if session.links > 1}<span>Chain of {session.links}</span>{/if}
			<b class="number">{session.score.toLocaleString('en-US')}</b>
		</p>
	{/if}
	<div class="switches">
		<Tip
			text={session.musicOn
				? 'Music is on. Press to turn it off.'
				: 'Music is off. Press to turn it on.'}
			side="under-right"
		>
			{#snippet children(about)}
				<button
					type="button"
					aria-pressed={session.musicOn}
					aria-label="Music"
					aria-describedby={about}
					onclick={(event) => press(event, () => session.toggleMusic())}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M9 18V6l11-2v12" />
						<circle cx="6.5" cy="18" r="2.5" />
						<circle cx="17.5" cy="16" r="2.5" />
						{#if !session.musicOn}<path d="M3 3l18 18" />{/if}
					</svg>
				</button>
			{/snippet}
		</Tip>
		<Tip
			text={session.soundOn
				? 'Sounds are on. Press to turn them off.'
				: 'Sounds are off. Press to turn them on.'}
			side="under-right"
		>
			{#snippet children(about)}
				<button
					type="button"
					aria-pressed={session.soundOn}
					aria-label="Sound"
					aria-describedby={about}
					onclick={(event) => press(event, () => session.toggleSound())}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path
							d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6"
						/>
						{#if !session.soundOn}<path d="M3 3l18 18" />{/if}
					</svg>
				</button>
			{/snippet}
		</Tip>
	</div>
</header>

<style>
	header {
		/* What's said about a button hangs over the stage. */
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 1.25rem;
		min-height: 3.1rem;
		padding: max(0.6rem, env(safe-area-inset-top)) max(1.25rem, env(safe-area-inset-right)) 0.6rem
			max(1.25rem, env(safe-area-inset-left));
	}
	p {
		white-space: nowrap;
	}
	.night {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.night span {
		color: var(--lamp);
		margin-left: 0.4rem;
	}
	a {
		color: inherit;
		font-weight: 650;
		text-underline-offset: 0.2em;
	}
	a:focus-visible {
		outline-offset: -2px;
	}
	.count {
		font-variant-numeric: tabular-nums;
	}
	.count span {
		color: var(--gold);
		font-weight: 650;
		margin-right: 0.6rem;
	}
	.count b {
		font-size: 1.25rem;
	}
	.switches {
		display: flex;
		gap: 0.25rem;
		margin-right: -0.6rem;
	}
	button {
		color: var(--lamp);
		width: 2.75rem;
		height: 2.75rem;
		margin-block: -0.6rem;
		display: grid;
		place-items: center;
	}
	button:hover {
		color: var(--cream);
	}
	button[aria-pressed='false'] {
		color: #96745f;
	}
	.leave {
		flex: none;
		margin-inline: -0.75rem;
	}
	svg {
		width: 1.4rem;
		height: 1.4rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	@media (max-width: 40rem) {
		header {
			gap: 0.9rem;
			padding-inline: 1rem;
			min-height: 3.75rem;
		}
		/* The chain goes above the score, which leaves room for the night and its tale. */
		.count {
			display: grid;
			justify-items: end;
			align-content: center;
			/* Always room for both, or the stage below would change size with every chain. */
			min-height: 2.8rem;
			line-height: 1.3;
		}
		.count span {
			margin: 0;
			font-size: 0.875rem;
		}
		.night b {
			display: block;
			line-height: 1.3;
		}
		.night span {
			display: block;
			margin: 0;
			font-size: 0.875rem;
			overflow: hidden;
			text-overflow: ellipsis;
		}
	}
</style>
