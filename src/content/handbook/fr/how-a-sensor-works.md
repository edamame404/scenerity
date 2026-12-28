## Comment fonctionne un capteur photo ?

Un capteur photo est une puce placée derrière l’objectif. Sa surface est une grille de minuscules détecteurs de lumière (photodiodes). Pendant la prise de vue, chaque détecteur accumule une charge électrique, et plus il y a de lumière, plus la charge est grande. La charge est transformée en tension, la tension est amplifiée, et l’appareil note le résultat sous forme de nombres. Le Fujifilm X-T3 a environ 26 millions de ces points (pixels).

Un détecteur dit seulement combien de lumière est arrivée. Il ne sait pas si cette lumière était rouge ou verte.

[[grey]]

## D’où vient la couleur ?

**Un filtre sur chaque point.** Chaque détecteur se trouve sous un minuscule filtre qui laisse passer surtout la lumière rouge, verte ou bleue. La disposition la plus courante est la matrice de Bayer. Elle répète un carré de quatre : deux filtres verts, un rouge et un bleu. Le vert en a deux parce que nos yeux sont les plus sensibles à cette partie de la lumière.

[[mosaic]]

**Les deux qui manquent.** Une photo a besoin des trois couleurs en chaque point, et une seule a été mesurée. Les deux autres sont calculées à partir des points voisins (dématriçage). Dans une photo couleur ordinaire, deux tiers des valeurs de couleur sont donc calculées.

Pour un JPEG, c’est l’appareil qui s’en charge. Un [fichier RAW](handbook:raw-and-jpeg) garde en général les mesures, et le programme qui l’ouvre complète le reste. La [pellicule couleur](handbook:how-film-works) procède autrement : ses couches sont l’une au-dessus de l’autre, et chaque endroit rencontre donc les trois couleurs.

## Qu’est-ce qui change avec un autre motif ?

**X-Trans.** Le X-T3 et beaucoup d’autres appareils Fujifilm utilisent un motif de six points sur six, avec 20 verts, 8 rouges et 8 bleus. Chaque ligne et chaque colonne contient les trois couleurs. L’idée est qu’un motif moins régulier entre moins souvent en conflit avec les motifs fins de la scène. Cette description vient d’un article de magazine. Les pages de Fujifilm à ce sujet n’ont pas pu être ouvertes.

**Sans filtres de couleur.** Quelques appareils sont faits uniquement pour le noir et blanc. Ils n’ont aucune couleur à calculer.

**Trois couches.** Les capteurs Foveon, utilisés par Sigma, ont trois couches. Selon le même article, ils captent les trois couleurs en chaque point. D’après les données de Sigma pour l’appareil sd Quattro, les deux couches inférieures ont quatre fois moins de points que celle du dessus.

## Ce que cela coûte

- Le calcul peut se tromper. Des contours fins prennent alors des points colorés ou deviennent un peu flous.
- [Les motifs fins et réguliers](handbook:patterns) peuvent produire des vagues colorées qui n’existaient pas (moiré). Beaucoup d’appareils ont devant le capteur une couche qui rend la lumière très légèrement floue pour l’éviter, au prix d’un peu de netteté.
- Le X-Trans est plus difficile à calculer. Selon le magazine, les premiers programmes étalaient les feuilles et l’herbe, et les plus récents ont résolu l’essentiel du problème.
- Deux détecteurs ne sont jamais exactement pareils, et les différences apparaissent sous forme de [bruit](handbook:noise-reduction-and-grain). Canon décrit un moyen d’enregistrer ce bruit avant la photo et de le soustraire.
- Un détecteur ne peut contenir qu’une charge limitée. Ce qui se passe au-delà est expliqué dans [Le clair et le sombre sur pellicule et sur capteur](handbook:bright-and-dark-on-film).

## Ce que les études ont trouvé

Une synthèse de plus de soixante-dix articles a comparé onze façons de calculer les couleurs manquantes. Sur une série d’images Kodak bien connue, la plupart ont donné de bons résultats. Sur une deuxième série, aux couleurs fortes qui changent rapidement, la plupart ont fait nettement moins bien. Les auteurs ont comparé les résultats aux images d’origine par le calcul et ont montré des parties agrandies. Ils ne mentionnent aucun test avec des spectateurs. Cette synthèse date de l’époque des appareils de 8 à 12 mégapixels : les programmes d’aujourd’hui n’y figurent donc pas.

## À essayer

- Photographiez une chemise au tissage fin à plusieurs distances. Agrandissez chaque photo et cherchez des vagues colorées.
- Agrandissez une photo jusqu’à voir des carrés séparés. Chacun a une couleur complète, alors que le capteur n’en a peut-être mesuré qu’une partie à cet endroit.
- Si vous avez un fichier RAW, ouvrez-le dans deux programmes et comparez des branches fines devant le ciel.
