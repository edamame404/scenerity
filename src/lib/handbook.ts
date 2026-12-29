// The handbook: chapters and their order (data/handbook-chapters.json), the finished articles, the words around them,
// and the lines drawn over sample photos. How to write an article: src/content/handbook/README.md
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { getCollection, getEntry } from 'astro:content';
import chapters from '../data/handbook-chapters.json';
import sizes from '../data/photo-sizes.json';
import samples from '../data/handbook-samples.json';
import settings from '../data/handbook-settings.json';
import shotFiles from '../data/handbook-shots.json';
import works from '../data/handbook-works.json';
import dates from '../data/handbook-dates.json';
import shotWords from '../../scripts/handbook/shots.json';
import { LANGS, type Lang } from '../i18n';
import { photoWords } from '../album-words';
import { words, strings, articleProblems, uiProblems } from './handbook-texts.mjs';

/** One text in every language of the site. */
export type Said = Record<Lang, string>;
type Ui = Partial<typeof words.en> & { chaptersLabel?: string; chapters?: Record<string, { title: string; summary: string }> };
/** The strings of the languages that have files of their own: 'de/ui', 'de/aspect-ratio' and so on. */
const files = Object.fromEntries(Object.entries(import.meta.glob<any>('../content/handbook/*/*.json', { eager: true, import: 'default' })).map(([f, v]) => [f.slice('../content/handbook/'.length, -'.json'.length), v]));
const OWN = LANGS.filter((l) => l !== 'en' && l !== 'uk');
/** HB_PARTIAL=1, for trial builds only: pages without a finished translation are left out and missing words show in English. */
const PARTIAL = process.env.HB_PARTIAL === '1';

export const hbWords = (lang: Lang): typeof words.en => {
	if (lang === 'en' || lang === 'uk') return words[lang];
	const own: Ui = files[`${lang}/ui`] ?? {};
	return { ...words.en, ...own, chapters: own.chaptersLabel ?? words.en.chapters };
};

/** All finished articles with their texts in every language, and the pages there are ('de/aspect-ratio'). An article needs its .yaml file and every language. */
async function read() {
	const entries = new Map((await getCollection('handbook', (e) => !e.data.draft)).map((e) => [e.id, { ...e, data: structuredClone(e.data) }]));
	const known = new Set(chapters.flatMap((c) => c.topics.map((t) => t.slug)));
	for (const id of entries.keys()) if (!known.has(id)) throw new Error(`Handbook: "${id}" is not in src/data/handbook-chapters.json`);
	const texts = new Map((await getCollection('handbookText')).map((e) => [e.id, e.body ?? '']));
	const pages = new Set<string>(), bad: string[] = [];
	for (const lang of OWN) bad.push(...uiProblems(files[`${lang}/ui`], chapters).map((p) => `${lang}/ui.json: ${p}`));
	for (const lang of OWN) for (const name of Object.keys(shotWords)) if (!files[`${lang}/shots`]?.[name]) bad.push(`${lang}/shots.json: no description of the shot "${name}"`);
	for (const [id, { data }] of entries) {
		for (const l of ['en', 'uk']) { if (!texts.has(`${l}/${id}`)) throw new Error(`Handbook: src/content/handbook/${l}/${id}.md is missing`); pages.add(`${l}/${id}`); }
		const said = strings(data);
		for (const lang of OWN) {
			const page = `${lang}/${id}`, own = files[page], found = articleProblems(texts.get(`en/${id}`)!, data, texts.get(page), own);
			if (found.length) { bad.push(`${page}: ${found.join('; ')}`); continue; }
			for (const [k, v] of Object.entries(said)) v[lang] = own[k];
			pages.add(page);
		}
	}
	if (bad.length && !PARTIAL) throw new Error(`Handbook: ${bad.length} translations are not finished. HB_PARTIAL=1 leaves these pages out of a trial build.\n  ${bad.slice(0, 40).join('\n  ')}${bad.length > 40 ? '\n  and more: node scripts/handbook/check.mjs lists all' : ''}`);
	const named = chapters.map((c) => {
		const say = (part: 'title' | 'summary') => Object.fromEntries(LANGS.map((l) => [l, l === 'en' || l === 'uk' ? c[part][l] : ((files[`${l}/ui`] as Ui)?.chapters?.[c.id]?.[part] ?? c[part].en)])) as Said;
		return { ...c, title: say('title'), summary: say('summary') };
	});
	return { entries, pages, named };
}
let once: ReturnType<typeof read> | undefined;   // a build reads the files once, the dev server again for every page
const all = () => (import.meta.env.PROD ? (once ??= read()) : read());

