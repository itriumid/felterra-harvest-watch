// Sending the picture of a run to friends: through the phone's own menu, or copied to paste in a chat.

import { picture, type Shown } from './game/picture.ts';

/** Does this device hand pictures on to other apps? Computers may too, but there people paste. */
export function hands() {
	const file = new File([], 'picture.png', { type: 'image/png' });
	return matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [file] });
}

const named = ({ score }: Shown) => `harvest-watch-${score}.png`;

/** Opens the phone's menu. True unless it was closed without choosing. */
export async function hand(shown: Shown) {
	const file = new File([await picture('tall', shown)], named(shown), { type: 'image/png' });
	try {
		await navigator.share({ files: [file] });
		return true;
	} catch (problem) {
		if ((problem as Error).name === 'AbortError') return false;
		throw problem;
	}
}

/** Copies the picture, or saves it as a file where a browser won't copy one. Says which. */
export async function copy(shown: Shown): Promise<'copied' | 'saved'> {
	const drawn = picture('square', shown);
	try {
		// Safari only allows this right after the press, so it gets the promise and not the picture.
		await navigator.clipboard.write([new ClipboardItem({ 'image/png': drawn })]);
		return 'copied';
	} catch {
		const link = document.createElement('a');
		link.href = URL.createObjectURL(await drawn);
		link.download = named(shown);
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
		return 'saved';
	}
}
