// The words of the sliders of colours.ts, in English and Ukrainian. They are put together from parts, because 30 sliders say the same few things about different colours.
import { BANDS, ZONES, type Band, type BandKnob, type Zone, type ZoneKnob } from './colours.ts';
import type { Words } from './strings.ts';

type All = Record<ZoneKnob | BandKnob, Words>;
const make = (zone: (z: Zone, tint: boolean) => Words, band: (b: Band, i: number, what: 'Hue' | 'Sat' | 'Light') => Words): All => Object.fromEntries([
	...ZONES.flatMap((z) => [[`${z}Warm`, zone(z, false)], [`${z}Tint`, zone(z, true)]]), ...BANDS.flatMap((b, i) => (['Hue', 'Sat', 'Light'] as const).map((w) => [`${b}${w}`, band(b, i, w)])),
]) as All;
const EN = ['Reds', 'Oranges', 'Yellows', 'Greens', 'Blue-greens', 'Blues', 'Purples', 'Pinks'], UK = ['Червоні', 'Помаранчеві', 'Жовті', 'Зелені', 'Бірюзові', 'Сині', 'Фіолетові', 'Рожеві'], next = (list: string[], i: number, by: number) => list[(i + by + list.length) % list.length].toLowerCase();
const enZone = { dark: ['Dark parts', 'the dark parts'], middle: ['Middle parts', 'the parts of middle brightness'], light: ['Bright parts', 'the bright parts'] }, ukZone = { dark: ['Темні місця', 'темних місць'], middle: ['Середні місця', 'місць середньої яскравості'], light: ['Світлі місця', 'світлих місць'] };

export const partWords = {
	en: {
		zones: 'Tint of dark and bright parts', zonesLine: 'White balance changes the tint of the whole photo. These sliders change it separately in the dark, the middle and the bright parts. The parts run into each other softly, so no border shows.',
		bands: 'One colour at a time', bandsLine: 'Choose a colour, and the sliders change only what has this colour in the photo. Neighbouring colours follow a little, so no border shows. Greys stay as they are.', which: 'Colour', names: Object.fromEntries(BANDS.map((b, i) => [b, EN[i]])) as Record<Band, string>, moved: (name: string) => `${name}, changed`,
		controls: make((z, tint) => ({ name: `${enZone[z][0]}: ${tint ? 'tint' : 'warmth'}`, does: `${tint ? 'Adds pink (magenta) to' : 'Makes'} ${enZone[z][1]}${tint ? ' to the right, and green to the left' : ' warmer (more orange) to the right, and cooler (more blue) to the left'}. The brightness stays the same.`, costs: `Everything grey in ${enZone[z][1]} takes on this tint, and skin changes too. Fully black and fully white places stay without colour.` }),
			(_b, i, w) => { const n = EN[i], low = n.toLowerCase(); return w === 'Hue' ? { name: `${n}: shade (hue)`, does: `Moves the ${low} towards the ${next(EN, i, 1)} to the right, and towards the ${next(EN, i, -1)} to the left.`, costs: `Everything with this colour changes, whatever it is. Things that were ${low} and things of the neighbouring colour become harder to tell apart.` }
				: w === 'Sat' ? { name: `${n}: strength`, does: `Makes the ${low} stronger to the right and paler to the left. At −100 pure ${low} turn grey. The brightness stays the same.`, costs: 'Stronger: the most vivid places reach the limit of the file, and shades inside them get lost. Paler: things that stood out by this colour stand out less.' }
				: { name: `${n}: brightness`, does: `Makes only the ${low} lighter or darker. Pale tints change less than strong colours.`, costs: 'Strong numbers make grain (noise) easier to see, and smooth areas such as a sky can show steps (banding) or a border next to other colours.' }; }),
	},
	uk: {
		zones: 'Відтінок темних і світлих місць', zonesLine: 'Баланс білого змінює відтінок усього фото. Ці повзунки змінюють його окремо в темних, середніх і світлих місцях. Переходи між ними плавні, тому межі не видно.',
		bands: 'Кожен колір окремо', bandsLine: 'Оберіть колір, і повзунки змінюватимуть на фото лише те, що має цей колір. Сусідні кольори трохи змінюються разом із ним, тому межі не видно. Сірі місця залишаються як є.', which: 'Колір', names: Object.fromEntries(BANDS.map((b, i) => [b, UK[i]])) as Record<Band, string>, moved: (name: string) => `${name}, змінено`,
		controls: make((z, tint) => ({ name: `${ukZone[z][0]}: ${tint ? 'відтінок' : 'теплота'}`, does: `${tint ? 'Праворуч додає рожевого (пурпурового), ліворуч зеленого' : 'Праворуч додає теплого, помаранчевого відтінку, ліворуч холодного, синього'}. Діє на колір ${ukZone[z][1]}. Яскравість залишається такою самою.`, costs: 'Усе сіре в цих місцях набуває такого відтінку, і колір шкіри теж змінюється. Повністю чорне й повністю біле залишається без кольору.' }),
			(_b, i, w) => { const n = UK[i], low = n.toLowerCase(); return w === 'Hue' ? { name: `${n}: відтінок`, does: `Праворуч ${low} кольори стають ближчими до таких, як ${next(UK, i, 1)}, ліворуч до таких, як ${next(UK, i, -1)}.`, costs: 'Змінюється все, що має цей колір, хоч би що це було. Речі цього й сусіднього кольору стає важче розрізнити.' }
				: w === 'Sat' ? { name: `${n}: насиченість`, does: `Праворуч ${low} кольори стають сильнішими, ліворуч блідішими. На позначці −100 чисті ${low} кольори стають сірими. Яскравість залишається такою самою.`, costs: 'Сильніше: найяскравіші місця доходять до межі файлу, і відтінки в них губляться. Блідіше: речі, які виділялися цим кольором, помітні менше.' }
				: { name: `${n}: яскравість`, does: `Робить світлішими або темнішими лише ${low} кольори. Бліді відтінки змінюються менше, ніж сильні кольори.`, costs: 'За великих чисел помітнішим стає зерно (шум), а на рівних ділянках, наприклад на небі, можуть з’явитися смуги або межа біля інших кольорів.' }; }),
	},
};
