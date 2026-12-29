// Edge pieces: things cut off by the frame's edge that stand on a clean ground, such as branches poking into the sky or an arm at the border.
// Plain image analysis, no model and no DOM. It is built to stay silent when unsure: in a busy scene there is no clean ground, so nothing is found.
//
// How it works, on the photo shrunk to 256 px:
//  1. Neighbours of nearly the same colour are joined into fields (sky, wall, water). Something can only stand out against a large one.
//  2. In lightness and in both colour directions, dark to light and light to dark, areas grow level by level. An area at the frame's edge
//     that stops growing for a while has a true outline there, and becomes a candidate.
//  3. A candidate stays when its shape is that of an intruder, its outline differs from what lies beside it nearly everywhere, it keeps clear
//     of the subject, and that outline runs along one large field, or (for ragged dark shapes such as leaves) along the sky.
import { lab, norm, shrink, stretch, type Rgb } from './maps.ts';

export type EdgeSide = 'left' | 'right' | 'top' | 'bottom';
/** `box` is x0, y0, x1, y1 in shares of the frame, `share` the part of the frame the piece covers. `side` is the one it takes up most of. */
export interface EdgePiece { side: EdgeSide; box: [x0: number, y0: number, x1: number, y1: number]; share: number }

const SIDES: EdgeSide[] = ['left', 'right', 'top', 'bottom'];
const SIZE = 256;                        // working size, long side
const LINK = 3;                          // colour step up to which neighbours belong to one field
const LEAST = 0.0018, MOST = 0.22;       // part of the frame a piece may cover
const REACH = 0.42;                      // how far it may reach into the frame
const APART = 14, APART_MOST = 17;       // colour distance across the outline: at nine tenths and at three quarters of it
const FIELD = 0.26, ALONG = 0.7;         // least size of the one field, and the part of the outline that must run along it
const EVEN = 30;                         // how much the colour beside the outline may change along it
const SKY = 0.15, LEAFY = 4.5;           // least size of the sky, and how ragged a shape must be to be judged against it

type Planes = [L: Float32Array, a: Float32Array, b: Float32Array];
interface Grounds { field: Int32Array; size: number[]; sky: Uint8Array; skySize: number; chroma: number }
/** `rest`: the same area at the levels above, while it stays one. */
interface Area { p: number; box: [number, number, number, number]; edge: [number, number, number, number]; n: number; level: number; rest?: Area[] }

/** The large calm areas of the photo, and which pixels have the colours of its sky. */
function groundsOf(X: Planes, subject: Uint8Array, w: number, h: number): Grounds {
	const n = w * h, [L, A, B] = X, field = new Int32Array(n), stack = new Int32Array(n), size = [0], mean: number[][] = [[0, 0, 0]], top = [0], row = [0];
	const near = LINK * LINK, alike = (p: number, q: number) => (L[p] - L[q]) ** 2 + (A[p] - A[q]) ** 2 + (B[p] - B[q]) ** 2 < near;
	for (let s = 0; s < n; s++) {
		if (field[s] || subject[s]) continue;
		const id = size.length; let k = 0, m = 0, l = 0, a = 0, b = 0, t = 0, r = 0;
		stack[k++] = s; field[s] = id;
		while (k) {
			const p = stack[--k], x = p % w; m++; l += L[p]; a += A[p]; b += B[p]; r += (p - x) / w; if (p < w) t++;
			if (x > 0 && !field[p - 1] && !subject[p - 1] && alike(p, p - 1)) { field[p - 1] = id; stack[k++] = p - 1; }
			if (x < w - 1 && !field[p + 1] && !subject[p + 1] && alike(p, p + 1)) { field[p + 1] = id; stack[k++] = p + 1; }
			if (p >= w && !field[p - w] && !subject[p - w] && alike(p, p - w)) { field[p - w] = id; stack[k++] = p - w; }
			if (p < n - w && !field[p + w] && !subject[p + w] && alike(p, p + w)) { field[p + w] = id; stack[k++] = p + w; }
		}
		size.push(m / n); mean.push([l / m, a / m, b / m]); top.push(t / w); row.push(r / m);
	}
	// sky: pale or grey-blue fields that reach the top edge; cloud parts and gaps between leaves count by their colour, down to where the sky ends
	const pale = size.map((_, i) => i).filter((i) => size[i] > 0.01 && mean[i][0] > 30 && Math.abs(mean[i][1]) < 12 && mean[i][2] < 14);
	const open = new Set(pale.filter((i) => size[i] > 0.02 && top[i] > 0.05)), sky = new Uint8Array(n), perRow = new Float32Array(h);
	let skySize = 0, chroma = 0, floor = 0;
	for (let p = 0; p < n; p++) { chroma += Math.hypot(A[p], B[p]); if (open.has(field[p])) { skySize++; perRow[(p / w) | 0]++; } }
	for (let y = 0, run = 0; y < h; y++) { run += perRow[y]; if (run < 0.97 * skySize) floor = y; }
	if (skySize) {
		const colours = pale.filter((i) => row[i] <= floor).map((i) => mean[i]), end = w * Math.min(h, Math.floor(floor + 0.03 * h));
		for (let p = 0; p < end; p++) if (!subject[p]) for (const c of colours) if ((L[p] - c[0]) ** 2 + (A[p] - c[1]) ** 2 + (B[p] - c[2]) ** 2 < 100) { sky[p] = 1; break; }
	}
	return { field, size, sky, skySize: skySize / n, chroma: chroma / n };
}

