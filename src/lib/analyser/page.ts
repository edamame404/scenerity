// The analyser page: opens a photo, asks the worker for the readings, shows them, and lets the visitor turn the photo, say what the subject is and choose a crop.
// The rule of the app holds here too: nothing is applied or picked until the visitor does it, and every list keeps one order for every photo.
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { langOf, type Lang } from '../../i18n';
import type { AnswerMore, AskMore, Extra, Pressed, Readings } from './closer.ts';
import { aboutCrop, advise, keptAfterTurn, roomOf, together, type Advice, type Box, type Result, type Spot, type Subject } from './core.ts';
import { alike, effect, entriesFor, guides, hitsOf, METHODS, onLines, placesOf, SHAPES, startOf, tighter, type Crop, type Entry, type Method, type On, type SpotId, type Target } from './crops.ts';
import type { Things } from './edit/things.ts';
import { canvas, draw, frameOf, fromFrame, glance, open, pixelsOf, preview, save, toFrame, type Opened } from './cut.ts';
import type { Look } from './edit/adjust.ts';
import { editPart, settingsOf, withCopied, type History } from './edit/part.ts';
import { stepsOf, withReasons } from './edit/steps.ts';
import { lookWith } from './edit/match-part.ts';
import { readExif, type Exif } from './exif.ts';
import { freeCrop, type Saved } from './freecrop/layer.ts';
import { chosen, dropped, folderOf, photosOf, type Found } from './files.ts';
import { roundPoints } from './forms.ts';
import { areaOf, boxAround, inside, crosses, flat, LEAST as FEWEST, longest, middleOf, MOST, untwist, within as cutTo } from './corners.ts';
import { split, tipBox, type Tip } from './tip.ts';
import { loadFile } from './load.ts';
import { NAMES } from './object-names.ts';
import { chooserText, say, SOURCES, text } from './strings.ts';
import { balancePart, type Balance } from './whitebalance-part.ts';
import type { BalanceSettings } from './whitebalance-read.ts';
import { toneText } from './tones/strings.ts';
import { toneView, type ToneState } from './tones/view.ts';
import { vanishView, type VanishSaved } from './vanishing/view.ts';
import { compareView } from './grids-compare/compare-view.ts';
import { gridPanel } from './grids-compare/grid-panel.ts';
import { reader } from './grids-compare/read-shot.ts';
import { liveCamera, type Chosen } from './live-camera/live-camera.ts';
import { faceView, type FacesNow } from './face-finder/view.ts';
import type { Answer, Ask } from './worker.ts';
import { Zip } from './zip.ts';

type Kind = 'lines' | 'horizon' | 'subject' | 'spot';
/** What the crops place: the subject (with several, each of them), all subjects as one, the long level line, or a point the visitor marks. */
type Aim = 'subject' | 'group' | 'line' | 'point' | 'meet';
type XY = [x: number, y: number];
/** One box on the photo: a subject, or with `out` something the crops leave out. `on` says whether the crops follow it; a find that is off is only a suggestion.
 *  `n` is its place in the alphabet or its number, and it stays the same while the photo is open. The analyser's finds have a positive number and are read from
 *  the results, and what comes in at the edge starts at EDGE. The visitor's own have a negative number. As soon as a box is moved or resized it has a centre of its
 *  own, in shares of the photo as shot, and a size in its pixels. A thing the visitor pressed keeps its outline until then. */
interface Piece { id: number; out: boolean; on: boolean; n: number; at?: XY; w?: number; h?: number; shape?: Pressed; others?: Pressed[];
	/** An object marked by its corners, in shares of the photo as shot. `shape` is worked out from them. */
	corners?: XY[] }
type Seen = Piece & { name: string; tag: string; side?: Spot['side']; box: Box; centre: XY; share: number; weight: number;
	/** The corners in the frame asked about, cut off at its edges. */
	poly?: XY[] };
/** Where the numbers of the other finds start: what pokes in at the edge, the things with a name, and what stands nearer than its surroundings at the edge. */
const EDGE = 1000, NAMED = 2000, DEEP = 3000;

const root = document.getElementById('an')!, lang: Lang = langOf(location.pathname), T = text(lang), C = chooserText(lang);
const $ = <E extends Element = HTMLElement>(s: string) => root.querySelector<E>(s)!;
/** While a photo is opened or measured. Only the part that changes is marked for screen readers, so the status line above it is still read out. */
const busy = (on1: boolean) => { root.toggleAttribute('data-busy', on1); $('.an-work').setAttribute('aria-busy', String(on1)); };
/** Says something to screen readers. The same words twice in a row are written again a moment later, or the second time would stay silent. */
const tell = (words: string) => { const e = $('.an-heard'); if (words && e.textContent === words) { e.textContent = ''; setTimeout(() => { if (!e.textContent) e.textContent = words; }, 60); } else e.textContent = words; };
const KINDS: Kind[] = ['lines', 'horizon', 'subject', 'spot'];

// ---------- state ----------
let photo: Opened | null = null, mine = true, exif: Exif, res: Result | null = null, first: Result | null = null;     // `first`: the readings of the photo as shot
let turn = 0, stale = false, pieces: Piece[] = [], aim: Aim = 'subject', mark: XY | null = null, faces: 'left' | 'right' | null = null;
/** The method and the place the visitor picked. `early`: picked on a rotated photo that was not measured yet. */
type Pick1 = { method: Method; spot: string; early?: boolean };
let shape = 'photo', on: On = 'cross', size = 1, pick: Pick1 | null = null, guide = true, only = false, both = true, least = 0.02;
let held: number | null = null, looking = false, gone: Piece | null = null;      // the box in hand; the pointer or the keyboard is in the subjects' section; the visitor's own box that was removed last
let note: { key: string; words: string; tones?: true } | null = null, saving = false;       // `tones`: it says what the tones and something else do to each other, and goes when that is over
const shown = new Set<Kind>(KINDS);
let small: HTMLCanvasElement | null = null;       // the turned photo at thumbnail size
/** What the readings the visitor switched on say about the open photo, with the pixels and the subject model's view they are given. */
type Known = Partial<Readings>;
let known: Known = {}, raw: Opened['rgb'] | null = null, maskNow: Uint8Array | null = null;

// ---------- small helpers ----------
type Kid = Node | string | null | false | undefined;
function el(tag: string, props: Record<string, unknown> = {}, ...kids: Kid[]) {
	const e = document.createElement(tag);
	for (const [k, v] of Object.entries(props)) {
		if (v === null || v === undefined || v === false) continue;
		if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'class') e.className = String(v); else e.setAttribute(k, v === true ? '' : String(v));
	}
	e.append(...kids.filter((x): x is Node | string => !!x));
	return e;
}
function svg(tag: string, props: Record<string, string | number>, ...kids: (Node | string)[]) {
	const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
	for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v));
	e.append(...kids); return e;
}
/** A button that shows whether it is on. `k` names it, so the keyboard focus can come back to it after a redraw. */
const chip = (k: string, label: string, pressed: boolean, act: (e: MouseEvent) => void, extra: Kid = null, disabled = false) => el('button', { type: 'button', class: 'an-chip', 'data-k': k, 'aria-pressed': String(pressed), disabled, onclick: act }, extra, label);
/** A button that does one thing. */
const act = (k: string, label: string, run: (e: MouseEvent) => void) => el('button', { type: 'button', class: 'an-chip', 'data-k': k, onclick: run }, label);
const group = (label: string, ...kids: Kid[]) => { const id = `an-g${++count}`; return el('div', { class: 'an-group', role: 'group', 'aria-labelledby': id }, el('span', { class: 'label', id }, label), el('div', { class: 'an-chips' }, ...kids)); };
let count = 0;
function fill(where: string, ...kids: Kid[]) {
	const box = $(where), k = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : undefined;
	box.replaceChildren(...kids.filter((x): x is Node | string => !!x));
	if (k) box.querySelector<HTMLElement>(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
}
/** A slider that is made once and stays in the page, so a redraw never takes it out of the hand. Its words stand on a line of their own, so its length never changes. */
function slider(where: string, k: string, label: string, [min, max, step]: [number, number, number], moved: (v: number) => void) {
	const input = el('input', { type: 'range', id: `an-${k}`, 'data-k': k, min, max, step }) as HTMLInputElement, words = el('span', { class: 'an-words', 'aria-hidden': 'true' }), name = el('label', { for: `an-${k}` }, label), box = el('div', { class: 'an-slide' }, name, words, input);
	input.addEventListener('input', () => moved(Number(input.value)));
	$(where).append(box);
	return { box, input, set(v: number, says: string, label?: string) { if (Math.abs(Number(input.value) - v) > step / 2) input.value = String(v); words.textContent = says; input.setAttribute('aria-valuetext', says); if (label) name.textContent = label; } };
}
const W = () => frameOf(photo!.w, photo!.h, turn).w, H = () => frameOf(photo!.w, photo!.h, turn).h;
const stays = () => (turn ? keptAfterTurn(photo!.w, photo!.h, turn) : 1);
/** The shape inside a sentence. */
const titled = (id: string) => (id === 'photo' ? C.sameShape : shapeName(id));
/** The name of what a crop places, inside a sentence. */
const thingOf = (a: Aim | 'middle') => (a === 'meet' ? vanish.words.thing : C.thingName[a]);
const shapeName = (id: string) => (id === 'photo' ? C.photoShape : lang === 'uk' ? id.replace('.', ',') : id);
const ratioOf = (id: string) => SHAPES.find((s) => s.id === id)!.r;
const lead = (s: string) => s[0].toUpperCase() + s.slice(1);
const within = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const whole = (v: number) => `${Math.round(v * 100)}%`;

/** Explanations and folded parts are made once and stay what they are, open or closed, while the page around them is drawn again. */
const tips = new Map<string, ReturnType<typeof tipBox>>(), folds = new Map<string, HTMLElement>();
function tip(k: string, t: Tip | string) { let b = tips.get(k); if (b) b.set(t); else { tips.set(k, b = tipBox(t, lang)); b.s.dataset.k = `t-${k}`; } return b.box; }
function folded(k: string, title: string, ...kids: Kid[]) { let d = folds.get(k); if (!d) folds.set(k, d = el('details')); const s = d.querySelector('summary') ?? el('summary', { 'data-k': `f-${k}` }); s.textContent = title; d.replaceChildren(s, ...kids.filter((x): x is Node | string => !!x)); return d; }

// ---------- the four parts of the tools ----------
/** In the order of the work: first what the photo is about, then the crops that follow it. */
type Part1 = 'who' | 'crop' | 'light' | 'see';
const tabs = [...root.querySelectorAll<HTMLElement>('.an-tabs button')], tabNow = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true')!.dataset.tab as Part1; let litOnce = false;
/** Shows one part. Whatever sends the visitor to something in a part opens that part first. */
function reveal(k: Part1) {
	if (tabNow() === k) return;
	for (const t of tabs) { const is = t.dataset.tab === k; t.setAttribute('aria-selected', String(is)); t.tabIndex = is ? 0 : -1; $(`#an-part-${t.dataset.tab}`).hidden = !is; }
	if (k === 'light' && !litOnce) { litOnce = true; if (!partOpen('wb')) $<HTMLDetailsElement>('.an-ed').open = true; }
	bare = k === 'light' && (partOpen('wb') || partOpen('ed')); if (photo && res && now) paint();
	const top = $('.an-right').getBoundingClientRect().top - (narrow.matches ? parseFloat(root.style.getPropertyValue('--stage')) || 0 : 0); if (top < 0) scrollBy(0, top);       // the new part begins at its beginning
}
for (const t of tabs) {
	t.addEventListener('click', () => reveal(t.dataset.tab as Part1));
	t.addEventListener('keydown', (e) => { const i = tabs.indexOf(t), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const n = tabs[(to + tabs.length) % tabs.length]; reveal(n.dataset.tab as Part1); n.focus(); });
}
const narrow = matchMedia('(max-width: 860px)');

// ---------- what counts as the subject ----------
/** The letter or number of a box and its full name, with the everyday name of the thing when that reading is on. */
function called(p: Piece) {
	const tag = p.out ? String(p.n + 1) : C.letters[p.n % C.letters.length] + (p.n >= C.letters.length ? Math.floor(p.n / C.letters.length) + 1 : ''), word = isOn('names') ? nameOf(p) : undefined;
	return { tag, name: p.out ? C.area(tag) : C.subjectNo(tag) + (word ? `, ${NAMES[word][lang === 'uk' ? 'uk' : 'en']}` : '') };
}
/** Where a box stands on the photo as shot. */
function boxOf(p: Piece): Box | null {
	if (p.shape) return p.shape.box;
	if (!p.at) return (p.id > 0 && p.id < EDGE ? first?.things.find((t) => t.id === p.id)?.box : p.id > 0 ? given(p.id)?.box : null) ?? null;
	const own = p.id > 0 && p.id < EDGE ? first?.things.find((t) => t.id === p.id)?.box : p.id > 0 ? given(p.id)?.box : undefined, w = p.w !== undefined ? p.w / photo!.w : own ? own[2] - own[0] : 0, h = p.h !== undefined ? p.h / photo!.h : own ? own[3] - own[1] : 0;
	return [p.at[0] - w / 2, p.at[1] - h / 2, p.at[0] + w / 2, p.at[1] + h / 2];
}
/** The name of the thing in a box, whoever made the box. It goes by the place, and only when both cover nearly the same. */
function nameOf(p: Piece) {
	const b = known.names?.length ? boxOf(p) : null; let best = 0.45, word: number | undefined;
	if (b) for (const f of known.names!) { const d = overlap1(f.box, b); if (d >= best) { best = d; word = f.name; } }
	return word;
}
const atSide = (b: Box, s: Spot['side']) => (s === 'left' ? b[0] < 0.03 : s === 'top' ? b[1] < 0.03 : s === 'right' ? b[2] > 0.97 : b[3] > 0.97);
/** The side of the photo an area comes in from. One the page has found keeps its side until the visitor moves it away from there. */
const sideOf = (p: Piece, b: Box, own?: Spot['side']) => (!p.out ? undefined : own && !p.at ? own : own && atSide(b, own) ? own : (['left', 'right', 'top', 'bottom'] as const).find((s) => atSide(b, s)));
/** Every box, where it sits now. `r` holds the readings of the frame asked about: the one on screen, or the photo as shot. */
function areas(r: Result | null = stale ? first : res, tn = turn): Seen[] {
	if (!r || !photo) return [];
	const f = frameOf(photo.w, photo.h, tn), out: Seen[] = [];
	for (const p of pieces) {
		if (!p.on && p.id >= NAMED && !isOn(p.id >= DEEP ? 'depth' : 'names')) continue;       // a reading that is switched off takes its suggestions with it
		const { tag, name } = called(p), edge = p.id >= EDGE ? given(p.id) : undefined;
		if (p.shape) {       // the box of a pressed thing is read from its outline, also after a turn
			const q = p.shape.lines.flat().map((v) => toFrame(v, photo!.w, photo!.h, tn)), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), low = (v: number[]) => v.reduce((a, b) => Math.min(a, b), 1), high = (v: number[]) => v.reduce((a, b) => Math.max(a, b), 0);
			const box: Box = [within(low(xs)), within(low(ys)), within(high(xs)), within(high(ys))], share = within(p.shape.share * photo.w * photo.h / (f.w * f.h));
			if (box[2] - box[0] > 0.002 && box[3] - box[1] > 0.002) out.push({ ...p, name, tag, side: sideOf(p, box), box, centre: toFrame(p.shape.centre, photo.w, photo.h, tn).map((v) => within(v)) as XY, share, weight: share * r.w * r.h, poly: p.corners && cutTo(q as XY[], [0, 0, 1, 1]) });
			continue;
		}
		if (!p.at && !edge) {
			if (p.id >= EDGE) continue;
			const t = r.things.find((x) => x.id === p.id); if (!t) continue;
			let { box, centre, share } = t;
			if (r.turned !== tn) {       // the turned photo is still being measured: the box moves with its centre and keeps its size
				const g = frameOf(photo.w, photo.h, r.turned), c = toFrame(fromFrame(centre, photo.w, photo.h, r.turned), photo.w, photo.h, tn), kx = g.w / f.w, ky = g.h / f.h;
				box = [c[0] - (centre[0] - box[0]) * kx, c[1] - (centre[1] - box[1]) * ky, c[0] + (box[2] - centre[0]) * kx, c[1] + (box[3] - centre[1]) * ky].map((v) => within(v)) as Box;
				centre = [within(c[0]), within(c[1])]; share = within(share * kx * ky);
			}
			if (box[2] - box[0] > 0.002 && box[3] - box[1] > 0.002) out.push({ ...p, name, tag, side: sideOf(p, box), box, centre, share, weight: t.weight });
			continue;
		}
		const e = edge?.box ?? [0, 0, 1, 1], at: XY = p.at ?? [(e[0] + e[2]) / 2, (e[1] + e[3]) / 2], w = p.w ?? (e[2] - e[0]) * photo.w, h = p.h ?? (e[3] - e[1]) * photo.h;
		const c = toFrame(at, photo.w, photo.h, tn), box = [c[0] - w / f.w / 2, c[1] - h / f.h / 2, c[0] + w / f.w / 2, c[1] + h / f.h / 2].map((v) => within(v)) as Box, share = (box[2] - box[0]) * (box[3] - box[1]);
		if (share > 1e-5) out.push({ ...p, name, tag, side: sideOf(p, box, edge?.side), box, centre: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], share, weight: share * r.w * r.h });
	}
	return out.sort((a, b) => Number(a.out) - Number(b.out) || a.n - b.n);
}
const counted = (list: Seen[]) => list.filter((p) => p.on && !p.out), kept = (list: Seen[]) => list.filter((p) => p.on && p.out);
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), size0 = (b: Box) => (b[2] - b[0]) * (b[3] - b[1]);
/** What the guidance about the edges speaks of: the areas the visitor keeps out there. */
const nearEdge = (list: Seen[]): Spot[] => kept(list).filter((p) => p.side).map((p) => ({ side: p.side!, box: p.box }));

