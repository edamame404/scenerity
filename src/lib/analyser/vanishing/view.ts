// The place where lines meet, on the page: its buttons, its handle on the photo, and the lines the page draws. The finding is in find.ts, the geometry in grid.ts.
// Nothing is looked for and nothing is drawn until the visitor presses a button. The page's own list of straight lines is all that is read.
// The place is kept in shares of the photo as shot, so it goes with the photo when the photo is turned.
// The place the page found and the one the visitor marked are kept side by side and one of them is shown, so a new search takes neither away.
// While the part is closed nothing of it lies over the photo. The place itself stays, and so does a crop that is placed by it.
import { tipBox } from '../tip.ts';
import type { Lang } from '../../../i18n';
import { fromFrame, toFrame } from '../cut.ts';
import type { Seg } from '../lines.ts';
import { chooserText } from '../strings.ts';
import { findMeeting, whereIs, type Line, type XY } from './find.ts';
import { handleAt, onward, perspective, placeable, running } from './grid.ts';
import { vanishText, type VanishWords } from './strings.ts';

/** The open photo: its size and turn, its straight lines with the size of the copy they were measured on (null while it is being measured), and whether the whole photo is on screen and free for the handle. */
export interface PhotoNow { w: number; h: number; turn: number; lines: Seg[] | null; lw: number; lh: number; free: boolean }
/** Everything to keep with its photo. Plain data. `found` is the place the page found, `mine` the one the visitor marked, and `own` says that the visitor's is the one shown. */
export interface VanishSaved { found: XY | null; mine: XY | null; own: boolean; tried: boolean; lines: boolean; grid: boolean; steps: number }
/** A handle that moves less than this many screen pixels was only touched. */
const SLIP = 5;
export interface VanishView {
	words: VanishWords;
	/** The place in shares of the frame on screen, below 0 or above 1 when it lies outside. Null while there is none. */
	point(): XY | null;
	/** Whether a crop can be placed by it. */
	placeable(): boolean;
	/** What to draw over a frame of w by h: each path with its class. */
	paths(w: number, h: number): [d: string, cls: string][];
	/** Sets the buttons, the words and the handle again. The page calls it at the end of every redraw. */
	paint(): void;
	state(): VanishSaved | null;
	/** Another photo, with what was kept of it, or null for a new one. */
	put(saved: VanishSaved | null): void;
}

