// The search field of the handbook (components/handbook/Find.astro). The matching is in handbook-match.ts.
import { finder, type Row } from './handbook-match.ts';

const form = document.querySelector<HTMLFormElement>('.hb-find');
if (form) {
	form.onsubmit = null;
	const input = form.querySelector('input')!, clear = form.querySelector('button')!, home = form.dataset.home!;
	const results = document.getElementById('hb-results'), word = (k: string, n: number, q: string) => form.dataset[k]!.replace(/\{(n|q)\}/g, (_, x) => (x === 'n' ? String(n) : q));
	const typed = () => input.value.trim();
	const show = () => { clear.hidden = !input.value; input.defaultValue = input.value; };

	if (!results) {   // an article: the results are on the front page
		form.addEventListener('submit', (e) => { e.preventDefault(); if (typed()) location.href = `${home}#q=${encodeURIComponent(typed())}`; });
		input.addEventListener('input', show);
		clear.addEventListener('click', () => { input.value = ''; show(); input.focus(); });
		show();
	} else {
		const lang = document.documentElement.lang.split('-')[0], FIRST = 12, root = document.documentElement.classList;
		const list = results.querySelector<HTMLElement>('.grid')!, title = results.querySelector('h2')!, found = document.getElementById('hb-found')!, said = document.getElementById('hb-said')!, more = results.querySelector('button')!;
		const rest = document.querySelectorAll<HTMLElement>('.hb-chapter, .hb-chapters');
		const tiles = new Map([...document.querySelectorAll<HTMLAnchorElement>('.hb-chapter .tile')].map((t) => [t.pathname.split('/').at(-2)!, t]));
		const inside = (t: HTMLElement, q: string) => t.querySelector(q)!.textContent!;
		// headlines and summaries are on the page already; the texts and other names follow once somebody uses the field
		let find = finder([...tiles].map(([slug, t]): Row => [slug, inside(t, 'h3'), inside(t, 'p'), '', '', '']), lang);
		let texts: 'none' | 'coming' | 'here' | 'failed' = 'none', tried = -1e9, all = false, open = false;   // open: results are on the page
		async function load() {
			if (texts === 'coming' || texts === 'here' || performance.now() - tried < 10000) return;
			texts = 'coming'; tried = performance.now();
			try {
				const r = await fetch(`${home}search.json`, { signal: AbortSignal.timeout?.(15000) });
				if (!r.ok) throw r.status;
				find = finder(((await r.json()) as Row[]).filter((x) => tiles.has(x[0])), lang);
				texts = 'here';
			} catch { texts = 'failed'; }
			if (typed()) draw(writing);
			const y = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'back_forward' && history.state?.hb?.y;   // back from an article: the same results at the same place
			if (y && typed() && !moved) scrollTo(0, y);
			root.remove('hb-asked');
			if ((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'navigate' && open && !moved && results!.getBoundingClientRect().top > innerHeight - 160) form!.scrollIntoView();
		}
		let moved = false, kept = '', shown = '';   // kept: the search that stands in the address
		for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => { moved = true; }, { once: true, passive: true });
		/** Keeps the search in the address, so that a reload and Back return to it. */
		const address = (place = false) => {
			const q = typed(), hash = q ? `#q=${encodeURIComponent(q)}` : location.hash.startsWith('#q=') ? '' : location.hash;
			kept = q;
			const state = q ? { ...history.state, hb: { all, y: place ? scrollY : 0 } } : history.state;
			if (place || hash !== location.hash || (q && history.state?.hb?.all !== all)) history.replaceState(state, '', location.pathname + location.search + hash);
		};
		const marked = (el: Element, text: string, marks: [number, number][]) => {
			el.textContent = '';
			let at = 0;
			for (const [a, b] of marks) { const m = document.createElement('mark'); m.className = 'hb-hit'; m.textContent = text.slice(a, b); el.append(text.slice(at, a), m); at = b; }
			el.append(text.slice(at));
		};
		let later = 0, pause = 0, writing = false;   // writing: a word is being composed
		function draw(composing = false) {
			const q = typed(), one = [...q.replace(/[^\p{L}\p{N}]/gu, '')], ask = one.length > 1 || /[\u3040-\u30ff\u3400-\u9fff]/.test(one[0] ?? '');   // one letter is not a word yet
			const { hits, marks, similar } = ask ? find(q) : { hits: [], marks: () => [] as [number, number][], similar: false };
			const focus = list.contains(document.activeElement) ? (document.activeElement as HTMLAnchorElement).pathname : '';
			open = hits.length > 0; shown = q;
			show();
			for (const el of rest) el.hidden = open;
			list.replaceChildren(...hits.slice(0, all ? hits.length : FIRST).map(({ row, quote }) => {
				const tile = tiles.get(row[0])!.cloneNode(true) as HTMLElement; tile.querySelector('img')!.alt = '';
				const h = tile.querySelector('h3')!, p = tile.querySelector('p')!;
				marked(h, row[1], marks(row[1]));
				marked(p, row[2], marks(row[2]));
				if (quote) { const s = document.createElement('p'); s.className = 'hb-quote'; marked(s, quote, marks(quote)); p.after(s); }
				return tile;
			}));
			if (focus) [...list.querySelectorAll('a')].find((a) => a.pathname === focus)?.focus({ preventScroll: true });
			results!.hidden = !open;
			more.hidden = all || hits.length <= FIRST;
			more.textContent = word('more', hits.length, q);
			// while the texts are on their way, or a word is being composed, nothing is said about what is missing
			const ready = texts === 'here' || texts === 'failed';
			const first = word(open ? (similar ? 'near' : 'found') : 'none', hits.length, q), cjk = lang === 'ja' || lang === 'zh';
			const line = !ask || !ready || (composing && cjk && (!open || similar)) ? '' : texts !== 'failed' ? first : `${first}${/[.。]$/.test(first) ? '' : cjk ? '。' : '.'}${cjk ? '' : ' '}${form!.dataset.part}`;
			found.textContent = line || (!ask ? '' : ready ? '\u00a0' : '…');
			// for a screen reader the heading of the results says the count, and the hidden line below announces it once
			if (open) found.setAttribute('aria-hidden', 'true'); else found.removeAttribute('aria-hidden');
			title.textContent = line || form!.dataset.title!;
			clearTimeout(later); clearTimeout(pause); said.textContent = '';
			later = window.setTimeout(address, 250);
			pause = window.setTimeout(() => { said.textContent = line; pause = window.setTimeout(() => { said.textContent = ''; }, 5000); }, 800);   // once the typing pauses
		}
		const change = (composing = false) => { all = false; draw(composing); };
		/** Reads the search out of the address. */
		const read = () => {
			let q = '';
			if (location.hash.startsWith('#q=')) try { q = [...decodeURIComponent(location.hash.slice(3))].slice(0, 120).join(''); } catch { /* a broken address */ }
			if (!q && typed() && !kept) return;   // a chapter link that arrives while somebody is typing
			kept = q;
			if (q === typed()) { if (!q) root.remove('hb-asked'); return; }
			input.value = q;
			all = !!q && !!history.state?.hb?.all;
			if (q) load(); else root.remove('hb-asked');
			draw();
			if (!q && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
		};
		let compose = 0;
		input.addEventListener('focus', load);
		input.addEventListener('input', (e) => {
			writing = (e as InputEvent).isComposing; load(); clearTimeout(compose); show();
			if ((e as InputEvent).isComposing) compose = window.setTimeout(() => change(true), 350); else change();
		});
		input.addEventListener('compositionend', () => { writing = false; clearTimeout(compose); if (!open || shown !== typed()) change(); });
		const empty = () => { input.value = ''; change(); };
		input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value && !e.isComposing) { e.preventDefault(); empty(); } });
		clear.addEventListener('click', () => { empty(); input.focus(); });
		more.addEventListener('click', () => { all = true; const n = list.children.length; draw(); clearTimeout(pause); (list.children[n] as HTMLElement | undefined)?.focus(); });
		form.addEventListener('submit', (e) => {
			e.preventDefault();
			if (!typed()) return;
			if (matchMedia('(pointer: coarse)').matches) input.blur();   // puts the phone's keyboard away
			const top = results.getBoundingClientRect().top;
			if (open && (top < 60 || top > innerHeight - 160)) form.scrollIntoView();
		});
		document.addEventListener('click', (e) => { if (open && (e.target as Element).closest?.('a')) { clearTimeout(later); address(true); } }, true);
		addEventListener('hashchange', read);
		if (typed()) { load(); draw(); } else read();   // words the browser kept in the field
	}
}