/** Whether an area could be something that enters the frame: not too deep, not a thread, not a strip along the frame, not the ground. */
function enters({ box: [x0, y0, x1, y1], edge }: Pick<Area, 'box' | 'edge'>, w: number, h: number) {
	const bw = (x1 - x0 + 1) / w, bh = (y1 - y0 + 1) / h, t = [edge[0] / h, edge[1] / h, edge[2] / w, edge[3] / w], most = Math.max(...t), side = t.indexOf(most);
	const deep = side < 2 ? bw : bh, wide = side < 2 ? bh : bw;
	return deep <= REACH && deep <= 5 * wide && wide >= 0.025 && Math.min(bw, bh) >= 0.02 && most > 0.012 && t[3] < 0.4
		&& !(side > 1 && wide > 0.8)                               // a strip along the top or the bottom
		&& !(side === 3 && (bh > 0.3 || bh > 1.3 * bw));           // what stands up from the bottom edge is a stem, a post or a house
}

/** Areas at the frame's edge that hold their outline over several levels of `v`. A tree of areas: pixels join from the lowest value up. */
function steadyAreas(v: Float32Array, step: number, sign: 1 | -1, subject: Uint8Array, w: number, h: number) {
	const n = w * h, level = new Int16Array(n); let lo = Infinity, hi = -Infinity;
	for (let p = 0; p < n; p++) { const q = Math.round(sign * v[p] / step); level[p] = q; if (q < lo) lo = q; if (q > hi) hi = q; }
	const K = hi - lo + 1, out: Area[] = [];
	for (let p = 0; p < n; p++) level[p] -= lo;
	if (K < 4) return { level, out };
	const from = new Int32Array(K + 1), order = new Int32Array(n);
	for (let p = 0; p < n; p++) from[level[p] + 1]++;
	for (let k = 0; k < K; k++) from[k + 1] += from[k];
	const at = from.slice(); for (let p = 0; p < n; p++) order[at[level[p]]++] = p;
	const up = new Int32Array(n).fill(-1), size = new Int32Array(n), x0 = new Int16Array(n), x1 = new Int16Array(n), y0 = new Int16Array(n), y1 = new Int16Array(n);
	const eL = new Int16Array(n), eR = new Int16Array(n), eT = new Int16Array(n), eB = new Int16Array(n);
	const root = (p: number) => { while (up[p] !== p) { up[p] = up[up[p]]; p = up[p]; } return p; };
	const least = 0.0015 * n, most = 0.2 * n, live = new Set<number>(), lives = new Map<number, Area[]>();
	const join = (r: number, q: number) => {
		if (up[q] < 0) return r; const s = root(q); if (s === r) return r;
		const [a, b] = size[s] >= size[r] ? [s, r] : [r, s]; up[b] = a; size[a] += size[b]; live.delete(b);
		if (x0[b] < x0[a]) x0[a] = x0[b]; if (x1[b] > x1[a]) x1[a] = x1[b]; if (y0[b] < y0[a]) y0[a] = y0[b]; if (y1[b] > y1[a]) y1[a] = y1[b];
		eL[a] += eL[b]; eR[a] += eR[b]; eT[a] += eT[b]; eB[a] += eB[b];
		return a;
	};
	for (let k = 0; k < K; k++) {
		for (let o = from[k]; o < from[k + 1]; o++) {
			const p = order[o]; if (subject[p]) continue;
			const x = p % w, y = (p - x) / w; up[p] = p; size[p] = 1; x0[p] = x1[p] = x; y0[p] = y1[p] = y;
			if (x === 0) eL[p] = 1; if (x === w - 1) eR[p] = 1; if (y === 0) eT[p] = 1; if (y === h - 1) eB[p] = 1;
			let r = p;
			if (x > 0) r = join(r, p - 1); if (x < w - 1) r = join(r, p + 1); if (y > 0) r = join(r, p - w); if (y < h - 1) r = join(r, p + w);
			if (size[r] >= least) live.add(r);
		}
		for (const r of live) {
			if (size[r] > most || !(eL[r] || eR[r] || eT[r] || eB[r])) continue;
			let c = lives.get(r); if (!c) lives.set(r, c = []);
			c.push({ p: r, level: k, n: size[r], box: [x0[r], y0[r], x1[r], y1[r]], edge: [eL[r], eR[r], eT[r], eB[r]] });
		}
	}
	// where an area grows least from two levels below to two levels above, its outline is a real one
	for (const c of lives.values()) {
		const g = c.map((e, i) => ((c[i + 2]?.n ?? e.n * 2) - (c[i - 2]?.n ?? e.n * 0.5)) / e.n);
		for (let i = 0; i < c.length; i++) if (g[i] <= 1.2 && !(i && g[i - 1] < g[i]) && !(i < g.length - 1 && g[i + 1] <= g[i]) && enters(c[i], w, h)) out.push({ ...c[i], rest: c.slice(i + 1) });
	}
	return { level, out };
}