// ---------- what follows from the choices ----------
/** The rotated photo has no such place as the one picked before it was measured, so the crop went to another one. */
let moved = false;
/** Everything the page draws, worked out once per redraw: the areas, what the crops position, the cards, and the crop the visitor picked. */
interface Now { list: Seen[]; subject: Subject | null; level: number | null; using: Aim | 'middle' | null; t: Target; cards: Entry[]; mine: Entry | null; crops: Crop[]; lost: string | null; adrift: boolean }
let now: Now;
function think(): Now {
	const list = areas(), on1 = counted(list), subject = together(on1), many = on1.length > 1, level = stale ? (first?.horizonY != null ? toFrame([0.5, first.horizonY], photo!.w, photo!.h, turn)[1] : null) : res?.horizonY ?? null;
	const spot = mark && toFrame(mark, photo!.w, photo!.h, turn), adrift = !!spot && spot.some((v) => v < 0 || v > 1), at = !spot || adrift ? null : spot.map((v) => within(v, 0.02, 0.98)) as XY, want = aim === 'group' && !many ? 'subject' : aim;
	const mid: XY | null = subject && (many ? [(subject.box[0] + subject.box[2]) / 2, (subject.box[1] + subject.box[3]) / 2] : subject.centre);
	const have: Record<Aim, [XY, Pick<Target, 'line' | 'each'>] | null> = { subject: mid && [mid, { line: false, each: many }], group: mid && [mid, { line: false, each: false }], line: level === null || level <= 0 || level >= 1 ? null : [[0.5, level], { line: true, each: false }], point: at && [at, { line: false, each: false }], meet: vanish.placeable() ? [vanish.point()!, { line: false, each: false }] : null };
	// a target that is not there gives way to the subject and then to the marked point, and the page says so. With neither, the middle of the photo is placed, so that every method has something to show
	const using = have[want] ? want : want === 'point' && adrift ? null : (want === 'point' ? null : (['subject', 'point'] as Aim[]).find((a) => have[a])) ?? 'middle', [[x, y], how] = (using && using !== 'middle' && have[using]) || [[0.5, 0.5] as XY, { line: false, each: false }];
	// whatever is placed, the crops look at every box: the subjects stay whole, what is kept out stays outside
	const t: Target = { x, y, ...how, parts: on1.map((p) => ({ tag: p.tag, x: p.centre[0], y: p.centre[1], box: p.box, corners: p.poly })), out: kept(list).map((p) => p.box), outCorners: kept(list).map((p) => p.poly) };
	const cards = entriesFor(W(), H(), ratioOf(shape), t, !!using, on, pick, size), card = pick ? cards.find((e) => e.methods.includes(pick!.method))! : null;
	let lost: string | null = null;
	if (card && !card.crops.length) lost = card.why === 'noTarget' ? C.noTarget : C.why[card.why!];
	else if (card) {
		const c = card.crops[card.methods.indexOf(pick!.method)];
		// with several subjects an arrangement comes and goes while a box is moved, so the method goes on from its starting place
		if (c.spot !== pick!.spot && !stale) { if (t.each || hitsOf(pick!.spot).length) { moved ||= !!pick!.early; pick = { method: pick!.method, spot: c.spot }; } else lost = C.why.gone; }
		if (!stale) pick!.early = false;
	}
	return { list, subject, level, using, t, cards, mine: lost ? null : card, crops: card && !lost ? card.crops : pick ? [] : cropper.crops(), lost, adrift };
}
const rect = (): Box => now.crops[0]?.rect ?? [0, 0, 1, 1];
/** The space on both sides of the subject, or of the marked point, in the crop on screen. `words` says why there is none. */
function sides(): { left: number; right: number; from: number; to: number; y: number; box: Box } | { words: string } | null {
	const r = rect(), t = now.t, box = now.subject?.box; if (!now.using || t.line) return null;
	if (!box && now.using === 'middle') return { words: C.aheadNone };
	if (box && !(shared(r, box) > 0)) return { words: C.aheadOut };
	const b: Box = box ?? [t.x, t.y, t.x, t.y], [from, to] = [b[0], b[2]].map((v) => within(v, r[0], r[2])), w = r[2] - r[0];
	return { left: (from - r[0]) / w, right: (r[2] - to) / w, from, to, y: (Math.max(b[1], r[1]) + Math.min(b[3], r[3])) / 2, box: b };
}
/** What the page writes under Left and Right. */
function aheadWords(): string { const s = sides(); return !s || !faces ? '' : 'words' in s ? s.words : faces === 'left' ? C.ahead(s.left, s.right) : C.ahead(s.right, s.left); }
const names = (m: Method[]) => m.map((x) => C.methods[x].name).join(', ');
/** What a crop does to the subjects, in words. Empty when it keeps all of them whole and leaves out all it should. */
function does(r: Box): string[] {
	const e = effect(r, now.t), one = now.t.parts.length === 1;
	return [e.cut.length && (one ? C.cuts : C.cutsInto(e.cut.join(', '))), e.gone.length && (one ? C.without : C.leavesOut(e.gone.join(', '))), e.stays.length && C.staysIn(e.stays.map((i) => kept(now.list)[i].name).join(', '), e.stays.length), faceLook.cuts(facesNow(), r)].filter((x): x is string => !!x);
}
/** Where a crop puts things: the name of its place, or with several subjects which of them stand where. */
const spotName = (c: Crop, s: SpotId) => (c.method === 'diagonal' && C.corner[s]) || (s === 'whole' && now.t.parts.length > 1 ? C.aroundAll : C.spots[s]);       // the lines of the Diagonal method are told apart by the corner they start from
const placeName = (c: Crop) => { const h = hitsOf(c.spot); return h.length ? h.map((x) => `${x.tag} ${spotName(c, x.spot)}`).join(', ') : spotName(c, c.spot as SpotId); };
/** The same for a crop of the chosen size. A smaller crop may leave a line without its subject, and then the name says both. */
function placeNow(c: Crop) {
	const h = hitsOf(c.spot), small1 = tighter(c, size), l = h.length ? onLines(small1, now.t, W(), H()) : [];
	return h.every((x) => l.includes(x.tag)) ? placeName(c) : C.atFull(placeName(c), seated(small1));
}
/** The same in short, for a card: the subjects on the lines. */
const seated = (c: Crop) => { if (!hitsOf(c.spot).length) return spotName(c, c.spot as SpotId); const l = onLines(c, now.t, W(), H()); return l.length ? C.onLines(l.join(', ')) : C.noneOnLines; };
const pixels = (r: Box) => { const [, , w, h] = pixelsOf(r, W(), H()); return C.px(w, h); };
/** What a saved copy is made from. A message about one copy is shown only while the page still shows the same thing. */
const key = () => [opening, turn, pick?.method, pick?.spot, shape, size, ...rect().map((v) => v.toFixed(4)), coloursKey(wb.settings(), ed.settings())].join('|'), coloursKey = (b: BalanceSettings, l: Look | null) => (b ? `${b.temperature}/${b.tint}` : '') + (l ? `|${JSON.stringify(l)}` : '');

// ---------- choosing ----------
/** Picks a place. A method that lacks it in this shape starts from its usual one. */
function choose(m: Method, spot?: string) {
	const p = placesOf(m, W(), H(), ratioOf(shape), now.t); if (!Array.isArray(p)) { pick = { method: m, spot: spot ?? 'middle' }; return; }
	pick = { method: m, spot: p.find((x) => x.spot === spot)?.spot ?? startOf(p, on, now.t).spot, early: stale };
}
function setShape(id: string) { shape = id; if (pick) choose(pick.method, pick.spot); paint(); }
function setOn(v: On) { on = v; if (pick) choose(pick.method); paint(); }
function drop() { cropper.clear(); pick = null; only = false; paint(); }

// ---------- white balance, light and colour together ----------
/** Two parts change the colours of the photo, and one picture comes out of both. The part Light and colour works it out as soon as something is changed there; until then the white balance does. */
const recoloured = () => !!wb.settings() || ed.on(), finished = () => (ed.on() ? ed.picture() : wb.picture()), exactNow = () => (ed.on() ? ed.exact() : wb.exact());
/** What the photo shows: the picture of the choices, or the colours as shot while “Before” is on. */
const onScreen = () => (ed.before() ? photo!.view : finished());
/** One of the two waits for a press on the photo. */
const asking = () => wb.asks() || ed.asks();
/** The changes of colour in words, for the line under the photo and for the list. */
const colourRow = (b: BalanceSettings, l: Look | null) => [wb.words.row(b), l && ed.words.page.row].filter(Boolean).join(', ');

// ---------- the photo and the lines on it ----------
const haloed = (d: string, cls: string) => [svg('path', { d, class: cls.includes('an-soft') ? 'an-halo an-soft' : 'an-halo' }), svg('path', { d, class: cls })];
const boxPath = ([x0, y0, x1, y1]: Box) => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
/** The guide lines of a crop as one path, drawn into the box `o`. */
function guidePath(c: Crop, o: Box) {
	const X = (v: number) => (o[0] + v * (o[2] - o[0])).toFixed(1), Y = (v: number) => (o[1] + v * (o[3] - o[1])).toFixed(1), g = guides(c, (c.rect[2] - c.rect[0]) * W() / ((c.rect[3] - c.rect[1]) * H()), now.subject?.box);
	return g.lines.map((l) => `M${X(l[0])} ${Y(l[1])}L${X(l[2])} ${Y(l[3])}`).join('') + (g.path.length ? 'M' + g.path.map((p) => `${X(p[0])} ${Y(p[1])}`).join('L') : '');
}
const lineShare = (l: number[]) => l[4] / Math.hypot(res!.w, res!.h);
/** The green lines cover the colours, so they are hidden from the moment White balance is opened or asks for a place, or Light and colour is opened. Their switch tells the truth and brings them back; closing the part does too. */
let bare = false; const partOpen = (x: 'wb' | 'ed') => $<HTMLDetailsElement>(`.an-${x}`).open;
/** Over the tones the straight lines have a switch position of their own, off at first, because many short lines would hide the shapes. */
let linesToo = false; const linesOn = () => (tones.on() ? linesToo : !bare && shown.has('lines'));
/** Before and after stand side by side while a crop is tried or its light is changed. The photo has the place to itself while the visitor marks something on it, crops it by hand or looks at its lines. */
const pairs = () => tabNow() === 'crop' || tabNow() === 'light', shapeOf2 = () => { const c = rect(); return (c[2] - c[0]) * W() / ((c[3] - c[1]) * H()); };
/** On a phone two wide pictures side by side would be too small to judge, so there one large picture changes between before and after. */
const flips = () => narrow.matches && !side.matches && pairs() && !!now.crops.length && W() / H() + shapeOf2() > 2.2;
const paired = () => both && pairs() && !!now.crops.length && !only && !asking() && !cornering && !cropper.open() && !flips();
/** The photo before the visitor's changes to its light and colours, wherever the page calls it “Before”. */
const asBefore = () => !tones.on() && (paired() || (tabNow() === 'crop' && flips() && !only && !cropper.open() && !asking()));
function sizeUp(r: number) {
	const sight = $('.an-sight'), pair = paired(), r2 = shapeOf2(), v = (n: number) => String(+n.toFixed(4));
	sight.style.setProperty('--r', v(r)); sight.style.setProperty('--r2', v(r2)); sight.classList.toggle('an-both', pair); root.classList.toggle('an-pairs', pair);
	const w = $('.an-left').clientWidth - 14, h = innerHeight - 200, side1 = Math.min(h, w / (r + r2)) ** 2 * (r + r2), over = Math.min(w, (h - 24) / (1 / r + 1 / r2)) ** 2 * (1 / r + 1 / r2);
	sight.classList.toggle('an-stack', pair && !narrow.matches && over > side1 * 1.5);
	for (const x of sight.querySelectorAll<HTMLElement>('.an-says, .an-after')) x.hidden = !pair;
	if (pair) paintAfter();
}
function paintAfter() {
	if (!paired()) return; const r = rect(), w = (r[2] - r[0]) * W(), h = (r[3] - r[1]) * H(), k = Math.min(1, 1100 / Math.max(w, h)), out = $<HTMLCanvasElement>('.an-after');
	out.width = Math.max(1, Math.round(w * k)); out.height = Math.max(1, Math.round(h * k)); draw(out, finished(), photo!.w, photo!.h, turn, r); out.setAttribute('aria-label', `${T.after}: ${now.mine ? names(now.mine.methods) : T.cropNow}`);
}
function paintPhoto() {
	const crops = now.crops, r: Box = shut() ? rect() : [0, 0, 1, 1], w = W(), h = H(), cw = (r[2] - r[0]) * w, ch = (r[3] - r[1]) * h, out = $<HTMLCanvasElement>('.an-photo canvas'), k = Math.min(1, 1600 / Math.max(cw, ch)), box = $('.an-photo');
	sizeUp(cw / ch); box.classList.toggle('an-draw', !shut() || asking()); box.classList.toggle('an-asks', asking() || !!cornering); box.classList.toggle('an-toned', tones.on());
	out.width = Math.round(cw * k); out.height = Math.round(ch * k); draw(out, asBefore() ? photo!.view : onScreen(), photo!.w, photo!.h, turn, r);
	const over1 = $<HTMLCanvasElement>('.an-map'), dark = veil(); over1.hidden = !dark; if (dark) { const fine = tones.picture() ? 1 : 2; over1.width = Math.round(cw * k / fine); over1.height = Math.round(ch * k / fine); draw(over1, dark, photo!.w, photo!.h, turn, r); }
	const o = $<SVGSVGElement>('.an-photo svg'), kids: Node[] = [], last: Node[] = [], u = cw / (o.clientWidth || 800);       // `u`: one screen pixel in photo pixels
	o.setAttribute('viewBox', `${r[0] * w} ${r[1] * h} ${cw} ${ch}`);
	const at = (b: Box): Box => [b[0] * w, b[1] * h, b[2] * w, b[3] * h], frame = at(rect()), cross = (x: number, y: number) => haloed(`M${x - 9 * u} ${y}h${18 * u}M${x} ${y - 9 * u}v${18 * u}`, 'an-mark');
	if (crops.length && !shut() && !cropper.open()) kids.push(svg('path', { d: `M0 0H${w}V${h}H0Z${boxPath(frame)}`, class: 'an-dim', 'fill-rule': 'evenodd' }));
	gridList.frame(cw, ch, r[0] * w, r[1] * h, shut()); for (const d of gridList.paths()) kids.push(...haloed(d, 'an-rule'));
	if (res && !stale) {
		const kx = w / res.w, ky = h / res.h, seg = (l: number[]) => `M${l[0] * kx} ${l[1] * ky}L${l[2] * kx} ${l[3] * ky}`;       // two scales: the small copy is rounded to whole pixels both ways
		if (linesOn()) kids.push(...haloed(res.lines.filter((l) => lineShare(l) >= least).map(seg).join(''), crops.length ? 'an-lines an-soft' : 'an-lines'));
		if (shown.has('horizon') && res.horizon) kids.push(...haloed(seg(res.horizon), 'an-horizon'));
	}
	if (!asking()) for (const [d, cls] of vanish.paths(w, h)) kids.push(...haloed(d, cls));       // these give way as well, with the grid
	kids.push(...extraLines(u)); if (seeking) last.push(...haloed(ringAt(onFrame(seeking.at), 9 * u), 'an-seek')); last.push(...greyPlaces(u)); { const b = ed.mark(); if (b) last.push(...haloed(trace([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], true), 'an-mark')); }
	if (crops.length) {
		if (!shut() && !cropper.open()) kids.push(...haloed(boxPath(frame), 'an-crop'));
		if (guide && !now.mine && !cropper.open()) { const d = cropper.lines(frame); if (d) kids.push(...haloed(d, 'an-guide')); }
		if (guide) for (const c of crops) { const d = guidePath(c, frame); if (d) kids.push(...haloed(d, 'an-guide')); }
	}
	const h1 = tiny() ? null : heldNow(), coarse = finger.matches, labels: Box[] = []; crossed = null;
	for (const p of now.list) {
		if (!visible(p)) continue;
		const b = at(p.box), mine = p === h1, look = !p.on ? 'an-left-out' : p.out ? 'an-out' : 'an-subject', cls = !p.on ? '' : p.out ? ' out' : ' on', own = p.corners?.map(onFrame); kids.push(...haloed(own ? trace(p.corners!, true) : boxPath(b), mine ? `${look} an-held` : look));
		if (p.shape && p.on && !own) kids.push(...haloed(p.shape.lines.map((l) => trace(l, true)).join(''), 'an-outline'));
		if (p.on && p.out) kids.push(svg('path', { d: own ? own.map(([x, y]) => `M${x} ${y}L${p.centre[0] * w} ${p.centre[1] * h}`).join('') : `M${b[0]} ${b[1]}L${b[2]} ${b[3]}M${b[2]} ${b[1]}L${b[0]} ${b[3]}`, class: 'an-out an-thin' }));
		if (!shut()) kids.push(own ? svg('path', { d: trace(p.corners!, true), class: 'an-grab', style: 'fill:transparent;stroke:none' }) : svg('rect', { x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1], class: p.on ? 'an-grab' : 'an-grab an-plus' }));
		// a slanted object can lie far from the corner of its box, so its name stands at its highest corner
		if (own) { const top = own.reduce((m, q) => (q[1] < m[1] ? q : m)), x = within(top[0], r[0] * w, r[2] * w), y = within(top[1], r[1] * h, r[3] * h); b.splice(0, 4, x, ...(mine ? (y - r[1] * h < (coarse ? 56 : 44) * u ? [y, x, y + 22 * u] : [y - (coarse ? 16 : 11) * u, x, y - (coarse ? 16 : 11) * u]) : [y, x, y + (y - r[1] * h < 40 * u ? 14 * u : 0)]) as [number, number, number]); }
		// the name of the box stands on its corner, and beside the name of the box in hand is the cross that removes it
		const s = (mine ? (coarse ? 32 : 24) : 17) * u, name = p.on ? p.tag : `+${p.tag}`, one = Math.max(s, (name.length * 0.62 + 0.45) * s), wide = one + (mine ? s : 0), y = b[1] - s < r[1] * h && b[3] - b[1] < 2.5 * s && b[3] + s + 7 * u < r[3] * h ? b[3] + 7 * u : Math.max(r[1] * h, b[1] - s),       // over the box, or under a small one at the top
			 left = Math.max(r[0] * w, Math.min(b[0], r[2] * w - wide)), free = 12 * u, hides = mine && !own && y + s > b[1] && y < b[1] + free && left + one < b[2] + free && left + wide > b[2] - free,
			 // inside a narrow box the cross would lie on a corner that can be dragged, so there the name stands beside the box
			 x = !hides ? left : b[2] + free + wide <= r[2] * w ? b[2] + free : b[0] - free - wide >= r[0] * w ? b[0] - free - wide : left, word = (t: string, cx: number, k: number) => svg('text', { x: cx, y: y + s * (0.5 + k * 0.36), 'font-size': s * k, 'text-anchor': 'middle', class: `an-num${cls}` }, t);
		labels.push([x, y, x + wide, y + s]);
		const tag = [svg('rect', { x, y, width: wide, height: s, class: `an-tag${cls}` }), word(name, x + one / 2, mine ? 0.62 : 0.74)];
		if (mine) { crossed = [x + one, y, x + wide, y + s]; tag.push(svg('path', { d: `M${x + one + s * 0.3} ${y + s * 0.3}L${x + wide - s * 0.3} ${y + s * 0.7}M${x + wide - s * 0.3} ${y + s * 0.3}L${x + one + s * 0.3} ${y + s * 0.7}`, class: 'an-x' }), svg('rect', { x: x + one, y, width: s, height: s, class: 'an-grab an-gone' })); }
		(mine ? last : kids).push(...tag);
		if (mine && own) last.push(...cornerKnobs(own, u, coarse));
		else if (mine) corners(b).forEach(([cx, cy], i) => { const k = (coarse ? 7 : 5) * u; last.push(svg('rect', { x: cx - k, y: cy - k, width: 2 * k, height: 2 * k, class: `an-knob an-${i % 3 ? 'ne' : 'nw'}` })); });
	}
	// a cross marks what the crops place: every subject, the middle of all of them, or the marked point
	const T0 = now.t, marks: XY[] = !now.using || T0.line || (now.using !== 'point' && !looking && !shown.has('subject')) ? [] : T0.each ? T0.parts.map((p) => [p.x, p.y]) : [[T0.x, T0.y]];
	for (const [x, y] of marks) { kids.push(...cross(x * w, y * h)); labels.push([x * w - 9 * u, y * h - 9 * u, x * w + 9 * u, y * h + 9 * u]); }
	if (!asking() && !shut()) last.push(...aheadMarks(u));
	if (cornering) last.push(...cornerPath(u));
	kids.push(...faceLook.numbers(facesNow(), w, h, u, r, labels));       // over the lines of the crop, because the words name a face by its number
	o.replaceChildren(...kids, ...last);
	const toned = tones.caption(!!crops.length || !!turn, !!crops.length && !shut(), recoloured()), rests = !!res?.lines.length && !stale && shown.has('lines') && !linesToo;
	const cap = toned ? toned + (rests ? ` ${toneText(lang).resting(T.key.lines, C.layers)}` : '') : [ed.before() ? ed.words.said.before : ed.on() ? (wb.settings() ? ed.words.page.captionBoth : ed.words.page.caption) : wb.settings() ? C.balance.caption : crops.length || turn ? `${T.chosen}.` : [T.noChoice, T.marks(linesOn() && !!res?.lines.length, shown.has('subject') && !!counted(now.list).length)].filter(Boolean).join(' '), crops.length && !shut() && (dark ? T.cropFrame : T.cropKey), dark && T.veiled(D.names[isOn('depth') ? 'depth' : 'gaze']), bare && shown.has('lines') && !!res?.lines.length && (partOpen('wb') || !partOpen('ed') ? C.balance.bare : ed.words.page.bare)].filter(Boolean).join(' ');
	$('.an-cap').textContent = cap; out.setAttribute('aria-label', asBefore() ? `${T.before}: ${T.asShot}. ${[ed.words.page.captionBoth, ed.words.page.caption, C.balance.caption].reduce((a, x) => a.replace(x, ''), cap).trim()}` : cap); $('.an-bare').hidden = !(bare && shown.has('lines') && !!res?.lines.length);
}
/** The places the visitor pressed for the white balance, with their numbers when there are two, and the one the place sliders stand on. */
function greyPlaces(u: number): Node[] {
	const { places, new1 } = wb.marks(), kids: Node[] = [], s = 17 * u;
	places.forEach((p, i) => {
		const [x, y] = onFrame(p), left = x + 14 * u + s > W() ? x - 14 * u - s : x + 14 * u; kids.push(...haloed(ringAt([x, y], 10 * u), 'an-mark'));
		if (places.length > 1) kids.push(svg('rect', { x: left, y: y - s / 2, width: s, height: s, class: 'an-tag' }), svg('text', { x: left + s / 2, y: y + s * 0.27, 'font-size': s * 0.74, 'text-anchor': 'middle', class: 'an-num' }, String(i + 1)));
	});
	if (new1) { const [x, y] = onFrame(new1); kids.push(...haloed(`${ringAt([x, y], 10 * u)}M${x - 16 * u} ${y}h${32 * u}M${x} ${y - 16 * u}v${32 * u}`, 'an-mark')); }
	return kids;
}
/** The space ahead of the subject and behind it: a line from the subject to each side of the crop, with its share of the width. */
function aheadMarks(u: number): Node[] {
	const m = faces && sides(); if (!m || 'words' in m) return [];
	const w = W(), h = H(), r = rect(), y = m.y * h, kids: Node[] = [], laid: Box[] = [], s = 18 * u, k = 5 * u, top = r[1] * h, end = r[3] * h;
	([['left', r[0] * w, m.from * w, m.left], ['right', m.to * w, r[2] * w, m.right]] as ['left' | 'right', number, number, number][]).forEach(([side, a, b, share]) => {
		if (b - a > 3 * k) kids.push(...haloed(`M${a + k / 2} ${y}H${b - k / 2}M${a + k / 2} ${y - k}V${y + k}M${b - k / 2} ${y - k}V${y + k}`, 'an-mark'));
		// a space too narrow for its words has them under the subject, or over it when there is no room below
		const says = `${side === faces ? C.aheadTag : C.behindTag} ${Math.round(share * 100)}%`, wide = Math.min((says.length * 0.62 + 0.8) * s * 0.7, (r[2] - r[0]) * w), fits = b - a > wide + 2 * k, low = m.box[3] * h + 8 * u, high = m.box[1] * h - 27 * u - s;
		const x = within((a + b) / 2 - wide / 2, r[0] * w, r[2] * w - wide), first = within(fits ? y - s - 7 * u : low + s <= end ? low : high >= top ? high : y - s / 2, top, end - s);
		const other = laid.find((o) => o[0] < x + wide && x < o[2] && o[1] < first + s && first < o[3]), at = !other ? first : other[3] + 3 * u + s <= end ? other[3] + 3 * u : other[1] - 3 * u - s; laid.push([x, at, x + wide, at + s]);
		kids.push(svg('rect', { x, y: at, width: wide, height: s, class: 'an-tag' }), svg('text', { x: x + wide / 2, y: at + s * 0.74, 'font-size': s * 0.7, 'text-anchor': 'middle', class: 'an-num' }, says));
	});
	return kids;
}
/** The photo takes no boxes while only the crop is on screen. */
const shut = () => only && pairs() && !!now.crops.length;
/** Beside its crop on a phone the photo is too small for handles. The part “Subjects” shows it large. */
const tiny = () => paired() && sheet.getBoundingClientRect().width <= 260;
/** What the photo shows of the boxes: the ones the crops follow, and the suggestions while the visitor is busy with the list. */
const visible = (p: Seen) => !shut() && !(cornering && !p.on) && (looking || p.id === held || (p.on && shown.has(p.out ? 'spot' : 'subject')));
const finger = matchMedia('(pointer: coarse)');
let crossed: Box | null = null;       // where the cross of the box in hand is drawn, in pixels of the photo
const corners = (b: Box): XY[] => [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]];

