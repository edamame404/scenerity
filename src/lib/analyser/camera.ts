// Two readings the lines of a photo cannot give, each from its own model and each loaded only when a visitor asks for it:
//   cameraLean  how far the camera leaned and whether it looked up or down, also with no horizon in sight (GeoCalib)
//   depthLayers what is near and what is far, as a small map with a foreground, a middle and a background (Depth Anything 3 Small)
// No DOM here and no download: the caller passes the session in, so this runs in a worker, and in Node for checks.
// Like the rest of the analyser it only describes. A lean is a reading, and turning the photo stays the visitor's choice.
import { blur, clip, components, morph, percentile, shrink, type Rgb } from './maps.ts';

/** The small part of an onnxruntime-web session that is used here. */
export interface Net {
	run(feeds: Record<string, unknown>): Promise<Record<string, { readonly data: unknown; readonly dims: readonly number[] }>>;
}
export type MakeTensor = (type: 'float32', data: Float32Array, dims: number[]) => unknown;

// ---------- the lean of the camera ----------
const SHORT = 224, STEP32 = 32;      // both sides have to be multiples of 32. The network was trained at a short side of 320; 224 takes half the time and read the lean of 190 photos as well
const KNOWN = 0.015;     // below this mean confidence the lean of a turned photo came out up to 60 degrees wrong, above it at most 2.1 (190 photos, six turns each)

export interface LeanInput { data: Float32Array; w: number; h: number }
/** What the network says about every pixel: which way is up there, how high above the horizon it looks, and how sure it is of both. */
export interface Fields { w: number; h: number; up: Float32Array; upSure: Float32Array; lat: Float32Array; latSure: Float32Array }
export interface CameraLean {
	lean: number;            // degrees, the sign the page uses: positive means a counter-clockwise turn would level the photo
	pitch: number;           // degrees, positive when the camera looked up; a rough number, good for "up", "level" or "down"
	view: number;            // angle of view across the height of the photo, degrees; rough as well
	spread: number;          // how far the leans read from the parts of the photo lie apart, degrees: large when the parts disagree
	misfit: number;          // typical angle between the up arrows and the fitted camera, degrees
	sure: number;            // mean confidence of the up arrows; small numbers are normal, 0.02 is already good
	known: boolean;          // whether the confidence is high enough to show the lean at all
}

/** The photo as GeoCalib wants it: a short side of 224, the middle cut to multiples of 32, planes of red, green and blue from 0 to 1. Of a panorama only the middle is read, three times as long as it is high, because the time grows with the length. */
export function leanInput(p: Rgb, short = SHORT): LeanInput {
	const k = short / Math.min(p.w, p.h), W = Math.round(p.w * k), H = Math.round(p.h * k), w = Math.min(W - W % STEP32, 3 * short), h = Math.min(H - H % STEP32, 3 * short);
	const s = shrink(p.d, p.w, p.h, 3, W, H), data = new Float32Array(3 * w * h), x0 = (W - w) >> 1, y0 = (H - h) >> 1;
	for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) for (let c = 0; c < 3; c++) data[c * w * h + i] = s[((y + y0) * W + x + x0) * 3 + c] / 255;
	return { data, w, h };
}

interface Points { n: number; x: Float32Array; y: Float32Array; ux: Float32Array; uy: Float32Array; uk: Float32Array; s: Float32Array; sk: Float32Array }
type Cam = [roll: number, pitch: number, logF: number];

