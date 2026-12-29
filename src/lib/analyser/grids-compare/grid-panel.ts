// The list of grids under the photo: a button for each, its description while it is on, and buttons for the ways round it can lie.
import { tipBox } from '../tip.ts';
import type { Lang } from '../../../i18n';
import { choicesFor, OVERLAYS, overlayPath, turnsOf, type Choice, type Overlay, type Turn } from './grids.ts';
import { gridFound, gridText, moreText, turnText } from './strings.ts';
import { el, refill } from './dom.ts';

/** What a second list on the same page has for itself. `own` goes before its ids and keys, `flat` puts all the names in one open list, and `words` replaces the words that speak of a photo. */
export interface PanelOptions { own?: string; flat?: boolean; words?: Partial<Pick<ReturnType<typeof moreText>, 'title' | 'titleCrop' | 'inCrop' | 'hint' | 'why'>> }
/** Lines that are on, and the way round of each. */
export interface Laid { on: Overlay[]; turns: [Overlay, Turn][] }

/** The seven that always stand on the page. The others wait in a closed part, so the list stays short. */
const ALWAYS: Overlay[] = ['centre', 'diagonal', 'dynamic', 'golden', 'quarters', 'rabatment', 'thirds'], EXTRA = OVERLAYS.filter((o) => !ALWAYS.includes(o));
export interface GridPanel {
	/** Tells the panel the size of the frame on screen, where its upper left corner is, and whether it is only a crop. Draws the buttons again only when the shape has changed. */
	frame(w: number, h: number, x0?: number, y0?: number, crop?: boolean): void;
	/** The lines that are on, each set once. */
	paths(): string[];
	/** The names of the lines that are on. */
	names(): string[];
	/** The lines that can be seen now and the way round each one lies, to lay the same lines somewhere else. */
	laid(): Laid;
	/** Lays the lines of another list, and takes off the ones that lay here. `changed` is not called. */
	lay(l: Laid): void;
}
/** Builds the list inside `host`. `changed` is called when the photo has to be drawn again. */
export function gridPanel(host: Element, lang: Lang, changed: () => void, { own = '', flat = false, words = {} }: PanelOptions = {}): GridPanel {
	const M = { ...moreText(lang), ...words }, always = flat ? OVERLAYS : ALWAYS, extras = flat ? [] : EXTRA, on = new Set<Overlay>(), turns = new Map<Overlay, Turn>(); let w = 3, h = 2, x = 0, y = 0, crop = false, a = w / h, all: Choice[] = choicesFor(a);
	const id = `an-${own}grids-label`, label = el('span', { class: 'label', id }), buttons = el('div', { class: 'an-chips' }), more = el('div', { class: 'an-chips an-do' }), notes = el('div', { class: 'an-grid-notes' }), name = (o: Overlay) => gridText(lang, o).name;
	const part = el<HTMLDetailsElement>('details', { class: 'an-more-grids' }, el('summary', {}, M.more), tipBox(M.hint, lang).box, more);
	host.replaceChildren(el('div', { class: 'an-group', role: 'group', 'aria-labelledby': id }, label, buttons), flat ? tipBox(M.hint, lang).box : part, notes);
	// a closed part leaves nothing lying over the photo, as the part with the tones does
	let opened = -1e3, quiet = false; part.addEventListener('click', (e) => { if ((e as MouseEvent).detail && performance.now() - opened < 400 && !(e.target as Element).closest('summary')) { e.preventDefault(); e.stopPropagation(); } }, true);       // the second click of a double click on the title does not switch on what has moved under the mouse
	part.addEventListener('toggle', () => {
		if (quiet) { quiet = false; return; }
		if (!part.open) { if (EXTRA.filter((o) => on.delete(o)).length) { paint(); changed(); } return; }
		// beside the photo this list stands in a box that scrolls by itself, so an opened part would stay below its edge
		const pane = part.closest('.an-more, .an-cam-tools'); if (!pane) return; opened = performance.now(); const a = pane.getBoundingClientRect(), b = part.getBoundingClientRect(); pane.scrollTop += Math.max(0, Math.min(b.bottom - a.bottom + 40, b.top - a.top));
	});
	const one = (o: Overlay) => all.find((c) => c.ids.includes(o))!, live = () => OVERLAYS.filter((o) => on.has(o) && !one(o).why), turnOf = (o: Overlay) => { const ways = turnsOf(o, a), t = turns.get(o); return t && ways.includes(t) ? t : ways[0]; };
	/** The other grids that have the same lines in this shape. */
	const twins = (o: Overlay) => { const c = one(o); return c.ids.length > 1 && c.ids.every((i) => turnsOf(i, a).length === 1) ? c.ids.filter((i) => i !== o) : []; };
	/** The ones to name beside a grid. The seven on the page do not speak of a grid from the closed part. */
	const named = (o: Overlay) => twins(o).filter((t) => flat || EXTRA.includes(o) || ALWAYS.includes(t)).map(name);
	function paint() {
		// in the closed part a grid says on its button that it has the lines of another one; the seven on the page keep their plain names
		const button = (o: Overlay) => { const { why } = one(o), extra = extras.includes(o), same = flat || extra ? named(o) : [], note = why ? M.why(why, crop) : same.length && M.twin(same); return el('button', { type: 'button', class: 'an-chip', 'data-k': `${own}${extra ? 'g' : 'o'}-${o}`, 'aria-pressed': String(!why && on.has(o)), disabled: !!why, onclick: () => { if (!on.delete(o)) on.add(o); paint(); changed(); } }, note ? `${name(o)}, ${note}` : name(o)); }, lit = live();
		label.textContent = crop ? M.titleCrop : M.title;
		refill(more, ...extras.map(button));
		refill(buttons, ...always.map(button),
			lit.length > 1 && el('button', { type: 'button', class: 'an-chip an-save', 'data-k': `${own}g-clear`, onclick: () => { on.clear(); paint(); changed(); buttons.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); } }, M.clear));
		refill(notes, crop && !!lit.length && el('p', { class: 'an-small' }, M.inCrop), ...lit.map((o) => {
			const ways = turnsOf(o, a), now = turnOf(o), same = named(o);
			return el('section', { class: 'an-grid-note', 'aria-label': name(o) },
				el('p', {}, el('b', {}, name(o)), `. ${gridText(lang, o, a).how} `, el('span', { class: 'an-small' }, gridFound(lang, o))), !!same.length && el('p', {}, M.alike(same)),
				ways.length > 1 && el('div', { class: 'an-chips an-ways', role: 'group', 'aria-label': M.turnIt(name(o)) }, ...ways.map((t) => el('button', { type: 'button', class: 'an-chip', 'data-k': `${own}t-${o}-${t}`, 'aria-pressed': String(t === now), onclick: () => { turns.set(o, t); paint(); changed(); } }, turnText(lang, t, a)))));
		}));
	}
	paint();
	return {
		frame(nw, nh, x0 = 0, y0 = 0, only = false) { w = nw; h = nh; x = x0; y = y0; const shape = w / h; if (Math.abs(shape - a) > 1e-6 || only !== crop) { a = shape; crop = only; all = choicesFor(a); paint(); } },
		names: () => live().map(name),
		laid: () => ({ on: live(), turns: live().map((o) => [o, turnOf(o)]) }),
		lay(l) { on.clear(); for (const o of l.on) on.add(o); for (const [o, t] of l.turns) turns.set(o, t); if (!part.open && extras.some((o) => on.has(o))) { quiet = true; part.open = true; } paint(); },
		paths: () => { const lit = live(); return lit.filter((o, i) => !twins(o).some((t) => lit.indexOf(t) >= 0 && lit.indexOf(t) < i)).map((o) => overlayPath(o, w, h, turnOf(o), x, y)); },
	};
}
