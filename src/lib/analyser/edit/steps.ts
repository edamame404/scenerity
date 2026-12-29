// The list of steps of one photo: every change of light and colour with its reason, going back and forward. No DOM here.
// The photo is never changed. A list of steps is folded into one set of settings, and adjust.ts applies the settings to a copy. White balance is not in here: it has its own part.
import { plain, type Look } from './adjust.ts';

/** The controls of this part. */
export type Change = Partial<Omit<Look, 'temperature' | 'tint'>>;
/** One change: the controls it set and the values they got. A later step on the same control takes its place. With `on` false the step is left out. `copied`: it came from another photo, from the preset of this name, or from the matching with a photo (`model`). */
export type Origin = true | string | { model: string };
export interface Step { id: number; at: number; set: Change; on: boolean; reason?: string; copied?: Origin }
/** Every state the list has had, as plain data that is kept with its photo. `now` is the place in it; going back moves `now`, and nothing is lost until a new change is made there. */
export interface History { states: Step[][]; now: number }
export const REASON_MAX = 500;
const KEEP = 120;        // states that can be gone back to

export const begin = (): History => ({ states: [[]], now: 0 });
export const stepsOf = (h: History) => h.states[h.now];
export const canUndo = (h: History) => h.now > 0;
export const canRedo = (h: History) => h.now < h.states.length - 1;
export const undo = (h: History): History => (canUndo(h) ? { ...h, now: h.now - 1 } : h);
export const redo = (h: History): History => (canRedo(h) ? { ...h, now: h.now + 1 } : h);
const next = (h: History, steps: Step[]): History => { const states = [...h.states.slice(0, h.now + 1), steps].slice(-KEEP); return { states, now: states.length - 1 }; };

export const lookOf = (steps: Step[]): Look => steps.reduce<Look>((l, s) => (s.on ? { ...l, ...s.set } : l), plain());
const names = (c: Change) => Object.keys(c).sort().join(), same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** Whether a change sets nothing but what is there already. */
const idle = (set: Change, was: Look) => (Object.keys(set) as (keyof Change)[]).every((k) => same(set[k], was[k]));

let made = 0;
/** Adds a change. Quick changes of one control in a row, such as arrow keys, stay one step (`within` milliseconds), unless a reason was already written. When they end where they began, no step is left. */
export function add(h: History, set: Change, { copied = false, at = Date.now(), within = 1500 }: { copied?: false | Origin; at?: number; within?: number } = {}): History {
	const all = stepsOf(h), last = all[all.length - 1]; if (idle(set, lookOf(all))) return h;
	if (last?.on && !last.reason && !last.copied && !copied && canUndo(h) && !canRedo(h) && names(last.set) === names(set) && at - last.at < within && h.states[h.now - 1].length === all.length - 1) {
		const before = h.states.slice(0, h.now); return idle(set, lookOf(all.slice(0, -1))) ? { states: before, now: h.now - 1 } : { states: [...before, [...all.slice(0, -1), { ...last, at, set }]], now: h.now };
	}
	return next(h, [...all, { id: ++made, at, set, on: true, ...(copied && { copied }) }]);
}
/** Leaves a step out, or puts it back. */
export const toggle = (h: History, id: number) => next(h, stepsOf(h).map((s) => (s.id === id ? { ...s, on: !s.on } : s)));
/** An empty list: the photo as shot. It can be undone like any other change. */
export const clear = (h: History) => (stepsOf(h).length ? next(h, []) : h);
/** The reason belongs to the step wherever it appears, so going back does not lose it. */
export function reason(h: History, id: number, text: string): History {
	const t = text.trim().slice(0, REASON_MAX); return { ...h, states: h.states.map((l) => l.map((s) => { if (s.id !== id) return s; const { reason: _, ...rest } = s; return t ? { ...rest, reason: t } : rest; })) };
}
/** The steps of `h` with the reasons that the same steps have in `newer`, so that going back to an older list keeps what the visitor wrote. */
export function withReasons(h: History, newer: History): History {
	const now = new Map(stepsOf(newer).map((s) => [s.id, s.reason])); return { ...h, states: h.states.map((l) => l.map((s) => { if (!now.has(s.id)) return s; const { reason: _, ...rest } = s, t = now.get(s.id); return t ? { ...rest, reason: t } : rest; })) };
}
/** Whether later steps have set every control of this one again, so this one has no effect of its own. */
export const replaced = (steps: Step[], i: number) => steps[i].on && Object.keys(steps[i].set).every((k) => steps.slice(i + 1).some((s) => s.on && k in s.set));
