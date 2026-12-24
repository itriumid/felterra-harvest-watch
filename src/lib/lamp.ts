// One lamp lights every screen: it goes down on this one and comes up on the next. The way up is in
// `app.css`, and the stage has a lamp of its own.

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A panel on its way out goes dark, quicker than the next one lights up. Nothing waits for it. */
export function dims(panel: HTMLElement, { duration = 120 }: { duration?: number } = {}) {
	// It can still be seen for a moment, but it's over: nothing in it is chosen, pressed or read out.
	const chosen = document.activeElement;
	if (chosen instanceof HTMLElement && panel.contains(chosen)) chosen.blur();
	panel.ariaHidden = 'true';
	return {
		duration: calm() ? Math.min(duration, 100) : duration,
		css: (left: number) =>
			calm() ? `opacity: ${left}` : `opacity: ${left}; filter: brightness(${0.3 + left * 0.7})`
	};
}
