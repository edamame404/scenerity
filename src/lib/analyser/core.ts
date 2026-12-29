// Photo analyser: measures a photo's geometry, light and colour, and lists what is possible in the edit and at the next shoot.
// The rule of the app: research, analysis and guidance only. Nothing here scores a photo, ranks methods, picks a crop or turns the photo by
// itself. Lists come in a fixed order, and what depends on a choice is worked out after the visitor has made it.
// Began as a port of ~/src/photo-analyser/analyse.py without the depth model. No DOM here: it runs in a worker, and in Node for checks.
// Guidance comes out as message ids with numbers; strings.ts turns them into English or Ukrainian.
import { blur, clip, components, gray, lab, morph, norm, percentile, shrink, stretch, turn, turnedFrame, type Rgb } from './maps.ts';
import { findEdgePieces } from './edge-pieces.ts';
import { findLines, type Seg } from './lines.ts';
import type { Exif } from './exif.ts';

export const LONG = 1024;       // working size, long side
export const MODEL = 320;       // the subject model's input side
const OUTLINE = 0.3;            // a find reaches down to this part of the model's highest value; higher, and it loses legs and feet
const SURE = 0.55;              // how sure the model must be of a find, on average within its outline
const GROUP = 0.15;             // a find this large beside the strongest one is a subject as well
const LEAST = 0.0015;           // the smallest find, as a part of the frame
export type Side = 'left' | 'right' | 'top' | 'bottom';
export type Move = 'left' | 'right' | 'up' | 'down';
export type TiltFrom = 'horizon' | 'both' | 'upright';
export type Box = [x0: number, y0: number, x1: number, y1: number];
/** One thing that holds the eye. `share` is its part of the frame, `weight` how much it counts when several are taken together, `main` whether the first reading takes it as the subject. */
export interface Thing { id: number; box: Box; centre: [number, number]; share: number; weight: number; main: boolean }
/** One or several things taken together as the subject. */
export interface Subject { box: Box; centre: [number, number]; share: number; parts: number }
export interface Tone { mean: number; p5: number; p95: number; blown: number; crushed: number; castA: number; castB: number; saturation: number }
export type Tint = 'magenta' | 'green' | 'yellow' | 'blue';
/** One reading with what is possible, and the numbers in it. */
export type Advice =
	| { id: 'lean'; deg: number; ccw: boolean; from: TiltFrom; kept: number } | { id: 'turned'; deg: number; ccw: boolean; kept: number } | { id: 'levelCamera' }
	| { id: 'touches'; sides: Side[]; many: boolean } | { id: 'smallSubject'; share: number; many: boolean } | { id: 'largeSubject'; share: number; many: boolean } | { id: 'horizonPlace'; y: number }
	| { id: 'edgeSpot'; side: Side } | { id: 'checkEdges' }
	| { id: 'white'; share: number } | { id: 'black'; share: number } | { id: 'exposure' }
	| { id: 'lightness'; mean: number } | { id: 'contrast'; lo: number; hi: number } | { id: 'colour'; saturation: number }
	| { id: 'cast'; lean: Tint[] } | { id: 'whiteBalance' }
	| { id: 'slowShutter'; shutter: number; focal: number; equivalent: boolean } | { id: 'highIso'; iso: number; shutter: number | null }
	// about a crop the visitor has chosen
	| { id: 'cropCut'; cut: [Side, number][]; share: number } | { id: 'cropCloser'; zoom: number } | { id: 'cropAim'; move: Move[] };

export interface Result {
	w: number; h: number;           // size of the frame that was measured, after the turn the visitor asked for
	turned: number;                 // that turn, in degrees
	lean: number; leanFrom: TiltFrom | null;         // the lean read from the photo as shot
	things: Thing[];                // everything found that could be the subject, the same numbers before and after a turn
	horizonY: number | null; horizon: Seg | null;
	edges: Spot[];                  // things that poke in from outside: the edge of the photo as shot cuts them off. Always in shares of the photo as shot, and left empty for a turned one
	lines: Seg[];                   // every straight line found, longest first
	weight: [number, number];       // the estimated centre of attention
	tone: Tone;
}
export interface Spot { side: Side; box: Box }

