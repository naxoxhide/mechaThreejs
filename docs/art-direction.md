# The Last Signal · Dirección de arte

**Bahía 07 / Hangar 03.** Diorama 3D de baja resolución, estética HD-2D y
retrofuturismo industrial melancólico. La maquinaria debe parecer construida
para trabajar; la vegetación y el desgaste cuentan cuánto tiempo ha pasado.
La señal menta conduce la mirada hacia un gesto humano. No hace falta repetir
la composición del hangar para que un nuevo espacio pertenezca al mismo mundo.

Origen: [ficha de Bahía 07](https://github.com/naxoxhide/mechaThreejs/blob/hangar-03/docs/art-direction.md).
Los módulos y las capturas de este proyecto son autónomos.

## Tomas de referencia

| Capítulo y tiempo narrativo | Qué debe leerse |
| --- | --- |
| 00 · 7,5–8,2 s | La voz desconocida aparece en menta. Desde «Soy Elías», el retrato, el nombre y la onda pasan a ámbar en ambas ramas. La pulsera de la mecánica sigue en menta. |
| [00 · 14,84 s · 1440 × 900](referencias/0-1440-14.84.png) | Las manos y el comunicador sobre la ropa clara, las matas de hierba bajo los ventanales, la cámara dañada y la señalética del casillero. |
| [01 · 1,66 s · 1440 × 900](referencias/1-1440-salida-taller.png) | El marco abierto del taller queda detrás de la mecánica sin cruzar su silueta. Se leen los apoyos de la pasarela vencida, la puerta 13 y el recorrido sumergido de S1. Anteriores: [cruce](referencias/1-1440-1.66.png) y [subnivel](referencias/1-1440-subnivel.png). |
| [01 · 88 s · 390 × 844](referencias/1-390-mantis.png) | La pulsera de la mecánica es menta y la de Elías, ámbar. Se leen la herida, el arma y la celda. [Encuadre anterior al guion](referencias/1-390-22.9.png). |
| 01 · 51–52,5 s | La mecánica se agacha junto al K-7 de la plataforma central. La mano recorre el borde de la perforación y deja el metal fundido a la vista. |
| 01 · 178–181 s | La liana se aparta del K-7 al atravesar el cristal y oscila al pasar la cola. El anclaje no se mueve. |
| 01 · 183,4–185 s | El haz rojo sube por el cuerpo y se estrecha sobre el pecho. El dron espera la decisión sin disparar. |
| 01 · 186,23 y 191,7 s | En `take`, un disparo pasa sobre la mecánica al recoger el arma y otro cuando se agacha tras el segundo intento. |
| [01 · 187,52 s · encuadre anterior](referencias/1-1440-celda.png) | Al apretar el gatillo, el cañón queda separado de la cabeza y apunta al K-7. La celda suelta permanece junto a Elías. |
| 01 · 231,9–235,43 s · `take` | La punta pasa de un tornillo al otro, se retira y vuelve al bolsillo antes de que la tapa gire. |
| 01 · 251,7–257,46 s · `take` | La mano tira de la palanca sin herramienta. Las placas y rejillas de las hojas se ocultan tras los laterales, sin asomar junto al piloto. La mochila cruza antes del cierre. En `run`, restar 16 s a estas dos secuencias. |
| 00 · 14,84 s / 01 · 21,8 s | Lianas de hojas pequeñas en los ventanales. Se debe distinguir el K-7 entre los tallos a contraluz. |
| 01 · 281–284,05 s · `take` | La respuesta permanece limpia. Después, estática sobre el último plano, compresión a una línea menta y negro antes del título. En `run`, restar 16 s. |

## Continuidad espacial del hangar

El cruce de la mecánica es el nivel superior, con salida hacia el exterior.
Debajo hay plantas subterráneas inundadas. En [el primer subnivel](../src/sublevel.js),
la puerta 13 y las pasarelas están completamente bajo el agua. La escalera
y las vigas cruzan la superficie; la pérdida de contraste sugiere mayor
profundidad sin iluminar las plantas inferiores. El plano general muestra
ambos niveles; el acercamiento final vuelve a las muñecas y al MANTIS.

## Agua de referencia: Ámbar y jade (opción C)

Base visual elegida para futuras escenas con agua resguardada. El
[plano general de S1](referencias/agua-ambar-jade-s1.png) y el
[estudio animado con los peces](referencias/agua-ambar-jade.webp) son
referencias de intención, no capturas de la versión publicada.

- **En sombra**, conservar el azul petróleo y perder contraste con la
  profundidad. En S1 se intuyen las barandillas y se lee el 13, pero no
  se distingue el fondo del pozo.
- **Donde entra el sol**, abrir zonas de jade translúcido. Los destellos
  ámbar se rompen sobre la superficie; las cáusticas suaves recorren el
  hormigón sumergido. El reparto 65 % ámbar / 35 % jade es una guía de
  composición, no una mezcla uniforme de color.
- **En movimiento**, anclar el reflejo al pie de cada apoyo y fragmentar
  más el de las ventanas lejanas. Las gotas deforman el reflejo en ondas
  que se apagan; los peces dejan estelas cortas. Usar el reloj ambiental
  y respetar la pausa y el movimiento reducido.
- **Al cambiar de escala**, conservar el origen de la luz, no el oleaje.
  Un charco debe dejar ver el árido y las juntas del suelo. Evitar el
  brillo propio, las olas continuas y las cáusticas de agua profunda.
  [Referencia de los charcos](referencias/charcos-ambar-jade.png): junto a
  los restos de los K-7 y a los pies de Elías, una película irregular de
  agua refleja el entorno y tiene un borde húmedo más oscuro.
- **Goteo.** Variar el intervalo y el lugar de cada caída bajo las pasarelas,
  en el vano abierto y dentro de la parte mojada de cada charco. Una gota
  genera dos ondas amortiguadas desde su punto de impacto. El reflejo se
  deforma, pero las juntas del suelo no se desplazan. Evitar la lluvia
  uniforme y las ondas blancas superpuestas a la piedra o al suelo seco.

Comprobar el plano general y el acercamiento con la cámara ortográfica y
la cuadrícula de píxel del capítulo. La primera lectura sigue siendo la
mecánica y su MANTIS, no el brillo del agua.

### Interacciones para futuras escenas

Aplicarlas solo cuando el encuadre y el contacto físico las justifiquen.
No son efectos obligatorios en todos los planos.

- Al pisar un charco, levantar una salpicadura pequeña al apoyar la suela
  y dejar huellas húmedas cada vez más tenues sobre el hormigón seco.
- Reflejar el menta o el ámbar del MANTIS cuando se acerca al agua.
  El rojo del sensor K-7 puede anunciar su llegada antes de que el dron
  entre en cuadro. Los destellos del plasma duran lo mismo que el disparo.
- Bajo un vuelo rasante, agitar solo el agua cercana. Al caer cristales,
  romper el reflejo en cada impacto y dispersar brevemente a los peces
  próximos. Dejar que el agua recupere la calma entre eventos.

## Acabado común

- [Escenario](../src/stage.js): cámara ortográfica en picado, sin antialiasing,
  escala de pantalla 1. Se admiten desplazamientos y zoom. La sala conserva
  unos 26° y el cruce unos 31° para revelar el agua bajo las pasarelas.
- [Píxel](../src/pixelPass.js): render intermedio de media precisión,
  `NearestFilter` al reducir y ampliar. Escala `min(1, max(1/3, 412/h, 253/w))`.
  A 1440 × 900 la cuadrícula mide 659 × 412. Si la altura es inferior a 412 px,
  se conserva la resolución nativa para que las manos sigan siendo legibles.
- Color: aplicar la curva del hangar una sola vez. Resplandor selectivo de azul
  y menta con ocho direcciones y radios de 1,6 y 3,2 píxeles internos. Viñeta
  ovalada centrada en `(0.5, 0.55)` en UV. Tramado Bayer 8 × 8 anclado a las
  celdas internas, centrado en cero y multiplicado por `6/255`. Evitar otra
  viñeta en CSS, cuantización adicional, grano temporal o brillo general.
  La única excepción al grano temporal es el corte CRT del capítulo 01:
  1,8 s del reloj narrativo, sin interferencia visual con movimiento reducido.
- Sol `#ffdda6` a 4,65; ambiente `#7b9c92` a 0,73; hemisferio a 0,66 y rebote
  cálido a 0,72. Sombras PCF de 2048 × 2048. Ajustar la dirección del sol
  al ventanal real y la cobertura de las sombras al tamaño de la sala, no
  la exposición global para resolver un objeto oscuro.

## Añadir una sala, objeto o personaje

1. **Silueta y escala.** Partir de la altura de la mecánica. Dejar el paso
   libre y separar los elementos de la historia del contorno de las manos.
   Usar mallas de pocos polígonos para estructura, articulaciones y contactos.
   Los dos extremos de cada cable deben tener un anclaje o una rotura visible.
2. **Material.** Elegir por función en [palette.js](../src/palette.js):
   `palette` para los tonos originales, `enamel` para pintura industrial,
   `uniform` para ropa y equipo, `meadow` y `foliage` para vegetación.
   El metal es mate. Reservar los números de marfil y el ocre para marcas y
   mecanismos. Variar la pátina y el grado de desgaste, no la paleta entera.
3. **Luz.** El MANTIS de la mecánica conserva el color del visor (`#31ffc1`).
   Elías personalizó su terminal en ámbar (`palette.amberLed`); ambos reciben
   la misma señal. El color cálido no requiere alterar el bloom compartido.
   El rebote local debe tocar la manga o la mano. Los pilotos de estado,
   peces, charcos y hojas no deben parecer fuentes de luz. Un ventanal puede
   ser claro sin proyectar un halo sobre toda la imagen.
4. **Capas.** Combinar geometría con [gaussianas 3D procedurales](../src/splats.js)
   para musgo, pátina, polvo y haces. No son fotos ni fondos planos. La
   proyección y el orden se calculan según la orientación de cámara; si esta
   gira hay que recalcularlos. Usar `refresh()` solo en lotes dinámicos.
5. **Vida ambiental.** Usar [hierba instanciada](../src/grass.js) en grupos
   irregulares de raíces oscuras y puntas oliva y doradas. La [brisa](../src/breeze.js)
   mueve las puntas y sus sombras, no los escombros. En las [lianas](../src/vines.js)
   cada ramita comparte la flexión de su nudo y el anclaje permanece fijo. Pasar `ambient` y
   `reduced` desde el reloj común. Sin segundo bucle ni azar por fotograma.
   En pausa todo se detiene; con movimiento reducido se suprime la brisa y
   el goteo, y los peces nadan más despacio.

## Verificación

Con las dependencias instaladas y Chrome disponible, iniciar Vite con
`npm run dev -- --port 4210`. En otra terminal ejecutar `npm run check:art`
o `npm run check:art -- http://localhost:5173` si cambia el puerto.

La [prueba de navegador](../qa/art-direction.mjs) comprueba ambas escenas
en cuatro tamaños, la proyección, el filtrado, las sombras y la presencia de
hierba y gaussianas. Lee píxeles de prueba de la GPU para detectar cambios
del tramado, las sombras y el brillo selectivo. No modifica la partida real.

Comparar las capturas de `node_modules/.art-check/` con las referencias de
esta ficha. Revisar además el gesto en movimiento, la pausa, el modo reducido
y el retorno al inicio. No exigir coincidencia de cada píxel entre GPUs ni
actualizar las referencias para ocultar una regresión. Al añadir un capítulo,
registrar sus tiempos, decisiones y tomas de control en `chapters` y añadir
al menos una referencia visual. Terminar con `npm run build`.
