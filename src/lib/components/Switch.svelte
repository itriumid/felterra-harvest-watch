<!-- A choice between a few words, side by side. -->
<script lang="ts" generics="Value extends string">
	interface Props {
		legend: string;
		choices: readonly (readonly [Value, string])[];
		value: Value;
		onchoose: (value: Value) => void;
	}
	const { legend, choices, value, onchoose }: Props = $props();
	const group = $props.id();
</script>

<fieldset>
	<legend>{legend}</legend>
	{#each choices as [choice, name] (choice)}
		<label>
			<input
				type="radio"
				name={group}
				value={choice}
				checked={value === choice}
				onchange={() => onchoose(choice)}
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
