// Crops by every method in every shape, worked out by geometry alone. No DOM and no scores.
// The rule of the app: each method shows one of its places to start from, picked by one fixed rule (startOf), and the visitor moves on from there.
// That is a starting point and says nothing about which crop is good; the page tells the visitor so.
// Every crop looks at all objects: the ones that count are kept whole and the ones to leave out stay outside, wherever the photo has room for that.
// Methods and shapes stand in one fixed order for every photo: methods by their English name, shapes from narrow to wide.
import type { Box } from './core.ts';
import { areaOf, strips, within } from './corners.ts';

export const METHODS = ['centre', 'diagonal', 'dynamic', 'even', 'fill', 'golden', 'spiral', 'quarters', 'rabatment', 'thirds'] as const;
export type Method = (typeof METHODS)[number];

/** Shapes as width : height; 0 stands for the shape of the photo itself. */
export const SHAPES: { id: string; r: number }[] = [
	{ id: 'photo', r: 0 }, { id: '9:16', r: 9 / 16 }, { id: '1:1.618', r: 0.618034 }, { id: '2:3', r: 2 / 3 }, { id: '3:4', r: 3 / 4 }, { id: '4:5', r: 4 / 5 }, { id: '1:1', r: 1 },
	{ id: '5:4', r: 5 / 4 }, { id: '4:3', r: 4 / 3 }, { id: '3:2', r: 3 / 2 }, { id: '1.618:1', r: 1.618034 }, { id: '16:9', r: 16 / 9 }, { id: '2:1', r: 2 },
];

/** Where something sits: a crossing of lines, or one line. `long` and `short` are the lines of dynamic symmetry. */
export type SpotId = 'middle' | 'lt' | 'rt' | 'lb' | 'rb' | 'left' | 'right' | 'upper' | 'lower' | 'upright' | 'level' | 'even' | 'whole' | 'long' | 'short' | 'curve';
/** The corners of an object that was marked by them. Its box can be far larger than the object itself. */
export type Corners = [x: number, y: number][];
/** One object that the crops keep whole. The centre may differ from the middle of its box. */
export interface Part { tag: string; x: number; y: number; box: Box; corners?: Corners }
/** One object on a line or a crossing of a crop. */
export interface Hit { tag: string; spot: SpotId }
/** One crop. `spot` names the place, so a choice can be found again; `x` and `y` are where the point sits in the crop, or which way round the figure is;
 *  `pin` is the point of the photo that keeps its place in the frame when the crop is made smaller. */
export interface Crop { method: Method; spot: string; rect: Box; kept: number; x: number | null; y: number | null; pin: [number, number]; cross: boolean }
/** Why a method has no crop in this shape. */
export type NoCrop = 'square' | 'needsOutline' | 'noLevelLine' | 'noRoom';
/** What the crops are built from. All `parts` stay whole and all of `out` stays outside wherever the photo has room for that.
 *  What is placed: with `each`, the objects themselves; without it one point (the subject's centre, the middle of all objects or a marked spot) or a long level line. */
export interface Target { x: number; y: number; line: boolean; each: boolean; parts: Part[]; out: Box[];
	/** The corners of the places in `out` that were marked by them, under the same numbers. */
	outCorners?: (Corners | undefined)[] }

const PHI = 0.618034, POLE = 0.276393;       // the spiral's centre point sits 0.2764 from the nearest sides
/** Lines closer than this are the same line to the eye and to the subject finder. */
const SAME = 0.012;
const LEAST = 0.01;       // below a hundredth of the photo there is nothing left to look at
const clip = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
const area = (b: Box) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const over = (a: Box, b: Box): Box => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const holds = (a: Box, b: Box, e = 2e-3) => a[0] <= b[0] + e && a[1] <= b[1] + e && a[2] >= b[2] - e && a[3] >= b[3] - e;
/** One box around several. */
export const around = (b: Box[]): Box | null => (b.length ? b.reduce((s, x) => [Math.min(s[0], x[0]), Math.min(s[1], x[1]), Math.max(s[2], x[2]), Math.max(s[3], x[3])]) : null);

