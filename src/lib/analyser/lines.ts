// Long straight lines in a photo, found on thin edges. Every step is a published textbook method:
//   thin edges        J. Canny, "A computational approach to edge detection", 1986: blur, gradient, keep only the ridge
//   subpixel place    F. Devernay, "A non-maxima suppression method for edge detection with sub-pixel accuracy", 1995: a parabola across the ridge
//   chains            R. Grompone von Gioi and G. Randall, "A Sub-Pixel Edge Detector: an Implementation of the Canny/Devernay Algorithm", 2017: two neighbours link when each picks the other
//   straight pieces   U. Ramer, 1972, and D. Douglas and T. Peucker, 1973: cut a chain where it is farthest from its chord
//   line through them K. Pearson, 1901: total least squares, here with the gradient as the weight of a point
//   kept or dropped   A. Desolneux, L. Moisan and J.-M. Morel, "Meaningful Alignments", 2000: a line stays when more points agree with it than chance would give
//   pieces on one line joined, longest first: our own
// No code of another line detector was opened or used while this was written.
import { blur } from './maps.ts';

export type Seg = [x1: number, y1: number, x2: number, y2: number, length: number];

const P = {
	sigma: 1.5,   // blur before the gradient, px: takes out grain and fine ripples
	faint: 1,     // weakest gradient that can be an edge, grey levels a pixel
	off: 1.1,     // how far a point may lie from its line, px
	turn: 20,     // how far the edge direction of two neighbours, or of a point and its line, may differ, degrees
	tight: 8,     // a point speaks for its line when its own direction is this close to it, degrees
	luck: 0.45,   // share of such points that texture gives by chance
	gap: 0.008,   // widest hole to step over, a share of the diagonal
};
/** What a line needs to be kept. Its length, in shares of the diagonal: `seed` for the piece it grows from, `piece` before and `line` after pieces on one line are joined.
 *  `seen` is its weakest mean gradient (4 is about a step of 15 grey levels), `sure` by how many standard errors it has to beat the chance above, and `most` the share of such points it needs at any length. */
interface Least { seed: number; piece: number; line: number; seen: number; sure: number; most: number }
const LONG: Least = { seed: 0.025, piece: 0.04, line: 0.08, seen: 4, sure: 6.5, most: 0.7 };        // what the lean and the long level line are read from
export const ALL: Least = { seed: 0.008, piece: 0.015, line: 0.015, seen: 2, sure: 2, most: 0 };       // what the page shows: short and faint ones too, with some ripples and twigs among them; the page's slider leaves out the shortest

/** Straight lines in a grey picture (0..255, row by row), longest first: the long ones that the lean is read from, and all that can be seen. */
export function findLines(gray: Float32Array, w: number, h: number): { long: Seg[]; all: Seg[] } {
	const collect = tracer(gray, w, h), diag = Math.hypot(w, h);
	return { long: join(collect(LONG), diag, LONG.line), all: join(collect(ALL), diag, ALL.line) };
}

