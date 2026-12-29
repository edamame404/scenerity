## Was sind Lichter und Tiefen?

Ein Bearbeitungsprogramm kann ein fertiges Foto heller oder dunkler machen, im Ganzen oder in Teilen. Die meisten Programme bieten einige dieser Regler an:

- **Belichtung** verändert das ganze Foto. Ein Schritt von 1 bedeutet doppelt oder halb so viel Licht (eine Blendenstufe).
- **Lichter** sind die hellen Teile, etwa Wolken oder ein weißes Hemd.
- **Tiefen** sind die dunklen Teile, etwa der Boden unter einem Baum.
- **Weiß** legt fest, ab wo die hellsten Teile reinweiß werden.
- **Schwarz** legt fest, ab wo die dunkelsten Teile reinschwarz werden.

Das Programm findet diese Teile danach, wie hell sie sind. Eine weiße Tasse und eine Wolke verändern sich gemeinsam. Um nur eine davon zu ändern, brauchen Sie eine Bearbeitung, die [nur einen Teil verändert](handbook:local-edits).

[[sliders]]

## Was sich ändert, wenn man es verändert

**Belichtung.** Nach oben wird alles heller, und die hellen Teile können Weiß erreichen. Nach unten wird alles dunkler, und die dunklen Teile versinken im Schwarz.

**Lichter nach unten, Tiefen nach oben.** Beide Enden rücken zur Mitte. Am Himmel und unter den Bäumen ist mehr zu sehen, und das Foto wirkt flauer.

**Weiß nach oben, Schwarz nach unten.** Beide Enden rücken auseinander. Das Foto wirkt kräftiger, und an den Enden verschwinden Einzelheiten.

Namen und Richtungen unterscheiden sich. In darktable macht eine höhere Zahl die Lichter heller. In NX Studio von Nikon heißt der Regler in der deutschen Fassung ebenfalls Lichter (englisch Highlight Protection, Schutz der Lichter), und eine höhere Zahl macht sie dunkler. In Affinity verändert Brightness (Helligkeit) vor allem die mittleren Töne.

## Was das kostet

- Aufgehellte Schatten zeigen ihr Rauschen. Die Körnchen waren schon vorher da, nur zu dunkel, um aufzufallen. Auch Streifen (Tonwertabrisse) können erscheinen.
- Reines Weiß und reines Schwarz enthalten keine Einzelheiten. Dunkelt man eine weiße Fläche ab, wird sie gleichmäßig grau. Der Artikel über das [Histogramm](handbook:histogram-and-clipping) zeigt das.
- Eine [RAW-Datei](handbook:raw-and-jpeg) hat für solche Änderungen meist mehr Spielraum als ein JPEG.
- Manche Werkzeuge hinterlassen bei starken Einstellungen ein Leuchten entlang der Kanten (Lichthöfe). Das Handbuch von darktable warnt davor bei seinem Werkzeug für Tiefen und Lichter.

[[specks]]

## Was Studien ergeben haben

[In einem Projekt](https://people.csail.mit.edu/vladb/photoadjust/db_imageadjust.pdf) passten fünf Studierende der Fotografie jeweils die Töne derselben 5000 Fotos an. Gewünscht waren gefällige Bilder, wie auf einer Postkarte. Ihre Fassungen unterschieden sich oft. Bei einem Foto reichten die Ergebnisse von Abendstimmung bis zu gewöhnlichem Tageslicht, und die Autoren schrieben, es gebe keine einzelne richtige Antwort.

[In einer Studie von 2006](https://doi.org/10.2352/j.imagingsci.technol.%282006%2950:4%28320%29) bewerteten 30 Personen acht Fotografien von [Ansel Adams](https://www.moma.org/collection/works/52135). Der Kontrast war nur in den Schatten, nur in den mittleren Tönen oder nur in den hellen Teilen verändert worden. Die unveränderten Fotos erhielten im Durchschnitt die höchsten Bewertungen, 3,9 von 5. Änderungen in den Schatten kamen auf 3,1 und Änderungen in den hellen Teilen auf 2,6.

[In einer anderen Studie](https://www.cg.tuwien.ac.at/research/publications/2008/CADIK-2008-EHD/CADIK-2008-EHD-Preprint.pdf) beurteilten 20 Personen die Qualität verschiedener Computerfassungen von drei sehr kontrastreichen realen Szenen. Zehn von ihnen konnten die Fassungen mit der realen Szene vergleichen. Die Autoren kommen zu dem Schluss, dass Gesamthelligkeit, Kontrast und Farbe viel mehr zählten als Einzelheiten an den dunkelsten und hellsten Stellen. In ihrer Berechnung zählten Kontrast und Farbe stark und Einzelheiten wenig, und die Helligkeit hatte keine eigene Wirkung. Dieselbe Arbeit beschreibt [eine frühere Untersuchung anderer Autoren](https://doi.org/10.2352/cic.2005.13.1.art00002), in der sichtbare Einzelheiten in den Schatten mit dem zusammenhingen, was die Leute bevorzugten. Diese frühere Untersuchung wurde hier nicht gelesen.

## Zum Ausprobieren

- Nehmen Sie ein Foto mit hellem Himmel und dunklem Boden. Schieben Sie einen Regler nach dem anderen an beide Enden und stellen Sie ihn dann zurück.
- Hellen Sie die Schatten stark auf und betrachten Sie sie in voller Größe. Schauen Sie sich dann das ganze Foto auf einem Handy an.
- Bearbeiten Sie dasselbe Foto zweimal im Abstand von einem Tag, ohne die erste Fassung anzusehen. Vergleichen Sie die beiden.
