## Jakimi suwakami rozjaśnić zdjęcie

W programie do obróbki gotowe zdjęcie można rozjaśnić lub przyciemnić, w całości albo częściami. Większość programów ma przynajmniej niektóre z tych suwaków:

- **Ekspozycja (exposure)** zmienia całe zdjęcie. Przesunięcie o 1 oznacza dwa razy więcej albo dwa razy mniej światła (jeden stopień).
- **Światła (highlights)** to jasne partie, na przykład chmury albo biała koszula.
- **Cienie (shadows)** to ciemne partie, na przykład ziemia pod drzewem.
- **Biele (whites)** ustalają, od którego miejsca najjaśniejsze partie stają się czysto białe.
- **Czernie (blacks)** ustalają, od którego miejsca najciemniejsze partie stają się czysto czarne.

Program rozpoznaje te partie po tym, jak są jasne. Biała filiżanka i chmura zmieniają się razem. Żeby zmienić tylko jedną z nich, potrzebna jest [obróbka miejscowa](handbook:local-edits).

[[sliders]]

## Co się zmienia wraz z suwakami

**Ekspozycja.** W górę: wszystko się rozjaśnia, a jasne partie mogą dojść do bieli. W dół: wszystko ciemnieje, a ciemne partie toną w czerni.

**Światła w dół, cienie w górę.** Oba końce zbliżają się do środka. Na niebie i pod drzewami widać więcej, a zdjęcie wygląda bardziej płasko.

**Biele w górę, czernie w dół.** Oba końce się od siebie oddalają. Zdjęcie wygląda mocniej, a na końcach znikają szczegóły.

Nazwy i kierunki bywają różne. W programie darktable wyższa liczba rozjaśnia światła. W NX Studio firmy Nikon suwak nazywa się Highlight Protection (ochrona świateł) i wyższa liczba je przyciemnia. W programie Affinity suwak Brightness (jasność) zmienia głównie tony średnie.

## Jakim kosztem

- W rozjaśnionych cieniach widać szum. Kropki były tam już wcześniej, tylko zbyt ciemne, żeby je zauważyć. Mogą się też pojawić pasy (banding).
- Czysta biel i czysta czerń nie zawierają szczegółów. Biała plama po przyciemnieniu staje się jednolicie szara. Pokazuje to artykuł o [histogramie](handbook:histogram-and-clipping).
- [Plik RAW](handbook:raw-and-jpeg) ma zwykle większy zapas na takie zmiany niż JPEG.
- Niektóre narzędzia po mocnym przesunięciu zostawiają poświatę wzdłuż krawędzi (obwódki, halo). Instrukcja programu darktable ostrzega przed tym przy narzędziu do cieni i świateł.

[[specks]]

## Co wykazały badania

[W jednym z projektów](https://people.csail.mit.edu/vladb/photoadjust/db_imageadjust.pdf) pięcioro studentów fotografii dopasowywało tony tych samych 5000 zdjęć, każdy osobno. Poproszono ich o obrazy miłe dla oka, jak z pocztówki. Ich wersje często się różniły. Dla jednego zdjęcia wyniki sięgały od nastroju zachodu słońca po zwykłe światło dnia, a autorzy napisali, że nie ma jednej dobrej odpowiedzi.

[W badaniu z 2006 roku](https://doi.org/10.2352/j.imagingsci.technol.%282006%2950:4%28320%29) 30 osób oceniało osiem fotografii [Ansela Adamsa](https://www.moma.org/collection/works/52135). Kontrast zmieniono tylko w cieniach, tylko w tonach średnich albo tylko w światłach. Najwyższe oceny, średnio 3,9 na 5, dostały zdjęcia niezmienione. Zmiany w cieniach oceniono na 3,1, a zmiany w światłach na 2,6.

[W innym badaniu 20 osób](https://www.cg.tuwien.ac.at/research/publications/2008/CADIK-2008-EHD/CADIK-2008-EHD-Preprint.pdf) oceniało jakość różnych komputerowych wersji trzech prawdziwych scen o bardzo dużym kontraście. Dziesięć z nich mogło je porównać z prawdziwą sceną. Autorzy wnioskują, że ogólna jasność, kontrast i kolor liczyły się znacznie bardziej niż szczegóły w najciemniejszych i najjaśniejszych miejscach. W ich obliczeniach kontrast i kolor miały duże znaczenie, szczegóły małe, a jasność nie miała własnego wpływu. W tej samej pracy opisano [wcześniejsze badania innych autorów](https://doi.org/10.2352/cic.2005.13.1.art00002), w których widoczne szczegóły w cieniach szły w parze z tym, co ludzie woleli. Tych wcześniejszych prac tutaj nie czytano.

## Co wypróbować

- Weź zdjęcie z jasnym niebem i ciemną ziemią. Przesuwaj po jednym suwaku do obu końców, a potem wracaj do punktu wyjścia.
- Mocno rozjaśnij cienie i obejrzyj je w pełnym powiększeniu. Potem obejrzyj całe zdjęcie na telefonie.
- Obrób to samo zdjęcie dwa razy, w odstępie jednego dnia, nie zaglądając do pierwszej wersji. Porównaj obie.
