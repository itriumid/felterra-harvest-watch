import { env } from 'cloudflare:workers';
import { error } from '@sveltejs/kit';
import { siteAt } from './site.ts';

const VERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Asks Turnstile whether a person's browser did this. Any doubt, or no answer, is a no. */
export async function person(token: unknown, action: string, address: string, url: URL) {
	const refuse = () => error(403, 'The bot check did not pass. Please try again.');
	if (typeof token !== 'string' || !token || token.length > 2048 || !env.TURNSTILE_SECRET) refuse();
	let answer: {
		success?: boolean;
		action?: string;
		hostname?: string;
		metadata?: { result_with_testing_key?: boolean };
	};
	try {
		const response = await fetch(VERIFY, {
			method: 'POST',
			body: new URLSearchParams({
				secret: env.TURNSTILE_SECRET,
				response: token as string,
				remoteip: address
			}),
			signal: AbortSignal.timeout(10_000)
		});
		answer = await response.json();
	} catch {
		return refuse();
	}
	// Turnstile's own test keys name no action, and always the same made-up host.
	const rehearsal = answer.metadata?.result_with_testing_key && siteAt(url).rehearsal;
	if (!answer.success) refuse();
	if (!rehearsal && (answer.action !== action || answer.hostname !== url.hostname)) refuse();
}
