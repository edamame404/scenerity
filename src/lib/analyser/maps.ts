// Image maps on typed arrays, no DOM: the small part of OpenCV and NumPy that the photo analyser needs.
export interface Rgb { w: number; h: number; d: Uint8Array | Uint8ClampedArray; see?: Uint8Array }   // 3 bytes a pixel; `see` is 0 where the photo is fully clear, and is left out when nothing is
export interface Lab { L: Float32Array; a: Float32Array; b: Float32Array }

export const clip = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);

export function norm(a: Float32Array) {
	let lo = Infinity, hi = -Infinity;
	for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
	const k = 1 / Math.max(hi - lo, 1e-6), out = new Float32Array(a.length);
	for (let i = 0; i < a.length; i++) out[i] = (a[i] - lo) * k;
	return out;
}

/** Value below which `p` percent of the numbers lie, interpolated like numpy.percentile. */
export function percentile(a: Float32Array, p: number) {
	const s = Float32Array.from(a).sort(), x = (s.length - 1) * p / 100, i = Math.floor(x);
	return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (x - i);
}

export function gray({ w, h, d }: Rgb) {
	const g = new Float32Array(w * h);
	for (let i = 0, j = 0; i < g.length; i++, j += 3) g[i] = Math.round(0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]);
	return g;
}

