// equipment.js — the-last-signal
// Casillero retroindustrial y polvo ambiental.
//
// Estética "Bahía 07": paleta oliva / óxido / marfil envejecido, mate,
// biseles y desconchones; emisión luminosa reservada a pantalla y pilotos.
//
// Contrato:
//   export function createEquipment(scene, camera)
//   -> retorna {locker, update(t, ambient, reduced)}
//   t       = segundos narrativos [0,45] (se detiene en diálogos)
//   ambient = segundos reales, siempre corriendo (luz, polvo)
//   reduced = bool (atenúa parpadeos)
// Sin relojes propios: todo es función determinista de t y ambient.

import * as THREE from 'three';
import { lockerPosition, lockerPull } from './recovery.js';
import { createSplats } from './splats.js';
import { enamel, palette as COL } from './palette.js';

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: 0.92, metalness: 0.08, flatShading: true, ...opts,
  });
}

// Pequeños parches de desconchón: láminas finas de óxido claro / sombra
// pegadas a las caras visibles. Distribución determinista (sin aleatorio por
// fotograma): usa una semilla fija para ser repetible.
function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function addChips(parent, seed, count, area, faceZ, palette) {
  const rand = seededRand(seed);
  const geo = new THREE.BoxGeometry(1, 1, 0.012);
  for (let i = 0; i < count; i++) {
    const w = 0.03 + rand() * 0.09;
    const h = 0.02 + rand() * 0.06;
    const m = new THREE.Mesh(geo, std(palette[i % palette.length], { roughness: 1 }));
    m.scale.set(w, h, 1);
    m.position.set(
      area.x + (rand() - 0.5) * area.w,
      area.y + (rand() - 0.5) * area.h,
      faceZ,
    );
    m.rotation.z = (rand() - 0.5) * 0.6;
    parent.add(m);
  }
}

function ventedPanel(w,h) {
  const x=w/2, y=h/2;
  const panel=new THREE.Shape([
    new THREE.Vector2(-x,-y),new THREE.Vector2(-x,y),
    new THREE.Vector2(x,y),new THREE.Vector2(x,-y)
  ]);
  // Las dos caras comparten el mismo corte y el canto oscuro de la chapa.
  for(let i=0;i<6;i++){
    const v=y-.37-i*.07;
    const slot=new THREE.Path();
    slot.moveTo(-.26,v-.02);
    slot.lineTo(.26,v-.02);
    slot.lineTo(.26,v+.02);
    slot.lineTo(-.26,v+.02);
    slot.closePath();
    panel.holes.push(slot);
  }
  return new THREE.ExtrudeGeometry(panel,{depth:.05,bevelEnabled:false}).translate(0,0,-.025);
}

function addStickers(door) {
  const paper='#ffe9bc', ink='#162c2b';
  function sticker(x,y,size,angle,inside,draw) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    const c=canvas.getContext('2d');
    function cut(points,fill) {
      c.beginPath();
      for(const [u,v] of points) c.lineTo(u,v);
      c.closePath();
      c.strokeStyle=paper;
      c.lineWidth=6;
      c.lineJoin='round';
      c.stroke();
      c.fillStyle=fill;
      c.fill();
    }
    draw(c,cut);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.minFilter=map.magFilter=THREE.NearestFilter;
    map.generateMipmaps=false;
    // El reverso se ve casi de canto; las siluetas anchas se leen mejor.
    const label=new THREE.Mesh(new THREE.PlaneGeometry(inside ? size*1.58 : size,size),
      new THREE.MeshLambertMaterial({map,alphaTest:.5}));
    label.rotation.set(0,inside ? Math.PI : 0,angle,'YXZ');
    label.position.set(x,y,inside ? -.027 : .041);
    door.add(label);
  }
  // Gato y rayo por fuera; corazón y estrella en el reverso de la puerta.
  sticker(.17,-.09,.25,-.13,false,(c,cut)=>{
    cut([[6,9],[23,18],[41,18],[58,9],[58,43],[45,55],[19,55],[6,43]],ink);
    c.fillStyle='#ffcf63';
    for(const x of [16,40]) c.fillRect(x,30,8,10);
    c.fillStyle=paper;
    c.fillRect(29,42,6,4);
  });
  sticker(-.155,-.31,.224,.22,false,(_,cut)=>{
    cut([[31,5],[53,5],[37,26],[51,26],[16,59],[26,36],[11,36]],'#f3842f');
  });
  sticker(.10,-.06,.24,.28,true,(_,cut)=>{
    cut([[5,16],[15,8],[24,8],[32,20],[40,8],[49,8],[59,16],[59,30],[32,56],[5,30]],'#b73128');
  });
  sticker(-.14,-.34,.23,.37,true,(_,cut)=>{
    cut([[32,4],[40,23],[60,24],[45,38],[50,58],[32,47],[14,58],[19,38],[4,24],[24,23]],'#237369');
  });
}

