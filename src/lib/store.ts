// What this browser remembers. The keys are the prototype's, so nobody's scores are lost.

export function read<Value>(key: string): Value | null {
	try {
		return JSON.parse(localStorage.getItem(key) ?? 'null');
	} catch {
		return null;
	}
}

export function write(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Private windows may refuse; the game doesn't need it.
	}
}
