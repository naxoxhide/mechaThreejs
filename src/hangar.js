import * as THREE from 'three';
import { SERVICE_DECK_Y } from './scene.js';
import { createSplats } from './splats.js';
import { forEachBayPixel } from './bay.js';
import { createWildlife } from './wildlife.js';

const { sin, cos, PI } = Math;
const PLATFORM_EXTENSION = 1;
const rails = [3.86 + PLATFORM_EXTENSION, 5.37 + PLATFORM_EXTENSION];
const up = new THREE.Vector3(0, 1, 0);
const point = (x, y, z) => new THREE.Vector3(x, y, z);
const pigment = (hex, gain = 1) => new THREE.Color(hex).multiplyScalar(gain);

// Keep the weathering fixed in world space, including across the seams
// between the modular wall panels and their ribs.
function wornSteel() {
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 surface;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `
      #include <begin_vertex>
      surface = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;
    `);
    shader.fragmentShader = `
      varying vec3 surface;
      float fleck(vec3 p) {
        p = fract(p * vec3(.1031,.1030,.0973));
        p += dot(p,p.yxz + 33.33);
        return fract((p.x+p.y)*p.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float pits = fleck(floor(surface * 36.));
      float flakes = fleck(floor(surface * 11.));
      float rain = fleck(floor(surface * vec3(13.,1.3,13.)));
      float oxide = smoothstep(2.,2.8, pits + flakes + rain);
      diffuseColor.rgb *= (0.69 + pits*.3 + flakes*.21 + rain*.13)
        * mix(vec3(1.),vec3(1.35,.62,.32),oxide);
      // Ambient occlusion at the wall base and on the recessed floor.
      diffuseColor.rgb *= mix(.44,1.,smoothstep(-6.3,-3.5,surface.z));
      diffuseColor.rgb *= mix(.42,1.,smoothstep(-2.,.25,surface.x + surface.y*.65));
    `);
  };
  return material;
}

function architecture(scene) {
  const batches = [[], [], []];
  const transform = new THREE.Object3D();
  function part(type, x, y, z, w, h, d, tint, angle = 0) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    if (typeof angle === 'number') transform.rotation.set(0, angle, 0);
    else transform.quaternion.copy(angle);
    transform.updateMatrix();
    batches[type].push([transform.matrix.clone(), new THREE.Color(tint)]);
  }
  const box = (...args) => part(0, ...args);
  function rod(a, b, radius, color) {
    const direction = b.clone().sub(a);
    const length = direction.length();
    const mid = a.clone().lerp(b, .5);
    part(1, mid.x, mid.y, mid.z, radius, length, radius, color,
      new THREE.Quaternion().setFromUnitVectors(up, direction.normalize()));
  }
  function wire(knots, radius, color) {
    const pts = new THREE.CatmullRomCurve3(knots.map(p => point(...p))).getPoints(24);
    for (let j = 1; j < pts.length; j++) rod(pts[j - 1], pts[j], radius, color);
  }
  function build() {
    const material = wornSteel();
    const shapes = [new THREE.BoxGeometry(), new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.DodecahedronGeometry(1)];
    batches.forEach((items, type) => {
      const mesh = new THREE.InstancedMesh(shapes[type], material, items.length);
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      mesh.castShadow = type !== 2;
      mesh.receiveShadow = true;
      scene.add(mesh);
      items.length = 0;
    });
  }
  return { box, rod, wire, stone: (...args) => part(2, ...args), build };
}

