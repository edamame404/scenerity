// Faces in the photo: where they are, and whether a crop runs through one. The finder is YuNet, a small face finder of the OpenCV project.
// It says only "here is something that looks like a face". It is not used to tell who somebody is, how old they are or what they feel, and nothing here could.
// A painted, printed or carved face counts too, because the finder cannot tell it from a living one; the page says so.
// The rule of the app: what a crop does to a face is stated as a fact. Nothing is scored, no crop is changed and nothing is drawn onto the photo here.
// No DOM and no loading here: the session comes in from the worker. Boxes are shares of the frame, turns are counter-clockwise.
import type { InferenceSession, TypedTensor } from 'onnxruntime-web/wasm';
import { clip, shrink, turnedFrame, type Rgb } from '../maps.ts';
import type { Box, Side } from '../core.ts';

/** One face, from about the hairline to the chin. Hair, ears and hats may lie outside. `id` counts from 1, from left to right. `sure` (0..1) is how sure the finder is; it is for the code and is not shown. */
export interface Face { id: number; box: Box; sure: number }

/** Long sides of the copies it looks at. It knows faces of about 10 to 300 pixels, so a second look at a small copy catches the ones that fill the photo. */
export const LOOKS = [1024, 320];
/** From here on the finder's answer counts as a face. Measured on the site's photos, see README.md. */
export const SURE = 0.7;
const WHOLE: Box = [0, 0, 1, 1], STEP = 32, STRIDES = [8, 16, 32], SAME = 0.3;

const area = (b: Box) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const inside = (a: Box, b: Box) => shared(a, b) / (area(a) || 1);
const overlap = (a: Box, b: Box) => { const s = shared(a, b); return s / (area(a) + area(b) - s || 1); };

// ---------- the finder ----------
/** What the finder reads: planes of blue, green and red from 0 to 255, filled up with black on the right and below to a multiple of 32. `w` and `h` are the size with that filling, `kx` and `ky` the size of the photo's copy in it. */
export interface FaceInput { data: Float32Array; w: number; h: number; kx: number; ky: number }
export function faceInput(p: Rgb, long: number): FaceInput {
	const s = Math.min(1, long / Math.max(p.w, p.h)), tw = Math.max(1, Math.round(p.w * s)), th = Math.max(1, Math.round(p.h * s)), d = s < 1 ? shrink(p.d, p.w, p.h, 3, tw, th) : p.d;
	const w = Math.ceil(tw / STEP) * STEP, h = Math.ceil(th / STEP) * STEP, n = w * h, data = new Float32Array(3 * n);
	for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) for (let c = 0; c < 3; c++) data[(2 - c) * n + y * w + x] = d[(y * tw + x) * 3 + c];
	return { data, w, h, kx: tw, ky: th };
}

/** The finder's raw answer as boxes. It answers on three grids, with cells of 8, 16 and 32 pixels; a cell says how sure it is twice, and where the face lies around it. */
export function readFaces(out: Record<string, { data: ArrayLike<number> }>, inp: FaceInput, floor = SURE): Omit<Face, 'id'>[] {
	const all: Omit<Face, 'id'>[] = [];
	for (const s of STRIDES) {
		const cols = inp.w / s, cls = out[`cls_${s}`].data, obj = out[`obj_${s}`].data, b = out[`bbox_${s}`].data;
		for (let i = 0; i < cls.length; i++) {
			const sure = Math.sqrt(clip(cls[i]) * clip(obj[i])); if (!(sure >= floor)) continue;
			const cx = (i % cols + b[i * 4]) * s, cy = (Math.floor(i / cols) + b[i * 4 + 1]) * s, w = Math.exp(b[i * 4 + 2]) * s, h = Math.exp(b[i * 4 + 3]) * s;
			const box: Box = [clip((cx - w / 2) / inp.kx), clip((cy - h / 2) / inp.ky), clip((cx + w / 2) / inp.kx), clip((cy + h / 2) / inp.ky)];
			if (area(box) > 0) all.push({ box, sure });
		}
	}
	return all;
}

