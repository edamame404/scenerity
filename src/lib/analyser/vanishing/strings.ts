// Texts of the vanishing point, English and Ukrainian side by side. Everyday words first, the photography term in brackets.
import type { Where } from './find.ts';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const enLines = (n: number) => `${n} straight ${n === 1 ? 'line points' : 'lines point'}`;
/** Ukrainian: 1, 21, 31 / 2 to 4, 22 to 24 / all others. */
const ukLines = (n: number) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? `${n} пряма лінія спрямована` : a >= 2 && a <= 4 && (b < 12 || b > 14) ? `${n} прямі лінії спрямовані` : `${n} прямих ліній спрямовано`; };

const en = {
	title: 'Where lines meet (vanishing point)',
	about: 'In a photo, straight edges that run away from the camera in the same direction, such as the sides of a road or a corridor, seem to meet in one place. That place is the vanishing point. It can lie inside the photo or outside it. A photo can have more than one such place, for example when it shows the corner of a building. The page shows one place at a time, and you can mark another one yourself. When you close this part, its lines come off the photo. The place is kept and shows again when you open the part.',
	find: 'Look for the place', looking: 'Comparing the directions of the lines', own: 'Mark the place yourself', again: 'Back to the place the page found', back: 'Back to the place you marked', remove: 'Remove the place and its lines',
	none: 'The page found no such place. It looks for many straight lines that come from several directions, so a corridor or a road with only a few long edges can be missed. The photo may also have no edges that run into the distance, or they may be too short or too faint to measure. You can mark a place yourself.',
	// a search that finds nothing leaves the place that was there, and a search that finds a place keeps the one the visitor marked
	kept: 'This time the page found no such place, so the one shown before stays.', still: (n: number) => (n ? `${enLines(n)} to it.` : 'None of the measured lines point to it now.'),
	mineKept: 'The place you marked is kept. The button "Back to the place you marked" shows it again.',
	move: 'Move the handle on the photo to the place you mean.',
	found: (n: number) => (n ? `${enLines(n)} to one place.` : 'None of the measured lines point to this place now.'),
	check: 'The page compares only the directions of the lines. Leaves, spokes and folds can also meet in one place, and sometimes the lines meet by chance. In a photo with many short edges, some lines point to almost any place. The marked lines in the photo show what they belong to.',
	at: (x: number, y: number) => `Across: ${x < 0 ? `${pct(-x)} of the photo's width past the left side` : x > 1 ? `${pct(x - 1)} of the photo's width past the right side` : `${pct(x)} of the width from the left`}. Down: ${y < 0 ? `${pct(-y)} of the photo's height above the top` : y > 1 ? `${pct(y - 1)} of the photo's height below the bottom` : `${pct(y)} of the height from the top`}.`,
	where: { inside: '', left: 'It lies outside the photo, to the left.', right: 'It lies outside the photo, to the right.', above: 'It lies outside the photo, above it.', below: 'It lies outside the photo, below it.' } as Record<Where, string>,
	yours: (n: number) => (n ? `You marked this place. ${enLines(n)} to it.` : 'You marked this place. None of the measured lines point to it.'),
	drag: 'Drag the round handle on the photo, or use the two sliders. The sliders also reach places outside the photo. With a keyboard, the arrow keys move the handle, also outside the photo, and with Shift held down they move it ten times as far. Esc takes the keyboard from the handle back to the buttons here.',
	dragOut: 'This place lies outside the photo, so a dashed square stands at the nearest edge instead of the round handle. When you drag the square, the place moves by the same distance.',
	handle: 'Place where lines meet', across: 'Across, from the left', down: 'Down, from the top',
	lines: 'Lines that point to this place', grid: 'Perspective grid', steps: 'Parts along each side', stepsNow: (n: number) => `${n} parts`,
	gridHow: 'The slanted lines of the grid run towards the place. The frames show the outline of the photo at equal steps into the distance, so they get smaller and closer together towards the place. Right around the place the grid is left open, so that you can see the photo there.',
	// the same place inside a sentence
	thing: 'the place where lines meet',
	target: 'The place where lines meet', targetOut: 'The place where lines meet, outside the photo or at its very edge',
	// `list` is the name of the list of things a crop can place
	targetHow: (list: string) => `A crop can use this place too. To try it, choose “The place where lines meet” in the tab Crops, under “Build the crops another way”, “${list}”. Each method then puts this place on its own lines, in the same way as the subject or a point you mark.`,
	targetNot: 'A crop can use this place only while it lies inside the photo and not at its very edge.',
	picture: (on: boolean): string => (on ? 'The photo with the place where lines meet' : 'The photo'),
};
const uk: typeof en = {
	title: 'Де сходяться лінії (точка сходу)',
	about: 'На фото прямі краї, що віддаляються від камери в одному напрямку, наприклад узбіччя дороги чи стіни коридору, ніби сходяться в одному місці. Це місце називають точкою сходу. Воно може бути на самому фото або за його межами. Таких місць на фото може бути кілька, наприклад коли видно ріг будинку. Сторінка показує одне місце за раз, а інше ви можете позначити самостійно. Коли ви закриєте цей розділ, його лінії зникнуть із фото. Місце збережеться й знову з’явиться, коли ви його відкриєте.',
	find: 'Пошукати це місце', looking: 'Порівнюю напрямки ліній', own: 'Позначити місце самостійно', again: 'Повернути місце, яке знайшла сторінка', back: 'Повернути місце, яке позначили ви', remove: 'Прибрати це місце та його лінії',
	none: 'Сторінка не знайшла такого місця. Вона шукає багато прямих ліній, що йдуть із кількох напрямків, тому може пропустити коридор чи дорогу, де довгих країв лише кілька. Можливо також, що на фото немає країв, що йдуть у далечінь, або вони закороткі чи надто бліді для вимірювання. Ви можете позначити місце самостійно.',
	kept: 'Цього разу сторінка не знайшла такого місця, тому залишається те, що було показано раніше.', still: (n) => (n ? `${ukLines(n)} до нього.` : 'Зараз жодна з виміряних ліній не спрямована до нього.'),
	mineKept: 'Місце, яке позначили ви, збережено. Його знову покаже кнопка «Повернути місце, яке позначили ви».',
	move: 'Пересуньте маркер на фото до місця, яке ви маєте на увазі.',
	found: (n) => (n ? `${ukLines(n)} в одне місце.` : 'Зараз жодна з виміряних ліній не спрямована до цього місця.'),
	check: 'Сторінка порівнює лише напрямки ліній. Листя, спиці та складки теж можуть сходитися в одному місці, а інколи лінії сходяться випадково. На фото, де багато коротких країв, якісь лінії спрямовані майже до будь-якого місця. Подивіться на позначені лінії на фото, щоб побачити, до чого вони належать.',
	at: (x, y) => `По горизонталі: ${x < 0 ? `${pct(-x)} ширини фото ліворуч від лівого краю` : x > 1 ? `${pct(x - 1)} ширини фото праворуч від правого краю` : `${pct(x)} ширини від лівого краю`}. По вертикалі: ${y < 0 ? `${pct(-y)} висоти фото над верхнім краєм` : y > 1 ? `${pct(y - 1)} висоти фото під нижнім краєм` : `${pct(y)} висоти від верхнього краю`}.`,
	where: { inside: '', left: 'Воно лежить за межами фото, ліворуч.', right: 'Воно лежить за межами фото, праворуч.', above: 'Воно лежить за межами фото, над ним.', below: 'Воно лежить за межами фото, під ним.' },
	yours: (n) => (n ? `Це місце позначили ви. ${ukLines(n)} до нього.` : 'Це місце позначили ви. Жодна з виміряних ліній не спрямована до нього.'),
	drag: 'Перетягніть круглий маркер на фото або скористайтеся двома повзунками. Повзунками можна дійти й до місць за межами фото. З клавіатури маркер пересувають стрілки, також за межі фото, а якщо утримувати Shift, вони пересувають його вдесятеро далі. Після натискання Esc клавіатура знову керує цими кнопками.',
	dragOut: 'Це місце лежить за межами фото, тому замість круглого маркера на найближчому краю стоїть пунктирний квадрат. Коли ви тягнете квадрат, місце зсувається на таку саму відстань.',
	handle: 'Місце, де сходяться лінії', across: 'По горизонталі, від лівого краю', down: 'По вертикалі, від верхнього краю',
	lines: 'Лінії, спрямовані до цього місця', grid: 'Сітка перспективи', steps: 'Частин на кожній стороні', stepsNow: (n) => `частин: ${n}`,
	gridHow: 'Похилі лінії сітки йдуть у напрямку цього місця. Рамки показують обрис фото через рівні кроки в далечінь, тому ближче до місця вони менші й стоять щільніше. Навколо самого місця сітки немає, щоб там було видно фото.',
	thing: 'точка сходу',
	target: 'Місце, де сходяться лінії', targetOut: 'Місце, де сходяться лінії: за межами фото або на самому його краю',
	targetHow: (list) => `Це місце можна розмістити і в кадрі. Щоб спробувати, оберіть «Місце, де сходяться лінії» у вкладці «Обрізання», у розділі «Побудувати варіанти інакше», у групі «${list}». Тоді кожен метод ставитиме це місце на свої лінії так само, як об’єкт або позначену вами точку.`,
	targetNot: 'У кадрі це місце можна розмістити, лише коли воно лежить у межах фото і не на самому його краю.',
	picture: (on) => (on ? 'Фото з місцем, де сходяться лінії' : 'Фото'),
};
export type VanishWords = typeof en;
export const vanishText = { en, uk };