/** The line under the photo: what is on screen, and the buttons that act on it. */
function paintBar() {
	const r = rect(), c = now.crops[0], other = colourRow(wb.settings(), ed.settings()), shot = !c && !turn && !other, cam = liveCam.original(here?.file), byHand = cropper.open(), aside = cropper.news(); if (aside) note = { key: key(), words: aside };
	const title = c && !now.mine ? cropper.words.title : c ? `${names(now.mine!.methods)}, ${titled(shape)}` : turn ? C.whole : other ? lead(other) : T.asShot, more = [c && now.mine?.methods.length === 1 && seated(c), (c || turn) && C.kept((c?.kept ?? 1) * stays()), (c || turn) && other, pixels(r)].filter(Boolean).join(', ');
	// on a phone the buttons of a changed photo stand above the sliders of White balance and of Light and colour. Their place is kept free while that part is open, or the first move would push the slider away from the finger
	const room = (label: string, of: string): Kid => (shot && !asking() && (partOpen('wb') || partOpen('ed')) ? el('span', { class: 'an-chip an-room', 'aria-hidden': 'true', 'data-room': of }, label) : null);
	fill('.an-bar', el('p', {}, el('b', {}, `${title}${more ? ':' : ''}`), ` ${more} `, !!now.mine && el('a', { href: '#an-about', class: 'an-about', 'data-k': 'about', onclick: () => reveal('crop') }, C.about)),
		el('div', { class: 'an-chips' }, !shot && !cornering && mine && el('button', { type: 'button', class: 'an-chip an-save', 'data-k': 'save', 'aria-disabled': String(saving || stale), onclick: keep }, saving ? C.saving : C.save),
			mine && room(C.save, 'save'), room(C.clear, 'clear'), !!cornering && el('button', { type: 'button', class: 'an-chip an-save', 'data-k': 'co-done', 'aria-disabled': String(cornering.length < FEWEST), onclick: endCorners }, K.done), !!cornering?.length && act('co-undo', K.undo, () => { cornering?.pop(); paint(); if (!cornering?.length) $('[data-k="co-stop"]')?.focus({ preventScroll: true }); }), !!cornering && act('co-stop', K.stop, () => { stopCorners(); paint(); $('[data-k="newcorners"]')?.focus({ preventScroll: true }); }), wb.asks() && act('wb-stop', C.balance.stop, () => wb.stop()), ed.asks() && act('ed-stop', ed.words.full.stop, () => ed.stop()),
			byHand ? el('button', { type: 'button', class: 'an-chip an-save', 'data-k': 'byhand', onclick: () => cropper.done() }, cropper.words.done) : !!c && !now.mine && act('byhand', cropper.words.edit, startByHand),
			cropper.aside() && act('handback', c && !now.mine ? cropper.words.other : cropper.words.back, () => { pick = null; only = false; cropper.back(); paint(); $('[data-k="byhand"]')?.focus({ preventScroll: true }); }),
			cam && act('orig', cam.label, cam.save),
			!shot && !cornering && act('clear', C.clear, (e) => { cropper.clear(); pick = null; only = false; wb.drop(); ed.drop(); if (turn) setTurn(0); else { shrinkIt(); paint(); } (tabNow() === 'crop' ? $('[data-k="c-shot"]') : $(`#an-tab-${tabNow()}`))?.focus({ preventScroll: e.detail > 0 }); }),
			!!c && pairs() && !cornering && !byHand && (!flips() && chip('both', T.pair, both && !only, () => { both = only || !both; only = false; paint(); })), !!c && !byHand && !cornering && pairs() && !(flips() && tabNow() === 'crop') && chip('only', C.only, only, () => { only = !only; paint(); }), !!c && !byHand && !cornering && (!!now.mine || !!cropper.lines(r)) && chip('guide', C.guides, guide, () => { guide = !guide; paint(); }), !!heldNow() && !byHand && !cornering && tabNow() !== 'who' && act('adjust', C.adjust(heldNow()!.name), () => { reveal('who'); $<HTMLElement>(`[data-k="w-${held}"]`)?.focus({ preventScroll: true }); paintBar(); })));
	const switch1 = !!c && !byHand && !cornering && flips() && tabNow() === 'crop'; $('.an-flip').hidden = !switch1;
	fill('.an-flip', switch1 && chip('both', T.before, !only, () => { only = false; paint(); }), switch1 && chip('only', T.after, only, () => { only = true; paint(); }));
	if (cam) $('.an-bar').append(el('p', { class: 'an-small' }, cam.words));
	const said = [cornering && `${K.asks} ${cornering.length ? K.count(cornering.length, MOST) : ''}`.trim(), wb.prompt(), ed.asks() && ed.words.full.asks, !cornering && now.lost && C.missing(C.methods[pick!.method].name, now.lost), !cornering && now.using && aim !== 'group' && now.using !== aim && (now.using !== 'middle' || (aim !== 'point' && aim !== 'subject' && !!now.mine)) && (aim !== 'line' && aim !== 'meet' && now.list.some((p) => !p.on && !p.out) ? C.insteadNone(thingOf(now.using)) : C.instead(aim === 'line' ? C.line : aim === 'meet' ? vanish.words.target : C.subject, thingOf(now.using))), note?.key === key() && note.words].filter(Boolean).join(' ');
	const line = $('.an-note'); if (line.textContent !== said) line.textContent = said;
}
function paintKeys() {
	const offered = (out: boolean) => now.list.some((p) => !p.on && p.out === out), n = res!.lines.filter((l) => lineShare(l) >= least).length, there: Record<Kind, boolean> = { lines: !!res!.lines.length, horizon: !!res!.horizon, subject: !!counted(now.list).length, spot: !!kept(now.list).length };
	const swatch = (cls: string) => svg('svg', { viewBox: '0 0 18 8', class: 'an-swatch', 'aria-hidden': 'true' }, svg('path', { d: 'M1 4H17', class: cls }));
	fill('.an-toggles',
		group(C.layers, ...KINDS.map((l) => chip(`l-${l}`, T.key[l] + (there[l] ? '' : `, ${(l === 'subject' && offered(false)) || l === 'spot' ? C.noneChosen[l] : C.notFound}`), there[l] && (l === 'lines' ? linesOn() : shown.has(l)), () => { if (l === 'lines' && tones.on()) linesToo = !linesToo; else if (l === 'lines' && bare) { bare = false; shown.add(l); } else if (!shown.delete(l)) shown.add(l); paintKeys(); paintPhoto(); }, swatch(`an-${l}`), !there[l]))));
	short.box.hidden = !res!.lines.length || !linesOn(); short.set(least * 100, C.leastNow(least, n));
}

// ---------- rotation ----------
let timer = 0;
/** Turns the photo at once and measures it a moment later. Any answer that is still on its way belongs to an earlier turn and is dropped. */
function setTurn(v: number, wait = 0) {
	turn = Math.abs(v) < 0.05 ? 0 : v; stale = !!turn; job++; clearTimeout(timer);
	if (!turn) res = first; else timer = window.setTimeout(() => ask({ id: ++job, turn }), wait);
	shrinkIt(); paint();
}
function shrinkIt() { cropper.turned({ w: photo!.w, h: photo!.h, turn }); const k = Math.min(1, 700 / Math.max(W(), H())); small = canvas(W() * k, H() * k); draw(small, ed.on() ? ed.plainEdges() : wb.picture(), photo!.w, photo!.h, turn); }
function paintTurn() {
	const level = first?.leanFrom && Math.abs(first.lean) >= 0.5 ? first.lean : 0, e = isOn('lean') && known.lean?.known ? Math.round(known.lean.lean * 10) / 10 : 0, guess = Math.abs(e) >= 1 && Math.abs(e) <= 10 && Math.abs(e - level) >= 1 ? e : 0;       // one reading in ten is off by more than half a degree
	fill('.an-turns', group(C.rotation, chip('t0', T.keepLean, !turn, () => setTurn(0)), !!level && chip('t1', C.rotateBy(-level, keptAfterTurn(photo!.w, photo!.h, level)), Math.abs(turn - level) < 0.05, () => setTurn(level)),
		!!guess && chip('t2', D.rotate(C.rotateBy(-guess, keptAfterTurn(photo!.w, photo!.h, guess))), Math.abs(turn - guess) < 0.05, () => setTurn(guess))));
	hand.set(-turn, turn ? C.deg(-turn) : T.asShot); $('.an-turn-name').textContent = T.turnNow(turn ? C.deg(-turn) : C.list.asShot, !turn && level ? C.deg(level) : '');
}

// ---------- the subjects ----------
/** What the page starts from: the strongest finds are the subjects, and all other finds are suggestions. The letters go to the subjects first, each time from left to right. */
const start = (): Piece[] => [...[...first!.things].sort((a, b) => Number(b.main) - Number(a.main) || a.centre[0] - b.centre[0]).map((t, n): Piece => ({ id: t.id, out: false, on: t.main, n })), ...first!.edges.map((_, n): Piece => ({ id: EDGE + n, out: true, on: false, n }))];
/** The same with the finds of the readings that are switched on. */
function startAll() { pieces = start(); joinFinds(); started = state(); }
/** What the visitor chose in the live camera, by the photo it was chosen for, until that photo has been measured. */
const wished = new WeakMap<Blob, Chosen>();
/** What the last photo from the camera set here: the shape, and whether it laid lines that the visitor has not changed since. What is taken off in the camera goes off here too. */
let camShape = 'photo', camLines = false;
/** The shape and the lines of a photo from the camera. Called when that photo opens, after the choices of the photo before it were put away. */
function layWished({ shape: to, lines }: Chosen) {
	if (to !== 'photo' || shape === camShape) shape = to; camShape = to;
	if (lines.on.length || camLines) gridList.lay(lines); camLines = !!lines.on.length;
}
/** The subjects of a photo from the camera. The analyser's own finds step back for them, and “Reset” brings those finds back. */
function startWished(list: NonNullable<Chosen['subjects']>) {
	for (const p of pieces) if (!p.out) { p.on = false; p.n = -1; }
	for (const { box: b, n } of list) { const same = first!.things.map((t) => ({ p: pieceOf(t.id), d: overlap1(t.box, b) })).filter((x) => x.p && x.p.n < 0 && x.d > 0.5).sort((x, y) => y.d - x.d)[0], p = same?.p ?? make(b, false); p.on = true; p.n = n; }
	// the chosen ones keep the letters they had in the camera, and the others get the free ones
	for (const p of pieces) if (!p.out && p.n < 0) p.n = freeOf(false);
	held = null;
}
let started = '', lastOwn = 0;
const state = () => JSON.stringify(pieces.map(({ id, out, on, n, at, w, h, shape, corners }) => [id, out, on, n, at, w, h, !!shape, corners])), pieceOf = (id: number | null) => pieces.find((p) => p.id === id), heldNow = () => now.list.find((p) => p.id === held) ?? null;
function setBox(p: Piece, b: Box) { delete p.shape; delete p.others; delete p.corners; p.at = fromFrame([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], photo!.w, photo!.h, turn); p.w = (b[2] - b[0]) * W(); p.h = (b[3] - b[1]) * H(); }
/** Gives an object its corners, in shares of the frame on screen. */
function setCorners(p: Piece, list: XY[]) {
	keepCorners(p, list.map((q) => fromFrame(q, photo!.w, photo!.h, turn).map((v) => within(v)) as XY));
}
function keepCorners(p: Piece, c: XY[]) {
	delete p.at; delete p.w; delete p.h; delete p.others; p.corners = c; p.shape = { box: boxAround(c), centre: middleOf(c), share: areaOf(c), lines: [c] };
}
const cornersOf = (p: Piece): XY[] => p.corners!.map((q) => toFrame(q, photo!.w, photo!.h, turn));
/** Moves an object with corners as a whole: `c0` are its corners as they were, and the step goes from one place in the frame to another. It stops at the edge of the photo and keeps its form, also on a turned photo. */
function slide(p: Piece, c0: XY[], from: XY, to: XY) {
	const a = fromFrame(from, photo!.w, photo!.h, turn), z = fromFrame(to, photo!.w, photo!.h, turn), b = boxAround(c0), dx = within(z[0] - a[0], -b[0], 1 - b[2]), dy = within(z[1] - a[1], -b[1], 1 - b[3]); keepCorners(p, c0.map(([x, y]) => [x + dx, y + dy] as XY));
}
const wholeBox = (h: Seen): Box => { const p = pieceOf(h.id); return p?.corners ? boxAround(cornersOf(p)) : h.box; };
/** A shape the page can work with: something lies between its corners, and its sides do not cross. */
const sound = (c: XY[]) => !flat(c) && !crosses(c);
/** Stretches an object to a new box; one with corners is stretched as a whole. */
function toBox(p: Piece, b: Box) {
	if (!p.corners) { setBox(p, b); return; }
	const c = cornersOf(p), f = boxAround(c), k = (v: number, i: 0 | 1) => b[i] + (v - f[i]) * (b[i + 2] - b[i]) / ((f[i + 2] - f[i]) || 1); setCorners(p, c.map(([x, y]) => [k(x, 0), k(y, 1)] as XY));
}
/** The first free letter or number. */
const freeOf = (out: boolean) => { let n = 0; while (pieces.some((p) => p.out === out && p.n === n)) n++; return n; };
/** A new box of the visitor's. */
function make(b: Box, out: boolean) {
	const p: Piece = { id: --lastOwn, out, on: true, n: freeOf(out) }; setBox(p, b); pieces.push(p); gone = null; take1(p); return p;
}
/** The photo takes one kind of press at a time: a crop made by hand, a place for the white balance, or the boxes and the marked point. Whatever begins ends the others. */
function freePhoto() { cropper.done(); wb.stop(); ed.stop(); cornering = null; }
/** Begins the crop made by hand, from the crop of the picked method if there is one. */
function startByHand() {
	reveal('crop'); wb.stop(); ed.stop(); seeking = cornering = null; const was = pick, from = now.mine && was ? now.mine.crops[now.mine.methods.indexOf(was.method)] : null; held = drag = null; only = false; pick = null;
	// closed without a change, the method's crop comes back, as long as it is still the same
	cropper.start({ w: photo!.w, h: photo!.h, turn }, from, shape, () => { pick = was; const m = think().mine; if (from && m?.crops[m.methods.indexOf(was!.method)]?.rect.every((v, i) => v === from.rect[i])) return true; pick = null; return false; });
}
/** The box is in hand from here on, and the whole photo is shown with it. */
function take1(p: Piece) { freePhoto(); p.on = true; held = p.id; only = false; }
/** The button that adds a box puts it where the fewest boxes are, starting from the middle. */
function add(out: boolean) {
	const spots = [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5], [0.5, 0.25], [0.5, 0.75]].map(([x, y]): Box => [x - 0.15, y - 0.15, x + 0.15, y + 0.15]), full = spots.map((b) => now.list.reduce((sum, p) => sum + (p.on ? shared(p.box, b) : 0), 0));
	let b = spots[full.indexOf(Math.min(...full))]; while (now.list.some((p) => p.box.every((v, i) => Math.abs(v - b[i]) < 0.01)) && b[2] < 0.94 && b[3] < 0.94) b = b.map((v) => v + 0.04) as Box;       // never exactly on another box
	make(b, out); paint();
}
/** Redraws after a button of the list has gone, and hands the keyboard to the button that takes its place. */
function paintThen(...k: string[]) { const inside = who.contains(document.activeElement); paint(); const a = document.activeElement as HTMLElement; if (inside && (!who.contains(a) || !a.offsetParent)) k.map((x) => who.querySelector<HTMLElement>(`[data-k="${x}"]`)).find((x) => x)?.focus({ preventScroll: true }); }
/** A find goes back to the suggestions it came from, and a box of the visitor's own can be put back once. So can a find of a reading that is switched off, because its suggestions are not shown. */
function remove(id: number) {
	const p = pieceOf(id); if (!p) return;
	const words = C.removed(called(p).name), heard = $('.an-heard'), was = heard.textContent; drag = null; if (held === id) held = null; const away = id < 0 || (id >= NAMED && !isOn(id >= DEEP ? 'depth' : 'names'));
	if (away) { pieces = pieces.filter((x) => x !== p); gone = p; joinLater(); } else { p.on = false; const out = id >= DEEP || (id >= EDGE && id < NAMED); if (p.out !== out) { p.n = freeOf(out); p.out = out; } }
	paintThen(away ? 'back' : `add-${id}`, 'new'); const more = heard.textContent; tell(more && more !== was ? `${words} ${more}` : words);
}
/** A subject becomes an area the crops leave out, or the other way round. It takes the first free letter or number there. */
function flip(p: Piece) { p.n = freeOf(!p.out); p.out = !p.out; gone = null; paintThen('flip'); }
/** A small picture of what is in a box, so its name in the list needs no search on the photo. */
function peek([x0, y0, x1, y1]: Box) {
	const w = (x1 - x0) * small!.width, h = (y1 - y0) * small!.height, tall = 30, wide = within(tall * w / h, 20, 46), k = Math.min(w / wide, h / tall), out = canvas(wide * 2, tall * 2);       // long shapes show their middle
	out.getContext('2d')!.drawImage(small!, x0 * small!.width + (w - wide * k) / 2, y0 * small!.height + (h - tall * k) / 2, wide * k, tall * k, 0, 0, out.width, out.height); out.style.width = `${wide}px`; out.setAttribute('aria-hidden', 'true'); return out;
}
/** Where the box of an outline lies in the turned photo, near enough for a small picture. */
const turnedBox = (o: Pressed): Box => { const c = [[o.box[0], o.box[1]], [o.box[2], o.box[1]], [o.box[0], o.box[3]], [o.box[2], o.box[3]]].map((p) => toFrame(p as XY, photo!.w, photo!.h, turn)); return [Math.min(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[0])), Math.max(...c.map((p) => p[1]))].map((v) => within(v)) as Box; };
function paintWho() {
	const inn = counted(now.list), out = kept(now.list), more = now.list.filter((p) => !p.on && !p.out), edge = now.list.filter((p) => !p.on && p.out), h = heldNow();
	const item = (p: Seen) => el('span', { class: 'an-item' }, chip(`w-${p.id}`, p.name, p.id === held, () => { if (held === p.id) held = null; else take1(pieceOf(p.id)!); paint(); }, peek(p.box)), el('button', { type: 'button', class: 'an-chip', 'data-k': `x-${p.id}`, 'aria-label': C.remove(p.name), onclick: () => remove(p.id) }, '×'));
	const maybe = (p: Seen) => el('button', { type: 'button', class: 'an-chip an-maybe', 'data-k': `add-${p.id}`, 'aria-label': p.out ? C.keepIt(p.name) : C.addIt(p.name), onclick: () => { take1(pieceOf(p.id)!); paintThen(`w-${p.id}`); } }, peek(p.box), `+ ${p.name}`);
	const undo = (list: boolean) => !!gone && gone.out === list && act('back', C.putBack(called(gone).name), () => { const p = gone!; gone = null; if (pieces.some((x) => x.out === p.out && x.n === p.n)) p.n = freeOf(p.out); pieces = pieces.filter((x) => x.id !== p.id); pieces.push(p); take1(p); paintThen(`w-${p.id}`); });
	const beyond = turn ? pieces.filter((p) => p.on && !now.list.some((x) => x.id === p.id)) : [];
	const isOut = !!out.length || !!edge.length || !!gone?.out, more1 = act('newout', `+ ${C.addOut}`, () => { add(true); show('.an-photo'); });
	fill('.an-who-top', tip('who', [C.whoLine(first!.things.length, inn.length)[0], [C.whoLine(first!.things.length, inn.length)[1], pressable() ? C.howPress : finger.matches ? C.howTouch : C.howMouse, K.about].join(' ')]), cropper.open() && tip('busy', cropper.words.busy as Tip),
		el('div', { class: 'an-chips an-do' }, ...inn.map(item), act('new', `+ ${C.addSubject}`, () => { add(false); show('.an-photo'); }), act('newcorners', `+ ${K.add}`, startCorners), undo(false), !isOut && more1),
		...beyond.map((p) => el('p', { class: 'an-small' }, C.beyond(called(p).name))),
		!!more.length && group(C.also, ...more.map(maybe)),
		isOut && group(C.outTitle, ...out.map(item), ...edge.map(maybe), edge.length > 1 && act('all', C.allOut(edge.length), () => { for (const p of edge) pieceOf(p.id)!.on = true; held = null; paintThen(`w-${edge[0].id}`); }), more1, undo(true)),
		isOut && tip('out', [C.outShort(edge.length, out.length), [edge.length ? C.outFound(edge.length) : '', C.outLine].filter(Boolean).join(' ')]),
		state() !== started && el('div', { class: 'an-chips an-do' }, act('reset', C.reset, () => { drag = null; startAll(); held = gone = null; paintThen('new'); })));
	const mine1 = h && pieceOf(h.id), rest = mine1?.others ?? [];
	fill('.an-other', !!h && group(h.name, pressable() && !mine1!.shape && act('fit', D.fit, () => seekIn(h)), !mine1!.corners && act('corners', K.turn, () => { const [a, b, c, d] = h.box; setCorners(mine1!, [[a, b], [c, b], [c, d], [a, d]]); nth0 = 0; paintThen('co-0'); show('.an-photo'); }), act('flip', h.out ? C.toSubject : C.toOut, () => flip(mine1!))), !!rest.length && group(D.others, ...rest.map((o, i) => el('button', { type: 'button', class: 'an-chip', 'data-k': `o${i}`, 'aria-label': D.other(i + 1, o.share), onclick: () => { shapeOf(mine1!, o, [mine1!.shape!, ...rest.filter((x) => x !== o)].sort((a, b) => a.share - b.share)); paint(); } }, peek(turnedBox(o)), D.other(i + 1, o.share)))));
	paintCorners(h); const box = $('.an-who-box'); box.hidden = !h; if (!h) return;
	const [x0, y0, x1, y1] = wholeBox(h), v = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0];
	$('.an-who-name').textContent = C.adjust(h.name); boxes.forEach((s, i) => s.set(Math.round(v[i] * 100), whole(v[i])));
}
function resize(i: number, v: number) {
	const h = heldNow(); if (!h) return;
	const [x0, y0, x1, y1] = wholeBox(h), m = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0], was = [m[0], m[1]] as XY, p = pieceOf(h.id)!; m[i] = v / 100;
	if (p.corners && i < 2) { slide(p, p.corners, was, [m[0], m[1]]); paint(); return; }
	// a box stays inside the photo: moving it stops at the edge, and a wider one moves away from it
	const cx = within(m[0], Math.min(0, x0) + m[2] / 2, Math.max(1, x1) - m[2] / 2), cy = within(m[1], Math.min(0, y0) + m[3] / 2, Math.max(1, y1) - m[3] / 2);       // on a turned photo a part can already lie outside
	toBox(pieceOf(h.id)!, [cx - m[2] / 2, cy - m[3] / 2, cx + m[2] / 2, cy + m[3] / 2]); paint();
}

