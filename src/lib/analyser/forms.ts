// The forms in a photo that carry its composition: round things (circles and ovals), long smooth curves, and closed outlines of four straight sides.
// Two sources of edges, one way of reading them:
//   without a download   the thin edges that lines.ts also uses (Canny and Devernay)
//   with TEED            a drawing of the outlines made by a small neural network: X. Soria, Y. Li, M. Rouhani, A. Sappa, "Tiny and Efficient Model for the Edge Detection Generalization", 2023 (MIT).
//                        It leaves out most of grass, water and cloth, so more true forms are found for the same number of false ones
// What is done with the edges is from published methods:
//   crest of a drawn stroke   C. Steger, "An unbiased detector of curvilinear structures", 1998
//   corner points of a chain  U. Ramer, 1972
//   ellipse through points    A. Fitzgibbon, M. Pilu and R. Fisher, 1999, in the stable form of R. Halir and J. Flusser, 1998
//   kept or dropped           D. Cox, 1958: logistic regression. The weights come from finds in 190 photos that were marked true or false by eye, and hold up when they are fitted on one half of the photos and counted on the other
//   pairs of arcs, joining of curves, outlines: our own
// Pure functions, no DOM. The numbers that decide what is kept stay inside: the page gets forms, not marks for them.
import { findLines } from './lines.ts';
import { blur, gray, shrink, type Rgb } from './maps.ts';

/** cx is a share of the width and cy of the height; rx and ry are shares of the LONGER side, so a circle has rx = ry in any frame. angle: of rx, degrees clockwise from the horizontal, 0..180.
 *  inside: how much of the outline lies in the frame, 0..1. */
export interface Round { cx: number; cy: number; rx: number; ry: number; angle: number; inside: number }
/** Points along the curve, x a share of the width and y of the height; length is a share of the longer side. */
export interface Curve { points: Point[]; length: number }
/** The four corners in order. */
export interface Outline { points: Point[] }
export type Point = [x: number, y: number];
/** Largest or longest first. Nothing here says which form matters more. */
export interface Forms { rounds: Round[]; curves: Curve[]; outlines: Outline[] }
/** Outlines drawn by TEED, 0..1, at the working size. */
export interface Drawing { w: number; h: number; d: Float32Array }

const SIZE = 640;       // longer side of the picture that is searched, px

// ---------- the drawing ----------
const sizeOf = ({ w, h }: Rgb) => { const s = Math.min(1, SIZE / Math.max(w, h)); return { w: Math.round(w * s), h: Math.round(h * s) }; };

/** What TEED takes: red, green and blue planes, 0..255, both sides a multiple of 8 (the last row and column are repeated). */
export function teedInput(photo: Rgb): { data: Float32Array; dims: [number, number, number, number] } {
	const { w, h } = sizeOf(photo), W = Math.ceil(w / 8) * 8, H = Math.ceil(h / 8) * 8, small = shrink(photo.d, photo.w, photo.h, 3, w, h), data = new Float32Array(3 * W * H);
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) data[(c * H + y) * W + x] = small[(Math.min(y, h - 1) * w + Math.min(x, w - 1)) * 3 + c];
	return { data, dims: [1, 3, H, W] };
}
/** What TEED gives back, cut to the picture and set to 0 where nothing is drawn (its own empty paper is 0.4378). */
export function teedDrawing(photo: Rgb, out: Float32Array): Drawing {
	const { w, h } = sizeOf(photo), W = Math.ceil(w / 8) * 8, d = new Float32Array(w * h), empty = 0.4378;
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = Math.max(0, (out[y * W + x] - empty) / (1 - empty));
	return { w, h, d };
}
/** The part of an onnxruntime-web session that is used here. */
export interface Net<T> { run(feeds: Record<string, T>): Promise<Record<string, { data: unknown }>> }
/** Runs TEED. The session and the tensor maker come from the caller: drawOutlines(photo, session, (d, dims) => new ort.Tensor('float32', d, dims)). */
export async function drawOutlines<T>(photo: Rgb, session: Net<T>, tensor: (d: Float32Array, dims: number[]) => T): Promise<Drawing> {
	const { data, dims } = teedInput(photo), out = await session.run({ rgb: tensor(data, dims) });
	return teedDrawing(photo, out.edge.data as Float32Array);
}

// ---------- the way in ----------
/** Forms in a photo. With a drawing from TEED more of them are found; without one nothing has to be downloaded. */
export function findForms(photo: Rgb, drawing?: Drawing): Forms {
	const { w, h } = sizeOf(photo), g = shrink(gray(photo), photo.w, photo.h, 1, w, h), thin = edgesOf(g, w, h), own = { E: thin, chains: chainsOf(thin), by: BY.edges };
	const from = [own]; if (drawing) { const E = crestsOf(drawing); from.unshift({ E, chains: chainsOf(E), by: BY.drawing }); }
	// the two sources see different round things: what the photo's own edges add to the drawing is taken too
	const rounds = from.flatMap((s) => roundsOf(s.E, s.chains, s.by.round)).filter((r, i, all) => !all.slice(0, i).some((q) => alike(q, r, w, h))).sort((a, b) => b.rx * b.ry - a.rx * a.ry), curves = curvesOf(from.flatMap((s) => pathsOf(s.E, s.chains, s.by.curve)), rounds, w, h);
	return { rounds: notMany(rounds), curves: curves.slice(0, MOST), outlines: outlinesOf(thin, g) };
}

const MOST = 8;         // forms of a kind; more of them hide the photo
/** Largest first. A small round thing counts when there are few of them; the dimples of a golf ball or the digits of a sign would only cover the larger ones. */
const notMany = (all: Round[]) => all.filter((r) => all.length < 4 || (r.rx + r.ry) / 2 >= 0.035).slice(0, MOST);
/** Rims and shadows of one thing share a centre and a size. */
function alike(a: Round, b: Round, w: number, h: number) {
	const long = Math.max(w, h), p = Math.sqrt(a.rx * a.ry), q = Math.sqrt(b.rx * b.ry);
	return Math.hypot((a.cx - b.cx) * w, (a.cy - b.cy) * h) / long < 0.35 * Math.max(p, q) && Math.abs(Math.log(p / q)) < 0.4;
}