// ---------- the lines of a method ----------
/** A line in shares of the crop: a*u + b*v = c. */
interface Rule { id: SpotId; a: number; b: number; c: number }
const upright = (id: SpotId, p: number): Rule => ({ id, a: 1, b: 0, c: p }), flat = (id: SpotId, p: number): Rule => ({ id, a: 0, b: 1, c: p });
const grid = (p: number): Rule[] => [upright('left', p), upright('right', 1 - p), flat('upper', p), flat('lower', 1 - p)];
/** The line sets of a method. A set is what the method draws at one time: dynamic symmetry has two mirrored ones. `r` is width : height of the crop. */
function rules(method: Method, r: number): Rule[][] {
	switch (method) {
		case 'centre': return [[upright('upright', 0.5), flat('level', 0.5)]];
		case 'golden': return [grid(1 - PHI)];
		case 'thirds': return [grid(1 / 3)];
		case 'quarters': return [grid(1 / 4)];
		case 'rabatment': {
			if (Math.abs(r - 1) < SAME) return [];
			const p = r > 1 ? 1 / r : r, near = Math.min(p, 1 - p);
			if (Math.abs(near - 0.5) < SAME) return [[r > 1 ? upright('upright', 0.5) : flat('level', 0.5)]];
			return [r > 1 ? [upright('left', near), upright('right', 1 - near)] : [flat('upper', near), flat('lower', 1 - near)]];
		}
		// 45° lines from the corners: equally far from the two sides that meet there
		case 'diagonal': return [[{ id: 'lt', a: r, b: -1, c: 0 }, { id: 'rt', a: r, b: 1, c: r }, { id: 'lb', a: r, b: 1, c: 1 }, { id: 'rb', a: r, b: -1, c: r - 1 }]];
		case 'dynamic': {
			// a diagonal and the two lines from the other corners that meet it at a right angle
			const p = 1 / (1 + r * r), set: Rule[] = [{ id: 'long', a: 1, b: -1, c: 0 }, { id: 'short', a: 1 - p, b: p, c: p }, { id: 'short', a: 1 - p, b: p, c: 1 - p }];
			return [set, set.map((l) => ({ ...l, a: -l.a, c: l.c - l.a }))];
		}
		default: return [];
	}
}
/** A place for one point: a crossing (both numbers), an upright line (x only) or a level line (y only). */
interface Spot { id: SpotId; x: number | null; y: number | null }
const middle: Spot[] = [{ id: 'middle', x: 0.5, y: 0.5 }, { id: 'upright', x: 0.5, y: null }, { id: 'level', x: null, y: 0.5 }];
const crossings = (p: number): Spot[] => [{ id: 'lt', x: p, y: p }, { id: 'rt', x: 1 - p, y: p }, { id: 'lb', x: p, y: 1 - p }, { id: 'rb', x: 1 - p, y: 1 - p }];
function spots(method: Method, r: number): Spot[] {
	switch (method) {
		case 'centre': return middle;
		case 'spiral': return crossings(POLE);
		case 'dynamic': { const p = 1 / (1 + r * r); return Math.abs(p - 0.5) < SAME ? middle.slice(0, 1) : crossings(Math.min(p, 1 - p)); }
		default: { const all = rules(method, r).flat(); return [...(all.length === 4 ? crossings(all[0].c) : []), ...all.map((l) => (l.a ? { id: l.id, x: l.c, y: null } : { id: l.id, x: null, y: l.c }))]; }
	}
}

// ---------- the largest crop under given conditions ----------
/** One condition on a crop with its corner at (x, y) and the width w, in pixels: x*[0] + y*[1] + w*[2] = [3], or at most [3]. */
type Plane = [x: number, y: number, w: number, rest: number];
function meet(p: Plane, q: Plane, r: Plane): [number, number, number] | null {
	const c0 = q[1] * r[2] - q[2] * r[1], c1 = q[2] * r[0] - q[0] * r[2], c2 = q[0] * r[1] - q[1] * r[0], det = p[0] * c0 + p[1] * c1 + p[2] * c2;
	if (Math.abs(det) < 1e-9) return null;
	const x = (p[3] * c0 + p[1] * (q[2] * r[3] - q[3] * r[2]) + p[2] * (q[3] * r[1] - q[1] * r[3])) / det;
	const y = (p[0] * (q[3] * r[2] - q[2] * r[3]) + p[3] * c1 + p[2] * (q[0] * r[3] - q[3] * r[0])) / det;
	return [x, y, (p[0] * (q[1] * r[3] - q[3] * r[1]) + p[1] * (q[3] * r[0] - q[0] * r[3]) + p[3] * c2) / det];
}
/** A photo of W by H, a shape r, the part of the photo a crop may use, and what it has to hold. */
interface Frame { W: number; H: number; r: number; limits: Plane[] }
function frameFor(W: number, H: number, r: number, room: Box, need: Box | null): Frame {
	const limits: Plane[] = [[-1, 0, 0, -room[0] * W], [0, -1, 0, -room[1] * H], [1, 0, 1, room[2] * W], [0, 1, 1 / r, room[3] * H]];
	if (need) limits.push([1, 0, 0, need[0] * W], [0, 1, 0, need[1] * H], [-1, 0, -1, -need[2] * W], [0, -1, -1 / r, -need[3] * H]);
	return { W, H, r, limits };
}
/** The point (x, y) of the photo on a line of the crop, as a condition. */
const onRule = (f: Frame, l: Rule, x: number, y: number): Plane => [l.a, l.b * f.r, l.c, l.a * x * f.W + l.b * f.r * y * f.H];
/** The largest crop that meets every condition in `on` and stays within the limits. Where it can still slide, it stops as close as it can to the place that trims opposite sides evenly. */
function largest(f: Frame, on: Plane[]): Box | null {
	const { limits: G, W, H, r } = f, e = 1e-6 * Math.max(W, H), n = G.length; let best = 0, ends: [number, number, number][] = [];
	const look = (p: [number, number, number] | null) => {
		if (!p || p[2] < best - e || !(p[2] > 0)) return;
		for (const g of G) if (g[0] * p[0] + g[1] * p[1] + g[2] * p[2] > g[3] + e) return;
		if (p[2] > best + e) { best = p[2]; ends = [p]; } else ends.push(p);
	};
	if (on.length === 3) look(meet(on[0], on[1], on[2]));
	else if (on.length === 2) for (const g of G) look(meet(on[0], on[1], g));
	else for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) look(meet(on[0], G[i], G[j]));
	if (!ends.length) return null;
	const w = best, h = w / r, far = (a: [number, number, number], b: [number, number, number]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
	const a = ends[0], b = ends.reduce((s, p) => (far(p, a) > far(s, a) ? p : s)), d = [b[0] - a[0], b[1] - a[1]], L = d[0] * d[0] + d[1] * d[1];
	const k = L > e * e ? clip((((W - w) / 2 - a[0]) * d[0] + ((H - h) / 2 - a[1]) * d[1]) / L, 0, 1) : 0, x = a[0] + k * d[0], y = a[1] + k * d[1];
	return [clip(x / W, 0, 1), clip(y / H, 0, 1), clip((x + w) / W, 0, 1), clip((y + h) / H, 0, 1)];
}

