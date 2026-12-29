/**
 * Reading the colour of the light in a finished photo, and showing what other white balances would do.
 * No dependencies and no download. The colour changes are worked out by the shared colour core of the editor (shared/), so a preview and the editor give the same pixels.
 * Nothing runs by itself: every function works only when it is called. The page uses page.ts. Works on the same { w, h, d } picture (8-bit sRGB, 3 numbers a pixel) that core.ts uses.
 *
 * Words used here:
 *   Light   the colour of the light as three linear sRGB numbers. [1,1,1] means that a grey thing comes out grey.
 *   lean    ln(r/g) and ln(b/g) of a colour. [0,0] is grey. A cast adds the same amount to the lean of every pixel, which makes casts easy to compare.
 *   mired   1,000,000 / kelvin. Equal steps in mired look like roughly equal steps in colour, equal steps in kelvin do not.
 * Nothing here ranks the readings or picks one. The order of METHODS is fixed and carries no meaning.
 * The README, the tests and the measured numbers this file speaks of are in ~/src/photo-analyser/modules/whitebalance, where it comes from.
 */
import { balanceFor, decode, encode, LINEAR } from './shared/colour.ts';
import { isBlack, isWhite } from './shared/limits.ts';
import { balanceMatrix, balancePixels, settingsOf, type BalanceSettings } from './shared/balance.ts';

export interface Rgb { w: number; h: number; d: Uint8Array | Uint8ClampedArray }
export type Light = [number, number, number];
export type Lean = [number, number];
export type Method = 'average' | 'brighterAverage' | 'lightest' | 'edges' | 'fineEdges' | 'extremes' | 'greyEvidence' | 'leastColourful';
export const METHODS: Method[] = ['average', 'brighterAverage', 'lightest', 'edges', 'fineEdges', 'extremes', 'greyEvidence', 'leastColourful'];

// ---------- numbers and colour ----------
const LIN = LINEAR;
export const toLinear = (v: number) => LIN[Math.max(0, Math.min(255, Math.round(v)))];
export const toByte = (v: number) => Math.round(255 * encode(Math.max(0, Math.min(1, v))));
export const quantile = (list: ArrayLike<number>, q: number) => { const s = Float64Array.from(list).sort(); if (!s.length) return NaN; const i = q * (s.length - 1), a = Math.floor(i); return s[a] + (s[Math.min(a + 1, s.length - 1)] - s[a]) * (i - a); };
const unit = (v: number[]): Light => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };
export const leanOf = (l: ArrayLike<number>): Lean => [Math.log(l[0] / l[1]), Math.log(l[2] / l[1])];
export const lightOfLean = (q: Lean): Light => unit([Math.exp(q[0]), 1, Math.exp(q[1])]);
/** The usual measure of error for this task: the angle between two light colours, in degrees. */
export const angle = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(a[0], a[1], a[2]) * Math.hypot(b[0], b[1], b[2])))) * 180 / Math.PI;

// ---------- colour temperature ----------
/** Blackbody curve in CIE 1960 (u, v), Krystek 1985, stated for 1000 to 15000 K. */
const locus = (T: number): [number, number] => [
	(0.860117757 + 1.54118254e-4 * T + 1.28641212e-7 * T * T) / (1 + 8.42420235e-4 * T + 7.08145163e-7 * T * T),
	(0.317398726 + 4.22806245e-5 * T + 4.20481691e-8 * T * T) / (1 - 2.89741816e-5 * T + 1.61456053e-7 * T * T)];
