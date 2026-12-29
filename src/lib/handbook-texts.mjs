// The handbook's words in English and Ukrainian, and what a translation into the other languages has to hold. Plain JavaScript,
// because the build (handbook.ts) and the checks (scripts/handbook/check.mjs) share it.
// Every other language: src/content/handbook/<lang>/ui.json for these words, <slug>.md and <slug>.json for an article (see src/content/handbook/README.md).
import { createHash } from 'node:crypto';

export const words = {
	en: {
		title: 'Handbook',
		line: 'Camera settings, composition, light and editing, one topic at a time: what it is, what changes when you change it, and what that costs. The samples are my own photos. What suits a photo is for you to decide.',
		desc: 'A photography handbook in plain words, with sample photos: camera settings, composition, light and editing.',
		chapters: 'Chapters', related: 'Related topics', sources: 'Sources', prev: 'Previous', next: 'Next', nav: 'More articles',
		kinds: { method: 'Method', setting: 'Setting', geometry: 'Geometry', light: 'Light', editing: 'Editing', file: 'File', guide: 'Guide' },
		lines: 'Show the lines', before: 'Before', after: 'After', slide: 'Move the border between the two versions', shown: '{n}% of the first version',
		pick: 'Choose a version', angle: 'Turn the photo', deg: '{a}°, {k}% of the photo stays', reset: 'As published',
		drawn: 'Lines drawn for this article.', edited: 'Edit made for this article, the original is unchanged:', from: 'Album',
		ev: 'exposure compensation {v} EV', raw: 'Developed from the raw file for this article',
		noSettings: 'exposure settings not recorded', unknown: 'exposure settings not known', eq: '{n} mm in 35 mm terms',
		find: 'Search the handbook', found: 'Articles found: {n}', none: 'No articles found for “{q}”. Try another word, or look through the chapters below.', near: 'Nothing found for “{q}”. Articles with a similar word: {n}', part: 'Only headlines and summaries were searched, because the rest did not load.', clear: 'Clear', more: 'Show all {n}',
		faq: "Questions and answers",
		author: "About the author",
		bio: "I’m Kristina. In Odesa I worked for several years as a correspondent for Suspilne television and became interested in photography there. I shoot film and digital, and I’m studying photography on my own. The samples in the handbook are my own photos unless a caption names somebody else.",
		aboutMore: "More about me",
		updated: "Updated {d}",
	},
	uk: {
		title: 'Довідник',
		line: 'Налаштування камери, композиція, світло й редагування, по одній темі за раз: що це, що змінюється, коли його змінити, і чим за це платять. Приклади взято з моїх фото. Що личить знімку, вирішуєте ви.',
		desc: 'Довідник із фотографії простими словами, з прикладами на фото: налаштування камери, композиція, світло й редагування.',
		chapters: 'Розділи', related: 'Пов’язані теми', sources: 'Джерела', prev: 'Попередня', next: 'Наступна', nav: 'Інші статті',
		kinds: { method: 'Метод', setting: 'Налаштування', geometry: 'Геометрія', light: 'Світло', editing: 'Редагування', file: 'Файл', guide: 'Довідка' },
		lines: 'Показати лінії', before: 'До', after: 'Після', slide: 'Пересуньте межу між двома версіями', shown: '{n}% першої версії',
		pick: 'Виберіть версію', angle: 'Поверніть фото', deg: '{a}°, лишається {k}% фото', reset: 'Як на сайті',
		drawn: 'Лінії намальовано для цієї статті.', edited: 'Редагування зроблено для цієї статті, оригінал не змінено:', from: 'Альбом',
		ev: 'корекція експозиції {v} EV', raw: 'Проявлено з raw-файлу для цієї статті',
		noSettings: 'параметри зйомки не записано', unknown: 'параметри зйомки невідомі', eq: '{n} мм у перерахунку на 35 мм',
		find: 'Пошук у довіднику', found: 'Знайдено статей: {n}', none: 'За запитом «{q}» нічого не знайдено. Спробуйте інше слово або перегляньте розділи нижче.', near: 'За запитом «{q}» нічого не знайдено. Статей зі схожим словом: {n}', part: 'Пошук охопив лише заголовки й короткі описи, бо решта тексту не завантажилася.', clear: 'Очистити', more: 'Показати всі {n}',
		faq: "Запитання й відповіді",
		author: "Про авторку",
		bio: "Я Христина. В Одесі я кілька років працювала кореспонденткою Суспільного телебачення, там і зацікавилася фотографією. Знімаю на плівку й цифру, фотографію вивчаю самостійно. Приклади в довіднику взято з моїх фото, якщо в підписі не названо когось іншого.",
		aboutMore: "Більше про мене",
		updated: "Оновлено {d}",
	},
};