// ---------------------------------------------------------------------------
// 1. Casillero / locker retroindustrial
// ---------------------------------------------------------------------------
function buildLocker() {
  const g = new THREE.Group();
  const W = 1.03, H = 1.95, D = 0.55;

  const body = std(enamel.olive);
  const bodyDark = std(enamel.oliveDark);
  const inner = std(COL.midShadow, { roughness: 1 });

  // Zócalo y carcasa (dejamos el frente abierto; la puerta lo cierra)
  const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.1, D + 0.06), bodyDark);
  base.position.y = 0.05;
  g.add(base);

  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.05), inner);
  back.position.set(0, H / 2 + 0.1, -D / 2 + 0.025);
  g.add(back);

  const sideGeo = new THREE.BoxGeometry(0.06, H, D);
  const left = new THREE.Mesh(sideGeo, body);
  left.position.set(-W / 2 + 0.03, H / 2 + 0.1, 0);
  const right = new THREE.Mesh(sideGeo, body);
  right.position.set(W / 2 - 0.03, H / 2 + 0.1, 0);
  g.add(left, right);

  const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.07, D), body);
  top.position.set(0, H + 0.1 - 0.035, 0);
  g.add(top);

  // Marco frontal (bisel visual): labios superior e inferior
  const lipGeo = new THREE.BoxGeometry(W, 0.08, 0.05);
  const lipT = new THREE.Mesh(lipGeo, bodyDark);
  lipT.position.set(0, H + 0.06, D / 2 - 0.01);
  const lipB = new THREE.Mesh(lipGeo, bodyDark);
  lipB.position.set(0, 0.14, D / 2 - 0.01);
  g.add(lipT, lipB);

  // Tres niveles: botas, overol y mochila, auriculares.
  const shelfGeo = new THREE.BoxGeometry(W - 0.14, 0.04, D - 0.12);
  // Recess the top shelf so both forearms can approach the hanging earcups.
  const shelf1 = new THREE.Mesh(new THREE.BoxGeometry(W-.14,.04,.22),bodyDark);
  shelf1.position.set(0, 1.48, -.115);
  const shelf2 = new THREE.Mesh(shelfGeo, bodyDark);
  shelf2.position.set(0, .93, -0.02);
  const shelf3 = new THREE.Mesh(shelfGeo, bodyDark);
  shelf3.position.set(0,.45,-.02);
  g.add(shelf1,shelf2,shelf3);
  const headsetRest=new THREE.Mesh(new THREE.BoxGeometry(.083,.35,.084),bodyDark);
  headsetRest.position.set(.015,.19,.089);
  const hook=new THREE.Mesh(new THREE.BoxGeometry(.12,.04,.28),std(COL.graphite));
  hook.position.set(0,.181,.103);
  headsetRest.add(hook);
  shelf1.add(headsetRest);

  // Brillo interior sutil: lámina emisiva ámbar muy tenue en el techo interno
  const glowMat = new THREE.MeshStandardMaterial({
    color: COL.midShadow,
    emissive: new THREE.Color(COL.amberLed),
    emissiveIntensity: 0.35,
    roughness: 1,
  });
  const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, 0.02, 0.05), glowMat);
  glowStrip.position.set(0, H - 0.02, 0.05);
  g.add(glowStrip);

  // Bisagra derecha: la mecánica tira desde la izquierda, fuera del arco.
  const doorGroup = new THREE.Group();
  doorGroup.position.set(W / 2 - 0.03, 0, D / 2 + .035);
  const door = new THREE.Mesh(ventedPanel(W-.06,H-.16),[body,inner]);
  door.position.set(-doorGroup.position.x, H / 2 + 0.1, 0);
  doorGroup.add(door);

  addStickers(door);
  // Tirador
  const handle = new THREE.Mesh(new THREE.BoxGeometry(.054,.25,.055),std(enamel.handle));
  handle.position.set(-.81,1.29,.109);
  doorGroup.add(handle);
  for(const dy of [-.12,.12]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(.078,.05,.1),std(COL.graphite));
    post.position.set(handle.position.x,handle.position.y+dy,.067);
    doorGroup.add(post);
  }
  // Placa numerada desgastada (stencil simplificado)
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.012), std(COL.creamAged));
  plate.position.set(door.position.x, H - 0.12, 0.033);
  doorGroup.add(plate);

  // Desconchones en puerta y laterales
  addChips(doorGroup, 7, 10, { x: door.position.x, y: .68, w: W - 0.3, h: .82 }, 0.033,
    [COL.rustLight, COL.rustBase, COL.midShadow]);
  g.add(doorGroup);
  return { group:g, doorGroup, handle, glowMat, shelf1, shelf2, shelf3 };
}

