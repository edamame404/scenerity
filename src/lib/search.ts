// What search engines read about a page: its title and description (data/search/<lang>.json), its place on the site and who made it.
// A page without an entry there shows its own headline and summary. Check with: node scripts/check-search.mjs
import { href, type Lang } from '../i18n';
import { handbookHref } from './handbook-langs';
import social from '../data/social.json';

export const site = 'https://scenerity.org';
interface Words { title: string; desc: string }
interface File {
	/** `line`: the sentence under the headline; [words](handbook) becomes a link */
	home?: Words & { line: string };
	/** `h1`: the headline of the handbook's front page */
	handbook?: Words & { h1: string };
	/** `term`: the name people search for, shown in brackets after a headline that does not hold it.
	 *  `find`: more names and questions for the topic, read by the handbook's own search and shown nowhere */
	articles?: Record<string, Words & { term?: string; find?: string[] }>;
}
const files = Object.fromEntries(Object.entries(import.meta.glob<File>('../data/search/*.json', { eager: true, import: 'default' })).map(([f, v]) => [f.slice('../data/search/'.length, -'.json'.length), v]));
export const pageWords = (lang: Lang): File => files[lang] ?? {};

export const linked = (line: string, lang: Lang) => line.replace(/\[([^\]]+)\]\(handbook\)/, (_, words) => `<a href="${handbookHref(lang)}">${words}</a>`);
/** "Leaning walls" and "converging verticals": Leaning walls (converging verticals) */
export const withTerm = (headline: string, term: string | undefined, lang: Lang) => !term ? headline : lang === 'ja' || lang === 'zh' ? `${headline}（${term}）` : `${headline} (${term})`;

// schema.org
export const person = { '@type': 'Person', '@id': `${site}/#author`, name: 'Kristina Shkriabina', url: `${site}/about/`, sameAs: social.map((s) => s.url) };
/** The way to a page: the home page, the handbook, the article. `names` are the steps after the home page. */
export const crumbs = (lang: Lang, names: string[], last?: string) => ({
	'@type': 'BreadcrumbList',
	itemListElement: [['Scenerity', href(lang, '/')], ...names.map((n, i) => [n, i === 0 ? handbookHref(lang) : handbookHref(lang, last)])].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site + path })),
});
