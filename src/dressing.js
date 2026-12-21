import * as THREE from 'three';
import { belting, bootStart, fitting, shoePhase, unshoe } from './recovery.js';

const {smoothstep} = THREE.MathUtils;
const up=new THREE.Vector3(0,1,0);
const forward = new THREE.Vector3(0,0,1);
const axis = new THREE.Vector3(), elbow = new THREE.Vector3();
const restPalm = new THREE.Vector3(), pole = new THREE.Vector3();
const hinge = new THREE.Vector3(), normal = new THREE.Vector3();
const aim = new THREE.Quaternion(), basis = new THREE.Matrix4();
const point = (node,x=0,y=0,z=0)=>node.localToWorld(new THREE.Vector3(x,y,z));

// The driver protrudes above the pouch, right where the elbow passes on a
// stride. Open the shoulder and tuck the forearm back in below the tools.
export function clearPouch({sh,el},weight=1){
  const spread=Math.max(0,.62+sh.rotation.z)*weight;
  sh.rotation.z-=spread;
  el.rotation.z+=spread*1.07*Math.max(0,Math.cos(el.rotation.x));
}

// Solve shoulder and elbow in spine space, ending at the palm, not the wrist.
export function reach(rig,side,goal,weight,spread=.48,minSpan=.21) {
  const {sh,el} = rig.arms[side];
  // Blend the palm in Cartesian space: independent joint slerps can flip
  // the elbow when a bent arm changes direction after a pickup.
  restPalm.set(0,-.313,0).applyQuaternion(el.quaternion).add(el.position).applyQuaternion(sh.quaternion);
  axis.copy(restPalm).lerp(rig.spine.worldToLocal(goal).sub(sh.position),weight);
  const a=-el.position.y, b=.313;
  // Keep a little bend at extension and stop short of folding onto the biceps.
  const d=THREE.MathUtils.clamp(axis.length(),minSpan,a+b-.003);
  const along=(a*a-b*b+d*d)/(2*d);
  axis.normalize();

  // Carry the bend plane with the reach. A fixed pole flips as the hand
  // passes over the shoulder. Only the shoulder twists; the elbow is a hinge.
  aim.setFromUnitVectors(forward,axis);
  pole.set(side*Math.sin(spread),-Math.cos(spread),0).applyQuaternion(aim);
  elbow.set(1,0,0).applyQuaternion(sh.quaternion).cross(axis).lerp(pole,weight);
  hinge.crossVectors(axis,elbow).normalize();
  elbow.crossVectors(hinge,axis).multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along)))
    .addScaledVector(axis,along).normalize().negate();
  normal.crossVectors(hinge,elbow);
  sh.quaternion.setFromRotationMatrix(basis.makeBasis(hinge,elbow,normal));
  el.rotation.set(-Math.acos((d*d-a*a-b*b)/(2*a*b)),0,0);
}

// The shelf models share the worn meshes. At handoff both occupy the same pose.
function prop(root,worn,shelf,x,y,z,yaw=0) {
  const item=worn.clone();
  item.visible=true;
  root.add(item);
  const start=point(shelf,x,y,z);
  const rest=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw);
  item.scale.setScalar(1.13);
  function take(t,pick,clear,finish) {
    item.visible=t<finish;
    worn.visible=!item.visible;
    if (!item.visible) return;
    const lift=smoothstep(t,pick,clear);
    item.position.copy(start);
    item.position.z+=.33*lift;
    item.position.y+=.054*lift;
    item.quaternion.copy(rest);
  }
  function move(t,pick,clear,via,finish,waypoint) {
    take(t,pick,clear,finish);
    if(t<=clear || !item.visible) return;
    item.position.lerp(waypoint,smoothstep(t,clear,via))
      .lerp(point(worn),smoothstep(t,via,finish));
    item.quaternion.slerp(worn.getWorldQuaternion(new THREE.Quaternion()),smoothstep(t,clear,finish));
  }
  return {item,take,move};
}