/** Points on the outline of a round form, in shares of the frame, for drawing it. */
export function roundPoints(r: Round, w: number, h: number, n = 72): Point[] {
	const long = Math.max(w, h), t = r.angle * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
	return Array.from({ length: n }, (_, i): Point => { const f = i / n * 2 * Math.PI, u = r.rx * long * Math.cos(f), v = r.ry * long * Math.sin(f); return [r.cx + (u * c - v * s) / w, r.cy + (u * s + v * c) / h]; });
}

/** Weights of the logistic rule for each source, and how sure it has to be. */
interface Rule { w: number[]; b: number; least: number }
const BY: Record<'drawing' | 'edges', { round: Rule; curve: Rule }> = {
	// round: log of the size, log of rx / ry, share of the outline seen, mean tilt of the edges against it, log of the number of pieces, share that chance would give
	// curve: log of the largest turn one way, its share of all turns, share of the turns in the busiest tenth, waviness in px
	drawing: { round: { w: [0.23, -3.05, 14.91, -0.34, 1.63, -10], b: -6.85, least: 0.55 }, curve: { w: [1.43, 1.57, -13.85, -2.82], b: -1.47, least: 0.65 } },
	edges: { round: { w: [0.64, -2.18, 12.89, -0.42, 1.02, 0.25], b: -3.07, least: 0.6 }, curve: { w: [1.65, 0.59, -7.54, -3.36], b: -3.46, least: 0.4 } },
};
const passes = (r: Rule, v: number[]) => v.reduce((s, x, i) => s + x * r.w[i], r.b) >= r.least;

// ---------- thin edges ----------
/** X and Y: the place of an edge point between pixels, 0 = none; (tx, ty): the way the edge runs; id: the chain it belongs to. In a photo the brighter side is always on the same hand (polar); in a drawing there is none. */
interface Edges { polar: boolean; w: number; h: number; X: Float32Array; Y: Float32Array; tx: Float32Array; ty: Float32Array; mag: Float32Array; id: Int32Array; list: number[] }

/** The same thin edges as in lines.ts: blur, gradient, ridge, a parabola across it. */
function edgesOf(src: Float32Array, w: number, h: number): Edges {
	const n = w * h, g = blur(src, w, h, 1.5), tx = new Float32Array(n), ty = new Float32Array(n), mag = new Float32Array(n), X = new Float32Array(n), Y = new Float32Array(n), list: number[] = [];
	for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
		const gx = (g[i + 1] - g[i - 1]) / 2, gy = (g[i + w] - g[i - w]) / 2, m = Math.sqrt(gx * gx + gy * gy);
		if (m >= 1) { mag[i] = m; tx[i] = -gy / m; ty[i] = gx / m; }
	}
	for (let y = 2; y < h - 2; y++) for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) {
		const m = mag[i], steep = Math.abs(ty[i]) >= Math.abs(tx[i]), s = steep ? 1 : w, a = mag[i - s], b = mag[i + s];
		if (!m || m <= a || m < b) continue;
		const d = (a - b) / (2 * (a - 2 * m + b));
		X[i] = steep ? x + d : x; Y[i] = steep ? y : y + d; list.push(i);
	}
	return { polar: true, w, h, X, Y, tx, ty, mag, id: new Int32Array(n), list };
}

/** Thin edges on a drawing: the crest of each stroke. */
function crestsOf({ d: draw, w, h }: Drawing): Edges {
	const n = w * h, g = blur(draw, w, h, 1), tx = new Float32Array(n), ty = new Float32Array(n), mag = new Float32Array(n), X = new Float32Array(n), Y = new Float32Array(n), list: number[] = [];
	for (let y = 2; y < h - 2; y++) for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) {
		if (g[i] < 0.15) continue;
		const gx = (g[i + 1] - g[i - 1]) / 2, gy = (g[i + w] - g[i - w]) / 2, xx = g[i + 1] - 2 * g[i] + g[i - 1], yy = g[i + w] - 2 * g[i] + g[i - w], xy = (g[i + w + 1] - g[i + w - 1] - g[i - w + 1] + g[i - w - 1]) / 4;
		const t = Math.atan2(2 * xy, xx - yy) / 2, c = Math.cos(t), s = Math.sin(t), l1 = xx * c * c + 2 * xy * c * s + yy * s * s, l2 = xx + yy - l1, first = l1 < l2, nx = first ? c : -s, ny = first ? s : c, l = Math.min(l1, l2);
		if (l >= -1e-4) continue;
		const d = -(gx * nx + gy * ny) / l; if (Math.abs(d * nx) > 0.6 || Math.abs(d * ny) > 0.6) continue;
		X[i] = x + d * nx; Y[i] = y + d * ny; tx[i] = -ny; ty[i] = nx; mag[i] = g[i] * 10; list.push(i);
	}
	return { polar: false, w, h, X, Y, tx, ty, mag, id: new Int32Array(n), list };
}

/** Chains of edge points. Every point has two ends, along its edge and against it; two ends link when each is the best the other can find.
 *  Where the bright side is known (polar), the two points must also have it on the same hand. */
function chainsOf(E: Edges): number[][] {
	const { w, h, X, Y, tx, ty, list, polar } = E, n = w * h, cosTurn = Math.cos((polar ? 25 : 35) * Math.PI / 180), link = new Int32Array(2 * n), done = new Uint8Array(n), chains: number[][] = [];
	// an end is numbered 2 i for "along" and 2 i + 1 for "against"
	const pick = (i: number, side: number) => {
		const dir = side ? -1 : 1; let best = 0, cost = Infinity;
		for (let r = 1; r <= 2 && !best; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
			const j = i + v * w + u; if (!X[j] || Math.max(Math.abs(u), Math.abs(v)) < r) continue;
			const dx = X[j] - X[i], dy = Y[j] - Y[i], ahead = (dx * tx[i] + dy * ty[i]) * dir, aside = Math.abs(dy * tx[i] - dx * ty[i]), same = tx[i] * tx[j] + ty[i] * ty[j];
			if (ahead > 0.2 && aside <= ahead && ahead + 2 * aside < cost && (polar ? same : Math.abs(same)) > cosTurn) { cost = ahead + 2 * aside; best = 2 * j + (same > 0 ? 1 - side : side); }
		}
		return best;
	};
	for (const i of list) { link[2 * i] = pick(i, 0); link[2 * i + 1] = pick(i, 1); }
	const over = (e: number) => (link[e] && link[link[e]] === e ? link[e] : 0);        // the end across the gap, or none
	for (const s of list) {
		if (done[s]) continue;
		let e = 2 * s + 1; for (let q = over(e); q && q >> 1 !== s; q = over(e)) e = q ^ 1;       // back to where the chain begins
		const c: number[] = []; e ^= 1;
		for (;;) { const i = e >> 1; if (done[i]) break; done[i] = 1; c.push(i); const q = over(e); if (!q) break; e = q ^ 1; }
		if (c.length >= 6) { chains.push(c); for (const i of c) E.id[i] = chains.length; }
	}
	return chains;
}

