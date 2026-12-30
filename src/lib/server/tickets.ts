// Notes the server hands to a browser and trusts when they come back, because it signed them. That way
// it doesn't have to keep them.

/** Which run was handed out, and when. */
export interface Ticket {
	id: string;
	night: number;
	seed: number;
	/** When it was handed out, in milliseconds. */
	began: number;
	/** The version of the rules it's played by. */
	rules: number;
}
/** Who is signed in, and until when. */
export interface Pass {
	player: string;
	name: string;
	/** Their last recovery when they signed in. Passes from before there were any have none. */
	since?: number;
	ends: number;
}
interface Notes {
	ticket: Ticket;
	pass: Pass;
}

const encoder = new TextEncoder();
/** Each kind of note has its own key, so one can never pass for another. */
const importKey = (kind: keyof Notes, secret: string) =>
	crypto.subtle.importKey(
		'raw',
		encoder.encode(`${kind}:${secret}`),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign', 'verify']
	);

export async function sign<Kind extends keyof Notes>(
	kind: Kind,
	note: Notes[Kind],
	secret: string
) {
	const said = encoder.encode(JSON.stringify(note));
	const signature = await crypto.subtle.sign('HMAC', await importKey(kind, secret), said);
	return `${Buffer.from(said).toString('base64url')}.${Buffer.from(signature).toString('base64url')}`;
}

/** What the note says, or null when the server didn't write it. */
export async function open<Kind extends keyof Notes>(
	kind: Kind,
	signed: string,
	secret: string
): Promise<Notes[Kind] | null> {
	const [said, signature, more] = signed.split('.').map((part) => Buffer.from(part, 'base64url'));
	if (!said || !signature || more) return null;
	const key = await importKey(kind, secret);
	return (await crypto.subtle.verify('HMAC', key, signature, said))
		? JSON.parse(said.toString())
		: null;
}
