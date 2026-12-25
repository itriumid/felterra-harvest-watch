/**
 * Tells which one of several is meant, by the pointer or by the keyboard. The latest counts, and where one
 * of the two leaves, whatever the other is still on counts again. Spread what it returns on a control.
 */
export function pointing<One>(tell: (one: One | null) => void) {
	let under: One | null = null;
	let focused: One | null = null;
	return (one: One) => ({
		onpointerenter() {
			tell((under = one));
		},
		onpointerleave() {
			under = null;
			tell(focused);
		},
		onfocusin() {
			tell((focused = one));
		},
		onfocusout() {
			focused = null;
			tell(under);
		}
	});
}
