// What the handbook's search reads: /handbook/search.json and one file per language, loaded only when somebody uses the search.
import { getCollection } from 'astro:content';
import type { Lang } from '../i18n';
import { handbook, questions } from './handbook';
import { pageWords, withTerm } from './search';
import type { Row } from './handbook-match';

const plain = (t: string) => t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/^- /gm, '');
export async function findIndex(lang: Lang) {
	const texts = new Map((await getCollection('handbookText')).map((e) => [e.id, e.body ?? '']));
	const own = pageWords(lang).articles, en = pageWords('en').articles;
	const rows = (await handbook(lang)).flatMap((c) => c.articles).map(({ slug, entry: { data: d } }): Row => {
		const body = texts.get(`${lang}/${slug}`)!.replace(/\r\n/g, '\n').replace(/^\[\[.*\]\]$/gm, '');
		const heads = [...body.matchAll(/^## (.*)$/gm)].map((m) => m[1]);
		// the English name works in every language: many photographers know bokeh, highlights or the rule of thirds by it
		const names = [...(own?.[slug]?.find ?? []), ...(lang === 'en' ? [] : [withTerm(d.title.en, en?.[slug]?.term, 'en')])];
		return [slug, withTerm(d.title[lang], own?.[slug]?.term, lang), d.summary[lang], names.join('\n'), heads.join('\n'), plain(body.replace(/^## .*$/gm, '') + '\n' + questions(lang, slug).map((x) => x.q).join('\n')).split(/\n+/).filter(Boolean).join('\n')];
	});
	return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
