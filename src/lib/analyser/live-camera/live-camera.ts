// The live camera of the analyser page. It offers what the photo page offers: every shape, every set of lines with its ways round, the light and dark shapes, and every method with its places.
// To that it adds the tilt of the camera, a subject that the finder suggests or the visitor marks, and the way to a frame the visitor picked.
// The rule of the app holds here too: everything is off until the visitor turns it on, no frame is picked for them, and only their press takes the photo.
// The picture never leaves the device. The photo goes to `onPhoto` as a file, and the page adds it to its list like any other. Until the visitor saves it, it exists only in the page, and `original` says so.
import { split, tipBox, type Tip } from '../tip.ts';
import './live-camera.css';
import { MODEL, together, type Box, type Subject } from '../core.ts';
import { framesOf, hitsOf, METHODS, SHAPES, tighter, type Crop, type Method, type NoCrop, type SpotId, type Target } from '../crops.ts';
import { canvas } from '../cut.ts';
import { chooserText, text as pageText } from '../strings.ts';
import { gridPanel, type Laid } from '../grids-compare/grid-panel.ts';
import { evenSteps, moveCut, paintTones, readTones, SOFT, type Cuts, type Look } from '../tones/tones.ts';
import { toneText } from '../tones/strings.ts';
import type { Lang } from '../../../i18n';
import { boxAfter, levelsOf, moveOf, STILL, then, WIDE, type Move, type Small } from './live-motion.ts';
import { carried, cutOff, drawn, follower, frameNow, goalOf, holder, leanOf, leanTeller, overlap, placed, restAfter, rgbOf, steadyUp, steepOf, upOf, wayTo, widest, windowOf, type Followed, type Goal, type Up, type Way } from './live-geometry.ts';
import { LOOK, markOf, onPicture, onward, type Mark } from './live-mark.ts';
import { cameraText, forFrame, type LevelState, type Refusal } from './live-strings.ts';
import type { LiveAnswer, LiveAsk } from './live-worker.ts';

export interface CameraOptions { lang: Lang; /** The addresses of the runtime and of the subject model, the ones the page itself uses, so each file is loaded once. */ wasm: string; model: string; bytes: [runtime: number, model: number]; /** The photo, and what the visitor had chosen when it was taken. */ onPhoto: (photo: File, with_: Chosen) => void; /** Gives a file to the browser's downloads. */ give: (photo: File) => void; onOpen?: () => void; /** Where the words and the live picture go. Without it they follow the button. */ room?: HTMLElement }
/** The choices that go with a photo to the page: the shape, the lines, and the subjects when the visitor chose them (null when they did not). `n` is the letter a subject has here, counted from 0. */
export interface Chosen { shape: string; lines: Laid; subjects: { box: Box; n: number }[] | null }
/** What stands under a photo from the camera: whether it is saved, and the button that saves it as it was taken. */
export interface Original { words: string; label: string; save: () => void }
type XY = [x: number, y: number];
/** The things that count, as they were when all of them were last seen: `t` is when that was, `held` is where the picked frame lay then, and `move` is how the scene has moved since. */
interface Known { t: number; on: Followed[]; held: Box | null; move: Move }
const PAUSE = 4000;       // a thing that is out of sight for less than this changes nothing in the choices
type Kid = Node | string | null | false | undefined;
/** The motion sensor as it is on an iPhone: it asks for permission, and only inside a press. */
type Sensor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

/** What the button does and how much it downloads stay in view, the rest is folded. */
function followTip(text: string): Tip { const [does, guess, bytes, ...more] = text.split(/(?<=\.)\s+(?=[A-ZА-ЯІЇЄҐ])/u); return bytes ? [`${does} ${bytes}`, [guess, ...more].join(' ')] : split(text); }
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
	const e = document.createElement(tag);
	for (const [k, v] of Object.entries(props)) { if (v === null || v === undefined || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'class') e.className = String(v); else e.setAttribute(k, v === true ? '' : String(v)); }
	e.append(...kids.filter((x): x is Node | string => !!x)); return e;
}
function svg(tag: string, props: Record<string, string | number> = {}, ...kids: (Node | string)[]) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v)); e.append(...kids); return e; }
/** Every line twice: a dark one under a light one, so it shows on any picture. */
const haloed = (d: string, cls: string) => [svg('path', { d, class: 'an-halo' }), svg('path', { d, class: cls })];
const boxPath = (b: Box) => `M${b[0]} ${b[1]}H${b[2]}V${b[3]}H${b[0]}Z`;
const same = (a: XY, b: Box) => a[0] >= b[0] && a[0] <= b[2] && a[1] >= b[1] && a[1] <= b[3];
let count = 0;

/** What to say when the camera does not start. A page that is not allowed to ask by its own site's headers gets the same error as a visitor's no, so that is checked first. */
function why(e: unknown): Refusal {
	const n = (e as DOMException)?.name, rules = (document as unknown as { featurePolicy?: { allowsFeature(f: string): boolean } }).featurePolicy;
	if (n === 'NotAllowedError' || n === 'SecurityError') return rules && !rules.allowsFeature('camera') ? 'blocked' : 'refused';
	return n === 'NotSupportedError' ? 'unsupported' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'none' : n === 'NotReadableError' || n === 'AbortError' ? 'busy' : 'failed';
}

