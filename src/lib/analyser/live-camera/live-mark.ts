// A thing the visitor marks on the live picture, followed by its own look. No DOM here, so it runs in Node for checks.
// Each moment the mark goes with the whole scene first, and then its look is laid over the picture at that place and moves it the rest of the way. So it follows a thing that walks, too.
// When the look no longer fits, the mark is lost; the small picture is then searched for it a few times a second, until it is seen again.
import type { Box } from '../core.ts';
import { boxAfter, moveOf, type Move, type Small } from './live-motion.ts';

export const LOOK = 64;       // long side of the small picture of a marked thing
/** `look` is what the thing looked like when it was last seen well, `plain` says that it has no pattern to hold on to, as a white wall. `seen` and `renewed` are times in ms, and `left` is the last moment before it was lost. */
export interface Mark { id: number; box: Box; look: Small[]; plain: boolean; seen: number; renewed: number; searched: number; left: number; lost: boolean }
/** Gives the small picture of a part of the live picture, `LOOK` on its long side. Null where that part is not wholly on the picture. */
export type Cut = (b: Box) => Small[] | null;

const wide = (b: Box) => b[2] - b[0], tall = (b: Box) => b[3] - b[1];
const inside = (b: Box) => b[0] >= -0.002 && b[1] >= -0.002 && b[2] <= 1.002 && b[3] <= 1.002;
/** How much of a box is on the picture, from 0 to 1. */
export const onPicture = (b: Box) => Math.max(0, Math.min(1, b[2]) - Math.max(0, b[0])) * Math.max(0, Math.min(1, b[3]) - Math.max(0, b[1])) / Math.max(1e-9, wide(b) * tall(b));
function light(s: Small) { let a = 0, b = 0; for (const v of s.g) { a += v; b += v * v; } const n = s.g.length; return { mean: a / n, spread: Math.sqrt(Math.max(0, b / n - (a / n) ** 2)) }; }
/** The same picture in the light of another one. A camera brightens and darkens by itself while it moves, and without this the laying over takes that for a change of size. */
function inLightOf(a: Small[], b: Small[]): Small[] { const p = light(a[0]), q = light(b[0]), k = p.spread > 1 ? Math.min(4, Math.max(0.25, q.spread / p.spread)) : 1; return a.map((l) => ({ ...l, g: l.g.map((v) => (v - p.mean) * k + q.mean) })); }
export function markOf(id: number, box: Box, look: Small[], t: number): Mark { return { id, box, look, plain: light(look[0]).spread < 6, seen: t, renewed: t, searched: t, left: t, lost: false }; }

/** Lays the look over the picture at `b`. Null when it does not fit there. `need` is how alike the two have to be, from 0 to 1. */
function fitted(m: Mark, b: Box, cut: Cut, need = 0.75): Box | null {
	if (!inside(b)) return null; const seen = cut(b); if (!seen || seen[0].w !== m.look[0].w || seen[0].h !== m.look[0].h) return null; const now = inLightOf(seen, m.look);
	const d = moveOf(m.look, now); if (!d) return null; const k = Math.hypot(d.p, d.q), w = wide(b), h = tall(b), dx = d.x * w, dy = d.y * h * now[0].w / now[0].h;
	if (k < 0.75 || k > 1.33 || Math.abs(dx) > 0.5 * w || Math.abs(dy) > 0.5 * h || Math.abs(d.q) > 0.35 || like(m.look[0], now[0], d) < need) return null;
	const x = (b[0] + b[2]) / 2 + dx, y = (b[1] + b[3]) / 2 + dy; return [x - w * k / 2, y - h * k / 2, x + w * k / 2, y + h * k / 2];
}
/** How alike two small pictures are once the first has been moved onto the second: 1 is the same pattern, 0 is none. A change of light does not count. */
function like(a: Small, b: Small, d: Move) {
	const cx = (a.w - 1) / 2, cy = (a.h - 1) / 2, tx = d.x * a.w, ty = d.y * a.w; let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0;
	for (let y = 1; y < a.h - 1; y += 2) for (let x = 1; x < a.w - 1; x += 2) {
		const X = x - cx, Y = y - cy, u = Math.round(d.p * X - d.q * Y + tx + cx), v = Math.round(d.q * X + d.p * Y + ty + cy); if (u < 0 || v < 0 || u >= b.w || v >= b.h) continue;
		const p = a.g[y * a.w + x], q = b.g[v * b.w + u]; n++; sa += p; sb += q; aa += p * p; bb += q * q; ab += p * q;
	}
	return n < 20 ? 0 : same(n, sa, sb, aa, bb, ab);
}
const same = (n: number, sa: number, sb: number, aa: number, bb: number, ab: number) => { const va = aa - sa * sa / n, vb = bb - sb * sb / n; return va <= 0 || vb <= n ? 0 : (ab - sa * sb / n) / Math.sqrt(va * vb); };

