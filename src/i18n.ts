/** Every language of the site, in the order the language list shows them: the two the site is written in, then the rest by name.
 *  `name` is the language's own name, `short` is what the header button shows, `tag` goes into <html lang> and `og` into the share tags.
 *  Texts: English and Ukrainian live here and in the content files; every other language lives in src/locales/<code>/. */
export const LANGUAGES = [
	{ code: 'en', name: 'English', short: 'EN', tag: 'en', og: 'en_US' },
	{ code: 'uk', name: 'Українська', short: 'УК', tag: 'uk', og: 'uk_UA' },
	{ code: 'de', name: 'Deutsch', short: 'DE', tag: 'de', og: 'de_DE' },
	{ code: 'es', name: 'Español', short: 'ES', tag: 'es', og: 'es_ES' },
	{ code: 'fr', name: 'Français', short: 'FR', tag: 'fr', og: 'fr_FR' },
	{ code: 'it', name: 'Italiano', short: 'IT', tag: 'it', og: 'it_IT' },
	{ code: 'pl', name: 'Polski', short: 'PL', tag: 'pl', og: 'pl_PL' },
	{ code: 'pt', name: 'Português', short: 'PT', tag: 'pt', og: 'pt_BR' },
	{ code: 'ja', name: '日本語', short: '日本語', tag: 'ja', og: 'ja_JP' },
	{ code: 'zh', name: '中文', short: '中文', tag: 'zh-Hans', og: 'zh_CN' },
] as const;
export type Lang = (typeof LANGUAGES)[number]['code'];
export const LANGS: Lang[] = LANGUAGES.map((l) => l.code);
export const langInfo = (lang: Lang) => LANGUAGES.find((l) => l.code === lang)!;

/** The page's address without its language: '/fr/about/' gives '/about/'. */
const plain = (pathname: string) => {
	const [, first] = pathname.split('/');
	return first !== 'en' && LANGS.includes(first as Lang) ? pathname.slice(first.length + 1) || '/' : pathname;
};

/** Language of a page, from its address: everything under /uk/ is Ukrainian, under /fr/ French; no prefix is English. */
export const langOf = (pathname: string): Lang => (plain(pathname) === pathname ? 'en' : (pathname.split('/')[1] as Lang));

/** Address of an English path in the given language. */
export const href = (lang: Lang, path: string) => (lang === 'en' ? path : `/${lang}${path}`);

/** The same page in another language. */
export const swapPath = (pathname: string, to: Lang) => href(to, plain(pathname));

/** Paths for the pages under src/pages/[lang]/: every language but English, which has no prefix. */
export const langPaths = () => LANGS.filter((l) => l !== 'en').map((lang) => ({ params: { lang } }));