/** The chapters in one language, with their finished articles only, in handbook order. */
export async function handbook(lang: Lang) {
	const { entries, pages, named } = await all();
	return named.map((c) => ({ ...c, articles: c.topics.filter((t) => pages.has(`${lang}/${t.slug}`)).map((t) => ({ slug: t.slug, kind: t.kind as keyof typeof words.en.kinds, entry: entries.get(t.slug)! })) })).filter((c) => c.articles.length);
}
export const articlePaths = async (lang: Lang) => (await handbook(lang)).flatMap((c) => c.articles.map((a) => a.slug));
/** The languages an article can be read in: all of them, except in a trial build. */
export const articleLangs = async (slug: string) => { const { pages } = await all(); return LANGS.filter((l) => pages.has(`${l}/${slug}`)); };

// A photo keeps its file name when its crop changes, and browsers keep photos for a day. The mark makes the address new
// together with the picture, so lines are never drawn over an older crop.
const marks = new Map<string, string>();
const marked = (path: string) => {
	if (!marks.has(path)) marks.set(path, createHash('sha1').update(readFileSync(`public${path}`)).digest('hex').slice(0, 8));
	return `${path}?v=${marks.get(path)}`;
};

/** A picture of the handbook: 'album/file' is a photo of the site, 'edit:<name>' a sample made by scripts/handbook/make_samples.py,
 *  'work:<name>' a work by somebody else that is free to show, with its credit in src/data/handbook-works.json,
 *  'shot:<name>' a camera file that is in no album, made by make_shots.py. `photo` is the photo behind it: 'album/file' or 'shot:<name>'. */