const uvOfLight = ([r, g, b]: ArrayLike<number> & Iterable<number>): [number, number] => {
	const X = 0.4123908 * r + 0.3575843 * g + 0.1804808 * b, Y = 0.212639 * r + 0.7151687 * g + 0.0721923 * b, Z = 0.0193308 * r + 0.1191948 * g + 0.9505322 * b, s = X + 15 * Y + 3 * Z;
	return [4 * X / s, 6 * Y / s];
};
export const uvOfXy = (x: number, y: number): [number, number] => { const s = -2 * x + 12 * y + 3; return [4 * x / s, 6 * y / s]; };
/** Nearest point on the curve, and the signed distance to it (Duv): above the curve is greener, below is pinker. */
export function kelvinOfUv([u, v]: [number, number]): { kelvin: number; duv: number } {
	const d2 = (m: number) => { const p = locus(1e6 / m); return (p[0] - u) ** 2 + (p[1] - v) ** 2; };
	let best = 67; for (let m = 67; m <= 1000; m += 5) if (d2(m) < d2(best)) best = m;
	let a = Math.max(66.7, best - 5), b = Math.min(1000, best + 5); const k = (Math.sqrt(5) - 1) / 2;
	for (let i = 0; i < 40; i++) { const c = b - k * (b - a), e = a + k * (b - a); if (d2(c) < d2(e)) b = e; else a = c; }
	const m = (a + b) / 2, p = locus(1e6 / m); return { kelvin: 1e6 / m, duv: Math.sign(v - p[1]) * Math.sqrt(d2(m)) };
}
/** The colour, in linear sRGB, of a light of this temperature and this distance from the curve. */
export function lightOfKelvin(kelvin: number, duv = 0): Light {
	const p = locus(kelvin), q = locus(kelvin * 1.001), dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy), s = -dx > 0 ? 1 : -1; // normal that points up, towards green
	const u = p[0] + duv * s * dy / n, v = p[1] - duv * s * dx / n, D = 2 * u - 8 * v + 4, x = 3 * u / D, y = 2 * v / D, X = x / y, Z = (1 - x - y) / y;
	return unit([3.2409699 * X - 1.5373832 - 0.4986108 * Z, -0.9692436 * X + 1.8759675 + 0.0415551 * Z, 0.0556301 * X - 0.203977 + 1.0569715 * Z].map((c) => Math.max(c, 1e-4)));
}
const WHITE = kelvinOfUv(uvOfLight([1, 1, 1])); // 6504 K, Duv +0.003: the white of sRGB
export interface Tone { kelvin: number; warmer: number; greener: number }
/** `warmer` is in mired from the white of sRGB, plus is warmer. `greener` is in thousandths of Duv from it, plus is greener, minus is pinker (magenta).
 *  In a finished photo this is what is LEFT of the light after the camera's own balance. The light on the scene had another temperature. */
export function toneOfLight(l: Light): Tone { const k = kelvinOfUv(uvOfLight(l)); return { kelvin: k.kelvin, warmer: 1e6 / k.kelvin - 1e6 / WHITE.kelvin, greener: (k.duv - WHITE.duv) * 1000 }; }

// ---------- the two sliders of the editor ----------
export interface Sliders { temperature: number; tint: number; reached: boolean }
const tenth = (v: number) => Math.round(v * 10) / 10 || 0;
/** Where Temperature and Tint of the editor have to stand so that this light becomes grey. `strength` 1 takes the whole lean out, 0.5 stops halfway on both sliders, 0 is the photo as shot. `reached` is false when a slider ended first. */
export function slidersFor(l: Light, strength = 1): Sliders { const b = balanceFor([l[0], l[1], l[2]]); return { temperature: tenth(b.temperature * strength), tint: tenth(b.tint * strength), reached: b.reached }; }
/** The light that lies `warmer` and `greener` away from the white of sRGB, the way back from toneOfLight. */
export const lightOfTone = (warmer: number, greener: number): Light => lightOfKelvin(1e6 / Math.max(66.7, Math.min(500, 1e6 / WHITE.kelvin + warmer)), WHITE.duv + greener / 1000);

