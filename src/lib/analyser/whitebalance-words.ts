// Every word of the white balance part, in English and Ukrainian. Everyday words first, the photography term in brackets. The page says what was measured and what a change does and costs; the visitor chooses.
import { slidersFor, type between, type Card, type Cost, type LeanReading, type LightReading, type Method, type NoReading, type PressNote, type PressRead, type Source } from './whitebalance.ts';
import type { BalanceSettings } from './shared/balance.ts';
export type Lang = 'en' | 'uk';
/** Whose photo it is: one of the site's own, already edited and published, or one the visitor opened. */
export type FirstVersion = 'site' | 'visitor';
type Compared = ReturnType<typeof between>;

const whole = (v: number) => { const n = Math.round(v); return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); };
const num = (v: number, mark: string, digits = 1) => v.toFixed(digits).replace('.', mark);
const percent = (v: number, mark: string) => (v < 0.001 ? `${num(0.1, mark)}%` : `${num(v * 100, mark, v < 0.1 ? 1 : 0)}%`);
type Colour = 'yellow' | 'blue' | 'green' | 'magenta';
/** Slider places to words. A yellow place needs Warmth below 0, a green one needs Tint above 0. Under 3 steps nothing is named. */
const leans = (s: { temperature: number; tint: number }) => [s.temperature <= -3 ? 'yellow' : s.temperature >= 3 ? 'blue' : null, s.tint >= 3 ? 'green' : s.tint <= -3 ? 'magenta' : null].filter((v): v is Colour => v !== null);
/** Both sliders stand at 0, as the page shows them. */
const zero = (s: { temperature: number; tint: number }) => !Math.round(s.temperature) && !Math.round(s.tint);
/** What the second place has more or less of than the first, on the slider where they differ most. It is the colour the stronger of the two leans to, so it never argues with what is said about each place alone. Only two places that clearly lean to opposite sides are told apart by the side of the second. */
const differ = (a: PressRead, b: PressRead): { colour: Colour; more: boolean } | null => {
	const t = b.sliders.temperature - a.sliders.temperature, n = b.sliders.tint - a.sliders.tint; if (!t && !n) return null;
	const [p, q, below, above]: [number, number, Colour, Colour] = Math.abs(t) >= Math.abs(n) ? [a.sliders.temperature, b.sliders.temperature, 'yellow', 'blue'] : [a.sliders.tint, b.sliders.tint, 'magenta', 'green'];
	const second = Math.abs(q) > Math.abs(p) || (p * q < 0 && Math.abs(q) >= 3); return { colour: (second ? q : p) < 0 ? below : above, more: second };
};
/** The numbers all the ways of measuring gave, from the lowest to the highest. */
const spread = (l: LightReading) => { const v = l.each.map((e) => slidersFor(e.light)), of = (n: number[]): [number, number] => [Math.min(...n), Math.max(...n)]; return { warmth: of(v.map((x) => x.temperature)), tint: of(v.map((x) => x.tint)) }; };
/** Two numbers as a range, or one when both read the same. */
const range = ([lo, hi]: [number, number], from: string, to: string) => (whole(lo) === whole(hi) ? whole(lo) : `${from} ${whole(lo)} ${to} ${whole(hi)}`);

