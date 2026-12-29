// Brings the light and colour of one photo closer to another one, the model. It gives ordinary slider numbers, which the visitor can see, change and take back. No DOM here: it runs in a worker and in Node.
//
//   readingOf(px, look)                the light and colour of a photo in a look, in a few numbers
//   matchesOf(px, base, model)         for each of the four ways the settings that come closest to the model, and why a way could not do all of its work
//   mixOf(base, to, strength)          the settings between those of the photo (0) and the matched ones (1), on the steps of the sliders
//
// Four ways, from few sliders to many. None is marked as better: each one keeps something and gives something up, and the page says what.
//   bright   the middle brightness          exposure
//   light    dark, middle and light parts   exposure, contrast, highlights, shadows
//   tint     light, and the tint of the parts that are nearly grey   also temperature and tint
//   colour   light, and the average colour with its strength         also temperature, tint and saturation
// The numbers stay within CAP, because a photo that is pushed further loses more than it gains in likeness. So very different photos come closer and do not become alike.
import type { Rgb } from '../maps.ts';
import { LINEAR } from '../shared/colour.ts';
import { adjust, LOOK_RANGE, plain, type Look } from './adjust.ts';

export const WAYS = ['bright', 'light', 'tint', 'colour'] as const;
export type Way = (typeof WAYS)[number];
export type MatchKnob = 'exposure' | 'contrast' | 'highlights' | 'shadows' | 'temperature' | 'tint' | 'saturation';
export type Settings = Partial<Record<MatchKnob, number>>;
/** Brightness (L of CIELAB) below which 5, 25, 50, 75 and 95% of the photo lie, the average colour `a`, `b` with its strength `c`, the tint of the nearly grey parts and how much of the photo they are. */
export interface Reading { q: number[]; a: number; b: number; c: number; greyA: number; greyB: number; grey: number; mono: boolean }
/** `few`: too little of the photo or of the model is nearly grey to read a tint from. `mono`: the photo is black and white, so its colours stay. `plain`: the model is, so it has no tint. `far`: a slider stopped at its limit, so the photo stays further away. */
export type Why = 'few' | 'mono' | 'plain' | 'far';
export interface Match { set: Settings; why: Why[] }

const LIGHT: MatchKnob[] = ['exposure', 'contrast', 'highlights', 'shadows'];
export const KNOBS: Record<Way, MatchKnob[]> = { bright: ['exposure'], light: LIGHT, tint: [...LIGHT, 'temperature', 'tint'], colour: [...LIGHT, 'temperature', 'tint', 'saturation'] };
const CAP: Record<MatchKnob, number> = { exposure: 1.5, contrast: 40, highlights: 60, shadows: 60, temperature: 40, tint: 25, saturation: 40 };
const AT = [0.05, 0.25, 0.5, 0.75, 0.95], PIXELS = 2500, MONO = 1.2;      // PIXELS: how many single pixels are read; MONO: an average colour strength below this is a black and white photo
const GREY = 9, FEW = 0.06, ENOUGH = 0.25;       // a colour strength around GREY counts half as grey; under FEW of the photo there is nothing to read a tint from, and from ENOUGH on the reading counts in full

const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
function labOf(r: number, g: number, b: number): [number, number, number] {
	const R = LINEAR[r], G = LINEAR[g], B = LINEAR[b], x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
type Some = Uint8ClampedArray;       // RGBA in one row
/** Single pixels, spread over the whole photo. The step between them shares no divisor with the width, so they never fall into columns. */
function some({ w, h, d, see }: Rgb): Some {
	const n = w * h, gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a); let step = Math.max(1, Math.floor(n / PIXELS)); while (step > 1 && gcd(step, w) > 1) step++;
	const out: number[] = []; for (let p = 0; p < n; p += step) if (!see || see[p]) out.push(d[3 * p], d[3 * p + 1], d[3 * p + 2], 255); return new Uint8ClampedArray(out.length ? out : [255, 255, 255, 255]);       // clear places are left out, and a photo with nothing else counts as white
}
/** Only what changes a pixel by its own value. The rest looks at neighbours or at the place in the photo, and it is left out of the reading. */
const own = (l: Look): Look => ({ ...l, definition: 0, sharpness: 0, noise: 0, vignette: 0, grain: 0 });
const inLook = (px: Some, l: Look): Some => { const d = px.slice(), w = d.length / 4; adjust({ w, h: 1, d }, own(l), { w, h: 1, x: 0, y: 0, k: 1 }, null); return d; };
/** How grey each pixel is, from 0 to 1. Nearly black and nearly white pixels say nothing about a tint. */
function greys(d: Some): Float32Array { const out = new Float32Array(d.length / 4); for (let i = 0; i < out.length; i++) { const [L, a, b] = labOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]); out[i] = L > 12 && L < 94 ? 1 / (1 + (Math.hypot(a, b) / GREY) ** 4) : 0; } return out; }
function read(d: Some, grey: Float32Array): Reading {
	const n = grey.length, light = new Float32Array(n); let a = 0, b = 0, c = 0, ga = 0, gb = 0, g = 0;
	for (let i = 0; i < n; i++) { const [L, x, y] = labOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]), v = grey[i]; light[i] = L; a += x; b += y; c += Math.hypot(x, y); ga += v * x; gb += v * y; g += v; }
	light.sort(); return { q: AT.map((t) => light[Math.floor(t * (n - 1))]), a: a / n, b: b / n, c: c / n, greyA: g ? ga / g : 0, greyB: g ? gb / g : 0, grey: g / n, mono: c / n < MONO };
}
export function readingOf(photo: Rgb, look: Look): Reading { const d = inLook(some(photo), look); return read(d, greys(d)); }