function depot({ box, rod, wire, stone }, splats, random) {
  const coal = 0x192621, steel = 0x424e47, oxide = 0x754b32;
  // Track bed, sleepers and the two polished tops of the rails.
  box(0, -.67, 1, 44, .36, 38, 0x28291f);
  for (let z = -6; z < 18; z += .64) {
    box(4.61 + PLATFORM_EXTENSION, -.415, z, 2.7, .15, .27, pigment(0x584535, random(.45, 1.12)));
    for (const x of rails) {
      box(x, -.32, z, .36, .06, .2, steel);
      for (const dx of [-.13, .13]) box(x + dx, -.27, z, .055, .08, .085, oxide);
    }
  }
  for (const x of rails) {
    box(x, -.275, 6, .18, .04, 24, 0x322a20);
    box(x, -.18, 6, .065, .16, 24, oxide);
    box(x, -.08, 6, .115, .065, 24, 0x8e8369);
    box(x + .035, -.046, 6, .038, .01, 24, 0xdfc99a);
  }
  for (let i = 0; i < 2350; i++) {
    const s = random(.045, .17);
    stone(random(3.34, 7.6) + PLATFORM_EXTENSION, -.45, random(-6, 14), s, s * .76, s * 1.25,
      pigment(0x605b49, random(.18, .82)), random(0, PI));
  }
  // Split the outer row inside the desk footprint, not under the operator's heels.
  const curbX = 3.23 + PLATFORM_EXTENSION;
  const jointX = 2.76, slabEnd = curbX - .115;
  for (let j = -8; j <= 10; j++) {
    for (let i = 0; i < 9; i++) {
      const x = 2.38 - i * 1.89, z = j * 1.76;
      if (x < -1 && x > -5.5 && z <= 0 && z >= -2) continue;
      const left = x - .9385, right = i === 0 ? jointX - .0065 : x + .9385;
      box((left + right) / 2, -.224, z, right - left, .44, 1.749, pigment(0x897d64, random(.65, 1.07)));
    }
    box(curbX, -.15, j * 1.76, .23, .33, 1.746, 0xaa9b78);
    box((jointX + .0065 + slabEnd) / 2, -.224, j * 1.76, slabEnd - jointX - .0065, .44, 1.749,
      pigment(0x897d64, .82 + .2 * sin(j * 2.71)));
  }
  // The maintenance well sits beneath the robot.
  for (const x of [-5.65, -.52]) {
    box(x, .035, -.88, .18, .1, 3.65, oxide);
    for (let z = -2.6; z <= .9; z += .2) box(x, .09, z, .13, .025, .085, 0xcaa758, -.22);
  }
  for (let x = -5.6; x < -.48; x += .13) box(x, -.14, -.9, .065, .12, 3.6, 0x2b312c);
  box(-3.1, .035, .92, 5.25, .1, .13, steel);
  // Load-bearing plates bridge the recessed grate and its raised lip.
  for (let i = 0; i < 5; i++) {
    const x = -5.04 + i * .946;
    box(x, SERVICE_DECK_Y - .096, .85, .94, .192, 4.87, i % 2 ? 0x55574b : 0x62604f);
    box(x, .01, 3.3, .935, .22, .06, oxide);
    for (const offset of [-.37, .37]) box(x + offset, SERVICE_DECK_Y, 3.19, .07, .015, .067, steel);
  }
  for (let i = 0; i < 1300; i++) {
    const x = random(-7, slabEnd), z = random(-5.6, 8);
    const radius = random(.02, .18);
    splats.add(x, .008, z, radius, .004, radius * .55, .15, 0,
      pigment(i % 9 === 0 ? 0xa78444 : 0x211c11), random(.16, .61));
  }

  // Recessed service doors, water streaks, drain pipes and a caged ladder.
  box(0, 5, -6.72, 44, 18, .4, coal);
  for (let i = -5; i < 8; i++) {
    const x = i * 3.34;
    const gain = x < -1 ? .33 : .71;
    for (let j = 0; j < 13; j++) {
      box(x, .51 + j, -6.35, 3.28, .978, .25, pigment(0x425654, gain * random(.72, 1.14)));
      box(x, .97 + j, -6.2, 3.29, .04, .075, pigment(0x70807a, gain));
    }
    for (let k = 0; k < 55; k++) {
      const u = x + random(-1.6, 1.6), v = random(0, 10);
      splats.add(u, v, -6.17, random(.012, .13), random(.15, .97), .025, 0, 0,
        pigment(k % 6 ? 0x0b1816 : 0x864e29, gain), random(.16, .47));
    }
    box(x - 1.67, 6, -6.04, .3, 13, .38, coal);
    box(x - 1.67, 6, -5.83, .38, 13, .082, 0x393f36);
    box(x - 1.82, 6, -5.76, .038, 13, .04, oxide);
    for (let y = .2; y < 10; y += 2) {
      box(x - 1.67, y, -5.8, .43, .31, .2, 0x343a32);
      for (const dx of [-1.81, -1.53]) box(x + dx, y, -5.68, .065, .065, .08, oxide);
    }
  }
  for (const x of [-6.6, -4.8, -2.75, -2.44, -2.24, -.04, 4.7, 4.95, 7.6]) {
    const r = random(.055, .145);
    rod(point(x, 0, -5.47), point(x, 13, -5.47), r, x < -2.5 ? steel : oxide);
    for (let y = .62; y < 12; y += 2.31) {
      rod(point(x, y, -5.47), point(x, y + .12, -5.47), r * 1.41, 0x242a27);
      box(x, y + .07, -5.8, r, .1, .58, steel);
    }
  }
  for (const x of [-2.51, -1.71]) box(x, 6, -4.98, .072, 12, .12, oxide);
  for (let y = .19; y < 12; y += .36) box(-2.11, y, -4.97, .78, .05, .051, steel);
  for (const y of [2.87, 6.98]) {
    box(-1.53, y, -5.27, 2.45, .18, 1.61, coal);
    for (let i = 0; i < 16; i++) box(-2.66 + i * .15, y + .1, -5.26, .075, .024, 1.6, steel);
    for (const x of [-2.66, -.43]) {
      box(x, y + .53, -4.51, .052, 1.03, .052, oxide);
      rod(point(x, y - .88, -6), point(x, y, -4.52), .066, steel);
    }
    for (const h of [.54, 1.02]) {
      const joint = point(-1.6, y + h, -4.51);
      rod(point(-2.66, y + h, -4.51), joint, .024, oxide);
      rod(joint, point(-.84, y + h - .46, -4.16), .024, oxide);
    }
  }

  // Side wall, buttresses and the crane beam disappearing into the canopy.
  box(-6.27, 5, 2, .4, 16, 19, 0x243531);
  for (let z = -5; z <= 10; z += 2.72) {
    box(-5.83, 5.7, z, .58, 12, .36, coal);
    for (const dz of [-.21, .21]) box(-5.83, 5.7, z + dz, .69, 12, .06, 0x544436);
    box(-5.47, 5.7, z, .046, 12, .045, 0x9b5f36);
    for (let y = .25; y < 11; y += 2.5) {
      box(-5.81, y, z, .81, .43, .61, 0x313a31);
      box(-5.39, y, z, .08, .34, .49, steel);
      for (const dz of [-.18, .18]) box(-5.32, y, z + dz, .065, .09, .09, oxide);
    }
    rod(point(-5.98, 2.4, z), point(-5.98, 6.3, z + 2.69), .13, steel);
  }
  for (let i = 0; i < 5; i++) {
    const z = -3.75 + i * .09;
    wire([[-5.7, 9, z], [-4.3, 6.32 - .2 * i, z], [-2, 5.99 - .4 * i, z], [-.6, 7.6, z]], .016 + i * .004, coal);
  }
  for (const x of [-1.83, -1.68, 2.04, 2.1]) {
    const z = x < 0 ? -2.27 : -4.9;
    wire([[x, 10, z], [x + .11, 5, z], [x - .13, 1.9, z], [x - .36, .2, z - .58]], .021, 0x302d21);
  }

  // Auxiliary switchgear and conduit in the near left corner.
  for (const [x, z, h] of [[-3.96, 4.29, .97], [-4.78, 3.72, .82], [-5.14, 4.6, 1.98]]) {
    box(x, h / 2, z, .75, h, .8, 0x667062);
    box(x + .385, .58 * h, z, .04, h * .64, .62, 0x26332f);
    for (let j = 0; j < 5; j++) box(x + .414, .37 * h + j * .072, z, .046, .037, .48, steel);
    box(x + .42, .8 * h, z + .12, .046, .076, .16, 0x985334);
    wire([[x, .24, z], [x, .12, z - .5], [x - .27, .06, z - 1.25], [x - 1, .16, z - 2.72]], .043, coal);
  }
  for (let i = 0; i < 4; i++) box(-2.22 + i * .48, .25, 3.32, .046, .5, .046, oxide);
  for (const h of [.2, .48]) box(-1.5, h, 3.32, 1.5, .035, .035, steel);
}