const quantile = (v: number[], q: number) => v[Math.min(v.length - 1, Math.floor(q * v.length))];
const rising = (v: number[]) => v.sort((a, b) => a - b);

/** Looks at one candidate closely. Returns the part of the frame it covers when it is an edge piece, or 0. */
function judge(area: Area, level: Int16Array, light: boolean, X: Planes, subject: Uint8Array, G: Grounds, mark: Int32Array, id: number, w: number, h: number): number {
	const [L, A, B] = X, n = w * h, px = [area.p], [bx0, by0, bx1, by1] = area.box, has = (p: number) => mark[p] === id;
	mark[area.p] = id;
	const take = (q: number) => { if (mark[q] !== id && !subject[q] && level[q] <= area.level) { mark[q] = id; px.push(q); } };
	for (let i = 0; i < px.length; i++) { const p = px[i], x = p % w; if (x > 0) take(p - 1); if (x < w - 1) take(p + 1); if (p >= w) take(p - w); if (p < n - w) take(p + w); }
	// holes that cannot be reached from around the area belong to it
	const X0 = Math.max(0, bx0 - 1), Y0 = Math.max(0, by0 - 1), X1 = Math.min(w - 1, bx1 + 1), Y1 = Math.min(h - 1, by1 + 1), bw = X1 - X0 + 1, seen = new Uint8Array(bw * (Y1 - Y0 + 1)), todo: number[] = [];
	const visit = (x: number, y: number) => { const i = (y - Y0) * bw + x - X0; if (!seen[i] && !has(y * w + x)) { seen[i] = 1; todo.push(i); } };
	for (let x = X0; x <= X1; x++) { visit(x, Y0); visit(x, Y1); }
	for (let y = Y0; y <= Y1; y++) { visit(X0, y); visit(X1, y); }
	while (todo.length) { const i = todo.pop()!, x = i % bw + X0, y = ((i / bw) | 0) + Y0; if (x > X0) visit(x - 1, y); if (x < X1) visit(x + 1, y); if (y > Y0) visit(x, y - 1); if (y < Y1) visit(x, y + 1); }
	for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const p = y * w + x; if (!seen[(y - Y0) * bw + x - X0] && !has(p) && !subject[p]) { mark[p] = id; px.push(p); } }
	const N = px.length, share = N / n; if (share < LEAST || share > MOST) return 0;

	// the outline, and how much of it lies on the subject
	const rim: number[] = []; let onSubject = 0, l = 0, a = 0, b = 0;
	for (const p of px) {
		const x = p % w; l += L[p]; a += A[p]; b += B[p]; let out = false;
		for (const q of [x > 0 ? p - 1 : p, x < w - 1 ? p + 1 : p, p >= w ? p - w : p, p < n - w ? p + w : p]) if (!has(q)) { out = true; if (subject[q]) onSubject++; }
		if (out) rim.push(p);
	}
	if (!rim.length || onSubject >= 0.1 * rim.length) return 0;
	l /= N; a /= N; b /= N;

	// about 160 places along the outline: the colour inside against the colour outside, and what the outside is
	const every = Math.max(1, Math.floor(rim.length / 160)), far: number[] = [], oL: number[] = [], oA: number[] = [], oB: number[] = [], rough: number[] = [], beside = new Map<number, number>();
	let asked = 0, onSky = 0;
	for (let i = 0; i < rim.length; i += every) {
		const p = rim[i], x = p % w, y = (p - x) / w, fields = new Set<number>(); let k = 0, kL = 0, kA = 0, kB = 0, m = 0, mL = 0, mA = 0, mB = 0, sq = 0, air = 0; asked++;
		for (let v = Math.max(0, y - 5); v <= Math.min(h - 1, y + 5); v++) for (let u = Math.max(0, x - 5); u <= Math.min(w - 1, x + 5); u++) {
			const q = v * w + u, inside = has(q), close = Math.abs(u - x) < 5 && Math.abs(v - y) < 5;
			if (!inside) { if (G.size[G.field[q]] > 0.04) fields.add(G.field[q]); if (G.sky[q]) air++; }
			if (!close) continue;
			if (inside) { k++; kL += L[q]; kA += A[q]; kB += B[q]; } else if (!subject[q]) { m++; mL += L[q]; sq += L[q] * L[q]; mA += A[q]; mB += B[q]; }
		}
		for (const f of fields) beside.set(f, (beside.get(f) ?? 0) + 1);
		if (air > 2) onSky++;
		if (m < 6) continue;
		mL /= m; mA /= m; mB /= m; far.push(Math.hypot(kL / k - mL, kA / k - mA, kB / k - mB)); oL.push(mL); oA.push(mA); oB.push(mB); rough.push(Math.sqrt(Math.max(0, sq / m - mL * mL)));
	}
	if (far.length < 4) return 0;
	rising(far); if (quantile(far, 0.1) < APART || quantile(far, 0.25) <= APART_MOST) return 0;
	const around = [quantile(rising(oL), 0.5), quantile(rising(oA), 0.5), quantile(rising(oB), 0.5)], swing = (v: number[]) => quantile(v, 0.85) - quantile(v, 0.15);
	if (Math.hypot(swing(oL), swing(oA), swing(oB)) > EVEN) return 0;

	// dark leaves and branches in front of the sky, which shows through them in many small gaps
	const box = (bx1 - bx0 + 1) * (by1 - by0 + 1);
	if (share >= 0.005 && G.skySize > SKY && G.chroma > 3 && onSky > ALONG * asked && l < around[0] - APART && rim.length / Math.sqrt(N) > LEAFY && N / box < 0.75 && a < 8 && b > -10) return share;

	// anything on one large calm field
	let along = 0, field = 0; for (const [f, c] of beside) if (c > along) { along = c; field = f; }
	if (along <= ALONG * asked || G.size[field] <= FIELD || share > 0.2 || quantile(rising(rough), 0.5) >= 10) return 0;
	// a colour that comes back all over the photo is part of the scene: a gap in the leaves, a patch of light
	let like = 0, all = 0;
	for (let p = 0; p < n; p += 3) {
		if (subject[p] || has(p)) continue; all++;
		const own = (L[p] - l) ** 2 + (A[p] - a) ** 2 + (B[p] - b) ** 2; if (own < 225 && own <= (L[p] - around[0]) ** 2 + (A[p] - around[1]) ** 2 + (B[p] - around[2]) ** 2) like++;
	}
	return like < (light ? 0.1 : 0.2) * all ? share : 0;
}