export function createBelt(root,rig,shelf) {
  const {spine,pouch,beltM}=rig;
  const gold=new THREE.MeshStandardMaterial({color:0xedb451,roughness:.62});
  if(shelf) {
    const hook=new THREE.Mesh(new THREE.BoxGeometry(.046,.135,.24),beltM);
    hook.position.set(-.203,-.092,.202);
    shelf.add(hook);
  }
  const rack=shelf && point(shelf,-.203,-.185,.27);
  const folded=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2);
  const coil=new THREE.Mesh(new THREE.CylinderGeometry(.062,.062,.061,10),beltM);
  coil.position.set(0,0,.113);
  pouch.add(coil);
  root.add(pouch);
  pouch.scale.setScalar(rig.g.scale.x);

  // The pouch anchors two lengths of webbing: a short tab and the longer
  // strap which feeds around her back to the opposite hand.
  const belt=new THREE.Group();
  spine.add(belt);
  const band=new THREE.BoxGeometry(1,.062,.023);
  const halves=[-1,1].map(side=>{
    const buckle=new THREE.Mesh(new THREE.BoxGeometry(.051,.071,.036),gold);
    const links=Array.from({length:side<0 ? 5 : 15},()=>new THREE.Mesh(band,beltM));
    belt.add(...links,buckle);
    return {side,buckle,links};
  });
  const a=new THREE.Vector3(), b=new THREE.Vector3();
  const hip=new THREE.Vector3(-.205,.073,.004);
  const rotation=new THREE.Quaternion();
  let closed=false;
  const waist=(v,angle,loose)=>v.set((.175+loose)*Math.sin(angle),.098,(.158+loose)*Math.cos(angle));
  return function fitBelt(t) {
    const phase=(start,end)=>smoothstep(t,start,end);
    const draw=phase(24.58,24.65), swing=phase(24.65,24.744);
    const wrap=phase(24.744,24.813), close=phase(24.81,belting.clasp);
    const release=phase(24.906,24.968);
    // Once on the hip, the tools follow the torso without recalculating the strap.
    const parent=swing===1 ? spine : root;
    if(pouch.parent!==parent) parent.add(pouch);
    if(swing===1) {
      pouch.position.copy(hip);
      pouch.quaternion.identity();
      pouch.scale.setScalar(1);
    } else {
      pouch.position.copy(rack);
      pouch.position.z+=.352*draw;
      pouch.position.lerp(spine.localToWorld(a.copy(hip)),swing);
      a.set(-.182,.04,.054).applyQuaternion(spine.getWorldQuaternion(rotation));
      pouch.position.addScaledVector(a,rig.g.scale.x*Math.sin(Math.PI*swing));
      pouch.quaternion.copy(folded).slerp(rotation,swing);
      pouch.scale.setScalar(rig.g.scale.x);
    }
    if(closed && release===1) return;
    closed=release===1;
    coil.visible=wrap<1;
    coil.scale.setScalar(1-.95*wrap);
    belt.visible=wrap>0;
    for(const {side,buckle,links} of halves) {
      const length=side<0 ? .39*wrap+1.03*close : -3.53*wrap-1.03*close;
      const loose=.084*(1-close);
      const start=-Math.PI/2;
      if(belt.visible) {
        waist(a,start,0);
        for(let i=0;i<links.length;i++) {
          const f=(i+1)/links.length;
          waist(b,start+length*f,loose*f*wrap);
          const link=links[i];
          link.position.lerpVectors(a,b,.5);
          link.scale.x=a.distanceTo(b)+.006;
          link.rotation.y=Math.atan2(a.z-b.z,b.x-a.x);
          a.copy(b);
        }
        buckle.position.copy(b);
        buckle.rotation.y=start+length;
      }
      if(t<=belting.start || release===1) continue;
      const weight=phase(side<0 ? belting.start : 24.71,side<0 ? 24.58 : 24.812)*(1-release);
      if(!weight) continue;
      const target=point(pouch,-.045,.032,0);
      if(side<0) {
        target.z+=.17*(1-phase(24.54,24.58));
        target.lerp(point(buckle,0,0,.04),phase(24.758,24.812));
      } else {
        target.copy(point(spine,.307,.10,.115)).lerp(point(buckle,0,0,.04),phase(24.797,24.819));
      }
      target.lerp(point(spine,side*.35,.081,.22),phase(24.906,24.95));
      reach(rig,side,target,weight,.93);
    }
  };
}

