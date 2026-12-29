// Every word of the part "Light and colour", in English and Ukrainian. Everyday words first, the photography term in brackets.
// Every control says what it does and what it costs. The page shows what is possible, suggests no value, and the visitor chooses.
// Names are at most 28 characters, so that a name and its number fit side by side on a phone 320 px wide. strings.ts of the page takes the names from here, so the tips and the sliders always agree.
export type Lang = 'en' | 'uk';
/** The twelve sliders in the order of the page, then the three controls under "More". White balance has its own part with its own words. */
export type Slider = 'exposure' | 'brightness' | 'contrast' | 'highlights' | 'shadows' | 'saturation' | 'vibrance' | 'sharpness' | 'definition' | 'noise' | 'vignette' | 'grain' | 'white' | 'black';
export type Control = Slider | 'curve';
export interface Words { name: string; does: string; costs: string }
/** Shares of the photo (0 to 1) as shot and now, and what `greys` counts. */
export interface Measured { white: [was: number, now: number]; black: [was: number, now: number]; paler: number; greys: number; jump: number }

const signed = (v: number, digits: number, mark: string) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(digits).replace('.', mark);
const value = (mark: string) => (k: Slider, v: number) => (k === 'exposure' ? `${signed(v, v ? 1 : 0, mark)} EV` : signed(v, 0, mark));
/** A share with one digit. Something very small is never shown as 0%. */
const share = (mark: string, under: string) => (v: number) => (v > 0 && v < 0.001 ? `${under} 0${mark}1%` : `${(v * 100).toFixed(v ? 1 : 0).replace('.', mark)}%`);
const enPct = share('.', 'under'), ukPct = share(',', 'менше ніж');

