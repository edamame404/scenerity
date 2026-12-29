// Light, colour, detail and finish in one calculation: settings in, pixels out. No DOM here: it runs in a page, in a worker and in Node.
//
//   plain() / isPlain(look)            everything at 0, and the question whether it is (white balance counts too)
//   surroundings(small, look)          what the definition has to know about the whole photo; null when the definition is at 0
//   adjust(px, look, place, around, inside?)   changes RGBA pixels in place; gives { paler }, the number of pixels whose colour did not fit and became paler (counted in `inside`)
//   Place                              where the pixels lie in the original: plain data, so it can be posted to a worker. A strip says in `from` at which column and row it starts
//   margin(look, k)                    how many extra rows and columns a strip needs on each side
//
// The order, always the same, whatever order the sliders were moved in:
//   1. noise reduction   2. white balance   3. exposure   4. brightness   5. the light part of tone.ts (shadows and highlights, contrast, white point, black point, curve)
//   6. definition   7. single colours (hue, strength, light), vibrance, saturation, then the tint of dark, middle and bright parts, so a black and white photo can be toned (colours.ts)
//   8. colours that do not fit into sRGB become paler until they do   9. sharpness   10. vignette   11. grain   12. one rounding
// With the settings of `NEW` at 0 this is apply(plan(look)) of develop.ts, byte for byte.
//
// Every length here is counted in pixels of the ORIGINAL photo or in shares of it, never in pixels of the copy at hand. So a reduced preview shows the definition, the vignette and
// the grain of the full-size file, and next to nothing of the sharpness and the noise reduction, whose size is that of single pixels.
import { turnedFrame } from '../maps.ts';
import { decode, encode, KB, KG, KR, LINEAR } from '../shared/colour.ts';
import { apply, asShot, plan, RANGE, SLIDERS, type Settings } from '../shared/develop.ts';
import { isWhite } from '../shared/limits.ts';
import { isStraight, toneOf } from '../shared/tone.ts';
import { BAND_KNOBS, bandTable, fromOklab, PALE, toOklab, ZN, ZONE_KNOBS, zoneTable, type Parts } from './colours.ts';

export interface Look extends Settings, Parts { brightness: number; vibrance: number; definition: number; sharpness: number; noise: number; vignette: number; grain: number }
export type Knob = Exclude<keyof Look, 'curve'>;
const NEW = ['brightness', 'vibrance', 'definition', 'sharpness', 'noise', 'vignette', 'grain', ...ZONE_KNOBS, ...BAND_KNOBS] as const;
export const LOOK_RANGE: Record<Knob, [lo: number, hi: number, step: number]> = {
	...RANGE, brightness: [-100, 100, 1], vibrance: [-100, 100, 1], definition: [-100, 100, 1], sharpness: [0, 100, 1], noise: [0, 100, 1], vignette: [-100, 100, 1], grain: [0, 100, 1],
	...(Object.fromEntries([...ZONE_KNOBS, ...BAND_KNOBS].map((k) => [k, [-100, 100, 1]])) as Record<keyof Parts, [number, number, number]>),
};
/** The photo as shot. */
export const plain = (): Look => ({ ...asShot(), brightness: 0, vibrance: 0, definition: 0, sharpness: 0, noise: 0, vignette: 0, grain: 0, ...(Object.fromEntries([...ZONE_KNOBS, ...BAND_KNOBS].map((k) => [k, 0])) as Parts) });
export const isPlain = (l: Look): boolean => SLIDERS.every((k) => !l[k]) && NEW.every((k) => !l[k]) && isStraight(l.curve);

export interface Pixels4 { w: number; h: number; d: Uint8ClampedArray }
/** Where these pixels lie in the original. Plain data, so it can be posted to a worker. */
export interface Place {
	/** The whole original photo, in its own pixels. */
	w: number; h: number;
	/** The corner of the picture these pixels belong to, in pixels of the original, and how many of these pixels fall on one pixel of the original. */
	x: number; y: number; k: number;
	/** A strip or a tile of that picture: the column and the row it starts at, in whole pixels of the picture. Strips then count from the same corner and meet without a seam. */
	from?: [column: number, row: number];
	/** Degrees counter-clockwise by which these pixels are already turned. `x` and `y` then count in the turned photo, as in cut.ts: `frame.x0 + rect[0] * frame.w`. */
	turned?: number;
	/** The part of the photo that is kept, for the vignette: the turn and the crop in shares of the turned frame. Without it the whole photo is kept. */
	kept?: { turn: number; rect: readonly [x0: number, y0: number, x1: number, y1: number] };
}
/** Small maps of the whole photo: `v` its brightness, and the evened-out brightness around each place, which is a * its own brightness + b. */
export interface Around { w: number; h: number; v: Float32Array; a: Float32Array; b: Float32Array }