// ---------- the photo prepared once for all readings ----------
export interface Ready { w: number; h: number; r: Float32Array; g: Float32Array; b: Float32Array; ok: Uint8Array; colourless: boolean; edge?: Float32Array[]; fine?: Float32Array[]; grey?: Float32Array }
/** Pixels with a channel at the top or almost black say nothing true about the light, so they are left out (`ok` = 0). */
export function ready(p: Rgb): Ready {
	const n = p.w * p.h, r = new Float32Array(n), g = new Float32Array(n), b = new Float32Array(n), ok = new Uint8Array(n); let colour = 0;
	for (let i = 0, j = 0; i < n; i++, j += 3) {
		const R = p.d[j], G = p.d[j + 1], B = p.d[j + 2], hi = Math.max(R, G, B), lo = Math.min(R, G, B);
		r[i] = LIN[R]; g[i] = LIN[G]; b[i] = LIN[B]; ok[i] = hi < 250 && lo > 5 ? 1 : 0; if (hi - lo > 3) colour++;
	}
	return { w: p.w, h: p.h, r, g, b, ok, colourless: colour < 0.005 * n };
}
function gauss(src: Float32Array, w: number, h: number, s: number) {
	const R = Math.ceil(3 * s), k = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * s * s))), t = k.reduce((a, c) => a + c), mid = new Float32Array(src.length), out = new Float32Array(src.length);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let q = -R; q <= R; q++) v += k[q + R] * src[y * w + Math.max(0, Math.min(w - 1, x + q))]; mid[y * w + x] = v / t; }
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let q = -R; q <= R; q++) v += k[q + R] * mid[Math.max(0, Math.min(h - 1, y + q)) * w + x]; out[y * w + x] = v / t; }
	return out;
}
function steps(src: Float32Array, w: number, h: number, second: boolean) {
	const s = gauss(src, w, h, 1.5), out = new Float32Array(src.length);
	for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
		const i = y * w + x;
		out[i] = second ? Math.hypot(s[i + 1] - 2 * s[i] + s[i - 1], s[i + w] - 2 * s[i] + s[i - w], Math.SQRT2 / 4 * (s[i + w + 1] - s[i + w - 1] - s[i - w + 1] + s[i - w - 1])) : Math.hypot(s[i + 1] - s[i - 1], s[i + w] - s[i - w]) / 2;
	}
	return out;
}
const edgesOf = (R: Ready) => R.edge ??= [R.r, R.g, R.b].map((c) => steps(c, R.w, R.h, false));
const fineOf = (R: Ready) => R.fine ??= [R.r, R.g, R.b].map((c) => steps(c, R.w, R.h, true));
/** Shadow and shading on a grey thing change the three channels by the same ratio. Score: how unequal those ratios are, over how much they change. Small means grey. */
function greyOf(R: Ready) {
	if (R.grey) return R.grey;
	const L = [R.r, R.g, R.b].map((c) => steps(Float32Array.from(c, (v) => Math.log(v + 0.002)), R.w, R.h, false)), n = R.r.length, out = new Float32Array(n);
	for (let i = 0; i < n; i++) { const a = L[0][i], b = L[1][i], c = L[2][i], m = (a + b + c) / 3; out[i] = m < 0.01 ? 9 : Math.sqrt(((a - m) ** 2 + (b - m) ** 2 + (c - m) ** 2) / 3) / m; }
	return R.grey = out;
}

