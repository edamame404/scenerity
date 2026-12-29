// The part of the page called Light and colour. The visitor moves sliders, sees the photo change at once, reads what each change costs, and can take every step back.
// The rule of the app holds here too: everything starts at 0, which is the photo as shot. The page suggests no value and marks none, and the photo as shot is one press away.
// White balance is a part of its own (whitebalance-part.ts). Its result goes into the same calculation: while light or colour is changed, this part works out the picture from the photo as shot and both sets of settings.
// page.ts asks this part for the picture to draw, the settings to save with and the second set of numbers. Nothing is worked out before the visitor opens the part or moves something.
import { tipBox } from '../tip.ts';
import type { Lang } from '../../../i18n';
import type { Box, Tone } from '../core.ts';
import { canvas, pieceOf, singlePixels, together, type Opened } from '../cut.ts';
import type { Rgb } from '../maps.ts';
import { CURVE_AT, curveOf, isStraight, straight, type Point } from '../shared/tone.ts';
import type { Page as BalancePage, Tools } from '../whitebalance-part.ts';
import { farWhile } from '../whitebalance-far.ts';
import type { BalanceSettings } from '../whitebalance-read.ts';
import { adjust, isPlain, LOOK_RANGE, plain, surroundings, type Around, type Look } from './adjust.ts';
import { beforeCurve, measure } from './facts.ts';
import { BANDS, ZONE_KNOBS, type Band } from './colours.ts';
import { add, begin, canRedo, canUndo, clear, lookOf, reason, REASON_MAX, redo, replaced, stepsOf, toggle, undo, type Change, type History, type Origin, type Step } from './steps.ts';
import { matchPart, type MatchPage } from './match-part.ts';
import { dropPreset, keepPreset, NAME_MAX, onPresets, readPresets, sameName, tidy, type Preset } from './presets.ts';
import { editText, type Control, type Measured, type Slider } from './strings.ts';

type XY = [x: number, y: number];
export type { History, Change };
/** Another photo of the list: `has` says that it has settings of its own in this part. */
export interface Other { key: number; name: string; has: boolean }
/** What this part asks of the page, besides what the white balance asks too. `swap`: light and colour began to differ from the photo as shot, or no longer do, so the other part draws or rests.
 *  `centre` is where the window at full size starts, in shares of the photo as shot, and null while the photo is being measured. `copy` gives a change to other photos. */
export interface Page extends Omit<BalancePage, 'mixed'> { swap(): void; balance(): BalanceSettings; setBalance(s: BalanceSettings): void; centre(): XY | null; others(): Other[]; copy(keys: number[], set: Change): void; list: Pick<MatchPage, 'glance' | 'things' | 'thingsDone' | 'fileOf' | 'open' | 'keptOf' | 'lookOf' | 'match' | 'matched' | 'unmatch' | 'save' | 'halt'> }

const SMALL = 480, SKETCH = 1200, DRAFT = 640, CARD = 700;      // long sides: the grid of single pixels that is counted, the copy that follows a moving slider, the one for a slow device, and the one the small pictures are cut from
const THUMB = 220;       // long side of the small picture of a preset
const SLOW = 60, REST = 200, HOLD = 280, DOUBLE = 500;         // ms: a sketch that takes longer is made smaller; a slider that has come to rest; a press on “Before” that is held; the second half of a double click
const MARGIN = 32;       // the window at full size is read with this many more pixels on each side, for sharpness and noise reduction
const GROUPS: [name: 'light' | 'colour' | 'detail' | 'finish', sliders: Slider[]][] = [['light', ['exposure', 'brightness', 'contrast', 'highlights', 'shadows']], ['colour', ['saturation', 'vibrance']], ['detail', ['sharpness', 'definition', 'noise']], ['finish', ['vignette', 'grain']]];
const within = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v)), same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const svg = (tag: string, props: Record<string, string | number>) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v)); return e; };

