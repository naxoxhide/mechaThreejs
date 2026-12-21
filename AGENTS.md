# The Last Signal

Para cada incorporación visual, consultar `docs/art-direction.md` y comparar
las capturas de `docs/referencias/` antes de modificar el escenario. Compartir
la ficha con los perfiles de Three.js que participen.

Reutilizar `src/stage.js`, `src/pixelPass.js`, `src/palette.js` y los
generadores de vegetación y gaussianas existentes. No duplicar el acabado por
capítulo. Mantener las variaciones de encuadre y materiales en la escena que
las necesita, sin cambiar el resto de los capítulos.

Tras un cambio visual, ejecutar `npm run check:art` con el servidor de
desarrollo activo y `npm run build`. Revisar las tomas afectadas en escritorio
y móvil. Para cada nuevo capítulo, añadir tomas a `qa/art-direction.mjs`;
no reemplazar automáticamente las referencias al ejecutar las pruebas.