// ---------- the readings ----------
const power = (R: Ready, c: Float32Array[], p: number, use: Uint8Array): Light | null => {
	const s = [0, 0, 0], top = [0, 0, 0]; let n = 0;
	for (let i = 0; i < use.length; i++) if (use[i]) { n++; for (let k = 0; k < 3; k++) if (c[k][i] > top[k]) top[k] = c[k][i]; }
	if (n < 30 || !(top[0] > 0 && top[1] > 0 && top[2] > 0)) return null;
	for (let i = 0; i < use.length; i++) if (use[i]) for (let k = 0; k < 3; k++) s[k] += (c[k][i] / top[k]) ** p;
	return unit(s.map((v, k) => top[k] * (v / n) ** (1 / p)));
};
const mean = (R: Ready, ids: number[]): Light | null => { let r = 0, g = 0, b = 0; for (const i of ids) { r += R.r[i]; g += R.g[i]; b += R.b[i]; } return ids.length >= 10 && r > 0 && g > 0 && b > 0 ? unit([r, g, b]) : null; };
const DO: Record<Method, (R: Ready, use: Uint8Array) => Light | null> = {
	average: (R, u) => power(R, [R.r, R.g, R.b], 1, u),
	brighterAverage: (R, u) => power(R, [R.r, R.g, R.b], 6, u),
	lightest: (R, u) => { const top = [R.r, R.g, R.b].map((c) => { const v: number[] = []; for (let i = 0; i < u.length; i++) if (u[i]) v.push(c[i]); return v.length < 30 ? 0 : quantile(v, 0.995); }); return top.every((v) => v > 0) ? unit(top) : null; },
	edges: (R, u) => power(R, edgesOf(R), 6, u),
	fineEdges: (R, u) => power(R, fineOf(R), 6, u),
	extremes: (R, u) => { // the lightest and darkest 3.5% along the average colour, then the main direction through them
		const m = DO.average(R, u); if (!m) return null; const ids: number[] = []; for (let i = 0; i < u.length; i++) if (u[i]) ids.push(i);
		const at = Float32Array.from(ids, (i) => R.r[i] * m[0] + R.g[i] * m[1] + R.b[i] * m[2]), lo = quantile(at, 0.035), hi = quantile(at, 0.965), M = [0, 0, 0, 0, 0, 0];
		ids.forEach((i, k) => { if (at[k] > lo && at[k] < hi) return; const r = R.r[i], g = R.g[i], b = R.b[i]; M[0] += r * r; M[1] += r * g; M[2] += r * b; M[3] += g * g; M[4] += g * b; M[5] += b * b; });
		let v: Light = m; for (let i = 0; i < 40; i++) v = unit([M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[1] * v[0] + M[3] * v[1] + M[4] * v[2], M[2] * v[0] + M[4] * v[1] + M[5] * v[2]]);
		return v;
	},
	greyEvidence: (R, u) => { const s = greyOf(R), v: number[] = []; for (let i = 0; i < u.length; i++) if (u[i] && s[i] < 9) v.push(s[i]); if (v.length < 200) return null; const t = quantile(v, 0.01), ids: number[] = []; for (let i = 0; i < u.length; i++) if (u[i] && s[i] <= t) ids.push(i); return mean(R, ids); },
	leastColourful: (R, u) => { // the idea core.ts uses now (the 35% of pixels nearest to grey), rebuilt in linear light; core.ts does it in Lab, mid tones only
		const c: number[] = [], id: number[] = []; for (let i = 0; i < u.length; i++) if (u[i]) { const s = R.r[i] + R.g[i] + R.b[i], q = Math.hypot(R.r[i] / s - 1 / 3, R.b[i] / s - 1 / 3); if (s > 0.09) { c.push(q); id.push(i); } }
		if (c.length < 30) return null; const t = quantile(c, 0.35); return mean(R, id.filter((_, k) => c[k] <= t));
	},
};
export const readOne = (R: Ready, m: Method, use: Uint8Array = R.ok) => R.colourless ? null : DO[m](R, use);

// ---------- the light, with how sure the reading is ----------
export interface Range { mid: number; lo: number; hi: number }
/** `warmer` and `greener` as in Tone. `temperature` and `tint` say the same on the sliders of the editor. */
export interface LightReading { light: Light; warmer: Range; greener: Range; temperature: Range; tint: Range; each: { method: Method; light: Light; tone: Tone }[]; agree: number }
/** Widening of the raw spread. Set by `node test-scenes.ts tune`: the smallest number with one decimal that lets 8 in 10 ranges of the 150 tuning scenes hold the true answer.
 *  `node test-scenes.ts prove` tries it on 150 other scenes. A photo of one colour can fall outside more often, see README. */
