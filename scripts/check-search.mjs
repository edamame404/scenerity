// Reads the finished pages the way a search engine does: npx astro build && node scripts/check-search.mjs [dist]
// Titles, descriptions, headlines, page addresses, language links, sharing pictures, page data, the sitemap and every inner link.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const dist = process.argv[2] ?? 'dist', site = 'https://scenerity.org', bad = [], say = (...x) => bad.push(x.join(' '));
const files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (/^(photos|_a|_astro|portfolio)$/.test(f) ? [] : files(p)) : p.endsWith('.html') ? [p] : []; });
const plain = (s) => s.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
const pages = new Map();
for (const f of files(dist)) {
	const html = readFileSync(f, 'utf8'), path = '/' + f.slice(dist.replace(/\/$/, '').length + 1).replace(/index\.html$/, '');
	if (/http-equiv="refresh"/.test(html)) continue;
	const all = (re) => [...html.matchAll(re)].map((m) => plain(m[1]));
	pages.set(path, { html, lang: all(/<html lang="([^"]+)"/g)[0], title: all(/<title>([^<]*)<\/title>/g), desc: all(/<meta name="description" content="([^"]*)"/g), h1: all(/<h1[^>]*>([\s\S]*?)<\/h1>/g), canonical: all(/<link rel="canonical" href="([^"]+)"/g), image: all(/<meta property="og:image" content="([^"]+)"/g), alts: Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]])) });
}
const local = (u) => decodeURIComponent(u.replace(site, '').split(/[?#]/)[0]), seen = {};
for (const [path, p] of pages) {
	for (const k of ['title', 'desc', 'h1', 'canonical']) if (p[k].length !== 1 || !p[k][0]) say(path, k, `stands ${p[k].length} times`);
	if (p.canonical[0] !== site + path) say(path, 'names another page as its address:', p.canonical[0]);
	const handbook = /(^\/|\/)handbook\//.test(path), front = p.alts['x-default'] === `${site}/`, wide = /^(ja|zh)/.test(p.lang), n = (s) => [...s].length;
	// every picture says what it shows; the first one loads at once and the ones below the first screen wait until they are needed
	const pics = (p.html.replace(/<script[\s\S]*?<\/script>/g, '').match(/<img[^>]*>/g) ?? []), waits = (i) => /loading="lazy"/.test(i);
	for (const img of pics) if (/ alt=""| alt[ >]/.test(img) || !/ alt=/.test(img)) { say(path, 'a picture without a description:', img.slice(0, 90)); break; }
	const loaded = pics.filter((i) => / src=/.test(i));
	if (loaded.length && waits(loaded[0])) say(path, 'the first picture loads late');
	if (loaded.filter((i) => !waits(i)).length > 4) say(path, `${loaded.filter((i) => !waits(i)).length} pictures load at once`);
	if (!p.image.length && loaded.length) say(path, 'has no picture for sharing');
	if (!(handbook || front) && (n(p.title[0]) > 62 || n(p.desc[0]) < (wide ? 20 : 50) || n(p.desc[0]) > 165)) say(path, `title ${n(p.title[0])}, description ${n(p.desc[0])} characters`);
	if (handbook || front) {
		if (n(p.title[0]) > (wide ? 36 : 60)) say(path, `title has ${n(p.title[0])} characters:`, p.title[0]);
		if (n(p.desc[0]) < (wide ? 45 : 100) || n(p.desc[0]) > (wide ? 85 : 160)) say(path, `description has ${n(p.desc[0])} characters`);
		if (!p.image.length) say(path, 'has no picture for sharing');
		if (!/application\/ld\+json/.test(p.html)) say(path, 'has no page data');
	}
	for (const k of ['title', 'desc']) { const id = `${p.lang} ${k} ${p[k][0]}`; if (seen[id] && k === 'title') say(path, `has the same ${k} as`, seen[id]); seen[id] = path; }
	for (const [l, u] of Object.entries(p.alts)) { const q = pages.get(local(u)); if (!q) say(path, `language link ${l} leads nowhere:`, u); else if (l !== 'x-default' && q.alts[p.lang] !== site + path) say(path, `${u} does not link back`); }
	for (const u of p.image) if (!existsSync(join(dist, local(u)))) say(path, 'the picture for sharing is missing:', u);
	for (const m of p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try {
		for (const x of JSON.parse(m[1])['@graph']) { if (x['@type'] === 'Article' && plain(x.headline) !== p.h1[0]) say(path, 'page data has another headline'); for (const s of x.itemListElement ?? []) if (!pages.has(local(s.item))) say(path, 'the way to the page leads nowhere:', s.item); }
		// what search engines are told has to stand on the page: dates, author, questions, pictures
		const G = JSON.parse(m[1])['@graph'], of = (t) => G.filter((x) => x['@type'] === t), when = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/;
		for (const x of of('Article')) {
			if (!when.test(x.datePublished) || !when.test(x.dateModified) || x.dateModified < x.datePublished) say(path, 'the dates of the article are wrong:', x.datePublished, x.dateModified);
			if (!p.html.includes(`datetime="${x.dateModified}"`)) say(path, 'the date in the page data does not stand on the page');
			if (!x.author?.name || !p.html.includes('rel="author"') || !p.html.includes('class="hb-author"')) say(path, 'the author does not stand on the page');
			if (of('FAQPage').length !== 1) say(path, `has ${of('FAQPage').length} lists of questions`);
		}
		if (/\/about\/$/.test(path) && !(of('ProfilePage')[0]?.mainEntity?.name)) say(path, 'does not say who the page is about');
		const text = of('FAQPage').length ? plain(p.html.replace(/<script[\s\S]*?<\/script>/g, '')) : '', squeeze = (t) => t.replace(/\s+/g, '');
		for (const q of of('FAQPage').flatMap((x) => x.mainEntity)) for (const t of [q.name, q.acceptedAnswer.text]) if (!squeeze(text).includes(squeeze(t))) say(path, 'a question or answer of the page data does not stand on the page:', t.slice(0, 60));
		for (const i of of('ImageObject')) { if (!existsSync(join(dist, local(i.contentUrl)))) say(path, 'a picture of the page data is missing:', i.contentUrl); if (!p.html.includes(i.contentUrl.replace(site, '').replace(/&/g, '&amp;'))) say(path, 'a picture of the page data is not on the page:', i.contentUrl); if (!i.creditText || !i.license || (!i.creator?.name && !i.contentUrl.includes('/works/') /* works by several people, a firm or nobody known have the names in creditText */)) say(path, 'a picture without author or terms:', i.contentUrl); }
	} catch (e) { say(path, 'page data can not be read:', e.message); }
	for (const m of p.html.matchAll(/<a [^>]*href="(\/[^"]*|#[^"]*)"/g)) { const to = m[1].startsWith('#') ? path : local(m[1]); if (!pages.has(to) && !existsSync(join(dist, to)) ) say(path, 'link leads nowhere:', m[1]); const id = m[1].split('#')[1]; if (id && !/^\d+$/.test(id) /* #16 opens photo 16 of an album */ && pages.has(to) && !pages.get(to).html.includes(`id="${id}"`) && !(m[1].startsWith('#an-') && path.endsWith('/editor/')) /* parts that the photo editor adds once a photo is open */) say(path, 'link to a missing part:', m[1]); }
}
const listed = readdirSync(dist).filter((f) => /^sitemap-.+\.xml$/.test(f)).flatMap((f) => [...readFileSync(join(dist, f), 'utf8').matchAll(/<loc>([^<]+)/g)].map((m) => local(m[1])));
for (const p of pages.keys()) if (!listed.includes(p)) say(p, 'is not in the sitemap');
for (const p of listed) if (!pages.has(p)) say(p, 'is in the sitemap and is no page');
const chapters = JSON.parse(readFileSync('src/data/handbook-chapters.json', 'utf8')).flatMap((c) => c.topics.map((t) => t.slug)).filter((s) => existsSync(`src/content/handbook/${s}.yaml`));
for (const l of ['en', 'uk', 'de', 'es', 'fr', 'it', 'pl', 'pt', 'ja', 'zh']) { const f = `src/data/search/${l}.json`, d = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}, none = chapters.filter((s) => !d.articles?.[s]); if (none.length) say(f, `has no entry for ${none.length} articles:`, none.slice(0, 5).join(', ')); for (const s of Object.keys(d.articles ?? {})) if (!chapters.includes(s)) say(f, 'has an entry for no article:', s); }
console.log(bad.slice(0, 60).join('\n') + (bad.length > 60 ? `\nand ${bad.length - 60} more` : ''));
console.log(bad.length ? `${pages.size} pages, ${bad.length} to fix` : `${pages.size} pages, all good`);
process.exit(bad.length ? 1 : 0);
