// When each article was published and last changed: node scripts/handbook/dates.mjs writes src/data/handbook-dates.json, --check only compares.
// A new article gets today's time twice. An article whose English text, figures or questions differ from the last run gets a new `modified`;
// a corrected translation alone keeps the old one.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), DIR = join(ROOT, 'src/content/handbook'), OUT = join(ROOT, 'src/data/handbook-dates.json');
const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}, check = process.argv.includes('--check');
const d = new Date(), two = (n) => String(n).padStart(2, '0'), off = -d.getTimezoneOffset();
const now = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}:00${off < 0 ? '-' : '+'}${two(Math.floor(Math.abs(off) / 60))}:${two(Math.abs(off) % 60)}`;
const read = (f) => (existsSync(join(DIR, f)) ? readFileSync(join(DIR, f), 'utf8').replace(/\r\n/g, '\n').trim() : '');
const out = {}, changed = [];
for (const s of readdirSync(DIR).filter((f) => f.endsWith('.yaml')).map((f) => f.slice(0, -5)).sort()) {
	const { draft, ...data } = parse(read(`${s}.yaml`)); if (draft) continue;
	const mark = createHash('sha256').update(JSON.stringify([read(`en/${s}.md`), data, read(`en/faq/${s}.json`)])).digest('hex').slice(0, 12), o = old[s];
	if (!o || o.mark !== mark) changed.push(s);
	out[s] = { published: o?.published ?? now, modified: o && o.mark === mark ? o.modified : now, mark };
}
if (check) { console.log(changed.length ? `${changed.length} articles changed since the dates were written: ${changed.slice(0, 8).join(', ')}` : `dates fine, ${Object.keys(out).length} articles`); process.exitCode = changed.length ? 1 : 0; }
else { writeFileSync(OUT, `{\n${Object.entries(out).map(([s, v]) => `\t${JSON.stringify(s)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`); console.log(`${changed.length} articles get ${now}`); }
