## Qué es corregir el balance de blancos

Las lámparas, el sol y la sombra dan luz de distintos colores, y la cámara decide cuál debe tratar como blanca. Esa decisión se llama [balance de blancos](handbook:white-balance). Al editar puedes volver a tomarla y corregir los colores.

La mayoría de los programas ofrecen dos controles deslizantes. Uno va del azul al naranja (temperatura), y el otro, del verde al rosa (matiz).

[[sliders]]

## Qué cambia cuando lo cambias

**Temperatura.** Un número más alto hace la foto más cálida, y uno más bajo, más fría. El número está en [kelvin](handbook:kelvin-and-tint) e indica la luz que quieres compensar. Los números altos corresponden a una luz azulada, así que el programa añade naranja.

**Matiz.** Este control sirve para un tinte verde o rosa (dominante de color) que la temperatura no puede quitar. En NX Studio y darktable, los valores más altos añaden verde. En los tejados de arriba fue al revés.

**Elegir un punto neutro.** Un cuentagotas te permite pulsar sobre algo que es gris en la realidad. El programa desplaza entonces toda la foto hasta que ese punto queda sin color.

[[press]]

## RAW y JPEG

Un [archivo RAW](handbook:raw-and-jpeg) conserva lo que registró el sensor, y el balance de blancos se guarda al lado como una instrucción. Nikon dice que cambiarlo al procesar el RAW deja los datos registrados como estaban.

En un JPEG, la elección ya está mezclada con los colores. Además, la cámara ha curvado los tonos y ha descartado una parte de los datos. Se pueden hacer cambios pequeños, pero la herramienta de NX Studio no admite archivos JPEG corrientes.

## Lo que cuesta

- Un color puede llegar a su límite, y entonces desaparecen las diferencias dentro de él. En la foto publicada del cisne, el rojo está en su límite en cerca del 11 % de las plumas medidas. En una copia de prueba más cálida, que no se muestra aquí, era cerca del 78 %.
- Los controles actúan sobre toda la foto. Con una ventana y una lámpara en el mismo encuadre, una de las dos conserva su color, salvo que hagas una [edición por zonas](handbook:local-edits).
- Al volver neutra una cosa gris también se quita la luz del atardecer o el resplandor de una lámpara que quizá quieras conservar.

## Un ajuste para una serie

Cuando las fotos se hicieron con la misma luz, puedes equilibrar una y copiar el ajuste a las demás. Si la cámara eligió de nuevo el balance de blancos en cada foto, un mismo valor fijo para todos los archivos RAW elimina esos saltos. Donde cambió la propia luz, ese cambio se verá.

## Qué se sabe de ello

En [un estudio de 2019](https://openaccess.thecvf.com/content_CVPR_2019/html/Afifi_When_Color_Constancy_Goes_Wrong_Correcting_Improperly_White-Balanced_Images_CVPR_2019_paper.html), Afifi y otros autores usaron más de 65 000 parejas de imágenes con el balance de blancos mal y bien ajustado. Las imágenes terminadas son difíciles de corregir, dicen los autores, porque la cámara vuelve a cambiar los colores después de ajustar el balance de blancos, de forma desigual y distinta en cada modelo.

En [un experimento de 2021](https://doi.org/10.2352/issn.2169-2629.2021.29.193) con una persona bajo distintas luces, lo que elegía la gente dependía del color del fondo ([luz mixta](handbook:mixed-light)). En [un estudio de 2016](https://doi.org/10.2352/issn.2470-1173.2016.13.iqsp-219) con ocho tipos de luz, el blanco que gustaba cambiaba con la luz y con el motivo.

[En un estudio de 2009](https://doi.org/10.2352/cic.2009.17.1.art00037), la gente equilibró la misma foto de otra manera cuando se mostraba al lado una segunda, hecha con otra luz. En cerca del 60 % de las 84 respuestas dejaron entonces más dominante de color.

De estos cuatro estudios solo se leyeron los resúmenes. Los dos sobre el blanco preferido no indican el número de personas.

## Para probar

- Lleva la temperatura a los dos extremos y vuelve despacio. Aparta la vista un minuto y luego compruébalo.
- Pulsa con el cuentagotas sobre tres cosas que creas que son grises. Compara los tres resultados.
- Si tu cámara puede guardar RAW y JPEG a la vez, haz el mismo cambio fuerte en los dos archivos y mira las partes más claras.
