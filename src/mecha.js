import { groundPoint, ANCHORS, SERVICE_DECK_Y } from "./scene.js";
import * as THREE from "three";
import { fitArmor, chippedPaint, COL } from "./armor.js";

// Rotation that maps local +z onto GROUND_F (toward camera).
const FACE_CAMERA = Math.atan2(0.612, 0.79);

function mat(color, opts = {}) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
    metalness: 0.25,
    flatShading: true,
    ...opts,
  });
  material.onBeforeCompile = chippedPaint;
  return material;
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(rTop, rBot, h, material, x = 0, y = 0, z = 0, seg = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const down = new THREE.Vector3(0, -1, 0);

function joint(parent, x, y, z) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  parent.add(pivot);
  return pivot;
}

function kneelingBase(group) {
  const legs = [];
  for (const side of [-1, 1]) {
    const raised = side > 0;
    const hip = joint(group, raised ? .25 : -.52, 1.26, .09);
    const knee = raised ? joint(group, .49, 1.28, 1.69) : joint(group, -.44, .335, 1.04);
    const ankle = raised ? joint(group, .37, .29, 1.72) : joint(group, -1.012, .36, -.005);
    const foot = joint(group, ankle.position.x, 0, ankle.position.z);
    foot.rotation.y = raised ? -.16 : .48;
    const thigh = knee.position.clone().sub(hip.position);
    const shin = ankle.position.clone().sub(knee.position);
    hip.quaternion.setFromUnitVectors(down, thigh.clone().normalize());
    if (raised) {
      knee.quaternion.setFromUnitVectors(down, shin.clone().normalize());
    } else {
      // Keep the knee axle level across the deck, with the shin plate facing up.
      knee.rotation.set(-Math.acos(-shin.y / shin.length()), Math.atan2(shin.x, shin.z), 0, "YXZ");
    }
    legs.push({ hip, knee, ankle, foot, raised, thigh: thigh.length(), shin: shin.length() });
  }
  return legs;
}

// Solve in the fixed chassis frame. The shoulder travels with the torso,
// while the wrist stays planted and both metal links retain their length.
function braceArm(group, shoulder, hand, side) {
  const upper = joint(group, 0, 0, 0);
  const elbow = joint(group, 0, 0, 0);
  const upperLength = 1.28, foreLength = 1.48;
  const axis = new THREE.Vector3(), bend = new THREE.Vector3();
  function solve() {
    const start = upper.position.set(side * .28, -.31, .04);
    group.worldToLocal(shoulder.localToWorld(start));
    axis.subVectors(hand.position, start);
    const reach = axis.length();
    axis.normalize();
    const along = (reach * reach + upperLength ** 2 - foreLength ** 2) / (2 * reach);
    const radius = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
    if (side < 0) bend.set(-.22, 0, -1);
    else bend.set(.96, -1, -.49);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    elbow.position.copy(start).addScaledVector(axis, along).addScaledVector(bend, radius);
    upper.quaternion.setFromUnitVectors(down, axis.subVectors(elbow.position, start).normalize());
    elbow.quaternion.setFromUnitVectors(down, axis.subVectors(hand.position, elbow.position).normalize());
  }
  return { shoulder, upper, elbow, hand, side, upperLength, foreLength, solve };
}

