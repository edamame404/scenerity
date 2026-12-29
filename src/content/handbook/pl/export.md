## Co to jest eksport zdjęć

Gdy kończysz obróbkę, program zapisuje nowy plik, który zobaczą inni (eksport). Wybierasz, ile ma mieć pikseli, jak mocno ma być skompresowany i jakiego ma być typu. Jedno zdjęcie może mieć małą kopię do wiadomości i dużą na papier.

## Co się zmienia wraz z ustawieniami eksportu

**Rozmiar w pikselach.** Mniej pikseli to lżejszy plik i mniej szczegółów. Na małym ekranie straty może nie być widać. Ujawnia się, gdy kopię się powiększy albo wydrukuje.

[[size]]

**Jakość.** W większości programów jest liczba, która określa, jak mocno skompresowany jest plik JPEG. Opublikowane zdjęcie liścia palmy, widoczne poniżej, o szerokości 1818 pikseli, zapisano na potrzeby tego artykułu trzy razy:

- jakość 95: 1074 KB
- jakość 80: 478 KB
- jakość 10: 84 KB

Przy 10 ścianę za liściem pokryły małe kwadraty. Instrukcja programu darktable przeznacza jakość 95 do archiwum i druku, a do internetu proponuje 90.

Ta sama liczba daje przy różnych zdjęciach różne pliki.

[[weight]]

**Typ pliku.** JPEG otwiera się prawie wszędzie i odrzuca część szczegółów. PNG zachowuje każdy piksel, a liść zajął w nim 3981 KB. WebP i AVIF przy podobnym wyglądzie są często mniejsze niż JPEG. Starsze programy mogą ich nie otworzyć.

**Kolor.** Wiele ekranów jest ustawionych na zakres kolorów sRGB. Plik zapisany w [szerszej przestrzeni barw](handbook:colour-space) może wyglądać inaczej w programie, który tego nie uwzględnia.

## Rozdzielczość i rozmiar na papierze

Rozmiar na papierze wiąże z pikselami rozdzielczość, czyli liczba pikseli na cal (ppi, często nazywana dpi). Podziel piksele przez tę liczbę, a otrzymasz cale. Zdjęcie o szerokości 3000 pikseli przy 300 pikselach na cal daje 10 cali, czyli około 25 cm. Przy 150 daje 20 cali, około 51 cm.

Zmiana samej tej liczby w pliku nie dodaje ani nie usuwa pikseli. Na dużą odbitkę na ścianie patrzy się z większej odległości, więc może jej wystarczyć mniej pikseli na cal niż małej, trzymanej w ręku.

## Ostrość i światło na papierze

Tusz trochę rozlewa się na papierze, więc wydruk może wyglądać na mniej ostry niż obraz na ekranie. Producent papieru, firma PermaJet, pisze, że papier matowy może wymagać silniejszego [wyostrzania](handbook:sharpening) niż błyszczący. Radzi najpierw ustawić rozmiar, a potem wyostrzać.

Ekran sam świeci, a papier tylko odbija światło. Jeśli podczas obróbki ekran jest bardzo jasny, wydruk może wyjść ciemny.

[[darker]]

## Co serwisy ze zdjęciami robią z plikiem

Serwis może zrobić własną kopię tego, co wysyłasz. Strona pomocy Instagrama, przeczytana w grudniu 2026 roku, podaje, że zdjęcia szersze niż 1080 pikseli są zmniejszane do tej szerokości, a węższe niż 320 powiększane do 320. Kadr szerszy niż 1,91:1 albo wyższy niż 3:4 jest przycinany. Zdjęcie o wymiarach 6000 na 4000 pikseli zmienia się w 1080 na 720, czyli zostaje około 3% jego pikseli.

Jeśli zmniejszysz i przytniesz kopię samodzielnie, zobaczysz wynik wcześniej niż inni.

Zniknąć mogą także dane zapisane w pliku. W [teście z 2019 roku](https://iptc.org/standards/photo-metadata/social-media-sites-photo-metadata-test-results-2019/) kopie zapisane z Twittera nie miały już żadnych, a Facebook zachował kilka dotyczących praw. Dropbox i Google Drive przekazywały oryginalny plik. Serwisy się zmieniają, więc dziś może być inaczej.

## Jak pokazać swoje zdjęcia

- **W serwisie ze zdjęciami** są już ludzie. Serwis ustala rozmiar, a często także kolejność, w jakiej ogląda się zdjęcia.
- **Własna strona** pozwala wybrać rozmiar, kolejność i słowa. Zajmujesz się nią ty, a ludzie muszą na nią trafić.
- **Odbitka, książka lub ściana** mają stały rozmiar i kolejność. Widzi je mniej osób, a znaczenie ma światło w pomieszczeniu. Zobacz [Jak zamówić odbitkę](handbook:getting-a-print).

Kilka zdjęć pokazanych razem wpływa też na siebie nawzajem, o czym mówi artykuł [Jak ułożyć cykl zdjęć](handbook:making-a-series).

## Jakim kosztem

- Szczegóły utracone w małej lub mocno skompresowanej kopii nie wracają, gdy się ją powiększy.
- Przy każdym kolejnym zapisie JPEG może stracić jeszcze trochę. Duży plik dłużej się wysyła i otwiera.
- Miejsce, w którym zrobiono zdjęcie, może podróżować wewnątrz pliku jako dane EXIF ([co pamięta plik](handbook:photo-data)). iPhone dołącza je, gdy udostępniasz zdjęcie, chyba że w Opcjach wyłączysz położenie.

## Co wykazały badania

[W jednym teście](https://mcl.usc.edu/wp-content/uploads/2015/11/2016_HVEI_paper_final_v5.pdf) ponad 150 osób porównywało kopie JPEG 50 obrazów, zapisane z każdą jakością od 1 do 100. Dla większości obrazów badani zauważali w całym zakresie tylko od 4 do 7 spadków jakości. Więcej o tym teście jest w artykule [RAW, JPEG i HEIF](handbook:raw-and-jpeg).

## Co wypróbować

- Zapisz jedno zdjęcie z jakością 95, 80, 50 i 20. Porównaj wielkość plików, a potem w powiększeniu 100% przyjrzyj się gładkiemu niebu i cienkiej gałęzi.
- Oblicz, jak duże byłoby na papierze twoje ulubione zdjęcie przy 300 i przy 150 pikselach na cal.
- Przed dużą odbitką zrób małą i obejrzyj ją w pokoju, w którym duża będzie wisieć.