// ---------- round forms ----------
interface Ell { x: number; y: number; a: number; b: number; t: number }
const M = 15;
/** Sums of the powers of x and y up to the fourth, enough to fit an ellipse; two groups of points add up by adding their sums. */
function moments(E: Edges, c: number[], ox: number, oy: number, k: number) {
	const m = new Float64Array(M);
	for (const i of c) {
		const x = (E.X[i] - ox) * k, y = (E.Y[i] - oy) * k, xx = x * x, yy = y * y, xy = x * y;
		m[0] += xx * xx; m[1] += xx * xy; m[2] += xx * yy; m[3] += xy * yy; m[4] += yy * yy; m[5] += xx * x; m[6] += xx * y; m[7] += x * yy; m[8] += yy * y; m[9] += xx; m[10] += xy; m[11] += yy; m[12] += x; m[13] += y; m[14] += 1;
	}
	return m;
}
function inv3(a: number[]): number[] | null {
	const c0 = a[4] * a[8] - a[5] * a[7], c1 = a[5] * a[6] - a[3] * a[8], c2 = a[3] * a[7] - a[4] * a[6], d = a[0] * c0 + a[1] * c1 + a[2] * c2;
	if (Math.abs(d) < 1e-18) return null;
	return [c0 / d, (a[2] * a[7] - a[1] * a[8]) / d, (a[1] * a[5] - a[2] * a[4]) / d, c1 / d, (a[0] * a[8] - a[2] * a[6]) / d, (a[2] * a[3] - a[0] * a[5]) / d, c2 / d, (a[1] * a[6] - a[0] * a[7]) / d, (a[0] * a[4] - a[1] * a[3]) / d];
}
const mul3 = (a: number[], b: number[]) => { const o = new Array<number>(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };

/** Least squares over ellipses only: A. Fitzgibbon, M. Pilu, R. Fisher, 1999, in the stable form of R. Halir and J. Flusser, 1998. */
function ellipseFrom(m: Float64Array, ox: number, oy: number, k: number): Ell | null {
	const S1 = [m[0], m[1], m[2], m[1], m[2], m[3], m[2], m[3], m[4]], S2 = [m[5], m[6], m[9], m[6], m[7], m[10], m[7], m[8], m[11]], S3 = [m[9], m[10], m[12], m[10], m[11], m[13], m[12], m[13], m[14]];
	const I = inv3(S3); if (!I) return null;
	const S2t = [S2[0], S2[3], S2[6], S2[1], S2[4], S2[7], S2[2], S2[5], S2[8]], T = mul3(I, S2t).map((v) => -v), Q = mul3(S2, T).map((v, i) => v + S1[i]);
	const A = [Q[6] / 2, Q[7] / 2, Q[8] / 2, -Q[3], -Q[4], -Q[5], Q[0] / 2, Q[1] / 2, Q[2] / 2];
	// real eigenvalues of A: roots of its characteristic polynomial
	const tr = A[0] + A[4] + A[8], mi = A[0] * A[4] - A[1] * A[3] + A[0] * A[8] - A[2] * A[6] + A[4] * A[8] - A[5] * A[7], de = A[0] * (A[4] * A[8] - A[5] * A[7]) - A[1] * (A[3] * A[8] - A[5] * A[6]) + A[2] * (A[3] * A[7] - A[4] * A[6]);
	const p = mi - tr * tr / 3, q = -2 * tr ** 3 / 27 + tr * mi / 3 - de, D = q * q / 4 + p ** 3 / 27, roots: number[] = [];
	if (D > 0) { const s = Math.sqrt(D); roots.push(Math.cbrt(-q / 2 + s) + Math.cbrt(-q / 2 - s) + tr / 3); }
	else { const r = Math.sqrt(-p / 3), f = Math.acos(Math.max(-1, Math.min(1, r ? -q / (2 * r ** 3) : 1))); for (let i = 0; i < 3; i++) roots.push(2 * r * Math.cos((f + 2 * Math.PI * i) / 3) + tr / 3); }
	let v: number[] | null = null, top = 0;
	for (const l of roots) {
		const r = [[A[0] - l, A[1], A[2]], [A[3], A[4] - l, A[5]], [A[6], A[7], A[8] - l]]; let best = [0, 0, 0], len = 0;
		for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) { const a = r[i], b = r[j], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n = Math.hypot(c[0], c[1], c[2]); if (n > len) { len = n; best = c; } }
		if (!len) continue; best = best.map((c) => c / len);
		const e = 4 * best[0] * best[2] - best[1] * best[1]; if (e > top) { top = e; v = best; }
	}
	if (!v) return null;
	const [a, b, c] = v, d = T[0] * a + T[1] * b + T[2] * c, e = T[3] * a + T[4] * b + T[5] * c, f = T[6] * a + T[7] * b + T[8] * c, N = b * b - 4 * a * c;
	const x = (2 * c * d - b * e) / N, y = (2 * a * e - b * d) / N, u = 2 * (a * e * e + c * d * d - b * d * e + N * f), g = Math.sqrt((a - c) ** 2 + b * b), r1 = u * (a + c + g), r2 = u * (a + c - g);
	if (!(r1 > 0) || !(r2 > 0)) return null;
	const A1 = -Math.sqrt(r1) / N, B1 = -Math.sqrt(r2) / N, th = Math.atan2(-b, c - a) / 2;
	const big = A1 >= B1; return { x: x / k + ox, y: y / k + oy, a: (big ? A1 : B1) / k, b: (big ? B1 : A1) / k, t: big ? th : th + Math.PI / 2 };
}

