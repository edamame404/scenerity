// ASCII studio: draws a moving light field (a sheer curtain, blinds, window light or one of the photos)
// as marks on a grid: characters, braille, LED bulbs, stipple dots, a neon wireframe and more,
// with ordered or error-diffusion dithering, fluted glass, glow and specimen marks on top.
// Used by the dev-only lab page src/pages/_lab/ascii.astro and by the photo viewer's View modes (src/lib/view-fx.ts).
import { terms } from '../data/glossary';

export type Source = 'curtain' | 'blinds' | 'window' | 'photo';
export type Style = 'chars' | 'braille' | 'led' | 'stipple' | 'neon' | 'dots' | 'lines' | 'pixels' | 'words' | 'image';
export type Dither = 'none' | 'bayer4' | 'bayer8' | 'noise' | 'atkinson';
export type PaletteId = 'ink' | 'linen' | 'cobalt' | 'neon' | 'amber' | 'lime' | 'spectral' | 'photo'
	| 'dInk' | 'dLime' | 'dForest' | 'dViolet' | 'dPlum' | 'dOlive' | 'dOrange' | 'dPink';   // two-tone sets for the dither print
export type Motion = 'still' | 'shimmer' | 'rain' | 'ripple' | 'wave' | 'scan';

export interface Look {
	source: Source;
	photo: string;       // series/file under /photos, or a full URL starting with '/', used when source is 'photo'
	style: Style;
	dither: Dither;
	palette: PaletteId;
	motion: Motion;
	cell: number;        // cell height in CSS pixels
	contrast: number;
	wind: number;        // 0 still air, 2 a strong draught
	part: number;        // how far the two curtains are drawn apart: half the opening, as a share of the width
	fluted: number;      // reed width in CSS pixels, 0 = no glass
	glow: boolean;
	specimen: boolean;   // sample marks on the picture, plus one that follows the cursor
	points: string;      // hand-placed specimen marks as 'u,v;u,v' (0..1 across and down the picture), '' = found automatically
	mark: string;        // colour of the specimen marks as #rrggbb, '' = the palette's own
	invert: boolean;
	seed: number;
	ink?: string;        // two own colours as #rrggbb in place of the palette: the marks...
	paper?: string;      // ...and the ground they sit on
	cursor?: string;     // colour of the mark that follows the cursor as #rrggbb; its labels stay as they are
}

export const DEFAULT_LOOK: Look = {
	source: 'curtain', photo: 'tuscany/05-chair-and-curtains', style: 'chars', dither: 'bayer4', palette: 'linen',
	motion: 'shimmer', cell: 11, contrast: 1.2, wind: 1, part: 0, fluted: 0, glow: false, specimen: false, points: '', mark: '', invert: false, seed: 4242,
};

export const PHOTOS: [string, string][] = [
	['tuscany/05-chair-and-curtains', 'Chair and curtains'],
	['tuscany/03-window-to-valley', 'Window to the valley'],
	['barcelona/12-gothic-window', 'Gothic window'],
	['barcelona/11-palm-shadow', 'Palm shadow'],
	['tuscany/02-sun-on-floor', 'Sun on the floor'],
	['vienna/08-shadow-on-mat', 'Shadow on the mat'],
	['low-sun-on-the-water/06-boat-at-sunset', 'Boat at sunset'],
	['lviv/12-night-blossom', 'Night blossom'],
	['dolomites-venice-milan/01-foggy-peak', 'Foggy peak'],
];

export const LOOKS: [string, Partial<Look>][] = [
	['A-01 Linen sheer', { source: 'curtain', style: 'chars', dither: 'bayer4', palette: 'linen', motion: 'shimmer', cell: 11, contrast: 1.2, wind: 1, fluted: 0, glow: false, specimen: false, invert: false }],
	['A-02 Braille curtain', { source: 'curtain', style: 'braille', dither: 'atkinson', palette: 'ink', motion: 'still', cell: 10, contrast: 1.3, wind: 1.2, fluted: 0, glow: false, specimen: false, invert: false }],
	['A-03 Cobalt print', { source: 'curtain', style: 'pixels', dither: 'atkinson', palette: 'cobalt', motion: 'still', cell: 3, contrast: 1.1, wind: 1, fluted: 0, glow: false, specimen: false, invert: false }],
	['A-04 LED blinds', { source: 'blinds', style: 'led', dither: 'bayer4', palette: 'amber', motion: 'shimmer', cell: 7, contrast: 1.2, wind: 0.8, fluted: 0, glow: true, specimen: false, invert: false }],
	['A-05 Neon curtain', { source: 'curtain', style: 'neon', dither: 'none', palette: 'neon', motion: 'wave', cell: 12, contrast: 1.7, wind: 1.2, fluted: 0, glow: true, specimen: false, invert: false }],
	['A-06 Stippled light', { source: 'window', style: 'stipple', dither: 'none', palette: 'linen', motion: 'still', cell: 8, contrast: 1.25, wind: 1, fluted: 0, glow: false, specimen: false, invert: false }],
	['A-07 Window through fluted glass', { source: 'window', style: 'dots', dither: 'bayer4', palette: 'ink', motion: 'still', cell: 7, contrast: 1.2, wind: 1, fluted: 16, glow: false, specimen: false, invert: false }],
	['A-08 Glossary rain', { source: 'curtain', style: 'words', dither: 'none', palette: 'spectral', motion: 'rain', cell: 13, contrast: 2, wind: 1, fluted: 0, glow: true, specimen: false, invert: false }],
	['A-09 Gothic window specimen', { source: 'photo', photo: 'barcelona/12-gothic-window', style: 'braille', dither: 'atkinson', palette: 'photo', motion: 'ripple', cell: 8, contrast: 1.2, wind: 0.6, fluted: 0, glow: false, specimen: true, invert: false }],
	['A-10 Boat at sunset, LED', { source: 'photo', photo: 'low-sun-on-the-water/06-boat-at-sunset', style: 'led', dither: 'none', palette: 'photo', motion: 'shimmer', cell: 8, contrast: 1.5, wind: 0.8, fluted: 0, glow: true, specimen: false, invert: false }],
	['A-11 Chair and curtains, fluted', { source: 'photo', photo: 'tuscany/05-chair-and-curtains', style: 'stipple', dither: 'none', palette: 'photo', motion: 'still', cell: 7, contrast: 1.2, wind: 1, fluted: 18, glow: false, specimen: false, invert: false }],
];

