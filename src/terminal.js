import { groundPoint, ANCHORS } from "./scene.js";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const COL = {
  body: 0xc4c3a6,
  bodyDark: 0x59584c,
  desk: 0x2f3436,
  keys: 0x494438,
  keysDark: 0x332f26,
};

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.85,
    metalness: 0.1,
    flatShading: true,
    ...opts,
  });
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function createTerminal(scene) {
  const group = new THREE.Group();
  group.position.copy(groundPoint(ANCHORS.terminal.r, ANCHORS.terminal.f));
  // The screen normal projects down and right, toward the operator.
  group.rotation.y = 77 * Math.PI / 180;
  group.scale.setScalar(1.64);
  scene.add(group);

  const body = mat(COL.body);
  const bodyDark = mat(COL.bodyDark);
  const desk = mat(COL.desk, { metalness: 0.3 });
  const brass = mat(0xbe9767, { metalness: .24, roughness: .5 });
  const keys = mat(COL.keys);
  const keysDark = mat(COL.keysDark);

  // ---------------- desk: pupitre ----------------
  const width = 1.4, center = .038;
  group.add(box(width, .07, 1.42, desk, center, .78, .086));
  group.add(box(width, .095, .072, bodyDark, center, .711, .776));
  group.add(box(width - .034, .021, .022, body, center, .774, .8));
  // The cabinet, service hatch and five cable guides move with the left edge.
  const pedestal = new THREE.Group();
  pedestal.position.x = center - width / 2 + .268;
  group.add(pedestal);
  pedestal.add(box(.46, .75, 1.13, desk, 0, .375, .108));
  pedestal.add(box(.42, .6, .06, bodyDark, 0, .353, .68));
  pedestal.add(box(.38, .48, .024, mat(0x948c68), 0, .343, .712));
  for (let i = 0; i < 4; i++) pedestal.add(box(.288, .028, .036, desk, 0, .174 + i * .052, .723));
  pedestal.add(box(.48, .09, 1.17, desk, 0, .045, .11));
  group.add(box(.12, .748, 1.18, bodyDark, .609, .374, .094));
  group.add(box(.102, .653, .065, desk, .609, .36, .7));
  group.add(box(.178, .087, 1.258, desk, .609, .043, .107));
  // Service hatch on the exposed side, just above the cable run.
  pedestal.add(box(.022, .54, .963, bodyDark, -.233, .38, .097));
  pedestal.add(box(.018, .49, .914, mat(0x747564), -.249, .38, .097));
  for (let i = 0; i < 3; i++) pedestal.add(box(.019, .026, .375, desk, -.26, .572 - i * .049, -.064));
  pedestal.add(box(.018, .058, .14, brass, -.26, .553, .393));
  group.add(box(.66, .11, .066, bodyDark, .196, .174, -.369));

  // ---------------- cable terminal block on the pedestal ----------------
  // Regleta: dark mounting strip + 5 visible bornes; anchors exposed to
  // armor.js so each umbilical lands on a real connector.
  const cableEnds = [];
  pedestal.add(box(.446, .16, .05, desk, 0, .494, .749));
  for (let i = 0; i < 5; i++) {
    const bx = (i - 2) * .086;
    pedestal.add(box(.075, .099, .093, brass, bx, .494, .79));
    pedestal.add(box(.061, .065, .032, desk, bx, .494, .845));
    const anchor = new THREE.Object3D();
    anchor.position.set(bx, .494, .859);
    pedestal.add(anchor);
    cableEnds.push(anchor);
  }

  // ---------------- CRT case ----------------
  const crt = new THREE.Group();
  crt.position.set(.024, .815, -.035);
  crt.scale.setScalar(.91);
  group.add(crt);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(.974, .866, .783, 1, .054), body);
  shell.position.set(0, .5, -.148);
  shell.castShadow = shell.receiveShadow = true;
  crt.add(shell);
  const surround = new THREE.Mesh(new RoundedBoxGeometry(.984, .865, .137, 1, .038), mat(0xada993));
  surround.position.set(0, .5, .239);
  surround.castShadow = surround.receiveShadow = true;
  crt.add(surround);
  crt.add(box(0.7, 0.12, 0.5, bodyDark, 0, 0.06, -0.1)); // foot
  crt.add(box(0.06, 0.06, 0.04, mat(0x882222, { emissive: 0xbb2211, emissiveIntensity: 0.6 }), 0.38, 0.14, 0.32)); // power LED
  // dark inner frame around the curved glass
  const bezel = mat(0x14181c, { roughness: .55 });
  crt.add(box(.85, .69, .043, bezel, 0, .525, .31));
  crt.add(box(.85, .038, .069, bodyDark, 0, .884, .31));
  crt.add(box(.85, .02, .05, bodyDark, 0, .18, .31));
  for (let i = 0; i < 5; i++) crt.add(box(.025, .051, .026, keysDark, .099 + i * .046, .125, .314));
  crt.add(box(.32, .09, .02, bezel, -.26, .141, .316)); // recessed control tray
  // vents
  for (let i = 0; i < 4; i++) crt.add(box(.455, .021, .035, bodyDark, -.15, .933, -.377 + i * .095));
  // The left side of the case faces the camera.
  crt.add(box(.018, .65, .603, mat(0xb6b49e), -.486, .489, -.15));
  for (let i = 0; i < 5; i++) {
    crt.add(box(.024, .026, .462, bodyDark, -.496, .705 - i * .059, -.158));
    crt.add(box(.033, .015, .487, body, -.502, .726 - i * .059, -.158));
  }
  crt.add(box(.026, .084, .044, bodyDark, -.497, .258, -.322));
  for (const z of [-.406, .109]) crt.add(box(.023, .031, .031, desk, -.497, .199, z));
  for (let i = 0; i < 3; i++) crt.add(box(.057, .037, .039, keys, -.337 + i * .082, .141, .321));

  // curved screen: shallow cylinder segment, emissive canvas
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 144;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const screenMat = new THREE.MeshStandardMaterial({
    emissive: 0x9fd8ff,
    emissiveMap: tex,
    emissiveIntensity: 1.6,
    color: 0x000000,
    roughness: 1,
    metalness: 0.0,
  });
  // CylinderGeometry theta=0 faces +z, so an arc around 0 bulges to camera.
  const screen = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 0.62, 16, 1, true, -0.42, 0.84),
    screenMat
  );
  crt.add(screen);
  screen.position.set(0, .525, -.394);
  screen.scale.set(.586, .934, .5);

  // ---------------- keyboard (extends toward camera / the girl) ----------------
  const kb = new THREE.Group();
  kb.position.set(.069, .82, .549);
  kb.rotation.x = 0.08;
  group.add(kb);
  kb.add(box(1.12, .056, .411, body, -.114, .026, .026));
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 10; c++)
      kb.add(box(0.06, 0.025, 0.055, (r + c) % 7 === 0 ? keysDark : keys, -0.36 + c * 0.08, 0.055, -0.08 + r * 0.075));
  kb.add(box(0.5, 0.025, 0.055, keys, 0, 0.055, 0.16)); // spacebar
  // The lamp plate sits opposite the operator, clear of her hands.
  const lampKeyMat = new THREE.MeshStandardMaterial({
    color: 0x3a2a10, emissive: 0xffa53a, emissiveIntensity: 0, roughness: .5,
  });
  const lampLinkMat = new THREE.MeshStandardMaterial({
    color: 0x0d2a14, emissive: 0x4dff88, emissiveIntensity: 0, roughness: .5,
  });
  kb.add(box(.243, .042, .365, desk, -.54, .065, .028));
  kb.add(box(.107, .036, .067, lampKeyMat, -.54, .101, .131));
  kb.add(box(.107, .036, .067, lampLinkMat, -.54, .101, -.078));

  // the one allowed light: cool phosphor spill hugging the CRT
  const glow = new THREE.PointLight(0x66b8ff, 0, 3.2, 2);
  glow.position.set(0, .525, .62);
  crt.add(glow);

  // ---------------- screen drawing ----------------
  function drawScreen(t) {
    const w = canvas.width, h = canvas.height;
    const s = state;
    ctx.fillStyle = "#071448";
    ctx.fillRect(0, 0, w, h);
    // Separate history from the active row.
    ctx.fillStyle = "#102a66";
    ctx.fillRect(0, 0, 15, h);

    const rows = s.code.split("\n").slice(-3);
    ctx.font = "bold 23px monospace";
    ctx.textBaseline = "top";
    for (let r = 0; r < rows.length; r++) {
      if (r === rows.length - 1) {
        ctx.fillStyle = "#12377e";
        ctx.fillRect(15, 4 + r * 28, w - 15, 25);
        ctx.fillStyle = "#eaffff";
      } else {
        ctx.fillStyle = "#4d8fd8";
      }
      ctx.fillText(rows[r], 18, 6 + r * 28);
    }
    if (Math.floor(t * 2.5) % 2 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(18 + ctx.measureText(rows.at(-1)).width, rows.length * 28 - 22, 10, 19);
    }
    // diagnostic trace along the bottom
    if (s.diag > 0.02) {
      ctx.strokeStyle = t >= 15 ? "#8dffca" : "#9ddaff";
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 0; x < w; x += 2) {
        const y = h - 30 + Math.sin(x * .083 + t * 4) * 19 * s.diag + Math.sin(x * .26) * 5;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // voltage sag: darken whole screen
    if (s.sag > 0) {
      ctx.globalAlpha = s.sag;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
    }
    // scanlines
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#000";
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    ctx.globalAlpha = 1;
    tex.needsUpdate = true;
  }

  const state = { code: "> ", diag: .5, glow: .9, sag: 0, keyLamp: 0, linkLamp: 0 };

  let lastDraw = -1;
  function update(t, reduced) {
    if (t < lastDraw || t - lastDraw > .066) {
      drawScreen(t);
      lastDraw = t;
    }
    const flicker = reduced ? 1 : 1 - (Math.sin(t * 57.3) > 0.97 ? 0.25 : 0) - Math.sin(t * 91) * 0.04;
    const g = Math.max(0, state.glow * flicker * (1 - state.sag * 0.8));
    screenMat.emissiveIntensity = 0.5 + 1.6 * g;
    glow.intensity = 2.14 * g;
    // pilot lamps: emissive only, soft pulse, dimmed under reduced motion
    const lk = reduced ? .45 : 1;
    lampKeyMat.emissiveIntensity = state.keyLamp * lk * 1.92;
    lampLinkMat.emissiveIntensity = state.linkLamp * lk * 1.52;
  }
  update(0, false);

  return {
    group,
    api: { state, update, screen, keyboard: kb, light: glow, cableEnds },
  };
}
