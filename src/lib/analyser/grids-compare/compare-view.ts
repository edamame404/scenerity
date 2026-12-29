// The comparison on the page: a row of photos and one table under it. Every photo looks the same, whatever its numbers are.
import type { Lang } from '../../../i18n';
import { LEAST, MOST, Row, toldApart } from './compare.ts';
import { moreText, rowsOf } from './strings.ts';
import { el, refill, svg } from './dom.ts';
import type { Listed, Reader, Shot } from './read-shot.ts';
import { text } from '../strings.ts';

const TALL = 260;       // the largest height of a picture above the numbers, in pixels of the screen
/** `photos` gives the photos of the page's own list, in its order. The comparison has no file picker of its own. The page calls `list` whenever that list may have changed, also when a photo turned out not to open; nothing is drawn again when it is the same. */
export function compareView(host: Element, lang: Lang, photos: () => Listed[], from: Reader): { list(): void } {
	const M = moreText(lang).compare, status = el('p', { class: 'an-status', role: 'status' }), refused = el('ul', { class: 'an-refused', role: 'alert' }), table = el('div', { class: 'cmp-scroll', hidden: true }), guess = el('p', { class: 'an-small', hidden: true }, M.guess);
	const few = el('p', {}), names = el('div', { class: 'an-chips cmp-list' }), chooser = el('div', { class: 'an-group cmp-open', role: 'group', 'aria-labelledby': 'cmp-choose' }, el('span', { class: 'label', id: 'cmp-choose' }, M.choose), names);
	const known = () => toldApart(photos()), sign = (all: Listed[]) => all.map((p) => `${p.key} ${p.name}`).join('\n');
	const row = new Row<Listed, Shot>(from.read, paint, from.letGo);
	const press = (p: Listed) => { const old = row.places.find((x) => x.file.key === p.key); if (old) row.remove(old.id); else row.add([known().find((x) => x.key === p.key) ?? p]); };
	host.replaceChildren(el('summary', { id: 'an-compare' }, M.title), el('p', {}, M.line), el('p', { class: 'an-small' }, `${M.order} ${M.asOpened} ${M.stays}`), few, chooser, status, refused, table, guess);

	function head(name: string, n: number, id: number, shot: Shot | null) {
		const pic = el('span', { class: 'cmp-pic' });
		if (shot) {
			// the width is limited and not the height: Safari keeps the full width of a box whose height is limited, and the photo would be stretched
			const { width: w, height: h } = shot.thumb; pic.style.aspectRatio = `${w} / ${h}`; pic.style.maxWidth = `min(100%, ${(TALL * w / h).toFixed(1)}px)`; shot.thumb.setAttribute('aria-hidden', 'true');
			const over = svg('svg', { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }), d = shot.facts.boxes.map(([x0, y0, x1, y1]) => `M${x0 * w} ${y0 * h}H${x1 * w}V${y1 * h}H${x0 * w}Z`).join('');
			if (d) over.append(svg('path', { d, class: 'an-halo' }), svg('path', { d, class: 'an-subject' })); pic.append(shot.thumb, over);
		}
		return el('th', { scope: 'col', id: `cmp-${id}` }, pic, el('b', {}, M.photo(n)), el('span', { class: 'cmp-name' }, name));
	}
	/** Only a table that is wider than its place can be scrolled, so only then it is a stop for the keyboard and says that it scrolls. */
	function reach() { const wide = table.scrollWidth > table.clientWidth; for (const [k, v] of [['role', 'region'], ['aria-label', M.table], ['tabindex', '0']]) if (wide) table.setAttribute(k, v); else table.removeAttribute(k); }
	let told = '', toldNo = '', drawn = '';
	function paint() {
		const P = row.places, done = P.filter((p) => p.shot).length, next = P.findIndex((p) => !p.shot), full = P.length >= MOST;
		if (!row.working) from.rest();
		const all = known(), called = new Map(all.map((p) => [p.key, p.name])); drawn = sign(all); few.hidden = all.length > 1; few.textContent = few.hidden ? '' : M.few(all.length, text(lang).another); chooser.hidden = status.hidden = all.length < 2 && !P.length;
		refill(names, ...all.map((p) => el('button', { type: 'button', class: 'an-chip', 'data-k': `p-${p.key}`, 'aria-pressed': String(P.some((x) => x.file.key === p.key)), onclick: () => press(p) }, p.name)));
		const say = next >= 0 ? M.reading(next + 1) : done ? `${M.ready(done)}${full ? ` ${M.full}` : ''}` : M.empty; if (say !== told) status.textContent = told = say;
		if (next >= 0) table.setAttribute('aria-busy', 'true'); else table.removeAttribute('aria-busy');
		const no = row.refused.map((r) => M.refusedLine(r.name, M.refused[r.why] ?? M.refused.bad)); if (no.join('\n') !== toldNo) { toldNo = no.join('\n'); refused.replaceChildren(...no.map((s) => el('li', {}, s))); }       // read out once and not again after every photo
		table.hidden = !P.length; guess.hidden = !done; if (!P.length) { table.replaceChildren(); reach(); return; }
		const n = Math.max(P.length, LEAST), rows = rowsOf(lang, P.map((p) => p.shot?.facts ?? null)), gap = Array.from({ length: n - P.length }, () => el('td', {})), nameOf = (p: (typeof P)[number]) => called.get(p.file.key) ?? p.name;
		refill(table, el('table', { class: 'cmp', style: `--n: ${n}` }, el('caption', { class: 'sr-only' }, M.caption),
			el('thead', {}, el('tr', {}, ...P.map((p, i) => head(nameOf(p), i + 1, p.id, p.shot)), ...gap),
				el('tr', {}, ...P.map((p, i) => el('td', {}, el('button', { type: 'button', class: 'an-chip', 'data-k': `r-${p.id}`, 'aria-label': M.remove(i + 1, nameOf(p)), onclick: () => { row.remove(p.id); (table.querySelector<HTMLElement>('button') ?? names.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true }); } }, M.removeShort))), ...gap.map(() => el('td', {})))),
			// the name of a row stands on a line of its own, so on a phone the numbers have the whole width
			...rows.map((r) => el('tbody', {}, el('tr', {}, el('th', { scope: 'rowgroup', colspan: n, id: `cmp-r-${r.id}` }, el('span', { class: 'cmp-label' }, el('b', {}, r.label), ' ', el('span', { class: 'an-small' }, r.note)))),
				el('tr', {}, ...r.cells.map((c, i) => el('td', { headers: `cmp-r-${r.id} cmp-${P[i].id}` }, c ?? el('span', { class: 'an-small' }, M.wait))), ...gap.map(() => el('td', {})))))));
		reach();
	}
	paint(); new ResizeObserver(reach).observe(table);
	return { list() {
		// a photo that is still being measured stays: it leaves by itself, with the reason, when it cannot be opened
		const all = known(), keys = new Set(all.map((p) => p.key)); for (const p of [...row.places]) if (p.shot && !keys.has(p.file.key)) row.remove(p.id);
		if (sign(all) !== drawn) paint();
	} };
}