interface Seen { seen: number; hole: number; strength: number; inside: number; lean: number; parts: number; pts: number[]; n: number }
/** Walks along the ellipse and asks at each step whether an edge runs there the same way: the share of steps with one (seen), the longest stretch without (hole), the mean tilt (lean), the number of pieces it is made of (parts). */
function look(E: Edges, e: Ell, tol: number): Seen {
	const { w, h, X, Y, tx, ty, mag, polar } = E, c = Math.cos(e.t), s = Math.sin(e.t), per = Math.PI * (3 * (e.a + e.b) - Math.sqrt((3 * e.a + e.b) * (e.a + 3 * e.b))), n = Math.max(24, Math.min(360, Math.round(per / 2)));
	// equal steps along the outline, not equal angles
	const T: number[] = []; { const K = n * 3, cum = [0]; let px = e.a, py = 0; for (let i = 1; i <= K; i++) { const f = i / K * 2 * Math.PI, x = e.a * Math.cos(f), y = e.b * Math.sin(f); cum.push(cum[i - 1] + Math.hypot(x - px, y - py)); px = x; py = y; } let j = 0; for (let i = 0; i < n; i++) { const at = (i + 0.5) / n * cum[K]; while (cum[j + 1] < at) j++; T.push((j + (at - cum[j]) / (cum[j + 1] - cum[j])) / K * 2 * Math.PI); } }
	const hit = new Int32Array(n), side = new Int8Array(n), bins = new Uint8Array(n), off = new Float32Array(n); let ins = 0, br = 0, dk = 0;
	const r = Math.ceil(tol);
	for (let q = 0; q < n; q++) {
		const u = e.a * Math.cos(T[q]), v = e.b * Math.sin(T[q]); let nx = u / (e.a * e.a), ny = v / (e.b * e.b); const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
		const x = e.x + c * u - s * v, y = e.y + s * u + c * v, ox = c * nx - s * ny, oy = s * nx + c * ny;
		if (x < 3 || y < 3 || x >= w - 3 || y >= h - 3) { hit[q] = -1; continue; }
		ins++; let near = tol, best = 0, sg = 0;
		for (let k = -r; k <= r; k++) {
			const i = Math.round(y + k * oy) * w + Math.round(x + k * ox); if (!X[i]) continue;
			const d = Math.abs((X[i] - x) * ox + (Y[i] - y) * oy); if (d > near) continue;
			const al = tx[i] * -oy + ty[i] * ox; if (Math.abs(al) < R.cos) continue;
			near = d; best = i; off[q] = Math.acos(Math.min(1, Math.abs(al))) * 180 / Math.PI; sg = !polar || (ty[i] * ox - tx[i] * oy) < 0 ? 1 : -1;      // the bright side inside: 1
		}
		if (best) { hit[q] = best; side[q] = sg; if (sg > 0) br++; else dk++; }
	}
	const light = br >= dk ? 1 : -1, ids = new Map<number, number>(), pts: number[] = []; let k = 0, m = 0, last = 0, tilt = 0;
	for (let q = 0; q < n; q++) if (hit[q] > 0 && side[q] === light) { bins[q] = 1; k++; m += mag[hit[q]]; tilt += off[q]; ids.set(E.id[hit[q]], (ids.get(E.id[hit[q]]) ?? 0) + 1); if (hit[q] !== last) pts.push(last = hit[q]); } else if (hit[q] < 0) bins[q] = 2;
	// the longest stretch with nothing on it, as a share of the outline that lies in the frame
	let run = 0, hole = 0; for (let q = 0; q < 2 * n; q++) { const b = bins[q % n]; if (b === 0) { run++; hole = Math.max(hole, run); } else if (b === 1) run = 0; }
	return { seen: ins ? k / ins : 0, hole: ins ? Math.min(1, hole / ins) : 1, strength: k ? m / k : 0, inside: ins / n, lean: k ? tilt / k : 90, parts: k ? k * k / [...ids.values()].reduce((a, b) => a + b * b, 0) : 99, pts, n };
}

interface Arc { c: number[]; m: Float64Array; turn: number; sign: number; mx: number; my: number; nx: number; ny: number; x0: number; y0: number; x1: number; y1: number; len: number }

/** Corner points of a chain: U. Ramer, 1972. */
function ramer(E: Edges, c: number[], tol: number): number[] {
	const { X, Y } = E, keep = new Uint8Array(c.length); keep[0] = keep[c.length - 1] = 1;
	const st: [number, number][] = [[0, c.length - 1]];
	while (st.length) {
		const [p, q] = st.pop()!; if (q - p < 2) continue;
		const ax = X[c[p]], ay = Y[c[p]], dx = X[c[q]] - ax, dy = Y[c[q]] - ay, L = Math.hypot(dx, dy); let far = 0, at = 0;
		for (let k = p + 1; k < q; k++) { const u = X[c[k]] - ax, v = Y[c[k]] - ay, d = L > 1 ? Math.abs(u * dy - v * dx) / L : Math.hypot(u, v); if (d > far) { far = d; at = k; } }
		if (far > tol) { keep[at] = 1; st.push([p, at], [at, q]); }
	}
	const out: number[] = []; keep.forEach((v, i) => { if (v) out.push(i); }); return out;
}

const R = {
	tol: 1,         // how far a chain may lie from its polygon, px
	minTurn: 25,    // smallest turn of an arc worth a try, degrees
	minLen: 14,     // its shortest length, px
	corner: 50,     // a sharper turn ends an arc, degrees
	single: 100,    // an arc that turns this much is tried alone, degrees
	resid: 1.1,     // how far an arc may lie from the ellipse through it, px
	small: 0.022, large: 0.75, flat: 4.5,       // mean radius as a share of the longer side; rx / ry
	seen: 0.5, hole: 0.4, inside: 0.45,         // least and most of the outline before the rule is asked
	light: 2.5,     // weakest mean edge
	cos: Math.cos(18 * Math.PI / 180),
};

