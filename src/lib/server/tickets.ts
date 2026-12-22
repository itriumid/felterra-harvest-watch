// A ticket says which run the server handed out, and when. It's signed, so the server can trust it
// when it comes back without having kept anything.

export interface Ticket {
	id: string;
	night: number;
	seed: number;
	/** When it was handed out, in milliseconds. */
	began: number;
	/** The version of the rules it's played by. */
	rules: number;
}

const encoder = new TextEncoder();
const importKey = (secret: string) =>
	crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
		'sign',
		'verify'
	]);

export async function sign(ticket: Ticket, secret: string) {
	const said = encoder.encode(JSON.stringify(ticket));
	const signature = await crypto.subtle.sign('HMAC', await importKey(secret), said);
	return `${Buffer.from(said).toString('base64url')}.${Buffer.from(signature).toString('base64url')}`;
}

/** The ticket inside, or null when the server didn't write it. */
export async function open(signed: string, secret: string): Promise<Ticket | null> {
	const [said, signature, more] = signed.split('.').map((part) => Buffer.from(part, 'base64url'));
	if (!said || !signature || more) return null;
	if (!(await crypto.subtle.verify('HMAC', await importKey(secret), signature, said))) return null;
	return JSON.parse(said.toString());
}
