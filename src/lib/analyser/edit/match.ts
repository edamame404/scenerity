// Brings the light and colour of one photo closer to another one, the model. It gives ordinary slider numbers, which the visitor can see, change and take back. No DOM here: it runs in a worker and in Node.
//
//   readingOf(px, look, things)         the light and colour of a photo in a look, in a few numbers
//   matchesOf(px, base, model, things)  for each way the settings that come closest to the model, and why a way could not do all of its work
//   mixOf(base, to, strength)          the settings between those of the photo (0) and the matched ones (1), on the steps of the sliders
//
// Seven ways, from few sliders to many. None is marked as better: each one keeps something and gives something up, and the page says what.
//   bright   the middle brightness          exposure
//   light    dark, middle and light parts   exposure, contrast, highlights, shadows
//   tint     light, and the tint of the parts that are nearly grey   also temperature and tint
//   colour   light, and the average colour with its strength         also temperature, tint and saturation
//   zones    light, and a tint of its own for dark, middle and bright parts     also the six sliders of these parts
//   bands    the same, and each of the eight colours that both photos have      also hue, strength and light of these colours. A colour that only one of the two photos has is left alone
//   things   sky with sky, water with water, plants with plants (things.ts)      the sliders of `bands`, worked out only from the groups that both photos have. A swan or a boat has no say in the tint, and a colour that belongs to such a thing moves little
// The numbers stay within CAP, because a photo that is pushed further loses more than it gains in likeness. So very different photos come closer and do not become alike.
import type { Rgb } from '../maps.ts';
import { LINEAR } from '../shared/colour.ts';
import { adjust, LOOK_RANGE, plain, type Look } from './adjust.ts';
import { sureAt, THINGS, type Thing, type Things } from './things.ts';
import { BAND_KNOBS, bandOf, BANDS, CENTRE, LIT, toOklab, TURN, ZONE_KNOBS, zoneOf, ZONES, type BandKnob, type ZoneKnob } from './colours.ts';

export const WAYS = ['bright', 'light', 'tint', 'colour', 'zones', 'bands', 'things'] as const;
export type Way = (typeof WAYS)[number];
export type MatchKnob = 'exposure' | 'contrast' | 'highlights' | 'shadows' | 'temperature' | 'tint' | 'saturation' | ZoneKnob | BandKnob;
export type Settings = Partial<Record<MatchKnob, number>>;
/** Brightness (L of CIELAB) below which 5, 25, 50, 75 and 95% of the photo lie, the average colour `a`, `b` with its strength `c`, the tint of the nearly grey parts and how much of the photo they are. */
export interface Reading { q: number[]; a: number; b: number; c: number; greyA: number; greyB: number; grey: number; mono: boolean; zones: ZoneRead[]; bands: BandRead[]; things: ThingRead[] | null }
/** One group of things: how much of the photo it is, its brightness `L` and tint `a`, `b` (CIELAB), its average colour `u`, `v` (Oklab) and its light in stops. */
export interface ThingRead { share: number; L: number; a: number; b: number; u: number; v: number; light: number }
/** The tint of the paler colours in dark, middle or bright parts, and how much of the photo they are. */
export interface ZoneRead { a: number; b: number; share: number }
/** One of the eight colours: how far its average hue lies from the middle of this colour in degrees, its strength, its light in stops, and how much of the photo it is. */
export interface BandRead { hue: number; c: number; light: number; share: number }
/** `few`: too little of the photo or of the model is nearly grey to read a tint from. `mono`: the photo is black and white, so its colours stay. `plain`: the model is, so it has no tint. `far`: a slider stopped at its limit, so the photo stays further away. `apart`: the two photos have no group of things in common. `unseen`: the model that recognises things did not load. */
type Light = Omit<Reading, 'zones' | 'bands' | 'things'>;
export type Why = 'few' | 'mono' | 'plain' | 'far' | 'apart' | 'unseen';
/** `pairs`: the groups of things that were compared. */
export interface Match { set: Settings; why: Why[]; pairs?: Thing[] }

