import * as THREE from "three";
import { createPixelPass } from "./pixelPass.js";

// Ground-plane local axes: right R = (.790, 0, -.612), toward-camera F = (.612, 0, .790).
export const GROUND_R = new THREE.Vector3(0.79, 0, -0.612);
export const GROUND_F = new THREE.Vector3(0.612, 0, 0.79);
export const CAMERA_TARGET = new THREE.Vector3(0, 3.6, 0);
export const CAMERA_DIR = new THREE.Vector3(0.55, 0.43, 0.71).normalize();
export const VIEW_HEIGHT = 10.4;
export const VIEW_MIN_WIDTH = 8.25;
export const SERVICE_DECK_Y = .13;

// Anchors on the ground plane (r along GROUND_R, f along GROUND_F, y up).
export const ANCHORS = {
  mecha: { r: -2.65, f: -2.68 },
  operator: { r: 1.28, f: 3.47 },
  terminal: { r: -.05, f: 2.04 },
};

export function groundPoint(r, f, y = 0, target = new THREE.Vector3()) {
  return target
    .set(0, y, 0)
    .addScaledVector(GROUND_R, r)
    .addScaledVector(GROUND_F, f);
}

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false, // deliberate: pixelated finish, no MSAA
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(1); // internal resolution is handled by the pixel pass
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1413); // deep petrol shadow base

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
  camera.position.copy(CAMERA_TARGET).addScaledVector(CAMERA_DIR, 40);
  camera.lookAt(CAMERA_TARGET);

  // --- Lighting (the hangar module adds none) -----------------------------
  // Late-afternoon key light, warm, coming diagonally across the grass.
  const sun = new THREE.DirectionalLight(0xffdda6, 4.65);
  sun.position.copy(CAMERA_TARGET).add(new THREE.Vector3(9, 14, 7));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const shadowExtent = 14;
  sun.shadow.camera.left = -shadowExtent;
  sun.shadow.camera.right = shadowExtent;
  sun.shadow.camera.top = shadowExtent;
  sun.shadow.camera.bottom = -shadowExtent;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0015;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.copy(CAMERA_TARGET);

  // Cool ambient bounce, petrol-teal shadows.
  const ambient = new THREE.AmbientLight(0x7b9c92, 0.73);
  scene.add(ambient);
  const fill = new THREE.HemisphereLight(0x8a999f, 0x29251d, 0.66);
  scene.add(fill);
  const bounce = new THREE.DirectionalLight(0xffe5bd, .72);
  bounce.position.set(5, 2.2, -4);
  scene.add(bounce);

  const pixelPass = createPixelPass(renderer, scene, camera);

  function setSize(width, height) {
    const aspect = width / height;
    const visibleHeight = Math.max(VIEW_HEIGHT, VIEW_MIN_WIDTH / aspect);
    const visibleWidth = visibleHeight * aspect;
    const framing = -1.1 * THREE.MathUtils.smoothstep(1.08 - aspect, 0, .4);
    camera.left = framing - visibleWidth / 2;
    camera.right = framing + visibleWidth / 2;
    camera.top = visibleHeight / 2;
    camera.bottom = -visibleHeight / 2;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(); // required before modules query the camera
    pixelPass.setSize(width, height);
  }

  function render(fade) {
    pixelPass.render(fade);
  }

  function dispose() {
    renderer.setAnimationLoop(null);
    pixelPass.dispose();
    const resources = new Set();
    scene.traverse(object => {
      if (object.geometry) resources.add(object.geometry);
      if (object.material) {
        resources.add(object.material);
        if (object.material.emissiveMap) resources.add(object.material.emissiveMap);
      }
      if (object.isInstancedMesh || object.isLight) resources.add(object);
    });
    resources.forEach(resource => resource.dispose());
    renderer.dispose();
  }

  return { renderer, scene, camera, sun, ambient, setSize, render, dispose };
}
