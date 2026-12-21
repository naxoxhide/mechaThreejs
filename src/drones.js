import * as THREE from 'three';
import { addImpact } from './impacts.js';
import { enamel } from './palette.js';

// K-7: a lifted prow, paired induction vanes and a low, square stern.
const {graphite:tar,seam,copper:old,ochre:brass,blue}=enamel;
const iron=0x596874, dead=0x1c2a28;

// Measure the wreck, not its loose panels. A rotated bounding box leaves
// a visible air gap under the rounded hull.
function groundHull(hull) {
  hull.updateMatrixWorld(true);
  const p=new THREE.Vector3();
  let minY=Infinity;
  hull.traverse(part=>{
    if(!part.isMesh) return;
    const vertices=part.geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
      p.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld);
      minY=Math.min(minY,p.y);
    }
  });
  hull.position.y-=minY;
}

// buildK7Hull(hull, kit, variant): the shared airframe. Variants 0 and 1 are
// the wrecks; variant 2 is the same K-7 intact and powered, so it keeps a
// symmetric ring, a straight mast and live parts the caller can animate.
// Returns {eye, ring} — the sensor eye and the ventral emitter ring.
function buildK7Hull(hull, kit, variant) {
  const {box, group, mesh, pipe, patina} = kit;
  const navy   = patina('#2d5282','#202d41',64);
  const navyDim= patina('#192f4d','#101a1e',64);
  const band   = patina('#c9bfa4','#6e4a28',40);

  const flip=variant===0;

  const body=mesh(hull,new THREE.SphereGeometry(.30,18,12),navy,0,.19,.02);
  body.scale.set(.63,.55,1.53);
  const belly=mesh(hull,new THREE.SphereGeometry(.29,16,10),navyDim,0,.14,0);
  belly.scale.set(.58,.42,1.42);
  const visor=group(hull,0,.226,.395);
  visor.rotation.x=-.28;
  box(visor,tar,0,0,0,.222,.092,.108,.034);
  box(visor,iron,0,.045,0,.224,.016,.092);
  box(visor,old,-.054,0,.055,.067,.041,.015);
  for(const s of [-1,1]){
    const vane=group(hull,s*.299,.158,-.026,-s*.21);
    vane.rotation.z=s*(s===1 && variant===1 ? -.32 : .14);
    box(vane,iron,-s*.117,0,0,.174,.079,.145);
    const throat=mesh(vane,new THREE.CylinderGeometry(.14,.115,.095,12),navyDim,0,0,0);
    throat.scale.z=1.39;
    const rim=mesh(vane,new THREE.TorusGeometry(.116,.031,6,14),blue,0,.041,0);
    rim.rotation.x=Math.PI/2;
    rim.scale.y=1.39;
    for(let j=-1;j<=1;j++) box(vane,iron,0,.052,j*.067,.18,.018,.019);
    box(vane,navy,0,.059,-.143,.205,.084,.13,.024);
    box(vane,band,0,.103,-.122,.191,.009,.035);
    box(vane,brass,s*.067,.101,-.177,.045,.014,.049);
    box(hull,band,s*.121,.291,.193,.036,.018,.18).rotation.set(.22,0,-s*.65);
  }

  mesh(hull,new THREE.CylinderGeometry(.21,.21,.045,20),tar,0,.045,0);
  const ring=mesh(hull,new THREE.TorusGeometry(.136,.024,6,14),iron,0,.02,0);
  ring.rotation.x=Math.PI/2;
  mesh(hull,new THREE.CylinderGeometry(.078,.078,.027,8),navy,0,.01,0);
  const paddles=variant===1?5:8; // v1: port half of the ring torn away
  for(let i=0;i<paddles;i++){
    const a=i*Math.PI/4+(variant===1?.4:0); // v1 keeps the starboard arc
    box(hull,i%3 ? blue : old,Math.sin(a)*.195,.027,Math.cos(a)*.195,.047,.06,.068)
      .rotation.y=a;
  }
  pipe(hull,old,.011,[-.14,.07,.28],[-.23,.02,.02],[-.1,.06,-.26]);

  // --- Stern superstructure -------------------------------------------
  box(hull,navy,0,.31,-.18,.291,.117,.28,.023);
  const hatch=group(hull,0,.38,-.18,.14);
  box(hatch,band,0,0,0,.20,.012,.14);
  if(variant===1){
    // Peeled up ~15 deg, dark seam showing beneath.
    hatch.rotation.z=.26;
    box(hull,seam,0,.373,-.18,.19,.006,.13);
  }
  // ID stripe on the port flank, stencilled marks half erased.
  box(hull,band,-.19,.24,.05,.012,.05,.24);
  for(const z of [-.02,.05,.13]){
    box(hull,seam,-.197,.24,z,.006,.028,.04);
  }

  for(const s of [-1,1]){
    const fin=group(hull,s*.141,.268,-.346);
    fin.rotation.set(-.52,0,-s*.65);
    box(fin,navy,0,0,0,.047,.199,.145);
    box(fin,band,0,.063,0,.051,.035,.146);
  }

  // --- Sensor mast over the superstructure ------------------------------
  let eye=null;
  const mast=group(hull,0,.37,-.22);
  mesh(mast,new THREE.CylinderGeometry(.014,.018,.02,8),old,0,.01,0);
  if(flip){
    // Mast snapped flat: only the collar and the eye lying on its side.
    eye=mesh(mast,new THREE.SphereGeometry(.028,10,8),dead,.05,.015,0);
    eye.scale.set(1,.8,1);
    box(mast,iron,.025,.012,0,.04,.014,.014).rotation.z=-.2;
  } else {
    mesh(mast,new THREE.CylinderGeometry(.012,.012,.16,8),iron,0,.09,0);
    eye=mesh(mast,new THREE.SphereGeometry(.028,10,8),dead,0,.175,0);
    if(variant===1) mast.rotation.z=.61; // bent ~35 deg, eye to the floor
  }

  // --- Broken mooring cable at the stern port ---------------------------
  if(variant<2) pipe(hull,seam,.012,[-.12,.24,-.33],[-.2,.14,-.44],[-.17,.04,-.5]);

  return {eye,ring,hatch,navyDim,band};
}