export function editPart(box: HTMLDetailsElement, lang: Lang, { el, fill, slider, tell }: Tools, page: Page) {
	const E = editText(lang === 'uk' ? 'uk' : 'en'), part = <T extends Element = HTMLElement>(s: string) => box.querySelector<T>(s)!, small = (words: string) => el('p', { class: 'an-small' }, words);
	/** `steps` is what is kept with the photo, and `live` what the sliders show; they differ only while a slider is on its way. */
	let photo: Opened | null = null, measured: Rgb | null = null, own = true, steps = begin(), live = plain(), built = false;
	let kept: { turn: number; rect: Box } = { turn: 0, rect: [0, 0, 1, 1] };
	const all = () => together(live, page.balance())!, on = () => !isPlain(live);

	// ---------- the picture ----------
	/** `picture` is null while light and colour are as shot. It is a quick sketch first, and `exact` a moment later. */
	let picture: HTMLCanvasElement | null = null, balanceOf = '', exact = true, tone: Tone | null = null, before = false, was = false, job = 0, timer = 0, frame = 0, cost = 0, drew = 0, beside = 0, busy = false, wanted = false, full: HTMLCanvasElement | null = null;
	/** Copies of the photo as shot whose pixels can be read, by their long side. Only small ones are kept, because a phone has room for only a few large pictures. */
	const copies = new Map<number, { g: CanvasRenderingContext2D; from: ImageData }>();
	function copyOf(long: number) {
		let c = copies.get(long); if (c) return c;
		const { view } = photo!, k = Math.min(1, long / Math.max(view.width, view.height)), g = canvas(view.width * k, view.height * k).getContext('2d', { willReadFrequently: true })!;
		g.imageSmoothingQuality = 'high'; g.drawImage(view, 0, 0, g.canvas.width, g.canvas.height); copies.set(long, c = { g, from: g.getImageData(0, 0, g.canvas.width, g.canvas.height) }); return c;
	}
	function free() { for (const c of copies.values()) c.g.canvas.width = 0; copies.clear(); if (full) full.width = 0; full = null; flatOf = ''; }
	const placeOf = (k: number) => ({ w: photo!.w, h: photo!.h, x: 0, y: 0, k, kept });
	/** What the definition has to know, kept for as long as the settings stay the same. */
	let near: Around | null = null, nearOf = '';
	const around = (l: Look) => { if (!l.definition) return null; const k = JSON.stringify(l); if (k !== nearOf) { nearOf = k; near = surroundings(measured!, l); } return near; };
	/** Works a copy out on the page itself. Sharpness and noise reduction are left out: they change single pixels of the original, which a small copy does not show, and they take the longest. */
	function quick(long: number, l: Look) { const { g, from } = copyOf(long), im = new ImageData(from.data.slice(), from.width); adjust({ w: im.width, h: im.height, d: im.data }, { ...l, sharpness: 0, noise: 0 }, placeOf(im.width / photo!.w), around(l)); g.putImageData(im, 0, 0); return g.canvas; }
	/** Works out the picture for the settings in force: a sketch at once, the exact one in the worker after `wait` ms. `cost` is the time a move takes with a sketch of full size, and `beside` the part of it that goes into the window, the counting and the curve. */
	function redraw(wait: number) {
		const is = on(); job++; wanted = false; clearTimeout(timer); tone = null; balanceOf = JSON.stringify(page.balance()); if (is !== was) { was = is; page.swap(); }
		if (!is) { free(); picture = null; exact = true; } else {
			const long = cost > SLOW ? DRAFT : SKETCH, t = performance.now(); picture = quick(long, all()); drew = performance.now() - t; cost = drew * (long === DRAFT ? (SKETCH / DRAFT) ** 2 : 1) + beside; exact = false;
			timer = window.setTimeout(() => void finish(), wait);
		}
		count();
	}
	/** Only one exact picture is worked out at a time. When the settings have changed meanwhile, the next one starts with the newest settings, and those in between are never worked out. */
	async function finish() {
		if (busy) { wanted = true; return; } busy = true; const me = job;
		const { view } = photo!; full ??= canvas(view.width, view.height); const g = full.getContext('2d', { willReadFrequently: true })!; g.clearRect(0, 0, view.width, view.height); g.drawImage(view, 0, 0);
		try { const done = await farWhile(() => me === job, 'finish', g.getImageData(0, 0, view.width, view.height).data, view.width, view.height, all(), placeOf(view.width / photo!.w), measured!); busy = false; if (me !== job) { next(); return; } g.putImageData(new ImageData(done.px, view.width), 0, 0); picture = g.canvas; exact = true; tone = done.tone; page.changed(); paintPresets(); }
		catch { busy = false; if (me !== job) { next(); return; } keepLive(); go(canUndo(steps) ? undo(steps) : clear(steps), E.said.failed); }
	}
	const next = () => { if (wanted) { wanted = false; void finish(); } };
	/** The picture without its vignette, for the small pictures of other crops: the vignette belongs to the crop that is chosen. */
	let flat: HTMLCanvasElement | null = null, flatOf = '';
	function plainEdges() { if (!live.vignette) return picture!; const l = { ...all(), vignette: 0 }, k = JSON.stringify(l); if (k !== flatOf) { flat = quick(CARD, l); flatOf = k; } return flat!; }

	// ---------- what it costs ----------
	let singles: Rgb | 'asked' | 'failed' | null = null, facts: Measured | null = null;
	/** Counts white, black and what became paler, on single pixels of the file at full size. The file is read for that once, when the part is open or something was moved. */
	function count() {
		facts = null; if (!photo || !box.open) return;
		if (!singles) { const p = photo; singles = 'asked'; void singlePixels(p.blob, SMALL).catch(() => 'failed' as const).then((got) => { if (p === photo) { singles = got; count(); paintFacts(); } }); }
		if (typeof singles === 'object') { const l = all(); facts = measure(singles!, photo.w, photo.h, l, around(l)); }
	}

	// ---------- changing ----------
	const show = () => { const words = E.said; if (before) { before = false; tell(words.after); } };
	/** A slider is on its way. The photo follows with the next frame, and the rest of the page when the slider rests. */
	function move(set: Change) { said = ''; if (before) before = false; live = { ...live, ...set }; frame ||= requestAnimationFrame(follow); paintNow(); }
	function follow() { frame = 0; const off = was, t = performance.now(); drew = 0; redraw(REST); paintNow(); beside = performance.now() - t - drew; if (on()) page.draw(); else if (off) page.changed(); }
	/** Whatever the sliders show becomes a step, also when the end of a move got lost. */
	function keepLive() { if (frame) { cancelAnimationFrame(frame); follow(); } const l = lookOf(stepsOf(steps)), set = Object.fromEntries((Object.keys(l) as (keyof Look)[]).filter((k) => !same(l[k], live[k])).map((k) => [k, live[k]])) as Change; if (Object.keys(set).length) steps = add(steps, set); }
	/** The slider was let go: the change becomes a step, and screen readers hear what it does. */
	function settle(k: Control) {
		if (frame) { cancelAnimationFrame(frame); follow(); } const old = lookOf(stepsOf(steps)); keepLive(); paint(); if (same(old[k], live[k])) return;
		const words = E.steps.toldLong(E.controls[k].name, says(k, old), says(k, live)); tell(facts ? E.said.step(words, facts) : `${words}.`);
	}
	/** Puts another state of the list on the photo. */
	function go(to: History, words: string) { if (frame) { cancelAnimationFrame(frame); frame = 0; } steps = to; live = lookOf(stepsOf(to)); before = false; redraw(0); paint(); page.changed(); tell(words); }
	function reset(k: Control) { keepLive(); const to = add(steps, { [k]: plain()[k] } as Change, { within: 0 }); if (to !== steps) go(to, E.said.reset(E.controls[k].name)); }
	const back = () => { keepLive(); if (canUndo(steps)) go(undo(steps), E.said.undone); else tell(E.said.nothingBack); }, forth = () => { keepLive(); if (canRedo(steps)) go(redo(steps), E.said.redone); else tell(E.said.nothingForward); };
	const wipe = () => { keepLive(); go(clear(steps), E.said.cleared); };
	/** Something differs from the photo as shot: light, colour or the white balance. */
	const differs = () => on() || !!page.balance();
	/** Shows the colours as shot for a while, without the white balance too. The settings stay. */
	function look(v: boolean) { if (v === before) return; if (v && !differs()) { tell(E.said.nothingBefore); return; } before = v; paintBar(); page.draw(); tell(v ? E.said.before : E.said.after); }

	// ---------- words ----------
	const heights = (c: Point[]) => five(c).map(([, y]) => Math.round(y * 100)), says = (k: Control, l: Look) => (k === 'curve' ? E.curveAt(heights(l.curve)) : E.value(k, l[k]));
	/** The controls a step changed, each with its number before and after. */
	const told = (s: Step, old: Look) => (Object.keys(s.set) as Control[]).filter((k) => !same(old[k], s.set[k]) || !s.copied).map((k) => E.steps.told(E.controls[k].name, says(k, old), says(k, { ...old, ...s.set }))).join('; ');

	// ---------- the curve ----------
	const five = (c: Point[]): Point[] => (isStraight(c) ? straight() : c);
	function bend(i: number, y: number) { const c = five(live.curve).map(([a, b]): Point => [a, b]); c[i][1] = within(Math.round(y * 100) / 100, 0, 1); move({ curve: c }); }
	let line: SVGElement[] = [], knobs: SVGElement[][] = [], hist: SVGElement;
	function drawCurve() {
		const f = isStraight(live.curve) ? (x: number) => x : curveOf(live.curve), d = Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${i} ${(100 - 100 * f(i / 100)).toFixed(2)}`).join(''); for (const p of line) p.setAttribute('d', d);
		heights(live.curve).forEach((v, i) => { for (const c of knobs[i]) c.setAttribute('cy', String(100 - v)); points[i].set(v, String(v)); });
		if (typeof singles === 'object' && singles && photo && part<HTMLDetailsElement>('.an-ed-more').open) { const b = beforeCurve(singles, photo.w, photo.h, all()), top = Math.max(...b.slice(1, 63), 1); hist.setAttribute('d', `M0 100${b.map((v, i) => { const y = (100 - Math.min(1, v / top) * 92).toFixed(1); return `L${(i * 100 / 64).toFixed(2)} ${y}L${((i + 1) * 100 / 64).toFixed(2)} ${y}`; }).join('')}L100 100Z`); }
	}
	function makeCurve() {
		const g = svg('svg', { viewBox: '0 0 100 100', class: 'an-ed-curve', role: 'img', 'aria-label': E.graph }); hist = svg('path', { class: 'an-ed-hist' }); line = [svg('path', { class: 'an-ed-halo' }), svg('path', { class: 'an-ed-curved' })];
		g.append(hist, svg('path', { class: 'an-ed-grid', d: 'M25 0V100M50 0V100M75 0V100M0 25H100M0 50H100M0 75H100' }), ...line);
		knobs = CURVE_AT.map((x, i) => {
			const dot = svg('circle', { cx: x * 100, r: 2.4, class: 'an-ed-dot' }), hit = svg('circle', { cx: x * 100, r: 9, class: 'an-ed-hit' }); g.append(dot, hit);
			hit.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); hit.setPointerCapture(e.pointerId); });
			hit.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });       // browsers ignore touch-action on a shape inside an SVG and would scroll the page under the finger
			hit.addEventListener('pointermove', (e) => { if (!hit.hasPointerCapture(e.pointerId)) return; const r = g.getBoundingClientRect(); bend(i, 1 - (e.clientY - r.top) / r.height); });
			for (const end of ['pointerup', 'pointercancel'] as const) hit.addEventListener(end, () => settle('curve')); return [dot, hit];
		});
		return g;
	}

	// ---------- the window at full size ----------
	/** `spot` is the place it shows, in shares of the photo as shot. `piece` holds the pixels of the file there, with a margin around them. */
	/** `reading` says that a piece is on its way. Every request has a number of its own (`asked`), which only grows, so a late answer is never taken for a newer one, also after a change of the photo. */
	let spot: XY | null = null, piece: { im: ImageData; x: number; y: number; w: number; h: number; left: number; top: number } | null = null, asks = false, pressedAt = -Infinity, seen = false, reading = false, asked = 0, later = 0, lost = false;
	/** The corner and the size of the window in pixels of the photo. One pixel of the photo is one pixel of the page. Its height comes from edit.css, where it is kept free from the start, so nothing moves when the piece arrives. */
	function frameNow() { const { w: W, h: H } = photo!, w = Math.min(W, within(Math.floor((part('.an-ed-pieces').clientWidth - 12) / 2), 60, 360)), h = Math.min(H, part('.an-ed-pieces canvas').clientHeight || 150); return { w, h, x: Math.round(within(spot![0] * W - w / 2, 0, W - w)), y: Math.round(within(spot![1] * H - h / 2, 0, H - h)) }; }
	/** Reads the piece when the window is on the screen for the first time, and after that whenever its place changes. */
	function want() { if (built && box.open && seen && photo && !piece && !reading && !lost) { if (!spot && !(spot = page.centre())) return; void read(); } }
	async function read() {
		const me = ++asked, p = photo!, { x, y, w, h } = frameNow(), left = Math.max(0, x - MARGIN), top = Math.max(0, y - MARGIN); lost = false; reading = true; paintWindow();
		try { const im = await pieceOf(p.blob, left, top, Math.min(p.w, x + w + MARGIN) - left, Math.min(p.h, y + h + MARGIN) - top); if (me !== asked || p !== photo) return; piece = { im, x, y, w, h, left, top }; } catch { if (me !== asked || p !== photo) return; piece = null; lost = true; }
		reading = false; paintWindow(); page.draw();
	}
	function goTo(p: XY, wait = 0) { spot = p; clearTimeout(later); asked++; reading = true; later = window.setTimeout(() => void read(), wait); paintWindow(); page.draw(); }
	/** Draws the two pictures of the window and its words. Off the screen the pictures wait, and are drawn when the window comes back. */
	function paintWindow() {
		const [a, b] = box.querySelectorAll<HTMLCanvasElement>('.an-ed-pieces canvas');
		if (piece && seen) {
			const { im, x, y, w, h, left, top } = piece, after = new ImageData(im.data.slice(), im.width), l = all(); if (!isPlain(l)) adjust({ w: im.width, h: im.height, d: after.data }, l, { ...placeOf(1), from: [left, top] }, around(l));
			for (const [c, d] of [[a, im], [b, after]] as const) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.getContext('2d')!.putImageData(d, left - x, top - y); }
		} else if (!piece) for (const c of [a, b]) c.width = c.width;
		if (spot && photo) { across.set(Math.round(spot[0] * 100), `${Math.round(spot[0] * 100)}%`); down.set(Math.round(spot[1] * 100), `${Math.round(spot[1] * 100)}%`); }
		const words = asks ? E.full.asks : lost ? E.full.failed : !spot ? '' : reading && !piece ? E.full.working : E.full.at(...spot), says = part('.an-ed-at'); if (says.textContent !== words) says.textContent = words;
		const b1 = part('[data-k="ed-place"]'); b1.textContent = asks ? E.full.stop : E.full.choose;
	}
	function ask() { if (asks) { stop(); return; } asks = true; paintWindow(); page.asks(); tell(E.full.asks); }
	function stop() { if (!asks) return; const lost = (document.activeElement as HTMLElement | null)?.dataset.k === 'ed-stop'; asks = false; paintWindow(); page.asks(); if (lost) part('[data-k="ed-place"]').focus({ preventScroll: true }); tell(E.full.stopped); }
	/** A press on the photo while the visitor chooses the place. When the window is not in view as a whole, the page scrolls until it stands under the photo and the buttons. */
	function press(p: XY) { asks = false; pressedAt = performance.now(); page.asks(); goTo([within(p[0], 0, 1), within(p[1], 0, 1)]); tell(E.full.at(...spot!)); requestAnimationFrame(() => requestAnimationFrame(bringWindow)); }       // the place of the photo has its new height by then
	function bringWindow() { const r = part('.an-ed-pieces').getBoundingClientRect(), top = parseFloat(getComputedStyle(part('.an-ed-near')).scrollMarginTop) || 0; if (r.top < top - 1 || r.bottom > innerHeight) part('.an-ed-near').scrollIntoView({ block: 'start' }); }

	// ---------- on the page ----------
	const sliders = new Map<Slider, ReturnType<Tools['slider']>>(); let points: ReturnType<Tools['slider']>[] = [], across: ReturnType<Tools['slider']>, down: ReturnType<Tools['slider']>;
	const chip = (k: string, label: string, run: (e: MouseEvent) => void, more: Record<string, unknown> = {}) => el('button', { type: 'button', class: 'an-chip', 'data-k': k, onclick: run, ...more }, label);
	/** What a control does and what it costs, behind a small line, with the button that puts it back to 0. */
	const foot = (k: Control) => el('div', { class: 'an-ed-foot' }, chip(`ed-0-${k}`, E.bar.reset, () => reset(k), { 'aria-label': k === 'curve' ? `${E.bar.reset}: ${E.bar.curveOf}` : E.bar.resetOf(E.controls[k].name) }),
		el('details', {}, el('summary', { 'aria-label': E.aboutOf(E.controls[k].name) }, E.about), el('p', {}, E.controls[k].does), el('p', {}, el('b', {}, `${E.costs}: `), E.controls[k].costs)));
	const fold = (cls: string, title: string, ...kids: Parameters<Tools['el']>[2][]) => el('details', { class: `an-ed-fold ${cls}` }, el('summary', {}, title), ...kids);
	/** Builds the part when it is opened for the first time. The sliders are made once and only set after that. */
	function build() {
		built = true; const peek = chip('ed-before', E.bar.before, () => { if (held) held = false; else look(!before); }, { 'aria-pressed': 'false' }); let held = false, hold = 0;
		// a short press switches the photo as shot on or off; a press that is held shows it until it ends
		peek.addEventListener('pointerdown', () => { held = false; clearTimeout(hold); if (!before) hold = window.setTimeout(() => { held = true; look(true); }, HOLD); });
		for (const end of ['pointerup', 'pointercancel', 'pointerleave']) peek.addEventListener(end, () => { clearTimeout(hold); if (held && before) { look(false); if (end !== 'pointerup') held = false; } });
		peek.addEventListener('contextmenu', (e) => { if (held) e.preventDefault(); });
		// the window stays in view for as long as the sliders of Detail and Finish pass by, so both are the children of one box
		const group = (g: (typeof GROUPS)[number][0]) => el('div', { class: `an-ed-group an-ed-${g}`, role: 'group', 'aria-label': E.groups[g] }, el('h3', {}, E.groups[g])), window1 = [el('div', { class: 'an-ed-pieces' }, ...[E.full.before, E.full.after].map((t) => el('figure', {}, el('canvas', { role: 'img', 'aria-label': E.full.picture(t) }), el('figcaption', {}, t)))), el('p', { class: 'an-small an-ed-at' }), el('div', { class: 'an-chips' }, chip('ed-place', E.full.choose, ask)), el('div', { class: 'an-ed-where', role: 'group', 'aria-label': E.full.title })];
		const F = E.facts, table = el('table', {}, el('thead', {}, el('tr', {}, ...[F.what, F.shot, F.now].map((t) => el('th', { scope: 'col' }, t)))), el('tbody', {}, ...(['white', 'black', 'paler', 'greys', 'jump'] as const).map((k) => el('tr', { 'data-row': k }, el('th', { scope: 'row' }, F[k]), el('td', {}), el('td', {})))));
		part('.an-ed-host').append(
			el('div', { class: 'an-ed-bar an-chips' }, chip('ed-undo', E.bar.undo, back), chip('ed-redo', E.bar.redo, forth), peek), el('div', { class: 'an-chips an-ed-all' }, chip('ed-clear', E.bar.clear, wipe)), el('p', { class: 'an-ed-line an-small' }), el('p', { class: 'an-small an-ed-site' }, E.page.site),
			fold('an-ed-presets', E.presets.title, tipBox(E.presets.line, lang).box, el('div', { class: 'an-ed-save' }, el('label', { for: 'an-ed-pname', class: 'an-small' }, E.presets.name), nameBox, el('label', { class: 'an-also an-ed-pwb' }, withBalance, el('span', {}, E.presets.balance, el('span', { class: 'an-small' }, ` ${E.presets.balanceNote}`))), el('div', { class: 'an-chips' }, chip('ed-psave', E.presets.save, savePreset)), el('p', { class: 'an-small an-ed-pnote' })), el('div', { class: 'an-ed-plist' }), tipBox(E.presets.kept, lang).box),
				group('light'), group('colour'),
			fold('an-ed-zones', E.parts.zones, tipBox(E.parts.zonesLine, lang).box, el('div', { class: 'an-ed-zone' })),
			fold('an-ed-bands', E.parts.bands, tipBox(E.parts.bandsLine, lang).box, el('div', { class: 'an-chips an-ed-hues', role: 'group', 'aria-label': E.parts.which }, ...BANDS.map((b) => chip(`ed-b-${b}`, '', () => { band = b; paintBands(); }))), ...BANDS.map((b) => el('div', { class: `an-ed-band an-ed-b-${b}`, role: 'group', 'aria-label': E.parts.names[b] }))),
			el('h3', { class: 'an-ed-full' }, E.full.title), tipBox(E.full.line, lang).box, el('div', { class: 'an-ed-near' }, ...window1, group('detail'), group('finish')),
			fold('an-ed-more', E.groups.more, el('div', { class: 'an-ed-ends', role: 'group', 'aria-label': `${E.controls.white.name}, ${E.controls.black.name}` }), el('div', { class: 'an-ed-bend', role: 'group', 'aria-label': E.controls.curve.name }, el('h4', {}, E.controls.curve.name), foot('curve'), makeCurve() as unknown as HTMLElement)),
			fold('an-ed-costs', F.title, el('div', { class: 'an-ed-table' }, table), small(F.lost), small(F.bits)),
			fold('an-ed-steps', E.steps.title, el('p', { class: 'an-small an-ed-none' }, E.steps.none), el('ol', {}), small(E.steps.order), small(E.steps.kept)),
			matching.box,
			fold('an-ed-copy', E.copy.title, small(E.copy.line), el('div', { class: 'an-ed-photos' }), small(E.copy.differ)));
		const make = (where: string, k: Slider) => { const s = slider(where, `ed-${k}`, E.controls[k].name, LOOK_RANGE[k], (v) => move({ [k]: v })); s.input.addEventListener('change', () => settle(k)); s.box.append(foot(k)); sliders.set(k, s); };
		for (const [g, list] of GROUPS) for (const k of list) make(`.an-ed-${g}`, k); for (const k of ['white', 'black'] as const) make('.an-ed-ends', k); for (const k of ZONE_KNOBS) make('.an-ed-zone', k); for (const b of BANDS) for (const w of ['Hue', 'Sat', 'Light'] as const) make(`.an-ed-b-${b}`, `${b}${w}`);
		points = CURVE_AT.map((x, i) => { const s = slider('.an-ed-bend', `ed-c${i}`, `${E.points[i]} (${x * 100})`, [0, 100, 1], (v) => bend(i, v / 100)); s.input.addEventListener('change', () => settle('curve')); return s; });
		across = slider('.an-ed-where', 'ed-x', E.full.across, [0, 100, 1], (v) => goTo([v / 100, spot?.[1] ?? 0.5], 150)); down = slider('.an-ed-where', 'ed-y', E.full.down, [0, 100, 1], (v) => goTo([spot?.[0] ?? 0.5, v / 100], 150));
		part('.an-ed-more').addEventListener('toggle', drawCurve); part('.an-ed-presets').addEventListener('toggle', () => { shown = ''; paintPresets(); }); onPresets(paintPresets); part('.an-ed-copy').addEventListener('toggle', () => { listed = ''; paintCopy(); });
		new IntersectionObserver((list) => { const v = list[list.length - 1].isIntersecting; if (v === seen) return; seen = v; if (v) paintWindow(); want(); if (photo && box.open) page.draw(); }).observe(part('.an-ed-pieces'));
		let wide = 0, tall = 0; new ResizeObserver(() => { const { clientWidth: w, clientHeight: h } = part('.an-ed-pieces'); if (w && (Math.abs(w - wide) > 8 || h !== tall)) { const first = !wide; wide = w; tall = h; if (!first && piece) void read(); } }).observe(part('.an-ed-pieces'));
		// what stays in view above the sliders: the photo (page.ts), this row of buttons, then the window
		const above = new ResizeObserver(() => { for (const [v, s] of [['--ed-bar', '.an-ed-bar'], ['--ed-window', '.an-ed-pieces']]) { const h = part(s).offsetHeight; if (h) box.style.setProperty(v, `${h}px`); } }); for (const s of ['.an-ed-bar', '.an-ed-pieces']) above.observe(part(s));
		box.addEventListener('keydown', (e) => { if (!(e.ctrlKey || e.metaKey) || e.altKey || (e.target as Element).closest('textarea')) return; const k = e.key.toLowerCase(), f = k === 'z' ? (e.shiftKey ? forth : back) : k === 'y' && e.ctrlKey ? forth : null; if (f) { e.preventDefault(); f(); } });
	}
	const idle = (k: string, v: boolean) => part(`[data-k="${k}"]`).setAttribute('aria-disabled', String(v));       // a button with nothing to do stays in reach of the keyboard, so the focus is never lost
	function paintBar() { idle('ed-undo', !canUndo(steps)); idle('ed-redo', !canRedo(steps)); idle('ed-clear', !on() && !stepsOf(steps).length); idle('ed-before', !before && !differs()); part('[data-k="ed-before"]').setAttribute('aria-pressed', String(before)); paintSave(); }
	function paintFacts() {
		if (!built || !box.open) return; const F = E.facts, m = facts, line = part('.an-ed-line'), words = m ? F.line(m) : ''; if (line.textContent !== words) line.textContent = words;
		const cells: Record<string, [string, string]> = m ? { white: [E.pct(m.white[0]), E.pct(m.white[1])], black: [E.pct(m.black[0]), E.pct(m.black[1])], paler: [E.pct(0), E.pct(m.paler)], greys: ['256', String(m.greys)], jump: ['1', String(m.jump)] } : {};
		for (const r of box.querySelectorAll<HTMLElement>('[data-row]')) { const c = cells[r.dataset.row!] ?? ['', '']; r.children[1].textContent = c[0]; r.children[2].textContent = c[1]; }
		drawCurve();
	}
	/** The colour whose three sliders are shown. A dot marks the colours that were changed, and screen readers hear it. */
	let band: Band = 'red';
	function paintBands() { for (const b of BANDS) { const c = part(`[data-k="ed-b-${b}"]`), is = (['Hue', 'Sat', 'Light'] as const).some((w) => live[`${b}${w}`]), name = E.parts.names[b]; c.setAttribute('aria-pressed', String(b === band)); const words = is ? `${name} •` : name; if (c.textContent !== words) c.textContent = words; c.setAttribute('aria-label', is ? E.parts.moved(name) : name); part(`.an-ed-b-${b}`).hidden = b !== band; } }
	/** What follows a slider while it moves. */
	function paintNow() { if (!built || !box.open) return; for (const [k, s] of sliders) { s.set(live[k], E.value(k, live[k])); idle(`ed-0-${k}`, !live[k]); } idle('ed-0-curve', isStraight(live.curve)); paintBands(); paintBar(); if (!frame) { paintFacts(); paintWindow(); } else drawCurve(); }
	function paint() { if (!photo || !box.open) return; if (!built) build(); part('.an-ed-site').hidden = own; paintNow(); paintSteps(); paintPresets(); paintCopy(); matching.paint(); want(); }

	// ---------- the steps ----------
	let drawn = '';
	function paintSteps() {
		const list = stepsOf(steps), like = `${photo!.name}|${JSON.stringify(list.map(({ id, on, set }) => [id, on, set]))}`; if (like === drawn) return; drawn = like; part('.an-ed-none').hidden = !!list.length;
		fill('.an-ed-steps ol', ...list.map((s, i) => {
			const words = told(s, lookOf(list.slice(0, i))), about = [s.copied && (s.copied === true ? E.steps.copied : typeof s.copied === 'string' ? E.presets.step(s.copied) : E.match.step(s.copied.model)), !s.on && E.steps.isOut, replaced(list, i) && E.steps.replaced].filter(Boolean).join('; '), id = `an-ed-why${s.id}`, name = s.on ? E.steps.out : E.steps.back;
			const why = el('textarea', { id, rows: 1, maxlength: REASON_MAX, 'data-k': `ed-w${s.id}`, onchange: () => { steps = reason(steps, s.id, (why as HTMLTextAreaElement).value); } }, s.reason ?? '');
			return el('li', { class: s.on ? '' : 'an-ed-out' }, el('div', { class: 'an-ed-step' }, el('span', {}, el('span', { class: 'an-ed-told' }, words), about && el('span', { class: 'an-small' }, ` (${about})`)), chip(`ed-s${s.id}`, name, () => { keepLive(); go(toggle(steps, s.id), `${words}: ${s.on ? E.steps.isOut : E.steps.isBack}`); }, { 'aria-label': `${name}: ${words}` })), el('label', { for: id, class: 'an-small' }, E.steps.why), why);
		}));
	}

	// ---------- presets ----------
	/** `gone` is the preset that was deleted last and can be brought back, with its place in the list. `said` is the answer to the last press, until something else is typed or pressed. */
	let shown = '', said = '', gone: { p: Preset; at: number } | null = null;
	const nameBox = el('input', { type: 'text', id: 'an-ed-pname', 'data-k': 'ed-pname', maxlength: NAME_MAX, autocomplete: 'off', oninput: () => { said = ''; paintSave(); }, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); savePreset(); } } }) as HTMLInputElement;
	const withBalance = el('input', { type: 'checkbox', 'data-k': 'ed-pwb', onchange: () => { said = ''; paintSave(); } }) as HTMLInputElement;
	/** Something a preset would hold differs from the photo as shot. */
	const worth = () => on() || (withBalance.checked && !!page.balance());
	function paintSave() {
		if (!built || !part<HTMLDetailsElement>('.an-ed-presets').open) return; const P = E.presets, name = tidy(nameBox.value), twin = name && readPresets()?.find((p) => sameName(p.name, name)), b = part('[data-k="ed-psave"]'), words = said || (!worth() ? P.nothing : twin ? P.twin(twin.name) : '');
		part('.an-ed-pwb').hidden = !page.balance(); b.textContent = twin ? P.replace : P.save; idle('ed-psave', !worth() || !name); const note = part('.an-ed-pnote'); if (note.textContent !== words) note.textContent = words;
	}
	const answer = (words: string) => { said = words; paintPresets(); paintSave(); tell(words); };
	function savePreset() {
		keepLive(); const P = E.presets, name = tidy(nameBox.value); if (!worth()) { answer(P.nothing); return; } if (!name) { answer(P.noName); nameBox.focus({ preventScroll: true }); return; }
		const { temperature: _t, tint: _n, ...set } = live, b = page.balance(); if (!keepPreset({ name, set, ...(withBalance.checked && b && { balance: { ...b } }) })) { answer(P.failed); return; }
		if (gone && sameName(gone.p.name, name)) gone = null; nameBox.value = ''; answer(P.saved(name));
	}
	/** All settings of the preset go on the photo as one step, which can be undone. A preset without a white balance leaves the one of the photo alone. */
	function usePreset(p: Preset) { keepLive(); stop(); if (p.balance !== undefined) page.setBalance(p.balance); said = p.balance !== undefined ? E.presets.usedBalance(p.name) : E.presets.used(p.name); go(add(steps, p.set, { copied: p.name }), said); }
	function removePreset(p: Preset, at: number) { if (!dropPreset(p.name)) { answer(E.presets.failed); return; } gone = { p, at }; answer(E.presets.removed(p.name)); part('[data-k="ed-pback"]').focus({ preventScroll: true }); }
	/** This photo with a preset, small. Without the crop, as the photo above shows it. */
	function sample(p: Preset) {
		const { from } = copyOf(THUMB), c = canvas(from.width, from.height), im = new ImageData(from.data.slice(), from.width), l = together({ ...plain(), ...p.set }, p.balance === undefined ? page.balance() : p.balance)!;
		adjust({ w: im.width, h: im.height, d: im.data }, { ...l, sharpness: 0, noise: 0 }, placeOf(im.width / photo!.w), surroundings(measured!, l)); c.getContext('2d')!.putImageData(im, 0, 0); return c;
	}
	function paintPresets() {
		if (!built || !photo || !box.open || !part<HTMLDetailsElement>('.an-ed-presets').open) return; paintSave();
		const P = E.presets, list = readPresets() ?? [], like = JSON.stringify([list, gone, page.balance(), kept]); if (like === shown) return; shown = like;
		fill('.an-ed-plist', gone && el('div', { class: 'an-chips' }, chip('ed-pback', P.back(gone.p.name), () => { const { p, at } = gone!; if (!keepPreset(p, at)) { answer(P.failed); return; } gone = null; answer(P.returned(p.name)); part(`[data-k="ed-p${at}"]`)?.focus({ preventScroll: true }); })),
			!!list.length && el('div', { class: 'an-ed-pcards', role: 'group', 'aria-label': P.list }, ...list.map((p, i) => el('div', { class: 'an-ed-preset' }, el('button', { type: 'button', class: 'an-card', 'data-k': `ed-p${i}`, 'aria-label': `${P.use(p.name)}${p.balance ? `, ${P.has}` : ''}`, onclick: () => usePreset(p) }, el('span', { class: 'an-frame' }, sample(p)), el('b', {}, p.name), p.balance && el('span', {}, P.has)), chip(`ed-px${i}`, P.remove, () => removePreset(p, i), { 'aria-label': P.removeOf(p.name) })))),
			!!list.length && small(P.small));
	}

	// ---------- other photos ----------
	const matching = matchPart(E, lang, { el, slider, tell }, {
		...page.list, others: () => page.others(), modelKey: () => JSON.stringify([photo?.name, live, page.balance()]),
		model: async () => ({ singles: await singlePixels(photo!.blob, SMALL), look: all() }), modelLook: all,
	});
	const ticked = new Set<number>(); let listed = '', copied = '';
	/** The photos that can get these settings. None is ticked until the visitor ticks it. */
	function paintCopy() {
		if (!built || !photo) return; const fold1 = part<HTMLDetailsElement>('.an-ed-copy'), others = page.others(); fold1.hidden = !others.length; if (!fold1.open || !others.length) return;
		for (const k of ticked) if (!others.some((o) => o.key === k)) ticked.delete(k);
		const n = ticked.size, C = E.copy, like = JSON.stringify([others, [...ticked], on(), copied]); if (like === listed) return; listed = like;
		const every = n === others.length, tick = (o: Other) => el('label', { class: 'an-also' }, el('input', { type: 'checkbox', 'data-k': `ed-t${o.key}`, checked: ticked.has(o.key), onchange: () => { if (!ticked.delete(o.key)) ticked.add(o.key); copied = ''; paintCopy(); } }), el('span', {}, o.name, o.has && el('span', { class: 'an-small' }, `, ${C.has}`)));
		fill('.an-ed-photos', el('div', { role: 'group', 'aria-label': C.which, class: 'an-ed-ticks' }, ...others.map(tick)), el('div', { class: 'an-chips' }, chip('ed-every', every ? C.nobody : C.every, () => { ticked.clear(); if (!every) for (const o of others) ticked.add(o.key); copied = ''; paintCopy(); }), chip('ed-copy', C.go(n), give, { 'aria-disabled': String(!n || !on()) })), small(!on() ? C.nothing : copied || (n ? '' : C.none)));
	}
	function give() {
		keepLive(); if (!on()) { tell(E.copy.nothing); return; } if (!ticked.size) { tell(E.copy.none); return; }
		const { temperature: _t, tint: _n, ...set } = live, keys = [...ticked]; ticked.clear(); copied = E.copy.done(keys.length); page.copy(keys, set); paintCopy(); matching.reset(); matching.paint(); tell(copied);
	}

	box.addEventListener('toggle', () => { if (!photo) return; if (box.open) { count(); drawn = listed = shown = ''; paint(); } else { stop(); show(); } page.opened(box.open); });

	return {
		/** Another photo is on the page. `rgb` is the copy the analyser measures, `mine` says that it is the visitor's own and can be saved, and `kept1` is the list of steps this photo has. `start` works out its picture as soon as the white balance knows the photo too. */
		open(p: Opened, rgb: Rgb, mine: boolean, kept1?: History | null) {
			cancelAnimationFrame(frame); clearTimeout(timer); clearTimeout(later); free(); job++; asked++; frame = 0; reading = wanted = false; photo = p; measured = rgb; own = mine; steps = kept1 ?? begin(); live = lookOf(stepsOf(steps)); kept = { turn: 0, rect: [0, 0, 1, 1] };
			before = asks = lost = false; was = on(); singles = facts = picture = tone = spot = piece = near = null; exact = true; nearOf = drawn = listed = copied = shown = said = ''; ticked.clear(); withBalance.checked = false; matching.reset();
		},
		start() { redraw(0); paint(); },
		state: () => { keepLive(); return steps; },
		/** The settings in force, without the white balance. Null while light and colour are as shot. */
		settings: (): Look | null => (on() ? live : null), on, words: E,
		/** The changed photo. While `before` is true, the page shows the photo as shot in its place. */
		picture: () => picture!, plainEdges, before: () => before, exact: () => exact, tone: () => tone,
		/** The white balance may have changed: then “Before” ends, as with a slider of this part, and the picture is worked out again. */
		balanced(wait: number) {
			const k = JSON.stringify(page.balance()); if (!photo) return; if (k === balanceOf) { if (built && !wait) { paintPresets(); matching.paint(); } return; }       // it has come to rest: the small pictures waited for that
			balanceOf = k; before = false; if (built) paintBar(); if (on()) redraw(wait); if (built && !wait) { paintPresets(); matching.paint(); } if (built && box.open) { paintFacts(); paintWindow(); }
		},
		/** The turn and the crop, which the vignette follows. Called with every redraw of the page. */
		frame(turn: number, rect: Box) { const to = { turn, rect: [...rect] as Box }, other = !same(to, kept); kept = to; if (other && live.vignette) { redraw(REST); if (built && box.open) paintWindow(); } want(); },
		asks: () => asks, press, stop, justRead: () => !asks && performance.now() - pressedAt < DOUBLE,
		/** The piece of the photo that the window shows, in shares of the photo as shot, while the window can be seen. */
		mark: (): Box | null => { if (!built || !box.open || !seen || !spot || !photo) return null; const { x, y, w, h } = frameNow(); return [x / photo.w, y / photo.h, (x + w) / photo.w, (y + h) / photo.h]; },
		/** The list of photos has changed. */
		listed: () => { if (box.open && built) { paintCopy(); matching.paint(); } },
		/** Back to the photo as shot. The steps can be brought back with Undo. */
		drop() { keepLive(); if (stepsOf(steps).length) { steps = clear(steps); live = plain(); redraw(0); } before = false; paint(); },
	};
}
/** The list of steps of a photo that is not open, after the settings of another one were copied to it. */
export const withCopied = (h: History | null, set: Change, copied: Origin = true) => add(h ?? begin(), set, { copied });
/** The settings a list of steps comes to. Null when that is the photo as shot. */
export const settingsOf = (h: History | null): Look | null => { const l = lookOf(stepsOf(h ?? begin())); return isPlain(l) ? null : l; };