// Local X runs along the bridge from the near column to the far one.
const bridgeAngle = 1.04;
function bridgePoint(u, y, v) {
  return point(-5 + u * cos(bridgeAngle) + v * sin(bridgeAngle), y,
    1.8 - u * sin(bridgeAngle) + v * cos(bridgeAngle));
}

function repairBay({ box, rod, wire }) {
  const iron = 0x434d49, deep = 0x202f30, rust = 0x895438;
  const ochre = 0xe49b39, lip = 0xac9a75;
  const plate = (u, y, v, w, h, d, color) => {
    const p = bridgePoint(u, y, v);
    box(p.x, p.y, p.z, w, h, d, color, bridgeAngle);
  };
  const brace = (a, b, r, color) => rod(bridgePoint(...a), bridgePoint(...b), r, color);
  const cable = (path, r, color) => wire(path.map(p => bridgePoint(...p).toArray()), r, color);

  for (const u of [-.39, 7.74]) {
    const inward = u < 0 ? 1 : -1;
    plate(u, .28, 0, .93, .56, .94, iron);
    plate(u, .58, 0, .97, .12, .99, rust);
    plate(u, 3.75, 0, .43, 6.4, .41, deep);
    for (const side of [-1, 1]) {
      plate(u + side * .244, 3.73, 0, .088, 6.42, .66, iron);
      plate(u + side * .247, 3.73, .339, .046, 6.42, .03, rust);
      for (const y of [1.38, 3.16, 5.74, 6.2]) {
        plate(u, y, 0, .67, .19, .7, iron);
        plate(u + side * .197, y, .361, .07, .073, .04, lip);
      }
    }
    plate(u, 6.34, 0, .84, .18, .92, deep);
    for (const z of [-.19, .19]) {
      brace([u, 5.38, z], [u + inward * 1.11, 6.42, z], .094, rust);
    }
    for (let i = 0; i < 6; i++) {
      brace([u - .195, .84 + i * .25, .236], [u + .195, .97 + i * .25, .236], .063, ochre);
    }
    plate(u, 2.38, .29, .43, .28, .115, rust);
    plate(u, 2.38, .357, .33, .144, .04, 0xe0cb91);
  }

  // Riveted, chipped box girder and the crane's exposed rail.
  plate(3.87, 6.77, 0, 8.51, .62, .49, 0xad6431);
  for (const h of [6.43, 7.11]) {
    plate(3.87, h, 0, 8.59, .108, .73, deep);
    plate(3.87, h + .039, .344, 8.59, .042, .09, lip);
  }
  plate(3.87, 7.23, 0, 8.48, .13, .14, iron);
  for (let i = 0; i < 14; i++) {
    const u = -.21 + i * .626;
    plate(u, 6.77, .285, .064, .57, .108, iron);
    for (const h of [6.57, 6.985]) plate(u, h, .342, .044, .047, .032, lip);
    if (i % 4 !== 1) plate(u + .28, 6.845, .254, .44, .084, .025, ochre);
  }
  cable([[.29, 6.44, .11], [1.74, 6.08, .18], [3.14, 6.44, .12], [4.76, 6.01, .09], [6.24, 6.52, .14]], .028, deep);
  cable([[.29, 6.44, .22], [1.97, 6.22, .31], [3.14, 6.44, .22], [4.39, 6.21, .26], [6.24, 6.52, .21]], .018, 0x171d19);

  const trolley = 6.16;
  plate(trolley, 6.89, .41, 1.23, .58, .49, iron);
  plate(trolley, 6.33, .44, .81, .59, .52, ochre);
  for (let i = -1; i <= 1; i++) {
    brace([trolley + i * .223 - .097, 6.13, .708], [trolley + i * .223 + .097, 6.53, .708], .053, deep);
  }
  for (const offset of [-.36, .36]) {
    brace([trolley + offset, 6.95, .59], [trolley + offset, 6.95, .74], .18, deep);
    brace([trolley + offset, 6.95, .74], [trolley + offset, 6.95, .79], .09, lip);
  }
  for (const side of [-1, 1]) {
    brace([trolley + side * .168, 6.18, .49], [trolley + side * .116, 4.41, .49], .031, 0xbdb699);
  }
  plate(trolley, 4.36, .49, .43, .41, .33, ochre);
  for (const dx of [-.12, .044]) {
    brace([trolley + dx, 4.19, .66], [trolley + dx + .086, 4.52, .66], .044, deep);
  }
  cable([[trolley, 4.23, .49], [trolley, 4.03, .49], [trolley + .145, 3.86, .49],
    [trolley + .064, 3.7, .49], [trolley - .134, 3.71, .49], [trolley - .19, 3.84, .49]], .049, lip);

  // Broken corrugated sheets stop short of the gap above the robot.
  for (let i = 0; i < 29; i++) {
    if (i === 6 || (i >= 10 && i < 18) || i === 24) continue;
    const u = -.5 + i * .308;
    const length = 1.58 + .58 * sin(i * 13.17) + .31 * cos(i * 5.6);
    plate(u, 7.46, length / 2 - 1.94, .307, .09, length, i % 3 === 0 ? rust : iron);
    plate(u - .118, 7.527, length / 2 - 1.94, .042, .069, length, lip);
  }
  for (const v of [-1.86, -.31]) plate(3.87, 7.339, v, 8.88, .162, .15, deep);
  for (const u of [0, 3.15, 7.74]) {
    plate(u, 7.33, -2.16, .18, .16, 4.93, iron);
    brace([u, 7.37, -.3], [u, 8.69, -3.73], .093, rust);
    brace([u, 7.31, -1.86], [u, 7.99, -1.86], .079, deep);
  }

  // Paint the bay number as a stencil, legible at the internal resolution.
  plate(7.74, 4.89, .385, 1.34, 1.12, .106, rust);
  plate(7.74, 4.89, .454, 1.24, 1.015, .041, deep);
  forEachBayPixel((col, row) => {
    plate(7.74 + (col - 4) * .113, 4.89 + (3 - row) * .117,
      .482, .114, .118, .017, (col + row) % 7 === 0 ? 0xb89c69 : 0xefdfae);
  });
}