const LIGHT: MatchKnob[] = ['exposure', 'contrast', 'highlights', 'shadows'];
export const KNOBS: Record<Way, MatchKnob[]> = { bright: ['exposure'], light: LIGHT, tint: [...LIGHT, 'temperature', 'tint'], colour: [...LIGHT, 'temperature', 'tint', 'saturation'], zones: [...LIGHT, ...ZONE_KNOBS], bands: [...LIGHT, ...ZONE_KNOBS, ...BAND_KNOBS], things: [...LIGHT, ...ZONE_KNOBS, ...BAND_KNOBS] };
/** Every slider that one of the ways can move. */
export const ALL: MatchKnob[] = [...new Set(WAYS.flatMap((w) => KNOBS[w]))];
const CAP: Record<MatchKnob, number> = { exposure: 1.5, contrast: 40, highlights: 60, shadows: 60, temperature: 40, tint: 25, saturation: 40, ...(Object.fromEntries([...ZONE_KNOBS.map((k) => [k, k.startsWith('light') ? 40 : 55]), ...BANDS.flatMap((b) => [[`${b}Hue`, 45], [`${b}Sat`, 40], [`${b}Light`, 30]])]) as Record<ZoneKnob | BandKnob, number>) };
const AT = [0.05, 0.25, 0.5, 0.75, 0.95], PIXELS = 2500, MONO = 1.2;      // PIXELS: how many single pixels are read; MONO: an average colour strength below this is a black and white photo
const GREY = 9, FEW = 0.06, ENOUGH = 0.25;       // a colour strength around GREY counts half as grey; under FEW of the photo there is nothing to read a tint from, and from ENOUGH on the reading counts in full

const APART = { Hue: 45, Sat: 45, Light: 30 };       // two neighbouring colours may not be pulled further apart than this, or a soft change from one to the other, as in a sky, would show steps
const SOFT = 16, PART = [0.02, 0.08], SHARED = [0.01, 0.05], VIVID = 0.03;       // SOFT: a colour this strong counts half towards the tint of its part; PART and SHARED: the share of the photo a part or a colour needs, to count at all and to count in full; VIVID: a colour of this strength (Oklab) counts half as one

const GREEN = 4;       // a tint that is too green or too pink counts this much more than one that is too warm or too cool. Otherwise the green slider would stand in where warmth is at its limit, and a blue sky would turn teal next to an orange one
const SURE = [0.5, 0.8], THERE = [0.02, 0.08], PLAIN = 0.02;       // SURE: from where on a place counts as a thing, and from where on in full; THERE: the share of the photo a group needs, to count at all and to count in full; PLAIN: a group of this strength of colour (Oklab) has only half a hue

