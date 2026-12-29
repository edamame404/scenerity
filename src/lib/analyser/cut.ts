// Canvas work of the analyser page: open a photo, turn it, cut a crop, save it. All of it happens in the browser.
import { turnedFrame, shrinkStrips, type Rgb } from './maps.ts';
import { LONG, type Box } from './core.ts';
import { far } from './whitebalance-far.ts';
import type { BalanceSettings } from './whitebalance-read.ts';

const VIEW = 2048;       // long side of the copy the page draws
const STRIP = 512;       // rows read at a time
export interface Opened { blob: Blob; name: string; w: number; h: number; view: HTMLCanvasElement; rgb: Rgb }

export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const pen = (c: HTMLCanvasElement, read = false) => { const g = c.getContext('2d', { willReadFrequently: read }); if (!g) throw new Error('no canvas'); g.imageSmoothingQuality = 'high'; return g; };

/** The photo that is being read now. The next one waits for it, so only one full-size picture is in memory. */
let busy: Promise<unknown> = Promise.resolve();
/** Reads the photo upright. Throws 'heic', 'bad' or 'small', and 'passed' as soon as `passed` says that another photo was asked for. */
export function open(blob: Blob, name: string, passed = () => false): Promise<Opened> {
	const mine = busy.then(() => { if (passed()) throw new Error('passed'); return read(blob, name, passed); }); busy = mine.catch(() => {}); return mine;
}
async function read(blob: Blob, name: string, passed: () => boolean): Promise<Opened> {
	let bmp: ImageBitmap;
	try { bmp = await createImageBitmap(blob); } catch {
		const head = String.fromCharCode(...new Uint8Array(await blob.slice(4, 12).arrayBuffer()));
		throw new Error(/^ftyp(hei|hev|mif1|msf1)/.test(head) ? 'heic' : 'bad');
	}
	if (passed()) { bmp.close(); throw new Error('passed'); }
	const { width: w, height: h } = bmp;
	if (Math.min(w, h) < 200) { bmp.close(); throw new Error('small'); }
	const k = Math.min(1, VIEW / Math.max(w, h)), view = canvas(w * k, h * k);
	pen(view).drawImage(bmp, 0, 0, view.width, view.height);
	// the measuring size is averaged from every pixel of the photo, in strips; transparent places count as white
	const s = Math.min(1, LONG / Math.max(w, h)), small = shrinkStrips(w, h, Math.round(w * s), Math.round(h * s)), strip = canvas(w, Math.min(h, STRIP)), g = pen(strip, true);
	for (let y = 0; y < h; y += STRIP) {
		const n = Math.min(STRIP, h - y); g.fillStyle = '#fff'; g.fillRect(0, 0, w, n); g.drawImage(bmp, 0, y, w, n, 0, 0, w, n);
		small.add(g.getImageData(0, 0, w, n).data, y, n); await new Promise((r) => setTimeout(r));
		if (passed()) { bmp.close(); strip.width = view.width = 0; throw new Error('passed'); }
	}
	bmp.close(); strip.width = 0;
	return { blob, name, w, h, view, rgb: small.done() };
}

/** Single pixels of the file at full size, picked on an even grid whose long side is `longest`. Nothing is averaged, so a share counted on them is close to the share in the file. It waits its turn like a photo that is opened. */
export function singlePixels(blob: Blob, longest: number): Promise<Rgb> {
	const mine = busy.then(async () => {
		const bmp = await createImageBitmap(blob), k = Math.min(1, longest / Math.max(bmp.width, bmp.height)), c = canvas(bmp.width * k, bmp.height * k);
		try {
			const g = pen(c, true), { width: w, height: h } = c, d = new Uint8ClampedArray(w * h * 3); g.imageSmoothingEnabled = false; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(bmp, 0, 0, w, h);
			const px = g.getImageData(0, 0, w, h).data; for (let i = 0, j = 0; j < d.length; i += 4, j += 3) { d[j] = px[i]; d[j + 1] = px[i + 1]; d[j + 2] = px[i + 2]; } return { w, h, d };
		} finally { bmp.close(); c.width = 0; }
	});
	busy = mine.catch(() => {}); return mine;
}

/** The upright frame a turn leaves; without a turn, the whole photo. */
export const frameOf = (w: number, h: number, turn: number) => (turn ? turnedFrame(w, h, turn) : { x0: 0, y0: 0, w, h });

/** Draws the part `rect` of the turned photo onto `out`, filling it. `turn` is in degrees counter-clockwise. */
export function draw(out: HTMLCanvasElement, src: CanvasImageSource, w: number, h: number, turn: number, rect: Box = [0, 0, 1, 1]) {
	const f = frameOf(w, h, turn), kx = out.width / ((rect[2] - rect[0]) * f.w), ky = out.height / ((rect[3] - rect[1]) * f.h), g = pen(out);
	g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, out.width, out.height);
	g.scale(kx, ky); g.translate(w / 2 - f.x0 - rect[0] * f.w, h / 2 - f.y0 - rect[1] * f.h); g.rotate(-turn * Math.PI / 180); g.drawImage(src, -w / 2, -h / 2, w, h);
	g.setTransform(1, 0, 0, 1, 0, 0);
}

