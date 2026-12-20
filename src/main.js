import * as THREE from "three";
import { createStage } from "./scene.js";
import { createHangar } from "./hangar.js";
import { createMecha } from "./mecha.js";
import { createOperator } from "./operator.js";
import { createTerminal } from "./terminal.js";
import { createSequence } from "./sequence.js";

const canvas = document.querySelector("#scene");
const stage = createStage(canvas);

function resize() {
  stage.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
}
window.addEventListener("resize", resize);
resize();
const hangarTick = createHangar(stage.scene, stage.camera);
const terminal = createTerminal(stage.scene);
const mecha = createMecha(stage.scene, terminal.api.cableEnds);
const operator = createOperator(stage.scene, terminal.api.keyboard, mecha.api.visorCenter);
const sequence = createSequence({ mecha, operator, terminal });

const timer = new THREE.Timer();
timer.connect(document);
const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

stage.renderer.setAnimationLoop(() => {
  timer.update();
  const t = timer.getElapsed();
  hangarTick(t, reducedQuery.matches);
  sequence(t, reducedQuery.matches);
  stage.render(sequence.getFade());
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    window.removeEventListener("resize", resize);
    timer.dispose();
    stage.dispose();
  });
}