/** Works out the edges once and gives back a function that collects the lines on them. */
function tracer(gray: Float32Array, w: number, h: number): (least: Least) => Seg[] {
	const n = w * h, diag = Math.hypot(w, h), g = blur(gray, w, h, P.sigma), rad = Math.PI / 180, cosTurn = Math.cos(P.turn * rad), sinTight = Math.sin(P.tight * rad);

	// Gradient. (tx, ty) is the direction of the edge itself, with the brighter side always on the same hand, so the two sides of a bar never mix.
	const tx = new Float32Array(n), ty = new Float32Array(n), mag = new Float32Array(n);
	for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
		const gx = (g[i + 1] - g[i - 1]) / 2, gy = (g[i + w] - g[i - w]) / 2, m = Math.sqrt(gx * gx + gy * gy);
		if (m >= P.faint) { mag[i] = m; tx[i] = -gy / m; ty[i] = gx / m; }
	}

	// Thin edges: a pixel stays when it is the strongest across the edge, and a parabola gives its place between pixels. X = 0 means no edge.
	const X = new Float32Array(n), Y = new Float32Array(n), edges: number[] = [];
	for (let y = 2; y < h - 2; y++) for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) {
		const m = mag[i], steep = Math.abs(ty[i]) >= Math.abs(tx[i]), s = steep ? 1 : w, a = mag[i - s], b = mag[i + s];
		if (!m || m <= a || m < b) continue;
		const d = (a - b) / (2 * (a - 2 * m + b));
		X[i] = steep ? x + d : x; Y[i] = steep ? y : y + d; edges.push(i);
	}

	// Chains: each point picks the best next point ahead and behind, and a link counts only when both ends picked each other.
	const pick = (i: number, dir: number) => {
		let best = 0, cost = Infinity;
		for (let r = 1; r <= 2 && !best; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
			const j = i + v * w + u; if (!X[j] || Math.max(Math.abs(u), Math.abs(v)) < r) continue;
			const dx = X[j] - X[i], dy = Y[j] - Y[i], ahead = (dx * tx[i] + dy * ty[i]) * dir, aside = Math.abs(dy * tx[i] - dx * ty[i]);
			if (ahead > 0 && aside <= ahead && ahead + 2 * aside < cost && tx[i] * tx[j] + ty[i] * ty[j] > cosTurn) { cost = ahead + 2 * aside; best = j; }
		}
		return best;
	};
	const next = new Int32Array(n), prev = new Int32Array(n), done = new Uint8Array(n);
	for (const i of edges) { next[i] = pick(i, 1); prev[i] = pick(i, -1); }
	const after = (i: number) => (next[i] && prev[next[i]] === i ? next[i] : 0), before = (i: number) => (prev[i] && next[prev[i]] === i ? prev[i] : 0);

	const chains: number[][] = [];
	for (const s of edges) {
		if (done[s]) continue;
		let i = s; for (let p = before(i); p && p !== s; p = before(i)) i = p;
		const c: number[] = []; for (; i && !done[i]; i = after(i)) { done[i] = 1; c.push(i); }
		chains.push(c);
	}

	// Straight pieces of a chain
	const cut = (c: number[], seed: number, seeds: number[][]) => {
		const a = c[0], b = c[c.length - 1], dx = X[b] - X[a], dy = Y[b] - Y[a], L = Math.hypot(dx, dy); let far = 0, at = 0;
		if (c.length < seed * 0.7) return;
		c.forEach((i, k) => { const d = L > 1 ? Math.abs((X[i] - X[a]) * dy - (Y[i] - Y[a]) * dx) / L : Math.hypot(X[i] - X[a], Y[i] - Y[a]); if (d > far) { far = d; at = k; } });
		if (far > P.off) { cut(c.slice(0, at + 1), seed, seeds); cut(c.slice(at), seed, seeds); } else if (L >= seed) seeds.push(c);
	};

	// Weighted total least squares: the line goes through the mean along the main axis of the scatter, from p to q.
	const fit = (c: number[]) => {
		let W = 0, x = 0, y = 0, xx = 0, xy = 0, yy = 0, sx = 0, sy = 0, p = Infinity, q = -Infinity;
		for (const i of c) { const m = mag[i]; W += m; x += m * X[i]; y += m * Y[i]; sx += tx[i]; sy += ty[i]; }
		x /= W; y /= W;
		for (const i of c) { const m = mag[i], u = X[i] - x, v = Y[i] - y; xx += m * u * u; xy += m * u * v; yy += m * v * v; }
		const t = Math.atan2(2 * xy, xx - yy) / 2, s = Math.cos(t) * sx + Math.sin(t) * sy < 0 ? -1 : 1, dx = s * Math.cos(t), dy = s * Math.sin(t);
		for (const i of c) { const a = (X[i] - x) * dx + (Y[i] - y) * dy; p = Math.min(p, a); q = Math.max(q, a); }
		return { x, y, dx, dy, p, q, mean: W / c.length };
	};

	// Longest piece first: walk along its line both ways, one row or column at a time, take the edge points that lie on it, fit again, until it stops growing.
	return (least) => {
		const out: Seg[] = [], used = new Uint8Array(n), seeds: number[][] = []; for (const c of chains) cut(c, least.seed * diag, seeds);
		for (let c of seeds.sort((a, b) => b.length - a.length)) {
			if (c.reduce((s, i) => s + used[i], 0) > c.length / 2) continue;
			let f = fit(c);
			for (let round = 0; round < 8; round++) {
				const flat = Math.abs(f.dx) > Math.abs(f.dy), step = 1 / Math.max(Math.abs(f.dx), Math.abs(f.dy)), mid = (f.p + f.q) / 2, reach = (f.q - f.p) * 1.5, got: number[] = [];
				for (const dir of [1, -1]) for (let t = dir > 0 ? 0 : step, hole = 0; t < reach && hole <= P.gap * diag; t += step) {
					const a = mid + dir * t, x = Math.round(f.x + a * f.dx), y = Math.round(f.y + a * f.dy); let hit = 0, near = P.off;
					if (x < 3 || y < 3 || x >= w - 3 || y >= h - 3) break;
					for (let v = -2; v <= 2; v++) {
						const i = flat ? (y + v) * w + x : y * w + x + v, d = Math.abs((X[i] - f.x) * f.dy - (Y[i] - f.y) * f.dx);
						if (X[i] && !used[i] && d < near && tx[i] * f.dx + ty[i] * f.dy > cosTurn) { near = d; hit = i; }
					}
					if (hit) { got.push(hit); hole = 0; } else hole += step;
				}
				const grown = got.length > c.length; if (got.length < 5 || (round && !grown)) break;
				c = got; f = fit(c);
			}
			// A line is kept when it is long and visible, and more of its rows have a point that runs its way than texture would give by chance.
			const L = f.q - f.p, rows = L * Math.max(Math.abs(f.dx), Math.abs(f.dy)), votes = c.reduce((s, i) => s + (Math.abs(ty[i] * f.dx - tx[i] * f.dy) < sinTight ? 1 : 0), 0);
			if (L < least.piece * diag || f.mean < least.seen || votes < least.most * rows || votes < P.luck * rows + least.sure * Math.sqrt(P.luck * (1 - P.luck) * rows)) continue;
			for (const i of c) used[i] = 1;
			out.push([f.x + f.dx * f.p, f.y + f.dy * f.p, f.x + f.dx * f.q, f.y + f.dy * f.q, L]);
		}
		return out;
	};
}