export function createMecha(scene, cableEnds) {
  const group = new THREE.Group();
  group.position.copy(groundPoint(ANCHORS.mecha.r, ANCHORS.mecha.f, SERVICE_DECK_Y));
  group.rotation.y = FACE_CAMERA + 0.15;
  group.scale.setScalar(1.45);
  scene.add(group);

  const armor = mat(COL.armor);
  const armorDark = mat(COL.armorDark);
  const rust = mat(COL.rust, { metalness: 0.05 });
  const metal = mat(COL.metal, { metalness: 0.5, roughness: 0.7 });
  const frameMat = mat(COL.frame, { metalness: 0.4 });

  // ---------------- support frame (behind, -z) ----------------
  const frame = new THREE.Group();
  frame.position.set(0.1, 0, -0.75);
  for (const sx of [-1.15, 1.15]) {
    frame.add(box(0.16, 3.6, 0.16, frameMat, sx, 1.8, 0));
    frame.add(box(.41, .14, .39, frameMat, sx, .07, -.08));
  }
  frame.add(box(2.5, 0.18, 0.18, frameMat, 0, 3.55, 0)); // cross beam
  frame.add(box(2.5, 0.14, 0.14, frameMat, 0, 1.42, 0));
  group.add(frame);

  // ---------------- body hierarchy ----------------
  // pelvis -> torso -> neck -> head ; torso -> shoulders -> arms
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 1.32, 0);
  pelvis.rotation.y = .1;
  group.add(pelvis);
  pelvis.add(box(1.15, 0.6, 0.8, armorDark, 0, 0, 0));
  pelvis.add(box(1.0, 0.18, 0.9, rust, 0, -0.3, 0));

  const legs = kneelingBase(group);

  const torso = new THREE.Group();
  torso.position.set(0, 0.45, 0.05);
  torso.rotation.set(.388, .05, .045);
  pelvis.add(torso);

  // chest: layered beveled plates
  torso.add(box(1.5, 1.25, 1.0, armor, 0, 0.7, 0));
  torso.add(box(1.7, 0.55, 0.9, armor, 0, 1.25, -0.05)); // top plate wider
  torso.add(box(1.3, 0.7, 0.28, armorDark, 0, 0.55, 0.55)); // chest plate front
  torso.add(box(0.9, 0.3, 0.3, rust, -0.15, 1.0, 0.5));
  torso.add(box(1.2, 0.9, 0.3, armorDark, 0, 0.7, -0.55)); // back plate
  // vents + rust patches
  for (let i = 0; i < 3; i++) torso.add(box(0.55, 0.08, 0.06, metal, -0.1, 0.35 + i * 0.16, 0.7));
  torso.add(box(0.4, 0.35, 0.05, rust, 0.55, 0.8, 0.51));
  torso.add(box(0.3, 0.25, 0.05, rust, -0.6, 1.15, 0.46));

  // neck + head (visor)
  const neck = new THREE.Group();
  neck.position.set(0, 1.5, 0.15);
  neck.rotation.x = 0.22;
  torso.add(neck);
  neck.add(cyl(0.16, 0.2, 0.3, metal, 0, 0.1, 0));

  const head = new THREE.Group();
  head.position.set(0, 0.28, 0.05);
  neck.add(head);
  head.rotation.x = -.245;

  // Each ignition channel feeds both lenses, including the lower wraparound ends.
  const visorCenter = joint(head, 0, .267, .62);
  const visorSegs = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshStandardMaterial({
      color: COL.visorOff,
      emissive: COL.visorOn,
      emissiveIntensity: 0,
      roughness: 0.4,
      metalness: 0.1,
    });
    const column = i - 2;
    head.add(box(.133, .058, .026, m, column * .132, .352, .613));
    head.add(box(.157, .088, .028, m, column * .156, .178, .62));
    if (Math.abs(column) === 2) {
      const side = Math.sign(column);
      const wrap = box(.179, .088, .025, m, side * .432, .178, .545);
      wrap.rotation.y = side * 1.068;
      head.add(wrap);
    }
    visorSegs.push(m);
  }

  // ---------------- shoulders + arms ----------------
  // Asymmetric: left shoulder big armored pauldron, right stripped/damaged.
  function makeArm(side, big) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.95, 1.15, side < 0 ? .265 : .05);
    torso.add(shoulder);
    if (big) {
      shoulder.add(box(0.75, 0.6, 0.8, armor, side * 0.15, 0.12, 0));
      shoulder.add(box(0.8, 0.16, 0.85, rust, side * 0.16, -0.15, 0));
      shoulder.add(box(0.65, 0.12, 0.7, armorDark, side * 0.18, 0.42, 0));
    } else {
      shoulder.add(box(0.5, 0.42, 0.55, armorDark, side * 0.1, 0.05, 0));
      shoulder.add(box(0.3, 0.3, 0.4, rust, side * 0.15, -0.1, 0.1));
      // exposed joint
      shoulder.add(cyl(0.16, 0.16, 0.3, metal, side * 0.05, -0.15, 0));
      shoulder.children[2].rotation.z = Math.PI / 2;
    }
    const knee = legs[1].knee.position;
    const hand = side < 0 ? joint(group, -1.34, .18, 1.34)
      : joint(group, knee.x, knee.y + .335 + .18, knee.z - .17);
    hand.rotation.y = side < 0 ? .155 : -.04;
    return braceArm(group, shoulder, hand, side);
  }
  const armL = makeArm(-1, true);
  const armR = makeArm(1, false);
  armL.shoulder.rotation.set(.38, -.21, .03);
  armR.shoulder.rotation.set(.24, .33, -.33);

  // ---------------- cables: back of torso -> support frame ----------------
  // Each cable is N small segments posed along a sagging curve. Tension k
  // (0 = slack/deep sag, 1 = taut/straight) is driven by the sequence.
  const CABLE_SEGS = 8;
  const cableMat = mat(0x22262a, { roughness: 0.95, metalness: 0.1 });
  // Endpoints live in group space: `a` tracks the torso back (approximated;
  // updated each frame from the torso world position), `b` is fixed on the
  // support frame (frame sits at x+0.1, z-0.75 in group space).
  const cableSpecs = [
    { a: [-0.5, 2.5, -0.5], b: [-0.95, 2.9, -0.75], sag: 0.5 },
    { a: [0.0, 2.3, -0.55], b: [0.45, 1.1, -0.75], sag: 0.65 },
    { a: [0.45, 2.55, -0.5], b: [1.2, 3.4, -0.75], sag: 0.4 },
  ];
  const cableData = cableSpecs.map((s) => {
    const segs = [];
    for (let i = 0; i < CABLE_SEGS; i++) segs.push(cyl(0.035, 0.035, 1, cableMat, 0, 0, 0, 6));
    for (const seg of segs) group.add(seg);
    return {
      segs,
      aLocal: new THREE.Vector3(s.a[0], s.a[1] - 1.6, s.a[2] - 0.05), // torso-space anchor
      a: new THREE.Vector3(),
      b: new THREE.Vector3(s.b[0] + 0.1, s.b[1], s.b[2]),
      sag: s.sag,
    };
  });

  const _v = new THREE.Vector3();
  const _p = new THREE.Vector3();
  function layCable(c, tension) {
    const sagAmt = c.sag * (1 - tension);
    for (let i = 0; i < c.segs.length; i++) {
      const t0 = i / c.segs.length;
      const t1 = (i + 1) / c.segs.length;
      _p.lerpVectors(c.a, c.b, t0);
      _p.y -= Math.sin(t0 * Math.PI) * sagAmt;
      _v.lerpVectors(c.a, c.b, t1);
      _v.y -= Math.sin(t1 * Math.PI) * sagAmt;
      const s = c.segs[i];
      s.position.lerpVectors(_p, _v, 0.5);
      s.lookAt(group.localToWorld(_v.clone()));
      s.rotateX(Math.PI / 2);
      s.scale.y = _p.distanceTo(_v);
      s.scale.x = s.scale.z = 1;
    }
  }

  // ---------------- rest pose (sequence adds deltas on top) ----------------
  const bones = {
    pelvis, torso, neck, head, legs, arms: [armL, armR],
    shoulderL: armL.shoulder, shoulderR: armR.shoulder, elbowL: armL.elbow, elbowR: armR.elbow,
  };
  const gear = fitArmor(scene, bones, cableEnds);
  const rest = {
    torso: torso.rotation.clone(),
    neck: neck.rotation.clone(),
    head: head.rotation.clone(),
    shoulderL: armL.shoulder.rotation.clone(),
    shoulderR: armR.shoulder.rotation.clone(),
  };

  // ---------------- public API ----------------
  // state mutated by sequence.js, applied in update():
  //   visor      : number[5] 0..1 emissive level per segment
  //   wake       : 0..1 torso rises, head lifts toward camera-side
  //   headTurn   : -1..1 yaw of head toward the operator (+ = toward her)
  //   jerk       : 0..1 shoulder spasm impulse (decayed by sequence)
  //   hum        : 0..1 idle motor vibration amplitude
  //   cableTension: 0..1 cable sag -> taut
  const state = {
    visor: [0, 0, 0, 0, 0],
    wake: 0,
    headTurn: 0,
    jerk: 0,
    hum: 0,
    cableTension: 0,
  };

  function update(t, reduced) {
    const k = reduced ? 0.35 : 1;
    const j = state.jerk * k;
    const w = state.wake;
    const hum = state.hum * k;
    const v = Math.sin(t * 47) * 0.012 * hum + Math.sin(t * 31.7) * 0.008 * hum;

    torso.rotation.x = rest.torso.x - w * .298 + j * .055 + v;
    torso.rotation.z = rest.torso.z - w * .065 + j * .068 + v * .7;
    torso.rotation.y = rest.torso.y + w * 0.06;
    neck.rotation.x = rest.neck.x - w * 0.15 + j * 0.08;
    // Follow the operator on the far side of the keyboard.
    head.rotation.x = rest.head.x + state.headTurn * .543;
    head.rotation.y = -.104 + state.headTurn * .419 + v * .5;
    armR.shoulder.rotation.x = rest.shoulderR.x - j * 0.5;
    armR.shoulder.rotation.z = rest.shoulderR.z + j * .25;
    armR.shoulder.position.y = 1.14 + .18 * j + .085 * w;
    armL.shoulder.position.y = .89 + .21 * w - .112 * j;
    armL.shoulder.rotation.x = rest.shoulderL.x - w * .24;
    armL.solve();
    armR.solve();

    for (let i = 0; i < visorSegs.length; i++) {
      const lvl = Math.max(0, Math.min(1, state.visor[i] ?? 0));
      visorSegs[i].emissiveIntensity = .018 + lvl * 1.19;
    }

    gear(state.cableTension, Math.max(...state.visor));
    // cable a-anchors follow the moving torso
    torso.updateWorldMatrix(true, false);
    for (const c of cableData) {
      c.a.copy(c.aLocal).applyMatrix4(torso.matrixWorld);
      group.worldToLocal(c.a);
      layCable(c, state.cableTension);
    }
  }
  update(0, false);

  return {
    group,
    api: {
      state,
      update,
      bones,
      visorCenter,
      visorSegs,
    },
  };
}
