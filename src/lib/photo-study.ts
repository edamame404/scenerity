// Photo study: a sheet under the opened photo (src/views/Album.astro). Scroll down in the viewer, or press Study, and the
// photo comes apart into pieces: a cut around each specimen mark, each in its own size and look. The small photo on the
// side is a map: every piece has its outline there, a loupe follows the cursor over it, and a click cuts a new piece.
// A piece can be dragged to move its cut, scrolled to zoom, clicked to change its look, or opened in the big photo.
// After the journey come the pieces; each piece and the whole collage can be saved or copied as a picture.
import { mountStudio, DEFAULT_LOOK, type Fit, type Look } from './ascii-studio';
import { VIEW_MODES, type ViewId } from '../data/view-modes';
import { marksFor } from './view-fx';

type FxId = string;
interface Piece { n: number; u: number; v: number; zoom: number; fx: FxId; size: 'l' | 'm' | 't' | 'w'; el?: HTMLElement; canvas?: HTMLCanvasElement; studio?: ReturnType<typeof mountStudio> }

const SIZES: Piece['size'][] = ['l', 'm', 't', 'm', 'w', 'm'];
const ZOOMS = [2.4, 4.2, 3, 5, 2.8, 3.6];
const PLAIN: Partial<Look> = { style: 'image', dither: 'none', palette: 'ink', cell: 10, contrast: 1, glow: false, invert: false };
const uk = document.documentElement.lang === 'uk';
const vm = (id: ViewId) => VIEW_MODES.find((m) => m.id === id)!;
const CREAM = '#fdfaf4';
// every look a piece can take: the viewer's own modes, then versions of them in the brand colours and in the photo's colours
const FXS: { id: FxId; en: string; uk: string; look: Partial<Look> }[] = [
	{ id: 'original', en: 'Close-up', uk: 'Зблизька', look: PLAIN },
	...(['dither', 'halftone', 'ascii', 'led', 'braille', 'lines', 'stipple', 'neon', 'glossary', 'fluted'] as ViewId[]).map((id) => ({ id, en: vm(id).en, uk: vm(id).uk, look: vm(id).look! })),
	{ id: 'dither-pink', en: 'Dither, pink', uk: 'Дизеринг, рожевий', look: { ...vm('dither').look, ink: '#ff6ad5', paper: CREAM } },
	{ id: 'dither-orange', en: 'Dither, tangerine', uk: 'Дизеринг, мандариновий', look: { ...vm('dither').look, ink: '#ff8a1f', paper: CREAM } },
	{ id: 'dither-lime', en: 'Dither on lime', uk: 'Дизеринг на лаймі', look: { ...vm('dither').look, ink: '#141414', paper: '#c6ff00' } },
	{ id: 'dither-night', en: 'Dither, night', uk: 'Дизеринг, нічний', look: { ...vm('dither').look, ink: '#c6ff00', paper: '#101010' } },
	{ id: 'bitmap', en: 'Coarse bitmap', uk: 'Грубий бітмап', look: { ...vm('dither').look, dither: 'bayer4', cell: 7, ink: '#141414', paper: CREAM } },
	{ id: 'ascii-colour', en: 'ASCII in colour', uk: 'ASCII у кольорі', look: { ...vm('ascii').look, palette: 'photo' } },
	{ id: 'halftone-colour', en: 'Halftone in colour', uk: 'Растр у кольорі', look: { ...vm('halftone').look, palette: 'photo' } },
	{ id: 'halftone-violet', en: 'Halftone, violet', uk: 'Растр, фіолетовий', look: { ...vm('halftone').look, ink: '#7b3dff', paper: CREAM } },
	{ id: 'lines-pink', en: 'Lines, pink', uk: 'Лінії, рожеві', look: { ...vm('lines').look, ink: '#ff6ad5', paper: CREAM } },
	{ id: 'stipple-colour', en: 'Stippling in colour', uk: 'Пунктир у кольорі', look: { ...vm('stipple').look, palette: 'photo' } },
	{ id: 'braille-ink', en: 'Braille, ink', uk: 'Брайль, чорнило', look: { ...vm('braille').look, palette: 'ink' } },
];
const FX = FXS.map((f) => f.id);
// the looks the scroll journey passes through, one per stop
const TRIP_FX: FxId[] = ['dither', 'halftone-colour', 'ascii', 'dither-pink', 'lines', 'braille', 'dither-night', 'stipple'];
const TRIP_Z = [2.8, 4.2, 2.4, 4.8, 3.2, 3.8];
const hover = matchMedia('(hover: hover)').matches;
const T = uk
	? { study: 'Етюд', back: 'До фото', shuffle: 'Перемішати', loupe: 'Лупа', hint: 'Клацніть на фото, щоб вирізати новий фрагмент. Фрагмент можна тягнути, гортати над ним для масштабу і клацати, щоб змінити вигляд.', open: 'Відкрити у фото', rm: 'Прибрати', save: 'Зберегти', copy: 'Копіювати', saveAll: 'Зберегти колаж', copyAll: 'Копіювати колаж', saved: 'Збережено', copied: 'Скопійовано', go: 'Гортайте, щоб мандрувати фотографією.' + (hover ? ' Ведіть курсором, щоб зазирнути крізь ефект.' : ''), pieces: 'Фрагменти' }
	: { study: 'Study', back: 'Back to photo', shuffle: 'Shuffle', loupe: 'Loupe', hint: 'Click the photo to cut a new piece. Drag a piece to move it, scroll over it to zoom, click it to change its look.', open: 'Open in photo', rm: 'Remove', save: 'Save', copy: 'Copy', saveAll: 'Save collage', copyAll: 'Copy collage', saved: 'Saved', copied: 'Copied', go: 'Scroll to travel through the photo.' + (hover ? ' Move the cursor to look through the effect.' : ''), pieces: 'Pieces' };
