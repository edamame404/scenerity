// Canvas work of the analyser page: open a photo, turn it, cut a crop, save it. All of it happens in the browser.
import type { Things } from './edit/things.ts';
import { turnedFrame, shrinkStrips, type Rgb } from './maps.ts';
import { LONG, type Box } from './core.ts';
import { far } from './whitebalance-far.ts';
import type { BalanceSettings } from './whitebalance-read.ts';
import { margin, type Look, type Place } from './edit/adjust.ts';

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
	let rgb: Rgb; try { rgb = await averaged(bmp, passed); } catch (e) { view.width = 0; throw e; } finally { bmp.close(); }
	return { blob, name, w, h, view, rgb };
}
/** The measuring size, averaged from every pixel of the photo, in strips; transparent places count as white. The same photo always gives the same copy. */
async function averaged(bmp: ImageBitmap, passed = () => false): Promise<Rgb> {
	const { width: w, height: h } = bmp, s = Math.min(1, LONG / Math.max(w, h)), small = shrinkStrips(w, h, Math.round(w * s), Math.round(h * s)), strip = canvas(w, Math.min(h, STRIP)), g = pen(strip, true);
	try {
		for (let y = 0; y < h; y += STRIP) {
			const n = Math.min(STRIP, h - y); g.fillStyle = '#fff'; g.fillRect(0, 0, w, n); g.drawImage(bmp, 0, y, w, n, 0, 0, w, n);
			small.add(g.getImageData(0, 0, w, n).data, y, n); await new Promise((r) => setTimeout(r));
			if (passed()) throw new Error('passed');
		}
	} finally { strip.width = 0; }
	return small.done();
}

/** Pixels without their opacity: what is half clear is laid on white, and what is fully clear is marked. */
function opaque({ width: w, height: h, data }: ImageData): Rgb {
	const d = new Uint8ClampedArray(w * h * 3); let see: Uint8Array | undefined;
	for (let i = 0, j = 0; j < d.length; i += 4, j += 3) { const a = data[i + 3] / 255, rest = 255 * (1 - a); d[j] = data[i] * a + rest; d[j + 1] = data[i + 1] * a + rest; d[j + 2] = data[i + 2] * a + rest; if (!a) (see ??= new Uint8Array(w * h).fill(1))[i >> 2] = 0; }
	return { w, h, d, ...(see && { see }) };
}
/** Single pixels of the file at full size, picked on an even grid whose long side is `longest`. Nothing is averaged, so a share counted on them is close to the share in the file. It waits its turn like a photo that is opened.
 *  The pixels of the last photo are kept, because two parts of the page count on them. */
export function singlePixels(blob: Blob, longest: number): Promise<Rgb> {
	if (counted?.blob === blob && counted.longest === longest) return counted.got;
	const got = inTurn(async () => {
		const bmp = await createImageBitmap(blob), k = Math.min(1, longest / Math.max(bmp.width, bmp.height)), c = canvas(bmp.width * k, bmp.height * k);
		try {
			const g = pen(c, true), { width: w, height: h } = c, px = (g.imageSmoothingEnabled = false, g.drawImage(bmp, 0, 0, w, h), g.getImageData(0, 0, w, h));
			return opaque(px);
		} finally { bmp.close(); c.width = 0; }
	}), mine = counted = { blob, longest, got };
	got.catch(() => { if (counted === mine) counted = null; }); return got;
}
let counted: { blob: Blob; longest: number; got: Promise<Rgb> } | null = null;
/** A photo of the list in small, from one reading of its file: single pixels to measure and count on, and a picture to look at. Kept for as long as the file is, because the visitor may come back to it. */
export interface Glance { w: number; h: number; singles: Rgb; art: ImageData; /** A softer copy for the model that recognises things. It is taken away once that has read it. */ wide?: Rgb; things?: Things }
const glances = new WeakMap<Blob, Promise<Glance>>();
export function glance(blob: Blob): Promise<Glance> {
	let g = glances.get(blob); if (g) return g;
	g = inTurn(async () => {
		const bmp = await createImageBitmap(blob), { width: w, height: h } = bmp, small = (long: number, smooth: boolean) => { const k = Math.min(1, long / Math.max(w, h)), c = canvas(w * k, h * k), p = pen(c, true); p.imageSmoothingEnabled = smooth; p.imageSmoothingQuality = 'high'; p.drawImage(bmp, 0, 0, c.width, c.height); const im = p.getImageData(0, 0, c.width, c.height); c.width = 0; return im; };
		try { return { w, h, singles: opaque(small(320, false)), art: small(220, true), wide: opaque(small(576, true)) }; } finally { bmp.close(); }
	});
	glances.set(blob, g); g.catch(() => glances.delete(blob)); return g;
}
/** Work that needs a whole photo in memory goes one after another. */
function inTurn<T>(run: () => Promise<T>): Promise<T> { const mine = busy.then(run); busy = mine.catch(() => {}); return mine; }
/** A piece of the original, pixel for pixel: `x` and `y` are its corner in the photo as it stands upright. The whole photo is read and cut on a canvas, because `createImageBitmap(blob, x, y, w, h)` cuts in the wrong place when the file is stored turned (EXIF orientation 6 or 8). */
export const pieceOf = (blob: Blob, x: number, y: number, w: number, h: number): Promise<ImageData> => inTurn(async () => {
	const bmp = await createImageBitmap(blob), c = canvas(w, h); try { const g = pen(c, true); g.drawImage(bmp, x, y, w, h, 0, 0, w, h); return g.getImageData(0, 0, w, h); } finally { bmp.close(); c.width = 0; }
});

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

