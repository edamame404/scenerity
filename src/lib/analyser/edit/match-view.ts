// One photo of the matching in the whole window: the photo as it is now on the left of a line, one version on the right of it, and the line goes along with the cursor. The model can stand beside it.
// Looking and choosing are two things: the buttons of the ways only show, and “Choose this version” chooses. The pictures have every setting in them, sharpness and noise too, so they are what will be saved, in the size of the screen.
// The left and right keys and the arrows beside the photo go to another photo and keep the way that is shown; the up and down keys move the line.
import type { Tools } from '../whitebalance-part.ts';
import { large, type Large } from '../cut.ts';
import { farWhile } from '../whitebalance-far.ts';
import type { Look, Place } from './adjust.ts';
import { WAYS, type Way } from './match.ts';
import type { EditText } from './strings.ts';

/** Where a photo comes from: its file, and the crop it has. */
export interface Source { file: Blob; kept: Place['kept'] }
export interface ViewPage {
	count(): number; name(i: number): string;
	look(i: number, w: Way | null): Look; says(i: number, w: Way): string;
	picked(i: number): Way | null; pick(i: number, w: Way | null): void;
	/** Whether the photo is ticked for the download. */
	ticked(i: number): boolean; tick(i: number, on: boolean): void;
	source(i: number): Source; model(): Source & { name: string; look: Look };
	/** The visitor is back on the page and looked at this photo last. */
	closed(i: number): void;
}
const QUICK = 800, coarse = matchMedia('(pointer: coarse)'), whole: [number, number, number, number] = [0, 0, 1, 1];

