// What a change of light and colour does to a photo, in numbers. White and black are counted as the analyser's core.ts counts them. No DOM here.
import { encode, KB, KG, KR, LINEAR } from '../shared/colour.ts';
import { isBlack, isWhite } from '../shared/limits.ts';
import type { Rgb } from '../maps.ts';
import { adjust, plain, type Around, type Look } from './adjust.ts';
import type { Measured } from './strings.ts';

/** The same pixels with an opacity, the way adjust() takes them. */
export function withAlpha({ w, h, d, see }: Rgb) { const out = new Uint8ClampedArray(w * h * 4); for (let i = 0, j = 0; i < d.length; i += 3, j += 4) { out[j] = d[i]; out[j + 1] = d[i + 1]; out[j + 2] = d[i + 2]; out[j + 3] = see && !see[j >> 2] ? 0 : 255; } return { w, h, d: out }; }
export function withoutAlpha({ w, h, d }: { w: number; h: number; d: Uint8ClampedArray }): Rgb { const out = new Uint8ClampedArray(w * h * 3); for (let i = 0, j = 0; i < out.length; i += 3, j += 4) { out[i] = d[j]; out[i + 1] = d[j + 1]; out[i + 2] = d[j + 2]; } return { w, h, d: out }; }
/** These pixels in a look, as the whole photo: without a crop, so the numbers beside "as shot" are about the same photo. `w` and `h` are the size of the original. */
export function whole(from: Rgb, w: number, h: number, look: Look, around: Around | null) { const px = withAlpha(from), { paler } = adjust(px, look, { w, h, x: 0, y: 0, k: from.w / w }, around); return { ...px, paler }; }

/** Clear places have no colour, so they are not counted. */
const shares = (d: ArrayLike<number>, step: number, see?: Uint8Array) => { let white = 0, black = 0, n = 0; for (let i = 0, p = 0; i < d.length; i += step, p++) { if (see && !see[p]) continue; n++; if (isWhite(d[i], d[i + 1], d[i + 2])) white++; if (isBlack(d[i], d[i + 1], d[i + 2])) black++; } return [white / (n || 1), black / (n || 1)]; };
/** What the light sliders do to the 256 greys of an ordinary file: how many stay different from each other, and the widest jump between two neighbours. */
function greysOf(l: Look) {
	const { exposure, brightness, contrast, highlights, shadows, white, black, curve } = l, d = new Uint8ClampedArray(1024).map((_, i) => (i % 4 === 3 ? 255 : i >> 2)); adjust({ w: 256, h: 1, d }, { ...plain(), exposure, brightness, contrast, highlights, shadows, white, black, curve }, { w: 256, h: 1, x: 0, y: 0, k: 1 }, null);
	const v = Array.from({ length: 256 }, (_, i) => d[i * 4]); return { greys: new Set(v).size, jump: Math.max(...v.slice(1).map((x, i) => Math.abs(x - v[i]))) };
}
/** `singles` are single pixels of the file at full size: an averaged copy hides small white and black places. */
export function measure(singles: Rgb, w: number, h: number, look: Look, around: Around | null): Measured {
	const now = whole(singles, w, h, look, around), [w0, b0] = shares(singles.d, 3, singles.see), [w1, b1] = shares(now.d, 4, singles.see);
	return { white: [w0, w1], black: [b0, b1], paler: now.paler / (now.w * now.h), ...greysOf(look) };
}
/** How much of the photo has each brightness, in 64 steps, just before the curve. */
export function beforeCurve(singles: Rgb, w: number, h: number, look: Look): number[] {
	const { temperature, tint, exposure, brightness, contrast, highlights, shadows, white, black } = look, { d } = whole(singles, w, h, { ...plain(), temperature, tint, exposure, brightness, contrast, highlights, shadows, white, black }, null), out = new Array<number>(64).fill(0);
	for (let i = 0; i < d.length; i += 4) if (d[i + 3]) out[Math.min(63, Math.floor(64 * encode(Math.min(1, KR * LINEAR[d[i]] + KG * LINEAR[d[i + 1]] + KB * LINEAR[d[i + 2]]))))]++;
	return out;
}
