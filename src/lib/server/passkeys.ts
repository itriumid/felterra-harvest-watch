// Making passkeys and signing in with them. They belong to itrium.id, so another Itrium game can take
// the same ones. This module and its tables keep to themselves, to move out when one does.

import { env } from 'cloudflare:workers';
import { error } from '@sveltejs/kit';
import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse,
	type AuthenticationResponseJSON,
	type RegistrationResponseJSON
} from '@simplewebauthn/server';
import { likeness } from './names.ts';
import { siteAt } from './site.ts';

const MINUTES = 5 * 60 * 1000;
/** A page on another address can't use a passkey made here, nor one here made elsewhere. */
const here = (url: URL) => ({ expectedOrigin: url.origin, expectedRPID: siteAt(url).passkeys });
const TAKEN = 'That name is taken.';
const FAILED = 'That passkey did not work.';

async function remember(id: string, player: string | null = null, name: string | null = null) {
	const now = Date.now();
	await env.DATABASE.batch([
		env.DATABASE.prepare('DELETE FROM challenges WHERE ends_at < ?').bind(now),
		env.DATABASE.prepare(
			'INSERT INTO challenges (id, player, name, ends_at) VALUES (?, ?, ?, ?)'
		).bind(id, player, name, now + MINUTES)
	]);
}

/** Takes back the challenge this answer was given to. It's gone afterward, so an answer works once. */
async function recall(answer: { response?: { clientDataJSON?: unknown } }) {
	let id: unknown;
	try {
		const said = Buffer.from(String(answer.response?.clientDataJSON), 'base64url').toString();
		id = JSON.parse(said).challenge;
	} catch {
		// Refused below.
	}
	if (typeof id !== 'string') error(400, FAILED);
	const asked = await env.DATABASE.prepare('DELETE FROM challenges WHERE id = ? RETURNING *')
		.bind(id)
		.first<{ id: string; player: string | null; name: string | null; ends_at: number }>();
	if (!asked || asked.ends_at < Date.now()) error(400, 'That took too long. Please try again.');
	return asked;
}

export async function askNew(name: string, url: URL) {
	const taken = await env.DATABASE.prepare('SELECT 1 FROM players WHERE likeness = ?')
		.bind(likeness(name))
		.first();
	if (taken) error(409, TAKEN);
	const player = crypto.randomUUID();
	const options = await generateRegistrationOptions({
		rpName: 'Itrium',
		rpID: siteAt(url).passkeys,
		userID: new TextEncoder().encode(player),
		userName: name,
		attestationType: 'none',
		authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' }
	});
	await remember(options.challenge, player, name);
	return options;
}

export async function finishNew(answer: RegistrationResponseJSON, url: URL) {
	const { id, player, name } = await recall(answer);
	if (!player || !name) error(400, FAILED);
	const { registrationInfo } = await verifyRegistrationResponse({
		response: answer,
		expectedChallenge: id,
		requireUserVerification: false,
		...here(url)
	}).catch(() => ({ registrationInfo: undefined }));
	if (!registrationInfo) error(400, FAILED);
	const { credential } = registrationInfo;
	const now = Date.now();
	try {
		await env.DATABASE.batch([
			env.DATABASE.prepare(
				'INSERT INTO players (id, name, likeness, joined_at) VALUES (?, ?, ?, ?)'
			).bind(player, name, likeness(name), now),
			env.DATABASE.prepare(
				`INSERT INTO passkeys (id, player, public_key, counter, made_at, used_at)
				VALUES (?, ?, ?, ?, ?, ?)`
			).bind(credential.id, player, credential.publicKey, credential.counter, now, now)
		]);
	} catch (problem) {
		// Someone else took it while this one was being made.
		if (String(problem).includes('UNIQUE')) error(409, TAKEN);
		throw problem;
	}
	return { player, name };
}

/** Changes a player's name. The old one is free for anyone from then on. */
export async function rename(player: string, name: string) {
	try {
		const { meta } = await env.DATABASE.prepare(
			'UPDATE players SET name = ?, likeness = ? WHERE id = ?'
		)
			.bind(name, likeness(name), player)
			.run();
		if (!meta.changes) error(401, 'Sign in first.');
	} catch (problem) {
		if (String(problem).includes('UNIQUE')) error(409, TAKEN);
		throw problem;
	}
}

/** What a player is called now. Their cookie may be from before they changed it. */
export const nameOf = (player: string) =>
	env.DATABASE.prepare('SELECT name FROM players WHERE id = ?').bind(player).first<string>('name');

export async function askKnown(url: URL) {
	const options = await generateAuthenticationOptions({
		rpID: siteAt(url).passkeys,
		userVerification: 'preferred'
	});
	await remember(options.challenge);
	return options;
}

export async function finishKnown(answer: AuthenticationResponseJSON, url: URL) {
	const { id, player: forNew } = await recall(answer);
	const known = await env.DATABASE.prepare(
		`SELECT passkeys.id, player, public_key, counter, name
		FROM passkeys JOIN players ON players.id = player WHERE passkeys.id = ?`
	)
		.bind(String(answer.id))
		.first<{ id: string; player: string; public_key: number[]; counter: number; name: string }>();
	if (!known || forNew) error(400, 'That passkey is not known here.');
	const { verified, authenticationInfo } = await verifyAuthenticationResponse({
		response: answer,
		expectedChallenge: id,
		credential: {
			id: known.id,
			publicKey: new Uint8Array(known.public_key),
			counter: known.counter
		},
		requireUserVerification: false,
		...here(url)
	}).catch(() => ({ verified: false, authenticationInfo: undefined }));
	if (!verified || !authenticationInfo) error(400, FAILED);
	await env.DATABASE.prepare('UPDATE passkeys SET counter = ?, used_at = ? WHERE id = ?')
		.bind(authenticationInfo.newCounter, Date.now(), known.id)
		.run();
	return { player: known.player, name: known.name };
}
