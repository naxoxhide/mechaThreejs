# The Last Signal

[Jugar desde el prólogo](https://naxoxhide.github.io/mechaThreejs/) · [Capítulo 01 — La pasarela](https://naxoxhide.github.io/mechaThreejs/?scene=1)

Un diorama narrativo de Bahía 07. Una mecánica recobra el conocimiento
entre los escombros. La voz de su MANTIS asegura que solo han pasado dos
días desde la explosión.

![The Last Signal — Una historia interactiva](public/the-last-signal.jpg)

La versión anterior del sitio, [Hangar 03](https://github.com/naxoxhide/mechaThreejs/tree/hangar-03),
se conserva en la rama `hangar-03`. Solo `main` publica en GitHub Pages.

```sh
npm ci
npm run dev
```

Para probar la versión de producción: `npm run build` y `npm run preview`.
Se necesita un navegador con WebGL 2. Las fuentes y la escena se sirven
localmente. El audio ambiental es sintético y empieza silenciado; los
diálogos son escritos.

## Cómo recorrerlo

- La escena avanza sola. Elige una respuesta con ratón, toque, teclado
  (`1`, `2` o `3`) o tabulador y Enter. No hay que buscar objetos ni mover a la
  mecánica.
- Cambia entre **ES** y **EN** sin reiniciar la conversación. La pausa
  detiene también los gestos y los sonidos.
- El prólogo dura unos 55 segundos (58 si pregunta por la cámara), más el tiempo que tardes en responder. Al
  llegar a la puerta puedes volver a empezar y probar otros diálogos.

## Estándar visual de los terrarios

Todos los capítulos siguen el enfoque híbrido de Bahía 07: mallas para las
siluetas, piezas móviles y contactos físicos; gaussianas 3D procedurales para
la atmósfera y el desgaste; acabado HD-2D común en `src/stage.js`. No son
capturas fotográficas ni una reconstrucción entrenada.

### Dirección de arte compartida: Hangar 03

Antes de añadir una sala, personaje u objeto, consultar la
[ficha del proyecto y sus referencias visuales](docs/art-direction.md).
Los capítulos comparten `src/pixelPass.js`, `src/palette.js`, `src/grass.js`
y `src/breeze.js`. Con Chrome instalado y el servidor de desarrollo activo,
`npm run check:art -- http://localhost:4210` comprueba el render y genera
capturas para comparar. Usar el puerto que indique Vite.

### Render y comprobación

- Recibe `scene` y `camera` del escenario. Crea un lote con `createSplats(camera)`
  de `src/splats.js` y compártelo entre los generadores del entorno. Cada
  `add(x,y,z,sx,sy,sz,yaw,tilt,color,opacity)` define un elipsoide en coordenadas
  del mundo, con radios de una desviación estándar y ángulos en radianes.
- Incorpora el lote estático una vez con `scene.add(splats.build(nombre))`.
  El prólogo agrupa musgo, enredaderas, haces de ventana, hollín y pátina.
  La cámara ortográfica admite desplazamiento, zoom y cambios de tamaño
  sin recalcular el lote. Si cambia su orientación, reconstruye el lote.
- Para efectos móviles, usa otro lote con `build(nombre,{dynamic:true})`.
  Conserva los objetos devueltos por `add`, anima sus valores desde el tiempo
  narrativo y llama a `refresh()` tras los cambios. Oculta el lote inactivo.
  `src/door-dust.js` combina nubes gaussianas con motas individuales y
  atenúa el efecto con movimiento reducido.
- Comprueba en escritorio y móvil que la luz respete los contornos de la
  protagonista, que se lean las manos y el MANTIS y que al repetir no queden
  restos de los efectos. Los lotes pertenecen a la escena y se liberan con ella.

## Continuidad

`src/story.js` define una línea temporal compartida por ambos idiomas.
La mecánica se quita las zapatillas (24,36 a 24,48) y las deja junto al casillero.
Este gesto dura 4,8 segundos reales; el cinturón (24,48 a 25,08) y las botas
(25,48 a 26,48) duran 3,6 y 3 segundos, sin desplazar las demás claves de animación. Las
tres respuestas tienen identificadores estables, independientes del texto:

| Tiempo de escena | Opciones | Consecuencia |
| --- | --- | --- |
| 7,5 s | `recognize` / `locate` | Recuerdo del multímetro o procedencia de la señal. |
| 15 s | `believe` / `question` | La mecánica sigue hacia el casillero o se vuelve a mirar la cámara y susurra. |
| 31,5 s | `listen` / `knock` | La mecánica pide compañía o una prueba física. |

Son ocho conversaciones y cuatro variantes de la despedida, no finales
definitivos de la historia. Al completar el prólogo, `signal.prologue`
conserva `{ "answers": [...] }` en el almacenamiento local del navegador.
Un nuevo recorrido solo reemplaza esas decisiones si se termina. El idioma
se guarda por separado en `signal.lang`. Sin almacenamiento también se puede
jugar, pero no se conserva el resultado tras cerrar la página.

## 01 / La pasarela

Al terminar el prólogo, «Cruzar la pasarela» abre `?scene=1`. Se puede abrir
también directamente. Los tres recuerdos del prólogo afectan al diálogo
cuando hay una partida anterior. Las cinco decisiones de `src/crossing-story.js`
esperan sin límite de tiempo. Duración sin esperas: 4:28 o 4:44.

| Decisión | Identificadores |
| --- | --- |
| Dron exterior | `pilot` / `security` |
| Reconocer el cuerpo | `truth` / `hand` |
| Responder a ECHO | `kind` / `distrust` / `uncertain` |
| Escapar por la 14 | `take` / `run` |
| Última pregunta | `quick` / `unsure` / `why` |

Solo al terminar el fundido, `signal.crossing` guarda las cinco respuestas
en `answers` y `weapon` como `{ "id": "plasma", "charge": 0 }` si recogió
el arma o `null` si huyó. La celda suelta no se recoge. Repetir no modifica
`signal.prologue` ni borra el último resultado completo. Con Vite activo
en el puerto 4210, `npm run check:crossing` valida las ramas del guion y
recorre las dos salidas en Chrome.

`src/crossing.js` dirige el encuadre y la marcha con la mecánica equipada;
`src/factory.js` construye los cuatro puentes, el cruce y las puertas. El agua,
la vegetación y las gaussianas están en `src/reclaimed.js`. Los drones y el
MANTIS sobre los restos se modelan en `src/drones.js` y `src/remains.js`.
`src/patrol.js` anima el K-7 y el cristal. `src/escape.js` coordina las
manos, la pistola, el destornillador y la palanca durante la huida.
`src/encounter.js` sincroniza disparos, esquivas y sonido. Los disparos con
`pickup` se cuentan desde la elección del arma, los demás desde el reloj
común de la escena. En `take` la carrera empieza durante la conversación
sobre las celdas, antes de que ambas rutas vuelvan al mismo reloj.
