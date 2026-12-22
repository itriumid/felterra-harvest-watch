<script lang="ts">
	import type { Pace } from '#lib/game/rules.js';
	import Switch from './Switch.svelte';

	const { value, onchoose }: { value: Pace; onchoose: (pace: Pace) => void } = $props();
	const PACES = [
		['keyboard', 'Keyboard'],
		['touch', 'Touch']
	] as const;
</script>

<Switch legend="How you type" choices={PACES} {value} {onchoose} />