function createSneakerMotion(rig,side) {
  const {sneaker,ankle}=rig.legs[side];
  const right=side<0;
  const floor=.0705*rig.g.scale.x;
  const release=new THREE.Vector3(right ? .565 : .332,floor+(right ? .411 : .382),right ? -2.93 : -2.995);
  const flat=new THREE.Quaternion().setFromAxisAngle(up,right ? 2.68 : 2.82);
  sneaker.scale.setScalar(rig.g.scale.x);
  return function remove(u) {
    // Derive the transfer from the current ankle, never the previous frame.
    if(u<unshoe.clear) {
      ankle.getWorldPosition(sneaker.position);
      ankle.getWorldQuaternion(sneaker.quaternion);
      const pull=smoothstep(u,unshoe.grip,unshoe.clear);
      sneaker.position.lerp(release,pull);
      sneaker.quaternion.slerp(flat,pull);
    } else {
      sneaker.position.copy(release);
      sneaker.quaternion.copy(flat);
    }
    if(u>.08 && u<.84){
      const weight=smoothstep(u,.08,.33)*(1-smoothstep(u,unshoe.release,.84));
      reach(rig,side,point(sneaker,side*.05,.057,-.035),weight,.94);
    }
    const fall=THREE.MathUtils.clamp((u-unshoe.release)/(unshoe.landing-unshoe.release),0,1);
    sneaker.position.y-=(release.y-floor)*fall*fall;
  };
}

