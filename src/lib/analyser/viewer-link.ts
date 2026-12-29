/** The analyser's button in the photo viewer: links it to the photo that is open. */
export function attachAnalyser() {
	const a = document.querySelector<HTMLAnchorElement>('.lb-an'), img = document.getElementById('lb-img'); if (!a || !img) return;
	const page = a.pathname, nth = () => parseInt((document.getElementById('lb-count')?.textContent ?? '').replace(/^\D+/, ''), 10);
	const link = () => {
		const m = (img.getAttribute('src') ?? '').match(/\/photos\/[\w-]+\/[\w-]+(?=-(?:full|tile)\.webp)/), n = nth();
		a.href = m ? `${page}?photo=${m[0]}-full.webp&from=${location.pathname}${n ? `&n=${n}` : ''}` : page;
	};
	new MutationObserver(link).observe(img, { attributes: true, attributeFilter: ['src'] }); link();
	// the album's address remembers the photo, so Back returns to it; the count on screen is final by the time the button is pressed
	a.addEventListener('click', () => { link(); const n = nth(); if (n) history.replaceState(history.state, '', `#${n}`); });
}