// addDrone(parent, kit, variant): ~0.92 m long wreck resting on the floor.
// variant 0 = flipped belly-up, keel ring facing camera;
// variant 1 = listing to starboard, resting on its fin, ring half torn.
export function addDrone(parent, kit, variant, scorch) {
  const {box, group, mesh, pipe} = kit;
  const drone=group(parent,0,0,0);
  drone.name='K-7';
  const hull=group(drone,0,0,0);
  const {hatch,navyDim,band}=buildK7Hull(hull,kit,variant);

  const flip=variant===0;
  if(flip){
    hull.rotation.order='YXZ';
    hull.rotation.x=Math.PI-.16;
    hull.rotation.y=.35;
    // Fallen access panel, loose emitter paddles, flat oil stain.
    box(drone,band,-.28,.008,.30,.20,.012,.14).rotation.y=.7;
    box(drone,navyDim,.30,.025,-.28,.03,.05,.06).rotation.y=1.2;
    box(drone,navyDim,.36,.025,-.16,.03,.05,.06).rotation.y=2.4;
    const puddle=mesh(drone,new THREE.CylinderGeometry(.16,.17,.006,14),old,
      .05,.003,-.1);
    puddle.scale.z=.7;
  } else {
    hull.rotation.order='YXZ';
    hull.rotation.z=-.33;
    hull.rotation.y=-.15;
    // Torn ring segment lying ~0.35 m out, still wired to the hull.
    const torn=group(drone,.42,.03,-.18,.9);
    mesh(torn,new THREE.CylinderGeometry(.09,.09,.045,10,1,false,0,1.8),
      tar,0,0,0);
    box(torn,navyDim,.06,.01,.02,.03,.05,.06).rotation.y=.4;
    pipe(drone,seam,.011,[.18,.16,-.1],[.32,.06,-.16],[.42,.035,-.18]);
    // Scattered fasteners and plates.
    mesh(drone,new THREE.CylinderGeometry(.02,.02,.018,6),brass,-.3,.01,.34);
    box(drone,iron,-.42,.03,.12,.12,.06,.09).rotation.y=1.1;
    box(drone,tar,.18,.025,.44,.14,.05,.1).rotation.y=-.6;
    box(drone,iron,-.1,.02,-.5,.1,.04,.14).rotation.y=.3;
  }
  groundHull(hull);
  if(flip){
    addImpact(hull,scorch,[.025,-.014,.004],[0,-1,0],.21,1.6);
    addImpact(hull,scorch,[-.288,.104,.025],[0,-1,0],.13,-.5);
  } else {
    const scar=addImpact(hull,scorch,[.025,.352,.138],[.13,1,.1],.215,.4,1.34);
    scar.name='Plasma / K-7';
    addImpact(hatch,scorch,[-.037,.008,.018],[0,1,0],.113,.8);
  }
  return drone;
}

// addPatrolUnit(parent, kit): the same K-7 intact and powered, built to fly.
// The caller owns position and rotation; returns {drone, eye, ring} where
// eye is the sensor lens and ring the ventral emitter ring, both live.
export function addPatrolUnit(parent, kit) {
  const drone=kit.group(parent,0,0,0);
  drone.name='K-7 patrol';
  // Hull geometry starts at y≈0; recentre so the group origin is mid-body.
  const hull=kit.group(drone,0,-.22,0);
  const {eye,ring}=buildK7Hull(hull,kit,2);
  return {drone,hull,eye,ring};
}
