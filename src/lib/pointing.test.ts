import { test, assert } from 'vitest';
import { pointing } from './pointing.ts';

test('what the keyboard is on counts again once the pointer leaves, and the other way around', () => {
	let meant: string | null = null;
	const on = pointing<string>((one) => (meant = one));
	on('drum').onfocusin();
	on('gong').onpointerenter();
	assert.equal(meant, 'gong');
	on('gong').onpointerleave();
	assert.equal(meant, 'drum');
	on('kite').onpointerenter();
	on('drum').onfocusout();
	assert.equal(meant, 'kite');
	on('kite').onpointerleave();
	assert.equal(meant, null);
});