// ---------- what a crop keeps and what it leaves out ----------
/** What a crop has to hold of an object: its box with a sliver of air. Where the photo itself already cuts the object off, a little more may go: a seventh of it in all, shared by the sides that are cut. */
function needOf(b: Box): Box {
	const air = 0.01, near = SAME, sides = Number(b[0] < near) + Number(b[1] < near) + Number(b[2] > 1 - near) + Number(b[3] > 1 - near), k = 7 * Math.max(1, sides), w = (b[2] - b[0]) / k, h = (b[3] - b[1]) / k;
	return [b[0] < near ? b[0] + w : Math.max(0, b[0] - air), b[1] < near ? b[1] + h : Math.max(0, b[1] - air), b[2] > 1 - near ? b[2] - w : Math.min(1, b[2] + air), b[3] > 1 - near ? b[3] - h : Math.min(1, b[3] + air)];
}
/** The object as it has to be to count as whole: like `needOf`, without the air. */
const bare = (b: Box): Box => { const n = needOf(b); return [Math.max(b[0], n[0]), Math.max(b[1], n[1]), Math.min(b[2], n[2]), Math.min(b[3], n[3])]; };
/** What a crop does to the objects: `cut` go partly outside, `gone` completely, and `stays` are the places in `t.out` that are still in it. */
export function effect(rect: Box, t: Target): { cut: string[]; gone: string[]; stays: number[] } {
	const cut: string[] = [], gone: string[] = [];
	for (const p of t.parts) if (!holds(rect, bare(p.box))) ((p.corners ? areaOf(within(p.corners, rect)) > 1e-6 : area(over(rect, p.box)) > 0) ? cut : gone).push(p.tag);
	return { cut, gone, stays: t.out.flatMap((b, i) => { const c = t.outCorners?.[i]; return (c ? areaOf(within(c, rect)) > 0.2 * areaOf(c) : area(over(rect, b)) > 0.2 * area(b)) ? [i] : []; }) };
}
/** The largest parts of the photo without the places in `out` that still hold `need`. A place that cannot be left out is let in, and the page says so. */
function rooms(out: Box[], need: Box | null): Box[] {
	let list: Box[] = [[0, 0, 1, 1]];
	for (const b of out) {
		const next: Box[] = [];
		for (const r of list) {
			if (area(over(r, b)) <= 1e-9) { next.push(r); continue; }
			// the cut runs along the side of the place, or along the object where the two overlap a little
			const w = (b[2] - b[0]) * 0.2, h = (b[3] - b[1]) * 0.2, n = need ?? b, x0 = need ? clip(n[2], b[0], b[0] + w) : b[0], x1 = need ? clip(n[0], b[2] - w, b[2]) : b[2], y0 = need ? clip(n[3], b[1], b[1] + h) : b[1], y1 = need ? clip(n[1], b[3] - h, b[3]) : b[3];
			for (const q of [[r[0], r[1], x0, r[3]], [x1, r[1], r[2], r[3]], [r[0], r[1], r[2], y0], [r[0], y1, r[2], r[3]]] as Box[]) if (area(q) >= LEAST && q[2] > q[0] && q[3] > q[1] && (!need || holds(q, need, 1e-6))) next.push(q);
		}
		if (next.length) list = next.filter((a, i) => !next.some((c, j) => i !== j && holds(c, a, 1e-9) && (!holds(a, c, 1e-9) || j < i)));
		if (list.length > MANY) list = list.sort((a, b) => area(b) - area(a)).slice(0, MANY);
	}
	return list;
}
/** A slanted place is left out strip by strip, which gives many free parts; the largest are enough. */
const MANY = 24;

// ---------- the places of a method ----------
/** Every place a method offers for this photo and shape, in a fixed order. `ratio` is the crop's width : height. */
export function placesOf(method: Method, W: number, H: number, ratio: number, t: Target): Crop[] | NoCrop {
	const key = `${method}|${W}|${H}|${ratio}`; let known = memory.get(t); if (!known) memory.set(t, known = new Map());
	let p = known.get(key); if (!p) known.set(key, p = work(method, W, H, ratio, t)); return p;
}
const memory = new WeakMap<Target, Map<string, Crop[] | NoCrop>>();
const WHOLE: Box = [0, 0, 1, 1];

