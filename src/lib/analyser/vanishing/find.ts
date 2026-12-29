// Where the straight lines of a photo meet: the vanishing point, the lines that point at it, and a perspective grid through it.
// The steps:
//   crossings      every pair of the longest lines is crossed, and each crossing near the photo is tried
//   support        a line speaks for a point when it runs at it within about a degree and a half, more for a short line, whose own direction is less certain
//   directions     the lines have to come from several sides. Pieces of one long edge, or a wall of parallel lines, count as one direction only
//   chance         in every direction, the lines that run at the point are compared with those that miss it narrowly. Leaves and water have as many of both
//   place          the point is moved to where its lines pass closest, by least squares, with less say for a line that lies further off
// No DOM and no photo in here: it works on the lines that lines.ts has already found.
import type { Seg } from '../lines.ts';

export type XY = [x: number, y: number];
export type Line = [x0: number, y0: number, x1: number, y1: number];
/** Where the point lies: inside the photo, or past one of its sides. */
export type Where = 'inside' | 'left' | 'right' | 'above' | 'below';
/** A point where lines meet, in shares of the frame, so below 0 or above 1 it lies outside the photo. `on` are the places of its lines in the list that came in, longest first; `ways` is from how many directions they come. */
export interface Meeting { x: number; y: number; where: Where; on: number[]; ways: number; support: number; beyond: number }

export const P = {
	pairs: 110,      // how many of the longest lines are crossed with each other
	voters: 300,     // how many of the longest lines may speak for a point
	least: 0.025,    // shortest line that is used, a share of the diagonal
	aim: 1.3,        // how far a line may point past the place, degrees
	flat: 4,         // a line this close to level or upright is taken as such, degrees
	loose: 0.7,      // what is added for the uncertain ends of a short line, px
	near: 4,         // lines that miss by up to this many times as much are the measure of chance
	cap: 0.12,       // one direction counts for no more than this, a share of the diagonal
	bins: 24,        // directions told apart in half a turn: 7.5 degrees each
	far: 1,          // how far outside the photo a point is looked for, in widths and heights of the photo
	ways: 4,         // from how many directions lines have to come
	way: 0.035,      // how much line one direction needs, a share of the diagonal
	spread: 28,      // and how wide they have to open, degrees
	support: 0.64,   // and how long they are together, a share of the diagonal
	deals: 8,        // how many times the lines are dealt out anew to see what chance alone gives
	beyond: 1.2,     // how many times more support than that a point needs
	clear: 2.2,      // how many times more length runs at the point than chance gives
};

interface Voter { i: number; mx: number; my: number; dx: number; dy: number; half: number; len: number; tol: number; level: boolean; upright: boolean }
interface Vote { sum: number; ways: number; spread: number; clear: number; on: number[] }

