// The faces on the page: what the reading says, and the outlines over the photo. The finding is in find.ts, the words are in strings.ts.
// It is one more reading of "Look closer", called `faceboxes`, because `faces` in the page already means the way the subject faces. Off until the visitor switches it on.
// The outlines are drawn in the layer above the photo; no pixel of the photo changes, and no crop changes because of a face.
import type { Lang } from '../../../i18n';
import type { Box } from '../core.ts';
import { atEdge, facesInTurn, joinPeople, turnFaces, type Face, type FaceInCrop } from './find.ts';
import { faceText } from './strings.ts';

/** The faces as found on the photo as shot, w by h, and how the photo is turned now. `crop` is the crop on screen, or null. `people` are the boxes that "Names of things" called "person", or null while that reading is off. */
export interface FacesNow { found: Face[]; w: number; h: number; turn: number; crop: Box | null; people: Box[] | null }
export interface FaceView {
	/** For the short lines of a crop: which faces it cuts and which it leaves out, or an empty text. */
	cuts(now: FacesNow | null, crop: Box): string;
	/** The result for the open photo. What the finder can and cannot do stands in `more`. */
	says(now: FacesNow): string;
	/** The closed line under the result. It is there whether the reading is on or off, and holds the same words. */
	more(): HTMLElement;
	/** For screen readers: how many faces were found. */
	found(now: FacesNow): string;
	/** For screen readers: what the rotation and the chosen crop do to the faces, in one or two short sentences. An empty text while every face is whole. */
	fate(now: FacesNow | null): string;
	/** The outlines, over a frame of W by H. `u` is one screen pixel in photo pixels. The numbers come after all of them, unless the page draws them itself. */
	frames(now: FacesNow | null, W: number, H: number, u: number, numbers?: boolean): Node[];
	/** The numbers of the faces, to be drawn above the lines of the crop. Each stands where it covers no other number and no other face. `seen` is the part of the frame on screen, `taken` are other labels on the photo, in its pixels. */
	numbers(now: FacesNow | null, W: number, H: number, u: number, seen?: Box, taken?: Box[]): Node[];
	/** While a crop is being moved: the outlines on screen turn dashed or plain with it, and nothing is drawn again. */
	follow(now: FacesNow | null): void;
}
const both = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const covered = (a: Box, others: Box[]) => others.reduce((n, b) => n + both(a, b), 0);
/** Things that share a key, in the order they first came. */
function alike<T>(all: T[], key: (x: T) => string): T[][] { const m = new Map<string, T[]>(); for (const x of all) { const k = key(x), g = m.get(k); if (g) g.push(x); else m.set(k, [x]); } return [...m.values()]; }

