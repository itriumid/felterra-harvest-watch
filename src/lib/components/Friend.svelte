<!-- Before and after a match: the link to send, whoever is still on the way, and who the crowd stayed with. -->
<script lang="ts">
	import { board } from '#lib/board.svelte.js';
	import { focused } from '#lib/focus.js';
	import { friend } from '#lib/friend.svelte.js';
	import { session } from '#lib/session.svelte.js';
	import Panel from './Panel.svelte';

	const { rival, verdict, closed } = $derived(friend);
	const count = (value: number) => value.toLocaleString('en-US');
	const guests = (value: number) => `${value} ${value === 1 ? 'guest' : 'guests'}`;

	const CLOSED = {
		gone: ['This match is over', 'Ask your friend for a new link, or send one of your own.'],
		full: ['Two are telling already', 'This link belongs to a match between two others.'],
		keyboard: [
			'Your friend plays with a keyboard',
			'Open the link where you have one too, or send them a link of your own.'
		],
		touch: [
			'Your friend plays with their thumbs',
			'Open the link on a phone, or send them a link of your own.'
		],
		rules: [
			'The game was updated',
			'Get the new version first. Your friend may have to do the same.'
		]
	};

	const mine = $derived(friend.seat);
	const won = $derived(verdict && verdict.won !== null ? verdict.won === mine : null);
	const title = $derived.by(() => {
		if (!verdict) return '';
		if (won === null)
			return verdict.because === 'score' ? 'The crowd stayed with both' : 'Nobody won';
		if (won) return 'The crowd stayed with you';
		return `The crowd went to ${rival?.name ?? 'your friend'}`;
	});
	const because = $derived.by(() => {
		if (!verdict) return '';
		if (verdict.because === 'left')
			return won ? `${friend.name} left before the end.` : 'You were gone for too long.';
		if (verdict.because === 'empty') {
			if (won === null) return 'Both granaries were empty at the same moment.';
			return won ? `${friend.name} ran out of rice first.` : 'You ran out of rice first.';
		}
		if (verdict.because === 'rules') return 'The game was updated while you played.';
		if (verdict.because === 'nobody') return 'You were both gone for too long.';
		return 'Both stories held until dawn.';
	});
	/** Only while the tale can still be told. */
	const goesOn = $derived(verdict?.because === 'left' && won && session.unfinishedTale);

	const phone = matchMedia('(pointer: coarse)').matches && !!navigator.share;
	let sent = $state(phone ? 'Send the link' : 'Copy the link');
	async function send() {
		try {
			if (phone) await navigator.share({ url: friend.link });
			else {
				await navigator.clipboard.writeText(friend.link);
				sent = 'Copied';
			}
		} catch (problem) {
			// Closing the phone's menu isn't a problem. Without either, the link can be copied by hand.
			if ((problem as Error).name !== 'AbortError') sent = 'Copy it from above';
		}
	}
</script>

{#snippet menu(quiet = true)}
	<button type="button" class={['plaque', { quiet }]} onclick={() => session.menu()}>
		{verdict || closed ? 'Menu' : 'Not now'}
	</button>
{/snippet}

{#snippet rules()}
	<p class="how">
		Every fourth word in a chain sends a guest across. Whoever runs out of rice first loses, and at
		dawn the higher score wins.
	</p>
{/snippet}

<Panel interrupts={!!verdict}>
	{#if closed}
		<h2>{CLOSED[closed][0]}</h2>
		<p>{CLOSED[closed][1]}</p>
		<div class="row">
			{#if closed === 'rules'}
				<button type="button" class="plaque" onclick={() => location.reload()} {@attach focused}>
					Get the new version
				</button>
			{:else}
				<button type="button" class="plaque" onclick={() => session.invite()} {@attach focused}>
					Invite a friend
				</button>
			{/if}
			{@render menu()}
		</div>
	{:else if friend.asked && !friend.words}
		<h2>A friend is waiting</h2>
		<p>Tell the same tale side by side, and see whose side the crowd takes.</p>
		<div class="row">
			<button
				type="button"
				class="plaque"
				onclick={() => session.invite(friend.asked)}
				{@attach focused}
			>
				I'm ready
			</button>
			{@render menu()}
		</div>
		{@render rules()}
	{:else if verdict}
		<h2>{title}</h2>
		{#if ['score', 'empty', 'left'].includes(verdict.because)}
			<div class="scores">
				<div class={{ less: won === false }}>
					<b>{board.player ?? 'You'}</b>
					<span class="number">{count(verdict.scores[mine])}</span>
				</div>
				<div class={{ less: won }}>
					<b>{friend.name}</b>
					<span class="number">{count(verdict.scores[1 - mine])}</span>
				</div>
			</div>
		{/if}
		<p>{because}</p>
		{#if verdict.because === 'score' || verdict.because === 'empty'}
			<p class="how">
				You sent {guests(verdict.sent[mine])} across, and {rival?.name ?? 'your friend'} sent {verdict
					.sent[1 - mine]}.
			</p>
		{/if}
		<div class="row">
			{#if goesOn}
				<button
					type="button"
					class="plaque"
					onclick={() => session.finishAlone()}
					{@attach focused}
				>
					Tell it to the end
				</button>
			{:else if verdict.because === 'rules'}
				<button type="button" class="plaque" onclick={() => location.reload()} {@attach focused}>
					Get the new version
				</button>
			{:else if rival?.here}
				<button
					type="button"
					class="plaque"
					disabled={friend.again}
					onclick={() => friend.another()}
					{@attach focused}
				>
					Tell another
				</button>
			{/if}
			{@render menu()}
		</div>
		<p class="how" role="status">
			{#if friend.again}
				Waiting for {rival?.name ?? 'your friend'}.
			{:else if rival?.again}
				{friend.name} would like another.
			{/if}
		</p>
	{:else}
		<h2>Two storytellers, one crowd</h2>
		{#if rival?.here}
			<p>{friend.name} is here.</p>
		{:else}
			<p>
				Send this link to a friend with {session.pace === 'touch' ? 'a phone' : 'a keyboard'} too. The
				match begins when you're both here.
			</p>
			<p class="link-text">{friend.link.replace(/^https?:\/\//, '')}</p>
		{/if}
		<div class="row">
			{#if !rival?.here}
				<button type="button" class="plaque" onclick={send} {@attach focused}>{sent}</button>
			{/if}
			{@render menu()}
		</div>
		<p class="how" role="status">
			{#if !friend.open}
				{friend.met ? 'The connection is gone. We keep trying.' : 'Finding the server.'}
			{:else if rival?.here}
				The lamp is being lit.
			{:else}
				Waiting for your friend.
			{/if}
		</p>
		{@render rules()}
	{/if}
</Panel>

<style>
	.link-text {
		padding: 0.45rem 1rem 0.55rem;
		background: var(--cream);
		border: 2px solid var(--ink);
		overflow-wrap: anywhere;
		user-select: all;
	}
	.scores {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0 2.25rem;
		width: 100%;
		font-size: 1.125rem;
	}
	.scores div {
		display: grid;
		justify-items: end;
		overflow-wrap: anywhere;
	}
	.scores div:last-child {
		justify-items: start;
	}
	.scores .number {
		font-size: clamp(2.4rem, 9vw, 3.6rem);
		line-height: 1.05;
	}
	/* Lighter wood, like every lesser choice. */
	.less {
		color: #6b4334;
	}
	[role='status']:empty {
		display: none;
	}
</style>
