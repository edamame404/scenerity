// Automatic specimen marks for every photo: `npm run marks` (adds any photo that has none yet).
// For each public/photos/<album>/<file>-tile.webp it finds the few spots that stand out most from their surroundings
// (in brightness and in colour, at three sizes) and writes them to src/data/specimen-marks-auto.json as 'u,v;u,v'.
// Marks placed by hand in src/data/specimen-marks.ts always win over these.
// `node scripts/auto-marks.mjs --sheet out.png album/file ...` also saves a picture of the given photos with their marks drawn on.
import sharp from 'sharp';
import { readdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PHOTOS = join(ROOT, 'public/photos');
const OUT = join(ROOT, 'src/data/specimen-marks-auto.json');
const N = 96;          // the long side the photo is studied at
const MAX = 5, MIN = 3; // marks per photo
const APART = 0.2;     // least distance between two marks, as a share of the short side
const EDGE = 0.07;     // marks stay this far from the frame

// box blur with radius r, edges clamped, via a summed-area table
function blur(src, w, h, r) {
	const sat = new Float64Array((w + 1) * (h + 1));
	for (let y = 0; y < h; y++) {
		let row = 0;
		for (let x = 0; x < w; x++) { row += src[y * w + x]; sat[(y + 1) * (w + 1) + x + 1] = sat[y * (w + 1) + x + 1] + row; }
	}
	const out = new Float32Array(w * h);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
		const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
		out[y * w + x] = (sat[y1 * (w + 1) + x1] - sat[y0 * (w + 1) + x1] - sat[y1 * (w + 1) + x0] + sat[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
	}
	return out;
}
const normalise = (m) => { let lo = Infinity, hi = -Infinity; for (const v of m) { if (v < lo) lo = v; if (v > hi) hi = v; } const k = hi - lo || 1; return m.map((v) => (v - lo) / k); };

export async function marksFor(file) {
	const { data, info } = await sharp(file).resize(N, N, { fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
	const w = info.width, h = info.height, n = w * h;
	// brightness and two colour-opponent channels (red against green, blue against yellow)
	const ch = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
	for (let i = 0; i < n; i++) {
		const r = data[i * 3] / 255, g = data[i * 3 + 1] / 255, b = data[i * 3 + 2] / 255;
		ch[0][i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
		ch[1][i] = r - g;
		ch[2][i] = b - (r + g) / 2;
	}
	const weight = [1, 1.5, 1.5];
	const sal = new Float32Array(n);
	const short = Math.min(w, h);
	// centre against surround at three sizes: a spot counts when it differs from what lies around it
	for (const [c, s] of [[0.02, 0.1], [0.04, 0.2], [0.08, 0.4]]) {
		const rc = Math.max(1, Math.round(short * c)), rs = Math.max(rc + 2, Math.round(short * s));
		const part = new Float32Array(n);
		ch.forEach((m, k) => { const a = blur(m, w, h, rc), b = blur(m, w, h, rs); for (let i = 0; i < n; i++) part[i] += weight[k] * Math.abs(a[i] - b[i]); });
		const p = normalise(part);
		// a map with one clear peak says more than a map that is busy everywhere
		let mean = 0; for (const v of p) mean += v; mean /= n;
		const gain = (1 - mean) ** 2;
		for (let i = 0; i < n; i++) sal[i] += gain * p[i];
	}
	// local detail: fine edges, smoothed
	const edge = new Float32Array(n);
	for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
		const i = y * w + x;
		edge[i] = Math.abs(ch[0][i + 1] - ch[0][i - 1]) + Math.abs(ch[0][i + w] - ch[0][i - w]);
	}
	const detail = normalise(blur(edge, w, h, Math.max(1, Math.round(short * 0.03))));
	let s = normalise(sal);
	for (let i = 0; i < n; i++) {
		const u = (i % w + 0.5) / w, v = (Math.floor(i / w) + 0.5) / h;
		const centre = Math.exp(-(((u - 0.5) * 1.5) ** 2 + ((v - 0.5) * 1.5) ** 2));
		s[i] = (s[i] * 0.8 + detail[i] * 0.2) * (0.7 + 0.3 * centre);
	}
	s = blur(s, w, h, Math.max(1, Math.round(short * 0.03)));
	// strongest spots first, each kept away from the ones already taken and from the frame
	const order = [...s.keys()].sort((a, b) => s[b] - s[a]);
	const top = s[order[0]] || 1, picks = [];
	for (const i of order) {
		if (picks.length >= MAX) break;
		const x = i % w, y = Math.floor(i / w), u = (x + 0.5) / w, v = (y + 0.5) / h;
		if (u < EDGE || u > 1 - EDGE || v < EDGE || v > 1 - EDGE) continue;
		if (picks.length >= MIN && s[i] < top * 0.45) break;
		if (picks.every((p) => Math.hypot(p.x - x, p.y - y) > short * APART)) picks.push({ x, y, u, v });
	}
	picks.sort((a, b) => a.u - b.u);
	return picks.map((p) => `${p.u.toFixed(3)},${p.v.toFixed(3)}`).join(';');
}

const saved = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const args = process.argv.slice(2);
if (args[0] === '--sheet') {
	// a contact sheet of the named photos with their marks, for checking by eye
	const [, out, ...keys] = args;
	const T = 360, cols = Math.min(4, keys.length), rows = Math.ceil(keys.length / cols);
	const tiles = [];
	for (const [k, key] of keys.entries()) {
		const file = join(PHOTOS, `${key}-tile.webp`);
		const pts = (saved[key] || await marksFor(file)).split(';').map((p) => p.split(',').map(Number));
		const img = await sharp(file).resize(T, T, { fit: 'contain', background: '#222' }).toBuffer({ resolveWithObject: true });
		const meta = await sharp(file).metadata(), sc = Math.min(T / meta.width, T / meta.height), ox = (T - meta.width * sc) / 2, oy = (T - meta.height * sc) / 2;
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}">${pts.map(([u, v], i) => `<rect x="${ox + u * meta.width * sc - 14}" y="${oy + v * meta.height * sc - 14}" width="28" height="28" rx="4" fill="none" stroke="#c6ff00" stroke-width="2"/><text x="${ox + u * meta.width * sc - 12}" y="${oy + v * meta.height * sc - 18}" font-size="11" fill="#fff">${i + 1}</text>`).join('')}</svg>`;
		tiles.push({ input: await sharp(img.data).composite([{ input: Buffer.from(svg) }]).png().toBuffer(), left: (k % cols) * T, top: Math.floor(k / cols) * T });
	}
	await sharp({ create: { width: cols * T, height: rows * T, channels: 3, background: '#111' } }).composite(tiles).png().toFile(out);
	console.log(`sheet: ${out}`);
} else if (args[0] === '--grid') {
	// sheets of six photos of one album, each under a 10 x 10 grid with its file name, for placing marks by eye
	const [, outDir, album] = args;
	const files = readdirSync(join(PHOTOS, album)).filter((f) => f.endsWith('-tile.webp')).sort();
	const T = 500, PAD = 26, cols = 3;
	for (let k = 0; k < files.length; k += 6) {
		const group = files.slice(k, k + 6), tiles = [];
		for (const [j, f] of group.entries()) {
			const file = join(PHOTOS, album, f), meta = await sharp(file).metadata();
			const sc = Math.min(T / meta.width, T / meta.height), w = Math.round(meta.width * sc), h = Math.round(meta.height * sc);
			let g = '';
			for (let i = 0; i <= 10; i++) {
				g += `<line x1="${(i / 10) * w}" y1="0" x2="${(i / 10) * w}" y2="${h}" stroke="#fff" stroke-opacity="0.55" stroke-width="${i % 5 ? 0.6 : 1.4}"/><line x1="0" y1="${(i / 10) * h}" x2="${w}" y2="${(i / 10) * h}" stroke="#fff" stroke-opacity="0.55" stroke-width="${i % 5 ? 0.6 : 1.4}"/>`;
				g += `<text x="${(i / 10) * w + 2}" y="10" font-size="10" fill="#ff0" stroke="#000" stroke-width="0.4">.${i}</text><text x="2" y="${(i / 10) * h + 10}" font-size="10" fill="#ff0" stroke="#000" stroke-width="0.4">.${i}</text>`;
			}
			const pic = await sharp(file).resize(w, h).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${g}</svg>`) }]).png().toBuffer();
			const x = (j % cols) * (T + 10), y = Math.floor(j / cols) * (T + PAD + 10);
			tiles.push({ input: pic, left: x, top: y + PAD });
			tiles.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${PAD}"><text x="2" y="18" font-size="15" fill="#fff">${f.replace(/-tile\.webp$/, '')}</text></svg>`), left: x, top: y });
		}
		const out = join(outDir, `${album}-${String(k / 6 + 1).padStart(2, '0')}.png`);
		await sharp({ create: { width: cols * (T + 10), height: 2 * (T + PAD + 10), channels: 3, background: '#111' } }).composite(tiles).png().toFile(out);
		console.log(out);
	}
} else {
	// photos already in the file keep their marks (many were placed by eye); only new photos are worked out here.
	// `--all` works every photo out again from scratch.
	const all = args[0] === '--all' ? {} : { ...saved };
	let added = 0;
	for (const album of readdirSync(PHOTOS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
		for (const f of readdirSync(join(PHOTOS, album)).filter((f) => f.endsWith('-tile.webp')).sort()) {
			const key = `${album}/${f.replace(/-tile\.webp$/, '')}`;
			if (!all[key]) { all[key] = await marksFor(join(PHOTOS, album, f)); added++; }
		}
	}
	writeFileSync(OUT, JSON.stringify(all, null, '\t') + '\n');
	console.log(`${Object.keys(all).length} photos, ${added} new -> ${OUT}`);
}
