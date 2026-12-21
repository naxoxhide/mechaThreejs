# The Last Signal

[English](#english) · [Español](#español)

## English

[Play from the prologue](https://naxoxhide.github.io/mechaThreejs/) · [Chapter 01 — The Walkway](https://naxoxhide.github.io/mechaThreejs/?scene=1)

A mechanic wakes up in the rubble of an abandoned factory. A familiar voice
on her MANTIS insists the explosion happened just two days ago.

**How do you know if someone is listening to you or just answering?**

![The mechanic checks her MANTIS in a sunlit workshop overgrown with vines.](public/the-last-signal-en.jpg)

### In motion

These clips show the current playable build, not concept renders. The story
and sound are best experienced [in the game](https://naxoxhide.github.io/mechaThreejs/).

**Amber and jade water** — window light, submerged walkways and fish in Chapter 01.

![The mechanic crosses a flooded factory as light and reflections move across the water.](docs/demos/agua-s1.webp)

**Puddles and drips** — reflected scenery breaks into ripples on the concrete.

![Water drops disturb puddles beside the damaged drones and Elías.](docs/demos/charcos.webp)

<details>
<summary>More Chapter 01 moments (visual spoilers)</summary>

**K-7 at the window** — the vine parts as the drone enters.

![A vine moves aside when the K-7 drone passes through the window.](docs/demos/liana-k7.webp)

**Lost transmission** — the chapter closes with CRT interference.

![Static compresses the final image to a line before the transmission ends.](docs/demos/corte-crt.webp)

</details>

### How to play

- The scene unfolds on its own. You choose what the mechanic says. Click or
  tap a reply, press `1`, `2` or `3`, or use Tab and Enter. There are no
  objects to find or movement controls to learn.
- Switch between **EN** and **ES** without restarting the conversation.
  Pausing also stops the animation and sound.
- The prologue takes about 55 seconds, or 58 if the mechanic asks about the
  camera. Chapter 01 takes 4:28 or 4:44, depending on your route. Take as
  long as you like to answer. At the door, continue or replay the prologue.

### Run locally

Use a browser with WebGL 2. The project serves its own fonts and scene assets.
Dialogue is written. Sound is on by default. If the browser blocks autoplay,
the first click, tap or keypress starts the audio.

```sh
npm ci
npm run dev
```

To preview the production build, run `npm run build` followed by `npm run preview`.
Only `main` deploys to GitHub Pages. The previous site, [Hangar 03](https://github.com/naxoxhide/mechaThreejs/tree/hangar-03),
is preserved on the `hangar-03` branch.

<details>
<summary>Story choices and saved progress (spoilers)</summary>

#### Prologue — The Awakening

Both languages follow the same timeline in `src/story.js`. The mechanic
takes off her sneakers and leaves them by the locker. This takes 4.8 seconds
of real time (24.36–24.48 on the scene clock). The belt (24.48–25.08) and
boots (25.48–26.48) take 3.6 and 3 seconds respectively, without shifting
later animation cues. The three choices use language-independent IDs:

| Scene time | Choices | What changes |
| --- | --- | --- |
| 7.5 s | `recognize` / `locate` | A memory of the multimeter or a question about the source of the signal. |
| 15 s | `believe` / `question` | She heads for the locker or turns toward the camera and whispers. |
| 31.5 s | `listen` / `knock` | She asks for company or physical proof. |

These choices lead to eight conversations and four versions of the farewell,
not four endings to the story. Completing the prologue saves `{ "answers": [...] }`
under `signal.prologue` in the browser. A replay replaces that record only
when you finish. Language is stored separately under `signal.lang`. You can
play without local storage, but progress won't survive closing the page.

#### Chapter 01 — The Walkway

Choose **Cross the walkway** after the prologue or open `?scene=1` directly.
If you have a completed prologue, all three choices can change the dialogue.
The five decisions in `src/crossing-story.js` have no time limit.

| Decision | IDs |
| --- | --- |
| Drone outside | `pilot` / `security` |
| Identifying the body | `truth` / `hand` |
| Answering ECHO | `kind` / `distrust` / `uncertain` |
| Escaping through gate 14 | `take` / `run` |
| Final question | `quick` / `unsure` / `why` |

When the screen fades to black, `signal.crossing` saves all five choices in
`answers` and sets `weapon` to `{ "id": "plasma", "charge": 0 }` if she picked
up the gun, or `null` if she ran. She leaves the loose cell behind. Replaying
the chapter preserves `signal.prologue` and the last completed result.

</details>

<details>
<summary>Art direction, animation and testing</summary>

#### Building a diorama

The chapters share the visual style of Bahía 07 and Hangar 03. Meshes define
silhouettes, moving parts and points of contact. Procedural 3D Gaussians
create atmosphere and surface wear. The HD-2D finish in `src/stage.js` uses
neither photographs nor a trained reconstruction.

Before adding a room, character or prop, see the [art direction guide and reference images](docs/art-direction.md)
(in Spanish). Both chapters share `src/pixelPass.js`, `src/palette.js`,
`src/grass.js`, `src/vines.js` and `src/breeze.js`.

- Use the stage's `scene` and `camera`. Create a batch with `createSplats(camera)`
  from `src/splats.js` and share it across environment generators. Each
  `add(x,y,z,sx,sy,sz,yaw,tilt,color,opacity)` defines a world-space ellipsoid
  with radii of one standard deviation and angles in radians.
- Add the static batch once with `scene.add(splats.build(name))`. The prologue
  groups moss, vines, window light, soot and patina. Panning, zooming or
  resizing the orthographic view requires no rebuild. Changing its orientation does.
- Use a separate `build(name,{dynamic:true})` batch for moving effects.
  Keep the objects returned by `add`, animate them on the story clock and call
  `refresh()` after changes. Hide inactive batches. `src/door-dust.js` combines
  Gaussian clouds with individual particles and respects reduced motion.
- Check desktop and mobile framing. The lighting should preserve the mechanic's
  silhouette, her hands and the MANTIS. Effects should clear on replay. The
  scene owns its batches and releases them on disposal.

#### Chapter 01 scene and timing

`src/crossing.js` controls framing and the mechanic's walk. `src/factory.js`
builds the four bridges, the junction and the gates. `src/reclaimed.js` handles
vegetation and Gaussians. `src/water.js` renders the flooded deck and puddles;
`src/drips.js` varies the impact positions and timing. `src/drones.js` and `src/remains.js` model
the drones and the MANTIS on the body. `src/patrol.js` animates the K-7 and
the glass. `src/escape.js` coordinates the hands, pistol, screwdriver and lever.

`src/encounter.js` synchronizes shots, dodges and sound. Shots marked `pickup`
are timed from the weapon choice; others use the shared scene clock. On the
`take` route, she starts running during the conversation about the cells,
before the two routes rejoin the same timeline.

With Chrome installed and the development server running, run these checks
in a second terminal. Replace the URL with the one Vite prints if it differs.

```sh
npm run check:art -- http://localhost:4210
npm run check:crossing -- http://localhost:4210
```

The first check validates rendering and captures screenshots. The second
checks the story branches and plays through both escape routes in Chrome.

</details>

---

## Español

[English ↑](#english)

[Jugar desde el prólogo](https://naxoxhide.github.io/mechaThreejs/) · [Capítulo 01 — La pasarela](https://naxoxhide.github.io/mechaThreejs/?scene=1)

Una mecánica despierta entre los escombros de una fábrica abandonada.
Una voz familiar en su MANTIS asegura que solo han pasado dos días desde
la explosión.

**¿Cómo sabes si alguien te escucha o solo te responde?**

### En movimiento

Estos clips muestran la versión jugable actual, no pruebas de concepto. El
diálogo y el sonido se disfrutan mejor [en el juego](https://naxoxhide.github.io/mechaThreejs/).

**Agua ámbar y jade** — luz del ventanal, pasarelas sumergidas y peces en el capítulo 01.

![La mecánica cruza la fábrica inundada mientras la luz y los reflejos se mueven sobre el agua.](docs/demos/agua-s1.webp)

**Charcos y goteo** — los reflejos se deforman cuando caen gotas sobre el hormigón.

![Las gotas alteran los charcos junto a los drones dañados y Elías.](docs/demos/charcos.webp)

<details>
<summary>Más momentos del capítulo 01 (spoilers visuales)</summary>

**K-7 en el ventanal** — la liana se aparta cuando entra el dron.

![Una liana se aparta al pasar el dron K-7 por la ventana.](docs/demos/liana-k7.webp)

**Pérdida de transmisión** — el capítulo termina con interferencia CRT.

![La estática comprime la imagen final en una línea antes de terminar la transmisión.](docs/demos/corte-crt.webp)

</details>

### Cómo jugar

- La escena avanza sola. Tú eliges qué dice la mecánica. Haz clic o toca una
  respuesta, pulsa `1`, `2` o `3`, o usa Tab y Enter. No hay que buscar
  objetos ni controlar los movimientos de la mecánica.
- Cambia entre **ES** y **EN** sin reiniciar la conversación. La pausa
  detiene también la animación y el sonido.
- El prólogo dura unos 55 segundos, o 58 si la mecánica pregunta por la
  cámara. El capítulo 01 dura 4:28 o 4:44 según la ruta. Tómate el tiempo
  que quieras para responder. Al llegar a la puerta puedes continuar o
  repetir el prólogo.

### Ejecución local

Se necesita un navegador con WebGL 2. Las fuentes y los recursos de la escena
se sirven localmente. Los diálogos son escritos y el sonido está activado
por defecto. Si el navegador bloquea la reproducción automática, el audio
comienza con el primer clic, toque o pulsación de una tecla.

```sh
npm ci
npm run dev
```

Para probar la versión de producción, ejecuta `npm run build` y luego `npm run preview`.
La versión anterior del sitio, [Hangar 03](https://github.com/naxoxhide/mechaThreejs/tree/hangar-03),
se conserva en la rama `hangar-03`. Solo `main` publica en GitHub Pages.

<details>
<summary>Decisiones y progreso guardado (contiene spoilers)</summary>

#### Prólogo — El despertar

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

#### Capítulo 01 — La pasarela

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
`signal.prologue` ni borra el último resultado completo.

</details>

<details>
<summary>Dirección de arte, animación y pruebas</summary>

#### Construcción de los dioramas

Todos los capítulos comparten el estilo de Bahía 07 y Hangar 03: mallas para las
siluetas, piezas móviles y contactos físicos; gaussianas 3D procedurales para
la atmósfera y el desgaste; acabado HD-2D común en `src/stage.js`. No son
capturas fotográficas ni una reconstrucción entrenada.

Antes de añadir una sala, personaje u objeto, consulta la
[ficha del proyecto y sus referencias visuales](docs/art-direction.md).
Los capítulos comparten `src/pixelPass.js`, `src/palette.js`, `src/grass.js`,
`src/vines.js` y `src/breeze.js`.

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

#### Escena y tiempos del capítulo 01

`src/crossing.js` dirige el encuadre y la marcha con la mecánica equipada;
`src/factory.js` construye los cuatro puentes, el cruce y las puertas.
La vegetación y las gaussianas están en `src/reclaimed.js`. `src/water.js`
dibuja el subnivel inundado y los charcos; `src/drips.js` varía los puntos
de caída y los intervalos del goteo. Los drones y el
MANTIS sobre los restos se modelan en `src/drones.js` y `src/remains.js`.
`src/patrol.js` anima el K-7 y el cristal. `src/escape.js` coordina las
manos, la pistola, el destornillador y la palanca durante la huida.
`src/encounter.js` sincroniza disparos, esquivas y sonido. Los disparos con
`pickup` se cuentan desde la elección del arma, los demás desde el reloj
común de la escena. En `take` la carrera empieza durante la conversación
sobre las celdas, antes de que ambas rutas vuelvan al mismo reloj.

Con Chrome instalado y el servidor de desarrollo activo, ejecuta estas pruebas
en otra terminal. Si Vite indica otra dirección, úsala en ambos comandos.

```sh
npm run check:art -- http://localhost:4210
npm run check:crossing -- http://localhost:4210
```

La primera prueba comprueba el render y genera capturas para comparar.
La segunda valida las ramas del guion y recorre las dos salidas en Chrome.

</details>
