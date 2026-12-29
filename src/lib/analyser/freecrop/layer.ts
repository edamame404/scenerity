// The crop made by hand on the page: a layer over the photo and a panel of buttons and sliders. All geometry is in crop.ts.
// The layer lies on top of the photo's own drawing while it is open, so a press reaches either the crop or the subject boxes and never both.
import { tipBox } from '../tip.ts';
import type { Lang } from '../../../i18n';
import type { Box } from '../core.ts';
import { SHAPES, type Crop, type Method } from '../crops.ts';
import { frameOf } from '../cut.ts';
import { chooserText } from '../strings.ts';
import { freeText, type Words } from './strings.ts';
import { gridPath, GRIDS, gripAt, holdOf, leastByHand, leastOf, pull, pxOf, ratioOf, scaled, sized, slack, tagOf, toBox, toPx, widest, type Grid, type Grip, type Hold, type Lock, type Px, type Shot } from './crop.ts';

/** One crop with its shape and its lines. */
export interface Made { hold: Hold; lock: Lock; grids: Grid[] }
/** Everything the visitor has set, for a page that holds several photos: the crop in use, and the ones that were put aside, the last one at the end. Plain data. */
export interface Saved { now: Made | null; aside: Made[] }
export interface FreeCrop {
	/** The words of this part, for the buttons the page draws itself. */
	words: Words;
	/** The buttons and sliders. The page puts this wherever it wants. */
	panel: HTMLElement;
	/** The crop as it is now in shares of the turned frame, or null when there is none. It stays after Done. While the layer is open it can be the whole photo. */
	rect(): Box | null;
	/** The same as a crop of the page: a list with one crop that draws no lines of its own. The list is empty when there is none, and also while the frame takes in the whole photo, because nothing is cut off then. */
	crops(): Crop[];
	open(): boolean;
	/** Opens the layer and brings the photo into view with the panel under it. Given the crop of a method, it starts from that crop, its shape and its lines. Without one it goes on from the crop in use, or from the whole photo.
	 *  `same` is asked when the layer closes and the crop is still the one of the method. It puts the method's crop back on the page and says whether it could; then no crop by hand is left. */
	start(shot: Shot, from?: Crop | null, lock?: Lock, same?: () => boolean): void;
	/** The photo has been turned: the crop goes with what it shows. */
	turned(shot: Shot): void;
	/** Closes the layer and keeps the crop. Where nothing was cropped, everything is as it was before the layer opened. */
	done(): void;
	/** Takes the crop away and keeps it aside, so the visitor can have it back. Nothing happens when there is none. */
	clear(): void;
	/** Whether a crop is waiting aside, also while another one is in use. */
	aside(): boolean;
	/** Brings the crop that was put aside last back into use. The one in use takes its place among those that wait, so none is lost. */
	back(): void;
	/** The words about a crop that has just been put aside, given once. */
	news(): string;
	/** Everything to keep with its photo, and the way to set it again. `null` forgets both crops: for a photo that is new. The layer stays closed. */
	state(): Saved | null;
	put(shot: Shot, saved: Saved | null): void;
	/** The lines the visitor has laid over the crop, as a path in the box `o`, for when the page draws the crop itself. */
	lines(o: Box): string;
	/** For the file name. */
	tag(): string;
}

/** `host` is the box that holds the photo; it has to be positioned. `home` finds the button that gets the keyboard back after Done.
 *  `changed` is called with live = true while the crop moves, and once with false when it has come to rest or the layer opens or closes. */
