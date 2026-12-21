import * as THREE from 'three';
import { addPatrolUnit } from './drones.js';
import { addImpact, impactMaterial } from './impacts.js';
import { waterline } from './sublevel.js';
import { palette } from './palette.js';
import { createSplats } from './splats.js';
import { shots as volley } from './encounter.js';

// K-7 on patrol: the same airframe as the wrecks, intact and powered.
// Everything below is a pure function of narrative time t and the ambient
// clock, so pause and replay always land on the same frame.
const {mint}=palette;

const smooth=(a,b,x)=>{
  const s=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return s*s*(3-2*s);
};

// Flight path in world space. The unit crosses outside the window wall
// (x=-7.5), returns to the empty bay at z=-4.54, pushes through the pane
// and ends hovering toward -x of the group of characters.
const PATH=[
  [13,   -8.7 , 4.2 , 20   ],
  [19,   -8.1 , 2.65,  9   ],
  [25,   -8.1 , 2.65,  2   ],
  [31,   -9.4 , 4.6 ,-13   ],
  [165,  -10.2, 4.8 , 14   ],
  [170,  -8.15, 2.9 , -1.2 ],
  [174.5,-8.05, 2.78, -4.0 ],
  [177.5,-8.0 , 2.72, -4.54],
  [178.9,-7.42, 2.6 , -4.54],
  [181.5,-5.6 , 2.3 , -4.45],
  [185,  -2.8 , 1.85, -4.2 ],
];
// Nose yaw per keyframe: flying -z is ~PI, entering the room is +x (PI/2),
// on station it tracks her from the landing to the gate.
const YAW=[
  [13,Math.PI],[31,-3.0],[165,-3.0],[170,2.95],[176,Math.PI/2],
  [182,Math.PI/2],[184.6,2.02],[185.5,2.02],[187,2.25],[236.2,2.25],[237.6,2.7],[244.4,2.7],
];

// Pane between the two surviving mullions.
export const PANE={x:-7.52, y0:1.77, y1:3.84, z0:-5.65, z1:-3.43};
PANE.cy=(PANE.y0+PANE.y1)/2;
PANE.cz=(PANE.z0+PANE.z1)/2;
const CRACK_T=178.0, BREAK_T=178.45;

function sample(keys,t){
  if(t<=keys[0][0]) return keys[0].slice(1);
  const last=keys[keys.length-1];
  if(t>=last[0]) return last.slice(1);
  for(let i=1;i<keys.length;i++){
    if(t<keys[i][0]){
      const s=smooth(keys[i-1][0],keys[i][0],t);
      return keys[i-1].slice(1).map((v,j)=>v+(keys[i][j+1]-v)*s);
    }
  }
  return last.slice(1);
}
function sampleYaw(t){
  const keys=YAW;
  if(t<=keys[0][0]) return keys[0][1];
  if(t>=keys[keys.length-1][0]) return keys[keys.length-1][1];
  for(let i=1;i<keys.length;i++){
    if(t<keys[i][0]){
      const s=smooth(keys[i-1][0],keys[i][0],t);
      let d=keys[i][1]-keys[i-1][1];
      d-=Math.round(d/(Math.PI*2))*Math.PI*2; // shortest arc
      return keys[i-1][1]+d*s;
    }
  }
  return keys[keys.length-1][1];
}

