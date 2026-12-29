// The one way from settings to pixels, used by the editor and by the settings explorer, so the same number gives the same picture in both. Settings in, pixels out. Every pixel is worked out from its own value alone, so a small preview and the full-size copy use the same
// function and the same pixel always gives the same result. No DOM here: it runs in a page, in a worker, in Node, and can be carried to a phone app.
//
// The order, always the same, whatever order the sliders were moved in:
//   1. the 8-bit values become linear light   2. white balance   3. exposure   4. light: shadows and highlights, contrast, white point, black point, curve
//   5. saturation   6. colours that do not fit into sRGB become paler until they do   7. back to 8 bits, rounded once
import { balance, decode, encode, KB, KG, KR, LINEAR } from './colour.ts';
import { isWhite } from './limits.ts';
import { isFlat, isStraight, straight, toneOf, type ToneSettings } from './tone.ts';

export interface Settings extends ToneSettings { exposure: number; temperature: number; tint: number; saturation: number }
export type Slider = Exclude<keyof Settings, 'curve'>;
export const SLIDERS: Slider[] = ['exposure', 'contrast', 'highlights', 'shadows', 'white', 'black', 'temperature', 'tint', 'saturation'];
/** The ends of each slider. Exposure is in stops, the others have no unit. */
export const RANGE: Record<Slider, [lo: number, hi: number, step: number]> = {
	exposure: [-3, 3, 0.1], contrast: [-100, 100, 1], highlights: [-100, 100, 1], shadows: [-100, 100, 1], white: [-100, 100, 1], black: [-100, 100, 1],
	temperature: [-100, 100, 1], tint: [-100, 100, 1], saturation: [-100, 100, 1],
};
/** The photo as shot. */
export const asShot = (): Settings => ({ exposure: 0, contrast: 0, highlights: 0, shadows: 0, white: 0, black: 0, temperature: 0, tint: 0, saturation: 0, curve: straight() });
export const isAsShot = (s: Settings) => SLIDERS.every((k) => !s[k]) && isStraight(s.curve);

export type Pixels = Uint8ClampedArray | Uint8Array;
export interface Plan { none: boolean; m: number[]; gain: Float64Array | null; lift: number; scale: number; sat: number }
const N = 4096;
/** Linear light to the 0..255 scale, looked up by its square root. */
const OUT = Float64Array.from({ length: N + 2 }, (_, i) => 255 * encode(Math.min(1, (i / N) ** 2)));

/** Works the settings into tables, once for each change. */
export function plan(s: Settings): Plan {
	const e = 2 ** s.exposure, m = (s.temperature || s.tint ? balance(s.temperature, s.tint) : [1, 0, 0, 0, 1, 0, 0, 0, 1]).map((v) => v * e);
	const row = [0, 1, 2].map((c) => KR * m[c] + KG * m[c + 3] + KB * m[c + 6]), top = Math.sqrt(row.reduce((a, v) => a + Math.max(0, v), 0)) * 1.0001;
	let gain: Float64Array | null = null, lift = 0;
	if (!isFlat(s)) {
		// `lift` is the light that black gets. The rest is a factor on the pixel's own light, which keeps its hue.
		const f = toneOf(s); lift = decode(Math.min(1, f(0))); gain = new Float64Array(N + 2);
		for (let i = 0; i < N + 2; i++) { const Y = (Math.max(i, 0.25) / N * top) ** 2; gain[i] = (decode(f(encode(Y))) - lift) / Y; }
	}
	return { none: isAsShot(s), m, gain, lift, scale: N / top, sat: 1 + s.saturation / 100 };
}

/** Writes the edited pixels into `out` (it may be `src` itself) and says how many pixels had a colour that did not fit and became paler, up to fully white.
 *  Parts that are white in the photo as shot are not counted, because no colour was recorded there. `step` is 4 for red, green, blue, opacity and 3 without opacity. */
export function apply(p: Plan, src: Pixels, out: Pixels, step: 3 | 4 = 4): number {
	if (p.none) { if (out !== src) out.set(src); return 0; }
	const [a, b, c, d, e, f, g, h, k] = p.m, { gain, lift, scale, sat } = p, L = LINEAR, O = OUT; let paler = 0;
	for (let i = 0; i < src.length; i += step) {
		const r0 = L[src[i]], g0 = L[src[i + 1]], b0 = L[src[i + 2]];
		let R = a * r0 + b * g0 + c * b0, G = d * r0 + e * g0 + f * b0, B = g * r0 + h * g0 + k * b0, Y = KR * R + KG * G + KB * B;
		if (gain) {
			const x = Math.sqrt(Y > 0 ? Y : 0) * scale, j = x | 0, q = gain[j] + (gain[j + 1] - gain[j]) * (x - j);
			R = lift + R * q; G = lift + G * q; B = lift + B * q; Y = lift + Y * q;
		}
		if (sat !== 1) { R = Y + (R - Y) * sat; G = Y + (G - Y) * sat; B = Y + (B - Y) * sat; }
		const hi = R > G ? (R > B ? R : B) : G > B ? G : B, lo = R < G ? (R < B ? R : B) : G < B ? G : B;
		if (Y >= 1) {
			// the light alone is over the top, so white is all that fits. Under a difference of 5% it was close to grey and no colour is lost
			if (hi - lo > 0.05 * hi && !isWhite(src[i], src[i + 1], src[i + 2])) paler++;
			R = G = B = 1;
		} else if (Y <= 0) R = G = B = 0;
		else {
			if (hi > 1 || lo < 0) {
				let t = 1; if (hi > 1) t = (1 - Y) / (hi - Y); if (lo < 0 && Y / (Y - lo) < t) t = Y / (Y - lo);
				R = Y + (R - Y) * t; G = Y + (G - Y) * t; B = Y + (B - Y) * t; if (t < 0.98 && !isWhite(src[i], src[i + 1], src[i + 2])) paler++;
				if (R < 0) R = 0; if (G < 0) G = 0; if (B < 0) B = 0;
			}
		}
		let x = Math.sqrt(R) * N, j = x | 0; out[i] = O[j] + (O[j + 1] - O[j]) * (x - j) + 0.5 | 0;
		x = Math.sqrt(G) * N; j = x | 0; out[i + 1] = O[j] + (O[j + 1] - O[j]) * (x - j) + 0.5 | 0;
		x = Math.sqrt(B) * N; j = x | 0; out[i + 2] = O[j] + (O[j + 1] - O[j]) * (x - j) + 0.5 | 0;
		if (step === 4) out[i + 3] = src[i + 3];
	}
	return paler;
}