const ui = {
	en: {
		photographs: 'Photographs',
		collages: 'Collages',
		thoughts: 'Thoughts',
		about: 'About',
		quotes: 'Quotes',
		quotesTitle: 'Book quotes',
		quotesLine: 'Lines from books that stayed with me.',
		quotesEmpty: 'The quotes are on their way.',
		light: 'Light',
		dark: 'Dark',
		colorMode: 'Color mode',
		viewHint: 'How photos look in the photo viewer',
		mainNav: 'Main',
		language: 'Language',
		newsletter: 'Newsletter',
		emailLabel: 'Email address',
		subscribe: 'Subscribe',
		openingSoon: 'Opening soon.',
		rights: 'All rights reserved. Photographs may not be copied, downloaded or used without written permission.',
		homeTitle: 'Photo essays',
		homeDesc: 'Albums from my travels, on film and digital.',
		homeLine: 'Albums from my travels, on film and digital.',
		photos: 'Photos',
		thought: 'Thought',
		series: 'Series',
		streetTitle: 'Street photography',
		streetDesc: 'Street photography on film and digital, shown as photo series. Newest first.',
		streetLine: 'I prefer film. The only edits I make to my photos are occasional crops.',
		view: 'View',
		country: 'Country',
		year: 'Year',
		camera: 'Camera',
		lens: 'Lens',
		film: 'Film',
		clear: 'Clear',
		nothing: 'Nothing matches these filters.',
		photoCount: (n: number) => `${n} photos`,
		countries: 'Countries',
		cameras: 'Cameras',
		lenses: 'Lenses',
		years: 'Years',
		readMore: 'Read more',
		readLess: 'Read less',
		open: 'Open',
		viewer: 'Photo viewer',
		zoomOut: 'Zoom out',
		zoomIn: 'Zoom in',
		fullscreen: 'Fullscreen',
		close: 'Close',
		prev: 'Prev',
		next: 'Next',
		prevPhoto: 'Previous photo',
		nextPhoto: 'Next photo',
		thoughtsTitle: 'Thoughts, a personal blog',
		thoughtsDesc: 'A personal blog about work, relationships, psychology, art and culture.',
		thoughtsCount: (n: number) => `${n} total, newest first.`,
		backToThoughts: 'Back to Thoughts',
		onBook: (b: string) => `On ${b}`,
		prevPage: 'Previous page',
		nextPage: 'Next page',
		turnHint: 'click the page to turn it',
		textSize: 'Text size',
		invert: 'Invert',
		invertLabel: 'Invert sheet colours',
		smaller: 'Smaller text',
		larger: 'Larger text',
		aboutParas: [
			"I'm Kristina. I was born in Kakhovka and spent the following years in Odesa. There I worked for several years as a correspondent for Suspilne television and became interested in photography.",
			"Soon after I left the job and started working in IT, I bought a film camera, a Canon Prima Mini II, which I later replaced with an Olympus OM-1n. My kit has four lenses: 28mm f/2.8, 50mm f/1.4, 100mm f/2.8 and 180mm f/2.8. I also have an Olympus O-Product, which I snapped up at an auction, and I love this little one very much.",
			"After logistical problems with film, I had to play it safe with a digital camera, so my arsenal now also includes a Fujifilm X-T3. I bought it from a German guy who was working temporarily in Vienna and had stopped using it. For now I'm getting to know it, and I still find the move from analog to digital difficult.",
		],
		aboutRights: 'All photographs and texts on this site are &copy; shkriabina, all rights reserved. Please do not copy, download or reuse them without written permission. To ask for permission, write to me at',
		specimen: 'Specimen',
		specimenHint: 'Show or hide the specimen marks',
		feedDesc: 'Photo albums from my travels, on film and digital.',
		aboutPhotoAlt: 'Kristina in star-shaped glasses eating a slice of pizza, black and white',
	},
	uk: {
		photographs: 'Фотографії',
		collages: 'Колажі',
		thoughts: 'Думки',
		about: 'Про мене',
		quotes: 'Цитати',
		quotesTitle: 'Цитати з книжок',
		quotesLine: 'Рядки з книжок, які залишилися зі мною.',
		quotesEmpty: 'Цитати скоро з’являться.',
		light: 'Світла',
		dark: 'Темна',
		colorMode: 'Колірна тема',
		viewHint: 'Як показувати фото в перегляді',
		mainNav: 'Головне меню',
		language: 'Мова',
		newsletter: 'Розсилка',
		emailLabel: 'Електронна адреса',
		subscribe: 'Підписатися',
		openingSoon: 'Скоро відкриємось.',
		rights: 'Усі права захищено. Фотографії заборонено копіювати, завантажувати чи використовувати без письмового дозволу.',
		homeTitle: 'Фотоесе',
		homeDesc: 'Альбоми з моїх подорожей, на плівку й цифру.',
		homeLine: 'Альбоми з моїх подорожей, на плівку й цифру.',
		photos: 'Фото',
		thought: 'Думка',
		series: 'Серія',
		streetTitle: 'Вулична фотографія',
		streetDesc: 'Вулична фотографія на плівку й цифру у вигляді фотосерій. Спершу найновіші.',
		streetLine: 'Я більше люблю плівку. З редагування лише зрідка обрізаю кадри.',
		view: 'Вигляд',
		country: 'Країна',
		year: 'Рік',
		camera: 'Камера',
		lens: 'Об’єктив',
		film: 'Плівка',
		clear: 'Скинути',
		nothing: 'За цими фільтрами нічого немає.',
		photoCount: (n: number) => `${n} фото`,
		countries: 'Країни',
		cameras: 'Камери',
		lenses: 'Об’єктиви',
		years: 'Роки',
		readMore: 'Читати далі',
		readLess: 'Згорнути',
		open: 'Відкрити',
		viewer: 'Перегляд фото',
		zoomOut: 'Зменшити',
		zoomIn: 'Збільшити',
		fullscreen: 'На весь екран',
		close: 'Закрити',
		prev: 'Назад',
		next: 'Далі',
		prevPhoto: 'Попереднє фото',
		nextPhoto: 'Наступне фото',
		thoughtsTitle: 'Думки, особистий блог',
		thoughtsDesc: 'Особистий блог про роботу, стосунки, психологію, мистецтво й культуру.',
		thoughtsCount: (n: number) => `Усього: ${n}, спершу найновіші.`,
		backToThoughts: 'Назад до думок',
		onBook: (b: string) => `Про книжку ${b}`,
		prevPage: 'Попередня сторінка',
		nextPage: 'Наступна сторінка',
		turnHint: 'клацніть по сторінці, щоб перегорнути',
		textSize: 'Розмір тексту',
		invert: 'Інверсія',
		invertLabel: 'Інвертувати кольори аркуша',
		smaller: 'Менший текст',
		larger: 'Більший текст',
		aboutParas: [
			'Я Христина. Народилася в Каховці, а наступні роки провела в Одесі. Там кілька років працювала кореспонденткою Суспільного телебачення і зацікавилася фотографією.',
			'Невдовзі після звільнення і початку роботи в IT я купила плівкову камеру Canon Prima Mini II, яку згодом замінила на Olympus OM-1n. У моєму наборі чотири об’єктиви: 28mm f/2.8, 50mm f/1.4, 100mm f/2.8 і 180mm f/2.8. Крім цього, маю Olympus O-Product, яку урвала на аукціоні, і дуже люблю цю малишку.',
			'Після логістичних проблем з плівкою довелося підстрахуватися цифровою камерою, тож тепер в арсеналі є ще Fujifilm X-T3. Я купила її в німця, який тимчасово працював у Відні й перестав користуватися камерою. Наразі вивчаю її і поки маю труднощі з переходом від аналогу до цифри.',
		],
		aboutRights: 'Усі фотографії й тексти на цьому сайті &copy; shkriabina, усі права захищено. Будь ласка, не копіюйте, не завантажуйте й не використовуйте їх без письмового дозволу. Щоб попросити дозвіл, напишіть мені на',
		specimen: 'Мітки',
		specimenHint: 'Показати або сховати мітки зразка',
		feedDesc: 'Фотоальбоми з моїх подорожей, на плівку й цифру.',
		aboutPhotoAlt: 'Христина в окулярах у формі зірок їсть шматок піци, чорно-біле фото',
	},
} as const;