function roundsOf(E: Edges, chains: number[][], rule: Rule): Round[] {
	const { w, h, X, Y } = E, long = Math.max(w, h), ox = w / 2, oy = h / 2, k = 2 / long, deg = 180 / Math.PI, arcs: Arc[] = [];
	const off = (e: Ell, i: number) => { const c = Math.cos(e.t), s = Math.sin(e.t), dx = X[i] - e.x, dy = Y[i] - e.y, u = c * dx + s * dy, v = -s * dx + c * dy, gx = u / (e.a * e.a), gy = v / (e.b * e.b); return Math.abs(u * gx + v * gy - 1) / (2 * Math.hypot(gx, gy) || 1e-9); };
	const resid = (e: Ell, c: number[]) => { let s = 0, n = 0; const st = Math.max(1, Math.floor(c.length / 12)); for (let q = 0; q < c.length; q += st) { s += off(e, c[q]) ** 2; n++; } return Math.sqrt(s / n); };
	const sane = (e: Ell | null): e is Ell => !!e && e.b > R.small * long * 0.6 && Math.sqrt(e.a * e.b) > R.small * long && e.a < R.large * long && e.a / e.b < R.flat && e.x > -0.3 * w && e.x < 1.3 * w && e.y > -0.3 * h && e.y < 1.3 * h;
	const add = (c: number[], turn: number, depth: number) => {
		if (c.length < R.minLen || Math.abs(turn) < R.minTurn) return;
		const m = moments(E, c, ox, oy, k), e = ellipseFrom(m, ox, oy, k);
		if ((!e || resid(e, c) > R.resid) && depth < 4) { const v = ramer(E, c, R.tol); let at = 0, L = -1; for (let i = 1; i < v.length; i++) if (v[i] - v[i - 1] > L) { L = v[i] - v[i - 1]; at = i; } walk(c.slice(0, v[at - 1] + 1), depth + 1); walk(c.slice(v[at]), depth + 1); return; }
		const a = c[0], b = c[c.length - 1], mid = c[c.length >> 1], sign = turn > 0 ? 1 : -1, dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy) || 1;
		arcs.push({ c, m, turn: Math.abs(turn), sign, mx: X[mid], my: Y[mid], nx: -dy / l * sign, ny: dx / l * sign, x0: X[a], y0: Y[a], x1: X[b], y1: Y[b], len: c.length });
	};
	const walk = (c: number[], depth: number) => {
		if (c.length < R.minLen) return;
		const v = ramer(E, c, R.tol), dir: number[] = []; for (let i = 1; i < v.length; i++) dir.push(Math.atan2(Y[c[v[i]]] - Y[c[v[i - 1]]], X[c[v[i]]] - X[c[v[i - 1]]]) * deg);
		let from = 0, sum = 0, sg = 0;
		for (let i = 1; i < dir.length; i++) {
			let t = dir[i] - dir[i - 1]; t = ((t + 540) % 360) - 180;
			const s = Math.sign(t);
			if (Math.abs(t) > R.corner || (sg && s !== sg && Math.abs(t) > 4)) { add(c.slice(v[from], v[i] + 1), sum, depth); from = Math.abs(t) > R.corner ? i : i - 1; sum = Math.abs(t) > R.corner ? 0 : t; sg = Math.abs(t) > R.corner ? 0 : s; } else { sum += t; sg ||= Math.abs(t) > 4 ? s : 0; }
		}
		add(c.slice(v[from]), sum, depth);
	};
	for (const c of chains) walk(c, 0);
	arcs.sort((a, b) => b.len - a.len); arcs.length = Math.min(arcs.length, 500);

	const found: { e: Ell; s: Seen; score: number }[] = [], seenKey = new Set<string>();
	const tryOne = (e0: Ell | null) => {
		if (!sane(e0)) return; let e = e0, tol = Math.max(1.5, Math.min(3, 0.03 * e.b)), s = look(E, e, tol);
		if (s.seen < 0.3) return;
		for (let r = 0; r < 4; r++) {
			const n = ellipseFrom(moments(E, s.pts, ox, oy, k), ox, oy, k); if (!sane(n)) break;
			const t = look(E, n, Math.max(1.5, Math.min(2.5, 0.02 * n.b))); if (t.seen * t.n <= s.seen * s.n * 1.001 && r) break; if (t.seen < s.seen * 0.9) break; e = n; s = t;
		}
		const key = [e.x, e.y, e.a, e.b].map((v) => Math.round(v / 2)).join(); if (seenKey.has(key)) return; seenKey.add(key);
		if (s.seen < R.seen || s.hole > R.hole || s.inside < R.inside || s.strength < R.light) return;
		// how often an edge would lie this way here by chance: the share of thin-edge pixels around the form, times the places looked at, times the part of all directions that counts
		const c = Math.cos(e.t), si = Math.sin(e.t), bx = 1.35 * Math.hypot(e.a * c, e.b * si), by = 1.35 * Math.hypot(e.a * si, e.b * c); let area = 0, thin = 0;
		for (let y = Math.max(3, Math.round(e.y - by)); y <= Math.min(h - 4, e.y + by); y++) for (let x = Math.max(3, Math.round(e.x - bx)), i = y * w + x; x <= Math.min(w - 4, e.x + bx); x++, i++) { area++; if (X[i]) thin++; }
		const luck = Math.min(0.9, thin / Math.max(1, area) * 4 * (E.polar ? 0.1 : 0.2));
		if (passes(rule, [Math.log(Math.sqrt(e.a * e.b) / long), Math.log(e.a / e.b), s.seen, s.lean, Math.log(s.parts), luck])) found.push({ e, s, score: s.seen * Math.sqrt(s.n * s.inside) });
	};
	for (const a of arcs) if (a.turn >= R.single) tryOne(ellipseFrom(a.m, ox, oy, k));
	const sum = new Float64Array(M);
	for (let i = 0; i < arcs.length; i++) for (let j = i + 1; j < arcs.length; j++) {
		const a = arcs[i], b = arcs[j]; if (E.polar && a.sign !== b.sign) continue;
		// each lies on the hollow side of the other, and the two together turn enough
		const dx = b.mx - a.mx, dy = b.my - a.my, L = Math.hypot(dx, dy); if (L > 1.4 * long || a.turn + b.turn < 70) continue;
		const ax = b.x0 - a.x0, ay = b.y0 - a.y0; if (ax * a.nx + ay * a.ny < -3 || (b.x1 - a.x0) * a.nx + (b.y1 - a.y0) * a.ny < -3 || dx * a.nx + dy * a.ny < -3) continue;
		if ((a.x0 - b.x0) * b.nx + (a.y0 - b.y0) * b.ny < -3 || (a.x1 - b.x0) * b.nx + (a.y1 - b.y0) * b.ny < -3 || -dx * b.nx - dy * b.ny < -3) continue;
		for (let q = 0; q < M; q++) sum[q] = a.m[q] + b.m[q];
		const e = ellipseFrom(sum, ox, oy, k);
		if (!sane(e) || resid(e, a.c) > R.resid || resid(e, b.c) > R.resid) continue;
		tryOne(e);
	}
	// one form once
	const kept: Round[] = [], tell = (e: Ell, s: Seen): Round => ({ cx: e.x / w, cy: e.y / h, rx: e.a / long, ry: e.b / long, angle: ((e.t * deg % 180) + 180) % 180, inside: s.inside });
	for (const f of found.sort((a, b) => b.score - a.score)) {
		const r = tell(f.e, f.s); if (!kept.some((q) => alike(q, r, w, h))) kept.push(r);
	}
	return kept;
}