const en = {
	title: 'White balance',
	first: { site: 'As published', visitor: 'As shot' } as Record<FirstVersion, string>,
	/** For a row in a list of photos. `null` gives no words. */
	row: (s: BalanceSettings): string => (s ? 'white balance changed' : ''),
	rowLong: (s: BalanceSettings): string => (s ? `white balance: ${en.places(s)}` : ''),
	/** Where the two sliders stand. */
	places: (s: { temperature: number; tint: number }): string => `Warmth ${whole(s.temperature)}, Tint ${whole(s.tint)}`,
	/** For the file name, between other tags. Plain letters only. `null` gives no tag. */
	fileTag: (s: BalanceSettings): string => (s ? 'white-balance' : ''),
	numbers: { first: { site: 'Light and colour of the photo as published', visitor: 'Light and colour of the photo as shot' } as Record<FirstVersion, string>, chosen: 'Light and colour with the white balance you chose', rest: 'Lines and subjects were measured in the photo as you opened it. White balance does not move them.' },
	colours: { yellow: 'yellow', blue: 'blue', green: 'green', magenta: 'magenta (a purplish pink)' } as Record<Colour, string>,
	press: {
		button: 'Point at something grey', about: 'After you press this button, you can press something in the photo that is grey or white in real life, such as a road, a stone wall or paper. The page then adds a version in which that place is grey, and all other colours move with it. White paper is often slightly blue, and old walls are often slightly yellow. That colour of their own goes into the measurement too.',
		done: (p: PressRead) => {
			const c = leans(p.sliders), none = zero(p.sliders);
			return `The page measured: this place ${c.length ? `leans to ${c.map((v) => en.colours[v]).join(' and ')}` : `is ${none ? 'already ' : ''}grey or very close to it`}. ${!p.sliders.reached ? 'Its colour is so strong that the sliders end before it becomes grey. The colour can come from the light or from the thing itself.' : none ? 'So it adds no version of its own.' : `Warmth ${whole(p.sliders.temperature)} and Tint ${whole(p.sliders.tint)} turn it grey. The version with these colours is under “Versions of the photo” below.`}`;
		},
		/** How far the light may be from it. Nothing is said about a colour that is too strong for the sliders. */
		sure: (p: PressRead) => { const steps = (n: number, name: string) => `${n} ${n === 1 ? 'step' : 'steps'} of ${name}`; return p.sliders.reached ? `The colour of the light itself may be up to about ${steps(p.off.temperature, 'Warmth')} and ${steps(p.off.tint, 'Tint')} away from ${en.places(p.sliders)}, because grain (noise) and the contrast that the camera adds change the measurement. With strong contrast it can be more.` : ''; },
		why: {
			white: 'This place is fully white or almost white, so the file holds no colour of the light here. A slightly darker place on the same thing may still hold it. Nothing was changed.',
			black: 'This place is fully black or almost black, so the file holds no colour of the light here. A lighter place on the same thing may still hold it. Nothing was changed.',
			dark: 'This place is very dark. The few steps of brightness left here are too coarse to measure a colour. Nothing was changed.',
			colourAtLimit: 'One or two of the three colours in the file (red, green, blue) are at their limit here, so their true strength is lost. Nothing was changed.',
			tooSmall: 'The photo is too small to measure a place in it. Nothing was changed.', outside: 'This press was outside the photo. Nothing was changed.', blackAndWhite: 'This photo is black and white, so there is no colour to measure. Nothing was changed.',
		} as Record<NoReading, string>,
		notes: { tooLight: 'Part of this place is fully white or close to it and was left out.', tooDark: 'Part of this place is black and was left out.', uneven: 'The colour changes inside this place, so the measurement is a middle value.', edge: 'The brightness changes a lot inside this place. An edge or a shadow may run through it.' } as Record<PressNote, string>,
	},
	compare: {
		about: 'Two places can be pressed, one after the other, to compare them.',
		done: (a: PressRead, b: PressRead, c: Compared) => { const d = differ(a, b); return c.apart ? `The two places differ${d ? `: place 2 is ${d.more ? 'more' : 'less'} ${en.colours[d.colour]} than place 1` : ''}. This can come from two kinds of light, or from two things with colours of their own.` : 'The two measurements are close, so they support each other. Both can still be off: two things with the same slight colour give the same measurement.'; },
	},
	automatic: {
		button: 'Measure the whole photo', about: 'Eight ways of measuring each guess the colour of the light from the whole photo, and each has its own idea of what is grey. The results become versions in the list below. This takes a moment and starts only when you press.',
		done: (l: LightReading) => { const v = spread(l), n = l.each.length; return `${n === 8 ? 'The eight' : `${n} of the eight`} ways of measuring gave results for Warmth ${range(v.warmth, 'from', 'to')} and for Tint ${range(v.tint, 'from', 'to')}. Results that are nearly the same share one version in the list.`; },
		sure: (l: LightReading) => `The page also works out a range from how far the results of the eight ways lie apart. For this photo it is ${range([l.temperature.lo, l.temperature.hi], 'from', 'to')} for Warmth and ${range([l.tint.lo, l.tint.hi], 'from', 'to')} for Tint. In our test with made-up scenes, the colour of the light was inside such a range in about 8 of 10 scenes. In scenes of mostly one colour, such as sand or a forest, it was outside more often. The least colourful parts are left out of the range, because they always show too little of the colour of the light.`,
		why: 'Edges and fine detail are measured because one large area of a single colour, such as a painted wall, has few of them and so counts for less.',
		none: 'This photo has no colour, or almost everything in it is fully white or black, so there is nothing to measure.',
		where: {
			inEverything: 'Almost everything here leans the same way. This happens in coloured light and also in a place of one colour, such as sand or a yellow wall. The photo alone cannot tell which.',
			inSomeThings: 'Some things here have a strong colour and others stay close to grey.', noLean: 'On average the colours of this photo are close to grey.', cannotTell: 'The page cannot tell whether the colour lies over everything or belongs to some things.',
		} as Record<LeanReading['spread'], string>,
	},
	sources: { average: 'the average colour of the photo', brighterAverage: 'the average colour, with light parts counted more', lightest: 'the lightest parts', edges: 'the average colour at the edges of things', fineEdges: 'the average colour in fine detail', extremes: 'the lightest and the darkest parts', greyEvidence: 'places of one colour that only get lighter or darker', leastColourful: 'the least colourful parts', pressed: 'the place you pressed' } as Record<Method | 'pressed', string>,
	/** Where a version comes from. `first` in the list stands for the photo as opened and is left out. */
	from: (list: Source[]) => { const g = list.flatMap((v) => (v === 'first' ? [] : [en.sources[v]])).join('; '); return !g ? '' : list.includes('first') ? `Nearly the same result came from: ${g}.` : `Measured from: ${g}.`; },
	card: (c: Omit<Card, 'picture'>, first: FirstVersion) => (c.from.includes('first') ? [`${en.first[first]}.`, en.from(c.from)] : [en.from(c.from), `${en.places(c.settings ?? { temperature: 0, tint: 0 })}.`]).filter(Boolean).join(' '),
	cost: (c: Cost) => {
		const names = ['red', 'green', 'blue'], out: string[] = [], full = c.newlyFull.flatMap((v, i) => (v >= 0.0005 ? [[names[i], percent(v, '.')]] : [])), g = c.grain.indexOf(Math.max(...c.grain));
		if (full.length === 1) out.push(`In ${full[0][1]} of the photo ${full[0][0]} becomes as strong as the file can hold, so detail is lost there.`); else if (full.length) out.push(`Some colours become as strong as the file can hold, so detail is lost there: ${full.map(([name, v], i) => `${name} in ${v}${i ? '' : ' of the photo'}`).join(', ')}.`);
		if (c.paler >= 0.0005) out.push(`Colours that did not fit into the file were made paler in ${percent(c.paler, '.')} of the photo.`); if (c.grain[g] >= 1.1) out.push(`Grain (noise) in ${names[g]} grows about ${num(c.grain[g], '.')} times.`); return out.join(' ') || 'No new loss of detail was measured.';
	},
	looks: { warmer: 'Towards yellow (warmer): blue parts get paler, skin and stone get more golden.', cooler: 'Towards blue (cooler): whites look less yellow, and shade looks bluer.', tint: 'Tint moves between green and magenta. It can take out the green of some lamps or the pink of a sunset.' },
	next: 'At the next shoot: a fixed setting such as Daylight keeps the colour of the light the same from photo to photo. Automatic lets the camera decide again each time. A measured setting (custom white balance) uses a white or grey sheet in the same light and has to be repeated when the light changes. A RAW file (the unprocessed photo from the camera) keeps the choice open for later.',
};
export type Texts = typeof en;
const uk: Texts = {
	title: 'Баланс білого',
	first: { site: 'Як опубліковано', visitor: 'Як знято' },
	row: (s) => (s ? 'баланс білого змінено' : ''),
	rowLong: (s) => (s ? `баланс білого: ${uk.places(s)}` : ''),
	places: (s) => `«Теплота» ${whole(s.temperature)}, «Відтінок» ${whole(s.tint)}`,
	fileTag: (s) => (s ? 'balans-biloho' : ''),
	numbers: { first: { site: 'Світло й колір опублікованого фото', visitor: 'Світло й колір фото, як його знято' }, chosen: 'Світло й колір з обраним балансом білого', rest: 'Лінії та об’єкти виміряно на фото, яке ви відкрили. Баланс білого їх не зсуває.' },
	colours: { yellow: 'жовтим', blue: 'синім', green: 'зеленим', magenta: 'пурпуровим (рожево-фіолетовим)' },
	press: {
		button: 'Вказати на щось сіре на фото', about: 'Після натискання цієї кнопки можна натиснути на фото те, що насправді сіре або біле, наприклад дорогу, кам’яну стіну чи папір. Сторінка додасть версію, на якій це місце сіре, а всі інші кольори зсунулися разом із ним. Білий папір часто трохи синюватий, а старі стіни часто трохи жовтуваті. Цей власний колір теж впливає на результат вимірювання.',
		done: (p) => {
			const c = leans(p.sliders), none = zero(p.sliders);
			return `Сторінка виміряла: це місце ${c.length ? `віддає ${c.map((v) => uk.colours[v]).join(' і ')}` : `${none ? 'вже ' : ''}сіре або дуже близьке до сірого`}. ${!p.sliders.reached ? 'Його колір такий сильний, що повзунки доходять до кінця раніше, ніж воно стає сірим. Цей колір може походити від світла або від самої речі.' : none ? 'Тому окремої версії воно не додає.' : `«Теплота» ${whole(p.sliders.temperature)} і «Відтінок» ${whole(p.sliders.tint)} роблять його сірим. Ця версія є нижче, у групі «Версії фото».`}`;
		},
		sure: (p) => (p.sliders.reached ? `Колір самого світла може відрізнятися від виміряного (${uk.places(p.sliders)}). Різниця може сягати приблизно ${p.off.temperature} за шкалою «Теплота» і ${p.off.tint} за шкалою «Відтінок», бо зерно (шум) і контраст, який додає камера, змінюють результат вимірювання. За сильного контрасту вона може бути більшою.` : ''),
		why: {
			white: 'Це місце повністю або майже біле, тому у файлі тут немає кольору світла. Трохи темніше місце на тій самій речі ще може його мати. Нічого не змінено.',
			black: 'Це місце повністю або майже чорне, тому у файлі тут немає кольору світла. Світліше місце на тій самій речі ще може його мати. Нічого не змінено.',
			dark: 'Це місце дуже темне. Сходинок яскравості тут залишилося замало, щоб визначити колір. Нічого не змінено.',
			colourAtLimit: 'Один або два з трьох кольорів файлу (червоний, зелений, синій) тут дійшли до межі, тому їхня справжня сила втрачена. Нічого не змінено.',
			tooSmall: 'Фото замале, щоб виміряти на ньому окреме місце. Нічого не змінено.', outside: 'Ви натиснули поза межами фото. Нічого не змінено.', blackAndWhite: 'Це фото чорно-біле, тому кольору для виміру немає. Нічого не змінено.',
		},
		notes: { tooLight: 'Частина цього місця повністю або майже біла, її не враховано.', tooDark: 'Частина цього місця чорна, її не враховано.', uneven: 'Колір усередині цього місця змінюється, тому вимір показує середнє значення.', edge: 'Яскравість усередині цього місця сильно змінюється. Можливо, тут проходить край або тінь.' },
	},
	compare: {
		about: 'Можна натиснути на два місця по черзі, щоб порівняти їх.',
		done: (a, b, c) => { const d = differ(a, b); return c.apart ? `Два місця відрізняються${d ? `: місце 2 віддає ${uk.colours[d.colour]} ${d.more ? 'більше' : 'менше'}, ніж місце 1` : ''}. Причиною може бути різне світло або власні кольори двох речей.` : 'Результати двох вимірювань близькі, тож вони підтверджують один одного. Обидва все одно можуть бути неточними: дві речі з однаковим легким відтінком дають однаковий результат.'; },
	},
	automatic: {
		button: 'Виміряти все фото', about: 'Вісім способів виміру оцінюють колір світла за всім фото, і кожен по-своєму припускає, що тут сіре. Їхні результати стають версіями в списку нижче. Це триває якусь мить і починається лише тоді, коли ви натиснете.',
		done: (l) => { const v = spread(l), n = l.each.length; return `${n === 8 ? 'Вісім способів виміру дали' : `Способи виміру (${n} з восьми) дали`} такі результати: «Теплота» ${range(v.warmth, 'від', 'до')}, «Відтінок» ${range(v.tint, 'від', 'до')}. Майже однакові результати мають у списку одну спільну версію.`; },
		sure: (l) => `З того, наскільки результати восьми способів розходяться, сторінка обчислює ще й діапазон. Для цього фото він такий: «Теплота» ${range([l.temperature.lo, l.temperature.hi], 'від', 'до')}, «Відтінок» ${range([l.tint.lo, l.tint.hi], 'від', 'до')}. У нашій перевірці на штучних сценах колір світла був у такому діапазоні приблизно у 8 сценах із 10. У сценах майже одного кольору, як-от пісок чи ліс, він частіше був поза ним. Найменш барвисті місця в діапазоні не враховано, бо вони завжди показують замало кольору світла.`,
		why: 'Краї речей і дрібні деталі вимірюють тому, що на великій ділянці одного кольору, наприклад на пофарбованій стіні, їх мало, і вона впливає на результат менше.',
		none: 'У цьому фото немає кольору або майже все в ньому повністю біле чи чорне, тому вимірювати нічого.',
		where: {
			inEverything: 'Майже все тут віддає одним кольором. Так буває від кольорового світла, а також у місці одного кольору, наприклад серед піску чи біля жовтої стіни. За самим фото цього не розрізнити.',
			inSomeThings: 'Деякі речі тут мають сильний колір, а інші лишаються близькими до сірого.', noLean: 'У середньому кольори цього фото близькі до сірого.', cannotTell: 'Сторінка не може визначити, чи колір лежить на всьому, чи належить окремим речам.',
		},
	},
	sources: { average: 'середній колір фото', brighterAverage: 'середній колір, у якому світлі місця важать більше', lightest: 'найсвітліші місця', edges: 'середній колір на краях речей', fineEdges: 'середній колір дрібних деталей', extremes: 'найсвітліші й найтемніші місця', greyEvidence: 'місця одного кольору, які стають лише світлішими чи темнішими', leastColourful: 'найменш барвисті місця', pressed: 'місце, на яке ви натиснули' },
	from: (list) => { const g = list.flatMap((v) => (v === 'first' ? [] : [uk.sources[v]])).join('; '); return !g ? '' : list.includes('first') ? `Майже такий самий результат вийшов, коли сірим вважали: ${g}.` : list.length === 1 && list[0] === 'pressed' ? `Для цієї версії сірим вважали ${g}.` : `Для цієї версії сірим вважали: ${g}.`; },
	card: (c, first) => (c.from.includes('first') ? [`${uk.first[first]}.`, uk.from(c.from)] : [uk.from(c.from), `${uk.places(c.settings ?? { temperature: 0, tint: 0 })}.`]).filter(Boolean).join(' '),
	cost: (c) => {
		const names = ['червоний', 'зелений', 'синій'], of = ['червоному', 'зеленому', 'синьому'], out: string[] = [], full = c.newlyFull.flatMap((v, i) => (v >= 0.0005 ? [[names[i], percent(v, ',')]] : [])), g = c.grain.indexOf(Math.max(...c.grain));
		if (full.length === 1) out.push(`На ${full[0][1]} фото ${full[0][0]} доходить до межі того, що вміщує файл, тому деталі там втрачаються.`); else if (full.length) out.push(`Деякі кольори доходять до межі того, що вміщує файл, тому деталі там втрачаються: ${full.map(([name, v], i) => `${name} на ${v}${i ? '' : ' фото'}`).join(', ')}.`);
		if (c.paler >= 0.0005) out.push(`На ${percent(c.paler, ',')} фото кольори, які не вмістилися у файл, зроблено блідішими.`); if (c.grain[g] >= 1.1) out.push(`Зерно (шум) у ${of[g]} кольорі зростає приблизно в ${num(c.grain[g], ',')} раза.`); return out.join(' ') || 'Нових втрат деталей не виявлено.';
	},
	looks: { warmer: 'До жовтого (тепліше): сині місця стають блідішими, шкіра й камінь стають золотистішими.', cooler: 'До синього (холодніше): біле виглядає менш жовтим, а тінь синішою.', tint: '«Відтінок» рухає кольори між зеленим і пурпуровим. Він може прибрати зелений відтінок деяких ламп або рожевий відтінок заходу сонця.' },
	next: 'Під час наступної зйомки: готове налаштування, наприклад «Денне світло», зберігає колір світла однаковим від фото до фото. В автоматичному режимі камера щоразу вирішує знову. Щоб задати виміряне налаштування (власний баланс білого), потрібен білий або сірий аркуш у тому самому світлі, і вимір треба повторити, коли світло зміниться. Файл RAW (необроблений знімок із камери) залишає цей вибір на потім.',
};
export const TEXTS: Record<Lang, Texts> = { en, uk };