/** Every `step`th pixel, its place measured from the centre in shares of the height. */
function pointsOf(f: Fields, step: number, keep: (x: number, y: number) => boolean = () => true): Points {
	const cap = Math.ceil(f.w / step) * Math.ceil(f.h / step), mk = () => new Float32Array(cap), o: Points = { n: 0, x: mk(), y: mk(), ux: mk(), uy: mk(), uk: mk(), s: mk(), sk: mk() }, N = f.w * f.h;
	for (let y = step >> 1; y < f.h; y += step) for (let x = step >> 1; x < f.w; x += step) {
		if (!keep(x / f.w, y / f.h)) continue;
		const i = y * f.w + x, q = o.n++;
		o.x[q] = (x + 0.5 - f.w / 2) / f.h; o.y[q] = (y + 0.5 - f.h / 2) / f.h;
		o.ux[q] = f.up[i]; o.uy[q] = f.up[N + i]; o.uk[q] = f.upSure[i]; o.s[q] = Math.sin(f.lat[i]); o.sk[q] = f.latSure[i];
	}
	return o;
}

const HUBER = 0.03;      // where a residual stops counting by its square and counts by its size: what does not fit cannot pull the answer far

/** What a camera would see, against what the network saw: normal equations and cost. With `J` false only the cost is worked out. */
function weigh(P: Points, cam: Cam, free: number, A: Float64Array | null, g: Float64Array | null) {
	// The up direction in the camera's own frame (x right, y down, z into the photo). Up arrow at a pixel: (a, b) - c·(u, v). Height above the horizon: the sine is ray · up.
	const at = ([r, t, l]: Cam) => ({ a: -Math.sin(r) * Math.cos(t), b: -Math.cos(r) * Math.cos(t), c: Math.sin(t), k: Math.exp(-l) }), D = 1e-4;
	const c0 = at(cam), near = A ? Array.from({ length: free }, (_, i) => { const q: Cam = [...cam]; q[i] += D; return at(q); }) : [];
	const one = (c: typeof c0, i: number, out: Float64Array) => {
		const u = P.x[i] * c.k, v = P.y[i] * c.k, dx = c.a - c.c * u, dy = c.b - c.c * v, m = 1 / Math.max(Math.hypot(dx, dy), 1e-9);
		out[0] = dx * m; out[1] = dy * m; out[2] = (c.a * u + c.b * v + c.c) / Math.sqrt(u * u + v * v + 1);
	};
	const e = new Float64Array(3), d = new Float64Array(3), J = new Float64Array(9); let cost = 0;
	for (let i = 0; i < P.n; i++) {
		one(c0, i, e);
		if (A && g) for (let j = 0; j < free; j++) { one(near[j], i, d); for (let q = 0; q < 3; q++) J[j * 3 + q] = (d[q] - e[q]) / D; }
		e[0] -= P.ux[i]; e[1] -= P.uy[i]; e[2] -= P.s[i];
		const ru = Math.hypot(e[0], e[1]), rl = Math.abs(e[2]), hu = (r: number) => (r <= HUBER ? r * r : 2 * HUBER * r - HUBER * HUBER);
		cost += P.uk[i] * hu(ru) + P.sk[i] * hu(rl);
		if (!A || !g) continue;
		const ku = P.uk[i] * (ru <= HUBER ? 1 : HUBER / ru), kl = P.sk[i] * (rl <= HUBER ? 1 : HUBER / rl);
		for (let j = 0; j < free; j++) {
			const a = J[j * 3] * ku, b = J[j * 3 + 1] * ku, c = J[j * 3 + 2] * kl;
			g[j] += a * e[0] + b * e[1] + c * e[2];
			for (let q = 0; q <= j; q++) A[j * 3 + q] += a * J[q * 3] + b * J[q * 3 + 1] + c * J[q * 3 + 2];
		}
	}
	return cost;
}

/** Solves the small system (A + damping) x = -g by Cholesky. A holds the lower half. */
function solve(A: Float64Array, g: Float64Array, n: number, damp: number) {
	const L = new Float64Array(9), x = new Float64Array(3);
	for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
		let s = A[i * 3 + j] + (i === j ? damp * A[i * 3 + i] + 1e-9 : 0);
		for (let q = 0; q < j; q++) s -= L[i * 3 + q] * L[j * 3 + q];
		L[i * 3 + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j * 3 + j];
	}
	for (let i = 0; i < n; i++) { let s = -g[i]; for (let q = 0; q < i; q++) s -= L[i * 3 + q] * x[q]; x[i] = s / L[i * 3 + i]; }
	for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let q = i + 1; q < n; q++) s -= L[q * 3 + i] * x[q]; x[i] = s / L[i * 3 + i]; }
	return x;
}