// ---------- reading the photo ----------
/** The photo as the subject model wants it: 320 by 320, planes of red, green and blue. */
export function modelInput(p: Rgb) {
	const s = shrink(p.d, p.w, p.h, 3, MODEL, MODEL), n = MODEL * MODEL, x = new Float32Array(3 * n);
	let top = 1e-6; for (const v of s) if (v > top) top = v;
	const mean = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225];
	for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (s[i * 3 + c] / top - mean[c]) / sd[c];
	return x;
}

/** Where the eye goes by colour alone, 0..1: what differs from its wide surroundings. All zero in a photo of one flat colour, where only noise is left. */
function colourContrast(p: Rgb) {
	const { w, h } = p, s = Math.max(w, h), c = lab(p), sum = new Float32Array(w * h);
	for (const ch of [c.L, c.a, c.b]) {
		const fine = blur(ch, w, h, s * 0.008), coarse = blur(ch, w, h, s * 0.2);
		for (let i = 0; i < sum.length; i++) sum[i] += (fine[i] - coarse[i]) ** 2;
	}
	let top = 0; for (let i = 0; i < sum.length; i++) { sum[i] = Math.sqrt(sum[i]); if (sum[i] > top) top = sum[i]; }
	if (top < 1) return sum.fill(0);
	return norm(blur(norm(sum), w, h, s * 0.012));
}

/** What holds the eye: every blob of some size, and which of them are the strongest or nearly as strong. The page lets the visitor choose others.
 *  `S` is the subject model's map stretched to 0..1, and `peak` is its highest value before that. The stretch draws an outline also where the model only guesses,
 *  so one of the strongest finds must be sure in the model's own values. Otherwise the photo has no clear subject, and the list is empty. */
function findThings(S: Float32Array, w: number, h: number, peak: number): { things: Thing[]; label: Int32Array } {
	let mask: Uint8Array = Uint8Array.from(S, (v) => (v > OUTLINE ? 1 : 0));
	mask = morph(morph(mask, w, h, 2, false), w, h, 2, true);
	const { label, blobs } = components(mask, S, w, h), sums = new Map(blobs.map((b) => [b.id, [0, 0]]));
	for (let i = 0; i < label.length; i++) if (label[i]) { const x = i % w, m = sums.get(label[i])!; m[0] += S[i] * x; m[1] += S[i] * ((i - x) / w); }
	const kept = blobs.filter((b) => b.area >= LEAST * w * h).flatMap((b) => {
		// a band along the frame's edge (a strip of ground, a wall) is setting, not subject; a low strip that runs out of the frame (the dark under a bridge, a row of houses) never counts
		const edge = b.x <= 1 || b.y <= 1 || b.x + b.w >= w - 1 || b.y + b.h >= h - 1;
		const band = (b.w > 0.5 * w && b.h < 0.3 * h) || (b.h > 0.5 * h && b.w < 0.3 * w && edge);
		return edge && b.w > 0.5 * w && b.h < 0.2 * h ? [] : [{ b, m: b.mass * (band ? 0.2 : edge ? 0.5 : 1) }];
	});
	const top = Math.max(0, ...kept.map((k) => k.m)), clear = kept.some(({ b, m }) => m >= GROUP * top && b.mass / b.area * peak >= SURE);
	return {
		label, things: !clear ? [] : kept.map(({ b, m }): Thing => {
			const [sx, sy] = sums.get(b.id)!;
			return { id: b.id, box: [b.x / w, b.y / h, (b.x + b.w) / w, (b.y + b.h) / h], centre: [sx / b.mass / w, sy / b.mass / h], share: b.area / (w * h), weight: b.mass, main: m >= GROUP * top };
		}).sort((a, b) => a.centre[0] - b.centre[0]),       // from left to right, so the order says nothing about them
	};
}

/** The same things in the frame a turn leaves, each with the centre of what is left of it. A thing that falls outside is left out. `by` is the map the things were found in. */
function turnThings(things: Thing[], label: Int32Array, by: Float32Array, w: number, h: number, deg: number): Thing[] {
	const f = turnedFrame(w, h, deg), a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = new Map(things.map((t) => [t.id, { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, n: 0, m: 0, sx: 0, sy: 0 }]));
	for (let i = 0; i < label.length; i++) {
		const o = label[i] ? at.get(label[i]) : undefined; if (!o) continue;
		const dx = i % w + 0.5 - w / 2, dy = Math.floor(i / w) + 0.5 - h / 2, x = c * dx + s * dy + w / 2 - f.x0, y = -s * dx + c * dy + h / 2 - f.y0;
		if (x < 0 || y < 0 || x > f.w || y > f.h) continue;
		o.n++; o.m += by[i]; o.sx += by[i] * x; o.sy += by[i] * y; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y;
	}
	return things.flatMap((t) => {
		const o = at.get(t.id)!; if (o.n < LEAST * f.w * f.h) return [];
		const box: Box = [clip((o.x0 - 0.5) / f.w), clip((o.y0 - 0.5) / f.h), clip((o.x1 + 0.5) / f.w), clip((o.y1 + 0.5) / f.h)];
		return [{ ...t, box, centre: [clip(o.sx / o.m / f.w, box[0], box[2]), clip(o.sy / o.m / f.h, box[1], box[3])] as [number, number], share: o.n / (f.w * f.h), weight: o.m }];
	});
}

