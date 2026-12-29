// The runtime is compiled once and handed to every worker: Apple's web engine otherwise compiles it again for each of them and keeps every copy.
import * as ort from 'onnxruntime-web/wasm';
export function useCompiled(module: WebAssembly.Module) {
	const real = WebAssembly.instantiate as (m: WebAssembly.Module, needs?: WebAssembly.Imports) => Promise<WebAssembly.Instance>;
	WebAssembly.instantiate = (async (_: unknown, needs: WebAssembly.Imports) => ({ module, instance: await real(module, needs) })) as never;
	ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = new ArrayBuffer(8);
}
