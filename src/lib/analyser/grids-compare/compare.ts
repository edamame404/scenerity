// Several shots next to each other: the numbers of each, in the order the visitor chose them. No DOM.
// The rule of the app holds here too: no order by any number, no winner, and nothing says which difference is an improvement.
import { roomOf, together, type Box, type Result, type Side, type TiltFrom, type Tone } from '../core.ts';
import type { Exif } from '../exif.ts';

export const MOST = 4, LEAST = 2;

/** What stays in memory of a photo once it is measured: these numbers and a small picture. */
export interface Facts {
	w: number; h: number; subject: { centre: [number, number]; share: number; parts: number; room: [Side, number][] } | null; boxes: Box[];
	horizonY: number | null; lines: number; longest: number; eye: [number, number]; lean: number; leanFrom: TiltFrom | null; tone: Tone; exif: Exif;
}
/** The readings of the photo as shot. The subject is the analyser's first guess, the same one the page of a single photo starts from. `w` and `h` are the size of the file. */
export function factsOf(r: Result, w: number, h: number, exif: Exif): Facts {
	const main = r.things.filter((t) => t.main), s = together(main);
	return {
		w, h, subject: s && { centre: s.centre, share: s.share, parts: s.parts, room: roomOf(s.box) }, boxes: main.map((t) => t.box),
		horizonY: r.horizonY, lines: r.lines.length, longest: r.lines.length ? r.lines[0][4] / Math.hypot(r.w, r.h) : 0, eye: r.weight, lean: r.lean, leanFrom: r.leanFrom, tone: r.tone, exif,
	};
}

/** The names the visitor sees. Photos with the same file name get their folder in front of it, and a number when that is the same too. */
export function toldApart<T extends { name: string; path?: string }>(all: T[]): T[] {
	const tally = (xs: string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>()), short = tally(all.map((p) => p.name)), long = all.map((p) => (short.get(p.name)! > 1 ? p.path || p.name : p.name)), same = tally(long), seen = new Map<string, number>();
	return all.map((p, i) => { const name = long[i], n = (seen.get(name) ?? 0) + 1; seen.set(name, n); return { ...p, name: same.get(name)! > 1 ? `${name} (${n})` : name }; });
}

/** One place in the row. `id` is for the code; the number the visitor sees is the place in the row. */
export interface Place<F, S> { id: number; name: string; file: F; shot: S | null }
export interface Refused { name: string; why: string }
/** The row of photos. They are read one after another, so only one large photo is in memory at a time. A photo that cannot be read gives its place to the next one that was chosen with it. `read` opens and measures a file; it throws an Error whose message is the reason. */
export class Row<F extends { name: string }, S> {
	places: Place<F, S>[] = []; refused: Refused[] = [];
	private count = 0; private busy = false; private waiting: { id: number; file: F }[] = []; private spare: F[] = []; private read: (f: F) => Promise<S>; private changed: () => void; private let: (s: S) => void;
	constructor(read: (f: F) => Promise<S>, changed: () => void, letGo: (s: S) => void = () => {}) { this.read = read; this.changed = changed; this.let = letGo; }
	/** Adds files at the end of the row, in the order given. The ones over the limit wait until the others are read, and are then named in `refused` if no place has come free. */
	add(files: F[]) { this.refused = []; this.spare.push(...files); this.fill(); this.changed(); void this.run(); }
	private fill() {
		while (this.spare.length && this.places.length < MOST) { const file = this.spare.shift()!, id = ++this.count; this.places.push({ id, name: file.name, file, shot: null }); this.waiting.push({ id, file }); }
		if (!this.places.some((p) => !p.shot)) for (const f of this.spare.splice(0)) this.refused.push({ name: f.name, why: 'full' });
	}
	remove(id: number) {
		const p = this.places.find((x) => x.id === id); if (!p) return;
		if (p.shot) this.let(p.shot); this.places = this.places.filter((x) => x !== p); this.waiting = this.waiting.filter((x) => x.id !== id); this.refused = []; this.fill(); this.changed(); void this.run();
	}
	get working() { return this.busy; }
	private async run() {
		if (this.busy) return; this.busy = true;
		for (let next = this.waiting.shift(); next; next = this.waiting.shift()) {
			const { id, file } = next;
			try { const shot = await this.read(file), p = this.places.find((x) => x.id === id); if (p) p.shot = shot; else this.let(shot); }       // removed while it was being read
			catch (e) { if (this.places.some((x) => x.id === id)) { this.places = this.places.filter((x) => x.id !== id); this.refused.push({ name: file.name, why: (e as Error).message }); } }
			this.fill(); if (!this.waiting.length) this.busy = false;
			this.changed();
		}
		this.busy = false;
	}
}
