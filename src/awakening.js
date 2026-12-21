// the-last-signal — la llamada tras la explosión.
// Estética "Bahía 07": low-poly mate, píxel nítido, paleta oliva/crema/
// petróleo/naranja con acentos turquesa menta emisivos.
//
// Contrato:
//   import { createAwakening } from './awakening.js';
//   const update = createAwakening(scene,locker,grip,surveillance);
//   update(t, ambient, reduced, checkCamera);
// t = segundos narrativos [0,45] (determinista), ambient = segundos reales
// (micro-vida: respiración, parpadeos), reduced = bool.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createWalk, ankleOffset } from './walk.js';
import { bootStart, callTimes, lockerPull, release, shoePhase, unshoe } from './recovery.js';
import { clearPouch, createDressing, reach } from './dressing.js';
import { palette, uniform } from './palette.js';

/* ------------------------------ helpers base ------------------------------ */
function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: opts.rough ?? 0.92, metalness: opts.metal ?? 0.05,
    flatShading: opts.flat ?? true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.ei ?? 1,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}
function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const radius = Math.min(.072,Math.min(w,h,d)*.29);
  const m = new THREE.Mesh(radius < .015 ? new THREE.BoxGeometry(w,h,d) : new RoundedBoxGeometry(w,h,d,1,radius), material);
  m.position.set(x, y, z);
  return m;
}
function cyl(rt, rb, h, seg, material, x = 0, y = 0, z = 0, open = false) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), material);
  m.position.set(x, y, z);
  return m;
}
function hose(points, radius, material, seg = 24) {
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(c, seg, radius, 7, false), material);
}
function smooth(a, b, t) { // smoothstep clamped
  const s = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return s * s * (3 - 2 * s);
}
function lerp(a, b, s) { return a + (b - a) * s; }
function hash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// Textura canvas: texto estilo stencil (parche "MANTIS")
function textTexture(text, fg = '#e6dece', bg = '#2e5f6e') {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 32;
  const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 32);
  g.fillStyle = fg;
  g.font = 'bold 22px monospace';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 64, 17);
  const tx = new THREE.CanvasTexture(cv);
  tx.magFilter = THREE.NearestFilter;
  tx.minFilter = THREE.NearestFilter;
  return tx;
}

