export type Lang = 'en' | 'uk';
export const LANGS: Lang[] = ['en', 'uk'];

/** Language of a page, from its address: everything under /uk/ is Ukrainian. */
export const langOf = (pathname: string): Lang => (pathname === '/uk' || pathname.startsWith('/uk/') ? 'uk' : 'en');

/** Address of an English path in the given language. */
export const href = (lang: Lang, path: string) => (lang === 'uk' ? '/uk' + (path === '/' ? '/' : path) : path);

/** The same page in the other language. */
export const swapPath = (pathname: string, to: Lang) => {
	const en = pathname === '/uk' ? '/' : pathname.replace(/^\/uk\//, '/');
	return href(to, en);
};

const ui = {
	en: {
		photographs: 'Photographs',
		thoughts: 'Thoughts',
		about: 'About',
		light: 'Light',
		dark: 'Dark',
		colorMode: 'Color mode',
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
		aboutPhotoAlt: 'Kristina in star-shaped glasses eating a slice of pizza, black and white',
	},
	uk: {
		photographs: 'Фотографії',
		thoughts: 'Думки',
		about: 'Про мене',
		light: 'Світла',
		dark: 'Темна',
		colorMode: 'Колірна тема',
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
		aboutPhotoAlt: 'Христина в окулярах у формі зірок їсть шматок піци, чорно-біле фото',
	},
} as const;

export const t = (lang: Lang) => ui[lang];

const countries: Record<string, string> = {
	Austria: 'Австрія', France: 'Франція', Italy: 'Італія', Monaco: 'Монако', Poland: 'Польща',
	Slovakia: 'Словаччина', Spain: 'Іспанія', Ukraine: 'Україна',
};
const places: Record<string, string> = {
	Barcelona: 'Барселона', Bratislava: 'Братислава', "Côte d'Azur": 'Лазурний берег', Dolomites: 'Доломіти',
	Florence: 'Флоренція', Lviv: 'Львів', Malaga: 'Малага', Menton: 'Ментона', Milan: 'Мілан', Monaco: 'Монако',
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
	return name.split(', ').map((x) => countries[x] ?? places[x] ?? spots[x] ?? x).join(', ');
};
