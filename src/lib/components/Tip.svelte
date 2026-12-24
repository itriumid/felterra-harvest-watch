<!-- A few words more about a control: shown on hover, on keyboard focus, or when it's held down with a
     finger. Screen readers get them as its description, through the id handed to the control. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { isPlacing } from '#lib/focus.js';

	interface Props {
		text: string;
		/** A heading over it, and below it what the thing is doing right now. */
		name?: string;
		now?: string;
		/** Beside typing: a tap opens it without holding, and the next letter puts it away. */
		brief?: boolean;
		side?: 'left' | 'right' | 'above' | 'under-left' | 'under-right';
		children: Snippet<[id: string]>;
	}
	const { text, name, now, brief = false, side = 'above', children }: Props = $props();
	const id = $props.id();
	let place: HTMLElement;

	let open = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	/** The words stay while either the mouse or the keyboard is on the control. */
	let hovered = false;
	let focused = false;
	/** A finger held it open, so letting go isn't a press. */
	let held = false;

	function soon(to: boolean, wait: number) {
		clearTimeout(timer);
		timer = setTimeout(() => (open = to), wait);
	}
	function close() {
		clearTimeout(timer);
		open = false;
	}
	const rests = (event: PointerEvent) => event.pointerType !== 'touch';
	function touch(event: PointerEvent) {
		held = false;
		if (rests(event)) return;
		clearTimeout(timer);
		if (brief) open = held = true;
		else timer = setTimeout(() => (open = held = true), 450);
	}
	function lift(event: PointerEvent) {
		if (!rests(event) && !held) clearTimeout(timer);
	}
	function press(event: MouseEvent) {
		if (held) {
			event.preventDefault();
			event.stopPropagation();
		} else if (!brief) close();
		held = false;
	}
	/** Escape puts the words away first. Pressed again, it does what it does on the page. */
	function key(event: KeyboardEvent) {
		// On a screen that's going dark it has no say anymore.
		if (!open || place.closest('[inert]')) return;
		if (event.key === 'Escape') event.stopPropagation();
		else if (!brief) return;
		close();
	}
	$effect(() => () => clearTimeout(timer));
</script>

<svelte:window onkeydowncapture={key} onpointerdowncapture={() => open && close()} />

<!-- It only listens in on the control inside, which is what gets pressed and focused. -->
<span
	bind:this={place}
	class={['about', side]}
	role="presentation"
	onpointerenter={(event) => {
		if (!rests(event)) return;
		hovered = true;
		soon(true, 250);
	}}
	onpointerleave={(event) => {
		if (!rests(event)) return;
		hovered = false;
		if (focused) clearTimeout(timer);
		else soon(false, 150);
	}}
	onpointerdown={touch}
	onpointerup={lift}
	onpointercancel={lift}
	oncontextmenu={(event) => held && event.preventDefault()}
	onclickcapture={press}
	onfocusin={({ target }) => {
		if (isPlacing() || !(target as Element).matches(':focus-visible')) return;
		clearTimeout(timer);
		open = focused = true;
	}}
	onfocusout={() => {
		focused = false;
		if (!hovered) close();
	}}
>
	{@render children(id)}
	<span {id} role="tooltip" class="cut tip" hidden={!open}>
		{#if name}<b aria-hidden="true">{name}</b>{/if}
		{text}
		{#if now}<span class="now">{now}</span>{/if}
	</span>
</span>

<style>
	.about {
		position: relative;
		display: grid;
		-webkit-touch-callout: none;
	}
	.about > :global(:first-child) {
		user-select: none;
		-webkit-user-select: none;
	}
	.tip {
		--face: var(--cream);
		--step: 4px;
		position: absolute;
		z-index: 5;
		width: max-content;
		max-width: min(17rem, 80vw);
		padding: 0.6rem 0.95rem;
		color: var(--ink);
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.35;
		text-align: left;
		white-space: normal;
		text-wrap: pretty;
		filter: drop-shadow(0 3px 5px #140b0b66);
	}
	b {
		display: block;
		font: 400 1.25rem/1.2 var(--carved);
	}
	.now {
		display: block;
		color: #7c1f2a;
		font-weight: 700;
	}
	.tip[hidden] {
		display: none;
	}
	/* The gap is part of the tooltip, so a mouse can cross it. */
	.tip::after {
		content: '';
		position: absolute;
		inset: -0.7rem;
		z-index: -2;
	}
	.left .tip {
		right: calc(100% + 0.7rem);
		top: 0;
	}
	.right .tip {
		left: calc(100% + 0.7rem);
		top: 0;
	}
	.above .tip {
		bottom: calc(100% + 0.6rem);
		left: 50%;
		translate: calc(-50% + var(--shift, 0px));
	}
	.under-left .tip {
		top: calc(100% + 0.5rem);
		left: 0;
	}
	.under-right .tip {
		top: calc(100% + 0.5rem);
		right: 0;
	}
</style>
