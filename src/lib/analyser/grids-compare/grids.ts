// More grids to lay over the photo, and the ways round each one can be turned. No DOM and no scores.
// One definition per grid: `drawing` gives the lines and curves in shares of the frame, and the photo, the twins and the tests all read it.
// The methods of crops.ts are drawn by its own `guides`, so a method has the same lines here and in a crop.
import { guides, type Crop, type Line, type Method } from '../crops.ts';

export const GRIDS = ['armature', 'basic', 'boxes', 'circles', 'fifths', 'mesh', 'nested', 'roots', 'triangle'] as const;
export type Grid = (typeof GRIDS)[number];
export type Overlay = Grid | Exclude<Method, 'even' | 'fill'>;
/** Everything that can lie over the whole photo, in one fixed order: by English name. */
export const OVERLAYS: readonly Overlay[] = ['centre', 'circles', 'diagonal', 'dynamic', 'basic', 'fifths', 'golden', 'nested', 'boxes', 'spiral', 'armature', 'quarters', 'rabatment', 'roots', 'thirds', 'mesh', 'triangle'];
type Corner = 'rb' | 'lb' | 'rt' | 'lt';
/** Which way round a grid lies. A corner says where the small end of the figure is, and `side` that the figure lies on its side. */
export type Turn = 'one' | 'both' | 'falls' | 'rises' | 'middle' | 'ends' | 'start' | 'end' | 'up' | 'right' | 'down' | 'left' | Corner | `${Corner}-side`;
export interface Drawing { lines: Line[]; curves: [number, number][][] }
/** Why a grid has nothing to draw in this shape. */
export type NoGrid = 'square' | 'short';

const PHI = 0.618034;
/** Lines closer than this share of the long side are the same line to the eye. The same limit as in crops.ts. */
const SAME = 0.012;
const CORNERS: Corner[] = ['rb', 'lb', 'rt', 'lt'], EIGHT: Turn[] = [...CORNERS, ...CORNERS.map((c): Turn => `${c}-side`)];
const square = (a: number) => Math.abs(a - 1) < SAME;

/** What the description of a grid depends on. 'half': the two small frames of dynamic symmetry meet in the middle, as in a photo of about 1.41:1. */
export type Shape = 'square' | 'half' | 'other';
export const shapesOf = (a: number): Shape[] => (square(a) ? ['square'] : Math.abs(Math.min(a, 1 / a) ** 2 - 0.5) < SAME ? ['other', 'half'] : ['other']);

/** The ways round a grid can lie in a frame of width : height `a`. The first one is shown first. */
export function turnsOf(id: Overlay, a: number): Turn[] {
	switch (id) {
		case 'dynamic': return square(a) ? ['both'] : ['both', 'falls', 'rises'];
		case 'circles': return square(a) ? ['middle'] : ['middle', 'ends'];
		case 'roots': return ['start', 'end'];
		case 'triangle': return ['up', 'right', 'down', 'left'];
		case 'boxes': case 'spiral': return EIGHT;
		default: return ['one'];
	}
}

/** A method of crops.ts over the whole frame. `x` and `y` tell it which way round. */
const whole = (method: Method, a: number, x = 0.5, y = 0.5) => guides({ method, spot: 'middle', rect: [0, 0, 1, 1], kept: 1, x, y, pin: [0.5, 0.5], cross: true } satisfies Crop, a);
/** The same drawing with across and down changing places. */
const swap = (d: Drawing): Drawing => ({ lines: d.lines.map(([x0, y0, x1, y1]) => [y0, x0, y1, x1]), curves: d.curves.map((c) => c.map(([x, y]) => [y, x])) });
const flip = (d: Drawing, fx: boolean, fy: boolean): Drawing => { const X = (x: number) => (fx ? 1 - x : x), Y = (y: number) => (fy ? 1 - y : y); return { lines: d.lines.map(([x0, y0, x1, y1]) => [X(x0), Y(y0), X(x1), Y(y1)]), curves: d.curves.map((c) => c.map(([x, y]) => [X(x), Y(y)])) }; };
const up = (x: number): Line => [x, 0, x, 1], lev = (y: number): Line => [0, y, 1, y], both = (at: number[]) => at.flatMap((p) => [up(p), lev(p)]);
/** Part of a circle around (cx, cy), all three in heights of a wide frame, as shares of that frame. */
const arc = (a: number, cx: number, cy: number, r: number, from = 0, to = 2 * Math.PI) => Array.from({ length: 97 }, (_, i): [number, number] => { const t = from + (to - from) * i / 96; return [(cx + r * Math.cos(t)) / a, cy + r * Math.sin(t)]; });