/** Levenberg-Marquardt: steps that turn careful when one of them makes things worse. `free` 3 fits lean, pitch and angle of view, 2 leaves the view alone, 1 fits the lean only. */
function descend(P: Points, from: Cam, free: number, steps = 40): { cam: Cam; cost: number } {
	let cam: Cam = [...from], damp = 1e-2, cost = Infinity;
	for (let s = 0; s < steps; s++) {
		const A = new Float64Array(9), g = new Float64Array(3), now = weigh(P, cam, free, A, g); let better = false, small = false; cost = now;
		for (let t = 0; t < 8 && !better; t++) {
			const d = solve(A, g, free, damp), to: Cam = [cam[0] + d[0], Math.max(-1.55, Math.min(1.55, cam[1] + d[1])), Math.max(-1.2, Math.min(2.5, cam[2] + d[2]))], c = weigh(P, to, free, null, null);
			if (c < now) { better = true; small = now - c < 1e-7 * now; cam = to; cost = c; damp = Math.max(damp / 10, 1e-7); } else damp *= 10;
		}
		if (!better || small) break;
	}
	return { cam, cost };
}

const DEG = 180 / Math.PI;
/** Fits a camera to the fields. Several starting pitches are tried, because a photo taken steeply up or down has more than one place where the steps could stop. */
export function fitCamera(f: Fields): CameraLean {
	const rough = pointsOf(f, 16), all = pointsOf(f, 6); let sx = 0, sy = 0, sw = 0, k = 0;
	for (let i = 0; i < all.n; i++) { sx += all.uk[i] * all.ux[i]; sy += all.uk[i] * all.uy[i]; sw += all.uk[i]; k += all.sk[i] * all.s[i]; }
	const roll = Math.atan2(-sx, -sy); let best = { cam: [roll, 0, 0] as Cam, cost: Infinity };
	for (const pitch of [-0.9, -0.3, 0, 0.3, 0.9]) { const t = descend(rough, [roll, pitch, 0.1], 3, 20); if (t.cost < best.cost) best = t; }
	const { cam } = descend(all, best.cam, 3), wrap = (r: number) => ((-r * DEG + 540) % 360) - 180, lean = wrap(cam[0]);
	// the same camera read from the left, the right, the upper and the lower half on their own
	const halves = [(x: number) => x < 0.5, (x: number) => x >= 0.5, (_: number, y: number) => y < 0.5, (_: number, y: number) => y >= 0.5].map((keep) => ((wrap(descend(pointsOf(f, 8, keep), cam, 1, 15).cam[0]) - lean + 540) % 360) - 180);
	// how well the arrows follow that camera
	const off: [number, number][] = [], c = { a: -Math.sin(cam[0]) * Math.cos(cam[1]), b: -Math.cos(cam[0]) * Math.cos(cam[1]), c: Math.sin(cam[1]), k: Math.exp(-cam[2]) };
	for (let i = 0; i < all.n; i++) { const x = c.a - c.c * all.x[i] * c.k, y = c.b - c.c * all.y[i] * c.k; off.push([Math.abs(Math.atan2(x * all.uy[i] - y * all.ux[i], x * all.ux[i] + y * all.uy[i])) * DEG, all.uk[i]]); }
	off.sort((p, q) => p[0] - q[0]); let run = 0; const misfit = (off.find((p) => (run += p[1]) >= sw / 2) ?? [0])[0];
	return { lean, pitch: cam[1] * DEG, view: 2 * Math.atan(0.5 / Math.exp(cam[2])) * DEG, spread: Math.max(...halves) - Math.min(...halves), misfit, sure: sw / all.n, known: sw / all.n >= KNOWN };
}

