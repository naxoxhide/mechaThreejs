import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const COL = {
  hair: 0x241d22,
  skin: 0xe8b894,
  blouse: 0xe4ded0,
  skirt: 0x3a5a8c,
  skirtDark: 0x2c4470,
  sock: 0xd8d4c8,
  shoe: 0x4a3630,
  pack: 0x473127,
  packDark: 0x281f1a,
};

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.95,
    metalness: 0.0,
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

export function createOperator(scene, keyboard, visorCenter) {
  const group = new THREE.Group();
  // Stand on the right of the screen and lean back toward the middle keys.
  keyboard.localToWorld(group.position.set(.195, 0, .486));
  group.position.y = 0;
  group.rotation.y = keyboard.parent.rotation.y + .34;
  group.scale.setScalar(1.67);
  scene.add(group);
  const toMecha = new THREE.Vector3();

  const hair = mat(COL.hair);
  const skin = mat(COL.skin);
  const blouse = mat(COL.blouse);
  const skirt = mat(COL.skirt);
  const sock = mat(COL.sock);
  const shoe = mat(COL.shoe);
  const pack = mat(COL.pack);
  const packDark = mat(COL.packDark);

  // ---------------- legs ----------------
  for (const sx of [-0.09, 0.09]) {
    const step = sx < 0 ? .038 : -.044;
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(.057, .035, .62, 8), skin);
    calf.position.set(sx, .36, step);
    calf.castShadow = calf.receiveShadow = true;
    group.add(calf);
    group.add(box(.079, .17, .084, sock, sx, .117, step));
    group.add(box(.108, .073, .204, shoe, sx, .037, step - .034));
  }

  const pleats = new THREE.CylinderGeometry(.134, .267, .411, 32, 1, true);
  const rim = pleats.attributes.position;
  for (let i = 0; i < rim.count; i++) {
    const inset = (i % 33) % 2 ? .84 : 1;
    rim.setXYZ(i, rim.getX(i) * inset, rim.getY(i), rim.getZ(i) * inset);
  }
  const skirtMesh = new THREE.Mesh(pleats, skirt);
  skirtMesh.position.y = .766;
  skirtMesh.castShadow = skirtMesh.receiveShadow = true;
  group.add(skirtMesh);
  group.add(box(.29, .068, .225, mat(COL.skirtDark), 0, .948, 0));

  // ---------------- torso ----------------
  const torso = new THREE.Group();
  torso.position.y = .953;
  torso.rotation.x = -0.12; // leaning into the terminal
  group.add(torso);
  const shirt = new THREE.Mesh(new RoundedBoxGeometry(.316, .406, .21, 2, .069), blouse);
  shirt.position.y = .202;
  shirt.castShadow = shirt.receiveShadow = true;
  torso.add(shirt);
  torso.add(box(.352, .056, .226, skirt, 0, .382, 0));
  // backpack on +z (toward camera)
  torso.add(box(.246, .304, .118, pack, 0, .207, .17));
  torso.add(box(.26, .138, .042, packDark, 0, .286, .24));
  for (const x of [-.095, .095]) {
    torso.add(box(.031, .36, .046, packDark, x, .24, .116));
    torso.add(box(.032, .042, .26, packDark, x, .414, 0));
    torso.add(box(.022, .23, .021, pack, x, .195, .264));
    torso.add(box(.032, .035, .023, mat(0xcea36c), x, .193, .278));
  }
  // AK-47U prop lashed diagonally across the backpack: short barrel peeks
  // over her right shoulder (up-right in camera), stock down-left.
  const gunmetal = mat(0x242933, { metalness: .18, roughness: .6 });
  const wood = mat(0xb45b30);
  const band = mat(0x92744b);
  const rimSteel = mat(0x646967);
  const rifle = new THREE.Group();
  rifle.position.set(.034, .23, .303);
  rifle.rotation.z = -.87;
  torso.add(rifle);
  rifle.add(box(.038, .28, .041, gunmetal, 0, .481, 0));
  rifle.add(box(.054, .084, .055, gunmetal, 0, .608, 0));
  rifle.add(box(.014, .208, .014, rimSteel, .016, .482, .018));
  rifle.add(box(.052, .035, .042, gunmetal, -.036, .492, 0));
  rifle.add(box(.081, .191, .072, wood, 0, .314, 0));
  rifle.add(box(.035, .204, .063, gunmetal, -.042, .325, 0));
  rifle.add(box(.105, .31, .073, gunmetal, 0, .069, 0));
  rifle.add(box(.026, .257, .016, rimSteel, -.037, .071, .038));
  const grip = box(.043, .13, .05, wood, .086, -.075, 0);
  grip.rotation.z = .87;
  rifle.add(grip);
  for (let i = 0; i < 5; i++) {
    const link = box(.053, .083, .047, gunmetal, .061 + .038 * i, .123 + .005 * i * i, .015);
    link.rotation.z = i * .226;
    rifle.add(link);
  }
  rifle.add(box(.071, .149, .061, wood, -.012, -.145, 0));
  rifle.add(box(.112, .144, .065, wood, .006, -.259, 0));
  rifle.add(box(.12, .029, .072, gunmetal, .006, -.332, 0));
  for (const y of [-.126, .068]) {
    rifle.add(box(.156, .036, .018, band, 0, y, .056));
    for (const side of [-1, 1]) rifle.add(box(.017, .036, .114, band, side * .072, y, .005));
  }

  // ---------------- head ----------------
  const neck = new THREE.Group();
  neck.position.set(0, .398, -.02);
  torso.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.06;
  head.rotation.x = -.11;
  neck.add(head);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skin);
  headMesh.position.y = 0.1;
  headMesh.castShadow = true;
  head.add(headMesh);
  // dark hair: cap + bob sides + small tie
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(.158, 14, 10, 0, Math.PI * 2, 0, Math.PI * .66), hair);
  hairCap.position.y = 0.12;
  hairCap.castShadow = true;
  head.add(hairCap);
  head.add(box(0.05, 0.22, 0.1, hair, -0.13, 0.02, 0.03));
  head.add(box(0.05, 0.22, 0.1, hair, 0.13, 0.02, 0.03));
  for (let i = -3; i <= 3; i++) {
    const lock = new THREE.Mesh(new THREE.ConeGeometry(.058, .227, 6), hair);
    lock.position.set(i * .036, .032 - .016 * Math.sin(i * 2), .12 - .007 * i * i);
    lock.rotation.set(Math.PI - .25, 0, i * .081);
    head.add(lock);
  }
  head.add(box(.067, .045, .049, mat(0xb54634), -.075, .235, -.09));

  // A fine grey seam separates the black headband from the dark hair.
  const phoneBlack = mat(0x161517, { roughness: .92 });
  const phoneEdge = mat(0x737780);
  const foam = mat(0xe0742a, { roughness: 1 });
  const headBand = new THREE.Mesh(new THREE.TorusGeometry(.185, .021, 6, 20, Math.PI), phoneBlack);
  headBand.position.set(0, .111, .009);
  headBand.castShadow = true;
  head.add(headBand);
  const headBandEdge = new THREE.Mesh(new THREE.TorusGeometry(.202, .009, 5, 20, Math.PI), phoneEdge);
  headBandEdge.position.copy(headBand.position);
  head.add(headBandEdge);
  const cupShape = new THREE.CylinderGeometry(.065, .065, .048, 14);
  const padShape = new THREE.TorusGeometry(.061, .021, 6, 14);
  for (const sx of [-1, 1]) {
    const cup = new THREE.Mesh(cupShape, phoneBlack);
    cup.position.set(sx * .178, .101, -.005);
    cup.rotation.z = Math.PI / 2;
    cup.castShadow = true;
    head.add(cup);
    const pad = new THREE.Mesh(padShape, foam);
    pad.position.set(sx * .193, .101, -.005);
    pad.rotation.y = Math.PI / 2;
    pad.castShadow = true;
    head.add(pad);
  }

  // ---------------- arms: shoulder -> elbow -> wrist -> fingers ----------------
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * .187, .348, -.016);
    torso.add(shoulder);
    const upper = box(.116, .221, .126, blouse, 0, -.077, 0);
    shoulder.add(upper);
    shoulder.add(box(.119, .03, .129, skirt, 0, -.18, 0));
    shoulder.add(box(.074, .141, .078, skin, 0, -.24, 0));
    const elbow = new THREE.Group();
    elbow.position.set(0, -.304, 0);
    shoulder.add(elbow);
    const fore = box(.069, .062, .284, skin, 0, 0, -.124);
    elbow.add(fore);
    const wrist = new THREE.Group();
    wrist.position.set(0, 0, -.251);
    elbow.add(wrist);
    wrist.add(box(0.09, 0.05, 0.12, skin, 0, -0.02, -0.02)); // hand
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = box(0.018, 0.015, 0.05, skin, -0.033 + i * 0.022, -0.04, -0.08);
      wrist.add(f);
      fingers.push(f);
    }
    return { shoulder, elbow, wrist, fingers };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);
  armL.shoulder.rotation.set(.568, 0, -.087);
  armR.shoulder.rotation.set(.294, 0, -.112);
  armL.elbow.rotation.x = -.843;
  armR.elbow.rotation.x = -.462;

  const rest = {
    torso: torso.rotation.clone(),
    head: head.rotation.clone(),
    shoulderL: armL.shoulder.rotation.clone(),
    shoulderR: armR.shoulder.rotation.clone(),
    elbowL: armL.elbow.rotation.clone(),
    elbowR: armR.elbow.rotation.clone(),
  };

  // ---------------- public API ----------------
  // state mutated by sequence.js, applied in update():
  //   typing      : 0..1 key-press activity (drives fingers/wrists/elbows)
  //   headUp      : 0..1 raises head from keyboard toward the screen
  //   lookAtMecha : 0..1 turns head left toward the mecha
  //   handsOff    : 0..1 lifts hands back off the keyboard
  //   breath      : 0..1 subtle idle breathing amplitude (always on ~0.6)
  const state = { typing: 0, enter: 0, headUp: 0, lookAtMecha: 0, handsOff: 0, breath: 0.6 };

  // deterministic pseudo-random typing rhythm per finger
  function keyNoise(t, i) {
    const s = Math.sin(t * (9 + i * 1.7) + i * 2.4) * Math.sin(t * 5.3 + i);
    return s > 0.55 ? 1 : 0;
  }

  function update(t, reduced) {
    const k = reduced ? 0.4 : 1;
    const ty = state.typing * k;
    const br = state.breath * (reduced ? 0.5 : 1);
    const off = state.handsOff;

    torso.rotation.x = rest.torso.x + Math.sin(t * 1.7) * .012 * br + off * .16;
    // Share the turn between her shoulders and neck once the visor comes up.
    visorCenter.getWorldPosition(toMecha).sub(group.position);
    const turn = state.lookAtMecha * (Math.atan2(-toMecha.x, -toMecha.z) - group.rotation.y);
    torso.rotation.y = turn * .32;
    head.rotation.set(rest.head.x + state.headUp * .556, turn * .68, state.lookAtMecha * .06, "YXZ");

    for (const [arm, restS, restE, phase] of [
      [armL, rest.shoulderL, rest.elbowL, 0],
      [armR, rest.shoulderR, rest.elbowR, 2.1],
    ]) {
      const lift = .5 + .5 * Math.sin(t * 22 + phase);
      arm.shoulder.rotation.x = restS.x + Math.sin(t * 6 + phase) * .03 * ty - off * .4;
      arm.shoulder.rotation.z = restS.z + Math.sin(t * 4.4 + phase) * 0.02 * ty;
      arm.elbow.rotation.x = restE.x + lift * .045 * ty + off * .63;
      arm.elbow.rotation.y = Math.sin(t * 5 + phase) * .155 * ty;
      arm.wrist.rotation.x = .232 + lift * .077 * ty - off * .3 - (arm === armR ? .114 * state.enter : 0);
      for (let i = 0; i < arm.fingers.length; i++) {
        const press = keyNoise(t + phase, i) * ty;
        arm.fingers[i].position.y = -0.04 - press * 0.018;
      }
    }
  }
  update(0, false);

  return {
    group,
    api: {
      state,
      update,
      bones: { torso, neck, head, armL, armR },
    },
  };
}