function substation({ box, rod, wire }) {
  const ivory = 0xc4b992, iron = 0x3a4139, black = 0x1e2827;
  const rust = 0x86553a;
  // The taller cabinet carries the open parts bin.
  const supplyX = 2.21, supplyZ = -2.91;
  const lid = 2.29;
  for (const [x, z, height] of [[supplyX, supplyZ, lid], [supplyX - .3, supplyZ - 1.17, 1.91]]) {
    box(x, height / 2, z, .98, height, 1.08, ivory);
    box(x, .091, z, 1.04, .18, 1.11, iron);
    box(x + .493, height * .53, z, .025, height * .86, .958, iron);
    box(x + .516, height * .53, z, .033, height * .848, .925, 0xb4ab8b);
    for (let i = 0; i < 5; i++) {
      box(x + .542, height * .826 - .103 * i, z, .044, .047, .771, iron);
      box(x + .564, height * .844 - .103 * i, z, .049, .025, .787, ivory);
    }
    box(x + .544, .332, z + .31, .031, .154, .062, rust);
    for (const dz of [-.41, .41]) {
      box(x + .55, .23, z + dz, .024, .04, .041, black);
      box(x + .55, height - .18, z + dz, .024, .04, .041, black);
    }
    box(x - .15, height - .1, z + .547, .51, .116, .039, iron);
    for (let j = 0; j < 5; j++) box(x - .3 + j * .08, height - .1, z + .572, .048, .04, .02, rust);
  }
  const bin = (x, y, z) => point(supplyX + x, lid + y, supplyZ + z);
  box(supplyX, lid + .045, supplyZ, .89, .09, .96, black);
  for (const s of [-1, 1]) {
    box(supplyX + s * .42, lid + .22, supplyZ, .055, .384, .95, 0x545a4d);
    box(supplyX, lid + .22, supplyZ + s * .45, .89, .384, .059, iron);
    box(supplyX + s * .42, lid + .415, supplyZ, .079, .051, .97, rust);
    box(supplyX, lid + .415, supplyZ + s * .45, .89, .051, .075, 0xa0714a);
    box(supplyX + s * .342, lid + .228, supplyZ + .483, .042, .366, .02, 0x727460);
  }
  box(supplyX, lid + .275, supplyZ + .483, .313, .088, .023, black);
  // Broken tubes and an axle project above the rim, even at pixel scale.
  for (const [x, z, dx, height, radius] of [[-.13, .14, -.33, .91, .102], [.08, -.24, .28, .78, .134], [0, .13, .23, .657, .079]]) {
    const base = bin(x, .132, z), top = bin(x + dx, height, z + .15);
    rod(base, top, radius, 0x797c70);
    rod(top.clone().lerp(base, .137), top, radius * 1.17, 0x9c967f);
    rod(top, top.clone().lerp(base, -.018), radius * .81, black);
  }
  rod(bin(-.316, .15, -.32), bin(.046, .99, -.304), .045, rust);
  rod(bin(-.026, .822, -.304), bin(.018, .926, -.304), .126, 0x8d6240);
  box(supplyX - .134, lid + .48, supplyZ - .16, .44, .068, .338, rust, .51);
  box(supplyX + .016, lid + .42, supplyZ + .197, .453, .089, .189, 0x646658, -.42);
  for (let i = 0; i < 3; i++) {
    const z = supplyZ - .92 - i * .25;
    wire([[supplyX - .64, 1.3, z], [supplyX - 1, 1.51, z], [supplyX - 1.21, 1, z],
      [supplyX - .83, .13, z + 1.14], [1.14, .12, 1.24]], .047, black);
  }
  // Foreground girder and the tracks' rolling shutter on wide displays.
  const x = -4.37, z = 4.93;
  box(x, 5, z, .45, 12, .29, iron);
  for (const dz of [-.19, .19]) box(x, 5, z + dz, .57, 12, .11, 0x6d4833);
  for (let j = 0; j < 10; j++) {
    box(x + .284, .21 + j, z + .18, .064, .08, .08, 0xa76a3b);
    box(x, .215 + j, z + .251, .27, .034, .038, rust);
  }
  const shutterX = 4.67 + PLATFORM_EXTENSION;
  for (const cx of [shutterX - 1.54, shutterX + 1.54]) {
    box(cx, 3.12, -5.1, .28, 6.4, .43, iron);
    box(cx, 3.12, -4.87, .12, 6.4, .07, rust);
    for (let y = .2; y < 1.82; y += .26) box(cx, y, -4.81, .122, .11, .046, 0xd6ad58);
  }
  for (let i = 0; i < 36; i++) {
    const y = -.47 + i * .18;
    box(shutterX, y, -5.18, 2.91, .163, .13, 0x405049);
    if (i >= 11 && i <= 19) {
      const dx = .43 + Math.abs(i - 15) * .18;
      for (const side of [-1, 1]) box(shutterX + side * dx, y, -5.106, .32, .161, .02,
        i % 5 ? 0xa38e5a : 0x696143);
    }
  }
  box(shutterX, 5.98, -5.01, 3.56, .46, .6, iron);
  box(shutterX, 1.03, -5, 2.87, .2, .23, 0x896341);
  for (const cx of rails) rod(point(cx, -.16, -4.07), point(cx, .66, -4.76), .13, iron);
}

