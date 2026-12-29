// How the picture moved between two moments of the camera, so the boxes travel with the scene while the subject finder is still busy with an earlier picture. No DOM here.
// The two small grey pictures are laid over each other step by step (Lucas and Kanade 1981, from coarse to fine as in Bouguet 2000) with a shift, a change of size and a turn.
import type { Box } from '../core.ts';

/** A small grey picture and its copies at half and quarter size, the largest first. */
export interface Small { w: number; h: number; g: Float32Array }
/** Where a point goes, in pixels from the middle of the picture: x' = p·x - q·y + x0, y' = q·x + p·y + y0. `aspect` is height : width. The shift is in shares of the picture's width. */
export interface Move { p: number; q: number; x: number; y: number; aspect: number }
export const STILL: Move = { p: 1, q: 0, x: 0, y: 0, aspect: 1 };
export const WIDE = 128;       // long side of the small picture

export function levelsOf(px: ArrayLike<number>, w: number, h: number): Small[] {
	const g = new Float32Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2];
	const out: Small[] = [{ w, h, g: soften(g, w, h) }];
	while (out.length < 3) { const a = out[out.length - 1], W = a.w >> 1, H = a.h >> 1, b = new Float32Array(W * H); if (Math.min(W, H) < 12) break; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = 2 * y * a.w + 2 * x; b[y * W + x] = (a.g[i] + a.g[i + 1] + a.g[i + a.w] + a.g[i + a.w + 1]) / 4; } out.push({ w: W, h: H, g: b }); }
	return out;
}
/** Takes the grain off, which would otherwise be followed as if it were part of the scene. */
function soften(a: Float32Array, w: number, h: number) { const t = new Float32Array(a.length), o = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; t[i] = (a[x ? i - 1 : i] + 2 * a[i] + a[x < w - 1 ? i + 1 : i]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; o[i] = (t[y ? i - w : i] + 2 * t[i] + t[y < h - 1 ? i + w : i]) / 4; } return o; }

/** The move that brings `a` onto `b`, or null when they do not fit together: a fast swing, a covered lens, a plain wall. */
export function moveOf(a: Small[], b: Small[]): Move | null {
	if (a.length !== b.length || a[0].w !== b[0].w || a[0].h !== b[0].h) return null;
	let p = 1, q = 0, tx = 0, ty = 0, fit = 0, flat = 0;       // the shift in pixels of the level at hand
	for (let l = a.length - 1; l >= 0; l--) {
		const { w, h, g } = a[l], G = b[l].g, cx = (w - 1) / 2, cy = (h - 1) / 2, rad = w / 2; if (l < a.length - 1) { tx *= 2; ty *= 2; }
		for (let step = 0; step < 12; step++) {
			const A = new Float64Array(16), r = new Float64Array(4), J = [0, 0, 0, 0]; let n = 0, off = 0, sum = 0, sq = 0;
			for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
				const X = x - cx, Y = y - cy, u = p * X - q * Y + tx + cx, v = q * X + p * Y + ty + cy; if (u < 1 || v < 1 || u >= w - 2 || v >= h - 2) continue;
				const i = v | 0, j = u | 0, fu = u - j, fv = v - i, o = i * w + j, at = (k: number) => (G[k] * (1 - fu) + G[k + 1] * fu) * (1 - fv) + (G[k + w] * (1 - fu) + G[k + w + 1] * fu) * fv;
				const gx = (at(o + 1) - at(o - 1)) / 2, gy = i > 0 && i < h - 2 ? ((G[o + w] - G[o - w]) * (1 - fu) + (G[o + w + 1] - G[o - w + 1]) * fu) / 2 : 0, e = g[y * w + x] - at(o), k = 12 / Math.max(12, Math.abs(e));       // a point that differs a lot, such as something that moves by itself, counts less
				J[0] = gx; J[1] = gy; J[2] = (gx * X + gy * Y) / rad; J[3] = (-gx * Y + gy * X) / rad;
				for (let s = 0; s < 4; s++) { r[s] += k * J[s] * e; for (let t = 0; t < 4; t++) A[s * 4 + t] += k * J[s] * J[t]; }
				n++; off += Math.abs(e); sum += g[y * w + x]; sq += g[y * w + x] ** 2;
			}
			if (n < 0.25 * w * h) return null;
			fit = off / n; flat = Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2));
			for (let s = 0; s < 4; s++) A[s * 5] += 1e-3 * n;
			const d = solve(A, r); if (!d) return null;
			tx += d[0]; ty += d[1]; p += d[2] / rad; q += d[3] / rad;
			if (Math.hypot(d[0], d[1], d[2], d[3]) < 0.02) break;
		}
	}
	if (flat < 4 || fit > 0.45 * flat || p < 0.6 || p > 1.6 || Math.abs(q) > 0.5) return null;
	return { p, q, x: tx / a[0].w, y: ty / a[0].w, aspect: a[0].h / a[0].w };
}
function solve(A: Float64Array, r: Float64Array): number[] | null {
	const n = 4, m = Array.from({ length: n }, (_, i) => [...A.subarray(i * n, i * n + n), r[i]]);
	for (let i = 0; i < n; i++) { let k = i; for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[k][i])) k = j; if (Math.abs(m[k][i]) < 1e-9) return null; [m[i], m[k]] = [m[k], m[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = m[j][i] / m[i][i]; for (let c = i; c <= n; c++) m[j][c] -= f * m[i][c]; } }
	return m.map((x, i) => x[n] / x[i]);
}
/** First `a`, then `b`. */
export const then = (a: Move, b: Move): Move => ({ p: b.p * a.p - b.q * a.q, q: b.q * a.p + b.p * a.q, x: b.p * a.x - b.q * a.y + b.x, y: b.q * a.x + b.p * a.y + b.y, aspect: b.aspect });
/** A point in shares of the picture, after the move. */
export function pointAfter([x, y]: [number, number], m: Move): [number, number] { const X = x - 0.5, Y = (y - 0.5) * m.aspect; return [m.p * X - m.q * Y + m.x + 0.5, (m.q * X + m.p * Y + m.y) / m.aspect + 0.5]; }
/** A box after the move: its middle travels, and its size changes with the distance. It stays upright. */
export function boxAfter(b: Box, m: Move): Box { const [x, y] = pointAfter([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], m), k = Math.hypot(m.p, m.q) / 2, w = (b[2] - b[0]) * k, h = (b[3] - b[1]) * k; return [x - w, y - h, x + w, y + h]; }