/** Lightness, green-magenta and blue-yellow, in OpenCV's 8-bit scale: L 0..255, a and b around 0. */
export function lab({ w, h, d }: Rgb): Lab {
	const lin = new Float32Array(256);
	for (let i = 0; i < 256; i++) { const c = i / 255; lin[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
	const F = new Float32Array(4097);
	for (let i = 0; i <= 4096; i++) { const t = i / 4096; F[i] = t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
	const f = (t: number) => { const x = Math.min(t, 1) * 4096, i = x | 0; return i >= 4096 ? F[4096] : F[i] + (F[i + 1] - F[i]) * (x - i); };
	const n = w * h, L = new Float32Array(n), a = new Float32Array(n), b = new Float32Array(n);
	for (let i = 0, j = 0; i < n; i++, j += 3) {
		const R = lin[d[j]], G = lin[d[j + 1]], B = lin[d[j + 2]];
		const x = f((0.412453 * R + 0.35758 * G + 0.180423 * B) / 0.950456), y = f(0.212671 * R + 0.71516 * G + 0.072169 * B), z = f((0.019334 * R + 0.119193 * G + 0.950227 * B) / 1.088754);
		L[i] = Math.round((116 * y - 16) * 2.55); a[i] = Math.round(500 * (x - y)); b[i] = Math.round(200 * (y - z));
	}
	return { L, a, b };
}

/** Gaussian blur as three box blurs, so its cost does not grow with sigma. Edges are mirrored. */
export function blur(src: Float32Array, w: number, h: number, sigma: number) {
	if (sigma < 2) return smallBlur(src, w, h, sigma);
	// three box widths whose combined variance is sigma squared
	const ideal = Math.sqrt(4 * sigma * sigma + 1);
	let lo = Math.floor(ideal); if (lo % 2 === 0) lo--;
	const m = Math.round((12 * sigma * sigma - 3 * lo * lo - 12 * lo - 9) / (-4 * lo - 4));
	let a = Float32Array.from(src), b = new Float32Array(src.length);
	for (let i = 0; i < 3; i++) {
		const r = ((i < m ? lo : lo + 2) - 1) / 2;
		boxRows(a, b, w, h, r, 1, w); boxRows(b, a, h, w, r, w, 1);
	}
	return a;
}

const mirror = (i: number, n: number) => { if (n === 1) return 0; const p = 2 * (n - 1); i = ((i % p) + p) % p; return i < n ? i : p - i; };

/** Running mean of radius r along `n` samples spaced `step`, for each of `m` lines spaced `line`. */
function boxRows(src: Float32Array, dst: Float32Array, n: number, m: number, r: number, step: number, line: number) {
	const k = 1 / (2 * r + 1), buf = new Float64Array(n + 2 * r + 1);
	const at = new Int32Array(n + 2 * r + 1);
	for (let i = 0; i < at.length; i++) at[i] = mirror(i - r, n) * step;
	for (let j = 0; j < m; j++) {
		const o = j * line; let sum = 0;
		for (let i = 0; i < buf.length; i++) buf[i] = src[o + at[i]];
		for (let i = 0; i <= 2 * r; i++) sum += buf[i];
		for (let i = 0; i < n; i++) { dst[o + i * step] = sum * k; sum += buf[i + 2 * r + 1] - buf[i]; }
	}
}

function smallBlur(src: Float32Array, w: number, h: number, sigma: number) {
	const r = Math.ceil(sigma * 4), k = Float32Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
	const s = k.reduce((x, y) => x + y, 0); for (let i = 0; i < k.length; i++) k[i] /= s;
	const pass = (a: Float32Array, n: number, m: number, step: number, line: number) => {
		const out = new Float32Array(a.length);
		for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
			let v = 0;
			for (let q = -r; q <= r; q++) v += k[q + r] * a[j * line + (i + q < 0 || i + q >= n ? mirror(i + q, n) : i + q) * step];
			out[j * line + i * step] = v;
		}
		return out;
	};
	return pass(pass(src, w, h, 1, w), h, w, w, 1);
}

/** For each of `t` places, which of the `n` source pixels lie under it and how much each one counts. */
const cover = (n: number, t: number) => Array.from({ length: t }, (_, i) => {
	const a = i * n / t, b = (i + 1) * n / t, out: [number, number][] = [];
	for (let x = Math.floor(a); x < Math.min(n, Math.ceil(b - 1e-9)); x++) out.push([x, (Math.min(b, x + 1) - Math.max(a, x)) / (b - a)]);
	return out;
});

/** The same averaging for a photo that arrives in strips, so a large photo never has to sit in memory as numbers. Reads RGBA, gives RGB. */
export function shrinkStrips(w: number, h: number, tw: number, th: number) {
	const cx = cover(w, tw), rows: [number, number][][] = Array.from({ length: h }, () => []), acc = new Float32Array(tw * th * 3), row = new Float32Array(tw * 3);
	cover(h, th).forEach((list, ty) => { for (const [sy, k] of list) rows[sy].push([ty, k]); });
	const from = Int32Array.from(cx, (c) => c[0][0]), upto = Int32Array.from(cx, (c) => c[c.length - 1][0]), at = new Int32Array(tw), k = new Float32Array(cx.reduce((n, c) => n + c.length, 0));
	cx.reduce((n, c, x) => { at[x] = n; c.forEach((v, i) => { k[n + i] = v[1]; }); return n + c.length; }, 0);
	return {
		add(px: ArrayLike<number>, y0: number, n: number) {
			for (let y = 0; y < n; y++) {
				for (let x = 0; x < tw; x++) {
					let r = 0, g = 0, b = 0;
					for (let q = from[x], z = at[x], i = (y * w + q) * 4; q <= upto[x]; q++, z++, i += 4) { r += k[z] * px[i]; g += k[z] * px[i + 1]; b += k[z] * px[i + 2]; }
					row[x * 3] = r; row[x * 3 + 1] = g; row[x * 3 + 2] = b;
				}
				for (const [ty, f] of rows[y0 + y]) for (let i = 0, o = ty * tw * 3; i < row.length; i++) acc[o + i] += f * row[i];
			}
		},
		done(): Rgb { return { w: tw, h: th, d: Uint8Array.from(acc, (v) => v + 0.5) }; },
	};
}

/** Smaller picture by averaging the area under each new pixel, `ch` numbers a pixel. */
export function shrink(src: ArrayLike<number>, w: number, h: number, ch: number, tw: number, th: number) {
	const cx = cover(w, tw), cy = cover(h, th), mid = new Float32Array(tw * h * ch), out = new Float32Array(tw * th * ch);
	for (let y = 0; y < h; y++) for (let x = 0; x < tw; x++) for (const [sx, k] of cx[x]) for (let c = 0; c < ch; c++) mid[(y * tw + x) * ch + c] += k * src[(y * w + sx) * ch + c];
	for (let y = 0; y < th; y++) for (const [sy, k] of cy[y]) for (let i = 0; i < tw * ch; i++) out[y * tw * ch + i] += k * mid[sy * tw * ch + i];
	return out;
}

/** Any size by linear interpolation, one number a pixel. */
export function stretch(src: Float32Array, w: number, h: number, tw: number, th: number) {
	const out = new Float32Array(tw * th);
	for (let y = 0; y < th; y++) {
		const fy = clip((y + 0.5) * h / th - 0.5, 0, h - 1), y0 = fy | 0, y1 = Math.min(y0 + 1, h - 1), ky = fy - y0;
		for (let x = 0; x < tw; x++) {
			const fx = clip((x + 0.5) * w / tw - 0.5, 0, w - 1), x0 = fx | 0, x1 = Math.min(x0 + 1, w - 1), kx = fx - x0;
			out[y * tw + x] = (src[y0 * w + x0] * (1 - kx) + src[y0 * w + x1] * kx) * (1 - ky) + (src[y1 * w + x0] * (1 - kx) + src[y1 * w + x1] * kx) * ky;
		}
	}
	return out;
}

/** Grow (grow = true) or shrink a mask by a square of side 2r+1. Outside the picture counts as "no change". */
export function morph(mask: Uint8Array, w: number, h: number, r: number, grow: boolean) {
	const hit = grow ? 1 : 0;
	const pass = (a: Uint8Array, n: number, m: number, step: number, line: number) => {
		const out = new Uint8Array(a.length).fill(1 - hit);
		for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (a[j * line + i * step] === hit)
			for (let q = Math.max(0, i - r); q <= Math.min(n - 1, i + r); q++) out[j * line + q * step] = hit;
		return out;
	};
	return pass(pass(mask, w, h, 1, w), h, w, w, 1);
}

export interface Blob { id: number; x: number; y: number; w: number; h: number; area: number; cx: number; cy: number; mass: number }

/** Connected areas of a mask (diagonals count), each with its box, centre and the sum of `S` inside it. */
export function components(mask: Uint8Array, S: Float32Array, w: number, h: number) {
	const label = new Int32Array(w * h), stack = new Int32Array(w * h), blobs: Blob[] = [];
	for (let s = 0; s < mask.length; s++) {
		if (!mask[s] || label[s]) continue;
		const id = blobs.length + 1; let top = 0, x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0, sx = 0, sy = 0, mass = 0;
		stack[top++] = s; label[s] = id;
		while (top) {
			const p = stack[--top], x = p % w, y = (p - x) / w;
			area++; sx += x; sy += y; mass += S[p];
			if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
			for (let ny = Math.max(0, y - 1); ny <= Math.min(h - 1, y + 1); ny++) for (let nx = Math.max(0, x - 1); nx <= Math.min(w - 1, x + 1); nx++) {
				const q = ny * w + nx;
				if (mask[q] && !label[q]) { label[q] = id; stack[top++] = q; }
			}
		}
		blobs.push({ id, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, area, cx: sx / area, cy: sy / area, mass });
	}
	return { label, blobs };
}

/** The largest upright frame with no empty corners inside a photo turned by `deg`, and its place in the turned picture.
 *  A frame X by Y fits when both of these hold, c and s being the cosine and sine of the turn: c·X + s·Y <= w and s·X + c·Y <= h.
 *  Along one such limit the area is largest where its two terms are equal. If that frame also keeps to the other limit it is the answer; if neither does, the answer is where the limits cross. */
export function turnedFrame(w: number, h: number, deg: number) {
	const r = Math.abs(deg) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), fits = ([X, Y]: [number, number]) => c * X + s * Y <= w + 1e-6 && s * X + c * Y <= h + 1e-6;
	const byWidth: [number, number] = [w / (2 * c), w / (2 * s)], byHeight: [number, number] = [h / (2 * s), h / (2 * c)], k = c * c - s * s;
	const [X, Y] = s > 0 && fits(byWidth) ? byWidth : s > 0 && fits(byHeight) ? byHeight : [(c * w - s * h) / k, (c * h - s * w) / k];
	const x0 = Math.trunc((w - X) / 2) + 1, y0 = Math.trunc((h - Y) / 2) + 1;       // one pixel in, so no empty pixel shows at the edge
	return { x0, y0, w: w - 2 * x0, h: h - 2 * y0 };
}

/** Turns a picture counter-clockwise by `deg` and keeps the frame above. */
export function turn<T extends Float32Array | Uint8Array>(src: ArrayLike<number>, w: number, h: number, ch: number, deg: number, out: T): T {
	const f = turnedFrame(w, h, deg), a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), round = out instanceof Uint8Array ? 0.5 : 0;
	for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
		const dx = x + f.x0 - w / 2, dy = y + f.y0 - h / 2;
		const fx = clip(c * dx - s * dy + w / 2, 0, w - 1), fy = clip(s * dx + c * dy + h / 2, 0, h - 1);
		const x0 = fx | 0, y0 = fy | 0, x1 = Math.min(x0 + 1, w - 1), y1 = Math.min(y0 + 1, h - 1), kx = fx - x0, ky = fy - y0;
		for (let q = 0; q < ch; q++) out[(y * f.w + x) * ch + q] = round +
			(src[(y0 * w + x0) * ch + q] * (1 - kx) + src[(y0 * w + x1) * ch + q] * kx) * (1 - ky) + (src[(y1 * w + x0) * ch + q] * (1 - kx) + src[(y1 * w + x1) * ch + q] * kx) * ky;
	}
	return out;
}