function work(method: Method, W: number, H: number, ratio: number, t: Target): Crop[] | NoCrop {
	const r = ratio || W / H, all = around(t.parts.map((p) => needOf(p.box))), free = rooms(t.out.flatMap((b, i) => { const c = t.outCorners?.[i]; return c ? strips(c) : [b]; }), all), some = t.out.length > 0;
	/** The conditions a crop is looked for under, one step looser each time: whole objects come first, then the places to leave out. The first step that gives a crop is used. */
	const steps = (own: Box | null): [Box[], Box | null][] => [[free, all], ...(some ? [[[WHOLE], all]] as [Box[], Box | null][] : []), ...(own ? [[free, own], [[WHOLE], own]] as [Box[], Box | null][] : []), [free, null], [[WHOLE], null]];
	const bigger = (a: Box | null, b: Box | null) => (!a || (b && area(b) > area(a) + 1e-9) ? b : a);
	const find = (on: (f: Frame) => Plane[], own: Box | null = null): Box | null => {
		for (const [list, need] of steps(own)) { const c = list.map((room) => { const f = frameFor(W, H, r, room, need); return largest(f, on(f)); }).reduce(bigger, null); if (c && area(c) >= LEAST) return c; }
		return null;
	};
	const crop = (spot: string, rect: Box, x: number | null, y: number | null, pin: [number, number], cross: boolean): Crop => ({ method, spot, rect, kept: area(rect), x, y, pin, cross });
	const point = (s: Spot, px: number, py: number): Crop[] => {
		const c = find((f) => [...(s.x === null ? [] : [onRule(f, upright(s.id, s.x), px, py)]), ...(s.y === null ? [] : [onRule(f, flat(s.id, s.y), px, py)])], t.line ? null : [px, py, px, py]);
		return c ? [crop(s.id, c, s.x, s.y, [s.x === null && all ? (all[0] + all[2]) / 2 : px, s.y === null && all ? (all[1] + all[3]) / 2 : py], s.x !== null && s.y !== null)] : [];
	};
	let out: Crop[] = [];
	if (method === 'even') out = point({ id: 'even', x: 0.5, y: 0.5 }, 0.5, 0.5).map((c) => ({ ...c, x: null, y: null, pin: [0.5, 0.5] }));
	else if (method === 'fill') { const b = around(t.parts.map((p) => p.box)); if (!b) return 'needsOutline'; const c = filled(W, H, r, b, free); out = !(area(c) > 0) ? [] : [crop('whole', c, null, null, [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], false)]; }
	else {
		if (method !== 'spiral' && !rules(method, r).length) return 'square';
		if (method === 'centre' && t.each && all) { const m = around(t.parts.map((p) => p.box))!; out = middle.flatMap((s) => point(s, (m[0] + m[2]) / 2, (m[1] + m[3]) / 2)); }
		else if (t.each) out = method === 'spiral' ? curled() : lined();
		else if (method === 'diagonal') {
			if (t.line) return 'noLevelLine';
			out = rules(method, r)[0].flatMap((l) => { const c = find((f) => [onRule(f, l, t.x, t.y)], [t.x, t.y, t.x, t.y]); return c && holds(c, [t.x, t.y, t.x, t.y], 1e-6) ? [crop(l.id, c, (t.x - c[0]) / (c[2] - c[0]), (t.y - c[1]) / (c[3] - c[1]), [t.x, t.y], false)] : []; });
		} else {
			const s = spots(method, r).filter((x) => !t.line || x.x === null); if (!s.length) return 'noLevelLine';
			out = s.flatMap((x) => point(x, t.x, t.y));
		}
	}
	return out.length ? out : 'noRoom';

	/** Several objects on straight lines. Up to three conditions "this object on that line" settle a crop, so all pairs and triples are tried, and one alone.
	 *  Of the crops with the same objects on the same lines the largest is kept. */
	function lined(): Crop[] {
		const P = t.parts, sets = rules(method, r), many = P.length <= 8; let found: Found[] = [];
		for (const [own, clear] of LOOSER) {
			if (!clear && !some) continue;
			sets.forEach((set, turn) => {
				const pairs = P.flatMap((p) => set.map((l) => ({ p, l })));
				const tryOn = (list: typeof pairs) => {
					const need = own === 2 ? null : own ? around(list.map((x) => needOf(x.p.box))) : all;
					for (const room of clear ? free : [WHOLE]) {
						const f = frameFor(W, H, r, room, need), c = largest(f, list.map((x) => onRule(f, x.l, x.p.x, x.p.y)));
						if (c && area(c) >= LEAST && (own < 2 || list.every((x) => holds(c, [x.p.x, x.p.y, x.p.x, x.p.y], 0)))) found.push({ rect: c, turn, hits: hitsOn(c, set) });
					}
				};
				for (let i = 0; i < pairs.length; i++) { tryOn([pairs[i]]); for (let j = i + 1; j < pairs.length; j++) { tryOn([pairs[i], pairs[j]]); if (many) for (let k = j + 1; k < pairs.length; k++) tryOn([pairs[i], pairs[j], pairs[k]]); } }
			});
			if (found.length) break;
		}
		return tidy(found).map((c) => {
			const q = 1 / (1 + r * r), x = method === 'dynamic' ? (c.turn ? 1 - q : q) : 0.5, y = method === 'dynamic' ? q : 0.5, at = (list: SpotId[]) => { const h = c.hits.find((v) => list.includes(v.spot)); return P.find((p) => p.tag === h?.tag); };
			const both = P.find((p) => p.tag === c.hits.find((h) => ['lt', 'rt', 'lb', 'rb', 'middle'].includes(h.spot))?.tag) ?? (method === 'dynamic' || method === 'diagonal' ? P.find((p) => p.tag === c.hits[0].tag) : undefined), mid = around(P.map((p) => p.box))!;
			return crop(nameOf(c.hits), c.rect, x, y, [(both ?? at(['left', 'right', 'upright']))?.x ?? (mid[0] + mid[2]) / 2, (both ?? at(['upper', 'lower', 'level']))?.y ?? (mid[1] + mid[3]) / 2], c.hits.some((h) => crossed(h.spot)));
		});
	}
	/** Which objects of this crop stand on the lines of a set, and where. */
	function hitsOn(c: Box, set: Rule[]): Hit[] { return t.parts.flatMap((p) => { const s = seat(c, set, p, method, W, H); return s ? [{ tag: p.tag, spot: s }] : []; }); }
	/** Several objects and the spiral: one of them at its centre point, and the size at which another one falls on the curve. */
	function curled(): Crop[] {
		const found: Found[] = [], P = t.parts;
		for (const [own, clear] of LOOSER) {
			if (!clear && !some) continue;
			crossings(POLE).forEach((s, turn) => {
				const path = spiral(r, s.x! < 0.5, s.y! < 0.5);
				for (const p of P) for (const room of clear ? free : [WHOLE]) {
					const f = frameFor(W, H, r, room, own === 2 ? null : own ? needOf(p.box) : all), on = [onRule(f, upright('left', s.x!), p.x, p.y), onRule(f, flat('upper', s.y!), p.x, p.y)], big = largest(f, on); if (!big || area(big) < LEAST) continue;
					const rects = [big], full = (big[2] - big[0]) * W;
					for (const q of P) if (q !== p) for (let i = 1; i < path.length; i++) {
						// the other object lies on a ray from the centre point; where the ray meets the curve, the crop has this width
						const dx = (q.x - p.x) * W, dy = (q.y - p.y) * H * r, a = path[i - 1], b = path[i], ax = a[0] - s.x!, ay = a[1] - s.y!, ex = b[0] - a[0], ey = b[1] - a[1], det = ex * dy - ey * dx; if (Math.abs(det) < 1e-12) continue;
						const k = (ay * dx - ax * dy) / det, m = (ex * ay - ey * ax) / -det; if (k < 0 || k >= 1 || m <= 0) continue;
						const w = 1 / m; if (w > full * (1 + 1e-9)) continue; const h = w / r, x0 = p.x - s.x! * w / W, y0 = p.y - s.y! * h / H, c: Box = [x0, y0, x0 + w / W, y0 + h / H];
						if (area(c) >= LEAST && (own === 2 || (own ? holds(c, needOf(p.box), 1e-6) : !all || holds(c, all, 1e-6)))) rects.push(c);
					}
					for (const c of rects) found.push({ rect: c, turn, hits: [{ tag: p.tag, spot: s.id }, ...P.flatMap((q) => (q !== p && nearCurve(c, path, q, W, H) ? [{ tag: q.tag, spot: 'curve' as SpotId }] : []))] });
				}
			});
			if (found.length) break;
		}
		return tidy(found).map((c) => { const s = crossings(POLE)[c.turn], p = P.find((x) => x.tag === c.hits.find((h) => h.spot !== 'curve')!.tag)!; return crop(nameOf(c.hits), c.rect, s.x, s.y, [p.x, p.y], true); });
	}
}
/** The steps for several objects, one looser each time. First: 0 holds every object, 1 only those that are placed, 2 only their centres. Second: whether the places to leave out stay outside. */
const LOOSER: [0 | 1 | 2, boolean][] = [[0, true], [0, false], [1, true], [1, false], [2, true], [2, false]];
interface Found { rect: Box; turn: number; hits: Hit[] }
const crossed = (s: SpotId) => ['lt', 'rt', 'lb', 'rb', 'middle'].includes(s);
/** The name of a place with several objects: `1.left 3.right`. */
const nameOf = (h: Hit[]) => h.map((x) => `${x.tag}.${x.spot}`).join(' ');
/** The objects and where they stand, read back from the name of a place. Empty for a place that holds one point. */
export const hitsOf = (spot: string): Hit[] => (spot.includes('.') ? spot.split(' ').map((s) => { const [tag, id] = s.split('.'); return { tag, spot: id as SpotId }; }) : []);
/** One crop for each arrangement, the largest. An arrangement is left out when a crop that is as large has the same objects in the same seats and more. Most objects first, then the largest. */
function tidy(list: Found[]): Found[] {
	const best = new Map<string, Found>();
	for (const f of list) { if (!f.hits.length) continue; const k = `${f.turn}|${nameOf(f.hits)}`, b = best.get(k); if (!b || area(f.rect) > area(b.rect) + 1e-9) best.set(k, f); }
	const all = [...best.values()].sort((a, b) => b.hits.length - a.hits.length || area(b.rect) - area(a.rect)), kept: Found[] = [];
	for (const f of all) if (!kept.some((g) => area(g.rect) >= area(f.rect) - 1e-3 && f.hits.every((h) => g.hits.some((x) => x.tag === h.tag && (x.spot === h.spot || crossed(x.spot))))) && !kept.some((g) => alike(g.rect, f.rect))) kept.push(f);
	return kept;
}
/** Where an object's centre stands on a set of lines: on a crossing, on one line, or nowhere. A hundredth of the crop's long side counts as on the line. */
function seat(c: Box, set: Rule[], p: { x: number; y: number }, method: Method, W: number, H: number): SpotId | null {
	const w = (c[2] - c[0]) * W, h = (c[3] - c[1]) * H, u = (p.x - c[0]) * W / w, v = (p.y - c[1]) * H / h; if (u < 0 || v < 0 || u > 1 || v > 1) return null;
	const on = set.filter((l) => Math.abs(l.a * u + l.b * v - l.c) / Math.hypot(l.a / w, l.b / h) <= 0.01 * Math.max(w, h)); if (!on.length) return null;
	if (method === 'diagonal') return on[0].id;       // these lines are taken one by one, their crossings have no name
	const a = on.find((l) => l.a), b = on.find((l) => l.b && l !== a);
	if (!a || !b || (method !== 'dynamic' && a.b)) return on[0].id;
	return Math.abs(u - 0.5) < SAME && Math.abs(v - 0.5) < SAME ? 'middle' : ((u < 0.5 ? 'l' : 'r') + (v < 0.5 ? 't' : 'b')) as SpotId;
}
function nearCurve(c: Box, path: [number, number][], p: { x: number; y: number }, W: number, H: number) {
	const w = (c[2] - c[0]) * W, h = (c[3] - c[1]) * H, u = (p.x - c[0]) * W, v = (p.y - c[1]) * H, lim = 0.01 * Math.max(w, h);
	return path.some(([x, y], i) => { if (!i) return false; const ax = path[i - 1][0] * w, ay = path[i - 1][1] * h, dx = x * w - ax, dy = y * h - ay, L = dx * dx + dy * dy, k = L ? clip(((u - ax) * dx + (v - ay) * dy) / L, 0, 1) : 0; return Math.hypot(u - ax - k * dx, v - ay - k * dy) <= lim; });
}

