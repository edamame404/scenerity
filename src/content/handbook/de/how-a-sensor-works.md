## Wie funktioniert ein Kamerasensor?

Ein Kamerasensor ist ein Chip hinter dem Objektiv. Seine Oberfläche ist ein Raster aus winzigen Lichtmessern (Fotodioden). Während das Foto aufgenommen wird, sammelt jeder davon elektrische Ladung, und mehr Licht ergibt mehr Ladung. Die Ladung wird in eine Spannung umgewandelt, die Spannung wird verstärkt, und die Kamera schreibt das Ergebnis als Zahlen auf. Die Fujifilm X-T3 hat etwa 26 Millionen solcher Punkte (Pixel).

Ein Lichtmesser sagt nur, wie viel Licht angekommen ist. Ob das Licht rot oder grün war, weiß er nicht.

[[grey]]

## Woher kommt die Farbe?

**Ein Filter über jedem Punkt.** Jeder Lichtmesser sitzt unter einem winzigen Filter, der vor allem rotes, grünes oder blaues Licht durchlässt. Die häufigste Anordnung ist das Bayer-Muster. Es wiederholt ein Quadrat aus vier Filtern: zwei grünen, einem roten und einem blauen. Grün kommt zweimal vor, weil unsere Augen für diesen Teil des Lichts am empfindlichsten sind.

[[mosaic]]

**Die zwei fehlenden Farben.** Ein Foto braucht an jedem Punkt alle drei Farben, gemessen wurde aber nur eine. Die beiden anderen werden aus den Punkten ringsum berechnet (Demosaicing). In einem gewöhnlichen Farbfoto sind also zwei Drittel der Farbwerte errechnet.

Bei einem JPEG erledigt das die Kamera. Eine [RAW-Datei](handbook:raw-and-jpeg) enthält meist die Messwerte, und das Programm, das sie öffnet, ergänzt den Rest. [Farbfilm](handbook:how-film-works) geht einen anderen Weg: Seine Schichten liegen übereinander, also trifft an jeder Stelle Licht in allen drei Farben auf.

## Was ändert sich mit einem anderen Muster?

**X-Trans.** Die X-T3 und viele andere Fujifilm-Kameras verwenden ein Muster aus sechs mal sechs Punkten, davon 20 grün, 8 rot und 8 blau. In jeder Zeile und jeder Spalte kommen alle drei Farben vor. Der Gedanke dahinter: Ein weniger regelmäßiges Muster kommt feinen Mustern in der Szene seltener in die Quere. Diese Beschreibung stammt aus einem Zeitschriftenartikel. Fujifilms eigene Seiten dazu ließen sich nicht öffnen.

**Keine Farbfilter.** Einige wenige Kameras sind nur für Schwarz-Weiß gebaut. Sie müssen keine Farben berechnen.

**Drei Schichten.** Foveon-Sensoren, die Sigma verwendet, haben drei Schichten. Demselben Artikel zufolge fangen sie an jedem Punkt alle drei Farben auf. Nach Sigmas Daten zur Kamera sd Quattro haben die beiden unteren Schichten nur ein Viertel so viele Punkte wie die oberste.

## Was das kostet

- Die Berechnung kann danebenliegen. Dann bekommen dünne Kanten farbige Pünktchen oder werden etwas weich.
- Bei [feinen, regelmäßigen Mustern](handbook:patterns) können farbige Wellen entstehen, die es nicht gab (Moiré). Viele Kameras haben deshalb eine Schicht über dem Sensor, die das Licht ganz leicht verwischt. Das kostet ein wenig Schärfe.
- X-Trans ist schwieriger zu berechnen. Laut der Zeitschrift verschmierten frühe Programme Blätter und Gras, neuere haben das Problem weitgehend gelöst.
- Keine zwei Lichtmesser sind genau gleich, und die Unterschiede zeigen sich als [Rauschen](handbook:noise-reduction-and-grain). Canon beschreibt, wie sich dieses Rauschen vor dem Foto aufzeichnen und dann abziehen lässt.
- Ein Lichtmesser fasst nur eine begrenzte Menge. Was oberhalb dieser Grenze geschieht, steht unter [Hell und Dunkel auf Film und Sensor](handbook:bright-and-dark-on-film).

## Was Studien ergeben haben

Eine Übersicht über mehr als siebzig Arbeiten verglich elf Verfahren, mit denen die fehlenden Farben berechnet werden. Bei einer bekannten Bildersammlung von Kodak schnitten die meisten gut ab. Bei einer zweiten Sammlung, mit kräftigen und schnell wechselnden Farben, waren die meisten deutlich schlechter. Die Autoren verglichen die Ergebnisse rechnerisch mit den ursprünglichen Bildern und zeigten vergrößerte Ausschnitte. Von einem Test mit Betrachtern berichten sie nicht. Die Übersicht stammt aus der Zeit der Kameras mit 8 bis 12 Megapixeln, heutige Programme fehlen also.

## Zum Ausprobieren

- Fotografieren Sie ein fein gewebtes Hemd aus mehreren Entfernungen. Vergrößern Sie jedes Foto und suchen Sie nach farbigen Wellen.
- Vergrößern Sie ein Foto, bis Sie einzelne Quadrate sehen. Jedes hat eine vollständige Farbe, obwohl der Sensor dort vielleicht nur einen Teil davon gemessen hat.
- Wenn Sie eine RAW-Datei haben, öffnen Sie sie in zwei Programmen und vergleichen Sie dünne Zweige vor dem Himmel.
