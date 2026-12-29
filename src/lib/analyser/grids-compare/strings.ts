// The words of the extra grids and of the comparison, in English and Ukrainian. The rules of ../strings.ts apply: plain words first, the photography
// term in brackets, no orders, no scores. The names of the measured rows come from ../strings.ts, so both views call one thing by one name.
import { chooserText, text } from '../strings.ts';
import { tintOf, type Tint } from '../core.ts';
import { MOST, type Facts } from './compare.ts';
import { shapesOf, type Grid, type NoGrid, type Overlay, type Shape, type Turn } from './grids.ts';

type Lang = Parameters<typeof chooserText>[0];
interface GridText { name: string; how: string }
type Told = Record<Grid, GridText> & Record<Exclude<Overlay, Grid>, string>;
/** One more sentence for the shapes in which a grid looks different, so the description says what is really on the photo. */
type InShape = Record<Shape, Partial<Record<Overlay, string>>>;
type Upright = Exclude<Turn, `${string}-side`>;

const en = {
	title: 'Lines of a method over the whole photo', titleCrop: 'Lines of a method over the crop', inCrop: 'Only the crop is on screen now. The lines lie over it, and in the notes below "photo" means this crop.',
	hint: 'Press a name to lay its lines over the photo, and press it again to take them off. Several can lie there at once. The list has the same order for every photo, and nothing is switched on for you. When you close this part, its lines come off the photo.',
	more: 'More lines to lay over the photo', turnIt: (name: string) => `Turn or flip: ${name}`, clear: 'Take all these lines off', noStudy: 'We found no study that tests these lines.', noGoldenStudy: 'We found no study that tests golden rectangles laid over a photo.',
	alike: (names: string[]) => `In this shape the lines are the same as those of ${names.join(', ')}.`, twin: (names: string[]) => `the same lines as ${names.join(', ')} in this shape`,
	why: (no: NoGrid, crop: boolean) => `needs a ${crop ? 'crop' : 'photo'} ${no === 'square' ? 'that is not square' : 'whose long side is at least about 1.43 times its short side'}`,
	turns: { one: '', both: 'Both ways', falls: 'From upper left to lower right', rises: 'From lower left to upper right', middle: 'One in the middle', ends: 'One at each end', start: 'From the left or the top', end: 'From the right or the bottom', up: 'Point at the top', right: 'Point at the right', down: 'Point at the bottom', left: 'Point at the left',
		rb: 'Small end lower right', lb: 'Small end lower left', rt: 'Small end upper right', lt: 'Small end upper left' } as Record<Upright, string>, stretched: 'stretched more', mirrored: 'mirrored',
	told: {
		centre: 'Two lines that cross in the middle of the photo, one upright and one level.',
		diagonal: 'A slanting line from each corner, exactly halfway between the two sides that meet there (45°).',
		dynamic: 'A line between two opposite corners (the diagonal), and lines from the other two corners that meet it at a right angle. Shown both ways, there are two diagonals and four such lines. One way round, some apps call it the golden triangle.',
		golden: 'Lines at 38% and 62% of the width and of the height. The larger part is about 1.6 times the smaller one, and that number is the golden ratio.',
		spiral: 'A curve that grows about 1.6 times wider with every quarter turn. It keeps its true form in a photo of 1.618:1 or 1:1.618, and in other shapes it is stretched to fill the photo.',
		quarters: 'Lines at 25%, 50% and 75% of the width and of the height.',
		rabatment: 'A square at each end of the photo, with sides as long as the short side of the photo. The line is the side of the square that lies inside the photo.',
		thirds: 'Lines at 33% and 67% of the width and of the height.',
		armature: { name: 'Harmonic armature', how: 'Fourteen slanting lines: the two lines from corner to corner, two lines from each corner to the middles of the two sides it does not touch, and four lines that join the middles of the sides. Some of the crossings are at a third of the width and the height, in a photo of any shape.' },
		basic: { name: 'Dynamic symmetry, all lines', how: 'The lines of dynamic symmetry both ways round, with upright and level lines through the four points where they meet at a right angle. Two more lines mark a small frame at each end of the photo. It has the same shape as the photo and is turned on its side (called the reciprocal). The lines move when the shape of the photo changes.' },
		boxes: { name: 'Golden rectangles', how: 'A line cuts the photo at 62%, the next one cuts the smaller part at 62%, and so on, each time from the next side. In a photo of 1.618:1 or 1:1.618, four of the eight ways round cut off only squares, and the golden spiral runs through these squares. In other shapes the squares are stretched.' },
		circles: { name: 'Circle', how: 'The largest circle that fits into the photo.' },
		fifths: { name: 'Fifths', how: 'Lines at 20%, 40%, 60% and 80% of the width and of the height. They make 25 equal parts.' },
		mesh: { name: 'Square grid', how: 'Small squares, four of them along the short side. They are counted from the middle, so in some shapes the squares at both ends are cut. Straight edges in the photo can be compared with its level and upright lines.' },
		nested: { name: 'Golden ratio, divided twice', how: 'The lines of the golden ratio at 38% and 62%, and two more at 24% and 76%, which divide the outer strips by the golden ratio again.' },
		roots: { name: 'Root rectangles', how: 'A square at one end of the photo, and then longer and longer frames. Each is as long as the slanting line from corner to corner of the one before it, and the arcs show how that length is carried over. Their lengths are 1.41, 1.73, 2 and 2.24 times the short side (the square roots of 2, 3, 4 and 5). Only the ones that fit into the photo are drawn.' },
		triangle: { name: 'Triangle', how: 'Two lines from the ends of one side to the middle of the opposite side. Together with that side they make one large triangle (the pyramid).' },
	} as Told,
	inShape: {
		square: {
			basic: 'In a square photo the slanting lines fall on the two diagonals, one upright and one level line cross in the middle, and there are no small frames at the ends.',
			circles: 'In a square photo it touches all four sides.', dynamic: 'In a square photo these four lines fall on the two diagonals.',
		},
		half: { basic: 'In this shape the two small frames meet in the middle of the photo, so one line marks both.' },
		other: { boxes: 'The four ways called "stretched more" have no squares in any shape.', circles: 'It stands in the middle, or there is one at each end.', spiral: 'The four ways called "stretched more" do not have this true form in any shape.' },
	} as InShape,
	compare: {
		title: 'Compare several photos', line: `Choose 2 to ${MOST} of the photos you opened on this page to see the same measured numbers for each of them next to each other. Nothing is ranked, and a larger or smaller number says nothing about which photo to keep.`,
		order: 'The photos stand in the order you press their names. Press a name again to take the photo out.', choose: 'Your photos on this page', asOpened: 'The table shows each photo as it was when you opened it, before any crop, rotation or white balance.', stays: 'The photos stay on your device.', few: (n: number, add: string) => `${n ? 'One photo of yours is open.' : 'No photos of your own are open.'} A comparison needs at least two. Open more with the "${add}" button at the top of the page.`,
		photo: (n: number) => `Photo ${n}`, remove: (n: number, name: string) => `Remove photo ${n}, ${name}`, removeShort: 'Remove', reading: (n: number) => `Measuring photo ${n}`, wait: 'measuring', ready: (n: number) => (n === 1 ? 'One photo is in the table. Choose at least one more to compare.' : `${n} photos are in the table.`), empty: 'No photos are chosen for the comparison yet.', caption: 'Measured numbers of each photo', full: 'All four places are taken. Take a photo out to choose another.',
		table: 'Table of measured numbers, scrolls sideways', guess: 'The dashed boxes show what the analyser took for the subject. This is a first guess, and it can be wrong. Boxes you added or changed on a photo are not used here.',
		refused: { heic: 'this browser cannot open HEIC photos', bad: 'this browser cannot open the file', small: 'the photo is too small, it needs at least 200 pixels on each side', full: `there is room for ${MOST} photos`, failed: 'the analyser did not load, or it stopped. Check the connection and press the name of the photo again' } as Record<string, string>, refusedLine: (name: string, why: string) => `${name}: ${why}.`,
		rows: { size: ['Size', 'width x height in pixels'], subject: ['', 'centre of the subject, from the left and from the top'], share: ['Size of the subject', 'share of the photo'], room: ['', 'left, right, top, bottom'], line: ['', 'height in the photo, counted from the top'], lines: ['', 'how many, and the longest as a share of the corner-to-corner distance'], eye: ['', 'estimate, from the left and from the top'], lean: ['', 'how far and which way the photo is tilted'], light: ['', '0 is black, 100 is white'], tones: ['', 'same scale, for 90% of the photo, without the darkest 5% and the brightest 5%'], white: ['', 'share of the photo'], black: ['', 'share of the photo'], colour: ['', '0% is grey, 100% is pure colour'], grey: ['', 'on a colour scale called Lab, where 0 is grey and a larger number means a more visible tint'], shutter: ['Shutter speed', 'how long the camera collected light, in seconds'], iso: ['ISO', 'the camera’s sensitivity to light'], focal: ['Focal length', 'of the lens, in mm: a larger number takes in a smaller part of the scene'] } as Record<string, [string, string]>,
		none: 'not found', unclear: 'not clear', noData: 'not in the file', parts: (n: number) => `, ${n} together`, longest: (n: number, v: string) => `${n}, longest ${v}`, cw: 'clockwise', ccw: 'anticlockwise', to: (a: number, b: number) => `${a} to ${b}`, tints: { magenta: 'magenta', green: 'green', yellow: 'yellow', blue: 'blue' } as Record<Tint, string>, grey: 'close to grey',
	},
};
const uk: typeof en = {
	title: 'Лінії методу на всьому фото', titleCrop: 'Лінії методу на обраній частині фото', inCrop: 'Зараз на екрані лише обрана частина фото. Лінії накладено на неї, і слово «фото» в поясненнях нижче означає цю частину.',
	hint: 'Натисніть назву, щоб накласти її лінії на фото, і натисніть ще раз, щоб їх прибрати. Можна накласти кілька наборів ліній одразу. Порядок у списку однаковий для всіх фото, і за вас нічого не ввімкнено. Коли ви закриєте цей розділ, його лінії зникнуть із фото.',
	more: 'Інші лінії, які можна накласти на фото', turnIt: (name) => `Повернути або віддзеркалити: ${name}`, clear: 'Прибрати всі накладені лінії', noStudy: 'Досліджень, які перевіряли б ці лінії, ми не знайшли.', noGoldenStudy: 'Досліджень, які перевіряли б золоті прямокутники поверх фото, ми не знайшли.',
	alike: (names) => `У цьому форматі лінії такі самі, як під ${names.length > 1 ? 'назвами' : 'назвою'} ${names.map((n) => `«${n}»`).join(', ')}.`, twin: (names) => `у цьому форматі такі самі лінії, як під ${names.length > 1 ? 'назвами' : 'назвою'} ${names.map((n) => `«${n}»`).join(', ')}`,
	why: (no, crop) => (no === 'square' ? `для ${crop ? 'квадратної частини' : 'квадратного'} фото цих ліній немає` : `потрібн${crop ? 'а частина фото, у якої' : 'е фото, у якого'} довга сторона щонайменше приблизно в 1,43 раза більша за коротку`),
	turns: { one: '', both: 'В обидва боки', falls: 'Згори ліворуч донизу праворуч', rises: 'Знизу ліворуч догори праворуч', middle: 'Одне посередині', ends: 'По одному з кожного краю', start: 'Від лівого або верхнього краю', end: 'Від правого або нижнього краю', up: 'Вершина вгорі', right: 'Вершина праворуч', down: 'Вершина внизу', left: 'Вершина ліворуч',
		rb: 'Малий кінець унизу праворуч', lb: 'Малий кінець унизу ліворуч', rt: 'Малий кінець угорі праворуч', lt: 'Малий кінець угорі ліворуч' }, stretched: 'розтягнуто сильніше', mirrored: 'віддзеркалено',
	told: {
		centre: 'Дві лінії, вертикальна й горизонтальна, які перетинаються посередині фото.',
		diagonal: 'Похила лінія з кожного кута, рівно посередині між двома сторонами, які там сходяться (45°).',
		dynamic: 'Лінія між двома протилежними кутами (діагональ) і лінії з двох інших кутів, які перетинають її під прямим кутом. Якщо показати їх в обидва боки, буде дві діагоналі й чотири такі лінії. Варіант в один бік деякі програми називають «золотим трикутником».',
		golden: 'Лінії на 38% і 62% ширини й висоти. Більша частина приблизно в 1,6 раза більша за меншу, і це число називають золотим перетином.',
		spiral: 'Крива, яка з кожною чвертю оберту стає приблизно в 1,6 раза ширшою. Свою справжню форму вона має на фото 1,618:1 або 1:1,618, а в інших форматах її розтягнуто на все фото.',
		quarters: 'Лінії на 25%, 50% і 75% ширини й висоти.',
		rabatment: 'Квадрат біля кожної з двох коротких сторін фото. Усі його сторони дорівнюють короткій стороні фото. Лінія показує ту сторону квадрата, яка проходить через фото.',
		thirds: 'Лінії на 33% і 67% ширини й висоти.',
		armature: { name: 'Гармонічна арматура', how: 'Чотирнадцять похилих ліній: дві від кута до кута, по дві з кожного кута до середини сторін, яких він не торкається, і чотири лінії, що з’єднують середини сторін. Деякі перетини лежать на третині ширини й висоти, і так у фото будь-якого формату.' },
		basic: { name: 'Динамічна симетрія, усі лінії', how: 'Лінії динамічної симетрії в обидва боки, а також вертикальні й горизонтальні лінії через чотири точки, де вони перетинаються під прямим кутом. Ще дві лінії позначають по маленькому кадру біля кожної з двох коротких сторін фото. Кожен із них має такий самий формат, як фото, і лежить на боці (його називають реципрокним). Лінії зміщуються, коли змінюється формат фото.' },
		boxes: { name: 'Золоті прямокутники', how: 'Лінія ділить фото на позначці 62%, наступна ділить меншу частину теж на позначці 62%, і так далі, щоразу з наступного боку. На фото 1,618:1 або 1:1,618 у чотирьох із восьми положень ці лінії відрізають лише квадрати, і золота спіраль проходить через ці квадрати. В інших форматах квадрати розтягнуто.' },
		circles: { name: 'Коло', how: 'Найбільше коло, яке вміщується у фото.' },
		fifths: { name: 'П’яті частини', how: 'Лінії на 20%, 40%, 60% і 80% ширини й висоти. Вони утворюють 25 однакових частин.' },
		mesh: { name: 'Сітка з квадратів', how: 'Маленькі квадрати, по чотири вздовж короткої сторони. Їх відлічено від середини, тому в деяких форматах крайні квадрати обрізані. З її горизонтальними й вертикальними лініями можна порівняти прямі краї на фото.' },
		nested: { name: 'Золотий перетин, поділений двічі', how: 'Лінії золотого перетину на 38% і 62% та ще дві на 24% і 76%, які знову ділять крайні смуги за золотим перетином.' },
		roots: { name: 'Прямокутники за квадратними коренями', how: 'Квадрат біля одного краю фото, а далі дедалі довші кадри. Кожен має таку довжину, як похила лінія від кута до кута в попередньому, а дуги показують, як цю довжину перенесено. Довжина цих кадрів більша за коротку сторону в 1,41; 1,73; 2 і 2,24 раза (квадратні корені з 2, 3, 4 і 5). Показано лише ті, що вміщуються у фото.' },
		triangle: { name: 'Трикутник', how: 'Дві лінії від кінців однієї сторони до середини протилежної. Разом із цією стороною вони утворюють один великий трикутник (піраміду).' },
	},
	inShape: {
		square: {
			basic: 'На квадратному фото похилі лінії збігаються з двома діагоналями, одна вертикальна й одна горизонтальна лінії перетинаються посередині, а маленьких кадрів біля країв немає.',
			circles: 'На квадратному фото воно торкається всіх чотирьох сторін.', dynamic: 'На квадратному фото ці чотири лінії збігаються з двома діагоналями.',
		},
		half: { basic: 'У цьому форматі два маленькі кадри сходяться посередині фото, тому їх позначає одна лінія.' },
		other: { boxes: 'Якщо на кнопці написано «розтягнуто сильніше», квадратів немає в жодному форматі.', circles: 'Воно стоїть посередині, або їх два, по одному з кожного краю.', spiral: 'Якщо на кнопці написано «розтягнуто сильніше», справжньої форми спіраль не має в жодному форматі.' },
	},
	compare: {
		title: 'Порівняти кілька фото', line: `Оберіть від 2 до ${MOST} фото з тих, які ви відкрили на цій сторінці, щоб побачити поруч результати тих самих вимірювань для кожного з них. Тут немає рейтингу, і більше чи менше число нічого не каже про те, яке фото залишити.`,
		order: 'Фото стоять у тому порядку, у якому ви натискаєте їхні назви. Натисніть назву ще раз, щоб прибрати фото.', choose: 'Ваші фото на цій сторінці', asOpened: 'У таблиці кожне фото таке, яким ви його відкрили, до обрізання, повороту й зміни балансу білого.', stays: 'Фото залишаються на вашому пристрої.', few: (n, add) => `${n ? 'Відкрито одне ваше фото.' : 'Ваших фото ще не відкрито.'} Для порівняння потрібно щонайменше два. Щоб відкрити ще, скористайтеся кнопкою «${add}» угорі сторінки.`,
		photo: (n) => `Фото ${n}`, remove: (n, name) => `Прибрати фото ${n}, ${name}`, removeShort: 'Прибрати', reading: (n) => `Вимірюю фото ${n}`, wait: 'вимірюю', ready: (n) => (n === 1 ? 'У таблиці одне фото. Оберіть ще хоча б одне, щоб порівняти.' : `Фото в таблиці: ${n}.`), empty: 'Для порівняння ще не обрано жодного фото.', caption: 'Вимірювання кожного фото', full: 'Усі чотири місця зайняті. Приберіть одне фото, щоб обрати інше.',
		table: 'Таблиця вимірювань, гортається вбік', guess: 'Пунктирні рамки показують, що аналізатор вважає об’єктом. Це перше припущення, і воно може бути хибним. Рамки, які ви додали або змінили на фото, тут не враховано.',
		refused: { heic: 'цей браузер не може відкрити фото HEIC', bad: 'цей браузер не може відкрити файл', small: 'фото замале, потрібно щонайменше 200 пікселів завширшки й заввишки', full: `тут є місце для ${MOST} фото`, failed: 'аналізатор не завантажився або зупинився. Перевірте з’єднання й натисніть назву фото ще раз' }, refusedLine: (name, why) => `${name}: ${why}.`,
		rows: { size: ['Розмір', 'ширина x висота в пікселях'], subject: ['', 'центр об’єкта, від лівого краю і від верхнього'], share: ['Розмір об’єкта', 'частка фото'], room: ['', 'ліворуч, праворуч, згори, знизу'], line: ['', 'висота на фото, рахуючи згори'], lines: ['', 'скільки їх, і найдовша як частка відстані від кута до кута'], eye: ['', 'орієнтовно, від лівого краю і від верхнього'], lean: ['', 'наскільки й у який бік нахилене фото'], light: ['', '0 означає чорне, 100 означає біле'], tones: ['', 'та сама шкала, для 90% фото, без 5% найтемнішого й 5% найсвітлішого'], white: ['', 'частка фото'], black: ['', 'частка фото'], colour: ['', '0% означає сірий, 100% означає чистий колір'], grey: ['', 'на шкалі кольору Lab, де 0 означає сірий, а що більше число, то помітніший відтінок'], shutter: ['Витримка', 'скільки секунд камера збирала світло'], iso: ['ISO', 'чутливість камери до світла'], focal: ['Фокусна відстань', 'об’єктива, у мм: що більше число, то менша частина сцени потрапляє в кадр'] },
		none: 'не знайдено', unclear: 'незрозуміло', noData: 'немає у файлі', parts: (n) => `, ураховано разом: ${n}`, longest: (n, v) => `${n}, найдовша ${v}`, cw: 'за годинниковою стрілкою', ccw: 'проти годинникової стрілки', to: (a, b) => `від ${a} до ${b}`, tints: { magenta: 'пурпуровий', green: 'зелений', yellow: 'жовтий', blue: 'синій' }, grey: 'близький до сірого',
	},
};
export const moreText = (lang: Lang) => (lang === 'uk' ? uk : en);