// ---------- long smooth curves ----------
const C = {
	corner: 42,                 // a sharper turn cuts a chain, degrees
	gap: 0.04, far: 0.08,       // widest hole to step over, shares of the longer side; far only between long pieces that point at each other
	bendAt: 30,                 // most that the way may change across a hole, degrees
	length: 0.28, main: 20,     // shortest curve, a share of the longer side; its least turn one way, degrees
	sag: 0.045,                 // how far it leaves its chord, a share of the chord
	rough: 1.3, on: 0.72,       // waviness, px; share of it that has an edge under it
	kink: 0.5, lobes: 3,        // most of the turning in a tenth of its length: a corner; most bends: ripples
	turning: 700,               // most degrees of turning per longer side
	great: 0.76, clean: 0.4,    // a curve this long, a share of the longer side, and this smooth, px, is kept without asking the rule
	near: 0.022,                // closer than this two curves are the two sides of one thing
};
/** A curve before the last sort, px. */
interface Path { p: Point[]; length: number }
/** Points at equal steps along a path. */
function even(p: Point[], step: number): Point[] {
	const out: Point[] = [p[0]]; let left = step;
	for (let i = 1; i < p.length; i++) { let [ax, ay] = p[i - 1]; const [bx, by] = p[i]; let d = Math.hypot(bx - ax, by - ay); while (d >= left) { const f = left / d; ax += (bx - ax) * f; ay += (by - ay) * f; out.push([ax, ay]); d -= left; left = step; } left -= d; }
	return out;
}
/** A path smoothed along its length; the two ends stay where they are. */
function ease(p: Point[], s: number): Point[] {
	const n = p.length, r = Math.ceil(s * 2.5), k = Array.from({ length: r + 1 }, (_, i) => Math.exp(-i * i / (2 * s * s)));
	const at = (i: number): Point => i < 0 ? [2 * p[0][0] - p[Math.min(n - 1, -i)][0], 2 * p[0][1] - p[Math.min(n - 1, -i)][1]] : i >= n ? [2 * p[n - 1][0] - p[Math.max(0, 2 * n - 2 - i)][0], 2 * p[n - 1][1] - p[Math.max(0, 2 * n - 2 - i)][1]] : p[i];
	return p.map((_, i) => { let x = 0, y = 0, w = 0; for (let q = -r; q <= r; q++) { const [a, b] = at(i + q), g = k[Math.abs(q)]; x += g * a; y += g * b; w += g; } return [x / w, y / w]; });
}
const wrap = (a: number) => ((a + 540) % 360 + 360) % 360 - 180;