/** Finds where the lines of a photo of w by h pixels meet. `null` means that no place has enough lines from enough directions. */
export function findMeeting(lines: readonly Seg[], w: number, h: number): Meeting | null {
	const diag = Math.hypot(w, h), rad = Math.PI / 180, flat = Math.sin(P.flat * rad), all: Voter[] = lines.map((l, i) => ({ l, i })).filter(({ l }) => l[4] >= P.least * diag).sort((a, b) => b.l[4] - a.l[4]).slice(0, P.voters).map(({ l, i }) => {
		const len = Math.hypot(l[2] - l[0], l[3] - l[1]) || 1;
		return { i, mx: (l[0] + l[2]) / 2, my: (l[1] + l[3]) / 2, dx: (l[2] - l[0]) / len, dy: (l[3] - l[1]) / len, half: len / 2, len, level: Math.abs(l[3] - l[1]) < flat * len, upright: Math.abs(l[2] - l[0]) < flat * len, tol: P.aim * rad + P.loose * 2 / len };
	});
	if (all.length < P.ways) return null;

	const on = new Float64Array(P.bins), off = new Float64Array(P.bins);
	/** What the lines say about the place (x, y). */
	const vote = (x: number, y: number, list = false): Vote => {
		on.fill(0); off.fill(0); const mine: { i: number; b: number }[] = [];
		// a level or an upright line runs at any point that happens to lie on it: it speaks only for a point far to its side, or far above or below
		const side = x < 0 || x > w, high = y < 0 || y > h;
		for (const v of all) {
			if ((v.level && !side) || (v.upright && !high)) continue;
			const rx = x - v.mx, ry = y - v.my, miss = Math.abs(v.dx * ry - v.dy * rx) / Math.max(Math.hypot(rx, ry), v.half);
			if (miss > P.near * v.tol) continue;
			const b = Math.floor(((Math.atan2(v.dy, v.dx) / Math.PI + 1) % 1) * P.bins) % P.bins;
			if (miss <= v.tol) { on[b] += v.len; if (list) mine.push({ i: v.i, b }); } else off[b] += v.len / (P.near - 1);
		}
		let sum = 0, ways = 0, yes = 0, no = 0; const good: number[] = [];
		for (let b = 0; b < P.bins; b++) {
			yes += on[b]; no += off[b];
			if (on[b] < P.way * diag || on[b] < 1.5 * off[b]) continue;
			ways++; good.push(b); sum += Math.min(on[b] - off[b], P.cap * diag);
		}
		// how wide the directions open: half a turn less the widest gap between them
		let gap = good.length ? 0 : P.bins; good.forEach((b, k) => { gap = Math.max(gap, k ? b - good[k - 1] : b + P.bins - good[good.length - 1]); });
		return { sum: sum / diag, ways, spread: (P.bins - gap) * 180 / P.bins, clear: yes / (no + 0.02 * diag), on: list ? mine.filter((m) => good.includes(m.b)).map((m) => m.i) : [] };
	};
	const fits = (v: Vote) => v.ways >= P.ways && v.spread >= P.spread && v.sum >= P.support && v.clear >= P.clear;

	const search = () => {
		const tops = all.slice(0, P.pairs); let best: { x: number; y: number; v: Vote } | null = null;
		for (let i = 0; i < tops.length; i++) for (let j = i + 1; j < tops.length; j++) {
			const a = tops[i], b = tops[j], det = a.dx * b.dy - a.dy * b.dx; if (Math.abs(det) < 0.05) continue;
			const t = ((b.mx - a.mx) * b.dy - (b.my - a.my) * b.dx) / det, x = a.mx + t * a.dx, y = a.my + t * a.dy;
			if (x < -P.far * w || x > (1 + P.far) * w || y < -P.far * h || y > (1 + P.far) * h) continue;
			const v = vote(x, y); if (fits(v) && (!best || v.sum > best.v.sum)) best = { x, y, v };
		}
		return best;
	};
	const best = search();
	if (!best) return null;
	// The same lines with their places dealt out anew keep their lengths and directions and lose the point they share. What they still reach is chance.
	const places = all.map((v) => [v.mx, v.my]), luck: number[] = []; let seed = 1;
	const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
	for (let k = 0; k < P.deals; k++) {
		const deck = [...places]; for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
		all.forEach((v, i) => { [v.mx, v.my] = deck[i]; }); luck.push(search()?.v.sum ?? 0);
	}
	all.forEach((v, i) => { [v.mx, v.my] = places[i]; });
	const beyond = best.v.sum / Math.max(luck.reduce((s, v) => s + v, 0) / P.deals, P.support * 0.75);
	if (beyond < P.beyond) return null;

	// the place where its lines pass closest. Each round takes the lines again, and a round that loses support is not used
	let { x, y } = best;
	for (let round = 0; round < 6; round++) {
		const v = vote(x, y, true), mine = new Set(v.on); let aa = 0, ab = 0, bb = 0, ac = 0, bc = 0;
		for (const l of all) if (mine.has(l.i)) {
			const nx = -l.dy, ny = l.dx, c = nx * l.mx + ny * l.my, r = Math.max(Math.hypot(x - l.mx, y - l.my), l.half), e = (nx * x + ny * y - c) / r / l.tol, k = l.len / (r * r) * (1 - e * e / 1.2);
			aa += k * nx * nx; ab += k * nx * ny; bb += k * ny * ny; ac += k * nx * c; bc += k * ny * c;
		}
		const det = aa * bb - ab * ab; if (!(det > 1e-12 * aa * bb)) break;
		const nx = (ac * bb - bc * ab) / det, ny = (aa * bc - ab * ac) / det, next = vote(nx, ny);
		if (!fits(next) || next.sum < v.sum - 1e-9) break;
		const moved = Math.hypot(nx - x, ny - y); x = nx; y = ny; if (moved < 0.05) break;
	}
	const v = vote(x, y, true), X = x / w, Y = y / h;
	return { x: X, y: Y, where: whereIs(X, Y), on: v.on.sort((a, b) => lines[b][4] - lines[a][4]), ways: v.ways, support: v.sum, beyond };
}

/** The side of the photo past which a point lies. Past two sides, the one it is further from. */
export function whereIs(x: number, y: number): Where {
	const past: [Where, number][] = [['left', -x], ['right', x - 1], ['above', -y], ['below', y - 1]], [side, by] = past.reduce((a, b) => (b[1] > a[1] ? b : a));
	return by > 0 ? side : 'inside';
}
