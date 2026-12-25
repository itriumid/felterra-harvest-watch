// What a screen says over the stage is on a lit cloth: the lamp goes down on this one and comes up on the
// next. The way up is in `app.css`. Between the village's places the page moves instead (`ways.ts`).

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A panel on its way out goes dark, quicker than the next one lights up. Nothing waits for it. */
export function dims(
	panel: HTMLElement,
	{ duration = 120, bare = false }: { duration?: number; bare?: boolean } = {}
) {
	// It can still be seen for a moment, but it's over: nothing in it is chosen, pressed or read out.
	const chosen = document.activeElement;
	if (chosen instanceof HTMLElement && panel.contains(chosen)) chosen.blur();
	panel.ariaHidden = 'true';
	// Its parts are pulled away one by one, so it only has to stay until they're gone.
	if (bare) return { duration };
	return {
		duration: calm() ? Math.min(duration, 100) : duration,
		css: (left: number) =>
			calm() ? `opacity: ${left}` : `opacity: ${left}; filter: brightness(${0.3 + left * 0.7})`
	};
}