// ---------- drawing and moving boxes on the photo ----------
/** What the pointer does from where it went down: draws a new box, moves or resizes the one in hand, presses its cross, or waits, because a finger may be scrolling the page. */
interface Drag { pointer: number; from: XY; at: XY; how: 'new' | 'move' | 'size' | 'cross' | 'corner' | 'wait'; id: number | null; box: Box; fixed: XY; live: boolean; fresh: boolean;
	/** For a corner: which one, or with `mid` the side a new one is pulled out of. */
	nth?: number; mid?: boolean;
	/** The corners as they were when the object was taken hold of. */
	c0?: XY[] }
let drag: Drag | null = null, frame = 0, onPhoto = false;       // `onPhoto`: the last thing the visitor did was on the photo
const sheet = $<SVGSVGElement>('.an-photo svg');
/** Where the pointer is, in shares of the photo on screen. */
function place(e: PointerEvent): XY { const b = sheet.getBoundingClientRect(), v = sheet.viewBox.baseVal; return [within((v.x + (e.clientX - b.left) / b.width * v.width) / W()), within((v.y + (e.clientY - b.top) / b.height * v.height) / H())]; }
const holds = (b: Box, [x, y]: XY) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3], covers = (s: Seen, p: XY) => (s.poly ? inside(s.poly, p) : holds(s.box, p)), onCross = ([x, y]: XY) => !!crossed && holds(crossed, [x * W(), y * H()]);
const under = (p: XY) => now.list.filter((x) => visible(x) && covers(x, p)).sort((x, y) => x.share - y.share);
/** How far a place on the photo is from another one, in pixels of the screen. */
const apart = (p: XY, q: XY) => { const b = sheet.getBoundingClientRect(); return Math.hypot((q[0] - p[0]) * b.width, (q[1] - p[1]) * b.height); };
addEventListener('pointerdown', (e) => { onPhoto = sheet.contains(e.target as Node); }, true); addEventListener('focusin', () => { onPhoto = false; });
sheet.addEventListener('pointerdown', (e) => {
	if (e.isPrimary) drag = null;       // the end of an earlier press can get lost, and must not block the next one
	if (!photo || !res || !now || e.button || drag || (shut() && !asking()) || wb.justRead() || ed.justRead()) return;
	const p = place(e), touch = e.pointerType === 'touch' || asking() || !!cornering, h = cornering ? null : heldNow(), inside1 = !!h && holds(h.box, p), knob = h?.corners && !tiny() ? knobAt(h, p, e.pointerType === 'touch') : null;
	// inside a small box the corners give way to its middle, so it can still be moved
	const corner = h && !h.corners && !tiny() && corners(h.box).map((c, i) => ({ i, c, d: apart(p, c) })).filter((k) => k.d <= (touch ? 24 : 10) && (!inside1 || (Math.abs(p[0] - k.c[0]) <= (h.box[2] - h.box[0]) / 4 && Math.abs(p[1] - k.c[1]) <= (h.box[3] - h.box[1]) / 4))).sort((x, y) => x.d - y.d)[0];
	// a finger moves only the box in hand, so the page still scrolls from every other place on the photo
	const grab = h && covers(h, p) && !tiny() ? h : touch ? null : under(p).find((x) => x.on) ?? null, d: Drag = { pointer: e.pointerId, from: p, at: p, how: touch ? 'wait' : 'new', id: null, box: [0, 0, 0, 0], fixed: p, live: false, fresh: false };
	if (h && onCross(p) && !(knob && knob.d <= (finger.matches ? 11 : 8))) Object.assign(d, { how: 'cross', id: h.id }); else if (knob) Object.assign(d, { how: 'corner', id: h!.id, box: h!.box, ...knob }); else if (corner) Object.assign(d, { how: 'size', id: h.id, box: h.box, fixed: corners(h.box)[3 - corner.i] }); else if (grab) Object.assign(d, { how: 'move', id: grab.id, box: grab.box, fresh: grab !== h, c0: grab.corners });
	drag = d; if (d.how !== 'wait') { e.preventDefault(); sheet.setPointerCapture(e.pointerId); }
	if (d.fresh && aim !== 'point') { held = d.id; paint(); }
});
sheet.addEventListener('touchstart', (e) => { if (drag && drag.how !== 'wait') e.preventDefault(); }, { passive: false });
sheet.addEventListener('pointermove', (e) => {
	if (!drag || e.pointerId !== drag.pointer) return;
	if (e.pointerType === 'mouse' && !e.buttons) { letGo(e, false); return; }       // the button came up somewhere the page could not see
	if (drag.how === 'cross' || drag.how === 'wait') return;
	drag.at = place(e); if (!drag.live && apart(drag.from, drag.at) < 5) return;
	drag.live = true; frame ||= requestAnimationFrame(() => { frame = 0; pull(); });
});
/** A press on a side without a drag puts a corner into its middle. */
function pull1(d: Drag) { const q = pieceOf(d.id)!, c = cornersOf(q), a = c[d.nth!], b = c[(d.nth! + 1) % c.length]; c.splice(d.nth! + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); nth0 = d.nth! + 1; if (areaOf(c) > 1e-4) setCorners(q, c); }
function pull() {
	const d = drag; if (!d?.live) return;
	const [x, y] = d.at, [fx, fy] = d.fixed, b = sheet.getBoundingClientRect(), minX = 14 / b.width, minY = 14 / b.height;
	if (d.how === 'move') {
		const q = d.box, w = q[2] - q[0], h = q[3] - q[1], x0 = within(q[0] + x - d.from[0], 0, 1 - w), y0 = within(q[1] + y - d.from[1], 0, 1 - h);
		held = d.id; if (d.c0) slide(pieceOf(d.id)!, d.c0, d.from, d.at); else setBox(pieceOf(d.id)!, [x0, y0, x0 + w, y0 + h]);
	} else if (d.how === 'corner') {
		const q = pieceOf(d.id), c = q?.corners && cornersOf(q); if (!c) return;
		if (d.mid) c.splice(d.nth! + 1, 0, [x, y]); else c[d.nth!] = [x, y];
		if (sound(c)) { if (d.mid) { d.mid = false; d.nth!++; } nth0 = d.nth!; setCorners(q!, c); paint(); }       // where the sides would cross, the corner waits at its last place
		lens([x, y]); return;
	} else {
		if (d.id === null && (Math.abs(x - fx) < minX || Math.abs(y - fy) < minY)) return;       // a slip of the hand draws nothing
		// the side stays on its half of the fixed corner once it is long enough, and a box never gets too small to take hold of
		const nx = Math.abs(x - fx) < minX ? within(fx + (x < fx ? -minX : minX)) : x, ny = Math.abs(y - fy) < minY ? within(fy + (y < fy ? -minY : minY)) : y, q: Box = [Math.min(fx, nx), Math.min(fy, ny), Math.max(fx, nx), Math.max(fy, ny)];
		if (q[2] - q[0] < minX * 0.9 || q[3] - q[1] < minY * 0.9) return;
		if (d.id === null) d.id = make(q, false).id; else setBox(pieceOf(d.id)!, q);
	}
	paint();
}
/** A press without a drag: marks the point the visitor is asked for, takes the next box under the pointer in hand, adds a suggestion, or puts the box in hand down. With the press tool on, every press asks what stands there, also inside a box. */
function press(p: XY, fresh: boolean) {
	if (cornering) { putCorner(p); return; }
	if (asking()) { (ed.asks() ? ed : wb).press(fromFrame(p, photo!.w, photo!.h, turn)); return; }
	if (aim === 'point') mark = fromFrame(p, photo!.w, photo!.h, turn);
	else if (pressable()) return seek(p);
	else if (!fresh) { const all = under(p), on1 = all.filter((x) => x.on), next = on1[(on1.findIndex((x) => x.id === held) + 1) % on1.length] ?? all[0]; if (next) take1(pieceOf(next.id)!); else held = null; }
	paint();
}
const letGo = (e: PointerEvent, done: boolean) => {
	const d = drag; if (!d || e.pointerId !== d.pointer) return;
	const p = place(e); try { if (d.live && done) { d.at = p; pull(); } } finally { drag = null; $('.an-lens').hidden = true; }
	if (!done || d.live) return;
	if (d.how === 'cross') { if (onCross(p)) remove(d.id!); } else if (d.how === 'corner') { const q = pieceOf(d.id); if (q?.corners) { if (d.mid) { d.at = p; if (q.corners.length < MOST) pull1(d); } else nth0 = d.nth!; paint(); } } else if (apart(d.from, p) < 10) press(p, d.fresh);
};
// on the window, because a redraw can take the place under a resting finger out of the photo
addEventListener('pointerup', (e) => letGo(e, true)); addEventListener('pointercancel', (e) => letGo(e, false));
// on the document, because the drawing itself cannot hold the keyboard focus
addEventListener('keydown', (e) => {
	if (cornering && now) {
		if (e.key === 'Escape') { stopCorners(); paint(); return; }
		const busy1 = (e.target as Element).closest?.('button, a, input, summary, textarea, select'); if (e.key === 'Backspace' && cornering.length && !(e.target as Element).closest?.('input, textarea')) { e.preventDefault(); cornering.pop(); paint(); return; } if (e.key === 'Enter' && !busy1) { e.preventDefault(); endCorners(); return; }
	}
	if (e.key === 'Escape' && now && (asking() || cropper.open())) { freePhoto(); return; }
	if (held === null || drag || !now || e.ctrlKey || e.metaKey || e.altKey) return;
	if (e.key === 'Escape') { const id = held; held = null; paintThen(`w-${id}`, 'new'); } else if ((e.key === 'Delete' || e.key === 'Backspace') && heldNow() && (onPhoto || who.contains(e.target as Node)) && !(e.target as Element).closest('input, textarea, select')) { e.preventDefault(); remove(held); }
});

