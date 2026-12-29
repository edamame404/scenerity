// Outlines by pressing: EdgeTAM (Meta, Apache 2.0) cuts out the thing under a finger or inside a box.
// encode() reads the photo once; outline() then answers each press. No DOM: the sessions and the Tensor class are passed in.
// The rule of the app holds here too: a press can mean a whole thing or a part of it, so every reading is handed over and the visitor can switch.

export interface Rgb { w: number; h: number; d: Uint8Array | Uint8ClampedArray }        // 3 bytes a pixel
export type Box = [x0: number, y0: number, x1: number, y1: number];                     // shares of the frame

/** The little of onnxruntime-web that is needed, so the module does not depend on how the page loads it. */
export interface Tensor { readonly data: unknown; readonly dims: readonly number[] }
export interface Session { run(feeds: Record<string, Tensor>): Promise<Record<string, Tensor>> }
export interface Model {
	encoder: Session; decoder: Session;
	Tensor: new (type: 'float32' | 'int64', data: Float32Array | BigInt64Array, dims: readonly number[]) => Tensor;
}

export const INPUT = 1024;      // the model's input side; the photo is stretched to a square
export const GRID = 256;        // the side of the outlines it gives back, stretched the same way
const EMBEDDINGS = ['image_embeddings.0', 'image_embeddings.1', 'image_embeddings.2'] as const;

/** What encode() keeps of one photo: about 16 MB of numbers. Drop it with the photo. */
export interface Encoded { w: number; h: number; feeds: Record<string, Tensor> }
/** A press at a place in shares of the frame. `out: true` means "not this". */
export interface Press { x: number; y: number; out?: boolean }
export interface Prompt { points?: readonly Press[]; box?: Box }

/** One reading of a press. */
export interface Outline {
	/** GRID by GRID over the whole frame: above 0 is inside. Use maskFor() or contours() to draw it. */
	field: Float32Array;
	box: Box; centre: [number, number]; share: number;      // all in shares of the frame
	/** The model's own guess of how well the outline fits, 0..1, and how little the outline moves when the limit moves, 0..1. For choosing, not for showing. */
	fit: number; steady: number;
}

/** The photo as EdgeTAM wants it: stretched to 1024 by 1024, planes of red, green and blue. */
export function squareInput({ w, h, d }: Rgb): Float32Array<ArrayBuffer> {
	const n = INPUT * INPUT, out = new Float32Array(3 * n), scale = [0.229, 0.224, 0.225].map((s) => 1 / 255 / s), shift = [0.485 / 0.229, 0.456 / 0.224, 0.406 / 0.225];
	const at = (size: number) => Array.from({ length: INPUT }, (_, i) => { const v = Math.min(size - 1, Math.max(0, (i + 0.5) * size / INPUT - 0.5)), a = Math.floor(v); return [a, Math.min(size - 1, a + 1), v - a] as const; });
	const xs = at(w), ys = at(h);
	for (let y = 0, i = 0; y < INPUT; y++) {
		const [y0, y1, ty] = ys[y];
		for (let x = 0; x < INPUT; x++, i++) {
			const [x0, x1, tx] = xs[x], a = (y0 * w + x0) * 3, b = (y0 * w + x1) * 3, c = (y1 * w + x0) * 3, e = (y1 * w + x1) * 3;
			for (let k = 0; k < 3; k++) out[k * n + i] = ((d[a + k] * (1 - tx) + d[b + k] * tx) * (1 - ty) + (d[c + k] * (1 - tx) + d[e + k] * tx) * ty) * scale[k] - shift[k];
		}
	}
	return out;
}

/** Reads the photo once. Everything after this is quick. */
export async function encode(model: Model, photo: Rgb): Promise<Encoded> {
	const o = await model.encoder.run({ pixel_values: new model.Tensor('float32', squareInput(photo), [1, 3, INPUT, INPUT]) });
	return { w: photo.w, h: photo.h, feeds: Object.fromEntries(EMBEDDINGS.map((n) => [n, o[n]])) };
}