/** The name and the description of anything that can lie over the photo, in a frame of width : height `a`. A method keeps the name it has in the chooser. */
export function gridText(lang: Lang, id: Overlay, a = 1.5): GridText {
	const M = moreText(lang), t = M.told[id], { name, how } = typeof t === 'string' ? { name: chooserText(lang).methods[id as Exclude<Overlay, Grid>].name, how: t } : t;
	return { name, how: [how, ...shapesOf(a).map((s) => M.inShape[s][id])].filter(Boolean).join(' ') };
}
/** The name of one way round. A spiral or a set of golden rectangles made for the turned photo is stretched more than the other one; in a square both are stretched alike, and the second is the first one mirrored. */
export function turnText(lang: Lang, t: Turn, a: number) {
	const M = moreText(lang), up = t.replace('-side', '') as Upright; return M.turns[up] + (t === up ? '' : `, ${shapesOf(a)[0] === 'square' ? M.mirrored : M.stretched}`);
}
/** What studies found about it: the same sentences as in the chooser, and one sentence for the grids that have none. The golden rectangles have the shape that studies did test, so they carry that sentence too. */
export const gridFound = (lang: Lang, id: Overlay) => (id === 'boxes' ? `${chooserText(lang).methods.golden.found} ${moreText(lang).noGoldenStudy}` : typeof moreText(lang).told[id] === 'string' ? chooserText(lang).methods[id as Exclude<Overlay, Grid>].found : moreText(lang).noStudy);

