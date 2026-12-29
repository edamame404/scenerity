// The light part, shared by the editor and the settings explorer: one function from the brightness a pixel has to the brightness it gets. Both are on the scale of the file (0 black, 1 white,
// steps that look even), and light above white can still come in here from Exposure or white balance. No DOM here.
export type Point = [x: number, y: number];
export interface ToneSettings { highlights: number; shadows: number; contrast: number; white: number; black: number; curve: Point[] }

/** Where the curve can be moved on the page. The maths takes any points. */
export const CURVE_AT = [0, 0.25, 0.5, 0.75, 1];
export const straight = (): Point[] => CURVE_AT.map((x) => [x, x]);
export const isStraight = (c: Point[]) => c.length < 2 || (c[0][0] <= 0 && c[c.length - 1][0] >= 1 && c.every(([x, y]) => Math.abs(x - y) < 1e-6));

/** A smooth line through the points that never swings past them (Fritsch and Butland 1984). Level before the first point and after the last one. */
export function curveOf(points: Point[]): (x: number) => number {
	const p = [...points].sort((a, b) => a[0] - b[0]).filter((q, i, a) => !i || q[0] - a[i - 1][0] > 1e-6), n = p.length;
	if (n < 2) return (x) => x;
	const h = p.slice(1).map((q, i) => q[0] - p[i][0]), d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / h[i]);
	const end = (h0: number, h1: number, d0: number, d1: number) => { const m = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1); return m * d0 <= 0 ? 0 : d0 * d1 <= 0 && Math.abs(m) > 3 * Math.abs(d0) ? 3 * d0 : m; };
	const m = p.map((_, i) => {
		if (n === 2) return d[0];
		if (!i) return end(h[0], h[1], d[0], d[1]); if (i === n - 1) return end(h[n - 2], h[n - 3], d[n - 2], d[n - 3]);
		if (d[i - 1] * d[i] <= 0) return 0;
		const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; return (a + b) / (a / d[i - 1] + b / d[i]);
	});
	return (x) => {
		if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
		let i = 0; while (x > p[i + 1][0]) i++;
		const t = (x - p[i][0]) / h[i], u = 1 - t;
		return (1 + 2 * t) * u * u * p[i][1] + t * u * u * h[i] * m[i] + t * t * (3 - 2 * t) * p[i + 1][1] - t * t * u * h[i] * m[i + 1];
	};
}

const HALF = 0.5, PIVOT = 0.4613;       // the middle of the scale, and mid grey (18% of the light of white)
/** Shadows: acts below the middle. Black stays black and the middle stays where it is. */
const shadows = (v: number, s: number) => { if (v >= HALF || v <= 0) return v; const x = v / HALF; return HALF * (x + (s > 0 ? 2 : 0.9) * s * x * (1 - x) ** 2); };
/** Highlights: acts above the middle. Down, it also folds light above white back under it; up, it pushes bright parts to white. */
function highlights(v: number, s: number) {
	const d = v - HALF; if (d <= 0 || !s) return v;
	if (s < 0) return HALF + d / (1 - 0.6 * s * d / HALF);
	const k = 0.35 * s / HALF, f = (e: number) => e / (1 - k * e);
	return HALF + (d <= HALF ? f(d) : f(HALF) + (d - HALF) / (1 - k * HALF) ** 2);
}
/** Contrast: the slope at mid grey is `a`; mid grey, black and white stay in place. */
function contrast(v: number, a: number) {
	const bend = (x: number) => x / (x + a * (1 - x));
	if (v <= 0) return v; if (v < PIVOT) return PIVOT * bend(v / PIVOT);
	return v <= 1 ? 1 - (1 - PIVOT) * bend((1 - v) / (1 - PIVOT)) : 1 + (v - 1) / a;
}
const whitePoint = (v: number, s: number) => (s > 0 ? v / (1 - 0.25 * s) : v * (1 + 0.25 * s));
const blackPoint = (v: number, s: number) => (s > 0 ? v + 0.2 * s * (1 - v) : (v + 0.2 * s) / (1 + 0.2 * s));

export const isFlat = (t: ToneSettings) => !t.highlights && !t.shadows && !t.contrast && !t.white && !t.black && isStraight(t.curve);
/** The whole light part in its fixed order: shadows and highlights, contrast, white point, black point, curve. Never below black. */
export function toneOf(t: ToneSettings): (v: number) => number {
	const a = 2 ** (t.contrast / 100), c = isStraight(t.curve) ? null : curveOf(t.curve);
	return (v) => {
		let x = highlights(shadows(v, t.shadows / 100), t.highlights / 100);
		if (t.contrast) x = contrast(x, a);
		if (t.white) x = whitePoint(x, t.white / 100);
		if (t.black) x = blackPoint(x, t.black / 100);
		x = Math.max(0, x);
		return c ? c(x) : x;
	};
}