// Textura canvas: mancha de vapor suave
/* ================================= CHICA ================================= */
// Secciones elípticas de abajo hacia arriba: altura, radios X/Z y desplazamiento Z.
// Los perfiles comparten los pivotes del cuerpo y de la ropa de trabajo.
function profile(material, rings, sides = 10) {
  const vertices = [], triangles = [];
  rings.forEach(([y, rx, rz, z = 0], row) => {
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides;
      vertices.push(rx * Math.sin(a), y, z + rz * Math.cos(a));
      if (!row) continue;
      const current = row * sides + i;
      const next = row * sides + (i + 1) % sides;
      triangles.push(current - sides, next - sides, current, next - sides, next, current);
    }
  });
  const end = (rings.length - 1) * sides;
  for (let i = 1; i < sides - 1; i++) {
    triangles.push(0, i + 1, i, end, end + i, end + i + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

export function buildGirl(root) {
  const g = new THREE.Group(); // pies en y=0 local
  g.scale.setScalar(1.13);
  root.add(g);

  const skin = mat(palette.skin,{ emissive:0x6d4732 });
  const hairM = mat(0x23262e, { rough: 1, emissive:0x0a0c0f });
  const therm = mat(uniform.shirt, { rough: 1 });
  const thermSh = mat(0xb2b9ac);
  const graphite = mat(uniform.rubber);
  const bootM = mat(uniform.boot, { rough: 0.95 });
  const overM = mat(uniform.denim, { rough: 0.95 });
  const overD = mat(uniform.denimShadow);
  const beltM = mat(uniform.leather);
  const orangeM = mat(palette.orange);

  const hipY = .932;
  const shoulderY = .46;

  // --- piernas ---
  const legs = {};
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * .087, hipY, 0);
    g.add(hip);
    const thigh = profile(therm, [
      [-.461,.054,.057],[-.393,.064,.074],[-.158,.083,.093],[-.044,.092,.105],[.035,.082,.087]
    ]);
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -ankleOffset;
    hip.add(knee);
    const ankle = new THREE.Group();
    ankle.position.y = -ankleOffset;
    knee.add(ankle);
    const shin = profile(thermSh, [
      [-.463,.043,.046],[-.349,.043,.044],[-.152,.059,.066,-.014],
      [-.083,.056,.063,-.01],[.019,.053,.057]
    ]);
    shin.add(cyl(.052,.05,.042,9,therm,0,-.34,0));
    knee.add(shin);
    const sock = new THREE.Group();
    sock.add(box(.099,.088,.196,therm,0,-.0265,.037),
      new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),therm));
    ankle.add(sock);
    // La zapatilla queda en el suelo; el calcetín sigue al tobillo.
    const sneaker=new THREE.Group();
    sneaker.add(box(.12,.025,.221,graphite,0,-.058,.046),
      box(.118,.057,.221,thermSh,0,-.021,.046),
      box(.116,.058,.115,thermSh,0,.005,.095),
      box(.088,.012,.081,graphite,0,.01,-.012),
      box(.11,.044,.022,thermSh,0,.022,-.053));
    for(const edge of [-1,1]) sneaker.add(box(.019,.042,.105,thermSh,edge*.049,.022,-.006));
    for(const z of [.061,.094]) sneaker.add(box(.082,.01,.014,therm,0,.036,z));
    root.add(sneaker);
    // piezas del equipo (ocultas al inicio)
    const pant = profile(overM, [
      [-.473,.071,.074],[-.407,.087,.095],[-.23,.108,.117],[-.098,.109,.128],[.069,.091,.108]
    ]);
    pant.add(box(.045,.161,.144,overD,s*.102,-.199,.002),
      box(.056,.047,.155,overM,s*.106,-.154,.002));
    const shinO = profile(overD, [
      [-.416,.054,.06],[-.362,.062,.067],[-.256,.073,.076],[-.155,.077,.086,-.01],[.018,.073,.077]
    ]);
    // La caña pivota en el tobillo; la puntera y la suela se quedan con el pie.
    const boot = new THREE.Group();
    const shaft = new THREE.Group();
    shaft.name='Boot shaft';
    shaft.add(cyl(.084,.068,.174,10,bootM,0,.081,0),
      cyl(.087,.085,.035,10,beltM,0,.161,0),
      box(.016,.032,.049,orangeM,s*.083,.146,.005));
    boot.add(shaft,box(.145,.112,.259,bootM,0,-.004,.052),
      box(.151,.029,.264,graphite,0,-.056,.052),
      box(.146,.068,.086,beltM,0,.011,.133),
      new THREE.Mesh(new THREE.SphereGeometry(.069,10,7),bootM));
    pant.visible = shinO.visible = boot.visible = false;
    hip.add(pant);
    knee.add(shinO);
    ankle.add(boot);
    legs[s] = { hip, knee, ankle, pant, shin, shinO, sock, sneaker, boot, shaft };
  }

  // --- torso (pivote en cadera para inclinar) ---
  const spine = new THREE.Group();
  spine.position.y = hipY;
  g.add(spine);
  const chest = profile(therm, [
    [-.082,.147,.092],[.008,.176,.128],[.127,.129,.092],[.18,.148,.111],
    [.32,.162,.118,.014],[.425,.169,.101],[.481,.165,.09],[.532,.064,.065]
  ],12);
  spine.add(chest,cyl(.059,.068,.16,10,skin,0,.563,0),
    cyl(.081,.093,.066,10,thermSh,0,.521,0));
  chest.add(box(.017,.204,.019,thermSh,0,.319,.126),
    box(.072,.034,.018,orangeM,.082,.394,.103));
  for (const s of [-1,1]) {
    const collar = box(.059,.103,.028,therm,s*.052,.477,.089);
    collar.rotation.z = -.49*s;
    chest.add(collar);
  }
  const bib = profile(overM, [
    [-.118,.201,.128],[-.012,.192,.145],[.14,.136,.104],[.18,.143,.112]
  ],12);
  bib.add(box(.221,.128,.044,overM,0,.221,.118),
    box(.142,.077,.026,overD,0,.23,.143));
  const pouch = box(.114,.146,.14,bootM);
  const driver=cyl(.016,.013,.103,7,orangeM,0,.097,-.043);
  pouch.add(box(.123,.044,.149,beltM,0,.03,0),
    box(.022,.047,.039,mat(palette.gold),-.058,.004,0),
    driver,
    box(.03,.106,.028,graphite,0,.092,.017));
  const kit = new THREE.Group();
  const pack = box(.341,.419,.196,overD,0,.31,-.176);
  pack.add(box(.339,.138,.085,overM,0,.116,-.082),
    box(.236,.161,.079,beltM,0,-.077,-.109),
    box(.057,.048,.036,orangeM,0,.045,-.136));
  kit.add(pack);
  for (const s of [-1,1]) {
    kit.add(hose([[s*.092,.225,.128],[s*.133,.392,.096],[s*.14,.498,.013],
      [s*.133,.473,-.093],[s*.129,.33,-.134]],.023,overD,12));
  }
  spine.add(bib,kit);

  // --- brazos ---
  const arms = {};
  for (const s of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(s*.178,shoulderY,0);
    spine.add(sh);
    const sleeve = profile(therm, [
      [-.218,.069,.069],[-.164,.088,.089],[-.039,.081,.085],[.019,.066,.069],[.049,.028,.025]
    ]);
    sh.add(sleeve,cyl(.077,.075,.044,10,thermSh,0,-.201,0),
      cyl(.052,.043,.158,10,skin,0,-.259,0));
    const el = new THREE.Group();
    el.position.y = -0.32;
    sh.add(el);
    const fore = profile(skin,[[-.283,.031,.034],[-.093,.047,.051],[-.021,.048,.049],[.032,.039,.038]]);
    el.add(fore,new THREE.Mesh(new THREE.SphereGeometry(.051,9,6),skin),
      box(.064,.124,.084,skin,0,-.313,0),
      box(.038,.059,.039,skin,-s*.027,-.302,.041));
    arms[s] = { sh, el };
  }
  // La mecánica mira hacia +Z, su izquierda es +X.
  const patch = new THREE.Mesh(
    new THREE.PlaneGeometry(.102,.032),
    new THREE.MeshBasicMaterial({ map: textTexture('MANTIS'), transparent: false }));
  patch.position.set(0, -.142, .09);
  patch.rotation.x = -0.1;
  arms[1].sh.add(patch);
  // El frente de la muñequera (+Z local) sube al flexionar el codo.
  const wristDev = box(.141,.156,.122,graphite,0,-.197,0);
  const wristDot = box(.088,.056,.017,
    mat(0, { emissive: palette.mint, ei: 2, flat: false }),0,0,.065);
  const beacon = new THREE.PointLight(palette.mint,0,.56);
  beacon.position.z=.105;
  wristDev.add(wristDot,beacon,box(.024,.082,.13,orangeM,.067,0,0));
  arms[1].el.add(wristDev);

  // --- cabeza ---
  const neck = new THREE.Group();
  neck.position.y = .583;
  spine.add(neck);
  const head = new THREE.Group();
  head.position.set(0,.122,.016);
  head.scale.setScalar(1.045);
  neck.add(head);
  const face = profile(skin,[
    [-.127,.029,.043,.066],[-.101,.075,.085,.043],[-.048,.112,.114,.027],
    [.021,.123,.128,.012],[.093,.112,.114],[.14,.058,.06]
  ],12);
  head.add(face,box(.022,.029,.026,skin,0,-.047,.144));
  const eyes = [-1,1].map(s=>{
    const eye=box(.022,.034,.014,graphite,s*.052,-.022,.131);
    eye.rotation.y=s*.36;
    head.add(eye);
    return eye;
  });
  // Casquete y mechones asimétricos: la nuca cae por detrás del cuello.
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(.163,14,9,0,2*Math.PI,0,Math.PI*.56),hairM);
  hairTop.position.set(0,.036,-.019);
  hairTop.scale.set(.982,1.02,1.069);
  head.add(hairTop);
  const hairEdge = mat(0x30333a);
  for(let i=0;i<13;i++){
    const a=-.43+i*(Math.PI+.86)/12;
    const h=.139+.052*hash(i+8);
    const lock=profile(i%4===2?hairEdge:hairM,[
      [-h,.007,.01,.004],[-h*.63,.032,.036],[.012,.053,.044],[.088,.029,.028]
    ],7);
    lock.position.set(.127*Math.cos(a),.007,-.141*Math.sin(a)-.003);
    lock.rotation.z=-.14*Math.cos(a);
    lock.rotation.x=.09;
    head.add(lock);
  }
  for(let i=0;i<7;i++){
    const x=(i-3)*.032;
    const bang=profile(hairM,[
      [.019-.034*hash(i+1),.004,.005],[.054,.032,.031],[.097,.027,.033,-.044]
    ],7);
    bang.position.set(x,.012,.138-.031*Math.abs(i-3)/3);
    bang.rotation.z=i<5?-.31:.37;
    head.add(bang);
  }
  head.add(box(.063,.019,.023,orangeM,-.094,.058,.136));

  const hp = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(.174,.016,6,16,Math.PI),graphite);
  band.position.y=.015;
  band.scale.y=1.13;
  hp.add(band);
  for(const s of [-1,1]) {
    const cup = cyl(.056,.056,.035,12,graphite,s*.199,-.014,0);
    const pad = cyl(.074,.074,.052,12,orangeM,s*.167,-.014,0);
    cup.rotation.z=pad.rotation.z=Math.PI/2;
    hp.add(cup,pad);
  }
  head.add(hp);
  return {g,spine,neck,legs,arms,chest,bib,kit,pack,pouch,driver,beltM,hp,eyes,beacon,wristDot:wristDot.material};
}

