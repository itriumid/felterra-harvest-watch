import { error } from '@sveltejs/kit';

export interface Site {
	/** Who passkeys belong to. All of itrium.id, so another Itrium game can take the same ones. */
	passkeys: string;
	/** Uses Turnstile's published test keys, which let everyone through. */
	rehearsal?: true;
}

/** The only addresses that may ask for a passkey. Cloudflare only ever answers for the first. */
const SITES: Record<string, Site> = {
	'play.itrium.id': { passkeys: 'itrium.id' },
	localhost: { passkeys: 'localhost', rehearsal: true }
};

export function siteAt({ hostname }: URL): Site {
	if (!Object.hasOwn(SITES, hostname)) error(403, 'The board only works on play.itrium.id.');
	return SITES[hostname];
}
