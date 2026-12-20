# mechaThreejs

**[Ver la escena en GitHub Pages](https://naxoxhide.github.io/mechaThreejs/)**

**Despertar del mecha — Hangar 03** es un diorama animado en Three.js. Una
operadora intenta reactivar un robot desde un terminal CRT. Tras dos intentos
fallidos, el mecha se incorpora sobre una rodilla y la mira. La escena se
reproduce automáticamente en un ciclo de 24 segundos.

![El mecha despierta en el Hangar 03](docs/referencias/08-hangar-03.png)

## Ejecutar en local

Con Node.js y npm instalados, desde la raíz del repositorio:

```sh
npm ci
npm run dev
```

Abre la URL que aparece en la terminal. Para comprobar la versión de producción:

```sh
npm run build
npm run preview
```

La [guía de dirección artística](docs/art-direction.md) reúne la paleta, las
referencias visuales y las decisiones técnicas del estilo Bahía 07.

## Publicación

Con **Settings → Pages → Source** en **GitHub Actions**, cada `push` a
`main` compila la escena y publica solo `dist/`. También puedes ejecutar
[Publicar Hangar 03](https://github.com/naxoxhide/mechaThreejs/actions/workflows/pages.yml)
manualmente con **Run workflow** sobre `main`.