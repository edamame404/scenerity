// The words of the crop made by hand, English and Ukrainian. Names of shapes and methods come from the analyser's own strings.ts, so one thing keeps one name.
import type { Lang } from '../../../i18n';

const words = {
	en: {
		title: 'Crop by hand', start: 'Crop by hand', edit: 'Change this crop by hand', done: 'Done',
		// a crop of a method, or the photo as shot, has taken the place of the crop made by hand
		aside: 'The crop you made by hand is put aside.', back: 'Bring back my crop by hand', other: 'Bring back my other crop by hand',
		// why the boxes of the subjects do not move for now
		busy: 'While you crop by hand, the boxes around the subjects cannot be moved, and dragging on the photo changes only the crop. Press Done under the photo to work with them again. The crop stays.',
		// stands in the place of the shapes for the cards, so that only one row of shapes is in use at a time
		shapesWait: 'While you crop by hand, the shapes for your crop are under the photo. The shapes for the cards below come back here after you press Done.',
		pressTaken: 'On. While you crop by hand, a press on the photo moves only the crop. After Done, a press looks for the thing at that place again.',
		howMouse: 'Drag a corner or a side to change the size. Drag the inside to move the crop. Hold Shift while you drag to keep its shape.',
		howTouch: 'Drag a corner or a side to change the size. Drag the inside to move the crop.',
		howKeys: 'With the keyboard, Tab goes to the frame of the crop. There the arrows move it, Shift with an arrow changes its width or height, plus and minus change its size, and Enter or Esc means Done.',
		shape: 'Shape of the crop, width : height (aspect ratio)', free: 'Free', grids: 'Lines over the crop (guide lines)', turnSpiral: 'Turn the spiral', exact: 'Exact place and size, and the keyboard',
		x: 'From the left', y: 'From the top', w: 'Width', h: 'Height', whole: 'Make the crop as large as the photo allows', frame: 'Crop frame', role: 'crop frame',
		px: (n: number) => `${n} px`, says: (x: number, y: number, w: number, h: number, kept: number) => `Crop ${w} by ${h} px, ${x} px from the left, ${y} px from the top, ${Math.round(kept * 100)}% of the photo.`,
	},
	uk: {
		title: 'Обрізання вручну', start: 'Обрізати вручну', edit: 'Змінити цей варіант вручну', done: 'Готово',
		aside: 'Ваше обрізання вручну відкладено.', back: 'Відновити обрізання вручну', other: 'Відновити інше обрізання вручну',
		busy: 'Поки ви обрізаєте вручну, перетягування на фото змінює лише рамку обрізання, а рамки об’єктів нерухомі. Щоб знову працювати з ними, натисніть «Готово» під фото. Рамка обрізання залишиться.',
		shapesWait: 'Поки ви обрізаєте вручну, формати для вашої рамки є під фото. Формати для карток нижче повернуться сюди, коли ви натиснете «Готово».',
		pressTaken: 'Увімкнено. Поки ви обрізаєте вручну, натискання на фото рухає лише рамку обрізання. Після «Готово» натискання знову шукатиме предмет у цьому місці.',
		howMouse: 'Щоб змінити розмір, потягніть за кут або сторону. Щоб пересунути рамку, потягніть усередині неї. Якщо під час цього тримати Shift, формат рамки не зміниться.',
		howTouch: 'Щоб змінити розмір, потягніть за кут або сторону. Щоб пересунути рамку, потягніть усередині неї.',
		howKeys: 'З клавіатури до рамки веде Tab. Там стрілки пересувають її, Shift зі стрілкою змінює ширину або висоту, плюс і мінус змінюють розмір, а Enter або Esc означає «Готово».',
		shape: 'Формат рамки, ширина : висота (співвідношення сторін)', free: 'Вільний', grids: 'Лінії поверх рамки (сітка для композиції)', turnSpiral: 'Повернути спіраль', exact: 'Точне місце й розмір, а також клавіатура',
		x: 'Від лівого краю', y: 'Від верхнього краю', w: 'Ширина', h: 'Висота', whole: 'Зробити рамку якомога більшою', frame: 'Рамка обрізання', role: 'рамка обрізання',
		px: (n: number) => `${n} пкс`, says: (x: number, y: number, w: number, h: number, kept: number) => `Рамка ${w} на ${h} пкс, від лівого краю ${x} пкс, від верхнього ${y} пкс, залишається ${Math.round(kept * 100)}% фото.`,
	},
};
export type Words = (typeof words)['en'];
export const freeText = (lang: Lang): Words => (lang === 'uk' ? words.uk : words.en);