/** Whether the same kind of thing stands several times inside the frame, away from its edge: windows of a house, coffers of a ceiling, letters on a wall.
 *  Then the one at the edge belongs to a row and is no intruder. */
function repeats(level: Int16Array, upTo: number, n0: number, subject: Uint8Array, w: number, h: number) {
	const n = w * h, seen = new Uint8Array(n), todo: number[] = []; let count = 0;
	for (let s = 0; s < n; s++) {
		if (seen[s] || subject[s] || level[s] > upTo) continue;
		let m = 0, edge = false; seen[s] = 1; todo.push(s);
		const go = (q: number) => { if (!seen[q] && !subject[q] && level[q] <= upTo) { seen[q] = 1; todo.push(q); } };
		while (todo.length) { const p = todo.pop()!, x = p % w; m++; if (x === 0 || x === w - 1 || p < w || p >= n - w) edge = true; if (x > 0) go(p - 1); if (x < w - 1) go(p + 1); if (p >= w) go(p - w); if (p < n - w) go(p + w); }
		if (!edge && m > 0.4 * n0 && m < 2.5 * n0 && ++count >= 6) return true;
	}
	return false;
}

/** Things cut off by the frame's edge that stand apart from the subject and from what is around them.
 *  `mask` is the subject model's answer, `mw` by `mh`; it is only used to keep the subject out. An empty list means: nothing sure enough. */
