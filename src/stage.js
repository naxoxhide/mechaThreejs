import * as THREE from 'three';
import { unshoe } from './recovery.js';
import { palette } from './palette.js';
import { createPixelPass } from './pixelPass.js';

export function createStage(canvas, framing, reduced) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false});
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.shadow);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 65);
  if(framing) camera.position.copy(framing.eye);
  else camera.position.set(7, 6.7, 12);
  camera.lookAt(0, 0, 0);
  // Both rooms admit afternoon light from the left, through real windows.
  const sun = new THREE.DirectionalLight(palette.sunlight, 4.65);
  sun.position.set(-10, 4.55, .9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left:-9, right:9, bottom:-8, top:8, near:.5, far:31});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .012;
  sun.shadow.bias = -.00028;
  const bounce = new THREE.DirectionalLight(palette.bounce,.72);
  bounce.position.set(5,2.2,-4);
  scene.add(sun,bounce,new THREE.AmbientLight(palette.ambient,.73),
    new THREE.HemisphereLight(palette.sky,palette.ground,.66));

  const pixels=createPixelPass(renderer,scene,camera,{depth:!!framing});
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const eye = camera.position.clone();
  let width, height, footroom;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    pixels.resize(w,h);
    const aspect = w / h;
    footroom = aspect>1 ? .46*(1-THREE.MathUtils.smoothstep(h,375,555)) : 0;
    height = Math.max(7.9, 13.1 / Math.max(1.23, aspect), 7.25 / aspect);
    width = height * aspect;
    Object.assign(camera, {left:-width/2, right:width/2, top:height/2, bottom:-height/2});
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function prologue(t) {
    // Portrait is a moving crop of the same orthographic shot.
    const crop = THREE.MathUtils.clamp((13 - width) / 5.75, 0, 1);
    const walk = THREE.MathUtils.smoothstep(t, 16.8, 20.65);
    const exit = THREE.MathUtils.smoothstep(t, 32, 40);
    const seated = 1-THREE.MathUtils.smoothstep(t,8,14);
    const locker = walk*(1-THREE.MathUtils.smoothstep(t,30,34));
    const center = THREE.MathUtils.lerp(-1.25-1.16*crop+.72*seated,.2+crop*(1.7+1.65*exit),walk);
    const elevation = 1.41 - (height-8)*.12 + .54*seated - .34*walk - footroom;
    const doorway=THREE.MathUtils.smoothstep(t,33.5,37.8);
    const crossing=THREE.MathUtils.smoothstep(t,40.35,44.95);
    const boots=THREE.MathUtils.smoothstep(t,24.94,25.5)*(1-THREE.MathUtils.smoothstep(t,26.39,27.55));
    const shoes=THREE.MathUtils.smoothstep(t,23.58,unshoe.start+.016)
      *(1-THREE.MathUtils.smoothstep(t,unshoe.end-.014,24.59));
    const belt=THREE.MathUtils.smoothstep(t,24.42,24.68)*(1-THREE.MathUtils.smoothstep(t,24.91,25.08));
    // Let the ceiling camera enter the shot as she gets to her feet.
    const overhead=THREE.MathUtils.smoothstep(t,8,13)*(1-THREE.MathUtils.smoothstep(t,17,20.3));
    const zoom = 1 + .31*(1-walk)+.225*seated+.92*locker+.33*boots+.4*belt+(.23+.12*crop)*doorway+.58*crossing
      -.18*overhead+.46*shoes;
    if(camera.zoom!==zoom) {
      camera.zoom=zoom;
      camera.updateProjectionMatrix();
    }
    const focus=THREE.MathUtils.lerp(center,1.77,locker)-.28*boots-.2*belt-.24*shoes;
    const level=THREE.MathUtils.lerp(elevation,1.86-footroom*.55,locker)-.28*boots
      +overhead*(1-crop)*.98-(.32-.64*footroom)*shoes;
    const exitFocus=THREE.MathUtils.lerp(3.52+.62*crop,5.05,crossing);
    camera.position.copy(eye).addScaledVector(right,THREE.MathUtils.lerp(focus,exitFocus,doorway))
      .addScaledVector(up,THREE.MathUtils.lerp(level,1.89-footroom*.6+.18*crossing,doorway));
  }
  function draw(t) {
    let shot;
    if(framing) {
      shot=framing.shot(t,width/height,reduced.matches);
      camera.position.copy(eye).addScaledVector(right,shot.x).addScaledVector(up,shot.y);
      const zoom=height/shot.height;
      if(camera.zoom!==zoom) {
        camera.zoom=zoom;
        camera.updateProjectionMatrix();
      }
    } else prologue(t);
    pixels.draw(shot?.brightness,shot?.loss);
  }
  function dispose() {
    window.removeEventListener('resize', resize);
    renderer.setAnimationLoop(null);
    scene.traverse(item => {
      item.geometry?.dispose();
      item.customDepthMaterial?.dispose();
      if (item.isInstancedMesh || item.isLight) item.dispose?.();
      for (const mat of [item.material].flat()) {
        mat?.map?.dispose();
        mat?.dispose();
      }
    });
    pixels.dispose();
    renderer.dispose();
  }
  return {scene, camera, renderer, sun, draw, dispose};
}
