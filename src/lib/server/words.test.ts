import { assert, test } from 'vitest';
import { hashWords, makeWords, readWords } from './words.ts';

test('six words are drawn, all different, and read back as they are', () => {
	const drawn = new Set<string>();
	for (let count = 0; count < 200; count++) {
		const words = makeWords();
		assert.match(words, /^[a-z]{3,7}( [a-z]{3,7}){5}$/);
		assert.equal(new Set(words.split(' ')).size, 6);
		assert.equal(readWords(words), words);
		drawn.add(words);
	}
	assert.equal(drawn.size, 200);
});

test('words are read however they were written down', () => {
	const words = 'lantern copper mango drift seven harbor';
	for (const raw of [
		'  Lantern copper\nMANGO, drift  seven harbor. ',
		'1 lantern 2 copper 3 mango 4 drift 5 seven 6 harbor'
	])
		assert.equal(readWords(raw), words);
	for (const raw of [undefined, 6, '', 'lantern copper mango', `${words} more`, 'a '.repeat(150)])
		assert.isNull(readWords(raw));
});

test('what we keep of them says nothing about them, and changes with their order', async () => {
	const kept = await hashWords('lantern copper mango drift seven harbor');
	assert.equal(kept, await hashWords('lantern copper mango drift seven harbor'));
	assert.notEqual(kept, await hashWords('copper lantern mango drift seven harbor'));
	assert.notInclude(kept, 'lantern');
});
