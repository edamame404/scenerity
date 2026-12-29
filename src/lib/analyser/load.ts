/** A file with its progress. The size is known from the build, because a compressed answer does not tell the real one. */
export async function loadFile(url: string, at: (n: number) => void) {
	const r = await fetch(url);
	// a page in place of the file, from a company filter or a hotel sign-in, comes with "ok" too; kept, it would spoil every later try
	if (!r.ok || !r.body || /^text\/html/i.test(r.headers.get('content-type') ?? '')) throw new Error(`${r.status} ${url}`);
	const parts: Uint8Array[] = [], from = r.body.getReader(); let n = 0;
	for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; at(n); }
	const out = new Uint8Array(n); let i = 0;
	for (const p of parts) { out.set(p, i); i += p.length; }
	return out;
}
/** The runtime, compiled while it comes in, so that its bytes are never held next to the compiled form. */
export async function loadRuntime(url: string, at: (n: number) => void) {
	const r = await fetch(url);
	if (!r.ok || !r.body) throw new Error(`${r.status} ${url}`);
	let n = 0; const counted = r.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(c, out) { at(n += c.length); out.enqueue(c); } }));
	return WebAssembly.compileStreaming(new Response(counted, { headers: { 'content-type': 'application/wasm' } }));
}
