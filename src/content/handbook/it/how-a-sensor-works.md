## Come funziona il sensore di una fotocamera?

Il sensore di una fotocamera è un chip dietro l’obiettivo. La sua superficie è una griglia di minuscoli rivelatori di luce (fotodiodi). Mentre si scatta la foto, ogni rivelatore raccoglie carica elettrica, e più luce dà più carica. La carica diventa una tensione, che viene amplificata, e la fotocamera scrive il risultato sotto forma di numeri. La Fujifilm X-T3 ha circa 26 milioni di questi punti (pixel).

Un rivelatore dice solo quanta luce è arrivata. Non sa se la luce era rossa o verde.

[[grey]]

## Da dove viene il colore?

**Un filtro sopra ogni punto.** Ogni rivelatore sta sotto un filtro minuscolo che lascia passare soprattutto luce rossa, verde o blu. La disposizione più comune è lo schema Bayer. Ripete un quadrato di quattro: due filtri verdi, uno rosso e uno blu. Il verde ne ha due perché i nostri occhi sono più sensibili a quella parte della luce.

[[mosaic]]

**I due che mancano.** A una foto servono tutti e tre i colori in ogni punto, e ne è stato misurato uno solo. Gli altri due si ricavano dai punti intorno (demosaicizzazione). In una normale foto a colori, quindi, due terzi dei valori di colore sono calcolati.

Per un JPEG lo fa la fotocamera. Un [file RAW](handbook:raw-and-jpeg) di solito conserva le misure, e il programma che lo apre aggiunge il resto. La [pellicola a colori](handbook:how-film-works) segue un’altra strada: i suoi strati stanno uno sopra l’altro, quindi ogni punto incontra tutti e tre i colori.

## Che cosa cambia con un altro schema?

**X-Trans.** La X-T3 e molte altre fotocamere Fujifilm usano uno schema di sei punti per sei, con 20 verdi, 8 rossi e 8 blu. Ogni riga e ogni colonna contiene tutti e tre i colori. L’idea è che uno schema meno regolare entri meno spesso in conflitto con i motivi fini della scena. Questa descrizione viene da un articolo di rivista. Non è stato possibile aprire le pagine di Fujifilm sull’argomento.

**Nessun filtro colorato.** Alcune fotocamere sono fatte solo per il bianco e nero. Non hanno colori da ricavare.

**Tre strati.** I sensori Foveon, usati da Sigma, hanno tre strati. Secondo lo stesso articolo catturano tutti e tre i colori in ogni punto. I dati di Sigma per la fotocamera sd Quattro danno ai due strati inferiori un quarto dei punti di quello superiore.

## Che cosa costa?

- Il calcolo può sbagliare. Allora sui bordi sottili compaiono puntini colorati, oppure i bordi diventano un po’ meno nitidi.
- I [motivi fini e regolari](handbook:patterns) possono produrre onde colorate che nella scena non c’erano (moiré). Per evitarlo molte fotocamere hanno sopra il sensore uno strato che sfoca appena la luce, al prezzo di un po’ di nitidezza.
- X-Trans è più difficile da calcolare. Secondo la rivista, i primi programmi impastavano le foglie e l’erba, e quelli più recenti hanno in gran parte risolto il problema.
- Non esistono due rivelatori perfettamente uguali, e le differenze si vedono come [disturbo](handbook:noise-reduction-and-grain). Canon descrive un modo di registrare questo disturbo prima della foto e di sottrarlo.
- Un rivelatore può contenere solo una certa quantità di carica. Che cosa succede oltre quel limite è spiegato in [chiari e scuri su pellicola e su sensore](handbook:bright-and-dark-on-film).

## Che cosa è emerso dagli studi

Una rassegna di più di settanta articoli ha confrontato undici modi di ricavare i colori mancanti. Su una nota serie di immagini di Kodak la maggior parte ha dato buoni risultati. Su una seconda serie, con colori forti che cambiano rapidamente, la maggior parte è andata chiaramente peggio. Gli autori hanno confrontato i risultati con le immagini originali facendo dei calcoli e hanno mostrato dettagli ingranditi. Non riferiscono nessuna prova con osservatori. La rassegna risale al tempo delle fotocamere da 8 a 12 megapixel, quindi mancano i programmi di oggi.

## Da provare

- Fotografa da varie distanze una camicia a trama fitta. Ingrandisci ogni foto e cerca onde colorate.
- Ingrandisci una foto finché vedi i singoli quadrati. Ognuno ha un colore completo, anche se lì il sensore può averne misurato solo una parte.
- Se hai un file RAW, aprilo in due programmi e confronta i rametti sottili contro il cielo.
