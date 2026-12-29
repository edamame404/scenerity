// The search and the filters over the table of books (components/handbook/Books.astro). Everything happens in the page; nothing typed is sent anywhere.
import type { Row, Words } from './books';
import { esc, FIRST, item, names, PERIODS } from './books-list';
import { BOOK, named, SAYING, TAIL } from './books-names';
import { finder, fold as same, kin, type Row as Line } from './handbook-match';

const root = document.querySelector<HTMLElement>('.hb-books');
if (root) {
	const lang = document.documentElement.lang.split('-')[0], W: Words = JSON.parse(root.dataset.words!), N = names(document.documentElement.lang, W);
	const form = root.querySelector('form')!, input = form.querySelector<HTMLInputElement>('[name=q]')!, clear = form.querySelector<HTMLButtonElement>('.hb-clear')!, list = root.querySelector('ul')!, count = root.querySelector<HTMLElement>('.hb-count')!;
	const more = root.querySelector<HTMLButtonElement>('.next')!, reset = root.querySelector<HTMLButtonElement>('.reset')!, order = root.querySelector<HTMLSelectElement>('[name=order]')!, fold = form.querySelector('details')!;
	const KEYS = ['kind', 'topic', 'lang', 'place', 'time', 'free', 'uk'] as const, STEP = 24;
	type Key = (typeof KEYS)[number];
	// letters without their accents, so that "Prakel" finds "Präkel". Each letter stays one letter, and a mark lands on the right place
	const BARE: Record<string, string> = { ł: 'l', Ł: 'l', ø: 'o', Ø: 'o', đ: 'd', Đ: 'd', ð: 'd', Ð: 'd', ı: 'i' };   // letters that have no accent to take off
	const flat = (t: string) => Array.from(t, (c) => { if (BARE[c]) return BARE[c]; if (c === 'ґ' || c === 'Ґ') return 'г'; const x = c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(); return c === 'й' || c === 'ї' || c === 'Й' || c === 'Ї' ? c.toLowerCase() : x.length === c.length ? x : c; }).join('').replace(/[’ʼ`]/g, "'");
	/** A name with an apostrophe is found without it too: "photographers eye". */
	const two = (t: string) => { const f = flat(t); return /['・＝=·]/.test(f) ? `${f} | ${f.replace(/['・＝=·]/g, '')}` : f; };
	const cjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
	const starts = (hay: string, w: string) => { for (let i = hay.indexOf(w); i >= 0; i = hay.indexOf(w, i + 1)) if (cjk.test(w) || i === 0 || !/[\p{L}\p{N}]/u.test(hay[i - 1])) return true; return false; };
	// "color" and "colour" are one word here, and so are "gray" and "grey", "oeuvre" and "œuvre", "grosse" and "große", and the Ukrainian cities in their cases
	const twins = (w: string) => { const [a, b] = [['colour', 'color'], ['color', 'colour'], ['grey', 'gray'], ['gray', 'grey'], ['харків', 'харков'], ['львів', 'львов'], ['київ', 'києв']].find(([a]) => w.startsWith(a)) ?? []; return [...new Set([w, a ? b + w.slice(a.length) : w, w.replace(/oe/g, 'œ').replace(/ae/g, 'æ'), w.replace(/ss/g, 'ß'), w.replace(/ß/g, 'ss')])]; };
	const saying = new Set(SAYING[lang]?.split(' ')), plain = (t: string) => ` ${t.replace(/[^\p{L}\p{N}']+/gu, ' ').replace(/(^|\s)'+|'+(?=\s|$)/g, '$1').trim()} `;
	/** Every word of the table with the best place it has in each book, so that a word finds its other forms: «війну» finds «війна». */
	const forms = new Map<string, { as: Set<string>; at: Map<Entry, number> }>(), kindred = kin(lang).same;
	const learn = (e: Entry) => [e.title, e.by, e.rest].forEach((t, at) => { for (const [w] of t.matchAll(lang === 'uk' ? /[\p{L}\p{N}]+(?:'\p{L}+)*/gu : /[\p{L}\p{N}]+/gu)) { if (w.length < 4 || cjk.test(w)) continue; const k = same(w).s; let f = forms.get(k); if (!f) forms.set(k, (f = { as: new Set(), at: new Map() })); f.as.add(w); if (!f.at.has(e)) f.at.set(e, at); } });
	const known = new Map<string, { as: string[]; at: Map<Entry, number> }>();
	function kinOf(w: string) {
		const had = known.get(w); if (had) return had;
		const k = same(w).s, out = { as: [] as string[], at: new Map<Entry, number>() };
		if (w.length > 3 && !cjk.test(w)) for (const [x, f] of forms) if (x === k || (x.slice(0, 3) === k.slice(0, 3) && kindred(k, x))) { out.as.push(...f.as); for (const [e, at] of f.at) out.at.set(e, Math.min(at, out.at.get(e) ?? 9)); }
		known.set(w, out); return out;
	}
	/** French and Italian write the article to the word: l'architecture, sull'arte. */
	const short = (w: string) => (lang === 'fr' ? w.replace(/^(l|d|qu|j|n|s|c|m|t)'(?=..)/, '') : lang === 'it' ? w.replace(/^(l|d|c|un|dell|sull|all|nell|dall|quell)'(?=..)/, '') : w);
	interface Entry { r: Row; title: string; by: string; rest: string; has: Record<Key, string[]> }
	let guess: ReturnType<typeof finder> | undefined, all: Entry[] = [], shown = FIRST, state: 'none' | 'coming' | 'here' = 'none', timer = 0;

	const value = (k: Key | 'q') => { const e = form.elements.namedItem(k); return e instanceof HTMLInputElement && e.type === 'checkbox' ? (e.checked ? '1' : '') : (e as RadioNodeList | HTMLSelectElement | null)?.value ?? ''; };
	// the kinds are asked one by one: setting an empty value on the group would choose none of them
	const set = (k: Key | 'q', v: string) => { const e = form.elements.namedItem(k); if (e instanceof RadioNodeList) { const l = Array.from(e) as HTMLInputElement[]; (l.find((r) => r.value === v) ?? l[0]).checked = true; } else if (e instanceof HTMLInputElement && e.type === 'checkbox') e.checked = v === '1'; else if (e) (e as HTMLInputElement | HTMLSelectElement).value = v; };
	const picked = () => Object.fromEntries(KEYS.map((k) => [k, value(k)])) as Record<Key, string>;
	const period = (y: number) => { const p = y && PERIODS.find(([a, b]) => y >= a && y <= b); return p ? [String(p[0])] : []; };

	async function load() {
		if (state !== 'none') return;
		state = 'coming';
		try {
			const a = await fetch(root!.dataset.src!); if (!a.ok) throw a.status;
			const sort = new Intl.Collator('en', { sensitivity: 'base', numeric: true }), bare = (t: string) => t.replace(/^[^\p{L}\p{N}]+/u, '');
			all = ((await a.json()) as Row[]).sort((x, y) => sort.compare(bare(x[1]), bare(y[1]))).map((r) => ({
				r, title: two(r[1]), by: two(`${r[2]} ${named(r[2])}`), rest: flat([r[11], r[6], r[16], r[3], ...r[9].map((t) => `${W.topics[t as keyof Words['topics']]} ${(W.also as Record<string, string>)[t] ?? ''}`), ...r[10].map(N.place), ...r[7].map(N.language)].join(' | ')),
				has: { kind: [r[8]], topic: r[9], lang: r[16] && !r[7].includes('uk') ? [...r[7], 'uk'] : r[7], place: r[10], time: period(r[3]), free: r[14] ? ['1'] : [], uk: r[16] || r[7].includes('uk') ? ['1'] : [] },
			}));
			all.forEach(learn); state = 'here'; draw();
		} catch { state = 'none'; if (asked()) count.textContent = W.failed; }
	}
	const asked = () => !!input.value.trim() || KEYS.some((k) => value(k)) || order.value !== 'title' || shown > FIRST;
	const fits = (e: Entry, p: Record<Key, string>, but?: Key) => KEYS.every((k) => k === but || !p[k] || e.has[k].includes(p[k]));

	function draw(focus = -1) {
		clear.hidden = !input.value; input.defaultValue = input.value;   // Safari empties a field when a page comes back from memory
		const p = picked(), q = flat(input.value.trim()).replace(/(^|\s)b ?[&/] ?w(?=\s|$)/g, '$1black white'), typed = q.replace(TAIL[lang] ?? /^$/, '').trim() || q, words = (typed.match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) ?? []).map(short).map(twins);
		const n = KEYS.filter((k) => p[k]).length, s = fold.querySelector('summary')!; s.textContent = n ? `${W.filters} (${n})` : W.filters;
		reset.hidden = !q && !n && order.value === 'title';
		address(p);
		if (state !== 'here') { if (asked()) { count.textContent = W.loading; load(); } return; }
		// where a word stands: the title counts first, then the author, then the rest. In the title, what was typed comes before the same words in another order.
		// Words like "about" count only when nothing else was typed: a book about light need not say "book"
		const plus = state === 'here' ? words.map((w) => kinOf(w[0])) : [];
		const only = words.every((w) => saying.has(w[0])), telling = only ? words : words.filter((w) => !saying.has(w[0]));
		const whole = plain(q), full = ['', ' the', ' a', ' an'].map((x) => x + whole), core = plain(telling.map((w) => w[0]).join(' '));
		const place = (e: Entry) => {
			let far = 0;
			for (const w of telling) { const i = [e.title, e.by, e.rest].findIndex((t) => w.some((x) => starts(t, x))), k = plus[words.indexOf(w)].at.get(e) ?? 9, at = i < 0 ? k : Math.min(i, k); if (at > 2) return -1; far = Math.max(far, at); }
			if (far || !words.length) return far;
			const parts = e.title.split('|').map(plain);   // a title with an apostrophe stands here twice
			return parts.some((x) => full.includes(x)) ? 0 : e.title.split(/[:;/()|]/).some((x) => full.includes(plain(x))) ? 0.1 : parts.some((x) => x.includes(whole)) ? 0.3 : parts.some((x) => x.includes(core)) ? 0.4 : 0.6;
		};
		let said = all.map((e) => ({ e, at: place(e) })).filter((x) => x.at >= 0);
		// no book has all the words: the search of the handbook knows endings and slips of the finger, and the count says that these books only come close
		const near = !said.length;
		if (near) {
			guess ??= finder(all.map(({ r, rest }) => [String(r[0]), r[1], `${r[2]} ${named(r[2])}`, '', rest, ''] as Line), lang);
			const at = new Map(guess(input.value.replace(BOOK, ' ').trim() || input.value).hits.map((h, i) => [h.row[0], i]));
			// letters of the Japanese syllabary alone fit almost everything: a longer piece of what was typed has to be there
			const kana = /^[\u3040-\u30ff]+$/.test(q), size = Math.max(3, Math.ceil(q.length / 2)), pieces = kana ? Array.from({ length: Math.max(0, q.length - size + 1) }, (_, i) => same(q.slice(i, i + size)).s) : [];
			said = all.filter((e) => at.has(String(e.r[0])) && (!kana || pieces.some((x) => same(`${e.title} ${e.by} ${e.rest}`).s.includes(x)))).map((e) => ({ e, at: at.get(String(e.r[0]))! }));
		}
		const hits = said.filter((x) => fits(x.e, p)), y = (e: Entry) => e.r[3];
		const by = { title: () => 0, new: (a: Entry, b: Entry) => (y(b) || -1) - (y(a) || -1), old: (a: Entry, b: Entry) => (y(a) || 9999) - (y(b) || 9999), lists: (a: Entry, b: Entry) => b.r[13] - a.r[13] }[order.value] ?? (() => 0);
		hits.sort((a, b) => (order.value === 'title' ? a.at - b.at : 0) || by(a.e, b.e));
		// each choice says how many books it would leave
		for (const k of KEYS) {
			const n = new Map<string, number>(); let sum = 0;
			for (const { e } of said) if (fits(e, p, k)) { sum++; for (const v of e.has[k]) n.set(v, (n.get(v) ?? 0) + 1); }
			for (const o of form.querySelectorAll<HTMLOptionElement | HTMLInputElement>(`select[name=${k}] option, input[name=${k}]`)) {
				const v = o instanceof HTMLInputElement && o.type === 'checkbox' ? '1' : o.value, m = v ? n.get(v) ?? 0 : sum, label = o instanceof HTMLOptionElement ? o : o.nextElementSibling as HTMLElement;
				label.dataset.name ??= label.textContent!; label.textContent = o instanceof HTMLOptionElement && v && v === p[k] ? label.dataset.name! : `${label.dataset.name} (${N.number(m)})`;   // the chosen one without its number: the count says it, and the name needs the room
				o.disabled = !m && v !== p[k] && !!v; o.closest('label.hb-chip')?.classList.toggle('off', o.disabled);
			}
		}
		const heads = words.flat(), entire = new Set(plus.flatMap((x) => x.as));
		const mark = (t: string) => { if (!words.length) return esc(t); const f = flat(t); let out = '', at = 0; for (let i = 0; i < t.length;) { const first = i === 0 || !/[\p{L}\p{N}]/u.test(f[i - 1]), full = first ? /^[\p{L}\p{N}]+/u.exec(f.slice(i, i + 40))?.[0] ?? '' : '', w = entire.has(full) ? full : heads.filter((w) => f.startsWith(w, i) && (cjk.test(w) || first)).sort((a, b) => b.length - a.length)[0]; if (w) { out += `${esc(t.slice(at, i))}<mark class="hb-hit">${esc(t.slice(i, i + w.length))}</mark>`; i += w.length; at = i; } else i++; } return out + esc(t.slice(at)); };
		list.innerHTML = hits.slice(0, shown).map((x) => item(x.e.r, N, mark)).join('');
		more.hidden = hits.length <= shown;
		const line = hits.length ? (near ? W.near : W.found).replace('{n}', N.number(hits.length)) : W.none;
		if (count.textContent !== line) count.textContent = line;
		if (focus >= 0) { const h = list.children[focus]?.querySelector('h3'); h?.setAttribute('tabindex', '-1'); h?.focus({ preventScroll: true }); }
	}
	/** The choices stand in the address, so that a reload, Back and a sent link return to them. */
	const PRE = '#books:';
	function address(p: Record<Key, string>) {
		const u = new URLSearchParams(); if (input.value.trim()) u.set('q', input.value.trim()); for (const k of KEYS) if (p[k]) u.set(k, p[k]); if (order.value !== 'title') u.set('order', order.value);
		const now = u.toString() ? PRE + u : location.hash.startsWith(PRE) ? '' : location.hash;
		if (now !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + now);
	}
	function fromAddress() { if (!location.hash.startsWith(PRE)) return false; const u = new URLSearchParams(location.hash.slice(PRE.length)); set('q', u.get('q') ?? ''); for (const k of KEYS) set(k, u.get(k) ?? ''); order.value = u.get('order') ?? 'title'; if (!order.value) order.value = 'title'; return true; }

	const top = root.querySelector<HTMLElement>('.line')!;
	// the filters stay in sight far down the list; after a new choice the list begins at its top again
	const again = () => { shown = FIRST; draw(); if (top.getBoundingClientRect().top < 0) top.scrollIntoView(); };
	// a phone writes every word as one that is still being composed: it is searched after a pause. Japanese and Chinese wait until the word is finished
	input.addEventListener('input', (e) => { clear.hidden = !input.value; clearTimeout(timer); const open = (e as InputEvent).isComposing; if (open && (lang === 'ja' || lang === 'zh')) return; timer = window.setTimeout(again, open ? 350 : 120); });
	input.addEventListener('compositionend', again);
	const touch = matchMedia('(pointer: coarse)');
	form.addEventListener('submit', () => { if (touch.matches) input.blur(); });   // puts the phone's keyboard away
	form.addEventListener('change', (e) => { if (e.target !== input) again(); });
	order.addEventListener('change', again);
	clear.addEventListener('click', () => { input.value = ''; again(); input.focus(); });
	reset.addEventListener('click', () => { input.value = ''; for (const k of KEYS) set(k, ''); order.value = 'title'; again(); if (!touch.matches) input.focus({ preventScroll: true }); });
	more.addEventListener('click', () => { const at = list.children.length; shown += STEP; draw(at); });
	form.addEventListener('focusin', load, { once: true });
	const small = matchMedia('(max-width: 640px)'), fit = () => { fold.open = !small.matches; }; fit(); small.addEventListener('change', fit);
	if (fromAddress()) { root.scrollIntoView(); draw(); }
	addEventListener('hashchange', (e) => {
		if (fromAddress()) again();
		else if (!location.hash && new URL(e.oldURL).hash.startsWith(PRE)) { set('q', ''); for (const k of KEYS) set(k, ''); order.value = 'title'; again(); }   // Back to the page as it was before
	});
	new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '400px' }).observe(root);
}
