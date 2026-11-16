// Scenerity brand palette: the one place the colours are written down. The brand book (dev page /lab/brand/) reads this.
// The live CSS tokens are in src/styles/global.css (:root and [data-theme='dark']); keep the two in step.
export interface Swatch { name: string; hex: string; token?: string; use: string }

export const light: Swatch[] = [
	{ name: 'Paper', hex: '#fdfaf4', token: '--paper', use: 'Page background, cards, the cream of every print effect' },
	{ name: 'Ink', hex: '#000000', token: '--ink', use: 'Text, rules that need weight, filled buttons' },
	{ name: 'Body ink', hex: '#1f1f1f', token: '--body-ink', use: 'Long text' },
	{ name: 'Mute', hex: '#5a5a5a', token: '--mute', use: 'Labels, captions, the watermark words' },
	{ name: 'Rule', hex: '#cfcfcf', token: '--rule', use: 'Hairlines and tile borders' },
];
export const dark: Swatch[] = [
	{ name: 'Paper', hex: '#000000', token: '--paper', use: 'Page background' },
	{ name: 'Ink', hex: '#ffffff', token: '--ink', use: 'Text and filled buttons' },
	{ name: 'Body ink', hex: '#e8e8e8', token: '--body-ink', use: 'Long text' },
	{ name: 'Mute', hex: '#b0b0b0', token: '--mute', use: 'Labels and captions' },
	{ name: 'Rule', hex: '#333333', token: '--rule', use: 'Hairlines and tile borders' },
];
export const accent: Swatch = { name: 'Electric lime', hex: '#c6ff00', token: '--accent', use: 'The cursor mark, underlines, selected states, the neon grid' };
// the lime family, dark to light: the neon grid runs along it
export const limeRamp: Swatch[] = [
	{ name: 'Lime 900', hex: '#0d3306', use: 'Faintest neon lines' },
	{ name: 'Lime 700', hex: '#1f6b0f', use: 'Neon mid-tones' },
	{ name: 'Fuji green', hex: '#62f53a', use: 'Neon lines, alternate mark colour' },
	{ name: 'Electric lime', hex: '#c6ff00', use: 'The accent itself' },
	{ name: 'Lime 50', hex: '#f4ffd6', use: 'Brightest neon highlights' },
];
// The team: four colours tuned to sit together. All four are fully saturated and bright (no grey, no dark shade in any of them),
// and their hues are spread around the wheel: lime 73°, orange 29°, pink 317°, violet 259°. Lime leads; the other three are for prints.
export const team: Swatch[] = [
	{ name: 'Electric lime', hex: '#c6ff00', use: 'The accent. Interface and effects' },
	{ name: 'Tangerine', hex: '#ff8a1f', use: 'Print ink' },
	{ name: 'Orchid pink', hex: '#ff6ad5', use: 'Print ink' },
	{ name: 'Electric violet', hex: '#7b3dff', use: 'Print ink' },
];
// orange and pink each come in three steps, settled 16 Nov 2026: the deep one (the main ink), a middle, and the lightest
export const shades: { name: string; steps: [string, string, string][] }[] = [
	{ name: 'Orange', steps: [['Tangerine', '#ff8a1f', 'Deep'], ['Bright tangerine', '#ffa81f', 'Middle'], ['Sunflower', '#ffca3a', 'Light']] },
	{ name: 'Pink', steps: [['Orchid pink', '#ff6ad5', 'Deep'], ['Light orchid', '#ff9bf5', 'Middle'], ['Powder orchid', '#ffc2f5', 'Light']] },
];
// colours liked for prints and effects; they stay out of the interface, where lime is the only accent
export const printColours: Swatch[] = [
	{ name: 'Tangerine', hex: '#ff8a1f', use: 'Print ink for effects' },
	{ name: 'Orchid pink', hex: '#ff6ad5', use: 'Print ink for effects' },
	{ name: 'Electric violet', hex: '#7b3dff', use: 'Print ink for effects' },
];
// two-tone pairs for the dither print: [paper, ink]
export const ditherPairs: { name: string; paper: string; ink: string; note: string; current?: boolean }[] = [
	{ name: 'Violet on cream', paper: '#fdfaf4', ink: '#7b3dff', note: 'In use. Sits opposite lime, so the two set each other off', current: true },
	{ name: 'Black on paper', paper: '#fdfaf4', ink: '#000000', note: 'Keeps lime the only colour' },
	{ name: 'Orange on cream', paper: '#fdfaf4', ink: '#ff8a1f', note: 'Warm and bright; a second accent next to lime' },
	{ name: 'Pink on cream', paper: '#fdfaf4', ink: '#ff6ad5', note: 'Bright; a second accent next to lime' },
	{ name: 'Lime on black', paper: '#000000', ink: '#c6ff00', note: 'Loud; one tile at most' },
	{ name: 'Lime on forest', paper: '#0f2b14', ink: '#c6ff00', note: 'A softer lime print' },
	{ name: 'Olive on cream', paper: '#fdfaf4', ink: '#333b0c', note: 'Tonal with lime, low contrast' },
];
export const tileEffects: [string, string][] = [
	['Low Sun on the Water', 'LED matrix'], ['My temporary home in Vienna', 'Fluted glass'], ['Day in Bratislava', 'Specimen marks'],
	['Flamingo gathering in Tuscany', 'Stippling'], ['Summers on the Côte d\'Azur', 'Specimen marks'], ['Malaga with friends', 'Braille'],
	['Barcelona with the Team', 'Specimen marks'], ['First time in Rome', 'Glossary letters'], ['Warsaw', 'Dither print'],
	['Occupied Childhood', 'Neon grid'], ['Lviv', 'Fluted glass'], ['Dolomites, Venice and Milan', 'Specimen marks'],
];
