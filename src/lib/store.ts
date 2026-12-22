// What this browser remembers. Other games will share the address, so every key carries this one's
// name. Keys without it are the prototype's, still read so its scores aren't lost.

const NAME = 'harvest-watch:';

export function read<Value>(key: string): Value | null {
	try {
		return JSON.parse(localStorage.getItem(NAME + key) ?? localStorage.getItem(key) ?? 'null');
	} catch {
		return null;
	}
}

export function write(key: string, value: unknown) {
	try {
		localStorage.setItem(NAME + key, JSON.stringify(value));
	} catch {
		// Private windows may refuse; the game doesn't need it.
	}
}
