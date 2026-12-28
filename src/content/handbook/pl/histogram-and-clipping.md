## Co to jest histogram zdjęcia

Wyobraź sobie, że wszystkie punkty zdjęcia układasz według jasności. Czarne trafiają na lewo, białe na prawo, a reszta pomiędzy. Tam, gdzie punktów jest dużo, stos jest wysoki. Taki wykres to histogram. Pokazuje go na ekranie wiele aparatów, a także większość programów do obróbki.

Czyta się go od lewej do prawej, od czerni do bieli: wysokość stosu mówi, jaka część zdjęcia ma dany ton. Wykres nie mówi, w którym miejscu zdjęcia leżą te punkty.

[[tree]]

## Kiedy giną szczegóły

Plik ze zdjęciem ma wartość najciemniejszą i najjaśniejszą. Gdy jakiś obszar jest jaśniejszy niż najjaśniejsza wartość, cały dostaje tę samą biel. Chmura staje się płaską plamą (przepalenie, clipping). To samo dzieje się na ciemnym końcu, gdzie cienie stają się jednolicie czarne.

Na wykresie widać to jako stos dociśnięty do krawędzi. Stos blisko krawędzi jest tylko jasny albo ciemny. Stos na samej krawędzi mógł stracić szczegóły.

## Co się zmienia wraz z ilością światła

Więcej światła przesuwa wykres w prawo, mniej światła w lewo. W scenie, w której są miejsca bardzo ciemne i bardzo jasne, obie krawędzie mogą być pełne naraz i wtedy przesuwanie wykresu tylko zamienia jedną stratę na drugą. Tym przypadkiem zajmuje się [zakres dynamiczny](handbook:dynamic-range).

[[ends]]

Żaden kształt nie jest celem. Śnieg przechyla wykres w prawo, nocna ulica w lewo, a mgła tworzy jedno wąskie wzniesienie pośrodku.

## Ostrzeżenia na ekranie

Wiele aparatów potrafi też zaznaczyć takie miejsca na samym obrazie.

- **Migające lub kolorowe obszary** wskazują miejsca prawie białe lub prawie czarne. W aparacie OM System OM-1 Mark II można ustawić, od jakiego poziomu pojawia się ostrzeżenie.
- **Zebra** rysuje paski na fragmentach jaśniejszych niż wybrany przez ciebie poziom. Pochodzi z kamer wideo.

## Jakim kosztem

- W większości aparatów wykres i ostrzeżenia powstają na podstawie gotowego obrazu (JPEG). W [pliku RAW](handbook:raw-and-jpeg) mogą nadal być szczegóły tam, gdzie aparat ich nie pokazuje.
- Wykres samej jasności może nie pokazać, że jeden kolor doszedł do granicy. Czerwony kwiat może stracić szczegóły, choć wykres wygląda dobrze. Widać to na osobnych wykresach dla czerwieni, zieleni i niebieskiego.
- Patrząc na wykres, odrywasz wzrok od sceny.

## Naświetlanie do prawej

Niektórzy fotografowie dają tyle światła, ile się da bez utraty jasnych miejsc, a potem przyciemniają zdjęcie. Więcej światła oznacza mniej szumu w cieniach. Ceną jest dłuższy czas albo szerzej otwarta przysłona, plik, który na początku wygląda na zbyt jasny, i ryzyko przypadkowej utraty jasnego obszaru. Ta metoda jest przeznaczona głównie dla plików RAW.

## Co wykazały badania

[W pewnym badaniu 24 osoby](https://graphics.unizar.es/papers/CEIG08_exposure_low.pdf) oceniały 50 zdjęć 10 scen jako zbyt ciemne, prawidłowe lub zbyt jasne. Im więcej na zdjęciu było punktów o najwyższej możliwej wartości, tym częściej uznawano je za zbyt jasne. Dla czarnych punktów ten związek był słabszy. Autorzy napisali, że sam histogram nie daje wystarczających informacji o ekspozycji zdjęcia.

## Co wypróbować

- Obejrzyj trzy swoje zdjęcia i narysuj na papierze wykres, jakiego się spodziewasz. Potem otwórz prawdziwy.
- Sfotografuj jasną chmurę, stopniowo dodając światła, aż pojawi się ostrzeżenie. Porównaj dwa ostatnie zdjęcia.
- Przyciemnij w programie do obróbki zdjęcie z białym niebem i zobacz, czy na niebie cokolwiek się pojawi.