// ---------- objects marked by their corners ----------
const K = C.corners;
/** The corners pressed so far, in shares of the photo as shot. Null while nothing is being marked. `nth0` is the corner in hand of the held object. */
let cornering: XY[] | null = null, nth0 = 0, over0: XY | null = null;
function startCorners() { freePhoto(); seeking = null; held = null; only = false; note = null; cornering = []; paint(); show('.an-photo'); }
function stopCorners() { cornering = null; tell(K.stopped); }
const near0 = (p: XY) => !!cornering && cornering.length >= FEWEST && apart(toFrame(cornering[0], photo!.w, photo!.h, turn), p) < (!finger.matches ? 12 : cornering.length > FEWEST ? 16 : 10);       // the fourth corner of a thin band can lie close to the first one
function putCorner(p: XY) {
	if (near0(p)) { endCorners(); return; }
	const last = cornering!.at(-1); if (last && apart(toFrame(last, photo!.w, photo!.h, turn), p) < 5) return;       // the second press of a double click
	note = null; cornering!.push(fromFrame(p, photo!.w, photo!.h, turn).map((v) => within(v)) as XY); if (cornering!.length === MOST) endCorners(); else paint();
}
function endCorners() {
	let c = cornering; if (!c || c.length < FEWEST) return; const twisted = crosses(c); if (twisted) c = untwist(c);
	if (flat(c)) { if (c.length === MOST) cornering!.pop(); note = { key: key(), words: K.line }; paint(); tell(K.line); return; }
	cornering = null; over0 = null; note = twisted ? { key: key(), words: K.sorted } : null;
	const p = make([0, 0, 1, 1], false); keepCorners(p, c); nth0 = 0; reveal('who'); paint(); if (twisted) { note = { key: key(), words: K.sorted }; paintBar(); } tell([K.made(called(p).name), twisted && K.sorted].filter(Boolean).join(' ')); $(`[data-k="w-${p.id}"]`)?.focus({ preventScroll: true });
}
/** The lines between the corners pressed so far, and on to the mouse. */
function cornerPath(u: number): Node[] {
	const c = cornering!, at = c.map(onFrame), kids: Node[] = c.length ? haloed(trace(over0 ? [...c, over0] : c, false), 'an-mark') : [];
	at.forEach(([x, y], i) => kids.push(svg('circle', { cx: x, cy: y, r: (i ? 5 : 8) * u, class: `an-knob${i ? '' : ' an-now'}`, style: 'pointer-events:none' }))); return kids;
}
/** The handles of the object in hand: a square on every corner and a small round one on every side that is long enough. */
function cornerKnobs(own: XY[], u: number, coarse: boolean): Node[] {
	const k = (coarse ? 8 : 6) * u, mids = own.length < MOST ? own.flatMap((a, i) => { const b = own[(i + 1) % own.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]) > (coarse ? 90 : 60) * u ? [svg('circle', { cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, r: k * 0.8, class: 'an-knob an-mid' })] : []; }) : [];
	return [...mids, ...own.map(([x, y], i) => svg('rect', { x: x - k, y: y - k, width: 2 * k, height: 2 * k, class: `an-knob an-corner${i === nth0 ? ' an-now' : ''}` }))];
}
/** The handle under the pointer. Corners go before sides. */
function knobAt(h: Seen, p: XY, touch: boolean): { nth: number; mid: boolean; d: number } | null {
	const c = cornersOf(pieceOf(h.id)!), near = touch ? 24 : 11, at = c.map((q, nth) => ({ nth, mid: false, d: apart(p, q) })).sort((a, b) => a.d - b.d)[0]; if (at.d <= near) return at;
	if (c.length >= MOST) return null;
	const side1 = c.map((a, nth) => { const b = c[(nth + 1) % c.length]; return { nth, mid: true, d: apart(a, b) > (touch ? 90 : 60) ? apart(p, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) : 1e9 }; }).sort((a, b) => a.d - b.d)[0]; return side1.d <= near ? side1 : null;
}
/** The place under the corner in hand, four times as large as on the photo, in the half of the photo away from the hand. */
function lens(p: XY) {
	const out = $<HTMLCanvasElement>('.an-lens'), b = sheet.getBoundingClientRect(), g = out.getContext('2d')!, n = out.width; out.hidden = false; out.style.cssText = `${p[0] < 0.5 ? 'right' : 'left'}:8px;${p[1] < 0.5 ? 'bottom' : 'top'}:8px`;
	const half = out.offsetWidth / 8, hx = half / b.width, hy = half / b.height, r: Box = [p[0] - hx, p[1] - hy, p[0] + hx, p[1] + hy]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); draw(out, onScreen(), photo!.w, photo!.h, turn, r); g.setTransform(1, 0, 0, 1, 0, 0);
	const q = pieceOf(held), c = q?.corners ? cornersOf(q) : [], X = (v: XY): XY => [(v[0] - r[0]) / (2 * hx) * n, (v[1] - r[1]) / (2 * hy) * n];
	for (const [w, s] of [[5, 'rgb(0 0 0 / 0.6)'], [2, '#fff']] as [number, string][]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); c.map(X).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); }
}
// the mouse draws the next side before it is pressed
sheet.addEventListener('pointermove', (e) => { if (!cornering?.length || e.pointerType !== 'mouse') return; over0 = fromFrame(place(e), photo!.w, photo!.h, turn); frame ||= requestAnimationFrame(() => { frame = 0; if (cornering) paintPhoto(); }); });
sheet.addEventListener('pointerleave', () => { if (over0) { over0 = null; if (cornering) paintPhoto(); } });
const cornerTop = el('div', { class: 'an-co-top' }), cornerIn = el('div', { class: 'an-co-in' }); $('.an-corners').append(cornerTop, cornerIn);
const cornerAt = ([[C.across, 0], [C.down, 1]] as [string, 0 | 1][]).map(([name, i]) => slider('.an-co-in', `co${i}`, name, [0, 100, 0.5], (v) => { const p = pieceOf(held); if (!p?.corners) return; const c = cornersOf(p); c[nth0] = [...c[nth0]] as XY; c[nth0][i] = v / 100; if (sound(c)) setCorners(p, c); paint(); }));
function paintCorners(h: Seen | null) {
	const p = h?.corners ? pieceOf(h.id)! : null, c = p ? cornersOf(p) : []; $('.an-corners').hidden = !p; if (!p) { fill('.an-co-top'); return; } nth0 = Math.min(nth0, c.length - 1);
	fill('.an-co-top', group(K.title(h!.name), ...c.map((_, i) => chip(`co-${i}`, String(i + 1), i === nth0, () => { nth0 = i; paint(); }))), tip('corner', K.how),
		el('div', { class: 'an-chips an-do' }, c.length < MOST && act('co-put', K.put, () => { const i = longest(c, W(), H()), n = c[(i + 1) % c.length]; c.splice(i + 1, 0, [(c[i][0] + n[0]) / 2, (c[i][1] + n[1]) / 2]); nth0 = i + 1; setCorners(p, c); paintThen('co-put', `co-${nth0}`); }), c.length > FEWEST && act('co-drop', K.drop, () => { let left = c.filter((_, i) => i !== nth0); if (crosses(left)) left = untwist(left); if (flat(left)) { note = { key: key(), words: K.keep }; paintBar(); tell(K.keep); return; } nth0 = Math.min(nth0, left.length - 1); setCorners(p, left); paintThen(`co-${nth0}`); }), act('co-box', K.box, () => { setBox(p, h!.box); paintThen('corners'); })));
	for (const e of cornerTop.querySelectorAll('[data-k^="co-"][aria-pressed]')) e.setAttribute('aria-label', K.nth(Number((e as HTMLElement).dataset.k!.slice(3)) + 1));
	cornerAt.forEach((s, i) => s.set(Math.round(c[nth0][i] * 200) / 2, whole(c[nth0][i])));
}

// ---------- the crops ----------
/** A small picture of one crop with the guide lines of its methods. Its shape is fixed, its width gives way in a narrow column. */
function thumb(crops: Crop[], tall: number, wide: number) {
	const r: Box = crops[0]?.rect ?? [0, 0, 1, 1], a = (r[2] - r[0]) * W() / ((r[3] - r[1]) * H()), h = Math.min(tall, wide / a), w = h * a, out = canvas(w * 2, h * 2);
	if (small) out.getContext('2d')!.drawImage(small, r[0] * small.width, r[1] * small.height, (r[2] - r[0]) * small.width, (r[3] - r[1]) * small.height, 0, 0, out.width, out.height);
	const d = crops.map((c) => guidePath(c, [0, 0, w, h])).join('');
	return el('span', { class: 'an-thumb', style: `width:${w.toFixed(1)}px;aspect-ratio:${a.toFixed(4)}` }, out, !!d && svg('svg', { viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true' }, ...haloed(d, 'an-guide')));
}
function card(k: string, name: string, crops: Crop[], why: string | null, pressed: boolean, run: (e: MouseEvent) => void) {
	const body = [el('span', { class: 'an-frame' }, why ? null : thumb(crops, 76, 104)), el('b', {}, name)], c = crops[0] as Crop | undefined;
	if (why) return el('div', { class: 'an-card an-none' }, ...body, el('span', {}, why));
	return el('button', { type: 'button', class: 'an-card', 'data-k': k, 'aria-pressed': String(pressed), onclick: run }, ...body,
		el('span', {}, [c && crops.length === 1 && lead(seated(c)), C.kept((c?.kept ?? 1) * stays())].filter(Boolean).join(', ')), el('span', {}, pixels(c?.rect ?? [0, 0, 1, 1])), ...(c ? does(c.rect).map((x) => el('span', {}, lead(x))) : []));
}
/** On a phone the photo above the cards can change its height with the choice. The cards stay where the finger is. */
function keepCard() { if (!narrow.matches) return; const y = $('.an-cards').getBoundingClientRect().top; requestAnimationFrame(() => requestAnimationFrame(() => { const d = $('.an-cards').getBoundingClientRect().top - y; if (Math.abs(d) > 2) scrollBy({ top: d, behavior: 'instant' }); })); }
function paintCards() {
	// the crop made by hand begins here; while it is on the photo, its button stands under the photo instead
	fill('.an-hand', !cropper.rect() && act('byhand', now.mine ? cropper.words.edit : cropper.words.start, startByHand));
	fill('.an-shapes', cropper.open() ? tip('wait', cropper.words.shapesWait as Tip) : group(C.shape, ...SHAPES.map((s) => chip(`s-${s.id}`, lead(shapeName(s.id)), shape === s.id, () => setShape(s.id)))));
	const middle = now.using === 'middle' && aim !== 'point';
	fill('.an-hint', middle ? tip('needs', C.needs) : !now.using && el('p', { class: 'an-small' }, C.pointOut), middle && el('div', { class: 'an-chips' }, act('h-box', C.addSubject, (e) => { reveal('who'); add(false); who.querySelector<HTMLElement>(`[data-k="w-${held}"]`)?.focus({ preventScroll: e.detail > 0 }); show('.an-photo'); }), act('h-point', C.markPoint, (e) => { freePhoto(); aim = 'point'; $<HTMLDetailsElement>('.an-build').open = true; paint(); $('[data-k="a-point"]').focus({ preventScroll: e.detail > 0 }); show('.an-photo'); })));
	fill('.an-cards', card('c-shot', turn ? C.whole : ed.on() ? ed.words.page.whole : wb.settings() ? C.balance.whole : T.asShot, [], null, !now.crops.length, (ev) => { if (ev.detail) keepCard(); drop(); }), ...now.cards.map((e) => {
		return card(`c-${e.methods[0]}`, names(e.methods), e.crops, e.why && (e.why === 'noTarget' ? C.noTarget : C.why[e.why]), e === now.mine, (ev) => { const m = e.methods[0]; if (ev.detail) keepCard(); if (e === now.mine) drop(); else { cropper.clear(); pick = { method: m, spot: e.crops[0].spot, early: stale }; paint(); }
			// the pressed card may have joined another one that now shows the same crop; a key press also brings it into view
			if (document.activeElement === document.body) $(`[data-k="c-${now.cards.find((c) => c.methods.includes(m))!.methods[0]}"]`)?.focus({ preventScroll: ev.detail > 0 });
		});
	}));
}
const show = (s: string) => $(s).scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
/** The choices that change how every card is built. */
function paintBuild() {
	const many = now.t.parts.length > 1, chosen = aim === 'group' && !many ? 'subject' : aim, aims: [Aim, string, boolean][] = [['subject', many ? C.each : C.subject, true], ...(many ? [['group', C.together, true] as [Aim, string, boolean]] : []), ['line', C.line, first!.horizonY !== null || now.level !== null], ['point', C.point, true], ...(vanish.point() ? [['meet', vanish.placeable() ? vanish.words.target : vanish.words.targetOut, vanish.placeable()] as [Aim, string, boolean]] : [])];
	fill('.an-target', group(C.target, ...aims.map(([a, name, there]) => chip(`a-${a}`, there || a === 'meet' ? name : `${name}, ${C.notFound}`, chosen === a, () => { if (a === 'point') freePhoto(); aim = a; paint(); }, null, !there))), aim === 'point' && el('p', { class: 'an-small' }, wb.asks() ? C.balance.pointLater : now.adrift ? C.pointOut : `${C.pointHint}${mark ? '' : ` ${C.pointStart}`}`));
	points.forEach((s, i) => { s.box.hidden = aim !== 'point'; s.set(Math.round((mark?.[i] ?? 0.5) * 100), whole(mark?.[i] ?? 0.5)); });
	fill('.an-on', group(C.on, chip('on-cross', C.cross, on === 'cross', () => setOn('cross')), chip('on-line', C.single, on === 'line', () => setOn('line'))), tip('on', C.onHint));
	scale.set(Math.round(size * 100), whole(size));
	fill('.an-faces', !!now.using && !now.t.line && group(C.faces, ...([[null, C.noFace], ['left', C.faceLeft], ['right', C.faceRight]] as ['left' | 'right' | null, string][]).map(([f, name]) => chip(`f-${f}`, name, faces === f, () => { faces = f; paint(); if (f) tell(aheadWords()); }))), !!now.using && !now.t.line && (aheadWords() ? el('p', { class: 'an-ahead' }, aheadWords()) : tip('ahead', C.aheadHow)), !!now.using && !now.t.line && folded('studies', C.aheadStudies, el('p', { class: 'an-small' }, C.aheadFound)));
}

/** Everything about the crop the visitor picked: each method on the card, its places, and the same method in the other shapes. */
function paintPick() {
	const kids: Kid[] = [], how: Kid[] = [], r = rect(), t = now.t, untouched = (c?: Crop) => !!c && c.method === 'even' && c.kept > 0.999;
	if (now.mine && pick) {
		const card = now.mine, many = card.methods.length > 1, several = t.each, about = (m: Method) => { const M = C.methods[m]; return several && m !== 'even' && m !== 'fill' ? (m === 'centre' ? M.how(C.thingName.group) : `${M.how(C.thingName.object)} ${m === 'spiral' ? C.severalCurve : C.severalLines}`) : M.how(thingOf(now.using ?? 'middle')); };
		kids.push(el('h3', {}, names(card.methods)));
		for (const m of card.methods) how.push(el('p', {}, many && el('b', {}, `${C.methods[m].name}. `), `${about(m)} ${C.methods[m].found}`));
		card.methods.forEach((m, i) => {
			const places = placesOf(m, W(), H(), ratioOf(shape), now.t) as Crop[];
			if (places.length > 1) kids.push(group(many ? C.placesOf(C.methods[m].name) : C.places, ...places.map((p) => chip(`p-${m}-${p.spot}`, `${placeNow(p)}, ${C.kept(tighter(p, size).kept * stays())}`, p.spot === card.crops[i].spot, () => { pick = { method: m, spot: p.spot, early: stale }; paint(); }))));
		});
		const near = METHODS.filter((m) => !card.methods.includes(m) && !untouched(card.crops[0]) && (now.using || m === 'even')).flatMap((m) => {
			const p = placesOf(m, W(), H(), ratioOf(shape), now.t); return Array.isArray(p) ? p.filter((x) => !untouched(x) && alike(tighter(x, size).rect, r)).slice(0, 1).map((x) => `${C.methods[m].name}${p.length > 1 ? ` (${placeName(x)})` : ''}`) : [];
		});
		if (near.length) how.push(el('p', {}, C.near(near.join(', '))));
		const d = does(r), e = effect(r, t); if (d.length) kids.push(el('p', {}, d.map((x) => `${lead(x)}.`).join(' ')));
		if (now.subject && !e.cut.length && !e.gone.length) kids.push(el('p', {}, C.size(now.subject.share, within(now.subject.share / now.crops[0].kept), now.subject.parts > 1)));
		kids.push(folded('explain', T.explain, ...how));
	}
	{ const s = faces && sides(); if (s && !('words' in s)) kids.push(el('p', {}, aheadWords())); }

	if (cropper.rect() && !now.mine) { const d = does(r); if (d.length) kids.push(el('p', {}, d.map((x) => `${lead(x)}.`).join(' '))); }
	if (now.crops.length || turn || recoloured()) kids.push(mine ? tip('save', [C.saveNote(recoloured())[0], C.saveNote(recoloured())[1] + (ed.on() ? ` ${ed.words.page.save}` : '')]) : tip('site', C.siteNote));
	if (now.mine && pick) {
		const m = pick.method, spot = pick.spot;
		kids.push(folded('minis', C.shapes(C.methods[m].name), el('div', { class: 'an-minis' }, ...SHAPES.map((s) => {
			const p = placesOf(m, W(), H(), s.r, now.t), c = Array.isArray(p) ? tighter(p.find((x) => x.spot === spot) ?? startOf(p, on, now.t), size) : null, label = lead(shapeName(s.id));
			return c ? el('button', { type: 'button', class: 'an-mini', 'data-k': `m-${s.id}`, 'aria-pressed': String(shape === s.id), onclick: () => setShape(s.id) }, el('span', { class: 'an-frame' }, thumb([c], 64, 92)), el('b', {}, label), el('span', {}, C.kept(c.kept * stays()))) : el('div', { class: 'an-mini an-none' }, el('span', { class: 'an-frame' }), el('b', {}, label), el('span', {}, C.why[p as keyof typeof C.why]));
		}))));
	}
	fill('.an-pick', ...kids);
}
/** The end of a saved copy's name: its method and shape, and what else was changed. */
const tagOf = (balance = true) => [!now.mine && cropper.rect() && cropper.tag(), now.mine && `${now.mine.methods.join('-')}-${shape.replace(':', 'x')}`, turn && 'rotated', balance && wb.words.fileTag(wb.settings())].filter(Boolean).join('-'), tagged = (tag: string, l: Look | null) => [tag, l && ed.words.page.fileTag].filter(Boolean).join('-');
async function keep() {
	if (!photo || saving || stale) return;
	catchUp(); const r = rect(), p = photo, was = key(), s = here, cut = copy(s?.cut ?? null); saving = true; paintBar(); let words = C.saveFailed;
	try {
		const f = await save(p, turn, r, tagged(tagOf(), ed.settings()), wb.settings(), ed.settings()); give(f.blob, f.name); if (s) s.got = cut;
		words = C.saved(f.w, f.h) + (f.smaller ? ` ${C.smaller}` : '');
	} catch { /* the words already say so */ }
	saving = false; note = { key: was, words }; if (res) paintBar(); if (words === C.saveFailed) seeNote();
}

// ---------- the photo as shot beside the choice, the readings, the two lists ----------
let pairOf = '';
function paintPair() {
	const box = $('.an-pair'), k = key(); box.hidden = !turn && !recoloured(); if (box.hidden) { pairOf = ''; return; } if (k === pairOf) return; pairOf = k;
	const one = (cap: string, from: HTMLCanvasElement, tn: number, r: Box) => {
		const f = frameOf(photo!.w, photo!.h, tn), w = (r[2] - r[0]) * f.w, h = (r[3] - r[1]) * f.h, k = 900 / Math.max(w, h), out = canvas(w * k, h * k);
		draw(out, from, photo!.w, photo!.h, tn, r); out.setAttribute('role', 'img'); out.setAttribute('aria-label', cap);
		return el('figure', {}, out, el('figcaption', {}, cap));
	};
	box.replaceChildren(one(T.asShot, photo!.view, 0, [0, 0, 1, 1]), one(ed.on() ? (wb.settings() ? ed.words.page.captionBoth : ed.words.page.caption).slice(0, -1) : wb.settings() ? C.balance.caption.slice(0, -1) : T.chosen, finished(), turn, rect()));
}
/** The photo as shot, with the subject the visitor has settled on. */
const shot = () => { const f = first!; return { w: photo!.w, h: photo!.h, lean: f.lean, leanFrom: f.leanFrom, horizonY: f.horizonY, tone: f.tone, subject: together(counted(areas(f, 0))) }; };
function paintLists() {
	const base = advise(shot(), exif, turn, nearEdge(now.list)), more = now.crops.length ? aboutCrop(rect(), W() / photo!.w, H() / photo!.h) : { post: [], shoot: [] }, list = (a: Advice[], of: string) => (a.length ? el('ul', {}, ...a.map((x, i) => el('li', {}, tip(`${of}${i}-${x.id}`, split(say(lang, x)))))) : tip(`${of}-none`, T.nothing));
	fill('.an-lists', el('section', { id: 'an-edit' }, el('h2', {}, T.post), recoloured() && el('p', { class: 'an-small' }, ed.on() ? ed.words.page.notes : C.balance.notes), list([...base.post, ...more.post], 'post')), el('section', { id: 'an-next' }, el('h2', {}, T.shoot), list([...base.shoot, ...more.shoot], 'shoot')));
}
function paintFound() {
	const r = res!, s = now.subject, R = C.rows, other = recoloured(), again = ed.on() ? ed.tone() : wb.tone(), cam = C.camera(exif.shutter, exif.iso, exif.focal), n = r.lines.length;
	const light = (o: Result['tone']): [string, string][] => [[R.light, C.of100(o.mean)], [R.tones, C.range(o.p5, o.p95)], [R.white, C.share(o.blown)], [R.black, C.share(o.crushed)], [R.colour, C.colourOf(o.saturation)], [R.grey, C.tint(o.castA, o.castB)]];
	const table = (list: [string, string][]) => el('dl', {}, ...list.map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b))));
	const rows: [string, string][] = [
		[R.subject, s ? `${T.subjectAt(...s.centre)}${s.parts > 1 ? `, ${C.several(s.parts)}` : ''}` : now.list.some((p) => !p.on && !p.out) ? C.noneChosen.subject : C.none],
		...(s ? [[T.room, roomOf(s.box).map(([side, v]) => `${T.sides[side]} ${whole(v)}`).join(', ')] as [string, string]] : []),
		[R.line, r.horizonY === null ? C.none : T.horizonAt(r.horizonY)], [R.lines, n ? C.linesFound(n, lineShare(r.lines[0])) : C.none], ...(isOn('gaze') && known.gaze ? [] : [[R.eye, T.weightAt(...r.weight)] as [string, string]]), [R.lean, first!.leanFrom ? (turn ? C.degShot(C.deg(first!.lean)) : C.deg(first!.lean)) : C.noLean],
		...(other ? [] : light(first!.tone)),
		...(cam ? [[R.camera, cam] as [string, string]] : []),
		...(Object.keys(EXTRAS) as Extra[]).filter((x) => x !== 'press' && isOn(x) && known[x]).map((x) => [D.names[x], saysOf(x)] as [string, string]),
	];
	// with another white balance or other settings, light and colour are measured a second time, and both results say what they belong to
	fill('.an-found', el('h2', { id: 'an-measured' }, T.found), table(rows), ...(other ? [el('h3', {}, wb.words.numbers.first.visitor), table(light(first!.tone)), el('h3', {}, ed.on() ? ed.words.page.numbers : wb.words.numbers.chosen), again ? table(light(again)) : el('p', { class: 'an-small' }, C.balance.working), el('p', { class: 'an-small' }, ed.on() ? ed.words.page.rest : wb.words.numbers.rest)] : []));
}
/** Draws the whole page again from the choices. Sliders are only set, never replaced. */
function paint() { if (!photo || !res || !first) return; now = think(); if (moved) { moved = false; note = { key: key(), words: C.movedPlace(C.methods[pick!.method].name) }; } tones.frame(turn, rect(), !!now.crops.length); ed.frame(turn, rect()); paintTurn(); paintWho(); paintPhoto(); paintBar(); paintKeys(); paintCards(); paintBuild(); paintPick(); paintPair(); paintLists(); paintFound(); paintMore(); vanish.paint(); noteCut(); seen = seenNow(); }

