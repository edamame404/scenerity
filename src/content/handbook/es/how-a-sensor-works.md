## Cómo funciona el sensor de una cámara

El sensor de una cámara es un chip situado detrás del objetivo. Su superficie es una cuadrícula de detectores de luz diminutos (fotodiodos). Mientras se hace la foto, cada detector acumula carga eléctrica, y más luz da más carga. La carga se convierte en un voltaje, que se amplifica, y la cámara anota el resultado como números. La Fujifilm X-T3 tiene unos 26 millones de estos puntos (píxeles).

Un detector solo dice cuánta luz llegó. No sabe si la luz era roja o verde.

[[grey]]

## De dónde sale el color

**Un filtro sobre cada punto.** Cada detector está debajo de un filtro diminuto que deja pasar sobre todo luz roja, verde o azul. La disposición más habitual es el patrón de Bayer. Repite un cuadrado de cuatro: dos filtros verdes, uno rojo y uno azul. Al verde le tocan dos porque nuestros ojos son más sensibles a esa parte de la luz.

[[mosaic]]

**Los dos que faltan.** Una foto necesita los tres colores en cada punto, y solo se midió uno. Los otros dos se calculan a partir de los puntos de alrededor (interpolación cromática o «demosaicing»). Así, en una foto en color corriente, dos tercios de los valores de color son calculados.

En un JPEG lo hace la cámara. Un [archivo RAW](handbook:raw-and-jpeg) suele guardar las mediciones, y el programa que lo abre completa el resto. La [película en color](handbook:how-film-works) sigue otro camino: sus capas están una sobre otra, así que cada punto se encuentra con los tres colores.

## Qué cambia con otro patrón

**X-Trans.** La X-T3 y muchas otras cámaras Fujifilm usan un patrón de seis por seis puntos, con 20 verdes, 8 rojos y 8 azules. En cada fila y en cada columna están los tres colores. La idea es que un patrón menos regular interfiere menos a menudo con los dibujos finos de la escena. Esta descripción procede de un artículo de revista. Las páginas de la propia Fujifilm sobre el tema no se pudieron abrir.

**Sin filtros de color.** Unas pocas cámaras están hechas solo para blanco y negro. No tienen colores que calcular.

**Tres capas.** Los sensores Foveon, que usa Sigma, tienen tres capas. Según el mismo artículo, captan los tres colores en cada punto. Los datos de Sigma para la cámara sd Quattro dan a las dos capas inferiores una cuarta parte de los puntos que tiene la superior.

## Lo que cuesta

- El cálculo puede equivocarse. Entonces los bordes finos muestran motas de color o quedan un poco menos nítidos.
- Los [dibujos finos y regulares](handbook:patterns) pueden producir ondas de color que no estaban allí (moaré). Para evitarlo, muchas cámaras llevan sobre el sensor una capa que desenfoca muy ligeramente la luz, a costa de un poco de nitidez.
- El patrón X-Trans es más difícil de calcular. Según la revista, los primeros programas emborronaban las hojas y la hierba, y los más nuevos lo han resuelto en su mayor parte.
- No hay dos detectores exactamente iguales, y las diferencias se ven como [ruido](handbook:noise-reduction-and-grain). Canon describe una forma de registrar ese ruido antes de la foto y restarlo.
- En un detector solo cabe una cantidad limitada de carga. Lo que pasa por encima de ese límite está en [lo claro y lo oscuro en la película y en el sensor](handbook:bright-and-dark-on-film).

## Qué encontraron los estudios

Una revisión de más de setenta artículos comparó once maneras de calcular los colores que faltan. Con un conjunto muy conocido de imágenes de Kodak, la mayoría dio buenos resultados. Con un segundo conjunto, de colores fuertes que cambian deprisa, la mayoría dio resultados claramente peores. Los autores compararon mediante cálculos los resultados con las imágenes originales y mostraron trozos ampliados. No informan de ninguna prueba con espectadores. La revisión es de la época de las cámaras de 8 a 12 megapíxeles, así que faltan los programas de hoy.

## Para probar

- Fotografía una camisa de tejido fino desde varias distancias. Amplía cada foto y busca ondas de color.
- Amplía una foto hasta que veas cuadrados sueltos. Cada uno tiene un color completo, aunque puede que el sensor midiera allí solo una parte.
- Si tienes un archivo RAW, ábrelo en dos programas y compara ramitas finas contra el cielo.