/** Each face once, the surest box of it, then in reading order from left to right with their numbers. Two looks at one face can give boxes of different size, so a box that lies mostly in another one is the same face too. */
export function eachOnce(all: Omit<Face, 'id'>[]): Face[] {
	const once: Omit<Face, 'id'>[] = [];
	for (const f of [...all].sort((a, b) => b.sure - a.sure)) if (!once.some((o) => overlap(o.box, f.box) > SAME || inside(f.box, o.box) > 0.7 || inside(o.box, f.box) > 0.7)) once.push(f);
	return once.sort((a, b) => a.box[0] + a.box[2] - b.box[0] - b.box[2]).map((f, i) => ({ id: i + 1, ...f }));
}

/** The faces of a photo. `Tensor` is ort.Tensor, passed in like the session, so this file needs no runtime of its own. */
export async function findFaces(photo: Rgb, session: InferenceSession, Tensor: new (type: 'float32', data: Float32Array, dims: number[]) => TypedTensor<'float32'>, floor = SURE, looks = LOOKS): Promise<Face[]> {
	const all: Omit<Face, 'id'>[] = [];
	for (const long of looks) {
		const inp = faceInput(photo, long), out = await session.run({ [session.inputNames[0]]: new Tensor('float32', inp.data, [1, 3, inp.h, inp.w]) });
		all.push(...readFaces(out as unknown as Record<string, { data: Float32Array }>, inp, floor));
	}
	return eachOnce(all);
}

// ---------- faces and a turn ----------
/** Where the faces lie after a turn, in shares of the frame the turn leaves. They may reach outside it. A box is turned as the oval inside it, which stays close to the head. */
function spun(faces: Face[], w: number, h: number, deg: number): Face[] {
	const f = turnedFrame(w, h, deg), a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
	return faces.map((o) => {
		const [x0, y0, x1, y1] = o.box, dx = ((x0 + x1) / 2 - 0.5) * w, dy = ((y0 + y1) / 2 - 0.5) * h, rx = (x1 - x0) * w / 2, ry = (y1 - y0) * h / 2;
		const x = (c * dx + s * dy + w / 2 - f.x0) / f.w, y = (-s * dx + c * dy + h / 2 - f.y0) / f.h, hx = Math.hypot(c * rx, s * ry) / f.w, hy = Math.hypot(s * rx, c * ry) / f.h;
		return { ...o, box: [x - hx, y - hy, x + hx, y + hy] };
	});
}
/** The same faces in the frame a turn leaves, `deg` counter-clockwise, with their numbers. The boxes end at its edge, so this is for drawing. A face that the turn takes out of the frame is left out. */
export function turnFaces(faces: Face[], w: number, h: number, deg: number): Face[] {
	return deg ? spun(faces, w, h, deg).flatMap((o) => (faceInCrop(WHOLE, o).state === 'out' ? [] : [{ ...o, box: o.box.map((v) => clip(v)) as Box }])) : faces;
}
/** What the turn and the crop do to each face. The turn cuts off the corners of the photo, and the crop is a part of the frame the turn leaves. Without a crop only the turn counts. */
export const facesInTurn = (faces: Face[], w: number, h: number, deg: number, crop: Box = WHOLE): FaceInCrop[] => facesInCrop(crop, deg ? spun(faces, w, h, deg) : faces);