/** A point of the photo as shot, in shares of its sides, seen in the turned frame, and the way back. */
export function toFrame([x, y]: [number, number], w: number, h: number, turn: number): [number, number] {
	const f = frameOf(w, h, turn), a = turn * Math.PI / 180, dx = (x - 0.5) * w, dy = (y - 0.5) * h;
	return [(Math.cos(a) * dx + Math.sin(a) * dy + w / 2 - f.x0) / f.w, (-Math.sin(a) * dx + Math.cos(a) * dy + h / 2 - f.y0) / f.h];
}
export function fromFrame([x, y]: [number, number], w: number, h: number, turn: number): [number, number] {
	const f = frameOf(w, h, turn), a = turn * Math.PI / 180, dx = x * f.w + f.x0 - w / 2, dy = y * f.h + f.y0 - h / 2;
	return [(Math.cos(a) * dx - Math.sin(a) * dy) / w + 0.5, (Math.sin(a) * dx + Math.cos(a) * dy) / h + 0.5];
}

/** JPEG has no transparency: clear places become white, the way the page shows them. */
function onWhite(c: HTMLCanvasElement) { const g = pen(c); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; }

/** The whole pixels of a crop in a frame of `w` by `h`: its corner and its size. The page names the same size that is saved. */
export function pixelsOf(rect: Box, w: number, h: number): [x: number, y: number, w: number, h: number] {
	const x = Math.max(0, Math.round(rect[0] * w)), y = Math.max(0, Math.round(rect[1] * h));
	return [x, y, Math.max(1, Math.min(Math.round((rect[2] - rect[0]) * w), w - x)), Math.max(1, Math.min(Math.round((rect[3] - rect[1]) * h), h - y))];
}
/** The name without its ending, cut to a length that leaves room for the name of the crop: a Mac takes 255 bytes in all. */
function nameOf(name: string) { let n = [...(name.replace(/\.[^.]+$/, '') || 'photo')]; while (new Blob([n.join('')]).size > 180) n = n.slice(0, -1); return n.join(''); }

/** Draws a full-size copy with the chosen white balance, strip by strip. Each strip is changed in a worker, so the page can be used meanwhile. `part` is the crop in whole pixels of the frame, whose size is `f`. */
async function drawBalanced(c: HTMLCanvasElement, bmp: ImageBitmap, p: { w: number; h: number }, turn: number, rect: Box, part: Box, f: { w: number; h: number }, balance: BalanceSettings) {
	const g = pen(c), [x, y, w, h] = part, whole = !turn && c.width === w && c.height === h;
	const [x0, y0, x1, y1] = turn ? rect : [x / f.w, y / f.h, (x + w) / f.w, (y + h) / f.h], strip = canvas(c.width, Math.min(c.height, STRIP)), s = pen(strip, true);
	try {
		for (let top = 0; top < c.height; top += STRIP) {
			const n = Math.min(STRIP, c.height - top), at = (v: number) => y0 + (y1 - y0) * v / c.height; if (strip.height !== n) strip.height = n;
			if (whole) { s.clearRect(0, 0, w, n); s.drawImage(bmp, x, y + top, w, n, 0, 0, w, n); } else draw(strip, bmp, p.w, p.h, turn, [x0, at(top), x1, at(top + n)]);
			const { px } = await far('strip', s.getImageData(0, 0, strip.width, n).data, balance);
			g.putImageData(new ImageData(px, strip.width, n), 0, top);
		}
	} finally { strip.width = 0; }
}

/** Cuts the crop out of the original file at full size. Without a turn the pixels are copied as they are, from whole pixel to whole pixel. A browser that cannot hold that many pixels gets a smaller copy, and `smaller` says so.
 *  With `balance` null the colours are not touched at all. */
export async function save(p: Pick<Opened, 'blob' | 'name' | 'w' | 'h'>, turn: number, rect: Box, tag: string, balance: BalanceSettings = null): Promise<{ blob: Blob; name: string; w: number; h: number; smaller: boolean }> {
	const bmp = await createImageBitmap(p.blob), f = frameOf(p.w, p.h, turn), [x, y, w, h] = pixelsOf(rect, f.w, f.h);
	const want = /^image\/(png|webp)$/.test(p.blob.type) ? p.blob.type : 'image/jpeg'; let c: HTMLCanvasElement | null = null;
	try {
		for (const limit of [Infinity, 16_700_000, 8_000_000]) {
			const k = Math.min(1, Math.sqrt(limit / (w * h)));
			if (limit < Infinity && k === 1) continue;
			if (c) c.width = 0; c = canvas(w * k, h * k); const g = c.getContext('2d');
			// a canvas over the browser's limit stays empty without an error, so one pixel is tried first
			if (g) { g.fillRect(0, 0, 1, 1); if (!g.getImageData(0, 0, 1, 1).data[3]) continue; } else continue;
			if (balance) await drawBalanced(c, bmp, p, turn, rect, [x, y, w, h], f, balance);
			else if (turn) draw(c, bmp, p.w, p.h, turn, rect); else { g.clearRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, x, y, w, h, 0, 0, c.width, c.height); }
			if (want === 'image/jpeg') onWhite(c);
			let blob = await new Promise<Blob | null>((ok) => c!.toBlob(ok, want, 0.95));
			if (blob && blob.type !== want) { onWhite(c); blob = await new Promise<Blob | null>((ok) => c!.toBlob(ok, 'image/jpeg', 0.95)); }      // asked for WebP, got PNG: JPEG is the closer match
			if (blob) return { blob, name: `${nameOf(p.name)}-${tag}.${{ 'image/png': 'png', 'image/webp': 'webp' }[blob.type] ?? 'jpg'}`, w: c.width, h: c.height, smaller: k < 1 };
		}
	} finally { bmp.close(); if (c) c.width = 0; }       // some phones allow only so many canvas pixels in all
	throw new Error('save');
}