const nameOf = (id: FxId) => { const f = FXS.find((x) => x.id === id); return f ? (uk ? f.uk : f.en) : id; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ss = (a: number, b: number, t: number) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

function lookOf(id: FxId, src: string, full = false): Look {
	const preset = FXS.find((f) => f.id === id)?.look ?? PLAIN;
	const cell = full ? Math.max(3, preset.cell ?? 10) : Math.max(2, (preset.cell ?? 10) * 0.7);
	return { ...DEFAULT_LOOK, ink: undefined, paper: undefined, ...preset, source: 'photo', photo: src, motion: 'still', wind: 0, specimen: false, points: '', fluted: preset.fluted ? 12 : 0, cell };
}
// a canvas as a PNG: saved as a file, or put on the clipboard (saved instead where the browser cannot copy pictures)
async function give(c: HTMLCanvasElement, name: string, how: 'save' | 'copy', btn: HTMLElement) {
	const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
	if (!blob) return;
	let done = how;
	if (how === 'copy') { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); } catch { done = 'save'; } }
	if (done === 'save') { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
	const old = btn.textContent; btn.textContent = done === 'copy' ? T.copied : T.saved; setTimeout(() => { btn.textContent = old; }, 1400);
}
// where the photo sits behind a window of cw x ch when the point (u, v) is wanted in the middle at this zoom
function geom(p: { u: number; v: number; zoom: number }, cw: number, ch: number, nw: number, nh: number) {
	const k = Math.max(cw / nw, ch / nh) * p.zoom, w = nw * k, h = nh * k;
	const x = clamp(cw / 2 - p.u * w, cw - w, 0), y = clamp(ch / 2 - p.v * h, ch - h, 0);
	return { x, y, w, h };
}

