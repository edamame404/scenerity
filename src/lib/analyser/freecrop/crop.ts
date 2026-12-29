// The geometry of a crop made by hand. No DOM and no scores: it runs in Node as it is.
// The crop is kept in whole pixels of the frame on screen (the turned photo), so what the page shows is what cut.ts saves.
// What the visitor made is remembered on the photo as shot (`Hold`), so turning the photo and trying other shapes never wears it down.
import type { Box } from '../core.ts';
import { guides, METHODS, SHAPES, type Crop, type Method } from '../crops.ts';
import { frameOf, fromFrame, toFrame } from '../cut.ts';

/** A crop in whole pixels of the frame. */
export interface Px { x: number; y: number; w: number; h: number }
/** The part of the crop that is taken hold of: a side, a corner, or all of it. */
export type Grip = 'move' | 'n' | 'e' | 's' | 'w' | 'nw' | 'ne' | 'se' | 'sw';
/** The crop as the visitor left it: its centre in shares of the photo as shot, its size in pixels. */
export interface Hold { at: [number, number]; w: number; h: number }
/** The photo and its turn, in degrees counter-clockwise. */
export interface Shot { w: number; h: number; turn: number }
/** 'free', or an id from SHAPES. */
export type Lock = string;
/** The lines of one method over the crop. `fx` and `fy` say where the centre of the spiral lies: left with fx, above with fy. */
export interface Grid { method: Method; fx: boolean; fy: boolean }

const clip = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
/** The smallest crop, side by side: `w` for the width and `h` for the height. */
export interface Least { w: number; h: number }
/** Each side of a crop can go down to a twentieth of the same side of the frame, so a very long and thin photo can be cut both ways too. */
export const leastOf = (W: number, H: number): Least => ({ w: Math.max(1, Math.round(0.05 * W)), h: Math.max(1, Math.round(0.05 * H)) });
/** The smallest crop a pull by mouse or finger makes: `px` screen pixels a side, so it can be taken hold of again, but never more than a third of the frame.
 *  `kx` and `ky` are the pixels of the frame in one pixel of the screen. The sliders and the keyboard go down to `leastOf`. */
export function leastByHand(W: number, H: number, kx: number, ky: number, px = 36): Least { const l = leastOf(W, H); return { w: Math.max(l.w, Math.round(Math.min(px * kx, W / 3))), h: Math.max(l.h, Math.round(Math.min(px * ky, H / 3))) }; }
/** Width : height of a lock; 0 leaves both free. */
export function ratioOf(lock: Lock, W: number, H: number): number { const s = SHAPES.find((x) => x.id === lock); return s ? s.r || W / H : 0; }

export const toPx = (b: Box, W: number, H: number): Px => { const x = Math.round(b[0] * W), y = Math.round(b[1] * H); return { x, y, w: Math.max(1, Math.round(b[2] * W) - x), h: Math.max(1, Math.round(b[3] * H) - y) }; };
export const toBox = (p: Px, W: number, H: number): Box => [p.x / W, p.y / H, (p.x + p.w) / W, (p.y + p.h) / H];

/** Whole pixels inside the frame. In a locked shape the height follows the width, rounded once, so the shape is right to half a pixel. */
function tidy(x: number, y: number, w: number, h: number, W: number, H: number, r: number): Px {
	const a = clip(Math.round(w), 1, widest(W, H, r)), b = clip(Math.round(r ? a / r : h), 1, H);
	return { x: clip(Math.round(x), 0, W - a), y: clip(Math.round(y), 0, H - b), w: a, h: b };
}
/** The widest crop of this shape, in whole pixels, for this much room across and down. Its height, once rounded, still fits. */
export const widest = (W: number, H: number, r: number) => (r ? Math.min(W, Math.floor((H + 0.499) * r)) : W);

/** The crop after a pull of (dx, dy) pixels from where it was when it was taken hold of. `least` is the smallest crop allowed.
 *  A side stops at the edge of the frame and never passes the side across from it. In a locked shape a corner keeps the opposite corner still,
 *  and a side keeps the opposite side still while the other two give way evenly; where one of them meets the edge, the crop slides. */
export function pull(from: Px, grip: Grip, dx: number, dy: number, W: number, H: number, r: number, least: Least = leastOf(W, H)): Px {
	if (!dx && !dy) return { ...from };
	const { x, y, w, h } = from, x1 = x + w, y1 = y + h;
	if (grip === 'move') return { x: clip(Math.round(x + dx), 0, W - w), y: clip(Math.round(y + dy), 0, H - h), w, h };
	const west = grip.includes('w'), east = grip.includes('e'), north = grip.includes('n'), south = grip.includes('s'), lw = Math.min(least.w, w), lh = Math.min(least.h, h);
	if (!r) {
		const a = Math.round(west ? clip(x + dx, 0, x1 - lw) : x), b = Math.round(north ? clip(y + dy, 0, y1 - lh) : y), c = Math.round(east ? clip(x1 + dx, x + lw, W) : x1), d = Math.round(south ? clip(y1 + dy, y + lh, H) : y1);
		return { x: a, y: b, w: c - a, h: d - b };
	}
	const low = Math.max(lw, lh * r), wide = west ? w - dx : w + dx, tall = north ? h - dy : h + dy;
	if ((west || east) && (north || south)) {
		// the corner follows the pointer along the diagonal of the shape
		const v = clip((wide * r + tall) / (r * r + 1) * r, low, widest(west ? x1 : W - x, north ? y1 : H - y, r)), p = tidy(0, 0, v, v / r, W, H, r);
		return { ...p, x: clip(west ? x1 - p.w : x, 0, W - p.w), y: clip(north ? y1 - p.h : y, 0, H - p.h) };
	}
	const p = tidy(0, 0, clip(west || east ? wide : tall * r, low, widest(west ? x1 : east ? W - x : W, north ? y1 : south ? H - y : H, r)), 0, W, H, r);
	return { ...p, x: clip(west ? x1 - p.w : east ? x : Math.round(x + (w - p.w) / 2), 0, W - p.w), y: clip(north ? y1 - p.h : south ? y : Math.round(y + (h - p.h) / 2), 0, H - p.h) };
}