/** Fill the frame: the smallest crop of this shape that holds everything with a tenth of the frame free on each side, where the photo has that much. */
function filled(W: number, H: number, r: number, b: Box, free: Box[]): Box {
	const bw = (b[2] - b[0]) * W, bh = (b[3] - b[1]) * H, tight = Math.max(bw, bh * r), fits = free.filter((q) => Math.min((q[2] - q[0]) * W, (q[3] - q[1]) * H * r) >= tight - 1e-6 && holds(q, b, 1e-6));
	const one = (q: Box): Box => {
		const w = Math.min(tight / 0.8, (q[2] - q[0]) * W, (q[3] - q[1]) * H * r), h = w / r, x0 = clip((b[0] + b[2]) / 2 * W - w / 2, q[0] * W, q[2] * W - w), y0 = clip((b[1] + b[3]) / 2 * H - h / 2, q[1] * H, q[3] * H - h);
		return [x0 / W, y0 / H, (x0 + w) / W, (y0 + h) / H];
	};
	return fits.length ? fits.map(one).reduce((a, c) => (area(c) > area(a) + 1e-9 ? c : a)) : one(WHOLE);
}

/** Where things may sit: on a crossing of two lines, or on one line with the other direction free. */
export type On = 'cross' | 'line';
/** The crop a method starts from. Of its crossings, or of its single lines, it is the one that keeps the most objects whole, then leaves out the most of what should stay outside,
 *  then has the most objects on the lines, then keeps the most of the photo. The page tells the visitor this rule. A method that has only one kind of place uses that kind. */
