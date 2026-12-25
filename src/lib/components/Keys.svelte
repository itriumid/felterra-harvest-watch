<!-- The letters for thumbs. A phone's own keyboard would cover the stage and correct the spelling. -->
<script lang="ts">
	import { session } from '#lib/session.svelte.js';

	const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
	let down = $state('');

	function press(event: PointerEvent, key: string) {
		event.preventDefault();
		session.wake();
		down = key;
		setTimeout(() => down === key && (down = ''), 110);
		if (key === '-') session.letGo();
		else session.letter(key);
	}
</script>

<div class="keys" role="group" aria-label="Letters">
	{#each ROWS as row, index (row)}
		<div>
			{#each row as key (key)}
				<button
					type="button"
					tabindex="-1"
					class={{ down: down === key }}
					onpointerdown={(event) => press(event, key)}
					oncontextmenu={(event) => event.preventDefault()}
				>
					{key}
				</button>
			{/each}
			{#if index === 2}
				<button
					type="button"
					tabindex="-1"
					class={['wide', { down: down === '-' }]}
					aria-label="Let go of this word"
					onpointerdown={(event) => press(event, '-')}
					oncontextmenu={(event) => event.preventDefault()}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5" />
					</svg>
				</button>
			{/if}
		</div>
	{/each}
</div>

<style>
	.keys {
		/* Over the stage: what comes up from below comes from behind the keys. */
		position: relative;
		background: var(--night);
		display: grid;
		gap: 7px;
		padding: 0.5rem 5px max(0.75rem, env(safe-area-inset-bottom));
		user-select: none;
		-webkit-user-select: none;
		touch-action: none;
	}
	.keys div {
		display: flex;
		justify-content: center;
		gap: 4px;
	}
	button {
		flex: 0 1 9.4%;
		max-width: 4rem;
		height: clamp(2.9rem, 7.4dvh, 3.8rem);
		border-radius: 2px;
		background: var(--bark);
		font-size: 1.3rem;
		font-weight: 650;
		padding: 0;
		touch-action: none;
	}
	.wide {
		flex-basis: 14%;
		max-width: 6rem;
	}
	.down {
		background: var(--gold);
		color: var(--ink);
	}
	svg {
		width: 1.5rem;
		height: 1.5rem;
		vertical-align: middle;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
