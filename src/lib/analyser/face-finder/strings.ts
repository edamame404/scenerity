// The words about faces, in English and Ukrainian. The rule of the app: say what was found and what a crop does, and leave the choice to the visitor.
import type { Lang } from '../../../i18n';
import type { Side } from '../core.ts';
import type { FaceInCrop } from './find.ts';

const pct = (v: number) => `${Math.min(99, Math.max(1, Math.round(v * 100)))}%`;       // a cut face is never 0% or 100% in the picture
const join = (xs: string[], and: string) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${and} ${xs[xs.length - 1]}`);
/** The numbers of some faces, smallest first. Four or more in a row are told by the first and the last of them: 1 to 4, 7 and 9. */
function list(ids: number[], and: string, row: (a: number, b: number) => string) {
	const parts: string[] = [];
	for (let i = 0, j = 0; i < ids.length; i = j + 1) {
		for (j = i; ids[j + 1] === ids[j] + 1; j++);
		parts.push(...(j - i > 2 ? [row(ids[i], ids[j])] : ids.slice(i, j + 1).map(String)));
	}
	return join(parts, and);
}
const enSide: Record<Side, string> = { left: 'left', right: 'right', top: 'top', bottom: 'bottom' }, enFaces = (ids: number[]) => `${ids.length === 1 ? 'face' : 'faces'} ${list(ids, 'and', (a, b) => `${a} to ${b}`)}`;
const ukSide: Record<Side, string> = { left: 'лівий', right: 'правий', top: 'верхній', bottom: 'нижній' }, ukAt: Record<Side, string> = { left: 'ліворуч', right: 'праворуч', top: 'згори', bottom: 'знизу' }, ukFaces = (ids: number[]) => `обличчя ${ukIds(ids)}`, ukIds = (ids: number[]) => list(ids, 'і', (a, b) => `від ${a} до ${b}`);
const enEdges = (sides: Side[]) => `${join(sides.map((s) => enSide[s]), 'and')} ${sides.length > 1 ? 'edges' : 'edge'}`, ukEdges = (sides: Side[]) => `${join(sides.map((s) => ukSide[s]), 'і')} ${sides.length > 1 ? 'краї' : 'край'}`;
const lead = (s: string) => s[0].toUpperCase() + s.slice(1);
/** 1 обличчя, 2 обличчя, 5 облич. */
const ukCount = (n: number) => (n % 10 >= 1 && n % 10 <= 4 && (n % 100 < 11 || n % 100 > 14) ? 'обличчя' : 'облич');

/** `ids` are always the numbers of one or more faces, smallest first. Faces that share the same fate share a sentence. */
export interface FaceText {
	title: string; show: string; found: (n: number) => string; name: (id: number) => string; inPhoto: string;
	/** What the outlines on the photo are, after the number of faces found. */
	marked: (n: number) => string;
	/** After "No faces were found": which faces are missed. */
	none: string;
	/** What the reading does, in short. It stands under the switch while the reading is off. */
	about: string;
	/** The closed line under it, and what it holds: what the finder misses or takes for a face, and where the outline runs. */
	boxTitle: string; box: string;
	/** The edges of the crop that run through some faces. `turned`: the rotation cuts into them too, or alone when there are no edges. */
	cut: (ids: number[], sides: Side[], turned: boolean) => string;
	/** How much of each of these faces is left, counted from the whole face. */
	stays: (faces: Pick<FaceInCrop, 'id' | 'stays'>[]) => string;
	/** Why some outlines are dashed. */
	dashed: string;
	out: (ids: number[]) => string; turnedOut: (ids: number[]) => string;
	/** The chosen crop touches none of the `n` faces. */
	allWhole: (n: number) => string;
	/** The short lines of a card: the faces this crop cuts, and those it leaves out. */
	cuts: (ids: number[]) => string; leaves: (ids: number[]) => string;
	/** The same as one sentence for screen readers. One of the two may be empty. */
	inShort: (cut: number[], out: number[]) => string;
	/** With "Names of things" switched on too: in how many of the places it called "person" a face was found. It names a kind of thing and nobody in particular, and the words say so. */
	onPeople: (found: number, people: number) => string;
	/** The photo as shot already cuts these faces, or its edge touches them. */
	already: (ids: number[], sides: Side[]) => string;
	/** Beside a person that the object finder found. */
	noFace: string;
}
const en: FaceText = {
	title: 'Faces', show: 'Show faces', inPhoto: 'The whole photo is in the picture.', name: (id) => `Face ${id}`,
	found: (n) => (n === 0 ? 'No faces were found.' : `${n} ${n === 1 ? 'face was' : 'faces were'} found.`),
	marked: (n) => `A yellow outline with a number marks ${n === 1 ? 'it' : 'each one'}.`,
	none: 'A face that is very small, turned away or covered can be missed, and so can a face in a photo that lies on its side or upside down.',
	about: 'Puts a yellow outline with a number around everything that looks like a face. Under each crop you then see which of these faces it cuts and which it leaves out. It does not work out who anybody is.',
	boxTitle: 'Where mistakes with faces are possible',
	box: 'The analyser can miss a face that is very small, turned away or covered, or a face in a photo that lies on its side or upside down. A painted, printed or carved face counts too, and now and then it marks something that is no face. The outline runs from about the hairline to the chin. It leaves out hair and hats, and often the ears, so a crop can cut them while the face counts as whole.',
	cut: (ids, sides, turned) => (sides.length === 4 ? `This whole crop lies inside ${enFaces(ids)}.` : turned ? `The rotation ${sides.length ? `and the ${enEdges(sides)} of this crop cut` : 'cuts'} into ${enFaces(ids)}.` : `The ${enEdges(sides)} of this crop ${sides.length > 1 ? 'run' : 'runs'} through ${enFaces(ids)}.`),
	stays: (f) => (f.length === 1 ? `About ${pct(f[0].stays)} of it stays in the picture.` : `About ${join(f.map((x) => `${pct(x.stays)} of face ${x.id}`), 'and')} stay in the picture.`),
	dashed: 'A dashed outline marks a face that the crop or the rotation cuts.',
	out: (ids) => `${lead(enFaces(ids))} ${ids.length === 1 ? 'is' : 'are'} outside this crop.`,
	turnedOut: (ids) => `The rotation takes ${enFaces(ids)} out of the picture.`,
	allWhole: (n) => (n === 1 ? 'The face is whole in this crop.' : 'This crop cuts none of the faces that were found and leaves none of them out.'),
	cuts: (ids) => `cuts into ${enFaces(ids)}`, leaves: (ids) => `leaves out ${enFaces(ids)}`,
	inShort: (cut, out) => `This crop ${[cut.length && en.cuts(cut), out.length && en.leaves(out)].filter(Boolean).join(' and ')}.`,
	onPeople: (found, people) => `“Names of things” marked ${people} ${people === 1 ? 'place' : 'places'} in the photo with the word “person”. ${people === 1 ? (found ? 'A face was found there.' : 'No face was found there.') : `A face was found in ${found} of them.`}`,
	already: (ids, sides) => `${lead(enFaces(ids))} ${ids.length === 1 ? 'touches' : 'touch'} the ${enEdges(sides)} of the photo itself, so part of ${ids.length === 1 ? 'it' : 'each'} may be missing already.`,
	noFace: 'No face was found on this person.',
};
const uk: FaceText = {
	title: 'Обличчя', show: 'Показати обличчя', inPhoto: 'У кадрі все фото.', name: (id) => `Обличчя ${id}`,
	found: (n) => (n === 0 ? 'Облич не знайдено.' : `Знайдено ${n} ${ukCount(n)}.`),
	marked: (n) => `${n === 1 ? 'Воно' : 'Кожне'} обведене жовтою рамкою з номером.`,
	none: 'Непоміченим може лишитися обличчя, яке дуже мале, відвернуте чи закрите, а також обличчя на фото, що лежить на боці або перевернуте догори ногами.',
	about: 'Обводить жовтою рамкою з номером усе, що схоже на обличчя. Під кожним варіантом обрізання тоді видно, від яких із цих облич він зрізає частину, а які лишає поза кадром. Хто саме на фото, аналізатор не визначає.',
	boxTitle: 'Де з обличчями можливі помилки',
	box: 'Аналізатор може не помітити обличчя, яке дуже мале, відвернуте чи закрите, а також обличчя на фото, що лежить на боці або перевернуте догори ногами. Намальоване, надруковане або різьблене обличчя теж рахується, а інколи позначка з’являється там, де обличчя немає. Рамка йде приблизно від лінії волосся до підборіддя. Волосся й капелюх лишаються поза рамкою, а часто й вуха, тому кадр може їх зрізати, хоча обличчя вважається цілим.',
	cut: (ids, sides, turned) => (sides.length === 4 ? `Увесь цей варіант лежить усередині ${ids.length === 1 ? 'рамки обличчя' : 'рамок облич'} ${ukIds(ids)}.` : turned ? `Поворот${sides.length ? `${sides.length > 1 ? ',' : ' і'} ${ukEdges(sides)} цього варіанта зрізають` : ' зрізає'} частину ${ids.length === 1 ? 'обличчя' : 'кожного з облич'} ${ukIds(ids)}.` : `${lead(ukEdges(sides))} цього варіанта ${sides.length > 1 ? 'проходять' : 'проходить'} через ${ukFaces(ids)}.`),
	stays: (f) => `У кадрі лишається приблизно ${f.length === 1 ? `${pct(f[0].stays)} обличчя` : join(f.map((x) => `${pct(x.stays)} обличчя ${x.id}`), 'і')}.`,
	dashed: 'Пунктирна рамка означає, що варіант або поворот зрізає частину цього обличчя.',
	out: (ids) => `${lead(ukFaces(ids))} поза кадром у цьому варіанті.`,
	turnedOut: (ids) => `Після повороту ${ukFaces(ids)} ${ids.length === 1 ? 'опиняється' : 'опиняються'} поза кадром.`,
	allWhole: (n) => (n === 1 ? 'У цьому варіанті обличчя ціле.' : 'У цьому варіанті всі знайдені обличчя цілі, і жодне не лишилося поза кадром.'),
	cuts: (ids) => `зрізає частину ${ids.length === 1 ? 'обличчя' : 'кожного з облич'} ${ukIds(ids)}`, leaves: (ids) => `поза кадром: ${ukFaces(ids)}`,
	inShort: (cut, out) => `Цей варіант ${!cut.length ? `лишає поза кадром ${ukFaces(out)}` : `${uk.cuts(cut)}${out.length ? `, а ${ukFaces(out)} лишає поза кадром` : ''}`}.`,
	onPeople: (found, people) => `Вимірювання «Назви предметів» позначило словом «людина» стільки місць на фото: ${people}. ${people === 1 ? (found ? 'Там знайдено обличчя.' : 'Обличчя там не знайдено.') : found ? `Обличчя знайдено в ${found} з них.` : 'У жодному з них обличчя не знайдено.'}`,
	already: (ids, sides) => `${lead(ukFaces(ids))} ${ids.length === 1 ? 'торкається' : 'торкаються'} краю самого фото ${join(sides.map((s) => ukAt[s]), 'і')}, тож частини вже може бракувати.`,
	noFace: 'У цієї людини обличчя не знайдено.',
};
/** The page exists in English and Ukrainian; every other language gets English. */
export const faceText = (lang: Lang): FaceText => (lang === 'uk' ? uk : en);
