// Finds what is missing in the translations: `node scripts/check-locales.mjs` for every language, or add codes: `... fr de`.
// Compares src/locales/<code>/ with the English texts in src/i18n.ts, src/data/glossary.ts and src/content/.
// Missing texts never break the site (they show in English); this lists them so they can be filled in.
import { createServer } from 'vite';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: null, ws: false } });
const { t, LANGS } = await vite.ssrLoadModule('/src/i18n.ts');
const { glossary } = await vite.ssrLoadModule('/src/data/glossary.ts');
const { HIGHLIGHTS } = await vite.ssrLoadModule('/src/data/highlights.ts');

const albums = ['series', 'collages'].flatMap((dir) => readdirSync(join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), read(`src/content/${dir}/${f}`)]));
const places = new Set(albums.flatMap(([, d]) => [d.place, ...(d.countries ?? []), ...d.photos.flatMap((p) => [p.place, p.spot, p.country])]).filter(Boolean).flatMap((x) => x.split(', ')));
const en = t('en');
// the scroll journey in the photo viewer keeps its words in src/lib/photo-study.ts; every language file has to cover the same keys
const studySource = readFileSync(join(ROOT, 'src/lib/photo-study.ts'), 'utf8');
const studyKeys = studySource.match(/interface Words \{(.*?)fx:/s)[1].match(/\w+(?=: string)/g);
const studyFx = [...studySource.match(/const FXS[\s\S]*?\n\];/)[0].matchAll(/\{ id: '([\w-]+)'|\(\[([^\]]+)\]/g)].flatMap((m) => (m[1] ? [m[1]] : m[2].match(/[\w-]+/g)));
const asked = process.argv.slice(2);
let total = 0;

for (const lang of LANGS.filter((l) => l !== 'en' && l !== 'uk' && (!asked.length || asked.includes(l)))) {
	const bad = [];
	const base = `src/locales/${lang}`;
	const load = (f) => { try { return read(`${base}/${f}`); } catch (e) { bad.push(`${f}: ${existsSync(join(ROOT, base, f)) ? 'not valid JSON, ' + e.message : 'no such file'}`); return null; } };
	const text = (where, v) => {
		if (typeof v !== 'string' || !v.trim()) return bad.push(`${where}: missing`);
		if (/[\u0400-\u04FF]/.test(v)) bad.push(`${where}: Cyrillic letters left in "${v}"`);
		if (/\u2014/.test(v)) bad.push(`${where}: long dash in "${v}"`);
	};
	const same = (where, own, want) => { for (const k of Object.keys(own ?? {})) if (!want.includes(k)) bad.push(`${where}.${k}: not in the English source`); };

	const ui = load('ui.json');
	if (ui) {
		for (const [k, v] of Object.entries(en)) {
			const own = ui.ui?.[k];
			if (k === 'photoCount') { for (const form of new Intl.PluralRules(lang).resolvedOptions().pluralCategories) if (!own?.[form]?.includes('{n}')) bad.push(`ui.photoCount.${form}: missing, or without {n}`); }
			else if (Array.isArray(v)) v.forEach((_, i) => text(`ui.${k}[${i}]`, own?.[i]));
			else text(`ui.${k}`, own);
		}
		if (!ui.ui?.thoughtsCount?.includes('{n}')) bad.push('ui.thoughtsCount: without {n}');
		if (!ui.ui?.onBook?.includes('{book}')) bad.push('ui.onBook: without {book}');
		same('ui', ui.ui, Object.keys(en));
		for (const p of places) text(`places.${p}`, ui.places?.[p]);
		same('places', ui.places, [...places]);
		const about = (ui.ui?.aboutParas ?? []).join('\n');
		for (const h of HIGHLIGHTS) if (!about.includes(ui.highlights?.[h.key] ?? h.en)) bad.push(`highlights.${h.key}: "${ui.highlights?.[h.key] ?? h.en}" is not in aboutParas`);
	}
	const gloss = load('glossary.json');
	if (gloss) { for (const g of glossary) { text(`glossary.${g.term}.term`, gloss[g.term]?.term); text(`glossary.${g.term}.text`, gloss[g.term]?.text); } same('glossary', gloss, glossary.map((g) => g.term)); }
	const study = load('study.json');
	if (study) { for (const k of studyKeys) text(`study.${k}`, study[k]); for (const k of studyFx) text(`study.fx.${k}`, study.fx?.[k]); same('study', study, [...studyKeys, 'fx']); same('study.fx', study.fx, studyFx); }
	for (const [id, d] of albums) {
		const a = load(`albums/${id}.json`);
		if (!a) continue;
		text(`${id}.title`, a.title); text(`${id}.summary`, a.summary);
		(d.text ?? []).forEach((_, i) => text(`${id}.text[${i}]`, a.text?.[i]));
		for (const p of d.photos) { text(`${id}/${p.file}.alt`, a.photos?.[p.file]?.alt); text(`${id}/${p.file}.caption`, a.photos?.[p.file]?.caption); if (p.alt.length > 40 && a.photos?.[p.file]?.alt === p.alt) bad.push(`${id}/${p.file}.alt: still in English`); }
		same(`${id}.photos`, a.photos, d.photos.map((p) => p.file));
	}
	console.log(bad.length ? `${lang}: ${bad.length} to fix\n  ${bad.join('\n  ')}` : `${lang}: complete`);
	total += bad.length;
}
await vite.close();
process.exit(total ? 1 : 0);
