// The slower steps of light and colour, as plain functions without the page. They run in the same worker as those of white balance, which starts with the first question.
import { toneOf } from '../core.ts';
import type { Rgb } from '../maps.ts';
import { adjust, surroundings, type Around, type Look, type Place } from './adjust.ts';
import { whole, withoutAlpha } from './facts.ts';
import { matchesOf, type Reading } from './match.ts';
import type { Things } from './things.ts';

type Pixels = Uint8ClampedArray<ArrayBuffer>;
export const EDIT_WORK = {
	/** The settings that bring a photo closer to the model, in the ways of match.ts. */
	match: (singles: Rgb, base: Look, model: Reading, things: Things | null) => matchesOf(singles, base, model, things),
	/** What the definition has to know about the whole photo. `small` is the copy the analyser measures. */
	around: (small: Rgb, look: Look) => surroundings(small, look),
	/** One strip of a full-size copy, with its margin. */
	piece(px: Pixels, w: number, h: number, look: Look, place: Place, around: Around | null) { adjust({ w, h, d: px }, look, place, around); return { px }; },
	/** The photo the page draws, and the light and colour of the whole photo in numbers. */
	finish(px: Pixels, w: number, h: number, look: Look, place: Place, small: Rgb) { const around = surroundings(small, look); adjust({ w, h, d: px }, look, place, around); return { px, tone: toneOf(withoutAlpha(whole(small, place.w, place.h, look, around))) }; },
};