export function createPatrol(scene,kit,camera) {
  const {random,surface}=kit;
  const unit=addPatrolUnit(scene,kit);
  const drone=unit.drone;
  drone.traverse(part=>{if(part.material?.map) part.material.transparent=false;});

  // A narrow pool of red light follows the end of the search beam.
  const ringGlow=new THREE.Mesh(
    new THREE.TorusGeometry(.15,.012,6,18),
    new THREE.MeshBasicMaterial({color:mint,toneMapped:false,transparent:true,opacity:.5}));
  ringGlow.rotation.x=Math.PI/2;
  ringGlow.position.y=-.2;
  drone.add(ringGlow);
  const eyeMat=new THREE.MeshBasicMaterial({color:0xff2b18,toneMapped:false});
  unit.eye.material=eyeMat;
  const scanMat=new THREE.MeshBasicMaterial({
    color:0xff5236,toneMapped:false,transparent:true,opacity:0,
    side:THREE.DoubleSide,depthWrite:false,fog:false});
  const scan=new THREE.Mesh(new THREE.ConeGeometry(.62,2.4,12,1,true),scanMat);
  scan.geometry.translate(0,-1.2,0); // apex at the hull
  scan.position.set(0,-.18,.18);
  drone.add(scan);
  const down=new THREE.Vector3(0,-1,0);
  const focus=new THREE.Vector3();
  const spill=kit.lamp(scene,0xff3424,0,0,0,0,.89);
  const flash=new THREE.Mesh(
    new THREE.SphereGeometry(.075,8,6),
    new THREE.MeshBasicMaterial({color:0xffa45e,toneMapped:false,transparent:true}));
  flash.position.set(0,-.05,.46);
  drone.add(flash);

  // Tracer beams are rebuilt each active frame between muzzle and target.
  const tracerMat=new THREE.MeshBasicMaterial({
    color:0xff5030,toneMapped:false,transparent:true,opacity:0,depthWrite:false});
  const tracer=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,1,6),tracerMat);
  tracer.visible=false;
  scene.add(tracer);

  // Persistent impact marks, grown from zero at each shot.
  const concrete=impactMaterial(kit,false),metal=impactMaterial(kit,true);
  const shots=volley.map(shot=>{
    const normal=shot.floor ? [0,1,0] : [0,0,1];
    const mark=addImpact(scene,shot.floor ? concrete : metal,shot.point,normal,.31,random()*6);
    return {...shot,mark,target:new THREE.Vector3(...shot.point)};
  });

  // --- The pane in the empty bay ---------------------------------------
  // A faint translucent sheet until it cracks; the decal draws the fracture
  // and seeded shards carry the breakaway.
  const paneMat=new THREE.MeshLambertMaterial({
    color:0xb9d2cc,transparent:true,opacity:.16,depthWrite:false});
  const pane=new THREE.Mesh(
    new THREE.BoxGeometry(.03,PANE.y1-PANE.y0,PANE.z1-PANE.z0),paneMat);
  pane.position.set(PANE.x,PANE.cy,PANE.cz);
  scene.add(pane);

  const crackMat=surface(96,96,c=>{
    c.strokeStyle='#22383a';
    const cx=52,cy=48;
    for(let i=0;i<9;i++){
      const a=i*.7+random()*.4;
      c.globalAlpha=.5+random()*.5;
      c.lineWidth=1.5+random()*1.6;
      c.beginPath();c.moveTo(cx,cy);
      let r=4+random()*6;
      for(let k=0;k<4;k++){
        c.lineTo(cx+Math.cos(a+(random()-.5)*.5)*r,
                 cy+Math.sin(a+(random()-.5)*.5)*r);
        r+=8+random()*16;
      }
      c.stroke();
    }
    c.globalAlpha=.9;
    c.strokeStyle='#f6fbf4';
    c.beginPath();c.arc(cx,cy,5+random()*3,0,7);c.stroke();
  });
  crackMat.alphaTest=0; // let the decal fade instead of popping out
  const cracks=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.05),crackMat);
  cracks.rotation.y=Math.PI/2;
  cracks.position.set(PANE.x+.02,PANE.cy,PANE.cz);
  scene.add(cracks);

  // Shards: seeded at construction only. Inside pieces are pushed into the
  // room and drop to the sublevel water; outside pieces fall out of view.
  const shardMat=new THREE.MeshBasicMaterial({color:0xb7e9ed,transparent:true,depthWrite:false,opacity:.72});
  const shards=[];
  for(let i=0;i<28;i++){
    const r=.06+random()*.17;
    const shard=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.8,.012,3),shardMat);
    const inside=i<20;
    const p0=new THREE.Vector3(
      PANE.x,
      PANE.y0+.1+random()*(PANE.y1-PANE.y0-.2),
      PANE.z0+.1+random()*(PANE.z1-PANE.z0-.1));
    const release=BREAK_T+random()*.28;
    const v0=new THREE.Vector3(
      inside ? .55+random()*1.85 : -(.2+random()*.5),
      .1+random()*.3,
      (random()-.5)*.9);
    const spin=new THREE.Vector3(random()-.5,random()-.5,random()-.5).multiplyScalar(7);
    shard.visible=false;
    scene.add(shard);
    shards.push({shard,p0,v0,spin,release,inside,splash:0});
  }
  // Time each inside shard reaches the water, and where it lands.
  const G=9.8;
  for(const s of shards){
    if(!s.inside) continue;
    const drop=s.p0.y-waterline;
    const dt=(s.v0.y+Math.sqrt(s.v0.y*s.v0.y+2*G*drop))/G;
    s.splash=s.release+dt;
    s.splashPos=new THREE.Vector3(s.p0.x+s.v0.x*dt,waterline+.012,s.p0.z+s.v0.z*dt);
  }
  const rings=shards.filter(s=>s.inside && s.splashPos.x>-6.04).map(s=>{
    const m=new THREE.Mesh(new THREE.RingGeometry(.42,.5,20),
      new THREE.MeshBasicMaterial({color:0x9fc4b4,toneMapped:false,
        transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
    m.rotation.x=-Math.PI/2;
    m.position.copy(s.splashPos);
    scene.add(m);
    return {m,at:s.splash};
  });

  const P=new THREE.Vector3(),P2=new THREE.Vector3(),DIR=new THREE.Vector3();
  const dust=createSplats(camera);
  const motes=Array.from({length:42},(_,i)=>{
    const y=PANE.cy+random()*1.7-.85,z=PANE.cz+random()*1.9-.95;
    const r=i%4 ? .026 : .18;
    return {y,z,speed:.7+random()*2.3,sample:dust.add(PANE.x,y,z,r,r,r,0,0,0xffe2aa,0)};
  });
  const cloud=dust.build('Ventanal / 3D Gaussians',{dynamic:true});
  scene.add(cloud);
  const wake={x:PANE.x,z:PANE.cz,blast:0,swing:0};

  function update(t,ambient,reduced,pickup){
    spill.intensity=0;
    // Airframe on the path; hidden outside its two appearances.
    drone.visible=(t>13.5&&t<31.5)||(t>164.5 && t<249);
    if(!drone.visible && t<164.5){
      cloud.visible=tracer.visible=cracks.visible=false;
      pane.visible=true;
      paneMat.opacity=.16;
      for(const {shard} of shards) shard.visible=false;
      for(const {mark} of shots) mark.visible=false;
      for(const {m} of rings) m.visible=false;
      return null;
    }
    const p=sample(PATH,t);
    P.set(p[0],p[1],p[2]);
    if(t>=184){
      // Loitering drift lives on the ambient clock: it stays alive even
      // when narrative time is frozen at t=185. Reduced motion holds still.
      const w=reduced?0:smooth(184,185,t);
      P.x+=w*(.22*Math.sin(ambient*.13)+.05*Math.sin(ambient*.9+1.7));
      P.y+=w*.055*Math.sin(ambient*1.1+.4);
      P.z+=w*.09*Math.sin(ambient*.17+2.9);
    }
    drone.position.copy(P);
    drone.rotation.set(0,sampleYaw(t),0,'YXZ');
    // Slight nose-down with forward speed, sampled from the path itself.
    P2.set(...sample(PATH,t+.25));
    const speed=P2.distanceTo(P)/.25;
    drone.rotation.x=Math.min(.22,speed*.09);

    // Glows: slow ring pulse and a blinking sensor, both on the clock.
    const blink=reduced?.65:.55+.45*Math.max(0,Math.sin(ambient*5.2));
    eyeMat.color.setRGB(1.15*blink,.16*blink,.1*blink);
    ringGlow.material.opacity=reduced?.4:.38+.14*Math.sin(ambient*2.3);

    // Sweep from boots to face and settle on the chest. Holding the choice
    // should hold the lock, not repeat the scan or trigger an attack.
    const search=smooth(180.6,182.6,t);
    const lock=smooth(183.58,184.53,t);
    const pursue=smooth(185.3,186.59,t);
    const retreat=smooth(236,237.54,t);
    const scanOn=smooth(176,177.5,t)*(1-smooth(237.6,238.12,t));
    const sweep=reduced ? .75 : smooth(181.79,183.64,t);
    focus.set(.2-.64*pursue-.93*retreat,.19+1.54*sweep-.47*lock,-5.56-.62*pursue-.9*retreat);
    const charge=shots.reduce((power,shot)=>{
      const dt=(shot.pickup ? pickup : t)-shot.at;
      return Math.max(power,smooth(-.37,0,dt)-smooth(0,.24,dt));
    },0);
    scan.visible=scanOn>0;
    if(scan.visible){
      const radius=1-.65*lock+.18*pursue;
      const firing=Math.max(smooth(.03,.66,pickup),smooth(185,185.53,t));
      scanMat.opacity=scanOn*(.047+.057*search+.05*lock)*(1-.87*charge)*(1-.79*firing);
      spill.position.copy(focus);
      spill.position.x-=.28;
      spill.position.z+=.14;
      spill.intensity=.51*search*(1-.81*lock)*(1-.87*charge)*(1-firing);
      drone.worldToLocal(focus).sub(scan.position);
      focus.lerp(DIR.set(0,-1.56,1.85),1-search);
      scan.scale.set(radius,focus.length()/2.4,radius);
      scan.quaternion.setFromUnitVectors(down,focus.normalize());
      eyeMat.color.setRGB(1.24+2.7*charge,.045,.022);
    }

    // --- Shots -----------------------------------------------------------
    flash.visible=!reduced && charge>0;
    flash.scale.setScalar(.36+charge);
    flash.material.opacity=charge;
    tracer.visible=false;
    drone.updateMatrixWorld(true);
    for(const shot of shots){
      const dt=(shot.pickup ? pickup : t)-shot.at;
      shot.mark.visible=dt>0;
      shot.mark.scale.setScalar(smooth(0,.25,dt));
      if(dt>=0&&dt<.22){
        drone.localToWorld(DIR.set(0,-.05,.46));
        const len=DIR.distanceTo(shot.target);
        tracer.visible=true;
        tracer.position.copy(DIR).add(shot.target).multiplyScalar(.5);
        tracer.scale.set(1,len,1);
        tracer.quaternion.setFromUnitVectors(
          new THREE.Vector3(0,1,0),DIR.sub(shot.target).normalize());
        tracerMat.opacity=(reduced ? .44 : .98)*(1-dt/.22);
      }
      if(!reduced && dt>=0 && dt<.34){
        spill.position.copy(shot.target).addScaledVector(down,shot.floor ? -.18 : 0);
        if(!shot.floor) spill.position.z+=.19;
        spill.intensity=1.13*(1-dt/.34)**2;
      }
    }

    // --- The pane --------------------------------------------------------
    const cracked=smooth(CRACK_T,CRACK_T+.5,t);
    crackMat.opacity=cracked*(1-smooth(BREAK_T,BREAK_T+.5,t));
    cracks.visible=crackMat.opacity>0;
    paneMat.opacity=.16*(1-smooth(BREAK_T-.15,BREAK_T+.3,t));
    pane.visible=paneMat.opacity>.005;

    const age=t-BREAK_T;
    cloud.visible=!reduced && age>0 && age<2.3;
    if(cloud.visible){
      for(const {y,z,speed,sample} of motes){
        sample.x=PANE.x+speed*age;
        sample.y=y-.29*age*age;
        sample.z=z+.3*Math.sin(speed*age);
        sample.opacity=(sample.sx>.1 ? .1 : .64)*(1-age/2.3);
      }
      dust.refresh();
    }
    for(const s of shards){
      const dt=t-s.release;
      if(dt<=0){ s.shard.visible=false; continue; }
      const y=s.p0.y+s.v0.y*dt-.5*G*dt*dt;
      s.shard.position.set(s.p0.x+s.v0.x*dt,y,s.p0.z+s.v0.z*dt);
      s.shard.rotation.set(s.spin.x*dt,s.spin.y*dt,s.spin.z*dt);
      // Gone once under water or far below the exterior grade.
      s.shard.visible=!reduced && y>(s.inside?waterline-.06:-7);
    }
    for(const r of rings){
      const dt=t-r.at;
      const on=dt>0&&dt<1.4;
      r.m.visible=on && !reduced;
      if(on){
        const s=.12+dt*.55;
        r.m.scale.setScalar(s);
        r.m.material.opacity=.5*(1-dt/1.4);
      }
    }
    if(t<CRACK_T || t>182) return null;
    wake.blast=age>0 ? .28*Math.sin(age*7)*Math.exp(-2.6*age) : 0;
    // The nose parts the vines; hold them aside until the tail clears the pane.
    const through=P.x-PANE.x;
    const push=smooth(-.28,.03,through)*(1-smooth(.48,1.26,through));
    const release=Math.max(0,t-180.35);
    wake.swing=1.05*push-.4*Math.sin(release*6)*Math.exp(-release*2.6);
    return wake;
  }
  return {drone,update};
}
