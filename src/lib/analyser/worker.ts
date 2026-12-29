// Runs the analyser off the main thread, so the page stays responsive. The photo comes in as pixels from the page and never leaves the browser;
// the only requests here are for the analyser's own two files, from this site.
import { analyse, modelInput, type Result } from './core.ts';
import { loadFile, loadRuntime } from './load.ts';
import type { AnswerLook, AskLook } from './look.ts';
import { norm, type Rgb } from './maps.ts';

/** `wasm` is the address of the runtime. The compiled runtime goes back to the page once, for the page's other workers. `key` names the photo. With `known` the page already has its readings and sends it only to be turned later, so no answer comes. */
export type Ask = { id: number; photo: Rgb; key: number; known: boolean; wasm: string; model: string; bytes: [runtime: number, model: number] } | { id: number; turn: number };
export type Answer = { id: number; done: number } | { id: number; result: Result; ms: number; mask?: Uint8Array } | { id: number; failed: string } | { id: number; runtime: WebAssembly.Module };

let latest = 0;       // the newest request: progress is reported under its number, whichever request began the loading
let session: Promise<Pick<AskLook, 'runtime' | 'net'>> | null = null, photo: { rgb: Rgb; key: number } | null = null, files: [wasm: string, model: string, bytes: [number, number]] | null = null;
const send = (a: Answer) => (self as unknown as Worker).postMessage(a);

async function start(wasmUrl: string, model: string, [a, b]: [number, number]) {
	const got = [0, 0]; let last = -1;
	const at = (i: number) => (n: number) => { got[i] = n; const p = Math.min(100, Math.floor((got[0] + got[1]) / (a + b) * 100)); if (p !== last) send({ id: latest, done: last = p }); };
	const [runtime, net] = await Promise.all([loadRuntime(wasmUrl, at(0)), loadFile(model, at(1))]); send({ id: latest, runtime });
	return { runtime, net };
}

/** What the model sees in each photo, kept for the newest ones, so going back to a photo costs no second look. */
const masks = new Map<number, Promise<Float32Array>>();

/** The subject model works in a worker of its own. It stays while photos wait for it and ends with the last of them, which gives its memory (about 300 MB) back before the measuring. */
let eyes: Worker | null = null, waiting = 0, line: Promise<unknown> = Promise.resolve();
const shut = () => { eyes?.terminate(); eyes = null; };
function look(p: { rgb: Rgb; key: number }): Promise<Float32Array> {
	waiting++;
	const answer = line.then(async () => {
		try {
			if (p !== photo) throw new Error('left');       // another photo was chosen before this one had its turn
			const { runtime, net } = await ready(), w = eyes ??= new Worker(new URL('./look.ts', import.meta.url), { type: 'module' }), input = modelInput(p.rgb);
			return await new Promise<Float32Array>((good, bad) => {
				w.onmessage = ({ data }: MessageEvent<AnswerLook>) => ('mask' in data ? good(data.mask) : bad(new Error(data.failed))); w.onerror = (e) => bad(new Error(e.message || 'worker'));
				w.postMessage({ runtime, net, input } satisfies AskLook, [input.buffer]);
			});
		} catch (e) { if (p === photo) shut(); throw e; }
		finally { if (!--waiting) shut(); }
	});
	line = answer.catch(() => {}); return answer;
}
function maskOf(p: { rgb: Rgb; key: number }) {
	let m = masks.get(p.key);
	if (!m) {
		m = look(p);
		masks.set(p.key, m); m.catch(() => masks.delete(p.key)); if (masks.size > 60) masks.delete(masks.keys().next().value!);
	}
	return m;
}
/** The model, once it is here. A failed load can be tried again. */
const ready = () => session ??= start(...files!).catch((e) => { session = null; throw e; });

self.onmessage = async ({ data }: MessageEvent<Ask>) => {
	const { id } = data; latest = id; let own: typeof photo = null;
	try {
		if ('photo' in data) { photo = { rgb: data.photo, key: data.key }; files = [data.wasm, data.model, data.bytes]; if (data.known) return; }
		own = photo; if (!own) { send({ id, failed: 'no photo here' }); return; }
		// photos that were sent while this one waited are let in first, so going quickly through a list measures only the photo it ends on
		await ready(); await new Promise((go) => setTimeout(go)); if (own !== photo) return;
		const t0 = performance.now(), mask = await maskOf(own); await new Promise((go) => setTimeout(go));
		if (own !== photo) return;       // another photo was chosen in the meantime
		const turned = 'turn' in data ? data.turn : 0, result = analyse(own.rgb, mask, turned);
		send({ id, result, ms: performance.now() - t0, mask: turned ? undefined : Uint8Array.from(norm(mask), (v) => v * 255) });
	} catch (e) { if (own === photo) send({ id, failed: String(e) }); }
};
