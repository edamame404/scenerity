// The table of photography books (data/books). books.json holds the facts, about/<lang>.json one sentence per book, words.json the names on the page.
// The article "books-about-photography" shows it through components/handbook/Books.astro; the whole table goes to the page as handbook/books.json.
import type { Lang } from '../i18n';
import table from '../data/books/books.json';
import words from '../data/books/words.json';

export interface Book {
	id: number; title: string; by: string;
	/** year of the first edition; `sure`: "by" = this year or earlier, "about" = sources differ */
	year?: number; sure?: 'by' | 'about'; later?: number;
	from: string; langs: string[]; kind: string; topics: string[]; places?: string[];
	record: string; lists?: number;
	free?: string; us?: 1;   // us: free under the rules of the USA
	uk?: string; ukLink?: string;
}
export const books = table as unknown as Book[];
export type Words = typeof words.en;
export const booksWords = (lang: Lang): Words => (words as Record<string, Words>)[lang] ?? words.en;
const about = Object.fromEntries(Object.entries(import.meta.glob<Record<string, string>>('../data/books/about/*.json', { eager: true, import: 'default' })).map(([f, v]) => [f.split('/').pop()!.slice(0, -5), v]));
export const aboutBook = (lang: Lang, id: number) => (about[lang] ?? about.en)[id] ?? about.en[id] ?? '';
if (!process.env.HB_PARTIAL) for (const lang of Object.keys(about)) {
	const none = books.filter((b) => !about[lang][b.id]).map((b) => b.id), w = (words as Record<string, object>)[lang];
	if (none.length) throw new Error(`data/books/about/${lang}.json: no sentence for the books ${none.slice(0, 8).join(', ')}${none.length > 8 ? ` and ${none.length - 8} more` : ''}`);
	if (!w || Object.keys(words.en).some((k) => !(k in w))) throw new Error(`data/books/words.json: words are missing in "${lang}"`);
}
/** What the page gets: one short row per book. The order of the parts is read in lib/books-find.ts. */
export const row = (b: Book, lang: Lang) => [b.id, b.title, b.by, b.year ?? 0, b.sure ?? '', b.later ?? 0, b.from, b.langs, b.kind, b.topics, b.places ?? [], aboutBook(lang, b.id), b.record, b.lists ?? 0, b.free ?? '', b.us ?? 0, b.uk ?? '', b.ukLink ?? ''] as const;
export type Row = ReturnType<typeof row>;
const order = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const bare = (t: string) => t.replace(/^[^\p{L}\p{N}]+/u, '');
export const byTitle = (a: string, b: string) => order.compare(bare(a), bare(b));
