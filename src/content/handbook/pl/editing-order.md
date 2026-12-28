## Co to jest nieniszcząca obróbka zdjęć

Wiele programów do zdjęć nie rusza oryginalnego pliku. Zapisują kolejne zmiany na liście, na przykład „jaśniej o tyle, przycięte tutaj”, i pokazują zdjęcie z zastosowaną listą (obróbka nieniszcząca). Jedną zmianę można cofnąć nawet po roku.

Inne programy zapisują zmiany w samym obrazie. Wtedy drogę powrotu zostawia kopia zrobiona przed pierwszą zmianą.

[[steps]]

## Kopie i wersje

- **Kopia pliku** działa w każdym programie i jeszcze raz zajmuje tyle samo miejsca.
- **Druga wersja** wewnątrz programu to często po prostu kolejna lista dla tego samego oryginału. Tak działa program darktable.
- **Powrót.** Aplikacja Zdjęcia na Macu zachowuje oryginał i ma polecenie, które go przywraca (Revert to Original).

## Co się zmienia wraz z kolejnością

**W programach z listą** o kolejności stosowania zmian często decyduje sam program. W jednym z poradników do Lightroom Classic napisano, że wynik jest taki sam bez względu na to, który suwak przesuniesz najpierw, z drobnym wyjątkiem przy usuwaniu plamek. W darktable kroki można przestawiać, a zdjęcie się wtedy zmienia. Instrukcja programu większości użytkowników to odradza.

**W programach, które zmieniają sam obraz**, każdy krok pracuje na tym, co zostawił poprzedni. Późniejszy krok nie przywróci szczegółów chmurom, które stały się czysto białe.

[[swapped]]

Jedna z możliwych dróg prowadzi od rzeczy dużych do małych: [przycięcie](handbook:cropping), [jasność](handbook:tone-sliders), [balans bieli](handbook:white-balance-in-editing), potem pojedyncze kolory, pojedyncze fragmenty i [wyostrzanie](handbook:sharpening). Można też zacząć od koloru albo przyciąć zdjęcie na samym końcu.

## Jedna obróbka dla całej serii

Wiele programów potrafi skopiować listę z jednego zdjęcia na inne. Dzięki temu zdjęcia z jednego miejsca i jednej godziny pozostają do siebie podobne. Na ciemniejsze lub jaśniejsze zdjęcie ta sama lista może zadziałać inaczej.

[[series]]

Niektóre zmiany mogą się nie skopiować. Aplikacja Zdjęcia na Macu nie kopiuje przycięcia ani pracy narzędzia do retuszu, a darktable pomija balans bieli, jeśli go nie zaznaczysz.

## Jakim kosztem

- Lista często znajduje się obok zdjęcia albo we własnej bibliotece programu. Jeśli się zgubi, oryginał zostaje, a praca przepada.
- Inny program może listy nie zrozumieć. Żeby pokazać wynik gdzie indziej, zapisuje się gotowy obraz ([eksport zdjęć](handbook:export)).

## Zapisanie powodu

Program pamięta, co zostało zmienione. Nie wie dlaczego. Wystarczy kilka słów: „ciemniejsze niebo, żeby najpierw było widać łodzie”. Później możesz sprawdzić, czy zmiana to dała.

## Co o tym wiadomo

W internetowym podręczniku na stronie MIT usuwanie szumu stoi przed wyostrzaniem, bo wyostrzanie wzmacnia szum, który pozostał.

[Badacze porównywali kolejność](https://arxiv.org/abs/1905.02538v3) trzech zadań, które komputer wykonuje na danych z aparatu: usuwania szumu, dodawania pikseli i obliczania kolorów. Gdy zadania wykonywano jedno po drugim, kolejność wpływała na jakość. W sieci, która robiła wszystko naraz, miała dużo mniejsze znaczenie. Przeczytano tylko streszczenie.

Nie znaleziono badania, w którym sprawdzano by, czy ludzie wolą zdjęcia obrabiane w jednej kolejności od obrabianych w innej.

## Co wypróbować

- Obrób zdjęcie, a potem wyłączaj zmiany po jednej. Której ci brakuje?
- Zrób dwie wersje jednego zdjęcia, każdą z innego powodu, i zapisz każdy powód, zanim zaczniesz.
- Skopiuj zmiany z jednego zdjęcia na pięć innych z tego samego dnia. Zanotuj, które potrzebują czegoś innego.
