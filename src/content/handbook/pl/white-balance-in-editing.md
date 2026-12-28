## Skąd się biorą żółte zdjęcia i jak je naprawić

Lampy, słońce i cień dają światło o różnych kolorach, a aparat decyduje, które traktować jako białe. Ta decyzja nazywa się [balansem bieli](handbook:white-balance). W obróbce możesz podjąć ją jeszcze raz i na przykład naprawić zdjęcie, które przy lampie wyszło żółte.

W większości programów służą do tego dwa suwaki. Jeden biegnie od niebieskiego do pomarańczowego (temperatura), drugi od zieleni do różu (odcień).

[[sliders]]

## Co się zmienia wraz z suwakami

**Temperatura.** Wyższa liczba ociepla zdjęcie, niższa je ochładza. Liczba jest podana w [kelwinach](handbook:kelvin-and-tint) i określa światło, którego kolor chcesz usunąć. Wysokie liczby oznaczają światło niebieskawe, więc program dodaje pomarańczowego.

**Odcień.** Ten suwak służy do usuwania zielonego lub różowego zabarwienia (dominanty barwnej), z którym temperatura sobie nie poradzi. W NX Studio i darktable wyższe wartości dodają zieleni. Przy dachach powyżej było odwrotnie.

**Wskazanie neutralnego punktu.** Pipetą klikasz coś, co w rzeczywistości jest szare. Program przesuwa wtedy kolory całego zdjęcia, aż to miejsce straci zabarwienie.

[[press]]

## RAW i JPEG

[Plik RAW](handbook:raw-and-jpeg) przechowuje to, co zarejestrowała matryca, a balans bieli jest zapisany obok jako instrukcja. Nikon podaje, że zmiana balansu bieli przy obróbce pliku RAW nie narusza zarejestrowanych danych.

W pliku JPEG ten wybór jest już wmieszany w kolory. Aparat zmienił też tony i odrzucił część danych. Niewielkie przesunięcia są możliwe, ale narzędzie w NX Studio nie obsługuje zwykłych plików JPEG.

## Jakim kosztem

- Jeden z kolorów może dojść do granicy i różnice w nim znikają. Na opublikowanym zdjęciu łabędzia czerwony jest na granicy na około 11% zmierzonych piór. W cieplejszej kopii próbnej, której tu nie pokazano, było to około 78%.
- Suwaki działają na całe zdjęcie. Gdy okno i lampa są w jednym kadrze, jedno z nich zachowuje swój kolor, chyba że zrobisz [obróbkę miejscową](handbook:local-edits).
- Neutralizacja szarej rzeczy usuwa też wieczorne światło lub blask lampy, które być może chcesz zachować.

## Jedno ustawienie dla serii

Jeśli zdjęcia powstały w tym samym świetle, możesz ustawić balans na jednym i skopiować ustawienie do pozostałych. Jeśli aparat dobierał balans bieli od nowa dla każdego zdjęcia, jedna stała wartość dla wszystkich plików RAW usuwa te skoki. Tam, gdzie zmieniło się samo światło, zmiana będzie widoczna.

## Co o tym wiadomo

[W badaniu z 2019 roku](https://openaccess.thecvf.com/content_CVPR_2019/html/Afifi_When_Color_Constancy_Goes_Wrong_Correcting_Improperly_White-Balanced_Images_CVPR_2019_paper.html) Afifi i współautorzy użyli ponad 65 000 par obrazów z błędnym i poprawnym balansem bieli. Według autorów gotowe obrazy trudno skorygować, bo po ustawieniu balansu bieli aparat jeszcze raz zmienia kolory, nierównomiernie i inaczej w każdym modelu.

[W eksperymencie z 2021 roku](https://doi.org/10.2352/issn.2169-2629.2021.29.193), z osobą w różnym świetle, wybór badanych zależał od koloru tła ([światło mieszane](handbook:mixed-light)). [W badaniu z 2016 roku](https://doi.org/10.2352/issn.2470-1173.2016.13.iqsp-219) z ośmioma rodzajami światła to, jaka biel się podobała, zmieniało się wraz ze światłem i z motywem.

[W badaniu z 2009 roku](https://doi.org/10.2352/cic.2009.17.1.art00037) ludzie inaczej ustawiali balans tego samego zdjęcia, gdy obok pokazano drugie, zrobione w innym świetle. W około 60% z 84 odpowiedzi zostawiali wtedy więcej dominanty barwnej.

Z tych czterech badań przeczytano tylko streszczenia. W dwóch, które dotyczą preferowanej bieli, nie podano liczby osób.

## Co wypróbować

- Przesuń temperaturę do jednego i drugiego końca, a potem powoli wróć. Odwróć wzrok na minutę i sprawdź jeszcze raz.
- Kliknij pipetą trzy rzeczy, które uważasz za szare. Porównaj trzy wyniki.
- Jeśli twój aparat potrafi zapisać RAW i JPEG razem, wprowadź tę samą mocną zmianę w obu plikach i przyjrzyj się najjaśniejszym miejscom.