/** The whole reading. `net` is a session of geocalib, `tensor` makes an input for it: (type, data, dims) => new ort.Tensor(type, data, dims). */
export async function cameraLean(photo: Rgb, net: Net, tensor: MakeTensor, short = SHORT): Promise<CameraLean> {
	const { data, w, h } = leanInput(photo, short), o = await net.run({ image: tensor('float32', data, [1, 3, h, w]) }), f = (k: string) => o[k].data as Float32Array;
	return fitCamera({ w, h, up: f('up'), upSure: f('upc'), lat: f('lat'), latSure: f('latc') });
}

// ---------- near and far ----------
const PATCH = 14, DEPTH_LONG = 504;      // Depth Anything reads the photo in tiles of 14 pixels; 504 is the size it was made for
export type Layer = 0 | 1 | 2;      // foreground, middle, background
/** A thing that reaches in from the edge and stands clearly nearer than what is next to it. `box` in shares of the frame, `times` how many times nearer it is (2.7 stands for "in front of open sky", where no distance is known). */
export interface Poke { side: 'left' | 'right' | 'top' | 'bottom'; box: [number, number, number, number]; share: number; times: number }
export interface DepthLayers {
	w: number; h: number;       // size of the maps, row by row
	near: Uint8Array;           // 255 the nearest, 0 the farthest; only the order means something, there are no metres here
	layer: Uint8Array;          // 0 foreground, 1 middle, 2 background
	shares: [number, number, number];
	span: number;               // how many times farther the far part is than the near part
	flat: boolean;              // hardly any difference in depth (a wall, a tabletop seen from above): the layers then say little
	blank: number;              // share of smooth area whose distance the network does not know, mostly open sky; it is put into the background
	pokes: Poke[];
}

/** The photo as Depth Anything wants it: sides in multiples of 14, planes of red, green and blue. `small` is the same picture in 0..255. */
export function depthInput(p: Rgb, long = DEPTH_LONG) {
	const k = long / Math.max(p.w, p.h), side = (v: number) => Math.max(1, Math.round(v * k / PATCH)) * PATCH, w = side(p.w), h = side(p.h), n = w * h;
	const small = shrink(p.d, p.w, p.h, 3, w, h), data = new Float32Array(3 * n), mean = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225];
	for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) data[c * n + i] = (small[i * 3 + c] / 255 - mean[c]) / sd[c];
	return { data, small, w, h };
}

/** Open sky. The network was not taught the distance of the sky and often puts it nearer than the hills; there its own confidence drops to 1, the lowest it can say.
 *  So: smooth, not brown or red, unsure, joined to the upper edge, and either bluish or brighter than the rest of the photo. */
function skyOf(small: Float32Array, sure: Float32Array, w: number, h: number) {
	const n = w * h, L = new Float32Array(n), sky = new Uint8Array(n), stack: number[] = [];
	for (let i = 0; i < n; i++) L[i] = 0.299 * small[i * 3] + 0.587 * small[i * 3 + 1] + 0.114 * small[i * 3 + 2];
	const B = blur(L, w, h, 1.2), ok = (i: number) => {
		const x = i % w, y = (i - x) / w, g = Math.abs(B[y * w + Math.min(w - 1, x + 1)] - B[y * w + Math.max(0, x - 1)]) + Math.abs(B[Math.min(h - 1, y + 1) * w + x] - B[Math.max(0, y - 1) * w + x]);
		return !sky[i] && sure[i] < 1.15 && g < 9 && small[i * 3 + 2] > small[i * 3] - 25 && L[i] > 30;
	};
	for (let x = 0; x < w; x++) if (ok(x)) { sky[x] = 1; stack.push(x); }
	while (stack.length) {
		const i = stack.pop()!, x = i % w;
		for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && ok(j)) { sky[j] = 1; stack.push(j); }
	}
	const wide = morph(morph(sky, w, h, 4, true), w, h, 4, false), full = sky.map((v, i) => (v || wide[i] && sure[i] < 1.15 ? 1 : 0)); let area = 0, inside = 0, all = 0, blue = 0;
	for (let i = 0; i < n; i++) { all += L[i]; if (full[i]) { area++; inside += L[i]; blue += small[i * 3 + 2] - small[i * 3]; } }
	const brighter = inside / area - (all - inside) / Math.max(1, n - area);
	return area > 0.02 * n && (blue / area > 10 || brighter > 25) ? full : new Uint8Array(n);
}