/** What a grid draws in a frame of width : height `a`, in shares of the frame. A turn that the grid does not have there counts as its first one. */
export function drawing(id: Overlay, a: number, want?: Turn): Drawing | NoGrid {
	const turns = turnsOf(id, a), turn = want && turns.includes(want) ? want : turns[0], only = (lines: Line[]): Drawing => ({ lines, curves: [] });
	switch (id) {
		case 'fifths': return only(both([0.2, 0.4, 0.6, 0.8]));
		// the golden ratio's lines, and the same division once more inside the two outer strips
		case 'nested': return only(both([PHI * (1 - PHI), 1 - PHI, PHI, 1 - PHI * (1 - PHI)]));
		// two diagonals, each corner to the middle of the two sides it does not touch, and the four middles joined: 14 lines
		case 'armature': return only([[0, 0, 1, 1], [0, 1, 1, 0], [0, 0, 0.5, 1], [0, 0, 1, 0.5], [1, 0, 0.5, 1], [1, 0, 0, 0.5], [0, 1, 0.5, 0], [0, 1, 1, 0.5], [1, 1, 0.5, 0], [1, 1, 0, 0.5], [0.5, 0, 1, 0.5], [1, 0.5, 0.5, 1], [0.5, 1, 0, 0.5], [0, 0.5, 0.5, 0]]);
		case 'basic': {
			// dynamic symmetry both ways round, straight lines through its four crossings, and the far sides of the two small frames of the same shape
			const p = 1 / (1 + a * a), q = a > 1 ? 1 / (a * a) : a * a, d = drawing('dynamic', a, 'both') as Drawing, side = a > 1 ? up : lev;
			return only([...d.lines, ...(Math.abs(p - 0.5) < SAME ? both([0.5]) : both([p, 1 - p])), ...(q > 1 - 2 * SAME ? [] : Math.abs(q - 0.5) < SAME ? [side(0.5)] : [side(q), side(1 - q)])]);
		}
		case 'mesh': {
			// squares with a quarter of the short side, counted from the middle, so what is left over is the same at both ends
			const n = 4 * Math.max(a, 1 / a), long: number[] = [0.5]; for (let k = 1; k / n < 0.5 - SAME / 2; k++) long.push(0.5 - k / n, 0.5 + k / n);
			const [x, y] = a >= 1 ? [long, [0.25, 0.5, 0.75]] : [[0.25, 0.5, 0.75], long]; return only([...x.map(up), ...y.map(lev)]);
		}
		case 'triangle': { const t: Line[] = [[0, 1, 0.5, 0], [0.5, 0, 1, 1]]; return turn === 'up' ? only(t) : turn === 'down' ? flip(only(t), false, true) : turn === 'left' ? swap(only(t)) : flip(swap(only(t)), true, false); }
		case 'circles': {
			if (a < 1) { const d = drawing(id, 1 / a, turn) as Drawing; return swap(d); }
			return { lines: [], curves: (turn === 'middle' ? [a / 2] : [0.5, a - 0.5]).map((x) => arc(a, x, 0.5, 0.5)) };
		}
		case 'roots': {
			if (a < 1) { const d = drawing(id, 1 / a, turn); return typeof d === 'string' ? d : swap(d); }
			const n = [1, 2, 3, 4, 5].filter((k) => Math.sqrt(k) < a * (1 - SAME)); if (n.length < 2) return 'short';
			// each one is as long as the diagonal of the one before it: the arc carries that diagonal down to the long side
			const d: Drawing = { lines: n.map((k) => up(Math.sqrt(k) / a)), curves: n.slice(1).map((k) => arc(a, 0, 0, Math.sqrt(k), Math.asin(1 / Math.sqrt(k)), 0)) };
			return turn === 'end' ? flip(d, true, false) : d;
		}
		case 'boxes': {
			// a square off the left, the top, the right and the bottom of what is left, again and again: the squares that the golden spiral runs through
			const r = [0, 0, 1, 1], lines: Line[] = [];
			for (let i = 0; i < 8; i++) { const w = (r[2] - r[0]) * PHI, h = (r[3] - r[1]) * PHI; if (i % 2) { const y = i % 4 === 1 ? r[1] + h : r[3] - h; lines.push([r[0], y, r[2], y]); r[i % 4 === 1 ? 1 : 3] = y; } else { const x = i % 4 ? r[2] - w : r[0] + w; lines.push([x, r[1], x, r[3]]); r[i % 4 ? 2 : 0] = x; } }
			return lay(only(lines), a, turn);
		}
		// crops.ts draws the spiral lying down in a wide frame; it is asked for that one, and all eight ways round come from it
		case 'spiral': return lay({ lines: [], curves: [whole('spiral', 2, 0.9, 0.9).path] }, a, turn);
		case 'dynamic': return only((turn === 'both' ? [0.3, 0.7] : [turn === 'falls' ? 0.3 : 0.7]).flatMap((x) => whole('dynamic', a, x, 0.3).lines));
		case 'rabatment': return square(a) ? 'square' : only(whole('rabatment', a).lines);
		default: return only(whole(id, a).lines);
	}
}
/** A figure made for a wide frame with its small end at the lower right, laid the way that is asked for. A tall frame takes it turned, as crops.ts does. */
function lay(d: Drawing, a: number, turn: Turn): Drawing { const side = turn.endsWith('-side') !== a < 1 - 1e-4; return flip(side ? swap(d) : d, turn[0] === 'l', turn[1] === 't'); }

