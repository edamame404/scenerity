// The two small helpers that page.ts has for itself: they make an element or an SVG element.
export type Kid = Node | string | null | false | undefined;
export function el<T extends HTMLElement = HTMLElement>(tag: string, props: Record<string, unknown> = {}, ...kids: Kid[]): T {
	const e = document.createElement(tag);
	for (const [k, v] of Object.entries(props)) {
		if (v === null || v === undefined || v === false) continue;
		if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'class') e.className = String(v); else e.setAttribute(k, v === true ? '' : String(v));
	}
	e.append(...kids.filter((x): x is Node | string => !!x)); return e as T;
}
export function svg(tag: string, props: Record<string, string | number>) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v)); return e; }
/** Draws a part of the page again and gives the keyboard focus back to the button that had it, or to the first one when that button is gone. */
export function refill(box: Element, ...kids: Kid[]) {
	const k = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : null;
	box.replaceChildren(...kids.filter((x): x is Node | string => !!x));
	if (k) (box.querySelector<HTMLElement>(`[data-k="${CSS.escape(k)}"]`) ?? box.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
}