export function freeCrop(host: HTMLElement, lang: Lang, changed: (live: boolean) => void, home: () => HTMLElement | null = () => null): FreeCrop {
	const T = freeText(lang), C = chooserText(lang), NS = 'http://www.w3.org/2000/svg', finger = matchMedia('(pointer: coarse)');
	let shot: Shot = { w: 1, h: 1, turn: 0 }, hold: Hold | null = null, lock: Lock = 'free', now: Px = { x: 0, y: 0, w: 1, h: 1 }, opened = false, frameId = 0, spares: Made[] = [], told = false;
	let timer = 0;       // not 0 while the page still has to hear that the crop has come to rest
	let first = '', same: (() => boolean) | null = null;       // what the layer opened with, when that was the crop of a method, and the way back to it
	const grids = new Map<Method, Grid>();
	interface Drag { pointer: number; x: number; y: number; atX: number; atY: number; grip: Grip; from: Px; was: Hold; live: boolean; keep: boolean }
	let drag: Drag | null = null;

	// ---------- the elements ----------
	function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, ...kids: (Node | string)[]) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); e.append(...kids); return e; }
	const id = `fc-${Math.random().toString(36).slice(2, 8)}`;
	const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('aria-hidden', 'true');
	const box = el('div', { class: 'fc-frame', tabindex: '0', role: 'application', 'aria-roledescription': T.role, 'aria-label': T.frame, 'aria-describedby': `${id}-keys` });       // its keys stand in a hidden paragraph of the panel: a closed part of the page gives a screen reader no words
	const layer = el('div', { class: 'fc-layer' }, svg, box); layer.hidden = true; host.append(layer);
	const button = (label: string, run: () => void) => { const b = el('button', { type: 'button', class: 'an-chip' }, label); b.addEventListener('click', run); return b; };
	const group = (key: string, label: string, ...kids: Node[]) => el('div', { class: 'an-group', role: 'group', 'aria-labelledby': `${id}-${key}` }, el('span', { class: 'label', id: `${id}-${key}` }, label), el('div', { class: 'an-chips' }, ...kids));
	const nameOf = (s: string) => { const n = s === 'free' ? T.free : s === 'photo' ? C.photoShape : lang === 'uk' ? s.replace('.', ',') : s; return n[0].toUpperCase() + n.slice(1); };
	const shapes = ['free', ...SHAPES.map((s) => s.id)].map((s) => ({ s, b: button(nameOf(s), () => { lock = s; if (hold) now = pxOf(hold, shot, lock); draw(); tell(); rest(); }) }));
	const spin = button(T.turnSpiral, () => { const g = grids.get('spiral'); if (!g) return; [g.fx, g.fy] = g.fx ? (g.fy ? [false, true] : [true, true]) : g.fy ? [false, false] : [true, false]; draw(); rest(); });
	const sets = GRIDS.map((m) => ({ m, b: button(C.methods[m].name, () => { if (!grids.delete(m)) grids.set(m, { method: m, fx: false, fy: false }); draw(); rest(); }) }));
	const sliders = (['x', 'y', 'w', 'h'] as const).map((k) => {
		const input = el('input', { type: 'range', id: `${id}-${k}`, min: '0', max: '1', step: '1' }), says = el('span', { class: 'an-words', 'aria-hidden': 'true' });
		input.addEventListener('input', () => { const v = Number(input.value), { W, H, r } = size(); move(k === 'w' || k === 'h' ? sized(now, k, v, W, H, r) : pull(now, 'move', k === 'x' ? v - now.x : 0, k === 'y' ? v - now.y : 0, W, H, r)); });
		return { k, input, says, row: el('div', { class: 'an-slide' }, el('label', { for: input.id }, T[k]), says, input) };
	});
	const said = el('p', { class: 'an-small sr-only', role: 'status' }), closed = (title: string, ...kids: Node[]) => el('details', { class: 'fc-more' }, el('summary', {}, title), ...kids);
	// the button that opens and closes all this belongs to the page and stands under the photo
	const panel = el('section', { class: 'fc-panel', 'aria-label': T.title }, tipBox(finger.matches ? T.howTouch : T.howMouse, lang).box,
		group('shape', T.shape, ...shapes.map((x) => x.b)), el('div', { class: 'an-chips an-do' }, button(T.whole, () => { const { W, H } = size(); move({ x: 0, y: 0, w: W, h: H }, lock !== 'free'); })),
		closed(T.grids, el('div', { class: 'an-chips an-do' }, ...sets.map((x) => x.b), spin)), closed(T.exact, el('p', { class: 'an-small' }, T.howKeys), el('div', { class: 'fc-sliders' }, ...sliders.map((s) => s.row))), el('p', { id: `${id}-keys`, hidden: '' }, T.howKeys), said);
	panel.hidden = true;

	// ---------- drawing ----------
	const size = () => { const f = frameOf(shot.w, shot.h, shot.turn); return { W: f.w, H: f.h, r: ratioOf(lock, f.w, f.h) }; };
	const kept = () => now.w * now.h / (shot.w * shot.h);
	/** The frame takes in the whole photo, so nothing is cut off. */
	const whole = () => { const { W, H } = size(); return now.w === W && now.h === H; };
	const mark = () => JSON.stringify([now, shot.turn, [...grids.values()]]);
	/** Nothing has been cropped by hand: the whole photo is in the frame, or the crop of the method with its lines is as it was. */
	const untouched = () => whole() || (!!same && mark() === first);
	/** The crop in pixels of the screen. */
	function onScreen(): Px & { cw: number; ch: number } { const { W, H } = size(), cw = layer.clientWidth || 1, ch = layer.clientHeight || 1; return { x: now.x / W * cw, y: now.y / H * ch, w: now.w / W * cw, h: now.h / H * ch, cw, ch }; }
	const path = (d: string, cls: string) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); return p; };
	const haloed = (d: string, cls: string) => [path(d, 'an-halo'), path(d, cls)];
	function draw() {
		if (!opened) return;
		const p = onScreen(), { W, H } = size(), x1 = p.x + p.w, y1 = p.y + p.h, o: Box = [p.x, p.y, x1, y1];
		svg.setAttribute('viewBox', `0 0 ${p.cw} ${p.ch}`);
		const L = Math.min(finger.matches ? 22 : 16, p.w / 3, p.h / 3), i = 2.5, a = p.x + i, b = p.y + i, c = x1 - i, d = y1 - i, mx = (a + c) / 2, my = (b + d) / 2;       // the marks lie just inside, so they show at the edge of the photo too
		const marks = `M${a} ${b + L}V${b}H${a + L}M${c - L} ${b}H${c}V${b + L}M${c} ${d - L}V${d}H${c - L}M${a + L} ${d}H${a}V${d - L}` + (p.w > 5 * L ? `M${mx - L / 2} ${b}h${L}M${mx - L / 2} ${d}h${L}` : '') + (p.h > 5 * L ? `M${a} ${my - L / 2}v${L}M${c} ${my - L / 2}v${L}` : '');
		const shade = path(`M0 0H${p.cw}V${p.ch}H0ZM${p.x} ${p.y}H${x1}V${y1}H${p.x}Z`, 'an-dim'); shade.setAttribute('fill-rule', 'evenodd');
		svg.replaceChildren(shade, ...[...grids.values()].flatMap((g) => haloed(gridPath(g, now.w / now.h, o), 'an-guide')), ...haloed(`M${p.x} ${p.y}H${x1}V${y1}H${p.x}Z`, 'an-crop'), path(marks, 'fc-mark fc-under'), path(marks, 'fc-mark'));
		Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px` });
		// where the crop has no room to move, a finger scrolls the page as it does elsewhere
		const s = slack(now, W, H); box.style.touchAction = s.across && s.down ? 'none' : s.across ? 'pan-y pinch-zoom' : s.down ? 'pan-x pinch-zoom' : 'auto';
		for (const { s, b } of shapes) b.setAttribute('aria-pressed', String(lock === s)); for (const { m, b } of sets) b.setAttribute('aria-pressed', String(grids.has(m))); spin.hidden = !grids.has('spiral');
		const { w: lw, h: lh } = leastOf(W, H), r = size().r, most = { x: W - now.w, y: H - now.h, w: widest(W, H, r), h: r ? Math.min(H, Math.round(widest(W, H, r) / r)) : H }, low = { x: 0, y: 0, w: Math.min(now.w, r ? Math.round(Math.max(lw, lh * r)) : lw), h: Math.min(now.h, r ? Math.round(Math.max(lh, lw / r)) : lh) };
		for (const { k, input, says } of sliders) { input.min = String(low[k]); input.max = String(most[k]); if (Number(input.value) !== now[k]) input.value = String(now[k]); says.textContent = T.px(now[k]); input.setAttribute('aria-valuetext', T.px(now[k])); }
	}
	/** The crop has a new place. `refit` asks for the locked shape again, after something that ignores it. */
	function move(p: Px, refit = false) { hold = holdOf(p, shot); now = refit ? pxOf(hold, shot, lock) : p; if (refit) hold = holdOf(now, shot); draw(); tell(); rest(); }
	/** Tells the page about a change at once. The first one can make the page grow above the photo, where the list of photos offers the download, so the photo is held in its place on the screen, under the finger. */
	function tell() { const y = host.getBoundingClientRect().top; changed(true); const by = host.getBoundingClientRect().top - y; if (by) scrollBy({ top: by, behavior: 'instant' }); }
	/** A moment after the last change a screen reader hears the numbers once, and the page redraws what is slow. While the crop is held this waits, and `end` asks for it again. */
	function rest() { clearTimeout(timer); timer = window.setTimeout(() => { if (drag) return; timer = 0; if (!opened) return; speak(); changed(false); }, 300); }
	const speak = () => { said.textContent = T.says(now.x, now.y, now.w, now.h, kept()); };

	// ---------- the pointer ----------
	const place = (e: PointerEvent): [number, number] => { const b = layer.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * layer.clientWidth, (e.clientY - b.top) / b.height * layer.clientHeight]; };
	const under = (e: PointerEvent) => gripAt(...place(e), onScreen(), e.pointerType === 'mouse' ? 10 : 26);
	const CURSOR: Record<Grip, string> = { move: 'move', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize' };
	layer.addEventListener('pointerdown', (e) => {
		if (e.button || !hold) return;
		if (drag) { if (!e.isPrimary) return; end(); }       // a second finger waits; a new first press means that the end of the last one got lost
		const grip = under(e), { W, H } = size(), s = slack(now, W, H); if (!grip || (grip === 'move' && !s.across && !s.down)) return;
		const [x, y] = place(e); drag = { pointer: e.pointerId, x, y, atX: x, atY: y, grip, from: { ...now }, was: hold, live: false, keep: e.shiftKey };
		e.preventDefault(); layer.setPointerCapture(e.pointerId); box.focus({ preventScroll: true });
	});
	// a finger on a side, or on a crop that can go both ways, belongs to the crop; one that can only go one way leaves the other to the page
	layer.addEventListener('touchstart', (e) => { if (drag && (drag.grip !== 'move' || box.style.touchAction === 'none')) e.preventDefault(); }, { passive: false });
	layer.addEventListener('pointermove', (e) => {
		if (drag?.pointer === e.pointerId && e.pointerType === 'mouse' && !e.buttons) end();       // the button came up somewhere the page could not see
		if (!drag) { if (e.pointerType === 'mouse') { const g = under(e); layer.style.cursor = g ? CURSOR[g] : 'default'; } return; }
		if (e.pointerId !== drag.pointer) return;
		[drag.atX, drag.atY] = place(e); drag.keep = e.shiftKey; if (!drag.live && Math.hypot(drag.atX - drag.x, drag.atY - drag.y) < 3) return;
		drag.live = true; frameId ||= requestAnimationFrame(() => { frameId = 0; follow(); });
	});
	function follow() {
		const d = drag; if (!d?.live) return;
		const { W, H, r } = size(), kx = W / layer.clientWidth, ky = H / layer.clientHeight;
		// a crop pulled by hand stays large enough to take hold of again; the sliders go further down
		now = pull(d.from, d.grip, (d.atX - d.x) * kx, (d.atY - d.y) * ky, W, H, r || (d.keep ? d.from.w / d.from.h : 0), leastByHand(W, H, kx, ky));
		hold = holdOf(now, shot); draw(); tell();
	}
	function letGo(e: PointerEvent, keep: boolean) {
		const d = drag; if (!d || e.pointerId !== d.pointer) return;
		if (keep) { [d.atX, d.atY] = place(e); end(); } else undo();
	}
	/** The crop is let go where it is. */
	function end() { const d = drag; if (!d) return; follow(); drag = null; if (layer.hasPointerCapture(d.pointer)) layer.releasePointerCapture(d.pointer); if (d.live || timer) rest(); }
	/** The crop goes back to where it was before it was taken hold of. */
	function undo() { const d = drag; if (!d) return; drag = null; if (d.live) { hold = d.was; now = d.from; draw(); tell(); } if (d.live || timer) rest(); }
	layer.addEventListener('pointerup', (e) => letGo(e, true)); layer.addEventListener('pointercancel', (e) => letGo(e, false));

	// ---------- the keyboard ----------
	/** `typed`: the visitor used the keyboard last. `spent`: the Enter that is down has already opened or closed the layer, and its repeats press nothing until it is let go. */
	let typed = false, spent = false;
	addEventListener('keydown', (e) => { typed = true; if (!e.repeat) spent = false; else if (spent && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); } }, true);
	addEventListener('pointerdown', () => { typed = false; }, true);
	const WAYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
	box.addEventListener('keydown', (e) => {
		if (e.ctrlKey || e.metaKey || e.altKey) return;
		const { W, H, r } = size(), step = (v: number) => Math.max(1, Math.round(Math.min(0.01 * Math.max(W, H), 0.05 * v))), way = WAYS[e.key];
		if (e.key === 'Escape' || e.key === 'Enter') { if (e.repeat) { /* a key that is held down counts once */ } else if (!drag) api.done(); else if (e.key === 'Escape') undo(); }
		else if (drag) return;
		else if (way) move(!e.shiftKey ? pull(now, 'move', way[0] * step(W), way[1] * step(H), W, H, r) : way[0] ? sized(now, 'w', now.w + way[0] * step(W), W, H, r) : sized(now, 'h', now.h + way[1] * step(H), W, H, r));
		else if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '−') move(scaled(now, e.key === '+' || e.key === '=' ? 1 + step(W) / now.w : 1 - step(W) / now.w, W, H, r));
		else return;
		e.preventDefault(); e.stopPropagation();
	});
	new ResizeObserver(() => draw()).observe(layer);

	const made = (): Made | null => hold && { hold, lock, grids: [...grids.values()].map((g) => ({ ...g })) };
	function use(m: Made | null) { hold = m?.hold ?? null; lock = m?.lock ?? 'free'; grids.clear(); for (const g of m?.grids ?? []) grids.set(g.method, { ...g }); if (hold) now = pxOf(hold, shot, lock); }
	/** Brings the photo into view with the panel right under it, unless both are there. The place to go to is the top of the smallest box that holds both: the photo itself may stick to the edge of the screen. */
	function land() {
		const a = host.getBoundingClientRect(), b = panel.getBoundingClientRect(); if (a.top >= 0 && a.bottom <= innerHeight && b.top >= a.bottom - 1 && b.top <= innerHeight - 40) return;
		let top: HTMLElement = host; while (top.parentElement && (!top.contains(panel) || getComputedStyle(top).display === 'contents')) top = top.parentElement;
		scrollBy({ top: top.getBoundingClientRect().top - 12, behavior: 'instant' });       // at once, so the photo is not still on its way when a finger takes hold of the crop
	}
	const api: FreeCrop = {
		words: T, panel, open: () => opened, tag: () => (hold && !whole() ? tagOf(lock) : ''), lines: (o) => [...grids.values()].map((g) => gridPath(g, now.w / now.h, o)).join(''),
		rect: () => { if (!hold) return null; const { W, H } = size(); return toBox(now, W, H); },
		crops: () => { const r = api.rect(); return r && !whole() ? [{ method: 'even', spot: 'hand', rect: r, kept: (r[2] - r[0]) * (r[3] - r[1]), x: null, y: null, pin: [0.5, 0.5], cross: false }] : []; },
		start(s, from = null, shape = 'free', back) {
			shot = s; const { W, H } = size();
			if (from) { lock = shape; hold = holdOf(toPx(from.rect, W, H), shot); grids.clear(); if (GRIDS.includes(from.method)) grids.set(from.method, { method: from.method, fx: (from.x ?? 1) < 0.5, fy: (from.y ?? 1) < 0.5 }); }
			else if (!hold) { lock = 'free'; hold = holdOf({ x: 0, y: 0, w: W, h: H }, shot); }
			now = pxOf(hold, shot, lock); if (from) hold = holdOf(now, shot); first = mark(); same = from && back ? back : null; opened = spent = true; layer.hidden = panel.hidden = false; draw(); box.focus({ preventScroll: true }); speak(); changed(false); land();
		},
		turned(s) { if (s.w === shot.w && s.h === shot.h && s.turn === shot.turn) return; const all = !!hold && whole(); drag = null; shot = s; if (hold) { if (all) { const { W, H } = size(); hold = holdOf({ x: 0, y: 0, w: W, h: H }, shot); } now = pxOf(hold, shot, lock); draw(); } },
		done() {
			if (!opened) return;
			const at = document.activeElement, inside = layer.contains(at) || panel.contains(at), idle = untouched(), back = idle && mark() === first ? same : null;
			drag = same = null; clearTimeout(timer); timer = 0; opened = false; spent = true; layer.hidden = panel.hidden = true; if (idle) { if (back?.()) use(null); else if (whole()) hold = null; }
			changed(false);
			// the button under the photo that closed the layer is gone when there is no crop to change, and then the keyboard goes back to where it came from
			if (inside || (at !== document.activeElement && document.activeElement === document.body)) home()?.focus({ preventScroll: !typed });
		},
		clear() { const idle = opened && untouched(); api.done(); if (!hold) return; if (!idle) { spares.push(made()!); told = true; } use(null); },
		aside: () => spares.length > 0,
		back() { const m = spares.pop(); if (!m) return; if (hold && !untouched()) spares.unshift(made()!); told = false; same = null; use(m); if (opened) { draw(); speak(); } },
		news: () => { const s = told && api.aside() ? T.aside : ''; told = false; return s; },
		state: () => (hold || spares.length ? { now: made(), aside: [...spares] } : null),
		put(s, saved) { if (opened) api.done(); shot = s; told = false; spares = [...(saved?.aside ?? [])]; use(saved?.now ?? null); },
	};
	return api;
}
