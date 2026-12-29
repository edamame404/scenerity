// Tests the handbook's own search on a finished build: node scripts/check-find.mjs [dist] [--list]
// Every headline and every name in data/search/<lang>.json has to bring its article to the top of the results.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { finder } from '../src/lib/handbook-match.ts';

const dist = process.argv[2]?.startsWith('--') ? 'dist' : process.argv[2] ?? 'dist', list = process.argv.includes('--list');
function check(lang) {
	const file = join(dist, lang === 'en' ? '' : lang, 'handbook/search.json');
	if (!existsSync(file)) return { ok: false, lines: [`${lang}: no ${file}`] };
	const rows = JSON.parse(readFileSync(file, 'utf8')), find = finder(rows, lang), far = [], t = performance.now();
	const place = (q, slug) => find(q).hits.findIndex((h) => h.row[0] === slug) + 1 || 99;
	const say = (p, q, slug, what) => far.push(`   ${what}: ${p === 99 ? 'not found' : `place ${p}`} for "${q}" (${slug}); first: ${find(q).hits.slice(0, 2).map((h) => h.row[0])}`);
	let heads = 0, names = 0, top = 0, slips = 0, slipsFound = 0;
	for (const [slug, headline, , more] of rows) {
		const own = headline.replace(/\s*[（(].*/, ''), p = place(own, slug);
		heads += p === 1;
		if (p > 1) say(p, own, slug, 'headline');
		for (const q of more.split('\n')) { const n = place(q, slug); names++; top += n <= 3; if (n > 3) say(n, q, slug, 'name'); }
		const word = lang === 'ja' || lang === 'zh' ? undefined : own.match(/\p{L}{7,}/u)?.[0];   // two letters swapped
		if (word) { const wrong = word.slice(0, 3) + word[4] + word[3] + word.slice(5), n = place(wrong, slug); slips++; slipsFound += n <= 10; if (n > 10) say(n, wrong, slug, 'slip'); }
	}
	const ok = heads === rows.length && top / names >= 0.95;
	return { ok, lines: [`${lang}: headlines first ${heads}/${rows.length}, names in the first three ${top}/${names}, with a slip of the finger ${slipsFound}/${slips}, ${((performance.now() - t) / (rows.length * 2 + names)).toFixed(1)} ms per search${ok ? '' : '   <- look'}`, ...(list ? far : [])] };
}
if (!isMainThread) parentPort.postMessage(check(workerData));
else {
	const all = await Promise.all(['en', 'uk', 'de', 'es', 'fr', 'it', 'pl', 'pt', 'ja', 'zh'].map((lang) => new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: lang, argv: process.argv.slice(2) }).once('message', done).once('error', fail))));
	for (const { lines } of all) console.log(lines.join('\n'));
	const bad = all.filter((a) => !a.ok).length;
	console.log(bad ? `${bad} languages to look at` : 'all good');
	process.exitCode = bad ? 1 : 0;
}
