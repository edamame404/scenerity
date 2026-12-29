// Checks the questions and answers under the handbook's articles: node scripts/handbook/faq.mjs [slug ...] [language ...] [--stamp]
// src/content/handbook/<lang>/faq/<slug>.json: { "items": [{ "q": "...", "a": "..." }] }; every language but English also has "_source",
// the fingerprint of the English file it was made from (--stamp writes it once the texts agree).
// FIX lines stop with code 1, `look` lines ask for a second look.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), DIR = join(ROOT, 'src/content/handbook');
const LANGS = ['en', 'uk', 'de', 'es', 'fr', 'it', 'pl', 'pt', 'ja', 'zh'];
const slugs = readdirSync(DIR).filter((f) => f.endsWith('.yaml')).map((f) => f.slice(0, -5)).filter((s) => !parse(readFileSync(join(DIR, `${s}.yaml`), 'utf8')).draft);
const args = process.argv.slice(2), stamp = args.includes('--stamp'), langs = args.filter((a) => LANGS.includes(a)), asked = args.filter((a) => a !== '--stamp' && !LANGS.includes(a));
const file = (l, s) => join(DIR, l, 'faq', `${s}.json`), read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : undefined);
const hash = (items) => createHash('sha256').update(JSON.stringify(items.map((x) => [x.q.trim(), x.a.trim()]))).digest('hex').slice(0, 12);
const targets = (t) => [...t.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
const plain = (t) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const wide = (l) => l === 'ja' || l === 'zh';
let errors = 0, done = 0; const say = (n, bad, notes) => { if (bad.length || notes.length) console.log(`${n}:${bad.map((b) => `\n  FIX  ${b}`).join('')}${notes.map((b) => `\n  look ${b}`).join('')}`); errors += bad.length; };
for (const l of langs.length ? langs : LANGS) {
	const seen = new Map();
	for (const s of slugs) {   // a question stands once on the whole site
		let d; try { d = JSON.parse(read(file(l, s)) ?? '{}'); } catch { continue; }
		for (const x of d.items ?? []) if (typeof x.q === 'string') { const k = plain(x.q); if (seen.has(k)) { if (!asked.length || asked.includes(s) || asked.includes(seen.get(k))) say(`${l}/${s}`, [`"${x.q}" also stands under ${seen.get(k)}`], []); } else seen.set(k, s); }
	}
	for (const s of asked.length ? asked : slugs) {
		const bad = [], notes = [], text = read(file(l, s)), yaml = parse(read(join(DIR, `${s}.yaml`)) ?? '{}'), article = read(join(DIR, l, `${s}.md`)) ?? '';
		if (!text) { say(`${l}/${s}`, ['no questions yet'], []); continue; }
		let d; try { d = JSON.parse(text); } catch (e) { say(`${l}/${s}`, [`not valid JSON: ${e.message}`], []); continue; }
		const items = d.items ?? [], en = l === 'en' ? items : JSON.parse(read(file('en', s)) ?? '{"items":[]}').items;
		if (l === 'en' && (items.length < 3 || items.length > 5)) bad.push(`${items.length} questions, 3 to 5 are asked for`);
		const heads = [...article.matchAll(/^#+ (.+)$/gm)].map((m) => plain(m[1])), allowed = new Set([...(yaml.sources ?? []).map((x) => x.url), ...targets(article), ...targets(read(join(DIR, 'en', `${s}.md`)) ?? '')]);
		items.forEach((x, i) => {
			const at = `${i + 1}.`; if (typeof x.q !== 'string' || typeof x.a !== 'string' || !x.q.trim() || !x.a.trim()) { bad.push(`${at} q or a is empty`); return; }
			if (!/[?？]$/.test(x.q.trim())) bad.push(`${at} the question has no question mark: "${x.q}"`);
			if (/[[\]*_#<>]/.test(x.q)) bad.push(`${at} marks in the question: "${x.q}"`);
			const [q1, q2, a1, a2] = wide(l) ? [6, 60, 25, 320] : [14, 120, 60, 650], q = x.q.length, a = x.a.replace(/\]\([^)]*\)/g, '').length;
			if (q < q1 || q > q2) notes.push(`${at} the question has ${q} characters`);
			if (a < a1 || a > a2) bad.push(`${at} the answer has ${a} characters, asked for are ${a1} to ${a2}`);
			if (/[*<>]|#(?!\d)|\n/.test(x.a)) bad.push(`${at} the answer is one paragraph without other marks than links`);
			for (const [n, t] of [['question', x.q], ['answer', x.a]]) {
				if (/[\u2013-\u2015]/.test(t.replace(/\d\s?\u2013\s?\d/g, ''))) bad.push(`${at} a long dash in the ${n}`);
				if (/russia|росі[йя]|rosj|\.ru\b/i.test(t)) bad.push(`${at} something russian in the ${n}`);
				if (l !== 'uk' && /[\u0400-\u04ff]/.test(t)) bad.push(`${at} Cyrillic letters in the ${n}`);
				if (l === 'uk' && /[a-zа-яіїєґ]['`][яюєї]/i.test(t)) bad.push(`${at} the apostrophe is ’`);
				if (l === 'en' && /\bnot (just|only|merely|simply)\b|\bnot\b[^.?!]{1,60}\bbut\b|isn[’']t [^.?!]{1,50}[,;] it[’']s/i.test(t)) bad.push(`${at} "not X but Y" in the ${n}`);
				if (l === 'en' && /\b(best|better|worse|worst|perfect|must|should|always|never|wrong|mistake|crucial|key|essential|ultimately)\b/i.test(t)) notes.push(`${at} "${t.match(/\b(best|better|worse|worst|perfect|must|should|always|never|wrong|mistake|crucial|key|essential|ultimately)\b/i)[0]}" in the ${n}`);
			}
			const k = plain(x.q); if (heads.includes(k)) bad.push(`${at} the question is a heading of the article: "${x.q}"`);
			for (const t of targets(x.a)) { if (t.startsWith('handbook:')) { const to = t.slice(9); if (!slugs.includes(to)) bad.push(`${at} no article "${to}"`); if (to === s) bad.push(`${at} a link to the page itself`); } else if (!allowed.has(t)) bad.push(`${at} "${t}" is no source of the article`); }
			if (l !== 'en' && en[i] && targets(x.a).sort().join() !== targets(en[i].a).sort().join()) bad.push(`${at} the links differ from the English ones`);
			if (l !== 'en' && l !== 'uk' && en[i] && plain(x.a) === plain(en[i].a)) bad.push(`${at} not translated`);
		});
		if (l !== 'en') {
			if (items.length !== en.length) bad.push(`${items.length} questions, in English ${en.length}`);
			const h = hash(en); if (stamp && !bad.length) { writeFileSync(file(l, s), JSON.stringify({ _source: h, items }, null, '\t') + '\n'); } else if (d._source !== h) bad.push(`the English questions have changed since, or this file is new: compare, then --stamp`);
		}
		if (!bad.length) done++; say(`${l}/${s}`, bad, notes);
	}
}
console.log(`${done} files fine, ${errors} to fix`); process.exitCode = errors ? 1 : 0;
