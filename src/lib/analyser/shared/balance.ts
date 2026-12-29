// The white balance step on pixels, for this module and for the editor. Settings in, pixels out, no DOM. The arithmetic is that of colour.ts and develop.ts.
import { balance } from './colour.ts';
import { apply, asShot, plan } from './develop.ts';

/** Plain JSON. `null` is the one value for "unchanged": the step is skipped and every pixel stays as it is. Both numbers run from -100 to 100, as the sliders Temperature and Tint in the editor. */
export type BalanceSettings = { temperature: number; tint: number } | null;
export const UNCHANGED: BalanceSettings = null;
/** Two slider places as settings. Both at 0 become `null`, so there is only one way to write "unchanged". */
export const settingsOf = (s: { temperature: number; tint: number }): BalanceSettings => (s.temperature || s.tint ? { temperature: s.temperature, tint: s.tint } : UNCHANGED);
/** The change of linear red, green and blue as nine numbers, row by row. */
export const balanceMatrix = (s: BalanceSettings) => (s && (s.temperature || s.tint) ? balance(s.temperature, s.tint) : [1, 0, 0, 0, 1, 0, 0, 0, 1]);

/** Changes 8-bit sRGB pixels in place and says how many got a paler colour because theirs did not fit into the file. Opacity (alpha) is not touched.
 *  Each pixel is worked out from its own value alone, so any slice of rows gives the same result as the whole photo. `step` is 4 for red, green, blue, alpha and 3 without alpha. */
export function balancePixels(px: Uint8ClampedArray | Uint8Array, s: BalanceSettings, step: 3 | 4 = 4): number {
	if (!s || !(s.temperature || s.tint)) return 0;
	return apply(plan({ ...asShot(), temperature: s.temperature, tint: s.tint }), px, px, step);
}

/** A lookup table for one setting: the change of 64 x 64 x 64 colours spread over the file's range. Work it out once for each place of the slider. `null` is "unchanged" here too. */
export function quickTable(s: BalanceSettings): Uint8Array | null {
	if (!s || !(s.temperature || s.tint)) return null;
	const t = new Uint8Array(64 ** 3 * 3); for (let i = 0, j = 0; i < 64 ** 3; i++, j += 3) { t[j] = (i >> 12) * 4 + 2; t[j + 1] = (i >> 6 & 63) * 4 + 2; t[j + 2] = (i & 63) * 4 + 2; }
	balancePixels(t, s, 3); return t;
}
/** The quick form for while a slider moves. It takes the nearest colour of the table and adds the small difference back, so values can be a few of 255 away from balancePixels (README has the measured numbers).
 *  Use balancePixels as soon as the slider stops, and for the file to save. */
export function balanceQuick(px: Uint8ClampedArray, t: Uint8Array | null, step: 3 | 4 = 4): void {
	if (!t) return;
	for (let i = 0; i + 2 < px.length; i += step) {
		const r = px[i], g = px[i + 1], b = px[i + 2], j = ((r >> 2) << 12 | (g >> 2) << 6 | b >> 2) * 3;
		px[i] = t[j] + (r & 3) - 2; px[i + 1] = t[j + 1] + (g & 3) - 2; px[i + 2] = t[j + 2] + (b & 3) - 2;
	}
}