/** Draws a full-size copy with the chosen white balance, light and colour, strip by strip. Each strip is changed in a worker, so the page can be used meanwhile. `part` is the crop in whole pixels of the frame, whose size is `f`.
 *  `look` holds everything, white balance too. Without it only `balance` is applied, pixel by pixel. Sharpness and noise reduction look at neighbours, so with a look each strip is drawn with a margin that is cut off again. */
async function drawChanged(c: HTMLCanvasElement, bmp: ImageBitmap, p: { w: number; h: number }, turn: number, rect: Box, part: Box, f: Frame, balance: BalanceSettings, look: Look | null) {
	const g = pen(c), [x, y, w, h] = part, same = !turn && c.width === w && c.height === h;
	const [x0, y0, x1, y1]: Box = turn ? rect : [x / f.w, y / f.h, (x + w) / f.w, (y + h) / f.h], k = c.width / ((x1 - x0) * f.w), more = look ? margin(look, k) : 0;
	const around = look?.definition ? await far('around', await averaged(bmp), look) : null, place = { w: p.w, h: p.h, x: same ? x : f.x0 + x0 * f.w, y: same ? y : f.y0 + y0 * f.h, k: same ? 1 : k, turned: turn, kept: { turn, rect: [x0, y0, x1, y1] as Box } };
	const strip = canvas(c.width, Math.min(c.height, STRIP + 2 * more)), s = pen(strip, true);
	try {
		for (let top = 0; top < c.height; top += STRIP) {
			const a = Math.max(0, top - more), n = Math.min(c.height, top + STRIP + more) - a, at = (v: number) => y0 + (y1 - y0) * v / c.height; if (strip.height !== n) strip.height = n;
			if (same) { s.clearRect(0, 0, w, n); s.drawImage(bmp, x, y + a, w, n, 0, 0, w, n); } else draw(strip, bmp, p.w, p.h, turn, [x0, at(a), x1, at(a + n)]);
			const d = s.getImageData(0, 0, strip.width, n).data, { px } = look ? await far('piece', d, strip.width, n, look, { ...place, from: [0, a] }, around) : await far('strip', d, balance);
			g.putImageData(new ImageData(px, strip.width, n), 0, a, 0, top - a, strip.width, Math.min(STRIP, c.height - top));
		}
	} finally { strip.width = 0; }
}
type Frame = ReturnType<typeof frameOf>;
/** The two parts that change colours, as one set of settings. Null while light and colour are as shot. */
export const together = (look: Look | null, balance: BalanceSettings): Look | null => look && { ...look, temperature: balance?.temperature ?? 0, tint: balance?.tint ?? 0 };