/** Several things taken together: one box around all of them, and their common centre, in which each counts by its weight. */
export function together(parts: Pick<Thing, 'box' | 'centre' | 'share' | 'weight'>[]): Subject | null {
	if (!parts.length) return null;
	const all = parts.reduce((s, p) => s + p.weight, 0) || 1, at = (i: 0 | 1) => parts.reduce((s, p) => s + p.centre[i] * p.weight, 0) / all, edge = (i: number, f: (...v: number[]) => number) => f(...parts.map((p) => p.box[i]));
	// ground that several boxes share is counted once: the photo is cut along all their sides, and every field counts as full as the boxes over it make it
	const xs = [...new Set(parts.flatMap((p) => [p.box[0], p.box[2]]))].sort((a, b) => a - b), ys = [...new Set(parts.flatMap((p) => [p.box[1], p.box[3]]))].sort((a, b) => a - b), full = parts.map((p) => Math.min(1, p.share / Math.max(1e-9, (p.box[2] - p.box[0]) * (p.box[3] - p.box[1]))));
	let share = 0;
	for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
		const x = (xs[i] + xs[i - 1]) / 2, y = (ys[j] + ys[j - 1]) / 2, free = parts.reduce((f, p, k) => (x > p.box[0] && x < p.box[2] && y > p.box[1] && y < p.box[3] ? f * (1 - full[k]) : f), 1);
		share += (1 - free) * (xs[i] - xs[i - 1]) * (ys[j] - ys[j - 1]);
	}
	return { box: [edge(0, Math.min), edge(1, Math.min), edge(2, Math.max), edge(3, Math.max)], centre: [at(0), at(1)], share: Math.min(1, share), parts: parts.length };
}

/** How far the photo leans, in degrees (positive: a counter-clockwise turn would level it), what it was read from, and the horizon line.
 *  A lean is reported only when the evidence agrees: slanted edges in perspective look like a tilt and are not one. */
export function tiltOf(segs: Seg[], w: number): { tilt: number; from: TiltFrom | null; horizon: Seg | null } {
	const ang = (s: Seg) => (Math.atan2(s[3] - s[1], s[2] - s[0]) * 180 / Math.PI + 180) % 180, dev = (s: Seg) => ((ang(s) + 45) % 90) - 45;
	const level = segs.filter((s) => Math.abs(ang(s) - 90) > 45 && Math.abs(dev(s)) < 6), plumb = segs.filter((s) => Math.abs(ang(s) - 90) <= 45 && Math.abs(dev(s)) < 6);
	const horizon = level.find((s) => Math.abs(s[2] - s[0]) > 0.6 * w && Math.abs(dev(s)) <= 3) ?? null;
	const agreed = (pool: Seg[]) => {
		if (pool.length < 3) return null;
		const d = pool.map((s) => [dev(s), s[4]]).sort((a, b) => a[0] - b[0]), all = d.reduce((s, x) => s + x[1], 0);
		let run = 0; const med = (d.find((x) => (run += x[1]) >= all / 2) ?? d[d.length - 1])[0];
		return d.filter((x) => Math.abs(x[0] - med) < 1).reduce((s, x) => s + x[1], 0) / all > 0.65 ? med : null;
	};
	/** A camera that points up or down makes uprights lean towards each other, more so away from the middle. With uprights on both sides, their lean at the middle of the frame is taken, where this adds nothing. */
	const middle = (pool: Seg[], med: number) => {
		const at = (s: Seg) => (s[0] + s[2]) / 2 / w - 0.5; let m = 0, x = 0, y = 0, xx = 0, xy = 0, left = 0, right = 0;
		for (const s of pool) { const u = at(s), v = dev(s), n = s[4]; m += n; x += n * u; y += n * v; xx += n * u * u; xy += n * u * v; if (u < -0.1) left += n; if (u > 0.1) right += n; }
		const D = m * xx - x * x; if (Math.min(left, right) <= 0.15 * m || D <= 1e-3 * m * m) return med;
		// only when the lean really changes from side to side: the fit has to explain most of the difference between the lines
		const c = (y * xx - x * xy) / D, k = (m * xy - x * y) / D; let off = 0, plain = 0;
		for (const s of pool) { off += s[4] * Math.min(4, (dev(s) - c - k * at(s)) ** 2); plain += s[4] * Math.min(4, (dev(s) - med) ** 2); }
		return off < 0.5 * plain ? c : med;
	};
	const lv = agreed(level), pm = agreed(plumb), pl = pm === null ? null : middle(plumb, pm);
	if (horizon) {
		// many level lines that point in different ways are edges seen at an angle, and the longest of them is most likely one too
		const hd = dev(horizon), alone = level.length < 3 || lv !== null || pl !== null;
		return alone && [lv, pl].every((v) => v === null || Math.abs(hd - v) < 1.5) ? { tilt: hd, from: 'horizon', horizon } : { tilt: 0, from: null, horizon };
	}
	if (lv !== null && pl !== null && Math.abs(lv - pl) < 1) return { tilt: (lv + pl) / 2, from: 'both', horizon };
	if (pl !== null && plumb.length >= 4) return { tilt: pl, from: 'upright', horizon };
	return { tilt: 0, from: null, horizon };
}

