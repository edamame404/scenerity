// Live camera help, the part without a page: the camera's lean from the motion sensor, a light reading of where the subject is, boxes that do not jump,
// and the way from the picture as it is to the frame the visitor picked. No DOM here, so it runs in a worker, and in Node for checks.
// The rule of the app: it says where the picked frame lies. It never picks one, never scores the picture and never takes the photo by itself.
import { MODEL, type Box, type Thing } from '../core.ts';
import { clip, components, morph, norm, type Rgb } from '../maps.ts';
import { boxAfter, pointAfter, type Move } from './live-motion.ts';

// ---------- the level line ----------
/** Which way is up on the screen, as a point on a circle: `x` to the right, `y` to the top of the screen. It gets shorter as the camera points to the ground or the sky. */
export interface Up { x: number; y: number }
/** `beta` and `gamma` as the browser gives them, in degrees; `screen` is the turn of the screen (0, 90, 180, 270). */
export function upOf(beta: number, gamma: number, screen = 0): Up {
	const k = Math.PI / 180, b = beta * k, g = gamma * k, s = screen * k, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b);
	return { x: x * Math.cos(s) - y * Math.sin(s), y: x * Math.sin(s) + y * Math.cos(s) };
}
/** Below this length the camera looks almost straight down or up, and a small shake would swing the angle. */
const FLAT = 0.3;
/** The camera's lean in degrees, positive when it leans counter-clockwise (to the left). The photo then needs the same counter-clockwise turn, so the sign is that of `Result.lean`. Null when the camera lies flat. */
export const leanOf = (u: Up): number | null => (Math.hypot(u.x, u.y) < FLAT ? null : Math.atan2(u.x, u.y) * 180 / Math.PI);
/** Evens out the shake of a hand. It averages the direction itself, so nothing jumps between 179 and -179 degrees. `ms` is the time since the last value. */
export function steadyUp(tau = 160) {
	let now: Up | null = null;
	return (u: Up, ms: number): Up => { const k = now ? 1 - Math.exp(-ms / tau) : 1; return now = now ? { x: now.x + k * (u.x - now.x), y: now.y + k * (u.y - now.y) } : u; };
}

// ---------- where the subject is ----------
const LOW = 0.3;       // the model's own certainty: when no point of the picture reaches it, there is no subject
/** What the subject model marks, straight from its answer of `n` by `n`. A lighter version of `findThings` in core.ts: the subject model alone, without colour, lines or light. */
export function thingsIn(mask: Float32Array, n = MODEL): Thing[] {
	let top = 0; for (const v of mask) if (v > top) top = v;
	if (top < LOW) return [];
	const S = norm(mask), on = Uint8Array.from(S, (v) => (v > 0.4 ? 1 : 0)); let sure = 0; for (const v of S) if (v > 0.5) sure++;
	if (sure < 0.002 * n * n || sure > 0.7 * n * n) return [];
	const { label, blobs } = components(morph(morph(on, n, n, 1, false), n, n, 1, true), S, n, n), sums = new Map(blobs.map((b) => [b.id, [0, 0]]));
	for (let i = 0; i < label.length; i++) if (label[i]) { const m = sums.get(label[i])!, x = i % n; m[0] += S[i] * (x + 0.5); m[1] += S[i] * ((i - x) / n + 0.5); }
	const kept = blobs.filter((b) => b.area >= 0.002 * n * n).map((b) => {
		const edge = b.x <= 1 || b.y <= 1 || b.x + b.w >= n - 1 || b.y + b.h >= n - 1, band = (b.w > 0.5 * n && b.h < 0.3 * n) || (b.h > 0.5 * n && b.w < 0.3 * n && edge);
		return { b, m: b.mass * (band ? 0.2 : edge ? 0.5 : 1) };
	}), most = Math.max(0, ...kept.map((k) => k.m));
	return kept.map(({ b, m }): Thing => { const s = sums.get(b.id)!; return { id: b.id, box: [b.x / n, b.y / n, (b.x + b.w) / n, (b.y + b.h) / n], centre: [s[0] / b.mass / n, s[1] / b.mass / n], share: b.area / (n * n), weight: b.mass, main: m >= 0.2 * most }; }).sort((a, b) => a.centre[0] - b.centre[0]);
}

/** The pixels of a canvas without their fourth number. */
export function rgbOf(px: ArrayLike<number>, w: number, h: number): Rgb { const d = new Uint8Array(w * h * 3); for (let i = 0, j = 0; j < d.length; i += 4, j += 3) { d[j] = px[i]; d[j + 1] = px[i + 1]; d[j + 2] = px[i + 2]; } return { w, h, d }; }
/** Things that were found in an earlier picture, where they are after the camera moved. What the edge of the picture cuts off stays outside; a thing that left it completely is dropped. */
export function carried<T extends Thing>(list: T[], m: Move): T[] {
	return list.flatMap((t) => { const b = boxAfter(t.box, m), box = b.map((v) => clip(v)) as Box; return box[2] - box[0] > 0.01 && box[3] - box[1] > 0.01 ? [{ ...t, box, centre: pointAfter(t.centre, m).map((v, i) => clip(v, box[i], box[i + 2])) as [number, number] }] : []; });
}