const en = {
	title: 'Light and colour',
	line: 'Every slider starts at 0, which is the photo as shot. When you move one, the photo changes right away. Your original file is never changed, and everything stays on your device.',
	groups: { light: 'Light', colour: 'Colour', detail: 'Detail', finish: 'Finish', more: 'More: white, black, curve' },
	about: 'What it does', aboutOf: (name: string) => `What it does: ${name}`, does: 'What it does', costs: 'What it costs',
	value: value('.'), pct: enPct,
	controls: {
		exposure: { name: 'Exposure', does: 'Makes the whole photo lighter or darker, as if the camera had taken in more or less light. The numbers are stops (EV): one stop more is twice the light, one stop less is half of it.', costs: 'Lighter: bright parts can turn fully white and lose their detail. Darker: dark parts get close to black, and parts that are fully white in the file turn grey, because it holds no detail there.' },
		brightness: { name: 'Brightness', does: 'Makes the middle shades lighter or darker. Black stays black and white stays white. Exposure moves the bright parts more, because it changes the light itself.', costs: 'Lighter: bright shades get closer together, and grain (noise) in the dark parts is easier to see. Darker: dark shades get closer together and are harder to tell apart.' },
		contrast: { name: 'Contrast', does: 'Changes the difference between dark and light. To the right, dark parts get darker and light parts get lighter. To the left, they get closer to each other. Black, white and a middle grey stay where they are.', costs: 'More: shades near black and near white get closer together and are harder to tell apart. Less: the middle shades get closer together and the photo looks flatter.' },
		highlights: { name: 'Bright parts (Highlights)', does: 'Changes only the brighter half. To the left it gets darker, to the right lighter. After a raise in Exposure, the left side brings back light that went over white.', costs: 'Darker: bright shades get closer together. Parts that are fully white in the file cannot be brought back, and they become an even grey. Lighter: more of the bright parts reach white.' },
		shadows: { name: 'Dark parts (Shadows)', does: 'Changes only the darker half. To the right it gets lighter, to the left darker. Black stays black.', costs: 'Lighter: grain (noise) in the dark parts is easier to see, and smooth dark areas can show steps (banding). Parts that are fully black in the file cannot be brought back. Darker: more detail sinks into black.' },
		saturation: { name: 'All colours (saturation)', does: 'Makes all colours stronger or paler by the same share. The brightness stays the same. At −100 the photo is black and white.', costs: 'Stronger: the most vivid colours reach the limit of the file, and shades inside them get lost. Paler: things that differ mostly in colour become harder to tell apart.' },
		vibrance: { name: 'Pale colours (vibrance)', does: 'Makes colours stronger or paler, and changes pale colours more than strong ones. Orange tones like those of skin change less. The brightness stays the same.', costs: 'Stronger: faint tints in grey things are easier to see. Paler: at −100 some colour is left. The slider “All colours (saturation)” takes out all of it.' },
		sharpness: { name: 'Sharpness', does: 'Makes fine edges clearer by raising the contrast right beside them. It works at the size of single pixels, so the small window at full size shows it.', costs: 'It does not repair a missed focus or a moved camera. At high numbers thin light and dark lines can appear along edges, and grain (noise) is easier to see.' },
		definition: { name: 'Definition (clarity)', does: 'Changes the contrast between neighbouring areas, mostly in the middle shades. To the right, shapes and surfaces such as clouds, stone or folds of cloth stand out more. To the left, the photo gets softer.', costs: 'More: wrinkles, spots on skin and dirt stand out too, and a faint light or dark border can appear along strong edges. Less: surfaces lose some of their structure.' },
		noise: { name: 'Noise reduction', does: 'Smooths the grain and the coloured specks (noise) that appear in little light or at a high ISO. It keeps strong edges as far as it can. The small window at full size shows it.', costs: 'Fine texture gets softer too, for example hair, skin, cloth and leaves. The page cannot always tell fine texture from noise.' },
		vignette: { name: 'Corners (vignette)', does: 'Makes the corners and the edges darker or lighter. To the left they get darker, to the right lighter. The centre stays as it is. It follows the crop and the rotation you chose.', costs: 'Darker: detail in the corners can sink into black. Lighter: bright corners can turn white, and grain (noise) there is easier to see.' },
		grain: { name: 'Film grain', does: 'Adds a pattern of fine specks, similar to the grain of film. It shows most in the middle shades and has no colour of its own.', costs: 'The specks cover some fine detail. The saved file can get larger. The pattern is drawn by this page and is not a copy of a real film.' },
		white: { name: 'White point', does: 'Sets how bright the brightest parts are. To the right, light grey becomes white. To the left, white becomes light grey.', costs: 'To the right: everything lighter than the new white loses its detail. To the left: the photo no longer reaches white, so there are fewer shades between dark and light. Detail that is missing in white parts does not come back.' },
		black: { name: 'Black point', does: 'Sets how dark the darkest parts are. To the right, black becomes dark grey, like a thin haze over the photo. To the left, dark grey becomes black.', costs: 'To the right: the photo no longer reaches black, so there are fewer shades between dark and light. To the left: everything darker than the new black loses its detail.' },
		curve: { name: 'Curve', does: 'The bottom of the graph goes from black on the left to white on the right, as in the photo just before this step. The height of the line shows how bright each of these shades becomes. Five points can be moved up (lighter) or down (darker), on the graph or with the sliders under it.', costs: 'Where the line is steep, shades move apart, so there is more contrast. Where it is nearly level, shades get closer together and detail fades. Where it falls from left to right, dark and light change places.' },
	} as Record<Control, Words>,
	points: ['Black', 'Dark parts', 'Middle', 'Light parts', 'White'], graph: 'Graph of the curve. The same five points are in the sliders below.',
	/** The curve in the list of steps: the heights of its five points. */
	curveAt: (y: number[]) => (y.every((v, i) => v === i * 25) ? 'straight' : y.join(', ')),
	bar: { undo: 'Undo', redo: 'Redo', before: 'Before', reset: 'Reset', resetOf: (name: string) => `Reset ${name} to 0`, curveOf: 'Make the curve straight', clear: 'Set all to 0' },
	/** `role=status`: said after a press or when a slider is let go. `s` comes from `steps.told`. */
	said: { step: (s: string, m: Pick<Measured, 'white' | 'black'>) => `${s}. White: ${enPct(m.white[0])}, now ${enPct(m.white[1])}. Black: ${enPct(m.black[0])}, now ${enPct(m.black[1])}.`, reset: (name: string) => `${name} is back at 0.`, undone: 'One change back.', redone: 'One change forward.', nothingBack: 'There is nothing to undo.', nothingForward: 'There is nothing to redo.',
		cleared: 'Light and colour are as shot. Undo brings your changes back.', before: 'This is the photo before your changes in light, colour and white balance. Your settings are kept.', nothingBefore: 'Light, colour and white balance are as shot, so there is nothing to compare yet.', after: 'Your changes are back on the photo.', working: 'Working out the photo.', failed: 'The change could not be worked out here. The photo is shown as it was before it.' },
	facts: {
		title: 'What the changes do to this photo', what: 'Measured', shot: 'As shot', now: 'Now',
		white: 'White or almost white', black: 'Black or almost black', paler: 'Colours made paler so that they fit into the file', greys: 'Greys that stay different, out of 256', jump: 'Widest jump between two neighbouring greys',
		/** The same in one or two sentences, for a line under the sliders. */
		line: ({ white: w, black: b, paler }: Measured) => `White or almost white: ${enPct(w[0])} as shot, ${enPct(w[1])} now. Black or almost black: ${enPct(b[0])} as shot, ${enPct(b[1])} now.${paler > 0 ? ` Colours that did not fit into the file were made paler in ${enPct(paler)} of the photo.` : ''}`,
		lost: 'Detail in parts that are fully white or fully black in the file cannot be brought back by any slider.',
		bits: 'An ordinary photo file holds 256 steps from dark to light for red, for green and for blue (8 bits). A strong change joins some of them and pulls others apart, and a wide jump can show as bands in a clear sky. A RAW file holds many more steps, and this page does not open RAW files.',
	},
	full: {
		title: 'At full size', line: 'This window shows a piece of the photo with every pixel in its real size. Sharpness and noise reduction change single pixels, so in the small photo on this page they are hardly visible.',
		before: 'Before', after: 'After', choose: 'Choose the place', asks: 'Press the photo where you want to look closer.', stop: 'Stop choosing', stopped: 'Choosing is off.', across: 'Across', down: 'Down',
		at: (x: number, y: number) => `The window shows a place ${Math.round(x * 100)}% from the left and ${Math.round(y * 100)}% from the top.`, picture: (when: string) => `A piece of the photo at full size: ${when}`, working: 'Reading this piece.', failed: 'This piece could not be read. If the file was moved or renamed after you opened it, put it back as it was and choose the place again.',
	},
	steps: {
		title: 'Your steps', none: 'No changes yet. Each change appears here, and any of them can be left out later.', out: 'Leave out', back: 'Put back', isOut: 'left out', isBack: 'put back', replaced: 'a later step on the same control replaces it', copied: 'copied from another photo', why: 'Why you made this change (optional)',
		told: (name: string, was: string, now: string) => `${name}: ${was} → ${now}`, toldLong: (name: string, was: string, now: string) => `${name}: from ${was} to ${now}`,
		order: 'The changes are always worked out in one order, whatever order you made them in: noise reduction, white balance, exposure, brightness, dark and bright parts, contrast, white point, black point, curve, definition, colours, sharpness, vignette, grain.',
		kept: 'The steps and your reasons stay on this page until you close or reload it. They are not written into the saved copy.',
	},
	copy: {
		title: 'Use these settings on other photos', line: 'Tick the photos that get the same light and colour settings. Settings they already have in this part are replaced. Their crop, rotation and white balance stay as they are.',
		which: 'Photos', has: 'has its own settings', every: 'Tick all', nobody: 'Untick all', go: (n: number) => (n ? `Copy to ${n} ${n === 1 ? 'photo' : 'photos'}` : 'Copy'), none: 'No photo is ticked yet.', nothing: 'All settings are at 0 here, so there is nothing to copy yet.', done: (n: number) => `Copied to ${n} ${n === 1 ? 'photo' : 'photos'}.`,
		differ: 'The same numbers can look different on another photo, because its light and colours are different.',
	},
	/** For the page around the part. */
	page: {
		caption: 'With your choices, light and colour changed.', captionBoth: 'With your choices, light, colour and white balance changed.', whole: 'Whole photo',
		notes: 'The notes about light and colour in this list are about the photo as shot.', numbers: 'Light and colour with your changes', rest: 'Lines and subjects were measured in the photo as you opened it. Changes in light and colour do not move them.',
		row: 'light and colour changed', site: 'This photo belongs to the site. You can try the sliders on it, and it cannot be saved here.',
		bare: 'The straight lines are hidden while Light and colour is open, because they cover the colours. The button “straight lines” under “Lines on the photo” brings them back.',
		tonesOff: 'The tones are switched off, so that you can see the light and colour of the photo.',
		save: 'The copy has the light and colour you set here, worked out from your original file at full size. Fine texture can look slightly different there than in the smaller photo on this page. A JPEG is compressed again, which changes its pixels a little.',
		/** Between other tags of a file name. Plain letters only. */
		fileTag: 'light-colour',
	},
};
export type EditText = typeof en;
const uk: EditText = {
	title: 'Світло й колір',
	line: 'Кожен повзунок починається з 0, тобто з фото, як його знято. Коли ви рухаєте повзунок, фото одразу змінюється. Ваш оригінальний файл залишається без змін, і все відбувається на вашому пристрої.',
	groups: { light: 'Світло', colour: 'Колір', detail: 'Деталі', finish: 'Завершення', more: 'Ще: біле, чорне, крива' },
	about: 'Що змінює', aboutOf: (name) => `Що змінює: ${name}`, does: 'Що змінює', costs: 'Чого це коштує',
	value: value(','), pct: ukPct,
	controls: {
		exposure: { name: 'Експозиція', does: 'Робить усе фото світлішим або темнішим, наче камера отримала більше чи менше світла. Числа показують ступені експозиції (EV): на один більше означає вдвічі більше світла, на один менше означає вдвічі менше.', costs: 'Світліше: світлі місця можуть стати повністю білими й утратити деталі. Темніше: темні місця наближаються до чорного, а місця, які у файлі повністю білі, стають сірими, бо деталей там немає.' },
		brightness: { name: 'Яскравість', does: 'Робить середні відтінки світлішими або темнішими. Чорне залишається чорним, а біле білим. Експозиція сильніше змінює світлі місця, бо змінює саму кількість світла.', costs: 'Світліше: світлі відтінки зближуються, а зерно (шум) у темних місцях стає помітнішим. Темніше: зближуються темні відтінки, і їх важче розрізнити.' },
		contrast: { name: 'Контраст', does: 'Змінює різницю між темним і світлим. Праворуч темне темнішає, а світле світлішає. Ліворуч вони наближаються одне до одного. Чорне, біле й середній сірий залишаються на місці.', costs: 'Більше: відтінки біля чорного й біля білого зближуються, і їх важче розрізнити. Менше: зближуються середні відтінки, і фото здається пласкішим.' },
		highlights: { name: 'Світлі місця (Highlights)', does: 'Змінює лише світлішу половину. Ліворуч вона темнішає, праворуч світлішає. Якщо перед цим збільшити експозицію, рух ліворуч поверне світло, яке вийшло за межу білого.', costs: 'Темніше: світлі відтінки зближуються. Деталі в місцях, які у файлі повністю білі, повернути не можна, і ці місця стають рівномірно сірими. Світліше: більша частина світлих місць стає білою.' },
		shadows: { name: 'Темні місця (Shadows)', does: 'Змінює лише темнішу половину (тіні). Праворуч вона світлішає, ліворуч темнішає. Чорне залишається чорним.', costs: 'Світліше: зерно (шум) у темних місцях стає помітнішим, а на рівних темних ділянках можуть з’явитися сходинки (смуги). Деталі в місцях, які у файлі повністю чорні, повернути не можна. Темніше: більше деталей зникає в чорному.' },
		saturation: { name: 'Усі кольори (насиченість)', does: 'Робить усі кольори сильнішими або блідішими однаковою мірою. Яскравість залишається такою самою. На позначці −100 фото чорно-біле.', costs: 'Сильніше: найяскравіші кольори доходять до межі файлу, і відтінки в них губляться. Блідіше: речі, які відрізняються переважно кольором, стає важче розрізнити.' },
		vibrance: { name: 'Бліді кольори (Vibrance)', does: 'Робить кольори сильнішими або блідішими, причому бліді змінює більше, ніж сильні. Помаранчеві відтінки, схожі на колір шкіри, змінюються менше. Яскравість залишається такою самою.', costs: 'Сильніше: слабкі відтінки на сірих речах стають помітнішими. Блідіше: на позначці −100 трохи кольору залишається. Повністю його прибирає повзунок «Усі кольори (насиченість)».' },
		sharpness: { name: 'Різкість', does: 'Робить дрібні краї чіткішими, бо збільшує контраст одразу біля них. Діє на рівні окремих пікселів, тому її видно в маленькому вікні з повним розміром.', costs: 'Вона не виправляє фокус, який не влучив, і не прибирає змазаність від руху камери. На великих числах уздовж країв можуть з’явитися тонкі світлі й темні лінії, а зерно (шум) стає помітнішим.' },
		definition: { name: 'Чіткість (Clarity)', does: 'Змінює контраст між сусідніми ділянками, найбільше в середніх відтінках. Праворуч форми й поверхні, наприклад хмари, камінь чи складки тканини, стають виразнішими. Ліворуч фото стає м’якшим.', costs: 'Більше: виразнішими стають і зморшки, плями на шкірі та бруд, а вздовж сильних країв може з’явитися ледь помітна світла або темна облямівка. Менше: поверхні втрачають частину своєї структури.' },
		noise: { name: 'Зменшення шуму', does: 'Згладжує зерно й кольорові цятки (шум), які з’являються, коли світла мало або значення ISO високе. Сильні краї по змозі зберігає. Результат видно в маленькому вікні з повним розміром.', costs: 'Дрібна фактура теж стає м’якшою, наприклад волосся, шкіра, тканина й листя. Сторінка не завжди може відрізнити дрібну фактуру від шуму.' },
		vignette: { name: 'Кути (віньєтка)', does: 'Робить кути й краї темнішими або світлішими. Ліворуч вони темнішають, праворуч світлішають. Центр залишається таким, як є. Віньєтка враховує обрізання й поворот, які ви обрали.', costs: 'Темніше: деталі в кутах можуть зникнути в чорному. Світліше: світлі кути можуть стати білими, а зерно (шум) у них стає помітнішим.' },
		grain: { name: 'Плівкове зерно', does: 'Додає візерунок із дрібних цяток, схожий на зерно плівки. Найпомітніший він у середніх відтінках і власного кольору не має.', costs: 'Цятки закривають частину дрібних деталей. Збережений файл може стати більшим. Візерунок малює ця сторінка, і він не є копією зерна справжньої плівки.' },
		white: { name: 'Точка білого', does: 'Визначає, наскільки світлим є найсвітліше. Праворуч світло-сіре стає білим. Ліворуч біле стає світло-сірим.', costs: 'Праворуч: усе, що світліше за нове біле, втрачає деталі. Ліворуч: фото вже не доходить до білого, тому відтінків між темним і світлим стає менше. Деталі, яких немає в білих місцях, не повертаються.' },
		black: { name: 'Точка чорного', does: 'Визначає, наскільки темним є найтемніше. Праворуч чорне стає темно-сірим, наче на фото лягла легка димка. Ліворуч темно-сіре стає чорним.', costs: 'Праворуч: фото вже не доходить до чорного, тому відтінків між темним і світлим стає менше. Ліворуч: усе, що темніше за нове чорне, втрачає деталі.' },
		curve: { name: 'Крива', does: 'Низ графіка йде від чорного ліворуч до білого праворуч, як на фото безпосередньо перед цим кроком. Висота лінії показує, наскільки світлим стає кожен із цих відтінків. П’ять точок можна зсувати вгору (світліше) або вниз (темніше), на графіку або повзунками під ним.', costs: 'Де лінія крута, відтінки віддаляються один від одного, тому контраст більший. Де вона майже горизонтальна, відтінки зближуються й деталі слабшають. Де вона опускається зліва направо, темне й світле міняються місцями.' },
	},
	points: ['Чорне', 'Темні місця', 'Середина', 'Світлі місця', 'Біле'], graph: 'Графік кривої. Ті самі п’ять точок є в повзунках нижче.',
	curveAt: (y) => (y.every((v, i) => v === i * 25) ? 'пряма' : y.join(', ')),
	bar: { undo: 'Скасувати', redo: 'Повторити', before: 'До змін', reset: 'Скинути', resetOf: (name) => `Скинути на 0: ${name}`, curveOf: 'Зробити криву прямою', clear: 'Усе на 0' },
	said: { step: (s, m) => `${s}. Біле: було ${ukPct(m.white[0])}, зараз ${ukPct(m.white[1])}. Чорне: було ${ukPct(m.black[0])}, зараз ${ukPct(m.black[1])}.`, reset: (name) => `${name}: знову 0.`, undone: 'На одну зміну назад.', redone: 'На одну зміну вперед.', nothingBack: 'Скасовувати нічого.', nothingForward: 'Повторювати нічого.',
		cleared: 'Світло й колір знову такі, як знято. Кнопка «Скасувати» поверне ваші зміни.', before: 'Це фото до ваших змін світла, кольору й балансу білого. Ваші налаштування збережено.', nothingBefore: 'Світло, колір і баланс білого ще такі, як знято, тому порівнювати поки нічого.', after: 'Ваші зміни знову на фото.', working: 'Обчислюю фото.', failed: 'Цю зміну не вдалося обчислити тут. Показано фото, яким воно було до неї.' },
	facts: {
		title: 'Що зміни роблять із цим фото', what: 'Виміряно', shot: 'Як знято', now: 'Зараз',
		white: 'Біле або майже біле', black: 'Чорне або майже чорне', paler: 'Кольори, які стали блідішими, щоб уміститися у файл', greys: 'Сірих відтінків, які ще відрізняються, із 256', jump: 'Найбільший стрибок між двома сусідніми сірими',
		line: ({ white: w, black: b, paler }) => `Біле або майже біле: як знято ${ukPct(w[0])}, зараз ${ukPct(w[1])}. Чорне або майже чорне: як знято ${ukPct(b[0])}, зараз ${ukPct(b[1])}.${paler > 0 ? ` Кольори, які не вміщалися у файл, стали блідішими; частка таких місць на фото: ${ukPct(paler)}.` : ''}`,
		lost: 'Деталі в місцях, які у файлі повністю білі або повністю чорні, не може повернути жоден повзунок.',
		bits: 'Звичайний файл фото має 256 рівнів від темного до світлого для червоного, для зеленого й для синього (8 біт). Сильна зміна зливає одні рівні й розсуває інші, і великий стрибок може бути видно як смуги на чистому небі. Файл RAW має набагато більше рівнів, але ця сторінка не відкриває RAW.',
	},
	full: {
		title: 'У повному розмірі', line: 'Це вікно показує частину фото, на якій кожен піксель має справжній розмір. Різкість і зменшення шуму змінюють окремі пікселі, тому на зменшеному фото на цій сторінці їх майже не видно.',
		before: 'До', after: 'Після', choose: 'Обрати місце', asks: 'Натисніть на фото там, де хочете роздивитися ближче.', stop: 'Скасувати вибір', stopped: 'Вибір місця скасовано.', across: 'По горизонталі', down: 'По вертикалі',
		at: (x, y) => `Вікно показує місце за ${Math.round(x * 100)}% від лівого краю і ${Math.round(y * 100)}% від верхнього.`, picture: (when) => `Частина фото в повному розмірі: ${when}`, working: 'Читаю цю частину.', failed: 'Цю частину не вдалося прочитати. Якщо після відкриття файл перемістили або перейменували, поверніть його на старе місце під старою назвою й оберіть місце ще раз.',
	},
	steps: {
		title: 'Ваші кроки', none: 'Змін ще немає. Кожна зміна з’явиться тут, і будь-яку можна буде потім вилучити.', out: 'Вилучити', back: 'Повернути', isOut: 'вилучено', isBack: 'повернуто', replaced: 'її замінює пізніша зміна того самого повзунка', copied: 'скопійовано з іншого фото', why: 'Чому ви це змінили (необов’язково)',
		told: (name, was, now) => `${name}: ${was} → ${now}`, toldLong: (name, was, now) => `${name}: було ${was}, стало ${now}`,
		order: 'Зміни завжди обчислюються в одному порядку, хоч би в якому порядку ви їх робили: зменшення шуму, баланс білого, експозиція, яскравість, темні й світлі місця, контраст, точка білого, точка чорного, крива, чіткість, кольори, різкість, віньєтка, зерно.',
		kept: 'Кроки й ваші причини залишаються на цій сторінці, доки ви її не закриєте або не перезавантажите. У збережену копію вони не записуються.',
	},
	copy: {
		title: 'Застосувати до інших фото', line: 'Позначте фото, які отримають такі самі налаштування світла й кольору. Якщо вони вже мають налаштування в цьому розділі, їх буде замінено. Обрізання, поворот і баланс білого цих фото залишаться без змін.',
		which: 'Фото', has: 'має власні налаштування', every: 'Позначити всі', nobody: 'Зняти позначки', go: (n) => (n ? `Скопіювати (фото: ${n})` : 'Скопіювати'), none: 'Жодного фото ще не позначено.', nothing: 'Тут усі налаштування на 0, тому копіювати ще нічого.', done: (n) => `Скопійовано. Фото: ${n}.`,
		differ: 'Ті самі числа можуть дати інший вигляд на іншому фото, бо там інші світло й кольори.',
	},
	page: {
		caption: 'Світло й колір змінено за вашим вибором.', captionBoth: 'Світло, колір і баланс білого змінено за вашим вибором.', whole: 'Усе фото',
		notes: 'Примітки про світло й колір у цьому списку стосуються фото, як його знято.', numbers: 'Світло й колір із вашими змінами', rest: 'Лінії та об’єкти виміряно на фото, яке ви відкрили. Зміни світла й кольору їх не зсувають.',
		row: 'світло й колір змінено', site: 'Це фото належить сайту. На ньому можна спробувати повзунки, але зберегти його тут не можна.',
		bare: 'Прямі лінії приховано, поки відкрито «Світло й колір», бо вони закривають кольори. Їх знову покаже кнопка «прямі лінії» у групі «Лінії на фото».',
		tonesOff: 'Тони вимкнено, щоб на фото було видно світло й колір.',
		save: 'Копія має світло й колір, які ви тут налаштували, обчислені з вашого оригінального файлу в повному розмірі. Дрібна фактура в ній може трохи відрізнятися від зменшеного фото на цій сторінці. JPEG стискається ще раз, і це трохи змінює пікселі.',
		fileTag: 'svitlo-kolir',
	},
};
export const editText = (lang: Lang): EditText => (lang === 'uk' ? uk : en);