/** Light and colour in numbers. The white balance part measures them a second time on the balanced photo. */
export function toneOf(p: Rgb): Tone {
	const { L, a, b } = lab(p), n = L.length, chroma = new Float32Array(n);
	for (let i = 0; i < n; i++) chroma[i] = Math.hypot(a[i], b[i]);
	const dull = percentile(chroma, 35), even = !chroma.some((c) => c < dull); let mean = 0, blown = 0, crushed = 0, sat = 0, ca = 0, cb = 0, k = 0;
	for (let i = 0, j = 0; i < n; i++, j += 3) {
		const r = p.d[j], g = p.d[j + 1], bl = p.d[j + 2], hi = Math.max(r, g, bl), lo = Math.min(r, g, bl);
		mean += L[i]; if (lo >= 250) blown++; if (hi <= 6) crushed++; if (hi) sat += (hi - lo) / hi;
		if ((chroma[i] < dull || even && chroma[i] === dull) && L[i] > 50 && L[i] < 215) { ca += a[i]; cb += b[i]; k++; }
	}
	return { mean: mean / n, p5: percentile(L, 5), p95: percentile(L, 95), blown: blown / n, crushed: crushed / n, castA: k ? ca / k : 0, castB: k ? cb / k : 0, saturation: sat / n };
}

interface Measured {
	w: number; h: number; S: Float32Array; lines: Seg[]; things: Thing[]; label: Int32Array; by: Float32Array;
	tilt: number; from: TiltFrom | null; horizon: Seg | null; horizonY: number | null;
}

/** The lines of a frame and what they say about its tilt. */
function readLines(p: Rgb) {
	const { long, all } = findLines(gray(p), p.w, p.h), { tilt, from, horizon } = tiltOf(long, p.w);
	return { lines: all, tilt, from, horizon, horizonY: horizon ? (horizon[1] + horizon[3]) / 2 / p.h : null };
}
function measure(p: Rgb, S: Float32Array, obj: Float32Array, peak: number): Measured {
	const { w, h } = p;
	// only what the model sees can be a subject: a patch that stands out by its colour alone is mostly a shadow or a gap in the sky
	return { w, h, S, ...findThings(obj, w, h, peak), by: obj, ...readLines(p) };
}

// ---------- where things sit ----------
/** The share of a photo that stays after a turn, once the empty corners are trimmed. */
export const keptAfterTurn = (w: number, h: number, deg: number) => { const f = turnedFrame(w, h, deg); return f.w * f.h / (w * h); };
/** Free space on each side of a box. */
export const roomOf = (b: Box): [Side, number][] => [['left', b[0]], ['right', 1 - b[2]], ['top', b[1]], ['bottom', 1 - b[3]]];

