// Every word of the live camera, in English and Ukrainian. Names of methods and of places on their lines come from the analyser's own strings.
// The rule of the app: say where the picked frame lies and what brings it in. No praise, no scores, and the photo is taken only when the visitor presses the button.
import type { Lang } from '../../../i18n';
import type { Way } from './live-geometry.ts';

export type Refusal = 'refused' | 'blocked' | 'none' | 'busy' | 'unsupported' | 'failed' | 'ended';
export type LevelState = 'refused' | 'none' | 'flat' | 'asking';
type AimWay = Extract<Way, { id: 'aim' }>;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const both = (xs: string[], and: string) => xs.filter(Boolean).join(` ${and} `);
const num = (v: number) => Math.abs(v).toFixed(1);

const en = {
	more: 'Lines, tilt and the subject on the live picture', open: 'Use the camera', close: 'Close the camera', region: 'Camera', picture: 'Live picture from the camera', starting: 'The camera is starting. Your browser may first ask you to allow it.', on: 'The camera is on.',
	stays: 'The live picture stays on this device. The photo you take opens in the analyser. It is kept only in this page until you save it, so it is gone if the page is closed before that.',
	take: 'Take the photo', taking: 'Taking the photo', taken: 'The photo is taken and the camera is off. The photo is kept only in this page until you save it.', closed: 'The camera is off, because another photo was opened.', hidden: 'The camera is off, because this page was out of sight: another tab or app was open, or the screen was locked. “Use the camera” starts the camera again.',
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
	grid: 'Lines over the picture (grid)', noGrid: 'No lines',
	level: 'Show the camera’s tilt (electronic level)', levelTitle: 'Tilt of the camera',
	levelHint: 'The short marks at the sides stay still. The long line shows where level is, read from the motion sensor. When the camera is held level, the line lies straight between the marks.',
	lean: (d: number) => (Math.abs(d) < 0.05 ? 'The camera is level: 0.0°.' : `The camera is tilted ${num(d)}° to the ${d > 0 ? 'left (anticlockwise)' : 'right (clockwise)'}.`), degrees: (d: number) => `${num(d)}°`,
	levelState: {
		asking: 'Waiting for the motion sensor.', refused: 'The browser did not get permission to use the motion sensor, so the tilt cannot be shown. After the photo is taken, the analyser looks for the tilt in the lines of the photo. It gives a number only when enough lines show the same tilt.',
		none: 'This device gives no motion sensor readings, so the tilt cannot be shown. After the photo is taken, the analyser looks for the tilt in the lines of the photo. It gives a number only when enough lines show the same tilt.', flat: 'The camera points almost straight down or up, and in that position there is no level to show.',
	} satisfies Record<LevelState, string>,
	follow: 'Find the subject', followTitle: 'Subject',
	followHint: (mb: number) => `Marks what the analyser takes for the subject and updates it while the camera moves. The first time, this downloads about ${Math.round(mb)} MB, which the browser then keeps. The same files are used to analyse the photo.`,
	loading: (p: number) => `Loading the subject finder, ${p}%`, looking: 'Looking for the subject.', nothing: 'No subject found in the picture right now.', notFollowed: 'The subject finder did not load, or it stopped. The camera, the lines and the tilt still work. Check the connection and press “Find the subject” to try again.',
	found: (n: number) => (n === 1 ? 'One subject is marked.' : `Subjects marked: ${n}.`), which: 'Subjects used for the frames', whichHint: 'The frames below are worked out from the subjects that are switched on here. Pressing a name, or its box on the picture, switches it on or off.',
	where: (x: number, y: number) => { const a = x < 0.4 ? 'left' : x > 0.6 ? 'right' : '', b = y < 0.4 ? 'upper' : y > 0.6 ? 'lower' : ''; return b ? `${b} ${a || 'middle'}` : a || 'middle'; },
	frame: 'A frame to aim for', noFrame: 'No frame', byHand: 'Draw my own',
	frameNeeds: 'A frame is a part of the picture that you would like to fill the whole photo. Its place is worked out from the subject, so “Find the subject” has to be on and a subject has to be marked.',
	frameHint: 'A frame is a part of the picture that you would like to fill the whole photo. Pick one, and the words under the picture say where it lies while you move. Nothing is picked for you, and the photo can be taken at any moment, with or without a frame.',
	frameGrid: (m: string) => `Places for the subject (${m})`, frameNoGrid: 'Choosing lines above adds frames that put the subject on those lines.', noPlaces: 'With the subject where it is now, these lines give no frame.',
	handHint: 'Drag on the picture to draw a frame, or drag inside the frame to move it. The sliders do the same.', handX: 'Frame, left to right', handY: 'Frame, top to bottom', handSize: 'Size of the frame',
	way: {
		aim: (w: AimWay) => `Your frame is ${both([w.across ? `further ${w.across > 0 ? 'right' : 'left'} (${pct(Math.abs(w.dx))} of the picture’s width)` : '', w.down ? `${w.down > 0 ? 'lower' : 'higher'} (${pct(Math.abs(w.dy))} of its height)` : ''], 'and')}. Pointing the camera ${both([w.across ? (w.across > 0 ? 'right' : 'left') : '', w.down ? (w.down > 0 ? 'down' : 'up') : ''], 'and')} brings it to the middle.`,
		closer: (size: number, zoom: boolean) => `Your frame takes up ${pct(size)} of the picture’s width. Walking closer${zoom ? `, or zooming in ${(1 / size).toFixed(1)} times,` : ''} makes it fill the picture.`,
		back: (size: number, zoom: boolean) => `Your frame is ${size.toFixed(1)} times as wide as the picture. Stepping back${zoom ? ' or zooming out' : ''} brings all of it in.`,
		same: 'The picture and your frame now cover the same part of the scene.',
	},
	lost: 'The subject is out of sight, so the place of your frame is not known. The words come back when the subject is found again.',
	away: 'The subject was out of sight for a while, so your frame was put away. It can be picked again.',
	turned: 'The device was turned, so your frame was put away. It can be picked again when a subject is marked.',
	zoom: 'Zoom', zoomNow: (z: number) => `${z.toFixed(1)}x`, zoomHint: 'Zooming keeps the background the same size compared with the subject. Walking closer makes the subject larger against the background (perspective).',
};
type Words = typeof en;
const comma = (s: string) => s.replace('.', ',');
const uk: Words = {
	more: 'Лінії, нахил і об’єкт на живому зображенні', open: 'Відкрити камеру', close: 'Закрити камеру', region: 'Камера', picture: 'Живе зображення з камери', starting: 'Камера вмикається. Браузер може запитати, чи можна цій сторінці нею користуватися.', on: 'Камеру ввімкнено.',
	stays: 'Живе зображення залишається на цьому пристрої. Зроблене фото відкриється в аналізаторі. Воно є лише на цій сторінці, доки ви його не збережете, тому зникне, якщо закрити сторінку раніше.',
	take: 'Зробити фото', taking: 'Роблю фото', taken: 'Фото зроблено, камеру вимкнено. Фото є лише на цій сторінці, доки ви його не збережете.', closed: 'Камеру вимкнено, бо відкрито інше фото.', hidden: 'Камеру вимкнено, бо цієї сторінки не було видно: відкрилася інша вкладка чи програма або заблокувався екран. Кнопка «Відкрити камеру» знову її вмикає.',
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
	grid: 'Лінії поверх зображення (сітка)', noGrid: 'Без ліній',
	level: 'Показати нахил камери (електронний рівень)', levelTitle: 'Нахил камери',
	levelHint: 'Короткі позначки з боків стоять на місці. Довга лінія показує, де горизонталь, за даними датчика руху. Коли камеру тримають рівно, лінія проходить прямо від однієї позначки до іншої.',
	lean: (d) => (Math.abs(d) < 0.05 ? 'Камера стоїть рівно: 0,0°.' : `Камера нахилена на ${comma(num(d))}° ${d > 0 ? 'ліворуч (проти годинникової стрілки)' : 'праворуч (за годинниковою стрілкою)'}.`), degrees: (d) => `${comma(num(d))}°`,
	levelState: {
		asking: 'Чекаю на дані датчика руху.', refused: 'Браузер не отримав дозволу на датчик руху, тому показати нахил неможливо. Коли фото буде зроблено, аналізатор шукатиме нахил за лініями на ньому. Число з’явиться, лише якщо достатньо ліній мають однаковий нахил.',
		none: 'Цей пристрій не передає даних датчика руху, тому показати нахил неможливо. Коли фото буде зроблено, аналізатор шукатиме нахил за лініями на ньому. Число з’явиться, лише якщо достатньо ліній мають однаковий нахил.', flat: 'Камера дивиться майже прямо вниз або вгору, і в такому положенні горизонталі не визначити.',
	},
	follow: 'Знайти об’єкт', followTitle: 'Об’єкт',
	followHint: (mb) => `Позначає те, що аналізатор вважає об’єктом, і оновлює позначку, поки камера рухається. Першого разу завантажується приблизно ${Math.round(mb)} МБ, далі браузер зберігає ці файли. Ті самі файли потрібні й для аналізу фото.`,
	loading: (p) => `Завантажую пошук об’єкта, ${p}%`, looking: 'Шукаю об’єкт.', nothing: 'Зараз на зображенні об’єкта не знайдено.', notFollowed: 'Пошук об’єкта не завантажився або зупинився. Камера, лінії та нахил працюють і без нього. Щоб спробувати ще раз, перевірте з’єднання й натисніть «Знайти об’єкт».',
	found: (n) => (n === 1 ? 'Позначено один об’єкт.' : `Позначено об’єктів: ${n}.`), which: 'Об’єкти, за якими визначаються кадри', whichHint: 'Кадри нижче визначаються за об’єктами, які тут увімкнено. Натисніть назву або рамку на зображенні, щоб увімкнути чи вимкнути об’єкт.',
	where: (x, y) => { const a = x < 0.4 ? 'ліворуч' : x > 0.6 ? 'праворуч' : '', b = y < 0.4 ? 'угорі' : y > 0.6 ? 'унизу' : ''; return a && b ? `${b} ${a}` : a || b || 'посередині'; },
	frame: 'Кадр, на який навести камеру', noFrame: 'Без кадру', byHand: 'Намалювати свій',
	frameNeeds: 'Кадр тут означає частину зображення, якою ви хочете заповнити все фото. Його місце визначається за об’єктом, тому потрібно, щоб було ввімкнено «Знайти об’єкт» і щоб об’єкт було позначено.',
	frameHint: 'Кадр тут означає частину зображення, якою ви хочете заповнити все фото. Оберіть його, і слова під зображенням показуватимуть, де він, поки ви рухаєтеся. За вас нічого не обрано, і фото можна зробити будь-якої миті, з кадром чи без нього.',
	frameGrid: (m) => `Місця для об’єкта (${m})`, frameNoGrid: 'Якщо обрати лінії вище, тут з’являться кадри, у яких об’єкт стоїть на цих лініях.', noPlaces: 'Там, де об’єкт зараз, ці лінії не дають жодного кадру.',
	handHint: 'Проведіть по зображенню, щоб намалювати кадр, або потягніть усередині кадру, щоб пересунути його. Повзунки роблять те саме.', handX: 'Кадр, зліва направо', handY: 'Кадр, згори вниз', handSize: 'Розмір кадру',
	way: {
		aim: (w) => `Ваш кадр ${both([w.across ? `${w.across > 0 ? 'правіше' : 'лівіше'} (на ${pct(Math.abs(w.dx))} ширини зображення)` : '', w.down ? `${w.down > 0 ? 'нижче' : 'вище'} (на ${pct(Math.abs(w.dy))} висоти)` : ''], 'і')}. Якщо спрямувати камеру ${both([w.across ? (w.across > 0 ? 'праворуч' : 'ліворуч') : '', w.down ? (w.down > 0 ? 'вниз' : 'вгору') : ''], 'і')}, він опиниться посередині.`,
		closer: (size, zoom) => `Ваш кадр займає ${pct(size)} ширини зображення. Якщо підійти ближче${zoom ? ` або наблизити зумом у ${comma((1 / size).toFixed(1))} раза` : ''}, він заповнить усе зображення.`,
		back: (size, zoom) => `Ваш кадр у ${comma(size.toFixed(1))} раза ширший за зображення. Якщо відійти назад${zoom ? ' або віддалити зумом' : ''}, він уміститься повністю.`,
		same: 'Зображення і ваш кадр зараз охоплюють ту саму частину сцени.',
	},
	lost: 'Об’єкта не видно, тому місце вашого кадру невідоме. Підказки повернуться, коли об’єкт знову буде знайдено.',
	away: 'Об’єкта певний час не було видно, тому ваш кадр прибрано. Його можна обрати знову.',
	turned: 'Пристрій повернули, тому ваш кадр прибрано. Його можна обрати знову, коли об’єкт буде позначено.',
	zoom: 'Зум', zoomNow: (z) => `${comma(z.toFixed(1))}x`, zoomHint: 'Зум не змінює розмір тла відносно об’єкта. Якщо підійти ближче, об’єкт стає більшим відносно тла (перспектива).',
};
export const cameraText = (lang: Lang): Words => (lang === 'uk' ? uk : en);
