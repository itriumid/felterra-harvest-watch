<script lang="ts">
	import { focused } from '#lib/focus.js';
	import { LESSON_STEPS, session } from '#lib/session.svelte.js';

	const step = $derived(session.lessonStep);
</script>

<div class="lesson" role="status">
	<span>
		{#if session.lessonMissed}
			That works, but it ends the chain. Look for the word that starts with <b>{'RDKE'[step]}</b>.
		{:else if step === 0}
			The animals are hungry. Give them a story and they'll sit down and leave the rice alone. Type
			<b>reed</b>.
		{:else if step === 1}
			ree<b>d</b> ends in <b>D</b>. Now type the word that <b>starts</b> with D.
		{:else if step === 2}
			That's a chain, and it paid double. duc<b>k</b> ends in <b>K</b>, so what's next?
		{:else if step === 3}
			Triple! Every link pays more. One more: kit<b>e</b> ends in <b>E</b>.
		{:else}
			A chain of four. Each link pays more, and everyone stops a moment to listen. Any other word
			still works, but the chain starts over.
		{/if}
	</span>
	{#if step === LESSON_STEPS}
		<button type="button" onclick={() => session.endLesson()} {@attach focused}>
			Back to the menu
		</button>
	{:else}
		<button type="button" onclick={() => session.endLesson()}>Skip</button>
	{/if}
</div>

<style>
	.lesson {
		position: absolute;
		inset: auto 1rem 8.5rem;
		margin-inline: auto;
		width: fit-content;
		max-width: 34rem;
		display: flex;
		align-items: center;
		gap: 1.25rem;
		padding: 0.9rem 1.5rem;
		border-radius: 1.4rem;
		background: #fbdc9c;
		color: var(--ink);
		font-size: 1.125rem;
		font-weight: 600;
		text-wrap: balance;
	}
	b {
		font-weight: 800;
	}
	button {
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		white-space: nowrap;
		padding: 0.5rem 0;
	}
	@media (max-width: 40rem) {
		.lesson {
			inset-block-end: 4.5rem;
			font-size: 1rem;
			padding: 0.7rem 1.1rem;
			gap: 0.9rem;
		}
	}
</style>