const sq = (v: number) => v * v, trust = (share: number) => Math.min(1, Math.max(0, (share - FEW) / (ENOUGH - FEW)));
/** The best settings of these sliders, found by trying: each one a step up and a step down, and smaller steps once nothing helps any more. The sliders outside `knobs` stay as `base` has them.
 *  It starts from 0 and also from what the photo has now, and never gives settings that are further from the model than those. */
function solve(px: Some, base: Look, knobs: MatchKnob[], cap: Record<MatchKnob, number>, far: (r: Reading) => number): Settings {
	const from = { ...base }; for (const k of knobs) from[k] = 0; const grey = greys(inLook(px, from)), away = (s: Settings) => far(read(inLook(px, { ...from, ...s }), grey)), now = Object.fromEntries(knobs.map((k) => [k, base[k]])) as Record<MatchKnob, number>;
	// a small price on every slider, so that of two ways to the same light the one with smaller numbers is taken
	const cost = (s: Settings) => away(s) + 25 * knobs.reduce((x, k) => x + sq((s[k] ?? 0) / cap[k]), 0);
	const search = (at: Record<MatchKnob, number>) => { let best = cost(at), step = 0.5;
		while (step > 0.02) { let went = false; for (const k of knobs) for (const side of [1, -1]) { const v = Math.max(-cap[k], Math.min(cap[k], at[k] + side * step * cap[k])); if (v === at[k]) continue; const c = cost({ ...at, [k]: v }); if (c < best - 1e-6) { best = c; at[k] = v; went = true; } } if (!went) step /= 2; } return { at, best };
	};
	let found = search(Object.fromEntries(knobs.map((k) => [k, 0])) as Record<MatchKnob, number>); if (knobs.some((k) => now[k])) { const other = search({ ...now }); if (other.best < found.best) found = other; }
	const set = Object.fromEntries(knobs.map((k) => [k, onStep(k, found.at[k])])); return away(set) < away(now) ? set : now;
}
const onStep = (k: MatchKnob, v: number) => { const s = LOOK_RANGE[k][2]; return +(Math.round(v / s) * s).toFixed(1) || 0; };       // || 0: never −0

export function matchesOf(photo: Rgb, base: Look, model: Reading): Record<Way, Match> {
	const px = some(photo), shot = readingOf(photo, own(plain())), mono = shot.mono || readingOf(photo, base).mono, light = (r: Reading) => r.q.reduce((s, v, i) => s + sq(v - model.q[i]), 0), sure = trust(Math.min(shot.grey, model.grey)), all = { ...CAP }; for (const k of KNOBS.colour) all[k] = Math.max(CAP[k], Math.abs(base[k]));       // a photo that is already moved further may stay there
	const go = (way: Way, far: (r: Reading) => number, why: Why[] = [], knobs = KNOBS[way]): Match => {
		const set = solve(px, base, knobs, all, far), r = readingOf(photo, { ...base, ...set });
		const ends = (of: MatchKnob[]) => of.some((k) => knobs.includes(k) && Math.abs(set[k]!) >= 0.95 * all[k]), dark = way === 'bright' ? Math.abs(r.q[2] - model.q[2]) : Math.sqrt(light(r) / AT.length), hue = way === 'tint' ? Math.hypot(r.greyA - model.greyA, r.greyB - model.greyB) : way === 'colour' ? Math.hypot(r.a - model.a, r.b - model.b, r.c - model.c) : 0;
		if ((dark > 6 && ends(LIGHT)) || (hue > 3 && ends(['temperature', 'tint', 'saturation']))) why = [...why, 'far']; return { set, why };
	};
	const bright = go('bright', (r) => 5 * sq(r.q[2] - model.q[2])), lit = go('light', light), same = (why: Why): Match => ({ set: lit.set, why: [why, ...lit.why] });
	return {
		bright, light: lit,
		tint: mono ? same('mono') : model.mono ? same('plain') : sure < 0.1 ? same('few') : go('tint', (r) => light(r) + 12 * sq(sure) * (sq(r.greyA - model.greyA) + sq(r.greyB - model.greyB))),
		colour: mono ? same('mono') : model.mono ? { set: { ...lit.set, saturation: -100 }, why: lit.why } : go('colour', (r) => light(r) + 4 * (sq(r.a - model.a) + sq(r.b - model.b) + sq(r.c - model.c))),
	};
}
export function mixOf(base: Look, to: Settings, strength: number): Settings { return Object.fromEntries((Object.entries(to) as [MatchKnob, number][]).map(([k, v]) => [k, onStep(k, base[k] + (v - base[k]) * strength)])); }
