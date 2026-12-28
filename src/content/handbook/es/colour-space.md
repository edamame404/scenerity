## Qué son el espacio de color y la profundidad de bits

Un archivo de foto guarda cada color como tres números: rojo, verde y azul. El espacio de color dice a qué colores reales corresponden esos números. Funciona como una caja de pinturas: una caja más grande contiene colores más intensos.

- sRGB es lo que da por supuesto la web, y lo admiten muchísimas pantallas, impresoras y programas.
- Adobe RGB llega más lejos, sobre todo en el verde. Muchas cámaras lo ofrecen junto a sRGB.
- Display P3 llega más lejos tanto en el verde como en el rojo. Es típico de las pantallas más nuevas con una gama amplia de colores.

Según una forma de medir el tamaño, Display P3 contiene alrededor de un 50 % más de colores que sRGB, y Adobe RGB alrededor de un 60 % más.

La profundidad de bits es el número de escalones que hay entre nada de un color y todo ese color. Con 8 bits hay 256 escalones para cada uno de los tres colores; con 10 bits, 1024; con 12 bits, 4096, y con 14 bits, 16 384. Un JPEG corriente tiene 8. Los archivos HEIF de la Sony A7 IV tienen 10. Los [archivos RAW](handbook:raw-and-jpeg) tienen a menudo 12 o 14.

## Qué cambia cuando los cambias

**El espacio.** Los mismos números significan colores distintos en espacios distintos. Una pequeña nota dentro del archivo (perfil de color) indica a un programa qué espacio se usó. Un navegador trata como sRGB una foto sin esa nota. Cuando una foto en Adobe RGB se lee así, sus colores se ven más débiles.

[[flower]]

**La profundidad de bits.** En un cielo liso, si hay muy pocos escalones, un cambio gradual se convierte en franjas (bandas). Las ediciones fuertes separan los escalones, así que pueden aparecer bandas en un archivo que antes se veía liso. El grano y el ruido disimulan los límites entre ellas.

[[bands]]

## Lo que cuesta

- Un espacio más amplio necesita una pantalla, una impresora y programas que lo entiendan. Canon y Nikon sugieren Adobe RGB para la impresión comercial. Para las fotos normales, Canon recomienda sRGB, y Nikon lo indica para imprimir y ver fotos en general.
- La cámara puede dejar fuera el perfil. El manual de Canon lo dice de las fotos en Adobe RGB, cuyos nombres de archivo empiezan por «_».
- Con 8 bits, un espacio más amplio reparte los mismos 256 escalones en una distancia mayor.
- Más bits dan archivos más grandes. La Sony A7 IV guarda el RAW con 14 bits, pero con 12 en el disparo continuo con RAW comprimido.
- Pasar un JPEG terminado a un espacio más amplio o a 16 bits no devuelve ningún color ni ningún escalón perdido.

En un archivo RAW, el espacio sigue sin decidir. Se elige al [exportar](handbook:export) la foto.

## Qué encontraron los estudios

[En un experimento, 9 personas](https://www.cl.cam.ac.uk/~gd355/publications/hvei19_paper.pdf) miraron patrones lisos, grises y de color, en unas gafas de realidad virtual. Cuanto más oscuro era el patrón, más bits hacían falta para que desaparecieran las bandas. Para el gris en sRGB, el gráfico del artículo muestra unos 7,7 bits con el patrón más claro y unos 9,6 con el más oscuro.

[En otro, 23 personas](https://arxiv.org/abs/2102.00079) que sabían qué aspecto tienen las bandas valoraron 86 vídeos cortos, todos en 8 bits. Las valoraciones ocuparon casi toda la escala entre «las bandas no se ven» y «no se puede mirar».

Ninguno de los dos experimentos usó fotos fijas. No se encontró ningún estudio que comparara las mismas fotos en sRGB y en Adobe RGB.

## Para probar

- Busca el espacio de color en el menú de tu cámara y mira cuál está elegido.
- Exporta dos veces una foto RAW con un verde o un rojo intenso, en sRGB y en Adobe RGB. Abre las dos en un navegador, en la galería del teléfono y en tu programa de edición.
- Haz una foto de un cielo despejado al atardecer en RAW y JPEG. Sube mucho el contraste en los dos y busca bandas.
