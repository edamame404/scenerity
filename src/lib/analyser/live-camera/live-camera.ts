// The live camera of the analyser page: the picture with the lines the visitor chose, the tilt of the camera, the subject, and the way to a frame the visitor picked.
// The rule of the app holds here too: everything is off until the visitor turns it on, no frame is picked for them, and only their press takes the photo.
// The picture never leaves the device. The photo goes to `onPhoto` as a file, and the page adds it to its list like any other. Until the visitor saves it, it exists only in the page, and `original` says so.
import './live-camera.css';
import { MODEL, together, type Box, type Subject } from '../core.ts';
import { guides, METHODS, placesOf, type Crop, type Line, type Method, type Target } from '../crops.ts';
import { canvas } from '../cut.ts';
import { chooserText } from '../strings.ts';
import type { Lang } from '../../../i18n';
import { boxAfter, levelsOf, moveOf, STILL, then, WIDE, type Move, type Small } from './live-motion.ts';
import { carried, drawn, follower, frameNow, goalOf, holder, leanOf, leanTeller, placed, restAfter, steadyUp, upOf, wayTo, type Followed, type Goal, type Up, type Way } from './live-geometry.ts';
import { cameraText, type LevelState, type Refusal } from './live-strings.ts';
import type { LiveAnswer, LiveAsk } from './live-worker.ts';