/* ============================ línea temporal ============================= */
// Pose: campos interpolables. Defaults = de pie neutra.
const POSE0 = {
  lean: -0.1, rotZ: 0,
  headX: 0.35, headY: 0,
  aLsx: 0.15, aLsz: -0.12, aLe: 0.25,   // hombro x/z, codo
  aRsx: 0.15, aRsz: 0.12, aRe: 0.25,
  eyes: 0,
};

const slumped = {lean:-.19,headX:.8,rotZ:.1,eyes:0,aLsx:-.29,aLsz:.33,aLe:1.12,aRsx:-.06,aRsz:.61,aRe:.37};
const listening = {lean:-.1,headX:.62,headY:.27,aLsx:-.79,aLsz:.24,aLe:1.39,aRsx:-.15,aRsz:.56,aRe:.52};
const KEYS = [
  { t: 0, p: slumped },
  { t: 1.45, p: slumped },
  { t: 2.7, p: {...slumped,eyes:.5,headX:.52} },
  { t: 3.9, p: {...slumped,eyes:1,headX:.24,headY:-.26,rotZ:.04} },
  { t: 5, p: {...slumped,eyes:1,headX:.67,headY:.24,aLe:1.34,aRsz:.66} },
  { t: 6.85, p: listening },
  { t: 8, p: listening },
  // Recoge los pies, lleva el peso sobre las rodillas y se endereza despacio.
  { t: 8.45, p: {lean:.02,headX:.33,aLsx:-.81,aLe:1.45,aRsz:.68,aRsx:-.08,aRe:.46} },
  { t: 8.85, p: {lean:.19,headX:.4,aLsx:-.65,aLe:1.13,aRsz:.65,aRsx:.02,aRe:.19} },
  { t: 9.52, p: {lean:.83,headX:-.23,aLsx:-1.64,aLe:.51,aRsz:.51,aRsx:-.55,aRe:.34} },
  { t: 10.35, p: {lean:.44,headX:.09,aLsx:-.77,aLsz:.3,aRsx:-.44,aRsz:.36} },
  { t: 11.2, p: {lean:.09,headX:.28,rotZ:-.06,aLsz:.33,aRsz:.33} },
  { t: 12.1, p: {lean:.18,headX:.57,headY:.11,aLsz:.42,aRsz:.42} },
  { t: 12.94, p: {lean:.12,headX:.38,aLsz:.46,aRsz:.46,rotZ:.06} },
  { t: 13.84, p: {lean:.06,headX:.19,rotZ:-.04,aLsz:.24,aRsz:.24} },
  { t: 15, p: {headX:.03,headY:.15} },
  { t: 16, p: {headX:.03,headY:.15} },
  { t: 17.2, p: {headX:.12,headY:.37,lean:.08} },
  { t: 18.6, p: {headX:.1,lean:.08} },
  { t: 19.84, p: {headX:.36,lean:.12} },
  { t: 20.26, p: {headX:.38,lean:.18} },
  { t: 20.5, p: {headX:.41,lean:.06} },
  { t: 20.79, p: {headX:.32,lean:.18} },
  { t: 21.2, p: {headX:.24,lean:-.04,headY:-.1,aLsz:.3} },
  { t: 21.55, p: {headX:.24,lean:.04,headY:-.18,aLsz:.34,aRsx:-.08,aRe:.68,aRsz:.3} },
  { t: 22.38, p: {headX:.17,lean:.09} },
  { t: 23.12, p: {headX:.24,lean:.32} },
  { t: 23.75, p: {headX:.48,lean:.12} },
  { t: unshoe.start, p: {headX:.52,lean:.08} },
  { t: unshoe.end, p: {headX:.36,lean:.1} },
  { t: 24.58, p: {headX:.19,lean:.32,aRsx:-.59,aRe:.86} },
  { t: 24.71, p: {headX:.39,lean:.08,headY:-.32,aLsz:.28,aRsz:.4} },
  { t: 24.79, p: {headX:.57,lean:.03,headY:-.23,aLsz:.47,aRsz:.32} },
  { t: 24.89, p: {headX:.68,lean:.15,aLsz:.24,aRsz:.25,aLe:.83,aRe:.84} },
  { t: 24.97, p: {headX:.52,lean:.16,aLe:.49,aRe:.52} },
  { t: 25.08, p: {headX:.39,lean:.37} },
  { t: 25.58, p: {headX:.49,lean:.43} },
  { t: 25.96, p: {headX:.47,lean:.44,aRsx:-.36,aRe:.6,aRsz:.43} },
  { t: 26.39, p: {headX:.48,lean:.44,aRsx:-.37,aRe:.84,aRsz:.32} },
  { t: 26.55, p: {headX:.31,lean:.51,aRsx:-.37,aRe:.84,aRsz:.22} },
  { t: 26.99, p: {headX:.21,lean:.38,headY:-.18,aRsx:-.58,aRe:1.15,aLsx:-.13,aLe:.58} },
  { t: 27.51, p: {headX:.16,lean:.06,headY:-.24,aLsx:-.22,aLe:.85} },
  { t: 27.91, p: {headX:.07,lean:.12,rotZ:-.12,headY:.09,aLsz:.39,aLe:1.08} },
  { t: 28.28, p: {headX:.23,lean:.18,rotZ:.06,aLsx:-.39,aLe:1.28,aRsx:-.38,aRe:1.33} },
  { t: 28.92, p: {headX:-.09,lean:.22,aLsx:-.59,aRsx:-.59,aLe:1.1,aRe:1.1} },
  { t: 29.52, p: {headX:.29,lean:.05,aLsz:.33,aRsz:.33} },
  { t: 30.08, p: {headX:.12,lean:.03,aLsz:.35,aRsz:.35,aLe:1.55,aRe:1.55} },
  { t: 30.73, p: {headX:.08,lean:.03,aLsx:-.15,aRsx:-.15,aLe:.98,aRe:.98} },
  { t: 31.5, p: {headY:.2,headX:.35,aLe:.4,aRe:.4,rotZ:.03} },
  { t: 32, p: {headY:.2,headX:.35,aLe:.4,aRe:.4,rotZ:.03} },
  { t: 34, p: {lean:.07,headX:.03} },
  { t: 37.42, p: {headX:.15,headY:-.14} },
  { t: 37.96, p: {lean:.14,headX:.16,aLsz:.25} },
  { t: release.catch, p: {lean:.085,headX:.24,rotZ:.055,aLsz:.4,aLe:.62} },
  { t: 38.66, p: {lean:.14,headX:.16,aLsx:-.21,aLe:.73} },
  { t: 39.17, p: {lean:.095,headX:.27,rotZ:.06,aLsz:.34,aLe:.86} },
  { t: 39.58, p: {lean:.21,headX:.39,rotZ:.11,aLsz:.54,aLe:.61} },
  { t: 40.18, p: {headY:-.42,headX:-.07,aRsz:.26,aRe:.62} },
  { t: 41.55, p: {headY:-.09,headX:.01} },
  { t: 45, p: {lean:.07} },
];
for (const key of KEYS) key.p = { ...POSE0, lean:0, eyes:1, headX:0, ...key.p };

