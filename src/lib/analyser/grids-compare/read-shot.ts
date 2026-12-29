// Takes a photo of the page's list for the comparison and keeps only its numbers and a small picture. A photo the page has measured is not measured again. For the
// others the comparison has a worker of its own, so the one of the page is not touched. It starts with the first such photo and is closed when no photo is waiting, because on a phone its memory is worth more than a quicker second start.
import { open, canvas } from '../cut.ts';
import { readExif } from '../exif.ts';
import type { Result } from '../core.ts';
import type { Answer, Ask } from '../worker.ts';
import { factsOf, type Facts } from './compare.ts';

export interface Shot { facts: Facts; thumb: HTMLCanvasElement }
/** A photo of the page's list. `path` is its name with the folder it came from, which tells photos of the same name apart. `first`, `w` and `h` are the readings the page has already, as shot; with null the photo is measured here. */
export interface Listed { key: number; name: string; path?: string; file: File; first: Result | null; w: number; h: number }
const THUMB = 480;       // long side of the picture above the numbers
export interface Reader { read(p: Listed): Promise<Shot>; letGo(s: Shot): void; rest(): void }

/** `wasm` and `model` are the addresses the page itself uses, so the browser loads each file once. */
export function reader(start: () => Worker, wasm: string, model: string, bytes: [runtime: number, model: number]): Reader {
	let worker: Worker | null = null, id = 0;
	const rest = () => { worker?.terminate(); worker = null; };
	const measure = (rgb: Extract<Ask, { photo: unknown }>['photo']) => new Promise<Result>((ok, no) => {
		const w = worker ??= start(), me = ++id;       // the number is the photo's key as well: the worker keeps the subject map of every key it has seen
		const stop = () => { rest(); no(new Error('failed')); };
		w.onmessage = ({ data }: MessageEvent<Answer>) => { if (data.id !== me || 'done' in data || 'runtime' in data) return; if ('failed' in data) { console.warn(data.failed); stop(); } else ok(data.result); };
		w.onerror = stop; w.postMessage({ id: me, photo: rgb, key: me, known: false, wasm, model, bytes } satisfies Ask, [rgb.d.buffer as ArrayBuffer]);
	});
	return {
		async read({ file: f, name, first, w, h }) {
			const exif = readExif(await f.slice(0, 512 * 1024).arrayBuffer());
			const small = (from: CanvasImageSource, fw: number, fh: number) => { const k = Math.min(1, THUMB / Math.max(fw, fh)), c = canvas(fw * k, fh * k), g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(from, 0, 0, c.width, c.height); return c; };
			if (first) {
				const b = await createImageBitmap(f, { resizeHeight: Math.max(1, Math.round(h * Math.min(1, THUMB / Math.max(w, h)))), resizeQuality: 'medium' }).catch(() => { throw new Error('bad'); }), thumb = small(b, b.width, b.height); b.close();
				return { facts: factsOf(first, w, h, exif), thumb };
			}
			const p = await open(f, name), thumb = small(p.view, p.w, p.h);
			p.view.width = p.view.height = 0;       // Safari keeps the memory of a canvas until its size is zero
			return { facts: factsOf(await measure(p.rgb), p.w, p.h, exif), thumb };
		},
		letGo(s) { s.thumb.width = s.thumb.height = 0; }, rest,
	};
}