export interface CameraOptions { lang: Lang; /** The addresses of the runtime and of the subject model, the ones the page itself uses, so each file is loaded once. */ wasm: string; model: string; bytes: [runtime: number, model: number]; onPhoto: (photo: File) => void; /** Gives a file to the browser's downloads. */ give: (photo: File) => void; onOpen?: () => void; /** Where the words and the live picture go. Without it they follow the button. */ room?: HTMLElement }
/** What stands under a photo from the camera: whether it is saved, and the button that saves it as it was taken. */
export interface Original { words: string; label: string; save: () => void }
type XY = [x: number, y: number];
type Kid = Node | string | null | false | undefined;
/** The methods whose lines depend on nothing but the frame, as on the page. */
const GRIDS: Method[] = METHODS.filter((m) => m !== 'even' && m !== 'fill' && m !== 'spiral');
/** The motion sensor as it is on an iPhone: it asks for permission, and only inside a press. */
type Sensor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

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
	const T = cameraText(o.lang), C = chooserText(o.lang), id = `an-cam${++count}`, calm = matchMedia('(prefers-reduced-motion: reduce)');
	// ---------- state ----------
	let stream: MediaStream | null = null, ticket = 0, asked = false, taking = false;       // `ticket` numbers the presses, so an answer that comes after the camera was closed is dropped
	let grid: Method | null = null, level: 'off' | 'on' | LevelState = 'off', lean: number | null = null, steady = steadyUp(), sensed: Up | null = null, wait = 0, teller = leanTeller(), saidWords = '';
	const photos = new Map<File, boolean>();       // the photos taken here, and whether each one was given to the downloads
	let coming: File[] = [];       // the ones the page has not opened yet, the oldest first
	let finder: Worker | null = null, following = false, job = 0, rest = 0, sentAt = 0, loadedOnce = false, trouble = false, readings = 0;
	let track = follower(), seen: Followed[] = [], names = new Map<number, number>(), counted: Set<number> | null = null, chosen = false, away = '', out = false;       // `away`: why the picked frame was put away, in words. `out`: the finder has a picture and has not answered yet. `counted`: the things that count; null follows the analyser's first reading, as the page does. `chosen`: the visitor chose them; otherwise they are only held for as long as a frame is
	let goal: Goal | null = null, picked: string | null = null, held: Box | null = null, glided: Box | null = null, way: Way | null = null, drag: { from: XY; move: XY | null } | null = null;
	const eased = new Map<number, Box>(), words = holder<string>(1500);
	let dirty = true, frame = 0, painted = 0, spoken = '', spokenAt = 0;

	// ---------- the page ----------
	const chip = (k: string, label: string, pressed: boolean, act: () => void, disabled = false) => el('button', { type: 'button', class: 'an-chip', 'data-k': k, 'aria-pressed': String(pressed), disabled, onclick: act }, label);
	const group = (label: string, ...kids: Kid[]) => { const g = `${id}-g${++count}`; return el('div', { class: 'an-group', role: 'group', 'aria-labelledby': g }, el('span', { class: 'label', id: g }, label), el('div', { class: 'an-chips' }, ...kids)); };
	const small = (s: string) => el('p', { class: 'an-small' }, s);
	/** Fills a part of the page and gives the keyboard focus back to the button that had it, or to “Find the subject” when the part is empty now. Does nothing when the same is there already: a reading comes several times a second. */
	const last = new WeakMap<HTMLElement, string>();
	function fill(box: HTMLElement, key: string, make: () => Kid[]) {
		if (last.get(box) === key) return; last.set(box, key);
		const k = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : undefined;
		box.replaceChildren(...make().filter((x): x is Node | string => !!x));
		if (k) (box.querySelector<HTMLElement>(`[data-k="${CSS.escape(k)}"]:not(:disabled)`) ?? box.querySelector<HTMLElement>('button:not(:disabled)') ?? pFollow.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
	}
	function slider(k: string, label: string, [min, max, step]: [number, number, number], moved: (v: number) => void) {
		const input = el('input', { type: 'range', id: `${id}-${k}`, min, max, step }), says = el('span', { class: 'an-words', 'aria-hidden': 'true' }), box = el('div', { class: 'an-slide' }, el('label', { for: input.id }, label), says, input);
		input.addEventListener('input', () => moved(Number(input.value)));
		return { box, input, set(v: number, s: string) { if (document.activeElement !== input || Math.abs(Number(input.value) - v) > step) input.value = String(v); says.textContent = s; input.setAttribute('aria-valuetext', s); } };
	}
	const button = el('button', { type: 'button', class: 'an-main an-second', 'aria-expanded': 'false', 'aria-controls': id, onclick: () => (stream ? close() : start()) }, T.open);
	const status = el('p', { class: 'an-cam-status', role: 'status' });
	const video = el('video', { playsinline: true, autoplay: true, 'aria-label': T.picture }); video.muted = true;
	const gGrid = svg('g'), gLive = svg('g'), gLevel = svg('g'), sheet = svg('svg', { preserveAspectRatio: 'none', 'aria-hidden': 'true' }, gGrid, gLive, gLevel) as SVGSVGElement;
	const picture = el('div', { class: 'an-cam-picture' }, video, sheet), line = el('p', { class: 'an-cam-way' }), leanLine = el('p', { class: 'an-cam-lean' });
	const shutter = el('button', { type: 'button', class: 'an-main an-cam-take', disabled: true, onclick: () => shoot() }, T.take), loud = el('p', { class: 'sr-only', role: 'status' });
	const pGrid = el('div'), pLevel = el('div'), pFollow = el('div'), pWhich = el('div'), pFrame = el('div'), pHand = el('div', { class: 'an-cam-hand', hidden: true }), pZoom = el('div', { hidden: true });
	const under = el('div', { class: 'an-cam-under' }, el('div', { class: 'an-cam-words' }, line, leanLine), shutter), stage = el('div', { class: 'an-cam-stage' }, picture, under), tools = el('div', { class: 'an-cam-tools' }, small(T.stays), pZoom, el('details', { class: 'an-cam-more' }, el('summary', {}, T.more), pGrid, pLevel, pFollow, pWhich, pFrame, pHand));
	const panel = el('div', { id, class: 'an-cam', role: 'region', 'aria-label': T.region, hidden: true }, stage, loud, tools);
	host.append(button); (o.room ?? host).append(status, panel);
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
	const hand = [slider('x', T.handX, [0, 100, 1], (v) => byHand((b) => placed(v / 100, (b[1] + b[3]) / 2, b[2] - b[0]))), slider('y', T.handY, [0, 100, 1], (v) => byHand((b) => placed((b[0] + b[2]) / 2, v / 100, b[2] - b[0]))), slider('s', T.handSize, [20, 100, 1], (v) => byHand((b) => placed((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, v / 100)))];
	pHand.append(small(T.handHint), ...hand.map((h) => h.box));
	const zoom = slider('zoom', T.zoom, [1, 2, 0.1], (v) => { stream?.getVideoTracks()[0]?.applyConstraints({ advanced: [{ zoom: v } as MediaTrackConstraintSet] }).then(() => zoom.set(v, T.zoomNow(v / zoomFrom)), () => {}); }); let zoomFrom = 1; pZoom.append(zoom.box, small(T.zoomHint));

	const W = () => video.videoWidth || 4, H = () => video.videoHeight || 3;
	const visible = () => seen.filter((t) => t.missed < 2), counts = (t: Followed) => (counted ? counted.has(t.id) : t.main);
	/** The things that count, taken together. Null when one of the things the visitor counts is out of sight. */
	function subject(): Subject | null { const on = visible().filter(counts); return counted && on.length < counted.size ? null : together(on); }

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
		seat(); if (inside) button.focus({ preventScroll: true }); setLevel('off'); unfollow(); taking = false; shutter.disabled = true; panel.hidden = true; button.textContent = T.open; button.setAttribute('aria-expanded', 'false'); note(''); if (inside) button.scrollIntoView({ block: 'nearest' });       // the panel is gone, so the page is shorter now
	}
	/** Nobody sees the picture while another tab or app is in front, so the camera goes off. A photo that is just being taken is finished first. */
	function outOfSight() { if (document.hidden && stream && !taking) { close(); note(T.hidden); } }
	document.addEventListener('visibilitychange', outOfSight);
	video.addEventListener('resize', () => {
		const r = W() / H(), turned = Math.abs(r - shape) > 0.01; shape = r; picture.style.setProperty('--r', String(r)); if (!turned) { paint(); return; }       // the same picture in another size: every place in it is still right
		// the device was turned: places in the old picture mean nothing in the new one, and an answer about the old one that is still on its way is dropped
		const had = !!goal; job++; readings = 0; before = null; since = STILL; track.clear(); seen = []; names.clear(); eased.clear(); counted = null; chosen = false; dropFrame(); if (had) away = T.turned;
		paint(); recover(); if (!out) look();
	});
	video.addEventListener('playing', () => { picture.style.setProperty('--r', String(W() / H())); shutter.disabled = false; paint(); if (fresh) { fresh = false; show(calm.matches ? 'auto' : 'smooth'); } });       // on a phone the button would stand just below the screen
	async function shoot() {
		if (!stream || taking || !video.videoWidth) return; taking = true;
		const c = canvas(video.videoWidth, video.videoHeight), me = ticket; let blob: Blob | null = null;
		try { c.getContext('2d')!.drawImage(video, 0, 0); blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.95)); } catch { /* said below */ }
		c.width = 0; if (me !== ticket) return; taking = false;
		if (!blob) { note(T.notTaken); outOfSight(); return; }
		const d = new Date(), two = (n: number) => String(n).padStart(2, '0');
		close(); note(T.taken);
		const f = new File([blob], `camera-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.jpg`, { type: blob.type, lastModified: d.getTime() }); photos.set(f, false); coming.push(f); o.onPhoto(f);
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
	function unfollow() { finder?.terminate(); finder = null; following = false; out = false; clearTimeout(rest); job++; seen = []; names.clear(); track.clear(); eased.clear(); counted = null; chosen = false; readings = 0; dropFrame(); }
	function toggleFollow() { if (following) { unfollow(); trouble = false; } else { following = true; trouble = false; beginFinder(); look(); } dirty = true; paint(); }
	const lost = () => { unfollow(); trouble = true; paint(); };
	const progress = el('span');
	function beginFinder() {
		const w = finder = new Worker(new URL('./live-worker.ts', import.meta.url), { type: 'module' }); w.onerror = () => { if (w === finder) lost(); };
		w.onmessage = ({ data }: MessageEvent<LiveAnswer>) => {
			if (w !== finder) return;
			if ('done' in data) { if (!loadedOnce) progress.textContent = data.done < 100 ? T.loading(data.done) : T.looking; return; }
			out = false; if (data.id !== job) { look(); return; }       // about the picture before the device was turned
			if ('failed' in data) { console.warn(data.failed); lost(); return; }
			loadedOnce = true; readings++; follow(); seen = track.read(carried(data.things, since)); const s = subject(); if (goal && held && s) held = frameNow(goal, s.box, held);       // the answer is about a picture taken a moment ago, and the camera has moved since
			// what the picture has not shown for a while is forgotten, and a frame that hung on it is put away; the page says so
			if (counted?.size && ![...counted].every((k) => track.knows(k))) { const had = !!goal; counted = null; chosen = false; dropFrame(); if (had) away = T.away; }
			for (const k of [...names.keys()]) if (!seen.some((t) => t.id === k) && !counted?.has(k)) names.delete(k);
			// the first letters go to the strongest finds, from left to right, as on the page
			for (const t of [...seen].sort((a, b) => Number(b.main) - Number(a.main) || a.centre[0] - b.centre[0])) if (!names.has(t.id)) { let n = 0; while ([...names.values()].includes(n)) n++; names.set(t.id, n); }
			dirty = true; paint(); rest = window.setTimeout(look, restAfter(performance.now() - sentAt));
		};
	}
	const eye = canvas(MODEL, MODEL); let pen: CanvasRenderingContext2D | null = null;
	/** Sends one small picture. The next one goes out only after the answer and a rest, and none while the page is hidden. */
	function look() {
		clearTimeout(rest); if (!finder || !following) return; if (document.hidden || !video.videoWidth) { rest = window.setTimeout(look, 400); return; }
		pen ??= eye.getContext('2d', { willReadFrequently: true }); if (!pen) { lost(); return; } pen.imageSmoothingQuality = 'high'; pen.drawImage(video, 0, 0, MODEL, MODEL);
		const px = pen.getImageData(0, 0, MODEL, MODEL).data; sentAt = performance.now(); before = shot(); since = STILL; out = true;
		finder.postMessage({ id: ++job, px, wasm: o.wasm, model: o.model, bytes: o.bytes } satisfies LiveAsk, [px.buffer as ArrayBuffer]);
	}
	// between two readings the boxes travel with the scene: ten times a second the page compares two very small copies of the picture
	const mini = canvas(WIDE, WIDE); let thin: CanvasRenderingContext2D | null = null, before: Small[] | null = null, since: Move = STILL, compared = 0;
	function shot(): Small[] | null {
		const k = WIDE / Math.max(W(), H()), w = Math.round(W() * k), h = Math.round(H() * k); if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
		thin ??= mini.getContext('2d', { willReadFrequently: true }); if (!thin) return null; thin.imageSmoothingQuality = 'medium'; thin.drawImage(video, 0, 0, w, h); return levelsOf(thin.getImageData(0, 0, w, h).data, w, h);
	}
	function follow() { const now = shot(), m = now && before ? moveOf(before, now) : null; before = now; if (m) { since = then(since, m); seen = track.move(m); if (held) held = boxAfter(held, m); dirty = true; } }
	/** The letter of a thing, the same way as on the page. */
	function letter(t: Followed) { const n = names.get(t.id) ?? 0, L = C.letters.length; return C.letters[n % L] + (n < L ? '' : Math.floor(n / L) + 1); }
	function toggleThing(id: number) {
		const now = nowFrame(); counted ??= new Set(visible().filter((t) => t.main).map((t) => t.id)); chosen = true; if (!counted.delete(id)) counted.add(id);
		// a drawn frame stays where it is and holds on to the new subject; a frame made from lines was made for the old one
		const s = subject(); if (goal && now && s && picked === 'hand') goal = goalOf(now, s.box); else dropFrame();
		dirty = true; paint();
	}

	// ---------- the frame ----------
	function dropFrame() { if (!chosen) counted = null; away = ''; goal = null; picked = null; way = null; held = glided = null; drag = null; words.clear(); }
	/** Where the picked frame is now, or null while the subject it hangs on is out of sight. */
	const nowFrame = () => (goal && subject() ? held : null);
	function setFrame(name: string, b: Box) { const s = subject(); if (!s) return; counted ??= new Set(visible().filter((t) => t.main).map((t) => t.id)); away = ''; goal = goalOf(b, s.box); way = null; words.clear(); picked = name; held = b; if (!glided || drag) glided = b; dirty = true; }
	/** The frames that put the subject on the chosen lines, the same ones as on the page, in the shape of the picture. */
	function places(): Crop[] {
		const s = subject(); if (!s || !grid) return []; const [x, y] = s.centre, t: Target = { x, y, line: false, each: false, parts: [{ tag: 'A', x, y, box: s.box }], out: [] }, p = placesOf(grid, W(), H(), 0, t);
		return typeof p === 'string' ? [] : p;
	}
	function byHand(f: (b: Box) => Box) { const b = nowFrame(); if (b) { setFrame('hand', f(b)); paintFrame(); } }
	const at = (e: PointerEvent): XY => { const b = sheet.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))]; };
	sheet.addEventListener('pointerdown', (e) => {
		if (e.button) return; const p = at(e);
		if (picked === 'hand') { const b = nowFrame(); if (!b) return; drag = { from: p, move: same(p, b) ? [(b[0] + b[2]) / 2 - p[0], (b[1] + b[3]) / 2 - p[1]] : null }; sheet.setPointerCapture(e.pointerId); e.preventDefault(); }
	});
	sheet.addEventListener('pointermove', (e) => { if (!drag) return; const p = at(e), d = drag; if (Math.hypot(p[0] - d.from[0], p[1] - d.from[1]) < 0.015) return; byHand((b) => (d.move ? placed(p[0] + d.move[0], p[1] + d.move[1], b[2] - b[0]) : drawn(d.from, p))); });
	for (const type of ['pointerup', 'pointercancel']) sheet.addEventListener(type, () => { drag = null; });
	sheet.addEventListener('click', (e) => { if (picked === 'hand') return; const p = at(e as PointerEvent), t = visible().filter((x) => same(p, x.box)).sort((a, b) => a.share - b.share)[0]; if (t && visible().length > 1) toggleThing(t.id); });

	// ---------- drawing ----------
	function tick(t: number) {
		frame = requestAnimationFrame(tick); if (t - painted < 45) return; const ms = Math.min(200, t - painted); painted = t;
		// between two readings the boxes glide to their new place; with less motion asked for they step there
		const k = calm.matches ? 1 : 1 - Math.exp(-ms / 60);
		for (const x of visible()) { const b = eased.get(x.id); if (!b) { eased.set(x.id, x.box); dirty = true; } else if (b.some((v, i) => Math.abs(v - x.box[i]) > 5e-4)) { eased.set(x.id, b.map((v, i) => v + k * (x.box[i] - v)) as Box); dirty = true; } }
		if (held && glided && glided.some((v, i) => Math.abs(v - held![i]) > 5e-4)) { glided = glided.map((v, i) => v + k * (held![i] - v)) as Box; dirty = true; }
		for (const key of eased.keys()) if (!seen.some((x) => x.id === key)) eased.delete(key);
		if (following && readings && t - compared > 100 && !document.hidden) { compared = t; follow(); }
		// a browser sends a reading only when the device moves, so the line settles here and not in the sensor's own time
		if (sensed) { const v = leanOf(steady(sensed, ms)), now = v === null ? 'flat' : 'on'; if (v !== lean) { lean = v; dirty = true; } if (now !== level) { level = now; paintLevel(); } }
		say(t); if (dirty) { dirty = false; draw(); }
	}
	const px = () => W() / (sheet.clientWidth || 640);       // one screen pixel in pixels of the picture
	function paintGrid() {
		const w = W(), h = H(); sheet.setAttribute('viewBox', `0 0 ${w} ${h}`);
		const lines: Line[] = !grid ? [] : (grid === 'dynamic' ? [0.3, 0.7] : [0.3]).flatMap((x) => guides({ method: grid!, spot: 'middle', rect: [0, 0, 1, 1], kept: 1, x, y: 0.3, pin: [0.5, 0.5], cross: true }, w / h).lines);
		gGrid.replaceChildren(...(lines.length ? haloed(lines.map((l) => `M${l[0] * w} ${l[1] * h}L${l[2] * w} ${l[3] * h}`).join(''), 'an-rule') : []));
	}
	function draw() {
		const w = W(), h = H(), u = px(), kids: Node[] = [], full = (b: Box): Box => [b[0] * w, b[1] * h, b[2] * w, b[3] * h], list = visible();
		if (nowFrame() && glided) { const f = full(glided); kids.push(svg('path', { d: `M0 0H${w}V${h}H0Z${boxPath(f)}`, class: 'an-dim', 'fill-rule': 'evenodd' }), ...haloed(boxPath(f), 'an-crop')); }
		for (const t of list) {
			const b = full(eased.get(t.id) ?? t.box), yes = counts(t); kids.push(...haloed(boxPath(b), yes ? 'an-subject' : 'an-left-out'));
			if (list.length > 1) { const s = 20 * u, y = Math.max(0, b[1] - s); kids.push(svg('rect', { x: b[0], y, width: s, height: s, class: `an-tag${yes ? ' on' : ''}` }), svg('text', { x: b[0] + s / 2, y: y + s * 0.76, 'font-size': s * 0.74, 'text-anchor': 'middle', class: `an-num${yes ? ' on' : ''}` }, letter(t))); }
		}
		gLive.replaceChildren(...kids);
		if (level !== 'on' || lean === null) { gLevel.replaceChildren(); return; }
		// the line lies where the horizon lies: when the camera leans counter-clockwise, level runs clockwise across the picture
		const r = Math.min(w, h) * 0.3, a = lean * Math.PI / 180, dx = r * Math.cos(a), dy = r * Math.sin(a), m = 26 * u, cx = w / 2, cy = h / 2, s = 15 * u, says = T.degrees(lean), wide = says.length * s * 0.6 + 10 * u, ty = cy + Math.abs(dy) + 14 * u;
		gLevel.replaceChildren(...haloed(`M${cx - r - m - 6 * u} ${cy}h${m}M${cx + r + 6 * u} ${cy}h${m}`, 'an-mark'), ...haloed(`M${cx - dx} ${cy - dy}L${cx + dx} ${cy + dy}`, 'an-guide an-cam-level'),
			svg('rect', { x: cx - wide / 2, y: ty, width: wide, height: s * 1.35, class: 'an-tag' }), svg('text', { x: cx, y: ty + s, 'font-size': s, 'text-anchor': 'middle', class: 'an-num' }, says));
	}
	/** Writes one of the lines under the picture. The first words there need room and the last ones give it back; the page then scrolls by the same amount, so the button that was just pressed stays under the finger. */
	function put(p: HTMLElement, s: string) {
		if (p.textContent === s) return; const at = () => pFrame.getBoundingClientRect().top, was = !p.textContent !== !s && panel.getBoundingClientRect().top < 0 ? at() : null;
		p.textContent = s; if (was !== null) scrollBy({ top: at() - was, behavior: 'instant' });
	}
	/** The words under the picture, and the same words for a screen reader, not more often than every four seconds. */
	function say(t: number) {
		let s = '';
		if (goal) { const b = nowFrame(); if (b) { way = wayTo(b, way); s = words.put(way.id === 'aim' ? `aim${way.across}${way.down}` : way.id, tell(way), t); } else s = words.put('lost', T.lost, t); } else s = away;
		put(line, s);
		const l = level === 'on' && lean !== null ? T.lean(lean) : ''; put(leanLine, l);
		const tilt = l && lean !== null && teller.due(lean, t), out = [s, l].filter(Boolean).join(' ');
		if (t - spokenAt > 4000 && out !== spoken && (tilt || s !== saidWords || !l)) { spoken = out; saidWords = s; spokenAt = t; loud.textContent = out; if (l) teller.told(lean!); }
	}
	const tell = (v: Way) => (v.id === 'aim' ? T.way.aim(v) : v.id === 'same' ? T.way.same : T.way[v.id](v.size, !pZoom.hidden));
	function paintLevel() {
		const hint = level === 'off' ? '' : level === 'on' ? T.levelHint : T.levelState[level];
		fill(pLevel, level, () => [group(T.levelTitle, chip('level', T.level, level === 'on' || level === 'flat' || level === 'asking', toggleLevel)), hint && el('p', { class: 'an-small', role: level === 'on' ? null : 'status' }, hint)]);
	}
	function paintFrame() {
		const s = subject(), list = places(), have = !!s || !!goal;
		fill(pFrame, `${have}|${picked}|${grid}|${following}|${list.map((c) => c.spot)}`, () => [
			group(T.frame, chip('f-none', T.noFrame, !picked, () => { dropFrame(); dirty = true; paint(); }), chip('f-hand', T.byHand, picked === 'hand', () => { setFrame('hand', nowFrame() ?? placed(0.5, 0.5, 0.7)); paint(); }, !have)),
			have && grid && list.length ? group(T.frameGrid(C.methods[grid].name), ...list.map((c) => chip(`f-${grid}-${c.spot}`, C.spots[c.spot as keyof typeof C.spots], picked === `${grid}|${c.spot}`, () => { const now = places().find((p) => p.spot === c.spot); if (picked === `${grid}|${c.spot}`) dropFrame(); else if (now) setFrame(`${grid}|${c.spot}`, now.rect); dirty = true; paint(); }))) : null,
			small(!have ? T.frameNeeds : T.frameHint), have && (!grid ? small(T.frameNoGrid) : !list.length ? small(T.noPlaces) : null)]);
		const stood = picked !== 'hand' && pHand.contains(document.activeElement); pHand.hidden = picked !== 'hand'; if (stood) pFrame.querySelector('button')?.focus({ preventScroll: true });       // the sliders go away with the frame
		picture.classList.toggle('an-cam-draw', picked === 'hand');
		const b = picked === 'hand' ? nowFrame() : null; if (b) { const v = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0]]; hand.forEach((h, i) => h.set(Math.round(v[i] * 100), `${Math.round(v[i] * 100)}%`)); }
	}
	function paint() {
		if (!stream) return; const list = visible(), said = trouble ? T.notFollowed : !following ? '' : !readings ? null : list.length ? T.found(list.filter(counts).length) : T.nothing;
		paintGrid(); paintLevel(); dirty = true;
		fill(pGrid, String(grid), () => [group(T.grid, chip('g-none', T.noGrid, !grid, () => { grid = null; paint(); }), ...GRIDS.map((m) => chip(`g-${m}`, C.methods[m].name, grid === m, () => { grid = grid === m ? null : m; paint(); })))]);
		fill(pFollow, `${following}|${said}`, () => { if (said === null && !progress.textContent) progress.textContent = loadedOnce ? T.looking : T.loading(0); return [group(T.followTitle, chip('follow', T.follow, following, toggleFollow)), small(T.followHint((o.bytes[0] + o.bytes[1]) / 1e6)), said === null ? el('p', { class: 'an-small' }, progress) : said ? el('p', { class: 'an-small', role: 'status' }, said) : null]; });
		fill(pWhich, list.length < 2 ? '' : list.map((t) => `${letter(t)}${counts(t)}${T.where(...t.centre)}`).join(), () => (list.length < 2 ? [] : [group(T.which, ...list.map((t) => chip(`t-${t.id}`, `${C.subjectNo(letter(t))}, ${T.where(...t.centre)}`, counts(t), () => toggleThing(t.id)))), small(T.whichHint)]));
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
