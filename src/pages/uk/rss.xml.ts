import { getCollection } from 'astro:content';
import { feed } from '../rss.xml';

export async function GET() {
	const series = await getCollection('series', (e) => !e.data.draft);
	return new Response(feed('uk', series), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
