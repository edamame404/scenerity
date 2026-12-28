## Che cosa sono lo spazio colore e la profondità di bit

Il file di una foto conserva ogni colore come tre numeri: rosso, verde e blu. Lo spazio colore dice a quali colori reali corrispondono quei numeri. Funziona come una scatola di colori: una scatola più grande contiene colori più intensi.

- sRGB è quello che il web dà per scontato, ed è ampiamente supportato da schermi, stampanti e programmi.
- Adobe RGB si estende di più, soprattutto nel verde. Molte fotocamere lo offrono accanto a sRGB.
- Display P3 si estende di più sia nel verde sia nel rosso. È tipico degli schermi più recenti con un’ampia gamma di colori.

Secondo uno dei modi di misurarne l’estensione, Display P3 contiene circa il 50 per cento di colori in più di sRGB, e Adobe RGB circa il 60 per cento in più.

La profondità di bit è il numero di gradini tra l’assenza di un colore e il suo massimo. Con 8 bit ci sono 256 gradini per ognuno dei tre colori, con 10 bit 1024, con 12 bit 4096 e con 14 bit 16.384. Un normale JPEG ha 8 bit. I file HEIF della Sony A7 IV ne hanno 10. I [file RAW](handbook:raw-and-jpeg) ne hanno spesso 12 o 14.

## Che cosa cambia quando li modifichi

**Lo spazio.** Gli stessi numeri indicano colori diversi in spazi diversi. Una piccola nota dentro il file (profilo colore) dice al programma quale spazio è stato usato. Un browser tratta come sRGB una foto senza questa nota. Quando una foto in Adobe RGB viene letta così, i suoi colori sembrano più deboli.

[[flower]]

**La profondità di bit.** In un cielo uniforme, troppo pochi gradini trasformano un passaggio graduale in bande (banding). Le modifiche forti allontanano i gradini tra loro, quindi le bande possono comparire in un file che prima sembrava uniforme. La grana e il disturbo nascondono i confini tra l’una e l’altra.

[[bands]]

## Che cosa costa

- Uno spazio più ampio richiede uno schermo, una stampante e programmi che lo riconoscano. Canon e Nikon suggeriscono Adobe RGB per la stampa commerciale. Per l’uso normale Canon consiglia sRGB, e Nikon lo indica per la stampa e la visualizzazione generiche.
- La fotocamera può non inserire il profilo. Il manuale di Canon lo dice per le foto in Adobe RGB, il cui nome di file comincia con «_».
- Con 8 bit, uno spazio più ampio distribuisce gli stessi 256 gradini su una distanza maggiore.
- Più bit producono file più grandi. La Sony A7 IV salva i RAW a 14 bit, ma a 12 nello scatto continuo con RAW compresso.
- Convertire un JPEG già finito in uno spazio più ampio o a 16 bit non restituisce i colori e i gradini andati persi.

In un file RAW lo spazio non è ancora deciso. Si sceglie quando la foto viene [esportata](handbook:export).

## Che cosa è emerso dagli studi

[In un esperimento, 9 persone](https://www.cl.cam.ac.uk/~gd355/publications/hvei19_paper.pdf) hanno guardato motivi sfumati grigi e colorati in un visore per la realtà virtuale. Più il motivo era scuro, più bit servivano perché le bande sparissero. Per il grigio in sRGB, il grafico dell’articolo mostra circa 7,7 bit per il motivo più chiaro e circa 9,6 per quello più scuro.

[In un altro, 23 persone](https://arxiv.org/abs/2102.00079) che sapevano riconoscere il banding hanno valutato 86 brevi video, tutti a 8 bit. Le valutazioni coprivano gran parte della scala tra invisibile e inguardabile.

Nessuno dei due esperimenti ha usato fotografie. Non è stato trovato nessuno studio che confrontasse le stesse foto in sRGB e in Adobe RGB.

## Da provare

- Cerca lo spazio colore nel menu della tua fotocamera e guarda quale è impostato.
- Esporta due volte una foto RAW con un verde o un rosso intenso, in sRGB e in Adobe RGB. Apri entrambe in un browser, nella galleria del telefono e nel tuo programma di fotoritocco.
- Fotografa un cielo sereno di sera in RAW e JPEG. Aumenta molto il contrasto in entrambi e cerca le strisce.
