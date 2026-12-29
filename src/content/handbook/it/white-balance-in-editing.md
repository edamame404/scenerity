## Che cos’è il bilanciamento del bianco in post-produzione

Le lampade, il sole e l’ombra danno luci di colore diverso, e la fotocamera decide quale considerare bianca. Questa decisione si chiama [bilanciamento del bianco](handbook:white-balance). Quando modifichi la foto (post-produzione) puoi prenderla di nuovo.

La maggior parte dei programmi offre due cursori. Uno va dal blu all’arancione (temperatura), l’altro dal verde al rosa (tinta).

[[sliders]]

## Che cosa cambia quando lo modifichi

**Temperatura.** Un numero più alto rende la foto più calda, uno più basso la rende più fredda. Il numero è in [kelvin](handbook:kelvin-and-tint) e indica la luce che vuoi annullare. I numeri alti corrispondono a una luce bluastra, quindi il programma aggiunge arancione.

**Tinta.** Questo cursore serve per una sfumatura verde o rosa (dominante di colore) che la temperatura non può togliere. In NX Studio e darktable i valori più alti aggiungono verde. Per i tetti qui sopra era il contrario.

**Scegliere un punto neutro.** Con un contagocce puoi fare clic su qualcosa che nella realtà è grigio. Il programma sposta allora tutta la foto finché quel punto non ha più colore.

[[press]]

## RAW e JPEG

Un [file RAW](handbook:raw-and-jpeg) conserva quello che il sensore ha registrato, e il bilanciamento del bianco è salvato accanto come un’istruzione. Nikon dice che cambiarlo durante l’elaborazione del RAW lascia i dati registrati com’erano.

In un JPEG la scelta è già mescolata ai colori. La fotocamera ha anche piegato la curva dei toni e scartato una parte dei dati. Piccoli spostamenti sono possibili, ma lo strumento di NX Studio non accetta i normali JPEG.

## Che cosa costa

- Un colore può arrivare al suo limite, e allora le differenze al suo interno scompaiono. Nella foto pubblicata del cigno, il rosso è al limite in circa il 10 per cento delle piume misurate. In una copia di prova più calda, che qui non si vede, lo era in circa il 78 per cento.
- I cursori agiscono su tutta la foto. Con una finestra e una lampada nella stessa inquadratura, una delle due conserva il suo colore, a meno che tu non faccia una [modifica locale](handbook:local-edits).
- Rendere neutra una cosa grigia toglie anche la luce della sera o il chiarore di una lampada, che forse vorresti conservare.

## Un’impostazione per tutta la serie

Se le foto sono state scattate nella stessa luce, puoi bilanciarne una e copiare l’impostazione sulle altre. Se la fotocamera ha scelto da capo il bilanciamento del bianco per ogni scatto, un solo valore fisso per tutti i file RAW elimina quegli sbalzi. Dove è cambiata la luce stessa, il cambiamento si vedrà.

## Che cosa se ne sa

[Uno studio del 2019](https://openaccess.thecvf.com/content_CVPR_2019/html/Afifi_When_Color_Constancy_Goes_Wrong_Correcting_Improperly_White-Balanced_Images_CVPR_2019_paper.html) di Afifi e altri ha usato oltre 65.000 coppie di immagini con il bilanciamento sbagliato e corretto. Le immagini finite sono difficili da correggere, dicono gli autori, perché dopo aver regolato il bilanciamento del bianco la fotocamera cambia ancora i colori, in modo non uniforme e diverso da un modello all’altro.

In [un esperimento del 2021](https://doi.org/10.2352/issn.2169-2629.2021.29.193) con una persona sotto luci diverse, le scelte dei partecipanti dipendevano dal colore dello sfondo ([luce mista](handbook:mixed-light)). In [uno studio del 2016](https://doi.org/10.2352/issn.2470-1173.2016.13.iqsp-219) con otto tipi di luce, il bianco che piaceva alle persone cambiava con la luce e con il soggetto.

In [uno studio del 2009](https://doi.org/10.2352/cic.2009.17.1.art00037) le persone bilanciavano la stessa foto in modo diverso quando accanto ne vedevano una seconda, scattata in un’altra luce. In circa il 60 per cento di 84 risposte lasciavano allora una parte maggiore della dominante di colore.

Di questi quattro studi sono stati letti solo i riassunti. I due sul bianco preferito non indicano il numero dei partecipanti.

## Da provare

- Porta la temperatura ai due estremi, poi torna indietro lentamente. Distogli lo sguardo per un minuto, poi ricontrolla.
- Fai clic con il contagocce su tre cose che ritieni grigie. Confronta i tre risultati.
- Se la tua fotocamera può salvare RAW e JPEG insieme, fai la stessa modifica forte su entrambi i file e guarda le parti più chiare.