export function picture(ref: string) {
	if (ref.startsWith('edit:')) {
		const name = ref.slice(5), s = (samples as unknown as Record<string, { size: number[]; photo: string }>)[name];
		if (!s) throw new Error(`Handbook: no sample "${name}". Add it to scripts/handbook/samples.json and run make_samples.py`);
		return { src: marked(`/photos/handbook/${name}.webp`), srcset: undefined, w: s.size[0], h: s.size[1], photo: s.photo, edit: true };
	}
	if (ref.startsWith('shot:')) {
		const name = ref.slice(5), [w, h] = shotOf(ref).size, src = `/photos/handbook/shots/${name}`;
		return { src: marked(`${src}-tile.webp`), srcset: `${marked(`${src}-tile.webp`)} ${Math.min(900, w)}w, ${marked(`${src}-full.webp`)} ${w}w`, w, h, photo: ref, edit: false };
	}
	if (ref.startsWith('work:')) {
		const [w, h] = workOf(ref).size, src = `/photos/handbook/works/${ref.slice(5)}`;
		return { src: marked(`${src}-tile.webp`), srcset: `${marked(`${src}-tile.webp`)} ${Math.min(900, w)}w, ${marked(`${src}-full.webp`)} ${w}w`, w, h, photo: ref, edit: false };
	}
	const d = (sizes as Record<string, number[]>)[ref];
	if (!d) throw new Error(`Handbook: no photo "${ref}" on the site`);
	// tiles are 900 px wide; the full files have 2800 px on the long side
	const full = Math.round(d[0] >= d[1] ? Math.min(d[0], 2800) : Math.min(d[1], 2800) * (d[0] / d[1]));
	return { src: marked(`/photos/${ref}-tile.webp`), srcset: `${marked(`/photos/${ref}-tile.webp`)} 900w, ${marked(`/photos/${ref}-full.webp`)} ${full}w`, w: d[0], h: d[1], photo: ref, edit: false };
}
export type Recorded = { shutter?: string; aperture?: string; iso?: number; focal?: string; focal35?: number; full?: boolean; compensation?: number; raw?: boolean };
/** A shot of scripts/handbook/shots.json: its size, recorded settings and description. */
export function shotOf(ref: string) {
	const name = ref.slice(5), made = (shotFiles as unknown as Record<string, Recorded & { size: number[] }>)[name], own = (shotWords as unknown as Record<string, { alt: Said }>)[name];
	if (!made || !own) throw new Error(`Handbook: no shot "${name}". Add it to scripts/handbook/shots.json and run make_shots.py`);
	return { ...made, alt: { ...Object.fromEntries(OWN.map((l) => [l, files[`${l}/shots`]?.[name] ?? own.alt.en])), ...own.alt } as Said };
}
/** A work by somebody else: who made it, when, who keeps it and on what terms. Names that differ from language to language are written as { en, uk, de, ... }. */
export function workOf(ref: string) {
	const work = (works as Record<string, { size: number[]; by: string | Said; title: string | Said; year: number | Said; credit: string | Said; licence: string | Said; url: string }>)[ref.slice(5)];
	if (!work) throw new Error(`Handbook: no work "${ref.slice(5)}" in src/data/handbook-works.json`);
	return work;
}
/** "Public domain" as each language says it; the names of licences (CC0, CC BY 4.0) stay as they are. */
export const FREE: Said = { en: 'Public domain', uk: 'Суспільне надбання', de: 'Gemeinfrei', es: 'Dominio público', fr: 'Domaine public', it: 'Pubblico dominio', pl: 'Domena publiczna', pt: 'Domínio público', ja: 'パブリックドメイン', zh: '公有领域' };
/** The address of a licence, for search engines and for the line under the picture. */
export const licenceUrl = (l: string) => {
	if (l === FREE.en) return 'https://creativecommons.org/publicdomain/mark/1.0/';
	if (l === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
	const m = /^CC (BY(?:-NC)?(?:-SA|-ND)?) (\d\.\d)$/.exec(l);
	if (!m) throw new Error(`Handbook: the licence "${l}" has no address in src/lib/handbook.ts`);
	return `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/`;
};
/** Whose picture it is and on what terms; null for the site's own photos. */
export function rightsOf(photo: string, lang: Lang) {
	if (!photo.startsWith('work:')) return null;
	const k = workOf(photo); if (typeof k.licence === 'object') return null;   // a drawing of ours after a protected work
	const say = (v: string | number | Said) => String(typeof v === 'object' ? v[lang] : v);
	const en = typeof k.by === 'object' ? k.by.en : k.by, one = !/,|\band\b|\bor\b|\bafter\b|attributed|unknown|company|research|& Co|\d/i.test(en);   // one named person, not a group, a firm or "after" somebody
	return { by: say(k.by), one, title: say(k.title), credit: say(k.credit), licence: licenceUrl(k.licence) };
}

const asked = Object.fromEntries(Object.entries(import.meta.glob<{ items: { q: string; a: string }[] }>('../content/handbook/*/faq/*.json', { eager: true, import: 'default' })).map(([f, v]) => [f.slice('../content/handbook/'.length, -'.json'.length), v.items]));
/** The questions and answers under an article: src/content/handbook/<lang>/faq/<slug>.json */
export function questions(lang: Lang, slug: string) {
	const items = asked[`${lang}/faq/${slug}`];
	if (!items?.length && !PARTIAL) throw new Error(`Handbook: ${lang}/faq/${slug}.json is missing`);
	return lang === 'en' ? (items ?? []).map((x) => ({ q: curly(x.q), a: curly(x.a) })) : items ?? [];
}
/** Printer's quotation marks, which the article text gets from Markdown. Addresses of links stay as they are. */
const curly = (t: string) => t.replace(/\]\([^)]*\)|(^|[\s(\[])"|"|'/g, (m, before) => (m[0] === ']' ? m : m === "'" ? '’' : before !== undefined ? `${before}“` : '”'));
/** When an article was published and last changed: src/data/handbook-dates.json, written by scripts/handbook/dates.mjs */
export function datesOf(slug: string) {
	const d = (dates as Record<string, { published: string; modified: string }>)[slug];
	if (!d) throw new Error(`Handbook: no dates for "${slug}". Run node scripts/handbook/dates.mjs`);
	return d;
}
/** What a photo of an album or a shot shows, in one language. */
export async function altOf(photo: string, lang: Lang) {
	if (photo.startsWith('shot:')) return shotOf(photo).alt[lang];
	if (photo.startsWith('work:')) throw new Error(`Handbook: "${photo}" needs its own alt in the figure`);
	const [album, file] = photo.split('/');
	const own = (await getEntry('series', album))?.data.photos.find((x) => x.file === file);
	if (!own) throw new Error(`Handbook: "${photo}" is in no album of the site`);
	return photoWords(lang, album, own).alt;
}
/** Undefined: no original was read, the settings are not known. An entry without an aperture: the original was read and holds no settings. */
export const settingsOf = (photo: string): Recorded | undefined => photo.startsWith('shot:') ? shotOf(photo) : (settings as Record<string, Recorded>)[photo];

type P = [number, number];
export type Shape = string | { line: [number, number, number, number]; dash?: boolean } | { path: P[]; dash?: boolean } | { point: P } | { box: [number, number, number, number] } | { window: [number, number, number, number] };
const PHI = (Math.sqrt(5) - 1) / 2;   // 0.618
const n = (v: number) => String(Math.round(v * 10) / 10);

/** The golden spiral of quarter circles, in a frame of 1 by 1; it winds in towards (0.7236, 0.7236). */
function spiral() {
	const W = 1 / PHI, pts: P[] = [], cuts: [number, number, number, number][] = [];
	let x = 0, y = 0, w = W, h = 1;
	// the square is cut from the left, then the bottom, the right and the top, and again; each holds a quarter circle
	for (let i = 0; i < 9; i++) {
		const s = Math.min(w, h), k = i % 4;
		let cx: number, cy: number, a: number;
		if (k === 0) { cx = x + s; cy = y + s; a = 180; cuts.push([x + s, y, x + s, y + h]); }
		else if (k === 1) { cx = x; cy = y + s; a = 270; cuts.push([x, y + s, x + w, y + s]); }
		else if (k === 2) { cx = x + w - s; cy = y; a = 0; cuts.push([x + w - s, y, x + w - s, y + h]); }
		else { cx = x + s; cy = y + h - s; a = 90; cuts.push([x, y + h - s, x + w, y + h - s]); }
		for (let j = i ? 1 : 0; j <= 18; j++) { const t = ((a + j * 5) * Math.PI) / 180; pts.push([cx + s * Math.cos(t), cy + s * Math.sin(t)]); }
		if (k === 0) { x += s; w -= s; } else if (k === 1) { y += s; h -= s; } else if (k === 2) w -= s; else h -= s;
	}
	return { pts: pts.map(([a, b]) => [a / W, b] as P), cuts: cuts.slice(0, 5).map(([a, b, c, d]) => [a / W, b, c / W, d]) };
}

/** Shapes as SVG in a view box of w by h: a dark line under a lime one, so that it shows on light and dark photos.
 *  Names: thirds, golden-section, centre, quarters, diagonals, level, spiral-(left|right)-(top|bottom), where the words say in which part of the frame its centre lies. */
export function drawing(shapes: Shape[], w: number, h: number) {
	const line = (a: number, b: number, c: number, d: number, cls = '') => `<path class="${cls}" d="M${n(a * w)} ${n(b * h)}L${n(c * w)} ${n(d * h)}"/>`;
	const path = (p: P[], cls = '') => `<path class="${cls}" d="M${p.map(([x, y]) => `${n(x * w)} ${n(y * h)}`).join('L')}"/>`;
	const grid = (...at: number[]) => at.map((v) => line(v, 0, v, 1) + line(0, v, 1, v)).join('');
	const one = (s: Shape): string => {
		if (typeof s !== 'string') {
			if ('line' in s) return line(...s.line, s.dash ? 'dash' : '');
			if ('path' in s) return path(s.path, s.dash ? 'dash' : '');
			if ('point' in s) return `<circle cx="${n(s.point[0] * w)}" cy="${n(s.point[1] * h)}" r="${n(Math.min(w, h) * 0.03)}"/>`;
			const [x, y, bw, bh] = 'box' in s ? s.box : s.window;
			const rect = `M${n(x * w)} ${n(y * h)}h${n(bw * w)}v${n(bh * h)}h${n(-bw * w)}Z`;
			return ('window' in s ? `<path class="shade" d="M0 0H${w}V${h}H0Z${rect}"/>` : '') + `<path d="${rect}"/>`;
		}
		if (s === 'thirds') return grid(1 / 3, 2 / 3);
		if (s === 'golden-section') return grid(1 - PHI, PHI);
		if (s === 'quarters') return grid(0.25, 0.5, 0.75);
		if (s === 'centre') return grid(0.5);
		if (s === 'diagonals') return line(0, 0, 1, 1) + line(0, 1, 1, 0);
		if (s === 'level') return line(0, 0.5, 1, 0.5, 'dash');
		const m = s.match(/^spiral-(left|right)-(top|bottom)$/);
		if (!m) throw new Error(`Handbook: no drawing called "${s}"`);
		const { pts, cuts } = spiral();
		const at = ([x, y]: P): P => { const [u, v] = w >= h ? [x, y] : [y, x]; return [m[1] === 'right' ? u : 1 - u, m[2] === 'bottom' ? v : 1 - v]; };
		return cuts.map(([a, b, c, d]) => path([at([a, b]), at([c, d])], 'thin')).join('') + path(pts.map(at));
	};
	return shapes.map(one).join('');
}