const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
function labOf(r: number, g: number, b: number): [number, number, number] {
	const R = LINEAR[r], G = LINEAR[g], B = LINEAR[b], x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
type Some = Uint8ClampedArray;       // RGBA in one row
/** Single pixels, spread over the whole photo. The step between them shares no divisor with the width, so they never fall into columns. */
const some = (p: Rgb) => someOf(p).px;
/** The same with the place of each pixel in the photo. */
function someOf({ w, h, d, see }: Rgb): { px: Some; at: number[] } {
	const n = w * h, gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a); let step = Math.max(1, Math.floor(n / PIXELS)); while (step > 1 && gcd(step, w) > 1) step++;
	const out: number[] = [], at: number[] = []; for (let p = 0; p < n; p += step) if (!see || see[p]) { out.push(d[3 * p], d[3 * p + 1], d[3 * p + 2], 255); at.push(p); } return { px: new Uint8ClampedArray(out.length ? out : [255, 255, 255, 255]), at: at.length ? at : [0] };       // clear places are left out, and a photo with nothing else counts as white
}
/** Only what changes a pixel by its own value. The rest looks at neighbours or at the place in the photo, and it is left out of the reading. */
const own = (l: Look): Look => ({ ...l, definition: 0, sharpness: 0, noise: 0, vignette: 0, grain: 0 });
const inLook = (px: Some, l: Look): Some => { const d = px.slice(), w = d.length / 4; adjust({ w, h: 1, d }, own(l), { w, h: 1, x: 0, y: 0, k: 1 }, null); return d; };
/** How grey each pixel is, from 0 to 1. Nearly black and nearly white pixels say nothing about a tint. */
function greys(d: Some): Float32Array { const out = new Float32Array(d.length / 4); for (let i = 0; i < out.length; i++) { const [L, a, b] = labOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]); out[i] = L > 12 && L < 94 ? 1 / (1 + (Math.hypot(a, b) / GREY) ** 4) : 0; } return out; }
/** How much each pixel says about the tint of the dark, the middle and the bright parts: strong colours say little, because they belong to things and not to the light. */
function partsOf(d: Some): Float32Array { const n = d.length / 4, out = new Float32Array(3 * n); for (let i = 0; i < n; i++) { const [L, a, b] = labOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]); if (L <= 6 || L >= 97) continue; const w = 1 / (1 + (Math.hypot(a, b) / SOFT) ** 4), z = zoneOf(L / 100); for (let k = 0; k < 3; k++) out[3 * i + k] = w * z[k]; } return out; }
function zonesOf(d: Some, w: Float32Array): ZoneRead[] { const s = [0, 1, 2].map(() => ({ a: 0, b: 0, share: 0 })), n = d.length / 4; for (let i = 0; i < n; i++) { const [, a, b] = labOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]); for (let k = 0; k < 3; k++) { const v = w[3 * i + k]; s[k].a += v * a; s[k].b += v * b; s[k].share += v; } } return s.map((z) => (z.share ? { a: z.a / z.share, b: z.b / z.share, share: z.share / n } : z)); }
const ok = new Float64Array(3), okOf = (d: Some, i: number) => { toOklab(LINEAR[d[4 * i]], LINEAR[d[4 * i + 1]], LINEAR[d[4 * i + 2]], ok); return ok; };
/** Which of the eight colours each pixel is: two neighbours and the share of each. */
function hues(d: Some): Float32Array { const n = d.length / 4, out = new Float32Array(BANDS.length * n); for (let i = 0; i < n; i++) { const [L, a, b] = okOf(d, i), c = Math.hypot(a, b); if (L < 0.15) continue; const w = c ** 4 / (c ** 4 + VIVID ** 4), [p, q, t] = bandOf(Math.atan2(b, a) * 180 / Math.PI); out[BANDS.length * i + p] = w * (1 - t); out[BANDS.length * i + q] = w * t; } return out; }
function bandsOf(d: Some, w: Float32Array): BandRead[] {
	const m = BANDS.length, n = d.length / 4, s = BANDS.map(() => ({ x: 0, y: 0, c: 0, light: 0, share: 0 })); for (let i = 0; i < n; i++) { const [L, a, b] = okOf(d, i), c = Math.hypot(a, b); for (let k = 0; k < m; k++) { const v = w[m * i + k]; if (!v) continue; s[k].x += v * a; s[k].y += v * b; s[k].c += v * c; s[k].light += v * 3 * Math.log2(Math.max(L, 0.05)); s[k].share += v; } }
	return s.map((z, k) => { if (!z.share) return { hue: 0, c: 0, light: 0, share: 0 }; const h = Math.atan2(z.y, z.x) * 180 / Math.PI - CENTRE[k]; return { hue: ((h + 540) % 360) - 180, c: z.c / z.share, light: z.light / z.share, share: z.share / n }; });
}
/** How much each pixel belongs to each group of things. Places the model is not sure of belong to none. */
function sorted({ w, h }: Rgb, at: number[], t: Things): Float32Array { const m = THINGS.length, out = new Float32Array(m * at.length); at.forEach((p, i) => { const x = (p % w + 0.5) / w, y = (Math.floor(p / w) + 0.5) / h; for (let k = 0; k < m; k++) { const v = Math.min(1, Math.max(0, (sureAt(t, x, y, k) - SURE[0]) / (SURE[1] - SURE[0]))); out[m * i + k] = v * v * (3 - 2 * v); } }); return out; }
function thingsOf(d: Some, w: Float32Array): ThingRead[] {
	const m = THINGS.length, n = d.length / 4, s = THINGS.map(() => ({ share: 0, L: 0, a: 0, b: 0, u: 0, v: 0, light: 0 }));
	for (let i = 0; i < n; i++) { const lab = labOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]), [l, u, v] = okOf(d, i); for (let k = 0; k < m; k++) { const x = w[m * i + k], z = s[k]; if (!x) continue; z.share += x; z.L += x * lab[0]; z.a += x * lab[1]; z.b += x * lab[2]; z.u += x * u; z.v += x * v; z.light += x * 3 * Math.log2(Math.max(l, 0.05)); } }
	return s.map((z) => { const q = z.share || 1; return { share: z.share / n, L: z.L / q, a: z.a / q, b: z.b / q, u: z.u / q, v: z.v / q, light: z.light / q }; });
}
function read(d: Some, grey: Float32Array): Light {
	const n = grey.length, light = new Float32Array(n); let a = 0, b = 0, c = 0, ga = 0, gb = 0, g = 0;
	for (let i = 0; i < n; i++) { const [L, x, y] = labOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]), v = grey[i]; light[i] = L; a += x; b += y; c += Math.hypot(x, y); ga += v * x; gb += v * y; g += v; }
	light.sort(); return { q: AT.map((t) => light[Math.floor(t * (n - 1))]), a: a / n, b: b / n, c: c / n, greyA: g ? ga / g : 0, greyB: g ? gb / g : 0, grey: g / n, mono: c / n < MONO };
}
export function readingOf(photo: Rgb, look: Look, things: Things | null = null): Reading { const { px, at } = someOf(photo), d = inLook(px, look); return { ...read(d, greys(d)), zones: zonesOf(d, partsOf(d)), bands: bandsOf(d, hues(d)), things: things && thingsOf(d, sorted(photo, at, things)) }; }