export function attachStudy() {
	const dlg = document.getElementById('lb') as HTMLDialogElement | null;
	const stage = dlg?.querySelector<HTMLElement>('.stage');
	const pic = document.getElementById('lb-pic');
	const img = document.getElementById('lb-img') as HTMLImageElement | null;
	const tools = dlg?.querySelector('.bar .tools');
	if (!dlg || !stage || !pic || !img || !tools) return;

	const sheet = document.createElement('div');
	sheet.className = 'study';
	sheet.innerHTML = `
		<div class="st-trip"><div class="st-view">
			<img class="st-plain" alt="" draggable="false" />
			<canvas class="st-fx"></canvas>
			<div class="st-hud">
				<div class="st-top"><span class="st-name"></span><span class="st-right"><span class="st-pct">0.0%</span><button type="button" class="st-back">${T.back}</button></span></div>
				<div class="st-num"><b></b><i></i></div>
				<p class="st-read"></p>
				<p class="st-go">${T.go}</p>
				<div class="st-mini"><img alt="" draggable="false" /><span class="st-cam"></span><span class="st-dots"></span></div>
			</div>
		</div></div>
		<div class="st-head">
			<span class="st-title"></span>
			<span class="st-tools">
				<label>${T.loupe} <select class="st-lfx"></select></label>
				<button type="button" data-act="shuffle">${T.shuffle}</button>
				<button type="button" data-act="copyall">${T.copyAll}</button>
				<button type="button" data-act="saveall">${T.saveAll}</button>
				<button type="button" data-act="back">${T.back}</button>
			</span>
		</div>
		<div class="st-wrap">
			<div class="st-side">
				<div class="st-map"><img alt="" draggable="false" /><div class="st-rects"></div><div class="st-loupe" hidden><canvas></canvas></div></div>
				<p class="st-hint">${T.hint}</p>
			</div>
			<div class="st-grid"></div>
		</div>`;
	stage.appendChild(sheet);
	const title = sheet.querySelector<HTMLElement>('.st-title')!, grid = sheet.querySelector<HTMLElement>('.st-grid')!;
	const map = sheet.querySelector<HTMLElement>('.st-map')!, mapImg = map.querySelector('img')!, rects = sheet.querySelector<HTMLElement>('.st-rects')!;
	const loupe = sheet.querySelector<HTMLElement>('.st-loupe')!, loupeCanvas = loupe.querySelector('canvas')!;
	const lfx = sheet.querySelector<HTMLSelectElement>('.st-lfx')!;
	for (const id of FX) lfx.add(new Option(nameOf(id), id));
	const slug = () => key.replace(/^.*\/photos\//, '').replace(/-full\.webp$/, '').replace(/\//g, '-') || 'scenerity';
	lfx.value = 'dither';

	const open = document.createElement('button');
	open.type = 'button'; open.id = 'lb-study'; open.textContent = T.study;
	tools.insertBefore(open, tools.firstChild);

	let on = false, key = '', src = '', pieces: Piece[] = [], count = 0;
	const fullOf = (s: string) => s.replace(/-tile\.webp$/, '-full.webp');
	const aspect = () => (mapImg.naturalWidth ? [mapImg.naturalWidth, mapImg.naturalHeight] : [3, 2]);

	// ---- the map: one outline per piece
	function drawMap() {
		const [nw, nh] = aspect();
		rects.replaceChildren(...pieces.map((p) => {
			const c = p.canvas!, cw = c.clientWidth || 1, ch = c.clientHeight || 1, g = geom(p, cw, ch, nw, nh);
			const r = document.createElement('span');
			r.className = 'st-rect'; r.dataset.n = String(p.n);
			r.style.cssText = `left:${(-g.x / g.w) * 100}%;top:${(-g.y / g.h) * 100}%;width:${(cw / g.w) * 100}%;height:${(ch / g.h) * 100}%`;
			r.innerHTML = `<i>${String(p.n).padStart(2, '0')}</i>`;
			return r;
		}));
	}
	const caption = (p: Piece) => { const c = p.el!.querySelector('.st-cap')!; c.textContent = `#${String(p.n).padStart(2, '0')} / x ${p.u.toFixed(2)} y ${p.v.toFixed(2)} / ${p.zoom.toFixed(1)}x / ${nameOf(p.fx)}`; };
	const lit = (n: number | null) => {
		rects.querySelectorAll<HTMLElement>('.st-rect').forEach((r) => r.classList.toggle('on', Number(r.dataset.n) === n));
		pieces.forEach((p) => p.el!.classList.toggle('on', p.n === n));
	};

	// ---- one piece
	function mount(p: Piece) {
		const el = document.createElement('figure');
		el.className = `st-piece st-${p.size}`;
		el.innerHTML = `<div class="st-frame"><canvas></canvas></div><figcaption><span class="st-cap"></span><span class="st-acts"><select class="st-sel" aria-label="Look"></select><button type="button" data-act="copy">${T.copy}</button><button type="button" data-act="save">${T.save}</button><button type="button" data-act="go">${T.open}</button><button type="button" data-act="rm">${T.rm}</button></span></figcaption>`;
		const frame = el.querySelector<HTMLElement>('.st-frame')!, canvas = el.querySelector('canvas')!;
		p.el = el; p.canvas = canvas;
		grid.appendChild(el);
		const fit: Fit = (nw, nh) => { const cw = canvas.clientWidth, ch = canvas.clientHeight; return cw && ch && nw && nh ? geom(p, cw, ch, nw, nh) : null; };
		p.studio = mountStudio(canvas, lookOf(p.fx, src), undefined, fit);
		const sel = el.querySelector<HTMLSelectElement>('.st-sel')!;
		for (const id of FX) sel.add(new Option(nameOf(id), id));
		const setFx = (id: FxId) => { p.fx = id; sel.value = id; p.studio!.set(lookOf(id, src)); caption(p); };
		sel.value = p.fx;
		sel.addEventListener('change', () => setFx(sel.value));
		caption(p);
		const next = () => setFx(FX[(FX.indexOf(p.fx) + 1) % FX.length]);
		// drag moves the cut, a plain click changes the look
		let down: [number, number] | null = null, moved = 0;
		frame.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; moved = 0; frame.setPointerCapture(e.pointerId); });
		frame.addEventListener('pointermove', (e) => {
			if (!down) return;
			const dx = e.clientX - down[0], dy = e.clientY - down[1];
			down = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
			const [nw, nh] = aspect(), cw = canvas.clientWidth, ch = canvas.clientHeight, g = geom(p, cw, ch, nw, nh);
			// start from where the cut really is (near an edge it stops short of the asked point)
			p.u = clamp((cw / 2 - g.x - dx) / g.w, 0, 1); p.v = clamp((ch / 2 - g.y - dy) / g.h, 0, 1);
			caption(p); drawMap(); lit(p.n);
		});
		frame.addEventListener('pointerup', () => { if (down && moved < 6) next(); down = null; });
		frame.addEventListener('pointercancel', () => { down = null; });
		frame.addEventListener('wheel', (e) => {
			e.preventDefault(); e.stopPropagation();
			p.zoom = clamp(p.zoom * Math.exp(-e.deltaY * 0.002), 1.2, 9);
			caption(p); drawMap(); lit(p.n);
		}, { passive: false });
		el.addEventListener('pointerenter', () => lit(p.n));
		el.addEventListener('pointerleave', () => lit(null));
		el.querySelector('.st-acts')!.addEventListener('click', (e) => {
			const btn = e.target as HTMLElement, act = btn.dataset.act;
			if (act === 'save' || act === 'copy') give(canvas, `${slug()}-piece-${String(p.n).padStart(2, '0')}.png`, act, btn);
			else if (act === 'rm') { drop(p); pieces = pieces.filter((q) => q !== p); drawMap(); }
			else if (act === 'go') { close(); dlg!.dispatchEvent(new CustomEvent('lb-zoom', { detail: { u: p.u, v: p.v, z: Math.min(p.zoom, 3.5) } })); }
		});
	}
	function drop(p: Piece) {
		p.studio?.destroy();
		if (p.canvas) { p.canvas.width = p.canvas.height = 0; }   // hand the picture memory back straight away (phones run short)
		p.el?.remove();
	}
	function add(u: number, v: number, fx: FxId, size: Piece['size'], zoom: number) {
		const p: Piece = { n: ++count, u, v, zoom, fx, size };
		pieces.push(p); mount(p);
		return p;
	}

	// ---- the whole sheet for the photo now in the viewer
	function build() {
		const s = img!.getAttribute('src') || '';
		const k = fullOf(s);
		if (!s || k === key) return;
		key = k; src = k;
		pieces.forEach(drop); pieces = []; count = 0;
		mapImg.src = s.replace(/-full\.webp$/, '-tile.webp');
		title.textContent = `${T.pieces} / ${document.getElementById('lb-cap')?.textContent ?? ''}`;
		tname.textContent = `${T.study} / ${document.getElementById('lb-cap')?.textContent ?? ''}`;
		const pts = marksFor(s).split(';').map((p) => p.split(',').map(Number)).filter((p) => p.length === 2 && p.every((n) => n >= 0 && n <= 1));
		if (!pts.length) pts.push([0.5, 0.5], [0.3, 0.35], [0.7, 0.65]);
		pts.forEach(([u, v], i) => add(u, v, FX[i % FX.length], SIZES[i % SIZES.length], ZOOMS[i % ZOOMS.length]));
		loupeStudio?.set(lookOf(lfx.value, src));
		tripBuild(s, pts);
		requestAnimationFrame(drawMap);
	}
	mapImg.addEventListener('load', drawMap);
	new ResizeObserver(drawMap).observe(grid);
	new MutationObserver(() => { if (on) build(); }).observe(img, { attributes: true, attributeFilter: ['src'] });

	// ---- the map's loupe and cutting a new piece
	const hov = { u: 0.5, v: 0.5, zoom: 4 };
	let loupeStudio: ReturnType<typeof mountStudio> | null = null;
	const at = (e: PointerEvent | MouseEvent) => { const b = mapImg.getBoundingClientRect(); return [clamp((e.clientX - b.left) / b.width, 0, 1), clamp((e.clientY - b.top) / b.height, 0, 1), b] as const; };
	map.addEventListener('pointermove', (e) => {
		if (e.pointerType === 'touch') return;
		const [u, v, b] = at(e);
		hov.u = u; hov.v = v;
		loupe.hidden = false;
		const x = e.clientX - b.left, y = e.clientY - b.top, s = loupe.offsetWidth;
		loupe.style.left = `${x + 18 + s > b.width + 60 ? x - s - 18 : x + 18}px`;
		loupe.style.top = `${clamp(y - s / 2, -20, b.height - s + 20)}px`;
		if (!loupeStudio) loupeStudio = mountStudio(loupeCanvas, lookOf(lfx.value, src), undefined, (nw, nh) => { const c = loupeCanvas.clientWidth; return c && nw ? geom(hov, c, c, nw, nh) : null; });
	});
	map.addEventListener('pointerleave', () => { loupe.hidden = true; });
	lfx.addEventListener('change', () => loupeStudio?.set(lookOf(lfx.value, src)));
	map.addEventListener('click', (e) => {
		const [u, v] = at(e);
		if (pieces.length >= 12) { const old = pieces.shift()!; drop(old); }
		const p = add(u, v, lfx.value, 'm', 4);
		drawMap();
		p.el!.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
		p.el!.classList.add('new'); setTimeout(() => p.el?.classList.remove('new'), 900);
	});
	rects.addEventListener('pointerover', (e) => { const r = (e.target as HTMLElement).closest<HTMLElement>('.st-rect'); if (r) lit(Number(r.dataset.n)); });
	rects.addEventListener('pointerout', () => lit(null));

	sheet.querySelector('.st-tools')!.addEventListener('click', (e) => {
		const btn = e.target as HTMLElement, act = btn.dataset.act;
		if (act === 'back') close();
		else if (act === 'saveall' || act === 'copyall') { const c = collage(); if (c) give(c, `${slug()}-collage.png`, act === 'saveall' ? 'save' : 'copy', btn); }
		else if (act === 'shuffle') {
			const off = 1 + Math.floor(Math.random() * (FX.length - 1));
			pieces.forEach((p, i) => {
				p.fx = FX[(FX.indexOf(p.fx) + off + i) % FX.length]; p.zoom = 2 + Math.random() * 4;
				p.size = SIZES[Math.floor(Math.random() * SIZES.length)];
				p.el!.className = `st-piece st-${p.size}`;
				p.studio!.set(lookOf(p.fx, src)); caption(p);
				const sl = p.el!.querySelector<HTMLSelectElement>('.st-sel'); if (sl) sl.value = p.fx;
			});
			requestAnimationFrame(drawMap);
		}
	});


	// ---- the collage: every piece as it lies in the grid, on the page's paper, as one picture
	function collage() {
		if (!pieces.length) return null;
		const gb = grid.getBoundingClientRect(), k = 2, pad = 28 * k;
		const boxes = pieces.map((p) => ({ p, b: p.canvas!.getBoundingClientRect() }));
		const bottom = Math.max(...boxes.map((x) => x.b.bottom)) - gb.top;
		const c = document.createElement('canvas');
		c.width = Math.round(gb.width * k + pad * 2); c.height = Math.round(bottom * k + pad * 2 + 16 * k);
		const g = c.getContext('2d')!, cs = getComputedStyle(sheet);
		g.fillStyle = cs.getPropertyValue('--paper').trim() || '#fdfaf4'; g.fillRect(0, 0, c.width, c.height);
		for (const { p, b } of boxes) g.drawImage(p.canvas!, pad + (b.left - gb.left) * k, pad + (b.top - gb.top) * k, b.width * k, b.height * k);
		g.fillStyle = cs.getPropertyValue('--ink').trim() || '#141414'; g.font = `${10 * k}px ui-monospace, Menlo, monospace`; g.textAlign = 'right';
		g.fillText('scenerity.org', c.width - pad, c.height - pad * 0.55);
		return c;
	}

	// ---- the journey: the photo fills the screen and the scroll flies a camera from mark to mark, in the order they were set.
	// Arriving at a mark the photo turns into that stop's look; between marks it is the plain photo again.
	const trip = sheet.querySelector<HTMLElement>('.st-trip')!, view = sheet.querySelector<HTMLElement>('.st-view')!;
	const plain = sheet.querySelector<HTMLImageElement>('.st-plain')!, fxc = sheet.querySelector<HTMLCanvasElement>('.st-fx')!;
	const tname = sheet.querySelector<HTMLElement>('.st-name')!, pct = sheet.querySelector<HTMLElement>('.st-pct')!;
	const num = sheet.querySelector<HTMLElement>('.st-num')!, numB = num.querySelector('b')!, numI = num.querySelector('i')!;
	const read = sheet.querySelector<HTMLElement>('.st-read')!, go = sheet.querySelector<HTMLElement>('.st-go')!;
	const mini = sheet.querySelector<HTMLElement>('.st-mini')!, miniImg = mini.querySelector('img')!, camBox = sheet.querySelector<HTMLElement>('.st-cam')!, dots = sheet.querySelector<HTMLElement>('.st-dots')!;
	interface Key { u: number; v: number; z: number; w: number; fx: FxId }
	let keys: Key[] = [], tripStudio: ReturnType<typeof mountStudio> | null = null, tripFx = '', tripRaf = 0;
	const cam = { u: 0.5, v: 0.5, z: 1 }, mouse = { x: 0.5, y: 0.5, px: 0, py: 0, in: false }, lens = { x: 0, y: 0, a: 0 };
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const place = (nw: number, nh: number) => {
		const W = view.clientWidth, H = view.clientHeight;
		if (!W || !H || !nw || !nh) return null;
		const k = Math.min(W / nw, H / nh) * cam.z, w = nw * k, h = nh * k;
		// close in, the photo always covers the screen: the camera stops at the photo's edge
		const x = w >= W ? clamp(W / 2 - cam.u * w, W - w, 0) : (W - w) / 2, y = h >= H ? clamp(H / 2 - cam.v * h, H - h, 0) : (H - h) / 2;
		return { x, y, w, h };
	};
	const segH = () => sheet.clientHeight * 1.4;
	function tripSize() {
		view.style.height = `${sheet.clientHeight}px`;
		trip.style.height = `${sheet.clientHeight + Math.max(1, keys.length - 1) * segH()}px`;
	}
	function tripBuild(s: string, pts: number[][]) {
		const whole: Key = { u: 0.5, v: 0.5, z: 1, w: 0, fx: '' };
		keys = [whole, ...pts.map(([u, v], i) => ({ u, v, z: TRIP_Z[i % TRIP_Z.length], w: 1, fx: TRIP_FX[i % TRIP_FX.length] })), whole];
		plain.src = src; miniImg.src = s.replace(/-full\.webp$/, '-tile.webp');
		tripFx = keys[1].fx;
		if (tripStudio) tripStudio.set(lookOf(tripFx, src, true));
		else tripStudio = mountStudio(fxc, lookOf(tripFx, src, true), undefined, place);
		dots.replaceChildren(...pts.map(([u, v], i) => { const d = document.createElement('b'); d.style.left = `${u * 100}%`; d.style.top = `${v * 100}%`; d.dataset.i = String(i + 1); return d; }));
		cam.u = cam.v = 0.5; cam.z = 1;
		tripSize();
	}
	new ResizeObserver(tripSize).observe(sheet);
	dots.addEventListener('click', (e) => { const i = Number((e.target as HTMLElement).dataset.i); if (i) sheet.scrollTo({ top: i * segH(), behavior: still ? 'auto' : 'smooth' }); });
	sheet.querySelector('.st-back')!.addEventListener('click', () => close());
	view.addEventListener('pointermove', (e) => {
		if (e.pointerType === 'touch') return;
		const b = view.getBoundingClientRect();
		mouse.px = e.clientX - b.left; mouse.py = e.clientY - b.top; mouse.x = mouse.px / b.width; mouse.y = mouse.py / b.height; mouse.in = true;
	});
	view.addEventListener('pointerleave', () => { mouse.in = false; });
	let lastTxt = '';
	function tripFrame() {
		if (!on) { tripRaf = 0; return; }
		tripRaf = requestAnimationFrame(tripFrame);
		const H = sheet.clientHeight, range = trip.offsetHeight - H, segs = keys.length - 1;
		if (segs < 1 || range <= 0 || sheet.scrollTop > trip.offsetHeight || !plain.naturalWidth) return;
		const p = clamp(sheet.scrollTop / range, 0, 1), s = Math.min(Math.floor(p * segs), segs - 1), t = p * segs - s, a = keys[s], b = keys[s + 1], e = t * t * t * (t * (t * 6 - 15) + 10);
		// between two marks the camera pulls back a little, then dives again
		const dip = a.w && b.w ? 1 - 0.32 * Math.sin(Math.PI * e) : 1;
		let tu = a.u + (b.u - a.u) * e, tv = a.v + (b.v - a.v) * e;
		const tz = Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * e) * dip;
		if (mouse.in && !still) { tu += ((mouse.x - 0.5) * 0.05) / tz; tv += ((mouse.y - 0.5) * 0.05) / tz; }
		const ease = still ? 1 : 0.09;
		cam.u += (tu - cam.u) * ease; cam.v += (tv - cam.v) * ease; cam.z += (tz - cam.z) * ease;
		const r = place(plain.naturalWidth, plain.naturalHeight);
		if (!r) return;
		plain.style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.w / plain.naturalWidth})`;
		const op = t < 0.5 ? a.w * (1 - ss(0.04, 0.5, t)) : b.w * ss(0.5, 0.96, t);
		const at = t < 0.5 ? a : b, n = t < 0.5 ? s : s + 1;
		if (at.fx && at.fx !== tripFx) { tripFx = at.fx; tripStudio?.set(lookOf(tripFx, src, true)); }
		fxc.style.opacity = op.toFixed(3);
		// the cursor is a round window onto the plain photo
		// it follows the cursor softly and fades in and out
		lens.x += (mouse.px - lens.x) * (still ? 1 : 0.12); lens.y += (mouse.py - lens.y) * (still ? 1 : 0.12); lens.a += ((mouse.in ? 1 : 0) - lens.a) * (still ? 1 : 0.08);
		const rad = Math.round(Math.min(view.clientWidth, H) * 0.19 * lens.a);
		const m = lens.a > 0.02 && op > 0.02 ? `radial-gradient(circle ${rad}px at ${lens.x.toFixed(1)}px ${lens.y.toFixed(1)}px, transparent 0 62%, #000 100%)` : '';
		fxc.style.setProperty('-webkit-mask-image', m); fxc.style.setProperty('mask-image', m);
		num.style.opacity = (at.w ? op : 0).toFixed(3);
		go.style.opacity = (ss(0.002, 0.012, p) * (1 - ss(0.035, 0.06, p))).toFixed(3);
		// the viewer's own buttons stay until the journey is under way, then the journey's readouts take over
		dlg!.classList.toggle('deep', sheet.scrollTop > 24);
		const txt = `${n}|${(p * 100).toFixed(1)}|${cam.u.toFixed(2)}|${cam.v.toFixed(2)}|${cam.z.toFixed(1)}`;
		if (txt !== lastTxt) {
			lastTxt = txt;
			pct.textContent = `${(p * 100).toFixed(1)}%`;
			if (at.w) { numB.textContent = String(n).padStart(2, '0'); numI.textContent = ` / ${String(keys.length - 2).padStart(2, '0')}`; }
			read.textContent = `x ${cam.u.toFixed(2)} / y ${cam.v.toFixed(2)} / ${cam.z.toFixed(1)}x${at.w && op > 0.3 ? ` / ${nameOf(at.fx)}` : ''}`;
			const W = view.clientWidth, l = clamp(-r.x / r.w, 0, 1), tp = clamp(-r.y / r.h, 0, 1), rt = clamp((W - r.x) / r.w, 0, 1), bt = clamp((H - r.y) / r.h, 0, 1);
			camBox.style.cssText = `left:${l * 100}%;top:${tp * 100}%;width:${(rt - l) * 100}%;height:${(bt - tp) * 100}%`;
			dots.querySelectorAll<HTMLElement>('b').forEach((d) => d.classList.toggle('on', at.w > 0 && Number(d.dataset.i) === n));
		}
	}

	// ---- opening and closing
	function show() {
		if (on || !dlg!.open) return;
		on = true; build();
		sheet.classList.add('on'); sheet.scrollTop = 0;
		dlg!.classList.add('studying');
		if (!tripRaf) tripRaf = requestAnimationFrame(tripFrame);
	}
	function close() {
		if (!on) return;
		on = false;
		armed = false;
		sheet.classList.remove('on'); dlg!.classList.remove('studying', 'deep'); loupe.hidden = true;
		(pic as HTMLElement).focus({ preventScroll: true });
	}
	const lead = () => { show(); sheet.scrollTo({ top: segH(), behavior: still ? 'auto' : 'smooth' }); };
	open.addEventListener('click', lead);
	dlg.addEventListener('close', () => { close(); pieces.forEach(drop); pieces = []; key = ''; });
	dlg.addEventListener('cancel', (e) => { if (on) { e.preventDefault(); close(); } });
	// The journey starts with the first scroll down on the photo at its fit size: nothing slides in, the photo stays where it is
	// and the scroll starts moving the camera. Scrolling back to the very top hands the photo back to the viewer.
	pic.addEventListener('wheel', (e) => {
		if (on || e.ctrlKey || pic.classList.contains('zoomed') || e.deltaY <= 0) return;
		show(); sheet.scrollTop = e.deltaY;
	}, { passive: true });
	let armed = false;
	sheet.addEventListener('scroll', () => { if (sheet.scrollTop > 2) armed = true; else if (armed && on) close(); }, { passive: true });
	sheet.addEventListener('wheel', (e) => { if (on && sheet.scrollTop <= 0 && e.deltaY < 0) close(); }, { passive: true });
	// on a phone: the first upward drag on the photo starts it, and the same finger keeps scrolling
	let sy = 0, sx = 0, drag = false;
	pic.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; drag = e.pointerType === 'touch' && e.isPrimary; }, true);
	pic.addEventListener('pointermove', (e) => {
		if (!drag || e.pointerType !== 'touch' || pic.classList.contains('zoomed')) return;
		const dy = e.clientY - sy, dx = e.clientX - sx;
		if (!on && dy < -14 && Math.abs(dy) > Math.abs(dx) * 1.4) { show(); sy = e.clientY - 1; }
		if (on) sheet.scrollTop = Math.max(1, sy - e.clientY);
	}, true);
	const lift = () => { drag = false; };
	pic.addEventListener('pointerup', lift, true); pic.addEventListener('pointercancel', lift, true);
	document.addEventListener('keydown', (e) => { if (dlg.open && !on && e.key === 'ArrowDown') { e.preventDefault(); lead(); } });
}
