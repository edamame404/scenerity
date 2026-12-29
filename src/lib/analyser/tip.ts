// A short explanation with the rest folded behind one word, so the page stays short and no detail is lost. Safe to import without a page.
/** The short line everyone sees, and the rest, which opens on request. */
export type Tip = [short: string, rest: string];
/** Splits a longer text after its first sentence. */
export function split(text: string): Tip { const m = /^(.{12,}?[.!?])\s+(?=[A-ZА-ЯІЇЄҐ“«])/su.exec(text); return m ? [m[1], text.slice(m[0].length)] : [text, '']; }
const MORE = { en: 'More', uk: 'Докладніше' };
export function tipBox(t: Tip | string, lang: string) {
	const box = document.createElement('div'), p = document.createElement('p'), d = document.createElement('details'), s = document.createElement('summary'), q = document.createElement('p');
	box.className = 'an-tip an-small'; s.textContent = MORE[lang === 'uk' ? 'uk' : 'en']; d.append(s, q); box.append(p, d);
	const set = (v: Tip | string) => { const [a, b] = typeof v === 'string' ? split(v) : v; if (p.textContent !== a) p.textContent = a; if (q.textContent !== b) q.textContent = b; d.hidden = !b; };
	set(t); return { box, p, d, s, set };
}