// ---------- boxes that do not jump ----------
/** One thing followed from reading to reading. Its number stays the same while it is followed. `missed` counts the readings in a row that did not find it. */
export interface Followed extends Thing { missed: number; vote: number }
const wide = (b: Box) => b[2] - b[0], tall = (b: Box) => b[3] - b[1], mid = (b: Box): [number, number] => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
const area = (b: Box) => Math.max(0, wide(b)) * Math.max(0, tall(b));
const both = (a: Box, b: Box) => area([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]);
/** How much two boxes cover each other, from 0 to 1. */
export const overlap = (a: Box, b: Box) => { const i = both(a, b); return i ? i / (area(a) + area(b) - i) : 0; };
/** Follows things over the readings. A box moves a third of the way when the change is small, as with a shaking hand, and most of the way when it is large.
 *  A thing that two readings in a row did not find is no longer shown. Its number is kept for some more readings, in case it comes back near the same place. */
export function follower(forget = 6) {
	let list: Followed[] = [], next = 1;
	return {
		clear() { list = []; },
		/** The camera moved: the boxes go with the scene until the next reading. */
		move(m: Move) { list = list.map((a) => (a.missed > 1 ? a : { ...a, box: boxAfter(a.box, m), centre: pointAfter(a.centre, m) })); return this.now(); },
		now: () => list.filter((a) => a.missed < 2).sort((a, b) => a.id - b.id),
		knows: (id: number) => list.some((a) => a.id === id),
		read(found: Thing[]): Followed[] {
			const pairs = list.flatMap((a) => found.map((b) => {
				const o = overlap(a.box, b.box), [ax, ay] = mid(a.box), [bx, by] = mid(b.box), d = Math.hypot(ax - bx, ay - by), k = area(b.box) / area(a.box), near = a.missed > 1 ? 0.35 : 0.2;
				return { a, b, fit: o > 0.1 ? 1 + o : d < near && k > 0.4 && k < 2.5 ? 1 - d / near : 0 };
			})).filter((p) => p.fit > 0).sort((p, q) => q.fit - p.fit), used = new Set<Thing>(), done = new Map<Followed, Thing>();
			for (const { a, b } of pairs) if (!done.has(a) && !used.has(b)) { done.set(a, b); used.add(b); }
			list = list.map((a): Followed => {
				const b = done.get(a); if (!b) return { ...a, missed: a.missed + 1 };
				const move = Math.max(Math.abs(b.box[0] - a.box[0]), Math.abs(b.box[2] - a.box[2]), Math.abs(b.box[1] - a.box[1]), Math.abs(b.box[3] - a.box[3])), k = a.missed > 1 ? 1 : clip(0.3 + 6 * Math.max(0, move - 0.02), 0.3, 0.85), go = (p: number, q: number) => p + k * (q - p);
				const vote = go(a.vote, b.main ? 1 : 0);
				return { id: a.id, missed: 0, vote, main: a.main ? vote > 0.3 : vote > 0.7, share: go(a.share, b.share), weight: go(a.weight, b.weight), centre: [go(a.centre[0], b.centre[0]), go(a.centre[1], b.centre[1])], box: a.box.map((v, i) => go(v, b.box[i])) as Box };
			}).filter((a) => a.missed <= forget);
			for (const b of found) if (!used.has(b)) list.push({ ...b, id: next++, missed: 0, vote: b.main ? 1 : 0 });
			return this.now();
		},
	};
}

// ---------- the picked frame ----------
/** Frames are kept in shares of the picture, so a frame of another shape than the picture has a height that differs from its width. `steepOf` is that height for a width of 1: `ratio` and `picture` are width : height, and a ratio of 0 is the shape of the picture. */
export const steepOf = (ratio: number, picture: number) => (ratio ? picture / ratio : 1);
/** The width of the largest frame of a shape, as a share of the picture's width. */
export const widest = (steep: number) => Math.min(1, 1 / steep);
/** The largest frame of a shape, in the middle of the picture. What it covers is what a photo of that shape will show. */
export function windowOf(steep: number): Box { const w = widest(steep), h = Math.min(1, w * steep); return [(1 - w) / 2, (1 - h) / 2, (1 + w) / 2, (1 + h) / 2]; }
/** A picked frame, kept as the place and the size the subject has in it. `steep` is its shape, as in `steepOf`. `cutX` and `cutY` say that the edge of the picture cut the subject off when the frame was picked, so its true extent there is not known. */
export interface Goal { x: number; y: number; w: number; h: number; steep: number; cutX: boolean; cutY: boolean }
const cut = (lo: number, hi: number) => lo < 0.008 || hi > 0.992;
/** Whether the edge of the picture cuts a box off. */
export const cutOff = (b: Box) => cut(b[0], b[2]) || cut(b[1], b[3]);
/** `frame` and `subject` are in shares of the live picture. */
export function goalOf(frame: Box, subject: Box): Goal { const [x, y] = mid(subject), w = wide(frame), h = tall(frame); return { x: (x - frame[0]) / w, y: (y - frame[1]) / h, w: wide(subject) / w, h: tall(subject) / h, steep: h / w, cutX: cut(subject[0], subject[2]), cutY: cut(subject[1], subject[3]) }; }
/** Where the picked frame lies now, after a new reading. Between readings it travels with the scene, and `now` is where that brought it; the subject then puts it right.
 *  A direction in which the subject is cut off, now or when the frame was picked, says nothing, so there the frame stays where the scene took it. It can reach outside the picture. */
