## Was ist ein nachträglicher Weißabgleich?

Lampen, Sonne und Schatten geben Licht in unterschiedlichen Farben, und die Kamera entscheidet, welches davon als weiß gilt. Diese Entscheidung heißt [Weißabgleich](handbook:white-balance). In der Bearbeitung können Sie sie nachträglich ändern.

Die meisten Programme haben dafür zwei Regler. Der eine geht von Blau nach Orange (Temperatur), der andere von Grün nach Rosa (Farbton oder Tönung).

[[sliders]]

## Was sich ändert, wenn man ihn verändert

**Temperatur.** Eine höhere Zahl macht das Foto wärmer, eine niedrigere kälter. Die Zahl steht in [Kelvin](handbook:kelvin-and-tint) und nennt das Licht, das Sie ausgleichen möchten. Hohe Zahlen stehen für bläuliches Licht, deshalb gibt das Programm Orange dazu.

**Farbton.** Dieser Regler ist für einen grünen oder rosa Schimmer (Farbstich) da, den die Temperatur nicht entfernen kann. In NX Studio und darktable fügen höhere Werte Grün hinzu. Bei den Dächern oben war es umgekehrt.

**Einen neutralen Punkt wählen.** Mit einer Pipette klicken Sie auf etwas, das in Wirklichkeit grau ist. Das Programm verschiebt dann das ganze Foto, bis diese Stelle keine Farbe mehr hat.

[[press]]

## RAW und JPEG

Eine [RAW-Datei](handbook:raw-and-jpeg) bewahrt, was der Sensor aufgezeichnet hat, und der Weißabgleich ist als Anweisung daneben gespeichert. Laut Nikon bleiben die aufgezeichneten Daten unverändert, wenn man ihn bei der RAW-Verarbeitung ändert.

In einem JPEG ist die Wahl schon in die Farben eingerechnet. Außerdem hat die Kamera die Helligkeitsstufen verändert und einen Teil der Daten verworfen. Kleine Änderungen sind möglich, aber das Werkzeug in NX Studio nimmt gewöhnliche JPEGs nicht an.

## Was das kostet

- Eine Farbe kann ihren Höchstwert erreichen, und Unterschiede in ihr verschwinden. Im veröffentlichten Schwanenfoto ist Rot auf etwa 11 Prozent der gemessenen Federfläche am Höchstwert. In einer wärmeren Testkopie, die hier nicht gezeigt wird, waren es etwa 78 Prozent.
- Die Regler wirken auf das ganze Foto. Sind ein Fenster und eine Lampe in einem Bild, behält eines von beiden seine Farbe, es sei denn, Sie [bearbeiten einen Bereich für sich](handbook:local-edits).
- Wer etwas Graues neutral macht, entfernt auch Abendlicht oder Lampenschein, den man vielleicht behalten möchte.

## Eine Einstellung für eine Serie

Wurden Fotos im selben Licht aufgenommen, können Sie eines abstimmen und die Einstellung auf die anderen übertragen. Hat die Kamera den Weißabgleich für jedes Bild neu gewählt, beseitigt ein fester Wert für alle RAW-Dateien diese Sprünge. Wo sich das Licht selbst geändert hat, wird diese Änderung sichtbar.

## Was darüber bekannt ist

[Eine Studie von Afifi und anderen](https://openaccess.thecvf.com/content_CVPR_2019/html/Afifi_When_Color_Constancy_Goes_Wrong_Correcting_Improperly_White-Balanced_Images_CVPR_2019_paper.html) aus dem Jahr 2019 verwendete über 65.000 Paare aus falsch und richtig abgeglichenen Bildern. Fertige Bilder sind schwer zu korrigieren, schreiben die Autoren, weil die Kamera die Farben nach dem Weißabgleich noch einmal verändert, ungleichmäßig und je nach Modell anders.

[In einem Experiment von 2021](https://doi.org/10.2352/issn.2169-2629.2021.29.193) mit einer Person in unterschiedlichem Licht hing die Wahl der Teilnehmenden von der Farbe des Hintergrunds ab ([Mischlicht](handbook:mixed-light)). [In einer Studie von 2016](https://doi.org/10.2352/issn.2470-1173.2016.13.iqsp-219) mit acht Arten von Licht änderte sich das bevorzugte Weiß mit dem Licht und mit dem Motiv.

[In einer Studie von 2009](https://doi.org/10.2352/cic.2009.17.1.art00037) stimmten die Teilnehmenden dasselbe Foto anders ab, wenn daneben ein zweites zu sehen war, das in anderem Licht aufgenommen war. In etwa 60 Prozent von 84 Antworten ließen sie dann mehr vom Farbstich stehen.

Von diesen vier Studien wurden nur die Zusammenfassungen gelesen. Die beiden zum bevorzugten Weiß nennen keine Teilnehmerzahl.

## Zum Ausprobieren

- Schieben Sie die Temperatur an beide Enden und dann langsam zurück. Schauen Sie eine Minute lang weg und prüfen Sie dann das Ergebnis.
- Klicken Sie mit der Pipette auf drei Dinge, die Sie für grau halten. Vergleichen Sie die drei Ergebnisse.
- Wenn Ihre Kamera RAW und JPEG zusammen speichern kann, nehmen Sie an beiden Dateien dieselbe starke Änderung vor und schauen Sie auf die hellsten Stellen.
