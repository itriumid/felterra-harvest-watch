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
import { hashWords, makeWords, readWords } from './words.ts';

const MINUTES = 5 * 60 * 1000;
/** A page on another address can't use a passkey made here, nor one here made elsewhere. */
const here = (url: URL) => ({ expectedOrigin: url.origin, expectedRPID: siteAt(url).passkeys });
const TAKEN = 'That name is taken.';
const FAILED = 'That passkey did not work.';
const UNKNOWN = "We don't know those six words. Check their spelling and their order.";

interface Asked {
	id: string;
	/** For a new passkey: who it will belong to. */
	player: string | null;
	name: string | null;
	/** For one that replaces a lost passkey: what we keep of the words it was asked for with. */
	recovery: string | null;
}
async function remember({ id, player = null, name = null, recovery = null }: Partial<Asked>) {
	const now = Date.now();
	await env.DATABASE.batch([
		env.DATABASE.prepare('DELETE FROM challenges WHERE ends_at < ?').bind(now),
		env.DATABASE.prepare(
			'INSERT INTO challenges (id, player, name, recovery, ends_at) VALUES (?, ?, ?, ?, ?)'
		).bind(id, player, name, recovery, now + MINUTES)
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
		.first<Asked & { ends_at: number }>();
	if (!asked || asked.ends_at < Date.now()) error(400, 'That took too long. Please try again.');
	return asked;
}

export async function askNew(name: string, url: URL) {
	const taken = await env.DATABASE.prepare('SELECT 1 FROM players WHERE likeness = ?')
		.bind(likeness(name))
		.first();
	if (taken) error(409, TAKEN);
	const player = crypto.randomUUID();
	const options = await optionsFor(player, name, url);
	await remember({ id: options.challenge, player, name });
	return options;
}

const optionsFor = (player: string, name: string, url: URL) =>
	generateRegistrationOptions({
		rpName: 'Itrium',
		rpID: siteAt(url).passkeys,
		userID: new TextEncoder().encode(player),
		userName: name,
		attestationType: 'none',
		authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' }
	});

/** The passkey in this answer, once it proves to be one made for this challenge. */
async function readNew(answer: RegistrationResponseJSON, challenge: string, url: URL) {
	const { registrationInfo } = await verifyRegistrationResponse({
		response: answer,
		expectedChallenge: challenge,
		requireUserVerification: false,
		...here(url)
	}).catch(() => ({ registrationInfo: undefined }));
	if (!registrationInfo) error(400, FAILED);
	return registrationInfo.credential;
}

/** Makes the player, their first passkey, and the words that bring them back without it. */
export async function finishNew(answer: RegistrationResponseJSON, url: URL) {
	const { id, player, name, recovery } = await recall(answer);
	if (!player || !name || recovery) error(400, FAILED);
	const credential = await readNew(answer, id, url);
	const words = makeWords();
	const now = Date.now();
	try {
		await env.DATABASE.batch([
			env.DATABASE.prepare(
				'INSERT INTO players (id, name, likeness, joined_at, recovery) VALUES (?, ?, ?, ?, ?)'
			).bind(player, name, likeness(name), now, await hashWords(words)),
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
	return { player, name, since: 0, words };
}

/** Begins a new passkey for the player these words belong to. */
export async function askAgain(typed: unknown, url: URL) {
	const words = readWords(typed);
	if (!words) error(422, 'There are six words on your leaf.');
	const recovery = await hashWords(words);
	const known = await env.DATABASE.prepare('SELECT id, name FROM players WHERE recovery = ?')
		.bind(recovery)
		.first<{ id: string; name: string }>();
	if (!known) error(422, UNKNOWN);
	const options = await optionsFor(known.id, known.name, url);
	await remember({ id: options.challenge, player: known.id, name: known.name, recovery });
	return options;
}

/**
 * Puts the new passkey in the place of every old one, and ends every sign-in from before. The words are
 * used up with it, in one step, so they never work twice.
 */
export async function finishAgain(answer: RegistrationResponseJSON, url: URL) {
	const { id, player, recovery } = await recall(answer);
	if (!player || !recovery) error(400, FAILED);
	const { id: passkey, publicKey, counter } = await readNew(answer, id, url);
	const words = makeWords();
	const now = Date.now();
	const still = 'EXISTS (SELECT 1 FROM players WHERE id = ? AND recovery = ?)';
	const done = await env.DATABASE.batch([
		env.DATABASE.prepare(`DELETE FROM passkeys WHERE player = ? AND ${still}`).bind(
			player,
			player,
			recovery
		),
		env.DATABASE.prepare(
			`INSERT INTO passkeys (id, player, public_key, counter, made_at, used_at)
			SELECT ?, ?, ?, ?, ?, ? WHERE ${still}`
		).bind(passkey, player, publicKey, counter, now, now, player, recovery),
		env.DATABASE.prepare(
			'UPDATE players SET recovery = ?, since = ? WHERE id = ? AND recovery = ?'
		).bind(await hashWords(words), now, player, recovery)
	]);
	if (!done.at(-1)!.meta.changes) error(422, UNKNOWN);
	const name = await nameOf(player, now);
	if (!name) error(400, FAILED);
	return { player, name, since: now, words };
}

/** Gives a player new words, unless they were recovered since they showed their passkey. The ones before stop working. */
export async function renewWords(player: string, since: number) {
	const words = makeWords();
	const { meta } = await env.DATABASE.prepare(
		'UPDATE players SET recovery = ? WHERE id = ? AND since = ?'
	)
		.bind(await hashWords(words), player, since)
		.run();
	if (!meta.changes) error(400, FAILED);
	return words;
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

/**
 * What a player is called now, or null when they were recovered after this sign-in. Their cookie may be
 * from before they changed their name, or before they lost a passkey.
 */
export const nameOf = (player: string, since: number) =>
	env.DATABASE.prepare('SELECT name FROM players WHERE id = ? AND since = ?')
		.bind(player, since)
		.first<string>('name');

export async function askKnown(url: URL) {
	const options = await generateAuthenticationOptions({
		rpID: siteAt(url).passkeys,
		userVerification: 'preferred'
	});
	await remember({ id: options.challenge });
	return options;
}

export async function finishKnown(answer: AuthenticationResponseJSON, url: URL) {
	const { id, player: forNew } = await recall(answer);
	const known = await env.DATABASE.prepare(
		`SELECT passkeys.id, player, public_key, counter, name, since
		FROM passkeys JOIN players ON players.id = player WHERE passkeys.id = ?`
	)
		.bind(String(answer.id))
		.first<{
			id: string;
			player: string;
			public_key: number[];
			counter: number;
			name: string;
			since: number;
		}>();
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
	const { meta } = await env.DATABASE.prepare(
		'UPDATE passkeys SET counter = ?, used_at = ? WHERE id = ?'
	)
		.bind(authenticationInfo.newCounter, Date.now(), known.id)
		.run();
	if (!meta.changes) error(400, FAILED); // it was replaced a moment ago
	return { player: known.player, name: known.name, since: known.since };
}
