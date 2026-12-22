/** Puts the keyboard on this control as soon as it appears, without scrolling to it. */
export const focused = (control: HTMLElement) => control.focus({ preventScroll: true });