// while the crop moves, the line under the photo and the entry in the list follow; the rest waits until it has come to rest
const cropper = freeCrop($('.an-photo'), lang, (live) => { if (!photo || !res || !first) return; if (live) { now.crops = cropper.crops(); paintAfter(); paintBar(); noteCut(); faceLook.follow(facesNow()); } else paint(); }, () => $<HTMLElement>('[data-k="byhand"]'));
$('.an-free').append(cropper.panel);
// the tones and the pictures of the readings share one place over the photo, so each switches the others off and the page says so
const tones = toneView($('.an-tone'), lang, () => { wb.stop(); ed.stop(); const on = (['gaze', 'depth'] as Extra[]).filter(isOn); on.forEach(toggleExtra); if (on.length) note = { key: key(), words: toneText(lang).instead(on.map((x) => D.names[x]).join(', ')), tones: true }; else if (note?.tones) note = null; }, (switched) => { if (!photo || !res || !first) return; paintPhoto(); if (switched) { paintBar(); paintKeys(); } });
/** Changed colours do not show in the tones. So when the visitor changes them, the photo takes its own colours back, and the line under it says so for as long as a slider moves. */
const seenNow = () => [coloursKey(wb.settings(), null), coloursKey(null, ed.settings())]; let seen = ['', ''];
function showColours() { const k = seenNow(), light = k[1] !== seen[1], new1 = k.some((v, i) => v && v !== seen[i]), both = [toneText(lang).toBalance, ed.words.page.tonesOff]; if (new1 && tones.off()) note = { key: key(), words: both[light ? 1 : 0], tones: true }; else if (note && both.includes(note.words)) note.key = key(); seen = k; }
// the handle rests while something else has the photo: the crop alone on the screen, or a crop that is being made by hand
const vanish = vanishView($('.an-photo'), $('.an-vanish'), lang, () => photo && res && first && { w: photo.w, h: photo.h, turn, lines: stale ? null : res.lines, lw: res.w, lh: res.h, free: !shut() && !asking() && !cropper.open() && !cornering }, () => { if (aim === 'meet' && !vanish.point()) aim = 'subject'; paint(); }, () => { freePhoto(); only = false; });
const gridList = gridPanel($('.an-grids'), lang, () => { camLines = false; paintPhoto(); });
const hand = slider('.an-turn', 'turn', C.byHand, [-10, 10, 0.1], (v) => setTurn(-v, 260));
const boxes = ([[C.boxX, 0], [C.boxY, 1], [C.boxW, 2], [C.boxH, 3]] as [string, number][]).map(([name, i]) => slider('.an-who-box > div', `b${i}`, name, i < 2 ? [0, 100, 1] : [2, 100, 1], (v) => resize(i, v)));
const points = ([[C.across, 0], [C.down, 1]] as [string, 0 | 1][]).map(([name, i]) => slider('.an-point', `p${i}`, name, [2, 98, 1], (v) => { const m: XY = mark ? [...mark] : [0.5, 0.5]; m[i] = v / 100; mark = m; aim = 'point'; paint(); }));
const scale = slider('.an-size', 'size', C.tight, [40, 100, 1], (v) => { size = v / 100; paint(); });
const short = slider('.an-short', 'least', C.least, [1.5, 50, 0.5], (v) => { least = v / 100; paintKeys(); paintPhoto(); });

// ---------- white balance ----------
/** On a phone the photo and its buttons stand above White balance. When they grow or shrink because of something done there, the page scrolls along, so nothing moves away from the finger. */
function steady(run: () => void) { const title = $('.an-wb > summary'), y = title.getBoundingClientRect().top; run(); if (y < innerHeight) scrollBy(0, title.getBoundingClientRect().top - y); }       // a title below the screen has nothing on the screen to hold still
/** While a slider moves only the photo and the line under it follow. The rest of the page comes when the picture is worked out. */
const redrawn = () => { if (photo && res && now) steady(() => { showColours(); paintPhoto(); paintBar(); }); }, renewed = () => { if (photo) steady(() => { if (res && now) showColours(); pairOf = ''; shrinkIt(); paint(); }); };
/** This part has a file of its own. The page gives it the photo and hands it the presses it asks for. Everything that draws, saves or describes the photo asks it for the picture and the settings. */
const wb = balancePart($<HTMLDetailsElement>('.an-wb'), lang, { el, fill, slider, tell }, {
	draw() { ed.balanced(200); redrawn(); }, changed() { ed.balanced(0); renewed(); }, mixed: () => ed.on(),
	asks() { held = drag = null; if (wb.asks()) { ed.stop(); cropper.done(); seeking = cornering = null; steady(() => { note = tones.off() ? { key: key(), words: toneText(lang).toPress, tones: true } : null; bare = true; paint(); }); show('.an-photo'); } else { if (note?.tones) note = null; steady(paint); } },
	opened(open) { bare = open || partOpen('ed'); if (photo && res && now) steady(() => { paintPhoto(); paintBar(); paintKeys(); }); },
});
// ---------- light and colour ----------
/** The second part that changes the colours. It asks the white balance for its settings and puts both into one calculation. */
const ed = editPart($<HTMLDetailsElement>('.an-ed'), lang, { el, fill, slider, tell }, {
	draw: redrawn, changed: renewed, swap: () => wb.again(), balance: () => wb.settings(), setBalance: (s) => wb.put(s),
	asks() { held = drag = null; if (ed.asks()) { wb.stop(); cropper.done(); seeking = cornering = null; steady(paint); show('.an-photo'); } else steady(paint); },
	opened(open) { bare = open || partOpen('wb'); if (photo && res && now) steady(() => { paintPhoto(); paintBar(); paintKeys(); }); },
	centre() { if (!photo || !res || !first || !now) return null; const b = now.subject?.box; return b ? fromFrame([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], photo.w, photo.h, turn) : [0.5, 0.5]; },
	others: () => (here && many() ? shots.filter((s) => s !== here && !s.bad).map((s) => ({ key: s.key, name: s.name, has: !!settingsOf(s.light) })) : []),
	copy(keys1, set) {
		for (const s of shots) if (s !== here && keys1.includes(s.key)) {
			s.light = withCopied(s.light, set); dress(s);
		}
		markRows(); paintGet();
	},
	list: {
		glance: (key1) => glance(key1 === null ? photo!.blob : shots.find((s) => s.key === key1)!.file), things: seeThings, thingsDone, lookOf: (key1) => { const s = shots.find((x) => x.key === key1); return lookWith(s ? settingsOf(s.light) : null, s ? balanceOf(s) : null); }, fileOf: (key1) => shots.find((s) => s.key === key1)!.file, open: () => ({ file: photo!.blob, kept: { turn, rect: rect() }, name: here!.name }), keptOf: (key1) => { const c = shots.find((x) => x.key === key1)?.cut; return c ? { turn: c.turn, rect: c.rect } : undefined; },
		match(list1) {
			const before = new Map<Shot, Before>(); for (const { key: k, set, balance } of list1) { const s = shots.find((x) => x.key === k); if (!s || s === here) continue; const was = { light: s.light, choice: s.choice?.balance, balance: s.balance }; s.light = withCopied(s.light, set, { model: here!.name }); if (coloursKey(balanceOf(s), null) !== coloursKey(balance, null)) setBalance(s, { ...(s.choice?.balance ?? s.balance ?? { places: [], whole: null }), settings: balance, hand: balance, touched: true }); before.set(s, { ...was, now: stamp(s) }); dress(s); }
			lastMatch = { model: here!, before }; markRows(); paintGet();
		},
		async save(list1, heard) {
			if (packing) return null; const list2 = list1.map(({ key: k, got }) => { const s = shots.find((x) => x.key === k)!; return { s, cut: got ? cutWith(s, withCopied(s.light, got.set, { model: here!.name }), got.balance) : s.cut }; });
			return getAll(list2, heard);
		},
		halt() { if (performance.now() - began > 400) halt = true; },
		matched: () => !!lastMatch && lastMatch.model === here,
		unmatch() {
			let back = 0, kept = 0; for (const [s, was] of lastMatch?.before ?? []) { if (!shots.includes(s)) continue; if (stamp(s) !== was.now) { kept++; continue; } s.light = was.light && s.light ? withReasons(was.light, s.light) : was.light;
				if (s.choice) { const { places, whole } = s.choice.balance; s.choice = { ...s.choice, balance: { ...(was.choice ?? was.balance ?? { settings: null, hand: null, touched: false }), places, whole } }; } else s.balance = was.balance;       // reasons, and grey places that were measured since, stay
				dress(s); back++; }
			lastMatch = null; markRows(); paintGet(); return { back, kept };
		},
	},
});

// ---------- looking closer ----------
/** The readings the visitor can switch on. Each brings its own files, which come only then and only once. What it finds is shown or suggested; no box and no crop changes until the visitor presses something. */
const EXTRAS = JSON.parse(root.dataset.more!) as Record<Extra, [url: string, bytes: number][]>;
/** One helper for each reading that is on. `worker` reads the photo `key` at the moment. `hand` belongs to the press tool: the small half that stays open and answers presses on the photo `sees`. `trouble`: the files did not load. `failed`: the photos on which the reading itself stopped. */
interface Helper { files: ArrayBuffer[] | null; wasm: WebAssembly.Module | null; done: number; worker: Worker | null; key: number; hand: Worker | null; sees: number; trouble: boolean; failed: Set<number> }
/** A model takes a lot of memory while it works, and a phone closes a page that takes too much. So each one is opened for one photo and closed after it, and only this many work at the same time. */
const AT_ONCE = matchMedia('(pointer: coarse)').matches || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) < 8 ? 1 : 3;
const helpers = new Map<Extra, Helper>(), kept1 = new Map<string, { file: Promise<ArrayBuffer>; got: number; tell: Set<(n: number) => void> }>(), D = C.closer;
const isOn = (x: Extra) => helpers.has(x);
/** A file of this site, kept for the time the page is open. A failed one can be asked for again. */
function bring(url: string, at: (n: number) => void) {
	let p = kept1.get(url);
	if (!p) { const q = p = { got: 0, tell: new Set(), file: loadFile(url, (n) => { q.got = n; for (const f of q.tell) f(n); }).then((b) => b.buffer as ArrayBuffer) } as { file: Promise<ArrayBuffer>; got: number; tell: Set<(n: number) => void> }; kept1.set(url, p); p.file.catch(() => kept1.delete(url)); }
	p.tell.add(at); at(p.got); return p.file;
}
/** The compiled runtime comes from the worker that measures, with the first photo. */
let gotRuntime: (m: WebAssembly.Module) => void; const runtime = new Promise<WebAssembly.Module>((r) => { gotRuntime = r; });
/** The model that recognises sky, water, plants and so on for the matching of looks. It comes with the first matching. One worker reads all photos of a matching, one after another, and is closed after the last. */
const THINGS_FILE = JSON.parse(root.dataset.things!) as [url: string, bytes: number]; let eye: { w: Worker; n: number; stop: (why: unknown) => void } | null = null;
async function seeThings(rgb: Rgb, at: (share: number) => void): Promise<Things> {
	const file = await bring(THINGS_FILE[0], (n) => at(n / THINGS_FILE[1])), wasm = await Promise.race([runtime, new Promise<never>((_, no) => setTimeout(() => no(new Error('runtime')), 20000))]);
	if (!eye) { const w = helperWorker(); eye = { w, n: 0, stop: () => {} }; w.postMessage({ open: 'things', wasm, files: [file] } satisfies AskMore); }
	const mine = eye, key = ++mine.n; return new Promise((good, bad) => {
		mine.stop = (why) => { mine.w.terminate(); if (eye === mine) eye = null; bad(why); }; mine.w.onerror = (e) => mine.stop(e.message || 'worker');
		mine.w.onmessage = ({ data }: MessageEvent<AnswerMore>) => { if ('failed' in data) mine.stop(data.failed); else if ('things' in data && data.key === key) good(data.things); };
		mine.w.postMessage({ key, photo: rgb, mask: new Uint8Array() } satisfies AskMore);
	});
}
function thingsDone() { eye?.stop('closed'); }
const helperWorker = () => new Worker(new URL('./closer.ts', import.meta.url), { type: 'module' });
function closeExtra(h: Helper) { h.worker?.terminate(); h.hand?.terminate(); h.worker = h.hand = null; h.sees = NaN; }
function toggleExtra(x: Extra) {
	const h = helpers.get(x); if ((x === 'gaze' || x === 'depth') && note?.tones) note = null;
	if (h) { closeExtra(h); helpers.delete(x); if (x === 'press') seeking = null; if (AT_ONCE === 1) for (const [url] of EXTRAS[x]) kept1.delete(url); askExtras(); paint(); return; }
	const mine1: Helper = { files: null, wasm: null, done: 0, worker: null, key: NaN, hand: null, sees: NaN, trouble: false, failed: new Set() }; helpers.set(x, mine1); if (x === 'press') { cropper.done(); cornering = null; }
	// the two pictures laid over the photo would hide each other
	const other = ({ gaze: 'depth', depth: 'gaze' } as Partial<Record<Extra, Extra>>)[x]; if (other && isOn(other)) toggleExtra(other); if (other && tones.off()) note = { key: key(), words: toneText(lang).gone(D.names[x]), tones: true };
	void fetchExtra(x, mine1); paint();
}
/** What did not work on the open photo. A reading that stopped on one photo is tried again on the next one. */
const sad = (x: Extra, h: Helper) => h.trouble || (h.failed.has(keyNow()) && (x === 'press' ? !pressable() : !known[x]));
function lostExtra(x: Extra, h: Helper, why: unknown, photo1?: number) { if (helpers.get(x) !== h) return; console.warn(String(why)); closeExtra(h); if (photo1 === undefined) h.trouble = true; else h.failed.add(photo1); if (x === 'press') seeking = null; askExtras(); paint(); }
async function fetchExtra(x: Extra, h: Helper) {
	const files = EXTRAS[x], got = files.map(() => 0), all = files.reduce((n, f) => n + f[1], 0);
	try {
		const [wasm, ...parts] = await Promise.all([runtime, ...files.map(([url], i) => bring(url, (n) => { got[i] = n; const v = Math.min(99, Math.floor(got.reduce((a, b) => a + b, 0) / all * 100)); if (v !== h.done && helpers.get(x) === h) { h.done = v; paintMore(); } }))]);
		if (helpers.get(x) !== h) return;
		h.wasm = wasm; h.files = parts; askExtras(); paintMore();
	} catch (e) { lostExtra(x, h, e); }
}
/** Gives the open photo to every reading that has not seen it yet, as many at a time as the device can take. A photo that was left gives up its place. */
function askExtras() {
	const k = keyNow(); for (const h of helpers.values()) if (h.worker && h.key !== k) { h.worker.terminate(); h.worker = null; }
	if (!first || !raw || !maskNow) return;
	for (const [x, h] of helpers) {
		if ([...helpers.values()].filter((o) => o.worker).length >= AT_ONCE) return;
		if (h.files && !h.worker && !sad(x, h) && (x === 'press' ? h.sees !== k : !known[x])) readExtra(x, h);
	}
}
function readExtra(x: Extra, h: Helper) {
	const k = h.key = keyNow(), w = h.worker = helperWorker(), lost = (why: unknown) => { if (h.worker === w) lostExtra(x, h, why, k); };
	w.onerror = (e) => lost(e.message || 'worker');
	w.onmessage = ({ data }: MessageEvent<AnswerMore>) => {
		if (helpers.get(x) !== h || h.worker !== w) return;
		if ('failed' in data) return lost(data.failed);
		w.terminate(); h.worker = null;
		if ('sight' in data) handOf(h).postMessage({ key: k, sight: data.sight } satisfies AskMore, data.sight.feeds.map((f) => f.data.buffer));
		else if ('found' in data && k === keyNow() && first) { (known as Record<Extra, unknown>)[x] = data.found; joinLater(); paint(); }
		askExtras();
	};
	w.postMessage({ open: x === 'press' ? 'sight' : x, wasm: h.wasm!, files: x === 'press' ? h.files!.slice(0, 1) : h.files! } satisfies AskMore);
	w.postMessage({ key: k, photo: raw!, mask: maskNow! } satisfies AskMore);
}
/** The half of the press tool that stays open. */
function handOf(h: Helper) {
	if (h.hand) return h.hand;
	const w = h.hand = helperWorker(), lost = (why: unknown) => { if (h.hand === w) lostExtra('press', h, why, keyNow()); };
	w.onerror = (e) => lost(e.message || 'worker');
	w.onmessage = ({ data }: MessageEvent<AnswerMore>) => {
		if (helpers.get('press') !== h || h.hand !== w) return;
		if ('failed' in data) return lost(data.failed);
		if ('found' in data) { h.sees = data.key; if (data.key === keyNow()) paint(); }
		if ('pressed' in data && seeking?.id === data.id) { const into = seeking.box; seeking = null; settlePress(data.pressed, into); }
	};
	w.postMessage({ open: 'press', wasm: h.wasm!, files: h.files!.slice(1) } satisfies AskMore);
	return w;
}
const keyNow = () => here?.key ?? -1;
/** What a suggestion came with: something at the edge, or a thing with a name. */
const given = (id: number): { box: Box; side?: Spot['side'] } | undefined => (id >= DEEP ? known.depth?.pokes[id - DEEP] : id >= NAMED ? known.names?.[id - NAMED] : first!.edges[id - EDGE]);
const overlap1 = (a: Box, b: Box) => { const s = shared(a, b); return s / (size0(a) + size0(b) - s || 1); };
/** New finds join the suggestions under the first free letters and numbers. What is there already in nearly the same place is not suggested twice. */
function joinFinds() {
	const add1 = (id: number, box: Box, out: boolean) => {
		if (pieces.some((p) => p.id === id)) return;
		const same = pieces.some((p) => { const b = boxOf(p); return !!b && (overlap1(b, box) > (out ? 0.3 : 0.45)); });
		if (!same) pieces.push({ id, out, on: false, n: freeOf(out) });
	};
	known.names?.forEach((f, i) => add1(NAMED + i, f.box, false)); known.depth?.pokes.forEach((p, i) => add1(DEEP + i, p.box, true));
}
/** The same for finds that arrive while the visitor is at work. They change nothing the visitor would want to undo. */
function joinLater() { const same = state() === started; joinFinds(); if (same) started = state(); }