/** The three outlines the model offers for a prompt as raw fields: 0 the whole thing, 1 a large part, 2 a small part. */
export async function readings(model: Model, seen: Encoded, { points = [], box }: Prompt): Promise<{ field: Float32Array; fit: number }[]> {
	const n = points.length, at = new Float32Array(n * 2), kind = new BigInt64Array(n);
	points.forEach((p, i) => { at[2 * i] = p.x * INPUT; at[2 * i + 1] = p.y * INPUT; kind[i] = p.out ? 0n : 1n; });
	const o = await model.decoder.run({
		...seen.feeds, input_points: new model.Tensor('float32', at, [1, 1, n, 2]), input_labels: new model.Tensor('int64', kind, [1, 1, n]),
		input_boxes: new model.Tensor('float32', Float32Array.from(box ?? [], (v) => v * INPUT), [1, box ? 1 : 0, 4]),
	});
	const all = o.pred_masks.data as Float32Array, fit = o.iou_scores.data as Float32Array, size = GRID * GRID;
	return [0, 1, 2].map((i) => ({ field: all.slice(i * size, (i + 1) * size), fit: fit[i] }));
}

/** The joined-up areas above 0, largest first. `label` holds the number of the area each point belongs to, 0 outside. */
export function areas(field: ArrayLike<number>, w = GRID, h = GRID): { label: Int32Array; parts: { id: number; n: number; box: [number, number, number, number] }[] } {
	const label = new Int32Array(w * h), stack = new Int32Array(w * h), parts: { id: number; n: number; box: [number, number, number, number] }[] = [];
	for (let s = 0; s < label.length; s++) {
		if (label[s] || !(field[s] > 0)) continue;
		const id = parts.length + 1, box: [number, number, number, number] = [w, h, 0, 0]; let n = 0, top = 0;
		stack[top++] = s; label[s] = id;
		while (top) {
			const i = stack[--top], x = i % w, y = (i - x) / w; n++;
			if (x < box[0]) box[0] = x; if (y < box[1]) box[1] = y; if (x >= box[2]) box[2] = x + 1; if (y >= box[3]) box[3] = y + 1;
			for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
				const u = x + dx, v = y + dy, j = v * w + u;
				if (u >= 0 && v >= 0 && u < w && v < h && !label[j] && field[j] > 0) { label[j] = id; stack[top++] = j; }
			}
		}
		parts.push({ id, n, box });
	}
	return { label, parts: parts.sort((a, b) => b.n - a.n) };
}

/** How little an outline moves when its limit is moved a little either way: 1 for a firm edge, near 0 for a guess that melts away. */
export function steadiness(field: Float32Array): number {
	let inner = 0, outer = 0;
	for (const v of field) { if (v > -1) { outer++; if (v > 1) inner++; } }
	return outer ? inner / outer : 0;
}

/** Turns a raw field into an outline: loose specks go, pinholes are filled, what was pressed and every larger area stay. Null when nothing is left. */
function settle(field: Float32Array, fit: number, points: readonly Press[]): Outline | null {
	const { label, parts } = areas(field); if (!parts.length) return null;
	const pressed = new Set(points.filter((p) => !p.out).map((p) => label[cell(p.y) * GRID + cell(p.x)]));
	const kept = new Set(parts.filter((p) => pressed.has(p.id) || p.n >= 0.1 * parts[0].n).map((p) => p.id)), clean = Float32Array.from(field, (v, i) => (v > 0 && !kept.has(label[i]) ? -1 : v));
	// pinholes are filled, unless one was pressed as "not this"
	const holes = areas(Float32Array.from(clean, (v) => -v || 1)), out = new Set(points.filter((p) => p.out).map((p) => holes.label[cell(p.y) * GRID + cell(p.x)]));
	const pin = new Set(holes.parts.filter((p) => !out.has(p.id) && p.n < 0.01 * parts[0].n && p.box[0] > 0 && p.box[1] > 0 && p.box[2] < GRID && p.box[3] < GRID).map((p) => p.id));
	if (pin.size) for (let i = 0; i < clean.length; i++) if (pin.has(holes.label[i])) clean[i] = 0.5;
	let x0 = GRID, y0 = GRID, x1 = 0, y1 = 0, n = 0, sx = 0, sy = 0;
	for (let i = 0; i < clean.length; i++) if (clean[i] > 0) {
		const x = i % GRID, y = (i - x) / GRID; n++; sx += x + 0.5; sy += y + 0.5;
		if (x < x0) x0 = x; if (y < y0) y0 = y; if (x >= x1) x1 = x + 1; if (y >= y1) y1 = y + 1;
	}
	return { field: clean, box: [x0 / GRID, y0 / GRID, x1 / GRID, y1 / GRID], centre: [sx / n / GRID, sy / n / GRID], share: n / (GRID * GRID), fit, steady: steadiness(field) };
}

