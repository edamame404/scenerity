// Where people tend to look in a photo: an estimate by the UniSal model (R. Droste, J. Jiao and J. A. Noble, "Unified Image and Video Saliency Modeling", ECCV 2020).
// The model learned from where many people pointed their attention on everyday photos. It says where eyes usually go first, and nothing about whether that is good for the photo.
// No DOM and no download here: the caller opens `unisal-int8.onnx` with onnxruntime-web and passes the session in.
import { shrink, type Rgb } from './maps.ts';

/** What this file needs of onnxruntime-web, so that it does not import it. `new ort.Tensor(...)` and `InferenceSession` fit. */
export interface Net<T> { run(feeds: Record<string, T>): Promise<Record<string, { readonly data: unknown }>> }
export type MakeTensor<T> = (data: Float32Array, dims: number[]) => T;

/** A place that draws the eye, in shares of the frame. `part` is the share of all looking that falls around it: for the page's own use (what to keep in a crop), not to be shown as a mark. */
export interface Place { x: number; y: number; part: number }
export interface Gaze {
	w: number; h: number;       // size of the map, about an eighth of the picture the model saw
	map: Float32Array;          // 0..1, row by row, 1 where most looks fall
	places: Place[];            // the few strongest, from left to right, so that the order says nothing about them
	centre: [number, number];   // the middle of all looking; between two things it falls on neither, so the places say more
	spread: number;             // share of the frame where the map is above half its peak. Above about 0.2 no single place stands out (a dome, reeds, ripples), and the page can say so
}

const SIDE = 384, STEP = 32;    // long side the model sees (it was trained at 384 by 288), and what both sides must divide by
// The model carries 16 soft spots that say where in a frame people look before they see anything. Read out of the published file, where they are baked in for a square:
// middle down, middle across, spread down, spread across, all in shares of the frame. Each is 6 high. They are drawn here for the photo's own shape.
const SPOTS: readonly (readonly [number, number, number, number])[] = [
	[0.23142, 0.08992, 0.27409, 0.26444], [0.21907, 0.42724, 0.27537, 0.27191], [0.22164, 0.66502, 0.26703, 0.2668], [0.5093, 0.32484, 0.25439, 0.28414],
	[0.47817, 0.51521, 0.26608, 0.28311], [0.43275, 0.67208, 0.26733, 0.26657], [0.67679, 0.14262, 0.2695, 0.25852], [0.65985, 0.44011, 0.26705, 0.26705],
	[0.5637, 0.8187, 0.27689, 0.24714], [0.43109, 0.11378, 0.99202, 0.3076], [0.3491, 0.435, 0.99219, 0.35024], [0.46963, 0.80676, 1.00946, 0.25559],
	[0.17045, 0.43155, 0.26928, 0.99737], [0.4291, 0.43995, 0.26703, 1.00016], [0.4993, 0.43288, 0.29246, 1.00207], [0.43273, 0.439, 1.00109, 1.00178],
];

/** The size at which the model sees a photo: its own shape, both sides a multiple of 32. */
export function gazeSize(w: number, h: number): [number, number] {
	const k = SIDE / Math.max(w, h), fit = (v: number) => Math.max(STEP * 3, Math.round(v * k / STEP) * STEP);
	return [fit(w), fit(h)];
}

/** The photo and the 16 soft spots as the model wants them. */
export function gazeInput(photo: Rgb, [w, h] = gazeSize(photo.w, photo.h)) {
	const s = shrink(photo.d, photo.w, photo.h, 3, w, h), n = w * h, pic = new Float32Array(3 * n), mean = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225];
	for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) pic[c * n + i] = (s[i * 3 + c] / 255 - mean[c]) / sd[c];
	const pw = w / STEP, ph = h / STEP, spots = new Float32Array(16 * pw * ph); let o = 0;
	for (const [cy, cx, sy, sx] of SPOTS) for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) spots[o++] = 6 * Math.exp(-((y / (ph - 1) - cy) ** 2) / (2 * sy * sy) - ((x / (pw - 1) - cx) ** 2) / (2 * sx * sx));
	return { photo: pic, photoDims: [1, 3, h, w], priors: spots, priorsDims: [1, 16, ph, pw], w: w / 8, h: h / 8 };
}