export function faceView(lang: Lang): FaceView {
	const F = faceText(lang), ids = (all: { id: number }[]) => all.map((x) => x.id), after = (n: FacesNow, crop = n.crop) => facesInTurn(n.found, n.w, n.h, n.turn, crop ?? undefined);
	const svg = (tag: string, props: Record<string, string | number>, text = '') => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v)); e.textContent = text; return e; };
	/** The faces that the rotation or the crop takes out, and those that one of them cuts. What the rotation does alone is kept apart from what the crop does. */
	function sorted(all: FaceInCrop[]) { const out = all.filter((f) => f.state === 'out'), cut = all.filter((f) => f.state === 'cut'); return { cut, turnedOut: ids(out.filter((f) => f.turned)), cropOut: ids(out.filter((f) => !f.turned)), turnedCut: ids(cut.filter((f) => !f.sides.length)), cropCut: ids(cut.filter((f) => f.sides.length)) }; }
	const look = (cut: boolean) => (cut ? 'an-fbox an-fbox-cut' : 'an-fbox'), cutNow = (n: FacesNow) => new Set(after(n).filter((f) => f.state === 'cut').map((f) => f.id));
	let drawn: [id: number, outline: Element][] = [];
	const view: FaceView = {
		cuts(n, crop) { if (!n) return ''; const { cropCut, cropOut } = sorted(after(n, crop)); return [cropCut.length && F.cuts(cropCut), cropOut.length && F.leaves(cropOut)].filter(Boolean).join(', '); },
		says(n) {
			const f = n.found; if (!f.length) return `${F.found(0)} ${F.none}`;
			const s = sorted(after(n)), touch = f.map((x) => ({ id: x.id, sides: atEdge(x.box) })).filter((x) => x.sides.length), whole = !s.cut.length && !s.turnedOut.length && !s.cropOut.length;
			return [F.found(f.length), s.turnedOut.length < f.length && F.marked(f.length), s.turnedOut.length && F.turnedOut(s.turnedOut), s.cropOut.length && F.out(s.cropOut),
				...alike(s.cut, (x) => `${x.turned} ${x.sides}`).flatMap((g) => [F.cut(ids(g), g[0].sides, g[0].turned), F.stays(g)]), s.cut.length && F.dashed, n.crop && whole && F.allWhole(f.length),
				...alike(touch, (x) => String(x.sides)).map((g) => F.already(ids(g), g[0].sides)), n.people?.length && F.onPeople(joinPeople(n.people.map((box, id) => ({ id, box })), f).pairs.length, n.people.length)].filter(Boolean).join(' ');
		},
		more() { const box = document.createElement('details'), title = document.createElement('summary'), words = document.createElement('p'); box.className = 'an-small an-fmore'; title.textContent = F.boxTitle; words.textContent = F.box; box.append(title, words); return box; },
		found: (n) => F.found(n.found.length),
		fate(n) {
			if (!n) return ''; const s = sorted(after(n));
			return [s.turnedOut.length && F.turnedOut(s.turnedOut), s.turnedCut.length && F.cut(s.turnedCut, [], true), (s.cropCut.length || s.cropOut.length) && F.inShort(s.cropCut, s.cropOut)].filter(Boolean).join(' ');
		},
		frames(n, W, H, u, numbers = true) {
			drawn = []; if (!n) return []; const cut = cutNow(n);
			const kids = turnFaces(n.found, n.w, n.h, n.turn).flatMap((x) => { const d = `M${x.box[0] * W} ${x.box[1] * H}H${x.box[2] * W}V${x.box[3] * H}H${x.box[0] * W}Z`, line = svg('path', { d, class: look(cut.has(x.id)) }); drawn.push([x.id, line]); return [svg('path', { d, class: 'an-halo' }), line]; });
			return numbers ? [...kids, ...view.numbers(n, W, H, u)] : kids;
		},
		numbers(n, W, H, u, seen = [0, 0, 1, 1], taken = []) {
			if (!n) return [];
			const onPhoto = ([a, b, c, d]: Box): Box => [a * W, b * H, c * W, d * H], [l, t, r, b] = onPhoto(seen), s = 15 * u, faces = turnFaces(n.found, n.w, n.h, n.turn).map((x) => ({ id: x.id, box: onPhoto(x.box) })).filter((x) => both(x.box, [l, t, r, b]) > 0);
			interface Tag { box: Box; name: string }
			// under its own outline, over it, beside it, and last of all inside it, where it covers a part of this face and of no other one
			const options = faces.map((x) => {
				const [x0, y0, x1, y1] = x.box, room = (words: string) => (words.length * 0.62 + 0.6) * s * 0.8;
				// on a small face, and where there is no room for it, the word is left out and the number stays
				return [F.name(x.id), String(x.id)].filter((name, i) => i || room(name) <= 1.2 * (x1 - x0)).flatMap((name) => {
					const wide = room(name), across = [x0, x1 - wide, (x0 + x1 - wide) / 2];
					return [...across.map((v) => [v, y1]), ...across.map((v) => [v, y0 - s]), [x1, y1 - s], [x0 - wide, y1 - s], [x1, y0], [x0 - wide, y0], ...across.slice(0, 2).flatMap((v) => [[v, y1 - s], [v, y0]])].map(([v, w]): Tag => { const left = Math.max(l, Math.min(v, r - wide)), top = Math.max(t, Math.min(w, b - s)); return { name, box: [left, top, left + wide, top + s] }; });
				});
			});
			// each takes the first free place, and in a dense group they make room for each other in a few rounds
			const tags: (Tag | null)[] = faces.map(() => null);
			for (let round = 0, moved = true; moved && round < 6; round++) {
				moved = false;
				faces.forEach((x, i) => {
					const labels = [...taken, ...tags.flatMap((g, k) => (g && k !== i ? [g.box] : []))], others = faces.flatMap((o) => (o === x ? [] : [o.box]));
					const cost = options[i].map((o) => 8 * covered(o.box, labels) + 4 * covered(o.box, others) + both(o.box, x.box)), next = options[i][cost.indexOf(Math.min(...cost))];
					if (next !== tags[i]) { tags[i] = next; moved = true; }
				});
			}
			return (tags as Tag[]).flatMap(({ name, box: q }) => [svg('rect', { x: q[0], y: q[1], width: q[2] - q[0], height: s, class: 'an-tag an-ftag' }), svg('text', { x: (q[0] + q[2]) / 2, y: q[1] + s * 0.77, 'font-size': s * 0.8, 'text-anchor': 'middle', class: 'an-num an-ftag' }, name)]);
		},
		follow(n) { if (!n) return; const cut = cutNow(n); for (const [id, line] of drawn) line.setAttribute('class', look(cut.has(id))); },
	};
	return view;
}
