// Looks for the photo tiles, and the spots on every photo (`marksFor`) at which the photo study stops. Visitors never see the spots themselves:
// the viewer's Specimen button, which drew them over the open photo, was removed on 28 Dec 2026.
import { mountStudio, DEFAULT_LOOK, type Look } from './ascii-studio';
import { VIEW_MODES, VIEW_DEFAULT, type ViewId } from '../data/view-modes';
import { SPECIMEN_MARKS } from '../data/specimen-marks';
import AUTO_MARKS from '../data/specimen-marks-auto.json';

// Specimen marks: the ones placed by hand (data/specimen-marks.ts), else the prepared set for every photo
// (data/specimen-marks-auto.json, `npm run marks`). In the local preview, marks placed in the browser (localStorage 'photo-marks') come first,
// so they can be tried before they are pasted into src/data/specimen-marks.ts.
const photoKey = (src: string) => (/\/photos\/(.+)-(?:tile|full)\.webp(?:$|\?)/.exec(src)?.[1] ?? '');
let localMarks: Record<string, string> = {};
if (import.meta.env.DEV) try { localMarks = JSON.parse(localStorage.getItem('photo-marks') || '{}'); } catch {}
export const marksFor = (src: string) => { const k = photoKey(src); return localMarks[k] ?? SPECIMEN_MARKS[k] ?? (AUTO_MARKS as Record<string, string>)[k] ?? ''; };
function saveMarks(src: string, v: string) {
	const k = photoKey(src);
	if (v) localMarks[k] = v; else delete localMarks[k];
	try { localStorage.setItem('photo-marks', JSON.stringify(localMarks)); } catch {}
}

// The looks of data/view-modes.ts on the photo tiles. A tile gets its canvas only while it is on screen,
// and tiles are drawn still (no flicker), so a long album costs little.
// With `pick`, every tile gets the effect that function names and the View picker is ignored (the home page trial);
// call the returned refresh() after the choices change.
export function attachTileFx(selector = 'button.tile .frame', pick?: (frame: HTMLElement) => ViewId, tweak?: (id: ViewId, frame: HTMLElement) => Partial<Look>) {
	const frames = [...document.querySelectorAll<HTMLElement>(selector)];
	if (!frames.length) return { refresh() {} };
	// Album tiles are plain. The mode changes solely through the
	// local preview's "Place specimen marks" switch below, which shows the marks on the tiles so they can be set by hand.
	let mode: ViewId = VIEW_DEFAULT;
	const live = new Map<HTMLElement, { canvas: HTMLCanvasElement; studio: ReturnType<typeof mountStudio> }>();
	const seen = new Set<HTMLElement>();

	function lookFor(frame: HTMLElement): Look | null {
		const id = pick ? pick(frame) : mode;
		const preset = VIEW_MODES.find((m) => m.id === id)?.look;
		const src = frame.querySelector('img')?.getAttribute('src');
		if (!preset || !src) return null;
		const cell = Math.max(2, (preset.cell ?? DEFAULT_LOOK.cell) * 0.75);
		return { ...DEFAULT_LOOK, ...preset, source: 'photo', photo: src, motion: 'still', cell, fluted: preset.fluted ? 12 : 0, points: preset.specimen && !pick ? marksFor(src) : '', ink: undefined, paper: undefined, ...(tweak ? tweak(id, frame) : {}) };
	}
	function drop(frame: HTMLElement) {
		const it = live.get(frame);
		if (!it) return;
		it.studio.destroy();
		it.canvas.remove();
		live.delete(frame);
	}
	function update(frame: HTMLElement) {
		const look = seen.has(frame) ? lookFor(frame) : null;
		if (!look) { drop(frame); return; }
		const it = live.get(frame);
		if (it) { it.studio.set(look); return; }
		const canvas = document.createElement('canvas');
		canvas.className = 'fx';
		canvas.setAttribute('aria-hidden', 'true');
		frame.appendChild(canvas);
		live.set(frame, { canvas, studio: mountStudio(canvas, look) });
	}
	const io = new IntersectionObserver((entries) => {
		for (const e of entries) {
			const f = e.target as HTMLElement;
			if (e.isIntersecting) seen.add(f); else seen.delete(f);
			update(f);
		}
	}, { rootMargin: '200px' });
	frames.forEach((f) => io.observe(f));
	if (import.meta.env.DEV && !pick) placingTools(frames, () => mode, (m) => { mode = m; frames.forEach(update); }, () => frames.forEach(update));
	return { refresh: () => frames.forEach(update) };
}

// Local preview only: a "Place specimen marks" switch at the bottom of an album page shows the marks on every photo
// and gives each one "Place marks" and "Clear",
// and a "Copy specimen marks" button gathers everything placed so far for src/data/specimen-marks.ts.
function placingTools(frames: HTMLElement[], mode: () => ViewId, setMode: (m: ViewId) => void, refresh: () => void) {
	const shows: (() => void)[] = [];
	const mk = (text: string, top: number) => {
		const b = document.createElement('span');
		b.className = 'fx-tool'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.textContent = text; b.style.top = top + 'px';
		return b;
	};
	for (const frame of frames) {
		const src = frame.querySelector('img')?.getAttribute('src');
		if (!src) continue;
		const place = mk('Place marks', 6), clear = mk('Clear', 30);
		let placing = false;
		const show = () => {
			const on = mode() === 'specimen';
			if (!on) placing = false;
			place.hidden = !on; clear.hidden = !on || !localMarks[photoKey(src)];
			place.textContent = placing ? 'Done' : 'Place marks';
			frame.classList.toggle('fx-placing', placing);
		};
		shows.push(show);
		// the photo is a button that opens the viewer: while placing, a click sets a mark and goes no further
		frame.addEventListener('click', (e) => {
			const t = e.target as Element;
			if (mode() !== 'specimen') return;
			if (t === place) { e.stopPropagation(); placing = !placing; show(); return; }
			if (t === clear) { e.stopPropagation(); saveMarks(src, ''); refresh(); show(); return; }
			if (!placing) return;
			e.stopPropagation();
			const b = frame.getBoundingClientRect(), pts = (localMarks[photoKey(src)] || '').split(';').filter(Boolean);
			if (pts.length >= 6 || !b.width || !b.height) return;
			pts.push(`${((e.clientX - b.left) / b.width).toFixed(3)},${((e.clientY - b.top) / b.height).toFixed(3)}`);
			saveMarks(src, pts.join(';')); refresh(); show();
		});
		frame.append(place, clear);
		show();
	}
	const copy = document.createElement('button');
	copy.type = 'button'; copy.className = 'fx-copy'; copy.textContent = 'Copy specimen marks';
	copy.addEventListener('click', () => {
		const n = Object.keys(localMarks).length;
		navigator.clipboard?.writeText(JSON.stringify(localMarks, null, '\t')).then(() => { copy.textContent = `Copied ${n} photo${n === 1 ? '' : 's'}`; });
	});
	const toggle = document.createElement('button');
	toggle.type = 'button'; toggle.className = 'fx-copy fx-toggle';
	const all = () => { const on = mode() === 'specimen'; shows.forEach((f) => f()); copy.hidden = !on; toggle.textContent = on ? 'Done placing marks' : 'Place specimen marks'; };
	toggle.addEventListener('click', () => { setMode(mode() === 'specimen' ? VIEW_DEFAULT : 'specimen'); all(); });
	document.body.append(toggle, copy);
	all();
}