/** Every { en, uk } value of an article's yaml by its path: 'title', 'figures.shore.caption', 'figures.turned.steps.0.label'.
 *  @param {any} value @param {string} [path] @param {Record<string, Record<string, string>>} [out] */
export function strings(value, path = '', out = {}) {
	if (!value || typeof value !== 'object') return out;
	if (typeof value.en === 'string' && typeof value.uk === 'string') out[path] = value;
	else for (const [k, v] of Object.entries(value)) strings(v, path ? `${path}.${k}` : k, out);
	return out;
}
/** Changes when an English word of the article changes; a translation keeps the one it was made from as "_source".
 *  @param {string} text @param {any} data */
export const hashOf = (text, data) => createHash('sha256').update(JSON.stringify([text.replace(/\r\n/g, '\n').trim(), Object.entries(strings(data)).map(([k, v]) => [k, v.en.trim()]).sort(([a], [b]) => (a < b ? -1 : 1))])).digest('hex').slice(0, 12);

const figures = (/** @type {string} */ text) => [...text.matchAll(/^\[\[([\w-]+)\]\]\s*$/gm)].map((m) => m[1]).join(', ');
export const links = (/** @type {string} */ text) => [...text.matchAll(/\]\(handbook:([\w-]+)\)/g)].map((m) => m[1]).sort().join(', ');
const empty = (/** @type {unknown} */ v) => typeof v !== 'string' || !v.trim();

/** What keeps a translated article from being shown; empty when it is complete.
 *  @param {string} english @param {any} data the yaml @param {string | undefined} text <slug>.md @param {Record<string, string> | undefined} own <slug>.json @returns {string[]} */
export function articleProblems(english, data, text, own) {
	const bad = [];
	if (!text?.trim()) bad.push('the .md file is missing or empty');
	else {
		if (figures(text) !== figures(english)) bad.push(`the figures are "${figures(text)}", in English "${figures(english)}"`);
		if (links(text) !== links(english)) bad.push(`the links go to "${links(text)}", in English to "${links(english)}"`);
	}
	if (!own) bad.push('the .json file is missing');
	else { const gone = Object.keys(strings(data)).filter((k) => empty(own[k])); if (gone.length) bad.push(`the .json file has no ${gone.join(', ')}`); }
	return bad;
}
/** The same for the ui.json of a language. The word "Chapters" is `chaptersLabel` there, because `chapters` holds their names.
 *  @param {any} own @param {{ id: string }[]} chapters @returns {string[]} */
export function uiProblems(own, chapters) {
	if (!own) return ['the file is missing'];
	const bad = [];
	const need = (/** @type {string} */ name, /** @type {unknown} */ v, /** @type {string} */ en = '') => {
		if (empty(v)) bad.push(`no ${name}`);
		else for (const [hole] of en.matchAll(/\{\w\}/g)) if (!String(v).includes(hole)) bad.push(`${name} is without ${hole}`);
	};
	for (const [k, v] of Object.entries(words.en)) {
		if (typeof v === 'string') { const name = k === 'chapters' ? 'chaptersLabel' : k; need(name, own[name], v); }
		else for (const kind of Object.keys(v)) need(`${k}.${kind}`, own[k]?.[kind]);
	}
	for (const { id } of chapters) for (const part of ['title', 'summary']) need(`chapters.${id}.${part}`, own.chapters?.[id]?.[part]);
	return bad;
}
