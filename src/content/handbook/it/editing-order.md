## Che cos’è la modifica non distruttiva

Molti programmi di post-produzione fotografica non toccano il file originale. Salvano un elenco di modifiche, per esempio «più luminosa di tanto, ritagliata qui», e ti mostrano la foto con l’elenco applicato (modifica non distruttiva). Puoi togliere una singola modifica anche un anno dopo.

Altri programmi scrivono le modifiche nell’immagine stessa. In quel caso è una copia fatta prima della prima modifica a lasciare aperta la strada per tornare indietro.

[[steps]]

## Copie e versioni

- **Una copia del file** funziona in ogni programma e occupa di nuovo tutto il suo spazio.
- **Una seconda versione** dentro un programma spesso è solo un altro elenco per lo stesso originale. Il programma darktable lavora così.
- **Tornare indietro.** Foto sul Mac conserva l’originale e ha un comando per tornarci (Ripristina originale).

## Che cosa cambia se modifichi l’ordine

**Nei programmi con un elenco**, spesso è il programma a decidere in che ordine vengono applicate le modifiche. Una guida a Lightroom Classic dice che il risultato è lo stesso qualunque cursore si muova per primo, con una piccola eccezione per la rimozione delle macchie. In darktable puoi spostare i passaggi, e la foto cambia. Il suo manuale lo sconsiglia alla maggior parte degli utenti.

**Nei programmi che modificano direttamente l’immagine**, ogni passaggio lavora su quello che ha lasciato il precedente. Un passaggio successivo non può ridare dettagli a nuvole diventate bianco puro.

[[swapped]]

Un percorso possibile va dal grande al piccolo: il [ritaglio](handbook:cropping), la [luminosità](handbook:tone-sliders), il [bilanciamento del bianco](handbook:white-balance-in-editing), poi i singoli colori, le singole parti e la [nitidezza](handbook:sharpening). Puoi anche cominciare dal colore, o ritagliare proprio alla fine.

## Una sola modifica per una serie

Molti programmi possono copiare l’elenco da una foto alle altre. Così le foto dello stesso luogo e della stessa ora restano simili tra loro. Lo stesso elenco può avere un effetto diverso su una foto più scura o più chiara.

[[series]]

Alcune modifiche possono non essere copiate. Foto sul Mac non copia il ritaglio né gli interventi dello strumento Ritocca, e darktable lascia fuori il bilanciamento del bianco, a meno che tu non lo selezioni.

## Che cosa costa

- Spesso l’elenco sta accanto alla foto o nella libreria del programma. Se va perso, l’originale resta e il lavoro sparisce.
- Un altro programma può non capire l’elenco. Per mostrare il risultato altrove [salvi un’immagine finita](handbook:export).

## Scrivere il motivo

Un programma ricorda che cosa hai cambiato. Il perché non lo sa. Bastano poche parole: «cielo più scuro, così si vedono prima le barche». Più tardi puoi controllare se la modifica ha avuto quell’effetto.

## Che cosa se ne sa

Un libro di testo online su un sito del MIT mette la rimozione del disturbo prima dell’aumento della nitidezza, perché aumentare la nitidezza rafforza tutto il disturbo rimasto.

[Alcuni ricercatori hanno confrontato l’ordine](https://arxiv.org/abs/1905.02538v3) di tre operazioni che un computer esegue sui dati della fotocamera: togliere il disturbo, aggiungere pixel e ricostruire i colori. Quando le operazioni venivano eseguite una dopo l’altra, l’ordine cambiava la qualità. In una rete che faceva tutto insieme contava molto meno. È stato letto solo il riassunto.

Non è stato trovato nessuno studio che chieda se le persone preferiscono le foto modificate in un ordine piuttosto che in un altro.

## Da provare

- Modifica una foto, poi disattiva le modifiche una alla volta. Di quale senti la mancanza?
- Fai due versioni di una foto con due motivi diversi, e scrivi ogni motivo prima di cominciare.
- Copia le modifiche da una foto ad altre cinque dello stesso giorno. Annota quali hanno bisogno di qualcos’altro.