export function startOf(places: Crop[], on: On, t: Target): Crop {
	const kind = places.filter((p) => p.cross === (on === 'cross')), pool = kind.length ? kind : places;
	const rank = (c: Crop) => { const e = effect(c.rect, t); return [-e.cut.length - e.gone.length, -e.stays.length, hitsOf(c.spot).length, c.kept]; };
	return pool.map((c) => ({ c, k: rank(c) })).reduce((a, b) => { for (let i = 0; i < 4; i++) if (Math.abs(b.k[i] - a.k[i]) > 1e-6) return b.k[i] > a.k[i] ? b : a; return a; }).c;
}

/** The same crop, smaller: `k` is its new width as a share of the old one. What was placed keeps its place in the frame. */
export function tighter(c: Crop, k: number): Crop {
	const [x0, y0, x1, y1] = c.rect, px = clip(c.pin[0], x0, x1), py = clip(c.pin[1], y0, y1), rect: Box = [px - (px - x0) * k, py - (py - y0) * k, px + (x1 - px) * k, py + (y1 - py) * k];
	return { ...c, rect, kept: area(rect) };
}
/** For a camera that is still moving: every place of a method, as a frame of the full size of the shape. A crop has to stay inside the photo, while a camera can turn,
 *  so a frame here may reach past the edge of the picture. It lies as close to the middle of the picture as the place allows, and it is larger than the picture only where the objects would not fit into it otherwise. */