// ---------- how far each slider goes at its end ----------
const BEND = 1;                  // brightness: the middle of the scale moves by a factor of 2 ** BEND
const VIVID = 1, MUTED = 0.8;   // vibrance: the largest change of a pale colour, up and down
const AREA = 0.014, EDGE = 0.07; // definition: the reach as a share of the long side, and the step in brightness that counts as an edge
const DEFINE = 1.7, SOFTEN = 0.65, FINE = 0.03;      // its strength up and down, and the finest unevenness, which going up would only make grain louder
const WIDTH = 1, SHARP = 3.6, FLAT = 0.018;    // sharpness: the reach in pixels of the original, the strength, and the unevenness that is taken for noise
const LIGHT_NOISE = [0.042, 0.02, 0.009], COLOUR_NOISE = [0.05, 0.045, 0.035, 0.025];       // noise reduction: the unevenness it takes out at a size of 1, 2, 4 and 8 pixels of the original
const DARKER = 3, LIGHTER = 1.5;               // vignette: stops in the corners
const GRAINS = 1400, GRAIN = 0.065;              // grain: how many grains lie along the long side, and their strength

// ---------- tables ----------
const N = 4096;
/** Linear light to the 0..1 scale of the file, looked up by its square root, as in develop.ts. */
const ENC = Float64Array.from({ length: N + 2 }, (_, i) => encode(Math.min(1, (i / N) ** 2)));
/** The way back. */
const DEC = Float64Array.from({ length: N + 2 }, (_, i) => decode(Math.min(1, i / N)));
const enc = (x: number) => { if (x >= 1) return 1; if (x <= 0) return 0; const s = Math.sqrt(x) * N, j = s | 0; return ENC[j] + (ENC[j + 1] - ENC[j]) * (s - j); };
const dec = (v: number) => { if (v >= 1) return 1; if (v <= 0) return 0; const s = v * N, j = s | 0; return DEC[j] + (DEC[j + 1] - DEC[j]) * (s - j); };

// ---------- 4. brightness ----------
/** Moves the middle of the scale. Black and white stay in place, and light above white keeps its distance. */
const bright = (v: number, a: number) => (v <= 0 ? v : v < 1 ? v / (v + a * (1 - v)) : 1 + (v - 1) * a);
/** Brightness and the light part of tone.ts as one table: a factor on the light of a pixel and the light that black gets, the way plan() does it. */
function lightTable(l: Look, scale: number) {
	const tone = toneOf(l), a = 2 ** (-BEND * l.brightness / 100), f = (v: number) => tone(bright(v, a)), lift = decode(Math.min(1, f(0))), gain = new Float64Array(N + 2);
	for (let i = 0; i < N + 2; i++) { const Y = (Math.max(i, 0.25) / scale) ** 2; gain[i] = (decode(f(encode(Y))) - lift) / Y; }
	return { lift, gain };
}

// ---------- 6. definition ----------
/** Averages over a square of 2r + 1 places, with the places that exist. */
function box(a: Float32Array, w: number, h: number, r: number): Float32Array {
	const t = new Float32Array(a.length), out = new Float32Array(a.length), run = new Float64Array(Math.max(w, h) + 1);
	for (let y = 0, o = 0; y < h; y++, o += w) {
		for (let x = 0; x < w; x++) run[x + 1] = run[x] + a[o + x];
		for (let x = 0; x < w; x++) { const p = Math.max(0, x - r), q = Math.min(w, x + r + 1); t[o + x] = (run[q] - run[p]) / (q - p); }
	}
	for (let x = 0; x < w; x++) {
		for (let y = 0; y < h; y++) run[y + 1] = run[y] + t[y * w + x];
		for (let y = 0; y < h; y++) { const p = Math.max(0, y - r), q = Math.min(h, y + r + 1); out[y * w + x] = (run[q] - run[p]) / (q - p); }
	}
	return out;
}
const AROUND = 480;      // long side of the maps
/** Made from a small copy of the WHOLE photo as shot (RGBA, or RGB as the analyser measures it), for each new look. Use the same copy for the preview and for the saved file, and they agree.
 *  A guided filter (He, Sun and Tang 2013): with a steeper choice between the two: areas are evened out and strong edges stay, so a change against the surroundings draws no bright rim along them. */