const sq = (v: number) => v * v, trust = (share: number) => Math.min(1, Math.max(0, (share - FEW) / (ENOUGH - FEW))), share = ([lo, hi]: number[], a: number, b: number) => Math.min(1, Math.max(0, (Math.min(a, b) - lo) / (hi - lo)));
/** The best settings of these sliders, found by trying: each one a step up and a step down, and smaller steps once nothing helps any more. The sliders outside `knobs` stay as `base` has them.
 *  It starts from 0 and also from what the photo has now, and never gives settings that are further from the model than those. */
function solve(px: Some, base: Look, knobs: MatchKnob[], cap: Record<MatchKnob, number>, far: (r: Light) => number): Settings {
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

export function matchesOf(photo: Rgb, base: Look, model: Reading, things: Things | null = null): Record<Way, Match> {
	const { px, at: places } = someOf(photo), shot = readingOf(photo, own(plain())), mono = shot.mono || readingOf(photo, base).mono, light = (r: Light) => r.q.reduce((s, v, i) => s + sq(v - model.q[i]), 0), sure = trust(Math.min(shot.grey, model.grey)), all = { ...CAP }; for (const k of ALL) all[k] = Math.max(CAP[k], Math.abs(base[k]));       // a photo that is already moved further may stay there
	const go = (way: Way, far: (r: Light) => number, why: Why[] = [], knobs = KNOBS[way]): Match => {
		const set = solve(px, base, knobs, all, far), r = readingOf(photo, { ...base, ...set });
		const ends = (of: MatchKnob[]) => of.some((k) => knobs.includes(k) && Math.abs(set[k]!) >= 0.95 * all[k]), dark = way === 'bright' ? Math.abs(r.q[2] - model.q[2]) : Math.sqrt(light(r) / AT.length), hue = way === 'tint' ? Math.hypot(r.greyA - model.greyA, r.greyB - model.greyB) : way === 'colour' ? Math.hypot(r.a - model.a, r.b - model.b, r.c - model.c) : 0;
		if ((dark > 6 && ends(LIGHT)) || (hue > 3 && ends(['temperature', 'tint', 'saturation']))) why = [...why, 'far']; return { set, why };
	};
	/** A tint of its own for dark, middle and bright parts, on top of the matched light. A part that one of the two photos hardly has gets nothing. */
	const inZones = (): Match => {
		const from: Look = { ...base, ...lit.set }; for (const k of [...ZONE_KNOBS, ...BAND_KNOBS]) from[k] = 0; const start = inLook(px, from), w = partsOf(start), mine = zonesOf(start, w), sure1 = ZONES.map((_, i) => share(PART, mine[i].share, model.zones[i].share)), at = Object.fromEntries(ZONE_KNOBS.map((k) => [k, 0])) as Record<ZoneKnob, number>;
		const away = () => zonesOf(inLook(px, { ...from, ...at }), w).reduce((s, z, i) => s + 12 * sure1[i] * (GREEN * sq(z.a - model.zones[i].a) + sq(z.b - model.zones[i].b)), 0), cost = () => away() + 6 * ZONE_KNOBS.reduce((s, k) => s + sq(at[k] / all[k]), 0); let best = cost();
		for (let step = 0.5; step > 0.02;) { let went = false; for (const k of ZONE_KNOBS) { if (!sure1[ZONES.findIndex((z) => k.startsWith(z))]) continue; for (const side of [1, -1]) { const old = at[k], v = Math.max(-all[k], Math.min(all[k], old + side * step * all[k])); if (v === old) continue; at[k] = v; const c = cost(); if (c < best - 1e-6) { best = c; went = true; } else at[k] = old; } } if (!went) step /= 2; }
		const set: Settings = { ...lit.set }; for (const k of ZONE_KNOBS) set[k] = onStep(k, at[k]); const end = ZONE_KNOBS.some((k) => Math.abs(at[k]) >= 0.95 * all[k]); return { set, why: end && !lit.why.includes('far') ? [...lit.why, 'far'] : lit.why };
	};
	/** Keeps neighbouring colours close to each other, and puts the numbers on the steps of the sliders. */
	const together = (set: Settings, first: BandRead[]) => {
		for (const w of ['Hue', 'Sat', 'Light'] as const) for (let round = 0; round < 4; round++) BANDS.forEach((b, i) => { const n = BANDS[(i + 1) % BANDS.length]; if (Math.min(first[i].share, first[(i + 1) % BANDS.length].share) < SHARED[0]) return; const p = set[`${b}${w}`]!, q = set[`${n}${w}`]!, over = Math.abs(p - q) - APART[w]; if (over > 0) { const by = Math.sign(p - q) * over / 2; set[`${b}${w}`] = p - by; set[`${n}${w}`] = q + by; } });
		for (const k of BAND_KNOBS) set[k] = onStep(k, set[k]!);
	};
	/** Each colour that both photos have, on top of the tints. The three sliders of a colour do three separate things, so a few corrections of what is still missing are enough. */
	const inBands = (zones: Match): Match => {
		const from: Look = { ...base, ...zones.set }, start = inLook(px, from), w = hues(start), first = bandsOf(start, w), sure1 = BANDS.map((_, i) => share(SHARED, first[i].share, model.bands[i].share)), set: Settings = { ...zones.set }; for (const k of BAND_KNOBS) set[k] = 0;
		for (let round = 0; round < 5; round++) { const now = bandsOf(inLook(px, { ...from, ...set }), w); BANDS.forEach((b, i) => { const s = sure1[i], m = model.bands[i], r = now[i]; if (!s) return; const goal = { hue: first[i].hue + s * (m.hue - first[i].hue), c: first[i].c * (m.c / first[i].c) ** s, light: first[i].light + s * 0.5 * (m.light - first[i].light) };
			const add = (k: BandKnob, v: number) => { set[k] = Math.max(-all[k], Math.min(all[k], (set[k] ?? 0) + v)); }; add(`${b}Hue`, (goal.hue - r.hue) / TURN * 100 * 0.8); add(`${b}Sat`, (goal.c / Math.max(r.c, 1e-3) - 1) * 100 * 0.8); add(`${b}Light`, (goal.light - r.light) / LIT * 100 * 0.8); }); }
		together(set, first); return { set, why: zones.why };
	};
	/** Like with like: the light, the tints and the single colours, each from the groups of things that both photos have. A group that one of them hardly has counts little or not at all. */
	const inThings = (): Match => {
		if (!things || !model.things) return same('unseen'); const m = THINGS.length, theirs = model.things, w = sorted(photo, places, things), mine = thingsOf(inLook(px, base), w), sure1 = THINGS.map((_, i) => share(THERE, mine[i].share, theirs[i].share)), much = THINGS.map((_, i) => sure1[i] * Math.sqrt(Math.min(mine[i].share, theirs[i].share))), all1 = much.reduce((a, b) => a + b, 0); if (!all1) return same('apart');
		const pairs = THINGS.filter((_, i) => sure1[i] > 0), weigh = much.map((v) => v / all1), known = Math.min(1, THINGS.reduce((s, _, i) => s + sure1[i] * Math.min(mine[i].share, theirs[i].share), 0)), sum = (f: (i: number) => number) => weigh.reduce((s, v, i) => (v ? s + v * f(i) : s), 0);
		/** One set of sliders, in smaller and smaller steps while something helps. */
		const down = (from: Look, knobs: MatchKnob[], far: (d: Some) => number, price: number) => { const at = Object.fromEntries(knobs.map((k) => [k, 0])) as Settings, cost = () => far(inLook(px, { ...from, ...at })) + price * knobs.reduce((s, k) => s + sq(at[k]! / all[k]), 0); let best = cost(); for (let step = 0.5; step > 0.02;) { let went = false; for (const k of knobs) for (const side of [1, -1]) { const old = at[k]!, v = Math.max(-all[k], Math.min(all[k], old + side * step * all[k])); if (v === old) continue; at[k] = v; const c = cost(); if (c < best - 1e-6) { best = c; went = true; } else at[k] = old; } if (!went) step /= 2; } for (const k of knobs) at[k] = onStep(k, at[k]!); return at; };
		// light: the groups lead as far as they cover the photo, and the whole photo has a say in the rest
		const from: Look = { ...base }; for (const k of KNOBS.things) from[k] = 0; const grey = greys(inLook(px, from)), set = down(from, LIGHT, (d) => { const t = thingsOf(d, w); return 5 * known * sum((i) => sq(t[i].L - theirs[i].L)) + (1 - 0.8 * known) * light(read(d, grey)); }, 25);
		// tints: a group with a strong colour of its own says little about the light
		const lit1: Look = { ...from, ...set }, start = thingsOf(inLook(px, lit1), w), pale = THINGS.map((_, i) => 1 / (1 + (Math.max(Math.hypot(start[i].a, start[i].b), Math.hypot(theirs[i].a, theirs[i].b)) / SOFT) ** 4)); Object.assign(set, down(lit1, ZONE_KNOBS, (d) => { const t = thingsOf(d, w); return 12 * sum((i) => pale[i] * (GREEN * sq(t[i].a - theirs[i].a) + sq(t[i].b - theirs[i].b))); }, 6));
		// single colours: each group says how its colour should turn, and a colour follows the groups it is found in. What lies in no common group holds it back. Between opposite colours, such as a blue and an orange sky, half a turn would end in a green that neither photo has, so there the colour gets paler and does not turn
		const then: Look = { ...from, ...set }, d0 = inLook(px, then), hue = hues(d0), first = bandsOf(d0, hue), n = places.length, inn = BANDS.map(() => new Float64Array(m)), whole = new Float64Array(BANDS.length); for (const k of BAND_KNOBS) set[k] = 0;
		for (let i = 0; i < n; i++) BANDS.forEach((_, b) => { const v = hue[BANDS.length * i + b]; if (!v) return; whole[b] += v; for (let k = 0; k < m; k++) inn[b][k] += v * sure1[k] * w[m * i + k]; });
		for (let round = 0; round < 5; round++) {
			const t = thingsOf(inLook(px, { ...then, ...set }), w), ask = THINGS.map((_, i) => { const c = Math.hypot(t[i].u, t[i].v), g = Math.hypot(theirs[i].u, theirs[i].v), has = (x: number) => x ** 2 / (x ** 2 + PLAIN ** 2); let turn = (Math.atan2(theirs[i].v, theirs[i].u) - Math.atan2(t[i].v, t[i].u)) * 180 / Math.PI; turn = ((turn + 540) % 360) - 180; const near = Math.min(1, Math.max(0, (110 - Math.abs(turn)) / 50)), along = g * (near + (1 - near) * Math.cos(turn * Math.PI / 180)); return { turn: turn * near * has(c) * has(g), more: has(c) * (Math.min(1.8, Math.max(0.5, along / Math.max(c, 1e-3))) - 1), light: 0.5 * (theirs[i].light - t[i].light) }; });
			BANDS.forEach((b, j) => { if (whole[j] / n < SHARED[0]) return; const few1 = Math.min(1, (whole[j] / n - SHARED[0]) / (SHARED[1] - SHARED[0])), of = (f: 'turn' | 'more' | 'light') => few1 * ask.reduce((s, x, k) => s + inn[j][k] * x[f], 0) / whole[j], add = (k: BandKnob, v: number) => { set[k] = Math.max(-all[k], Math.min(all[k], set[k]! + v)); }; add(`${b}Hue`, of('turn') / TURN * 100 * 0.6); add(`${b}Sat`, of('more') * 100 * 0.6); if (round < 2) add(`${b}Light`, of('light') / LIT * 100 * 0.5); });
		}
		together(set, first); const end = [...LIGHT, ...ZONE_KNOBS].some((k) => Math.abs(set[k]!) >= 0.95 * all[k]); return { set, why: end ? ['far'] : [], pairs };
	};
	const bright = go('bright', (r) => 5 * sq(r.q[2] - model.q[2])), lit = go('light', light), same = (why: Why): Match => ({ set: lit.set, why: [why, ...lit.why] });
	const zones = mono ? same('mono') : model.mono ? same('plain') : inZones();
	return {
		bright, light: lit, zones, bands: mono ? same('mono') : model.mono ? same('plain') : inBands(zones), things: mono ? same('mono') : model.mono ? same('plain') : inThings(),
		tint: mono ? same('mono') : model.mono ? same('plain') : sure < 0.1 ? same('few') : go('tint', (r) => light(r) + 12 * sq(sure) * (sq(r.greyA - model.greyA) + sq(r.greyB - model.greyB))),
		colour: mono ? same('mono') : model.mono ? { set: { ...lit.set, saturation: -100 }, why: lit.why } : go('colour', (r) => light(r) + 4 * (sq(r.a - model.a) + sq(r.b - model.b) + sq(r.c - model.c))),
	};
}
export function mixOf(base: Look, to: Settings, strength: number): Settings { return Object.fromEntries((Object.entries(to) as [MatchKnob, number][]).map(([k, v]) => [k, onStep(k, base[k] + (v - base[k]) * strength)])); }
