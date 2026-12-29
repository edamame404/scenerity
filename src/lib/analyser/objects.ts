// Named things in the photo: people, animals, boats, cups and so on.
// The finder is RF-DETR Nano. It knows 80 everyday things and nothing else: a statue, a tree, a tower, a shadow or a wave stay with the page's own subject model.
// No DOM and no loading here: the session comes in from the worker. Nothing here scores the photo; `sure` is only how sure the finder is of a name.
import type { InferenceSession, TypedTensor } from 'onnxruntime-web/wasm';
import { clip, shrink, type Rgb } from './maps.ts';
import type { Box } from './core.ts';

/** The finder's input side. Its answer: 300 guesses, each with a box and 91 numbers, one for each COCO class. */
export const FINDER = 384;
const GUESSES = 300, CLASSES = 91;

/** One object with a name. `name` is the COCO class id (see object-names.ts), `box` in shares of the frame, `sure` 0..1. */
export interface Found { name: number; box: Box; sure: number }

/** Names that were wrong on the test photos (a cactus became a banana, a wind turbine scissors) or never once right there. Their boxes are kept, their names are not. */
const SHAKY = new Set([5, 10, 11, 13, 14, 32, 34, 35, 36, 38, 39, 40, 43, 50, 52, 53, 54, 55, 56, 57, 58, 60, 61, 70, 75, 80, 87, 89, 90]);
const NEVER = new Set([12, 26, 29, 30, 45, 66, 68, 69, 71, 83]);                          // ids that COCO leaves empty

// ---------- the finder ----------
/** The photo as the finder wants it: squeezed to 384 by 384, planes of red, green and blue. The colours have to be centred, although the settings file next to the model says otherwise. */
export function finderInput(p: Rgb): Float32Array {
	const s = shrink(p.d, p.w, p.h, 3, FINDER, FINDER), n = FINDER * FINDER, x = new Float32Array(3 * n), mean = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225];
	for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (s[i * 3 + c] / 255 - mean[c]) / sd[c];
	return x;
}

const area = (b: Box) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
/** How much of `a` lies in `b`. */
const inside = (a: Box, b: Box) => shared(a, b) / (area(a) || 1);
const overlap = (a: Box, b: Box) => { const s = shared(a, b); return s / (area(a) + area(b) - s || 1); };

/** The finder's raw answer as a short list, surest first, each object once. */
export function readFinder(boxes: ArrayLike<number>, logits: ArrayLike<number>, floor = 0.35): Found[] {
	const all: Found[] = [];
	for (let q = 0; q < GUESSES; q++) {
		let top = -Infinity, name = 0;
		for (let c = 1; c < CLASSES; c++) { const v = logits[q * CLASSES + c]; if (v > top && !NEVER.has(c)) { top = v; name = c; } }
		const sure = 1 / (1 + Math.exp(-top)); if (sure < floor) continue;
		const [x, y, w, h] = [0, 1, 2, 3].map((i) => boxes[q * 4 + i]);
		all.push({ name, sure, box: [clip(x - w / 2), clip(y - h / 2), clip(x + w / 2), clip(y + h / 2)] });
	}
	all.sort((a, b) => b.sure - a.sure);
	const once: Found[] = [];
	for (const f of all) if (!once.some((o) => overlap(o.box, f.box) > (o.name === f.name ? 0.6 : 0.75))) once.push(f);
	// one box round several of the same kind says nothing new
	return once.filter((f) => once.filter((o) => o !== f && o.name === f.name && o.sure > f.sure && inside(o.box, f.box) > 0.85).length < 2);
}

/** The objects of a photo. `Tensor` is ort.Tensor, passed in like the session, so this file needs no runtime of its own. */
export async function findObjects(photo: Rgb, session: InferenceSession, Tensor: new (type: 'float32', data: Float32Array, dims: number[]) => TypedTensor<'float32'>): Promise<Found[]> {
	const out = await session.run({ pixel_values: new Tensor('float32', finderInput(photo), [1, 3, FINDER, FINDER]) });
	return readFinder(out.pred_boxes.data as Float32Array, out.logits.data as Float32Array);
}

/** The model is a little over 25 MiB, so it is served in two parts. This puts them back together, in the order given. */
export function joinParts(parts: ArrayBuffer[]): Uint8Array<ArrayBuffer> {
	const all = new Uint8Array(parts.reduce((n, p) => n + p.byteLength, 0)); let at = 0;
	for (const p of parts) { all.set(new Uint8Array(p), at); at += p.byteLength; }
	return all;
}

/** The name to show, or null when the finder is unsure or has often been wrong with this one. A bench is a bench only when it is very sure: tables and boardwalks looked like one. */
export const nameOf = (f: Found): number | null => (SHAKY.has(f.name) || f.sure < (f.name === 15 ? 0.8 : 0.5) ? null : f.name);