/** Pieces on one line become one line, longest first. */
function join(segs: Seg[], diag: number, least: number): Seg[] {
	const merged: { a: number; x: number; y: number; t0: number; t1: number; len: number }[] = [];
	outer: for (const s of segs.sort((a, b) => b[4] - a[4])) {
		const ang = (Math.atan2(s[3] - s[1], s[2] - s[0]) + Math.PI) % Math.PI;
		for (const m of merged) {
			let d = Math.abs(ang - m.a); d = Math.min(d, Math.PI - d);
			if (d > 2.5 * Math.PI / 180) continue;
			const dx = Math.cos(m.a), dy = Math.sin(m.a), off = (x: number, y: number) => Math.abs(-(x - m.x) * dy + (y - m.y) * dx), al = (x: number, y: number) => (x - m.x) * dx + (y - m.y) * dy;
			if (Math.max(off(s[0], s[1]), off(s[2], s[3])) > diag * 0.006) continue;
			const p = al(s[0], s[1]), q = al(s[2], s[3]);
			if (Math.min(p, q) > m.t1 + diag * 0.05 || Math.max(p, q) < m.t0 - diag * 0.05) continue;
			m.t0 = Math.min(m.t0, p, q); m.t1 = Math.max(m.t1, p, q); m.len += Math.abs(q - p);
			continue outer;
		}
		// the direction is folded into 0..180 degrees, so the start is the end that comes first along it
		const back = Math.cos(ang) * (s[2] - s[0]) + Math.sin(ang) * (s[3] - s[1]) < 0;
		merged.push({ a: ang, x: back ? s[2] : s[0], y: back ? s[3] : s[1], t0: 0, t1: s[4], len: s[4] });
	}
	return merged.filter((m) => m.t1 - m.t0 >= diag * least && m.len >= (m.t1 - m.t0) * 0.55).map((m): Seg => {
		const dx = Math.cos(m.a), dy = Math.sin(m.a); return [m.x + dx * m.t0, m.y + dy * m.t0, m.x + dx * m.t1, m.y + dy * m.t1, m.t1 - m.t0];
	}).sort((a, b) => b[4] - a[4]);
}