/** The drawing as an SVG path in a frame of `w` by `h` whose upper left corner is at `x0`, `y0`. Empty when there is nothing to draw. */
export function overlayPath(id: Overlay, w: number, h: number, turn?: Turn, x0 = 0, y0 = 0) {
	const d = drawing(id, w / h, turn); if (typeof d === 'string') return '';
	const at = (x: number, y: number) => `${(x0 + x * w).toFixed(1)} ${(y0 + y * h).toFixed(1)}`;
	return d.lines.map((l) => `M${at(l[0], l[1])}L${at(l[2], l[3])}`).join('') + d.curves.map((c) => 'M' + c.map((p) => at(...p)).join('L')).join('');
}

/** Whether two drawings show the same lines in a frame of width : height `a`: every point of each one lies within SAME of the other. */
export function sameLines(p: Drawing, q: Drawing, a: number) {
	const W = Math.min(1, a), H = Math.min(1, 1 / a);       // in long sides of the frame
	const segs = (d: Drawing) => [...d.lines, ...d.curves.flatMap((c) => c.slice(1).map((e, i): Line => [...c[i], ...e]))].map(([x0, y0, x1, y1]): Line => [x0 * W, y0 * H, x1 * W, y1 * H]);
	const s = segs(p), t = segs(q), near = (x: number, y: number, list: Line[]) => list.some(([ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, k = L ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / L)) : 0; return Math.hypot(x - ax - k * dx, y - ay - k * dy) < SAME; });
	const inside = (one: Line[], other: Line[]) => one.every(([x0, y0, x1, y1]) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.02)); for (let i = 0; i <= n; i++) if (!near(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, other)) return false; return true; });
	return inside(s, t) && inside(t, s);
}

/** Grids that draw the same lines in this frame, or one grid on its own. */
export interface Choice { ids: Overlay[]; why: NoGrid | null }
export function choicesFor(a: number): Choice[] {
	const out: (Choice & { d: Drawing | null })[] = [];
	for (const id of OVERLAYS) {
		const d = drawing(id, a); if (typeof d === 'string') { out.push({ ids: [id], why: d, d: null }); continue; }
		const twin = out.find((c) => c.d && sameLines(c.d, d, a)); if (twin) twin.ids.push(id); else out.push({ ids: [id], why: null, d });
	}
	return out.map(({ ids, why }) => ({ ids, why }));
}