// ---------- faces and a crop ----------
/** What is left of a face in the picture. `sides` are the edges of the crop that run through it, and `turned` says that the turn itself cuts into it or takes it out. `stays` is the part of the whole face (0..1) that is still in the picture, with the turn and the crop both counted. */
export interface FaceInCrop { id: number; state: 'whole' | 'cut' | 'out'; sides: Side[]; turned: boolean; stays: number }
/** The finder's box can be off by a few hundredths of the face, so an edge has to go in deeper than this part of its width or height to count as a cut. */
export const SLACK = 0.04;
const SIDES: Side[] = ['left', 'right', 'top', 'bottom'];
/** The box of the face is the whole face: after a turn it may reach outside the frame. A crop never does. */
export function faceInCrop(crop: Box, face: Pick<Face, 'id' | 'box'>): FaceInCrop {
	const id = face.id, b = face.box, w = b[2] - b[0], h = b[3] - b[1];
	// a small crop can lie wholly inside a large face: little of the face stays, and still the face fills the crop
	const gone = (c: Box) => inside(b, c) <= SLACK && inside(c, b) <= SLACK, out = gone(WHOLE);
	if (out || gone(crop)) return { id, state: 'out', sides: [], turned: out, stays: 0 };
	// how deep the edges go into the face: those of the frame after the turn, and those of the crop, which are the same ones or lie further in
	const deep = (c: Box) => [(c[0] - b[0]) / w, (b[2] - c[2]) / w, (c[1] - b[1]) / h, (b[3] - c[3]) / h].map((v) => Math.max(0, v)), byTurn = deep(WHOLE), all = deep(crop);
	const sides = SIDES.filter((_, i) => all[i] > SLACK && all[i] - byTurn[i] > (byTurn[i] > SLACK ? SLACK : 0)), turned = byTurn.some((v) => v > SLACK);
	return sides.length || turned ? { id, state: 'cut', sides, turned, stays: inside(b, crop) } : { id, state: 'whole', sides, turned, stays: 1 };
}
export const facesInCrop = (crop: Box, faces: Pick<Face, 'id' | 'box'>[]): FaceInCrop[] => faces.map((f) => faceInCrop(crop, f));
/** The sides where the face touches the edge of the frame it was found in: there the photo itself may already cut it. */
export function atEdge(b: Box): Side[] {
	const e = 0.004, at: [Side, boolean][] = [['left', b[0] <= e], ['right', b[2] >= 1 - e], ['top', b[1] <= e], ['bottom', b[3] >= 1 - e]];
	return at.filter((s) => s[1]).map((s) => s[0]);
}

// ---------- faces and people ----------
/** Any box around a person, for example an area named "person" by objects.ts. */
export interface Body { id: number; box: Box }
/** Which face belongs to which person. `alone` are faces with no person around them, `faceless` people on whom no face was found: they may have turned away, be too small, or be missed. */
export interface Joined { pairs: { person: number; face: number }[]; alone: number[]; faceless: number[] }
/** Joins the two finders by place alone. A face goes to the person whose box holds it and whose head would be there: near the top and the middle of the box, and of a fitting size. Each person gets one face and each face one person, the closest fit first. */
export function joinPeople(people: Body[], faces: Face[]): Joined {
	const all: { person: number; face: number; off: number }[] = [];
	for (const p of people) for (const f of faces) {
		if (inside(f.box, p.box) < 0.7) continue;
		const w = p.box[2] - p.box[0], x = ((f.box[0] + f.box[2]) / 2 - p.box[0]) / w, above = (f.box[1] - p.box[1]) / (f.box[3] - f.box[1]), k = (f.box[2] - f.box[0]) / w;       // `above`: room over the face, in faces
		all.push({ person: p.id, face: f.id, off: Math.abs(x - 0.5) + 0.3 * Math.max(0, above - 0.6) + Math.max(0, 0.25 - k) });
	}
	const pairs: Joined['pairs'] = [], had = new Set<number>(), has = new Set<number>();
	for (const { person, face } of all.sort((a, b) => a.off - b.off)) if (!had.has(face) && !has.has(person)) { had.add(face); has.add(person); pairs.push({ person, face }); }
	return { pairs, alone: faces.filter((f) => !had.has(f.id)).map((f) => f.id), faceless: people.filter((p) => !has.has(p.id)).map((p) => p.id) };
}
