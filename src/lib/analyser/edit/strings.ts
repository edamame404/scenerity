// Every word of the part "Light and colour", in English and Ukrainian. Everyday words first, the photography term in brackets.
// Every control says what it does and what it costs. The page shows what is possible, suggests no value, and the visitor chooses.
// Names are at most 28 characters, so that a name and its number fit side by side on a phone 320 px wide. strings.ts of the page takes the names from here, so the tips and the sliders always agree.
import type { Way, Why } from './match.ts';
import type { BandKnob, ZoneKnob } from './colours.ts';
import { partWords } from './colour-words.ts';
import type { Thing } from './things.ts';
export type Lang = 'en' | 'uk';
/** The twelve sliders in the order of the page, then the three controls under "More", then the sliders for the tint of dark, middle and bright parts and for single colours (colours.ts). White balance has its own part with its own words. */
export type Slider = 'exposure' | 'brightness' | 'contrast' | 'highlights' | 'shadows' | 'saturation' | 'vibrance' | 'sharpness' | 'definition' | 'noise' | 'vignette' | 'grain' | 'white' | 'black' | ZoneKnob | BandKnob;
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
	line: 'Move a slider, and the photo changes right away. At 0 it is as shot. Your original file is never changed, and everything stays on your device.',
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
		...partWords.en.controls,
	} as Record<Control, Words>, parts: partWords.en,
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
		title: 'At full size', line: 'A piece of the photo with every pixel in its real size. Sharpness and noise reduction change single pixels, so in the small photo on this page they are hardly visible.',
		before: 'Before', after: 'After', choose: 'Choose the place', asks: 'Press the photo where you want to look closer.', stop: 'Stop choosing', stopped: 'Choosing is off.', across: 'Across', down: 'Down',
		at: (x: number, y: number) => `The window shows a place ${Math.round(x * 100)}% from the left and ${Math.round(y * 100)}% from the top.`, picture: (when: string) => `A piece of the photo at full size: ${when}`, working: 'Reading this piece.', failed: 'This piece could not be read. If the file was moved or renamed after you opened it, put it back as it was and choose the place again.',
	},
	steps: {
		title: 'Your steps', none: 'No changes yet. Each change appears here, and any of them can be left out later.', out: 'Leave out', back: 'Put back', isOut: 'left out', isBack: 'put back', replaced: 'a later step on the same control replaces it', copied: 'copied from another photo', why: 'Why you made this change (optional)',
		told: (name: string, was: string, now: string) => `${name}: ${was} → ${now}`, toldLong: (name: string, was: string, now: string) => `${name}: from ${was} to ${now}`,
		order: 'The changes are always worked out in one order, whatever order you made them in: noise reduction, white balance, exposure, brightness, dark and bright parts, contrast, white point, black point, curve, definition, single colours, pale colours, all colours, tint of dark and bright parts, sharpness, vignette, grain.',
		kept: 'The steps and your reasons stay on this page until you close or reload it. They are not written into the saved copy.',
	},
	copy: {
		title: 'Use these settings on other photos', line: 'Tick the photos that get the same light and colour settings. Settings they already have in this part are replaced. Their crop, rotation and white balance stay as they are.',
		which: 'Photos', has: 'has its own settings', every: 'Tick all', nobody: 'Untick all', go: (n: number) => (n ? `Copy to ${n} ${n === 1 ? 'photo' : 'photos'}` : 'Copy'), none: 'No photo is ticked yet.', nothing: 'All settings are at 0 here, so there is nothing to copy yet.', done: (n: number) => `Copied to ${n} ${n === 1 ? 'photo' : 'photos'}.`,
		differ: 'The same numbers can look different on another photo, because its light and colours are different.',
	},
	presets: {
		title: 'Your presets', line: 'A preset keeps your settings under a name, so you can use them on another photo with one press. It holds all sliders of this part and the curve, and the white balance if you tick it. Crop, rotation, subjects and your reasons are not in it.',
		name: 'Name of the preset', save: 'Save as a preset', replace: 'Replace this preset', balance: 'Keep the white balance in it too', balanceNote: 'White balance fits the light a photo was taken in. In other light the same numbers can add a tint.',
		nothing: 'All settings are at 0 here, so there is nothing to save yet.', noName: 'Type a name for the preset first.', twin: (name: string) => `There is already a preset called “${name}”. Saving puts the new settings in its place.`,
		list: 'Saved presets', small: 'The small pictures show this photo with each preset.', use: (name: string) => `Use the preset ${name}`, has: 'with white balance', remove: 'Delete', removeOf: (name: string) => `Delete the preset ${name}`, back: (name: string) => `Bring “${name}” back`,
		saved: (name: string) => `The preset “${name}” is saved.`, used: (name: string) => `The preset “${name}” is on the photo. It took the place of the settings that were here. Undo brings them back.`, usedBalance: (name: string) => `The preset “${name}” is on the photo, with its white balance. Undo brings the light and colour settings back. The white balance is changed back in its own part.`, removed: (name: string) => `The preset “${name}” is deleted. Photos that use its settings stay as they are.`, returned: (name: string) => `The preset “${name}” is back.`,
		failed: 'This browser does not let the page keep presets. That can happen in a private window or when its storage is full.', step: (name: string) => `from the preset “${name}”`,
		kept: 'Presets are kept in this browser on this device and are sent nowhere. Another browser or device does not have them. They are lost when you clear the data of this site, and Safari can delete them after seven days of use without a visit here.',
	},
	match: {
		title: 'Match the look of the other photos to this one', line: 'The open photo, as it looks now, is the model. For every other photo of your list the page works out seven versions that come closer to it. Press the one you want, for each photo or for all at once. Nothing changes until you press “Use”.',
		go: 'Show what is possible', again: 'Work it out again', halt: 'Stop', now: 'As it is now', all: 'For all photos', none: 'Leave all as they are', strength: 'Strength', strengthNote: 'At 100% a photo comes as close to the model as this way can bring it. At 0% it is as it was when the versions were worked out.',
		about: 'What each way does and costs',
		ways: {
			bright: { name: 'Brightness', does: 'Brings the middle brightness of the photo as close to that of the model as Exposure can here. It moves only Exposure.', costs: 'dark and bright parts move along, so a bright sky can turn fully white.' },
			light: { name: 'Light', does: 'Also brings the dark and the bright parts closer. It moves Exposure, Contrast, Bright parts and Dark parts. The colours are not matched.', costs: 'a photo taken in different light can look flatter or harder than it was, and grain (noise) in dark parts can show more.' },
			tint: { name: 'Light and tint', does: 'Does the same with light, and then gives the greys of the photo the tint they have in the model. It also moves the white balance.', costs: 'all colours shift a little with the greys. Something that is slightly coloured in real life can be taken for grey.' },
			colour: { name: 'All colours', does: 'Does the same with light, and brings the average colour of the whole photo and its strength closer to the model. It also moves the white balance and All colours (saturation).', costs: 'the page cannot tell the colour of the light from the colour of the things. Autumn leaves or green water can lose their colour next to a grey model.' },
			zones: { name: 'Tint by brightness', does: 'Does the same with light, and then gives the dark, the middle and the bright parts a tint of their own, as in the model. So cool shadows and warm bright parts can both come over. It moves the six sliders under “Tint of dark and bright parts”.', costs: 'a tint that belongs to a thing, such as green water or a brick wall, can be taken for the colour of the light, though strong colours count less.' },
			bands: { name: 'Colour by colour', does: 'Does the same as “Tint by brightness”, and then brings each colour that both photos have closer to the same colour in the model: greens to greens, blues to blues. Colours that only one of the photos has stay as they are. It also moves the sliders under “One colour at a time”.', costs: 'the page knows the colour and not the thing, so green water can follow the green of leaves. This way moves many sliders.' },
			things: { name: 'Like with like', does: 'Recognises sky, water, plants, people, ground, buildings and mountains in both photos and compares each with its own kind: sky with sky, water with water. Light and colours are worked out only from what both photos have, so a swan or a boat that is in one photo has no say in the tint. It moves the same sliders as “Colour by colour”.', costs: 'the page can take one thing for another, for example dark green water for grass. It names what it compared, so you can check. The sliders change the whole photo, so other things of the same colour change too.' },
		} as Record<Way, Words>,
		limits: 'The sliders move only within limits, so photos that are very different come closer without becoming alike. The whole photo is read, without your crop. Film grain, sharpness, noise reduction, definition and vignette are not matched and stay as they are.',
		kept: 'Crop and rotation stay as they are. In each photo the change is one step under “Your steps”. To take its light and colour back, open the photo and press Undo at the top of this part. Its white balance is changed back in the White balance part.',
		balance: { temperature: 'White balance, warmth', tint: 'White balance, tint' },
		things: { sky: 'sky', water: 'water', plants: 'plants', people: 'people', ground: 'ground', buildings: 'buildings', mountains: 'mountains' } as Record<Thing, string>, compared: (list: string[]) => `Compared: ${list.join(', ')}.`, bringing: (n: number) => `The part that recognises sky, water and plants is loading, ${n}% of 5 MB. This happens once, and your photos stay on your device.`,
		started: 'The photos are being read.', working: (i: number, n: number) => `Reading photo ${i} of ${n}.`, stopped: (n: number) => (n ? `Stopped. The photos read so far are here: ${n}.` : 'Stopped.'), done: (n: number) => `Seven versions are ready for ${n} ${n === 1 ? 'photo' : 'photos'}.`, bad: (names: string) => `These could not be opened: ${names}.`,
		stale: 'The model has changed, so the versions were taken away. Work them out again to see them for the photo as it is now.', choose: 'No version is chosen yet.', nothing: 'Choose a version for at least one photo first.',
		allNow: (way: string, n: number) => `${way} is chosen for ${n} ${n === 1 ? 'photo' : 'photos'}.`, noneNow: 'All photos stay as they are.', use: (n: number) => (n ? `Use on ${n} ${n === 1 ? 'photo' : 'photos'}` : 'Use'), used: (n: number) => `Used on ${n} ${n === 1 ? 'photo' : 'photos'}. Open a photo to change its sliders further.`,
		back: 'Take the last matching back', returned: (n: number) => `Taken back on ${n} ${n === 1 ? 'photo' : 'photos'}.`, changed: (n: number) => `Changed since then and left as they are: ${n}.`,
		more: (n: number) => `and ${n} more`, same: 'This version has the same settings as the photo now.', white: (a: number, b: number) => `White or almost white: ${enPct(a)} now, ${enPct(b)} then.`, black: (a: number, b: number) => `Black or almost black: ${enPct(a)} now, ${enPct(b)} then.`,
		why: { few: 'There is too little grey in this photo or in the model to compare a tint, so only the light is matched.', mono: 'This photo is black and white, so only its light is matched.', plain: 'The model is black and white, so it has no tint to compare, and only the light is matched.', far: 'A slider reached its limit here, so the photo stays further from the model.', apart: 'The page found nothing of the same kind in both photos, so only the light is matched.', unseen: 'The part that recognises things could not be loaded, so only the light is matched. Press “Work it out again” to try once more.' } as Record<Why, string>,
		step: (name: string) => `to match ${name}`,
		view: {
			open: 'Full screen', openOf: (name: string) => `${name}: look at it full screen`, openWay: (name: string, way: string) => `${name}, ${way}: look at it full screen`, title: 'The photo now and in one version', line: 'The line between the photo as it is now and the version', share: (n: number) => `${n}% as it is now, ${100 - n}% the version`,
			hint: 'Move the cursor or a finger across the photo. Left of the line it is as it is now, right of the line it is this version.', prev: 'Photo before', next: 'Next photo', nth: (i: number, n: number) => `${i} of ${n}`, ways: 'The version you see', take: 'Choose this version', beside: 'Model beside it', model: 'Model', close: 'Close', wait: 'The photo is being prepared.',
		},
	},
	/** For the page around the part. */
	page: {
		caption: 'With your choices, light and colour changed.', captionBoth: 'With your choices, light, colour and white balance changed.', whole: 'Whole photo',
		notes: 'The notes about light and colour in this list are about the photo as shot.', numbers: 'Light and colour with your changes', rest: 'Lines and subjects were measured in the photo as you opened it. Changes in light and colour do not move them.',
		row: 'light and colour changed', site: 'This photo belongs to the site. You can try the sliders on it, and it cannot be saved here.',
		bare: 'The straight lines are hidden here, because they cover the colours. They come back in the other tabs.',
		tonesOff: 'The tones are switched off, so that you can see the light and colour of the photo.',
		save: 'The copy has the light and colour you set here, worked out from your original file at full size. Fine texture can look slightly different there than in the smaller photo on this page. A JPEG is compressed again, which changes its pixels a little.',
		/** Between other tags of a file name. Plain letters only. */
		fileTag: 'light-colour',
	},
};
export type EditText = typeof en;
const uk: EditText = {
	title: 'Світло й колір',
	line: 'Рухайте повзунок, і фото одразу зміниться. На позначці 0 воно таке, як його знято. Ваш оригінальний файл залишається без змін, і все відбувається на вашому пристрої.',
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
		...partWords.uk.controls,
	}, parts: partWords.uk,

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
		title: 'У повному розмірі', line: 'Частина фото, на якій кожен піксель має справжній розмір. Різкість і зменшення шуму змінюють окремі пікселі, тому на зменшеному фото на цій сторінці їх майже не видно.',
		before: 'До', after: 'Після', choose: 'Обрати місце', asks: 'Натисніть на фото там, де хочете роздивитися ближче.', stop: 'Скасувати вибір', stopped: 'Вибір місця скасовано.', across: 'По горизонталі', down: 'По вертикалі',
		at: (x, y) => `Вікно показує місце за ${Math.round(x * 100)}% від лівого краю і ${Math.round(y * 100)}% від верхнього.`, picture: (when) => `Частина фото в повному розмірі: ${when}`, working: 'Читаю цю частину.', failed: 'Цю частину не вдалося прочитати. Якщо після відкриття файл перемістили або перейменували, поверніть його на старе місце під старою назвою й оберіть місце ще раз.',
	},
	steps: {
		title: 'Ваші кроки', none: 'Змін ще немає. Кожна зміна з’явиться тут, і будь-яку можна буде потім вилучити.', out: 'Вилучити', back: 'Повернути', isOut: 'вилучено', isBack: 'повернуто', replaced: 'її замінює пізніша зміна того самого повзунка', copied: 'скопійовано з іншого фото', why: 'Чому ви це змінили (необов’язково)',
		told: (name, was, now) => `${name}: ${was} → ${now}`, toldLong: (name, was, now) => `${name}: було ${was}, стало ${now}`,
		order: 'Зміни завжди обчислюються в одному порядку, хоч би в якому порядку ви їх робили: зменшення шуму, баланс білого, експозиція, яскравість, темні й світлі місця, контраст, точка білого, точка чорного, крива, чіткість, окремі кольори, бліді кольори, усі кольори, відтінок темних і світлих місць, різкість, віньєтка, зерно.',
		kept: 'Кроки й ваші причини залишаються на цій сторінці, доки ви її не закриєте або не перезавантажите. У збережену копію вони не записуються.',
	},
	copy: {
		title: 'Застосувати до інших фото', line: 'Позначте фото, які отримають такі самі налаштування світла й кольору. Якщо вони вже мають налаштування в цьому розділі, їх буде замінено. Обрізання, поворот і баланс білого цих фото залишаться без змін.',
		which: 'Фото', has: 'має власні налаштування', every: 'Позначити всі', nobody: 'Зняти позначки', go: (n) => (n ? `Скопіювати (фото: ${n})` : 'Скопіювати'), none: 'Жодного фото ще не позначено.', nothing: 'Тут усі налаштування на 0, тому копіювати ще нічого.', done: (n) => `Скопійовано. Фото: ${n}.`,
		differ: 'Ті самі числа можуть дати інший вигляд на іншому фото, бо там інші світло й кольори.',
	},
	presets: {
		title: 'Ваші пресети', line: 'Пресет зберігає ваші налаштування під назвою, щоб застосувати їх до іншого фото одним натисканням. У ньому всі повзунки цього розділу та крива, а також баланс білого, якщо ви його позначите. Обрізання, поворот, об’єкти й ваші причини до нього не входять.',
		name: 'Назва пресету', save: 'Зберегти як пресет', replace: 'Замінити цей пресет', balance: 'Зберегти в ньому й баланс білого', balanceNote: 'Баланс білого відповідає світлу, у якому знято фото. За іншого світла ті самі числа можуть додати відтінок.',
		nothing: 'Тут усі налаштування на 0, тому зберігати ще нічого.', noName: 'Спершу введіть назву пресету.', twin: (name) => `Пресет «${name}» уже є. Якщо зберегти, нові налаштування замінять старі.`,
		list: 'Збережені пресети', small: 'Маленькі зображення показують це фото з кожним пресетом.', use: (name) => `Застосувати пресет ${name}`, has: 'з балансом білого', remove: 'Видалити', removeOf: (name) => `Видалити пресет ${name}`, back: (name) => `Повернути «${name}»`,
		saved: (name) => `Пресет «${name}» збережено.`, used: (name) => `Пресет «${name}» застосовано до фото. Він замінив налаштування, які тут були. Кнопка «Скасувати» поверне їх.`, usedBalance: (name) => `Пресет «${name}» застосовано до фото разом із балансом білого. Кнопка «Скасувати» поверне налаштування світла й кольору. Баланс білого можна змінити назад у його власному розділі.`, removed: (name) => `Пресет «${name}» видалено. Фото з його налаштуваннями залишаються без змін.`, returned: (name) => `Пресет «${name}» знову у списку.`,
		failed: 'Цей браузер не дає сторінці зберігати пресети. Так буває в приватному вікні або коли його сховище заповнене.', step: (name) => `з пресету «${name}»`,
		kept: 'Пресети зберігаються в цьому браузері на цьому пристрої й нікуди не надсилаються. В іншому браузері чи на іншому пристрої їх немає. Вони зникнуть, якщо очистити дані цього сайту, а Safari може видалити їх після семи днів користування без відвідин цієї сторінки.',
	},
	match: {
		title: 'Зробити інші фото схожими на це', line: 'Зразком стає відкрите фото, яким воно є зараз. Для кожного іншого фото зі списку сторінка підбирає сім варіантів, ближчих до нього. Натисніть потрібний: для кожного фото окремо або для всіх одразу. Нічого не зміниться, доки ви не натиснете «Застосувати».',
		go: 'Показати можливі варіанти', again: 'Підібрати ще раз', halt: 'Зупинити', now: 'Як зараз', all: 'Для всіх фото', none: 'Залишити всі як є', strength: 'Сила', strengthNote: 'На 100% фото наближається до зразка настільки, наскільки може цей спосіб. На 0% воно таке, яким було, коли сторінка підбирала варіанти.',
		about: 'Що робить кожен спосіб і чого це коштує',
		ways: {
			bright: { name: 'Яскравість', does: 'Наближає середню яскравість фото до яскравості зразка, наскільки дозволяє межа експозиції. Рухає лише повзунок «Експозиція».', costs: 'темні й світлі частини змінюються разом із нею, тому світле небо може стати зовсім білим.' },
			light: { name: 'Світло', does: 'Наближає ще й темні та світлі місця. Рухає повзунки «Експозиція», «Контраст», «Світлі місця» й «Темні місця». Кольори не підбирає.', costs: 'фото, зняте за іншого світла, може стати пласкішим або різкішим за контрастом, а в темних частинах може бути помітніше зерно (шум).' },
			tint: { name: 'Світло й відтінок', does: 'Робить те саме зі світлом, а потім дає сірим місцям фото той відтінок, який вони мають у зразку. Змінює ще й баланс білого.', costs: 'разом із сірим трохи зсуваються всі кольори. Те, що насправді має легкий колір, сторінка може прийняти за сіре.' },
			colour: { name: 'Усі кольори', does: 'Робить те саме зі світлом і наближає до зразка середній колір усього фото та його силу. Змінює ще й баланс білого та насиченість усіх кольорів.', costs: 'сторінка не відрізняє колір світла від кольору речей. Поруч із сірим зразком осіннє листя чи зелена вода можуть втратити колір.' },
			zones: { name: 'Відтінок за яскравістю', does: 'Робить те саме зі світлом, а потім дає темним, середнім і світлим місцям власний відтінок, як у зразку. Тож холодні тіні й теплі світлі місця можуть перейти разом. Рухає шість повзунків у розділі «Відтінок темних і світлих місць».', costs: 'відтінок самої речі, наприклад зеленої води чи цегляної стіни, сторінка може прийняти за колір світла, хоча сильні кольори враховує менше.' },
			bands: { name: 'Колір за кольором', does: 'Робить те саме, що й «Відтінок за яскравістю», а потім наближає кожен колір, який є на обох фото, до такого самого кольору зразка: зелений до зеленого, синій до синього. Кольори, які є лише на одному з фото, залишаються як є. Рухає ще й повзунки в розділі «Кожен колір окремо».', costs: 'сторінка знає колір, а не річ, тому зелена вода може змінитися вслід за зеленню листя. Цей спосіб рухає багато повзунків.' },
			things: { name: 'Подібне з подібним', does: 'Розпізнає на обох фото небо, воду, рослини, людей, землю, будівлі й гори та порівнює кожне зі своїм: небо з небом, воду з водою. Світло й кольори підбирає лише за тим, що є на обох фото, тому лебідь чи човен, який є тільки на одному, не впливає на відтінок. Рухає ті самі повзунки, що й «Колір за кольором».', costs: 'сторінка може сплутати речі, наприклад прийняти темно-зелену воду за траву. Вона пише, що саме порівняла, тож це можна перевірити. Повзунки змінюють усе фото, тому інші речі такого самого кольору теж зміняться.' },
		},
		limits: 'Повзунки рухаються лише в певних межах, тому дуже різні фото стають ближчими, але не однаковими. Сторінка читає все фото, без вашого обрізання. Плівкове зерно, різкість, зменшення шуму, чіткість і віньєтку вона не підбирає, вони залишаються як є.',
		kept: 'Обрізання й поворот не змінюються. У кожному фото ця зміна стоїть одним кроком у списку «Ваші кроки». Щоб повернути світло й колір, відкрийте фото й натисніть «Скасувати» вгорі цього розділу. Баланс білого повертають у його власному розділі.',
		balance: { temperature: 'Баланс білого, теплота', tint: 'Баланс білого, відтінок' },
		things: { sky: 'небо', water: 'вода', plants: 'рослини', people: 'люди', ground: 'земля', buildings: 'будівлі', mountains: 'гори' }, compared: (list) => `Порівняно: ${list.join(', ')}.`, bringing: (n) => `Завантажується частина, яка розпізнає небо, воду й рослини: ${n}% із 5 МБ. Це відбувається один раз, а ваші фото залишаються на вашому пристрої.`,
		started: 'Сторінка читає фото.', working: (i, n) => `Читаю фото ${i} з ${n}.`, stopped: (n) => (n ? `Зупинено. Уже прочитані фото: ${n}.` : 'Зупинено.'), done: (n) => `Сім варіантів готові. Фото: ${n}.`, bad: (names) => `Не вдалося відкрити: ${names}.`,
		stale: 'Зразок змінився, тому варіанти прибрано. Підберіть їх ще раз для фото, яким воно є зараз.', choose: 'Жодного варіанта ще не обрано.', nothing: 'Спершу оберіть варіант хоча б для одного фото.',
		allNow: (way, n) => `Обрано «${way}». Фото: ${n}.`, noneNow: 'Усі фото залишаються як є.', use: (n) => (n ? `Застосувати (фото: ${n})` : 'Застосувати'), used: (n) => `Застосовано. Фото: ${n}. Відкрийте фото, щоб змінити його повзунки далі.`,
		back: 'Скасувати останнє застосування', returned: (n) => `Повернуто як було. Фото: ${n}.`, changed: (n) => `Змінені після того й залишені як є: ${n}.`,
		more: (n) => `і ще ${n}`, same: 'У цьому варіанті ті самі налаштування, що й зараз.', white: (a, b) => `Біле або майже біле: зараз ${ukPct(a)}, стане ${ukPct(b)}.`, black: (a, b) => `Чорне або майже чорне: зараз ${ukPct(a)}, стане ${ukPct(b)}.`,
		why: { few: 'У цьому фото або в зразку замало сірого, щоб порівняти відтінок, тому підібрано лише світло.', mono: 'Це фото чорно-біле, тому підібрано лише його світло.', plain: 'Зразок чорно-білий, тому відтінку для порівняння в ньому немає, і підібрано лише світло.', far: 'Повзунок дійшов до межі, тому фото залишилося далі від зразка.', apart: 'На обох фото не знайшлося нічого однакового, тому підібрано лише світло.', unseen: 'Частина, яка розпізнає речі, не завантажилася, тому підібрано лише світло. Щоб спробувати ще раз, натисніть «Підібрати ще раз».' },
		step: (name) => `щоб було схоже на ${name}`,
		view: {
			open: 'На весь екран', openOf: (name) => `${name}: відкрити на весь екран`, openWay: (name, way) => `${name}, «${way}»: відкрити на весь екран`, title: 'Фото зараз і в одному з варіантів', line: 'Лінія між фото, яким воно є зараз, і варіантом', share: (n) => `${n}% як зараз, ${100 - n}% варіант`,
			hint: 'Ведіть по фото курсором або пальцем. Ліворуч від лінії воно таке, як зараз, праворуч таке, як у цьому варіанті.', prev: 'Попереднє фото', next: 'Наступне фото', nth: (i, n) => `${i} з ${n}`, ways: 'Варіант, який ви бачите', take: 'Обрати цей варіант', beside: 'Зразок поруч', model: 'Зразок', close: 'Закрити', wait: 'Готую фото.',
		},
	},
	page: {
		caption: 'Світло й колір змінено за вашим вибором.', captionBoth: 'Світло, колір і баланс білого змінено за вашим вибором.', whole: 'Усе фото',
		notes: 'Примітки про світло й колір у цьому списку стосуються фото, як його знято.', numbers: 'Світло й колір із вашими змінами', rest: 'Лінії та об’єкти виміряно на фото, яке ви відкрили. Зміни світла й кольору їх не зсувають.',
		row: 'світло й колір змінено', site: 'Це фото належить сайту. На ньому можна спробувати повзунки, але зберегти його тут не можна.',
		bare: 'Прямі лінії тут приховано, бо вони закривають кольори. В інших вкладках вони з’являться знову.',
		tonesOff: 'Тони вимкнено, щоб на фото було видно світло й колір.',
		save: 'Копія має світло й колір, які ви тут налаштували, обчислені з вашого оригінального файлу в повному розмірі. Дрібна фактура в ній може трохи відрізнятися від зменшеного фото на цій сторінці. JPEG стискається ще раз, і це трохи змінює пікселі.',
		fileTag: 'svitlo-kolir',
	},
};
export const editText = (lang: Lang): EditText => (lang === 'uk' ? uk : en);
