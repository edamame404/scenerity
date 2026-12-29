// The tone view: the photo softened a little and split by brightness into two or three flat tones, so that light and dark shapes stand out. No DOM here.
// The rule of the app holds: the thresholds start at the same places for every photo, and only the visitor moves them.
import { blur, clip, type Rgb } from '../maps.ts';
import { frameOf, fromFrame } from '../cut.ts';
import type { Box } from '../core.ts';

export type Look = 'photo' | 'two' | 'three';
/** The thresholds in L*, 0 (black) to 100 (white), rising: one for two tones, two for three. A place exactly on a threshold belongs to the lighter tone. */
export type Cuts = number[];
/** The softened brightness of the photo as shot, in half steps of L* (0..200). `hist` counts the places at each step. */
export interface ToneMap { w: number; h: number; v: Uint8Array; hist: Uint32Array }

export const SOFT = 0.0075;      // sigma of the blur, in shares of the long side
const FINE = 1600;               // long side of the map. The page draws the photo no larger, so the edges of the shapes stay sharp
/** The greys the tones are drawn in, from dark to light. They keep off pure black and white, so the photo has an edge on any page. */
export const GREYS: Record<number, number[]> = { 2: [24, 236], 3: [24, 119, 236] };
/** Where the thresholds start, for every photo: even steps of the scale. */
export const evenSteps = (tones: number): Cuts => (tones === 2 ? [50] : [33, 67]);

/** L* of every pixel, 0..100. */
export function lightness({ w, h, d }: Rgb) {
	const lin = Float64Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), out = new Float32Array(w * h);
	for (let i = 0, j = 0; i < out.length; i++, j += 3) { const y = 0.2126 * lin[d[j]] + 0.7152 * lin[d[j + 1]] + 0.0722 * lin[d[j + 2]]; out[i] = y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : y * 24389 / 27; }
	return out;
}

/** Softens the brightness of the measuring copy and enlarges it smoothly. The split comes after that, so an edge is never a row of large squares. */
export function readTones(p: Rgb, soft = SOFT, fine = FINE): ToneMap {
	const { w, h } = p, long = Math.max(w, h), L = blur(lightness(p), w, h, soft * long), k = Math.max(1, fine / long), W = Math.round(w * k), H = Math.round(h * k), v = new Uint8Array(W * H), hist = new Uint32Array(201);
	const steps = (n: number, N: number) => Array.from({ length: N }, (_, i) => { const x = clip((i + 0.5) * n / N - 0.5, 0, n - 1), a = Math.floor(x); return [a, Math.min(a + 1, n - 1), x - a] as const; });
	const cols = steps(w, W), rows = steps(h, H), x0 = Int32Array.from(cols, (c) => c[0]), x1 = Int32Array.from(cols, (c) => c[1]), fx = Float32Array.from(cols, (c) => c[2]);
	rows.forEach(([a, b, f], y) => {
		for (let x = 0, o = y * W; x < W; x++, o++) {
			const s = x0[x], t = x1[x], g = fx[x], up = L[a * w + s] * (1 - g) + L[a * w + t] * g, down = L[b * w + s] * (1 - g) + L[b * w + t] * g, n = Math.round(clip(up * (1 - f) + down * f, 0, 100) * 2);
			v[o] = n; hist[n]++;
		}
	});
	return { w: W, h: H, v, hist };
}

/** The tone of each step of the map: 0 is the darkest. */
const toneAt = (cuts: Cuts) => Uint8Array.from({ length: 201 }, (_, n) => cuts.filter((c) => n >= c * 2).length);

/** Writes the tones into RGBA pixels of the map's size. */
export function paintTones(m: ToneMap, cuts: Cuts, out: Uint8ClampedArray) {
	const grey = GREYS[cuts.length + 1], px = new Uint32Array(out.buffer, out.byteOffset, m.v.length), to = Uint32Array.from(toneAt(cuts), (t) => (0xff000000 | grey[t] * 0x010101) >>> 0);
	for (let i = 0; i < px.length; i++) px[i] = to[m.v[i]];
}

