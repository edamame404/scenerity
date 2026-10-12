export const fmt = (d: Date) => d.toISOString().slice(0, 10).replaceAll('-', '.');
export const pad = (n: number) => String(n).padStart(2, '0');

export const fmtRange = (a: Date, b?: Date) => (b ? `${fmt(a)}-${fmt(b).slice(5)}` : fmt(a));

export const GEAR = {
	camera: ['Olympus OM-1n', 'Olympus O-Product', 'Fujifilm X-T3'],
	lenses: ['Zuiko 50mm f/1.4', 'Zuiko 100mm f/2.8', 'Zuiko 180mm f/2.8', 'Fujinon 18-55mm f/2.8-4'],
	film: ['Kodak Gold 200', 'Kodak Portra 160', 'Kodak Portra 400', 'Kodak Portra 800', 'Ilford HP5 Plus 400'],
} as const;
export const list = (v?: string | string[]) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
