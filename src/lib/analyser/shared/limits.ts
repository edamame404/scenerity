// What counts as white and as black, in every part of the system. These are the limits of the analyser's core.ts, so its readings and these agree on the same pixels. No DOM.
export const WHITE_FROM = 250, BLACK_TO = 6;
/** White or almost white: the lowest of the three colours is at the limit or above it. */
export const isWhite = (r: number, g: number, b: number) => r >= WHITE_FROM && g >= WHITE_FROM && b >= WHITE_FROM;
/** Black or almost black: the highest of the three colours is at the limit or below it. */
export const isBlack = (r: number, g: number, b: number) => r <= BLACK_TO && g <= BLACK_TO && b <= BLACK_TO;
