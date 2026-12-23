// What a name on the board is made of. The page and the server both go by this.

export const LEAST = 3;
export const MOST = 16;
/** Plain letters and digits: no spaces, accents or signs. Written for an input's `pattern` too. */
export const LETTERS = '[A-Za-z0-9]+';
export const RULE = `A name has ${LEAST} to ${MOST} letters and digits, with no spaces or symbols.`;
