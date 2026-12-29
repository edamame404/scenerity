## Que sont les hautes lumières et les ombres ?

Un logiciel de retouche peut éclaircir ou assombrir une photo terminée, en entier ou par parties. La plupart des logiciels proposent certains de ces curseurs :

- **Exposition** modifie toute la photo. Un pas de 1 correspond à deux fois plus ou deux fois moins de lumière (un cran, ou IL).
- **Hautes lumières** : les parties claires, comme les nuages ou une chemise blanche.
- **Ombres** : les parties sombres, comme le sol sous un arbre.
- **Blancs** règle l’endroit où les parties les plus claires deviennent d’un blanc pur.
- **Noirs** règle l’endroit où les parties les plus sombres deviennent d’un noir pur.

Le logiciel repère ces parties à leur luminosité. Une tasse blanche et un nuage changent donc ensemble. Pour ne modifier que l’un des deux, il faut une [retouche locale](handbook:local-edits).

[[sliders]]

## Ce qui change quand on les déplace

**Exposition.** Vers le haut, tout s’éclaircit, et les parties claires peuvent atteindre le blanc. Vers le bas, tout s’assombrit, et les parties sombres se perdent dans le noir.

**Hautes lumières vers le bas, ombres vers le haut.** Les deux extrémités se rapprochent du milieu. On voit plus de choses dans le ciel et sous les arbres, et la photo paraît plus plate.

**Blancs vers le haut, noirs vers le bas.** Les deux extrémités s’éloignent. La photo paraît plus forte, et des détails disparaissent aux extrémités.

Les noms et les sens varient. Dans darktable, un nombre plus élevé éclaircit les hautes lumières. Dans NX Studio de Nikon, le curseur s’appelle Highlight Protection (protection des hautes lumières), et un nombre plus élevé les assombrit. Dans Affinity, Brightness (luminosité) modifie surtout les tons moyens.

## Ce que cela coûte

- Des ombres plus claires laissent voir leur bruit. Les petits points étaient déjà là, trop sombres pour qu’on les remarque. Des bandes (banding) peuvent aussi apparaître.
- Le blanc pur et le noir pur ne contiennent aucun détail. Quand on l’assombrit, une tache blanche devient d’un gris uniforme. L’article sur l’[histogramme](handbook:histogram-and-clipping) le montre.
- Un [fichier RAW](handbook:raw-and-jpeg) laisse en général plus de marge qu’un JPEG pour ce genre de modifications.
- Certains outils poussés loin laissent une lueur le long des contours (halos). Le manuel de darktable le signale pour son outil « ombres et hautes lumières ».

[[specks]]

## Ce que les études ont trouvé

[Dans un projet](https://people.csail.mit.edu/vladb/photoadjust/db_imageadjust.pdf), cinq étudiants en photographie ont réglé, chacun de son côté, les tons des mêmes 5 000 photos. On leur demandait des images agréables, comme une carte postale. Leurs versions étaient souvent différentes. Pour une même photo, les résultats allaient d’une ambiance de coucher de soleil à une simple lumière de jour, et les auteurs ont écrit qu’il n’existe pas une seule bonne réponse.

Dans [une étude de 2006](https://doi.org/10.2352/j.imagingsci.technol.%282006%2950:4%28320%29), 30 personnes ont noté huit photographies d’[Ansel Adams](https://www.moma.org/collection/works/52135). Le contraste avait été modifié seulement dans les ombres, seulement dans les tons moyens ou seulement dans les hautes lumières. Les photos inchangées ont obtenu les notes les plus élevées en moyenne, 3,9 sur 5. Les modifications dans les ombres ont reçu 3,1 et celles dans les hautes lumières 2,6.

[Dans une autre étude, 20 personnes](https://www.cg.tuwien.ac.at/research/publications/2008/CADIK-2008-EHD/CADIK-2008-EHD-Preprint.pdf) ont jugé la qualité de différentes versions, calculées par ordinateur, de trois scènes réelles très contrastées. Dix d’entre elles pouvaient comparer avec la scène réelle. Les auteurs concluent que la luminosité générale, le contraste et la couleur comptaient beaucoup plus que les détails dans les endroits les plus sombres et les plus clairs. Dans leur calcul, le contraste et la couleur comptaient fortement, les détails peu, et la luminosité n’avait pas d’effet propre. Le même article décrit [un travail antérieur d’autres auteurs](https://doi.org/10.2352/cic.2005.13.1.art00002), dans lequel les détails visibles dans les ombres allaient de pair avec ce que les gens préféraient. Ce travail antérieur n’a pas été lu ici.

## À essayer

- Prenez une photo avec un ciel clair et un sol sombre. Déplacez un curseur à la fois jusqu’à ses deux extrémités, puis remettez-le en place.
- Éclaircissez beaucoup les ombres et regardez-les en taille réelle. Regardez ensuite la photo entière sur un téléphone.
- Retouchez deux fois la même photo, à un jour d’intervalle, sans regarder la première version. Comparez les deux.