function weightOf(S: Float32Array, w: number, h: number): [number, number] {
	let sx = 0, sy = 0, sum = 0;
	for (let i = 0; i < S.length; i++) { const x = i % w; sum += S[i]; sx += S[i] * x; sy += S[i] * ((i - x) / w); }
	return sum ? [sx / sum / w, sy / sum / h] : [0.5, 0.5];
}

// ---------- guidance ----------
/** The colour cast of the least colourful areas, in words. Both numbers are small in a photo without one. */
export function tintOf(a: number, b: number): Tint[] {
	const out: Tint[] = [];
	if (Math.abs(a) > 4) out.push(a > 0 ? 'magenta' : 'green');
	if (Math.abs(b) > 6) out.push(b > 0 ? 'yellow' : 'blue');
	return out;
}

/** What the guidance is worked out from. `subject` is the one the visitor has settled on, in the photo as shot; `spots` are the ones in the frame as it stands. */
export interface Reading { w: number; h: number; lean: number; leanFrom: TiltFrom | null; horizonY: number | null; subject: Subject | null; tone: Tone }
/** The lines of guidance. A line appears when a reading crosses a limit, and the limits look at both ends: dark and light, soft and hard, pale and vivid. */
export function advise(shot: Reading, exif: Exif, turnBy: number, spots: Spot[]) {
	const post: Advice[] = [], shoot: Advice[] = [], { lean, leanFrom: from, subject, tone: T, w, h } = shot;
	if (turnBy) post.push({ id: 'turned', deg: Math.abs(turnBy), ccw: turnBy > 0, kept: keptAfterTurn(w, h, turnBy) });
	else if (from && Math.abs(lean) >= 0.5) post.push({ id: 'lean', deg: Math.abs(lean), ccw: lean > 0, from, kept: keptAfterTurn(w, h, lean) });
	for (const side of new Set(spots.map((s) => s.side))) post.push({ id: 'edgeSpot', side });
	// what the camera could do next time is read from the photo as shot
	if (from && Math.abs(lean) >= 0.5) shoot.push({ id: 'levelCamera' });
	if (subject) {
		const many = subject.parts > 1, sides = roomOf(subject.box).filter((s) => s[1] < 0.012).map((s) => s[0]);
		if (sides.length && subject.share < 0.5) shoot.push({ id: 'touches', sides, many });
		if (subject.share < 0.015) shoot.push({ id: 'smallSubject', share: subject.share, many });
		if (subject.share > 0.5) shoot.push({ id: 'largeSubject', share: subject.share, many });
	}
	if (shot.horizonY !== null) shoot.push({ id: 'horizonPlace', y: shot.horizonY });
	if (spots.length) shoot.push({ id: 'checkEdges' });
	// light and colour, read from the photo as shot
	if (T.blown > 0.015) post.push({ id: 'white', share: T.blown });
	if (T.crushed > 0.04) post.push({ id: 'black', share: T.crushed });
	if (T.blown > 0.015 || T.crushed > 0.04) shoot.push({ id: 'exposure' });
	if (T.mean < 85 || T.mean > 170) post.push({ id: 'lightness', mean: T.mean });
	if (T.p95 - T.p5 < 110 || T.p95 - T.p5 > 235) post.push({ id: 'contrast', lo: T.p5, hi: T.p95 });
	const tint = tintOf(T.castA, T.castB);
	if (tint.length) { post.push({ id: 'cast', lean: tint }); shoot.push({ id: 'whiteBalance' }); }
	// a black and white photo has no colour to speak of
	if (T.saturation > 0.02 && (T.saturation < 0.12 || T.saturation > 0.6)) post.push({ id: 'colour', saturation: T.saturation });
	// camera settings; cameras round their speeds, so 1/50 s at 50 mm and 1/60 s at 70 mm still count as within the guide
	const s = exif.shutter, focal = exif.focal35 || exif.focal;
	if (s && focal && s > 1.26 / focal) shoot.push({ id: 'slowShutter', shutter: s, focal, equivalent: !!exif.focal35 });
	if (exif.iso && exif.iso >= 3200) shoot.push({ id: 'highIso', iso: exif.iso, shutter: s && s < 1 / 1000 ? s : null });
	return { post, shoot };
}

/** What a crop chosen by the visitor does, and how a similar frame could be shot next time. `rect` is in shares of the frame it was cut from;
 *  `across` and `down` are the size of that frame as a share of the photo, below 1 after a turn. */
