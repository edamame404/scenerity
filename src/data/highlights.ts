// Words highlighted on the About page: the word in each language and its fill colour (a brand colour, see data/brand.ts).
// The fill sits behind the word; the text itself stays black, or white on the dark violet. '' = no highlight.
// Each word has one colour for the light theme and one for the dark theme.
// In the local preview a small bar on /about/ sets each word's colour for the theme on screen; "Copy highlight colours" gives the list to paste here.
export interface Highlight { key: string; en: string; uk: string; light: string; dark: string }   // a fill per theme

// Rule: a highlight always uses the palest shade of a brand colour, in both themes.
export const HIGHLIGHT_SHADES: { hue: string; shades: [string, string][] }[] = [
	{ hue: 'Lime', shades: [['#efffb3', 'Pale lime']] },
	{ hue: 'Violet', shades: [['#d3c2ff', 'Pale violet']] },
	{ hue: 'Pink', shades: [['#ffe1fa', 'Pale orchid']] },
	{ hue: 'Orange', shades: [['#ffe6a8', 'Pale sunflower']] },
];

export const HIGHLIGHTS: Highlight[] = [
	{ key: 'kristina', en: 'Kristina', uk: 'Христина', light: '#efffb3', dark: '#efffb3' },
	{ key: 'kakhovka', en: 'Kakhovka', uk: 'Каховці', light: '#ffe1fa', dark: '#ffe1fa' },
	{ key: 'odesa', en: 'Odesa', uk: 'Одесі', light: '#ffe1fa', dark: '#ffe1fa' },
	{ key: 'prima', en: 'Canon Prima Mini II', uk: 'Canon Prima Mini II', light: '#ffe6a8', dark: '#ffe6a8' },
	{ key: 'om1', en: 'Olympus OM-1n', uk: 'Olympus OM-1n', light: '#ffe6a8', dark: '#ffe6a8' },
	{ key: 'oprod', en: 'Olympus O-Product', uk: 'Olympus O-Product', light: '#ffe6a8', dark: '#ffe6a8' },
	{ key: 'xt3', en: 'Fujifilm X-T3', uk: 'Fujifilm X-T3', light: '#d3c2ff', dark: '#d3c2ff' },
];
