## Was ist eine nicht destruktive Bearbeitung?

Viele Bearbeitungsprogramme lassen die Originaldatei unberührt. Sie speichern eine Liste von Änderungen, etwa „um so viel heller, hier zugeschnitten“, und zeigen Ihnen das Foto mit den Änderungen aus der Liste (nicht destruktive Bearbeitung). Eine einzelne Änderung lässt sich auch ein Jahr später noch herausnehmen.

Andere Programme schreiben die Änderungen in das Bild selbst. Dann hält eine Kopie, die vor der ersten Änderung angelegt wurde, den Rückweg offen.

[[steps]]

## Kopien und Fassungen

- **Eine Kopie der Datei** funktioniert mit jedem Programm und belegt den vollen Speicherplatz noch einmal.
- **Eine zweite Fassung** innerhalb eines Programms ist oft nur eine weitere Liste zum selben Original. Das Programm darktable arbeitet so.
- **Zurück zum Anfang.** Die App Fotos auf dem Mac behält das Original und hat einen Befehl, der dorthin zurückführt (Zurück zum Original).

## Was sich ändert, wenn man die Reihenfolge verändert

**In Programmen mit einer Liste** legt oft das Programm fest, in welcher Reihenfolge die Änderungen angewendet werden. In einem Ratgeber zu Lightroom Classic steht, dass das Ergebnis dasselbe ist, egal welchen Regler Sie zuerst bewegen, mit einer kleinen Ausnahme beim Entfernen von Flecken. In darktable können Sie die Schritte verschieben, und das Foto ändert sich. Das Handbuch rät den meisten Nutzern davon ab.

**In Programmen, die das Bild direkt verändern,** arbeitet jeder Schritt mit dem, was der vorige übrig gelassen hat. Sind Wolken einmal rein weiß geworden, kann kein späterer Schritt ihre Einzelheiten zurückholen.

[[swapped]]

Eine mögliche Reihenfolge geht vom Großen zum Kleinen: der [Zuschnitt](handbook:cropping), die [Helligkeit](handbook:tone-sliders), der [Weißabgleich](handbook:white-balance-in-editing), dann einzelne Farben, einzelne Bereiche und die [Schärfe](handbook:sharpening). Sie können auch mit der Farbe beginnen oder erst ganz am Ende zuschneiden.

## Eine Bearbeitung für eine Serie

Viele Programme können die Liste von einem Foto auf andere übertragen. So bleiben Fotos vom selben Ort und aus derselben Stunde einander ähnlich. Auf einem dunkleren oder helleren Foto kann dieselbe Liste anders wirken.

[[series]]

Manche Änderungen bleiben dabei unter Umständen zurück. Die App Fotos auf dem Mac überträgt weder den Zuschnitt noch das, was mit dem Retuschierwerkzeug gemacht wurde, und darktable lässt den Weißabgleich weg, wenn Sie ihn nicht eigens auswählen.

## Was das kostet

- Die Liste liegt oft neben dem Foto oder in der Bibliothek des Programms. Geht sie verloren, bleibt das Original, und die Arbeit ist weg.
- Ein anderes Programm versteht die Liste vielleicht nicht. Um das Ergebnis anderswo zu zeigen, [exportieren Sie ein fertiges Bild](handbook:export).

## Den Grund aufschreiben

Ein Programm merkt sich, was Sie geändert haben. Warum, weiß es nicht. Ein paar Worte genügen: „Himmel dunkler, damit die Boote zuerst auffallen“. Später können Sie prüfen, ob die Änderung das bewirkt hat.

## Was darüber bekannt ist

Ein Online-Lehrbuch auf einer Website des MIT setzt das Entfernen von Rauschen vor das Schärfen, weil Schärfen das übrige Rauschen verstärkt.

[Forschende haben Reihenfolgen für drei Aufgaben verglichen](https://arxiv.org/abs/1905.02538v3), die ein Computer mit Kameradaten erledigt: Rauschen entfernen, Pixel hinzufügen und die Farben berechnen. Liefen die Aufgaben nacheinander ab, veränderte die Reihenfolge die Qualität. In einem Netz, das alles zusammen erledigte, spielte sie eine viel geringere Rolle. Gelesen wurde nur die Zusammenfassung.

Es wurde keine Studie gefunden, die danach fragt, ob Menschen Fotos lieber mögen, die in einer bestimmten Reihenfolge bearbeitet wurden.

## Zum Ausprobieren

- Bearbeiten Sie ein Foto und schalten Sie dann die Änderungen einzeln aus. Welche fehlt Ihnen?
- Machen Sie zwei Fassungen eines Fotos aus unterschiedlichen Gründen und schreiben Sie jeden Grund vorher auf.
- Übertragen Sie die Änderungen von einem Foto auf fünf andere vom selben Tag. Notieren Sie, welche davon etwas anderes brauchen.
