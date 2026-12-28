## Was sind Farbraum und Farbtiefe?

Eine Fotodatei speichert jede Farbe als drei Zahlen: Rot, Grün und Blau. Der Farbraum sagt, für welche wirklichen Farben diese Zahlen stehen. Man kann ihn sich wie einen Malkasten vorstellen: In einem größeren Kasten gibt es kräftigere Farben.

- sRGB wird im Web vorausgesetzt, und viele Bildschirme, Drucker und Programme unterstützen es.
- Adobe RGB reicht weiter, vor allem im Grün. Viele Kameras bieten es neben sRGB an.
- Display P3 reicht im Grün und im Rot weiter. Es ist typisch für neuere Bildschirme mit großem Farbumfang.

Nach einer Art, die Größe zu messen, enthält Display P3 etwa 50 Prozent mehr Farben als sRGB und Adobe RGB etwa 60 Prozent mehr.

Die Farbtiefe (Bittiefe) ist die Zahl der Stufen von gar nichts bis zum vollen Anteil einer Farbe. Bei 8 Bit gibt es für jede der drei Farben 256 Stufen, bei 10 Bit 1024, bei 12 Bit 4096 und bei 14 Bit 16.384. Ein gewöhnliches JPEG hat 8 Bit. HEIF-Dateien der Sony A7 IV haben 10. [RAW-Dateien](handbook:raw-and-jpeg) haben oft 12 oder 14.

## Was sich ändert, wenn man es verändert

**Der Farbraum.** Dieselben Zahlen bedeuten in verschiedenen Farbräumen verschiedene Farben. Ein kleiner Vermerk in der Datei (Farbprofil) sagt einem Programm, welcher Farbraum verwendet wurde. Ein Browser behandelt ein Foto ohne diesen Vermerk als sRGB. Wird ein Foto in Adobe RGB so gelesen, wirken seine Farben schwächer.

[[flower]]

**Die Farbtiefe.** In einem glatten Himmel machen zu wenige Stufen aus einem allmählichen Übergang Streifen (Tonwertabrisse, englisch „banding“). Starke Bearbeitung zieht die Stufen auseinander, deshalb können Streifen auch in einer Datei auftauchen, die vorher glatt aussah. Korn und Rauschen verdecken die Grenzen dazwischen.

[[bands]]

## Was das kostet

- Ein größerer Farbraum braucht einen Bildschirm, einen Drucker und Programme, die mit ihm umgehen können. Canon und Nikon empfehlen Adobe RGB für den gewerblichen Druck. Für normales Fotografieren empfiehlt Canon sRGB, und Nikon nennt es für allgemeines Drucken und Anzeigen.
- Die Kamera lässt das Profil womöglich weg. Im Handbuch von Canon steht das über Fotos in Adobe RGB, deren Dateinamen mit „_“ beginnen.
- Bei 8 Bit verteilt ein größerer Farbraum dieselben 256 Stufen auf eine längere Strecke.
- Mehr Bit ergeben größere Dateien. Die Sony A7 IV speichert RAW mit 14 Bit, bei Serienaufnahmen mit komprimiertem RAW jedoch mit 12.
- Wird ein fertiges JPEG in einen größeren Farbraum oder in 16 Bit umgewandelt, kommen verlorene Farben oder Stufen nicht zurück.

In einer RAW-Datei ist der Farbraum noch offen. Er wird gewählt, wenn das Foto [exportiert](handbook:export) wird.

## Was Studien ergeben haben

[In einem Experiment betrachteten 9 Menschen](https://www.cl.cam.ac.uk/~gd355/publications/hvei19_paper.pdf) glatte graue und farbige Muster in einer Virtual-Reality-Brille. Je dunkler das Muster war, desto mehr Bit waren nötig, bis die Streifen verschwanden. Für Grau in sRGB zeigt das Diagramm der Arbeit etwa 7,7 Bit beim hellsten Muster und etwa 9,6 beim dunkelsten.

[In einem anderen bewerteten 23 Menschen](https://arxiv.org/abs/2102.00079), die wussten, wie solche Streifen aussehen, 86 kurze Videoclips, alle mit 8 Bit. Die Bewertungen deckten den größten Teil der Skala zwischen unsichtbar und nicht anzusehen ab.

In keinem der beiden Experimente wurden unbewegte Fotos verwendet. Es wurde keine Studie gefunden, die dieselben Fotos in sRGB und Adobe RGB verglichen hat.

## Zum Ausprobieren

- Suchen Sie im Menü Ihrer Kamera nach dem Farbraum und schauen Sie, welcher eingestellt ist.
- Exportieren Sie ein RAW-Foto mit einem kräftigen Grün oder Rot zweimal, in sRGB und in Adobe RGB. Öffnen Sie beide in einem Browser, in der Galerie des Handys und in Ihrem Bearbeitungsprogramm.
- Fotografieren Sie einen klaren Abendhimmel als RAW und JPEG. Erhöhen Sie in beiden den Kontrast stark und suchen Sie nach Streifen.
