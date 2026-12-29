// Looks at photos with the subject model. The worker that measures starts it and ends it, which gives the model's memory back before the measuring begins.
import * as ort from 'onnxruntime-web/wasm';
import { MODEL } from './core.ts';
import { useCompiled } from './run.ts';
import { split } from './split.ts';

export type AskLook = { runtime: WebAssembly.Module; net: Uint8Array<ArrayBuffer>; input: Float32Array<ArrayBuffer> };
export type AnswerLook = { mask: Float32Array } | { failed: string };

const send = (a: AnswerLook, over: Transferable[] = []) => (self as unknown as Worker).postMessage(a, over);
let session: Promise<ort.InferenceSession> | null = null;
self.onmessage = async ({ data }: MessageEvent<AskLook>) => {
	try {
		session ??= (async () => { useCompiled(data.runtime); const { model, externalData } = split(data.net); return ort.InferenceSession.create(model, { executionProviders: ['wasm'], externalData }); })();
		const ses = await session, name = ses.outputNames[0], out = await ses.run({ [ses.inputNames[0]]: new ort.Tensor('float32', data.input, [1, 3, MODEL, MODEL]) }, [name]), mask = Float32Array.from(out[name].data as Float32Array);
		send({ mask }, [mask.buffer]);
	} catch (e) { send({ failed: String(e) }); }
};
