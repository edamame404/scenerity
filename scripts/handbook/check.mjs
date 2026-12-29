// Checks the handbook's texts: `node scripts/handbook/check.mjs [slug ...] [language ...]`. The build checks files, photos and figure names; this checks the writing.
// With language codes (de ja ...) only those translations are checked. `--keys <slug>` prints the <slug>.json a translation needs, with the English values.
// Errors stop the script with code 1. Notes ask for a second look and may be fine.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { articleProblems, hashOf, links, strings, uiProblems } from '../../src/lib/handbook-texts.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), DIR = join(ROOT, 'src/content/handbook');
const chapters = JSON.parse(readFileSync(join(ROOT, 'src/data/handbook-chapters.json'), 'utf8')), order = chapters.flatMap((c) => c.topics.map((t) => t.slug));
const have = readdirSync(DIR).filter((f) => f.endsWith('.yaml')).map((f) => f.slice(0, -5));
const OWN = [...readFileSync(join(ROOT, 'src/i18n.ts'), 'utf8').matchAll(/\{ code: '(\w+)'/g)].map((m) => m[1]).filter((l) => l !== 'en' && l !== 'uk');   // the languages with files of their own
const args = process.argv.slice(2), asked = args.filter((a) => !OWN.includes(a) && a !== '--keys'), langs = args.filter((a) => OWN.includes(a));
const read = (f) => (existsSync(join(DIR, f)) ? readFileSync(join(DIR, f), 'utf8') : undefined);
const json = (f, bad) => { try { const t = read(f); return t && JSON.parse(t); } catch (e) { bad.push(`${f}: not valid JSON, ${e.message}`); } };
if (args.includes('--keys')) {
	for (const slug of asked) { const data = parse(read(`${slug}.yaml`)); console.log(JSON.stringify({ _source: hashOf(read(`en/${slug}.md`), data), ...Object.fromEntries(Object.entries(strings(data)).map(([k, v]) => [k, v.en])) }, null, '\t')); }
	process.exit(0);
}
// what a translation may still have of the other languages
const english = /\b(the|and|with|which|from|this)\b/i, cjk = /[\u3040-\u30ff\u3400-\u9fff]/;
const words = (t) => t.match(/\p{L}{3,}/gu) ?? [];
function wording(lang, where, t, en, bad, notes) {
	const cut = (re) => t.match(new RegExp(`.{0,30}(?:${re.source}).{0,20}`, re.flags))?.[0];
	if (/[\u2013-\u2015]/.test(t.replace(/\d\u2013\d/g, ''))) bad.push(`${where}: a long dash in "${cut(/[\u2013-\u2015]/)}"`);
	if (/[\u0400-\u04ff]/.test(t)) bad.push(`${where}: Cyrillic letters in "${cut(/[\u0400-\u04ff]/)}"`);
	const plain = t.replace(/\]\([^)]*\)/g, ']');
	if (t.trim() === en?.trim() && words(en).length) (words(en).length > 3 ? bad : notes).push(`${where}: the same as in English: "${t.trim().slice(0, 60)}"`);
	else if (english.test(plain)) notes.push(`${where}: English left? "${plain.match(new RegExp(`.{0,30}${english.source}.{0,30}`, 'i'))[0]}"`);
	else if ((lang === 'ja' || lang === 'zh') && words(plain).length > 2 && !cjk.test(plain)) notes.push(`${where}: no ${lang} letters in "${plain.trim().slice(0, 60)}"`);
}
// the shape of a text, block by block: heading, list and its length, figure, paragraph, and where the links go
const blocks = (t) => t.replace(/\r\n/g, '\n').trim().split(/\n\s*\n/).map((b) => ({ text: b, shape: `${/^#+ /.test(b) ? b.match(/^#+/)[0] + ' heading' : /^\[\[/.test(b) ? b.trim() : /^- /.test(b) ? `list of ${b.match(/^- /gm).length}` : 'paragraph'}${/^\*\*/.test(b) ? ' with a run-in heading' : ''}${links(b) ? `, links to ${links(b)}` : ''}` }));
function translation(lang, slug, data) {
	const bad = [], notes = [], en = read(`en/${slug}.md`) ?? '', text = read(`${lang}/${slug}.md`), own = json(`${lang}/${slug}.json`, bad);
	if (text === undefined && !own && !bad.length) return { bad: ['not translated yet'], notes };
	bad.push(...articleProblems(en, data, text, own));
	if (own) {
		const said = strings(data), hash = hashOf(en, data);
		if (own._source !== hash) bad.push(`${own._source ? 'the English text has changed since this was translated' : '"_source" is empty'}: compare them, then write "_source": "${hash}"`);
		for (const k of Object.keys(own)) if (k !== '_source' && !said[k]) bad.push(`"${k}" is not in ${slug}.yaml`);
		for (const [k, v] of Object.entries(said)) if (typeof own[k] === 'string') wording(lang, k, own[k], v.en, bad, notes);
	}
	if (text) {
		const a = blocks(en), b = blocks(text);
		if (a.length !== b.length) bad.push(`${b.length} blocks of text, in English ${a.length}`);
		const i = a.findIndex((x, k) => b[k] && x.shape !== b[k].shape);
		if (i >= 0) bad.push(`block ${i + 1} ("${b[i].text.slice(0, 40)}") is a ${b[i].shape}, in English a ${a[i].shape}`);
		b.forEach((x, k) => { if (!/^\[\[/.test(x.text)) wording(lang, `block ${k + 1}`, x.text, a[k]?.text, bad, notes); });
	}
	return { bad, notes };
}
const say = (name, bad, notes) => { console.log(`${name}: ${bad.length ? bad.length + ' to fix' : 'fine'}${[...bad.map((b) => `\n  FIX  ${b}`), ...notes.map((n) => `\n  look ${n}`)].join('')}`); errors += bad.length; };
// words that rank, score or give orders; quotations and "no best shape" sentences may use them
const loaded = { en: /\b(best|better|worse|worst|perfect|must|should|always|never|wrong|mistake|score|stronger photo)\b/gi, uk: /(?<![\p{L}])(найкращ\p{L}*|кращ\p{L}*|гірш\p{L}*|ідеальн\p{L}*|потрібно|слід|завжди|ніколи|неправильн\p{L}*|помилк\p{L}*)(?![\p{L}])/giu };
// the site calls an unedited photo "as published"; "as shot" is true only for an original read by settings.py and found uncropped
const settings = JSON.parse(readFileSync(join(ROOT, 'src/data/handbook-settings.json'), 'utf8')), samples = JSON.parse(readFileSync(join(ROOT, 'src/data/handbook-samples.json'), 'utf8'));
// camera files that are in no album: written down in shots.json (public), made by make_shots.py
const shotList = JSON.parse(readFileSync(join(ROOT, 'scripts/handbook/shots.json'), 'utf8')), shotFiles = JSON.parse(readFileSync(join(ROOT, 'src/data/handbook-shots.json'), 'utf8'));
for (const [k, v] of Object.entries(shotFiles)) settings[`shot:${k}`] = { ...v, full: v.full && !v.raw };   // a developed raw file is not "as shot"
const photoOf = (ref) => (ref.startsWith('edit:') ? samples[ref.slice(5)]?.photo : ref);
const asShot = /\bas shot\b|\bas it was shot\b|\bstraight from the camera\b|\buncropped\b|як знято|як було знято|просто з камери|необрізан/i;
// the page prints this line itself, from what was read
const typed = /settings (are |were )?not (recorded|known)|параметри зйомки не(відомі| записано)|\bf\/\d|\bISO \d/i;
// a last sentence that sums up instead of adding something
const summing = { en: /^(so|thus|in short|in the end|overall|all in all|that is why)\b/i, uk: /^(отже|тож|словом|зрештою|загалом|підсумовуючи|ось чому)(?![\p{L}])/iu };
const none = { en: /[^.\n]*\bno (\p{L}+ ){0,3}(test|study|studies|evidence|source|research)\b[^.\n]*\./giu, uk: /[^.\n]*не знайдено[^.\n]*\./giu };
let errors = 0;
for (const lang of langs.length ? langs : asked.length ? [] : OWN) {
	const bad = [], notes = [], own = json(`${lang}/ui.json`, bad);
	if (!bad.length) bad.push(...uiProblems(own, chapters));
	const menu = JSON.parse(readFileSync(join(ROOT, `src/locales/${lang}/ui.json`), 'utf8')).ui.handbook;
	if (own && own.handbook !== menu) bad.push(`"handbook" is "${own.handbook}", the menu in src/locales/${lang}/ui.json says "${menu}"`);
	const walk = (v, at) => { if (typeof v === 'string') wording(lang, at, v, undefined, bad, notes); else for (const [k, x] of Object.entries(v ?? {})) walk(x, at ? `${at}.${k}` : k); };
	walk(own, '');
	for (const f of existsSync(join(DIR, lang)) ? readdirSync(join(DIR, lang)) : []) { const slug = f.replace(/\.(md|json)$/, ''); if (!have.includes(slug) && !['ui', 'glossary', 'shots', 'faq'].includes(slug)) notes.push(`${f} belongs to no article`); }
	const alts = json(`${lang}/shots.json`, bad) ?? {};
	for (const name of Object.keys(shotList)) if (alts[name]) wording(lang, `shots.json, ${name}`, alts[name], shotList[name].alt?.en, bad, notes); else bad.push(`shots.json has no description of "${name}"`);
	say(`${lang}/ui.json`, bad, notes);
}
for (const slug of asked.length ? asked : have) for (const lang of langs.length ? langs : OWN) {
	const { bad, notes } = translation(lang, slug, parse(read(`${slug}.yaml`)));
	if (bad.length || notes.length || langs.length) say(`${lang}/${slug}`, bad, notes);
}
if (langs.length) process.exit(errors ? 1 : 0);
if (!asked.length) for (const [k, v] of Object.entries(shotList)) {   // the whole list only without a slug: other articles may be half done
	const bad = [
		[/^[a-z]+(-[a-z0-9]+)*$/.test(k), 'a name is plain lower-case words with hyphens'],
		[v.alt?.en && v.alt?.uk, 'alt is needed in both languages'],
		[Object.keys(v).every((x) => ['alt', 'develop', 'peopleChecked'].includes(x)), 'only alt, develop and peopleChecked belong here, the original is named outside the repository'],
		[!/dscf/i.test(k + JSON.stringify(v)), 'a file number of the camera'],
		[shotFiles[k], 'not made yet, run make_shots.py'],
	].filter(([ok]) => !ok).map(([, why]) => why);
	for (const b of bad) console.log(`shots.json, ${k}\n  FIX  ${b}`);
	errors += bad.length;
}
for (const slug of asked.length ? asked : have) {
	const bad = [], notes = [];
	const data = parse(readFileSync(join(DIR, `${slug}.yaml`), 'utf8'));
	const text = Object.fromEntries(['en', 'uk'].map((l) => { const f = join(DIR, l, `${slug}.md`); return [l, existsSync(f) ? readFileSync(f, 'utf8') : (bad.push(`${l}/${slug}.md is missing`), '')]; }));
	const all = { en: [text.en], uk: [text.uk] };
	const walk = (v) => { if (!v || typeof v !== 'object') return; if (typeof v.en === 'string' && typeof v.uk === 'string') { all.en.push(v.en); all.uk.push(v.uk); if (v.en === v.uk && /[a-z]{3}/i.test(v.en)) notes.push(`the same text in both languages: "${v.en}"`); } else Object.values(v).forEach(walk); };
	walk(data);
	for (const l of ['en', 'uk']) for (const t of all[l]) {
		if (/[\u2013\u2014]/.test(t.replace(/\d\u2013\d/g, ''))) bad.push(`${l}: a long dash in "${t.match(/.{0,30}[\u2013\u2014].{0,20}/)[0]}"`);
		if (l === 'en' && /[\u0400-\u04FF]/.test(t)) bad.push(`en: Cyrillic letters in "${t.slice(0, 60)}"`);
		if (/\b(19|20)\d\d-\d\d-\d\d\b/.test(t)) bad.push(`${l}: a full date`);
		for (const m of t.matchAll(loaded[l])) notes.push(`${l}: "${t.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' ')}"`);
	}
	const count = (re) => ['en', 'uk'].map((l) => (text[l].match(re) ?? []).length);
	for (const [name, re] of [['headings', /^## /gm], ['list items', /^- /gm], ['paragraphs', /\n\n/g]]) { const [a, b] = count(re); if (a !== b) bad.push(`${name}: ${a} in English, ${b} in Ukrainian`); }
	const figs = (l) => [...text[l].matchAll(/^\[\[([\w-]+)\]\]$/gm)].map((m) => m[1]).join();
	if (figs('en') !== figs('uk')) bad.push('the figures stand in a different order in the two languages');
	for (const [id, f] of Object.entries(data.figures ?? {})) {
		const shots = f.items ?? f.steps ?? (f.before ? [f.before, f.after] : [f]);
		const photos = [...new Set(shots.map((s) => photoOf(s.image)))];
		for (const p of photos) if (p?.startsWith('shot:') && !settings[p]) bad.push(`${id}: no shot "${p.slice(5)}", add it to shots.json and run make_shots.py`);
		for (const s of shots) {
			const name = `${id}${s.label ? ` "${s.label.en}"` : ''}`;
			if ((f.kind === 'steps' || s.image.startsWith('edit:') || s.image.startsWith('work:')) && !(s.alt?.en && s.alt?.uk)) bad.push(`${name}: needs its own alt in both languages, saying what is different in this version`);
			for (const d of s.draw ?? []) { const m = typeof d === 'string' && d.match(/^spiral-(left|right)-(top|bottom)$/); if (m) notes.push(`${name}: the spiral centre is at ${m[1] === 'left' ? 27.6 : 72.4}% across and ${m[2] === 'top' ? 27.6 : 72.4}% down; mark it on the photo and see what is there`); }
		}
		for (const l of ['en', 'uk']) {
			const alts = shots.map((s) => s.alt?.[l]).filter(Boolean);
			if (new Set(alts).size < alts.length) bad.push(`${id}: two versions have the same ${l} alt`);
			const own = [f.caption, f.edit, ...shots.flatMap((s) => [s.label, s.note, s.alt])].map((v) => v?.[l]).filter(Boolean);
			for (const t of own) {
				if (asShot.test(t) && photos.some((p) => !settings[p]?.full)) bad.push(`${id}: "${t.match(asShot)[0]}", but no uncropped original of ${photos.filter((p) => !settings[p]?.full).join(', ')} was read; write "As published" / "Як на сайті"`);
				if (typed.test(t)) bad.push(`${id}: the page prints the camera settings itself, take "${t.match(typed)[0]}" out`);
			}
		}
	}
	for (const l of ['en', 'uk']) {
		for (const m of text[l].matchAll(new RegExp(asShot.source, 'gi'))) notes.push(`${l}: "${m[0]}" in the text: is it proved for every photo it speaks of?`);
		for (const m of text[l].matchAll(none[l])) notes.push(`${l}: read the sources and notes again, is this true? "${m[0].trim()}"`);
		for (const part of text[l].split(/^## .*$/m)) {
			const paras = part.trim().split(/\n\n+/), last = paras.at(-1) ?? '';
			if (paras.length > 1 && !/^(\[\[|- )/.test(last) && !/[.!?]\s+\p{Lu}/u.test(last)) (summing[l].test(last) ? bad : notes).push(`${l}: a section ends with a one-sentence paragraph${summing[l].test(last) ? ' that sums up' : ''}: "${last.slice(0, 80)}"`);
			for (const block of part.split(/\n+/)) { const end = block.trim().split(/(?<=[.!?])\s+/); if (block.startsWith('- ') && end.length > 1 && summing[l].test(end.at(-1))) bad.push(`${l}: a list item ends by summing up: "${end.at(-1)}"`); }
		}
	}
	if (!order.includes(slug)) bad.push('the slug is not in src/data/handbook-chapters.json');
	for (const r of [...(data.related ?? []), ...['en', 'uk'].flatMap((l) => [...text[l].matchAll(/\]\(handbook:([\w-]+)\)/g)].map((m) => m[1]))]) if (!order.includes(r) || r === slug) bad.push(`related: no topic "${r}"`);
	console.log(`${slug}: ${bad.length ? bad.length + ' to fix' : 'fine'}${data.draft ? ' (draft)' : ''}${[...bad.map((b) => `\n  FIX  ${b}`), ...notes.map((n) => `\n  look ${n}`)].join('')}`);
	errors += bad.length;
}
console.log(`${have.length} of ${order.length} articles written. Next in order without an article: ${order.filter((s) => !have.includes(s)).slice(0, 8).join(', ')}`);
process.exit(errors ? 1 : 0);
