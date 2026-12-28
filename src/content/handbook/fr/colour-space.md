## Qu’est-ce qu’un espace colorimétrique ?

Un fichier photo enregistre chaque couleur sous la forme de trois nombres : rouge, vert et bleu. L’espace colorimétrique dit à quelles couleurs réelles ces nombres correspondent. C’est un peu comme une boîte de peinture : une boîte plus grande contient des couleurs plus vives.

- Le sRVB (sRGB en anglais) est l’espace que le web suppose par défaut. Les écrans, les imprimantes et les logiciels le prennent largement en charge.
- L’Adobe RVB (Adobe RGB) va plus loin, surtout dans le vert. Beaucoup d’appareils le proposent à côté du sRVB.
- Le Display P3 va plus loin à la fois dans le vert et dans le rouge. Il est typique des écrans récents qui affichent une gamme étendue de couleurs.

Selon une façon de mesurer leur taille, le Display P3 contient environ 50 % de couleurs de plus que le sRVB, et l’Adobe RVB environ 60 % de plus.

La profondeur de couleur est le nombre de niveaux entre l’absence d’une couleur et son maximum. Avec 8 bits, il y a 256 niveaux pour chacune des trois couleurs, avec 10 bits 1 024, avec 12 bits 4 096 et avec 14 bits 16 384. Un JPEG ordinaire est en 8 bits. Les fichiers HEIF du Sony A7 IV sont en 10 bits. Les [fichiers RAW](handbook:raw-and-jpeg) sont souvent en 12 ou 14 bits.

## Ce qui change quand on les modifie

**L’espace.** Les mêmes nombres désignent des couleurs différentes selon l’espace. Une petite indication dans le fichier (profil de couleur) signale au logiciel quel espace a été utilisé. Un navigateur traite une photo sans cette indication comme du sRVB. Quand une photo en Adobe RVB est lue de cette façon, ses couleurs paraissent plus faibles.

[[flower]]

**La profondeur de couleur.** Dans un ciel lisse, trop peu de niveaux transforment un changement progressif en bandes (effet de bandes, ou banding). De fortes retouches écartent les niveaux, si bien que des bandes peuvent apparaître dans un fichier qui semblait lisse avant. Le grain et le bruit cachent les limites entre elles.

[[bands]]

## Ce que cela coûte

- Un espace plus large demande un écran, une imprimante et des logiciels qui le comprennent. Canon et Nikon proposent l’Adobe RVB pour l’impression commerciale. Pour les prises de vue normales, Canon recommande le sRVB, et Nikon le cite pour l’impression et l’affichage courants.
- L’appareil peut ne pas inscrire le profil. Le manuel de Canon le dit à propos des photos en Adobe RVB, dont le nom de fichier commence par « _ ».
- En 8 bits, un espace plus large étale les mêmes 256 niveaux sur une plus grande distance.
- Plus de bits donnent des fichiers plus gros. Le Sony A7 IV enregistre le RAW en 14 bits, mais en 12 bits en rafale avec du RAW compressé.
- Convertir un JPEG terminé vers un espace plus large ou en 16 bits ne rend ni les couleurs ni les niveaux perdus.

Dans un fichier RAW, l’espace n’est pas encore fixé. On le choisit au moment d’[exporter](handbook:export) la photo.

## Ce que les études ont trouvé

[Dans une expérience, 9 personnes](https://www.cl.cam.ac.uk/~gd355/publications/hvei19_paper.pdf) ont regardé des dégradés gris et colorés dans un casque de réalité virtuelle. Plus le dégradé était sombre, plus il fallait de bits pour que les bandes disparaissent. Pour le gris en sRVB, le graphique de l’article indique environ 7,7 bits pour le dégradé le plus clair et environ 9,6 pour le plus sombre.

[Dans une autre, 23 personnes](https://arxiv.org/abs/2102.00079) qui savaient reconnaître l’effet de bandes ont noté 86 courts extraits vidéo, tous en 8 bits. Les notes couvraient presque toute l’échelle, d’invisible à impossible à regarder.

Aucune des deux expériences n’a utilisé de photos fixes. On n’a trouvé aucune étude qui compare les mêmes photos en sRVB et en Adobe RVB.

## À essayer

- Cherchez l’espace colorimétrique dans le menu de votre appareil et regardez lequel est réglé.
- Exportez deux fois la même photo RAW d’un vert ou d’un rouge vif, en sRVB et en Adobe RVB. Ouvrez les deux dans un navigateur, dans la galerie du téléphone et dans votre logiciel de retouche.
- Photographiez un ciel dégagé le soir en RAW et en JPEG. Augmentez beaucoup le contraste dans les deux et cherchez des bandes.
