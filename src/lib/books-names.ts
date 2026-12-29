// Other spellings of names in the table of books. They are searched and never shown: a reader types them in Ukrainian, Japanese or Chinese, and the table has the name in Latin letters.
const NAMES: [latin: string, typed: string][] = [
	['Boris Mikhailov', 'Борис Михайлов'], ['Chekmen', 'Олександр Чекменьов'], ['Lebedynskyi', 'Сергій Лебединський'], ['Lebedynskyy', 'Сергій Лебединський'], ['Olena Chervonik', 'Олена Червонік'], ['Kateryna Filyuk', 'Катерина Філюк'],
	['Sasha Maslov', 'Саша Маслов'], ['Sergey Melnitchenko', 'Сергій Мельниченко'], ['Yelena Yemchuk', 'Єлена Ємчук'], ['Susan Sontag', 'Сьюзен Сонтаг スーザン・ソンタグ 苏珊桑塔格'], ['Ansel Adams', 'Ансель Адамс アンセル・アダムス 安塞尔亚当斯'], ['Cartier-Bresson', 'Анрі Картьє-Брессон アンリ・カルティエ＝ブレッソン 亨利卡蒂埃布列松'],
	['Robert Capa', 'Роберт Капа ロバート・キャパ 罗伯特卡帕'], ['Robert Frank', 'Роберт Франк ロバート・フランク 罗伯特弗兰克'], ['Salgado', 'Себастіан Сальгадо セバスチャン・サルガド 萨尔加多'], ['Helmut Newton', 'Гельмут Ньютон ヘルムート・ニュートン 赫尔穆特牛顿'], ['Richard Avedon', 'Річард Аведон リチャード・アヴェドン アベドン 理查德阿维顿'], ['Annie Leibovitz', 'Енні Лейбовіц アニー・リーボヴィッツ 安妮莱博维茨'], ['Martin Parr', 'Мартін Парр マーティン・パー 马丁帕尔'],
	['Michael Freeman', 'Майкл Фрімен マイケル・フリーマン 迈克尔弗里曼'], ['Scott Kelby', 'Скотт Келбі スコット・ケルビー 斯科特凯尔比'], ['Bryan Peterson', 'Браян Пітерсон ブライアン・ピーターソン 布莱恩彼得森'], ['Walter Benjamin', 'Вальтер Беньямін ヴァルター・ベンヤミン 瓦尔特本雅明'], ['Roland Barthes', 'Ролан Барт ロラン・バルト 罗兰巴特'], ['John Berger', 'Джон Берджер ジョン・バージャー 约翰伯格'], ['Diane Arbus', 'Діана Арбус ダイアン・アーバス 黛安阿勃丝'],
	['Dorothea Lange', 'Доротея Ланж ドロシア・ラング 多萝西娅兰格'], ['Edward Weston', 'Едвард Вестон エドワード・ウェストン 爱德华韦斯顿'], ['Walker Evans', 'Вокер Еванс ウォーカー・エヴァンス 沃克埃文斯'], ['Vivian Maier', 'Вівіан Маєр ヴィヴィアン・マイヤー 薇薇安迈尔'], ['Man Ray', 'Ман Рей マン・レイ 曼雷'], ['Josef Koudelka', 'Йозеф Куделка ジョセフ・クーデルカ 寇德卡'], ['Saul Leiter', 'Сол Лейтер ソール・ライター 索尔雷特'], ['Stephen Shore', 'Стівен Шор スティーヴン・ショア 斯蒂芬肖尔'],
	['Moholy-Nagy', 'Ласло Мохой-Надь モホイ＝ナジ 莫霍利纳吉'],
	['Daido Moriyama', '森山大道'], ['Shomei Tomatsu', '東松照明 东松照明'], ['Hiroshi Hamaya', '濱谷浩 浜谷浩 滨谷浩'], ['Nobuyoshi Araki', '荒木経惟 荒木经惟'], ['Ihei Kimura', '木村伊兵衛 木村伊兵卫'], ['Rinko Kawauchi', '川内倫子 川内伦子'], ['Eikoh Hosoe', '細江英公 细江英公'], ['Masahisa Fukase', '深瀬昌久 深濑昌久'],
	['Miyako Ishiuchi', '石内都'], ['Ken Domon', '土門拳 土门拳'], ['Takuma Nakahira', '中平卓馬 中平卓马'], ['Kikuji Kawada', '川田喜久治'], ['Kishin Shinoyama', '篠山紀信 筱山纪信'], ['Takashi Homma', 'ホンマタカシ'], ['Kazuo Kitai', '北井一夫'], ['Yutaka Takanashi', '高梨豊 高梨丰'],
	['Yasuhiro Ishimoto', '石元泰博'], ['Lieko Shiga', '志賀理江子 志贺理江子'],
];
export const named = (by: string) => NAMES.filter(([k]) => by.includes(k)).map(([, v]) => v).join(' ');
/** Words that only say "books about". A book without them is found too, after the books that have them. Written without accents, the way the search compares. */
export const SAYING: Record<string, string> = { en: 'book books about for on best good the a an of', uk: 'книга книги книжка книжки книжок книг книжку книгу про для', de: 'buch bucher uber fur zu zum der die das den dem ein eine einen von', es: 'libro libros sobre de para el la los las un una del', fr: 'livre livres sur de pour le la les un une des du', it: 'libro libri su sul sulla di per il lo la i gli le un una sui sugli sulle dei delle del della', pl: 'ksiazka ksiazki ksiazek o dla', pt: 'livro livros sobre de para o a os as um uma do da dos das' };
/** "A book about", which Japanese and Chinese write to the subject without a space. */
export const TAIL: Record<string, RegExp> = { ja: /(に関する|についての|の)本$/, zh: /^(关于|有关)|的书籍?$/g };
/** The word "book" in the languages of the site, left out when nothing fits exactly and the search looks for something close. */
export const BOOK = /(^|\s)(books?|книг\S*|книж\S*|b[uü]ch(er)?|livres?|libros?|libri|livros?|ksi[aą][zż]\S*)(?=\s|$)/giu;
