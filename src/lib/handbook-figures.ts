// The moving parts of the handbook's sample figures (components/handbook/Figure.astro). Native radio buttons, ranges and
// checkboxes carry the state, so the keyboard and screen readers work by themselves; dragging on the photo sets the same range.
for (const fig of document.querySelectorAll<HTMLElement>('[data-hb]')) {
	fig.classList.add('live');
	const lines = fig.querySelector<HTMLInputElement>('.hb-lines input');
	if (lines) { const set = () => fig.classList.toggle('no-lines', !lines.checked); lines.addEventListener('change', set); set(); }

	if (fig.dataset.hb === 'steps') {
		const inputs = [...fig.querySelectorAll<HTMLInputElement>('.hb-steps input')], panels = [...fig.querySelectorAll<HTMLElement>('.hb-step')];
		const set = () => panels.forEach((p, i) => (p.hidden = !inputs[i].checked));
		inputs.forEach((i) => i.addEventListener('change', set));
		set();
		// the other versions load once the figure is on the screen, so that a click shows them at once
		new IntersectionObserver((seen, eye) => { if (seen.some((e) => e.isIntersecting)) { eye.disconnect(); fig.querySelectorAll('img').forEach((i) => (i.loading = 'eager')); } }).observe(fig);
	}

	const range = fig.querySelector<HTMLInputElement>('input[type="range"]');
	if (!range) continue;
	if (fig.dataset.hb === 'compare') {
		const stage = fig.querySelector<HTMLElement>('.hb-compare')!;
		const set = () => { stage.style.setProperty('--at', range.value + '%'); range.setAttribute('aria-valuetext', range.dataset.say!.replace('{n}', range.value)); };
		const to = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); range.value = String(Math.round(((e.clientX - r.left) / r.width) * 100)); set(); };
		let held = false, from: number | null = null;   // `from`: where a finger came down, until it has clearly moved sideways
		// a finger that moves up or down still scrolls the page (touch-action: pan-y), sideways it moves the border
		stage.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; stage.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') to(e); else from = e.clientX; });
		stage.addEventListener('pointermove', (e) => { if (!held || (from !== null && Math.abs(e.clientX - from) < 6)) return; from = null; to(e); });
		stage.addEventListener('pointerup', (e) => { if (held) to(e); held = false; from = null; });
		stage.addEventListener('pointercancel', () => { held = false; from = null; });   // the browser took the finger for scrolling
		range.addEventListener('input', set);
		set();
	} else {
		const stage = fig.querySelector<HTMLElement>('.hb-turn')!, img = stage.querySelector('img')!, out = fig.querySelector('output')!;
		const r = img.width && img.height ? Number(img.getAttribute('width')) / Number(img.getAttribute('height')) : 1.5;
		const locale = document.documentElement.lang;
		const set = () => {
			const deg = Number(range.value), a = (Math.abs(deg) * Math.PI) / 180;
			const grow = Math.cos(a) + Math.sin(a) * Math.max(r, 1 / r);   // just enough to leave no empty corners
			img.style.transform = `rotate(${deg}deg) scale(${grow})`;
			const text = range.dataset.say!.replace('{a}', deg.toLocaleString(locale)).replace('{k}', String(Math.round(100 / (grow * grow))));
			out.textContent = text;
			range.setAttribute('aria-valuetext', text);
		};
		range.addEventListener('input', set);
		fig.querySelector('button')!.addEventListener('click', () => { range.value = '0'; set(); });
		set();
	}
}
