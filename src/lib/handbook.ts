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
import shotWords from '../../scripts/handbook/shots.json';
import type { Lang } from '../i18n';

export type HbLang = 'en' | 'uk';
export const hbLang = (lang: Lang): HbLang => (lang === 'uk' ? 'uk' : 'en');

const words = {
	en: {
		title: 'Handbook',
		line: 'Camera settings, composition, light and editing, one topic at a time: what it is, what changes when you change it, and what that costs. The samples are my own photos. What suits a photo is for you to decide.',
		desc: 'A photography handbook in plain words, with sample photos: camera settings, composition, light and editing.',
		chapters: 'Chapters', related: 'Related topics', sources: 'Sources', prev: 'Previous', next: 'Next', nav: 'More articles',
		kinds: { method: 'Method', setting: 'Setting', geometry: 'Geometry', light: 'Light', editing: 'Editing', file: 'File' },
		lines: 'Show the lines', before: 'Before', after: 'After', slide: 'Move the border between the two versions', shown: (n: number) => `${n}% of the first version`,
		pick: 'Choose a version', angle: 'Turn the photo', deg: (a: string, k: string) => `${a}°, ${k}% of the photo stays`, reset: 'As published',
		drawn: 'Lines drawn for this article.', edited: 'Edit made for this article, the original photo is unchanged:', from: 'Album',
		ev: (v: string) => `exposure compensation ${v} EV`, raw: 'Developed from the raw file for this article',
		noSettings: 'exposure settings not recorded', unknown: 'exposure settings not known', eq: (n: number) => `${n} mm in 35 mm terms`,
	},
	uk: {
		title: 'Довідник',
		line: 'Налаштування камери, композиція, світло й редагування, по одній темі за раз: що це, що змінюється, коли його змінити, і чим за це платять. Приклади взято з моїх фото. Що личить знімку, вирішуєте ви.',
		desc: 'Довідник із фотографії простими словами, з прикладами на фото: налаштування камери, композиція, світло й редагування.',
		chapters: 'Розділи', related: 'Пов’язані теми', sources: 'Джерела', prev: 'Попередня', next: 'Наступна', nav: 'Інші статті',
		kinds: { method: 'Метод', setting: 'Налаштування', geometry: 'Геометрія', light: 'Світло', editing: 'Редагування', file: 'Файл' },
		lines: 'Показати лінії', before: 'До', after: 'Після', slide: 'Пересуньте межу між двома версіями', shown: (n: number) => `${n}% першої версії`,
		pick: 'Виберіть версію', angle: 'Поверніть фото', deg: (a: string, k: string) => `${a}°, лишається ${k}% фото`, reset: 'Як на сайті',
		drawn: 'Лінії намальовано для цієї статті.', edited: 'Редагування зроблено для цієї статті, оригінал не змінено:', from: 'Альбом',
		ev: (v: string) => `корекція експозиції ${v} EV`, raw: 'Проявлено з raw-файлу для цієї статті',
		noSettings: 'параметри зйомки не записано', unknown: 'параметри зйомки невідомі', eq: (n: number) => `${n} мм у перерахунку на 35 мм`,
	},
};
export const hbWords = (lang: Lang) => words[hbLang(lang)];

/** Chapters with their finished articles only, in handbook order. An article needs its .yaml file and both texts. */
export async function handbook() {
	const entries = new Map((await getCollection('handbook', (e) => !e.data.draft)).map((e) => [e.id, e]));
	const known = new Set(chapters.flatMap((c) => c.topics.map((t) => t.slug)));
	for (const id of entries.keys()) if (!known.has(id)) throw new Error(`Handbook: "${id}" is not in src/data/handbook-chapters.json`);
	const out = chapters.map((c) => ({ ...c, articles: c.topics.filter((t) => entries.has(t.slug)).map((t) => ({ slug: t.slug, kind: t.kind as keyof typeof words.en.kinds, entry: entries.get(t.slug)! })) })).filter((c) => c.articles.length);
	for (const id of entries.keys()) for (const l of ['en', 'uk'] as const) if (!(await getEntry('handbookText', `${l}/${id}`))) throw new Error(`Handbook: src/content/handbook/${l}/${id}.md is missing`);
	return out;
}
export const articlePaths = async () => (await handbook()).flatMap((c) => c.articles.map((a) => a.slug));

// A photo keeps its file name when its crop changes, and browsers keep photos for a day. The mark makes the address new
// together with the picture, so lines are never drawn over an older crop.
const marks = new Map<string, string>();
const marked = (path: string) => {
	if (!marks.has(path)) marks.set(path, createHash('sha1').update(readFileSync(`public${path}`)).digest('hex').slice(0, 8));
	return `${path}?v=${marks.get(path)}`;
};

/** A picture of the handbook: 'album/file' is a photo of the site, 'edit:<name>' a sample made by scripts/handbook/make_samples.py,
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
	const d = (sizes as Record<string, number[]>)[ref];
	if (!d) throw new Error(`Handbook: no photo "${ref}" on the site`);
	// tiles are 900 px wide; the full files have 2800 px on the long side
	const full = Math.round(d[0] >= d[1] ? Math.min(d[0], 2800) : Math.min(d[1], 2800) * (d[0] / d[1]));
	return { src: marked(`/photos/${ref}-tile.webp`), srcset: `${marked(`/photos/${ref}-tile.webp`)} 900w, ${marked(`/photos/${ref}-full.webp`)} ${full}w`, w: d[0], h: d[1], photo: ref, edit: false };
}
export type Recorded = { shutter?: string; aperture?: string; iso?: number; focal?: string; focal35?: number; full?: boolean; compensation?: number; raw?: boolean };
/** A shot of scripts/handbook/shots.json: its size, recorded settings and description. */
export function shotOf(ref: string) {
	const name = ref.slice(5), made = (shotFiles as unknown as Record<string, Recorded & { size: number[] }>)[name], own = (shotWords as unknown as Record<string, { alt: { en: string; uk: string } }>)[name];
	if (!made || !own) throw new Error(`Handbook: no shot "${name}". Add it to scripts/handbook/shots.json and run make_shots.py`);
	return { ...made, alt: own.alt };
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
