// The part of the page called White balance. The visitor points at something grey, has the whole photo measured or moves two sliders, sees what each version looks like and what it costs, and chooses.
// The rule of the app holds here too: the photo as opened comes first, every list keeps one order, and no version is marked before the visitor chooses one.
// page.ts asks this part for the picture to draw, the settings to save with and the numbers of the chosen balance. Nothing is worked out before the visitor presses something here.
import { tipBox } from './tip.ts';
import type { Lang } from '../../i18n';
import type { Tone } from './core.ts';
import { canvas, singlePixels, type Opened } from './cut.ts';
import { shrink, type Rgb } from './maps.ts';
import { chooserText } from './strings.ts';
import { far } from './whitebalance-far.ts';
import { balanceQuick, quickTable, settingsOf, whiteBalance, type BalanceSettings, type Cost, type PressRead, type Source, type WhiteBalance } from './whitebalance-read.ts';
import { TEXTS } from './whitebalance-words.ts';
import type { Whole } from './whitebalance-work.ts';
import { balanced, costOf, ready } from './whitebalance.ts';

type XY = [x: number, y: number];
type Kid = Node | string | null | false | undefined;
/** What the visitor did here with one photo: plain data, so the list of photos can put it away and bring it back. `settings` is the version on the photo and in the saved copy, and `hand` the last one set with the sliders, which keeps its card.
 *  `touched`: the visitor has chosen something, so a version may be marked. `places` are shares of the photo as shot. */
export interface Balance { settings: BalanceSettings; hand: BalanceSettings; touched: boolean; places: XY[]; whole: Whole | 'working' | 'none' | 'failed' | null }
/** One card of the list. `from` says where it comes from, and is empty for the sliders. Results with the same numbers share a card, so `names` can hold two places. */
interface Shown { k: string; settings: BalanceSettings; names: string[]; from: Source[] }
/** A picture and the pixels of the opened photo in its size. */
interface Drawn { g: CanvasRenderingContext2D; from: ImageData }
const nothing = (): Balance => ({ settings: null, hand: null, touched: false, places: [], whole: null });

/** The building blocks of page.ts that this part uses. */
export interface Tools {
	el(tag: string, props?: Record<string, unknown>, ...kids: Kid[]): HTMLElement;
	fill(where: string, ...kids: Kid[]): void;
	slider(where: string, k: string, label: string, range: [min: number, max: number, step: number], moved: (v: number) => void): { set(v: number, says: string): void; input: HTMLInputElement; box: HTMLElement };
	tell(words: string): void;
}
/** What this part asks of the page: `draw` the photo and the line under it, draw everything again because the picture `changed`, or get ready because the next press on the photo is for this part, or no longer is (`asks`). `opened` tells it that the part was opened or closed. */
export interface Page { draw(): void; changed(): void; asks(): void; opened(open: boolean): void; /** Light or colour is changed too. Then edit/part.ts works out one picture from the photo as shot and both sets of settings, and none is made here. */ mixed(): boolean }

const SMALL = 480, SKETCH = 1200;       // long sides: the copy that is measured (and the grid of single pixels that lost detail is counted on), and the one that follows a moving slider
const DOUBLE = 500;       // ms after a press that was read in which the second half of a double click counts for nothing
const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), up = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Whether two versions show the same numbers. Null reads as 0 and 0. */
const same = (a: BalanceSettings, b: BalanceSettings) => Math.round(a?.temperature ?? 0) === Math.round(b?.temperature ?? 0) && Math.round(a?.tint ?? 0) === Math.round(b?.tint ?? 0);