// ---------------------------------------------------------------- palettes
type RGB = [number, number, number];
interface Pal { bg: RGB; stops: RGB[]; light: boolean }
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const HEX = /^#[0-9a-f]{6}$/i;
const pal = (bg: string, stops: string[], light: boolean): Pal => ({ bg: hex(bg), stops: stops.map(hex), light });
const PALETTES: Record<string, Pal> = {
	inkLight: pal('#fdfaf4', ['#bdb8af', '#7a7875', '#3a3a3a', '#000000'], true),
	inkDark: pal('#000000', ['#383838', '#7d7d7d', '#c4c4c4', '#ffffff'], false),
	linen: pal('#f3eee4', ['#d8c9b0', '#ab8d68', '#74563a', '#38271a'], true),
	cobalt: pal('#fdfaf4', ['#b7c0f4', '#6b7fe9', '#2b47e6', '#18298f'], true),
	neon: pal('#020507', ['#08303a', '#0e6878', '#17bdd1', '#6ff5ff', '#e8ffff'], false),
	// dither print: the paper colour, then the ink (only the last stop is used by the pixel style)
	dInk: pal('#fdfaf4', ['#bdb8af', '#7a7875', '#3a3a3a', '#000000'], true),
	dLime: pal('#000000', ['#1f3300', '#4f7f00', '#8fd600', '#c6ff00'], false),
	dForest: pal('#0f2b14', ['#1f4a1a', '#4f8f1a', '#8fd600', '#c6ff00'], false),
	dViolet: pal('#fdfaf4', ['#ded0ff', '#b89cff', '#9566ff', '#7b3dff'], true),
	dPlum: pal('#fdfaf4', ['#d5bcd9', '#9a6aa1', '#6a2f73', '#3f1447'], true),
	dOrange: pal('#fdfaf4', ['#ffe6a8', '#ffca3a', '#ffa81f', '#ff8a1f'], true),
	dPink: pal('#fdfaf4', ['#ffe1fa', '#ffc2f5', '#ff9bf5', '#ff6ad5'], true),
	dOlive: pal('#fdfaf4', ['#c9cfa3', '#8c9650', '#5a6420', '#333b0c'], true),
	lime: pal('#030702', ['#0d3306', '#1f6b0f', '#62f53a', '#c6ff00', '#f4ffd6'], false),
	amber: pal('#070402', ['#341900', '#753700', '#c06a00', '#ffad1f', '#ffe3a3'], false),
	spectral: pal('#050508', ['#1b1f6b', '#2b47e6', '#20a4f3', '#7ae7ff', '#ff7ad9', '#fff3e0'], false),
	photo: pal('#050505', ['#383838', '#7d7d7d', '#c4c4c4', '#ffffff'], false),
};

function ramp(stops: RGB[], x: number, out: RGB) {
	const n = stops.length - 1;
	const p = Math.min(Math.max(x, 0), 1) * n;
	const i = Math.min(Math.floor(p), n - 1), f = p - i;
	const a = stops[i], b = stops[i + 1];
	out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f;
}

// ---------------------------------------------------------------- noise and dither
function hash(a: number, b: number, c = 0): number {
	let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1440662683)) | 0;
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, s: number): number {
	const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
	const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
	const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
	return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, s: number): number {
	return (vnoise(x, y, s) * 0.57 + vnoise(x * 2.03 + 17.1, y * 2.03 + 9.2, s) * 0.29 + vnoise(x * 4.01 + 31.7, y * 4.01 + 3.3, s) * 0.14);
}
function bayer(n: number): Float32Array {
	let m = [0], size = 1;
	while (size < n) {
		const s2 = size * 2, nm = new Array<number>(s2 * s2);
		for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
			const v = m[y * size + x] * 4;
			nm[y * s2 + x] = v; nm[y * s2 + x + size] = v + 2; nm[(y + size) * s2 + x] = v + 3; nm[(y + size) * s2 + x + size] = v + 1;
		}
		m = nm; size = s2;
	}
	return Float32Array.from(m, (v) => (v + 0.5) / (n * n));
}
const B4 = bayer(4), B8 = bayer(8);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const band = (x: number, c: number, w: number) => 1 - smooth(w * 0.5, w * 1.5, Math.abs(x - c));

// ---------------------------------------------------------------- glyph sets
const RAMP = ' .,:;-=+xX80S#@';
const WORDS = terms.join(' ') + ' ';
const WORD_CHARS = [...new Set(WORDS)].filter((c) => c !== ' ');
const WORD_INDEX = Array.from(WORDS, (c) => WORD_CHARS.indexOf(c));
const BRAILLE_ORDER: [number, number][] = [[0, 0], [1, 2], [0, 2], [1, 0], [0, 1], [1, 3], [0, 3], [1, 1]];

const LEVELS: Record<Style, number> = { chars: RAMP.length, braille: 9, led: 8, stipple: 2, neon: 2, dots: 9, lines: 8, pixels: 2, words: 2, image: 2 };
const narrow = (s: Style) => s === 'chars' || s === 'words' || s === 'braille';

// ---------------------------------------------------------------- the studio
export interface FrameInfo { frame: number; cols: number; rows: number; fps: number; w: number; h: number; ready: boolean }
export interface Rect { x: number; y: number; w: number; h: number }
/** Where a photo of this natural size sits on the canvas, in CSS pixels (the viewer passes its zoom and pan here). */
export type Fit = (naturalW: number, naturalH: number) => Rect | null;

