import * as THREE from 'three';
import { workshop } from './workshop.js';
import { createSplats } from './splats.js';
import { addDrone } from './drones.js';
import { addRemains } from './remains.js';
import { impactMaterial } from './impacts.js';
import { reclaimFactory, windowLight } from './reclaimed.js';
import { bayPlate, relayCabinet } from './industrial.js';
import { enamel, palette } from './palette.js';
import { buildSublevel, floor, waterline } from './sublevel.js';
import { createPatrol } from './patrol.js';

const {graphite:tar,petrol:steel,seam,copper,ochre,ivory}=enamel;

export function createFactory({scene,camera,sun}) {
  const kit=workshop(scene);
  const {box,group,pipe,random,patina,bright,lamp}=kit;
  const root=group(scene,0,0,0);
  const splats=createSplats(camera);
  const concrete=patina('#87816b','#3c3428',154);
  const masonry=patina('#666a59','#383527',174);
  const green=patina('#344e49','#713d24',168);
  const oxide=patina('#875037','#392319',68);
  const iron=patina('#524941','#352821',64);
  const warning=patina('#c78331','#4b3125',28,c=>{
    c.strokeStyle='#272f2b';
    c.lineWidth=12;
    for(let i=-20;i<100;i+=30){
      c.beginPath();c.moveTo(i,28);c.lineTo(i+19,0);c.stroke();
    }
  });
  const distance=camera.position.length();
  scene.fog=new THREE.Fog(palette.midShadow,distance+1.45,distance+19.45);
  sun.position.set(-10,4.08,.81);
  Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-10,top:10,far:36});
  sun.shadow.camera.updateProjectionMatrix();

  function landing(x,z,w,d) {
    const slab=group(root,x,0,z);
    box(slab,masonry,0,-.3,0,w,.49,d);
    box(slab,tar,0,-.54,0,w+.03,.13,d+.03);
    const nx=Math.ceil(w/1.5),nz=Math.ceil(d/1.5);
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){
      const tile=box(slab,concrete,((i+.5)/nx-.5)*w,-.045,((j+.5)/nz-.5)*d,
        w/nx-.016,.09,d/nz-.016);
      tile.rotation.y=random()<.5 ? 0 : Math.PI;
    }
    for(const a of [-1,1])for(const b of [-1,1]){
      const leg=group(slab,a*(w/2-.32),0,b*(d/2-.32));
      box(leg,steel,0,-5.5,0,.39,10.3,.39);
      box(leg,iron,0,-.69,0,.59,.38,.59);
      for(const y of [-1.1,-2.38,-3.9,-5.34,-7.1,-8.8]) box(leg,oxide,0,y,0,.46,.102,.46);
      const trim=group(slab,a*(w/2-.25),-.297,b*(d/2+.007),b>0 ? 0 : Math.PI);
      for(const side of [-1,1]){
        box(trim,steel,side*.14,0,0,.065,.45,.069);
        for(const y of [-.133,.133]) box(trim,copper,side*.14,y,.039,.045,.045,.018);
      }
    }
    return slab;
  }
  landing(0,0,4.8,4.8);
  const entrance=landing(0,8.45,5,2.1);
  workshopExit(entrance,kit,splats,{concrete,masonry,green,iron,oxide,warning});
  landing(-6.65,0,1.7,4.3);
  landing(.35,-6.1,6.5,2.9);
  // Every span uses the local Z axis. Missing rail sections are confined
  // to individual bays, leaving the surviving rails and deck parallel.
  function bridge(x,z,length,yaw,gaps,damaged=false) {
    const span=group(root,x,0,z,yaw);
    const count=Math.round(length/.125),pitch=length/count;
    const bays=Math.round(length/1.32),bay=length/bays;
    for(let i=0;i<count;i++){
      const cut=damaged && i>count*.58 && i<count*.71;
      const slat=box(span,i%8 ? iron : oxide,cut ? -.22 : 0,-.056,(i+.5)*pitch,cut ? .86 : 1.3,.102,pitch*.7);
      if(cut && i%3===0) slat.rotation.z=-.105;
    }
    for(let i=-2;i<=2;i++) box(span,tar,i*.215,-.055,length/2,.03,.106,length);
    for(const s of [-1,1]){
      const rail=group(span,s*.656,0,0);
      box(rail,steel,0,-.17,length/2,.15,.36,length);
      box(rail,oxide,0,.047,length/2,.094,.118,length);
      box(rail,iron,0,-.32,length/2,.19,.082,length);
      if(s<0) pipe(rail,copper,.063,[s*.14,-.23,0],[s*.14,-.26,length/2],[s*.14,-.23,length]);
      for(let i=0;i<=bays;i++){
        const z=i*bay;
        box(rail,i%3 ? oxide : steel,0,.51,z,.077,1.02,.078);
        box(rail,steel,0,.111,z,.142,.23,.16);
        box(rail,iron,0,.999,z,.105,.111,.096);
        if(!i || i===bays){
          box(rail,ochre,0,.853,z,.084,.11,.085);
          box(rail,tar,0,.785,z,.085,.028,.086);
        }
        if(i===bays) continue;
        if(gaps.includes(s*(i+1))){
          pipe(rail,oxide,.036,[0,1,z],[.017*s,.97,z+.18],[.21*s,.78,z+.36]);
          pipe(rail,steel,.032,[0,.51,z+bay],[.04*s,.5,z+bay-.21],[.19*s,.14,z+bay-.36]);
        } else {
          for(const y of [.5,1]) box(rail,oxide,0,y,z+bay/2,.068,.07,bay);
        }
        box(rail,steel,0,-.39,z+bay/2,.19,.19,.13);
      }
    }
    for(const end of [0,length]) box(span,warning,0,.006,end,1.25,.012,.13);
    return span;
  }
  bridge(0,2.4,5,0,[2,3,-4],true);
  bridge(0,-4.65,2.25,0,[1]);
  bridge(-5.8,0,3.4,Math.PI/2,[-2]);
  const broken=bridge(2.4,0,4.65,Math.PI/2,[-1,-2,3],true);
  broken.rotation.order='YXZ';
  broken.rotation.x=.19;
  // The fallen end rests on a trestle. Its legs straddle the S1 grate.
  const bearing=4.38;
  const seat=group(root,2.4+bearing*Math.cos(broken.rotation.x),0,0);
  const top=-bearing*Math.sin(broken.rotation.x)-.33;
  box(seat,iron,0,top-.115,0,.45,.23,2.35);
  for(const s of [-1,1]){
    box(seat,steel,0,(top+floor)/2,s*.99,.29,top-floor,.28);
    box(seat,oxide,0,top-.29,s*.99,.42,.21,.41);
    box(seat,steel,0,top-.51,s*.67,.16,.91,.16).rotation.x=-s*.78;
    for(const h of [waterline+.14,-4.1]) box(seat,copper,0,h,s*.99,.34,.084,.33);
  }
  pipe(root,tar,.034,[2.17,-.3,.84],[3.5,-2,.92],[5,-1.8,.8],[5.94,-.91,.74]);
  for(const x of [-1,1])for(const z of [-1,1]){
    const corner=group(root,x*2.32,0,z*2.32);
    for(const k of [0,1]) {
      const run=group(corner,0,0,0,k ? Math.PI/2 : 0);
      const len=x===1 && z===1 ? .43 : 1.21;
      const dir=k ? -x : -z;
      box(run,steel,0,.36,dir*len,.073,.73,.073);
      for(const y of [.34,.73]) box(run,oxide,0,y,dir*len/2,.061,.063,len);
    }
    box(corner,steel,0,.384,0,.105,.82,.105);
  }

  // The oblique view sees past the jamb: retract the rear edge out of sight too.
  const travel=1.31, pocketEdge=travel+1.06+.04, endCap=.096;
  function gate(parent,x,number) {
    const door=group(parent,x,0,.12);
    const active=number==='14';
    if(!active) box(door,tar,0,1.6,0,2.93,3.32,.21);
    const panels=[];
    for(const s of [-1,1]){
      const leaf=active ? group(scene,x,.018,-7.51) : door;
      panels.push(leaf);
      if(active){
        leaf.name=`14 / ${s}`;
        // Even the raised digits and vents must fit between the wall and
        // the two fixed pocket faces when the leaves retract.
        leaf.scale.set(1,.98,.5);
        box(leaf,tar,s*.53,1.5,0,1.06,3,.12);
        const width=pocketEdge-1.04;
        const middle=s*(1.04+width/2);
        box(door,green,middle,1.5,.113,width,3,.056);
        box(door,oxide,middle,1.52,.154,width,.106,.025);
        box(door,iron,middle,.134,.154,width,.27,.025);
        box(door,iron,s*(pocketEdge+endCap/2),1.5,.007,endCap,3,.279);
      }
      box(leaf,green,s*.52,1.48,.12,1.02,2.96,.14);
      box(door,iron,s*1.21,1.59,active ? .266 : .22,.29,3.22,active ? .268 : .36);
      box(leaf,oxide,s*.52,1.19,.206,1.035,.135,.04);
      box(leaf,seam,s*.54,2.26,.22,.67,.52,.05);
      for(let i=0;i<4;i++) box(leaf,steel,s*.54,2.085+i*.107,.26,.63,.039,.042);
      box(leaf,iron,s*.53,.55,.208,.82,.76,.063);
      box(leaf,green,s*.53,.55,.249,.75,.68,.029);
      for(const y of [.28,.53,2.53,2.84]) box(door,copper,s*1.21,y,.415,.184,.085,.067);
    }
    box(door,tar,0,3.21,.16,3.13,.47,.61);
    box(door,warning,0,3.036,.49,2.41,.122,.034);
    bayPlate(kit,panels,number);
    for(const s of [-1,1]){
      box(door,steel,s*1.21,1.59,.409,.192,2.49,.032);
      for(const y of [.46,2.39]) box(door,warning,s*1.21,y,.44,.219,.28,.03);
    }
    box(door,steel,1.22,1.3,.47,.35,.78,.19);
    box(door,tar,1.22,1.3,.59,.21,.64,.09);
    if(!active){
      box(door,ochre,1.22,1.12,.66,.257,.11,.095);
      box(door,ivory,1.22,1.53,.644,.15,.037,.014);
      return;
    }
    const cover=group(scene,x+1.36,1.19,-6.69);
    box(cover,iron,-.14,0,0,.29,.43,.05);
    box(cover,warning,-.14,-.13,.031,.24,.074,.017);
    const screws=[-.213,-.067].map(offset=>{
      const screw=group(cover,offset,.015,.034);
      box(screw,ivory,0,0,-.004,.039,.039,.01);
      box(screw,tar,0,0,.002,.026,.009,.005);
      return screw;
    });
    box(door,copper,1.36,1.19,.712,.031,.407,.064);
    const grip=box(scene,ochre,x+1.22,1.3,-6.754,.225,.085,.069);
    const led=bright(palette.amberLed);
    box(door,led,1.22,1.53,.644,.18,.059,.018);
    const spill=lamp(scene,0xffc776,x,2.25,-7.95,0,4);
    function update(t){
      const phase=(a,b)=>THREE.MathUtils.smoothstep(t,a,b);
      const open=phase(235.76,236.91)-phase(241.1,241.77);
      panels[0].position.x=x-travel*open;
      panels[1].position.x=x+travel*open;
      // The spring-loaded cover swings clear only after the bit is back in the pouch.
      cover.rotation.y=phase(219.07,219.79)*2.94;
      grip.position.y=1.3-.28*phase(235.35,235.71);
      led.color.setHex(t>=223 ? palette.greenLed : t>=197 ? palette.redOrange : palette.amberLed);
      spill.intensity=open*6;
    }
    return {update,grip,screws};
  }

  const wall=group(root,-7.5,0,0,Math.PI/2);
  const sky=bright(new THREE.Color(1.6,1.06,.49));
  box(wall,masonry,-7.95,-4.92,-.21,31,11.48,.42);
  box(wall,masonry,-16.57,3.1,-.21,13.77,4.56,.42);
  box(wall,green,-2.95,.36,.014,21,1.06,.076);
  for(const x of [-1,1]){
    const bay=group(wall,x*5.65,0,0);
    const glass=box(bay,sky,x<0 ? .98 : 0,3.24,-1.9,11,7.25,.065);
    glass.material.fog=false;
    for(let j=-5;j<=5;j++){
      if(x>0 && (j===-1 || j===-2)){
        box(bay,tar,j*.74,1.33,-.11,.07,.88,.114);
        box(bay,tar,j*.74,4.7,-.11,.07,1.72,.114);
      } else box(bay,tar,j*.74,3.22,-.11,.07,4.68,.114);
      if(j%3===0) box(bay,steel,j*.74,1.71,.06,.18,8.65,.28);
    }
    for(const y of [1.04,1.77,3.84,4.96]) box(bay,steel,0,y,-.043,7.42,.117,.2);
    box(bay,iron,0,.96,.027,7.69,.174,.76);
  }
  box(wall,masonry,0,2.82,-.21,3.82,5.7,.42);
  box(wall,green,-2.95,8.39,-.21,21,6.5,.42);
  gate(wall,0,'12');
  const far=group(root,0,0,-7.55);
  // A real opening into a short service passage, including the painted bands.
  const entryX=-1.39, wallDepth=.5, passageDepth=3.75;
  function split(mat,y,z,h,d,left,right,gap=pocketEdge+endCap){
    for(const [a,b] of [[left,entryX-gap],[entryX+gap,right]])
      box(far,mat,(a+b)/2,y,z,b-a,h,d);
  }
  split(masonry,1.5,-wallDepth/2,3,wallDepth,-7.95,22.51,1.04);
  box(far,masonry,7.28,7.3,-.25,30.46,8.6,.5);
  box(far,masonry,7.28,-5.33,-.25,30.46,10.66,.5);
  split(green,.775,.021,1.55,.05,-12,12);
  split(oxide,1.52,.061,.106,.068,-12,12);
  split(iron,.134,.093,.27,.178,-12,12);
  box(far,concrete,entryX,-.11,-1.87,2.08,.22,3.74);
  box(far,iron,entryX,-.024,.016,2.08,.06,.23);
  for(const z of [-.051,.068]) box(far,steel,entryX,.008,z,2.08,.008,.024);
  box(far,tar,entryX,1.5,-3.72,2.2,3,.15);
  // Butt the lining against the back of the masonry. Both share the same
  // inside face, so any overlap flickers during the camera push.
  for(const s of [-1,1]){
    box(far,green,entryX+s*1.12,1.5,-(wallDepth+passageDepth)/2,.16,3,passageDepth-wallDepth);
  }
  const access=gate(far,entryX,'14');
  // The main view sees over the lintel; S1's reflection sees the underside
  // of each pocket beyond the landing. Keep the sill below the sliding leaf.
  const lintelHalf=3.13/2;
  for(const side of [-1,1]){
    box(far,tar,entryX+side*(lintelHalf+pocketEdge)/2,2.9875,.1025,
      pocketEdge-lintelHalf,.025,.205);
    box(far,tar,entryX+side*(1.04+pocketEdge)/2,.009,.1025,
      pocketEdge-1.04,.01,.205);
  }
  for(const x of [-6.7,-4.08,.21,3.02,5.8,8.22]) {
    const atPocket=Math.abs(x-entryX)<pocketEdge;
    // Keep the impact face in place, but recess neither the post nor its bands into the track.
    if(atPocket) for(const y of [-.34,3.48,6.22]) box(far,iron,x,y,.16,.237,.24,.32);
    box(far,steel,x,.7,atPocket ? .425 : .06,.24,12,atPocket ? .22 : .39);
    for(let j=-3;j<7;j++) box(far,tar,x,j+.32,atPocket ? .445 : .07,.31,.138,atPocket ? .29 : .48);
  }
  for(const shell of [wall,far]){
    const side=shell===wall ? -1 : 1;
    box(shell,green,side*16,1.56,.02,13,.16,.09);
    box(shell,oxide,side*16,1.45,.02,13,.052,.09);
    for(const x of [10.65,13.14,15.63,18.12,20.61]){
      box(shell,steel,side*x,.35,.07,.26,12,.38);
      for(const y of [-2.3,-.38,1.54,3.46,5.38]) box(shell,oxide,side*x,y,.07,.36,.16,.5);
    }
    for(const [y,color,r] of [[-1.02,iron,.15],[-1.39,copper,.102],[-1.65,steel,.09],[3.96,oxide,.114],[4.31,steel,.18]]){
      pipe(shell,color,r,[-10,y,.33],[0,y,.33],[10,y,.33]);
      for(let x=-8;x<9;x+=2.37) box(shell,tar,x,y,.33,.095,2*r+.056,2*r+.062);
    }
    for(const y of [-2.75,4.85]){
      box(shell,steel,0,y,.72,22,.188,1.51);
      for(let x=-9;x<=10;x+=1.47) {
        box(shell,iron,x,y+.48,1.47,.061,1,.067);
        box(shell,tar,x,y-.4,.77,.11,.111,1.58).rotation.x=-.5;
      }
      for(const h of [.53,1]) box(shell,oxide,0,y+h,1.47,22,.064,.067);
    }
    for(let i=0;i<4;i++){
      box(shell,tar,0,6.25+i*.33,.28,15,.18,.25);
    }
  }
  for(const x of [2.59,2.28,2.13]) pipe(far,x===2.59 ? oxide : tar,x===2.59 ? .093 : .048,
    [x,.03,.162],[x,2.8,.162],[x+.3,3.34,.162],[6.72,3.34,.162]);
  for(const [x,y] of [[.73,2.15],[1.24,1.83],[1.86,2.61],[.86,2.69],[1.79,1.36]]){
    const z=Math.abs(x-entryX)<pocketEdge ? .28 : .089;
    box(far,tar,x,y,z,.12,.134,.032).rotation.z=x;
    splats.add(x,y,far.position.z+z+.041,.152,.18,.026,0,x,0x14100c,.82);
  }
  for(const x of [-.42,.5,1.17]) pipe(far,tar,.026,[x,3.97,.38],[x+.4,3.13,.46],[x+.94,2.82,.34],[x+1.5,3.9,.42]);

  // The fight is over: the only powered object on the far landing is the wrist terminal.
  const mantis=addRemains(group(root,1.28,0,-7.09,.18),kit,splats);
  // The loose cell stays on the concrete. Only the pistol escapes static batching.
  scene.attach(mantis.gun);
  const scorch=impactMaterial(kit,true);
  const wreck=addDrone(group(root,1.15,0,.43,-.06),kit,1,scorch);
  const scar=wreck.getObjectByName('Plasma / K-7');
  addDrone(group(root,-1.72,0,.15,2.38),kit,0,scorch);
  addDrone(group(root,2.75,0,-5.39,1.66),kit,1,scorch);
  const movement=reclaimFactory(scene,root,kit,splats);
  relayCabinet(kit,root,-1.24,-1.95,.21);
  relayCabinet(kit,root,-2.51,-6.37,.18);
  buildSublevel(root,kit,{bridge,gate,concrete,masonry,iron,oxide,warning});
  const patrol=createPatrol(scene,kit,camera);
  const shade=windowLight(scene,camera,sun,patrol.drone);
  // These painted surfaces are opaque; write their depth before the splats.
  root.traverse(o=>{ if(o.material?.map) o.material.transparent=false; });
  kit.batch(root);
  scene.add(splats.build('Factory / 3D Gaussians'));
  lamp(scene,0xffce94,1.29,2.65,-5.52,7.55,4.35);
  lamp(scene,0xffd69d,-1.1,3.9,1.02,11.1,7);
  lamp(scene,0xffd2a1,-1.13,3.11,7.62,7.37,5);
  lamp(scene,0xffdea0,-4.55,1.88,.5,4.8,5.6);
  lamp(scene,0xf7d2a2,-2.41,1.83,-4.48,4.6,4.72);
  function update(t,ambient,reduced,pulse,pickup){
    const wake=patrol.update(t,ambient,reduced,pickup);
    shade();
    movement(ambient,reduced,wake);
    access.update(t);
    mantis.screen.material.color.setHex(palette.amberLed).multiplyScalar(.85+1.8*pulse);
    mantis.light.intensity=.19+.93*pulse;
  }
  return {update,gun:mantis.gun,bib:mantis.bib,drone:patrol.drone,scar,gate:access};
}