// ---------- pressing a thing ----------
let seeking: { id: number; at: XY; box?: number } | null = null, sought = 0;
const pressable = () => helpers.get('press')?.sees === keyNow();
/** Asks what stands where the visitor pressed. */
function seek(p: XY) {
	const at = fromFrame(p, photo!.w, photo!.h, turn).map((v) => within(v)) as XY; seeking = { id: ++sought, at }; note = null;
	helpers.get('press')!.hand!.postMessage({ id: sought, key: keyNow(), at } satisfies AskMore); paintPhoto(); paintMore();
}
/** Asks for the outline of what a box of the visitor's holds. This is the way out where a press finds only a part: a plant, a group, a thing with holes. */
function seekIn(h: Seen) {
	const q = ([[0, 1], [2, 1], [0, 3], [2, 3]] as const).map(([x, y]) => fromFrame([h.box[x], h.box[y]], photo!.w, photo!.h, turn)), xs = q.map((v) => within(v[0])), ys = q.map((v) => within(v[1]));
	seeking = { id: ++sought, at: fromFrame(h.centre, photo!.w, photo!.h, turn), box: h.id }; note = null;
	helpers.get('press')!.hand!.postMessage({ id: sought, key: keyNow(), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] } satisfies AskMore); paintPhoto(); paintMore();
}
/** The thing under the press becomes a subject with its own outline. A thing that has a box already is taken in hand. */
function settlePress(found: Pressed[], into?: number) {
	if (!first || !photo) return;
	const own = into === undefined ? null : pieceOf(into); if (into !== undefined && !own?.on) { paint(); return; }       // the box was removed in the meantime
	if (!found.length) { note = { key: key(), words: D.nothingThere }; paint(); return; }
	if (own) { shapeOf(own, found[0], found.slice(1)); held = own.id; paintThen('flip'); return; }
	const same = areas(first, 0).filter((p) => !p.out && overlap1(p.box, found[0].box) > 0.75).sort((a, b) => overlap1(b.box, found[0].box) - overlap1(a.box, found[0].box))[0];
	const p = same ? pieceOf(same.id)! : make([0, 0, 1, 1], false); shapeOf(p, found[0], found.slice(1)); take1(p); paint();
}
/** Gives a box the outline of a thing. The other readings of the press stay with it, so the visitor can switch to them. */
function shapeOf(p: Piece, o: Pressed, others: Pressed[]) { setBox(p, [0, 0, 1, 1]); p.shape = o; p.others = others; }

// ---------- the list of readings ----------
const closerList = $('.an-closer ul');
const megabytes = (x: Extra) => D.size(EXTRAS[x].reduce((n, f) => n + f[1], 0) / 1e6);
/** The faces, while that reading is on. They are found once, on the photo as shot, and turned with it. */
const faceLook = faceView(lang), facesNow = (): FacesNow | null => (isOn('faceboxes') && known.faceboxes && photo ? { found: known.faceboxes, w: photo.w, h: photo.h, turn, crop: now.crops[0] ? rect() : null, people: isOn('names') && known.names ? known.names.filter((n) => n.name === 1).map((n) => n.box) : null } : null);
/** What a reading says about the open photo, once it is on. */
function saysOf(x: Extra): string {
	const h = helpers.get(x)!; if (sad(x, h)) return D.failed;
	if (!h.files && (x === 'press' || !known[x])) return D.loading(h.done);
	if (x === 'press') return !pressable() ? D.working : wb.asks() ? C.balance.pressTaken : cropper.open() ? cropper.words.pressTaken : aim === 'point' ? D.pressPoint : seeking ? D.seeking : D.pressNow;
	const r = known[x]; if (!r) return D.working;
	switch (x) {
		case 'names': return D.named(known.names!.length);
		case 'faceboxes': return faceLook.says(facesNow()!);
		case 'forms': return D.forms(known.forms!.rounds.length, known.forms!.curves.length, known.forms!.outlines.length);
		case 'gaze': return known.gaze!.spread > 0.2 ? D.gazeWide : D.gaze(known.gaze!.places.length);
		case 'lean': { const l = known.lean!, own = first?.leanFrom ? first.lean : null; if (!l.known) return D.leanUnsure;
			return [Math.abs(l.lean) < 1 ? D.level : D.lean(l.lean, Math.abs(turn - l.lean) < 0.1 ? 'done' : Math.abs(l.lean) > 10 ? 'over' : own !== null && Math.abs(own) >= 0.5 && Math.abs(Math.round(l.lean * 10) / 10 - own) < 1 ? 'lines' : 'button', own ?? 0), own !== null && Math.abs(l.lean - own) >= 1 && Math.max(Math.abs(l.lean), Math.abs(own)) >= 1 && D.leanTwo(own), Math.abs(l.pitch) > 25 && D.leanSteep(l.pitch > 0)].filter(Boolean).join(' '); }
		case 'depth': return known.depth!.flat ? D.flat : D.depth(...known.depth!.shares);
	}
}
/** The buttons stay in place while a reading loads, so a press is never lost. */
const moreRows = (Object.keys(EXTRAS) as Extra[]).map((x) => {
	const word = el('span'), { box: words1, p: say, set: write } = tipBox('', lang), b = el('button', { type: 'button', class: 'an-chip', 'data-k': `e-${x}`, onclick: () => toggleExtra(x) }, x === 'forms' ? svg('svg', { viewBox: '0 0 18 8', class: 'an-swatch', 'aria-hidden': 'true' }, svg('path', { d: 'M1 4H17', class: 'an-form' })) : null, word);
	closerList.append(el('li', {}, b, words1, x === 'faceboxes' && faceLook.more())); return { x, b, word, say, write, said: null as number | null };
});
let fateSaid = '';
function paintMore() {
	const news: string[] = [], f = facesNow(); let fate = '';
	for (const row of moreRows) {
		const { x, b, word } = row, h = helpers.get(x), waits = !!h && !sad(x, h) && (!h.files || (x === 'press' ? !pressable() : !known[x]));
		const name = `${D.names[x]}${isOn(x) ? '' : `, ${megabytes(x)}`}`, words = isOn(x) ? saysOf(x) : D.about[x];
		b.setAttribute('aria-pressed', String(isOn(x))); if (word.textContent !== name) word.textContent = name; row.write(isOn(x) ? [words, ''] : split(words));
		// a result is said once for each photo: when it comes in, and when the visitor is back on a photo that was read before
		if (!h || waits) row.said = null; else if (row.said !== keyNow()) { row.said = keyNow(); news.push(`${D.names[x]}: ${x === 'faceboxes' && f ? faceLook.found(f) : words}`); }
		if (x === 'faceboxes' && h && !waits) fate = faceLook.fate(f);
	}
	// what the crop and the rotation do to the faces is said when it changes, and for every crop that is chosen
	const fateNow = fate && [pick?.method, pick?.spot, shape, fate].join('|'); if (fateNow !== fateSaid) { fateSaid = fateNow; if (fate || !news.length) news.push(fate); }
	if (news.length) tell(news.join(' '));
	// what is on stays on the photo when the part is closed, so its line says so
	const lit = $<HTMLDetailsElement>('.an-closer').open ? '' : moreRows.filter((r) => isOn(r.x)).map((r) => D.names[r.x]).join(', '), head = $('.an-closer > summary'), title = lit ? `${D.title} ${D.nowOn(lit)}` : D.title; if (head.textContent !== title) head.textContent = title;
}
$('.an-closer').addEventListener('toggle', () => { if (photo && res && now) paintMore(); });
/** The picture a reading lays over the photo: darker where eyes go less, or darker with every step into the distance. Kept with the reading, so it is made once. */
const veils = new WeakMap<object, HTMLCanvasElement>();
function veil(): HTMLCanvasElement | null {
	if (asking()) return null;       // while a place is looked for, the photo shows its own colours
	const t = tones.picture(); if (t) return t;
	const g = isOn('gaze') ? known.gaze : null, d = isOn('depth') && !known.depth?.flat ? known.depth : null, from = g ?? d; if (!from) return null;
	let c = veils.get(from);
	if (!c) {
		c = canvas(from.w, from.h); const p = c.getContext('2d')!, im = p.createImageData(from.w, from.h);
		for (let i = 0; i < from.w * from.h; i++) im.data[i * 4 + 3] = g ? 175 * (1 - Math.sqrt(within(g.map[i]))) : [0, 90, 175][d!.layer[i]];
		p.putImageData(im, 0, 0); veils.set(from, c);
	}
	return c;
}
/** A point of the photo as shot, in pixels of the frame on screen. */
const onFrame = (p: XY): XY => { const q = toFrame(p, photo!.w, photo!.h, turn); return [q[0] * W(), q[1] * H()]; };
const trace = (points: XY[], closed: boolean) => (points.length ? `M${points.map((p) => onFrame(p).map((v) => v.toFixed(1)).join(' ')).join('L')}${closed ? 'Z' : ''}` : '');
const ringAt = ([x, y]: XY, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
/** The lines the readings add to the photo. `u` is one screen pixel in photo pixels. */
function extraLines(u: number): Node[] {
	const kids: Node[] = [], f = isOn('forms') ? known.forms : null;
	if (f) { const d = [...f.rounds.map((r) => trace(roundPoints(r, photo!.w, photo!.h), true)), ...f.curves.map((c) => trace(c.points, false)), ...f.outlines.map((o) => trace(o.points, true))].join(''); if (d) kids.push(...haloed(d, 'an-form')); }
	if (isOn('gaze') && known.gaze && known.gaze.spread <= 0.2) kids.push(...haloed(known.gaze.places.map((p) => ringAt(onFrame([p.x, p.y]), 13 * u)).join(''), 'an-mark'));
	kids.push(...faceLook.frames(facesNow(), W(), H(), u, false));
	return kids;
}

// ---------- several photos ----------
/** What a photo had before the last matching, and what it got (`now`), to tell whether it was changed since. */
interface Before { light: History | null; choice?: Balance; balance: Balance | null; now: string }
let lastMatch: { model: Shot; before: Map<Shot, Before> } | null = null;
/** The white balance of a photo of the list that is not open. */
const balanceOf = (s: Shot): BalanceSettings => (s.choice?.balance ?? s.balance)?.settings ?? null, stamp = (s: Shot) => JSON.stringify([coloursKey(balanceOf(s), null), coloursKey((s.choice?.balance ?? s.balance)?.hand ?? null, null), s.light && stepsOf(s.light).map(({ id, on, set }) => [id, on, set])]);
function setBalance(s: Shot, b: Balance) { if (s.choice) s.choice = { ...s.choice, balance: b }; else s.balance = b; }
/** What a saved copy of a photo of the list would be with this light, colour and white balance. Its crop and rotation stay. */
function cutWith(s: Shot, light: History | null, balance: BalanceSettings): Cut | null { const look = settingsOf(light), c = s.cut; return look || balance || c?.words ? { ...(c ?? { turn: 0, rect: [0, 0, 1, 1], tag: '', words: '' }), look, balance } : null; }
/** What a saved copy of a photo that is not open would be, after another one gave it light and colour. Its small picture is made again when its row is in view. */
function dress(s: Shot) {
	s.cut = cutWith(s, s.light, balanceOf(s));
	s.shown = ''; peeper.unobserve(s.row); peeper.observe(s.row);
}
/** What the visitor chose for one photo. It is put away when they go to another one and comes back with it. */
type Choice = { turn: number; pieces: Piece[]; aim: Aim; mark: XY | null; faces: 'left' | 'right' | null; shape: string; on: On; size: number; pick: Pick1 | null; balance: Balance; tones: ToneState; hand: Saved | null; meet: VanishSaved | null };
/** What a saved copy of a photo would be right now; without a crop, a turn, another white balance or other light and colour there is none. `tag` and `words` leave the white balance, light and colour out, because those can also come from another photo. */
interface Cut { turn: number; rect: Box; balance: BalanceSettings; look: Look | null; tag: string; words: string }
/** One photo of the list. Only the file, a small picture and the choices are kept; the photo itself is opened when the visitor goes to it. `got` is the copy that was downloaded last. `light` holds the steps of Light and colour, which a photo can get from another one before it was ever opened. */
interface Shot { key: number; file: File; name: string; path: string; w: number; h: number; known: Known; mask: Uint8Array | null; first: Result | null; choice: Choice | null; light: History | null; /** The white balance a photo got from the matching before it was ever opened. After that it is in `choice`. */ balance: Balance | null; cut: Cut | null; got: string; was: string; bad: string; art: HTMLCanvasElement; row: HTMLElement; shown: string }
let shots: Shot[] = [], here: Shot | null = null, going: Shot | null = null, also = false, packing = '', halt = false, told = '', toldBad = 0;       // `toldBad`: the line under the list says why a photo did not open, and stays there for this many photos that do
const L = C.list, many = () => shots.length > 1, copy = (c: Cut | null) => (c ? `${c.turn}|${c.rect.map((v) => v.toFixed(4))}|${coloursKey(c.balance, c.look)}` : ''), didOf = (s: Shot) => [s.cut?.words, s.cut && wb.words.row(s.cut.balance), s.cut?.look && ed.words.page.row].filter(Boolean).join(', ');

const leftOut = new Set<string>();       // the other files that came along, counted once each
function putAway() {
	if (!here || !res || !first) return;
	catchUp(); here.first = first; here.mask = maskNow; here.choice = { turn, pieces, aim, mark, faces, shape, on, size, pick, balance: wb.state(), tones: tones.state(), hand: cropper.state(), meet: vanish.state() }; here.light = ed.state();
	if (stale && JSON.stringify([here.choice, here.light]) !== here.was) noteCut(true);       // left before the turned photo was measured: what was on the screen counts, unless nothing was changed since the last time
}
/** The choices of a photo the visitor comes back to. Its readings are known, so only a turned one is measured again. */
function bringBack(s: Shot) {
	const c = s.choice!; s.was = JSON.stringify([c, s.light]); res = first = s.first; maskNow = s.mask; startAll(); ({ turn, pieces, aim, mark, faces, shape, on, size, pick } = c); vanish.put(c.meet); cropper.put({ w: photo!.w, h: photo!.h, turn }, c.hand); joinFinds(); if (turn) shrinkIt(); settle(!!turn); if (turn) setTurn(turn);
}
/** Adds photos to the list and goes to the first new one that opens. */
async function addShots(found: Found[]) {
	const { photos, others } = await photosOf(found), fresh: Shot[] = [];
	if (!photos.length) { if (!photo) busy(false); status(found.length === 1 ? T.badFile : [L.nothing, others.length ? L.others(others.length) : ''].filter(Boolean).join(' ')); return; }
	for (const { file, path } of photos) {
		const old = shots.find((s) => (s.path === path || (s.name === file.name && (!folderOf(s.path) || !folderOf(path)))) && s.file.size === file.size && s.file.lastModified === file.lastModified);
		if (old) { fresh.push(old); continue; }
		const s = { key: ++keys, file, name: file.name, path, w: 0, h: 0, known: {}, mask: null, first: null, choice: null, light: null, balance: null, cut: null, got: '', was: '', bad: '', art: canvas(1, 1), shown: '' } as unknown as Shot;
		s.row = el('li', {}, el('button', { type: 'button', class: 'an-film', onclick: () => { trying++; void goTo(s); } }, el('span', { class: 'an-art' }, s.art), el('b', { title: path }, el('span', {}, s.name.slice(0, -10)), s.name.slice(-10)), el('span', { class: 'an-did' }))); shots.push(s); fresh.push(s);
	}
	for (const o of others) leftOut.add(o); paintList();
	const me = ++trying; for (const s of fresh) if (me !== trying || await goTo(s) || me !== trying) break;
	// a single file that does not open is not worth a line in the list
	if (fresh.length === 1 && fresh[0].bad && !fresh[0].first) { shots = shots.filter((s) => s !== fresh[0]); paintList(); }
}
let keys = 0, trying = 0;
async function goTo(s: Shot) {
	if (s === here && !loading && (res || root.hasAttribute('data-busy'))) return true;       // a photo whose measuring failed is opened again
	going = s; markRows(); const ok = await take(s.file, s.name, true, undefined, s); if (going === s) { going = null; markRows(); } return ok;
}
/** Opens the next photo in one direction. One that cannot be read is passed over. */
async function step(by: number) { const at = shots.indexOf(going ?? here!), me = ++trying; for (let i = at + by; shots[i]; i += by) if (!shots[i].bad && (await goTo(shots[i]) || me !== trying)) return; }

/** Puts the list on the page again after photos were added or taken away. */
function paintList() {
	offerCompare();
	const box = $('.an-films'); box.hidden = !many(); root.classList.toggle('an-many', many()); if (!many()) return;
	const reel = $('.an-reel'); if (reel.children.length !== shots.length || shots.some((s, i) => reel.children[i] !== s.row)) reel.replaceChildren(...shots.map((s) => s.row));
	// with more than one folder, the first photo of each carries its name
	const folders = new Set(shots.map((s) => folderOf(s.path))).size > 1;
	shots.forEach((s, i) => { const f = folderOf(s.path); s.row.querySelector('.an-dir')?.remove(); if (folders && f !== (i ? folderOf(shots[i - 1].path) : '')) s.row.prepend(el('span', { class: 'an-dir' }, f ? f.slice(0, -1) : L.single)); if (!s.shown && !s.bad) peeper.observe(s.row); });
	if (here && res && now && !here.shown) noteCut();       // the photo that was open alone gets the picture of its crop
	markRows(); paintGet();
}
const prev = el('button', { type: 'button', class: 'an-chip', 'data-k': 'prev', 'aria-label': L.prev, onclick: () => void step(-1) }, '‹') as HTMLButtonElement, next = el('button', { type: 'button', class: 'an-chip', 'data-k': 'next', 'aria-label': L.next, onclick: () => void step(1) }, '›') as HTMLButtonElement, nth1 = el('span'); $('.an-step').append(prev, nth1, next);
/** The comparison is there as soon as two photos can be compared. It takes over the list every time, so a photo that cannot be opened leaves it at once. */
function offerCompare() { ed.listed(); comparison.list(); $('.an-compare').hidden = $('.an-to-compare').hidden = shots.filter((s) => !s.bad).length < 2; }
/** Which photo is open, and what was chosen for each. Only the open one can be reached with Tab; the arrow keys go to the others. */
function markRows() {
	offerCompare(); if (!many()) return;
	const now1 = going ?? here;
	for (const s of shots) {
		const b = s.row.querySelector('.an-film')!, words = s.bad || didOf(s) || L.asShot, did = b.querySelector('.an-did')!; b.classList.toggle('an-cut', !!s.cut); b.classList.toggle('an-bad', !!s.bad);
		if (did.textContent !== words) did.textContent = words;
		b.setAttribute('aria-label', `${s.name}, ${words}`);       // the name stands in two pieces on the button, so that its end is never cut off
		if (s === now1) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
		b.setAttribute('tabindex', s === (now1 ?? shots[0]) ? '0' : '-1');
	}
	const i = shots.indexOf(now1!), more = (by: number) => i >= 0 && shots.some((s, k) => (k - i) * by > 0 && !s.bad);       // these buttons stay in the page, so a press that takes a moment is never lost
	// both stay reachable at the ends of the list, so the keyboard keeps its place
	prev.setAttribute('aria-disabled', String(!more(-1))); next.setAttribute('aria-disabled', String(!more(1))); nth1.textContent = L.of(i + 1, shots.length);
	const row = now1?.row, reel = $('.an-reel');       // the open photo stays in view, without moving the page
	if (row && !reel.matches(':hover') && (!reel.contains(document.activeElement) || row.contains(document.activeElement))) { const a = row.getBoundingClientRect(), b = reel.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) reel.scrollTop += a.top - b.top - (b.height - a.height) / 2; if (a.left < b.left || a.right > b.right) reel.scrollLeft += a.left - b.left - (b.width - a.width) / 2; }
}
/** After every change: what a copy of the open photo would be now, and its small picture. */
function noteCut(rough = false) {
	if (!here || !first || (stale && !rough)) return;       // a turned photo is noted once it is measured
	const c = now.crops[0], s = here, balance = wb.settings(), look = ed.settings(); s.cut = c || turn || recoloured() ? { turn, rect: rect(), balance, look, tag: tagOf(false), words: [c && (now.mine ? `${names(now.mine.methods)}, ${titled(shape)}` : cropper.words.title), turn && L.turned].filter(Boolean).join(', ') } : null;
	if (!many()) return;
	const k = `${copy(s.cut)}|${s.key}|${exactNow()}`; if (s.shown !== k) { s.shown = k; const r = rect(); if (look?.vignette) { const c1 = canvas((r[2] - r[0]) * small!.width, (r[3] - r[1]) * small!.height); draw(c1, ed.picture(), photo!.w, photo!.h, turn, r); film(s, c1, 0, 0, c1.width, c1.height); } else film(s, small!, r[0] * small!.width, r[1] * small!.height, (r[2] - r[0]) * small!.width, (r[3] - r[1]) * small!.height); }
	markRows(); paintGet();
}
/** Notes the choice again when a slider of the white balance or of light and colour has moved since the last redraw. */
function catchUp() { if (here && now && coloursKey(here.cut?.balance ?? null, here.cut?.look ?? null) !== coloursKey(wb.settings(), ed.settings())) noteCut(); }
function film(s: Shot, from: CanvasImageSource, x: number, y: number, w: number, h: number) {
	const k = Math.min(1, 280 / w, 200 / h); s.art.width = Math.max(1, Math.round(w * k)); s.art.height = Math.max(1, Math.round(h * k)); const g = s.art.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(from, x, y, w, h, 0, 0, s.art.width, s.art.height);
}
/** Small pictures are made one at a time, for the rows that come into view. */
const queue: Shot[] = []; let drawing = false;
const peeper = new IntersectionObserver((seen) => { for (const x of seen) if (x.isIntersecting) { peeper.unobserve(x.target); const s = shots.find((y) => y.row === x.target); if (s) queue.push(s); } void drawNext(); }, { root: $('.an-reel'), rootMargin: '300px' });
async function drawNext() {
	if (drawing) return; drawing = true;
	for (let s = queue.shift(); s; s = queue.shift()) {
		if (s.shown || s.bad) continue;
		// a photo that got its light and colour from another one shows them here too
		const cut = s.cut; if (cut) { try { const c = await preview(s.file, cut.turn, cut.rect, cut.balance, cut.look); if (s.cut !== cut) queue.push(s); else if (!s.shown) { film(s, c, 0, 0, c.width, c.height); s.shown = 'changed'; } c.width = 0; } catch { s.shown = 'as before'; } continue; }
		try { const b = await createImageBitmap(s.file, { resizeHeight: 200, resizeQuality: 'medium' }); if (s.cut) queue.push(s); else if (!s.shown) { film(s, b, 0, 0, b.width, b.height); s.shown = 'as shot'; } b.close(); } catch { s.bad = L.bad; markRows(); paintGet(); }
	}
	drawing = false;
}

