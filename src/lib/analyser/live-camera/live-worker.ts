// Finds the subject in small pictures from the camera, off the main thread. Nothing leaves the browser: the only requests are for the analyser's own two files, from this site.
// The page sends one picture at a time and waits for the answer, so pictures never queue up.
import * as ort from 'onnxruntime-web/wasm';
import { modelInput, MODEL, type Thing } from '../core.ts';
import { loadFile, loadRuntime } from '../load.ts';
import { useCompiled } from '../run.ts';
import { split } from '../split.ts';
import { rgbOf, thingsIn } from './live-geometry.ts';

/** `px` holds MODEL by MODEL pixels, four numbers each. */
export type LiveAsk = { id: number; px: Uint8ClampedArray; wasm: string; model: string; bytes: [runtime: number, model: number] };
export type LiveAnswer = { id: number; done: number } | { id: number; things: Thing[]; ms: number } | { id: number; failed: string };

let session: Promise<ort.InferenceSession> | null = null, asked = 0;
const send = (a: LiveAnswer) => (self as unknown as Worker).postMessage(a);
async function start(wasmUrl: string, model: string, [a, b]: [number, number]) {
	const got = [0, 0]; let last = -1;
	const at = (i: number) => (n: number) => { got[i] = n; const p = Math.min(100, Math.floor((got[0] + got[1]) / (a + b) * 100)); if (p !== last) send({ id: asked, done: last = p }); };
	const [wasm, file] = await Promise.all([loadRuntime(wasmUrl, at(0)), loadFile(model, at(1))]), { model: plan, externalData } = split(file); useCompiled(wasm);
	return ort.InferenceSession.create(plan, { executionProviders: ['wasm'], externalData });
}
self.onmessage = async ({ data }: MessageEvent<LiveAsk>) => {
	const { id } = data; asked = id;
	try {
		session ??= start(data.wasm, data.model, data.bytes).catch((e) => { session = null; throw e; });
		const ses = await session, t0 = performance.now();
		const out = await ses.run({ [ses.inputNames[0]]: new ort.Tensor('float32', modelInput(rgbOf(data.px, MODEL, MODEL)), [1, 3, MODEL, MODEL]) });
		send({ id, things: thingsIn(out[ses.outputNames[0]].data as Float32Array), ms: performance.now() - t0 });
	} catch (e) { send({ id, failed: String(e) }); }
};
