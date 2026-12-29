// Finds articles by what somebody types. Pure functions without a page, so scripts/check-find.mjs can test them;
// lib/handbook-find.ts puts the results on the page. Everything runs in the reader's browser and nothing typed leaves it.
// What a language needs (small words, endings) stands in handbook-match-words.ts.
// No lookbehind (?<= or (?<! in regular expressions here: iPhones that stopped at iOS 15 would refuse the whole file.
import { SMALL, NEAR_ENDINGS, ENDINGS, APART, ABSENT, TRADITIONAL } from './handbook-match-words.ts';

/** One article: slug, headline, summary, other names people use for it, headings, text (one line per paragraph). See lib/handbook-index.ts */
export type Row = [slug: string, headline: string, summary: string, names: string, heads: string, text: string];
export interface Hit { row: Row; score: number; /** the piece of text that holds the words, when headline and summary do not; worked out when it is read */ readonly quote?: string }

const CJK = /[\u3040-\u30ff\u31f0-\u31ff\u3400-\u9fff々〆]/, KANA = /^[\u3040-\u30ff]$/, KANAS = /^[\u3040-\u30ff]+$/, NUMBER = /\p{N}/u;
const WEIGHT = [10, 3, 6, 4, 1];   // headline, summary, names, headings, text
const folds = new Map<string, string>();
/** One spelling for comparing: small letters, no accents, hiragana as katakana. `at[i]` is where character i stood before. */
export function fold(s: string): { s: string; at: number[] } {
	let out = '', i = 0;
	const at: number[] = [];
	for (const ch of s) {
		let c = folds.get(ch);
		if (c === undefined) folds.set(ch, c = ch.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g, (h) => String.fromCharCode(h.charCodeAt(0) + 0x60)).replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[‘’ʼ`´′]/g, "'")
			.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC'));
		for (let k = 0; k < c.length; k++) at.push(i);
		out += c; i += ch.length;
	}
	at.push(i);
	return { s: out, at };
}
/** American spellings are read as British ones, the way the articles are written. */
const british = (w: string) => w.replace(/^(col|fav|neighb)or/, '$1our').replace(/^center(ed|s)?$/, (_, e = '') => (e === 'ed' ? 'centred' : `centre${e}`)).replace(/^gray/, 'grey').replace(/^jewelry$/, 'jewellery').replace(/(..[mnlrtd]i)z(e|es|ed|er|ing|ation)$/, '$1s$2');
/** Photo and Photograph are old spellings of Foto and Fotograf. */
const german = (w: string) => w.replace(/^photo(?!shop)(gra)?(ph)?/, (_, a = '', b) => `foto${a}${b ? 'f' : ''}`).replace(/^portrait/, 'portrat');
/** Words with their places. Ukrainian writes об'єктив as one word, French and Italian l'ouverture as two. Numbers stand alone (50 mm, f/8). Runs of Japanese and Chinese stay whole. */
const WORDS = /[\u3040-\u30ff\u31f0-\u31ff\u3400-\u9fff々〆]+|\p{N}+|(?:(?![\u3040-\u30ff\u31f0-\u31ff\u3400-\u9fff々〆])\p{L})+/gu;
type Place = [word: string, from: number, to: number];
function* wordsOf(s: string, lang: string): Generator<Place> {
	for (const m of s.matchAll(lang === 'uk' ? /\p{N}+|\p{L}+(?:'\p{L}+)*/gu : WORDS)) { const w = m[0].replace(/'/g, ''); yield [lang === 'en' ? british(w) : lang === 'de' ? german(w) : w, m.index, m.index + m[0].length]; }
}
/** How many slips of the finger lie between two words: a letter too many, missing, wrong, or two swapped. */
function slips(a: string, b: string, max: number) {
	if (Math.abs(a.length - b.length) > max || (a[0] !== b[0] && !(a[0] === b[1] && a[1] === b[0]))) return 9;
	let two: number[] = [], one = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const now = [i];
		for (let j = 1; j <= b.length; j++) {
			now[j] = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + +(a[i - 1] !== b[j - 1]));
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], two[j - 2] + 1);
		}
		two = one; one = now;
	}
	return one[b.length];
}
/** Two forms of one word: витримка and витримки, lighting and light, crop and cropping. */
export function kin(lang: string) {
	const list = (s = '') => new Set(s.split(' ').map((e) => fold(e).s).concat('')), wide = list(ENDINGS[lang]);
	const close = (NEAR_ENDINGS[lang] ?? []).map((g) => { const l = list(g); if ((lang === 'es' || lang === 'pt') && !g.startsWith('s')) l.delete(''); return l; });   // sol and solo
	const pairs = (APART[lang] ?? '').split(' ').filter(Boolean).map((p) => p.split('/').map((w) => fold(w).s)).map(([x, y]) => (x.startsWith(y) ? [y, x] : [x, y]));
	/** One word begins with the second of a pair, the other only with the first. */
	const stems = lang === 'uk' || lang === 'pl';
	const apart = (a: string, b: string, slip = false) => pairs.some(([x, y]) => { const m = a.startsWith(y), n = b.startsWith(y), o = m ? b : a, on = y.startsWith(x); return m !== n && o.startsWith(x) && !(on && (slip || (!stems && o[x.length] === y[x.length]))); });
	const both = lang === 'es' || lang === 'pt' ? 5 : 4;   // how long the common part has to be when both words have an ending
	const same = (a: string, b: string) => {
		let p = 0;
		while (p < a.length && a[p] === b[p]) p++;
		for (let k = p; k >= 3 && k >= p - 3; k--) {
			let x = a.slice(k), y = b.slice(k);
			if (x.length > 1 && x[0] === a[k - 1] && /[^aeiouаеиіоуюяє]/.test(x[0])) x = x.slice(1);   // cropping, розмиття
			if (y.length > 1 && y[0] === a[k - 1] && /[^aeiouаеиіоуюяє]/.test(y[0])) y = y.slice(1);
			if ((close.some((s) => s.has(x) && s.has(y)) || (k >= (x && y ? both : 4) && wide.has(x) && wide.has(y))) && !apart(a, b)) return true;
		}
		return false;
	};
	return { same, apart, /** lune is not the beginning of lunettes. The pairs of Ukrainian and Polish are stems, which somebody may still be typing. */ other: (typed: string, w: string) => lang !== 'uk' && lang !== 'pl' && pairs.some(([x, y]) => x === typed && w.startsWith(y)) };
}
const simple = new Map<string, string>();
for (let i = 0; i < TRADITIONAL.length; i += 2) simple.set(TRADITIONAL[i], TRADITIONAL[i + 1]);

export function finder(rows: Row[], lang: string) {
	const docs = rows.map((r) => r.slice(1).map((f) => fold(f as string).s)), N = rows.length, is = kin(lang);
	const small = new Set((SMALL[lang] ?? '').split(' ').map((w) => fold(w).s));
	const tokens = (s: string) => [...wordsOf(s, lang)].map(([w]) => w), telling = (ws: string[]) => { const t = ws.filter((w) => !small.has(w)); return t.length ? t : ws; };
	/** What was typed, the way the articles write it: simplified characters, 2.8 for 2,8, 50mm and iso100 in one piece, no marks around it. */
	const clean = (q: string) => {
		if (lang === 'zh') q = [...q].map((c) => simple.get(c) ?? c).join('');
		if (lang === 'uk') q = q.replace(/(\p{L})["*”″](?=[яюєїЯЮЄЇ])/gu, "$1'").replace(/(^|\s)ф(?=\s*\/?\s*\d)/gi, '$1f');   // об"єктив, ф/2.8
		return q.normalize('NFKC').replace(/(\p{N}),(?=\p{N})/gu, '$1.').replace(/(\p{N})\\(?=\p{N})/gu, '$1/').replace(/[\s,;!?¿¡。、"“”„«»()[\]]+/gu, ' ').replace(/\.+(?= |$)/g, '')
			.replace(/(^| )(iso|f) (?=\p{N})/giu, (_, a, w) => a + w + (/f/i.test(w) ? '/' : '')).replace(/(\p{N}) (?=(mm|мм|k)( |$))/giu, '$1').replace(/(1\/\p{N}+) ?(s|sec|sek|seg|с|сек)(?= |$)/giu, '$1').trim();
	};
	/** The headline, without its brackets and with them, and every other name, written the same way. */
	const heads = rows.map(([, h]) => [h.replace(/\s*[(（].*/, ''), h].map((x) => fold(clean(x)).s)), called = rows.map((r) => r[3].split('\n').filter(Boolean).map((x) => fold(clean(x)).s));
	const vocab = new Map<string, Map<number, number[]>>();   // word: article: how often in each part
	docs.forEach((parts, d) => parts.forEach((part, f) => { for (const [w] of wordsOf(part, lang)) { if (CJK.test(w)) continue; let m = vocab.get(w); if (!m) vocab.set(w, (m = new Map())); let c = m.get(d); if (!c) m.set(d, (c = [0, 0, 0, 0, 0])); c[f]++; } }));

	/** What was typed as one thing: where it was found, how much that is worth, and in how many articles it really stands. */
	interface Term {
		words?: Set<string>; /** longer words that only begin like the typed one; marked when nothing else explains a result */ longer?: Set<string>; piece?: string; look?: RegExp;
		found: Map<number, number>; often: number; loose?: boolean; /** only a similar word was found */ slip?: boolean; /** a single character next to a longer word: helps to sort, proves nothing */ alone?: boolean;
	}
	const gain = (c: number[], l: number) => Math.max(...c.map((n, f) => (n ? WEIGHT[f] : 0))) * l + Math.min(c[4], 5) * 0.15 * l;
	/** Looks through all articles for something that is more than a word. */
	const count = (times: (t: string) => number) => { const found = new Map<number, number>(); docs.forEach((parts, d) => { const c = parts.map(times); if (c.some(Boolean)) found.set(d, gain(c, 1)); }); return found; };
	const known = new Map<string, Term>();
	const near = (w: string) => (lang === 'uk' ? w.replace(/и/g, 'і') : w);   // «и» and «і» are easily mixed up: «гистограма» finds «гістограма»
	function word(typed: string, last: boolean): Term {
		const key = `${typed}${last ? '…' : ''}`, had = known.get(key);
		if (had) return had;
		const found = new Map<number, number>(), words = new Set<string>(), longer = new Set<string>(), long = typed.length > 2 && !small.has(typed);
		let often = 0, slip = false;
		const take = (test: (w: string) => number, mark = words) => { for (const [w, m] of vocab) { const l = test(w); if (!l) continue; mark.add(w); for (const [d, c] of m) found.set(d, Math.max(found.get(d) ?? 0, gain(c, l))); } };
		take((w) => (w === typed ? 1 : long && !small.has(w) && is.same(typed, w) ? 0.85 : 0));
		often = found.size;
		const begins = (w: string) => w.startsWith(typed) && !small.has(w) && !is.other(typed, w);
		if (often && last && typed.length > 5 && !vocab.has(typed)) take((w) => (begins(w) ? 1 : 0));   // Farbte, on the way to Farbtemperatur
		else if (often) { if (long && typed.length > 3 && (last || lang === 'de')) take((w) => (begins(w) && !words.has(w) && w.length - typed.length > 2 ? 0.25 : 0), longer); }
		else if (last ? typed.length > 1 : typed.length > 4 && lang !== 'es' && lang !== 'pt') take((w) => (begins(w) ? (typed.length < 3 ? 0.4 : last ? 0.75 : 0.4) : 0));
		// Belichtung in Überbelichtung: only where the front is a word too
		if (lang === 'de' && typed.length > 4) take((w) => { const i = w.length - typed.length; return i > 2 && w.endsWith(typed) && front(w.slice(0, i)) ? 0.4 : 0; });
		if (!found.size && typed.length > 4) {   // a slip of the finger: the nearest words and their other forms
			let best = typed.length > 6 ? 2 : 1;
			const far = new Map<string, number>(), me = near(typed);
			for (const w of vocab.keys()) { if (w.length < 4 || is.apart(typed, w, true)) continue; const n = slips(me, near(w), best); if (n <= best && (n < 2 || near(w).slice(0, 2) === me.slice(0, 2))) { far.set(w, n); best = n; } }
			const meant = [...far].filter(([, n]) => n === best).map(([w]) => w);
			take((w) => (far.get(w) === best ? 0.5 : best < 2 && !small.has(w) && meant.some((m) => is.same(m, w)) ? 0.45 : 0));
			slip = true;
		}
		const t = { words, longer, found, often: often || found.size, loose: !often, slip };
		known.set(key, t);
		return t;
	}
	const front = (w: string) => /^(uber|unter|gegen|vor|nach|mit|ab|auf|aus|ein|neben)$/.test(w) || [w, w.replace(/(s|n|en|er|es)$/, '')].some((x) => x.length > 2 && vocab.has(x));
	/** whitebalance, Hintergrundunschärfe: two words written as one. Outside German the two have to stand side by side in some article. */
	function halves(typed: string): [string, string] | undefined {
		for (let i = typed.length - 4; i >= 4; i--) {
			const b = typed.slice(i);
			if (!vocab.has(b) || small.has(b)) continue;
			for (const a of [typed.slice(0, i), ...(lang === 'de' ? [typed.slice(0, i).replace(/(s|n|en|er|es)$/, '')] : [])]) if (a.length > 3 && !small.has(a) && (lang === 'de' ? vocab.has(a) || vocab.has(`${a}e`) : has(`${a} ${b}`))) return [a, b];
		}
	}
	/** Stands in a headline, a summary, a name or a heading. */
	const top = (w: string) => [...(vocab.get(w)?.values() ?? [])].some((c) => c[0] || c[1] || c[2] || c[3]);
	/** Crop Faktor, auto focus: one word written as two. Two words that name articles of their own stay two (Blitz Licht). */
	function joined(chunks: string[]) {
		chunks = chunks.map((c) => { const f = fold(c).s, one = f.replace('-', ''); return /^\p{L}{2,}-\p{L}{2,}$/u.test(f) && vocab.has(one) && !has(f) ? one : c; });   // auto-focus
		for (let i = 0; i + 1 < chunks.length; i++) {
			const a = fold(chunks[i]).s, b = fold(chunks[i + 1]).s;
			if (a.length > 1 && b.length > 1 && a.length + b.length > 7 && vocab.has(a + b) && (top(a + b) || !(top(a) && top(b)))) { const look = new RegExp(`(^|[^\\p{L}])${a}[^\\p{L}\\p{N}\\n]{1,2}${b}`, 'u'); if (!docs.some((parts) => parts.some((t) => look.test(t)))) chunks.splice(i, 2, a + b); }
		}
		return chunks;
	}
	/** Schaerfentiefe, ueberbelichtet: a German keyboard was not at hand. */
	const umlaut = (w: string) => {
		if (lang !== 'de' || vocab.has(w) || !/[aou]e/.test(w)) return w;
		const v = w.replace(/([aeq]?)([aou])e/g, (m, p, x) => (p ? m : x));
		return v !== w && (vocab.has(v) || small.has(v) || [...vocab.keys()].some((x) => is.same(v, x) || (v.length > 4 && x.startsWith(v)))) ? v : w;
	};
	const lookFor = (what: string): Term => { const look = new RegExp(`(^|[^\\p{L}\\p{N}])${what}`, 'gu'), found = count((t) => t.match(look)?.length ?? 0); return { look, found, often: found.size }; };
	/** f/2.8, 16:9, AF-C, 50mm, ISO100: pieces that belong together. Between two numbers stands what was typed: 1.8 is not 18, 1/60 is not 160. */
	function together(run: string, last: boolean): Term {
		const ws = [...wordsOf(run, lang)];
		const body = ws.map(([w, from], i) => {
			if (!i) return w;
			const [v, , to] = ws[i - 1], sep = run.slice(to, from);
			return (NUMBER.test(v) && NUMBER.test(w) ? (sep === '.' ? '[.,]' : sep.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&')) : '[^\\p{L}\\p{N}\\n]{0,2}') + w;
		}).join('');
		const t = lookFor(`${body}(?![\\p{L}\\p{N}]|[.,]\\p{N})`);
		return t.found.size || !last || /\p{N}{3}$/u.test(run) ? t : lookFor(body);
	}
	/** A number no article names (f/3.2, 1/320, 200mm): the places with another number of the same kind. */
	const KINDS: [RegExp, string][] = [[/^(f\W?\p{N}|[1-9]\.\p{N}$)/u, 'f/\\p{N}'], [/^1\/\p{N}/u, '1/\\p{N}{2,}'], [/^iso/, 'iso(?!\\p{L})'], [/^\p{N}+\W?(mm|мм)$/u, '\\p{N}+\\s?(mm|мм)(?!\\p{L})'], [/^\p{N}+\W?k$/u, '(\\p{N}+\\s?k(?!\\p{L})|kelvin)'], [/^\p{N}+:\p{N}+$/u, '\\p{N}+:\\p{N}'], [/^[+−-]\p{N}/u, '[+−]\\p{N}']];
	const alike = (run: string): Term => { const kind = KINDS.find(([k]) => k.test(run)); return kind ? lookFor(kind[1]) : { found: new Map(), often: 0 }; };

	/** ブレ in ツブレ, モアレ in コトモアレバ: another word. */
	const inside = new Map<string, string[]>();
	if (lang === 'ja') for (const pair of APART.ja.split(' ')) { const [w, ...x] = pair.split('/').map((y) => fold(y).s); inside.set(w, x); }
	const spots = (t: string, p: string) => {
		const out: number[] = [], not = inside.get(p);
		if (!p) return out;   // a lone accent folds to nothing
		for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + p.length)) if (!not?.some((x) => t.startsWith(x, i - x.indexOf(p)))) out.push(i);
		return out;
	};
	function piece(p: string, ending = false): Term {
		const found = count((t) => spots(t, p).length);
		return !found.size && lang === 'ja' && p.length > (ending ? 2 : 5) && KANA.test(p.at(-1)!) ? piece(p.slice(0, -1), ending) : { piece: p, found, often: found.size };   // ボカス, ボカシ
	}
	/** 暗く is 暗い with another ending. */
	function stem(w: string, ending: boolean): Term {
		const t = piece(w, ending), i = lang === 'ja' && ending && /^[\u3400-\u9fff]+[\u3040-\u30ff]*ク$/.test(w) ? piece(`${w.slice(0, -1)}イ`) : undefined;
		if (!i?.found.size) return t;
		const found = new Map(t.found);
		for (const [d, g] of i.found) found.set(d, Math.max(found.get(d) ?? 0, g * 0.85));
		return { ...t, found, often: found.size };
	}
	const has = (p: string) => docs.some((d) => d.some((t) => t.includes(p))), named = (p: string) => docs.some((d) => d.slice(0, 4).some((t) => t.includes(p)));
	const kanas = new Set(docs.flatMap((d) => d.slice(0, 4).flatMap((t) => t.match(/[ァ-ヺー]{6,}/g) ?? [])));
	const cut = 'Segmenter' in Intl ? new Intl.Segmenter(lang, { granularity: 'word' }) : undefined;
	/** Japanese and Chinese have no spaces. What stands in a headline or a name as typed is one word; otherwise the browser cuts the text into words. */
	function han(run: string, add: (w: string, t: Term) => void) {
		const whole = fold(run).s;
		if (whole.length > 1 && !small.has(whole) && named(whole)) return add(whole, piece(whole));
		if (lang === 'ja' && /^[ァ-ヺー]{6,}$/.test(whole) && !has(whole)) { const w = [...kanas].find((k) => slips(whole, k, 1) < 2); if (w) return add(w, { ...piece(w), slip: true }); }   // シャタースピード
		const raw = cut ? [...cut.segment(run)].map((x) => x.segment) : [...run];
		for (let i = 0; i + 1 < raw.length; i++) {   // ド|ローン is one word nobody wrote about, レンズ|フレア are two the handbook knows
			let n = 1;
			while (i + n < raw.length && /^[ァ-ヺー]+$/.test(raw[i]) && /^[ァ-ヺー]+$/.test(raw[i + n])) n++;
			const some = raw.slice(i, i + n), one = some.join('');
			if (n > 1 && (has(one) || !some.every((x) => x.length > 1 && named(fold(x).s)))) raw.splice(i, n, one); else i += n - 1;
		}
		const parts = raw.map((x) => fold(x).s), soft = new Set(raw.filter((x) => /[ぁ-ゖ]$/.test(x)).map((x) => fold(x).s));   // soft: ends in hiragana, so the ending may change
		for (let i = 0; i < parts.length; i++) {   // 明|る|さ, 抓|拍: what stands in a headline or a name is one word
			if (parts[i].length > 1 || KANA.test(parts[i])) continue;
			for (let k = Math.min(3, parts.length - i); k > 1; k--) {
				const some = parts.slice(i, i + k), end = some.at(-1)!;
				if ((lang === 'zh' ? some.every((x, n) => x.length === 1 && (!small.has(x) || (n > 0 && x === '拍'))) : some.slice(1).every((x) => KANAS.test(x)) && !small.has(end)) && named(some.join(''))) { parts.splice(i, k, some.join('')); break; }
			}
		}
		let some: string[] = [];
		const close = () => {   // words between two small ones
			const group = some; some = [];
			if (!group.length) return;
			const all = group.join('');
			if (group.length > 1 && named(all)) return add(all, piece(all));
			for (let i = 0; i < group.length; i++) {   // さん|ぶん|かつ: one word the browser does not know
				let n = 0;
				while (i + n < group.length && KANAS.test(group[i + n])) n++;
				const one = group.slice(i, i + n), w = one.join('');
				if (n > 1 && one.some((x) => x.length < 3) && (has(w) || (n > 2 && one.every((x) => x.length < 3)))) group.splice(i, n, w);
			}
			for (let i = 0; i < group.length; i++) {   // single characters belong to their neighbours: 过 + 曝, 自 + 撮 + リ
				let j = i, w = group[i];
				while (group[i].length === 1 && j + 1 < group.length && group[j + 1].length === 1) w += group[++j];
				if (j > i && !has(w)) {   // 噪点多, 修图先调: the longest pieces that some article has
					let any = false;
					for (let a = 0; a < w.length - 1; a++) for (let b = w.length; b > a + 1; b--) if (has(w.slice(a, b))) { add(w.slice(a, b), piece(w.slice(a, b))); any = true; a = b - 1; break; }
					if (!any) add(w, piece(w));
				} else if (w.length === 1 && group.length > 1) {
					const pair = i ? group[i - 1] + w : w + group[i + 1];
					if (pair.length > 2 && has(pair)) add(pair, stem(pair, true)); else if (!KANA.test(w)) add(w, { ...piece(w), alone: true });
				} else if (!KANA.test(w)) add(w, stem(w, soft.has(w)));
				i = j;
			}
		};
		for (const p of parts) if (small.has(p)) { close(); add(p, piece(p)); } else some.push(p);
		close();
	}
	/** The typed words, and how many of them no article knows. */
	function terms(text: string) {
		const out: { w: string; t: Term }[] = [], add = (w: string, t: Term) => { if (!out.some((o) => o.w === w)) out.push({ w, t }); };
		const chunks = joined(text.split(' ').filter(Boolean));
		chunks.forEach((chunk, n) => {
			const last = n === chunks.length - 1, runs = chunk.match(new RegExp(`${CJK.source}+|(?:(?!${CJK.source}).)+`, 'gu')) ?? [];
			for (const run of runs) {
				if (CJK.test(run)) { han(run, add); continue; }
				const f = fold(run).s;
				let ws = tokens(f).map(umlaut);
				if (/^[+−-]\p{N}+$/u.test(f)) { add(f, alike(f)); continue; }
				if (ws.length > 1 && !ws.every((w) => small.has(w)) && ws.some((w) => w.length < 3 || NUMBER.test(w)) && !(ws.length === 2 && ws[0].length < 3 && small.has(ws[0]) && ws[1].length > 2)) {
					const t = together(f, last);
					if (t.found.size) { add(f, t); continue; }
					if (ws.some((w) => NUMBER.test(w))) { add(f, alike(f)); ws = ws.filter((w) => /^\p{L}{4,}$/u.test(w)); }   // never the single digits
				}
				ws.forEach((w, i) => {
					const t = word(w, last && i === ws.length - 1), two = t.loose && w.length > 8 && ![...(t.words ?? [])].some((x) => x.startsWith(w)) ? halves(w) : undefined;
					if (two) for (const h of two) add(h, word(h, false)); else add(w, t);
				});
			}
		});
		const found = out.filter((o) => o.t.found.size), big = found.filter((o) => !small.has(o.w) && !(out.length > 1 && /^\p{N}$/u.test(o.w))), lost = out.filter((o) => !o.t.found.size && !small.has(o.w)).length;
		return { list: (big.length || lost ? big : found).map((o) => o.t), lost };
	}
	/** The words found in a text, as [from, to] places in it. */
	function places(text: string, list: Term[], f = fold(text), ws = [...wordsOf(f.s, lang)]) {
		const out: [number, number][] = [];
		for (const [w, a, b] of ws) if (list.some((t) => t.words?.has(w))) out.push([f.at[a], f.at[b]]);
		for (const { piece: p, look } of list) {
			if (p) for (const i of spots(f.s, p)) out.push([f.at[i], f.at[i + p.length]]);
			if (look) for (const m of f.s.matchAll(look)) out.push([f.at[m.index + m[1].length], f.at[m.index + m[0].length]]);
		}
		return out.sort((x, y) => x[0] - y[0]).reduce<[number, number][]>((o, x) => { const l = o.at(-1); if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else o.push([...x]); return o; }, []);
	}
	/** Is this name what was typed? Small words do not count: "what is exposure" is "Exposure". */
	function same(name: string, typed: string, list: Term[]) {
		if (name === typed) return true;
		if (CJK.test(name)) return false;
		const ws = telling(tokens(name));
		return ws.length === list.length && ws.every((w, i) => list[i].words?.has(w));
	}
	function find(query: string) {
		const asked = clean(query), typed = fold(asked).s, { list, lost } = terms(asked), none = { hits: [] as Hit[], marks: () => [] as [number, number][], similar: false };
		if (!list.length || ABSENT[lang]?.test(typed)) return none;
		// a word that most articles have ("photo", "the") says little, a rare one says a lot; a similar word says less than one that was found
		const say = list.map((t) => (Math.log(1 + N / t.often) - 0.6) * (t.slip && list.some((o) => !o.slip) ? 0.5 : 1)), strong = say.some((s) => s > 0.5);
		// "wedding photo", "lens for a beginner": with an unknown word the others have to be the subject of some article.
		// A rare word is enough for a list. With a common one only the articles about it are shown, and the page says that the search as a whole found nothing.
		const about = (i: number) => (list[i].alone ? 0 : Math.max(...list[i].found.values())), partly = lost > 0 && !list.some((_, i) => say[i] > 1 && about(i) >= 2.5);
		if (partly && !list.some((_, i) => say[i] > 0.5 && about(i) >= 5)) return none;
		if (!lost && list.some((t) => t.slip) && list.some((t, i) => !t.slip && say[i] > 0.5) && !list.some((_, i) => say[i] > 0.5 && about(i) >= 2.5)) return none;
		const weigh = say.map((s) => (s > 0.5 || !strong ? s : 0)), all = weigh.reduce((a, b) => a + b, 0);
		let seen: { d: number; score: number; share: number; named: boolean }[] = [];
		for (let d = 0; d < N; d++) {
			let score = 0, share = 0, top = false;
			list.forEach((t, i) => { const g = t.found.get(d); if (g) { score += g * say[i]; share += weigh[i]; top ||= weigh[i] > 0 && g >= 5; } });
			if (!score) continue;
			const names = called[d];
			if (heads[d].some((h) => same(h, typed, list))) score *= heads[d].includes(typed) ? 5 : 3;
			else if (names.some((n) => same(n, typed, list))) score *= list.length > 1 || typed.includes(' ') || CJK.test(typed) ? 2 : 1.3;
			else if (((typed.length > 3 && typed.includes(' ')) || (CJK.test(typed) && typed.length > 1)) && [heads[d][1], ...names].some((n) => n.includes(typed))) score *= 1.6;
			seen.push({ d, score: score * (share / all), share: share / all, named: top });
		}
		if (partly || (!strong && seen.some((x) => x.named))) seen = seen.filter((x) => x.named);   // "camera": the articles about it, without the 60 that only say the word
		const most = Math.max(...seen.map((x) => x.share)), best = Math.max(...seen.map((x) => x.score));
		const clear = list.filter((_, i) => list.length === 1 || say[i] > 0.5 || !strong), longer = clear.map((t) => (t.longer?.size ? { ...t, words: t.longer } : t));
		const marks = (text: string) => { const p = places(text, clear); return p.length ? p : places(text, longer); };
		const hits = seen.filter((x) => x.score > 0 && (x.share >= most * (list.length < 3 ? 0.99 : 0.7) || (x.named && x.score > best * 0.15))).sort((a, b) => b.score - a.score || a.d - b.d).map(({ d, score }): Hit => {
			const row = rows[d];
			return { row, score, get quote() { return marks(`${row[1]}\n${row[2]}`).length ? undefined : quote(row[5], clear) ?? quote(row[5], longer); } };
		});
		return { hits, marks, similar: partly || clear.every((t) => t.slip) || (lost > 0 && !seen.some((x) => x.named)) };
	}
	/** Sentences: not cut after an initial (J. A. van), nor in German and Polish after a number (19. Jahrhundert). */
	const sentences = (line: string) => line.replace(/([.?!])\s+(?=\p{Lu})|([。？])/gu, (m, a, b, i) => (b ? `${b}\n` : /(^|[^\p{L}\p{N}])\p{Lu}$/u.test(line.slice(Math.max(0, i - 3), i)) || ((lang === 'de' || lang === 'pl') && /\d$/.test(line.slice(0, i))) ? m : `${a}\n`)).split('\n').filter(Boolean);
	/** The sentence with the most telling words, cut to about 160 characters around them. A very short one brings the next along. */
	function quote(text: string, list: Term[]) {
		const cjk = lang === 'ja' || lang === 'zh', little = cjk ? 16 : 45;
		let top = 0, best = '';
		for (const line of text.split('\n')) {
			const s = sentences(line);
			s.forEach((x, i) => {
				const f = fold(x), ws = [...wordsOf(f.s, lang)], n = list.reduce((sum, t) => sum + (places(x, [t], f, ws).length ? Math.log(1 + N / t.often) : 0), 0);
				if (n > top) { top = n; best = x; for (let j = i + 1; best.length < little && j < s.length; j++) best += (cjk ? '' : ' ') + s[j]; best = best.trim(); }
			});
		}
		if (best.length <= 170) return best || undefined;
		const [from] = places(best, list)[0];
		let a = Math.max(0, from - 60), b = Math.min(best.length, a + 160);
		if (!cjk) { if (a) a = best.indexOf(' ', a) + 1; if (b < best.length) b = best.lastIndexOf(' ', b); }
		return `${a ? '… ' : ''}${best.slice(a, b).trim()}${b < best.length ? ' …' : ''}`;
	}
	return find;
}