function sampleKeys(t) {
  if (t <= KEYS[0].t) return KEYS[0].p;
  for (let i = 0; i < KEYS.length - 1; i++) {
    const a = KEYS[i], b = KEYS[i + 1];
    if (t >= a.t && t <= b.t) {
      const s = smooth(a.t, b.t, t);
      const out = {};
      for (const k in POSE0) {
        const va = a.p[k] ?? POSE0[k], vb = b.p[k] ?? POSE0[k];
        out[k] = lerp(va, vb, s);
      }
      return out;
    }
  }
  return KEYS[KEYS.length - 1].p;
}

function poseAt(t,checkCamera,reduced) {
  const p = { ...sampleKeys(t) };
  const listen=smooth(4,6.85,t)*(1-smooth(8,9.5,t));
  const recover=smooth(13.65,14.95,t)*(1-(checkCamera ? smooth(15.04,15.23,t) : smooth(16,16.91,t)));
  const ready=smooth(30.82,31.5,t)*(1-smooth(32,33.6,t));
  p.crouch=.46*smooth(24.96,25.08,t)-.20*smooth(25.39,25.62,t)-.26*smooth(26.39,26.95,t);
  p.balance=0;
  for(const s of [-1,1]) {
    const u=t-bootStart(s);
    const weight=smooth(-.06,.08,u)*(1-smooth(.31,.43,u));
    const lift=smooth(.035,.17,u)*(1-smooth(.26,.39,u));
    const seat=smooth(.19,.26,u)*(1-smooth(.26,.39,u));
    p.balance-=s*weight;
    p.headY+=s*.29*weight;
    p.lean+=.24*lift;
    p.crouch+=.045*lift+.026*seat;
    if(lift>0) p.raised={side:s,lift,seat};
  }
  p.crouch+=.085*smooth(37.96,release.catch,t)*(1-smooth(release.catch,38.68,t))
    +(.09*smooth(38.68,39.17,t)+.16*smooth(39.17,39.6,t))*(1-smooth(39.65,40.23,t));
  p.twist=-.12*listen+.18*recover;
  p.twist-=.27*smooth(lockerPull,21.54,t)*(1-smooth(21.54,22.34,t));
  p.turnBelt=smooth(24.62,24.8,t)*(1-smooth(24.904,24.995,t));
  p.twist-=.94*p.turnBelt;
  p.twist-=.32*smooth(26.47,27.52,t)*(1-smooth(27.52,28.29,t));
  for(const side of [-1,1]) {
    const u=shoePhase(t,side);
    if(u<=0 || u>=1) continue;
    const weight=smooth(0,.22,u)*(1-smooth(.81,1,u));
    const lift=smooth(.1,.34,u)*(1-smooth(.59,.86,u));
    const pull=smooth(unshoe.grip,unshoe.clear,u);
    p.balance-=side*weight;
    p.clearLocker=(side<0 ? .18 : .06)*weight;
    p.crouch+=.294*weight+.027*pull*weight;
    p.lean+=.565*weight;
    p.headX+=.21*weight;
    p.headY+=side*.26*weight;
    p.twist-=(side<0 ? .135 : .07)*weight;
    p.aRsz+=.43*weight;
    p.aLsz-=.43*weight;
    if(lift>0) p.raised={side,lift,pull,removing:true};
  }
  p.headY+=.06*recover+.02*ready;
  p.headX+=.66*recover+.37*ready;
  p.aLsx-=.55*recover+.63*ready;
  p.aLe+=1.14*recover+1.04*ready;
  p.aRsx-=.61*recover+.61*ready;
  p.aRe+=1.13*recover+.95*ready;
  p.support=recover+ready;
  p.checkWrist=.45*listen+p.support;
  p.readMantis=listen+p.support;
  p.checkCamera=checkCamera;
  if(checkCamera) {
    const turn=smooth(15.15,15.39,t)*(1-smooth(15.75,15.99,t));
    const recoil=smooth(15.46,15.52,t)*(1-smooth(15.52,15.7,t))*(reduced ? .35 : 1);
    p.look=smooth(15.08,15.37,t)*(1-smooth(15.74,15.96,t));
    p.surprise=smooth(15.46,15.51,t)*(1-smooth(15.69,15.88,t));
    p.twist-=.76*turn;
    p.lean-=.11*turn+.14*recoil;
    p.crouch+=.048*recoil;
    p.aRsz+=.19*turn+.15*recoil;
    p.aLe+=.72*turn+.38*recoil;
    p.aLsx-=.32*turn;
  }
  return p;
}

