// Where the library stands on the page, as shares of its width and height. The menu and the wiki are two
// pages, so this is how one tells the other where the way there leads (`routes/+layout.svelte`). It's a
// file of its own because the wiki mustn't load the game.

export const door = {
	x: 0.84,
	y: 0.47,
	/** Remembers it, from the page's pixels. */
	stands(x: number, y: number) {
		door.x = x / innerWidth;
		door.y = y / innerHeight;
	}
};