/** The same changes on a small copy, for the list of photos. The photo is read for it once and let go. */
export const preview = (blob: Blob, turn: number, rect: Box, balance: BalanceSettings, look: Look | null): Promise<HTMLCanvasElement> => inTurn(async () => {
	const bmp = await createImageBitmap(blob), { width: w, height: h } = bmp, all = together(look, balance), f = frameOf(w, h, turn), cw = (rect[2] - rect[0]) * f.w, ch = (rect[3] - rect[1]) * f.h, k = Math.min(1, 560 / Math.max(cw, ch)), c = canvas(cw * k, ch * k), g = pen(c, true);
	try {
		draw(c, bmp, w, h, turn, rect); const around = all?.definition ? await far('around', await averaged(bmp), all) : null, d = g.getImageData(0, 0, c.width, c.height).data;
		const done = all ? await far('piece', d, c.width, c.height, all, { w, h, x: f.x0 + rect[0] * f.w, y: f.y0 + rect[1] * f.h, k: c.width / cw, turned: turn, kept: { turn, rect } }, around) : balance ? await far('strip', d, balance) : null;
		if (done) g.putImageData(new ImageData(done.px, c.width), 0, 0); return c;
	} finally { bmp.close(); }
});
/** A photo of the list with its crop, in the size of a screen and with the colours as shot. `place` says where its pixels lie and `small` is what the definition reads, so adjust.ts gives them the look they will have when they are saved. */
export interface Large { px: ImageData; place: Place; small: Rgb }
export const large = (blob: Blob, turn: number, rect: readonly [number, number, number, number], longest: number, needed: () => boolean): Promise<Large> => inTurn(async () => {
	if (!needed()) throw new Error('passed'); const bmp = await createImageBitmap(blob), { width: w, height: h } = bmp, part = [...rect] as Box, f = frameOf(w, h, turn), cw = (part[2] - part[0]) * f.w, ch = (part[3] - part[1]) * f.h, c = canvas(cw * Math.min(1, longest / Math.max(cw, ch)), ch * Math.min(1, longest / Math.max(cw, ch)));
	try { pen(c, true).imageSmoothingQuality = 'high'; draw(c, bmp, w, h, turn, part); return { px: pen(c, true).getImageData(0, 0, c.width, c.height), place: { w, h, x: f.x0 + part[0] * f.w, y: f.y0 + part[1] * f.h, k: c.width / cw, turned: turn, kept: { turn, rect: part } }, small: await averaged(bmp) }; } finally { bmp.close(); c.width = 0; }
});
/** Cuts the crop out of the original file at full size. Without a turn the pixels are copied as they are, from whole pixel to whole pixel. A browser that cannot hold that many pixels gets a smaller copy, and `smaller` says so.
 *  With `balance` and `look` null the colours are not touched at all. A photo of the list that was never opened has no size yet, so the size is read from the file. */
export async function save(photo: Pick<Opened, 'blob' | 'name'>, turn: number, rect: Box, tag: string, balance: BalanceSettings = null, look: Look | null = null): Promise<{ blob: Blob; name: string; w: number; h: number; smaller: boolean }> {
	const bmp = await createImageBitmap(photo.blob), p = { w: bmp.width, h: bmp.height }, all = together(look, balance), f = frameOf(p.w, p.h, turn), [x, y, w, h] = pixelsOf(rect, f.w, f.h);
	const want = /^image\/(png|webp)$/.test(photo.blob.type) ? photo.blob.type : 'image/jpeg'; let c: HTMLCanvasElement | null = null;
	try {
		for (const limit of [Infinity, 16_700_000, 8_000_000]) {
			const k = Math.min(1, Math.sqrt(limit / (w * h)));
			if (limit < Infinity && k === 1) continue;
			if (c) c.width = 0; c = canvas(w * k, h * k); const g = c.getContext('2d');
			// a canvas over the browser's limit stays empty without an error, so one pixel is tried first
			if (g) { g.fillRect(0, 0, 1, 1); if (!g.getImageData(0, 0, 1, 1).data[3]) continue; } else continue;
			if (balance || all) await drawChanged(c, bmp, p, turn, rect, [x, y, w, h], f, balance, all);
			else if (turn) draw(c, bmp, p.w, p.h, turn, rect); else { g.clearRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, x, y, w, h, 0, 0, c.width, c.height); }
			if (want === 'image/jpeg') onWhite(c);
			let blob = await new Promise<Blob | null>((ok) => c!.toBlob(ok, want, 0.95));
			if (blob && blob.type !== want) { onWhite(c); blob = await new Promise<Blob | null>((ok) => c!.toBlob(ok, 'image/jpeg', 0.95)); }      // asked for WebP, got PNG: JPEG is the closer match
			if (blob) return { blob, name: `${nameOf(photo.name)}-${tag}.${{ 'image/png': 'png', 'image/webp': 'webp' }[blob.type] ?? 'jpg'}`, w: c.width, h: c.height, smaller: k < 1 };
		}
	} finally { bmp.close(); if (c) c.width = 0; }       // some phones allow only so many canvas pixels in all
	throw new Error('save');
}