/** Reads the model's answer. It is the logarithm of how many looks fall on a spot, so it is raised back first. */
export function readGaze(look: Float32Array, w: number, h: number): Gaze {
	let top = -Infinity; for (const v of look) if (v > top) top = v;
	const map = Float32Array.from(look, (v) => Math.exp(v - top)); let all = 0, cx = 0, cy = 0, wide = 0;
	map.forEach((v, i) => { all += v; if (v > 0.5) wide++; cx += v * (i % w + 0.5); cy += v * (Math.floor(i / w) + 0.5); });
	return { w, h, map, places: placesOf(map, w, h, all), centre: [cx / all / w, cy / all / h], spread: wide / map.length };
}

const LEAST = 0.3, MOST = 5, DIP = 0.85, TOP = 0.75;    // a place's peak is at least LEAST of the strongest one; so many places at most; two peaks are one place unless the map falls below DIP of the lower one between them; its mark is the middle of what is above TOP of its peak

/** The hills of the map. Cells are taken from the highest down, each joins the hill it touches; where two hills meet, a hill that hardly stands out joins the other. */
function placesOf(map: Float32Array, w: number, h: number, all: number): Place[] {
	const hill = new Int32Array(w * h).fill(-1), boss: number[] = [], root = (a: number): number => (boss[a] === a ? a : (boss[a] = root(boss[a]))), peak: number[] = [];
	const order = Array.from(map.keys()).sort((a, b) => map[b] - map[a]);
	for (const i of order) {
		const x = i % w, y = (i - x) / w, near = new Set<number>();
		for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const p = x + u, q = y + v; if (p >= 0 && q >= 0 && p < w && q < h && hill[q * w + p] >= 0) near.add(root(hill[q * w + p])); }
		const by = [...near].sort((a, b) => peak[b] - peak[a]);
		if (!by.length) { boss.push(boss.length); peak.push(map[i]); hill[i] = boss.length - 1; continue; }
		hill[i] = by[0]; for (const o of by.slice(1)) if (map[i] > DIP * peak[o]) boss[o] = by[0];
	}
	const sum = new Map<number, number>(), mid = new Map<number, [number, number, number]>();      // looks on each hill down to half its height, and the middle of its top
	map.forEach((v, i) => {
		const r = root(hill[i]); if (v >= 0.5 * peak[r]) sum.set(r, (sum.get(r) ?? 0) + v); if (v < TOP * peak[r]) return;
		const m = mid.get(r) ?? [0, 0, 0]; m[0] += v; m[1] += v * (i % w + 0.5); m[2] += v * (Math.floor(i / w) + 0.5); mid.set(r, m);
	});
	return [...sum].filter(([r]) => peak[r] >= LEAST).sort((a, b) => peak[b[0]] - peak[a[0]]).slice(0, MOST)
		.map(([r, s]): Place => { const [m, x, y] = mid.get(r)!; return { x: x / m / w, y: y / m / h, part: s / all }; }).sort((a, b) => a.x - b.x);
}

/** The whole reading: about 0.1 s with one thread. */
export async function gazeMap<T>(photo: Rgb, net: Net<T>, tensor: MakeTensor<T>): Promise<Gaze> {
	const q = gazeInput(photo), out = await net.run({ photo: tensor(q.photo, q.photoDims), priors: tensor(q.priors, q.priorsDims) });
	const found = readGaze(out.look.data as Float32Array, q.w, q.h);
	// an empty picture still gets a place near its middle: there is nothing to look at, so nothing is marked
	let lo = 255, hi = 0; for (let i = 0; i < photo.d.length; i += 3 * 97) { const v = (photo.d[i] + photo.d[i + 1] + photo.d[i + 2]) / 3; if (v < lo) lo = v; if (v > hi) hi = v; }
	return hi - lo < 12 ? { ...found, places: [], spread: 1 } : found;
}
