## Co to jest przestrzeń barw i głębia bitowa

Plik ze zdjęciem zapisuje każdy kolor jako trzy liczby: czerwony, zielony i niebieski. Przestrzeń barw mówi, jakie rzeczywiste kolory oznaczają te liczby. Działa jak pudełko farb: w większym są mocniejsze kolory.

- sRGB to przestrzeń, którą zakłada internet i którą powszechnie obsługują ekrany, drukarki i programy.
- Adobe RGB sięga dalej, głównie w zieleni. Wiele aparatów oferuje ją obok sRGB.
- Display P3 sięga dalej i w zieleni, i w czerwieni. Jest typowa dla nowszych ekranów o szerokim zakresie kolorów.

Według jednej z miar wielkości Display P3 mieści o około 50% więcej kolorów niż sRGB, a Adobe RGB o około 60% więcej.

Głębia bitowa to liczba stopni od zera danego koloru do jego pełnej ilości. Przy 8 bitach jest 256 stopni na każdy z trzech kolorów, przy 10 bitach 1024, przy 12 bitach 4096, a przy 14 bitach 16 384. Zwykły JPEG ma 8 bitów. Pliki HEIF z Sony A7 IV mają 10. [Pliki RAW](handbook:raw-and-jpeg) często mają 12 lub 14.

## Co się zmienia wraz z przestrzenią i głębią

**Przestrzeń.** Te same liczby oznaczają w różnych przestrzeniach różne kolory. Mała informacja wewnątrz pliku (profil kolorów) mówi programowi, której przestrzeni użyto. Zdjęcie bez tej informacji przeglądarka traktuje jak sRGB. Gdy w ten sposób zostanie odczytane zdjęcie w Adobe RGB, jego kolory wyglądają słabiej.

[[flower]]

**Głębia bitowa.** Na gładkim niebie zbyt mała liczba stopni zamienia łagodne przejście w pasy (banding). Mocna obróbka oddala stopnie od siebie, więc pasy mogą pojawić się w pliku, który wcześniej wyglądał gładko. Ziarno i szum ukrywają granice między nimi.

[[bands]]

## Jakim kosztem

- Szersza przestrzeń wymaga ekranu, drukarki i programów, które ją rozumieją. Canon i Nikon podpowiadają Adobe RGB do druku komercyjnego. Do zwykłego fotografowania Canon zaleca sRGB, a Nikon wymienia ją przy zwykłym drukowaniu i wyświetlaniu.
- Aparat może nie dołączyć profilu. Instrukcja Canona mówi tak o zdjęciach w Adobe RGB, których nazwy plików zaczynają się od „_”.
- Przy 8 bitach szersza przestrzeń rozkłada te same 256 stopni na dłuższym odcinku.
- Więcej bitów to większe pliki. Sony A7 IV zapisuje RAW w 14 bitach, ale w 12 podczas zdjęć seryjnych ze skompresowanym RAW.
- Zamiana gotowego pliku JPEG na szerszą przestrzeń lub na 16 bitów nie przywraca utraconych kolorów ani stopni.

W pliku RAW przestrzeń jest jeszcze nieustalona. Wybiera się ją przy [eksporcie](handbook:export) zdjęcia.

## Co wykazały badania

[W jednym eksperymencie 9 osób](https://www.cl.cam.ac.uk/~gd355/publications/hvei19_paper.pdf) oglądało gładkie szare i kolorowe wzory w goglach rzeczywistości wirtualnej. Im ciemniejszy był wzór, tym więcej bitów potrzebował, żeby pasy zniknęły. Dla szarości w sRGB wykres w publikacji pokazuje około 7,7 bitu przy najjaśniejszym wzorze i około 9,6 przy najciemniejszym.

[W innym 23 osoby](https://arxiv.org/abs/2102.00079), które wiedziały, jak wygląda banding, oceniały 86 krótkich klipów wideo, wszystkie w 8 bitach. Oceny objęły większość skali od niewidocznego po takie, którego nie da się oglądać.

W żadnym z tych eksperymentów nie użyto nieruchomych zdjęć. Nie znaleziono badania, które porównywałoby te same zdjęcia w sRGB i Adobe RGB.

## Co wypróbować

- Znajdź w menu aparatu przestrzeń barw i sprawdź, która jest ustawiona.
- Wyeksportuj jedno zdjęcie RAW z mocną zielenią lub czerwienią dwa razy, w sRGB i w Adobe RGB. Otwórz oba pliki w przeglądarce, w galerii telefonu i w programie do obróbki.
- Sfotografuj czyste wieczorne niebo jako RAW i JPEG. W obu plikach mocno podnieś kontrast i poszukaj pasów.
