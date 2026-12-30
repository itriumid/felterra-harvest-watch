// The leaf with a player's recovery words, as a picture to keep. It's saved on this device and never
// handed to another app: it's as good as a key.

const WIDTH = 900;
const SCALE = 2;
const PADDING = 110;
const INK = '#1d100e';
/** The leaves from the top down: where each begins, and how tall it is. */
const LEAVES = [
	[40, 96],
	[146, 154],
	[310, 118]
] as const;
const HEIGHT = 468;

export const WARNING = "Whoever has these words can take this name, so don't share them.";

export async function saveLeaf(name: string, words: string) {
	const carved = '400 46px Skranji';
	const plain = (weight: number, size: number) =>
		`${weight} ${size}px "Atkinson Hyperlegible Next Variable"`;
	// A canvas doesn't wait for typefaces, and draws with another one instead.
	await Promise.all([document.fonts.load(carved), document.fonts.load(plain(700, 30))]);
	const canvas = document.createElement('canvas');
	[canvas.width, canvas.height] = [WIDTH * SCALE, HEIGHT * SCALE];
	const context = canvas.getContext('2d')!;
	context.scale(SCALE, SCALE);
	context.fillStyle = '#41201a';
	context.fillRect(0, 0, WIDTH, HEIGHT);
	// Two cords, and the leaves on them.
	context.fillStyle = '#e0a24d';
	for (const x of [66, WIDTH - 72]) context.fillRect(x, 0, 6, HEIGHT);
	for (const [top, height] of LEAVES) {
		const face = context.createLinearGradient(30, 0, WIDTH - 30, 0);
		for (const [at, color] of [
			[0, '#e9c67f'],
			[0.09, '#f8e3b0'],
			[0.91, '#f8e3b0'],
			[1, '#e9c67f']
		] as const)
			face.addColorStop(at, color);
		context.fillStyle = face;
		context.fillRect(30, top, WIDTH - 60, height);
		context.fillStyle = '#2a1510';
		for (const x of [69, WIDTH - 69]) {
			context.beginPath();
			context.arc(x, top + height / 2, 9, 0, 7);
			context.fill();
		}
	}
	const write = (text: string, x: number, y: number, font: string, color = INK) => {
		context.font = font;
		context.fillStyle = color;
		context.fillText(text, x, y, WIDTH - x - PADDING);
	};
	write(name, PADDING, 104, carved);
	for (const [index, word] of words.split(' ').entries()) {
		const x = PADDING + (index % 3) * 236;
		const y = 210 + Math.floor(index / 3) * 54;
		write(`${index + 1}`, x, y, plain(500, 22), '#6b4334');
		write(word, x + 26, y, plain(700, 32));
	}
	write('Recovery words for Felterra: Harvest Watch', PADDING, 358, plain(650, 23));
	write(WARNING, PADDING, 394, plain(500, 21));

	const drawn = await new Promise<Blob | null>((done) => canvas.toBlob(done));
	if (!drawn) throw new Error('No picture of the leaf');
	const link = document.createElement('a');
	link.href = URL.createObjectURL(drawn);
	link.download = `harvest-watch-recovery-${name}.png`;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
