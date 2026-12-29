// “Match the look of the other photos”: the open photo is the model, and every other photo of the list gets a row with itself as it is now and seven versions that come closer to the model.
// The rule of the app holds here too: nothing is chosen until the visitor chooses it, the ways always stand in one order from few sliders to many, and none is called better. The numbers come from match.ts.
import type { Lang } from '../../../i18n';
import { tipBox } from '../tip.ts';
import { canvas, type Glance } from '../cut.ts';
import type { Tools } from '../whitebalance-part.ts';
import { far } from '../whitebalance-far.ts';
import type { BalanceSettings } from '../whitebalance-read.ts';
import { adjust, LOOK_RANGE, plain, surroundings, type Look, type Place } from './adjust.ts';
import { measure } from './facts.ts';
import { ALL, mixOf, readingOf, WAYS, type Match, type MatchKnob, type Settings, type Way } from './match.ts';
import type { Change } from './steps.ts';
import type { Things } from './things.ts';
import type { Rgb } from '../maps.ts';
import type { EditText } from './strings.ts';
import type { Other } from './part.ts';
import { matchView } from './match-view.ts';

/** What one photo gets: the sliders of this part, and the white balance that goes with them. */
export interface Matched { key: number; set: Change; balance: BalanceSettings }
export interface MatchPage {
	others(): Other[];
	/** A small copy of a photo of the list, read from its file. `null` is the open photo. */
	glance(key: number | null): Promise<Glance>;
	/** What is where in a photo. The first question brings the model, and `at` hears how much of it is here, from 0 to 1. */
	things(photo: Rgb, at: (share: number) => void): Promise<Things>;
	/** Closes the model and gives its memory back. */
	thingsDone(): void;
	fileOf(key: number): Blob;
	/** The open photo: its file, its crop and its name. */
	open(): { file: Blob; kept: Place['kept']; name: string };
	/** All settings a photo of the list has now, white balance too. */
	lookOf(key: number): Look;
	/** The turn and the crop of a photo of the list, which its vignette follows. */
	keptOf(key: number): Place['kept'];
	match(list: Matched[]): void;
	/** Downloads photos of the list, each with these settings, or as it is now where `got` is null. One comes as a picture, several come in a ZIP. The answer is what to tell the visitor, or null when another download is running. */
	save(list: { key: number; got: Matched | null }[], heard: (words: string) => void): Promise<string | null>;
	halt(): void;
	/** Whether the last matching was made with the open photo as the model and can be taken back. */
	matched(): boolean;
	/** Takes the last matching back. Photos that were changed since keep what they have (`kept`). */
	unmatch(): { back: number; kept: number };
	/** The open photo as it looks now: single pixels of its file, all its settings. */
	model(): Promise<{ singles: Glance['singles']; look: Look }>; modelLook(): Look; modelKey(): string;
}
/** One photo of the list. `from` is what it had when the row was made, and the strength counts from there. */
interface Row { key: number; name: string; got: Glance; from: Look; ways: Record<Way, Match>; pick: Way | null; box: HTMLElement; seen: boolean; drawn: string; told: string }
const LONG = 8, LEAST = 0.005;       // LEAST: a change of the white or black share that is worth a line