export const WIDEN = { warmer: 1.9, greener: 1.6 };
const USED: Method[] = METHODS.filter((m) => m !== 'leastColourful'); // it follows whatever is nearest to grey, so it always reads too little; see README
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/** Seven readings, each repeated on random halves of the photo. The middle is their median. The range shows how far they disagree. */
export function readLight(R: Ready, halves = 6): LightReading | null {
	if (R.colourless) return null;
	const each = METHODS.flatMap((method) => { const light = readOne(R, method); return light ? [{ method, light, tone: toneOfLight(light) }] : []; });
	const base = each.filter((e) => USED.includes(e.method)); if (base.length < 3) return null;
	const pts = base.map((e) => e.light), rand = rng(7), cols = 8, rows = 6;
	for (let k = 0; k < halves; k++) {
		const on = Array.from({ length: cols * rows }, () => rand() < 0.5), use = new Uint8Array(R.ok.length);
		for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) if (R.ok[y * R.w + x] && on[Math.floor(y * rows / R.h) * cols + Math.floor(x * cols / R.w)]) use[y * R.w + x] = 1;
		for (const m of USED) { const l = readOne(R, m, use); if (l) pts.push(l); }
	}
	const lean = base.map((e) => leanOf(e.light)), light = lightOfLean([quantile(lean.map((q) => q[0]), 0.5), quantile(lean.map((q) => q[1]), 0.5)]), mid = toneOfLight(light), tones = pts.map(toneOfLight);
	const range = (key: 'warmer' | 'greener', least: number): Range => { const v = tones.map((t) => t[key]), m = mid[key]; return { mid: m, lo: m - Math.max(least, WIDEN[key] * (m - quantile(v, 0.1))), hi: m + Math.max(least, WIDEN[key] * (quantile(v, 0.9) - m)) }; };
	const warmer = range('warmer', 5), greener = range('greener', 1.5), at = (w: number, g: number) => slidersFor(lightOfTone(w, g)), mid0 = slidersFor(light);
	const temperature = { mid: mid0.temperature, lo: at(warmer.hi, greener.mid).temperature, hi: at(warmer.lo, greener.mid).temperature }, tint = { mid: mid0.tint, lo: at(warmer.mid, greener.lo).tint, hi: at(warmer.mid, greener.hi).tint };
	return { light, warmer, greener, temperature, tint, each, agree: quantile(base.map((e) => angle(e.light, light)), 0.5) };
}

// ---------- press something that should be grey ----------
export type PressNote = 'tooLight' | 'tooDark' | 'uneven' | 'edge';
/** Why a place gives no reading: fully white, fully black, close to black, one or two of the three colours at their limit, a picture too small, a press outside it, a black and white photo. */
export type NoReading = 'white' | 'black' | 'dark' | 'colourAtLimit' | 'tooSmall' | 'outside' | 'blackAndWhite';
/** `error` (degrees) and `off` (steps of the sliders) say how far the light may be from the reading, an ordinary contrast curve included. README, section C, has the measured share of presses inside. */
export interface PressRead { ok: true; light: Light; tone: Tone; error: number; sliders: Sliders; off: { temperature: number; tint: number }; used: number; notes: PressNote[] }
export interface PressEmpty { ok: false; why: NoReading; used: number }
export type Press = PressRead | PressEmpty;
/** A contrast curve in the camera changes the strength of a lean, and the file does not say by how much. So the error grows with the lean that was read, by these shares.
 *  Set by `node test-press.ts tune` (9 in 10 presses inside, rounded up to two decimals) and tried by `node test-press.ts prove` on other photos and other curves. */
