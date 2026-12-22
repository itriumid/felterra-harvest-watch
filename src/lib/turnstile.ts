// Cloudflare's bot check. It works unseen for nearly everyone, and shows a box to tick when it's unsure.

interface Turnstile {
	render(
		place: HTMLElement,
		options: {
			sitekey: string;
			action: string;
			appearance: 'interaction-only';
			callback(token: string): void;
			'error-callback'(): void;
			'timeout-callback'(): void;
		}
	): string;
	remove(id: string): void;
}
declare global {
	var turnstile: Turnstile | undefined;
}

let loading: Promise<Turnstile> | null = null;

function load() {
	loading ??= new Promise<Turnstile>((done, fail) => {
		const script = document.createElement('script');
		script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
		script.onload = () => (globalThis.turnstile ? done(globalThis.turnstile) : fail());
		script.onerror = fail;
		document.head.appendChild(script);
	}).catch(() => {
		loading = null; // so it can be tried again
		throw new Error("The bot check didn't load. An ad blocker may be stopping it.");
	});
	return loading;
}

/** Shows this browser isn't a script. The answer works once, for five minutes. */
export async function prove(sitekey: string, action: string): Promise<string> {
	const turnstile = await load();
	const place = document.createElement('div');
	place.className = 'bot-check';
	document.body.appendChild(place);
	let id: string | undefined;
	try {
		return await new Promise((done, fail) => {
			const failed = () => fail(new Error("The bot check didn't pass. Please try again."));
			id = turnstile.render(place, {
				sitekey,
				action,
				appearance: 'interaction-only',
				callback: done,
				'error-callback': failed,
				'timeout-callback': failed
			});
		});
	} finally {
		if (id) turnstile.remove(id);
		place.remove();
	}
}
