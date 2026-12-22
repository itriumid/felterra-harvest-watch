<script lang="ts">
	import { focused } from '#lib/focus.js';
	import { session } from '#lib/session.svelte.js';
	import Panel from './Panel.svelte';
</script>

<Panel>
	<h2>The lamp is waiting</h2>
	<div class="row">
		<button type="button" class="plaque" onclick={() => session.resume()} {@attach focused}>
			Carry on
		</button>
		<button type="button" class="plaque quiet" onclick={() => session.menu()}>
			Leave for the menu
		</button>
	</div>
</Panel>
