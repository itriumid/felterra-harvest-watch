<script lang="ts">
	import type { Pace } from '#lib/game/rules.js';

	const { value, onchoose }: { value: Pace; onchoose: (pace: Pace) => void } = $props();
</script>

<fieldset>
	<legend>How you type</legend>
	{#each [['keyboard', 'Keyboard'], ['touch', 'Touch']] as const as [pace, name] (pace)}
		<label>
			<input
				type="radio"
				name="pace"
				value={pace}
				checked={value === pace}
				onchange={() => onchoose(pace)}
			/>{name}
		</label>
	{/each}
</fieldset>

<style>
	fieldset {
		border: 0;
		display: flex;
		gap: 0.25rem;
		background: var(--ink);
		color: var(--cream);
		border-radius: 2rem;
		padding: 0.25rem;
	}
	legend {
		float: left;
		position: absolute;
		clip-path: inset(50%);
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	label {
		position: relative;
		padding: 0.45rem 1.1rem;
		border-radius: 2rem;
		font-weight: 650;
		cursor: pointer;
	}
	input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
	label:has(:checked) {
		background: var(--cream);
		color: var(--ink);
	}
	label:has(:focus-visible) {
		outline: 2px solid currentColor;
		outline-offset: -5px;
	}
</style>