/** Looks for a mark in the whole small picture, at five sizes. Null when nothing there is like it, or when two places are as much like it. */
export function find(m: Mark, all: Small): Box | null {
	const a = m.look[0], places: { s: number; b: Box }[] = [];
	for (const k of [0.7, 0.84, 1, 1.19, 1.42]) {
		const w = Math.round(wide(m.box) * all.w * k), h = Math.round(tall(m.box) * all.h * k); if (w < 7 || h < 7 || w > all.w || h > all.h) continue;
		// the place is counted in whole points, while the box keeps its own sides: with others its look could not be laid over it
		const p = Math.min(0.5, wide(m.box) * k / 2), q = Math.min(0.5, tall(m.box) * k / 2), sized = (x: number, y: number): Box => { const cx = Math.min(1 - p, Math.max(p, x)), cy = Math.min(1 - q, Math.max(q, y)); return [cx - p, cy - q, cx + p, cy + q]; };
		// up to 14 by 14 points of the look, read at the size asked for
		const nx = Math.min(14, w), ny = Math.min(14, h), pts: [number, number, number][] = []; let sa = 0, aa = 0;
		for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = (i + 0.5) / nx, v = (j + 0.5) / ny, p = a.g[Math.min(a.h - 1, Math.floor(v * a.h)) * a.w + Math.min(a.w - 1, Math.floor(u * a.w))]; pts.push([Math.floor(u * w), Math.floor(v * h), p]); sa += p; aa += p * p; }
		const at = (x: number, y: number) => { let sb = 0, bb = 0, ab = 0; for (const [i, j, p] of pts) { const q = all.g[(y + j) * all.w + x + i]; sb += q; bb += q * q; ab += p * q; } return same(pts.length, sa, sb, aa, bb, ab); };
		for (let y = 0; y + h <= all.h; y += 2) for (let x = 0; x + w <= all.w; x += 2) { const s = at(x, y); if (s > 0.7) places.push({ s, b: sized((x + w / 2) / all.w, (y + h / 2) / all.h) }); }
	}
	places.sort((p, q) => q.s - p.s); const top = places[0]; if (!top) return null;
	const far = places.find((p) => Math.abs(p.b[0] + p.b[2] - top.b[0] - top.b[2]) > wide(top.b) || Math.abs(p.b[1] + p.b[3] - top.b[1] - top.b[3]) > tall(top.b));
	return far && far.s > top.s - 0.04 ? null : top.b;
}

/** One step of following: `m` is how the scene moved since the last one, null when that is not known, `all` the small picture as it is now. */
export function onward(k: Mark, m: Move | null, all: Small[] | null, cut: Cut, t: number): Mark {
	if (k.lost) {
		if (!all || t - k.searched < 350) return k; const b = find(k, all[0]), at = b && fitted(k, b, cut, 0.85);       // a lost thing could be anywhere, so it has to fit better than one that is followed
		return at ? { ...k, box: at, lost: false, seen: t, renewed: t, searched: t } : { ...k, searched: t };
	}
	const box = m ? boxAfter(k.box, m) : k.box, here: Mark = { ...k, box, left: t };
	if (k.plain) return m || t - k.seen < 1500 ? { ...here, seen: m ? t : k.seen, lost: onPicture(box) < 0.1 } : { ...here, lost: true };       // nothing to hold on to: it goes with the scene alone
	const at = fitted(k, box, cut); if (at) { const next = { ...here, box: at, seen: t }; if (t - k.renewed > 1500) { const l = cut(at); if (l) { next.look = l; next.renewed = t; } } return next; }
	// at the edge the look is cut off, so for a moment the scene alone carries the mark; within the picture the look has to fit
	return { ...here, searched: t, lost: onPicture(box) < 0.1 || t - k.seen > (inside(box) ? 1000 : 6000) };
}