/** Chains cut at corners and joined end to end where they go on; those that are long, bent and smooth. */
function pathsOf(E: Edges, chains: number[][], rule: Rule): Path[] {
	const { w, h, X, Y } = E, long = Math.max(w, h), deg = 180 / Math.PI;
	interface Piece { p: Point[]; ends: [End, End] }
	interface End { x: number; y: number; dx: number; dy: number; piece: number; tail: 0 | 1; to: End | null; best: End | null }
	const pieces: Piece[] = [];
	for (const c of chains) {
		if (c.length < 10) continue;
		const raw: Point[] = c.map((i): Point => [X[i], Y[i]]), s = ease(raw, 2), r = 6, cuts = [0]; let top = 0, at = -1;
		for (let i = r; i < c.length - r; i++) {
			const t = Math.abs(wrap((Math.atan2(s[i + r][1] - s[i][1], s[i + r][0] - s[i][0]) - Math.atan2(s[i][1] - s[i - r][1], s[i][0] - s[i - r][0])) * deg));
			if (t > C.corner && t > top) { top = t; at = i; } if (at >= 0 && (t <= C.corner || i - at > r)) { cuts.push(at); at = -1; top = 0; }
		}
		cuts.push(c.length - 1);
		for (let q = 1; q < cuts.length; q++) {
			const p = s.slice(cuts[q - 1], cuts[q] + 1); if (p.length < 10) continue;
			const id = pieces.length, k = Math.min(p.length - 1, 14), end = (a: Point, b: Point, tail: 0 | 1): End => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return { x: a[0], y: a[1], dx: (a[0] - b[0]) / l, dy: (a[1] - b[1]) / l, piece: id, tail, to: null, best: null }; };
			pieces.push({ p, ends: [end(p[0], p[k], 0), end(p[p.length - 1], p[p.length - 1 - k], 1)] });
		}
	}
	// two ends join when each is the best that the other can reach without a kink
	const ends = pieces.flatMap((p) => p.ends), cell = Math.ceil(C.far * long), cols = Math.ceil(w / cell) + 1, grid = new Map<number, End[]>();
	for (const e of ends) { const k = Math.floor(e.y / cell) * cols + Math.floor(e.x / cell), l = grid.get(k); if (l) l.push(e); else grid.set(k, [e]); }
	for (const e of ends) {
		let cost = Infinity; const gx = Math.floor(e.x / cell), gy = Math.floor(e.y / cell);
		for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) for (const o of grid.get((gy + v) * cols + gx + u) ?? []) {
			if (o.piece === e.piece) continue;
			const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy), reach = Math.min(C.far * long, C.gap * long + 0.2 * Math.min(pieces[e.piece].p.length, pieces[o.piece].p.length)); if (d > reach) continue;
			const a = Math.acos(Math.max(-1, Math.min(1, -(e.dx * o.dx + e.dy * o.dy)))) * deg; if (a > C.bendAt) continue;
			const line = d > C.gap * long ? 0.95 : 0.9; if (d > 3 && ((dx * e.dx + dy * e.dy) / d < line || -(dx * o.dx + dy * o.dy) / d < line)) continue;
			const k = (d + 2) * (1 + a / 12) - 0.02 * Math.min(200, pieces[o.piece].p.length); if (k < cost) { cost = k; e.best = o; }
		}
	}
	for (const e of ends) if (e.best && e.best.best === e) e.to = e.best;
	const used = new Uint8Array(pieces.length), out: Path[] = [];
	for (let s = 0; s < pieces.length; s++) {
		if (used[s]) continue;
		let e = pieces[s].ends[0]; const first = s; for (let q = e.to; q && q.piece !== first; q = e.to) e = pieces[q.piece].ends[1 - q.tail as 0 | 1];
		const path: Point[] = []; let gaps = 0;
		for (let q: End | null = e; q && !used[q.piece];) { const p: Piece = pieces[q.piece]; used[q.piece] = 1; if (path.length) gaps += Math.hypot(path[path.length - 1][0] - q.x, path[path.length - 1][1] - q.y); path.push(...(q.tail ? p.p.slice().reverse() : p.p)); q = p.ends[1 - q.tail as 0 | 1].to; }
		const p = even(path, 3), L = (p.length - 1) * 3; if (L < C.length * long) continue;
		const sm = ease(p, 3.5), wide = ease(p, 7), a = sm[0], b = sm[sm.length - 1], cx = b[0] - a[0], cy = b[1] - a[1], chord = Math.hypot(cx, cy) || 1;
		let sag = 0, off = 0, turn = 0; const dir: number[] = [];
		for (let i = 0; i < sm.length; i++) { sag = Math.max(sag, chord > 0.3 * L ? Math.abs((sm[i][0] - a[0]) * cy - (sm[i][1] - a[1]) * cx) / chord : Math.hypot(sm[i][0] - a[0], sm[i][1] - a[1])); off += Math.hypot(p[i][0] - sm[i][0], p[i][1] - sm[i][1]) ** 2; if (i) dir.push(Math.atan2(wide[i][1] - wide[i - 1][1], wide[i][0] - wide[i - 1][0]) * deg); }
		for (let i = 4; i < dir.length; i += 1) { turn += Math.abs(wrap(dir[i] - dir[i - 4])) / 4; }
		// bends: stretches that turn one way; the sum of turns in the busiest tenth of the path tells a kink from a curve
		const d = dir.map((v, i) => i ? wrap(v - dir[i - 1]) : 0), n10 = Math.max(4, Math.round(d.length / 10)); let lobes = 0, main = 0, sum = 0, peak = 0, all = 0, run = 0;
		for (let i = 0; i < d.length; i++) { if (sum && Math.sign(d[i]) !== Math.sign(sum) && Math.abs(d[i]) > 0.05) { if (Math.abs(sum) >= 6) lobes++; main = Math.max(main, Math.abs(sum)); sum = 0; } sum += d[i]; all += Math.abs(d[i]); run += Math.abs(d[i]) - (i >= n10 ? Math.abs(d[i - n10]) : 0); peak = Math.max(peak, run); }
		if (Math.abs(sum) >= 6) lobes++; main = Math.max(main, Math.abs(sum)); const kink = peak / Math.max(1, all);
		const rough = Math.sqrt(off / p.length);
		if (sag / Math.max(chord, 0.3 * L) < C.sag || rough > C.rough || 1 - gaps / L < C.on || turn / (L / long) > C.turning || turn < 18 || main < C.main || kink >= C.kink || lobes > C.lobes) continue;
		if ((L > C.great * long && rough < C.clean) || passes(rule, [Math.log(main), main / turn, kink, rough])) out.push({ p: sm, length: L / long });
	}
	return out;
}

/** One curve for one thing: the longest stays, and neither its other side nor the outline of a round form is told again. */
function curvesOf(paths: Path[], rounds: Round[], w: number, h: number): Curve[] {
	const near = C.near * Math.max(w, h), kept: { p: Point[]; length: number }[] = [], rims = rounds.map((r) => roundPoints(r, w, h, 180).map(([x, y]): Point => [x * w, y * h]));
	const lies = (p: Point[], on: Point[][]) => p.filter(([x, y]) => on.some((o) => o.some(([u, v]) => Math.abs(u - x) < near && Math.abs(v - y) < near))).length / p.length;
	for (const c of paths.sort((a, b) => b.length - a.length)) if (lies(c.p, kept.map((k) => k.p)) <= 0.6 && lies(c.p, rims) <= 0.7) kept.push(c);
	return kept.map(({ p, length }) => ({ length, points: p.filter((_, i) => i % 4 === 0 || i === p.length - 1).map(([x, y]): Point => [x / w, y / h]) }));
}