export function framesOf(method: Method, W: number, H: number, ratio: number, t: Target): Crop[] | NoCrop {
	const far = (v: number) => (v + 1) / 3, near = (v: number) => v * 3 - 1, wide = (b: Box) => b.map(far) as Box;       // the picture as the middle ninth of a larger one, so no place is lost to its edges
	const p = placesOf(method, W * 3, H * 3, ratio, { ...t, x: far(t.x), y: far(t.y), parts: t.parts.map((q) => ({ ...q, x: far(q.x), y: far(q.y), box: wide(q.box) })), out: [] });
	return typeof p === 'string' ? p : p.map((c) => aimed({ ...c, rect: c.rect.map(near) as Box, pin: [near(c.pin[0]), near(c.pin[1])] }, W, H, ratio || W / H, t));
}
function aimed(c: Crop, W: number, H: number, r: number, t: Target): Crop {
	const w = Math.min(W, H * r), h = w / r, hits = hitsOf(c.spot), part = (tag: string) => t.parts.find((p) => p.tag === tag)!, frame = (s: number, x: number, y: number): Crop => { const rect: Box = [0.5 + (x - s * w / 2) / W, 0.5 + (y - s * h / 2) / H, 0.5 + (x + s * w / 2) / W, 0.5 + (y + s * h / 2) / H]; return { ...c, rect, kept: area(rect) }; };
	if (c.method === 'even') return frame(1, 0, 0);
	if (c.method === 'fill') return c;
	// Where each object stands in the frame. A crossing settles both directions, a line only one. The middle of the frame is looked for, in pixels from the middle of the picture,
	// and `rest` + `size` * s is what the condition leaves for it when the frame is `s` times the full size.
	interface Row { x: number; y: number; rest: number; size: number }
	const base: Row[] = []; let fixed: number | null = null;
	const row = (px: number, py: number, a: number, b: number, v: number) => {
		let q: Row = { x: a / w, y: b / h, rest: a * (px - 0.5) * W / w + b * (py - 0.5) * H / h, size: (a + b) / 2 - v };
		const L = Math.hypot(q.x, q.y); q = { x: q.x / L, y: q.y / L, rest: q.rest / L, size: q.size / L };
		for (const e of base) { const k = q.x * e.x + q.y * e.y; q = { x: q.x - k * e.x, y: q.y - k * e.y, rest: q.rest - k * e.rest, size: q.size - k * e.size }; }
		const l = Math.hypot(q.x, q.y); if (l > 1e-6) base.push({ x: q.x / l, y: q.y / l, rest: q.rest / l, size: q.size / l });
		else if (fixed === null && Math.abs(q.size) > 1e-6 * w) { const s = -q.rest / q.size; if (s > 0) fixed = s; }       // two conditions of the same direction: the distance between the objects settles the size
	};
	const [x0, y0, x1, y1] = c.rect, list = hits.length ? hits.map((q) => ({ x: part(q.tag).x, y: part(q.tag).y, id: q.spot })) : [{ x: c.pin[0], y: c.pin[1], id: c.spot as SpotId }];
	const seats = list.map((q) => ({ ...q, u: (q.x - x0) / (x1 - x0), v: (q.y - y0) / (y1 - y0), both: (crossed(q.id) && c.method !== 'diagonal') || q.id === 'curve' }));
	/** The line of a set on which each object stands. Dynamic symmetry has two mirrored sets, and all objects stand on the lines of the same one. */
	const lines = rules(c.method, r).map((set) => { let off = 0; const on = seats.map((q) => { if (q.both) return null; const d = set.filter((l) => l.id === q.id).map((l) => ({ l, d: Math.abs(l.a * q.u + l.b * q.v - l.c) / Math.hypot(l.a, l.b) })).sort((a, b) => a.d - b.d)[0]; off += d?.d ?? 9; return d?.l ?? null; }); return { on, off }; }).sort((a, b) => a.off - b.off)[0]?.on ?? [];
	seats.forEach((q, i) => { const l = lines[i]; if (q.both) { row(q.x, q.y, 1, 0, q.u); row(q.x, q.y, 0, 1, q.v); } else if (l) row(q.x, q.y, l.a, l.b, l.c); });
	/** The frame of one size, slid along what is still free until it holds `need`. Null when it cannot. */
	const slid = (s: number, need: Box | null): Crop | null => {
		let x = 0, y = 0; for (const e of base) { const k = e.rest + e.size * s; x += k * e.x; y += k * e.y; } if (!need) return frame(s, x, y);
		const dir = base.length === 1 ? [-base[0].y, base[0].x] : [0, 0], n = [(need[0] - 0.5) * W, (need[1] - 0.5) * H, (need[2] - 0.5) * W, (need[3] - 0.5) * H], half = [s * w / 2, s * h / 2], at = [x, y]; let lo = -Infinity, hi = Infinity;
		for (const i of [0, 1]) {
			const from = n[i + 2] - half[i] - at[i], to = n[i] + half[i] - at[i], d = dir[i]; if (from > to + 1e-6) return null;
			if (Math.abs(d) < 1e-9) { if (from > 1e-6 || to < -1e-6) return null; } else { lo = Math.max(lo, Math.min(from / d, to / d)); hi = Math.min(hi, Math.max(from / d, to / d)); }
		}
		if (lo > hi + 1e-6) return null; const k = base.length === 1 ? clip(0, lo, hi) : 0; return frame(s, x + k * dir[0], y + k * dir[1]);
	};
	const all = around(t.parts.map((p) => needOf(p.box))), own = hits.length ? around(hits.map((x) => needOf(part(x.tag).box))) : all;
	const sits = (f: Crop | null) => (f && hits.every((x) => onLines(f, t, W, H).includes(x.tag)) ? f : null);       // objects that share a line only nearly need a large enough frame to count as standing on it
	if (fixed !== null) return sits(slid(fixed, all)) ?? sits(slid(fixed, own)) ?? c;
	for (const [need, most] of [[all, 1.5], [own, 3]] as const) for (let s = 1; s <= most; s += 0.02) { const f = sits(slid(s, need)); if (f) return f; }
	return hits.length ? c : slid(1, null)!;
}
/** The tags of the objects that stand on the lines of this crop, as it is now. */
export function onLines(c: Crop, t: Target, W: number, H: number): string[] {
	if (!t.each || c.method === 'even' || c.method === 'fill') return [];
	const r = (c.rect[2] - c.rect[0]) * W / ((c.rect[3] - c.rect[1]) * H);
	if (c.method === 'spiral') { const path = spiral(r, c.x! < 0.5, c.y! < 0.5); return t.parts.filter((p) => nearCurve(c.rect, path, p, W, H)).map((p) => p.tag); }
	const sets = rules(c.method, r), set = sets[c.method === 'dynamic' && Math.abs(c.x! - c.y!) > 1e-6 ? 1 : 0] ?? [];
	return t.parts.filter((p) => seat(c.rect, set, p, c.method, W, H)).map((p) => p.tag);
}

/** The same crop to the eye: all four sides within about a hundredth of the photo. */
export const alike = (a: Box, b: Box) => a.every((v, i) => Math.abs(v - b[i]) < SAME);

