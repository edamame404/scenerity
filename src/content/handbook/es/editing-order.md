## Qué es la edición no destructiva

Muchos programas de fotografía no tocan el archivo original. Guardan una lista de cambios, como «más clara en esta medida, recortada por aquí», y te muestran la foto con la lista aplicada (edición no destructiva). Un año después puedes quitar uno de los cambios.

Otros programas escriben los cambios en la propia imagen. En ese caso, una copia hecha antes del primer cambio te permite volver atrás.

[[steps]]

## Copias y versiones

- **Una copia del archivo** sirve en cualquier programa y vuelve a ocupar todo su espacio.
- **Una segunda versión** dentro de un programa suele ser solo otra lista para el mismo original. Así funciona el programa darktable.
- **Volver atrás.** Fotos, en el Mac, conserva el original y tiene una orden que lo recupera (Volver al original).

## Qué cambia cuando cambias el orden

**En los programas que usan una lista**, a menudo es el programa el que decide en qué orden se aplican los cambios. Una guía de Lightroom Classic dice que el resultado es el mismo sea cual sea el control que muevas primero, con una pequeña excepción para la eliminación de manchas. En darktable puedes cambiar los pasos de sitio, y la foto cambia. Su manual se lo desaconseja a la mayoría de los usuarios.

**En los programas que cambian la imagen directamente**, cada paso trabaja con lo que ha dejado el anterior. Un paso posterior no puede devolver el detalle a unas nubes que ya son blanco puro.

[[swapped]]

Una manera de recorrer los pasos (flujo de trabajo) va de lo grande a lo pequeño: el [recorte](handbook:cropping), la [luminosidad](handbook:tone-sliders), el [balance de blancos](handbook:white-balance-in-editing), y luego los colores sueltos, las partes sueltas y la [nitidez](handbook:sharpening). También puedes empezar por el color, o recortar al final del todo.

## Una edición para toda una serie

Muchos programas pueden copiar la lista de una foto a otras. Así se mantienen parecidas las fotos de un mismo lugar y una misma hora. En una foto más oscura o más clara, la misma lista puede actuar de otra manera.

[[series]]

Puede que algunos cambios no se copien. Fotos, en el Mac, no copia el recorte ni lo hecho con la herramienta de retoque, y darktable omite el balance de blancos si no lo eliges.

## Lo que cuesta

- La lista suele estar junto a la foto o en la biblioteca del propio programa. Si se pierde, queda el original y desaparece el trabajo.
- Puede que otro programa no entienda la lista. Para mostrar el resultado en otro sitio, [exportas una imagen terminada](handbook:export).

## Apuntar por qué lo cambiaste

Un programa recuerda qué cambiaste. No sabe por qué. Bastan unas palabras: «cielo más oscuro, para que lo primero que se vea sean los barcos». Más tarde puedes comprobar si el cambio lo consiguió.

## Qué se sabe de ello

Un libro de texto en línea, en un sitio del MIT, pone la eliminación del ruido antes del aumento de nitidez, porque este último refuerza el ruido que quede.

[Unos investigadores compararon distintos órdenes](https://arxiv.org/abs/1905.02538v3) para tres tareas que un ordenador hace con los datos de la cámara: quitar el ruido, añadir píxeles y calcular los colores. Cuando las tareas se hacían una tras otra, el orden cambiaba la calidad. En una red que lo hacía todo a la vez, importaba mucho menos. Solo se leyó el resumen.

No se ha encontrado ningún estudio que preguntara si la gente prefiere las fotos editadas en un orden a las editadas en otro.

## Para probar

- Edita una foto y luego desactiva los cambios uno a uno. ¿Cuál echas de menos?
- Haz dos versiones de una foto con intenciones distintas, y antes de empezar escribe la de cada una.
- Copia los cambios de una foto a otras cinco del mismo día. Apunta cuáles necesitan otra cosa.
