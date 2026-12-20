import * as THREE from 'three';
import { groundPoint } from './scene.js';
import { LOOP } from './sequence.js';

const { sin, cos, PI } = Math;
const ease = THREE.MathUtils.smoothstep;

function butterfly(scene, oval) {
  const body = new THREE.Group();
  body.scale.setScalar(1.18);
  scene.add(body);
  const ink = 0x392a28;
  oval(body, ink, 0, 0, 0, .022, .024, .116);
  const wings = [-1, 1].map(side => {
    const wing = new THREE.Group();
    body.add(wing);
    wing.scale.x = side;
    for (const [x, z, w, d, angle] of [[.093, .055, .124, .078, -.53], [.071, -.054, .085, .065, .29]]) {
      oval(wing, ink, x, 0, z, w, .011, d).rotation.y = angle;
      oval(wing, 0xffedaa, x * .91, 0, z, w * .82, .018, d * .81).rotation.y = angle;
    }
    oval(wing, ink, .15, .015, .083, .018, .007, .016);
    return wing;
  });

  const rest = groundPoint(-3.33, 3.46, .62);
  const tangent = new THREE.Vector3(), behind = new THREE.Vector3();
  let path, departure, duration, takeoff, landing;
  const heading = u => {
    // Look across a short stretch of the route to bank smoothly at tight bends.
    path.getPointAt(Math.max(0, u - .055), behind);
    path.getPointAt(Math.min(1, u + .055), tangent).sub(behind).normalize();
    return Math.atan2(tangent.x, tangent.z);
  };
  function plan(random) {
    departure = .8 + random() * 1.6;
    duration = 9 + random() * 3;
    // Stay over the foreground meadow. The shared perch hides the change of route.
    const point = (r, f) => groundPoint(r + (random() - .5) * .44,
      f + (random() - .5) * .42, .78 + random() * .38);
    const stops = [point(-4.34, 3.42), point(-3.92, 2.77), point(-2.96, 2.95),
      point(-2.34, 3.55), point(-2.82, 4.16)];
    if (random() < .5) stops.reverse();
    path = new THREE.CatmullRomCurve3([rest, ...stops, rest]);
    takeoff = heading(0);
    landing = heading(1);
  }
  function update(t, reduced) {
    const progress = reduced ? 0 : (t - departure) / duration;
    const flying = ease(progress, 0, .08) * (1 - ease(progress, .92, 1));
    const u = .5 * ease(progress, 0, .44) + .5 * ease(progress, .54, 1);
    path.getPointAt(u, body.position);
    body.position.y += flying * (.069 * sin(5.3 * t) + .032 * sin(8.1 * t));
    // Blend at the perch without wrapping the moving tangent across +/- PI.
    const turn = (u < .5 ? takeoff : landing) - .45;
    const yaw = heading(u) - (1 - flying) * Math.atan2(sin(turn), cos(turn));
    body.rotation.set(-.24 * flying * tangent.y, yaw, .22 * flying * sin(4 * t), 'YXZ');
    const glide = .5 + .5 * cos(3.4 * t);
    const flap = .82 + flying * (-.37 + (.35 + .36 * glide) * sin(32 * t + sin(7 * t)));
    wings[0].rotation.z = -flap;
    wings[1].rotation.z = flap;
  }
  return { plan, update };
}

function squirrel(scene, oval) {
  const root = new THREE.Group();
  scene.add(root);
  const head = new THREE.Group(), tail = new THREE.Group();
  root.add(head, tail);
  root.position.set(-2.59, 0, -4.55);
  root.rotation.y = .27;
  const fur = 0xa75028, cream = 0xf5cc95, dark = 0x26191a;
  oval(root, fur, 0, .016, -.04, .147, .255, .15);
  oval(root, fur, 0, .29, 0, .155, .262, .15);
  oval(root, cream, 0, .31, .084, .113, .19, .091);
  head.position.set(0, .53, .05);
  oval(head, 0xc96c35, 0, 0, 0, .175, .164, .158);
  oval(head, cream, 0, -.055, .113, .116, .083, .09);
  oval(head, dark, 0, -.023, .202, .039, .026, .025);
  for (const s of [-1, 1]) {
    oval(head, fur, s * .098, .142, -.02, .053, .102, .046).rotation.z = -s * .2;
    oval(head, dark, s * .11, .029, .125, .036, .043, .03);
    oval(root, fur, s * .104, .333, .153, .052, .078, .055).rotation.z = s * .48;
  }
  tail.position.set(.01, .11, -.103);
  oval(tail, 0x9f4721, .15, .118, -.043, .228, .106, .087).rotation.z = .56;
  oval(tail, fur, .302, .36, -.075, .135, .256, .122).rotation.z = -.23;
  oval(tail, 0xce8043, .265, .555, -.065, .101, .146, .099).rotation.z = .82;

  let start;
  return {
    plan(random) {
      start = 1.5 + random() * 9;
    },
    update(t, reduced) {
      const age = t - start;
      const rise = reduced ? 1.35 : .74;
      const lift = ease(age, 0, rise) * (1 - ease(age, 4 - rise, 4));
      root.visible = lift > 0;
      root.position.y = -.8 + lift * 1.04;
      head.rotation.y = reduced ? .19 : .53 - .84 * ease(age, 1.2, 1.7);
      head.rotation.z = reduced ? 0 : .16 * sin(age * 2.4);
      tail.rotation.z = reduced ? 0 : .13 * sin(age * 4.4) - .68 * (1 - lift);
    },
  };
}

export function createWildlife(scene, seed = Math.random() * 0x100000000) {
  const geometry = new THREE.SphereGeometry(1, 9, 7);
  const materials = new Map();
  function oval(parent, color, x, y, z, w, h, d) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({ color }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const flight = butterfly(scene, oval);
  const peek = squirrel(scene, oval);
  let previous = -1;
  return (time, reduced) => {
    const cycle = Math.floor(time / LOOP);
    if (cycle !== previous) {
      // Derive each visit from absolute time, independent of FPS and the foliage seed.
      let state = seed + Math.imul(cycle, 0x9e3779b9);
      const random = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 0x100000000;
      };
      flight.plan(random);
      peek.plan(random);
      previous = cycle;
    }
    flight.update(time % LOOP, reduced);
    peek.update(time % LOOP, reduced);
  };
}