/** The part under the list that downloads everything at once. */
function paintGet() {
	const cut = shots.filter((s) => s.cut).length, rest = shots.length - cut;
	getButton.hidden = !packing && !cut; getButton.classList.toggle('an-save', !packing); getButton.dataset.k = packing ? 'halt' : 'getall';
	const says = packing ? L.stop : also && rest ? L.getAll(shots.length) : L.get(cut); if (getButton.textContent !== says) getButton.textContent = says;
	getNone.hidden = !getButton.hidden; getAlso.hidden = !!packing || !rest || !cut; getAlso.lastChild!.textContent = L.rest(rest); getOthers.hidden = !leftOut.size; getOthers.textContent = L.others(leftOut.size);
	const words = packing || told, line = $('.an-got'); if (line.textContent !== words) line.textContent = words;
}
// one button starts the download and stops it, so it keeps the keyboard and never slips away under a press. The second press of a double click does not count as Stop
let began = 0;
const getButton = el('button', { type: 'button', class: 'an-chip an-save', onclick: () => { if (!packing) void getAll(); else if (performance.now() - began > 400) halt = true; } }), getNone = el('p', { class: 'an-small' }, L.none), getOthers = el('p', { class: 'an-small' });
const getAlso = el('label', { class: 'an-small an-also' }, el('input', { type: 'checkbox', 'data-k': 'also', onchange: (e: Event) => { also = (e.target as HTMLInputElement).checked; paintGet(); } }), el('span'));
$('.an-get').append(getButton, getNone, getAlso, getOthers);
const HALF = 1.9e9;       // a ZIP of this kind and some browsers stop at 2 GB or a little over, so a larger set comes in several files
function give(blob: Blob, name: string) { const a = el('a', { href: URL.createObjectURL(blob), download: name }) as HTMLAnchorElement; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 120_000); }
/** Without a list, everything the button under the photos names. The matching gives a list of its own: the photos ticked there, each with the version chosen for it. `heard` follows the progress there, and the answer is what the visitor is told at the end. */
async function getAll(only: { s: Shot; cut: Cut | null }[] | null = null, heard?: (words: string) => void): Promise<string> {
	if (packing) return '';
	const says = (i: number, n: number) => { packing = L.saving(i, n); paintGet(); heard?.(packing); };
	catchUp(); halt = false; told = ''; toldBad = 0; began = performance.now(); says(1, only?.length ?? shots.filter((s) => s.cut || also).length);
	while (stale && !halt) await new Promise((r) => setTimeout(r, 40));       // a photo that was just turned is measured first
	const list = only ?? shots.filter((s) => s.cut || also).map((s) => ({ s, cut: s.cut })); let alone: { blob: Blob; name: string } | null = null; const zips = [new Zip()], bad: string[] = [], less: string[] = [], done: [Shot, string][] = [];
	const top = new Set(shots.map((s) => (s.path.includes('/') ? s.path.split('/')[0] : ''))), name = `${top.size === 1 && !top.has('') ? [...top][0] : L.file}-${L.edited}`;
	for (const [i, { s, cut }] of list.entries()) {
		if (halt) break; says(i + 1, list.length);
		try {
			const f = cut ? await save({ blob: s.file, name: s.name }, cut.turn, cut.rect, tagged([cut.tag, wb.words.fileTag(cut.balance)].filter(Boolean).join('-'), cut.look), cut.balance, cut.look) : { blob: s.file as Blob, name: s.name, smaller: false };
			if (halt) break;
			if (only?.length === 1) alone = f;       // one photo needs no ZIP
			else { if (zips.at(-1)!.count && zips.at(-1)!.size + f.blob.size > HALF) zips.push(new Zip()); await zips.at(-1)!.add(folderOf(s.path) + f.name, f.blob); }
			 if (f.smaller) less.push(s.name); done.push([s, copy(cut)]);
		} catch { bad.push(s.name); }
	}
	const stopped = halt, files = stopped ? [] : zips.filter((z) => z.count).map((z, i, a) => [z, `${name}${a.length > 1 ? `-${i + 1}` : ''}.zip`] as const);
	for (const [z, n] of files) { give(z.done(), n); if (files.length > 1) await new Promise((r) => setTimeout(r, 800)); }
	if (alone && !stopped) give(alone.blob, alone.name);
	if (files.length || (alone && !stopped)) { for (const [s, c] of done) { s.got = c; if (!c) liveCam.saved(s.file); } if (photo && res && now) paintBar(); }       // a photo from the camera that went in without changes is saved now
	toldBad = 0; const words = [stopped ? L.halted : alone ? ed.words.match.gotOne(alone.name) : files.length ? L.got(done.length, files.map((f) => f[1]).join(', ')) : '', less.length ? L.less(less.join(', ')) : '', bad.length ? L.lost(bad.join(', ')) : ''].filter(Boolean).join(' ');
	if (!only) told = words; packing = ''; paintGet(); return words;
}
// the arrow keys go through the list, and Enter opens a photo
$('.an-reel').addEventListener('keydown', (e) => {
	const rows = shots.map((s) => s.row.querySelector<HTMLElement>('.an-film')!), i = rows.indexOf(document.activeElement as HTMLElement), to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: rows.length - 1 }[(e as KeyboardEvent).key];
	if (to === undefined || i < 0) return; e.preventDefault(); const b = rows[within(to, 0, rows.length - 1)]; for (const r of rows) r.setAttribute('tabindex', r === b ? '0' : '-1'); b.focus();
});
// choices in a list are work, so the browser asks before it closes the page while some of them were not downloaded
addEventListener('beforeunload', (e) => { if (liveCam.unsaved() || (many() && shots.some((s) => s.cut && s.got !== copy(s.cut)))) e.preventDefault(); });

// ---------- opening a photo ----------
/** `opening` numbers the photos as they are asked for, `taken` is the newest one that has opened. */
let worker: Worker | null = null, job = 0, opening = 0, taken = -1, loading = false, trouble = false;
const status = (s: string) => { const e = $('.an-status'); if (e.textContent !== s) e.textContent = s; };
const meter = $<HTMLProgressElement>('.an-load');
function ask(a: Ask) {
	if (!worker) {
		const w = worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
		w.onmessage = ({ data }: MessageEvent<Answer>) => {
			if ('runtime' in data) { gotRuntime(data.runtime); return; }
			if (w !== worker || data.id !== job) return;
			// the bar moves with every percent; the words, which a screen reader speaks, change four times
			if ('done' in data) { meter.hidden = data.done >= 100; meter.value = data.done; if (!trouble && !loading) status(data.done < 100 ? T.loading(Math.floor(data.done / 25) * 25) : T.working); return; }
			if ('failed' in data) { console.warn(data.failed); if (turn && first) { setTurn(0); job++; noTurn(); return; } job++; fail(T.failed); return; }       // the other download may still report: it is no longer listened to
			res = data.result; if (!res.turned) { first = res; maskNow = data.mask!; startAll(); { const w = here && wished.get(here.file); if (w) { wished.delete(here!.file); if (w.subjects) startWished(w.subjects); } } if (!trouble && !loading) status(here && many() ? L.opened(here.name, shots.indexOf(here) + 1, shots.length) : [T.done(data.ms / 1000), leftOut.size ? L.others(leftOut.size) : ''].filter(Boolean).join('. ')); }
			settle();
		};
		w.onerror = () => { if (w !== worker) return; worker = null; if (turn && first) { turn = 0; res = first; stale = false; shrinkIt(); paint(); job++; noTurn(); return; } job++; fail(T.failed); };
	}
	worker.postMessage(a, 'photo' in a ? [a.photo.d.buffer as ArrayBuffer] : []);
}
/** The rotated photo could not be measured, and the photo is as shot again. The line under the photo says so until something changes. */
function noTurn() { fail(''); trouble = false; note = { key: key(), words: T.turnFailed }; paintBar(); seeNote(); }
/** On a small phone a longer line under the photo no longer stays on the screen, so the page goes back to it. Two frames, because the page first finds out that it is too tall. */
const seeNote = () => requestAnimationFrame(() => requestAnimationFrame(() => { if ($('.an-bar button')) show('.an-bar button'); }));
function fail(s: string, other = false) {       // `other`: another file did not open, and the photo on the page goes on being measured
	busy(false); meter.hidden = true; trouble = true; status(s);
	// the open photo could not be measured: what stands beside it belongs to the photo before
	if (photo && !res && !other) { $('.an-work').hidden = true; $('.an-work').inert = false; root.classList.remove('an-wait'); if (here && many()) { told = `${here.name}: ${s}`; toldBad = 1; paintGet(); } }
}
/** Another photo of the list has opened and is being measured: it shows at once, and everything around it rests until the readings are in. */
function wait() {
	const out = $<HTMLCanvasElement>('.an-photo canvas'), k = Math.min(1, 1600 / Math.max(photo!.w, photo!.h)); $('.an-work').inert = true; root.classList.add('an-wait');
	$('.an-sight').style.setProperty('--r', String(photo!.w / photo!.h)); $('.an-sight').classList.remove('an-both', 'an-stack'); for (const x of root.querySelectorAll<HTMLElement>('.an-says, .an-after')) x.hidden = true; out.width = Math.round(photo!.w * k); out.height = Math.round(photo!.h * k); draw(out, onScreen(), photo!.w, photo!.h, 0); $('.an-photo svg').replaceChildren(); $('.an-map').hidden = true;
}
/** New readings are in: everything that depends on them is drawn again. */
function settle(still = false) {
	if (!res || !first) return;
	const work = $('.an-work'), fresh = work.hidden; stale = still; work.inert = false; root.classList.remove('an-wait'); meter.hidden = true; if (!loading) busy(false);
	work.hidden = false; paint(); askExtras();
	if (fresh && !liveCam.on) $('.an-desk').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
/** `turn0` is the place in the queue of a photo that comes by address; a photo the visitor chooses always goes after it. `shot` is its line in the list. Says whether the photo opened. */
/** The photos that are being opened now, by their numbers. */
const asked = new Set<number>();
async function take(blob: Blob, name: string, own: boolean, turn0 = ++opening, shot: Shot | null = null): Promise<boolean> {
	const me = turn0, last = () => me >= opening, newer = () => [...asked].some((n) => n > me); asked.add(me); if (last()) { loading = true; trouble = false; busy(true); status(T.reading); }
	try {
		const data = readExif(await blob.slice(0, 512 * 1024).arrayBuffer()); let next: Opened | null = null;
		// a photo asked for after this one goes first. Should that one not open, this one is read after all
		while (!next) {
			next = await open(blob, name, newer).catch((e) => { if ((e as Error).message === 'passed') return null; throw e; });
			while (newer()) await new Promise((r) => setTimeout(r, 30));
			if (me < taken) return true;
		}
		// from here on the page belongs to the new photo; until now an earlier one stayed usable. It gives way to a photo chosen after it only when that one has opened
		taken = me; liveCam.close(blob); clearTimeout(timer); if (last()) loading = false; cropper.done(); putAway(); cropper.put({ w: next.w, h: next.h, turn: 0 }, null); here = shot; { const w = wished.get(blob); if (w) layWished(w); } if (shot) { shot.w = next.w; shot.h = next.h; shot.bad = ''; } if (toldBad && !--toldBad) { told = ''; paintGet(); } photo = next; known = shot?.known ?? {}; raw = { ...next.rgb, d: next.rgb.d.slice() }; maskNow = null; seeking = null; askExtras(); exif = data; mine = own; res = first = null; stale = false; turn = 0; pieces = []; held = null; gone = null; pick = null; only = false; note = null; tell(''); mark = null; faces = null; aim = 'subject'; size = 1; drag = null; cornering = null; pairOf = ''; vanish.put(null); ed.open(next, raw, own, shot?.light); wb.open(next, raw, own, shot?.choice?.balance ?? shot?.balance ?? undefined); ed.start(); tones.open({ rgb: raw, w: next.w, h: next.h }, shot?.choice?.tones); shrinkIt();
		if (many() && !$('.an-work').hidden) wait(); else $('.an-work').hidden = true;
		root.classList.add('an-on'); $('.an-before').hidden = true;       // what a visitor needs to know before the first photo makes way for the photo
		$('.an-work').classList.toggle('frame', !own);       // the site blocks the right-click menu on its own photos
		$('.an-choose').textContent = T.another; $('.an-second').textContent = L.another; if (last()) { trouble = false; busy(true); status(T.working); }
		const seenIt = !!shot?.first && !!shot.choice; ask({ id: ++job, wasm: wasmUrl, photo: next.rgb, key: shot?.key ?? -1, known: seenIt, model: root.dataset.model!, bytes: [Number(root.dataset.runtime), Number(root.dataset.bytes)] });
		if (seenIt) { bringBack(shot!); if (last()) status(L.opened(name, shots.indexOf(shot!) + 1, shots.length)); }
		return true;
	} catch (e) { if (last()) { loading = false; const why = (e as Error).message, says = why === 'heic' ? C.heic : why === 'small' ? T.tooSmall : T.badFile; fail(says, true); if (shot) { shot.bad = why === 'small' ? L.small : L.bad; told = `${shot.name}: ${says}`; toldBad = 2; paintGet(); } } return false; } finally { asked.delete(me); }
}

const comparison = compareView($('.an-compare'), lang, () => shots.filter((s) => !s.bad).map((s) => ({ key: s.key, name: s.name, path: s.path, file: s.file, first: s === here ? first : s.first, w: s.w, h: s.h })),
	reader(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), wasmUrl, root.dataset.model!, [Number(root.dataset.runtime), Number(root.dataset.bytes)]));
const liveCam = liveCamera($('.an-cam-host'), { lang, wasm: wasmUrl, model: root.dataset.model!, bytes: [Number(root.dataset.runtime), Number(root.dataset.bytes)], give: (f) => { give(f, f.name); if (photo && res && now) paintBar(); }, room: $<HTMLElement>('.an-cam-room'), onPhoto: (file, chosen) => { wished.set(file, chosen); void addShots([{ file, path: file.name }]); } });
const input = $<HTMLInputElement>('#an-file');
for (const i of [input, $<HTMLInputElement>('#an-folder')]) i.addEventListener('change', () => { const f = chosen(i.files ?? []); i.value = ''; if (f.length) void addShots(f); });
for (const type of ['dragenter', 'dragover', 'dragleave', 'drop']) addEventListener(type, (e) => {
	const d = e as DragEvent; if (!d.dataTransfer?.types.includes('Files')) return;
	d.preventDefault(); root.classList.toggle('an-over', type === 'dragenter' || type === 'dragover');
	if (type === 'drop') void dropped(d.dataTransfer).then(addShots);
});
// while the visitor is busy with the list, the suggestions show on the photo too: under the pointer, with the keyboard, or after a tap until the next one elsewhere
const who = $('.an-who'); let tapped = false;
const look = () => { const v = tapped || (!finger.matches && who.matches(':hover')) || !!who.querySelector(':focus-visible'); if (v !== looking) { looking = v; if (photo && res && now) paintPhoto(); } };
for (const type of ['pointerenter', 'pointerleave', 'focusin']) who.addEventListener(type, look); who.addEventListener('focusout', () => setTimeout(look));
addEventListener('pointerdown', (e) => { const t = e.target as Element; if (e.pointerType === 'touch' && !t.closest('.an-photo')) { tapped = who.contains(t); look(); } });
fill('.an-sources', el('h2', {}, C.sources), el('ul', {}, ...SOURCES.map((u, i) => el('li', {}, el('a', { href: u, rel: 'noopener nofollow' }, C.sourceList[i])))), el('p', {}, el('a', { href: '/analyser/NOTICE.txt' }, T.licences)));

// ---------- the two layouts ----------
// what the photo covers at the top of a narrow screen is left free when the keyboard moves to something under it
// when the photo and its buttons would take most of the screen (large text, a small phone), only the photo stays and the buttons scroll away
/** A phone on its side has the photo and its buttons next to each other, so their heights do not add up. The same condition stands in Analyser.astro. */
const side = matchMedia('(min-width: 560px) and (max-width: 860px) and (max-height: 480px)');
const cover = () => { const a = $('.an-sight').offsetHeight, b = $('.an-under').offsetHeight, part = asking() || cornering ? 0.8 : 0.62, t = narrow.matches && !asking() && !cornering ? $('.an-tabs').offsetHeight : 0, tall = narrow.matches && !side.matches && (a + b + t > innerHeight * part || (b > a * 2 && a + b + t > innerHeight * part * 0.8)); root.style.setProperty('--tabs', `${t}px`); root.classList.toggle('an-loose', tall); root.style.setProperty('--stage', `${!narrow.matches ? 0 : tall ? a + 8 : side.matches ? Math.max(a, b) + 17 : a + b + 17}px`); }, sized = new ResizeObserver(cover); sized.observe($('.an-sight')); sized.observe($('.an-under')); addEventListener('resize', cover);
let drawn = 0; new ResizeObserver(() => { const w = sheet.clientWidth; if (w && Math.abs(w - drawn) > 2) { drawn = w; if (photo && res && now) paintPhoto(); } }).observe(sheet);

// a photo opened from the site's own viewer comes by address, and only from the site's photo folder; the way back goes to a page of this site
const query = new URLSearchParams(location.search), from = query.get('photo'), home = query.get('from'), nth = query.get('n');
if (home && /^\/(?!\/)[\w\-/]*\/$/.test(home)) { const a = $<HTMLAnchorElement>('.an-back a'); a.href = home + (nth && /^\d{1,4}$/.test(nth) ? `#${nth}` : ''); $('.an-back').hidden = false; }
if (from && /^\/photos\/[\w-]+\/[\w-]+-full\.webp$/.test(from)) {
	status(T.reading); busy(true);
	fetch(from).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then((b) => take(b, from.split('/').pop()!, false, 0)).catch(() => { if (!opening) fail(T.notArrived); });
}
