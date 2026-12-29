// The buttons and sliders of the tone view, and the picture it gives the page to draw. Everything is made once and stays in the page, so a slider is never taken out of the hand.
import { tipBox } from '../tip.ts';
import { canvas } from '../cut.ts';
import type { Box } from '../core.ts';
import type { Rgb } from '../maps.ts';
import { toneText } from './strings.ts';
import { evenAreas, evenSteps, GREYS, moveCut, paintTones, readTones, shares, span, splits, type Cuts, type Look, type ToneMap } from './tones.ts';

type Split = Exclude<Look, 'photo'>;
const LOOKS: Look[] = ['photo', 'two', 'three'], count = (l: Look) => (l === 'three' ? 3 : 2);
type Rule = 'steps' | 'areas';
/** What the visitor set for one photo: the thresholds, and the rule that was pressed for them, until a slider moves. Plain data, so the list of photos can keep it. */
export interface ToneState { cuts: Record<Split, Cuts>; by: Record<Split, Rule | null> }
const atFirst = (): ToneState => ({ cuts: { two: evenSteps(2), three: evenSteps(3) }, by: { two: null, three: null } });
export interface ToneView {
	/** Another photo. Tones that are on stay on, as the measurements over the photo do. The thresholds are the ones the visitor set for this photo (`was`), or the ones every photo starts from.
	 *  The pixels are read when the tones are first needed, so they must stay as they are. */
	open(p: { rgb: Rgb; w: number; h: number }, was?: ToneState): void;
	/** What to keep with the photo. */
	state(): ToneState;
	/** Whether the photo shows its tones now. */
	on(): boolean;
	/** The tones of the photo as shot, to be laid over the photo like the picture of a reading, or null while the photo shows its own colours. */
	picture(): HTMLCanvasElement | null;
	/** Back to the photo's own colours, for when another picture is to be laid over the photo. The thresholds stay. Says whether the tones were on. */
	off(): boolean;
	/** Tells the view which part of the turned photo the page is about, for the shares under the sliders. */
	frame(turn: number, rect: Box, crop: boolean): void;
	/** The line under the photo in this view, or null. `balanced`: another white balance is chosen, which the tones do not follow. */
	caption(chosen: boolean, dimmed: boolean, balanced: boolean): string | null;
}

/** Fills `host` with the controls. `begins` runs when the tones are switched on, before anything is drawn: the page takes away whatever else lies over the photo.
 *  `changed` runs at most once a screen refresh, after the picture has changed. `switched` is true when the tones went on or off since the last time. */