export function aboutCrop([x0, y0, x1, y1]: Box, across = 1, down = 1): { post: Advice[]; shoot: Advice[] } {
	const dx = (x0 + x1) / 2 - 0.5, dy = (y0 + y1) / 2 - 0.5, shoot: Advice[] = [];
	const cut = ([['left', x0], ['right', 1 - x1], ['top', y0], ['bottom', 1 - y1]] as [Side, number][]).filter((c) => c[1] >= 0.005);
	const move = ([['left', -dx], ['right', dx], ['up', -dy], ['down', dy]] as [Move, number][]).filter((m) => m[1] > 0.04).map((m) => m[0]);
	// a longer lens helps only while the crop is smaller than the frame both ways
	const zoom = 1 / Math.max((x1 - x0) * across, (y1 - y0) * down);
	if (zoom >= 1.15) shoot.push({ id: 'cropCloser', zoom });
	if (move.length) shoot.push({ id: 'cropAim', move });
	return { post: cut.length ? [{ id: 'cropCut', cut, share: (x1 - x0) * (y1 - y0) * across * down }] : [], shoot };
}

/** After a turn another line can become the longest level one. The long level line of the photo as shot stays the one the page speaks of for as long as it is nearly level.
 *  It is drawn where the turned frame shows it: as found there, or carried over from the photo as shot. */
function sameLevel<T extends ReturnType<typeof readLines>>(shot: Measured, now: T, w: number, h: number, deg: number): T {
	if (!shot.horizon) return now;
	const f = turnedFrame(w, h, deg), a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), move = (x: number, y: number): [number, number] => { const dx = x - w / 2, dy = y - h / 2; return [c * dx + s * dy + w / 2 - f.x0, -s * dx + c * dy + h / 2 - f.y0]; };
	const [x0, y0] = move(shot.horizon[0], shot.horizon[1]), [x1, y1] = move(shot.horizon[2], shot.horizon[3]), k = (y1 - y0) / (x1 - x0), at = (x: number) => y0 + k * (x - x0);
	if (Math.abs(Math.atan(k)) * 180 / Math.PI > 3) return now;
	const mid = at(f.w / 2); if (mid < 0 || mid > f.h) return now;
	const found = now.lines.find((l) => Math.abs(l[2] - l[0]) > 0.6 * f.w && Math.abs(l[1] - at(l[0])) < 0.015 * f.h && Math.abs(l[3] - at(l[2])) < 0.015 * f.h);
	const xa = Math.max(0, Math.min(x0, x1)), xb = Math.min(f.w, Math.max(x0, x1)), horizon: Seg = found ?? [xa, at(xa), xb, at(xb), Math.hypot(xb - xa, k * (xb - xa))];
	return { ...now, horizon, horizonY: (horizon[1] + horizon[3]) / 2 / f.h };
}

/** The whole reading of one photo. `mask` is the subject model's answer for modelInput(photo), 320 by 320.
 *  `turnBy` is the turn the visitor asked for, in degrees counter-clockwise; without it the photo is measured as shot. */
export function analyse(photo: Rgb, mask: Float32Array, turnBy = 0): Result {
	const { w, h } = photo, obj = stretch(norm(mask), MODEL, MODEL, w, h), colour = colourContrast(photo);
	// the subject model answers with noise in a photo of one flat colour, and noise is not a subject
	if (!colour.some((v) => v > 0)) obj.fill(0);
	const shot = measure(photo, norm(obj.map((v, i) => 0.6 * v + 0.4 * colour[i])), obj, mask.reduce((a, b) => Math.max(a, b)));
	let M = shot;
	if (turnBy) {
		const f = turnedFrame(w, h, turnBy), n = f.w * f.h, spun = { w: f.w, h: f.h, d: turn(photo.d, w, h, 3, turnBy, new Uint8Array(n * 3)) };
		M = { ...shot, w: f.w, h: f.h, S: turn(shot.S, w, h, 1, turnBy, new Float32Array(n)), things: turnThings(shot.things, shot.label, shot.by, w, h, turnBy), ...sameLevel(shot, readLines(spun), w, h, turnBy) };
	}
	return {
		w: M.w, h: M.h, turned: turnBy, lean: shot.tilt, leanFrom: shot.from, things: M.things, horizonY: M.horizonY, horizon: M.horizon,
		lines: M.lines, edges: turnBy ? [] : findEdgePieces(photo, mask).map(({ side, box }) => ({ side, box })), weight: weightOf(M.S, M.w, M.h), tone: toneOf(photo),
	};
}