export function surroundings(small: { w: number; h: number; d: Uint8ClampedArray | Uint8Array }, look: Look): Around | null {
	if (!look.definition || !small.w || !small.h) return null;
	const step = small.d.length / (small.w * small.h) >= 4 ? 4 : 3, k = Math.min(1, AROUND / Math.max(small.w, small.h)), w = Math.max(1, Math.round(small.w * k)), h = Math.max(1, Math.round(small.h * k));
	const p = plan(look), { lift, gain } = lightTable(look, p.scale), m = p.m, v = new Float32Array(w * h), n = new Uint32Array(w * h);
	const row = [0, 1, 2].map((c) => KR * m[c] + KG * m[c + 3] + KB * m[c + 6]);
	for (let y = 0, i = 0; y < small.h; y++) for (let x = 0, o = Math.min(h - 1, ((y + 0.5) * h / small.h) | 0) * w; x < small.w; x++, i += step) {
		if (step === 4 && !small.d[i + 3]) continue;
		const Y = row[0] * LINEAR[small.d[i]] + row[1] * LINEAR[small.d[i + 1]] + row[2] * LINEAR[small.d[i + 2]], s = Math.sqrt(Y > 0 ? Y : 0) * p.scale, j = s | 0, c = o + Math.min(w - 1, ((x + 0.5) * w / small.w) | 0);
		v[c] += enc(lift + Y * (gain[j] + (gain[j + 1] - gain[j]) * (s - j))); n[c]++;
	}
	let sum = 0, count = 0; for (let i = 0; i < v.length; i++) if (n[i]) { v[i] /= n[i]; sum += v[i]; count++; }
	if (!count) return null;
	if (count < v.length) for (let i = 0; i < v.length; i++) if (!n[i]) v[i] = sum / count;
	const r = Math.max(1, Math.round(AREA * Math.max(w, h))), mean = box(v, w, h, r), sq = box(v.map((q) => q * q), w, h, r), a = new Float32Array(v.length), b = new Float32Array(v.length);
	for (let i = 0; i < v.length; i++) { const uneven = Math.max(0, sq[i] - mean[i] * mean[i]) ** 2; a[i] = uneven / (uneven + EDGE ** 4); b[i] = mean[i] * (1 - a[i]); }
	return { w, h, v, a: box(a, w, h, r), b: box(b, w, h, r) };
}

