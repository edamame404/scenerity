## Qu’est-ce que la correction de la balance des blancs ?

Les lampes, le soleil et l’ombre donnent des lumières de couleurs différentes, et l’appareil décide laquelle traiter comme blanche. Cette décision s’appelle la [balance des blancs](handbook:white-balance). À la retouche, vous pouvez la prendre de nouveau.

Pour cette correction, la plupart des logiciels proposent deux curseurs. L’un va du bleu à l’orange (température), l’autre du vert au rose (teinte).

[[sliders]]

## Ce qui change quand on la modifie

**La température.** Un nombre plus grand rend la photo plus chaude, un nombre plus petit la rend plus froide. Ce nombre est en [kelvins](handbook:kelvin-and-tint) et désigne la lumière que vous voulez compenser. Les grands nombres correspondent à une lumière bleutée : le logiciel ajoute donc de l’orange.

**La teinte.** Ce curseur sert contre une nuance verte ou rose (dominante de couleur) que la température ne peut pas supprimer. Dans NX Studio et darktable, des valeurs plus élevées ajoutent du vert. Pour les toits ci-dessus, c’était l’inverse.

**Le choix d’un point neutre.** Une pipette permet de cliquer sur quelque chose qui est gris dans la réalité. Le logiciel décale alors toute la photo jusqu’à ce que cet endroit n’ait plus de couleur.

[[press]]

## RAW et JPEG

Un [fichier RAW](handbook:raw-and-jpeg) garde ce que le capteur a enregistré, et la balance des blancs est notée à côté, comme une instruction. Selon Nikon, la modifier pendant le traitement d’un RAW laisse les données enregistrées telles quelles.

Dans un JPEG, ce choix est déjà mêlé aux couleurs. L’appareil a aussi modifié les tons et supprimé une partie des données. De petits changements sont possibles, mais l’outil de NX Studio n’accepte pas les JPEG ordinaires.

## Ce que cela coûte

- Une couleur peut atteindre sa limite, et les différences y disparaissent. Sur la photo publiée du cygne, le rouge est à sa limite sur environ 11 % des plumes mesurées. Sur une copie d’essai plus chaude, qui n’est pas montrée ici, c’était environ 78 %.
- Les curseurs agissent sur toute la photo. Avec une fenêtre et une lampe dans la même image, l’une des deux garde sa couleur, sauf si vous faites une [retouche locale](handbook:local-edits).
- Rendre neutre une chose grise supprime aussi la lumière du soir ou la lueur d’une lampe, que vous voudrez peut-être garder.

## Un seul réglage pour une série

Quand des photos ont été prises dans la même lumière, vous pouvez en régler une et copier le réglage sur les autres. Si l’appareil a choisi une nouvelle balance des blancs pour chaque image, une valeur fixe pour tous les fichiers RAW supprime ces écarts. Là où la lumière elle-même a changé, ce changement se verra.

## Ce que l’on en sait

[Une étude de 2019](https://openaccess.thecvf.com/content_CVPR_2019/html/Afifi_When_Color_Constancy_Goes_Wrong_Correcting_Improperly_White-Balanced_Images_CVPR_2019_paper.html) d’Afifi et d’autres auteurs a utilisé plus de 65 000 paires d’images, l’une avec une balance des blancs fausse, l’autre avec une balance correcte. Selon ses auteurs, les images terminées sont difficiles à corriger, parce que l’appareil modifie encore les couleurs après avoir réglé la balance des blancs, de façon inégale et différente d’un modèle à l’autre.

Dans [une expérience de 2021](https://doi.org/10.2352/issn.2169-2629.2021.29.193) avec une personne sous différentes lumières, les choix dépendaient de la couleur du fond ([lumières mélangées](handbook:mixed-light)). Dans [une étude de 2016](https://doi.org/10.2352/issn.2470-1173.2016.13.iqsp-219) avec huit sortes de lumière, le blanc que les gens aimaient changeait avec la lumière et avec le sujet.

Dans [une étude de 2009](https://doi.org/10.2352/cic.2009.17.1.art00037), les gens réglaient différemment la même photo quand une deuxième, prise sous une autre lumière, était montrée à côté. Dans environ 60 % des 84 réponses, ils laissaient alors une plus grande part de la dominante de couleur.

Seuls les résumés de ces quatre études ont été lus. Les deux qui portent sur le blanc préféré n’indiquent pas le nombre de personnes.

## À essayer

- Poussez la température jusqu’aux deux extrémités, puis revenez lentement. Regardez ailleurs pendant une minute, puis vérifiez.
- Cliquez avec la pipette sur trois choses que vous croyez grises. Comparez les trois résultats.
- Si votre appareil peut enregistrer en RAW et en JPEG à la fois, faites le même changement important sur les deux fichiers et regardez les parties les plus claires.
