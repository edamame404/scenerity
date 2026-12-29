// The visitor's own presets: settings of Light and colour under a name, and the white balance if the visitor wants it in. They are kept in this browser (localStorage) and are sent nowhere.
// What is read back is checked number by number, because an older version of the page or another program may have written it.
import { CURVE_AT, straight, type Point } from '../shared/tone.ts';
import { settingsOf, type BalanceSettings } from '../shared/balance.ts';
import { LOOK_RANGE, plain, type Knob } from './adjust.ts';
import type { Change } from './steps.ts';

/** `set` holds every control of the part, also those at 0, so a preset always gives the same settings. `balance` is there only when the visitor kept the white balance with it; null means "as shot". */
export interface Preset { name: string; set: Change; balance?: BalanceSettings }
export const NAME_MAX = 60;
const KEY = 'scenerity-presets';

export const tidy = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
/** Two names that differ only in capital letters are one name. */
export const sameName = (a: string, b: string) => tidy(a).toLocaleLowerCase() === tidy(b).toLocaleLowerCase();
const number = (v: unknown, k: Knob) => { const [lo, hi] = LOOK_RANGE[k]; return typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0; };
function curveFrom(v: unknown): Point[] { return Array.isArray(v) && v.length === CURVE_AT.length && v.every((p) => Array.isArray(p) && Number.isFinite(p[1])) ? CURVE_AT.map((x, i) => [x, Math.min(1, Math.max(0, v[i][1]))]) : straight(); }
function checked(v: unknown): Preset | null {
	const p = v as Partial<Preset> | null; if (!p || typeof p !== 'object' || typeof p.name !== 'string' || !tidy(p.name) || !p.set || typeof p.set !== 'object') return null;
	const { temperature: _t, tint: _n, curve: _c, ...knobs } = plain(), from = p.set as Record<string, unknown>, set = Object.fromEntries(Object.keys(knobs).map((k) => [k, number(from[k], k as Knob)])) as Change; set.curve = curveFrom(from.curve);
	const b = p.balance as { temperature?: unknown; tint?: unknown } | null | undefined;
	return { name: tidy(p.name), set, ...(b !== undefined && { balance: b && typeof b === 'object' ? settingsOf({ temperature: number(b.temperature, 'temperature'), tint: number(b.tint, 'tint') }) : null }) };
}
/** Null when the browser does not let the page keep anything. */
export function readPresets(): Preset[] | null {
	let text: string | null; try { text = localStorage.getItem(KEY); } catch { return null; }
	try { const all = JSON.parse(text ?? '[]') as unknown; return Array.isArray(all) ? all.map(checked).filter((p): p is Preset => !!p).filter((p, i, l) => l.findIndex((q) => sameName(q.name, p.name)) === i) : []; } catch { return []; }
}
const write = (list: Preset[]) => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
/** Each change starts from what is kept at that moment, so two open tabs do not wipe out each other's presets. A preset with the same name is replaced and keeps its place. False when it could not be kept. */
export function keepPreset(p: Preset, at = Infinity): boolean {
	const list = readPresets(); if (!list) return false; const i = list.findIndex((q) => sameName(q.name, p.name)); if (i < 0) list.splice(at, 0, p); else list[i] = p; return write(list);
}
export function dropPreset(name: string): boolean { const list = readPresets(); return !!list && write(list.filter((q) => !sameName(q.name, name))); }
/** Another tab changed the list. */
export const onPresets = (run: () => void) => window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) run(); });
