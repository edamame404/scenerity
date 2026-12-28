// Album texts in the page's language. English is the album itself, Ukrainian sits next to it under `uk`,
// every other language is in src/locales/<code>/albums/<album>.json, by photo file name.
// A photo or album without a translation shows its English text, so new photos can go up before they are translated.
import type { Lang } from './i18n';

interface Words { alt: string; caption: string }
interface AlbumWords { title: string; summary: string; text?: string[]; photos: Record<string, Words> }
const albums: Record<string, AlbumWords> = Object.fromEntries(
	Object.entries(import.meta.glob<AlbumWords>('./locales/*/albums/*.json', { eager: true, import: 'default' })).map(([f, a]) => [f.slice('./locales/'.length, -'.json'.length).replace('/albums/', '/'), a]),
);   // 'fr/vienna' and so on

type Photo = { file: string; alt: string; caption: string; uk?: Words };
type Album = { id: string; data: { title: string; summary: string; text?: string[]; dateLabel?: string; uk?: { title: string; summary: string; text?: string[]; dateLabel?: string } } };

export const albumWords = (lang: Lang, { id, data }: Album) => {
	const own = lang === 'uk' ? data.uk : albums[`${lang}/${id}`];
	return {
		title: own?.title ?? data.title,
		summary: own?.summary ?? data.summary,
		text: own?.text ?? data.text,
		dateLabel: (lang === 'uk' ? data.uk?.dateLabel : undefined) ?? data.dateLabel,
	};
};

export const photoWords = (lang: Lang, album: string, p: Photo): Words => {
	const own = lang === 'uk' ? p.uk : albums[`${lang}/${album}`]?.photos[p.file];
	return { alt: own?.alt ?? p.alt, caption: own?.caption ?? p.caption };
};