/** How much two outlines share, 0..1. */
export function overlap(a: Outline, b: Outline): number {
	let both = 0, any = 0;
	for (let i = 0; i < a.field.length; i++) { const p = a.field[i] > 0, q = b.field[i] > 0; if (p || q) { any++; if (p && q) both++; } }
	return any ? both / any : 1;
}

/** Which of the three readings a press most likely meant: 0 the whole thing, 1 a large part, 2 a small part.
 *  A person who presses a face means the person, so the whole is taken whenever its outline holds still. The model's own `fit` is no help there
 *  (0.03 for a right outline of a woman, 0.62 for the tip of her nose); it only decides when the whole is shaky and the part is firm.
 *  Several wanted presses say that a part is too little, so then a weaker whole will do. */
export function meant([whole, part, bit]: { fit: number; steady: number }[], presses = 1): 0 | 1 | 2 {
	if (presses > 1 && whole.steady >= 0.15 || whole.steady >= 0.5 || whole.steady >= 0.3 && !(part.fit >= 0.8 && part.steady >= 0.85)) return 0;
	return bit.fit * bit.steady > 1.5 * part.fit * part.steady ? 2 : 1;
}

const cell = (v: number) => Math.min(GRID - 1, Math.max(0, Math.floor(v * GRID)));
/** How much of a small patch around a press lies inside an outline, 0..1. */
function around(o: Outline, p: Press, r = 3) {
	const cx = cell(p.x), cy = cell(p.y); let n = 0, all = 0;
	for (let y = Math.max(0, cy - r); y <= Math.min(GRID - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(GRID - 1, cx + r); x++) { all++; if (o.field[y * GRID + x] > 0) n++; }
	return n / all;
}
/** How many presses an outline gets wrong: a wanted place left out, or a "not this" taken in. */
const wrong = (o: Outline, points: readonly Press[]) => points.filter((p) => (p.out ? around(o, p) > 0.4 : o.field[cell(p.y) * GRID + cell(p.x)] <= 0)).length;
const strength = (o: { fit: number; steady: number }) => o.fit * o.steady;

/** Answers a press (or several, or a box): the outline most likely meant, and the other readings from the smallest to the largest for the visitor to switch to. */
export async function outline(model: Model, seen: Encoded, prompt: Prompt): Promise<{ best: Outline; others: Outline[] } | null> {
	const points = prompt.points ?? [], all = (await readings(model, seen, prompt)).map((r) => settle(r.field, r.fit, points)), found = all.filter((o): o is Outline => !!o);
	if (!found.length) return null;
	// a reading that goes against a press is out; with one press all three usually pass
	const least = Math.min(...found.map((o) => wrong(o, points))), first = all.map((o) => (o && wrong(o, points) === least ? o : null)), fair = first.filter((o): o is Outline => !!o), none = { fit: 0, steady: 0 };
	const level = fair.length > 1 && !prompt.box ? meant(first.map((o) => o ?? none), points.filter((p) => !p.out).length) : null, pick = (level !== null && first[level]) || fair.reduce((a, b) => (strength(b) > strength(a) ? b : a)), [whole, part] = first; let best = pick;
	if (!prompt.box && points.length) {
		// asked once more with the box just found, the model fills holes and finds a firmer edge
		const again = async (box: Box) => (await readings(model, seen, { points, box })).map((r) => settle(r.field, r.fit, points)).filter((o): o is Outline => !!o && wrong(o, points) <= least).sort((a, b) => b.steady - a.steady);
		if (level && whole && part && !(part.fit >= 0.75 && part.steady >= 0.85)) {
			// the whole melts away and the part is no better: a label on a box, a picture on a screen. The box of the whole often brings out the thing itself
			best = (await again(whole.box)).find((o) => o.steady >= 0.75 && o.share > 1.5 * pick.share && overlap(o, whole) > 0.4) ?? pick;
		}
		if (best === pick) best = (await again(pick.box)).find((o) => o.steady >= pick.steady && overlap(o, pick) > 0.6) ?? pick;
	}
	const others: Outline[] = [];
	for (const o of found) if (o.steady > 0.1 && [best, ...others].every((b) => overlap(o, b) < 0.85)) others.push(o);
	return { best, others: others.sort((a, b) => a.share - b.share) };
}

/** The outline as closed lines, in shares of the frame, for an SVG path (fill-rule evenodd: holes come as lines of their own). Lines shorter than `least` points are left out. */
export function contours({ field }: Pick<Outline, 'field'>, least = 8): [number, number][][] {
	// the grid gets a border of outside points, so a thing cut by the frame closes along the frame's edge
	const S = GRID + 2, v = (x: number, y: number) => (x < 1 || y < 1 || x > GRID || y > GRID ? -1e-6 : field[(y - 1) * GRID + x - 1] || -1e-6), next = new Map<number, number>(), spot = new Map<number, [number, number]>();
	const mid = (x: number, y: number, down: boolean) => {
		const id = (y * S + x) * 2 + (down ? 1 : 0);
		if (!spot.has(id)) { const a = v(x, y), b = down ? v(x, y + 1) : v(x + 1, y), t = a / (a - b), put = (p: number) => Math.min(1, Math.max(0, (p - 0.5) / GRID)); spot.set(id, [put(x + (down ? 0 : t)), put(y + (down ? t : 0))]); }
		return id;
	};
	for (let y = 0; y < S - 1; y++) for (let x = 0; x < S - 1; x++) {
		const a = v(x, y) > 0, b = v(x + 1, y) > 0, c = v(x + 1, y + 1) > 0, d = v(x, y + 1) > 0, kind = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0); if (!kind || kind === 15) continue;
		const T = () => mid(x, y, false), R = () => mid(x + 1, y, true), B = () => mid(x, y + 1, false), L = () => mid(x, y, true), go = (p: number, q: number) => next.set(p, q);
		// the inside is always on the right hand
		switch (kind) {
			case 1: go(T(), L()); break; case 2: go(R(), T()); break; case 3: go(R(), L()); break; case 4: go(B(), R()); break;
			case 5: go(T(), L()); go(B(), R()); break; case 6: go(B(), T()); break; case 7: go(B(), L()); break; case 8: go(L(), B()); break;
			case 9: go(T(), B()); break; case 10: go(R(), T()); go(L(), B()); break; case 11: go(R(), B()); break; case 12: go(L(), R()); break;
			case 13: go(T(), R()); break; case 14: go(L(), T()); break;
		}
	}
	const out: [number, number][][] = [];
	while (next.size) {
		const start = next.keys().next().value as number, line: [number, number][] = []; let p: number | undefined = start;
		while (p !== undefined && next.has(p)) { line.push(spot.get(p)!); const q: number = next.get(p)!; next.delete(p); p = q; }
		if (line.length >= least) out.push(line);
	}
	return out;
}