/** How much of a frame each tone fills, from dark to light, adding up to 1. `rect` is a part of the photo of `w` by `h` pixels after `turn`; the frame is read at up to 400 places along its long side. */
export function shares(m: ToneMap, cuts: Cuts, w: number, h: number, turn = 0, rect: Box = [0, 0, 1, 1]): number[] {
	const f = frameOf(w, h, turn), rw = (rect[2] - rect[0]) * f.w, rh = (rect[3] - rect[1]) * f.h, k = 400 / Math.max(rw, rh), nx = Math.max(1, Math.round(rw * k)), ny = Math.max(1, Math.round(rh * k)), of = toneAt(cuts), n = new Array<number>(cuts.length + 1).fill(0);
	// a turn keeps straight lines straight, so three corners give the place of every point
	const at = (x: number, y: number) => fromFrame([rect[0] + x * (rect[2] - rect[0]), rect[1] + y * (rect[3] - rect[1])], w, h, turn), o = at(0, 0), a = at(1, 0), b = at(0, 1);
	for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
		const s = (i + 0.5) / nx, t = (j + 0.5) / ny, x = o[0] + (a[0] - o[0]) * s + (b[0] - o[0]) * t, y = o[1] + (a[1] - o[1]) * s + (b[1] - o[1]) * t;
		n[of[m.v[clip(Math.floor(y * m.h), 0, m.h - 1) * m.w + clip(Math.floor(x * m.w), 0, m.w - 1)]]]++;
	}
	return n.map((v) => v / (nx * ny));
}

/** The thresholds that come closest to giving every tone the same area of the whole photo. A large area of one brightness cannot be split, so the shares can still differ. */
export function evenAreas(m: ToneMap, tones: number): Cuts {
	const below: number[] = [0]; for (let c = 1; c <= 100; c++) below[c] = below[c - 1] + (m.hist[2 * c - 2] + m.hist[2 * c - 1]) / m.v.length;
	const out: Cuts = [];
	for (let i = 1; i < tones; i++) {
		let near = (out.at(-1) ?? 0) + 1; for (let c = near; c <= 99 - (tones - 1 - i); c++) if (Math.abs(below[c] - i / tones) < Math.abs(below[near] - i / tones)) near = c;
		out.push(near);
	}
	return out;
}

/** Moves one threshold, 1 to 99. It pushes the other one ahead of it, so they never cross. */
export function moveCut(cuts: Cuts, i: number, to: number): Cuts {
	const n = cuts.length, out = [...cuts]; out[i] = clip(Math.round(to), 1 + i, 99 - (n - 1 - i));
	for (let j = i + 1; j < n; j++) out[j] = Math.max(out[j], out[j - 1] + 1);
	for (let j = i - 1; j >= 0; j--) out[j] = Math.min(out[j], out[j + 1] - 1);
	return out;
}

/** The darkest and the lightest brightness of the softened photo, 0..100. */
export const span = (m: ToneMap): [number, number] => [m.hist.findIndex((n) => n > 0) / 2, m.hist.findLastIndex((n) => n > 0) / 2];
/** Whether any place of a slider, 1 to 99, splits the softened photo. A photo of one brightness has none. */
export const splits = (m: ToneMap) => { const [lo, hi] = span(m); return Math.floor(lo) + 1 <= Math.min(hi, 99); };

/** Whole percents that add up to 100, for the words on the page. */
export function percents(s: number[]): number[] {
	const out = s.map((v) => Math.floor(v * 100 + 1e-9)), order = s.map((v, i) => [v * 100 - out[i], i]).sort((a, b) => b[0] - a[0]); let left = 100 - out.reduce((a, b) => a + b, 0);
	for (const [, i] of order) if (left-- > 0) out[i]++;
	return out;
}
