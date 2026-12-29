// The slower steps of white balance and of light and colour (edit/work.ts), as plain functions without the page. whitebalance-worker.ts runs them off the main thread, and whitebalance-far.ts asks for them.
import { toneOf } from './core.ts';
import type { Rgb } from './maps.ts';
import { EDIT_WORK } from './edit/work.ts';
import { balancePixels, whiteBalance, type BalanceSettings, type Card } from './whitebalance-read.ts';

export type Pixels = Uint8ClampedArray<ArrayBuffer>;
/** A card without its picture, which can be drawn again from the settings. So a photo that was put away costs next to no memory. */
export type Version = Omit<Card, 'picture'>;
const version = ({ from, settings, reached, cost }: Card): Version => ({ from, settings, reached, cost });

export const WORK = {
	/** One strip of a full-size copy in the chosen balance. */
	strip(px: Pixels, s: BalanceSettings) { balancePixels(px, s); return { px }; },
	/** The photo the page draws, and its light and colour in numbers. `photo` is the copy the analyser measures. */
	look(px: Pixels, s: BalanceSettings, photo: Rgb) { balancePixels(px, s); const d = new Uint8ClampedArray(photo.d); balancePixels(d, s, 3); return { px, tone: toneOf({ ...photo, d }) }; },
	/** The automatic readings of the whole photo. Null when there is nothing to read a colour from. */
	whole(photo: Rgb) { const a = whiteBalance(photo).automatic(); return a && { light: a.light, where: a.where, cards: a.cards.list.map(version) }; },
	...EDIT_WORK,
};
export type Work = typeof WORK;
export type Whole = NonNullable<ReturnType<Work['whole']>>;
export type AskWork = { id: number; name: keyof Work; with: unknown[] };
export type AnswerWork = { id: number; answer: unknown } | { id: number; failed: string };
