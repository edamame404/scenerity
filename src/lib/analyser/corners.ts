// An object the visitor marks by its corners: a slanted wall, a road, a band of reflections. Pure geometry in shares of the photo, from 0 to 1. No DOM.
import type { Box } from './core.ts';
type XY = [x: number, y: number];
export const MOST = 12, LEAST = 3;

/** The area with a sign: which way round the corners go. */
const signed = (p: XY[]) => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
export const areaOf = (p: XY[]) => Math.abs(signed(p));
/** The middle of the area. Corners that lie on one line have no area, and their average is used. */
export function middleOf(p: XY[]): XY {
	const s = signed(p), mean: XY = [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]; if (Math.abs(s) < 1e-6) return mean;
	let x = 0, y = 0; p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % p.length], k = a * d - c * b; x += (a + c) * k; y += (b + d) * k; });
	const m: XY = [x / (6 * s), y / (6 * s)], b = boxAround(p); return m[0] >= b[0] && m[0] <= b[2] && m[1] >= b[1] && m[1] <= b[3] ? m : mean;       // lines that cross each other can throw the middle far outside
}
export const boxAround = (p: XY[]): Box => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
export function inside(p: XY[], [x, y]: XY): boolean {
	let is = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) is = !is; } return is;
}
/** The part of the object that lies in a box. */
export function within(p: XY[], b: Box): XY[] {
	const cut = (list: XY[], k: 0 | 1, at: number, up: boolean) => list.flatMap((q, i): XY[] => {
		const n = list[(i + 1) % list.length], a = up ? q[k] >= at : q[k] <= at, z = up ? n[k] >= at : n[k] <= at, m = () => { const s = (at - q[k]) / (n[k] - q[k]); return [q[0] + s * (n[0] - q[0]), q[1] + s * (n[1] - q[1])] as XY; };
		return a ? (z ? [n] : [m()]) : z ? [m(), n] : [];
	});
	return cut(cut(cut(cut(p, 0, b[0], true), 0, b[2], false), 1, b[1], true), 1, b[3], false);
}
/** Boxes that together cover the object closely, so that a place beside a slanted object counts as free. */
export function strips(p: XY[], n = 8): Box[] {
	const [x0, y0, x1, y1] = boxAround(p), wide = x1 - x0 >= y1 - y0, list: Box[] = [];
	for (let i = 0; i < n; i++) { const s = (i / n), e = (i + 1) / n, q = within(p, wide ? [x0 + s * (x1 - x0), y0, x0 + e * (x1 - x0), y1] : [x0, y0 + s * (y1 - y0), x1, y0 + e * (y1 - y0)]); if (q.length > 2 && areaOf(q) > 1e-7) list.push(boxAround(q)); }
	return list;
}
/** Where a new corner goes when there is no better place: the middle of the longest side. `w` and `h` are the size of the photo. */
export function longest(p: XY[], w: number, h: number): number {
	const l = p.map((q, i) => { const n = p[(i + 1) % p.length]; return Math.hypot((n[0] - q[0]) * w, (n[1] - q[1]) * h); }); return l.indexOf(Math.max(...l));
}
/** Whether two sides that are not neighbours cross each other. */
export function crosses(p: XY[]): boolean {
	const turnTo = (a: XY, b: XY, c: XY) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), n = p.length;
	for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (!i && j === n - 1) continue; const a = p[i], b = p[i + 1], c = p[j], d = p[(j + 1) % n]; if (turnTo(a, b, c) * turnTo(a, b, d) < 0 && turnTo(c, d, a) * turnTo(c, d, b) < 0) return true; }
	return false;
}
/** All corners lie on one line, or nearly, so there is nothing between them. */
export function flat(p: XY[]): boolean { const b = boxAround(p); return areaOf(p) < 1e-4 || b[2] - b[0] < 0.005 || b[3] - b[1] < 0.005; }
/** The same corners in an order in which no sides cross: around their common middle. */
export function untwist(p: XY[]): XY[] {
	const x = p.reduce((a, q) => a + q[0], 0) / p.length, y = p.reduce((a, q) => a + q[1], 0) / p.length, angle = (q: XY) => Math.atan2(q[1] - y, q[0] - x); return [...p].sort((a, b) => angle(a) - angle(b));
}
