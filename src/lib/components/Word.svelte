<!-- A word that chooses something when it's typed. The letters typed so far are marked. It's written with
     a capital, and typed without one. -->
<script lang="ts">
	import { session } from '#lib/session.svelte.js';

	const { word }: { word: string } = $props();
	const typed = $derived(word.startsWith(session.spelled) ? session.spelled.length : 0);
	const shown = $derived(word[0].toUpperCase() + word.slice(1));
</script>

<mark>{shown.slice(0, typed)}</mark>{shown.slice(typed)}