export const CURVE_SHARE = { degrees: 0.26, temperature: 0.26, tint: 0.2 };
/** What a press says before the contrast curve is thought of: the reading and the error that comes from grain and 8-bit steps alone. */
export function patch(R: Ready, x: number, y: number, radius = 0.012): PressEmpty | { ok: true; lean: Lean; noise: number; used: number; notes: PressNote[] } {
	if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return { ok: false, why: 'outside', used: 0 };
	const rad = Math.max(2, radius * Math.max(R.w, R.h)), cx = Math.min(R.w - 0.5, x * R.w), cy = Math.min(R.h - 0.5, y * R.h), ids: number[] = []; let all = 0, white = 0, black = 0, limit = 0;
	for (let j = Math.max(0, Math.floor(cy - rad)); j <= Math.min(R.h - 1, cy + rad); j++) for (let i = Math.max(0, Math.floor(cx - rad)); i <= Math.min(R.w - 1, cx + rad); i++) {
		if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 > rad * rad) continue; const k = j * R.w + i, v = [R.r[k], R.g[k], R.b[k]].map(toByte); all++;
		if (R.ok[k]) ids.push(k); else if (isWhite(v[0], v[1], v[2])) white++; else if (isBlack(v[0], v[1], v[2])) black++; else limit++;
	}
	const used = ids.length / Math.max(1, all);
	// with less than half of the place left, the rest is mostly the rim of something else
	if (used < 0.5 && all) { const most = Math.max(white, black, limit); return { ok: false, why: most === white ? 'white' : most === black ? 'black' : 'colourAtLimit', used }; }
	if (R.colourless) return { ok: false, why: 'blackAndWhite', used };
	if (ids.length < 8) return { ok: false, why: 'tooSmall', used };
	if (quantile(ids.map((i) => Math.max(R.r[i], R.g[i], R.b[i])), 0.5) < decode(16 / 255)) return { ok: false, why: 'dark', used };
	const notes: PressNote[] = []; if (white + limit > 0.1 * all) notes.push('tooLight'); if (black > 0.1 * all) notes.push('tooDark');
	const a = ids.map((i) => Math.log(R.r[i] / R.g[i])), b = ids.map((i) => Math.log(R.b[i] / R.g[i])), lean: Lean = [quantile(a, 0.5), quantile(b, 0.5)];
	const spread = (v: number[], m: number) => 1.4826 * quantile(v.map((t) => Math.abs(t - m)), 0.5), sd = Math.hypot(spread(a, lean[0]), spread(b, lean[1]));
	if (sd > 0.12) notes.push('uneven');
	const G = ids.map((i) => R.g[i]); if (quantile(G, 0.95) > 3 * quantile(G, 0.05)) notes.push('edge');
	// neighbouring pixels are not independent, so the patch counts as a ninth of its pixels; 8-bit steps set the least error
	const g = quantile(ids.map((i) => Math.min(R.r[i], R.g[i], R.b[i])), 0.5), step = (toLinear(toByte(g) + 1) - toLinear(toByte(g))) / g / Math.sqrt(12);
	return { ok: true, lean, noise: 2 * Math.hypot(1.2533 * sd / Math.sqrt(Math.max(1, ids.length / 9)), step), used, notes };
}
/** x and y are shares of the photo. The stated error covers grain, 8-bit steps and an ordinary contrast curve. It cannot know if the thing is truly grey. */
export function pressGrey(R: Ready, x: number, y: number, radius = 0.012): Press {
	const p = patch(R, x, y, radius); if (!p.ok) return p;
	const light = lightOfLean(p.lean), sliders = slidersFor(light), n = noiseOf(p.lean, p.noise), size = Math.hypot(sliders.temperature, sliders.tint);
	return { ok: true, light, tone: toneOfLight(light), sliders, used: p.used, notes: p.notes, error: Math.hypot(n.degrees, CURVE_SHARE.degrees * angle(light, [1, 1, 1])),
		off: { temperature: Math.ceil(Math.hypot(n.temperature, CURVE_SHARE.temperature * size)), tint: Math.ceil(Math.hypot(n.tint, CURVE_SHARE.tint * size)) } };
}
/** The same error of a lean in degrees and in steps of the two sliders. */
export function noiseOf(q: Lean, e: number) {
	const d = e / Math.SQRT2, l = lightOfLean(q), a = lightOfLean([q[0] + d, q[1] - d]), b = lightOfLean([q[0] + d, q[1] + d]), s = slidersFor(l);
	return { degrees: angle(l, a), temperature: Math.abs(slidersFor(a).temperature - s.temperature), tint: Math.abs(slidersFor(b).tint - s.tint) };
}
/** Two presses in different places: the difference between the two readings. `apart` is true when it is larger than the stated errors of both together.
 *  Readings that agree support each other and prove nothing about the light: two things with the same slight colour agree too. */
export const between = (a: PressRead, b: PressRead) => ({ degrees: angle(a.light, b.light), warmer: b.tone.warmer - a.tone.warmer, greener: b.tone.greener - a.tone.greener, apart: angle(a.light, b.light) > Math.hypot(a.error, b.error) });
/** The same thing in two photos, for example the same person's own cheek or the same coat: how the light differs. No idea of what the colour "ought" to be is used, so it treats every skin tone alike. */
export function againstOwnReference(here: PressRead, reference: PressRead): Light { const a = leanOf(here.light), b = leanOf(reference.light); return lightOfLean([a[0] - b[0], a[1] - b[1]]); }

