## Qu’est-ce que la retouche non destructive ?

Beaucoup de logiciels de retouche photo ne touchent pas au fichier d’origine. Ils enregistrent une liste de modifications, comme « plus clair de tant, recadré ici », et montrent la photo avec cette liste appliquée (retouche non destructive). Un an plus tard, on peut encore retirer une seule modification.

D’autres logiciels écrivent les modifications dans l’image elle-même. Une copie faite avant la première modification permet alors de revenir en arrière.

[[steps]]

## Copies et versions

- **Une copie du fichier** fonctionne dans tous les logiciels et occupe une deuxième fois toute sa place.
- **Une deuxième version** dans un logiciel n’est souvent qu’une autre liste pour le même original. C’est ainsi que fonctionne darktable.
- **Revenir en arrière.** Sur Mac, Photos garde l’original et propose une commande pour y revenir (Revenir à l’original).

## Ce qui change quand on modifie l’ordre

**Dans les logiciels à liste**, c’est souvent le logiciel qui décide dans quel ordre les modifications s’appliquent. Selon un guide de Lightroom Classic, le résultat est le même quel que soit le premier curseur déplacé, avec une petite exception pour l’outil Suppression des défauts. Dans darktable, on peut déplacer les étapes, et la photo change. Son manuel le déconseille à la plupart des utilisateurs.

**Dans les logiciels qui modifient directement l’image**, chaque étape travaille sur ce que la précédente a laissé. Une étape ultérieure ne peut pas rendre leurs détails à des nuages devenus d’un blanc pur.

[[swapped]]

Un ordre possible des étapes va du plus grand au plus petit : le [recadrage](handbook:cropping), la [luminosité](handbook:tone-sliders), la [balance des blancs](handbook:white-balance-in-editing), puis les couleurs une à une, les parties de l’image une à une et la [netteté](handbook:sharpening). On peut aussi commencer par la couleur, ou recadrer tout à la fin.

## Une même retouche pour une série

Beaucoup de logiciels peuvent copier la liste d’une photo vers d’autres. Les photos prises au même endroit et à la même heure gardent ainsi un aspect proche. La même liste peut agir autrement sur une photo plus sombre ou plus claire.

[[series]]

Certaines modifications peuvent ne pas suivre. Sur Mac, Photos ne copie ni le recadrage ni le travail de l’outil de retouche, et darktable laisse de côté la balance des blancs, sauf si vous la choisissez.

## Ce que cela coûte

- La liste se trouve souvent à côté de la photo ou dans la bibliothèque du logiciel. Si elle est perdue, l’original reste, mais le travail a disparu.
- Un autre logiciel peut ne pas comprendre la liste. Pour montrer le résultat ailleurs, on [exporte une image terminée](handbook:export).

## Noter la raison

Un logiciel se souvient de ce que vous avez modifié. Il ne sait pas pourquoi. Quelques mots suffisent : « ciel plus sombre, pour que l’on voie d’abord les bateaux ». Plus tard, vous pourrez vérifier si la modification a eu cet effet.

## Ce que l’on en sait

Un manuel en ligne, sur un site du MIT, place la réduction du bruit avant l’accentuation de la netteté, parce que l’accentuation renforce le bruit qui reste.

Des [chercheurs ont comparé différents ordres](https://arxiv.org/abs/1905.02538v3) pour trois tâches qu’un ordinateur effectue sur les données de l’appareil : enlever le bruit, ajouter des pixels et calculer les couleurs. Quand ces tâches étaient faites l’une après l’autre, l’ordre changeait la qualité. Dans un réseau de neurones qui faisait tout en même temps, il comptait beaucoup moins. Seul le résumé a été lu.

On n’a trouvé aucune étude qui demande si les gens préfèrent les photos retouchées dans un ordre plutôt que dans un autre.

## À essayer

- Retouchez une photo, puis désactivez les modifications une par une. Laquelle vous manque ?
- Faites deux versions d’une même photo pour des raisons différentes, et notez d’abord chaque raison.
- Copiez les modifications d’une photo vers cinq autres du même jour. Notez celles qui ont besoin d’autre chose.
