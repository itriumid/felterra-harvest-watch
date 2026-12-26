<!-- The upgrades are drawn on the stage, where the village's cats work with them. This lies over them, so each can be pointed
     at or tapped to read what it does. While typing the keyboard can't leave the words, so whoever
     plays without a pointer reads the same on the pause screen. -->
<script lang="ts">
	import { CHARMS } from '#lib/game/rules.js';
	import { session } from '#lib/session.svelte.js';
	import Tip from './Tip.svelte';

	let width = $state(0);
	let height = $state(0);
	/** Half of the widest tooltip and a little air, in pixels: how near the edge one may be centered. */
	const ROOM = 144;

	const spots = $derived(
		// The stage measures itself, so ask again whenever the page has another size.
		session.sized && width && height
			? session.kit.map((one, index) => {
					const { x, y, radius } = session.spotFor(index);
					const middle = Math.max(ROOM, Math.min(width - ROOM, x));
					return { ...one, x, y, radius, shift: middle - x };
				})
			: []
	);
</script>

<div
	class="kit"
	role="group"
	aria-label="Your upgrades"
	bind:clientWidth={width}
	bind:clientHeight={height}
>
	{#each spots as { charm, now, x, y, radius, shift } (charm)}
		<div
			class="spot"
			style:left="{x}px"
			style:top="{y}px"
			style:--size="{radius * 2}px"
			style:--shift="{shift}px"
		>
			<Tip name={CHARMS[charm].name} text={CHARMS[charm].does} {now} brief>
				{#snippet children(about)}
					<button
						type="button"
						aria-label={CHARMS[charm].name}
						aria-describedby={about}
						onclick={(event) => event.currentTarget.blur()}
					></button>
				{/snippet}
			</Tip>
		</div>
	{/each}
</div>

<style>
	.kit {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.spot {
		position: absolute;
		translate: -50% -50%;
		pointer-events: auto;
	}
	button {
		width: var(--size);
		height: var(--size);
		padding: 0;
		border-radius: 50%;
		cursor: help;
	}
</style>
