// Every word of the live camera, in English and Ukrainian. Names of methods and of places on their lines come from the analyser's own strings.
// The rule of the app: say where the picked frame lies and what brings it in. No praise, no scores, and the photo is taken only when the visitor presses the button.
import type { Lang } from '../../../i18n';
import type { Way } from './live-geometry.ts';
import type { NoGrid } from '../grids-compare/grids.ts';

export type Refusal = 'refused' | 'blocked' | 'none' | 'busy' | 'unsupported' | 'failed' | 'ended';
export type LevelState = 'refused' | 'none' | 'flat' | 'asking';
type AimWay = Extract<Way, { id: 'aim' }>;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const both = (xs: string[], and: string) => xs.filter(Boolean).join(` ${and} `);
const num = (v: number) => Math.abs(v).toFixed(1);

const en = {
	open: 'Use the camera', close: 'Close the camera', region: 'Camera', picture: 'Live picture from the camera', starting: 'The camera is starting. Your browser may first ask you to allow it.', on: 'The camera is on.',
	stays: 'The live picture stays on this device. The photo you take opens in the analyser. It is kept only in this page until you save it, so it is gone if the page is closed before that.',
	toTake: 'To the button that takes the photo', take: 'Take the photo', taking: 'Taking the photo', taken: 'The photo is taken and the camera is off. The photo is kept only in this page until you save it.', closed: 'The camera is off, because another photo was opened.', hidden: 'The camera is off, because this page was out of sight: another tab or app was open, or the screen was locked. “Use the camera” starts the camera again.',
	save: 'Save the original', kept: 'This photo is kept only in this page and is gone if you close the page before you save it. “Save the original” puts it, as it was taken, into the downloads of your device.', saved: 'The original of this photo was given to the browser as a download.', notTaken: 'The photo could not be taken. The camera is still on.',
	refusal: {
		refused: 'The browser did not get permission to use the camera. The permission can be changed in the browser’s settings for this page, often behind the icon next to the address. A photo can also be chosen from the device.',
		blocked: 'This site’s own settings do not let the page use the camera. A photo can be chosen from the device.',
		none: 'No camera was found. A photo can be chosen from the device.',
		busy: 'The camera was found, but it does not start. Another app may be using it. Closing that app and pressing “Use the camera” again is one way to go on, and choosing a photo from the device is another.',
		unsupported: 'This browser gives web pages no access to a camera. A photo can be chosen from the device.',
		failed: 'The camera did not start. “Use the camera” can be pressed again, or a photo can be chosen from the device.',
		ended: 'The camera has stopped. “Use the camera” starts it again.',
	} satisfies Record<Refusal, string>,
	formTitle: 'A shape inside the picture (aspect ratio)', form: 'Width : height', whole: 'The whole picture', formHint: 'What lies outside the chosen shape is darkened, and the lines lie inside it. While a frame is picked, the part around the frame is darkened instead, and the shape keeps its outline. The photo still keeps the whole picture, so every other shape stays possible afterwards.',
	grid: 'Lines over the picture (grid)',
	lines: {
		title: 'Lines of a method', titleCrop: 'Lines of a method inside the chosen shape', inCrop: 'In the notes below “photo” means the chosen shape.',
		hint: 'A method is a way to decide where things go in a picture, and many methods have lines for it. Press a name to lay its lines over the picture, and press it again to take them off. Several can lie there at once. The photo is taken without the lines.',
		why: (no: NoGrid, shape: boolean) => `needs a ${shape ? 'shape' : 'picture'} ${no === 'square' ? 'that is not square' : 'whose long side is at least about 1.43 times its short side'}`,
	},
	ownColours: 'Own colours', toneHint: 'Shows the picture in two or three flat greys (a tonal study, also called notan), so the large light and dark shapes stand out. The photo is taken in its own colours.',
	toneScale: (l: 'two' | 'three'): string => (l === 'two' ? 'The slider goes from 0 (black) to 100 (white). Moving it to the right gives the dark tone more room, and moving it to the left gives the light tone more room.' : 'The sliders go from 0 (black) to 100 (white), and each one separates two neighbouring tones. Moving it to the right gives the darker of the two more room.'),
	isOn: 'on', takenShape: (shape: string, even: string) => `It holds the whole picture. The crops are set to ${shape}, the shape you chose in the camera, and the crop called “${even}” is the part that was marked there.`, takenLines: 'The lines you chose lie over it.',
	takenLinesIn: (even: string, only: string, after: string) => `Here the lines you chose are fitted to the whole photo, and any that need the chosen shape are left out. Pressing “${even}” and then “${only}” (“${after}” on some phones) shows all of them as they lay in the camera.`,
	takenSubjects: 'The subjects you chose in the camera that were in sight are chosen here too.',
	level: 'Show the camera’s tilt (electronic level)', levelTitle: 'Tilt of the camera',
	levelHint: 'The short marks at the sides stay still. The long line shows where level is, read from the motion sensor. When the camera is held level, the line lies straight between the marks.',
	lean: (d: number) => (Math.abs(d) < 0.05 ? 'The camera is level: 0.0°.' : `The camera is tilted ${num(d)}° to the ${d > 0 ? 'left (anticlockwise)' : 'right (clockwise)'}.`), degrees: (d: number) => `${num(d)}°`,
	levelState: {
		asking: 'Waiting for the motion sensor.', refused: 'The browser did not get permission to use the motion sensor, so the tilt cannot be shown. After the photo is taken, the analyser looks for the tilt in the lines of the photo. It gives a number only when enough lines show the same tilt.',
		none: 'This device gives no motion sensor readings, so the tilt cannot be shown. After the photo is taken, the analyser looks for the tilt in the lines of the photo. It gives a number only when enough lines show the same tilt.', flat: 'The camera points almost straight down or up, and in that position there is no level to show.',
	} satisfies Record<LevelState, string>,
	subjectTitle: 'Subject, and a frame to aim for',
	ownTitle: 'Your own choice of subject', boxIt: 'Draw a box around it', markMiddle: 'Mark what is in the middle', ownHint: 'A subject is what the photo is about, and there can be several. Press a thing on the picture to mark it as your subject. The mark follows it while the camera moves, and nothing has to be downloaded for this. A box drawn around the thing fits it more closely. Press another thing to mark it too. A press on a marked thing switches it off, and one more press switches it on again.',
	ownHand: 'While “Draw my own” is on, a drag on the picture draws or moves the frame, and a press there marks nothing. The two buttons above still mark a subject.',
	boxNow: 'Drag on the picture from one corner of the thing to the opposite one. Without dragging: “Mark what is in the middle” puts a box there, and sliders then set its place and its size.',
	unmark: (name: string) => `Take the mark off: ${name}`, unseen: 'out of sight', nSubjects: (n: number) => (n === 1 ? 'one subject' : `${n} subjects`),
	follow: 'Find the subject', followTitle: 'Search by the analyser',
	followHint: (mb: number) => `Marks what the analyser takes for the subject and updates it while the camera moves. This is a guess, and a press on the picture replaces it with your own choice. The first time, this downloads about ${Math.round(mb)} MB, which the browser then keeps. The same files are used to analyse the photo.`,
	loading: (p: number) => `Loading the subject finder, ${p}%`, looking: 'Looking for the subject.', nothing: 'No subject found in the picture right now.', notFollowed: 'The subject finder did not load, or it stopped. Everything else still works, and you can mark the subject yourself. Check the connection and press “Find the subject” to try again.',
	found: (n: number) => (n === 1 ? 'The analyser has found one possible subject.' : `The analyser has found ${n} possible subjects.`), which: 'Subjects used for the frames', whichHint: 'The frames below are worked out from the subjects that are switched on here. Pressing a name switches it on or off.',
	where: (x: number, y: number) => { const a = x < 0.4 ? 'left' : x > 0.6 ? 'right' : '', b = y < 0.4 ? 'upper' : y > 0.6 ? 'lower' : ''; return b ? `${b} ${a || 'middle'}` : a || 'middle'; },
	frame: 'A frame to aim for', noFrame: 'No frame', byHand: 'Draw my own',
	frameNeeds: 'A frame is a part of the picture that you would like to fill the whole photo, or the shape you chose. Its place is worked out from the subject, so a subject has to be marked first, by you or by “Find the subject”.',
	frameOff: 'A frame is worked out from the subjects that are switched on, and all of them have to be in the picture. Press a subject on the picture, or its name above, to switch it on or off, or point the camera so that all of them are in the picture again.',
	frameMethod: 'Frames that place the subject by a method', methodHint: 'A method is a way to decide where the subject goes in the frame. Press one to read what it does. Once a subject is marked and switched on, the places the method has for it are listed too.', apart: 'What the method places',
	frameHint: 'A frame is a part of the picture that you would like to fill the whole photo, or the shape you chose. Pick one, and the words under the picture say where it lies while you move. Nothing is picked for you, and the photo can be taken at any moment, with or without a frame.',
	frameGrid: (m: string) => `Places for the subject (${m})`, noPlaces: 'With the subject where it is now, this method gives no frame.', noPlaceNow: 'With the subjects where they are now, this place gives no frame.', reshaped: 'The method has no such place in this shape, so your frame was put away.', tightHint: 'The frame shows what your photo takes in with the subject in this place. It can reach past the edge of the picture, and turning the camera there brings it in. For one subject, the ring marks where it will stand (“Even trim” and “Fill the frame” have no ring). “Fill the frame” goes in close, so its frame can be small at 100% already. A frame below 100% means going closer, and it can cut into the subject.',
	handHint: 'Drag on the picture to draw a frame, or drag inside the frame to move it. The sliders do the same.', handX: 'Frame, left to right', handY: 'Frame, top to bottom', handSize: 'Size of the frame',
	way: {
		aim: (w: AimWay) => `Your frame is ${both([w.across ? `further ${w.across > 0 ? 'right' : 'left'} (${pct(Math.abs(w.dx))} of the picture’s width)` : '', w.down ? `${w.down > 0 ? 'lower' : 'higher'} (${pct(Math.abs(w.dy))} of the picture’s height)` : ''], 'and')}. Pointing the camera ${both([w.across ? (w.across > 0 ? 'right' : 'left') : '', w.down ? (w.down > 0 ? 'down' : 'up') : ''], 'and')} brings it to the middle.`,
		closer: (size: number, zoom: boolean, shaped: boolean) => `Your frame takes up ${pct(size)} of the width of the ${shaped ? 'chosen shape' : 'picture'}. Walking closer${zoom ? `, or zooming in ${(1 / size).toFixed(1)} times,` : ''} makes it fill the ${shaped ? 'shape' : 'picture'}.`,
		back: (size: number, zoom: boolean, shaped: boolean) => `Your frame is ${size.toFixed(1)} times as wide as the ${shaped ? 'chosen shape' : 'picture'}. Stepping back${zoom ? ' or zooming out' : ''} brings all of it in.`,
		same: (shaped: boolean) => `The ${shaped ? 'chosen shape' : 'picture'} and your frame now cover the same part of the scene.`,
	},
	lost: 'The subject is out of sight, so the place of your frame is not known. The words come back when the subject is found again.',
	away: 'The subject was out of sight for a while, so your frame was put away. It can be picked again.',
	changed: 'Your frame was put away, because the subjects or the method have changed. A new one can be picked when a subject is switched on.',
	turned: 'The device was turned, so your frame was put away. It can be picked again when a subject is marked.',
	zoom: 'Zoom', zoomNow: (z: number) => `${z.toFixed(1)}x`, zoomHint: 'Zooming keeps the background the same size compared with the subject. Walking closer makes the subject larger against the background (perspective).',
};
type Words = typeof en;
const comma = (s: string) => s.replace('.', ',');
const uk: Words = {
	open: 'Відкрити камеру', close: 'Закрити камеру', region: 'Камера', picture: 'Живе зображення з камери', starting: 'Камера вмикається. Браузер може запитати, чи можна цій сторінці нею користуватися.', on: 'Камеру ввімкнено.',
	stays: 'Живе зображення залишається на цьому пристрої. Зроблене фото відкриється в аналізаторі. Воно є лише на цій сторінці, доки ви його не збережете, тому зникне, якщо закрити сторінку раніше.',
	toTake: 'До кнопки, яка робить фото', take: 'Зробити фото', taking: 'Роблю фото', taken: 'Фото зроблено, камеру вимкнено. Фото є лише на цій сторінці, доки ви його не збережете.', closed: 'Камеру вимкнено, бо відкрито інше фото.', hidden: 'Камеру вимкнено, бо цієї сторінки не було видно: відкрилася інша вкладка чи програма або заблокувався екран. Кнопка «Відкрити камеру» знову її вмикає.',
	save: 'Зберегти оригінал', kept: 'Це фото є лише на цій сторінці й зникне, якщо її закрити. Кнопка «Зберегти оригінал» зберігає його таким, як знято, серед завантажень на вашому пристрої.', saved: 'Браузер отримав оригінал цього фото, щоб зберегти його серед завантажень.', notTaken: 'Зробити фото не вдалося. Камера й далі ввімкнена.',
	refusal: {
		refused: 'Браузер не отримав дозволу на камеру. Дозвіл можна змінити в налаштуваннях браузера для цієї сторінки, часто вони відкриваються значком біля адреси. Також можна обрати фото з пристрою.',
		blocked: 'Налаштування самого сайту не дають сторінці користуватися камерою. Можна обрати фото з пристрою.',
		none: 'Камеру не знайдено. Можна обрати фото з пристрою.',
		busy: 'Камера є, але не вмикається. Можливо, нею користується інша програма. Можна закрити ту програму й натиснути кнопку ще раз або обрати фото з пристрою.',
		unsupported: 'Цей браузер не дає вебсторінкам доступу до камери. Можна обрати фото з пристрою.',
		failed: 'Камера не ввімкнулася. Можна натиснути кнопку ще раз або обрати фото з пристрою.',
		ended: 'Камера зупинилася. Кнопка «Відкрити камеру» вмикає її знову.',
	},
	formTitle: 'Формат усередині зображення (співвідношення сторін)', form: 'Ширина : висота', whole: 'Усе зображення', formHint: 'Усе за межами обраного формату затемнено, а лінії лежать усередині нього. Поки обрано кадр, затемнено все навколо кадру, а від формату видно лише межі. Фото однаково зберігає все зображення, тому пізніше можна обрати будь-який інший формат.',
	grid: 'Лінії поверх зображення (сітка)',
	lines: {
		title: 'Лінії методу', titleCrop: 'Лінії методу всередині обраного формату', inCrop: 'У поясненнях нижче «фото» означає обраний формат.',
		hint: 'Метод тут означає спосіб вирішити, що де стоїть у кадрі, і багато методів мають для цього свої лінії. Натисніть назву, щоб накласти лінії на зображення, і ще раз, щоб їх прибрати. Одночасно можна накласти кілька наборів. На знятому фото ліній не буде.',
		why: (no, shape) => `${shape ? 'потрібен формат' : 'потрібне зображення'}, ${no === 'square' ? (shape ? 'який не є квадратом' : 'яке не є квадратом') : `у ${shape ? 'якому' : 'якого'} довга сторона щонайменше приблизно в 1,43 раза довша за коротку`}`,
	},
	ownColours: 'Власні кольори', toneHint: 'Показує зображення у двох або трьох суцільних сірих тонах (тональний ескіз, або нотан), щоб було видно великі світлі й темні форми. Саме фото буде у своїх кольорах.',
	toneScale: (l) => (l === 'two' ? 'Повзунок рухається від 0 (чорне) до 100 (біле). Якщо пересунути його праворуч, більше місця займе темний тон, а якщо ліворуч, то світлий.' : 'Повзунки рухаються від 0 (чорне) до 100 (біле), і кожен розділяє два сусідні тони. Якщо пересунути повзунок праворуч, більше місця займе темніший із двох.'),
	isOn: 'увімкнено', takenShape: (shape, even) => `Воно зберігає все зображення. Для обрізання встановлено формат ${shape}, який ви обрали в камері, а варіант «${even}» збігається з тим, що було там виділено.`, takenLines: 'Обрані вами лінії лежать поверх фото.',
	takenLinesIn: (even, only, after) => `Тут обрані вами лінії накладено на все фото, а ті, яким потрібен обраний формат, не показано. Якщо натиснути «${even}», а потім «${only}» (на деяких телефонах «${after}»), усі вони лежатимуть так, як у камері.`,
	takenSubjects: 'Об’єкти, які ви обрали в камері і які було видно, обрано й тут.',
	level: 'Показати нахил камери (електронний рівень)', levelTitle: 'Нахил камери',
	levelHint: 'Короткі позначки з боків стоять на місці. Довга лінія показує, де горизонталь, за даними датчика руху. Коли камеру тримають рівно, лінія проходить прямо від однієї позначки до іншої.',
	lean: (d) => (Math.abs(d) < 0.05 ? 'Камера стоїть рівно: 0,0°.' : `Камера нахилена на ${comma(num(d))}° ${d > 0 ? 'ліворуч (проти годинникової стрілки)' : 'праворуч (за годинниковою стрілкою)'}.`), degrees: (d) => `${comma(num(d))}°`,
	levelState: {
		asking: 'Чекаю на дані датчика руху.', refused: 'Браузер не отримав дозволу на датчик руху, тому показати нахил неможливо. Коли фото буде зроблено, аналізатор шукатиме нахил за лініями на ньому. Число з’явиться, лише якщо достатньо ліній мають однаковий нахил.',
		none: 'Цей пристрій не передає даних датчика руху, тому показати нахил неможливо. Коли фото буде зроблено, аналізатор шукатиме нахил за лініями на ньому. Число з’явиться, лише якщо достатньо ліній мають однаковий нахил.', flat: 'Камера дивиться майже прямо вниз або вгору, і в такому положенні горизонталі не визначити.',
	},
	subjectTitle: 'Об’єкт і кадр, на який навести камеру',
	ownTitle: 'Ваш власний вибір об’єкта', boxIt: 'Обвести об’єкт рамкою', markMiddle: 'Позначити те, що посередині', ownHint: 'Об’єктом тут називають те, про що це фото, і їх може бути кілька. Натисніть на щось на зображенні, щоб позначити це як свій об’єкт. Позначка рухається разом із ним, поки рухається камера, і для цього нічого не треба завантажувати. Рамка, намальована навколо об’єкта, охоплює його точніше. Натисніть на щось іще, щоб позначити і його. Якщо натиснути на вже позначене, воно вимкнеться, а якщо ще раз, увімкнеться знову.',
	ownHand: 'Поки ввімкнено «Намалювати свій», рух пальцем або мишкою по зображенню малює або пересуває кадр, а натискання нічого не позначає. Кнопками вище об’єкт можна позначити й тепер.',
	boxNow: 'Проведіть по зображенню від одного кута об’єкта до протилежного. Без малювання: «Позначити те, що посередині» ставить рамку посередині, а повзунки потім задають її місце й розмір.',
	unmark: (name) => `Прибрати позначку: ${name}`, unseen: 'не видно', nSubjects: (n) => (n === 1 ? 'один об’єкт' : `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'об’єкт' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'об’єкти' : 'об’єктів'}`),
	follow: 'Знайти об’єкт', followTitle: 'Пошук об’єкта аналізатором',
	followHint: (mb) => `Позначає те, що аналізатор вважає об’єктом, і оновлює позначку, поки камера рухається. Це лише припущення: якщо натиснути на зображення, замість нього буде ваш власний вибір. Першого разу завантажується приблизно ${Math.round(mb)} МБ, далі браузер зберігає ці файли. Ті самі файли потрібні й для аналізу фото.`,
	loading: (p) => `Завантажую пошук об’єкта, ${p}%`, looking: 'Шукаю об’єкт.', nothing: 'Зараз на зображенні об’єкта не знайдено.', notFollowed: 'Пошук об’єкта не завантажився або зупинився. Усе інше працює і без нього, а об’єкт можна позначити самостійно. Щоб спробувати ще раз, перевірте з’єднання й натисніть «Знайти об’єкт».',
	found: (n) => (n === 1 ? 'Аналізатор знайшов один можливий об’єкт.' : `Аналізатор знайшов можливих об’єктів: ${n}.`), which: 'Об’єкти, за якими визначаються кадри', whichHint: 'Кадри нижче визначаються за об’єктами, які тут увімкнено. Натисніть назву, щоб увімкнути чи вимкнути об’єкт.',
	where: (x, y) => { const a = x < 0.4 ? 'ліворуч' : x > 0.6 ? 'праворуч' : '', b = y < 0.4 ? 'угорі' : y > 0.6 ? 'унизу' : ''; return a && b ? `${b} ${a}` : a || b || 'посередині'; },
	frame: 'Кадр, на який навести камеру', noFrame: 'Без кадру', byHand: 'Намалювати свій',
	frameNeeds: 'Кадр тут означає частину зображення, якою ви хочете заповнити все фото або обраний формат. Його місце визначається за об’єктом, тому спершу об’єкт треба позначити: самостійно або кнопкою «Знайти об’єкт».',
	frameOff: 'Кадр визначається за ввімкненими об’єктами, і всі вони мають бути на зображенні. Натисніть на об’єкт на зображенні або на його назву вище, щоб увімкнути чи вимкнути його, або спрямуйте камеру так, щоб усі вони знову були на зображенні.',
	frameMethod: 'Кадри, у яких об’єкт розміщено за методом', methodHint: 'Метод тут означає спосіб вирішити, де в кадрі буде об’єкт. Натисніть його, щоб прочитати, що він робить. Коли об’єкт позначено й увімкнено, тут видно й місця, які метод має для нього.', apart: 'Що розміщує метод',
	frameHint: 'Кадр тут означає частину зображення, якою ви хочете заповнити все фото або обраний формат. Оберіть його, і слова під зображенням показуватимуть, де він, поки ви рухаєтеся. За вас нічого не обрано, і фото можна зробити будь-якої миті, з кадром чи без нього.',
	frameGrid: (m) => `Місця для об’єкта (${m})`, noPlaces: 'Там, де об’єкт зараз, цей метод не дає жодного кадру.', noPlaceNow: 'Там, де об’єкти зараз, це місце не дає кадру.', reshaped: 'У цьому форматі метод не має такого місця, тому ваш кадр прибрано.', tightHint: 'Кадр показує, що потрапить на фото, коли об’єкт стоїть на цьому місці. Він може виходити за край зображення: поверніть туди камеру, і він з’явиться повністю. Якщо об’єкт один, кільце показує, де він стоятиме («Рівномірне обрізання» і «Заповнення кадру» кільця не мають). «Заповнення кадру» підходить близько, тому його кадр може бути малим уже за 100%. Кадр, менший за 100%, означає, що треба підійти ближче, і він може зрізати частину об’єкта.',
	handHint: 'Проведіть по зображенню, щоб намалювати кадр, або потягніть усередині кадру, щоб пересунути його. Повзунки роблять те саме.', handX: 'Кадр, зліва направо', handY: 'Кадр, згори вниз', handSize: 'Розмір кадру',
	way: {
		aim: (w) => `Ваш кадр ${both([w.across ? `${w.across > 0 ? 'правіше' : 'лівіше'} (на ${pct(Math.abs(w.dx))} ширини зображення)` : '', w.down ? `${w.down > 0 ? 'нижче' : 'вище'} (на ${pct(Math.abs(w.dy))} висоти зображення)` : ''], 'і')}. Якщо спрямувати камеру ${both([w.across ? (w.across > 0 ? 'праворуч' : 'ліворуч') : '', w.down ? (w.down > 0 ? 'вниз' : 'вгору') : ''], 'і')}, він опиниться посередині.`,
		closer: (size, zoom, shaped) => `Ваш кадр займає ${pct(size)} ширини ${shaped ? 'обраного формату' : 'зображення'}. Якщо підійти ближче${zoom ? ` або наблизити зумом у ${comma((1 / size).toFixed(1))} раза` : ''}, він заповнить ${shaped ? 'весь формат' : 'усе зображення'}.`,
		back: (size, zoom, shaped) => `Ваш кадр у ${comma(size.toFixed(1))} раза ширший за ${shaped ? 'обраний формат' : 'зображення'}. Якщо відійти назад${zoom ? ' або віддалити зумом' : ''}, він уміститься повністю.`,
		same: (shaped) => `${shaped ? 'Обраний формат' : 'Зображення'} і ваш кадр зараз охоплюють ту саму частину сцени.`,
	},
	lost: 'Об’єкта не видно, тому місце вашого кадру невідоме. Підказки повернуться, коли об’єкт знову буде знайдено.',
	away: 'Об’єкта певний час не було видно, тому ваш кадр прибрано. Його можна обрати знову.',
	changed: 'Ваш кадр прибрано, бо змінилися об’єкти або метод. Новий можна обрати, коли ввімкнено хоча б один об’єкт.',
	turned: 'Пристрій повернули, тому ваш кадр прибрано. Його можна обрати знову, коли об’єкт буде позначено.',
	zoom: 'Зум', zoomNow: (z) => `${comma(z.toFixed(1))}x`, zoomHint: 'Зум не змінює розмір тла відносно об’єкта. Якщо підійти ближче, об’єкт стає більшим відносно тла (перспектива).',
};
export const cameraText = (lang: Lang): Words => (lang === 'uk' ? uk : en);
/** What the photo page says about a method, for the live picture: the crop is the frame, the photo is the picture, and a frame may reach past the edge of the picture. */
export const forFrame = (lang: Lang, s: string) => (lang === 'uk'
	? s.replace(/Лінії методу показують обидві ці внутрішні сторони, і (.)(.*?) опиняється на одній із них\./u, (_, a: string, b: string) => `${a.toUpperCase()}${b} опиняється на одній із цих двох внутрішніх сторін.`).replace(', якщо на фото стільки є', '').replace(/([Яя])кщо на фото вистачає місця/gu, '$1кщо це можливо').replace(/(?<!\p{L})([Нн])а фото/gu, '$1а зображенні').replace(/фото/g, 'зображення')
		.replace('вертикальному варіанті', 'вертикальному кадрі').replace('дає варіант такого', 'дає кадр такого').replace('інша кнопка в групі «Місця»', 'інша кнопка з місцями нижче')
	: s.replace(', where the photo has that much', '').replace(/([Ww])here the photo has room/g, '$1here that is possible').replace(/\bcrop\b/g, 'frame').replace(/\bphoto\b/g, 'picture').replace('another choice under “Places”', 'another of the places below').replace(' The guide lines show that inside line for a square at each end.', ''));
