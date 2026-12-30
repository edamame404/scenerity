export const fmt = (d: Date) => d.toISOString().slice(0, 10).replaceAll('-', '.');
export const pad = (n: number) => String(n).padStart(2, '0');

export const fmtRange = (a: Date, b?: Date) => (b ? `${fmt(a)}-${fmt(b).slice(5)}` : fmt(a));

export const GEAR = {
	camera: ['Olympus OM-1n', 'Olympus O-Product', 'Fujifilm X-T3', 'Canon Prima Mini II'],
	lenses: ['Zuiko 50mm f/1.4', 'Zuiko 100mm f/2.8', 'Zuiko 180mm f/2.8', 'Fujinon 18-55mm f/2.8-4', 'Viltrox AF 28mm f/4.5'],
	film: ['Kodak Gold 200', 'Kodak Portra 160', 'Kodak Portra 400', 'Kodak Portra 800', 'Ilford HP5 Plus 400', 'Kodak Double-X'],
} as const;
export const list = (v?: string | string[]) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

import sizes from './data/photo-sizes.json';

export const ratioOf = (id: string, file: string) => {
	const d = (sizes as Record<string, number[]>)[`${id}/${file}`];
	return d ? d[0] / d[1] : 1.5;
};

/** Display order: a portrait cover gets the next portrait photo beside it. */
export function orderPhotos<T extends { file: string }>(id: string, photos: T[]): T[] {
	const out = [...photos];
	const portrait = (f: string) => ratioOf(id, f) < 1;
	if (out.length > 2 && portrait(out[0].file)) {
		const j = out.findIndex((x, k) => k > 0 && portrait(x.file));
		if (j > 1) out.splice(1, 0, ...out.splice(j, 1));
	}
	return out;
}

const uniq = (a: string[]) => [...new Set(a)];

/** A photo's own details; missing ones come from the album when the album has exactly one value. */
export function photoMeta(s: any, p: any) {
	const one = (v: string[]) => (v.length === 1 ? v : []);
	const own = (v: string | string[] | undefined, album: string[]) => (v !== undefined ? list(v) : one(album));
	const anyPlace = s.photos.some((x: any) => x.place);
	return {
		country: p.country ? [p.country] : one(s.countries ?? []),
		city: p.place ? [p.place] : !anyPlace && s.place && !s.place.includes(',') ? [s.place] : [],
		camera: own(p.camera, list(s.camera)),
		lenses: own(p.lenses, list(s.lenses)),
		film: own(p.film, list(s.film)),
		year: [String(p.year ?? new Date(s.date).getUTCFullYear())],
	};
}

/** Everything an album covers: its own fields plus every photo's. */
export function albumMeta(s: any) {
	const m = s.photos.map((p: any) => photoMeta(s, p));
	const all = (k: 'country' | 'city' | 'camera' | 'lenses' | 'film' | 'year', own: string[]) => uniq([...own, ...m.flatMap((x: any) => x[k])]);
	return {
		country: all('country', s.countries ?? []),
		city: all('city', []),
		camera: all('camera', list(s.camera)),
		lenses: all('lenses', list(s.lenses)),
		film: all('film', list(s.film)),
		year: all('year', []),
	};
}
export const metaTags = (m: { country: string[]; city: string[]; camera: string[]; lenses: string[]; film: string[]; year: string[] }) => [...m.country, ...m.city, ...m.camera, ...m.lenses, ...m.film, ...m.year];