export function balancePart(box: HTMLDetailsElement, lang: Lang, { el, fill, slider, tell }: Tools, page: Page) {
	const W = TEXTS[lang === 'uk' ? 'uk' : 'en'], C = chooserText(lang), B = C.balance, small = (words: string) => (words === W.press.about ? pressTip.box : words === W.automatic.about ? wholeTip.box : el('p', { class: 'an-small' }, words)), pressTip = tipBox([lang === 'uk' ? 'Натисніть цю кнопку, а потім на фото те, що насправді сіре або біле.' : 'Press this button, then something in the photo that is grey or white in real life.', W.press.about], lang), wholeTip = tipBox([lang === 'uk' ? 'Вимірює колір світла за всім фото.' : 'Measures the colour of the light from the whole photo.', W.automatic.about], lang), part = <E extends HTMLElement>(s: string) => box.querySelector<E>(s), title = part('summary')!;
	let photo: Opened | null = null, measured: Rgb | null = null, own = true, now = nothing();
	/** The place the next press on the photo is for: the first one, the second one, or none. `at` is where the two place sliders stand and `tried` the last place without a measurement. `why` says why it gave none, and `never` why no place of this photo gives one. */
	let asks: 0 | 1 | 2 = 0, at: XY = [0.5, 0.5], tried: XY | null = null, why = '', never = '', readAt = -Infinity;

	// ---------- measuring: always the photo as opened, never a changed copy ----------
	let little: Rgb | null = null, reader: WhiteBalance | null = null;
	const copy = () => { if (!little) { const { w, h, d } = measured!, k = Math.min(1, SMALL / Math.max(w, h)), tw = Math.round(w * k), th = Math.round(h * k); little = { w: tw, h: th, d: Uint8ClampedArray.from(shrink(d, w, h, 3, tw, th)) }; } return little; };
	const read = () => reader ??= whiteBalance(copy());
	/** What each pressed place says, and its version of the photo. */
	const known = new Map<string, { read: PressRead; settings: BalanceSettings }>();
	const found = (p: XY) => { const k = p.join(); let f = known.get(k); if (!f) { const r = read().press(...p) as PressRead; known.set(k, f = { read: r, settings: settingsOf(r.sliders) }); } return f; };
	/** The words about the pressed places. With two of them the comparison comes first. */
	function said(): string[] {
		const all = now.places.map((p) => found(p).read), two = all.length > 1, each = all.map((r, i) => [two && `${B.place(i + 1)}.`, W.press.done(r), ...r.notes.map((n) => W.press.notes[n])].filter(Boolean).join(' '));
		return two ? [W.compare.done(all[0], all[1], read().compare(all[0], all[1])), ...each] : each;
	}
	/** A press on the photo while this part asks for a place. A place without a measurement changes nothing, and the visitor can press another one, unless no place of this photo has one. */
	function press(p: XY) {
		const r = read().press(...p), keyboard = keys.contains(document.activeElement);
		if (!r.ok) {
			const again = why; why = W.press.why[r.why]; at = tried = p; if (r.why === 'blackAndWhite' || r.why === 'tooSmall') { readAt = performance.now(); refuse(why); } else { paint(); page.draw(); if (again === why) tell(`${why} ${prompt()}`); }       // the line under the photo speaks only when its words change
			return;
		}
		now.places = asks === 2 && now.places.length ? [now.places[0], p] : [p]; readAt = performance.now(); quit(); paint(); tell(said().join(' '));
		const top = part('[data-k="wb-press"]')!; if (keyboard) top.focus({ preventScroll: true }); top.scrollIntoView({ block: 'start' });       // what was found is in view from its first line, with the new version under it
	}
	async function measureAll() {
		if (now.whole === 'working') return;
		const mine = now; mine.whole = 'working'; quit(); paint();       // the answer stays with its photo, also when another one is open by then
		try { mine.whole = await far('whole', copy()) ?? 'none'; } catch { mine.whole = 'failed'; }
		if (mine === now) { paint(); tell(wholeSays().join(' ')); }
	}
	const wholeSays = () => { const a = now.whole; return a === null ? [W.automatic.about] : a === 'working' ? [B.working] : a === 'none' ? [W.automatic.none] : a === 'failed' ? [B.failed] : [W.automatic.done(a.light), a.where ? W.automatic.where[a.where.spread] : ''].filter(Boolean); };

	// ---------- the picture ----------
	/** `picture` is the photo in the chosen balance, and null while the photo is as opened. It is a quick sketch first, and `exact` a moment later. `moving`: a slider is on its way. */
	let picture: HTMLCanvasElement | null = null, exact = true, moving = false, tone: Tone | null = null, sketch: Drawn | null = null, full: Drawn | null = null, job = 0, timer = 0, frame = 0;
	/** A copy of the opened photo whose pixels can be read. It is made once for each photo, because a phone has room for only a few large pictures. */
	function copyOf(longest: number): Drawn {
		const { view } = photo!, k = Math.min(1, longest / Math.max(view.width, view.height)), c = canvas(view.width * k, view.height * k), g = c.getContext('2d', { willReadFrequently: true })!;
		g.imageSmoothingQuality = 'high'; g.drawImage(view, 0, 0, c.width, c.height); return { g, from: g.getImageData(0, 0, c.width, c.height) };
	}
	/** Works out the picture for the settings in force: the quick form at once, the exact one in the worker after `wait` ms. */
	function redo(wait: number) {
		const me = ++job, s = now.settings; clearTimeout(timer); tone = null; moving = !!wait; if (!s || page.mixed()) { if (s) free(); picture = null; exact = true; if (wait) timer = window.setTimeout(rest, wait); return; }
		sketch ??= copyOf(SKETCH); const im = new ImageData(sketch.from.data.slice(), sketch.from.width); balanceQuick(im.data, quickTable(s)); sketch.g.putImageData(im, 0, 0); picture = sketch.g.canvas; exact = false;
		timer = window.setTimeout(async () => {
			rest(); full ??= copyOf(Infinity); const { g, from } = full, done = await far('look', from.data, s, measured!); if (me !== job) return;
			g.putImageData(new ImageData(done.px, from.width), 0, 0); picture = g.canvas; exact = true; tone = done.tone; page.changed();
		}, wait);
	}
	/** Gives the memory of the large copies back. They are made again when they are needed. */
	const free = () => { for (const x of [sketch, full]) if (x) x.g.canvas.width = 0; sketch = full = null; };
	const rest = () => { if (moving) { moving = false; paint(); } };

	// ---------- what a version costs ----------
	/** Single pixels of the file at full size. A smaller copy is averaged, and an average hides the small bright spots where detail is lost first. They are asked for when the first cost is to be shown. */
	let singles: Rgb | 'asked' | 'failed' | null = null; const costs = new Map<string, Cost>();
	function costOn(s: BalanceSettings): Cost | null {
		if (!s) return null;
		if (!singles) { const p = photo!; singles = 'asked'; void singlePixels(p.blob, SMALL).catch(() => 'failed' as const).then((got) => { if (p === photo) { singles = got; paint(); } }); }
		if (typeof singles === 'string') return null;
		const k = `${s.temperature}/${s.tint}`; let c = costs.get(k); if (!c) { const b = balanced(singles, s); costs.set(k, c = costOf(singles, b.picture, b.paler, s)); } return c;
	}
	const costSays = (s: BalanceSettings) => { const c = costOn(s); return c ? W.cost(c) : ''; };

	// ---------- choosing ----------
	function change() { redo(0); paint(); page.changed(); const s = now.settings; tell(s ? `${up(W.rowLong(s))}. ${costSays(s)}`.trim() : `${W.first.visitor}.`); }
	/** A press on a card. As with the crops, a second press on the chosen one goes back to the photo as shot. */
	function choose(k: string) { const v = versions().find((x) => x.k === k)!; now.settings = now.touched && same(now.settings, v.settings) ? null : v.settings; now.touched = true; quit(); change(); }
	const values = () => now.settings ?? { temperature: 0, tint: 0 };
	/** The sliders go on from what the photo shows. The picture follows at once, and the rest of the page when the slider rests. A place where a version of the list stands is that version. */
	function move(which: 'temperature' | 'tint', v: number) {
		quit(); const s = settingsOf({ ...values(), [which]: v }), twin = versions(false).find((x) => same(x.settings, s)); now.settings = twin ? twin.settings : s; if (!twin) now.hand = s; now.touched = true;
		frame ||= requestAnimationFrame(() => { frame = 0; redo(200); paint(); if (now.settings) page.draw(); else page.changed(); });
	}
	/** Takes everything here back: the choice, the pressed places and the measurements. The title comes into view with the keyboard focus on it, because the page gets much shorter. */
	function undo() { cancelAnimationFrame(frame); frame = 0; now = nothing(); never = ''; quit(); change(); title.focus({ preventScroll: true }); title.scrollIntoView({ block: 'nearest' }); }
	/** From here on the next press on the photo is for this part. The same button ends it. In a black and white photo no place can be measured, so the visitor is told at once. */
	function ask(which: 1 | 2) { if (asks === which) { stop(); return; } if (ready(copy()).colourless) { refuse(W.press.why.blackAndWhite); return; } asks = which; why = never = ''; tried = null; at = [0.5, 0.5]; paint(); page.asks(); }
	/** The next press on the photo is the page's own again. */
	function quit() { if (!asks) return; asks = 0; why = ''; tried = null; page.asks(); }
	/** Ends the pointing and gives the keyboard focus a place when its button is about to go. */
	function leave(run: () => void) { const e = document.activeElement as HTMLElement | null, lost = !!e && (keys.contains(e) || e.dataset.k === 'wb-stop'), k = asks === 2 ? 'wb-second' : 'wb-press', seen = lost && e!.matches(':focus-visible'); run(); if (lost) part(`[data-k="${k}"]`)?.focus({ preventScroll: !seen }); }
	function stop() { if (asks) leave(() => { quit(); paint(); tell(B.stopped); }); }
	function refuse(words: string) { leave(() => { never = words; quit(); paint(); tell(words); }); }
	const prompt = () => (asks ? [why, asks === 1 ? B.asks : B.asksTwo].filter(Boolean).join(' ') : '');

	// ---------- on the page ----------
	const pictures = new Map<string, ImageData>();
	/** The small picture of a version. The one of the sliders is not kept, because it changes with every move. */
	function art(s: BalanceSettings, keep: boolean) {
		const k = JSON.stringify(s), { w, h } = copy(), c = canvas(w, h); let im = pictures.get(k);
		if (!im) { const { d } = balanced(copy(), s).picture; im = new ImageData(w, h); for (let i = 0, j = 0; j < d.length; i += 4, j += 3) { im.data[i] = d[j]; im.data[i + 1] = d[j + 1]; im.data[i + 2] = d[j + 2]; im.data[i + 3] = 255; } if (keep) pictures.set(k, im); }
		c.getContext('2d')!.putImageData(im, 0, 0); return c;
	}
	/** The one list of versions, always in this order: the photo as shot, the pressed places, the results from the whole photo, the sliders (left out without `hand`). */
	function versions(hand = true): Shown[] {
		const { places, whole } = now, list: Shown[] = [{ k: 'wb-first', settings: null, names: [W.first.visitor], from: ['first'] }];
		const results = () => list.filter((v) => v.k.startsWith('wb-a')).length, add = (k: string, settings: BalanceSettings, name: string, from: Source[]) => { const twin = list.find((v) => same(v.settings, settings)); if (!twin) list.push({ k, settings, names: [name], from }); else { twin.from.push(...from.filter((f) => !twin.from.includes(f))); if (from[0] === 'pressed' && twin.settings) twin.names.push(name); } };
		places.forEach((p, i) => add(`wb-p${i + 1}`, found(p).settings, places.length > 1 ? B.place(i + 1) : B.pressed, ['pressed']));
		if (whole && typeof whole === 'object') whole.cards.forEach((v, i) => add(`wb-a${i}`, v.settings, B.result(results() + 1), v.from.filter((f) => f !== 'first')));
		if (hand && now.hand) add('wb-hand', now.hand, B.hand, []);
		return list;
	}
	function card({ k, settings, names, from }: Shown) {
		const on = now.touched && same(now.settings, settings), byHand = k === 'wb-hand', where = byHand || (settings && from.join() === 'pressed') ? '' : W.from(from), cost = costSays(settings);
		return el('button', { type: 'button', class: 'an-card', 'data-k': k, 'aria-pressed': String(on), onclick: () => choose(k) }, el('span', { class: 'an-frame' }, art(settings, !byHand)), el('b', {}, names.join(', ')), settings && el('span', {}, `${W.places(settings)}.`), where && el('span', {}, where), cost && el('span', {}, cost), byHand && el('span', {}, B.handNote));
	}
	function list() {
		const all = versions(); if (all.length < 2 && !(now.whole && typeof now.whole === 'object')) return null;
		return el('div', { class: 'an-group', role: 'group', 'aria-label': B.versions }, el('span', { class: 'label', 'aria-hidden': 'true' }, B.versions), small(own ? `${B.choose} ${B.saves}` : B.choose), el('div', { class: 'an-wb-cards' }, ...all.map(card)));
	}
	/** How far each result can be trusted, and how the lost detail was counted. It stands in one closed line under the list. */
	function surely(): string[] {
		const { places, whole } = now; return [...places.map((p, i) => { const s = W.press.sure(found(p).read); return s && places.length > 1 ? `${B.place(i + 1)}. ${s}` : s; }), ...(whole && typeof whole === 'object' ? [W.automatic.sure(whole.light), W.automatic.why] : []), versions().length > 1 && singles && singles !== 'asked' ? (singles === 'failed' ? B.uncounted : B.counted) : ''].filter(Boolean);
	}
	const button = (k: string, label: string, run: () => void, waits = false) => el('div', { class: 'an-chips an-do' }, el('button', { type: 'button', class: 'an-chip', 'data-k': k, 'aria-disabled': waits && 'true', onclick: run }, label));
	let drawn = '';
	/** Draws this part again. The cards are drawn only when something about them changed, and the one of the sliders when they rest, so a moving slider stays quick. */
	function paint() {
		if (!photo || !box.open) return;
		const { settings, hand, places, whole } = now, s = values(), t = Math.round(s.temperature), n = Math.round(s.tint), like = JSON.stringify([places, whole, asks, never, typeof singles === 'object' ? !!singles : singles, now.touched && versions().findIndex((v) => same(v.settings, settings)), moving ? !!hand : hand]);
		if (like !== drawn) {
			drawn = like;
			fill('.an-wb-press', button('wb-press', asks === 1 ? B.stop : W.press.button, () => ask(1)), ...(never ? [never] : places.length ? said() : [W.press.about]).map(small), !!places.length && button('wb-second', asks === 2 ? B.stop : B.second, () => ask(2)));
			fill('.an-wb-whole', button('wb-whole', W.automatic.button, () => void measureAll(), whole === 'working'), ...wholeSays().map(small));
			fill('.an-wb-list', list()); const about = surely(); sure.hidden = !about.length; fill('.an-wb-sure > div', ...about.map(small)); fill('.an-wb-now', !!(settings || hand || places.length || whole) && button('wb-clear', B.clear, undo));
		}
		keys.hidden = !asks; across.set(Math.round(at[0] * 100), `${Math.round(at[0] * 100)}%`); down.set(Math.round(at[1] * 100), `${Math.round(at[1] * 100)}%`);
		warmth.set(s.temperature, t ? `${signed(t)}, ${t > 0 ? B.warmer : B.cooler}` : '0'); tint.set(s.tint, n ? `${signed(n)}, ${n > 0 ? B.pinker : B.greener}` : '0');
		fill('.an-wb-says', ...(settings ? [[t && (t > 0 ? W.looks.warmer : W.looks.cooler), n && W.looks.tint, same(settings, hand) && costSays(settings)].filter(Boolean).join(' '), B.part] : []).map(small));
	}
	const sure = part<HTMLDetailsElement>('.an-wb-sure')!, keys = part<HTMLDetailsElement>('.an-wb-keys')!, point = (p: XY) => { at = p; paint(); page.draw(); };
	const across = slider('.an-wb-keys > div', 'wb-x', C.across, [0, 100, 1], (v) => point([v / 100, at[1]])), down = slider('.an-wb-keys > div', 'wb-y', C.down, [0, 100, 1], (v) => point([at[0], v / 100])); keys.append(button('wb-here', B.measure, () => press(at)));
	const warmth = slider('.an-wb-hand', 'wb-t', B.warmth, [-100, 100, 1], (v) => move('temperature', v)), tint = slider('.an-wb-hand', 'wb-n', B.tint, [-100, 100, 1], (v) => move('tint', v));
	box.addEventListener('toggle', () => { if (!photo) return; if (box.open) { drawn = ''; paint(); } else stop(); page.opened(box.open); }); keys.addEventListener('toggle', () => { if (photo) page.draw(); });

	return {
		/** Another photo is on the page. `rgb` is the copy the analyser measures, `mine` says that it is the visitor's own and can be saved, and `was` is what the visitor did with this photo before. */
		open(p: Opened, rgb: Rgb, mine: boolean, was?: Balance) {
			cancelAnimationFrame(frame); photo = p; measured = rgb; own = mine; now = was ?? nothing(); free(); little = reader = picture = singles = tried = null; known.clear(); pictures.clear(); costs.clear(); asks = frame = 0; why = never = drawn = '';
			redo(0); paint();
		},
		state: () => now, settings: () => now.settings, words: W,
		/** The photo to draw. While it is not `exact`, it is a smaller sketch. */
		picture: () => picture ?? photo!.view, exact: () => exact,
		/** The picture is needed here again, or no longer. */
		again: () => redo(0),
		/** Light and colour in numbers for the chosen balance, once they are measured. */
		tone: () => tone,
		/** Whether the next press on the photo is for this part, and what the page says meanwhile. */
		asks: () => !!asks, prompt, press, stop,
		/** A place was measured a moment ago, so a press now is the second half of a double click and is for nothing else on the page. */
		justRead: () => !asks && performance.now() - readAt < DOUBLE,
		/** The places to mark on the photo while this part is open. `new1` is the place the sliders stand on, or the last one without a measurement. */
		marks: () => ({ places: box.open ? now.places : [], new1: !asks ? null : keys.open ? at : tried }),
		/** Settings that come from a preset. They get the card of the sliders, unless a version of the list has the same numbers. */
		put(s: BalanceSettings) { quit(); const twin = versions(false).find((x) => same(x.settings, s)); now.settings = twin ? twin.settings : s; if (!twin) now.hand = s; now.touched = true; redo(0); paint(); },
		/** Back to the photo as shot. The pressed places, the measurements and the cards stay. */
		drop() { if (now.settings) { now.settings = null; now.touched = false; redo(0); paint(); } },
	};
}