// ---------- outlines of four straight sides ----------
const O = {
	lines: 70,                // the longest lines that are tried
	side: 0.06, angle: 18,    // shortest side, a share of the longer side of the photo; sharpest corner, degrees
	area: 0.006,              // smallest outline, a share of the frame
	four: 0.8,                // how much of its weakest side has an edge under it
	seen: 0.8,                // the same for the whole outline
	light: 3, same: 0.85,     // weakest mean edge; the brighter side is inside, or outside, along this much of it
	over: 0.4, most: 6,       // outlines that share more than this are one; most of them in a photo
};
/** Slats, planks and tiles are a pattern, not shapes: an outline goes when another one of about its size stands right next to it, with two corners or more on its sides. */
function alone<T extends { p: Point[] }>(all: T[], long: number): T[] {
	const size = all.map(({ p }) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2);
	const gap = (c: Point, a: Point, b: Point) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + t * dx - c[0], a[1] + t * dy - c[1]); };
	const touch = (p: Point[], q: Point[]) => p.filter((c) => Math.min(...q.map((a, i) => gap(c, a, q[(i + 1) % q.length]))) < 0.02 * long).length >= 2;
	return all.filter((a, i) => !all.some((b, j) => i !== j && Math.max(size[i], size[j]) < 1.5 * Math.min(size[i], size[j]) && (touch(a.p, b.p) || touch(b.p, a.p))));
}
/** Closed outlines on the long straight lines: signs, screens, frames, panes, patches of light. Outlines of three sides were left out: on photos the finder had not seen, none of them was clearly a shape of the photo. */
function outlinesOf(E: Edges, g: Float32Array): Outline[] {
	const { w, h, X, Y, tx, ty, mag } = E, long = Math.max(w, h), cos = Math.cos(12 * Math.PI / 180), off = 2 * long;
	const L = findLines(g, w, h).all.slice(0, O.lines).map(([x1, y1, x2, y2]) => { const l = Math.hypot(x2 - x1, y2 - y1); return { x: x1, y: y1, dx: (x2 - x1) / l, dy: (y2 - y1) / l }; });
	// running sums along every line: steps with an edge that has its brighter side on one hand (a) or on the other (b), and how strong it is (s)
	const run = L.map((l) => {
		const a = new Float32Array(2 * off + 2), b = new Float32Array(2 * off + 2), s = new Float32Array(2 * off + 2);
		for (let t = -off; t <= off; t++) {
			const k = t + off + 1, x = l.x + t * l.dx, y = l.y + t * l.dy; let way = 0, m = 0, near = 1.6;
			if (x >= 4 && y >= 4 && x < w - 4 && y < h - 4) for (let v = -2; v <= 2; v++) for (let u = -1; u <= 1; u++) {
				const i = Math.round(y + v * l.dx + u * l.dy) * w + Math.round(x - v * l.dy + u * l.dx); if (!X[i]) continue;
				const d = Math.abs((X[i] - l.x) * l.dy - (Y[i] - l.y) * l.dx), al = tx[i] * l.dx + ty[i] * l.dy;
				if (d < near && Math.abs(al) > cos) { near = d; way = al; m = mag[i]; }
			}
			a[k] = a[k - 1] + (way > 0 ? 1 : 0); b[k] = b[k - 1] + (way < 0 ? 1 : 0); s[k] = s[k - 1] + m;
		}
		return { a, b, s };
	});
	// at[i n + j]: how far along line i it meets line j, when that is a corner inside the frame
	const n = L.length, at = new Float32Array(n * n).fill(NaN), least = Math.sin(O.angle * Math.PI / 180);
	for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
		const p = L[i], q = L[j], c = p.dx * q.dy - p.dy * q.dx; if (i === j || Math.abs(c) < least) continue;
		const t = ((q.x - p.x) * q.dy - (q.y - p.y) * q.dx) / c, x = p.x + t * p.dx, y = p.y + t * p.dy;
		if (x > -2 && y > -2 && x < w + 2 && y < h + 2) at[i * n + j] = t;
	}
	const side = (i: number, j: number, k: number) => {
		const p = at[i * n + j], q = at[i * n + k]; if (!(Math.abs(p - q) >= O.side * long)) return null;
		const lo = Math.round(Math.min(p, q)) + off + 3, hi = Math.round(Math.max(p, q)) + off - 1, l = hi - lo, r = run[i];
		return { l, a: (r.a[hi] - r.a[lo]) / l, b: (r.b[hi] - r.b[lo]) / l, m: (r.s[hi] - r.s[lo]) / l };
	};
	const found: { p: Point[]; rank: number }[] = [];
	const put = (ids: number[]) => {
		const m = ids.length, need = O.four, p: Point[] = [], s: { l: number; a: number; b: number; m: number }[] = [];
		for (let q = 0; q < m; q++) { const e = side(ids[q], ids[(q + m - 1) % m], ids[(q + 1) % m]); if (!e || Math.max(e.a, e.b) < need) return; s.push(e); }
		for (let q = 0; q < m; q++) { const l = L[ids[q]], t = at[ids[q] * n + ids[(q + 1) % m]]; p.push([l.x + t * l.dx, l.y + t * l.dy]); }
		// the corners go round one way
		let area = 0, turn = 0; for (let q = 0; q < m; q++) { const a = p[q], b = p[(q + 1) % m], c = p[(q + 2) % m], z = Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])); if (turn && z !== turn) return; turn = z; area += a[0] * b[1] - a[1] * b[0]; }
		area = Math.abs(area) / 2 / (w * h); if (area < O.area) return;
		let inn = 0, all = 0, per = 0, light = 0;
		for (let q = 0; q < m; q++) { const l = L[ids[q]], a = p[(q + m - 1) % m], b = p[q], e = s[q]; inn += (((b[0] - a[0]) * l.dx + (b[1] - a[1]) * l.dy) * turn > 0 ? e.a : e.b) * e.l; all += (e.a + e.b) * e.l; per += e.l; light += e.m * e.l; }
		if (all / per >= O.seen && Math.max(inn, all - inn) >= O.same * all && light / per >= O.light) found.push({ p, rank: all / per * area ** 0.25 });
	};
	const meet = (i: number, j: number) => !Number.isNaN(at[i * n + j]);
	for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
		const x: number[] = []; for (let j = i + 1; j < n; j++) if (j !== k && meet(i, j) && meet(k, j)) x.push(j);
		for (let a = 0; a < x.length; a++) for (let b = a + 1; b < x.length; b++) put([i, x[a], k, x[b]]);
	}
	// what two outlines share is counted on a grid of 80 x 80 points
	const cells = (p: Point[]) => { const c = new Uint8Array(6400); for (let i = 0; i < 6400; i++) { const x = (i % 80 + 0.5) / 80 * w, y = (Math.floor(i / 80) + 0.5) / 80 * h; let s = 0, ok = 1; for (let q = 0; q < p.length && ok; q++) { const a = p[q], b = p[(q + 1) % p.length], z = Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])); if (s && z && z !== s) ok = 0; s ||= z; } c[i] = ok; } return c; };
	const kept: { p: Point[]; c: Uint8Array; n: number }[] = [];
	for (const f of found.sort((a, b) => b.rank - a.rank)) {
		if (kept.length === O.most) break;
		const c = cells(f.p), size = c.reduce((a, b) => a + b, 0);
		if (kept.every((k) => { let both = 0; for (let i = 0; i < 6400; i++) both += c[i] & k.c[i]; return both <= O.over * (size + k.n - both); })) kept.push({ p: f.p, c, n: size });
	}
	return alone(kept, long).sort((a, b) => b.n - a.n).map(({ p }) => ({ points: p.map(([x, y]): Point => [x / w, y / h]) }));
}