export function toneView(host: HTMLElement, lang: string, begins: () => void, changed: (switched: boolean) => void): ToneView {
	const S = toneText(lang), make = (tag: string, props: Record<string, string> = {}, ...kids: (Node | string)[]) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); e.append(...kids); return e; };
	let photo: { rgb: Rgb; w: number; h: number } | null = null, map: ToneMap | null = null, out: HTMLCanvasElement | null = null, px: ImageData | null = null, old = true;
	let look: Look = 'photo', at: { turn: number; rect: Box; crop: boolean } = { turn: 0, rect: [0, 0, 1, 1], crop: false }, waits = 0, shown = false, { cuts, by } = atFirst();
	/** The photo is measured when the visitor first asks for the tones, so nobody waits for a view they never open. */
	const read = () => (map ??= readTones(photo!.rgb));

	const chip = (label: string, k: string, run: () => void) => { const b = make('button', { type: 'button', class: 'an-chip', 'data-k': k, 'aria-pressed': 'false' }, label); b.addEventListener('click', run); return b; };
	const looks = LOOKS.map((l) => chip(S.looks[l], `tone-${l}`, () => { if (l === look) return; const begin = look === 'photo'; look = l; if (begin) begins(); now(); tell(); }));
	const slides = [0, 1].map((i) => {
		const input = make('input', { type: 'range', id: `an-tone-${i}`, 'data-k': `tone-c${i}`, min: '1', max: '99', step: '1' }) as HTMLInputElement, name = make('label', { for: input.id }), words = make('span', { class: 'an-words', 'aria-hidden': 'true' });
		input.addEventListener('input', () => { if (look !== 'photo') { cuts[look] = moveCut(cuts[look], i, Number(input.value)); by[look] = null; now(); } });
		return { box: make('div', { class: 'an-slide' }, name, words, input), input, name, words };
	});
	const RULES: Rule[] = ['steps', 'areas'], rules = RULES.map((r) => chip(S[r], `tone-${r}`, () => rule(r)));
	const sums = make('p', { class: 'an-tones' }), flat = make('p', { class: 'an-small' }), places = make('span', { class: 'label', id: 'an-tone-r' }), scale = make('p', { class: 'an-small' }), said = make('p', { class: 'sr-only', role: 'status' });
	const more = make('div', {}, ...slides.map((s) => s.box), sums, flat, make('div', { class: 'an-group', role: 'group', 'aria-labelledby': places.id }, places, make('div', { class: 'an-chips' }, ...rules)), scale);
	const box = make('details', { class: 'an-tone-box' }, make('summary', {}, S.title), tipBox(S.hint, lang).box, make('div', { class: 'an-chips an-do', role: 'group', 'aria-label': S.title }, ...looks), more) as HTMLDetailsElement;
	host.replaceChildren(box, said);       // the spoken line stands beside the part: a screen reader gets nothing from inside a closed one
	// a closed part leaves nothing lying over the photo
	box.addEventListener('toggle', () => { if (box.open || look === 'photo') return; look = 'photo'; now(); tell(); });

	/** Sets the thresholds by a stated rule. No rule can give a photo of one brightness two areas, so there the thresholds stay where they are and the page says why. */
	function rule(r: Rule) { if (look === 'photo') return; if (r === 'steps' || splits(read())) { cuts[look] = r === 'steps' ? evenSteps(count(look)) : evenAreas(read(), count(look)); by[look] = r; } now(); tell(); }
	const parts = (l: Split) => shares(read(), cuts[l], photo!.w, photo!.h, at.turn, at.rect);
	/** What the shares are counted in: a rotation cuts off the corners, and they are not counted. */
	const where = () => (at.crop ? S.inCrop : at.turn ? S.inTurned : S.inPhoto);
	/** Why one tone fills everything, or nothing when several are there. */
	const alone = (s: number[]) => { if (!s.some((v) => v === 1)) return ''; const m = read(), [lo, hi] = span(m); return splits(m) ? S.flat(lo, hi) : S.one((lo + hi) / 2); };
	/** A button press is spoken with what it gave. A slider speaks for itself, through its value. */
	const tell = () => { if (look === 'photo') { said.textContent = S.back; return; } const s = parts(look); said.textContent = [`${S.looks[look]}. ${where()}: ${S.shares(look, s).join(', ')}.`, alone(s)].filter(Boolean).join(' '); };

	/** Sets the words and the state of the buttons. */
	function words() {
		looks.forEach((b, i) => b.setAttribute('aria-pressed', String(LOOKS[i] === look)));
		more.hidden = look === 'photo'; if (look === 'photo' || !photo) return;
		const l = look, c = cuts[l], s = parts(l), says = S.shares(l, s);
		slides.forEach((x, i) => {
			x.box.hidden = i >= c.length; if (i >= c.length) return;
			x.name.textContent = S.cuts[l][i]; x.input.min = String(1); x.input.max = String(99); if (Number(x.input.value) !== c[i]) x.input.value = String(c[i]);
			x.words.textContent = String(c[i]); x.input.setAttribute('aria-valuetext', `${c[i]}: ${says.join(', ')}`);
		});
		sums.replaceChildren(`${where()}: `, ...says.flatMap((t, i) => [i ? ' ' : '', make('span', {}, make('i', { style: `background:rgb(${Array(3).fill(GREYS[count(l)][i]).join()})`, 'aria-hidden': 'true' }), t + (i < says.length - 1 ? ',' : ''))]));
		flat.textContent = alone(s); flat.hidden = !flat.textContent;
		places.textContent = S.places[l]; scale.textContent = S.scale[l]; rules.forEach((b, i) => b.setAttribute('aria-pressed', String(by[l] === RULES[i])));       // marked only once the visitor has pressed it
	}
	function now() { old = true; words(); if (!waits) waits = requestAnimationFrame(() => { const on = look !== 'photo', switched = on !== shown; waits = 0; shown = on; changed(switched); }); }

	return {
		open(p, was = atFirst()) { photo = p; map = null; out = null; px = null; old = true; cuts = { ...was.cuts }; by = { ...was.by }; at = { turn: 0, rect: [0, 0, 1, 1], crop: false }; said.textContent = ''; words(); },
		state: () => ({ cuts: { ...cuts }, by: { ...by } }), on: () => look !== 'photo',
		off() { if (look === 'photo') return false; look = 'photo'; now(); return true; },
		picture() {
			if (look === 'photo' || !photo) return null; if (!old && out) return out;
			const m = read(); out ??= canvas(m.w, m.h); const g = out.getContext('2d')!; px ??= g.createImageData(m.w, m.h);
			paintTones(m, cuts[look], px.data); g.putImageData(px, 0, 0); old = false; return out;
		},
		frame(turn, rect, crop) { if (turn === at.turn && crop === at.crop && rect.every((v, i) => v === at.rect[i])) return; at = { turn, rect: [...rect] as Box, crop }; words(); },
		caption: (chosen, dimmed, balanced) => (look === 'photo' ? null : (chosen ? S.chosen : S.shot)(look) + (dimmed ? ` ${S.cropKey}` : '') + (balanced ? ` ${S.opened}` : '')),
	};
}