/** Two cuts through a histogram so that the three parts differ from each other as much as possible (N. Otsu, 1979, with three classes). */
function twoCuts(hist: Float64Array): [number, number] {
	const n = hist.length, P = new Float64Array(n + 1), S = new Float64Array(n + 1); for (let i = 0; i < n; i++) { P[i + 1] = P[i] + hist[i]; S[i + 1] = S[i] + hist[i] * i; }
	const part = (a: number, b: number) => { const p = P[b] - P[a]; return p > 0 ? (S[b] - S[a]) ** 2 / p : 0; }; let best = -1, out: [number, number] = [n / 3 | 0, 2 * n / 3 | 0];
	for (let a = 1; a < n - 1; a++) for (let b = a + 1; b < n; b++) { const v = part(0, a) + part(a, b) + part(b, n); if (v > best) { best = v; out = [a, b]; } }
	return out;
}

/** Layers from a depth map: `depth` larger is farther, `sure` 1 is unsure. `subject`, when given, marks the main subject at the same size, so it is not reported as poking in. */
export function layersOf(depth: Float32Array, sure: Float32Array, small: Float32Array, w: number, h: number, subject?: ArrayLike<number>): DepthLayers {
	const n = w * h, sky = skyOf(small, sure, w, h), z = new Float32Array(n), ground: number[] = []; let area = 0;
	for (let i = 0; i < n; i++) { z[i] = -Math.log(Math.max(depth[i], 1e-3)); if (sky[i]) area++; else ground.push(z[i]); }      // in this scale equal steps are equal ratios of distance
	const seen = Float32Array.from(ground.length > n * 0.05 ? ground : z), lo = percentile(seen, 1), hi = percentile(seen, 99), k = 1 / Math.max(hi - lo, 1e-3), near = new Uint8Array(n), hist = new Float64Array(64);
	for (let i = 0; i < n; i++) { near[i] = sky[i] ? 0 : Math.round(255 * clip((z[i] - lo) * k)); if (!sky[i]) hist[near[i] >> 2]++; }
	const [a, b] = twoCuts(hist), layer = Uint8Array.from(near, (v, i) => (sky[i] || v >> 2 < a ? 2 : v >> 2 < b ? 1 : 0)), count: [number, number, number] = [0, 0, 0];
	for (const v of layer) count[v as Layer]++;
	const span = Math.exp(hi - lo);
	return { w, h, near, layer, shares: [count[0] / n, count[1] / n, count[2] / n], span, flat: span < 1.4, blank: area / n, pokes: pokesOf(z, sky, w, h, subject) };
}