/* =============================== principal =============================== */
export function createAwakening(scene,locker,grip,surveillance) {
  const root = new THREE.Group();
  scene.add(root);

  const girl = buildGirl(root);
  const walk = createWalk(girl);
  const dress = createDressing(root,girl,locker);
  const palm = new THREE.Vector3();
  const gaze=new THREE.Vector3(), angles=new THREE.Euler(), aim=new THREE.Quaternion();
  root.traverse(o=>{
    if(!o.isMesh || o.material.transparent) return;
    o.castShadow=o.receiveShadow=true;
  });
  const contact = new THREE.Mesh(new THREE.CircleGeometry(1,16),
    new THREE.MeshBasicMaterial({color:0x0b110d,transparent:true,opacity:.48,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;
  contact.scale.set(.406,.259,1);
  root.add(contact);
  const R = girl;

  function applyPose(t, p, ambient, reduced) {
    const g = R.g;
    walk(t,p,reduced);
    contact.position.set(g.position.x,.027,g.position.z);
    contact.visible=g.position.y<.14;

    // respiración ambiental (micro-vida): pecho y leve balanceo de cabeza
    const br = reduced ? 0.4 : 1;
    const breath = Math.sin(ambient * 1.15) * 0.5 + 0.5;
    R.spine.rotation.x = p.lean;
    R.spine.rotation.y = p.twist;
    R.spine.scale.y = 1 + breath * 0.012 * br;
    R.chest.scale.set(1 + breath * 0.02 * br, 1, 1 + breath * 0.03 * br);

    R.neck.rotation.set(p.headX + Math.sin(ambient * 0.45) * 0.015 * br,
      p.headY + Math.sin(ambient * 0.3) * 0.02 * br,0);
    if(p.look>0) {
      // Sigue primero el objetivo y luego el extremo cortado del cable.
      gaze.lerpVectors(surveillance.lens,surveillance.cable,smooth(15.4,15.47,t));
      R.spine.worldToLocal(gaze).sub(R.neck.position);
      const pitch=-Math.atan2(gaze.y-.1,Math.hypot(gaze.x,gaze.z));
      // Keep turning over the same shoulder even as the target passes behind her.
      const yaw=-Math.min(1.25,Math.atan2(Math.abs(gaze.x),gaze.z));
      angles.set(pitch,yaw,-.08*p.surprise,'YXZ');
      R.neck.quaternion.slerp(aim.setFromEuler(angles),p.look);
    }

    for (const s of [-1, 1]) {
      const A = R.arms[s];
      const sx = s > 0 ? p.aLsx : p.aRsx;
      const sz = s > 0 ? p.aLsz : p.aRsz;
      const el = s > 0 ? p.aLe : p.aRe;
      // balanceo ambiental sutil en brazos relajados
      const idle = 1 - Math.min(1, Math.abs(sx) / 1.5);
      // Reset all axes before IK so the previous frame cannot steer this pose.
      A.sh.rotation.set(sx + Math.sin(ambient * 1.1 + s) * 0.015 * idle * br,
        0, s*Math.abs(sz) - s*.16*p.checkWrist);
      A.el.rotation.set(-el, s < 0 ? 1.15*p.checkWrist : -.37*p.readMantis, 0,'YXZ');
      // Gira la mano y el MANTIS juntos sobre el eje del antebrazo ya flexionado.
      if(s>0) A.el.rotateY(-.16*p.readMantis);
    }
    if(t>24.91) clearPouch(R.arms[-1],smooth(24.91,24.97,t));
    if(p.support>0) {
      // La derecha acompaña por debajo de la carcasa, sin cruzar la pantalla.
      R.arms[1].el.localToWorld(palm.set(-.036,-.197,-.105));
      reach(R,-1,palm,p.support);
    }

    // ojos: apertura por t + parpadeo por ambient
    const blinkT = ambient % 3.4;
    const blink = blinkT < 0.14 ? Math.sin((blinkT / 0.14) * Math.PI) : 0;
    const open = p.eyes * (1 - blink * (reduced ? 0.6 : 1)) + .48*(p.surprise || 0);
    for (const e of R.eyes) e.scale.y = Math.max(0.05, open);
  }

  function signal(t, ambient, reduced) {
    const ring = reduced ? 0 : callTimes.reduce((sum,start)=>{
      const phase = (t-start)/.43;
      return sum + (phase>0 && phase<1 ? Math.sin(phase*2*Math.PI)**2 : 0);
    },0);
    R.wristDot.emissiveIntensity = 1.4 + ring*4 + (reduced ? 0 : Math.sin(ambient*4)*.55);
    R.beacon.intensity = (.055+ring*.32)*(1-smooth(7.5,9,t));
  }

  return function update(t, ambient, reduced, checkCamera=false) {
    const tt = Math.min(45, Math.max(0, t));
    signal(tt, ambient, !!reduced);
    applyPose(tt, poseAt(tt,checkCamera,reduced), ambient, !!reduced);
    dress(tt);
    const hold=smooth(37.4,37.96,tt)*(1-smooth(39.65,40.22,tt));
    if(hold>0) {
      grip.getWorldPosition(palm);
      palm.z+=.047;
      reach(girl,-1,palm,hold,.82);
    }
  };
}
