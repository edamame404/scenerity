// How one book looks in the list, for the page itself (Books.astro) and for the script that fills it (books-find.ts).
import type { Row, Words } from './books';

export const FIRST = 12;
export const TOPICS = {
	learn: ['start', 'settings', 'cameras', 'composition', 'light', 'colour', 'bw', 'phone', 'editing', 'film', 'old', 'printing', 'cinema', 'work'],
	see: ['people', 'street', 'landscape', 'animals', 'city', 'travel', 'news', 'fashion', 'things', 'night', 'science', 'private', 'art'],
	read: ['history', 'theory', 'lives', 'series'],
};
/** The years of the filter, first and last. */
export const PERIODS: [number, number][] = [[0, 1899], [1900, 1949], [1950, 1979], [1980, 1999], [2000, 2009], [2010, 2019], [2020, 9999]];

export function names(lang: string, W: Words) {
	const of = (type: 'language' | 'region') => { try { return new Intl.DisplayNames([lang], { type }); } catch { return null; } };
	const L = of('language'), R = of('region'), sort = new Intl.Collator(lang), up = (t: string) => t.charAt(0).toLocaleUpperCase(lang) + t.slice(1);
	return { W, comma: lang.startsWith('zh') ? '，' : lang.startsWith('ja') ? '、' : ', ', language: (c: string) => up(L?.of(c) ?? c), languageIn: (c: string) => L?.of(c) ?? c, place: (c: string) => R?.of(c) ?? c, order: (a: string, b: string) => sort.compare(a, b), number: (n: number) => n.toLocaleString(lang) };
}
export type Names = ReturnType<typeof names>;
export const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** One book as HTML. `mark` shows the found words. */
export function item(r: Row, N: Names, mark: (t: string) => string = esc) {
	const [, title, by, year, sure, later, from, langs, kind, topics, , about, record, lists, free, us, uk, ukLink] = r, W = N.W, put = (t: string, y: number) => t.replace('{y}', String(y));
	const when = !year ? '' : sure ? put(W[sure as 'by' | 'about'], year) : String(year), link = (u: string, t: string) => `<a href="${esc(u)}" rel="nofollow noopener">${t}</a>`;
	const facts = [later ? put(W.later, later) : '', from.replace('self-published', W.self), langs.map((c, i) => (i ? N.languageIn(c) : N.language(c))).join(N.comma)].filter(Boolean).map(esc).join(' · ');
	const tags = [W.kinds[kind as keyof typeof W.kinds].split(/[:：]/)[0].trim(), ...topics.map((t) => W.topics[t as keyof typeof W.topics])].map(esc).join(' · ');
	const links = [free && `${link(free, esc(W.read))}${us ? ` <small>(${esc(W.us)})</small>` : ''}`, uk && `${esc(W.edition)} ${ukLink ? link(ukLink, mark(uk)) : mark(uk)}`, link(record, esc(W.record)), lists > 1 && esc(W.lists.replace('{n}', N.number(lists)))].filter(Boolean).map((x) => `<span>${x}</span>`).join('');
	const who = by.replace(/\((\p{L}+)\)/gu, (all, w) => (w in W.roles ? `(${W.roles[w as keyof typeof W.roles]})` : all));   // (editor), (introduction)
	return `<li><h3 lang="${langs[0] ?? 'en'}">${mark(title)}</h3><p class="by">${[mark(who), esc(when)].filter(Boolean).join(N.comma)}</p>${about ? `<p>${mark(about)}</p>` : ''}<p class="facts">${facts}</p><p class="facts">${tags}</p><p class="links">${links}</p></li>`;
}
