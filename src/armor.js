import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { forEachBayPixel } from './bay.js';

export const COL = {
  armor: 0x6f72ad, armorDark: 0x353855, armorLight: 0x888ac2,
  gold: 0xffb62e, vermilion: 0xcc481d, ivory: 0xe6dece,
  rust: 0x7a4a2a, metal: 0x454854, frame: 0x2c2f30,
  visorOff: 0x0e3133, visorOn: 0x31ffc1,
};
const { armor: enamel, armorLight: slate, ivory, gold, metal: iron } = COL;
const dark = 0x181b26, brass = 0x9d663e, edge = 0x91907a, graphite = 0x38363b;
const vec = (x, y, z) => new THREE.Vector3(x, y, z);

// Object-space chips stay on the plates when a joint rotates.
export function chippedPaint(shader) {
  shader.vertexShader = 'varying vec3 plate;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\nplate = position;');
  shader.fragmentShader = `
    varying vec3 plate;
    float stain(vec3 p) {
      p = fract(p * vec3(.1031,.1030,.0973));
      p += dot(p,p.yxz + 33.33);
      return fract((p.x+p.y)*p.z);
    }
  ` + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    float fleck = stain(floor(plate * 72.));
    float scale = stain(floor(plate * vec3(13.,25.,14.)));
    diffuseColor.rgb *= .7 + .41 * fleck + .23 * scale;
    diffuseColor.rgb *= mix(vec3(1.), vec3(.56,.27,.14), smoothstep(1.53,1.85,fleck+scale));
  `);
}

function limbArmor(part, legs, arms) {
  const rim = 0xa7a9ac, oil = 0x292b32, glove = 0x626474;
  function hinge(parent, y, size, width) {
    part(parent, 1, oil, 0, y, 0, size, size, width, 0, Math.PI / 2);
    for (const sign of [-1, 1]) {
      for (const [scale, offset, tint] of [[.85, .01, edge], [.68, .036, iron], [.39, .058, brass], [.18, .07, dark]]) {
        part(parent, 1, tint, sign * (width / 2 + offset), y, 0, size * scale, size * scale, .037, 0, Math.PI / 2);
      }
    }
  }
  for (const { hip, knee, ankle, foot, raised, thigh, shin } of legs) {
    // Both segments run along local -Y, with joint positions in chassis space.
    part(hip, 0, iron, 0, -thigh * .5, 0, .47, thigh, .48);
    part(hip, 0, enamel, 0, -thigh * .47, .03, .654, thigh * .62, .605);
    part(hip, 0, slate, 0, -thigh * .51, .278, .496, thigh * .54, .195);
    part(hip, 2, COL.armorDark, 0, -thigh * .64, .377, .41, .074, .023);
    for (const s of [-1, 1]) {
      part(hip, 1, rim, s * .26, -thigh * .68, -.13, .087, .087, thigh * .52, Math.PI / 2);
    }
    hinge(knee, 0, .508, .656);
    if (!raised) {
      part(knee, 0, rim, .254, -shin * .53, .086, .134, shin * .563, .265);
      part(knee, 0, brass, .264, -shin * .68, .09, .143, .086, .293);
    }
    part(knee, 0, iron, 0, -shin * .53, 0, .452, shin * .93, .42);
    part(knee, 0, enamel, 0, -shin * .57, .029, .587, shin * .59, .51);
    part(knee, 0, slate, 0, -shin * .53, .238, .462, shin * .58, .177);
    const {x, y, z} = knee.position;
    // Keep the load faces horizontal: a flat kneepad below, a hand rest above.
    part(knee.parent, 0, enamel, x, y, z + .128, .682, .54, .565);
    part(knee.parent, 0, raised ? slate : iron, x, y + (raised ? .266 : -.266), z, .647, .138, .61);
    part(knee.parent, 0, slate, x, y, z + .387, .449, .29, .108);
    part(knee.parent, 2, gold, x, y - .064, z + .447, .426, .046, .018);
    hinge(ankle, 0, .292, .435);
    if (raised) {
      part(foot, 0, oil, 0, .082, .19, .711, .164, 1.032);
      part(foot, 0, enamel, 0, .214, .206, .67, .216, .975);
      part(foot, 0, ivory, 0, .241, .481, .656, .202, .414, .17);
      for (const dx of [-.229, 0, .229]) {
        part(foot, 0, iron, dx, .107, .689, .193, .142, .11);
      }
    } else {
      part(foot, 0, iron, 0, .264, -.139, .568, .49, .403);
      part(foot, 0, enamel, 0, .287, -.265, .607, .52, .301, -.19);
      part(foot, 0, oil, 0, .068, -.226, .639, .136, .463);
    }
  }

  for (const { upper, elbow, hand, side, upperLength, foreLength } of arms) {
    const planted = side < 0;
    part(upper, 0, oil, 0, -upperLength / 2, 0, .36, upperLength, .374);
    part(upper, 0, enamel, 0, -.48, 0, .528, .68, .565);
    part(upper, 0, slate, 0, -.46, .229, .313, .582, .17);
    part(upper, 2, brass, 0, -.803, 0, .531, .078, .521);
    for (const s of [-1, 1]) {
      part(upper, 1, rim, s * .207, -.92, .109, .095, .095, .576, Math.PI / 2);
      part(upper, 1, iron, s * .207, -.741, .109, .139, .139, .36, Math.PI / 2);
    }
    hinge(elbow, 0, .446, .488);
    part(elbow, 0, oil, 0, -foreLength * .54, 0, .321, foreLength * .92, .364);
    part(elbow, 0, enamel, 0, -.692, 0, .548, .941, .572);
    part(elbow, 0, slate, 0, -.68, .224, .469, .848, .218);
    part(elbow, 0, enamel, side * .225, -.714, .022, .153, .824, .449);
    part(elbow, 2, enamel, -.112, -.652, .337, .053, .705, .028);
    for (let i = 0; i < 3; i++) part(elbow, 2, dark, .106, -.451 - .073 * i, .339, .165, .039, .022);
    part(elbow, 0, COL.armorDark, 0, -1.095, 0, .532, .11, .578);
    part(elbow, 1, rim, 0, -1.226, 0, .388, .388, .199, Math.PI / 2);
    part(elbow, 0, iron, 0, -1.334, 0, .445, .107, .428);
    hinge(hand, 0, .257, .342);
    part(hand, 0, oil, 0, -.077, .162, .497, .206, .427);
    part(hand, 0, glove, 0, .027, .159, .466, .139, .379);
    part(hand, 2, gold, 0, .096, .207, .311, .015, .054);
    for (let i = 0; i < 4; i++) {
      const dx = (i - 1.5) * .126;
      const tip = .638 - .038 * Math.abs(i - 1.5);
      part(hand, 0, iron, dx, -.1, .43, .105, .149, .256);
      part(hand, 0, rim, dx, -.038, .43, .098, .092, .188);
      if (planted) {
        part(hand, 0, glove, dx * 1.18, -.117, tip, .099, .126, .185, 0, dx);
      } else {
        part(hand, 0, glove, dx, -.183, .619, .098, .106, .253, 1.1);
        part(hand, 0, iron, dx, -.345, .684, .097, .105, .196, 1.59);
      }
    }
    part(hand, 0, iron, -side * .27, -.081, .165, .177, .16, .225, 0, -side * .69);
    part(hand, 0, rim, -side * .358, -.114, .298, .119, .132, .227, 0, -side * .38);
  }
}

function helmet(head, part, paint) {
  // Loft chamfered cross-sections from the nape to the brow. Separate
  // triangle vertices keep the planes crisp under the moving highlights.
  function shell(color, sections) {
    const positions = [];
    const rings = sections.map(([z, w, bottom, top, bevel]) => [
      [-w + bevel, bottom, z], [w - bevel, bottom, z],
      [w, bottom + bevel, z], [w, top - bevel, z],
      [w - bevel, top, z], [-w + bevel, top, z],
      [-w, top - bevel, z], [-w, bottom + bevel, z],
    ]);
    for (let r = 1; r < rings.length; r++) {
      const a = rings[r - 1], b = rings[r];
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        positions.push(...a[i], ...a[j], ...b[j], ...a[i], ...b[j], ...b[i]);
      }
    }
    const back = rings[0], front = rings.at(-1);
    for (let i = 1; i < front.length - 1; i++) {
      positions.push(...front[0], ...front[i], ...front[i + 1], ...back[0], ...back[i + 1], ...back[i]);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    const material = paint.clone();
    material.onBeforeCompile = chippedPaint;
    material.color.setHex(color);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    head.add(mesh);
  }
  shell(ivory, [
    [-.49, .3, .14, .48, .105], [-.35, .465, .008, .62, .163],
    [-.156, .506, -.015, .66, .146], [.159, .49, .006, .642, .125],
    [.431, .381, .127, .467, .051],
  ]);
  shell(COL.armorDark, [
    [-.422, .198, .444, .59, .043], [-.212, .234, .571, .703, .027],
    [.148, .226, .55, .684, .029], [.459, .18, .417, .497, .017],
  ]);
  shell(enamel, [
    [-.402, .16, .533, .626, .026], [-.221, .192, .654, .742, .03],
    [.14, .188, .616, .719, .024], [.444, .145, .476, .539, .018],
  ]);
  shell(graphite, [
    [.103, .503, .076, .451, .058], [.445, .466, .081, .446, .05],
    [.606, .389, .113, .421, .028],
  ]);
  part(head, 0, iron, 0, .267, .601, .79, .074, .055);
  part(head, 0, iron, 0, .433, .522, .775, .049, .161, .116);
  part(head, 0, dark, 0, .014, .347, .377, .228, .285, -.31);
  for (const s of [-1, 1]) {
    part(head, 0, ivory, s * .283, .03, .319, .215, .15, .38, -.22, -s * .23, s * .29);
    part(head, 0, ivory, s * .112, -.004, .508, .304, .088, .144, -.18, s * .11, s * .765);
    part(head, 0, ivory, s * .396, .069, .196, .131, .118, .45, .057, -s * .2, s * .38);
    part(head, 2, dark, s * .499, .238, .134, .029, .293, .045, .135, s * .1);
    part(head, 0, iron, s * .486, .244, .034, .057, .312, .122, .135);
    part(head, 1, dark, s * .49, .211, -.107, .148, .148, .051, 0, Math.PI / 2);
    part(head, 1, edge, s * .512, .211, -.107, .071, .071, .019, 0, Math.PI / 2);
  }

  // Receiver above the numbered shoulder. The visor faces local +Z.
  const trim = 0x93989f;
  part(head, 0, graphite, -.584, .411, -.012, .248, .351, .623, -.1);
  part(head, 0, iron, -.71, .412, -.022, .037, .247, .47, -.1);
  part(head, 0, trim, -.584, .39, .303, .193, .245, .038);
  part(head, 0, dark, -.584, .39, .329, .137, .189, .025);
  part(head, 0, iron, -.584, .379, .349, .093, .12, .038);
  part(head, 2, trim, -.603, .59, .069, .154, .013, .337, -.1);
  part(head, 2, dark, -.603, .597, .069, .071, .015, .253, -.1);
  // The shaft runs aft along the outside of the receiver, not out from the temple.
  const pivot = vec(-.73, .345, -.02);
  part(head, 1, dark, pivot.x, pivot.y, pivot.z, .165, .165, .088, 0, Math.PI / 2);
  part(head, 1, trim, pivot.x - .046, pivot.y, pivot.z, .123, .123, .023, 0, Math.PI / 2);
  part(head, 1, graphite, pivot.x - .061, pivot.y, pivot.z, .066, .066, .018, 0, Math.PI / 2);
  const mast = new THREE.Group();
  mast.position.set(pivot.x - .05, pivot.y, pivot.z - .045);
  mast.quaternion.setFromUnitVectors(vec(0, 0, 1), vec(-.084, .018, -1).normalize());
  head.add(mast);
  part(mast, 1, iron, 0, 0, .113, .101, .101, .17);
  part(mast, 1, trim, 0, 0, .193, .108, .108, .039);
  const tip = .5, stem = tip - .2;
  part(mast, 1, graphite, 0, 0, tip - stem / 2, .074, .074, stem);
  part(mast, 1, 0xc8cbd4, .012, .031, tip - stem / 2, .035, .035, stem);
  part(mast, 1, trim, 0, 0, tip, .089, .089, .082);
}

export function fitArmor(scene, { head, torso, shoulderL, shoulderR, pelvis, legs, arms }, cableEnds) {
  const paint = new THREE.MeshStandardMaterial({ flatShading: true, roughness: .84 });
  paint.onBeforeCompile = chippedPaint;
  const shapes = [
    new RoundedBoxGeometry(1, 1, 1, 1, .16),
    new THREE.CylinderGeometry(.5, .5, 1, 12).rotateX(Math.PI / 2),
    new THREE.BoxGeometry(),
  ];
  const batches = new Map();
  function part(parent, type, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!batches.has(parent)) batches.set(parent, [[], [], []]);
    const matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
    matrix.scale(vec(w, h, d)).setPosition(x, y, z);
    batches.get(parent)[type].push([matrix, new THREE.Color(color)]);
  }
  helmet(head, part, paint);
  for (const s of [-1, 1]) {
    // A heavy split cuirass, with hazard stripes and a vent at the waist.
    part(torso, 0, enamel, s * .545, 1.15, .42, .63, .72, .76, -.33, s * .32, s * .1);
    part(torso, 0, gold, s * .536, 1.303, .676, .502, .292, .372, -.33, s * .32, s * .29);
    part(torso, 0, gold, s * .377, 1.021, .895, .183, .675, .203, -.35, s * .32, -s * .71);
    part(torso, 0, dark, s * .538, 1.304, .86, .316, .094, .077, -.33, s * .32, s * .29);
    part(torso, 0, iron, s * .521, .495, .61, .42, .56, .254, .22, s * .3);
    part(torso, 1, brass, s * .63, 1.39, .82, .057, .057, .049);
    part(pelvis, 0, enamel, s * .626, .004, .226, .47, .69, .79, -.22, s * .12);
    for (let i = 0; i < 6; i++) part(torso, 2, dark, s * .498, .326 + i * .061, .76, .29, .031, .09, 0, s * .28);
    const side = s < 0 ? shoulderL : shoulderR;
    part(side, 0, enamel, s * .217, .204, -.012, .87, .73, 1.01, -.16, 0, s * -.23);
    part(side, 0, iron, s * .267, -.143, .002, .87, .14, 1.016, -.08, 0, s * -.23);
    part(side, 0, slate, s * .521, .297, -.051, .19, .58, .92, -.14, 0, s * -.26);
    if (s > 0) {
      for (let i = 0; i < 3; i++) part(side, 2, gold, .109 + .069 * i, .34, .491, .034, .18, .035, -.16, 0, -.39);
    }
    part(side, 1, dark, s * .379, -.453, 0, .411, .411, .48, 0, Math.PI * .5);
    part(side, 1, brass, s * .625, -.453, 0, .27, .27, .029, 0, Math.PI * .5);
    part(side, 0, iron, s * .303, .532, -.085, .43, .138, .743, -.22, 0, -s * .22);
    for (let k = 0; k < 5; k++) {
      part(side, 2, dark, s * .296, .586 + k * .021, -.24 + k * .09, .302, .049, .036, -.16, 0, -s * .22);
    }
    for (const dx of [-.145, .145]) {
      part(side, 1, edge, s * .28 + dx, .407, .503, .032, .032, .039);
    }
    part(pelvis, 1, brass, s * .49, .064, .664, .229, .229, .052);
    part(pelvis, 1, iron, s * .49, .064, .711, .148, .148, .056);
    const marker = new THREE.Mesh(new THREE.SphereGeometry(.038, 8, 6),
      new THREE.MeshBasicMaterial({color: 0xe18242}));
    marker.position.set(s * .092, .112, .512);
    side.add(marker);
  }
  // Sloped inset for the worn shoulder stencil.
  const panel = new THREE.Group();
  panel.position.set(-.296, .435, .503);
  panel.rotation.set(-.63, 0, .11);
  shoulderL.add(panel);
  part(panel, 0, COL.armorDark, 0, 0, -.062, .706, .483, .222);
  forEachBayPixel((col, row) => {
    part(panel, 2, 0xfff8e8, (col - 4) * .057, (3 - row) * .054, .053, .059, .056, .009);
  });

  for (let i = 0; i < 4; i++) part(pelvis, 0, i % 2 ? iron : dark, 0, .013 + .134 * i, .417, .816, .127, .359);
  part(torso, 0, dark, 0, 1.09, .615, .69, .92, .45, -.35);
  part(pelvis, 0, gold, 0, .018, .619, .362, .468, .173, -.19);
  part(pelvis, 2, iron, 0, .08, .707, .189, .039, .036, -.19);
  part(torso, 0, COL.vermilion, 0, 1.115, .755, .488, .611, .395, -.35);
  part(torso, 0, iron, 0, 1.323, .887, .283, .125, .063, -.35);
  part(torso, 2, dark, 0, 1.318, .918, .213, .067, .03, -.35);
  for (let i = 0; i < 3; i++) part(torso, 2, iron, .153, .94 + .063 * i, 1.034 - i * .023, .111, .028, .026, -.35);
  const light = new THREE.PointLight(COL.visorOn, 0, 2.68, 1.72);
  light.position.set(0, .22, .79);
  head.add(light);

  // Recesses behind the split cuirass and the lower lip of the cockpit.
  for (const s of [-1, 1]) {
    part(torso, 0, dark, s * .462, .919, .737, .398, .39, .177, -.27, s * .29);
    part(torso, 0, COL.armorDark, s * .647, .91, .737, .107, .468, .228, -.28, s * .31);
  }
  part(torso, 0, dark, 0, .687, .727, .596, .258, .164);
  limbArmor(part, legs, arms);
  for (const [parent, lists] of batches) {
    lists.forEach((list, type) => {
      if (!list.length) return;
      const inst = new THREE.InstancedMesh(shapes[type], paint, list.length);
      list.forEach(([matrix, color], i) => {
        inst.setMatrixAt(i, matrix);
        inst.setColorAt(i, color);
      });
      inst.castShadow = inst.receiveShadow = true;
      parent.add(inst);
    });
  }
  const cables = umbilicals(scene, pelvis.parent, torso, cableEnds);
  return (tension, level) => {
    light.intensity = level * .42;
    cables(tension);
  };
}

function umbilicals(scene, chassis, torso, cableEnds) {
  // Each line starts inside a seam and clears its lip before sagging under gravity.
  const lines = [
    { origin: vec(-.544, 1.028, .749), lip: vec(-.598, .947, 1.054), radius: .052 },
    { origin: vec(-.398, .844, .791), lip: vec(-.424, .779, 1.135), radius: .036 },
    { origin: vec(-.128, .719, .787), lip: vec(-.164, .67, 1.122), radius: .032 },
    { origin: vec(.096, .756, .778), lip: vec(.052, .728, 1.166), radius: .036 },
    { origin: vec(.501, .996, .761), lip: vec(.437, .969, 1.206), radius: .052 },
  ];
  const count = 32;
  const hoses = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 9, 1, true),
    new THREE.MeshStandardMaterial({ roughness: .59 }), count * lines.length);
  hoses.frustumCulled = false;
  hoses.castShadow = hoses.receiveShadow = true;
  scene.add(hoses);
  // The power lines run down the outside of the bundle. Offset each turn
  // towards the camera to keep the lines ordered as they approach the desk.
  const paths = lines.map((line, i) => {
    // Route the loom around the left panel before entering the front sockets.
    // Only the robot end moves: these points stay fixed relative to the desk.
    const anchor = cableEnds[i];
    const pedestal = anchor.parent;
    const side = pedestal.localToWorld(vec(-.362 - .059 * i, .425 - i * .072, .012));
    const corner = pedestal.localToWorld(vec(-.354 - .054 * i, .47 - i * .068, .848 + i * .055));
    const collar = anchor.localToWorld(vec(0, -.014 - i * .03, .113 + i * .048));
    const end = anchor.getWorldPosition(vec());
    const guide = chassis.localToWorld(vec(-.778 + .165 * i, 1.59, 1.91 + i * .074));
    const low = chassis.localToWorld(vec(-.515 + .091 * i, .128, 2.974 - .091 * i));
    const start = vec(), exit = vec(), bend = vec(), dip = vec();
    const path = new THREE.CatmullRomCurve3([start, exit, bend, dip, low, side, corner, collar, end]);
    for (let j = 0; j < count; j++) {
      const band = j === 28 || (i === 2 && j > 8 && j % 2);
      hoses.setColorAt(count * i + j, new THREE.Color(band ? edge : i === 4 ? 0x805136 : 0x505451));
    }
    return { ...line, path, start, exit, guide, low, bend, dip };
  });
  const up = vec(0, 1, 0), axis = vec(), a = vec(), b = vec();
  const segment = new THREE.Object3D();
  return tension => {
    paths.forEach(({ origin, lip, path, start, exit, guide, low, bend, dip, radius }, i) => {
      torso.localToWorld(start.copy(origin));
      torso.localToWorld(exit.copy(lip));
      bend.copy(guide);
      bend.y = exit.y - .12 - .135 * (1 - tension);
      dip.lerpVectors(bend, low, .64);
      dip.y += .27 * tension;
      dip.z += .16 * (1 - tension);
      a.copy(start);
      for (let j = 0; j < count; j++) {
        path.getPoint((j + 1) / count, b);
        axis.subVectors(b, a);
        segment.position.lerpVectors(a, b, .5);
        const r = j === 28 ? radius * 1.24 : radius;
        segment.scale.set(r, axis.length() + .018, r);
        segment.quaternion.setFromUnitVectors(up, axis.normalize());
        segment.updateMatrix();
        hoses.setMatrixAt(count * i + j, segment.matrix);
        a.copy(b);
      }
    });
    hoses.instanceMatrix.needsUpdate = true;
  };
}
