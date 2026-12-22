<!-- A word that chooses something when it's typed. The letters typed so far are marked. -->
<script lang="ts">
	import { session } from '#lib/session.svelte.js';

	const { word }: { word: string } = $props();
	const typed = $derived(word.startsWith(session.spelled) ? session.spelled : '');
</script>

<mark>{typed}</mark>{word.slice(typed.length)}
