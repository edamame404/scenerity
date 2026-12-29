// Looks closer at a photo with one more model, off the main thread. The page starts one of these for one photo and closes it when the photo is read, which gives the memory back.
// A model that needs more memory than the device has takes only its own reading down. Pressing has two halves: 'sight' reads the photo and is closed, 'press' is small, stays and answers the presses. The files come in from the page; nothing is loaded and nothing is sent from here.
import * as ort from 'onnxruntime-web/wasm';
import { cameraLean, depthLayers, type CameraLean, type DepthLayers } from './camera.ts';
import { findFaces, type Face } from './face-finder/find.ts';
import { drawOutlines, findForms, type Forms } from './forms.ts';
import { gazeMap, type Gaze } from './gaze.ts';
import type { Rgb } from './maps.ts';
import { findObjects, joinParts, nameOf } from './objects.ts';
import { contours, encode, outline, type Encoded, type Outline as Shape } from './press.ts';
import type { Box } from './core.ts';
import { useCompiled } from './run.ts';
import { split } from './split.ts';
import { thingsIn, type Things } from './edit/things.ts';

/** A thing with its name, as a number of the list in object-names.ts. */
export interface Named { name: number; box: Box }
/** A thing the visitor pressed: its box, its centre, its share of the photo and its outline, all in shares of the photo as shot. */
export interface Pressed { box: Box; centre: [number, number]; share: number; lines: [number, number][][] }
export interface Readings { press: true; names: Named[]; forms: Forms; gaze: Gaze; lean: CameraLean; depth: DepthLayers; faceboxes: Face[] }
export type Extra = keyof Readings;
/** What the first half of the press tool hands to the second. */
export interface Sight { w: number; h: number; feeds: { name: string; dims: number[]; data: Float32Array<ArrayBuffer> }[] }
/** 'things' belongs to the matching of looks (edit/match-part.ts). It reads many photos one after another, so its worker stays open until the page closes it. */
export type AskMore = { open: Extra | 'sight' | 'things'; wasm: WebAssembly.Module; files: ArrayBuffer[] } | { key: number; photo: Rgb; mask: Uint8Array } | { key: number; sight: Sight } | { id: number; key: number; at: [number, number] } | { id: number; key: number; box: Box };
export type AnswerMore = { key: number; things: Things } | { key: number; found: Readings[Extra] } | { key: number; sight: Sight } | { id: number; key: number; pressed: Pressed[] } | { failed: string; key: number };

const send = (a: AnswerMore, over: Transferable[] = []) => (self as unknown as Worker).postMessage(a, over);
const float = (d: Float32Array, dims: readonly number[]) => new ort.Tensor('float32', d, dims);
let kind: Extra | 'sight' | 'things', nets: ort.InferenceSession[] = [], newest = 0, seen: { key: number; photo: Encoded } | null = null;

/** Some files are packed with gzip. A server may already have unpacked them on the way. */
async function unpacked(b: ArrayBuffer) {
	const head = new Uint8Array(b, 0, 2);
	return new Uint8Array(head[0] === 0x1f && head[1] === 0x8b ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b);
}
async function start(a: Extract<AskMore, { files: ArrayBuffer[] }>) {
	kind = a.open; useCompiled(a.wasm);
	const files = a.open === 'names' ? [joinParts(a.files)] : await Promise.all(a.files.map(unpacked));
	for (const f of files) { const { model, externalData } = split(f); nets.push(await ort.InferenceSession.create(model, { executionProviders: ['wasm'], externalData })); }
}
const eye = () => ({ encoder: nets[0], decoder: nets[0], Tensor: ort.Tensor }) as unknown as Parameters<typeof encode>[0];
async function read(photo: Rgb, mask: Uint8Array): Promise<Readings[Extra]> {
	const [net] = nets;
	switch (kind) {
		case 'sight': case 'press': case 'things': return true;
		case 'names': return (await findObjects(photo, net, ort.Tensor as never)).filter((f) => nameOf(f) !== null).map(({ name, box }) => ({ name, box }));
		case 'faceboxes': return findFaces(photo, net, ort.Tensor as never);
		case 'forms': return findForms(photo, await drawOutlines(photo, net as never, float as never));
		case 'gaze': return gazeMap(photo, net as never, float as never);
		case 'lean': return cameraLean(photo, net as never, ((t: 'float32', d: Float32Array, s: number[]) => new ort.Tensor(t, d, s)) as never);
		case 'depth': return depthLayers(photo, net as never, ((t: 'float32', d: Float32Array, s: number[]) => new ort.Tensor(t, d, s)) as never, { mask: Float32Array.from(mask, (v) => v / 255), w: 320, h: 320 });
	}
}
const plain = (o: Shape): Pressed => ({ box: o.box, centre: o.centre, share: o.share, lines: contours(o) });

// one question at a time; a photo that has been left before its turn came is passed over
let line: Promise<unknown> = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<AskMore>) => {
	if ('photo' in data || 'sight' in data) newest = data.key;
	const key = 'key' in data ? data.key : 0;
	line = line.then(async () => {
		if ('open' in data) return start(data);
		if (key !== newest) return;
		if ('sight' in data) { const { w, h, feeds } = data.sight; seen = { key, photo: { w, h, feeds: Object.fromEntries(feeds.map((f) => [f.name, float(f.data, f.dims)])) } }; return send({ key, found: true }); }
		if ('photo' in data && kind === 'sight') {
			const e = await encode(eye(), data.photo), feeds = Object.entries(e.feeds).map(([name, t]) => ({ name, dims: [...t.dims], data: Float32Array.from(t.data as Float32Array) }));
			return send({ key, sight: { w: e.w, h: e.h, feeds } }, feeds.map((f) => f.data.buffer));
		}
		if ('photo' in data && kind === 'things') { const things = await thingsIn(data.photo, nets[0] as never, ort.Tensor as never); return send({ key, things }, [things.p.buffer as ArrayBuffer]); }
		if ('photo' in data) return send({ key, found: await read(data.photo, data.mask) });
		if (seen?.key !== key) return;
		const o = await outline(eye(), seen.photo, 'box' in data ? { box: data.box } : { points: [{ x: data.at[0], y: data.at[1] }] });
		send({ id: data.id, key, pressed: o ? [o.best, ...o.others].map(plain) : [] });
	}).catch((e) => send({ failed: String(e), key }));
};
