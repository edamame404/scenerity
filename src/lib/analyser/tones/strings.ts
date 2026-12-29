// The words of the tone view, English and Ukrainian side by side. Plain words first, the photography term in brackets.
import { percents, type Look } from './tones.ts';

const part = (s: number, p: number, under: string, over: string) => (s > 0 && p === 0 ? `${under} 1%` : s < 1 && p === 100 ? `${over} 99%` : `${p}%`);
const list = (names: string[], s: number[], under: string, over: string) => { const p = percents(s); return names.map((n, i) => `${n} ${part(s[i], p[i], under, over)}`); };
const EN = { two: ['dark', 'light'], three: ['dark', 'middle', 'light'] }, UK = { two: ['темний', 'світлий'], three: ['темний', 'середній', 'світлий'] };
type Split = Exclude<Look, 'photo'>;
/** Brightness in the half steps it is measured in. A whole number could stand on the wrong side of a threshold. */
const half = (v: number) => String(Math.round(v * 2) / 2), comma = (v: number) => half(v).replace('.', ',');

const en = {
	title: 'Light and dark shapes', looks: { photo: 'Photo', two: 'Two tones', three: 'Three tones' } as Record<Look, string>,
	hint: 'This view softens the photo a little and shows it in two or three flat greys (a tonal study, also called notan). Small detail and colour drop out, and the large light and dark shapes stay. Only the large picture on this page changes. The small pictures and a saved crop keep the detail and colour of your photo. When you close this part, the large picture goes back to your photo.',
	cuts: { two: ['Where dark ends and light begins (threshold)'], three: ['Where dark ends and middle begins (lower threshold)', 'Where middle ends and light begins (upper threshold)'] } as Record<Split, string[]>,
	scale: {
		two: 'The slider goes from 0 (black) to 100 (white) and separates the two tones. Moving it to the right gives the dark tone more room, and moving it to the left gives the light tone more room. For every photo it starts at 50.',
		three: 'The sliders go from 0 (black) to 100 (white). Each one separates two neighbouring tones. Moving it to the right gives the darker of the two more room, and moving it to the left gives the lighter one more room. For every photo they start at 33 and 67.',
	} as Record<Split, string>,
	places: { two: 'Set the threshold by a rule', three: 'Set the thresholds by a rule' } as Record<Split, string>, steps: 'Equal parts of the scale', areas: 'The same area for each tone in the whole photo',
	shares: (l: Split, s: number[]) => list(EN[l], s, 'less than', 'more than'),
	inPhoto: 'In the whole photo', inTurned: 'In the rotated photo', inCrop: 'In this crop',
	flat: (lo: number, hi: number) => `Everything here falls into one tone at this setting. After softening, the brightness of the whole photo runs from ${half(lo)} to ${half(hi)}.`,
	one: (v: number) => `After softening, the whole photo has one brightness, about ${half(v)}. No threshold can split it into a darker and a lighter tone.`,
	shot: (l: Split) => `The photo as shot, not rotated or cropped, in ${l} tones.`, chosen: (l: Split) => `With your choices, in ${l} tones.`, cropKey: 'The white frame marks the crop you chose.',
	back: 'The photo is shown in its own colours.', toPress: 'The photo is back in its own colours, so that you can find something grey on it.', opened: 'The tones are read from the photo as it was opened, before any change of white balance, light or colour.',
	toBalance: 'The tones are switched off, so that you can see the white balance on the photo.',
	resting: (name: string, place: string) => `The straight lines are hidden over the tones. The button “${name}” under “${place}” brings them back.`,
	// only one picture lies over the photo at a time; `x` is the name of the reading that was there
	instead: (x: string) => `Switched off: “${x}”. The photo shows either the tones or that measurement, one at a time.`, gone: (x: string) => `The photo is back in its own colours, so that “${x}” can be shown on it. The tones and that measurement are shown one at a time.`,
};
const uk: typeof en = {
	title: 'Світлі й темні форми', looks: { photo: 'Фото', two: 'Два тони', three: 'Три тони' },
	hint: 'Цей вигляд трохи розмиває фото й показує його двома або трьома суцільними відтінками сірого (тональний ескіз, або нотан). Дрібні деталі й кольори зникають, а великі світлі й темні форми залишаються. Змінюється лише велике зображення на цій сторінці. На маленьких зображеннях і у збереженій копії деталі й кольори вашого фото залишаються. Коли ви закриєте цей розділ, велике зображення знову покаже ваше фото.',
	cuts: { two: ['Де закінчується темне й починається світле (поріг)'], three: ['Де закінчується темне й починається середнє (нижній поріг)', 'Де закінчується середнє й починається світле (верхній поріг)'] },
	scale: {
		two: 'Повзунок рухається від 0 (чорне) до 100 (біле) й розділяє два тони. Якщо пересунути його праворуч, більше місця займе темний тон, а якщо ліворуч, то світлий. Для кожного фото він спершу стоїть на 50.',
		three: 'Повзунки рухаються від 0 (чорне) до 100 (біле). Кожен повзунок розділяє два сусідні тони. Якщо пересунути його праворуч, більше місця займе темніший із них, а якщо ліворуч, то світліший. Для кожного фото вони спершу стоять на 33 і 67.',
	},
	places: { two: 'Задати поріг за правилом', three: 'Задати пороги за правилом' }, steps: 'Рівні частини шкали', areas: 'Рівні площі на всьому фото',
	shares: (l, s) => list(UK[l], s, 'менше ніж', 'понад'),
	inPhoto: 'На всьому фото', inTurned: 'На повернутому фото', inCrop: 'В обраному варіанті',
	flat: (lo, hi) => `За такого налаштування все тут потрапляє в один тон. Після розмиття яскравість усього фото лежить у межах від ${comma(lo)} до ${comma(hi)}.`,
	one: (v) => `Після розмиття все фото має однакову яскравість, приблизно ${comma(v)}. Жоден поріг не може розділити його на темніший і світліший тони.`,
	shot: (l) => `Фото як знято, без повороту й обрізання, ${l === 'two' ? 'у двох тонах' : 'у трьох тонах'}.`, chosen: (l) => `Як ви обрали, ${l === 'two' ? 'у двох тонах' : 'у трьох тонах'}.`, cropKey: 'Біла рамка показує обраний вами варіант.',
	back: 'Фото показано у власних кольорах.', toPress: 'Фото знову у власних кольорах, щоб на ньому можна було знайти щось сіре.', opened: 'Тони визначено за фото в тому вигляді, у якому ви його відкрили, до будь-яких змін балансу білого, світла чи кольору.',
	toBalance: 'Тони вимкнено, щоб на фото було видно баланс білого.',
	resting: (name, place) => `Прямі лінії приховано, поки показано тони. Їх знову покаже кнопка «${name}» у групі «${place}».`,
	instead: (x) => `Вимкнено: «${x}». На фото видно або тони, або це вимірювання, по черзі.`, gone: (x) => `Фото знову у власних кольорах, щоб показати на ньому «${x}». Тони й це вимірювання показуються по черзі.`,
};
export type ToneText = typeof en;
export const toneText = (lang: string): ToneText => (lang === 'uk' ? uk : en);
