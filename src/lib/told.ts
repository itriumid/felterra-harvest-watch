// What players are told when something goes wrong. Only words written for them are ever shown; anything
// else is for the console.

import { updated } from '$app/state';

/** A problem described in words for the player. */
export class Told extends Error {}

/** What to tell the player about a problem, whoever it came from. */
export function tell(problem: unknown) {
	if (problem instanceof Told) return problem.message;
	console.warn(problem);
	return 'Something went wrong. Please try again.';
}

/** Whether the game has been updated since this page was opened. It may not fit the server anymore. */
export const outdated = () => updated.check().catch(() => false);
