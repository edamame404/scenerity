// View modes for the photo viewer. "original" is the plain photo (the site as it always was); every other mode
// draws the open photo through the ASCII studio engine (src/lib/ascii-studio.ts) with the look below.
// The header and the viewer bar both list these; the choice is kept in localStorage under 'view'.
import type { Look } from '../lib/ascii-studio';

export type ViewId = 'original' | 'ascii' | 'braille' | 'led' | 'stipple' | 'neon' | 'halftone' | 'lines' | 'dither' | 'glossary' | 'fluted' | 'specimen';

export interface ViewMode { id: ViewId; en: string; uk: string; look?: Partial<Look> }

const base: Partial<Look> = { source: 'photo', wind: 0, fluted: 0, glow: false, specimen: false, invert: false, seed: 4242 };

export const VIEW_MODES: ViewMode[] = [
	{ id: 'original', en: 'Original', uk: 'Оригінал' },
	{ id: 'ascii', en: 'ASCII', uk: 'ASCII', look: { ...base, style: 'chars', dither: 'bayer4', palette: 'ink', motion: 'shimmer', cell: 9, contrast: 1.3 } },
	{ id: 'braille', en: 'Braille', uk: 'Брайль', look: { ...base, style: 'braille', dither: 'atkinson', palette: 'photo', motion: 'still', cell: 7, contrast: 1.25 } },
	{ id: 'led', en: 'LED matrix', uk: 'LED-матриця', look: { ...base, style: 'led', dither: 'none', palette: 'photo', motion: 'shimmer', cell: 7, contrast: 1.4, glow: true } },
	{ id: 'stipple', en: 'Stippling', uk: 'Пунктир', look: { ...base, style: 'stipple', dither: 'none', palette: 'ink', motion: 'still', cell: 5, contrast: 1.35 } },
	{ id: 'neon', en: 'Neon grid', uk: 'Неонова сітка', look: { ...base, style: 'neon', dither: 'none', palette: 'lime', motion: 'wave', cell: 10, contrast: 1.5, glow: true } },
	{ id: 'halftone', en: 'Halftone', uk: 'Растр', look: { ...base, style: 'dots', dither: 'none', palette: 'ink', motion: 'still', cell: 7, contrast: 1.15 } },
	{ id: 'lines', en: 'Lines', uk: 'Лінії', look: { ...base, style: 'lines', dither: 'none', palette: 'ink', motion: 'still', cell: 6, contrast: 1.2 } },
	{ id: 'dither', en: 'Dither print', uk: 'Дизеринг', look: { ...base, style: 'pixels', dither: 'atkinson', palette: 'dViolet', motion: 'still', cell: 2.5, contrast: 1.1 } },
	{ id: 'glossary', en: 'Glossary letters', uk: 'Літери глосарію', look: { ...base, style: 'words', dither: 'none', palette: 'photo', motion: 'shimmer', cell: 12, contrast: 1.6, glow: true } },
	{ id: 'fluted', en: 'Fluted glass', uk: 'Рифлене скло', look: { ...base, style: 'image', dither: 'none', palette: 'ink', motion: 'still', cell: 10, contrast: 1, fluted: 18 } },
	{ id: 'specimen', en: 'Specimen marks', uk: 'Мітки зразка', look: { ...base, style: 'image', dither: 'none', palette: 'ink', motion: 'still', cell: 10, contrast: 1, specimen: true } },
];

export const VIEW_DEFAULT: ViewId = 'original';
