let placing = false;
/** Whether the keyboard is being put somewhere by the page, and not by whoever is using it. */
export const isPlacing = () => placing;

/** Puts the keyboard on this control as soon as it appears, without scrolling to it. */
export function focused(control: HTMLElement) {
	placing = true;
	control.focus({ preventScroll: true });
	placing = false;
}