/** The crop with another width or height, for the keyboard and the sliders. The left and the upper side stay; at the edge of the frame the crop slides back. */
export function sized(p: Px, side: 'w' | 'h', v: number, W: number, H: number, r: number, least: Least = leastOf(W, H)): Px {
	if (!r) return side === 'w' ? tidy(p.x, p.y, clip(v, Math.min(least.w, p.w), W), p.h, W, H, 0) : tidy(p.x, p.y, p.w, clip(v, Math.min(least.h, p.h), H), W, H, 0);
	const low = Math.max(Math.min(least.w, p.w), Math.min(least.h, p.h) * r), big = widest(W, H, r); let w = clip(side === 'w' ? v : v * r, low, big);
	// in a tall shape one pixel of height is less than one of width: a step always changes something
	if (side === 'h' && Math.round(w) === p.w && Math.round(v) !== p.h) w = clip(p.w + Math.sign(v - p.h), low, big);
	return tidy(p.x, p.y, w, 0, W, H, r);
}
/** The crop larger or smaller around its middle, in the shape it has. */
export function scaled(p: Px, k: number, W: number, H: number, r: number, least: Least = leastOf(W, H)): Px {
	const q = r || p.w / p.h, w = clip(p.w * k, Math.max(Math.min(least.w, p.w), Math.min(least.h, p.h) * q), widest(W, H, q)), t = tidy(0, 0, w, w / q, W, H, r);
	return { ...t, x: clip(Math.round(p.x + (p.w - t.w) / 2), 0, W - t.w), y: clip(Math.round(p.y + (p.h - t.h) / 2), 0, H - t.h) };
}

/** What to remember of a crop: where it is on the photo as shot. */
export function holdOf(p: Px, s: Shot): Hold { const f = frameOf(s.w, s.h, s.turn); return { at: fromFrame([(p.x + p.w / 2) / f.w, (p.y + p.h / 2) / f.h], s.w, s.h, s.turn), w: p.w, h: p.h }; }
/** The remembered crop in the frame as it is now. Another shape keeps the middle and the area where there is room; a frame that has become smaller trims it. */
export function pxOf(o: Hold, s: Shot, lock: Lock): Px {
	const { w: W, h: H } = frameOf(s.w, s.h, s.turn), r = ratioOf(lock, W, H), [cx, cy] = toFrame(o.at, s.w, s.h, s.turn); let { w, h } = o;
	if (r) { if (Math.abs(h - w / r) > 0.51) w = Math.sqrt(w * h * r); w = Math.min(w, widest(W, H, r)); h = w / r; } else { w = Math.min(w, W); h = Math.min(h, H); }
	const t = tidy(0, 0, w, h, W, H, r); return { ...t, x: clip(Math.round(cx * W - t.w / 2), 0, W - t.w), y: clip(Math.round(cy * H - t.h / 2), 0, H - t.h) };
}

/** What lies under a point of the screen. `p` is the crop in screen pixels and `reach` how far from a side it can still be taken hold of.
 *  Inside, the sides and corners give up room in a small crop, so its middle third always moves it. Null is outside the crop. */
export function gripAt(x: number, y: number, p: Px, reach: number): Grip | null {
	const inX = Math.min(reach, p.w / 3), inY = Math.min(reach, p.h / 3), x1 = p.x + p.w, y1 = p.y + p.h;
	if (x < p.x - reach || y < p.y - reach || x > x1 + reach || y > y1 + reach) return null;
	const a = x < p.x + inX ? 'w' : x > x1 - inX ? 'e' : '', b = y < p.y + inY ? 'n' : y > y1 - inY ? 's' : '';
	return (b + a || 'move') as Grip;
}
/** Which ways the crop can still be moved. */
export const slack = (p: Px, W: number, H: number) => ({ across: p.w < W, down: p.h < H });

/** The methods that draw lines of their own, in the fixed order. Even trim has none, and Fill the frame only outlines the subject. */
export const GRIDS: Method[] = METHODS.filter((m) => m !== 'even' && m !== 'fill');
/** The lines of a method over a crop as an SVG path, drawn into the box `o`. `a` is width : height of the crop. Dynamic symmetry shows both of its mirrored sets. */
export function gridPath(g: Grid, a: number, o: Box): string {
	const X = (v: number) => (o[0] + v * (o[2] - o[0])).toFixed(1), Y = (v: number) => (o[1] + v * (o[3] - o[1])).toFixed(1), ways: [number, number][] = g.method === 'dynamic' ? [[0.3, 0.3], [0.7, 0.3]] : [[g.fx ? 0.3 : 0.7, g.fy ? 0.3 : 0.7]];
	return ways.map(([x, y]) => {
		const c: Crop = { method: g.method, spot: 'middle', rect: [0, 0, 1, 1], kept: 1, x, y, pin: [0.5, 0.5], cross: true }, d = guides(c, a);
		return d.lines.map((l) => `M${X(l[0])} ${Y(l[1])}L${X(l[2])} ${Y(l[3])}`).join('') + (d.path.length ? 'M' + d.path.map((q) => `${X(q[0])} ${Y(q[1])}`).join('L') : '');
	}).join('');
}
/** The part of the file name that says how the copy was cut. */
export const tagOf = (lock: Lock) => `by-hand${lock === 'free' ? '' : `-${lock.replace(':', 'x')}`}`;