export function frameNow(g: Goal, subject: Box, now: Box): Box {
	const okX = !g.cutX && !cut(subject[0], subject[2]), okY = !g.cutY && !cut(subject[1], subject[3]), kx = wide(subject) / g.w, ky = tall(subject) / g.h / g.steep, [sx, sy] = mid(subject), [nx, ny] = mid(now);
	const s = okX && okY ? Math.sqrt(kx * ky) : okX ? kx : okY ? ky : wide(now), h = s * g.steep, x = okX ? sx + (0.5 - g.x) * s : nx, y = okY ? sy + (0.5 - g.y) * h : ny;
	return [x - s / 2, y - h / 2, x + s / 2, y + h / 2];
}

/** What is left between the picture and the picked frame. `across` is 1 when the frame lies further right, `down` is 1 when it lies lower, `size` is the frame's width as a share of the widest frame of its shape. */
export type Way = { id: 'aim'; across: -1 | 0 | 1; down: -1 | 0 | 1; dx: number; dy: number } | { id: 'closer' | 'back'; size: number } | { id: 'same' };
const AIM = 0.035, SIZE = 0.07;       // within these limits the two count as the same; leaving that state takes a little more, so the words do not flicker
/** The next thing between the picture and the frame, in one fixed order: where the camera points, then the distance. `was` is the last answer, `full` the width of the widest frame of this shape. */
export function wayTo(frame: Box, was: Way | null = null, full = 1): Way {
	const [cx, cy] = mid(frame), size = wide(frame) / full, dx = cx - 0.5, dy = cy - 0.5, held = was && was.id !== 'aim' ? 1.6 : 1, side = (d: number, on: boolean): -1 | 0 | 1 => (Math.abs(d) > AIM * (on ? 0.8 : held) ? (d > 0 ? 1 : -1) : 0);
	const aim = was?.id === 'aim' ? was : null, across = side(dx, !!aim?.across), down = side(dy, !!aim?.down);
	if (across || down) return { id: 'aim', across, down, dx, dy };
	const lim = was?.id === 'same' ? SIZE * 1.6 : SIZE;
	return size < 1 - lim ? { id: 'closer', size } : size > 1 + lim ? { id: 'back', size } : { id: 'same' };
}
/** Holds one message for at least `least` milliseconds, so there is time to read it. Numbers inside the same message may change at once: `key` says which message it is. */
export function holder<T>(least = 1500) {
	let at = -Infinity, key = '', now: T | null = null;
	return { put(k: string, v: T, t: number): T { if (now === null || k === key) { if (k !== key || now === null) at = t; key = k; now = v; } else if (t - at >= least) { at = t; key = k; now = v; } return now!; }, clear() { now = null; key = ''; at = -Infinity; } };
}
/** How long the worker rests before the next reading: never less than it worked, so a slow phone spends at most half of its time on this. */
export const restAfter = (ms: number) => Math.max(300, ms);

/** A frame of one shape, drawn from one corner to another, inside the picture. `least` is a share of the widest frame of that shape. */
export function drawn(from: [number, number], to: [number, number], least = 0.2, steep = 1): Box {
	const sx = to[0] < from[0] ? -1 : 1, sy = to[1] < from[1] ? -1 : 1, room = Math.min(sx > 0 ? 1 - from[0] : from[0], (sy > 0 ? 1 - from[1] : from[1]) / steep), s = Math.max(least * widest(steep), Math.min(room, Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]) / steep)));
	return placed(from[0] + sx * s / 2, from[1] + sy * s * steep / 2, s / widest(steep), steep);
}
/** A frame of one shape around a point, moved inside the picture where it would stick out. `size` is a share of the widest frame of that shape. */
export function placed(cx: number, cy: number, size: number, steep = 1): Box { const w = clip(size, 0.05, 1) * widest(steep), h = w * steep, x = clip(cx - w / 2, 0, 1 - w), y = clip(cy - h / 2, 0, Math.max(0, 1 - h)); return [x, y, x + w, y + h]; }

/** When the tilt is told to a screen reader: at first, after a change of a degree or more, and whenever a new value has stood still for `rest` ms. What is told is always the value on the screen at that moment. */
export function leanTeller(rest = 1500) {
	let told: number | null = null, last: number | null = null, since = 0;
	const shown = (v: number) => Math.round(v * 10) / 10;       // as on the screen, so a hand that trembles less than that counts as still
	return {
		due(x: number, t: number) { const v = shown(x); if (v !== last) { last = v; since = t; } return told === null || Math.abs(v - told) >= 1 || (v !== told && t - since >= rest); },
		told(v: number) { told = shown(v); },
	};
}
