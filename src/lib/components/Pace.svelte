<script lang="ts">
	import type { Pace } from '#lib/game/rules.js';
	import Switch from './Switch.svelte';

	interface Props {
		value: Pace;
		onchoose: (pace: Pace) => void;
		small?: boolean;
	}
	const { value, onchoose, small }: Props = $props();
	const PACES = [
		['keyboard', 'Keyboard', 'Type on real keys. It has boards of its own.'],
		['touch', 'Touch', 'Type with your thumbs. Guests walk slower, and it has boards of its own.']
	] as const;
</script>

<Switch legend="How you type" choices={PACES} {value} {onchoose} {small} />