export function matchPart(E: EditText, lang: Lang, { el, slider, tell }: Pick<Tools, 'el' | 'slider' | 'tell'>, page: MatchPage) {
	const M = E.match, small = (words: string) => el('p', { class: 'an-small' }, words), chip = (k: string, label: string, run: () => void) => el('button', { type: 'button', class: 'an-chip', 'data-k': k, onclick: run }, label);
	const box = el('details', { class: 'an-ed-fold an-ed-match', hidden: true }, el('summary', {}, M.title)) as HTMLDetailsElement;
	let rows: Row[] = [], bad: string[] = [], strength = 1, job = 0, blind = false, running = '', saving = '', said = '', of = '', built = false, frame = 0;
	const start = chip('ed-mgo', M.go, () => { if (running) stop(); else void run(); }), line = el('p', { class: 'an-small an-ed-mline' }), list = el('div', { class: 'an-ed-mrows' }), every = el('div', { class: 'an-chips', role: 'group', 'aria-label': M.all }), use = chip('ed-muse', M.use(0), give), back = chip('ed-mback', M.back, takeBack), get = chip('ed-mget', M.get(0), () => void download()), head = el('div', { class: 'an-ed-mhead', hidden: true }), foot = el('div', { class: 'an-ed-mfoot' }, el('div', { class: 'an-chips' }, use, get, back), line);
	/** The photos ticked for the download, by key. They stay ticked when the versions are worked out again. */
	const ticks = new Set<number>();
	const view = matchView(E, el, {
		count: () => rows.length, name: (i) => rows[i].name, look: (i, w) => (w ? lookIn(rows[i], w) : page.lookOf(rows[i].key)), says: (i, w) => says(rows[i], w), picked: (i) => rows[i].pick, pick: (i, w) => { rows[i].pick = w; said = ''; paint(); }, ticked: (i) => ticks.has(rows[i].key), tick: (i, on) => tick([rows[i]], on),
		source: (i) => ({ file: page.fileOf(rows[i].key), kept: page.keptOf(rows[i].key) }), model: () => ({ ...page.open(), look: page.modelLook() }), closed: (i) => { const b = rows[i]?.box.querySelector<HTMLElement>('.an-ed-mfull'); b?.scrollIntoView({ block: 'center' }); b?.focus({ preventScroll: true }); },
	});
	let force: ReturnType<Tools['slider']> | null = null;
	function build() {
		built = true; box.append(tipBox(M.line, lang).box, el('div', { class: 'an-chips' }, start), head, list, foot,
			el('details', { class: 'an-ed-mabout' }, el('summary', {}, M.about), ...WAYS.map((w) => el('p', {}, el('b', {}, `${M.ways[w].name}. `), `${M.ways[w].does} `, el('b', {}, `${E.costs}: `), M.ways[w].costs)), small(M.limits), small(M.kept)), view.box);
		head.append(el('span', { class: 'label' }, M.all), every); every.append(...WAYS.map((w) => chip(`ed-mall-${w}`, M.ways[w].name, () => pickAll(w))), chip('ed-mall-none', M.none, () => pickAll(null)));
		force = slider('.an-ed-mhead', 'ed-mforce', M.strength, [0, 100, 1], (v) => { strength = v / 100; said = ''; frame ||= requestAnimationFrame(() => { frame = 0; paint(); }); }); head.append(small(M.strengthNote), el('span', { class: 'label' }, M.some), small(M.someNote), el('div', { class: 'an-chips' }, chip('ed-mevery', M.every, () => tick(rows, true)), chip('ed-mnobody', M.nobody, () => tick(rows, false))));
	}

	// ---------- working it out ----------
	const watch = new IntersectionObserver((seen) => { for (const x of seen) { const r = rows.find((y) => y.box === x.target); if (r) { r.seen = x.isIntersecting; if (r.seen) draw(r); } } }, { rootMargin: '200px' });
	/** The rows belong to one state of the open photo. When it changes, they are taken away, because they would show a match with something that is no longer there. */
	function forget(words = '') { view.close(); job++; page.thingsDone(); running = ''; watch.disconnect(); for (const r of rows) for (const c of r.box.querySelectorAll('canvas')) c.width = 0; rows = []; bad = []; list.replaceChildren(); said = words; }
	function stop() { job++; page.thingsDone(); running = ''; said = M.stopped(rows.length); paint(); tell(said); }
	/** What is where in this photo, or null when the model cannot be had. It is asked once for each photo, and after a first failure not again in the same run. */
	async function thingsOf(got: Glance, me: number): Promise<Things | null> {
		if (got.things) return got.things; if (blind || !got.wide) return null;
		try { const t = await page.things(got.wide, (n) => { if (me !== job || n >= 1) return; running = M.bringing(Math.floor(n * 100)); paint(); }); got.things = t; delete got.wide; return t; } catch (e) { if (me === job) { blind = true; console.warn(String(e)); } return null; }
	}
	async function run() {
		forget(); blind = false; const me = job, photos = page.others(); of = page.modelKey(); running = M.working(1, photos.length); paint(); tell(M.started);
		try {
			const m = await page.model(); if (me !== job) return; const seen = await thingsOf(await page.glance(null), me); if (me !== job) return; const reading = readingOf(m.singles, m.look, seen);
			for (const [i, { key, name }] of photos.entries()) {
				running = M.working(i + 1, photos.length); paint();
				try { const got = await page.glance(key); if (me !== job) return; const things = seen && await thingsOf(got, me); if (me !== job) return; const from = page.lookOf(key), ways = await far('match', got.singles, from, reading, things); if (me !== job) return; add({ key, name, got, from, ways, pick: null, box: null!, seen: false, drawn: '', told: '' }); }
				catch { if (me !== job) return; bad.push(name); }
			}
			running = ''; said = [M.done(rows.length), bad.length && M.bad(bad.join(', '))].filter(Boolean).join(' ');
		} catch { if (me !== job) return; running = ''; said = E.said.failed; }
		page.thingsDone(); paint(); tell(said);
	}
	function add(r: Row) {
		const full = (k: Way | null) => void view.open(rows.indexOf(r), k), cell = (k: Way | null) => el('div', { class: 'an-ed-mone' }, el('button', { type: 'button', class: 'an-ed-mcell', 'data-way': k ?? 'now', 'data-k': `ed-m${r.key}-${k ?? 'now'}`, 'aria-label': `${r.name}: ${k ? M.ways[k].name : M.now}`, onclick: () => { r.pick = r.pick === k ? null : k; said = ''; paint(); if (r.pick) tell(says(r)); } }, el('span', { class: 'an-ed-mpic' }, canvas(1, 1)), el('span', {}, k ? M.ways[k].name : M.now)), k && el('button', { type: 'button', class: 'an-ed-mbig', tabindex: -1, 'aria-label': M.view.openWay(r.name, M.ways[k].name), title: M.view.open, onclick: () => full(k) }, '⤢'));
		r.box = el('div', { class: 'an-ed-mrow', role: 'group', 'aria-label': r.name }, el('div', { class: 'an-ed-mname' }, el('label', { class: 'an-ed-mtick' }, el('input', { type: 'checkbox', 'data-k': `ed-mtick-${r.key}`, 'aria-label': M.tickOf(r.name), onchange: (e: Event) => tick([r], (e.target as HTMLInputElement).checked) }), el('b', { title: r.name }, r.name)), el('button', { type: 'button', class: 'an-chip an-ed-mfull', 'data-k': `ed-mfull-${r.key}`, 'aria-label': M.view.openOf(r.name), onclick: () => full(null) }, M.view.open)), el('div', { class: 'an-ed-mcells' }, cell(null), ...WAYS.map(cell)), el('p', { class: 'an-small' })); rows.push(r); list.append(r.box); watch.observe(r.box);
	}

	// ---------- choosing ----------
	/** The photo in one way at the chosen strength. Sliders this way leaves alone go back to what the photo had when the row was made, so a second try does not keep anything from the first. */
	const settings = (r: Row, w: Way): Settings => ({ ...Object.fromEntries(ALL.map((k) => [k, r.from[k]])), ...mixOf(r.from, r.ways[w].set, strength) });
	const lookIn = (r: Row, w: Way): Look => ({ ...page.lookOf(r.key), ...settings(r, w) });
	function pickAll(w: Way | null) { for (const r of rows) r.pick = w; said = ''; paint(); tell(w ? M.allNow(M.ways[w].name, rows.length) : M.noneNow); }
	function tick(some: Row[], on: boolean) { for (const r of some) if (on) ticks.add(r.key); else ticks.delete(r.key); said = ''; paint(); }
	const ticked = () => rows.filter((r) => ticks.has(r.key));
	/** What a photo of the list gets in the version that is chosen for it. */
	function chosenFor(r: Row): Matched { const { temperature = 0, tint = 0, ...set } = settings(r, r.pick!); return { key: r.key, set, balance: temperature || tint ? { temperature, tint } : null }; }
	/** The ticked photos as files. The list itself stays as it is: a version goes to the photo only with “Use”. */
	async function download() {
		if (saving) { page.halt(); return; } const some = ticked(); if (!some.length) { said = M.noTick; paint(); tell(said); return; }
		saving = M.halt; try { said = await page.save(some.map((r) => ({ key: r.key, got: r.pick && chosenFor(r) })), (words) => { saving = words; paint(); }) ?? M.busy; } catch { said = E.said.failed; }
		saving = ''; paint(); tell(said);
	}
	function give() {
		const chosen = rows.filter((r) => r.pick); if (!chosen.length) { said = M.nothing; paint(); tell(said); return; }
		page.match(chosen.map(chosenFor));
		for (const r of chosen) r.pick = null; said = M.used(chosen.length); paint(); tell(said);
	}
	function takeBack() { const { back: n, kept } = page.unmatch(); said = [M.returned(n), kept && M.changed(kept)].filter(Boolean).join(' '); paint(); tell(said); (use.hidden ? start : use).focus({ preventScroll: true }); }

	// ---------- on the page ----------
	/** What the definition has to know about the whole photo. */
	const around = (r: Row, l: Look) => surroundings({ w: r.got.art.width, h: r.got.art.height, d: r.got.art.data }, l);
	/** The settings of the version that is chosen in this row, what they do to white and black, and why the way could not do all of its work. */
	function says(r: Row, w = r.pick): string {
		if (!w) return ''; const l = lookIn(r, w), was = page.lookOf(r.key), moved = ALL.filter((k) => l[k] !== was[k]), m = measure(r.got.singles, r.got.w, r.got.h, l, around(r, l)), before = measure(r.got.singles, r.got.w, r.got.h, was, around(r, was)), name = (k: MatchKnob) => (k === 'temperature' || k === 'tint' ? M.balance[k] : E.controls[k].name), value = (k: MatchKnob) => E.value(k === 'exposure' ? 'exposure' : 'contrast', l[k]);
		const most = moved.length > LONG ? [...moved].sort((a, b) => Math.abs(l[b] - was[b]) / LOOK_RANGE[b][1] - Math.abs(l[a] - was[a]) / LOOK_RANGE[a][1]).slice(0, LONG - 1) : moved, told = most.map((k) => `${name(k)} ${value(k)}`);       // a long list names the sliders that moved the furthest
		return [moved.length ? `${[...told, moved.length > most.length && M.more(moved.length - most.length)].filter(Boolean).join(', ')}.` : M.same, Math.abs(m.white[1] - before.white[1]) > LEAST && M.white(before.white[1], m.white[1]), Math.abs(m.black[1] - before.black[1]) > LEAST && M.black(before.black[1], m.black[1]), strength && r.ways[w].pairs && M.compared(r.ways[w].pairs!.map((t) => M.things[t])), ...(strength ? r.ways[w].why.filter((x) => x !== 'far' || strength === 1) : []).map((x) => M.why[x])].filter(Boolean).join(' ');
	}
	function draw(r: Row) {
		const now = page.lookOf(r.key), kept = page.keptOf(r.key), like = JSON.stringify([strength, now, kept]), told = `${r.pick}|${like}`; if (told !== r.told) { r.told = told; r.box.querySelector('p')!.textContent = says(r); }
		if (like === r.drawn) return; r.drawn = like; const { art } = r.got;
		for (const b of r.box.querySelectorAll<HTMLElement>('.an-ed-mcell')) {
			const w = b.dataset.way as Way | 'now', l = w === 'now' ? now : lookIn(r, w), im = new ImageData(art.data.slice(), art.width), c = b.querySelector('canvas')!;
			adjust({ w: im.width, h: im.height, d: im.data }, { ...l, sharpness: 0, noise: 0 }, { w: r.got.w, h: r.got.h, x: 0, y: 0, k: im.width / r.got.w, kept }, around(r, l)); if (c.width !== im.width || c.height !== im.height) { c.width = im.width; c.height = im.height; } c.getContext('2d')!.putImageData(im, 0, 0);
		}
	}
	function paint() {
		const others = page.others(); box.hidden = !others.length; if (!box.open || !others.length) return; if (!built) build();
		if (of && of !== page.modelKey()) { const had = rows.length || running; of = ''; forget(had ? M.stale : ''); }
		const n = rows.filter((r) => r.pick).length; start.textContent = running ? M.halt : rows.length ? M.again : M.go; head.hidden = !rows.length; foot.classList.toggle('an-ed-mready', !!rows.length); use.hidden = !rows.length; back.hidden = !page.matched(); get.hidden = !rows.length && !saving; get.textContent = saving ? M.halt : M.get(ticked().length); get.setAttribute('aria-disabled', String(!saving && !ticked().length)); use.textContent = M.use(n); use.setAttribute('aria-disabled', String(!n));
		for (const b of every.children as HTMLCollectionOf<HTMLElement>) { const w = b.dataset.k!.slice(8); b.setAttribute('aria-pressed', String(rows.length > 0 && rows.every((r) => (r.pick ?? 'none') === w))); }
		const words = saving || running || said || (rows.length && !n ? M.choose : ''); if (line.textContent !== words) line.textContent = words; force?.set(Math.round(strength * 100), `${Math.round(strength * 100)}%`); for (const r of rows) {
			r.box.querySelector('input')!.checked = ticks.has(r.key); for (const b of r.box.querySelectorAll<HTMLElement>('.an-ed-mcell')) b.setAttribute('aria-pressed', String((b.dataset.way === 'now' ? null : b.dataset.way) === r.pick)); if (r.seen) draw(r);
		}
	}
	box.addEventListener('toggle', () => { if (box.open) paint(); else if (running) stop(); });
	return { box, paint, /** Another photo is open. */ reset() { forget(); of = ''; ticks.clear(); } };
}
/** The settings of `l` without anything at 0, for a photo of the list that has none yet. */
export const lookWith = (l: Look | null, b: BalanceSettings): Look => ({ ...(l ?? plain()), temperature: b?.temperature ?? 0, tint: b?.tint ?? 0 });
