// A perspective grid through one point, and the lines that run at that point. No DOM: everything comes back as lines in shares of the frame.
// The grid is what a straight corridor with the photo's own outline looks like when it runs away from the camera towards the point:
//   rays     from marks at even steps along the sides of the photo to the point
//   frames   the outline of the photo again and again at equal steps into the distance. After k steps it has 1 / (1 + 2k / steps) of its size, drawn in towards the point
// With the point outside the photo the same rule holds, and only the part inside the photo comes back.
// Close to the point the lines would run into one white patch over the very spot the grid is about, so none is drawn where it would lie nearer than GAP to its neighbour.
import type { Seg } from '../lines.ts';
import { P, type Line, type XY } from './find.ts';

/** The part of a line that lies inside the photo, or null. */
export function inside([x0, y0, x1, y1]: Line): Line | null {
	let a = 0, b = 1; const dx = x1 - x0, dy = y1 - y0;
	for (const [p, q] of [[-dx, x0], [dx, 1 - x0], [-dy, y0], [dy, 1 - y0]]) {
		if (Math.abs(p) < 1e-12) { if (q < 0) return null; continue; }
		const t = q / p; if (p < 0) a = Math.max(a, t); else b = Math.min(b, t);
	}
	return b - a > 1e-6 ? [x0 + a * dx, y0 + a * dy, x0 + b * dx, y0 + b * dy] : null;
}

/** The smallest distance between two lines of the grid, in screen pixels. */
const GAP = 5;
/** The grid. `steps` is into how many equal parts each side of the photo is divided; the frames go into the distance at the same rate. The photo is w by h pixels large on the screen; without a size every line comes back. */
export function perspective([x, y]: XY, steps: number, w = 1e6, h = 1e6): { rays: Line[]; frames: Line[] } {
	const marks: XY[] = [], rays: Line[] = [], frames: Line[] = [];
	for (let i = 0; i < steps; i++) { const t = i / steps; marks.push([t, 0], [1, t], [1 - t, 1], [0, 1 - t]); }
	// a ray ends on the circle around the point where all of them, evenly spread, stand this far apart
	const open = marks.length * GAP / (2 * Math.PI);
	for (const [u, v] of marks) { const t = 1 - open / Math.hypot((x - u) * w, (y - v) * h), l = t > 0 ? inside([u, v, u + (x - u) * t, v + (y - v) * t]) : null; if (l) rays.push(l); }
	const last = [0, 0, 1, 1];       // the left, upper, right and lower side drawn last, at first the edges of the photo
	for (let k = 1, before = 1; k <= 3 * steps; k++) {
		const s = 1 / (1 + 2 * k / steps), x0 = x * (1 - s), y0 = y * (1 - s), x1 = x0 + s, y1 = y0 + s; if ((before - s) * Math.min(w, h) / 2 < GAP) break; before = s;
		// with the point near one side of the photo the frames crowd at that side only, and there a line gives way to its neighbour
		[x0, y0, x1, y1].forEach((v, i) => {
			if (Math.abs(v - last[i]) * (i % 2 ? h : w) < GAP) return; last[i] = v;
			const c = inside(i % 2 ? [x0, v, x1, v] : [v, y0, v, y1]); if (c) frames.push(c);
		});
	}
	return { rays, frames };
}

/** Which lines of a w by h photo run at a point, as places in the list. It uses the same limits as the finder, for one point and without the test for chance, so the count follows a point that the visitor moves. */
export function running(lines: readonly Seg[], [x, y]: XY, w: number, h: number): number[] {
	const diag = Math.hypot(w, h), out: number[] = [], side = x < 0 || x > 1, high = y < 0 || y > 1, flat = Math.sin(P.flat * Math.PI / 180);
	lines.forEach((l, i) => {
		if (l[4] < P.least * diag) return;
		const len = Math.hypot(l[2] - l[0], l[3] - l[1]) || 1, dx = (l[2] - l[0]) / len, dy = (l[3] - l[1]) / len, rx = x * w - (l[0] + l[2]) / 2, ry = y * h - (l[1] + l[3]) / 2;
		if ((Math.abs(dy) < flat && !side) || (Math.abs(dx) < flat && !high)) return;
		if (Math.abs(dx * ry - dy * rx) / Math.max(Math.hypot(rx, ry), len / 2) <= P.aim * Math.PI / 180 + P.loose * 2 / len) out.push(i);
	});
	return out;
}

/** A line of the list carried on to the point, from its nearer end, in shares of the frame. */
export function onward(l: Seg, [x, y]: XY, w: number, h: number): Line | null {
	const a: XY = [l[0] / w, l[1] / h], b: XY = [l[2] / w, l[3] / h], far = (p: XY) => Math.hypot((p[0] - x) * w, (p[1] - y) * h), n = far(a) < far(b) ? a : b;
	return inside([n[0], n[1], x, y]);
}

/** Whether a crop can place the point: the page takes marked points from 2% to 98% of each side. */
export const placeable = ([x, y]: XY) => x >= 0.02 && x <= 0.98 && y >= 0.02 && y <= 0.98;

/** Where the handle of the point is drawn: on the point, or at the side of the photo that lies nearest to it. */
export const handleAt = ([x, y]: XY): XY => [Math.min(Math.max(x, 0), 1), Math.min(Math.max(y, 0), 1)];