type Ui = { [K in keyof typeof ui.en]: (typeof ui.en)[K] extends (...a: infer A) => string ? (...a: A) => string : (typeof ui.en)[K] extends string ? string : readonly string[] };
interface Locale { ui: Record<string, any>; places: Record<string, string>; highlights: Record<string, string> }
const locales = Object.fromEntries(
	Object.entries(import.meta.glob<Locale>('./locales/*/ui.json', { eager: true, import: 'default' })).map(([f, l]) => [f.split('/')[2], l]),
) as Partial<Record<Lang, Locale>>;

/** The site's own words in a language. A word missing from src/locales/<code>/ui.json shows in English. */
export const t = (lang: Lang): Ui => {
	if (lang === 'en' || lang === 'uk') return ui[lang];
	const own = locales[lang]?.ui;
	if (!own) return ui.en;
	const plural = new Intl.PluralRules(langInfo(lang).tag);
	return {
		...ui.en,
		...own,
		photoCount: (n) => (own.photoCount[plural.select(n)] ?? own.photoCount.other).replace('{n}', String(n)),
		thoughtsCount: (n) => own.thoughtsCount.replace('{n}', String(n)),
		onBook: (b) => own.onBook.replace('{book}', b),
	} as Ui;
};

/** The word to highlight on the About page, where a language spells or declines it its own way (data/highlights.ts). */
export const highlightWord = (lang: Lang, h: { key: string; en: string; uk: string }) => (lang === 'uk' ? h.uk : (locales[lang]?.highlights[h.key] ?? h.en));

const countries: Record<string, string> = {
	Austria: 'Австрія', France: 'Франція', Italy: 'Італія', Monaco: 'Монако', Poland: 'Польща',
	Slovakia: 'Словаччина', Spain: 'Іспанія', Switzerland: 'Швейцарія', Ukraine: 'Україна',
};
const places: Record<string, string> = {
	Barcelona: 'Барселона', Bratislava: 'Братислава', "Cap d'Antibes": 'Мис Антіб', "Côte d'Azur": 'Лазурний берег', Dolomites: 'Доломіти',
	Florence: 'Флоренція', Geneva: 'Женева', Lviv: 'Львів', Malaga: 'Малага', Menton: 'Ментона', Milan: 'Мілан', Monaco: 'Монако',
	Nice: 'Ніцца', Odesa: 'Одеса', Rome: 'Рим', 'Roquebrune-Cap-Martin': 'Рокбрюн-Кап-Мартен', Sanremo: 'Сан-Ремо',
	Truskavets: 'Трускавець', Tuscany: 'Тоскана', Venice: 'Венеція', Vienna: 'Відень', 'Villefranche-sur-Mer': 'Вільфранш-сюр-Мер',
	Warsaw: 'Варшава',
};
const spots: Record<string, string> = {
	'Arco della Pace': 'Арка миру', 'Castello Sforzesco': 'Замок Сфорцеско', 'Château de la Napoule': 'Замок Ла-Наполь',
	'City center': 'Центр міста', Danubiana: 'Данубіана', 'Dominican Church': 'Домініканський собор',
	'Duomo di Milano': 'Міланський собор', 'Giardini Botanici Hanbury': 'Ботанічні сади Генбері',
	'Lviv Opera House': 'Львівська опера', 'Palazzo Ducale': 'Палац дожів', 'Parco Sempione': 'Парк Семпіоне',
	'Sentier des Douaniers': 'Стежка митників', 'UFO Observation Deck': 'Оглядовий майданчик UFO',
	'Villa Ephrussi de Rothschild': 'Вілла Ефрусі де Ротшильд',
};

/** A place, country or spot name in the page's language; "A, B" lists are translated part by part. */
export const tr = (lang: Lang, name: string | undefined) => {
	if (!name || lang === 'en') return name ?? '';
	const own = locales[lang]?.places;
	return name.split(', ').map((x) => (lang === 'uk' ? (countries[x] ?? places[x] ?? spots[x]) : own?.[x]) ?? x).join(', ');
};