export function mountStudio(canvas: HTMLCanvasElement, initial: Look, onFrame?: (f: FrameInfo) => void, fit?: Fit, overlay?: HTMLCanvasElement) {
	// overlay: a second canvas, stacked above the page, that takes the specimen marks so they sit on top of everything
	const octx = overlay ? overlay.getContext('2d')! : null;
	const ctx = canvas.getContext('2d')!;
	const mk = () => document.createElement('canvas');
	const atlas = mk(), mask = mk(), colour = mk(), glowC = mk(), glass = mk();
	const actx = atlas.getContext('2d')!, mctx = mask.getContext('2d')!, cctx = colour.getContext('2d')!, gctx = glowC.getContext('2d')!, fctx = glass.getContext('2d')!;
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

	let look: Look = { ...initial };
	let W = 0, H = 0, dpr = 1, tw = 8, th = 8, cols = 0, rows = 0, offX = 0, offY = 0;
	let den = new Float32Array(0), level = new Uint8Array(0), col = new Uint8ClampedArray(0), img: ImageData | null = null;
	let atlasKey = '', t = 0, last = 0, frame = 0, fpsAvg = 24, hold = false, raf = 0, visible = true;
	let pointer: { u: number; v: number } | null = null, pTarget: { u: number; v: number } | null = null;
	let specimen: { u: number; v: number }[] = [];
	let out = new Uint8Array(0), F: Rect | null = null, fitKey = '', dirty = true;   // cells outside the photo; the photo's place on the canvas
	let stipple: { x: Float32Array; y: Float32Array; thr: Float32Array; gx: Int32Array; gy: Int32Array } | null = null;
	const photo = { key: '', img: null as HTMLImageElement | null, w: 0, h: 0, L: new Float32Array(0), rgb: new Uint8ClampedArray(0) };
	const tmp: RGB = [0, 0, 0];

	function palette(): Pal {
		if (HEX.test(look.ink || '') && HEX.test(look.paper || '')) {
			const i = hex(look.ink!), b = hex(look.paper!), lum = (c: RGB) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
			return { bg: b, stops: [i], light: lum(b) >= lum(i) };
		}
		if (look.palette === 'ink') return document.documentElement.dataset.theme === 'dark' ? PALETTES.inkDark : PALETTES.inkLight;
		if (look.palette === 'photo') return look.source === 'photo' ? PALETTES.photo : PALETTES.spectral;
		return PALETTES[look.palette];
	}

	// ---- layout
	function layout() {
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		W = Math.max(1, Math.round(canvas.clientWidth * dpr));
		H = Math.max(1, Math.round(canvas.clientHeight * dpr));
		canvas.width = W; canvas.height = H;
		if (overlay) { overlay.width = W; overlay.height = H; }
		mask.width = W; mask.height = H; glass.width = W; glass.height = H;
		th = Math.max(2, Math.round(look.cell * dpr));
		tw = narrow(look.style) ? Math.max(2, Math.round(look.cell * 0.6 * dpr)) : th;
		cols = Math.max(1, Math.floor(W / tw)); rows = Math.max(1, Math.floor(H / th));
		offX = Math.floor((W - cols * tw) / 2); offY = Math.floor((H - rows * th) / 2);
		den = new Float32Array(cols * rows); level = new Uint8Array(cols * rows); out = new Uint8Array(cols * rows);
		colour.width = cols; colour.height = rows; img = cctx.createImageData(cols, rows); col = img.data;
		glowC.width = Math.max(1, Math.round(W / 6)); glowC.height = Math.max(1, Math.round(H / 6));
		atlasKey = '';
		stipple = null;
		dirty = true;
		photoGrid();
		pickSpecimen();
	}

	// ---- glyph atlas: white marks on transparent, one row, one column per tile
	function buildAtlas() {
		const key = [look.style, tw, th, getComputedStyle(document.documentElement).getPropertyValue('--ui')].join('|');
		if (key === atlasKey) return;
		atlasKey = key;
		const n = look.style === 'words' ? WORD_CHARS.length : LEVELS[look.style];
		atlas.width = tw * n; atlas.height = th;
		actx.clearRect(0, 0, atlas.width, atlas.height);
		actx.fillStyle = '#fff'; actx.strokeStyle = '#fff';
		const family = getComputedStyle(document.documentElement).getPropertyValue('--ui').trim() || 'monospace';
		actx.textAlign = 'center'; actx.textBaseline = 'middle';
		actx.font = `400 ${Math.round(th * 0.9)}px ${family}`;
		for (let j = 0; j < n; j++) {
			const x0 = j * tw, cx = x0 + tw / 2, cy = th / 2, k = j / Math.max(1, n - 1);
			switch (look.style) {
				case 'chars': actx.fillText(RAMP[j], cx, cy + th * 0.04); break;
				case 'words': actx.fillText(WORD_CHARS[j], cx, cy + th * 0.04); break;
				case 'braille': {
					const r = Math.max(0.6, Math.min(tw / 2, th / 4) * 0.3);
					for (let d = 0; d < j; d++) {
						const [bx, by] = BRAILLE_ORDER[d];
						actx.beginPath(); actx.arc(x0 + tw * (0.3 + bx * 0.4), th * (0.14 + by * 0.24), r, 0, Math.PI * 2); actx.fill();
					}
					break;
				}
				case 'led': {
					const r = tw * 0.38;
					actx.globalAlpha = 0.09; actx.beginPath(); actx.arc(cx, cy, r, 0, Math.PI * 2); actx.fill();
					if (j > 0) {
						const g = actx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 0, cx, cy, r);
						g.addColorStop(0, `rgba(255,255,255,${0.35 + 0.65 * k})`);
						g.addColorStop(0.7, `rgba(255,255,255,${0.25 + 0.6 * k})`);
						g.addColorStop(1, `rgba(255,255,255,${0.05 * k})`);
						actx.globalAlpha = 1; actx.fillStyle = g; actx.beginPath(); actx.arc(cx, cy, r, 0, Math.PI * 2); actx.fill();
						actx.fillStyle = '#fff';
					}
					actx.globalAlpha = 1;
					break;
				}
				case 'dots': if (j) { actx.beginPath(); actx.arc(cx, cy, Math.sqrt(k) * tw * 0.56, 0, Math.PI * 2); actx.fill(); } break;
				case 'lines': if (j) { const w = Math.max(1, k * tw * 0.86); actx.fillRect(cx - w / 2, 0, w, th); } break;
				default: if (j) actx.fillRect(x0, 0, tw, th);
			}
		}
	}

	// ---- photo source: brightness and colour at twice the grid resolution
	function photoGrid() {
		if (look.source !== 'photo') return;
		const key = look.photo;
		if (photo.key !== key) {
			photo.key = key; photo.img = null; photo.w = 0; dirty = true;
			const im = new Image();
			im.decoding = 'async';
			im.onload = () => { if (photo.key === key) { photo.img = im; photoGrid(); } };
			im.src = key.startsWith('/') ? key : `/photos/${key}-tile.webp`;
			return;
		}
		const im = photo.img;
		if (!im || !cols) return;
		// in the viewer the grid keeps the photo's own shape (zoom and pan pick the part on screen); in the studio it covers the canvas
		const own = fit ? Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)) : 0;
		const pw = fit ? Math.max(1, Math.round(im.naturalWidth * own)) : Math.min(cols * 2, 900);
		const ph = fit ? Math.max(1, Math.round(im.naturalHeight * own)) : Math.min(rows * 2, 700);
		if (fit && photo.w === pw && photo.h === ph) return;
		const c = mk(); c.width = pw; c.height = ph;
		const x = c.getContext('2d', { willReadFrequently: true })!;
		const s = Math.max(pw / im.naturalWidth, ph / im.naturalHeight);
		const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
		x.drawImage(im, (pw - dw) / 2, (ph - dh) / 2, dw, dh);
		const d = x.getImageData(0, 0, pw, ph).data;
		photo.w = pw; photo.h = ph; photo.L = new Float32Array(pw * ph); photo.rgb = new Uint8ClampedArray(pw * ph * 3);
		for (let i = 0; i < pw * ph; i++) {
			const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
			photo.L[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
			photo.rgb[i * 3] = r; photo.rgb[i * 3 + 1] = g; photo.rgb[i * 3 + 2] = b;
		}
		dirty = true;
		pickSpecimen();
	}

	// ---- sources: brightness 0..1 at (u, v); photo also leaves its colour in tmp
	const aspect = () => (W && H ? W / H : 1.6);
	function curtain(u: number, v: number): number {
		const w = look.wind, s = look.seed;
		// behind the sheer: a bright window with a faint cross of glazing bars, a paler wall around it
		const inWin = smooth(0.04, 0.09, u) * (1 - smooth(0.91, 0.96, u)) * smooth(0.05, 0.1, v);
		const sky = 0.93 + 0.05 * (1 - v) - 0.1 * fbm(u * 3 + t * 0.02, v * 2.2, s);
		let bg = 0.66 + inWin * (sky - 0.66);
		bg -= 0.3 * Math.max(band(u, 0.5, 0.014), band(v, 0.4, 0.014)) * inWin;
		if (v < 0.045) return v > 0.02 && v < 0.034 ? 0.05 : 0.7;                       // the rod
		const g = (v - 0.045) / 0.955;                                                     // 0 at the rod, 1 at the hem
		const gust = 0.5 + 0.5 * Math.sin(t * 0.31 + s) * Math.sin(t * 0.13 + 1.7);
		const sway = w * g * (0.022 * Math.sin(t * 0.8 + v * 2.1) + 0.012 * Math.sin(t * 1.9 + v * 5.3 + u * 2) + 0.03 * gust);
		const uu = u - sway;
		const gap = 0.004 + look.part * (0.75 + 0.25 * g) + w * 0.05 * gust * g * g;
		const hem = 0.975 + 0.012 * Math.sin(uu * 11 + t * 1.2) * w;
		if (v > hem) return 0.62;
		if (Math.abs(uu - 0.5) < gap) return bg;
		const side = uu < 0.5 ? uu : 1 - uu;                                               // 0 at the outer edge, 0.5 at the opening
		const k = 17 - 5 * g;                                                               // folds gather at the rod and open toward the hem
		const travel = w * (1.1 * Math.sin(t * 0.7 - v * 3.2) + 0.5 * Math.sin(t * 1.6 - v * 7 + side * 9)) * g;   // waves run down the cloth
		const warp = 0.03 * (fbm(side * 5, v * 1.6, s + 3) - 0.5);
		const ph = (side + warp) * k * Math.PI * 2 + travel;
		const shade = 0.5 + 0.5 * Math.cos(ph);                                             // the face of each fold turned to the light
		const valley = Math.pow(Math.max(0, -Math.sin(ph)), 5);                             // the crease at the back of a fold
		let lum = bg * (0.5 + 0.42 * shade) - 0.24 * valley + 0.05;
		const edge = Math.abs(uu - 0.5) - gap;
		if (edge < 0.012) lum -= 0.18 * (1 - edge / 0.012);                                 // the hemmed leading edges
		if (v > hem - 0.02) lum -= 0.12;                                                    // the hem
		return lum;
	}

	function blinds(u: number, v: number): number {
		const w = look.wind, s = look.seed;
		const inWin = smooth(0.08, 0.1, u) * (1 - smooth(0.9, 0.92, u)) * smooth(0.04, 0.06, v) * (1 - smooth(0.95, 0.97, v));
		const uu = u - w * 0.012 * Math.sin(t * 0.9 + v * 2) * v;
		const tree = smooth(0.52, 0.66, fbm(uu * 4 + 2, v * 3 - t * 0.03 * w, s));
		const light = 0.95 - 0.25 * v - 0.45 * tree;
		const n = 15, p = v * n, k = Math.floor(p), f = p - k;
		let tilt = 0.45 + 0.35 * Math.sin(t * 0.22 + s);
		tilt = clamp01(tilt + w * 0.08 * Math.sin(t * 1.7 + k * 1.3));
		const cover = 1 - 0.78 * tilt;
		let lum: number;
		if (f < cover) {
			const ss = f / cover;
			lum = 0.1 + 0.34 * (1 - ss) * (0.4 + 0.6 * tilt) + 0.08 * light;
			if (ss < 0.12) lum += 0.3 * (0.5 + 0.5 * tilt);
			if (ss > 0.9) lum *= 0.6;
		} else lum = light;
		if (band(uu, 0.27, 0.004) > 0.5 || band(uu, 0.73, 0.004) > 0.5) lum *= 0.55;   // ladder cords
		return 0.1 + inWin * (lum - 0.1);
	}

	function windowLight(u: number, v: number): number {
		const w = look.wind, s = look.seed;
		const x = (u - 0.18 - v * 0.22) / 0.5, y = (v - 0.12) / 0.8;                  // the sun patch, skewed by the low angle
		const soft = 0.035;
		const patch = smooth(-soft, soft, x) * smooth(-soft, soft, 1 - x) * smooth(-soft, soft, y) * smooth(-soft, soft, 1 - y);
		const mull = Math.max(band(x, 0.5, 0.05), band(y, 0.38, 0.04));
		const wx = u * 7 + 0.45 * Math.sin(t * 0.6) * w + 0.9 * fbm(u * 2.5 + t * 0.05 * w, v * 2.5, s + 7);
		const wy = v * 7 + 0.3 * Math.cos(t * 0.45) * w;
		const leaves = smooth(0.44, 0.54, fbm(wx, wy, s));
		const wall = 0.1 + 0.06 * (1 - v) + 0.04 * fbm(u * 9, v * 9, s + 11);
		return wall + patch * (1 - 0.85 * mull) * (0.85 - 0.62 * leaves);
	}

	function photoAt(u: number, v: number): number {
		if (!photo.w) { tmp[0] = tmp[1] = tmp[2] = 0; return 0; }
		const w = look.wind;
		u += w * (0.005 * Math.sin(v * 31 + t * 1.7) + 0.003 * Math.sin(v * 9 - t * 0.9));
		v += w * 0.0025 * Math.sin(u * 21 + t * 1.3);
		const x = Math.min(photo.w - 1, Math.max(0, Math.floor(u * photo.w)));
		const y = Math.min(photo.h - 1, Math.max(0, Math.floor(v * photo.h)));
		const i = y * photo.w + x;
		tmp[0] = photo.rgb[i * 3]; tmp[1] = photo.rgb[i * 3 + 1]; tmp[2] = photo.rgb[i * 3 + 2];
		return photo.L[i];
	}

	// brightness at (u, v) of the source itself: the photo's own coordinates when it is a photo
	function sourceAt(u: number, v: number): number {
		switch (look.source) {
			case 'curtain': return curtain(u, v);
			case 'blinds': return blinds(u, v);
			case 'window': return windowLight(u, v);
			default: return photoAt(u, v);
		}
	}
	// brightness at (u, v) of the canvas; NaN where the canvas shows no photo (the viewer's margins)
	function sample(u: number, v: number): number {
		if (!F) return sourceAt(u, v);
		const pu = (u * W / dpr - F.x) / F.w, pv = (v * H / dpr - F.y) / F.h;
		return pu < 0 || pu >= 1 || pv < 0 || pv >= 1 ? NaN : photoAt(pu, pv);
	}

	// ---- specimen marks: a few sample points where the picture has the most going on
	function pickSpecimen() {
		specimen = [];
		if (!cols || !rows) return;
		if (look.source === 'photo' && !photo.w) return;
		const asp = fit && photo.w ? photo.w / photo.h : aspect();
		if (look.points) {
			specimen = look.points.split(';').map((p) => p.split(',').map(Number)).filter((p) => p.length === 2 && p.every((n) => n >= 0 && n <= 1)).map(([u, v]) => ({ u, v }));
			return;   // given points keep their order: the line joins them as they were set
		}
		const cand: { u: number; v: number; s: number }[] = [];
		if (look.source === 'photo') {
			// On a photo the marks go to what stands out: patches whose colour differs most from the picture as a whole
			// and are most vivid, then detail, with a mild pull toward the middle. A guess at the subject, not recognition.
			const pw = photo.w, ph = photo.h, n = pw * ph;
			let mr = 0, mg = 0, mb = 0;
			for (let i = 0; i < n; i += 7) { mr += photo.rgb[i * 3]; mg += photo.rgb[i * 3 + 1]; mb += photo.rgb[i * 3 + 2]; }
			const cnt = Math.ceil(n / 7); mr /= cnt; mg /= cnt; mb /= cnt;
			const win = Math.max(4, Math.round(Math.min(pw, ph) * 0.05)), step = Math.max(1, Math.floor(win / 5));
			const gx = 22, gy = Math.max(8, Math.round(22 / asp));
			for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
				const u = 0.08 + 0.84 * (i + 0.5) / gx, v = 0.1 + 0.8 * (j + 0.5) / gy;
				const cx = Math.floor(u * pw), cy = Math.floor(v * ph);
				let sr = 0, sg = 0, sb = 0, sl = 0, sl2 = 0, k = 0;
				for (let y = Math.max(0, cy - win); y <= Math.min(ph - 1, cy + win); y += step) for (let x = Math.max(0, cx - win); x <= Math.min(pw - 1, cx + win); x += step) {
					const q = y * pw + x, L = photo.L[q];
					sr += photo.rgb[q * 3]; sg += photo.rgb[q * 3 + 1]; sb += photo.rgb[q * 3 + 2]; sl += L; sl2 += L * L; k++;
				}
				const colour = Math.hypot(sr / k - mr, sg / k - mg, sb / k - mb) / 255;
				const detail = Math.sqrt(Math.max(0, sl2 / k - (sl / k) ** 2));
				const centre = Math.exp(-(((u - 0.5) * 1.6) ** 2 + ((v - 0.5) * 1.6) ** 2));
				const ar = sr / k, ag = sg / k, ab = sb / k, vivid = (Math.max(ar, ag, ab) - Math.min(ar, ag, ab)) / 255;
				cand.push({ u, v, s: (colour * 2 + vivid * 1.4 + detail * 0.6) * (0.65 + 0.35 * centre) });
			}
		} else for (let i = 0; i < 60; i++) {
			const u = 0.1 + 0.8 * hash(i, 1, look.seed), v = 0.12 + 0.76 * hash(i, 2, look.seed);
			const a = sourceAt(u, v), b = sourceAt(u + 0.02, v), c = sourceAt(u, v + 0.03);
			cand.push({ u, v, s: Math.abs(a - b) + Math.abs(a - c) + a * 0.15 });
		}
		cand.sort((a, b) => b.s - a.s);
		for (const p of cand) {
			if (specimen.length >= 5) break;
			if (specimen.every((q) => Math.hypot((q.u - p.u) * asp, q.v - p.v) > 0.22)) specimen.push(p);
		}
		specimen.sort((a, b) => a.u - b.u);
	}

	// ---- one frame
	function render() {
		const P = palette(), S = look.style, N = LEVELS[S];
		const usePhotoColour = look.palette === 'photo' && look.source === 'photo';
		const slot = Math.floor(t * 10);
		buildAtlas();
		if (pTarget && octx) pointer = { ...pTarget };                                // on the overlay the mark sits exactly on the cursor
		else if (pTarget) pointer = pointer ? { u: pointer.u + (pTarget.u - pointer.u) * 0.2, v: pointer.v + (pTarget.v - pointer.v) * 0.2 } : { ...pTarget };
		else pointer = null;

		// sample, tone, motion, colour
		const strong = P.stops[P.stops.length - 1];
		for (let r = 0; r < rows; r++) {
			const v = (r + 0.5) / rows;
			let du = 0, boostRow = 0;
			if (look.motion === 'scan') {
				const y = ((t * 0.16) % 1.3) - 0.15, dist = Math.abs(v - y);
				if (dist < 0.05) { boostRow = 0.35 * (1 - dist / 0.05); du = 0.012 * Math.sin(r * 13.7 + t * 40); }
			}
			for (let c = 0; c < cols; c++) {
				const i = r * cols + c, u = (c + 0.5) / cols;
				const L = sample(u + du, v);
				if (L !== L) { out[i] = 1; den[i] = 0; col[i * 4 + 3] = 0; continue; }   // no photo under this cell
				out[i] = 0;
				let d = P.light ? 1 - L : L;
				d = (d - 0.5) * look.contrast + 0.5;
				if (look.invert) d = 1 - d;
				let shift = 0;
				switch (look.motion) {
					case 'rain': {
						const sp = 5 + hash(c, 7, look.seed) * 11, len = 7 + hash(c, 8, look.seed) * 9;
						const head = (t * sp + hash(c, 9, look.seed) * rows * 2) % (rows * 1.7);
						const k = head - r;
						if (k >= 0 && k < len) d += 0.5 * (1 - k / len) * (0.4 + 0.6 * hash(c, 10, look.seed));
						break;
					}
					case 'ripple': {
						const pu = pointer ? pointer.u : 0.5, pv = pointer ? pointer.v : 0.5;
						const dist = Math.hypot((u - pu) * aspect(), v - pv);
						const wv = Math.sin(dist * 30 - t * 4) * Math.exp(-dist * 2.4);
						shift = 0.22 * wv; d += 0.08 * wv;
						break;
					}
					case 'wave': shift = 0.26 * Math.sin(u * 7 + v * 3 - t * 1.6); break;
				}
				d = clamp01(d + boostRow);
				den[i] = d;
				if (usePhotoColour) {
					const lift = 1.05 + 0.3 * (1 - d);
					col[i * 4] = tmp[0] * lift; col[i * 4 + 1] = tmp[1] * lift; col[i * 4 + 2] = tmp[2] * lift;
				} else if (S === 'pixels') {
					col[i * 4] = strong[0]; col[i * 4 + 1] = strong[1]; col[i * 4 + 2] = strong[2];
				} else {
					ramp(P.stops, d + shift, tmp);
					col[i * 4] = tmp[0]; col[i * 4 + 1] = tmp[1]; col[i * 4 + 2] = tmp[2];
				}
				col[i * 4 + 3] = 255;
			}
		}

		// background: the whole canvas in the studio, only the photo's own rectangle in the viewer
		const bg = `rgb(${P.bg[0]},${P.bg[1]},${P.bg[2]})`;
		ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
		ctx.fillStyle = bg;
		if (F) { ctx.clearRect(0, 0, W, H); ctx.fillRect(F.x * dpr, F.y * dpr, F.w * dpr, F.h * dpr); }
		else ctx.fillRect(0, 0, W, H);

		if (S === 'image') {
			// the photo itself, sharp at any zoom, for the glass and the specimen marks to sit on
			const im = photo.img;
			if (im && F) ctx.drawImage(im, F.x * dpr, F.y * dpr, F.w * dpr, F.h * dpr);
			else if (im) {
				const k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
				ctx.drawImage(im, (W - im.naturalWidth * k) / 2, (H - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
			}
			finish(P);
			return;
		}

		// quantise into the style's levels, dithering between them
		const M = N - 1;
		if (look.dither === 'atkinson') {
			const err = new Float32Array(cols * rows);
			for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
				const i = r * cols + c;
				if (out[i]) { level[i] = 0; continue; }
				const want = den[i] * M + err[i];
				const q = Math.max(0, Math.min(M, Math.round(want)));
				level[i] = q;
				const e = (want - q) / 8;
				if (c + 1 < cols) err[i + 1] += e;
				if (c + 2 < cols) err[i + 2] += e;
				if (r + 1 < rows) { if (c > 0) err[i + cols - 1] += e; err[i + cols] += e; if (c + 1 < cols) err[i + cols + 1] += e; }
				if (r + 2 < rows) err[i + 2 * cols] += e;
			}
		} else {
			for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
				const i = r * cols + c;
				const th_ = look.dither === 'bayer4' ? B4[(r & 3) * 4 + (c & 3)]
					: look.dither === 'bayer8' ? B8[(r & 7) * 8 + (c & 7)]
					: look.dither === 'noise' ? hash(c, r, slot)
					: 0.5;
				const dq = S === 'words' ? den[i] * den[i] : den[i];                          // letters only where the light is strong
				level[i] = Math.max(0, Math.min(M, Math.floor(dq * M + th_)));
			}
		}
		if (look.motion === 'shimmer') {
			for (let i = 0; i < level.length; i++) {
				const h = hash(i, slot, look.seed);
				if (h < 0.05 && level[i] > 0) level[i] = Math.max(1, Math.min(M, level[i] + (h < 0.025 ? -1 : 1)));
			}
		}

		// draw
		if (S === 'pixels' && !usePhotoColour) {
			// Two-tone print: the inked cells go straight onto the canvas as one path, each row's neighbours joined into a
			// single bar. No helper canvas in between: iPhone browsers showed that canvas as it was before the paper
			// colour went in, so the whole tile came out as solid ink.
			ctx.fillStyle = `rgb(${strong[0]},${strong[1]},${strong[2]})`;
			ctx.beginPath();
			for (let r = 0; r < rows; r++) {
				for (let c = 0; c < cols; c++) {
					if (!level[r * cols + c]) continue;
					const c0 = c;
					while (c + 1 < cols && level[r * cols + c + 1]) c++;
					ctx.rect(offX + c0 * tw, offY + r * th, (c - c0 + 1) * tw, th);
				}
			}
			ctx.fill();
		} else if (S === 'pixels') {
			for (let i = 0; i < level.length; i++) if (!level[i]) { col[i * 4] = P.bg[0]; col[i * 4 + 1] = P.bg[1]; col[i * 4 + 2] = P.bg[2]; }
			cctx.putImageData(img!, 0, 0);
			ctx.imageSmoothingEnabled = false;
			ctx.drawImage(colour, offX, offY, cols * tw, rows * th);
		} else if (S === 'neon') {
			cctx.putImageData(img!, 0, 0);
			drawNeon(P);
		} else {
			cctx.putImageData(img!, 0, 0);
			mctx.globalCompositeOperation = 'source-over';
			mctx.clearRect(0, 0, W, H);
			if (S === 'stipple') drawStipple(slot);
			else {
				const wordShift = look.motion === 'rain' ? Math.floor(t * 3) : 0;
				for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
					const i = r * cols + c, q = level[i];
					let tile = q;
					if (S === 'words') {
						if (!q) continue;
						let k = (i + wordShift * (1 + (c % 3))) % WORD_INDEX.length;
						if (WORD_INDEX[k] < 0) k = (k + 1) % WORD_INDEX.length;
						tile = WORD_INDEX[k];
						if (look.motion === 'shimmer' && hash(i, slot, 3) < 0.04) tile = Math.floor(hash(i, slot, 5) * WORD_CHARS.length);
						if (tile < 0) continue;
					} else if ((!q && S !== 'led') || out[i]) continue;
					mctx.drawImage(atlas, tile * tw, 0, tw, th, offX + c * tw, offY + r * th, tw, th);
				}
			}
			mctx.globalCompositeOperation = 'source-in';
			mctx.imageSmoothingEnabled = S === 'stipple';
			mctx.drawImage(colour, 0, 0, cols, rows, offX, offY, cols * tw, rows * th);
			mctx.globalCompositeOperation = 'source-over';
			ctx.drawImage(mask, 0, 0);
		}

		finish(P);
	}

	function finish(P: Pal) {
		if (look.glow && !P.light) glow();
		if (look.fluted > 0) fluted(P);
		if (octx) octx.clearRect(0, 0, W, H);
		if (look.specimen) drawSpecimen(P);
	}

	function drawStipple(slot: number) {
		if (!stipple) {
			const sp = Math.max(2 * dpr, Math.round(look.cell * 0.45 * dpr));
			const nx = Math.ceil(W / sp), ny = Math.ceil(H / sp), n = nx * ny;
			const s = { x: new Float32Array(n), y: new Float32Array(n), thr: new Float32Array(n), gx: new Int32Array(n), gy: new Int32Array(n) };
			for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
				const k = j * nx + i;
				s.gx[k] = i; s.gy[k] = j;
				s.x[k] = (i + hash(i, j, 1)) * sp; s.y[k] = (j + hash(i, j, 2)) * sp;
				s.thr[k] = hash(i, j, look.seed);
			}
			stipple = s;
		}
		const s = stipple, dot = Math.max(1, Math.round(1.25 * dpr));
		mctx.fillStyle = '#fff';
		mctx.beginPath();
		const shimmer = look.motion === 'shimmer';
		for (let k = 0; k < s.x.length; k++) {
			const fx = (s.x[k] - offX) / tw - 0.5, fy = (s.y[k] - offY) / th - 0.5;
			const c0 = Math.max(0, Math.min(cols - 1, Math.floor(fx))), r0 = Math.max(0, Math.min(rows - 1, Math.floor(fy)));
			const c1 = Math.min(cols - 1, c0 + 1), r1 = Math.min(rows - 1, r0 + 1), ax = clamp01(fx - c0), ay = clamp01(fy - r0);
			const d = (den[r0 * cols + c0] * (1 - ax) + den[r0 * cols + c1] * ax) * (1 - ay) + (den[r1 * cols + c0] * (1 - ax) + den[r1 * cols + c1] * ax) * ay;
			let thr = s.thr[k];
			if (shimmer && hash(k, slot, 9) < 0.08) thr = hash(k, slot, 11);
			if (d * d * 1.1 > thr) mctx.rect(s.x[k], s.y[k], dot, dot);
		}
		mctx.fill();
	}

	function drawNeon(P: Pal) {
		const stops = look.palette === 'photo' ? PALETTES.neon.stops : P.stops;
		const B = 6, paths = Array.from({ length: B }, () => new Path2D());
		const nx = cols + 1, ny = rows + 1, X = new Float32Array(nx * ny), Y = new Float32Array(nx * ny), D = new Float32Array(nx * ny);
		for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
			const a = den[Math.min(rows - 1, r) * cols + Math.min(cols - 1, c)], b = den[Math.min(rows - 1, Math.max(0, r - 1)) * cols + Math.min(cols - 1, Math.max(0, c - 1))];
			const d = (a + b) / 2, k = r * nx + c;
			D[k] = d; X[k] = offX + c * tw + (d - 0.5) * tw * 0.25; Y[k] = offY + r * th - d * th * 1.3;
		}
		for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
			const k = r * nx + c;
			if (c + 1 < nx) { const d = (D[k] + D[k + 1]) / 2; if (d > 0.05) { const p = paths[Math.min(B - 1, Math.floor(d * B))]; p.moveTo(X[k], Y[k]); p.lineTo(X[k + 1], Y[k + 1]); } }
			if (r + 1 < ny) { const d = (D[k] + D[k + nx]) / 2; if (d > 0.05) { const p = paths[Math.min(B - 1, Math.floor(d * B))]; p.moveTo(X[k], Y[k]); p.lineTo(X[k + nx], Y[k + nx]); } }
		}
		ctx.lineCap = 'round';
		for (let b = 0; b < B; b++) {
			ramp(stops, (b + 0.5) / B, tmp);
			ctx.strokeStyle = `rgba(${tmp[0] | 0},${tmp[1] | 0},${tmp[2] | 0},${0.3 + 0.7 * (b + 0.5) / B})`;
			ctx.lineWidth = dpr * (0.7 + 0.8 * b / B);
			ctx.stroke(paths[b]);
		}
	}

	function glow() {
		gctx.clearRect(0, 0, glowC.width, glowC.height);
		gctx.filter = 'blur(2px)';
		gctx.drawImage(canvas, 0, 0, glowC.width, glowC.height);
		gctx.filter = 'none';
		ctx.globalCompositeOperation = 'lighter';
		ctx.globalAlpha = 0.75;
		ctx.imageSmoothingEnabled = true;
		ctx.drawImage(glowC, 0, 0, W, H);
		ctx.globalAlpha = 1;
		ctx.globalCompositeOperation = 'source-over';
	}

	// fluted glass: every reed squeezes a wider slice of what is behind it, a little out of step with its neighbours
	function fluted(P: Pal) {
		const R = Math.max(3, Math.round(look.fluted * dpr)), m = 2.1;
		fctx.clearRect(0, 0, W, H);
		fctx.drawImage(canvas, 0, 0);
		ctx.imageSmoothingEnabled = true;
		// in the viewer the glass covers the photo only, and each reed takes its slice from inside the photo
		const x0 = F ? Math.max(0, F.x * dpr) : 0, x1 = F ? Math.min(W, (F.x + F.w) * dpr) : W;
		const y0 = F ? Math.max(0, F.y * dpr) : 0, y1 = F ? Math.min(H, (F.y + F.h) * dpr) : H;
		if (x1 - x0 < 2 || y1 - y0 < 2) return;
		ctx.save();
		ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
		if (F) ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
		for (let x = 0, k = 0; x < W; x += R, k++) {
			if (x + R < x0 || x > x1) continue;
			const cx = x + R / 2 + Math.sin(k * 1.7 + look.seed) * R * 0.35;
			const sw = Math.min(R * m, x1 - x0), sx = Math.max(x0, Math.min(x1 - sw, cx - sw / 2));
			ctx.drawImage(glass, sx, y0, sw, y1 - y0, x, y0, R, y1 - y0);
		}
		const tile = mk(); tile.width = R; tile.height = 1;
		const t2 = tile.getContext('2d')!, g = t2.createLinearGradient(0, 0, R, 0);
		const dark = P.light ? 'rgba(60,45,30,' : 'rgba(0,0,0,', lite = 'rgba(255,255,255,';
		g.addColorStop(0, dark + '0.28)'); g.addColorStop(0.18, dark + '0.06)'); g.addColorStop(0.55, lite + '0)');
		g.addColorStop(0.8, lite + (P.light ? '0.35)' : '0.14)')); g.addColorStop(0.92, lite + '0.04)'); g.addColorStop(1, dark + '0.18)');
		t2.fillStyle = g; t2.fillRect(0, 0, R, 1);
		ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
		ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
		ctx.restore();
	}

	function drawSpecimen(P: Pal) {
		const g = octx ?? ctx;
		if (octx ? !pointer : !specimen.length && !pointer) return;
		// over the plain photo the marks are white with a soft dark edge, so they read on light and dark parts alike
		const onPhoto = look.style === 'image';
		const ink = /^#[0-9a-f]{6}$/i.test(look.mark) ? hex(look.mark) : onPhoto ? [255, 255, 255] : P.light ? P.stops[P.stops.length - 1] : [176, 255, 214];
		const stroke = `rgba(${ink[0]},${ink[1]},${ink[2]},${onPhoto ? 0.95 : 0.85})`;
		const box = Math.round((F ? Math.min(F.w, F.h) * dpr : Math.min(W, H)) * 0.095);
		const family = getComputedStyle(document.documentElement).getPropertyValue('--ui').trim() || 'monospace';
		g.save();
		if (onPhoto) { g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 3 * dpr; }
		// with a custom mark colour the lines take it, but the labels stay in plain ink: text is never set in the accent
		const custom = /^#[0-9a-f]{6}$/i.test(look.mark);
		g.strokeStyle = stroke; g.fillStyle = custom ? (document.documentElement.dataset.theme === 'dark' ? '#ffffff' : '#000000') : stroke; g.lineWidth = Math.max(1, (onPhoto ? 1.25 : 1) * dpr);
		g.font = `400 ${Math.round(9.5 * dpr)}px ${family}`; g.textBaseline = 'bottom';
		// on the overlay (the home page) only the cursor carries a mark; the fixed sample points are left out
		const pts = (octx ? [] : specimen).map((p, k) => {
			const drift = look.motion === 'still' ? 0 : Math.sin(t * 0.4 + k * 2.3) * 3 * dpr;
			const x = (F ? (F.x + p.u * F.w) * dpr : p.u * W) + drift, y = F ? (F.y + p.v * F.h) * dpr : p.v * H;
			const c = Math.max(0, Math.min(cols - 1, Math.floor((x - offX) / tw))), r = Math.max(0, Math.min(rows - 1, Math.floor((y - offY) / th)));
			return { x, y, d: den[r * cols + c] };
		});
		g.setLineDash([3 * dpr, 4 * dpr]);
		g.beginPath();
		pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
		g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1;
		g.setLineDash([]);
		for (const p of pts) {
			const x = p.x - box / 2, y = p.y - box / 2, rr = 6 * dpr;
			g.beginPath();
			g.roundRect ? g.roundRect(x, y, box, box, rr) : g.rect(x, y, box, box);
			g.stroke();
			g.fillText(`x: ${Math.round(p.x / dpr)}, y: ${Math.round(p.y / dpr)}`, x + 2 * dpr, y - 3 * dpr);
			g.textAlign = 'right';
			g.fillText(`L ${p.d.toFixed(2)}`, x + box - 2 * dpr, y + box + 12 * dpr);
			g.textAlign = 'left';
		}
		if (pointer) {
			// the cursor is a specimen mark too: a box with a cross, its position and the light under it
			const x = pointer.u * W, y = pointer.v * H, h = box * 0.6, arm = 5 * dpr;
			const c = Math.max(0, Math.min(cols - 1, Math.floor((x - offX) / tw))), r = Math.max(0, Math.min(rows - 1, Math.floor((y - offY) / th)));
			let near = null as null | { x: number; y: number }, best = Infinity;
			for (const p of pts) { const d2 = (p.x - x) ** 2 + (p.y - y) ** 2; if (d2 < best) { best = d2; near = p; } }
			if (near) {
				g.setLineDash([3 * dpr, 4 * dpr]); g.globalAlpha = 0.6;
				g.beginPath(); g.moveTo(x, y); g.lineTo(near.x, near.y); g.stroke();
				g.setLineDash([]); g.globalAlpha = 1;
			}
			if (HEX.test(look.cursor || '')) g.strokeStyle = look.cursor!;
			g.strokeRect(x - h / 2, y - h / 2, h, h);
			g.beginPath(); g.moveTo(x - arm, y); g.lineTo(x + arm, y); g.moveTo(x, y - arm); g.lineTo(x, y + arm); g.stroke();
			g.fillText(`x: ${Math.round(x / dpr)}, y: ${Math.round(y / dpr)}`, x - h / 2 + 2 * dpr, y - h / 2 - 3 * dpr);
			g.textAlign = 'right';
			g.fillText(`L ${den[r * cols + c].toFixed(2)}`, x + h / 2 - 2 * dpr, y + h / 2 + 12 * dpr);
			g.textAlign = 'left';
		}
		g.restore();
	}

	// ---- loop
	function tick(now: number) {
		raf = requestAnimationFrame(tick);
		if (!visible) { last = now; return; }
		if (fit) {
			// the viewer moved or zoomed the photo: follow it on this very frame
			const f = photo.img ? fit(photo.img.naturalWidth, photo.img.naturalHeight) : null;
			const key = f ? `${f.x},${f.y},${f.w},${f.h}` : '';
			if (key !== fitKey) { fitKey = key; F = f; dirty = true; last = 0; }
		}
		const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
		if (dt < 1 / 26 && last) return;                                              // about 24 frames a second
		last = now;
		if (!hold && !reduced) t += dt;
		// a still photo with no motion and no pointer is drawn once, then again only when something changes
		const live = (!hold && !reduced && (look.source !== 'photo' || look.motion !== 'still' || look.wind > 0)) || !!pTarget || !!pointer;
		// a canvas that is styled out of sight (the home page's ASCII curtain behind the cloth) is drawn once, so the cursor mark
		// has its light values, and then left alone: redrawing a full screen nobody sees cost most of every frame
		if (unseen ? !dirty : !live && !dirty) return;
		dirty = false;
		fpsAvg = fpsAvg * 0.9 + (dt ? 1 / dt : 24) * 0.1;
		// a photo that has not been read yet draws nothing, so the plain picture underneath shows instead of a block of ink
		const ready = fit ? !!photo.img && !!F && photo.w > 0 : look.source !== 'photo' || photo.w > 0;
		if (ready) render(); else ctx.clearRect(0, 0, W, H);
		frame++;
		onFrame?.({ frame, cols, rows, fps: fpsAvg, w: Math.round(W / dpr), h: Math.round(H / dpr), ready });
	}

	const ro = new ResizeObserver(() => layout());
	ro.observe(canvas);
	const io = new IntersectionObserver((e) => { visible = e[0]?.isIntersecting ?? true; });
	const unseen = getComputedStyle(canvas).visibility === 'hidden';
	io.observe(canvas);
	const mo = new MutationObserver(() => { atlasKey = ''; dirty = true; });
	mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'lang'] });
	// the pointer is followed across the window, so a canvas that sits behind the page still knows where it is
	const move = (e: PointerEvent) => {
		if (e.pointerType === 'touch' || (fit && !look.specimen)) { pTarget = null; return; }
		const b = canvas.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height;
		pTarget = b.width && u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { u, v } : null;
		markNow();
	};
	// the cursor mark is redrawn on the very next screen frame, without waiting for the picture's slower 24 fps
	let markRaf = 0;
	function markNow() {
		if (!octx || markRaf) return;
		markRaf = requestAnimationFrame(() => {
			markRaf = 0;
			pointer = pTarget ? { ...pTarget } : null;
			octx.clearRect(0, 0, W, H);
			if (look.specimen) drawSpecimen(palette());
		});
	}
	const leave = () => { pTarget = null; markNow(); };
	window.addEventListener('pointermove', move, { passive: true });
	document.documentElement.addEventListener('pointerleave', leave);
	document.fonts?.ready.then(() => { atlasKey = ''; dirty = true; });
	layout();
	raf = requestAnimationFrame(tick);

	return {
		set(next: Partial<Look>) {
			const prev = look;
			look = { ...look, ...next };
			dirty = true;
			if (look.cell !== prev.cell || narrow(look.style) !== narrow(prev.style)) layout();
			else {
				if (look.style !== prev.style) atlasKey = '';
				if (look.seed !== prev.seed || look.motion !== prev.motion) stipple = null;
				if (look.source !== prev.source || look.photo !== prev.photo) photoGrid();
				if (look.seed !== prev.seed || look.source !== prev.source || look.points !== prev.points) pickSpecimen();
			}
		},
		get look() { return { ...look }; },
		hold(on: boolean) { hold = on; },
		redraw() { dirty = true; render(); },
		// take the photo's new place and draw it now, inside the caller's frame, so a caller that moves the canvas itself stays in step
		refit() {
			if (!fit) return;
			const f = photo.img ? fit(photo.img.naturalWidth, photo.img.naturalHeight) : null;
			fitKey = f ? `${f.x},${f.y},${f.w},${f.h}` : ''; F = f; dirty = false;
			if (photo.img && F && photo.w > 0) render(); else ctx.clearRect(0, 0, W, H);
		},
		destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mo.disconnect(); window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); },
	};
}
