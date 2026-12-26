<!-- A choice between a few words, side by side. -->
<script lang="ts" generics="Value extends string">
	import Tip from './Tip.svelte';

	interface Props {
		legend: string;
		/** Each has its name, and what to say about it. */
		choices: readonly (readonly [Value, string, string])[];
		value: Value;
		onchoose: (value: Value) => void;
		/** Lower, where there's little room. */
		small?: boolean;
	}
	const { legend, choices, value, onchoose, small = false }: Props = $props();
	const group = $props.id();
</script>

<fieldset class={['cut', { small }]}>
	<legend>{legend}</legend>
	{#each choices as [choice, name, text] (choice)}
		<Tip {text}>
			{#snippet children(about)}
				<label>
					<input
						aria-describedby={about}
						type="radio"
						name={group}
						value={choice}
						checked={value === choice}
						onchange={() => onchoose(choice)}
					/>{name}
				</label>
			{/snippet}
		</Tip>
	{/each}
</fieldset>

<style>
	fieldset {
		--step: 3px;
		border: 0;
		display: flex;
		gap: 0.25rem;
		padding: 0.4rem;
	}
	.small {
		gap: 0.1rem;
		padding: 0.2rem;
	}
	.small label {
		padding: 0.2rem 0.75rem 0.25rem;
		font-size: 0.9375rem;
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