// ---------- colour in everything, or colour in some things ----------
export type Spread = 'inEverything' | 'inSomeThings' | 'noLean' | 'cannotTell';
export interface LeanReading { spread: Spread; lean: number; floor: number; nearGrey: number }
/** Is the lean shared by nearly every pixel, or do some stay grey? `floor` is how far even the least affected tenth of the photo leans the common way.
 *  LIMIT: a warm wall in neutral light and a grey wall in warm light can be the same pixels. Then no program can tell, and `inEverything` fits both. */
export function whereIsTheColour(R: Ready): LeanReading | null {
	if (R.colourless) return null; const q: Lean[] = [], n = R.r.length, step = Math.max(1, Math.floor(n / 40000));
	for (let i = 0; i < n; i += step) if (R.ok[i]) q.push([Math.log(R.r[i] / R.g[i]), Math.log(R.b[i] / R.g[i])]);
	if (q.length < 200) return null; const a = q.reduce((s, v) => s + v[0], 0) / q.length, b = q.reduce((s, v) => s + v[1], 0) / q.length, lean = Math.hypot(a, b);
	const nearGrey = q.filter((v) => Math.hypot(v[0], v[1]) < 0.08).length / q.length; if (lean < 0.08) return { spread: 'noLean', lean, floor: 0, nearGrey };
	const floor = quantile(q.map((v) => (v[0] * a + v[1] * b) / lean), 0.1);
	return { spread: floor > 0.12 ? 'inEverything' : floor < 0.05 ? 'inSomeThings' : 'cannotTell', lean, floor, nearGrey };
}

// ---------- what a balance does to the photo, and what it costs ----------
/** The photo with the two sliders moved, by the same function as the editor (shared/balance.ts). */
export function balanced(p: Rgb, s: BalanceSettings): { picture: Rgb; paler: number } { const d = new Uint8ClampedArray(p.d), paler = balancePixels(d, s, 3); return { picture: { w: p.w, h: p.h, d }, paler: paler / (p.w * p.h) }; }
export interface Cost { newlyFull: [number, number, number]; paler: number; grain: [number, number, number] }
/** `newlyFull`: share of pixels where red, green or blue reaches the top because of the change, so detail there is lost. `paler`: share of pixels whose colour did not fit into the file and was made paler.
 *  `grain`: how many times the grain (noise) of red, green and blue is multiplied, in linear light and for grain that is equal and independent in the three. */
export function costOf(p: Rgb, after: Rgb, paler: number, s: BalanceSettings): Cost {
	const n = [0, 0, 0], all = p.w * p.h, m = balanceMatrix(s); for (let i = 0; i < p.d.length; i++) if (p.d[i] < 255 && after.d[i] === 255) n[i % 3]++;
	return { newlyFull: [n[0] / all, n[1] / all, n[2] / all], paler, grain: [0, 3, 6].map((i) => Math.hypot(m[i], m[i + 1], m[i + 2])) as Light };
}
export type Source = 'first' | Method | 'pressed';
/** `settings` is what balancePixels takes and what the editor's Temperature and Tint have to show for exactly this picture. null is the photo as opened. */
export interface Card { from: Source[]; settings: BalanceSettings; reached: boolean; cost: Cost; picture: Rgb }
export interface Cards { chosen: null; list: Card[] }
const cardOf = (p: Rgb, from: Source, s: Sliders): Card => { const settings = settingsOf(s), { picture, paler } = balanced(p, settings); return { from: [from], settings, reached: s.reached, cost: costOf(p, picture, paler, settings), picture }; };
const firstCard = (p: Rgb): Card => ({ from: ['first'], settings: null, reached: true, cost: { newlyFull: [0, 0, 0], paler: 0, grain: [1, 1, 1] }, picture: p });
/** The photo as opened, then the photo with the pressed place turned grey. No automatic reading runs. Nothing is chosen. */
export const pressCards = (p: Rgb, pressed: PressRead, strength = 1): Cards => ({ chosen: null, list: [firstCard(p), cardOf(p, 'pressed', slidersFor(pressed.light, strength))] });
/** The photo as opened, then every automatic reading in one fixed order. Results that look the same (within `same` degrees) share one card. Nothing is chosen. */
export function automaticCards(p: Rgb, R: Ready = ready(p), strength = 1, same = 1): Cards {
	const list = [{ light: unit([1, 1, 1]), card: firstCard(p) }];
	for (const m of METHODS) { const light = readOne(R, m); if (!light) continue; const twin = list.find((v) => angle(v.light, light) < same); if (twin) twin.card.from.push(m); else list.push({ light, card: cardOf(p, m, slidersFor(light, strength)) }); }
	return { chosen: null, list: list.map((v) => v.card) };
}

