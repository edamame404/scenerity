## Jak działa matryca w aparacie

Matryca w aparacie to układ elektroniczny za obiektywem. Jej powierzchnia to siatka maleńkich czujników światła (fotodiod). Podczas robienia zdjęcia każdy czujnik gromadzi ładunek elektryczny, a im więcej światła, tym większy ładunek. Ładunek zamienia się w napięcie, które zostaje wzmocnione, a aparat zapisuje wynik jako liczby. Fujifilm X-T3 ma około 26 milionów takich punktów (pikseli).

Czujnik mówi tylko, ile światła dotarło. Nie wie, czy było czerwone, czy zielone.

[[grey]]

## Skąd się bierze kolor

**Filtr nad każdym punktem.** Każdy czujnik leży pod maleńkim filtrem, który przepuszcza głównie światło czerwone, zielone albo niebieskie. Najczęstszy układ to filtr Bayera. Powtarza się w nim kwadrat z czterech pól: dwa filtry zielone, jeden czerwony i jeden niebieski. Zielone są dwa, bo nasze oczy są najbardziej wrażliwe na tę część światła.

[[mosaic]]

**Dwa brakujące kolory.** Zdjęcie potrzebuje w każdym punkcie wszystkich trzech kolorów, a zmierzono tylko jeden. Dwa pozostałe oblicza się z punktów dookoła (demozaikowanie). W zwykłym kolorowym zdjęciu dwie trzecie wartości kolorów pochodzi więc z obliczeń.

Przy zapisie JPEG robi to aparat. [Plik RAW](handbook:raw-and-jpeg) zwykle zachowuje pomiary, a resztę uzupełnia program, który go otwiera. [Klisza kolorowa](handbook:how-film-works) działa inaczej: jej warstwy leżą jedna nad drugą, więc w każdym miejscu są warstwy dla wszystkich trzech kolorów.

## Co się zmienia wraz z układem filtrów

**X-Trans.** X-T3 i wiele innych aparatów Fujifilm ma układ sześć na sześć punktów, w którym jest 20 zielonych, 8 czerwonych i 8 niebieskich. W każdym rzędzie i każdej kolumnie są wszystkie trzy kolory. Pomysł polega na tym, że mniej regularny układ rzadziej kłóci się z drobnymi wzorami w scenie. Ten opis pochodzi z artykułu w czasopiśmie. Własnych stron Fujifilm na ten temat nie udało się otworzyć.

**Bez filtrów koloru.** Kilka aparatów robi się tylko do zdjęć czarno-białych. Nie muszą obliczać żadnych kolorów.

**Trzy warstwy.** Matryce Foveon, których używa Sigma, mają trzy warstwy. Według tego samego artykułu w każdym punkcie wychwytują wszystkie trzy kolory. Z danych Sigmy o aparacie sd Quattro wynika, że każda z dwóch niższych warstw ma cztery razy mniej punktów niż górna.

## Jakim kosztem

- Obliczenia mogą się mylić. Na cienkich krawędziach pojawiają się wtedy kolorowe plamki albo krawędzie robią się trochę miękkie.
- Z [drobnych regularnych wzorów](handbook:patterns) mogą powstać kolorowe fale, których w scenie nie było (mora). Żeby temu zapobiec, wiele aparatów ma nad matrycą warstwę, która bardzo lekko rozmywa światło, kosztem odrobiny ostrości.
- Przy X-Trans obliczenia są trudniejsze. Według czasopisma wczesne programy rozmazywały liście i trawę, a nowsze w większości się z tym uporały.
- Nie ma dwóch dokładnie takich samych czujników, a różnice widać jako [szum](handbook:noise-reduction-and-grain). Canon opisuje metodę, w której ten szum zapisuje się przed zdjęciem i odejmuje.
- Czujnik mieści tylko określoną ilość. Co się dzieje powyżej tej granicy, opisuje artykuł [Jasne i ciemne na kliszy i na matrycy](handbook:bright-and-dark-on-film).

## Co wykazały badania

W przeglądzie ponad siedemdziesięciu prac porównano jedenaście sposobów obliczania brakujących kolorów. Na znanym zbiorze obrazów Kodaka większość wypadła dobrze. Na drugim zbiorze, z mocnymi i szybko zmieniającymi się kolorami, większość wypadła wyraźnie gorzej. Autorzy porównywali wyniki z oryginalnymi obrazami za pomocą obliczeń i pokazali powiększone fragmenty. Nie opisują testu z widzami. Przegląd pochodzi z czasów aparatów o 8 do 12 megapikselach, więc brakuje w nim dzisiejszych programów.

## Co wypróbować

- Sfotografuj koszulę z drobno tkanego materiału z kilku odległości. Powiększ każde zdjęcie i poszukaj kolorowych fal.
- Powiększaj zdjęcie, aż zobaczysz pojedyncze kwadraty. Każdy ma pełny kolor, choć matryca mogła w tym miejscu zmierzyć tylko jedną jego część.
- Jeśli masz plik RAW, otwórz go w dwóch programach i porównaj cienkie gałązki na tle nieba.