// The reverse of the prologue's open pocket door. Cut the room away on the
// camera side, keeping the floor, sill and release lever in the foreground.
function workshopExit(slab,{box,group,pipe,bright},splats,{concrete,masonry,green,iron,oxide,warning}){
  const exit=group(slab,-.18,0,1.05);
  exit.name='Salida del taller';
  box(exit,masonry,-2.42,floor/2-.06,1.12,9.8,-floor-.12,2.24);
  for(let i=0;i<7;i++){
    for(const z of [.56,1.68]) box(exit,i%3 ? concrete : masonry,1.78-i*1.4,-.06,z,1.37,.12,1.09);
  }
  box(exit,tar,-2.42,.006,1.83,9.8,.015,.23);
  for(let i=0;i<77;i++) box(exit,iron,2.41-i*.127,.017,1.83,.062,.02,.19);
  for(const z of [1.49,1.56]) box(exit,ochre,.14,.009,z,2.53,.018,.03);
  box(exit,warning,2.29,.009,1.13,.22,.02,1.02);
  box(exit,tar,-2.42,-.23,2.24,9.8,.43,.08);
  box(exit,steel,-2.42,-.77,2.26,9.8,.18,.14);
  box(exit,oxide,2.49,-.75,1.1,.09,.14,2.26);
  box(exit,0x394739,-2.42,waterline+.06,2.25,9.8,.17,.038);
  box(exit,0x394739,2.49,waterline+.06,1.12,.038,.17,2.24);
  for(const x of [-6.84,-4.58,-2.48,-.04,2.3]){
    box(exit,steel,x,floor/2,2.29,.19,-floor,.22);
    for(const y of [-.27,-.76,waterline+.14,-4.4]) box(exit,oxide,x,y,2.31,.29,.12,.26);
  }
  for(const z of [.16,2.07]){
    box(exit,steel,2.48,floor/2,z,.21,-floor,.25);
    for(const y of [-.76,waterline+.14,-4.4]) box(exit,iron,2.48,y,z,.31,.16,.34);
  }
  // The low return ties the door to the window wall without closing the view.
  box(exit,masonry,-4.36,1.19,.26,5.92,2.38,.52);
  box(exit,green,-4.36,.81,.545,5.92,1.62,.06);
  box(exit,oxide,-4.36,1.63,.56,5.92,.1,.07);
  box(exit,steel,-4.36,2.39,.26,5.92,.13,.62);
  for(const x of [-6.84,-4.58,-2.48]){
    box(exit,steel,x,1.21,.58,.19,2.42,.18);
    box(exit,iron,x,.2,.58,.32,.4,.26);
  }
  box(exit,masonry,1.94,.45,.26,1.08,.9,.52);
  box(exit,green,1.94,.44,.54,1.08,.77,.08);
  box(exit,steel,1.94,.91,.26,1.1,.1,.59);
  box(exit,iron,0,.014,.21,2.18,.028,.75);
  for(const z of [.08,.34]) box(exit,seam,0,.029,z,2.3,.015,.059);
  for(const s of [-1,1]){
    const post=group(exit,s*1.24,0,.25);
    box(post,steel,0,1.65,0,.4,3.3,.48);
    box(post,iron,0,1.65,.245,.28,3.3,.11);
    box(post,tar,0,.14,0,.48,.28,.59);
    for(const y of [.35,.6,2.64,2.9]) box(post,copper,0,y,.31,.12,.115,.07);
    box(post,green,-s*.22,1.5,0,.092,3,.2);
  }
  box(exit,tar,0,3.22,.25,3.08,.45,.61);
  box(exit,warning,0,3.05,.56,2.55,.126,.07);
  box(exit,steel,0,3.49,.25,3.26,.12,.79);
  const status=bright(palette.greenLed);
  status.color.multiplyScalar(.22);
  box(exit,status,0,3.28,.58,.69,.074,.075);
  for(const x of [-1.24,1.24]) box(exit,oxide,x,3.55,.25,.13,.056,.8);
  box(exit,ochre,-1.24,1.27,.62,.39,.94,.16);
  box(exit,seam,-1.24,1.27,.71,.286,.82,.045);
  box(exit,copper,-1.24,.97,.79,.36,.093,.114);
  pipe(exit,tar,.048,[-1.24,1.68,.61],[-1.37,1.87,.64],[-2.48,1.87,.68],[-2.48,.04,.69]);
  pipe(exit,tar,.037,[-2.48,.04,.69],[-1.72,.043,1.35],[-.95,.039,1.23],
    [-.22,.042,1.77],[.46,.042,2.32],[.62,-.39,2.46],[.08,-.77,2.34]);
  exit.updateWorldMatrix(true,false);
  for(const x of [-2.48,-1.24,1.24,2.13]){
    const foot=exit.localToWorld(new THREE.Vector3(x,.018,.69));
    splats.add(foot.x,foot.y,foot.z,.36,.017,.22,x,0,0x191a10,.8);
  }
  // Thin contact streaks break up the straight edge of the water at the wall.
  for(let i=0;i<16;i++){
    const edge=exit.localToWorld(new THREE.Vector3(2.37-i*.38,waterline+.01,2.32));
    splats.add(edge.x,edge.y,edge.z,.18,.006,.047,0,0,i%3 ? 0x142d2b : 0x687764,.48);
  }
  // Recess the concrete between the original exposed corner posts.
  box(slab,masonry,0,(floor-.55)/2,.12,3.98,-floor-.55,1.86);
  for(const s of [-1,1]){
    box(slab,steel,s*2.18,-.72,.02,.26,.25,1.98);
    box(slab,iron,s*2.18,-1.52,0,.16,2.06,.16).rotation.x=-.78;
    box(slab,oxide,s*2.18,waterline+.14,0,.22,.1,1.76);
    box(slab,concrete,s*2,-1.49,.12,.04,1.73,1.81);
  }
}