// ---------- 1. noise reduction and 9. sharpness: averages over neighbours ----------
// Each average is worked out afresh from the same few neighbours, never as a running sum, so a strip gives exactly the numbers of the whole photo. `see` marks the pixels that can be seen; a clear
// neighbour counts as the pixel itself, so nothing leaks in from it. It is null when all can be seen.
/** The pixel and its neighbours at a distance of `d`, 1 : 2 : 1, across and then down. */
function soften(a: Float32Array, t: Float32Array, out: Float32Array, w: number, h: number, d: number, see: Uint8Array | null) {
	for (let y = 0, o = 0; y < h; y++, o += w) for (let x = 0; x < w; x++) {
		const i = o + x; let p = x >= d ? i - d : o, q = x + d < w ? i + d : o + w - 1; if (see) { if (!see[p]) p = i; if (!see[q]) q = i; }
		t[i] = 0.5 * a[i] + 0.25 * (a[p] + a[q]);
	}
	for (let y = 0; y < h; y++) {
		const o = y * w, up = (y >= d ? y - d : 0) * w, down = (y + d < h ? y + d : h - 1) * w;
		if (see) for (let x = 0; x < w; x++) out[o + x] = 0.5 * t[o + x] + 0.25 * (t[see[up + x] ? up + x : o + x] + t[see[down + x] ? down + x : o + x]);
		else for (let x = 0; x < w; x++) out[o + x] = 0.5 * t[o + x] + 0.25 * (t[up + x] + t[down + x]);
	}
}
/** How much unevenness is taken out at a size of 2 ** s pixels of the original. Between two sizes it is mixed, and past the last one it is 0. */
const limitAt = (list: number[], s: number) => { if (s <= 0) return list[0]; const i = Math.floor(s), at = (j: number) => list[j] ?? 0; return at(i) + (at(i + 1) - at(i)) * (s - i); };
const levels = (list: number[], k: number) => { const s0 = Math.max(0, -Math.log2(k)); let n = 0; while (n < list.length && limitAt(list, n + s0) > 1e-6) n++; return n; };
/** Takes out unevenness of one size after another where it is weak, and leaves it where it is strong: that is an edge. Planes of one kind share the decision. */
function calm(planes: Float32Array[], w: number, h: number, list: number[], amount: number, k: number, see: Uint8Array | null) {
	const size = w * h, s0 = Math.max(0, -Math.log2(k)), n = levels(list, k); if (!n) return;
	const t = room(7, size), low = planes.map((_, i) => room(8 + i, size)), power = room(10, size), kept = planes.map((p) => p.slice(0, size));
	for (const p of planes) p.fill(0, 0, size);
	for (let j = 0; j < n; j++) {
		const d = 1 << j, limit = (limitAt(list, j + s0) * amount) ** 4;
		kept.forEach((a, c) => soften(a, t, low[c], w, h, d, see));
		if (planes.length === 1) { const a = kept[0], b = low[0]; for (let i = 0; i < size; i++) { const q = a[i] - b[i]; power[i] = q * q; } }
		else { const a = kept[0], b = low[0], e = kept[1], f = low[1]; for (let i = 0; i < size; i++) { const q = a[i] - b[i], r = e[i] - f[i]; power[i] = q * q + r * r; } }
		soften(power, t, power, w, h, d, see);
		planes.forEach((p, c) => { const a = kept[c], b = low[c]; for (let i = 0; i < size; i++) { const e = power[i] * power[i]; p[i] += (a[i] - b[i]) * (e / (e + limit + 1e-20)); a[i] = b[i]; } });
	}
	planes.forEach((p, c) => { const a = kept[c]; for (let i = 0; i < size; i++) p[i] += a[i]; });
}
/** The share each neighbour has in the average the sharpness compares with. */
function weights(k: number): Float64Array {
	const s = WIDTH * k, r = Math.max(1, Math.ceil(2.5 * s)), v = Float64Array.from({ length: r + 1 }, (_, i) => Math.exp(-i * i / (2 * s * s))), all = v.reduce((a, q, i) => a + (i ? 2 * q : q), 0);
	return v.map((q) => q / all);
}
function spread(a: Float32Array, t: Float32Array, out: Float32Array, w: number, h: number, g: Float64Array, see: Uint8Array | null) {
	const r = g.length - 1;
	for (let y = 0, o = 0; y < h; y++, o += w) for (let x = 0; x < w; x++) {
		const i = o + x; let s = g[0] * a[i];
		for (let d = 1; d <= r; d++) { let p = x >= d ? i - d : o, q = x + d < w ? i + d : o + w - 1; if (see) { if (!see[p]) p = i; if (!see[q]) q = i; } s += g[d] * (a[p] + a[q]); }
		t[i] = s;
	}
	for (let y = 0; y < h; y++) {
		const o = y * w; for (let x = 0; x < w; x++) out[o + x] = g[0] * t[o + x];
		for (let d = 1; d <= r; d++) {
			const up = (y >= d ? y - d : 0) * w, down = (y + d < h ? y + d : h - 1) * w, q = g[d];
			if (see) for (let x = 0; x < w; x++) out[o + x] += q * (t[see[up + x] ? up + x : o + x] + t[see[down + x] ? down + x : o + x]);
			else for (let x = 0; x < w; x++) out[o + x] += q * (t[up + x] + t[down + x]);
		}
	}
}
/** Extra rows and columns a strip needs on each side, in its own pixels. With them a strip is the same as the whole photo, byte for byte. At the edge of the picture there are none to add. */
export function margin(look: Look, k: number): number {
	const reach = (list: number[]) => { const n = levels(list, k); return n ? 2 ** n - 1 + 2 ** (n - 1) : 0; };
	return (look.noise ? Math.max(reach(LIGHT_NOISE), reach(COLOUR_NOISE)) : 0) + (look.sharpness ? weights(k).length : 0);
}

