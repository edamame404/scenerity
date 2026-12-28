import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { langPaths, type Lang } from '../../i18n';
import { feed } from '../rss.xml';

export const getStaticPaths = langPaths;

export async function GET({ params }: APIContext) {
	const series = await getCollection('series', (e) => !e.data.draft);
	return new Response(feed(params.lang as Lang, series), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