export function findEdgePieces(photo: Rgb, mask: Float32Array, mw = 320, mh = 320): EdgePiece[] {
	const z = Math.min(1, SIZE / Math.max(photo.w, photo.h)), w = Math.max(8, Math.round(photo.w * z)), h = Math.max(8, Math.round(photo.h * z));
	const c = lab({ w, h, d: Uint8Array.from(shrink(photo.d, photo.w, photo.h, 3, w, h), (v) => v + 0.5) }), X: Planes = [c.L.map((v) => v / 2.55), c.a, c.b];
	const subject = Uint8Array.from(stretch(norm(mask), mw, mh, w, h), (v) => (v > 0.4 ? 1 : 0)), G = groundsOf(X, subject, w, h);
	// without a large field or a sky there is nothing a piece could stand out against
	if (G.skySize <= SKY && !G.size.some((s) => s > FIELD)) return [];
	const mark = new Int32Array(w * h), found: EdgePiece[] = []; let id = 0;
	X.forEach((v, ch) => {
		for (const sign of [1, -1] as const) {
			const { level, out } = steadyAreas(v, ch ? 1.5 : 2, sign, subject, w, h);
			for (const area of out) {
				const light = ch === 0 && sign < 0; let best = area, share = judge(area, level, light, X, subject, G, mark, ++id, w, h);
				if (!share || repeats(level, area.level, area.n, subject, w, h)) continue;
				// thin ends join at the levels above: follow the area as long as its outline still holds
				for (const next of area.rest!) { const more = enters(next, w, h) ? judge(next, level, light, X, subject, G, mark, ++id, w, h) : 0; if (!more) break; best = next; share = more; }
				const [x0, y0, x1, y1] = best.box, [l, r, t, b] = best.edge, e = [l / h, r / h, t / w, b / w];
				found.push({ side: SIDES[e.indexOf(Math.max(...e))], box: [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h], share });
			}
		}
	});
	// the same thing is found several times: the largest reading of it stays
	const size = ([x0, y0, x1, y1]: EdgePiece['box']) => (x1 - x0) * (y1 - y0), common = (a: EdgePiece['box'], b: EdgePiece['box']) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
	const kept: EdgePiece[] = [];
	for (const f of found.sort((p, q) => q.share - p.share)) if (kept.every((k) => common(k.box, f.box) < 0.3 * Math.min(size(k.box), size(f.box)))) kept.push(f);
	return kept.sort((p, q) => SIDES.indexOf(p.side) - SIDES.indexOf(q.side) || p.box[0] + p.box[1] - q.box[0] - q.box[1]);
}
