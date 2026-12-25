// What stands still is painted once and kept. Without a graphics card, one picture is much quicker to lay
// down than the hundred shapes it's made of. Nothing that moves belongs in one: a picture that keeps
// changing costs more than it saves.

import type { Drawing } from './puppets.ts';

type Reach = readonly [left: number, top: number, right: number, bottom: number];

/** A shelf for this many pictures. Returns what draws something from its picture there. */
export function shelf(most: number) {
	/** `null` is one that was only seen once so far. */
	const pictures = new Map<string, OffscreenCanvas | null>();
	const put = (key: string, picture: OffscreenCanvas | null) => {
		pictures.set(key, picture);
		if (pictures.size <= most) return;
		const [oldest, old] = pictures.entries().next().value!;
		pictures.delete(oldest);
		// Phones would hold on to its memory for a while.
		if (old) old.width = old.height = 0;
	};
	/** `name` has to say everything about it that can change, and `reach` how far it goes around its foot. */
	return (
		context: Drawing,
		name: string,
		reach: Reach,
		draw: (paint: CanvasRenderingContext2D) => void
	) => {
		const { a: scale, b: turned, e, f } = context.getTransform();
		const key = `${name} ${reach} ${scale}`;
		let picture = pictures.get(key);
		// On the way from one place to another every moment looks different, so that isn't worth a picture.
		if (picture === undefined || turned) {
			if (!turned) put(key, null);
			return draw(context as CanvasRenderingContext2D);
		}
		const [left, top, right, bottom] = reach.map((edge) => edge * scale);
		const [x, y] = [Math.floor(left), Math.floor(top)];
		if (!picture) {
			picture = new OffscreenCanvas(Math.ceil(right) - x, Math.ceil(bottom) - y);
			// It draws the same way, only it isn't on the page.
			const page = picture.getContext('2d') as unknown as CanvasRenderingContext2D;
			page.setTransform(scale, 0, 0, scale, -x, -y);
			draw(page);
			put(key, picture);
		}
		context.save();
		context.setTransform(1, 0, 0, 1, Math.round(e) + x, Math.round(f) + y);
		context.drawImage(picture, 0, 0);
		context.restore();
	};
}
/** For whatever stands around in the village. */
export const still = shelf(60);