export function createDressing(root,rig,locker) {
  const {shelf1,shelf2,shelf3,handle}=locker;
  const phones=prop(root,rig.hp,shelf1,.015,.169,.323,Math.PI);
  const bag=prop(root,rig.pack,shelf2,.207,.265,.074,Math.PI);
  const fitBelt=createBelt(root,rig,shelf1);
  const remove={};
  const boots={};
  for(const s of [-1,1]) {
    remove[s]=createSneakerMotion(rig,s);
    const boot=prop(root,rig.legs[s].boot,shelf3,-.126-s*.107,.10,.12);
    boot.shaft=boot.item.getObjectByName('Boot shaft');
    boots[s]=boot;
  }

  // The loose shoulder strap follows the hand until the fitted straps take over.
  const webbing=new THREE.BoxGeometry(.034,1,.026);
  const straps=[0,1,2].map(()=>{
    const strip=new THREE.Mesh(webbing,rig.pack.material);
    root.add(strip);
    return strip;
  });
  function link(strip,a,b) {
    strip.position.copy(a).lerp(b,.5);
    strip.scale.y=a.distanceTo(b);
    strip.quaternion.setFromUnitVectors(up,b.sub(a).normalize());
  }

  const fold=new THREE.Group();
  const fabric=rig.bib.material;
  for(let i=0;i<3;i++){
    const layer=new THREE.Mesh(new THREE.BoxGeometry(.37,.071,.253),fabric);
    layer.position.set(0,(i-1)*.07,.01*(i%2));
    fold.add(layer);
  }
  const buckle=new THREE.Mesh(new THREE.BoxGeometry(.105,.049,.014),new THREE.MeshStandardMaterial({color:0xeeb257}));
  buckle.position.z=.134;
  fold.add(buckle);
  root.add(fold);
  const folded=point(shelf2,-.205,.13,.163);

  return function dress(t) {
    const phase=(a,b)=>smoothstep(t,a,b);
    function grip(s,target,start,hold,release,end,approach=.23,spread) {
      // Approach from outside the shelf, then slide the palm straight in.
      const ready=hold-(hold-start)*.32;
      const weight=phase(start,ready)*(1-phase(release,end));
      target.z+=approach*(1-phase(ready,hold));
      if(weight>0) reach(rig,s,target,weight,spread);
    }
    // The handle is part of the swinging door, including its first failed pull.
    if(t>19.7 && t<21.97) {
      const palm=point(handle,0,0,.015);
      palm.lerp(point(rig.spine,-.49,.14,.13),phase(21.3,21.59));
      palm.z+=.084*phase(21.3,21.43)*(1-phase(21.43,21.64));
      grip(-1,palm,19.7,20.23,21.57,21.97,.13,.53);
    }

    const wear=phase(23.88,unshoe.start);
    fold.visible=wear<1;
    rig.bib.visible=wear>0;
    rig.bib.scale.y=Math.max(.01,wear);
    if(t<unshoe.start){
      fold.position.copy(folded);
      fold.position.z+=.365*phase(23.12,23.51);
      fold.position.y+=.078*phase(23.12,23.51);
      fold.position.lerp(point(rig.spine,0,.17,.21),phase(23.51,24.18));
      fold.scale.setScalar(1-.8*wear);
      if(t>22.45) for(const s of [-1,1]) grip(s,point(fold,-s*.135,.036,.119),22.45,23.12,24.08,unshoe.start);
    }
    fitBelt(t);
    for(const s of [-1,1]) {
      const leg=rig.legs[s];
      leg.pant.visible=leg.shinO.visible=wear>0;
      leg.shin.visible=wear<1;
      leg.pant.scale.y=leg.shinO.scale.y=Math.max(.01,wear);
      const boot=boots[s];
      const start=bootStart(s), fitted=start+.26;
      const u=t-start;
      // Cancel only the ankle rotation, keeping the cuff on the shin through
      // the handoff and every subsequent foot roll.
      leg.shaft.quaternion.copy(leg.ankle.quaternion).invert();
      boot.shaft.quaternion.identity().slerp(leg.shaft.quaternion,smoothstep(u,.17,.26));
      const slip=shoePhase(t,s);
      remove[s](slip);
      leg.sock.visible=slip>unshoe.grip && t<fitted;
      // Hide the part of the sock already inside the leather toe box.
      leg.sock.scale.z=(.3+.7*smoothstep(slip,unshoe.grip,.52))*(1-.82*smoothstep(u,.18,.225));
      leg.sock.scale.y=(.52+.48*smoothstep(slip,unshoe.grip,.47))*(1-.8*smoothstep(u,.21,.245));
      // Carry each boot outside its knee. Bring the opening under the raised
      // toes, pull at the cuff and release before the sole meets the floor.
      boot.take(t,25.08,fitting.start,fitted);
      if(t>fitting.start && t<fitted) {
        const carry=point(rig.g,s*.37,0,s===1 ? .115 : .207);
        carry.y=.52;
        const align=smoothstep(u,.07,.18);
        const insert=smoothstep(u,.18,.26);
        const below=point(leg.boot,0,-.185,.083);
        boot.item.position.lerp(carry,phase(fitting.start,25.63)).lerp(below,align).lerp(point(leg.boot),insert);
        boot.item.quaternion.slerp(leg.boot.getWorldQuaternion(new THREE.Quaternion()),phase(fitting.start,25.69));
      }
      if(t>24.968 && t<fitted+.125) {
        const turn=phase(fitting.start,25.64);
        const cuff=point(t<fitted ? boot.shaft : leg.shaft,s*.068*turn,.163,.057*(1-turn));
        grip(s,cuff,24.968,25.08,fitted,fitted+.125);
      }
    }
    // Swing the bag around her right side. The palm changes from the carry
    // loop to the front of the strap, rather than following the bag behind her.
    rig.kit.visible=t>=28.27;
    const swing=phase(27.61,28.13);
    const outside=point(rig.spine,-.664,.115,.245-.65*swing);
    bag.move(t,27,27.34,27.81,28.27,outside);
    // Let the bag hang below the forearm before lifting it onto the back.
    bag.item.position.y-=.115*phase(27.36,27.6)*(1-phase(27.65,27.95));
    for(const strip of straps) strip.visible=t>=27 && t<28.27;
    if(t>26.51 && t<28.54) {
      const strap=point(t<28.27 ? bag.item : rig.pack,.07,.178,-.128);
      strap.lerp(point(rig.spine,-.385,.49,.356),phase(27.35,27.71));
      strap.lerp(point(rig.spine,-.15,.31,.186),phase(27.82,28.27));
      const tuck=phase(27.31,27.61)*(1-phase(27.84,28.19));
      grip(-1,strap,26.51,27,28.3,28.54,.145,.5-.22*tuck);
      if(straps[0].visible){
        const palm=point(rig.arms[-1].el,0,-.313,0);
        const anchor=point(bag.item,-.1,.18,.034);
        const crest=anchor.clone().lerp(palm,.5);
        crest.y+=.08;
        crest.lerp(point(rig.spine,-.16,.515,0),phase(27.8,28.24));
        link(straps[0],palm,crest.clone());
        link(straps[1],crest,anchor);
        link(straps[2],palm,point(bag.item,-.1,-.11,.08));
      }
    }
    phones.move(t,28.97,29.32,29.71,30.13,point(rig.hp,0,.195,.18));
    if(t>28.43 && t<30.82) {
      const headband=t<30.13 ? phones.item : rig.hp;
      for(const s of [-1,1]){
        const cup=point(headband,s*.205,0,.015);
        // Let go outwards and down past the cheeks, not through the shoulders.
        cup.lerp(point(rig.spine,s*.375,.5,.24),phase(30.16,30.52));
        const spread=THREE.MathUtils.lerp(s>0 ? .39 : .67,.84,phase(29,29.91));
        grip(s,cup,28.43,28.97,30.45,30.82,.24,spread);
      }
    }
  };
}
