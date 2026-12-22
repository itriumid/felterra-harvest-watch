import { assert, test } from 'vitest';
import { likeness, readName } from './names.ts';

test('ordinary names are kept as they are written', () => {
	for (const name of [
		'Tompel',
		'Siti Nur',
		'Zoë',
		'crow-39',
		'J.R. Oak',
		'Łukasz',
		'Ọ́lá',
		'Hancock'
	])
		assert.deepEqual(readName(name), { name });
	assert.deepEqual(readName('  Two   Words '), { name: 'Two Words' });
});

test('names that are too short, too long, odd, foul or ours are refused', () => {
	for (const name of [
		undefined,
		39,
		'',
		'ab',
		'seventeen letters',
		'a\u202eb\u202ec',
		'<b>me</b>',
		'--me--',
		'\u0301abc', // an accent with no letter
		'a\u0335\u0336\u0337bc', // a pile of them

		'Тompel', // its first letter is Cyrillic
		'The Elder',
		'1trium',
		'Adm1n',
		'xx f u c k xx',
		'K0nt0l'
	])
		assert.property(readName(name), 'problem', String(name));
});

test('names that look the same are the same', () => {
	for (const name of ['TOMPEL', 'T0mpel', 'Tom pel', 'Tómpel', 'TompeI'])
		assert.equal(likeness(name), likeness('Tompel'), name);
	assert.notEqual(likeness('Tompel'), likeness('Jogiboy'));
});
