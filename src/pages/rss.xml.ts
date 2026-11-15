import { getCollection } from 'astro:content';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const site = 'https://scenerity.org';

export function feed(lang: 'en' | 'uk', items: any[]) {
	const base = lang === 'uk' ? '/uk' : '';
	const title = 'Scenerity';
	const desc = lang === 'uk' ? 'Фотоальбоми з моїх подорожей, на плівку й цифру.' : 'Photo albums from my travels, on film and digital.';
	const rows = items.sort((a, b) => +b.data.date - +a.data.date).map((e) => {
		const u = lang === 'uk' ? e.data.uk : undefined;
		const url = `${site}${base}/street-photography/${e.id}/`;
		const cover = `${site}/photos/${e.id}/${e.data.photos[0].file.replace(/\.[^.]+$/, '')}-full.webp`;
		const text = u?.summary ?? e.data.summary ?? '';
		return `<item><title>${esc(u?.title ?? e.data.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${e.data.date.toUTCString()}</pubDate><description>${esc(text)}</description><enclosure url="${cover}" type="image/webp" length="0"/></item>`;
	}).join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${title}</title><link>${site}${base}/</link><description>${esc(desc)}</description><language>${lang}</language>
${rows}
</channel></rss>`;
}

export async function GET() {
	const series = await getCollection('series', (e) => !e.data.draft);
	return new Response(feed('en', series), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