export interface FactRow { id: string; label: string; note: string; cells: (string | null)[] }
/** The table: one row for each thing that is measured, always the same rows in the same order. A photo that is still being read has empty cells. */
export function rowsOf(lang: Lang, all: (Facts | null)[]): FactRow[] {
	const M = moreText(lang).compare, C = chooserText(lang), T = text(lang), dot = (s: string) => (lang === 'uk' ? s.replaceAll('.', ',') : s);
	const pct = (v: number) => `${Math.round(v * 100)}%`, fine = (v: number) => `${dot((v * 100).toFixed(1))}%`, light = (v: number) => Math.round(v / 2.55), two = (p: [number, number]) => `${pct(p[0])}, ${pct(p[1])}`, shutter = (s: number) => (s < 0.3 ? `1/${Math.round(1 / s)}` : dot(String(+s.toFixed(1))));
	const tint = (a: number, b: number) => { const names = tintOf(a, b).map((t) => M.tints[t]), far = ([[a, 'magenta', 'green'], [b, 'yellow', 'blue']] as [number, Tint, Tint][]).filter(([v]) => Math.round(v)).map(([v, more, less]) => `${M.tints[v > 0 ? more : less]} ${Math.abs(Math.round(v))}`); return names.length ? far.join(', ') : `${M.grey}${far.length ? ` (${far.join(', ')})` : ''}`; };
	const cells: Record<string, (f: Facts) => string> = {
		size: (f) => `${f.w} x ${f.h}`, subject: (f) => (f.subject ? two(f.subject.centre) + (f.subject.parts > 1 ? M.parts(f.subject.parts) : '') : M.none), share: (f) => (f.subject ? fine(f.subject.share) : M.none), room: (f) => (f.subject ? f.subject.room.map((r) => pct(r[1])).join(', ') : M.none),
		line: (f) => (f.horizonY === null ? M.none : pct(f.horizonY)), lines: (f) => (f.lines ? M.longest(f.lines, pct(f.longest)) : M.none), eye: (f) => two(f.eye), lean: (f) => (f.leanFrom ? (Math.abs(f.lean) < 0.05 ? `${dot('0.0')}°` : `${dot(Math.abs(f.lean).toFixed(1))}° ${f.lean > 0 ? M.cw : M.ccw}`) : M.unclear),
		light: (f) => String(light(f.tone.mean)), tones: (f) => M.to(light(f.tone.p5), light(f.tone.p95)), white: (f) => fine(f.tone.blown), black: (f) => fine(f.tone.crushed), colour: (f) => pct(f.tone.saturation), grey: (f) => tint(f.tone.castA, f.tone.castB),
		shutter: (f) => (f.exif.shutter ? shutter(f.exif.shutter) : M.noData), iso: (f) => (f.exif.iso ? String(f.exif.iso) : M.noData), focal: (f) => (f.exif.focal ? String(Math.round(f.exif.focal)) : M.noData),
	};
	const known = C.rows as Record<string, string>;
	return Object.keys(cells).map((id) => ({ id, label: M.rows[id][0] || (id === 'room' ? T.room : known[id]), note: M.rows[id][1], cells: all.map((f) => f && cells[id](f)) }));
}