/** One card of the chooser. `crops` holds each method's own crop, in the order of `methods`. */
export interface Entry { methods: Method[]; crops: Crop[]; why: NoCrop | 'noTarget' | null }
/** One entry per method in the fixed order. Methods that end up with the same crop share one entry under all their names. `hand` is a place the visitor has chosen, `size` the width of every crop as a share of the largest.
 *  With nothing to place (`placed` is false) only Even trim has a crop. Where Even trim takes nothing off, it stands alone. */
export function entriesFor(W: number, H: number, ratio: number, t: Target, placed = true, on: On = 'cross', hand: { method: Method; spot: string } | null = null, size = 1): Entry[] {
	const out: Entry[] = [], largest: Box[] = [];
	for (const m of METHODS) {
		if (!placed && m !== 'even') { out.push({ methods: [m], crops: [], why: m === 'fill' ? 'needsOutline' : 'noTarget' }); continue; }
		const p = placesOf(m, W, H, ratio, t);
		if (typeof p === 'string') { out.push({ methods: [m], crops: [], why: p }); continue; }
		const big = (hand?.method === m && p.find((x) => x.spot === hand.spot)) || startOf(p, on, t), c = tighter(big, size), full = (x: Crop) => x.method === 'even' && x.kept > 0.999;
		// the same at full size and at the size shown: small crops of different methods can lie close together by chance
		const twin = out.find((e, i) => e.crops[0] && alike(largest[i], big.rect) && alike(e.crops[0].rect, c.rect) && !full(c) && !full(e.crops[0]));
		if (twin) { twin.methods.push(m); twin.crops.push(c); } else { largest[out.length] = big.rect; out.push({ methods: [m], crops: [c], why: null }); }
	}
	return out;
}

/** The golden spiral in a crop of this shape, from its outer end to its centre point, which lies to the left with `fx` and above with `fy`.
 *  A logarithmic spiral in a golden rectangle, fitted to the shape of the crop. It is drawn for a wide frame. A tall frame takes the same spiral turned on its side,
 *  across and down changing places: only then does it keep its true form there. */
function spiral(a: number, fx: boolean, fy: boolean): [number, number][] {
	const W = 1 + PHI, px = W * (1 - POLE), py = 1 - POLE, t0 = Math.atan2(1 - py, -px), r0 = Math.hypot(px, 1 - py), path: [number, number][] = [];
	for (let i = 0; i <= 300; i++) { const t = i / 300 * Math.PI * 6, r = r0 * PHI ** (t / (Math.PI / 2)), x = (px + r * Math.cos(t0 + t)) / W, y = py + r * Math.sin(t0 + t); const [u, v] = a < 1 - 1e-4 ? [y, x] : [x, y]; path.push([fx ? 1 - u : u, fy ? 1 - v : v]); }
	return path;
}

export type Line = [x0: number, y0: number, x1: number, y1: number];
/** The lines a method draws, in shares of the crop, and the spiral as a path. `a` is the crop's width : height. */
export function guides(c: Crop, a: number, box: Box | null = null): { lines: Line[]; path: [number, number][] } {
	const lines: Line[] = [], up = (x: number) => lines.push([x, 0, x, 1]), lev = (y: number) => lines.push([0, y, 1, y]), both = (p: number) => { up(p); up(1 - p); lev(p); lev(1 - p); };
	const path: [number, number][] = [];
	switch (c.method) {
		case 'centre': up(0.5); lev(0.5); break;
		case 'golden': both(1 - PHI); break;
		case 'thirds': both(1 / 3); break;
		case 'quarters': both(1 / 4); up(0.5); lev(0.5); break;
		case 'rabatment': if (a > 1) { up(1 / a); up(1 - 1 / a); } else { lev(a); lev(1 - a); } break;
		case 'diagonal': { const kx = Math.min(1, 1 / a), ky = Math.min(1, a); lines.push([0, 0, kx, ky], [1, 0, 1 - kx, ky], [0, 1, kx, 1 - ky], [1, 1, 1 - kx, 1 - ky]); break; }
		case 'dynamic': {
			// the diagonal through the crossing, and the two lines that meet it at a right angle
			const falls = c.x === null || c.y === null || Math.abs(c.x - c.y) < 1e-6, p = 1 / (1 + a * a);
			const cut = (x: number, y: number, tx: number, ty: number): Line => { const dx = tx - x, dy = ty - y, k = Math.min(dx > 0 ? (1 - x) / dx : dx < 0 ? -x / dx : Infinity, dy > 0 ? (1 - y) / dy : dy < 0 ? -y / dy : Infinity); return [x, y, x + dx * k, y + dy * k]; };
			const set: Line[] = [[0, 0, 1, 1], cut(0, 1, p, p), cut(1, 0, 1 - p, 1 - p)];
			lines.push(...(falls ? set : set.map(([x0, y0, x1, y1]): Line => [1 - x0, y0, 1 - x1, y1])));
			break;
		}
		case 'spiral': path.push(...spiral(a, (c.x ?? 1) < 0.5, (c.y ?? 1) < 0.5)); break;
		case 'fill': if (box) { const r = c.rect, q = (v: number, i: 0 | 1) => (v - r[i]) / (r[i + 2] - r[i]), [x0, y0, x1, y1] = [q(box[0], 0), q(box[1], 1), q(box[2], 0), q(box[3], 1)]; lines.push([x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]); } break;
	}
	return { lines, path };
}
