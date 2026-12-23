<script lang="ts">
	import type { Pace } from '#lib/game/rules.js';
	import Switch from './Switch.svelte';

	const { value, onchoose }: { value: Pace; onchoose: (pace: Pace) => void } = $props();
	const PACES = [
		['keyboard', 'Keyboard', 'Type on real keys. It has boards of its own.'],
		['touch', 'Touch', 'Type with your thumbs. Guests walk slower, and it has boards of its own.']
	] as const;
</script>

<Switch legend="How you type" choices={PACES} {value} {onchoose} />
