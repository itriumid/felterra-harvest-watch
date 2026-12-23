import { assert, test } from 'vitest';
import { likeness, readName } from './names.ts';

test('ordinary names are kept as they are written', () => {
	for (const name of [
		'Tompel',
		'SitiNur',
		'crow39',
		'39crows',
		'Hancock',
		'abc',
		'sixteenletters16'
	])
		assert.deepEqual(readName(name), { name });
});

test('names that are too short, too long, odd, foul or ours are refused', () => {
	for (const name of [
		undefined,
		39,
		'',
		'ab',
		'seventeenletters1',
		'Siti Nur',
		' Tompel',
		'Tompel\n', // a line's end isn't the name's end
		'crow-39',
		'J.R.Oak',
		'a_b',
		'Zoë',
		'abc\0',
		'\x1b[31mred', // a color, in a terminal
		"x'--",
		'=1+1',
		'１２３４', // digits, but not these
		'a\u202eb\u202ec',
		'<b>me</b>',
		'--me--',
		'Тompel', // its first letter is Cyrillic
		'TheElder',
		'1trium',
		'Adm1n',
		'xxfuckxx',
		'K0nt0l'
	])
		assert.property(readName(name), 'problem', String(name));
});

test('names that look the same are the same', () => {
	for (const name of ['TOMPEL', 'T0mpel', 'Tom pel', 'Tómpel', 'TompeI'])
		assert.equal(likeness(name), likeness('Tompel'), name);
	assert.notEqual(likeness('Tompel'), likeness('Jogiboy'));
});