export function matchView(E: EditText, el: Tools['el'], page: ViewPage) {
	const M = E.match, V = M.view, chip = (k: string, label: string, run: () => void, more: Record<string, unknown> = {}) => el('button', { type: 'button', class: 'an-chip', 'data-k': k, onclick: run, ...more }, label), sheet = (c: string) => el('canvas', { class: c }) as HTMLCanvasElement;
	let i = 0, way: Way = WAYS[0], at = 0.5, beside = false, job = 0, got: Large | null = null, done = new Map<string, ImageData>(), ratio = 1.5, modelRatio = 1.5, modelJob = 0, shown = false, mine = false;       // shown: the model is drawn. mine: this view asked for the full screen
	const was = sheet('an-view-was'), then = sheet('an-view-then'), like = sheet('an-view-like'), left = el('span', { class: 'an-view-tag an-view-l' }, M.now), right = el('span', { class: 'an-view-tag an-view-r' });
	const pic = el('div', { class: 'an-view-pic', role: 'slider', tabindex: 0, 'data-k': 'ed-vline', 'aria-label': V.line, 'aria-valuemin': 0, 'aria-valuemax': 100 }, was, then, el('i', {}), left, right), wait = el('p', { class: 'an-view-wait' });
	const model = el('div', { class: 'an-view-model', hidden: true }, like, el('span', { class: 'an-view-tag an-view-l' }, V.model)), stage = el('div', { class: 'an-view-stage' }, model, pic, wait);
	const name = el('b', {}), nth = el('span', { class: 'an-small' }), prev = chip('ed-vprev', '‹', () => go(-1), { 'aria-label': V.prev }), next = chip('ed-vnext', '›', () => go(1), { 'aria-label': V.next });
	// the same two beside the photo, where there is room for them; edit.css shows one pair at a time
	const side = (k: string, sign: string, label: string, step: number) => el('button', { type: 'button', class: 'an-view-step', 'data-k': k, 'aria-label': label, title: label, onclick: () => go(step) }, sign), back = side('ed-vback', '‹', V.prev, -1), forth = side('ed-vforth', '›', V.next, 1);
	const by = chip('ed-vmodel', V.beside, () => { beside = !beside; paint(); if (beside) void showModel(); }), ways = el('div', { class: 'an-chips', role: 'group', 'aria-label': V.ways }, ...WAYS.map((w) => chip(`ed-v-${w}`, M.ways[w].name, () => { way = w; paint(); void draw(); }))), take = chip('ed-vtake', V.take, () => { page.pick(i, page.picked(i) === way ? null : way); paint(); }), mark = chip('ed-vtick', M.tick, () => { page.tick(i, !page.ticked(i)); paint(); }), line = el('p', { class: 'an-small', role: 'status' }), will = el('p', { class: 'an-small an-view-will', role: 'status' });
	const box = el('dialog', { class: 'an-view', 'aria-label': V.title }, el('div', { class: 'an-view-top' }, el('div', { class: 'an-chips' }, prev, next), el('div', { class: 'an-view-name', role: 'status' }, name, nth), by, chip('ed-vclose', V.close, () => box.close())), el('div', { class: 'an-view-mid' }, back, stage, forth), el('div', { class: 'an-view-foot' }, el('div', { class: 'an-view-do' }, ways, el('div', { class: 'an-chips' }, take, mark)), will, line, el('p', { class: 'an-small an-view-hint' }, V.hint))) as HTMLDialogElement;

	// ---------- the line ----------
	function place(v: number) { at = Math.max(0, Math.min(1, v)); pic.style.setProperty('--x', String(at)); const n = Math.round(at * 100); pic.setAttribute('aria-valuenow', String(n)); pic.setAttribute('aria-valuetext', V.share(n)); left.hidden = at < 0.16; right.hidden = at > 0.84; }
	const follow = (e: PointerEvent) => { if (e.pointerType !== 'mouse' && !e.buttons) return; const r = pic.getBoundingClientRect(); if (r.width) place((e.clientX - r.left) / r.width); };
	stage.addEventListener('pointermove', follow); stage.addEventListener('pointerdown', (e) => { follow(e); if (e.pointerType !== 'mouse') stage.setPointerCapture(e.pointerId); });
	box.addEventListener('keydown', (e) => {
		e.stopPropagation(); if (e.ctrlKey || e.metaKey || e.altKey) return;       // the page behind has keys of its own
		const to = { ArrowDown: at - 0.05, ArrowUp: at + 0.05, Home: 0, End: 1 }[e.key], step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) { e.preventDefault(); go(step); } if (to !== undefined) { e.preventDefault(); place(to); }
	});

	// ---------- the pictures ----------
	/** The pixels a screen can show. A phone gets fewer, because its memory is small. */
	const longest = () => Math.ceil(Math.min(coarse.matches ? 1600 : 2560, Math.max(innerWidth, innerHeight) * devicePixelRatio));
	const put = (c: HTMLCanvasElement, im: ImageData) => { if (c.width !== im.width || c.height !== im.height) { c.width = im.width; c.height = im.height; } c.getContext('2d')!.putImageData(im, 0, 0); };
	function smaller(im: ImageData): [ImageData, number] {
		const k = Math.min(1, QUICK / Math.max(im.width, im.height)); if (k === 1) return [im, 1]; const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = im.width; a.height = im.height; a.getContext('2d')!.putImageData(im, 0, 0); b.width = Math.round(im.width * k); b.height = Math.round(im.height * k);
		const g = b.getContext('2d', { willReadFrequently: true })!; g.drawImage(a, 0, 0, b.width, b.height); const out = g.getImageData(0, 0, b.width, b.height); a.width = 0; return [out, b.width / im.width];
	}
	/** The picture in a look: the changes of the whole photo are worked out in the worker. */
	async function inLook(g: Large, im: ImageData, k: number, l: Look, needed: () => boolean): Promise<ImageData> {
		const around = l.definition && g.small ? await farWhile(needed, 'around', g.small, l) : null, { px } = await farWhile(needed, 'piece', im.data as Uint8ClampedArray<ArrayBuffer>, im.width, im.height, l, { ...g.place, k: g.place.k * k }, around); return new ImageData(px, im.width);
	}
	const read = (s: Source, needed: () => boolean) => large(s.file, s.kept?.turn ?? 0, s.kept?.rect ?? whole, longest(), needed);
	async function load() {
		const me = ++job, needed = () => me === job; got = null; done = new Map(); was.width = then.width = 0; pic.classList.add('an-view-soon'); wait.textContent = V.wait;
		try { const g = await read(page.source(i), needed); if (!needed()) return; got = g; ratio = g.px.width / g.px.height; fit(); await draw(true); } catch { if (needed()) wait.textContent = E.said.failed; }
	}
	/** Shows the chosen way, first in small so that something is there at once, then in the size of the screen. The other ways follow, so that a press on them answers at once. */
	async function draw(fresh = false) {
		const g = got; if (!g) return; const me = ++job, needed = () => me === job, my = i, w = way, make = async (k: Way | null) => { const id = k ?? 'now'; if (!done.has(id)) { const im = await inLook(g, g.px, 1, page.look(my, k), needed); if (!needed()) throw new Error('passed'); done.set(id, im); } return done.get(id)!; };
		try {
			if (!done.has(w) || !done.has('now')) { const [im, k] = smaller(g.px); for (const [c, x] of [[was, null], [then, w]] as const) if (!done.has(x ?? 'now')) { const small = await inLook(g, im, k, page.look(my, x), needed); if (!needed()) return; put(c, small); } else if (c === then) put(then, done.get(w)!); }
			else put(then, done.get(w)!);
			if (!needed()) return; pic.classList.remove('an-view-soon'); wait.textContent = '';
			const b = await make(w); if (!needed()) return; put(then, b); if (fresh || !done.has('now') || was.width !== g.px.width) { const a = await make(null); if (!needed()) return; put(was, a); }
			if (!coarse.matches) for (const x of WAYS) await make(x);
		} catch { if (needed()) wait.textContent = E.said.failed; }
	}
	async function showModel() {
		if (shown) return; const me = ++modelJob, needed = () => me === modelJob && box.open;
		try { const m = page.model(), g = await read(m, needed); if (!needed()) return; const im = await inLook(g, g.px, 1, m.look, needed); if (!needed()) return; put(like, im); shown = true; modelRatio = im.width / im.height; fit(); } catch { /* the photo itself can still be looked at */ }
	}

	// ---------- on the page ----------
	/** Both pictures as large as the window lets them be, side by side on a wide one and one above the other on a tall one. */
	function fit() {
		const w = stage.clientWidth, h = stage.clientHeight, both = beside; if (!w || !h) return; const side = w > h, set = (n: HTMLElement, r: number, bw: number, bh: number) => { const x = Math.min(bw, bh * r); n.style.width = `${Math.floor(x)}px`; n.style.height = `${Math.floor(x / r)}px`; };
		stage.classList.toggle('an-view-side', side); const gap = 12; if (!both) { set(pic, ratio, w, h); return; }
		if (side) { const high = Math.min(h, (w - gap) / (ratio + modelRatio)); set(pic, ratio, w, high); set(model, modelRatio, w, high); } else { const wide = Math.min(w, (h - gap) / (1 / ratio + 1 / modelRatio)); set(pic, ratio, wide, h); set(model, modelRatio, wide, h); }
	}
	new ResizeObserver(fit).observe(stage);
	function paint() {
		const n = page.count(), chosen = page.picked(i) === way; name.textContent = name.title = page.name(i); nth.textContent = V.nth(i + 1, n); for (const b of [prev, back]) b.setAttribute('aria-disabled', String(i === 0)); for (const b of [next, forth]) b.setAttribute('aria-disabled', String(i === n - 1));
		for (const b of ways.children as HTMLCollectionOf<HTMLElement>) { const on = b.dataset.k === `ed-v-${way}`; b.setAttribute('aria-pressed', String(on)); if (on && ways.scrollWidth > ways.clientWidth) ways.scrollLeft = b.offsetLeft - ways.offsetLeft - (ways.clientWidth - b.offsetWidth) / 2; } right.textContent = M.ways[way].name; take.setAttribute('aria-pressed', String(chosen)); mark.setAttribute('aria-pressed', String(page.ticked(i))); by.setAttribute('aria-pressed', String(beside)); model.hidden = !beside; line.textContent = page.says(i, way); const p = page.picked(i); will.textContent = page.ticked(i) ? M.willGet(p ? M.ways[p].name : M.now) : ''; fit();
	}
	function go(step: number) { const to = i + step; if (to < 0 || to >= page.count()) return; i = to; paint(); void load(); }
	box.addEventListener('close', () => { job++; modelJob++; got = null; done = new Map(); was.width = then.width = like.width = 0; shown = false; if (mine && document.fullscreenElement) void document.exitFullscreen().catch(() => {}); mine = false; document.documentElement.classList.remove('an-viewing'); page.closed(i); });
	// Esc ends the full screen of the browser first, without telling the dialog, so the view goes with it
	document.addEventListener('fullscreenchange', () => { if (mine && box.open && !document.fullscreenElement) box.close(); });
	/** The whole screen, where the browser allows it. It is asked for before the dialog opens, because what comes last lies on top. An iPhone refuses, and there the view fills the window. */
	async function wide() { if (document.fullscreenElement || !document.documentElement.requestFullscreen) return; try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); mine = true; } catch { /* the window is enough */ } }
	return {
		box,
		/** Opens a photo in one way. Without a way it keeps the one that was looked at last. */
		async open(nth1: number, w: Way | null) { if (box.open) return; const n = page.count(); await wide(); if (box.open || nth1 >= page.count() || n !== page.count()) return; i = nth1; way = w ?? page.picked(i) ?? way; place(0.5); document.documentElement.classList.add('an-viewing'); box.showModal(); pic.focus({ preventScroll: true }); paint(); void load(); if (beside) void showModel(); },
		close() { if (box.open) box.close(); },
	};
}
