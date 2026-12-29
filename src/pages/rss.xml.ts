import { photoUrl } from '../lib/photo-url';
import { getCollection } from 'astro:content';
import { href, langInfo, t, type Lang } from '../i18n';
import { albumWords } from '../album-words';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const site = 'https://scenerity.org';

export function feed(lang: Lang, items: any[]) {
	const base = site + href(lang, '/');
	const title = 'Scenerity';
	const desc = t(lang).feedDesc;
	const rows = items.sort((a, b) => +b.data.date - +a.data.date).map((e) => {
		const w = albumWords(lang, e);
		const url = `${base}street-photography/${e.id}/`;
		const cover = site + photoUrl(`/photos/${e.id}/${e.data.photos[0].file.replace(/\.[^.]+$/, '')}-full.webp`);
		return `<item><title>${esc(w.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${e.data.date.toUTCString()}</pubDate><description>${esc(w.summary)}</description><enclosure url="${cover}" type="image/webp" length="0"/></item>`;
	}).join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${title}</title><link>${base}</link><description>${esc(desc)}</description><language>${langInfo(lang).tag}</language>
${rows}
</channel></rss>`;
}

export async function GET() {
	const series = await getCollection('series', (e) => !e.data.draft);
	return new Response(feed('en', series), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