/** `stage` is the box of the photo and takes the handle; `host` takes the buttons. `now` tells about the open photo, or null. `changed` asks the page to draw again. `begins` runs when the visitor asks for a place, before anything is drawn: the page ends whatever else takes presses on the photo. */
export function vanishView(stage: HTMLElement, host: HTMLElement, lang: Lang, now: () => PhotoNow | null, changed: () => void, begins: () => void = () => {}): VanishView {
	const T = vanishText[lang === 'uk' ? 'uk' : 'en'], none = (): VanishSaved => ({ found: null, mine: null, own: false, tried: false, lines: true, grid: false, steps: 6 });
	let s = none(), looking = false, ticket = 0, frame = 0, spoken = 0, held: { id: number; x: number; y: number; from: XY; live: boolean } | null = null;
	/** What the last press led to, when the numbers alone do not say it. It goes when the place moves or the photo is turned. */
	let news: 'kept' | 'mineKept' | 'move' | null = null, turned = 0;
	/** The place that is shown. */
	const at = () => (s.own ? s.mine : s.found);
	function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, ...kids: (Node | string)[]) { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); e.append(...kids); return e; }
	const chip = (k: string, label: string, run: () => void) => { const b = el('button', { type: 'button', class: 'an-chip', 'data-k': k }, label); b.addEventListener('click', run); return b; };
	const slider = (k: string, label: string, lo: number, hi: number, moved: (v: number) => void) => {
		const input = el('input', { type: 'range', id: `an-${k}`, 'data-k': k, min: String(lo), max: String(hi), step: '1' }), says = el('span', { class: 'an-words', 'aria-hidden': 'true' }), box = el('div', { class: 'an-slide' }, el('label', { for: input.id }, label), says, input);
		input.addEventListener('input', () => moved(Number(input.value)));
		return { box, set(v: number, t: string) { if (Number(input.value) !== v) input.value = String(v); says.textContent = t; input.setAttribute('aria-valuetext', t); } };
	};
	const find = chip('vp-find', T.find, look), own = chip('vp-own', T.own, mark), away = chip('vp-off', T.remove, () => { ticket++; looking = false; news = null; s = none(); changed(); find.focus(); });
	const showLines = chip('vp-lines', T.lines, () => { s.lines = !s.lines; changed(); }), showGrid = chip('vp-grid', T.grid, () => { s.grid = !s.grid; changed(); });
	const status = el('p', { role: 'status' }), check = el('p', { class: 'an-small' }, T.check), across = slider('vp-x', T.across, -100, 200, (v) => go(v / 100, null)), down = slider('vp-y', T.down, -100, 200, (v) => go(null, v / 100)), parts = slider('vp-n', T.steps, 2, 12, (v) => { s.steps = v; soon(); });
	const small = (text: string) => el('p', { class: 'an-small' }, text), dragHelp = el('p', { class: 'an-small', id: 'an-vp-drag' }, T.drag), dragOut = small(T.dragOut), toCrop = small(''), gridBox = el('div', {}, el('p', { class: 'an-small' }, T.gridHow), parts.box), more = el('div', {}, el('div', { class: 'an-chips an-do' }, showLines, showGrid), gridBox, dragHelp, across.box, down.box, dragOut, toCrop);
	const box = el('details', { class: 'an-vp-box' }, el('summary', {}, T.title), tipBox(T.about, lang).box, el('div', { class: 'an-chips an-do' }, find, own, away), status, check, more); host.replaceChildren(box);
	box.addEventListener('toggle', () => { if (at() && now()) changed(); });
	const handle = el('button', { type: 'button', class: 'an-vp', 'data-k': 'vp', 'aria-describedby': 'an-vp-drag' }); handle.hidden = true; stage.append(handle);

	const shot = (p: XY): XY => { const o = now()!; return fromFrame(p, o.w, o.h, o.turn) as XY; }, here = (): XY | null => { const o = now(), p = at(); return p && o ? toFrame(p, o.w, o.h, o.turn) as XY : null; };
	const speaking = (o: PhotoNow, p: XY) => (o.lines ? running(o.lines, p, o.lw, o.lh) : []);
	/** Runs only on request: on photos it had not seen, about a fifth of the finds were lines that meet by chance. */
	function look() {
		const o = now(); if (!o || looking || (!o.lines && !(s.found && s.own))) return;
		begins(); news = null; if (s.found && s.own) { s.own = false; changed(); return; }
		looking = true; const me = ++ticket; changed();
		// a moment for the words to show, because the comparing takes up to a fifth of a second
		requestAnimationFrame(() => setTimeout(() => {
			if (me !== ticket) return; looking = false; const q = now(); if (!q?.lines) { paint(); return; }
			const m = findMeeting(q.lines, q.lw, q.lh); s.tried = true;
			if (m) { s.found = shot([m.x, m.y]); s.own = false; news = s.mine && 'mineKept'; } else if (at()) news = 'kept';
			changed();
		}));
	}
	/** The visitor's own place: the one marked before, or a new one in the middle of the photo. A place the page found stays the page's until the visitor moves it. */
	function mark() {
		if (!now()) return; begins(); ticket++; looking = false; news = null;
		if (s.mine && !s.own) { s.own = true; changed(); return; }
		if (!at()) { s.mine = shot([0.5, 0.5]); s.own = true; } else if (!s.own) news = 'move';
		changed(); handle.focus();
	}
	const within = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
	function go(x: number | null, y: number | null) { const p = here(); if (!p) return; s.mine = shot([x === null ? p[0] : within(x, -1, 2), y === null ? p[1] : within(y, -1, 2)]); s.own = true; news = null; soon(); }
	/** At most one redraw for each refresh of the screen, however fast the pointer is. */
	function soon() { frame ||= requestAnimationFrame(() => { frame = 0; if (now()) changed(); }); }
	handle.addEventListener('pointerdown', (e) => { const p = here(); if (e.button || !p) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY, from: p, live: false }; handle.setPointerCapture(e.pointerId); });
	handle.addEventListener('pointermove', (e) => {
		if (held?.id !== e.pointerId) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; if (!held.live && Math.hypot(dx, dy) < SLIP) return; held.live = true;
		// the place goes as far as the finger. From inside it stops at the edge of the photo, and from outside, where the handle waits at the edge, it can come in or go further out
		const b = stage.getBoundingClientRect(), to = (v: number, d: number) => within(v + d, v < 0 ? -1 : 0, v > 1 ? 2 : 1); go(to(held.from[0], dx / b.width), to(held.from[1], dy / b.height));
	});
	for (const type of ['pointerup', 'pointercancel'] as const) handle.addEventListener(type, () => { held = null; });
	handle.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); own.focus(); return; }
		const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, XY>)[e.key], p = here(); if (!d || !p || e.ctrlKey || e.metaKey || e.altKey) return;
		e.preventDefault(); e.stopPropagation(); const k = e.shiftKey ? 0.05 : 0.005; go(p[0] + d[0] * k, p[1] + d[1] * k);
	});

	function paint() {
		const o = now(), p = here(), on = p && o ? speaking(o, p).length : 0; if (o && o.turn !== turned) { news = null; turned = o.turn; }
		find.textContent = s.found && s.own ? T.again : T.find; find.setAttribute('aria-disabled', String(looking || (!o?.lines && !(s.found && s.own)))); own.textContent = s.mine && !s.own ? T.back : T.own; away.hidden = !p; more.hidden = !p; gridBox.hidden = !s.grid;
		showLines.setAttribute('aria-pressed', String(s.lines)); showGrid.setAttribute('aria-pressed', String(s.grid)); parts.set(s.steps, T.stepsNow(s.steps));
		handle.hidden = !p || !o?.free || !box.open; dragHelp.hidden = !o?.free;
		if (p) {
			const c = handleAt(p), side = whereIs(...p), words = placeable(p) ? T.targetHow(chooserText(lang).target) : T.targetNot;
			dragOut.hidden = side === 'inside' || !o?.free; if (toCrop.textContent !== words) toCrop.textContent = words;
			handle.style.left = `${c[0] * 100}%`; handle.style.top = `${c[1] * 100}%`; handle.dataset.where = side; handle.setAttribute('aria-label', `${T.handle}. ${T.at(...p)}`);
			across.set(Math.round(p[0] * 100), `${Math.round(p[0] * 100)}%`); down.set(Math.round(p[1] * 100), `${Math.round(p[1] * 100)}%`);
		}
		// while the place moves the words wait, so a screen reader hears them once and the sliders under them stay where they are
		const says = looking ? T.looking : !p ? (s.tried ? T.none : '') : o?.lines ? [(news === 'kept' || news === 'move') && T[news], (s.own ? T.yours : news === 'kept' ? T.still : T.found)(on), T.where[whereIs(...p)], T.at(...p), news === 'mineKept' && T.mineKept].filter(Boolean).join(' ') : status.textContent!;
		const tell = () => { if (status.textContent !== says) status.textContent = says; if (!p || o?.lines) check.hidden = !on; };
		clearTimeout(spoken); if (looking || !p) tell(); else spoken = window.setTimeout(tell, 250);
	}
	return {
		words: T, point: here, placeable: () => { const p = here(); return !!p && placeable(p); }, paint,
		paths(w, h) {
			const o = now(), p = here(); if (!o || !p || !box.open) return [];
			const d = (l: Line[]) => l.map((q) => `M${(q[0] * w).toFixed(1)} ${(q[1] * h).toFixed(1)}L${(q[2] * w).toFixed(1)} ${(q[3] * h).toFixed(1)}`).join(''), out: [string, string][] = [];
			if (s.grid) { const wide = stage.clientWidth || 800, g = perspective(p, s.steps, wide, wide * h / w); out.push([d([...g.frames, ...g.rays]), 'an-rule']); }
			if (s.lines && o.lines) { const l = speaking(o, p).map((i) => o.lines![i]); out.push([d(l.map((q) => onward(q, p, o.lw, o.lh)).filter((q) => q !== null)), 'an-rule an-vp-ray'], [d(l.map((q): Line => [q[0] / o.lw, q[1] / o.lh, q[2] / o.lw, q[3] / o.lh])), 'an-vp-line']); }
			return out.filter((x) => x[0]);
		},
		state: () => (at() || s.tried ? { ...s } : null),
		put(saved) { ticket++; looking = false; held = null; news = null; clearTimeout(spoken); status.textContent = ''; check.hidden = true; handle.hidden = true; s = saved ? { ...saved } : none(); },
	};
}
