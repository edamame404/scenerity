// Colour by parts, for adjust.ts and match.ts: a tint for dark, middle and bright parts, and eight colours that can each be changed on their own. No DOM here.
//
//   zoneOf(v)            how much a brightness v (0 to 1, on the scale of the file) belongs to the dark, the middle and the bright parts; the three add up to 1
//   zoneTable(look)      three factors for red, green and blue light, by brightness; null while the six sliders are at 0
//   bandTable(look)      a turn of the hue, a factor on the strength and one on the light, by hue; null while the 24 sliders are at 0
//   bandOf(hue)          the two neighbouring colours a hue lies between, and how much it belongs to the second one
//
// Hues are those of Oklab (Ottosson 2020), where a turn keeps the brightness as the eye sees it, and a blue does not turn purple on the way.
export const ZONES = ['dark', 'middle', 'light'] as const, BANDS = ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta'] as const;
export type Zone = (typeof ZONES)[number]; export type Band = (typeof BANDS)[number];
export type ZoneKnob = `${Zone}Warm` | `${Zone}Tint`; export type BandKnob = `${Band}Hue` | `${Band}Sat` | `${Band}Light`;
export const ZONE_KNOBS = ZONES.flatMap((z) => [`${z}Warm`, `${z}Tint`] as ZoneKnob[]), BAND_KNOBS = BANDS.flatMap((b) => [`${b}Hue`, `${b}Sat`, `${b}Light`] as BandKnob[]);
export type Parts = Record<ZoneKnob | BandKnob, number>;

const WARM = 0.35, TINT = 0.22;       // stops of red against blue, and of green against both, at the end of a slider
export const TURN = 25, LIT = 0.8;    // degrees of hue and stops of light at the end of a slider
/** The middle of each colour on the circle of hues, in degrees. */
export const CENTRE = [29, 57, 103, 142, 195, 255, 300, 345];
export const PALE = 0.035;            // a colour this strong gets half of a change in light: greys have no hue, and they stay as they are

const smooth = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function zoneOf(v: number): [dark: number, middle: number, light: number] { const d = 1 - smooth(v, 0.15, 0.55), l = smooth(v, 0.45, 0.85); return [d, Math.max(0, 1 - d - l), l]; }
export const ZN = 512;
/** Read at the square root of the light, like the tables of adjust.ts. `enc` turns light into the scale of the file. */
export function zoneTable(look: Parts, enc: (x: number) => number): Float64Array | null {
	if (ZONE_KNOBS.every((k) => !look[k])) return null; const out = new Float64Array(3 * (ZN + 2));
	for (let i = 0; i < ZN + 2; i++) {
		const w = zoneOf(enc(Math.min(1, (i / ZN) ** 2))); let warm = 0, tint = 0; ZONES.forEach((z, n) => { warm += w[n] * (look[`${z}Warm`] || 0) / 100; tint += w[n] * (look[`${z}Tint`] || 0) / 100; });
		out[3 * i] = 2 ** (WARM * warm + TINT * tint / 2); out[3 * i + 1] = 2 ** (-TINT * tint); out[3 * i + 2] = 2 ** (-WARM * warm + TINT * tint / 2);
	}
	return out;
}
export function bandOf(hue: number): [first: number, second: number, share: number] {
	const h = ((hue % 360) + 360) % 360, n = CENTRE.length; let i = n - 1; while (i >= 0 && CENTRE[i] > h) i--;
	const a = i < 0 ? n - 1 : i, b = (a + 1) % n, from = CENTRE[a] - (i < 0 ? 360 : 0), to = CENTRE[b] + (a === n - 1 && i >= 0 ? 360 : 0); return [a, b, smooth(h, from, to)];
}
/** One row for each degree: cosine and sine of the turn, the factor on the strength, and the stops of light. */
export function bandTable(look: Parts): Float64Array | null {
	if (BAND_KNOBS.every((k) => !look[k])) return null; const out = new Float64Array(4 * 362);
	for (let h = 0; h < 362; h++) {
		const [a, b, t] = bandOf(h), mix = (k: 'Hue' | 'Sat' | 'Light') => ((look[`${BANDS[a]}${k}`] || 0) * (1 - t) + (look[`${BANDS[b]}${k}`] || 0) * t) / 100, turn = mix('Hue') * TURN * Math.PI / 180;
		out[4 * h] = Math.cos(turn); out[4 * h + 1] = Math.sin(turn); out[4 * h + 2] = 1 + mix('Sat'); out[4 * h + 3] = mix('Light') * LIT;
	}
	return out;
}

/** Linear red, green and blue as Oklab, written into `o`. */
export function toOklab(R: number, G: number, B: number, o: Float64Array) {
	const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
	o[0] = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s; o[1] = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s; o[2] = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
}
export function fromOklab(o: Float64Array) {
	const l = (o[0] + 0.3963377774 * o[1] + 0.2158037573 * o[2]) ** 3, m = (o[0] - 0.1055613458 * o[1] - 0.0638541728 * o[2]) ** 3, s = (o[0] - 0.0894841775 * o[1] - 1.291485548 * o[2]) ** 3;
	o[0] = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s; o[1] = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s; o[2] = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
}