// ---------------------------------------------------------------------------
function buildDust(cx, cz) {
  const N = 40;
  const geo = new THREE.BufferGeometry();
  const p = new Float32Array(N * 3);
  const rand = seededRand(7);
  const seeds = [];
  for (let i = 0; i < N; i++) {
    seeds.push({
      x: cx + (rand() - 0.5) * 2.4,
      y: 0.2 + rand() * 1.8,
      z: cz + (rand() - 0.5) * 1.6,
      ph: rand() * Math.PI * 2,
      sp: 0.15 + rand() * 0.25,
    });
  }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffe0b0, size: 0.018, transparent: true, opacity: 0.45,
    depthWrite: false, sizeAttenuation: true,
  });
  const pts = new THREE.Points(geo, mat);
  return { pts, seeds, attr: geo.attributes.position };
}

// Suavizado determinista (smoothstep entre a y b)
function ss(x, a, b) {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

function lockerDust(root,camera,locker) {
  const rand=seededRand(41);
  const splats=createSplats(camera);
  const hinge=locker.doorGroup.getWorldPosition(new THREE.Vector3());
  // La puerta sigue girando después de que se desprende cada mota.
  const grains=Array.from({length:68},(_,i)=>{
    const mist=i%14===0;
    const delay=rand()*.39;
    const angle=lockerAngle(lockerPull+delay);
    const radius=.2+rand()*.7;
    const size=mist ? .067 : .003+rand()*.005;
    const grain=splats.add(0,0,0,size,size,size,0,0,mist ? 0xc5a981 : 0xe3c99a,0);
    return {grain,mist,delay,life:.55+rand()*.66,
      x:hinge.x-radius*Math.cos(angle),y:hinge.y+1.97+rand()*.07,
      z:hinge.z+radius*Math.sin(angle)+.04,
      drift:rand()*.56-.36,depth:.18+radius*.54,drop:.35+rand()*.85};
  });
  const cloud=splats.build('Locker dust',{dynamic:true});
  root.add(cloud);
  return (t,reduced)=>{
    const elapsed=t-lockerPull;
    cloud.visible=elapsed>=0 && elapsed<1.6;
    if(!cloud.visible) return;
    grains.forEach(({grain,mist,delay,life,x,y,z,drift,depth,drop},i)=>{
      const u=(elapsed-delay)/life;
      if(u<=0 || u>=1 || (reduced && i%3)){
        grain.opacity=0;
        return;
      }
      grain.x=x+drift*u;
      grain.y=y+.1*u-drop*u*u;
      grain.z=z+depth*u;
      grain.opacity=Math.sin(Math.PI*u)**.6*(mist ? .14 : .65);
      if(mist) grain.sx=grain.sy=grain.sz=.067+.16*u;
    });
    splats.refresh();
  };
}

function lockerAngle(t) {
  const tug=ss(t,20.26,20.47)*(1-ss(t,20.47,20.67));
  return .075*tug+2.39*ss(t,lockerPull,22.38);
}

// ---------------------------------------------------------------------------
// Entrada pública
// ---------------------------------------------------------------------------
export function createEquipment(scene,camera) {
  const root = new THREE.Group();
  root.name = 'equipment';
  scene.add(root);

  // --- Casillero: centrado en (0.35, -3.5), frente +Z ---
  const locker = buildLocker();
  locker.group.position.copy(lockerPosition);
  root.add(locker.group);
  const puff=lockerDust(root,camera,locker);

  // --- Polvo ambiental cerca del equipo ---
  const dust = buildDust(-3.4, -2.4);
  root.add(dust.pts);
  const dust2 = buildDust(0.35, -3.2);
  root.add(dust2.pts);

  function update(t, ambient, reduced) {
    const amb = ambient || 0;
    const tt = t || 0;

    // La cerradura cede al segundo tirón. No se cierra sola.
    locker.doorGroup.rotation.y = lockerAngle(tt);
    puff(tt,reduced);
    // El brillo interior respira levemente y gana presencia al abrirse
    locker.glowMat.emissiveIntensity =
      0.25 + ss(tt,lockerPull,22.38) * 0.5 + (reduced ? 0 : 0.08 * Math.sin(amb * 2.1));

    // Polvo: deriva lenta determinista
    for (const d of [dust, dust2]) {
      const arr = d.attr.array;
      for (let i = 0; i < d.seeds.length; i++) {
        const s = d.seeds[i];
        arr[i * 3] = s.x + Math.sin(amb * s.sp + s.ph) * 0.18;
        arr[i * 3 + 1] = s.y + Math.sin(amb * s.sp * 0.7 + s.ph * 2) * 0.12;
        arr[i * 3 + 2] = s.z + Math.cos(amb * s.sp * 0.8 + s.ph) * 0.15;
      }
      d.attr.needsUpdate = true;
      d.pts.material.opacity = reduced ? 0.3 : 0.45;
    }
  }
  return {locker,update};
}