function meadow(scene, random, splats, stone) {
  const blades = [];
  const palette = [0x66733a, 0x879043, 0xc2ae5e, 0x8f8139, 0x62662a, 0xa9a04a];
  for (let i = 0; i < 3700; i++) {
    const x = random(-5.8, 3.3), z = random(-6.1, 7.5);
    const right = x > .5 && z < .41 && x + z * -.48 > 1.77;
    const left = x < .91 && z > (x < -.62 ? 3.49 : 2.6);
    if (!(left || right || z < -4.38 || x < -5.1 || (x > 3.08 && z > 2.7))) continue;
    const height = random(.19, .78) * (1 + .3 * sin(3 * x - z) + .22 * cos(4.1 * z))
      * (left && x < -1 && z < 4.18 ? .41 : 1);
    const sun = right && z > -3.72 ? 1.57 : .36;
    const seed = random(0, 1) < .13;
    const shade = pigment(palette[Math.floor(random(0, palette.length))], random(.7, 1.38) * sun);
    for (let k = 0; k < 12; k++) {
      const a = random(0, 2 * PI), r = random(.01, .17);
      const dx = r * cos(a), dz = r * sin(a);
      const h = height * random(.46, 1.15);
      blades.push([x + dx, z + dz, h, dx * 1.53, dz * 1.5, random(.012, .036), shade]);
      if (seed && k === 0) {
        stone(x + dx * 2.55, h, z + dz * 2.5, .022, .074, .022,
          pigment(i % 2 ? 0xefce84 : 0xbd7239, sun));
      }
    }
    splats.add(x, .09, z, .19, .14, .16, 0, 0, pigment(0x373911, sun), .55);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -1, 0, 0, 1, 0, 0, -.64, .58, 0, .64, .58, 0, 0, 1, 0,
  ], 3));
  geometry.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(
    Array.from({ length: 5 }, () => [.42, .78, .46]).flat(), 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute([
    .09, .1, .06, .08, .09, .06, .73, .8, .68, .75, .8, .7, 1.62, 1.58, 1.42,
  ], 3));
  const lean = new Float32Array(blades.length * 2);
  geometry.setAttribute('lean', new THREE.InstancedBufferAttribute(lean, 2));
  const wind = { value: 0 };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = shader => {
    shader.uniforms.wind = wind;
    shader.vertexShader = 'uniform float wind; attribute vec2 lean;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        vec3 transformed = position;
        vec2 base = instanceMatrix[3].xz;
        float wave = .029 * sin(2.1*wind + base.x*2.4 + base.y) + .014*sin(wind*3.+base.y*5.);
        vec2 offset = lean + vec2(wave, -.012);
        transformed.xz += vec2(dot(offset,vec2(.79,-.612)),dot(offset,vec2(.612,.79)))
          * position.y * position.y / vec2(instanceMatrix[0].x/.79,1.);
      `);
  };
  const grass = new THREE.InstancedMesh(geometry, material, blades.length);
  const dummy = new THREE.Object3D();
  dummy.rotation.y = .659;
  blades.forEach(([x, z, h, dx, dz, w, shade], i) => {
    dummy.position.set(x, -.01, z);
    dummy.scale.set(w, h, 1);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
    grass.setColorAt(i, shade);
    lean.set([dx, dz], i * 2);
  });
  grass.receiveShadow = true;
  scene.add(grass);
  return wind;
}

function canopy(scene, random, splats, rod) {
  const leaves = [];
  const palette = [0x4c642e, 0x203d2a, 0x505f24, 0x879646, 0x627232, 0x2c4d32];
  function spray(x, y, z, size, light) {
    const tint = pigment(palette[Math.floor(random(0, palette.length))], light);
    splats.add(x, y, z, size * .62, size * .48, size * .57, random(-1, 1),
      random(-1, 1), tint.clone().multiplyScalar(.32), .81);
    for (let i = 0; i < 9; i++) {
      const a = random(0, PI * 2);
      const dx = size * cos(a), dy = size * sin(a) * .77;
      const s = size * random(.26, .68);
      leaves.push([x + dx, y + dy, z + random(-size, size), s, a, tint.clone().multiplyScalar(random(.56, 1.5))]);
    }
  }
  function trail(x, top, z, length, light) {
    let start = point(x, top, z);
    const phase = random(0, 6.28);
    for (let d = 0; d < length; d += .125) {
      const pos = point(x + .102 * sin(d * 3 + phase), top - d, z + .097 * cos(d * 4 + phase));
      rod(start, pos, .014, 0x3c4021);
      start = pos;
      const size = random(.068, .22) * (1.08 - .62 * d / length);
      spray(pos.x, pos.y, pos.z, size, light);
    }
  }
  // Attach the vines to the back lip of the girder rather than leaving
  // the trolley, the hoist or the raised head behind a curtain of leaves.
  for (let i = 0; i < 82; i++) {
    const u = i < 53 ? random(-.43, 2.51) : random(3.42, 5.57);
    const anchor = bridgePoint(u, 6.58, 0);
    const x = anchor.x + random(-.43, .18);
    const z = anchor.z + random(-.36, .29);
    const length = random(.31, 1.18) + (u < 1.51 ? random(.32, 1.73) : .24 * cos(u * 5.));
    trail(x, anchor.y, z, length, random(.27, 1.12));
  }
  for (let i = 0; i < 59; i++) {
    trail(random(-2, 10), random(6.1, 10), -5.5, random(.6, 4.22), random(.19, .63));
  }
  for (let i = 0; i < 235; i++) {
    const z = random(-6.02, 9);
    spray(-5.91, random(.29, 7.87), z, random(.06, .27), .27);
    spray(random(-1.2, 3.3), random(.1, 1.09), -5.35, random(.08, .24), .24);
  }
  for (const [x, z, length] of [[-4.42, 1.16, 3.55], [-4.27, 1.26, 3.11],
    [-4.15, 1.18, 2.54], [-4.01, 1.2, 2.12], [-3.83, 1.01, 1.97],
    [-2.91, -.39, 1.44], [-2.61, -.49, 1.8], [1.04, -5.04, 4.57]]) {
    trail(x, 7.47, z, length, 1.24);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0, -.36, 0, -.82, .13, 0, -.6, .64, 0, 0, 1.11, -.22, .64, .64, 0, .83, .13, 0, 0, .34, .32,
  ], 3));
  geometry.setIndex([0, 6, 1, 1, 6, 2, 2, 6, 3, 3, 6, 4, 4, 6, 5, 5, 6, 0]);
  geometry.computeVertexNormals();
  const foliage = new THREE.InstancedMesh(geometry,
    new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), leaves.length);
  const dummy = new THREE.Object3D();
  leaves.forEach(([x, y, z, s, a, tint], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(random(-1, .41), random(-.45, 1.47), a - 1.57);
    dummy.scale.set(s * .71, s * 1.33, s);
    dummy.updateMatrix();
    foliage.setMatrixAt(i, dummy.matrix);
    foliage.setColorAt(i, tint);
  });
  foliage.receiveShadow = true;
  foliage.castShadow = true;
  scene.add(foliage);
}

function dust(scene, random) {
  const centers = [];
  for (let i = 0; i < 106; i++) {
    centers.push(random(-4, 5), random(.6, 8.1), random(-5, 4));
  }
  const geometry = new THREE.BufferGeometry();
  const coords = new THREE.Float32BufferAttribute(centers, 3);
  geometry.setAttribute('position', coords);
  const motes = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xffe9ab, size: 1, sizeAttenuation: false, transparent: true, opacity: .23, depthWrite: false,
  }));
  scene.add(motes);
  return t => {
    for (let i = 0; i < centers.length; i += 3) {
      coords.array[i] = centers[i] + .29 * sin(i + t * .33);
      coords.array[i + 1] = centers[i + 1] + .57 * cos(i * 3.43 + t * .27);
    }
    coords.needsUpdate = true;
  };
}

// Broken roof above the camera's crop. The gaps admit one thin band of
// afternoon sun across the armor and a larger one over the platform.
function skylight(scene) {
  const material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const roof = new THREE.Group();
  roof.position.set(9, 14, 7);
  roof.rotation.y = .6588;
  const shape = new THREE.BoxGeometry();
  function panel(u, v, width, depth, turn = 0) {
    const beam = new THREE.Mesh(shape, material);
    beam.position.set(u, 0, v);
    beam.scale.set(width, .08, depth);
    beam.rotation.y = turn;
    beam.castShadow = true;
    roof.add(beam);
  }
  // A split between sheets catches the bracing arm and the planted fingers.
  panel(-8.97, -1.5, 8.4, 20, .075);
  panel(-3.655, -1.5, 1.33, 20, .075);
  panel(-4.5, -7.3, 1.2, 6.3);
  panel(-4.5, 4.4, 1.2, 7.7);
  panel(-1.36, -5.06, 1.72, 9.68, .015);
  panel(-1.78, 4.63, 3.35, 5.7, -.2);
  panel(1, -10.1, 20, 8.7);
  panel(8.47, -2.3, 6.4, 12, -.24);
  panel(1.1, -2.47, 11, .16, .34);
  panel(4.95, .42, .21, 12, -.39);
  panel(2, 7.45, 16, 4.5, .09);
  scene.add(roof);
}

export function createHangar(scene, camera) {
  let seed = 82307;
  const random = (lo, hi) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return lo + (hi - lo) * seed / 4294967296;
  };
  const splats = createSplats(camera);
  const parts = architecture(scene);
  skylight(scene);
  depot(parts, splats, random);
  repairBay(parts);
  substation(parts);
  canopy(scene, random, splats, parts.rod);
  const wind = meadow(scene, random, splats, parts.stone);
  parts.build();
  // Long, faint volumes follow the light shafts over the sunlit grass.
  for (let i = 0; i < 14; i++) {
    const x = random(2.63, 4.56), z = random(-3.2, -.75);
    splats.add(x, 1.95, z, random(.076, .34), 1.27, .19, -.28, -.62,
      pigment(0xffdc9e), random(.008, .025));
  }
  scene.add(splats.build());
  const drift = dust(scene, random);
  const wildlife = createWildlife(scene);
  return (time, reduced) => {
    wind.value = reduced ? 0 : time;
    drift(reduced ? 0 : time);
    wildlife(time, reduced);
  };
}
