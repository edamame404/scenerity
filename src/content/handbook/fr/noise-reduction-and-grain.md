## Que sont le bruit numérique et le grain ?

De petits points qui n’étaient pas dans la scène s’appellent du bruit sur une photo numérique et du grain sur une pellicule. Sur les photos numériques, ils se voient surtout quand il y avait peu de lumière, comme l’explique l’article sur la [sensibilité ISO](handbook:iso).

Il y en a deux sortes, et les logiciels ont souvent un curseur pour chacune :

- **Le bruit de luminosité** (luminance) : des points plus clairs et plus sombres. Il ressemble un peu au grain d’une pellicule.
- **Le bruit de couleur** (chrominance) : des taches vertes, violettes ou rouges, plus faciles à voir dans les parties sombres et lisses.

[[strong]]

## En quoi le grain diffère du bruit

La vue agrandie ci-dessus vient d’une photo prise avec un appareil argentique, l’Olympus OM-1n : ses points étaient donc du grain au départ. À cette taille, on ne distingue pas les amas un par un.

**Le grain** vient de cristaux d’argent de tailles différentes, répartis en amas dans la pellicule. Ce qui se passe en un point est lié aux points voisins. [Comment fonctionne la pellicule](handbook:how-film-works) en dit plus sur ces cristaux.

**Le bruit** naît séparément dans chaque pixel, et un pixel ne dit donc rien du suivant. Le programme qui transforme l’enregistrement en image modifie ce motif, et sur une photo terminée les points ont pu s’étaler eux aussi. [Des ingénieurs de DxO Labs](https://corp.dxomark.com/wp-content/uploads/2017/11/2012-Film_vs_Digital_final_copyright.pdf) écrivent qu’un bruit de pixels adouci peut ressembler au grain.

Dans le même article, de 2012, ils ont mesuré plusieurs pellicules et plusieurs appareils numériques. Les surfaces unies paraissaient beaucoup plus granuleuses sur pellicule que sur un capteur numérique, même sans réduction du bruit. DxO fabrique des logiciels de photo et teste des appareils.

## Ce qui change quand on les modifie

**Plus de lissage** (réduction du bruit) rend uniformes les ciels, les murs et les ombres. Un logiciel doit deviner quels petits points sont du bruit et lesquels appartiennent à la scène. Pour lui, les plumes, l’herbe et les cheveux ressemblent beaucoup à du bruit.

**Moins de lissage** garde à la fois les points et la texture.

**Le grain ajouté** pose volontairement des points sur l’image. Les logiciels permettent d’en choisir la force et la taille. Certains gardent aussi le grain surtout dans les tons moyens, si bien que les parties les plus sombres et les plus claires en ont moins.

[[smoothing]]

## Ce que cela coûte

- La texture lissée ne revient pas dans la copie enregistrée. La peau peut commencer à ressembler à de la cire.
- Le lissage du bruit de couleur peut faire pâlir de petites choses colorées.
- L’[accentuation](handbook:sharpening) agit en sens inverse et fait de nouveau ressortir les points.
- Le grain ajouté couvre aussi les détails fins, et un fichier avec du grain prend plus de place.

## Ce que le grain peut cacher

Un ciel lisse peut montrer des paliers au lieu d’un passage progressif d’un ton à l’autre (effet de bandes, ou banding). De petits points cassent ces paliers. Le grain peut aussi rapprocher l’aspect d’une partie lissée de celui du reste de la photo.

[[added]]

## Des outils qui ont appris à partir de photos

Certains logiciels suppriment le bruit avec un réseau entraîné sur de nombreuses images (apprentissage automatique, souvent vendu sous le nom d’IA). Ils peuvent nettoyer une photo en gardant davantage de contours. [Des chercheurs qui étudient ce sujet](https://arxiv.org/abs/2201.00429) écrivent qu’un tel réseau peut trop s’appuyer sur les images de son entraînement et ajouter des détails qui n’ont jamais existé. Seul le résumé de leur article a été lu ici.

World Press Photo, un concours de photos d’actualité et de photos documentaires, cite la réduction du bruit parmi les outils intelligents qu’il peut accepter, à condition qu’ils n’ajoutent aucune information nouvelle à la photo et n’en retirent aucune qui ait été enregistrée.

## Ce que l’on en sait

Le grain fait-il paraître une photo plus nette ? Dans [une étude avec des photos d’écorce](https://doi.org/10.2352/j.imagingsci.technol.2011.55.3.030504) en noir et blanc, la netteté perçue baissait en général quand le bruit augmentait, même si certaines personnes semblaient la trouver plus forte. Les points ajoutés aux contours ne faisaient que réduire la netteté. Les points ajoutés à la texture l’augmentaient. Seul le résumé a été lu, et il n’indique pas le nombre de personnes.

Dans [une étude de 2024](https://doi.org/10.2352/ei.2024.36.11.hvei-230), des personnes ont comparé des photos avec plus ou moins de points et ont préféré à chaque fois la quantité la plus faible. Un grain semblable à celui d’un film n’a été préféré à un simple bruit aléatoire qu’à une force moyenne. En vidéo, elles préféraient l’absence totale de grain. Là encore, seul le résumé a été lu, sans le nombre de personnes.

## À essayer

- Ouvrez à 100 % une photo prise le soir. Trouvez un endroit lisse et un autre à la texture fine, et observez les deux pendant que vous déplacez le curseur.
- Réglez la réduction du bruit de couleur sur zéro, puis au maximum, sans toucher au bruit de luminosité.
- Ajoutez du grain à une copie. Regardez-la en petit, en plein écran et à 100 %. À quelle taille le remarquez-vous ?
