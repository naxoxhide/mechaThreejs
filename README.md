# Hangar 03: The Mecha Awakens

**[Watch the animation on GitHub Pages](https://naxoxhide.github.io/mechaThreejs/)**

In an abandoned repair hangar, a young operator types commands into a blue CRT
terminal. Five thick cables run from her desk to the cockpit of a weathered
mecha kneeling on the service platform. Twice, its visor flickers and goes dark.

She edits one last line and presses Enter.

![The kneeling mecha turns its glowing turquoise visor toward the operator at her terminal.](docs/referencias/27-mirada.png)

## What to watch for

The scene plays automatically in a **24-second loop**. No controls are needed.

| Time | What happens |
| --- | --- |
| 0–6 s | Code appears on the CRT as the operator types. An amber light on the keyboard pulses with her keystrokes. |
| 6–12 s | Two startup attempts fail. On the second, the mecha's shoulder jerks and the screen dims. |
| 12–15 s | The operator switches from auxiliary to main power and tries again. |
| 15–20 s | Both turquoise visor strips light up from the edges inward. The operator looks up as the mecha straightens on one knee and turns toward her. |
| 20–24 s | They hold each other's gaze before the scene fades to black and starts over. |

## Life in the hangar

Late-afternoon sunlight filters through the broken roof. Vines hang from the
overhead crane, and a box of rusty parts sits on the cabinet beside the tracks.
The operator wears black headphones with orange foam pads and carries a compact
rifle strapped diagonally across her backpack.

Watch the grass in the lower left for a cream-colored butterfly. It takes a
different route each loop. A squirrel peeks out of the bushes near the **03**
sign once per loop, at a different moment each time.

![A butterfly flies above the foreground grass while a squirrel peeks out between the mecha and the pillar marked 03.](docs/referencias/25-fauna.png)

## Visual style

This Three.js diorama combines low-poly models with a fixed orthographic camera
and a low-resolution render for a crisp pixel-art look. Warm sunlight contrasts
with the cool glow of the CRT and the mecha's visor.

The scene respects your device's reduced-motion setting. The butterfly stays
perched, the squirrel moves more slowly, and the visor flickers less.

See the [art direction guide](docs/art-direction.md) (in Spanish) for the
Bahía 07 color palette, reference images, and rendering notes.

## Run locally

With Node.js and npm installed, run these commands from the repository root:

```sh
npm ci
npm run dev
```

Open the local URL printed in your terminal. To preview the production build:

```sh
npm run build
npm run preview
```

## Deploy to GitHub Pages

With **Settings → Pages → Source** set to **GitHub Actions**, each push to
`main` builds the scene and publishes only the contents of `dist/`. To deploy
manually, open the [deployment workflow](https://github.com/naxoxhide/mechaThreejs/actions/workflows/pages.yml),
select **Run workflow**, and choose `main`.