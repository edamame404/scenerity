// The effect each album's tile wears on the home page and on the street photography index. An album missing here stays plain.
import type { ViewId } from './view-modes';

export const ALBUM_EFFECTS: Record<string, ViewId> = {
	'low-sun-on-the-water': 'led', vienna: 'fluted', 'day-in-bratislava': 'specimen',
	tuscany: 'stipple', 'cote-d-azur': 'specimen', malaga: 'braille',
	barcelona: 'specimen', rome: 'glossary', warsaw: 'dither',
	'occupied-childhood': 'neon', lviv: 'fluted', 'dolomites-venice-milan': 'specimen',
};

/** The album a tile links to, from its href: the last part of /street-photography/<album>/. */
export const albumOf = (el: Element) => (el.closest('a.tile')?.getAttribute('href') || '').split('/').filter(Boolean).pop() || '';