/** What reaches in from the edge: an area that touches the frame and is nearer than everything around it, with a step in depth along its outline. Ground has no such step. */
function pokesOf(big: Float32Array, blank: Uint8Array, W: number, H: number, main?: ArrayLike<number>): Poke[] {
	const w = W >> 1, h = H >> 1, half = <T extends Float32Array | Uint8Array>(from: ArrayLike<number>, to: T) => { for (let i = 0; i < to.length; i++) to[i] = from[(i - i % w) / w * 2 * W + i % w * 2]; return to; };
	const n = w * h, z = half(big, new Float32Array(n)), sky = half(blank, new Uint8Array(n)), subject = main && half(main, new Uint8Array(n));
	const r = Math.max(3, Math.round(Math.max(w, h) * 0.014)), v = Float32Array.from(z, (x, i) => (sky[i] ? -9 : x)), found: (Poke & { at: Uint8Array })[] = [];
	for (let q = 40; q <= 98; q += 4) {
		const t = percentile(v, q), mask = morph(Uint8Array.from(v, (x) => (x > t ? 1 : 0)), w, h, 1, false), { label, blobs } = components(mask, v, w, h);
		for (const b of blobs) {
			if (b.area < 0.005 * n || b.area > 0.14 * n) continue;
			const L = b.x <= 1, R = b.x + b.w >= w - 1, T = b.y <= 1, B = b.y + b.h >= h - 1;
			if (!L && !R && !T && !B || L && R || T && B && b.w > 0.3 * w) continue;
			const own = new Uint8Array(n); let inside = 0, taken = 0;
			for (let i = 0; i < n; i++) if (label[i] === b.id) { own[i] = 1; inside++; if (subject?.[i]) taken++; }
			if (taken > 0.3 * inside) continue;
			// the outline: how much farther it is just outside, and along how much of it there is a real step
			const steps: number[] = [];
			for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
				const i = y * w + x; if (!own[i]) continue;
				for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
					if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h || own[i + dy * w + dx]) continue;
					const ox = x + dx * r, oy = y + dy * r, ix = clip(x - dx * r, 0, w - 1), iy = clip(y - dy * r, 0, h - 1); if (ox < 0 || ox >= w || oy < 0 || oy >= h) continue;
					const o = oy * w + ox; steps.push(sky[o] ? 1 : own[iy * w + ix] ? z[iy * w + ix] - z[o] : z[i] - z[o]);
				}
			}
			if (steps.length < 8) continue;
			const s = percentile(Float32Array.from(steps), 25); if (s < 0.15) continue;
			const side = ([[L, 'left', b.h], [R, 'right', b.h], [T, 'top', b.w], [B, 'bottom', b.w]] as [boolean, Poke['side'], number][]).filter((e) => e[0]).sort((e, f) => f[2] - e[2])[0][1];
			found.push({ side, box: [b.x / w, b.y / h, (b.x + b.w) / w, (b.y + b.h) / h], share: b.area / n, times: Math.exp(percentile(Float32Array.from(steps), 50)), at: own });
		}
	}
	// the same thing turns up at several levels: keep the one with the clearest step
	found.sort((p, q) => q.times - p.times); const kept: typeof found = [];
	for (const f of found) if (!kept.some((k) => { let both = 0, a = 0, b = 0; for (let i = 0; i < n; i++) { a += f.at[i]; b += k.at[i]; both += f.at[i] & k.at[i]; } return both > 0.3 * Math.min(a, b); })) kept.push(f);
	return kept.map(({ at: _, ...p }) => p);
}

/** The whole reading. `net` is a session of depth-anything-v3-small. */
export async function depthLayers(photo: Rgb, net: Net, tensor: MakeTensor, subject?: { mask: ArrayLike<number>; w: number; h: number }, long = DEPTH_LONG): Promise<DepthLayers> {
	const { data, small, w, h } = depthInput(photo, long), o = await net.run({ pixel_values: tensor('float32', data, [1, 1, 3, h, w]) });
	let own: Uint8Array | undefined;
	if (subject) { own = new Uint8Array(w * h); for (let i = 0; i < own.length; i++) own[i] = subject.mask[Math.floor((Math.floor(i / w) + 0.5) * subject.h / h) * subject.w + Math.floor((i % w + 0.5) * subject.w / w)] ? 1 : 0; }
	return layersOf(o.predicted_depth.data as Float32Array, o.confidence.data as Float32Array, small, w, h, own);
}