/** Puts the camera into `host`: one button, and under it the live picture once it has been pressed. */
export function liveCamera(host: HTMLElement, o: CameraOptions) {
	const T = cameraText(o.lang), C = chooserText(o.lang), N = toneText(o.lang), id = `an-cam${++count}`, calm = matchMedia('(prefers-reduced-motion: reduce)');
	// ---------- state ----------
	let stream: MediaStream | null = null, ticket = 0, asked = false, taking = false;       // `ticket` numbers the presses, so an answer that comes after the camera was closed is dropped
	let form = 'photo', method: Method | null = null, tight = 1, each = false, look3: Look = 'photo', cuts: Record<'two' | 'three', Cuts> = { two: evenSteps(2), three: evenSteps(3) }, toned = 0, toneRest = 0;       // the shape, the method that places the subject, the size of its frame, whether several subjects are placed one by one, and the tones
	let marks: Mark[] = [], marked = 0, newest = 0, boxing = false, rubber: { id: number; from: XY; to: XY } | null = null, ended = -1e3;       // the things the visitor marked, by numbers below 0; `newest` was marked last. `boxing`: the next drag draws a box around one. `rubber` and `drag` belong to one finger, by its number
	let level: 'off' | 'on' | LevelState = 'off', lean: number | null = null, steady = steadyUp(), sensed: Up | null = null, wait = 0, teller = leanTeller(), saidWords = '';
	const photos = new Map<File, boolean>();       // the photos taken here, and whether each one was given to the downloads
	let coming: File[] = [];       // the ones the page has not opened yet, the oldest first
	let finder: Worker | null = null, following = false, job = 0, rest = 0, sentAt = 0, loadedOnce = false, trouble = false, readings = 0;
	let track = follower(), seen: Followed[] = [], names = new Map<number, number>(), counted: Set<number> | null = null, chosen = false, away = '', out = false;       // `away`: why the picked frame was put away, in words. `out`: the finder has a picture and has not answered yet. `counted`: the things that count; null follows the analyser's first reading, as the page does. `chosen`: the visitor chose them; otherwise they are only held for as long as a frame is
	let goal: Goal | null = null, picked: string | null = null, held: Box | null = null, glided: Box | null = null, way: Way | null = null, drag: { id: number; from: XY; move: XY | null; live: boolean } | null = null, known: Known | null = null;
	const eased = new Map<number, Box>(), words = holder<string>(1500);
	let dirty = true, frame = 0, painted = 0, spoken = '', spokenAt = 0;

	// ---------- the page ----------
	const chip = (k: string, label: string, pressed: boolean, act: () => void, disabled = false) => el('button', { type: 'button', class: 'an-chip', 'data-k': k, 'aria-pressed': String(pressed), disabled, onclick: act }, label);
	const group = (label: string, ...kids: Kid[]) => { const g = `${id}-g${++count}`; return el('div', { class: 'an-group', role: 'group', 'aria-labelledby': g }, el('span', { class: 'label', id: g }, label), el('div', { class: 'an-chips' }, ...kids)); };
	const small = (s: string) => el('p', { class: 'an-small' }, s);
	/** A hint with its first sentence in view and the rest folded. Each is made once, so an opened one stays open when its part is drawn again. */
	const hints = new Map<string, ReturnType<typeof tipBox>>(), hint = (k: string, t: Tip | string) => { let b = hints.get(k); if (b) b.set(t); else hints.set(k, b = tipBox(t, o.lang)); return b.box; };
	/** Fills a part of the page and gives the keyboard focus back to the button that had it, or to “Mark what is in the middle” when the part is empty now. Does nothing when the same is there already: a reading comes several times a second. */
	const last = new WeakMap<HTMLElement, string>();
	function fill(box: HTMLElement, key: string, make: () => Kid[]) {
		if (last.get(box) === key) return; last.set(box, key);
		const k = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : undefined;
		box.replaceChildren(...make().filter((x): x is Node | string => !!x));
		if (k) (box.querySelector<HTMLElement>(`[data-k="${CSS.escape(k)}"]:not(:disabled)`) ?? box.querySelector<HTMLElement>('button:not(:disabled)') ?? pFollow.querySelector<HTMLElement>('[data-k="middle"]'))?.focus({ preventScroll: true });
	}
	function slider(k: string, label: string, [min, max, step]: [number, number, number], moved: (v: number) => void) {
		const input = el('input', { type: 'range', id: `${id}-${k}`, min, max, step }), says = el('span', { class: 'an-words', 'aria-hidden': 'true' }), box = el('div', { class: 'an-slide' }, el('label', { for: input.id }, label), says, input);
		input.addEventListener('input', () => moved(Number(input.value)));
		return { box, input, set(v: number, s: string) { if (document.activeElement !== input || Math.abs(Number(input.value) - v) > step) input.value = String(v); says.textContent = s; input.setAttribute('aria-valuetext', s); } };
	}
	const button = el('button', { type: 'button', class: 'an-main an-second', 'aria-expanded': 'false', 'aria-controls': id, onclick: () => (stream ? close() : start()) }, T.open);
	const status = el('p', { class: 'an-cam-status', role: 'status' });
	const video = el('video', { playsinline: true, autoplay: true, 'aria-label': T.picture }); video.muted = true;
	const tone = el('canvas', { class: 'an-cam-tone', hidden: true, 'aria-hidden': 'true' }), gWin = svg('g'), gGrid = svg('g'), gLive = svg('g'), gLevel = svg('g'), sheet = svg('svg', { preserveAspectRatio: 'none', 'aria-hidden': 'true' }, gWin, gGrid, gLive, gLevel) as SVGSVGElement;
	const picture = el('div', { class: 'an-cam-picture' }, video, tone, sheet), line = el('p', { class: 'an-cam-way' }), leanLine = el('p', { class: 'an-cam-lean' });
	const shutter = el('button', { type: 'button', class: 'an-main an-cam-take', disabled: true, onclick: () => shoot() }, T.take), loud = el('p', { class: 'sr-only', role: 'status' });
	const pForm = el('div'), pGrid = el('div'), pTone = el('div'), pLevel = el('div'), pFollow = el('div'), pWhich = el('div'), pFrame = el('div'), pHand = el('div', { class: 'an-cam-hand', hidden: true }), pTight = el('div', { class: 'an-cam-hand', hidden: true }), pZoom = el('div', { hidden: true }), boxName = el('summary'), pBox = el('details', { class: 'an-cam-box', hidden: true }, boxName);
	/** One closed part of the choices. Its title says what is switched on in it, so nothing stays on unseen. */
	function part(title: string, ...kids: Kid[]) { const now = el('span', { class: 'an-cam-now' }), box = el('details', { class: 'an-cam-more' }, el('summary', {}, title, now), ...kids); return { box, set(v: string) { v = v && `: ${v}`; if (now.textContent !== v) now.textContent = v; } }; }
	const parts = { form: part(T.formTitle, pForm), grid: part(T.grid, pGrid), tone: part(N.title, pTone), level: part(T.levelTitle, pLevel), subject: part(T.subjectTitle, pFollow, pWhich, pBox, pFrame, pTight, pHand) };
	const under = el('div', { class: 'an-cam-under' }, el('div', { class: 'an-cam-words' }, line, leanLine), shutter), stage = el('div', { class: 'an-cam-stage' }, picture, under), tools = el('div', { class: 'an-cam-tools' }, small(T.stays), pZoom, ...Object.values(parts).map((p) => p.box));
	const panel = el('div', { id, class: 'an-cam', role: 'region', 'aria-label': T.region, hidden: true }, stage, loud, tools);
	host.append(button); (o.room ?? host).append(status, panel);
	new ResizeObserver(() => tools.style.setProperty('--above', `${stage.offsetHeight + 8}px`)).observe(stage);       // on a phone the picture stays at the top, and a button reached with the keyboard has to stop below it
	tools.append(el('button', { type: 'button', class: 'an-chip an-skip', onclick: () => shutter.focus() }, T.toTake));
	const flat = matchMedia('(min-width: 560px) and (max-width: 1100px) and (max-height: 480px)');
	/** A phone on its side has no room for the words and the buttons under the picture. The words and “Take the photo” then stand at the top of the column beside the picture, and the button that closes the camera stands under the picture. All of them stay in reach while the choices scroll. */
	function seat() {
		const side = !!stream && flat.matches, a = document.activeElement as HTMLElement | null; panel.classList.toggle('an-cam-side', side); if (side === stage.contains(button)) return;
		if (side) { stage.append(button); tools.prepend(under); } else { host.append(button); stage.append(under); }
		if (a !== document.activeElement) a?.focus({ preventScroll: true });       // a button that moves loses the focus
	}
	/** Brings the whole picture and the button onto the screen. */
	const show = (behavior: ScrollBehavior) => (flat.matches ? panel : shutter).scrollIntoView({ block: flat.matches ? 'start' : 'nearest', behavior });
	/** After the device was turned: a picture that is only partly on the screen comes back whole. One that the visitor has scrolled away from stays there. */
	function recover() { const b = picture.getBoundingClientRect(); if (stream && !fresh && b.bottom > 0 && b.top < innerHeight && (b.top < 0 || b.bottom > innerHeight)) show('auto'); }
	flat.addEventListener('change', () => { seat(); recover(); });
	const hand = [slider('x', T.handX, [0, 100, 1], (v) => byHand((b) => placed(v / 100, (b[1] + b[3]) / 2, sizeOf(b), steep()))), slider('y', T.handY, [0, 100, 1], (v) => byHand((b) => placed((b[0] + b[2]) / 2, v / 100, sizeOf(b), steep()))), slider('s', T.handSize, [20, 100, 1], (v) => byHand((b) => placed((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, v / 100, steep())))];
	pHand.append(hint('handHint', T.handHint), ...hand.map((h) => h.box));
	const size = slider('tight', T.handSize, [20, 100, 1], (v) => {
		const f = v / 100 / tight, spot = picked?.split('|')[1], c = places().find((p) => p.spot === spot), b = theFrame(); tight = v / 100; size.set(v, `${v}%`);
		if (c) setFrame(picked!, tighter(c, tight).rect); else if (goal && b) { const x = b[0] + goal.x * (b[2] - b[0]), y = b[1] + goal.y * (b[3] - b[1]); setFrame(picked!, [x - (x - b[0]) * f, y - (y - b[1]) * f, x + (b[2] - x) * f, y + (b[3] - y) * f]); }       // a place that is gone for a moment: the subject keeps its place in the frame
		paintFrame();
	}); size.set(100, '100%'); pTight.append(size.box, hint('tightHint', T.tightHint));
	/** The place and the size of the box marked last, for those who cannot press or drag on the picture. The words are those of the photo page. */
	const latest = () => marks.find((m) => m.id === newest) ?? marks.at(-1), boxSlides = [C.boxX, C.boxY, C.boxW, C.boxH].map((name, i) => slider(`box${i}`, name, i < 2 ? [0, 100, 1] : [5, 100, 1], (v) => {
		const k = latest(); if (!k) return; const [x0, y0, x1, y1] = k.box, m = [(x0 + x1) / 2, (y0 + y1) / 2, Math.min(1, x1 - x0), Math.min(1, y1 - y0)]; m[i] = v / 100;
		const x = Math.min(1 - m[2] / 2, Math.max(m[2] / 2, m[0])), y = Math.min(1 - m[3] / 2, Math.max(m[3] / 2, m[1])), b: Box = [x - m[2] / 2, y - m[3] / 2, x + m[2] / 2, y + m[3] / 2], look = cutOut(b); if (!look) return;
		marks = marks.map((q) => (q === k ? markOf(k.id, b, look, performance.now()) : q)); dropMethod(); paint();
	}));
	pBox.append(...boxSlides.map((x) => x.box));
	const gridList = gridPanel(pGrid, o.lang, () => { paintGrid(); }, { own: `cam${count}-`, flat: true, words: T.lines });
	/** The tones: a small copy of the picture, a few times a second, in two or three greys. */
	const thinTone = canvas(1, 1), toneSlides = [0, 1].map((i) => slider(`tone${i}`, '', [1, 99, 1], (v) => { if (look3 !== 'photo') { cuts[look3] = moveCut(cuts[look3], i, v); toned = 0; paintTone(); } })), toneChips = el('div'), toneMore = el('div', { hidden: true }, ...toneSlides.map((x) => x.box)), toneScale = small('');
	toneMore.append(toneScale); pTone.append(toneChips, toneMore, hint('toneHint', T.toneHint));
	const zoom = slider('zoom', T.zoom, [1, 2, 0.1], (v) => { stream?.getVideoTracks()[0]?.applyConstraints({ advanced: [{ zoom: v } as MediaTrackConstraintSet] }).then(() => zoom.set(v, T.zoomNow(v / zoomFrom)), () => {}); }); let zoomFrom = 1; pZoom.append(zoom.box, hint('zoomHint', T.zoomHint));

	const W = () => video.videoWidth || 4, H = () => video.videoHeight || 3;
	/** The shape that is chosen: 0 is the one the camera gives. `steep` is its height for a width of 1, both in shares of the picture. */
	const ratio = () => SHAPES.find((x) => x.id === form)!.r, steep = () => steepOf(ratio(), W() / H()), sizeOf = (b: Box) => (b[2] - b[0]) / widest(steep()), shapeName = (x: string) => (x === 'photo' ? T.whole : o.lang === 'uk' ? x.replace('.', ',') : x);
	/** The things on the picture: the ones the visitor marked, and what the finder found. A find that a mark covers is the same thing, so it is not shown a second time. */
	const mine = (): Followed[] => marks.filter((m) => !m.lost && onPicture(m.box) > 0.1).map((m) => { const box = m.box.map((v) => Math.min(1, Math.max(0, v))) as Box, share = (box[2] - box[0]) * (box[3] - box[1]); return { id: m.id, box, centre: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], share, weight: share * MODEL * MODEL, main: true, missed: 0, vote: 1 }; });
	const visible = () => { const own = mine(); return [...own, ...seen.filter((t) => t.missed < 2 && (counted?.has(t.id) || !own.some((m) => overlap(m.box, t.box) > 0.5)))]; }, counts = (t: Followed) => (counted ? counted.has(t.id) : t.main);
	/** The things that count, taken together. Null when one of the things the visitor counts is out of sight. */
	function subject(): Subject | null { const on = visible().filter(counts); return counted && on.length < counted.size ? null : together(on); }
	/** What the frames are worked out from: the things that count, as they are now or as they were last seen. That lasts for a moment, or for as long as a frame hangs on them. */
	function basis(): Known | null {
		const on = visible().filter(counts), t = performance.now(); if (!on.length || (counted && on.length < counted.size)) return known && (goal || t - known.t < PAUSE) ? known : null;
		const now: Known = { t, on, held, move: STILL }, old = known;       // cut off by the edge of the picture they say less than just before, so for later that is kept
		known = old && old.on.length === on.length && on.every((x) => old.on.some((q) => q.id === x.id)) && cutOff(together(on)!.box) && !cutOff(together(old.on)!.box) ? { ...old, t } : now; return now;
	}
	/** The finds that count and have been out of sight for a moment only. */
	const missing = (): Followed[] => (known && performance.now() - known.t < PAUSE ? known.on.filter((t) => t.id > 0 && counts(t) && !seen.some((x) => x.id === t.id)) : []);

	// ---------- on and off ----------
	const note = (s: string) => { if (status.textContent !== s) status.textContent = s; };
	let fresh = false, shape = 0;       // `shape`: width to height of the picture
	async function start() {
		const me = ++ticket; fresh = true;
		if (!navigator.mediaDevices?.getUserMedia) { note(T.refusal.unsupported); return; }
		note(T.starting); asked = true;
		try {
			// `ideal` only: a device with no rear camera, such as a laptop, gives the one it has
			const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1920 } } });
			if (me !== ticket) { got.getTracks().forEach((t) => t.stop()); return; }
			stream = got; asked = false; got.getVideoTracks()[0].addEventListener('ended', () => { if (stream === got) { close(); note(T.refusal.ended); } });
			video.srcObject = got; panel.hidden = false; seat(); button.textContent = T.close; button.setAttribute('aria-expanded', 'true'); note(T.on);
			const caps = (got.getVideoTracks()[0].getCapabilities?.() ?? {}) as { zoom?: { min: number; max: number; step: number } };
			pZoom.hidden = !(caps.zoom && caps.zoom.max > caps.zoom.min);
			if (caps.zoom && !pZoom.hidden) { const z = caps.zoom, now = (got.getVideoTracks()[0].getSettings() as { zoom?: number }).zoom ?? z.min; zoomFrom = z.min >= 1 && z.min < 10 ? 1 : z.min; Object.assign(zoom.input, { min: String(z.min), max: String(z.max), step: String(z.step || (z.max - z.min) / 50) }); zoom.input.value = String(now); zoom.set(now, T.zoomNow(now / zoomFrom)); }
			paint(); frame = requestAnimationFrame(tick); o.onOpen?.(); if (document.hidden) setTimeout(outOfSight, 1000);       // a phone's own question can hide the page for a moment
			await video.play().catch(() => {});       // a play() that is cut short by closing is no fault
		} catch (e) { if (me === ticket) { asked = false; if (stream) close(); note(T.refusal[why(e)]); } }
	}
	/** Turns everything off: the camera, the motion sensor and the subject finder. The chosen lines stay chosen for the next time. */
	function close() {
		const inside = panel.contains(document.activeElement); ticket++; asked = false; stream?.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null; cancelAnimationFrame(frame);
		seat(); if (inside) button.focus({ preventScroll: true }); setLevel('off'); marks = []; names.clear(); known = null; boxing = false; rubber = null; unfollow(); tone.hidden = true; taking = false; shutter.disabled = true; panel.hidden = true; button.textContent = T.open; button.setAttribute('aria-expanded', 'false'); note(''); if (inside) button.scrollIntoView({ block: 'nearest' });       // the panel is gone, so the page is shorter now
	}
	/** Nobody sees the picture while another tab or app is in front, so the camera goes off. A photo that is just being taken is finished first. */
	function outOfSight() { if (document.hidden && stream && !taking) { close(); note(T.hidden); } }
	document.addEventListener('visibilitychange', outOfSight);
	video.addEventListener('resize', () => {
		const r = W() / H(), turned = Math.abs(r - shape) > 0.01, was = shape; shape = r; picture.style.setProperty('--r', String(r)); if (!turned) { paint(); return; }       // the same picture in another size: every place in it is still right
		// the device was turned: places in the old picture mean nothing in the new one, and an answer about the old one that is still on its way is dropped
		const had = !!goal; job++; readings = 0; before = null; since = STILL; track.clear(); seen = []; eased.clear(); rubber = null; known = null;
		// a marked thing is looked for again: it has the size it had, in a picture that has changed its sides
		const k = Math.sqrt(was / r); marks = marks.map((m) => { const x = (m.box[0] + m.box[2]) / 2, y = (m.box[1] + m.box[3]) / 2, w = (m.box[2] - m.box[0]) * k / 2, h = (m.box[3] - m.box[1]) / k / 2; return { ...m, box: [x - w, y - h, x + w, y + h], lost: true, searched: 0, left: -PAUSE }; });
		onlyMarks(); dropFrame(); if (had) away = T.turned;
		paint(); recover(); if (!out) look();
	});
	video.addEventListener('playing', () => { picture.style.setProperty('--r', String(W() / H())); shutter.disabled = false; paint(); if (fresh) { fresh = false; show(calm.matches ? 'auto' : 'smooth'); } });       // on a phone the button would stand just below the screen
	async function shoot() {
		if (!stream || taking || !video.videoWidth) return; taking = true;
		const c = canvas(video.videoWidth, video.videoHeight), me = ticket, with_: Chosen = { shape: form, lines: gridList.laid(), subjects: null }; let blob: Blob | null = null;
		try {
			c.getContext('2d')!.drawImage(video, 0, 0);
			if (chosen) { follow(); const on = visible().filter(counts); if (on.length) with_.subjects = on.map((t) => ({ box: t.box, n: nth(t) })); }       // read now, because the camera goes on moving while the photo is packed
			blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.95));
		} catch { /* said below */ }
		c.width = 0; if (me !== ticket) return; taking = false;
		if (!blob) { note(T.notTaken); outOfSight(); return; }
		const d = new Date(), two = (n: number) => String(n).padStart(2, '0');
		close(); note([T.taken, with_.shape !== 'photo' && T.takenShape(shapeName(with_.shape), C.methods.even.name), with_.lines.on.length && (with_.shape === 'photo' ? T.takenLines : T.takenLinesIn(C.methods.even.name, C.only, pageText(o.lang).after)), with_.subjects && T.takenSubjects].filter(Boolean).join(' '));
		const f = new File([blob], `camera-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.jpg`, { type: blob.type, lastModified: d.getTime() }); photos.set(f, false); coming.push(f); o.onPhoto(f, with_);
	}

	// ---------- the tilt ----------
	function onMove(e: DeviceOrientationEvent) {
		if (e.beta === null || e.gamma === null) return;       // a computer without the sensor sends one empty reading
		sensed = upOf(e.beta, e.gamma, screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0); clearTimeout(wait);
	}
	function setLevel(to: typeof level) { if (to !== 'asking') { clearTimeout(wait); removeEventListener('deviceorientation', onMove); lean = null; sensed = null; steady = steadyUp(); teller = leanTeller(); } level = to; dirty = true; paintLevel(); }
	function toggleLevel() {
		if (level === 'on' || level === 'flat' || level === 'asking') { setLevel('off'); return; }
		const S = (window as unknown as { DeviceOrientationEvent?: Sensor }).DeviceOrientationEvent; if (!S) { setLevel('none'); return; }
		setLevel('asking');
		const listen = () => { if (level !== 'asking') return; addEventListener('deviceorientation', onMove); wait = window.setTimeout(() => { if (!sensed) setLevel('none'); }, 2000); };
		// an iPhone allows this question only while it is still handling the press, so nothing may come before it
		if (S.requestPermission) S.requestPermission().then((a) => { if (level === 'asking') { if (a === 'granted') listen(); else setLevel('refused'); } }, () => { if (level === 'asking') setLevel('refused'); }); else listen();
	}

	// ---------- the subject ----------
	/** What the finder knew is gone. The things the visitor marked stay, and so does the choice among them. */
	function onlyMarks() { for (const k of [...names.keys()]) if (k > 0) names.delete(k); const left = marks.filter((m) => counted?.has(m.id)).map((m) => m.id); counted = left.length || (chosen && marks.length) ? new Set(left) : null; chosen = !!counted; }
	function unfollow() { finder?.terminate(); finder = null; following = false; out = false; clearTimeout(rest); job++; const hung = !!goal && [...(counted ?? [1])].some((k) => k > 0); seen = []; track.clear(); eased.clear(); onlyMarks(); readings = 0; if (known?.on.some((t) => t.id > 0)) known = null; if (hung || !marks.length) dropFrame(); }
	/** The finder goes while the camera stays on. The page says so when a frame hung on what it found. */
	function letGo() { const had = !!goal; unfollow(); if (had && !goal) away = T.changed; }
	function toggleFollow() { if (following) { letGo(); trouble = false; } else { following = true; trouble = false; beginFinder(); look(); } dirty = true; paint(); }
	const lost = () => { letGo(); trouble = true; paint(); };
	const progress = el('span');
	function beginFinder() {
		const w = finder = new Worker(new URL('./live-worker.ts', import.meta.url), { type: 'module' }); w.onerror = () => { if (w === finder) lost(); };
		w.onmessage = ({ data }: MessageEvent<LiveAnswer>) => {
			if (w !== finder) return;
			if ('done' in data) { if (!loadedOnce) progress.textContent = data.done < 100 ? T.loading(data.done) : T.looking; return; }
			out = false; if (data.id !== job) { look(); return; }       // about the picture before the device was turned
			if ('failed' in data) { console.warn(data.failed); lost(); return; }
			loadedOnce = true; readings++; follow(); const hid = !subject(); seen = track.read(carried(data.things, since)); settle(hid);       // the answer is about a picture taken a moment ago, and the camera has moved since
			// what the picture has not shown for a while is forgotten, and a frame that hung on it is put away; the page says so
			if (counted?.size && ![...counted].every((k) => k < 0 || track.knows(k))) { const had = !!goal, left = [...counted].filter((k) => k < 0); counted = left.length || (chosen && marks.length) ? new Set(left) : null; chosen = !!counted; known = null; dropFrame(); if (had) away = T.away; }
			basis(); const stay = [...visible(), ...missing()]; for (const k of [...names.keys()]) if (k > 0 && !counted?.has(k) && !stay.some((t) => t.id === k)) names.delete(k);
			// the first letters go to the strongest finds, from left to right, as on the page. A find that a mark covers takes none
			for (const t of visible().filter((t) => t.id > 0).sort((a, b) => Number(b.main) - Number(a.main) || a.centre[0] - b.centre[0])) nth(t);
			dirty = true; paint(); rest = window.setTimeout(look, restAfter(performance.now() - sentAt));
		};
	}
	const eye = canvas(MODEL, MODEL); let pen: CanvasRenderingContext2D | null = null;
	/** Sends one small picture. The next one goes out only after the answer and a rest, and none while the page is hidden. */
	function look() {
		clearTimeout(rest); if (!finder || !following) return; if (document.hidden || !video.videoWidth) { rest = window.setTimeout(look, 400); return; }
		pen ??= eye.getContext('2d', { willReadFrequently: true }); if (!pen) { lost(); return; } pen.imageSmoothingQuality = 'high'; pen.drawImage(video, 0, 0, MODEL, MODEL);
		const px = pen.getImageData(0, 0, MODEL, MODEL).data; sentAt = performance.now(); follow(); since = STILL; out = true;
		finder.postMessage({ id: ++job, px, wasm: o.wasm, model: o.model, bytes: o.bytes } satisfies LiveAsk, [px.buffer as ArrayBuffer]);
	}
	// between two readings the boxes travel with the scene: ten times a second the page compares two very small copies of the picture
	const mini = canvas(WIDE, WIDE); let thin: CanvasRenderingContext2D | null = null, before: Small[] | null = null, since: Move = STILL, compared = 0, shown = 0, shownAt = '';
	function shot(): Small[] | null {
		const k = WIDE / Math.max(W(), H()), w = Math.round(W() * k), h = Math.round(H() * k); if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
		thin ??= mini.getContext('2d', { willReadFrequently: true }); if (!thin) return null; thin.imageSmoothingQuality = 'medium'; thin.drawImage(video, 0, 0, w, h); return levelsOf(thin.getImageData(0, 0, w, h).data, w, h);
	}
	function follow() {
		const now = shot(), m = now && before ? moveOf(before, now) : null, t = performance.now(), hid = !subject(); before = now;
		if (m) { since = then(since, m); seen = track.move(m); if (held) held = boxAfter(held, m); if (known) known = { ...known, move: then(known.move, m) }; }
		if (!marks.length) return;
		// one lost thing is looked for at a time, the one that has waited longest: all of them at once would hold up the page
		const here = () => marks.map((k) => k.lost).join(), was = here(), next = marks.filter((k) => k.lost).sort((a, b) => a.searched - b.searched)[0]; marks = marks.map((k) => onward(k, m, k.lost && k !== next ? null : now, (b) => cutOut(b), t));
		settle(hid); if (was !== here()) { shown = t; paint(); return; }
		// the names, the places and the sliders say where things are, so they are renewed twice a second while something moves
		if (t - shown < 500) return; const at = marks.map((k) => (k.lost ? t : k.box.map((v) => v.toFixed(2)))).join(); if (at !== shownAt) { shown = t; shownAt = at; paintWhich(); }
	}
	/** Puts the frame right after the subject has moved. `hid`: it was out of sight before, so nothing glides in from an old place. */
	function settle(hid: boolean) { const s = subject(); if (goal && held && s) held = frameNow(goal, s.box, held); if (hid && s) glided = held; for (const m of marks) if (m.lost) eased.delete(m.id); basis(); }
	/** The small picture of a part of the live picture. */
	const bit = canvas(LOOK, LOOK); let bitPen: CanvasRenderingContext2D | null = null;
	function cutOut(b: Box): Small[] | null {
		const pw = (b[2] - b[0]) * W(), ph = (b[3] - b[1]) * H(), k = LOOK / Math.max(pw, ph), w = Math.max(16, Math.round(pw * k)), h = Math.max(16, Math.round(ph * k)); if (bit.width !== w || bit.height !== h) { bit.width = w; bit.height = h; }
		bitPen ??= bit.getContext('2d', { willReadFrequently: true }); if (!bitPen) return null; bitPen.imageSmoothingQuality = 'medium'; bitPen.drawImage(video, b[0] * W(), b[1] * H(), pw, ph, 0, 0, w, h); return levelsOf(bitPen.getImageData(0, 0, w, h).data, w, h);
	}
	/** Says something to a screen reader at once. The words about the frame come at least four seconds later. */
	const tellNow = (s: string) => { loud.textContent = s; spokenAt = performance.now(); };
	/** The visitor marks a thing. The finder's own guess gives way to it, unless the visitor chose among the finds before. A box over most of an earlier one takes its place. */
	function markThing(b: Box) {
		if (video.readyState < 2 || !video.videoWidth) return; follow(); const look = cutOut(b); if (!look) return;       // the camera may show nothing yet; `follow` brings the last small picture up to this moment
		const old = marks.find((x) => !x.lost && overlap(x.box, b) > 0.5), m = markOf(newest = old?.id ?? --marked, b, look, performance.now()), covers = seen.filter((t) => overlap(t.box, b) > 0.5).map((t) => t.id);
		marks = old ? marks.map((x) => (x === old ? m : x)) : [...marks, m]; covers.forEach((k) => names.delete(k)); nth(m); if (!chosen || !counted) counted = new Set(); chosen = true; counted.add(m.id); covers.forEach((k) => counted!.delete(k)); boxing = false; rubber = null; dropMethod(); dirty = true; paint();
		tellNow(`${T.which}: ${visible().filter(counts).map((t) => `${C.subjectNo(letter(t))}, ${T.where(...t.centre)}`).join('; ')}`);
	}
	function unmark(k: number) { tellNow(C.removed(C.subjectNo(letter({ id: k })))); marks = marks.filter((m) => m.id !== k); names.delete(k); eased.delete(k); counted?.delete(k); if (!marks.length && !counted?.size) { counted = null; chosen = false; } dropMethod(); dirty = true; paint(); }
	/** A frame made for other subjects goes. One that the visitor drew stays where it is and holds on to the subject there is now. */
	function dropMethod() { recent.clear(); known = null; const now = held, s = subject(); if (goal && now && s && picked === 'hand') goal = goalOf(now, s.box); else putAway(); }
	/** The first press on the picture picks that thing alone, because until then the finder's guess counted. After that a press switches a thing on or off, as its button in the list does. */
	function pickThing(k: number) { if (chosen) { toggleThing(k); return; } counted = new Set([k]); chosen = true; dropMethod(); dirty = true; paint(); }
	/** The first letter that no thing has. */
	const free = () => { let n = 0; while ([...names.values()].includes(n)) n++; return n; };
	/** A box around a pressed place, a quarter of the short side of the picture wide. The visitor can draw a larger or a smaller one. */
	const around = (p: XY): Box => { const s = 0.25 * Math.min(W(), H()), w = s / W(), h = s / H(), x = Math.min(1 - w, Math.max(0, p[0] - w / 2)), y = Math.min(1 - h, Math.max(0, p[1] - h / 2)); return [x, y, x + w, y + h]; };
	/** The number behind the letter of a thing. A thing without one, such as a find that comes out from under a mark, gets the first free one. */
	function nth(t: { id: number }) { if (!names.has(t.id)) names.set(t.id, free()); return names.get(t.id)!; }
	/** The letter of a thing, the same way as on the page. */
	function letter(t: { id: number }) { const n = nth(t), L = C.letters.length; return C.letters[n % L] + (n < L ? '' : Math.floor(n / L) + 1); }
	function toggleThing(id: number) {
		counted ??= new Set(visible().filter((t) => t.main).map((t) => t.id)); chosen = true; if (!counted.delete(id)) counted.add(id);
		dropMethod(); dirty = true; paint();
	}

	// ---------- the frame ----------
	function dropFrame() { if (!chosen) counted = null; away = ''; goal = null; picked = null; way = null; held = glided = null; drag = null; words.clear(); }
	/** A frame that goes because something else has changed. The page says so. */
	function putAway() { const had = !!goal; dropFrame(); if (had) away = T.changed; }
	/** Where the picked frame is now, or null while the subject it hangs on is out of sight. */
	const nowFrame = () => (goal && subject() ? held : null);
	/** The picked frame beside the subject as it was last seen, so the choices go on working while the subject is out of sight. */
	const theFrame = () => (goal ? basis()?.held ?? null : null);
	/** `b` lies in the same picture as `basis`. */
	function setFrame(name: string, b: Box) { const k = basis(); if (!k) return; counted ??= new Set(k.on.map((t) => t.id)); away = ''; goal = goalOf(b, together(k.on)!.box); way = null; words.clear(); picked = name; held = k.move === STILL ? b : boxAfter(b, k.move); known = { ...k, held: b }; if (!glided || drag) glided = held; dirty = true; }
	/** The frames that place the subject by the chosen method, in the same places as the crops on the page and in the chosen shape. A camera can turn, so they may reach past the edge of the picture. Or the reason why there is none. */
	function placesNow(): Crop[] | NoCrop {
		const on = basis()?.on; if (!on || !method) return []; const s = together(on)!, [x, y] = s.centre, apart = each && on.length > 1;
		const t: Target = { x, y, line: false, each: apart, parts: apart ? on.map((k) => ({ tag: letter(k), x: k.centre[0], y: k.centre[1], box: k.box })) : [{ tag: 'A', x, y, box: s.box }], out: [] }; return framesOf(method, W(), H(), ratio(), t);
	}
	const places = () => { const p = placesNow(); return typeof p === 'string' ? [] : p; };
	/** The name of a place. With several subjects it says which one stands where. */
	const several = () => (basis()?.on ?? visible().filter(counts)).length, spotName = (v: string) => (method === 'diagonal' && C.corner[v]) || (v === 'whole' && several() > 1 ? C.aroundAll : C.spots[v as SpotId & keyof typeof C.spots]), placeName = (v: string) => hitsOf(v).map((h) => `${h.tag}: ${spotName(h.spot)}`).join(', ') || spotName(v);
	/** Several subjects move against each other, so their places come and go from one reading to the next. A place that was there a moment ago keeps its button, and no button moves away from a finger. */
	const recent = new Map<string, number>();
	function spots(): string[] { const now = places().map((c) => c.spot); if (!each || several() < 2) { recent.clear(); return now; } const t = performance.now(); now.forEach((v) => recent.set(v, t)); for (const [v, at] of recent) if (t - at > 4000) recent.delete(v); return [...recent.keys()].sort((a, b) => a.localeCompare(b)); }
	/** Another shape: a frame that is picked takes it, or is put away where the method has no such place in this shape. */
	function setForm(to: string) {
		if (to === form) return; const was = theFrame(), big = was && sizeOf(was), name = picked; form = to; recent.clear();
		if (goal && name) {
			if (!was) { dropFrame(); away = T.away; }
			else if (name === 'hand') { const x = (was[0] + was[2]) / 2, y = (was[1] + was[3]) / 2, w = big! * widest(steep()) / 2, h = w * steep(); setFrame('hand', onPicture(was) > 0.98 ? placed(x, y, big!, steep()) : [x - w, y - h, x + w, y + h]); }       // one that the camera has left behind stays around what it was drawn around
			else { const c = places().find((p) => p.spot === name.split('|')[1]); if (c) setFrame(name, tighter(c, tight).rect); else { dropFrame(); away = T.reshaped; } }
		}
		paint();
	}
	function byHand(f: (b: Box) => Box) { const b = theFrame(); if (b) { setFrame('hand', f(b)); paintFrame(); } }
	const at = (e: PointerEvent): XY => { const b = sheet.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))]; };
	sheet.addEventListener('pointerdown', (e) => {
		if (e.button) return; const p = at(e); if (boxing) { if (rubber && Math.hypot(rubber.to[0] - rubber.from[0], rubber.to[1] - rubber.from[1]) > 0.04) return; rubber = { id: e.pointerId, from: p, to: p }; sheet.setPointerCapture(e.pointerId); e.preventDefault(); return; }
		if (picked === 'hand' && !drag?.live) { const b = nowFrame(); if (!b) return; drag = { id: e.pointerId, from: p, move: same(p, b) ? [(b[0] + b[2]) / 2 - p[0], (b[1] + b[3]) / 2 - p[1]] : null, live: false }; sheet.setPointerCapture(e.pointerId); e.preventDefault(); }
	});
	sheet.addEventListener('pointermove', (e) => { if (rubber) { if (rubber.id !== e.pointerId) return; rubber.to = at(e); dirty = true; return; } if (drag?.id !== e.pointerId || !nowFrame()) return; const p = at(e), d = drag; if (Math.hypot(p[0] - d.from[0], p[1] - d.from[1]) < 0.015) return; d.live = true; byHand((b) => (d.move ? placed(p[0] + d.move[0], p[1] + d.move[1], sizeOf(b), steep()) : drawn(d.from, p, 0.2, steep()))); });
	for (const type of ['pointerup', 'pointercancel']) sheet.addEventListener(type, (e) => {
		const n = (e as PointerEvent).pointerId; if (drag?.id === n) drag = null; if (rubber?.id !== n) return; const { from, to } = rubber; rubber = null; dirty = true; ended = performance.now(); if (type === 'pointercancel') return;
		// a press without a drag marks the place, as it does without this button
		const b: Box = [Math.min(from[0], to[0]), Math.min(from[1], to[1]), Math.max(from[0], to[0]), Math.max(from[1], to[1])]; markThing(b[2] - b[0] < 0.04 || b[3] - b[1] < 0.04 ? around(to) : b);
	});
	// a press on a thing the finder found picks it, and a press anywhere else marks what is there. While the visitor draws a frame it does neither, and with no frame to draw it still switches a thing on or off
	let pressed = { t: -1e3, p: [0, 0] as XY };       // the second press of a double click does not switch off what the first one marked
	sheet.addEventListener('click', (e) => { const p = at(e as PointerEvent), now = performance.now(), twice = (e as MouseEvent).detail > 1 || (now - pressed.t < 300 && Math.hypot(p[0] - pressed.p[0], p[1] - pressed.p[1]) < 0.05); pressed = { t: now, p }; if (twice || (picked === 'hand' && nowFrame()) || boxing || now - ended < 400) return; const t = visible().filter((x) => same(p, x.box)).sort((a, b) => a.share - b.share)[0]; if (t) pickThing(t.id); else if (picked !== 'hand') markThing(around(p)); });

	// ---------- drawing ----------
	const onScreen = () => { const b = picture.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
	function tick(t: number) {
		frame = requestAnimationFrame(tick); if (t - painted < 45) return; const ms = Math.min(200, t - painted); painted = t;
		// between two readings the boxes glide to their new place; with less motion asked for they step there
		const k = calm.matches ? 1 : 1 - Math.exp(-ms / 60);
		const list = visible(); for (const x of list) { const b = eased.get(x.id); if (!b) { eased.set(x.id, x.box); dirty = true; } else if (b.some((v, i) => Math.abs(v - x.box[i]) > 5e-4)) { eased.set(x.id, b.map((v, i) => v + k * (x.box[i] - v)) as Box); dirty = true; } }
		if (held && glided && glided.some((v, i) => Math.abs(v - held![i]) > 5e-4)) { glided = glided.map((v, i) => v + k * (held![i] - v)) as Box; dirty = true; }
		for (const key of eased.keys()) if (!list.some((x) => x.id === key)) { eased.delete(key); dirty = true; }
		if (((following && readings) || marks.length) && t - compared > 100 && !document.hidden) { compared = t; follow(); }
		if (look3 !== 'photo' && t - toned > toneRest && video.videoWidth && onScreen()) { toned = t; const p0 = performance.now(); drawTone(); toneRest = Math.max(100, 3 * (performance.now() - p0)); }       // it never takes more than a quarter of the time
		// a browser sends a reading only when the device moves, so the line settles here and not in the sensor's own time
		if (sensed) { const v = leanOf(steady(sensed, ms)), now = v === null ? 'flat' : 'on'; if (v !== lean) { lean = v; dirty = true; } if (now !== level) { level = now; paintLevel(); } }
		say(t); if (dirty) { dirty = false; draw(); }
	}
	const px = () => W() / (sheet.clientWidth || 640);       // one screen pixel in pixels of the picture
	/** The chosen shape in the middle of the picture: what is outside is darkened, and the lines lie inside. While a frame is picked, that one is darkened around instead, and the shape is only outlined. */
	function paintGrid() {
		const w = W(), h = H(), [x0, y0, x1, y1] = windowOf(steep()); sheet.setAttribute('viewBox', `0 0 ${w} ${h}`);
		gridList.frame((x1 - x0) * w, (y1 - y0) * h, x0 * w, y0 * h, form !== 'photo'); const lines = gridList.paths(); gGrid.replaceChildren(...lines.flatMap((d) => haloed(d, 'an-rule'))); parts.grid.set(gridList.names().join(', '));
		const f = boxPath([x0 * w, y0 * h, x1 * w, y1 * h]); gWin.replaceChildren(...(form === 'photo' ? [] : [...(goal ? [] : [svg('path', { d: `M0 0H${w}V${h}H0Z${f}`, class: 'an-dim', 'fill-rule': 'evenodd' })]), ...haloed(f, 'an-cam-win')]));
	}
	let small3: CanvasRenderingContext2D | null = null, ink: CanvasRenderingContext2D | null = null, leaf: ImageData | null = null;
	function drawTone() {
		if (look3 === 'photo') return; const k = 240 / Math.max(W(), H()), w = Math.max(1, Math.round(W() * k)), h = Math.max(1, Math.round(H() * k)); if (thinTone.width !== w || thinTone.height !== h) { thinTone.width = w; thinTone.height = h; }
		small3 ??= thinTone.getContext('2d', { willReadFrequently: true }); ink ??= tone.getContext('2d'); if (!small3 || !ink) return; small3.imageSmoothingQuality = 'high'; small3.drawImage(video, 0, 0, w, h);
		const m = readTones(rgbOf(small3.getImageData(0, 0, w, h).data, w, h), SOFT, 720); if (tone.width !== m.w || tone.height !== m.h || !leaf) { tone.width = m.w; tone.height = m.h; leaf = ink.createImageData(m.w, m.h); }
		paintTones(m, cuts[look3], leaf.data); ink.putImageData(leaf, 0, 0); tone.hidden = false;
	}
	function paintTone() {
		fill(toneChips, look3, () => [group(N.title, ...(['photo', 'two', 'three'] as Look[]).map((l) => chip(`cam-tone-${l}`, l === 'photo' ? T.ownColours : N.looks[l], look3 === l, () => { look3 = l; toned = 0; if (l === 'photo') tone.hidden = true; else drawTone(); paintTone(); })))]);
		toneMore.hidden = look3 === 'photo'; parts.tone.set(look3 === 'photo' ? '' : N.looks[look3]); if (look3 === 'photo') return; const l = look3, c = cuts[l]; toneScale.textContent = T.toneScale(l);
		toneSlides.forEach((x, i) => { x.box.hidden = i >= c.length; if (i >= c.length) return; x.box.querySelector('label')!.textContent = N.cuts[l][i]; x.set(c[i], String(c[i])); });
	}
	function draw() {
		const w = W(), h = H(), u = px(), kids: Node[] = [], full = (b: Box): Box => [b[0] * w, b[1] * h, b[2] * w, b[3] * h], list = visible();
		if (nowFrame() && glided) { const f = full(glided); kids.push(svg('path', { d: `M0 0H${w}V${h}H0Z${boxPath(f)}`, class: 'an-dim', 'fill-rule': 'evenodd' }), ...haloed(boxPath(f), 'an-crop')); }
		// a ring where the subject stands once the camera shows the picked frame. With several subjects there is no single place, so there is no ring
		if (goal && nowFrame() && picked !== 'hand' && method !== 'even' && method !== 'fill' && list.filter(counts).length === 1) { const [x0, y0, x1, y1] = windowOf(steep()), x = (x0 + goal.x * (x1 - x0)) * w, y = (y0 + goal.y * (y1 - y0)) * h, r = 13 * u; kids.push(...haloed(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, 'an-cam-ring')); }
		for (const t of list) {
			const b = full(eased.get(t.id) ?? t.box), yes = counts(t); kids.push(...haloed(boxPath(b), yes ? 'an-subject' : 'an-left-out'));
			if (list.length > 1 || t.id < 0) { const s = 20 * u, y = Math.max(0, b[1] - s); kids.push(svg('rect', { x: b[0], y, width: s, height: s, class: `an-tag${yes ? ' on' : ''}` }), svg('text', { x: b[0] + s / 2, y: y + s * 0.76, 'font-size': s * 0.74, 'text-anchor': 'middle', class: `an-num${yes ? ' on' : ''}` }, letter(t))); }
		}
		if (rubber) { const { from, to } = rubber; kids.push(...haloed(boxPath(full([Math.min(from[0], to[0]), Math.min(from[1], to[1]), Math.max(from[0], to[0]), Math.max(from[1], to[1])])), 'an-crop')); }
		gLive.replaceChildren(...kids);
		if (level !== 'on' || lean === null) { gLevel.replaceChildren(); return; }
		// the line lies where the horizon lies: when the camera leans counter-clockwise, level runs clockwise across the picture
		const r = Math.min(w, h) * 0.3, a = lean * Math.PI / 180, dx = r * Math.cos(a), dy = r * Math.sin(a), m = 26 * u, cx = w / 2, cy = h / 2, s = 15 * u, says = T.degrees(lean), wide = says.length * s * 0.6 + 10 * u, ty = cy + Math.abs(dy) + 14 * u;
		gLevel.replaceChildren(...haloed(`M${cx - r - m - 6 * u} ${cy}h${m}M${cx + r + 6 * u} ${cy}h${m}`, 'an-mark'), ...haloed(`M${cx - dx} ${cy - dy}L${cx + dx} ${cy + dy}`, 'an-guide an-cam-level'),
			svg('rect', { x: cx - wide / 2, y: ty, width: wide, height: s * 1.35, class: 'an-tag' }), svg('text', { x: cx, y: ty + s, 'font-size': s, 'text-anchor': 'middle', class: 'an-num' }, says));
	}
	/** Writes one of the lines under the picture. The first words there need room and the last ones give it back; the page then scrolls by the same amount, so the button that was just pressed stays under the finger. */
	function put(p: HTMLElement, s: string) {
		if (p.textContent === s) return; const at = () => parts.form.box.getBoundingClientRect().top, was = !p.textContent !== !s && panel.getBoundingClientRect().top < 0 ? at() : null;
		p.textContent = s; if (was !== null) scrollBy({ top: at() - was, behavior: 'instant' });
	}
	/** The words under the picture, and the same words for a screen reader, not more often than every four seconds. */
	function say(t: number) {
		let s = '';
		if (goal) { const b = nowFrame(); if (b) { way = wayTo(b, way, widest(steep())); s = words.put(way.id === 'aim' ? `aim${way.across}${way.down}` : way.id, tell(way), t); } else s = words.put('lost', T.lost, t); } else s = away;
		put(line, s);
		const l = level === 'on' && lean !== null ? T.lean(lean) : ''; put(leanLine, l);
		const tilt = l && lean !== null && teller.due(lean, t), out = [s, l].filter(Boolean).join(' ');
		if (t - spokenAt > 4000 && out !== spoken && (tilt || s !== saidWords || !l)) { spoken = out; saidWords = s; spokenAt = t; loud.textContent = out; if (l) teller.told(lean!); }
	}
	const tell = (v: Way) => (v.id === 'aim' ? T.way.aim(v) : v.id === 'same' ? T.way.same(form !== 'photo') : T.way[v.id](v.size, !pZoom.hidden, form !== 'photo'));
	function paintLevel() {
		const words = level === 'off' ? '' : level === 'on' ? T.levelHint : T.levelState[level];
		parts.level.set(level === 'on' || level === 'flat' ? T.isOn : '');
		fill(pLevel, level, () => [group(T.levelTitle, chip('level', T.level, level === 'on' || level === 'flat' || level === 'asking', toggleLevel)), level === 'on' ? hint('levelHint', words) : words && el('p', { class: 'an-small', role: 'status' }, words)]);
	}
	/** What the chosen method does, in the words of the page, and what studies found about it. */
	const about = (m: Method, several: boolean) => { const M = C.methods[m]; return `${forFrame(o.lang, several && each && m !== 'even' && m !== 'fill' ? (m === 'centre' ? M.how(C.thingName.group) : `${M.how(C.thingName.object)} ${m === 'spiral' ? C.severalCurve : C.severalLines}`) : M.how(several ? C.thingName.group : C.thingName.subject))} ${M.found}`; };
	function paintFrame() {
		const k = basis(), have = !!k, gone = !k || performance.now() - k.t >= PAUSE, there = marks.length > 0 || visible().length > 0 || !!counted?.size, n = several(), many = n > 1, p = placesNow(), list = spots(), no = typeof p === 'string' ? forFrame(o.lang, C.why[p]) : T.noPlaces;       // `gone`: out of sight for longer than a moment, or switched off
		fill(pFrame, `${have}|${gone}|${there}|${picked}|${method}|${each}|${many}|${form}|${no}|${list}`, () => [
			group(T.frame, chip('f-none', T.noFrame, !picked, () => { dropFrame(); dirty = true; paint(); }), chip('f-hand', T.byHand, picked === 'hand', () => { const b = theFrame(); setFrame('hand', b ? placed((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, sizeOf(b), steep()) : placed(0.5, 0.5, 0.7, steep())); paint(); }, !have)), !gone ? hint('frameHint', T.frameHint) : small(there ? T.frameOff : T.frameNeeds),
			group(T.frameMethod, ...METHODS.map((m) => chip(`cm-${m}`, C.methods[m].name, method === m, () => { method = method === m ? null : m; recent.clear(); if (picked !== 'hand') putAway(); dirty = true; paint(); }))), !method && hint('methodHint', T.methodHint),
			method && el('p', {}, el('b', {}, C.methods[method].name), `. ${about(method, many)}`),
			method && many && method !== 'even' && method !== 'fill' ? group(T.apart, chip('ca-each', C.each, each, () => { each = true; if (picked !== 'hand') putAway(); dirty = true; paint(); }), chip('ca-group', C.together, !each, () => { each = false; if (picked !== 'hand') putAway(); dirty = true; paint(); })) : null,
			have && method && list.length ? group(T.frameGrid(C.methods[method].name), ...list.map((v) => chip(`f-${method}-${v}`, placeName(v), picked === `${method}|${v}`, () => { const now = places().find((c) => c.spot === v); if (picked === `${method}|${v}`) dropFrame(); else if (now) setFrame(`${method}|${v}`, tighter(now, tight).rect); else { dropFrame(); away = T.noPlaceNow; } dirty = true; paint(); }))) : null,
			have && method && !list.length ? small(no) : null]);
		const stood = (picked !== 'hand' && pHand.contains(document.activeElement)) || ((!picked || picked === 'hand') && pTight.contains(document.activeElement)); pHand.hidden = picked !== 'hand'; pTight.hidden = !picked || picked === 'hand'; if (stood) pFrame.querySelector('button')?.focus({ preventScroll: true });       // the sliders go away with the frame
		picture.classList.toggle('an-cam-draw', boxing || (picked === 'hand' && !!nowFrame()));       // with no frame to draw the picture scrolls the page
		parts.subject.set([n && T.nSubjects(n), picked === 'hand' ? T.byHand : picked && method ? `${C.methods[method].name}, ${placeName(picked.split('|')[1])}` : ''].filter(Boolean).join(', '));
		const off = picked === 'hand' && gone; if (off && pHand.contains(document.activeElement)) pFrame.querySelector<HTMLElement>('[data-k="f-hand"]')?.focus({ preventScroll: true }); for (const h of hand) h.input.disabled = off;
		const b = picked === 'hand' && !gone ? theFrame() : null; if (b) { const v = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, sizeOf(b)]; hand.forEach((h, i) => h.set(Math.round(v[i] * 100), `${Math.round(v[i] * 100)}%`)); }
	}
	function paint() {
		if (!stream) return; basis();
		const found = seen.length + missing().length, said = trouble ? T.notFollowed : !following ? '' : !readings ? null : found ? T.found(found) : T.nothing;
		paintGrid(); paintLevel(); paintTone(); dirty = true; parts.form.set(form === 'photo' ? '' : shapeName(form));
		fill(pForm, form, () => [group(T.form, ...SHAPES.map((x) => chip(`cs-${x.id}`, shapeName(x.id), form === x.id, () => setForm(x.id)))), hint('formHint', T.formHint)]);
		fill(pFollow, `${following}|${said}|${boxing}|${picked === 'hand'}`, () => { if (said === null && !progress.textContent) progress.textContent = loadedOnce ? T.looking : T.loading(0); return [
			group(T.ownTitle, chip('box', T.boxIt, boxing, () => { boxing = !boxing; rubber = null; if (boxing) picture.scrollIntoView({ block: 'nearest' }); paint(); }), el('button', { type: 'button', class: 'an-chip', 'data-k': 'middle', onclick: () => markThing(around([0.5, 0.5])) }, T.markMiddle)), !boxing && picked !== 'hand' ? hint('ownHint', T.ownHint) : el('p', { class: 'an-small', role: boxing ? 'status' : null }, boxing ? T.boxNow : T.ownHand),
			group(T.followTitle, chip('follow', T.follow, following, toggleFollow)), hint('followHint', followTip(T.followHint((o.bytes[0] + o.bytes[1]) / 1e6))), said === null ? el('p', { class: 'an-small' }, progress) : said ? el('p', { class: 'an-small', role: 'status' }, said) : null]; });
		paintWhich();
	}
	/** The list of the things, the sliders of the box marked last, and the frames: all that says where something is. The list keeps its order, and a thing that is out of sight for a moment keeps its words. */
	function paintWhich() {
		const t = performance.now(), mid = (b: Box) => T.where((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), finds = [...visible().filter((x) => x.id > 0), ...missing()].sort((a, b) => a.id - b.id);
		const list = [...marks.map((m) => ({ id: m.id, on: counted?.has(m.id) ?? true, where: m.lost && t - m.left >= PAUSE ? T.unseen : mid(m.box) })), ...finds.map((x) => ({ id: x.id, on: counts(x), where: T.where(...x.centre) }))], listed = list.length > 1 || marks.length > 0;
		const one = ({ id, on, where }: (typeof list)[0]) => { const name = C.subjectNo(letter({ id })), k = chip(`ct-${id}`, `${name}, ${where}`, on, () => toggleThing(id)); return id > 0 ? k : el('span', { class: 'an-item' }, k, el('button', { type: 'button', class: 'an-chip', 'data-k': `cx-${id}`, 'aria-label': T.unmark(name), onclick: () => unmark(id) }, '×')); };
		fill(pWhich, listed ? list.map((x) => `${x.id}${letter(x)}${x.on}${x.where}`).join() : '', () => (listed ? [group(T.which, ...list.map(one)), hint('whichHint', T.whichHint)] : []));
		const k = latest(), inside = pBox.contains(document.activeElement); pBox.hidden = !k; if (!k && inside) pFollow.querySelector<HTMLElement>('[data-k="middle"]')?.focus({ preventScroll: true });
		if (k) { const b = k.box, title = C.adjust(C.subjectNo(letter(k))); if (boxName.textContent !== title) boxName.textContent = title; [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0], b[3] - b[1]].forEach((v, i) => { const p = Math.round(Math.min(1, Math.max(0, v)) * 100); boxSlides[i].set(p, `${p}%`); }); }
		paintFrame();
	}
	addEventListener('resize', () => { dirty = true; });
	addEventListener('pagehide', () => { if (stream) close(); });
	/** The original has left the page as a file. The line at the top spoke of a photo that is only in this page, so it goes. */
	function saved(f: File) { if (!photos.has(f)) return; photos.set(f, true); if (!stream && !asked) note(''); }
	return {
		start,
		/** A photo has opened, and `opened` is its file. The camera goes off, also when the browser is still asking for it, and words about an earlier photo go away.
		 *  A photo that was just taken here comes this way too. It switched the camera off itself, so its words stay, and so does a camera that was opened again since then. Without `opened`, the first call after a photo counts as that photo. */
		close(opened?: Blob) {
			const i = opened ? coming.indexOf(opened as File) : coming.length - 1; coming = i < 0 ? [] : coming.slice(i + 1); if (i >= 0) return;
			const on = !!stream || asked; if (on) close(); note(on ? T.closed : '');
		},
		get on() { return !!stream || asked; },
		/** For a photo that was taken here: what the page says under it, and the button that saves it. Null for any other photo. */
		original(f: File | null | undefined): Original | null { const got = f && photos.get(f); return f && got !== undefined && got !== null ? { words: got ? T.saved : T.kept, label: T.save, save: () => { saved(f); o.give(f); } } : null; },
		/** The original was given out in another way, as in the ZIP with all photos. Does nothing for a photo that was not taken here. */
		saved,
		/** Whether a photo from the camera would be lost if the page were closed now. */
		unsaved: () => [...photos.values()].includes(false),
	};
}
