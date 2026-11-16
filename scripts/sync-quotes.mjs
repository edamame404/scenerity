// Pulls Kristina's quotes from her public Goodreads list into src/data/quotes.json, which the /quotes/ page reads.
// Run it whenever the list changes:  npm run quotes   then build and deploy as usual.
// Goodreads has no public API, so this reads the list's web pages. If Goodreads changes its page layout and this
// finds no quotes, it stops without touching the existing file.
import { writeFileSync } from 'node:fs';

const LIST = 'https://www.goodreads.com/quotes/list/70017303-kristina-shkriabina';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const OUT = new URL('../src/data/quotes.json', import.meta.url);

const decode = (s) => s
	.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
	.replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').replace(/&lsquo;/g, '‘').replace(/&rsquo;/g, '’').replace(/&hellip;/g, '…')
	.replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const strip = (s) => decode(s.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();

export function parsePage(html) {
	const out = [];
	for (const block of html.split('class="userQuoteContainer"').slice(1)) {
		const body = /class="quoteText">([\s\S]*?)<\/div>\s*<div class="quoteFooter"/.exec(block) ?? /class="quoteText">([\s\S]*?)<\/div>/.exec(block);
		if (!body) continue;
		// the quote, then a horizontal bar (―), then the author and, if any, the book
		const cut = body[1].search(/(&#8213;|&mdash;|―)\s*<span class="authorOrTitle"/);
		if (cut < 0) continue;
		const text = strip(body[1].slice(0, cut)).replace(/^[“"]/, '').replace(/[”"]$/, '').trim();
		const rest = body[1].slice(cut);
		const author = strip(/<span class="authorOrTitle">([\s\S]*?)<\/span>/.exec(rest)?.[1] ?? '').replace(/,$/, '').trim();
		const book = strip(/<a class="authorOrTitle"[^>]*>([\s\S]*?)<\/a>/.exec(rest)?.[1] ?? '').split(' / ')[0].trim();
		const footer = /class="greyText smallText left">([\s\S]*?)<\/div>/.exec(block)?.[1] ?? '';
		const tags = /tags:/.test(footer) ? [...footer.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => decode(m[1]).trim()) : [];
		if (text && author) out.push({ text, author, book, tags });
	}
	return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const all = [];
	for (let page = 1; page <= 50; page++) {
		const res = await fetch(`${LIST}?page=${page}`, { headers: { 'User-Agent': UA } });
		if (!res.ok) { console.error(`Goodreads answered ${res.status} for page ${page}.`); break; }
		const found = parsePage(await res.text());
		if (!found.length) break;
		all.push(...found);
		if (found.length < 20) break;
	}
	if (!all.length) { console.error('No quotes found. The existing file is left as it is.'); process.exit(1); }
	writeFileSync(OUT, JSON.stringify(all.map((q, i) => ({ n: i + 1, ...q })), null, '\t') + '\n');
	const books = new Set(all.map((q) => q.book || q.author));
	console.log(`Saved ${all.length} quotes from ${books.size} books to src/data/quotes.json`);
}