// ---------- gamut: needs a set of reference photos ----------
export type Point = [number, number];
const cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
export function hull(pts: Point[]): Point[] { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l: Point[]) => { const o: Point[] = []; for (const p of l) { while (o.length > 1 && cross(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(s), ...half([...s].reverse())]; }
/** Colours present in the photo as (r/g, b/g), rare ones left out. */
export function coloursOf(R: Ready, least = 0.0005): Point[] { const m = new Map<string, [number, number, number]>(); let n = 0; for (let i = 0; i < R.ok.length; i++) if (R.ok[i]) { n++; const a = R.r[i] / R.g[i], b = R.b[i] / R.g[i], k = `${Math.round(Math.log(a) * 12)},${Math.round(Math.log(b) * 12)}`, o = m.get(k); if (o) { o[0]++; o[1] += a; o[2] += b; } else m.set(k, [1, a, b]); } return [...m.values()].filter((v) => v[0] >= least * n).map((v) => [v[1] / v[0], v[2] / v[0]]); }
const cut = (poly: Point[], by: Point[]) => { let out = poly; for (let i = 0; i < by.length && out.length; i++) { const a = by[i], b = by[(i + 1) % by.length], src = out; out = []; for (let j = 0; j < src.length; j++) { const p = src[j], q = src[(j + 1) % src.length], s = cross(a, b, p), t = cross(a, b, q); if (s >= 0) out.push(p); if (s * t < 0) { const k = s / (s - t); out.push([p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])]); } } } return out; };
/** Which corrections would bring every colour of this photo inside the reference range (Forsyth 1990, in the flat form of Finlayson 1996). Returns the middle of the possible ones and how many remain. */
export function gamutLight(R: Ready, reference: Point[]): { light: Light; possible: Point[] } | null {
	if (R.colourless) return null; const have = hull(coloursOf(R)); if (have.length < 3) return null; const c: Point = [have.reduce((s, p) => s + p[0], 0) / have.length, have.reduce((s, p) => s + p[1], 0) / have.length];
	for (let k = 1; k > 0.15; k *= 0.9) { let poly: Point[] | null = null; for (const h of have) { const v: Point = [c[0] + k * (h[0] - c[0]), c[1] + k * (h[1] - c[1])], maps = reference.map((r): Point => [r[0] / v[0], r[1] / v[1]]); poly = poly ? cut(poly, maps) : maps; if (!poly.length) break; } if (poly && poly.length > 2) { const m = [0, 1].map((i) => poly!.reduce((s, p) => s + p[i], 0) / poly!.length); return { light: unit([1 / m[0], 1, 1 / m[1]]), possible: poly }; } }
	return null;
}

/** Share of pixels at the top or bottom in each channel by itself, plus how many colours are at once: one full channel shifts a colour, three make white. */
export function fullChannels(p: Rgb, top = 254, low = 1) { const hi = [0, 0, 0], lo = [0, 0, 0], many = [0, 0, 0, 0], n = p.w * p.h; for (let i = 0; i < p.d.length; i += 3) { let k = 0; for (let c = 0; c < 3; c++) { if (p.d[i + c] >= top) { hi[c]++; k++; } if (p.d[i + c] <= low) lo[c]++; } many[k]++; } return { full: hi.map((v) => v / n), empty: lo.map((v) => v / n), oneOrTwoFull: (many[1] + many[2]) / n, allFull: many[3] / n }; }