// ---------- 11. grain ----------
/** One fixed square of grain that repeats, and smaller and smaller copies of it, each averaged from the one before. A reduced picture reads a smaller copy, so its grain is that of the file made small. */
const TILE = 1024; let made: Float32Array[] | null = null;
function grains(): Float32Array[] {
	if (made) return made;
	let s = 20261229; const dice = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	const size = TILE * TILE, raw = Float32Array.from({ length: size }, () => dice() + dice() + dice() - 1.5), t = new Float32Array(size), one = new Float32Array(size), g = [0.399, 0.242, 0.054], wrap = TILE - 1;
	for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) { const o = y * TILE; t[o + x] = g[0] * raw[o + x] + g[1] * (raw[o + ((x - 1) & wrap)] + raw[o + ((x + 1) & wrap)]) + g[2] * (raw[o + ((x - 2) & wrap)] + raw[o + ((x + 2) & wrap)]); }
	for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) { const at = (d: number) => t[((y + d) & wrap) * TILE + x]; one[y * TILE + x] = g[0] * at(0) + g[1] * (at(-1) + at(1)) + g[2] * (at(-2) + at(2)); }
	let sum = 0, sq = 0; for (const v of one) { sum += v; sq += v * v; } const mean = sum / size, dev = Math.sqrt(sq / size - mean * mean); for (let i = 0; i < size; i++) one[i] = (one[i] - mean) / dev;
	const all = [one];
	for (let n = TILE / 2; n >= 1; n /= 2) { const a = all[all.length - 1], b = new Float32Array(n * n), m = n * 2; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b[y * n + x] = (a[2 * y * m + 2 * x] + a[2 * y * m + 2 * x + 1] + a[(2 * y + 1) * m + 2 * x] + a[(2 * y + 1) * m + 2 * x + 1]) / 4; all.push(b); }
	return (made = all);
}
/** Reads one of these squares, `n` points wide, between its points. */
function readGrain(a: Float32Array, n: number, u: number, v: number) {
	const x = u - 0.5, y = v - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, m = n - 1, i0 = x0 & m, i1 = (x0 + 1) & m, p = (y0 & m) * n, q = ((y0 + 1) & m) * n;
	const top = a[p + i0] + (a[p + i1] - a[p + i0]) * fx, low = a[q + i0] + (a[q + i1] - a[q + i0]) * fx; return top + (low - top) * fy;
}

// ---------- places ----------
/** From column and row to numbers that grow evenly: value = c[0] + column * c[1] + row * c[2], worked out for each pixel from its own place in the picture. */
type Even = [at: number, across: number, down: number];
const joined = (p: Even, q: Even, a: number, b: number, c: number): Even => [a * p[0] + b * q[0] + c, a * p[1] + b * q[1], a * p[2] + b * q[2]];
/** A place in the photo turned by `deg`, from its place in the photo, both counted from the middle of the photo. */
const turnBy = (X: Even, Y: Even, deg: number): [Even, Even] => { if (!deg) return [X, Y]; const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [joined(X, Y, c, s, 0), joined(X, Y, -s, c, 0)]; };
function placesOf(p: Place) {
	// from the middle of the photo, in pixels of the original, in the turned photo if these pixels are turned
	const X: Even = [p.x + 0.5 / p.k - p.w / 2, 1 / p.k, 0], Y: Even = [p.y + 0.5 / p.k - p.h / 2, 0, 1 / p.k], turned = p.turned || 0, [ox, oy] = turnBy(X, Y, -turned);
	const kept = p.kept ?? { turn: 0, rect: [0, 0, 1, 1] as const }, [fx, fy] = turnBy(X, Y, kept.turn - turned), f = kept.turn ? turnedFrame(p.w, p.h, kept.turn) : { x0: 0, y0: 0, w: p.w, h: p.h }, [x0, y0, x1, y1] = kept.rect;
	const half = (e: Even, size: number, at: number, side: number, lo: number, hi: number) => { const mid = at + side * (lo + hi) / 2 - size / 2, r = side * (hi - lo) / 2; return joined(e, e, 1 / r, 0, -mid / r); };
	return { x: joined(ox, ox, 1, 0, p.w / 2), y: joined(oy, oy, 1, 0, p.h / 2), across: half(fx, p.w, f.x0, f.w, x0, x1), down: half(fy, p.h, f.y0, f.h, y0, y1) };
}

/** Memory that is used again for the next picture of the same size or a smaller one, so a moving slider does not ask for new memory each time. */
const rooms: Float32Array[] = [], KEEP = 3_000_000;
const room = (i: number, size: number) => { if (rooms[i]?.length >= size) return rooms[i]; const a = new Float32Array(size); if (size <= KEEP) rooms[i] = a; return a; };

/** Changes the pixels in place. Pixels that are fully clear keep their bytes, and the opacity never changes.
 *  `around` comes from surroundings(); without it the definition is left out. `inside` is the part of these pixels that `paler` is counted in, for strips with a margin. */
