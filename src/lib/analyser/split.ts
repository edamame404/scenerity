// Leaves the large weights of an ONNX file where they are and gives onnxruntime only the plan of the network, with notes where each weight lies in the file.
// The weights then go into the runtime's memory once, straight to their place, instead of three times (file, parsed file, weight).
export function split(b: Uint8Array<ArrayBuffer>, least = 1024) {
	let p = 0; const ink = new TextEncoder();
	const num = () => { let r = 0, m = 1, x: number; do { x = b[p++]; r += (x & 127) * m; m *= 128; } while (x & 128); return r; };
	const vi = (v: number) => { const o: number[] = []; do { const x = v % 128; v = Math.floor(v / 128); o.push(v ? x | 128 : x); } while (v); return o; };
	const step = () => { const k = num(), f = Math.floor(k / 8), w = k & 7; let a = p; if (w === 0) num(); else if (w === 2) { const n = num(); a = p; p += n; } else p += w === 5 ? 4 : 8; return { f, a }; };
	const lay = (f: number, body: Uint8Array[]) => { const n = body.reduce((s, c) => s + c.length, 0); return [Uint8Array.from([...vi(f * 8 + 2), ...vi(n)]), ...body]; };
	const pair = (k: string, v: string) => lay(13, [...lay(1, [ink.encode(k)]), ...lay(2, [ink.encode(v)])]);
	const model: Uint8Array[] = [];
	while (p < b.length) {
		const from = p, { f, a } = step(), end = p;
		if (f !== 7) { model.push(b.subarray(from, end)); continue; }      // 7 is the graph of the network
		const graph: Uint8Array[] = []; p = a;
		while (p < end) {
			const s = p, x = step(), e = p;
			if (x.f !== 5) { graph.push(b.subarray(s, e)); continue; }        // 5 is one weight of the graph
			const keep: Uint8Array[] = []; let raw: [number, number] | null = null; p = x.a;
			while (p < e) { const q = p, y = step(); if (y.f === 9) raw = [y.a, p - y.a]; else keep.push(b.subarray(q, p)); }      // 9 is its numbers
			if (!raw || raw[1] < least) { graph.push(b.subarray(s, e)); continue; }
			graph.push(...lay(5, [...keep, ...pair('location', 'w'), ...pair('offset', String(raw[0])), ...pair('length', String(raw[1])), Uint8Array.from([14 * 8, 1])]));
		}
		model.push(...lay(7, graph));
	}
	const out = new Uint8Array(model.reduce((n, c) => n + c.length, 0)); let i = 0; for (const c of model) { out.set(c, i); i += c.length; }
	return { model: out, externalData: [{ path: 'w', data: b }] };
}