export function adjust(px: Pixels4, look: Look, place: Place, around: Around | null, inside: readonly [x0: number, y0: number, x1: number, y1: number] = [0, 0, px.w, px.h]): { paler: number } {
	const { w, h, d } = px, size = w * h, all = inside[0] <= 0 && inside[1] <= 0 && inside[2] >= w && inside[3] >= h;
	if (all && NEW.every((k) => !look[k])) return { paler: apply(plan(look), d, d) };
	const p = plan(look), [m0, m1, m2, m3, m4, m5, m6, m7, m8] = p.m, { scale } = p, light = p.gain || look.brightness ? lightTable(look, scale) : null, lift = light?.lift ?? 0, gain = light?.gain;
	const at = placesOf(place), [c0, r0] = place.from ?? [0, 0], k = Math.min(1, place.k), L = LINEAR;
	let see: Uint8Array | null = null; for (let i = 3; i < d.length; i += 4) if (!d[i]) { see = new Uint8Array(size); break; }
	if (see) for (let i = 0; i < size; i++) see[i] = d[4 * i + 3] ? 1 : 0;
	const R0 = room(0, size), G0 = room(1, size), B0 = room(2, size);

	// 1. noise reduction, on the scale of the file, where noise is about as strong in dark parts as in light ones. Brightness and colour are treated apart
	const noise = look.noise > 0;
	if (noise) {
		const y = room(3, size), r = room(4, size), b = room(5, size), q = look.noise / 100, amount = q ** 0.9;
		for (let i = 0, j = 0; i < size; i++, j += 4) { const v = (KR * d[j] + KG * d[j + 1] + KB * d[j + 2]) / 255; y[i] = v; r[i] = d[j] / 255 - v; b[i] = d[j + 2] / 255 - v; }
		calm([y], w, h, LIGHT_NOISE, amount, k, see); calm([r, b], w, h, COLOUR_NOISE, amount, k, see);
		for (let i = 0; i < size; i++) { R0[i] = dec(y[i] + r[i]); G0[i] = dec(y[i] - (KR * r[i] + KB * b[i]) / KG); B0[i] = dec(y[i] + b[i]); }
	}

	// 2. to 8. each pixel by itself
	const define = around && look.definition ? look.definition / 100 : 0, force = define * (define > 0 ? DEFINE : SOFTEN), vib = look.vibrance / 100, sat = p.sat, ax = at.x, ay = at.y;
	const bands = bandTable(look), zones = zoneTable(look, enc), lab = new Float64Array(3);
	const brighter = look.vignette > 0, lost = brighter ? new Uint8Array(size) : null; let paler = 0;
	for (let y = 0, i = 0, j = 0; y < h; y++) {
		const counted = y >= inside[1] && y < inside[3], row = y + r0;
		for (let x = 0; x < w; x++, i++, j += 4) {
			if (see && !see[i]) { R0[i] = G0[i] = B0[i] = 0; continue; }
			let r: number, g: number, b: number; if (noise) { r = R0[i]; g = G0[i]; b = B0[i]; } else { r = L[d[j]]; g = L[d[j + 1]]; b = L[d[j + 2]]; }
			let R = m0 * r + m1 * g + m2 * b, G = m3 * r + m4 * g + m5 * b, B = m6 * r + m7 * g + m8 * b, Y = KR * R + KG * G + KB * B;
			if (gain) { const s = Math.sqrt(Y > 0 ? Y : 0) * scale, n = s | 0, q = gain[n] + (gain[n + 1] - gain[n]) * (s - n); R = lift + R * q; G = lift + G * q; B = lift + B * q; Y = lift + Y * q; }
			if (force && Y > 0 && Y < 1) {
				const col = x + c0; let u = (ax[0] + col * ax[1] + row * ax[2]) / place.w * around!.w - 0.5, v = (ay[0] + col * ay[1] + row * ay[2]) / place.h * around!.h - 0.5;
				const aw = around!.w, ah = around!.h; u = u < 0 ? 0 : u > aw - 1 ? aw - 1 : u; v = v < 0 ? 0 : v > ah - 1 ? ah - 1 : v;
				const u0 = u | 0, v0 = v | 0, u1 = u0 + 1 < aw ? 1 : 0, o = v0 * aw + u0, q = o + (v0 + 1 < ah ? aw : 0), fu = u - u0, fv = v - v0, w0 = (1 - fu) * (1 - fv), w1 = fu * (1 - fv), w2 = (1 - fu) * fv, w3 = fu * fv, A = around!.a, C = around!.b, S = around!.v;
				const V = enc(Y); let own = V; if (force > 0) { own = S[o] * w0 + S[o + u1] * w1 + S[q] * w2 + S[q + u1] * w3; const t = V - own; own += t * t * t / (t * t + FINE * FINE); }
				const away = own - (A[o] * w0 + A[o + u1] * w1 + A[q] * w2 + A[q + u1] * w3) * own - (C[o] * w0 + C[o + u1] * w1 + C[q] * w2 + C[q + u1] * w3);
				// strongest in the middle tones, and a large difference grows less than a small one
				const s = dec(V + force * 4 * V * (1 - V) * away / (1 + 4 * (away < 0 ? -away : away))) / Y; R *= s; G *= s; B *= s; Y *= s;
			}
			if (bands && Y > 0) {
				toOklab(R, G, B, lab); const a = lab[1], b = lab[2], C = Math.sqrt(a * a + b * b);
				if (C > 1e-5) {
					let h = Math.atan2(b, a) * 57.29577951308232; if (h < 0) h += 360; const n = h | 0, t = h - n, o = 4 * n, c = bands[o] + (bands[o + 4] - bands[o]) * t, s = bands[o + 1] + (bands[o + 5] - bands[o + 1]) * t, q = bands[o + 2] + (bands[o + 6] - bands[o + 2]) * t, up = bands[o + 3] + (bands[o + 7] - bands[o + 3]) * t;
					lab[1] = (a * c - b * s) * q; lab[2] = (a * s + b * c) * q; fromOklab(lab); const now = KR * lab[0] + KG * lab[1] + KB * lab[2];
					if (up) Y *= 2 ** (up * C * C / (C * C + PALE * PALE)); if (now > 0) { const f = Y / now; R = lab[0] * f; G = lab[1] * f; B = lab[2] * f; }
				}
			}
			if (vib) {
				// how strong the colour is, 0 grey to 1 pure, on about the scale of the file; and how close it is to the orange of skin
				const hi = R > G ? (R > B ? R : B) : G > B ? G : B, lo = R < G ? (R < B ? R : B) : G < B ? G : B, pale = Math.sqrt(((lo > 0 ? lo : 0) + 0.002) / ((hi > 0 ? hi : 0) + 0.002));
				let skin = 0; if (R >= G && G >= B && R > B) { const q = ((G - B) / (R - B) - 0.28) / 0.28; if (q > -1 && q < 1) skin = (1 - q * q) ** 2; }
				const s = vib > 0 ? 1 + VIVID * vib * pale * Math.sqrt(pale) * (1 - 0.6 * skin) : 1 + MUTED * vib * (0.35 + 0.65 * pale) * (1 - 0.35 * skin);
				// on the square root of light, which is close to how the eye sees steps, so a blue green does not turn green; then the brightness is put back
				const r = R < 0 ? -Math.sqrt(-R) : Math.sqrt(R), g = G < 0 ? -Math.sqrt(-G) : Math.sqrt(G), b = B < 0 ? -Math.sqrt(-B) : Math.sqrt(B), v = KR * r + KG * g + KB * b, low = r < g ? (r < b ? r : b) : g < b ? g : b;
				const most = low > 0 ? v / (v - low + 1e-9) : 1, t = s > most ? (most > 1 ? most : 1) : s, r1 = v + (r - v) * t, g1 = v + (g - v) * t, b1 = v + (b - v) * t;
				R = r1 < 0 ? -r1 * r1 : r1 * r1; G = g1 < 0 ? -g1 * g1 : g1 * g1; B = b1 < 0 ? -b1 * b1 : b1 * b1;
				const now = KR * R + KG * G + KB * B; if (now > 0 && Y > 0) { const q = Y / now; R *= q; G *= q; B *= q; }
			}
			if (sat !== 1) { R = Y + (R - Y) * sat; G = Y + (G - Y) * sat; B = Y + (B - Y) * sat; }
			if (zones && Y > 0 && Y < 1) {
				const s = Math.sqrt(Y) * ZN, n = s | 0, t = s - n, o = 3 * n, r = R * (zones[o] + (zones[o + 3] - zones[o]) * t), g = G * (zones[o + 1] + (zones[o + 4] - zones[o + 1]) * t), b = B * (zones[o + 2] + (zones[o + 5] - zones[o + 2]) * t), f = Y / (KR * r + KG * g + KB * b);
				if (f > 0) { R = r * f; G = g * f; B = b * f; }
			}
			// 8. the same rule as in develop.ts
			const hi = R > G ? (R > B ? R : B) : G > B ? G : B, lo = R < G ? (R < B ? R : B) : G < B ? G : B; let gone = false;
			if (Y >= 1) { gone = hi - lo > 0.05 * hi; R = G = B = 1; }
			else if (Y <= 0) R = G = B = 0;
			else if (hi > 1 || lo < 0) {
				let t = 1; if (hi > 1) t = (1 - Y) / (hi - Y); if (lo < 0 && Y / (Y - lo) < t) t = Y / (Y - lo);
				R = Y + (R - Y) * t; G = Y + (G - Y) * t; B = Y + (B - Y) * t; gone = t < 0.98;
			}
			if (gone && counted && x >= inside[0] && x < inside[2] && !isWhite(d[j], d[j + 1], d[j + 2])) { paler++; if (lost) lost[i] = 1; }
			R0[i] = enc(R); G0[i] = enc(G); B0[i] = enc(B);
		}
	}

	// 9. sharpness: the same step on all three colours, so no edge takes on a colour. Where the surroundings are nearly even it stays small
	if (look.sharpness > 0) {
		const v = room(3, size), t = room(4, size), even = room(5, size), power = room(6, size), n = look.sharpness / 100, q = SHARP * n * (0.4 + 0.6 * n), flat = FLAT * FLAT;
		for (let i = 0; i < size; i++) v[i] = KR * R0[i] + KG * G0[i] + KB * B0[i];
		spread(v, t, even, w, h, weights(k), see);
		for (let i = 0; i < size; i++) { const a = v[i] - even[i]; even[i] = a; power[i] = a * a; }
		soften(power, t, power, w, h, 1, see);
		for (let i = 0; i < size; i++) {
			let a = even[i] * q * power[i] / (power[i] + flat); a = a > 0 ? a / (1 + 4 * a) : a / (1 - 2.5 * a);      // a bright line along an edge is seen sooner than a dark one
			R0[i] += a; G0[i] += a; B0[i] += a;
		}
	}

	// 10. to 12.
	const stops = look.vignette / 100 * (brighter ? LIGHTER : DARKER), e = at.across, f = at.down, rough = GRAIN * (look.grain / 100);
	const long = Math.max(place.w, place.h), fine = 2 * GRAINS / long, wide = fine / place.k, level = Math.max(0, Math.min(10, Math.round(Math.log2(wide)) - 1)), film = rough ? grains()[level] : null, side = TILE >> level, unit = fine / (1 << level);
	const tap = wide > 1.2 ? wide / (1 << level) / 4 : 0;       // a pixel that covers more than one point of the grain is the average of four places in it
	for (let y = 0, i = 0, j = 0; y < h; y++) {
		const row = y + r0, counted = y >= inside[1] && y < inside[3];
		for (let x = 0; x < w; x++, i++, j += 4) {
			if (see && !see[i]) continue;
			let R = R0[i], G = G0[i], B = B0[i]; const col = x + c0;
			if (stops) {
				const u = e[0] + col * e[1] + row * e[2], v = f[0] + col * f[1] + row * f[2], far = ((u * u + v * v) / 2 - 0.08) / 0.92;      // 0 in the middle part, 1 in the corners of what is kept
				if (far > 0) {
					const q = 2 ** (stops * far * Math.sqrt(far > 1 ? 1 : far)); R = dec(R) * q; G = dec(G) * q; B = dec(B) * q;
					if (brighter) {
						const Y = KR * R + KG * G + KB * B, hi = R > G ? (R > B ? R : B) : G > B ? G : B, lo = R < G ? (R < B ? R : B) : G < B ? G : B; let gone = false;
						if (Y >= 1) { gone = hi - lo > 0.05 * hi; R = G = B = 1; } else if (hi > 1) { const t = (1 - Y) / (hi - Y); R = Y + (R - Y) * t; G = Y + (G - Y) * t; B = Y + (B - Y) * t; gone = t < 0.98; }
						if (gone && counted && !lost![i] && x >= inside[0] && x < inside[2] && !isWhite(d[j], d[j + 1], d[j + 2])) paler++;
					}
					R = enc(R); G = enc(G); B = enc(B);
				}
			}
			if (film) {
				let V = KR * R + KG * G + KB * B; V = V < 0 ? 0 : V > 1 ? 1 : V;
				const u = (ax[0] + col * ax[1] + row * ax[2]) * unit, v = (ay[0] + col * ay[1] + row * ay[2]) * unit;
				const grain = tap ? (readGrain(film, side, u - tap, v - tap) + readGrain(film, side, u + tap, v - tap) + readGrain(film, side, u - tap, v + tap) + readGrain(film, side, u + tap, v + tap)) / 4 : readGrain(film, side, u, v);
				const q = rough * 4 * V * (1 - V) * grain; R += q; G += q; B += q;
			}
			d[j] = R <= 0 ? 0 : R >= 1 ? 255 : 255 * R + 0.5 | 0; d[j + 1] = G <= 0 ? 0 : G >= 1 ? 255 : 255 * G + 0.5 | 0; d[j + 2] = B <= 0 ? 0 : B >= 1 ? 255 : 255 * B + 0.5 | 0;
		}
	}
	return { paler };
}
