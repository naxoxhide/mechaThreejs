import * as THREE from 'three';
import { workshop } from './workshop.js';
import { overgrowth } from './overgrowth.js';
import { createBreach } from './breach.js';
import { lockerPosition, partition, release } from './recovery.js';
import { createDoorDust } from './door-dust.js';
import { createSplats } from './splats.js';
import { addPosters } from './posters.js';
import { enamel as paint, palette } from './palette.js';

const {petrol:iron,graphite:tar,seam,copper:old,ochre:brass}=paint;

export function createRoom(scene,camera) {
  const kit = workshop(scene);
  const {box,group,bright,patina,pipe,random,lamp} = kit;
  const fixed = group(scene,0,0,0);
  const tiles = ['#6d746b','#666d64','#7c8274','#666e68','#69716b','#797c6f'].map(c=>patina(c,'#3b352b'));
  const enamel=patina('#a69f80','#5a341e',175);
  const green=patina('#42605a','#722e17',168);
  const frame=patina('#385051','#9d542d',160);
  const wall=patina('#797c68','#443929',190);
  const rust=patina('#a54c28','#412719',110);
  const stripe=patina('#cf9336','#503426',24,c=>{
    c.strokeStyle='#242d29';
    c.lineWidth=11;
    for(let i=-24;i<106;i+=26) {
      c.beginPath();c.moveTo(i,25);c.lineTo(i+16,-1);c.stroke();
    }
  });
  box(fixed,tar,0,-.28,2.5,18,.44,13);
  for(let x=-6;x<=7;x++) for(let z=-4;z<=7;z++) {
    box(fixed,tiles[Math.floor(random()*tiles.length)],x+.5,-.06,z+.5,.981,.12,.981);
  }
  for(const x of [-4.98,1.65,5.55]){
    box(fixed,tar,x,.006,.35,.22,.02,8.8);
    for(let i=0;i<66;i++) box(fixed,iron,x,.021,-3.96+i*.133,.208,.016,.061);
  }
  for(const z of [1.55,1.71]) {
    box(fixed,z===1.55?brass:0xb0a686,3.67,.012,z,3.86,.012,.054);
  }
  // Ribbed concrete shell; the door opening is real, not a plane over the wall.
  const left=partition.x-1.18, right=partition.x+2.49;
  for (const [a,b] of [[-7.3,left],[right,2.46],[4.54,8.78]]) {
    const x=(a+b)/2, w=b-a;
    if(b===2.46 || a===4.54){
      // Leave a channel between the two skins, including room for the windows.
      box(fixed,wall,x,3.9,-4.06,w,8,.08);
      box(fixed,wall,x,3.9,-4.395,w,8,.05);
      const end=b===2.46 ? 1.14 : 5.86;
      box(fixed,iron,end,1.5,-4.235,.08,3,.27);
    } else box(fixed,wall,x,3.9,-4.22,w,8,.4);
    // Stop the cladding at the outer edge of each .4-wide jamb.
    const from=a===4.54 ? a+.4 : a, to=b===2.46 ? b-.4 : b;
    const mid=(from+to)/2, span=to-from;
    box(fixed,green,mid,.86,-3.99,span,1.72,.11);
    box(fixed,rust,mid,1.64,-3.915,span,.105,.04);
    box(fixed,iron,mid,.19,-3.91,span,.38,.18);
  }
  box(fixed,wall,(left+right)/2,5.77,-4.22,right-left,4.26,.4);
  box(fixed,wall,3.5,5.5,-4.22,2.08,4.8,.4);
  for(const x of [-5.7,-.04,1.6,5.25,6.9]) {
    box(fixed,iron,x,3.4,-3.99,.066,7,.072);
    if(x===1.6 || x===5.25){
      box(fixed,frame,x,3.55,-3.88,.27,7.1,.32);
      for(let y=.25;y<6;y+=.98) box(fixed,iron,x,y,-3.87,.32,.13,.38);
    }
  }
  // Inset window bays and iron muntins, with a screen of foliage outside.
  box(fixed,green,-6.2,.85,.7,.4,1.7,10);
  box(fixed,frame,-6.2,6,.7,.4,2.9,10);
  box(fixed,frame,-6.2,3,4.6,.4,3,4);
  box(fixed,enamel,-6,1.72,.1,.64,.18,8.25);
  const sky=bright(new THREE.Color(1.55,1.28,.69));
  lamp(fixed,0xffcb72,-4.7,3.28,.38,10,5.8);
  lamp(fixed,0xffdb98,1.1,3.17,-1.9,4.9,4.1);
  box(fixed,sky,-6.52,3.25,.2,.12,3.6,9);
  for(let i=0;i<9;i++){
    box(fixed,tar,-6.03,3.22,-3.91+i*.84,.17,3.02,.085);
    if(i%4===0) box(fixed,frame,-5.98,3,-3.91+i*.84,.37,6,.2);
  }
  for(const y of [1.95,2.72,4.3]) box(fixed,iron,-6.03,y,-.45,.21,.09,7.25);
  for(let i=0;i<4;i++){
    const y=3.55+i*.255;
    pipe(fixed,[old,iron,0x9a9078,tar][i],i===1?.134:.072,
      [-5.55,.1,-2.8+i*.25],[-5.55,y-.5,-2.8+i*.25],[-5.3,y,-3.45],[-.6,y,-3.58],[6.5,y,-3.58]);
    for(let x=-4.7;x<7;x+=1.78) box(fixed,iron,x,y,-3.57,.09,.26,.29);
  }
  // Leave a real recess behind the fracture, not a second wall in front.
  box(fixed,seam,(left+right)/2,1.84,-4.61,right-left+.05,3.7,.12);
  for(let i=0;i<8;i++) box(fixed,iron,left+.18+i*.46,1.82,-4.48,.065,3.64,.09);
  box(fixed,frame,right,1.83,-4.18,.13,3.66,.7);
  box(fixed,iron,(left+right)/2,3.64,-4.19,right-left,.12,.72);
  // A clock frozen at 05:17.
  const clock=group(fixed,-.72,2.69,-3.73);
  const rim=kit.mesh(clock,new THREE.CylinderGeometry(.398,.398,.153,24),iron,0,0,0);
  rim.rotation.x=Math.PI/2;
  const dial=kit.mesh(clock,new THREE.CylinderGeometry(.35,.35,.05,24),0xd8ca9f,0,0,.08);
  dial.rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(clock,tar,Math.sin(a)*.304,Math.cos(a)*.304,.114,.017,.056,.015).rotation.z=-a;
  }
  box(clock,tar,.11,-.03,.123,.28,.034,.01).rotation.z=-.22;
  box(clock,tar,.036,-.08,.126,.036,.207,.01).rotation.z=.41;
  addPosters(fixed,kit);

  // Manual release and counterweighted pocket door.
  for(const x of [2.26,4.74]) {
    box(fixed,frame,x,1.65,-3.8225,.4,3.3,.395);
    box(fixed,iron,x,1.65,-3.575,.28,3.3,.10);
    for(const y of [.35,.6,2.64,2.9]) box(fixed,old,x,y,-3.51,.12,.115,.07);
  }
  box(fixed,tar,3.5,3.22,-3.81,3.08,.45,.61);
  box(fixed,stripe,3.5,3.05,-3.49,2.55,.126,.07);
  box(fixed,frame,3.5,3.49,-3.79,3.26,.12,.79);
  const track=group(fixed,2.26,1.27,-3.51);
  box(track,brass,0,0,0,.39,.94,.16);
  box(track,tar,0,0,.095,.286,.82,.045);
  for(const side of [-1,1]) {
    box(track,iron,side*.102,0,.128,.034,.8,.034);
    box(track,iron,0,side*.395,.139,.3,.04,.06);
  }
  const lever=group(scene,track.position.x,track.position.y,-3.35);
  box(lever,iron,0,0,0,.249,.117,.076);
  const grip=box(lever,0xe77a32,0,0,.083,.36,.093,.114,.023);
  for(const side of [-1,1]) box(lever,tar,side*.155,0,.083,.039,.1,.12);
  const status=bright(palette.amberLed);
  box(fixed,status,3.5,3.28,-3.47,.69,.074,.075);
  const doors=[-1,1].map(side=>{
    const half=group(scene,3.5,.014,-4.285);
    half.name=`Workshop / ${side}`;
    half.scale.set(1,.95,.56);
    const x=side*.54;
    box(half,green,x,1.56,0,1.08,3.12,.21);
    box(half,enamel,x,1.84,.12,.91,2.21,.095);
    box(half,rust,x,1.19,.18,.92,.145,.03);
    box(half,iron,x,2.28,.17,.68,.58,.11,.085);
    box(half,tar,x,2.28,.23,.58,.46,.055,.06);
    box(half,0x607775,x,2.35,.265,.51,.22,.015);
    for(let i=0;i<3;i++) box(half,tar,x,.27+.11*i,.109,.72,.06,.03);
    box(half,iron,side*.061,1.53,.17,.08,3.06,.11);
    return half;
  });
  workbench(fixed,kit,enamel,frame,rust);
  damagedLockers(fixed,kit,frame,green);
  for(let i=0;i<12;i++){
    const x=random()*8-4;
    const z=i<7?3.12+random()*1.5:-2.3+random()*1.4;
    box(fixed,i%2?0x999c88:0x766f5e,x,.024+random()*.012,z,.32,.009,.414).rotation.y=random()*3;
  }
  wreckage(fixed,kit,{frame,rust,enamel,stripe});
  const splats=createSplats(camera);
  const grow=overgrowth(scene,kit,splats);
  createBreach(scene,splats);
  const dust=createDoorDust(scene,random,camera);
  weathering(splats,random);
  const spill=bridgeLanding(fixed,kit,{frame,wall},splats);
  const surveillance=securityCamera(fixed,kit,{enamel,frame,rust});
  kit.batch(fixed);
  scene.add(splats.build('Room / 3D Gaussians'));
  function update(t,ambient,reduced){
    const phase=(a,b)=>THREE.MathUtils.smoothstep(t,a,b);
    // The catch slips back once, then the counterweight takes up the slack.
    const tug=phase(37.96,release.catch)*(1-phase(release.catch,38.64));
    const pull=.15*tug+.22*phase(38.68,39.17)+.4*phase(39.17,39.58);
    lever.position.y=track.position.y+.31-pull;
    const open=.074*phase(release.unlock,39.73)+.926*phase(39.94,release.open);
    doors[0].position.x=3.5-open*1.21;
    doors[1].position.x=3.5+open*1.21;
    // A status lamp, not another MANTIS: keep it below the phosphor threshold.
    status.color.setHex(t<release.unlock ? palette.amberLed : palette.greenLed).multiplyScalar(.22);
    spill.intensity=7.5*open;
    dust(t,reduced);
    grow(ambient,reduced);
  }
  return {update,grip,surveillance};
}

function securityCamera(root,{box,group,mesh,pipe},{enamel,frame,rust}) {
  // A fixed, weathered housing suspended from the service beam by the windows.
  const mount=group(root,-5.13,2.76,-3.12);
  box(mount,frame,0,1.02,-.42,.22,.18,1.19);
  box(mount,rust,0,.9,0,.29,.09,.31);
  box(mount,iron,0,.52,0,.067,.74,.075);
  box(mount,old,0,.24,0,.098,.084,.1);
  const yoke=group(mount,0,0,0,1.22);
  yoke.scale.setScalar(.6);
  box(yoke,iron,0,.269,0,.54,.072,.12);
  for(const side of [-1,1]) {
    box(yoke,rust,side*.24,.13,0,.058,.32,.112);
    box(yoke,iron,side*.262,0,0,.064,.143,.15);
    box(yoke,old,side*.304,0,0,.023,.07,.07);
  }
  const body=group(yoke,0,0,0);
  body.rotation.x=.415;
  box(body,enamel,0,0,-.025,.405,.338,.72,.043);
  box(body,0xbab298,0,.172,.005,.44,.045,.79);
  box(body,rust,0,-.152,-.15,.399,.044,.385);
  box(body,tar,0,0,.333,.386,.331,.067);
  for(let i=0;i<4;i++) box(body,seam,-.204,0,-.157-i*.05,.009,.114,.019);
  for(const [r,d,z,color] of [[.152,.16,.434,seam],[.158,.049,.533,0x91846a],
    [.148,.12,.613,seam],[.116,.014,.676,0x365254],[.081,.015,.685,0x0a1213]]) {
    mesh(body,new THREE.CylinderGeometry(r,r,d,14),color,0,0,z).rotation.x=Math.PI/2;
  }
  box(body,0xb7c8b8,-.049,.046,.696,.067,.024,.01).rotation.z=.55;
  box(body,0x672e1f,-.147,.118,.37,.035,.029,.014);
  pipe(mount,tar,.016,[0,.94,-.073],[-.14,.73,.036],[-.26,.48,-.08],[-.193,.095,-.07]);
  pipe(mount,seam,.018,[-.08,.94,.051],[-.21,.56,.12],[-.34,-.06,.084],[-.26,-.38,.067]);
  const cut=new THREE.Vector3(-.23,-.49,.08);
  for(const side of [-1,1]) pipe(mount,old,.009,[-.26,-.38,.067],[-.25+side*.022,-.43,.07],
    [cut.x+side*.045,cut.y+side*.028,cut.z]);
  return {lens:body.localToWorld(new THREE.Vector3(0,0,.69)), cable:mount.localToWorld(cut)};
}

function bridgeLanding(root,{box,group,lamp,pipe,patina,random},{frame,wall},splats) {
  // The last two steps land on concrete, before the grating over the shaft.
  box(root,tar,3,-.22,-5.1,6,.32,2.2);
  for(let i=0;i<5;i++) for(let j=0;j<2;j++){
    box(root,wall,.6+i*1.2,-.064,-4.55-j*1.1,1.184,.128,1.083);
  }
  box(root,iron,3.5,-.025,-4.285,2.08,.064,.27);
  box(root,0x1d201e,1,-2.8,-9,11,.2,6);
  box(root,0x393c38,-.5,1,-10.75,12,8,.18);
  for(let i=-4;i<=4;i++){
    box(root,frame,i*1.27,1,-10.54,.17,8,.24);
    box(root,iron,i*1.27,.4,-10.42,.24,.38,.13);
  }
  const steel=patina('#564e46','#382a22',48);
  const oxide=patina('#704936','#30271f',72,c=>{
    c.fillStyle='#48392f';
    for(let i=0;i<38;i++) c.fillRect(random()*96,random()*72,3+random()*19,2+random()*9);
  });
  // One local axis for the rails and grid. Extend the first crossbars under
  // the concrete so the oblique joint leaves no gap at the landing.
  const yaw=.683, length=5.75, half=.62, center=2.46;
  const bridge=group(root,center,0,-6.2,yaw);
  box(root,steel,center,.006,-6.13,1.7,.012,.134);
  for(let i=-4;i<length/.125;i++){
    const broken=i>=17 && i<=20;
    box(bridge,i%9===0 ? oxide : steel,broken ? -.22 : 0,-.06,-(i+.5)*.125,
      half*2-(broken ? .44 : 0),.106,.086);
  }
  for(let i=-2;i<=2;i++) box(bridge,0x362f2a,i*.21,-.054,-2.65,.032,.106,6.3);
  for(const side of [-1,1]){
    const x=side*half;
    const edge=group(bridge,x,0,x*Math.tan(yaw));
    box(edge,steel,0,-.12,-length/2,.16,.31,length);
    box(edge,oxide,0,.055,-length/2,.102,.116,length);
    for(let i=0;i<=4;i++){
      const z=-i*length/4;
      box(edge,oxide,0,.51,z,.094,1.04,.094);
      box(edge,steel,0,.115,z,.146,.23,.152);
      box(edge,steel,0,.99,z,.12,.126,.12);
      if(i<4) for(const y of [.49,1.01]) {
        box(edge,oxide,0,y,z-length/8,.086,.084,length/4);
        box(edge,steel,0,y,z-.13,.098,.096,.125);
      }
    }
  }
  // Slabs from the ceiling, with torn rebar and chips spilling onto the grate.
  const slab=group(bridge,-.46,.179,-1.42,-.26);
  slab.rotation.z=-.55;
  box(slab,wall,0,0,0,.56,.24,.43);
  for(const z of [-.14,.09]) pipe(slab,0x503326,.018,[.23,0,z],[.36,.024,z],[.47,.2,z+.025]);
  box(root,wall,2.27,.105,-5.41,.54,.22,.36).rotation.set(-.29,.53,.41);
  const stone=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1),
    new THREE.MeshLambertMaterial({flatShading:true}),74);
  const piece=new THREE.Object3D();
  const palette=[0x787266,0x595449,0xaaa18d,0x837b6c].map(c=>new THREE.Color(c));
  for(let i=0;i<stone.count;i++){
    const landing=i<28, right=i>=56;
    const size=.023+random()**3*(landing ? .174 : right ? .085 : .148);
    const x=right ? .405+random()*.14 : -.244-random()*.264;
    const z=(landing ? .91 : right ? -.88 : -1.3)+(random()-.5)*(right ? .55 : 1.26);
    piece.position.set(x,size*.39,z);
    piece.scale.set(size,size*.68,size*.87);
    piece.rotation.set(random(),random()*6,random());
    piece.updateMatrix();
    stone.setMatrixAt(i,piece.matrix);
    stone.setColorAt(i,palette[i%palette.length]);
    const p=bridge.localToWorld(piece.position);
    splats.add(p.x,.012,p.z,size,.004,size*.8,i,0,0x2e2119,.53);
  }
  stone.castShadow=stone.receiveShadow=true;
  bridge.add(stone);
  lamp(bridge,0xe2d5be,-.74,2.45,-2.2,5,5.45);
  return lamp(root,0xffce87,3.5,2.8,-5.12,0,5.6);
}

function weathering(splats,random) {
  // Water collects along the tile joints and leaves rust trails below the pipes.
  for(let i=0;i<1150;i++){
    let x=random()*12-5.95, z=random()*8.2-3.84;
    if(i%3===0) x=Math.round(x)+(random()-.5)*.12;
    if(i%3===1) z=Math.round(z)+(random()-.5)*.12;
    const r=.028+random()**2*.16;
    splats.add(x,.008,z,r,.002,r*.46,i%3===0 ? 1.57 : .07,0,
      i%13 ? 0x131d19 : 0x785232,.14+random()*.45);
  }
  for(const [left,right] of [[-5.98,-4.55],[-.73,1.97],[5,7.35]]){
    for(let i=0;i<60;i++){
      const x=left+(right-left)*random(), y=.42+random()*3.56;
      splats.add(x,y,y>1.72 ? -4.008 : -3.922,.012+random()**2*.09,.09+random()*.42,
        .003,0,0,i%5 ? 0x0c1918 : 0x71351b,.16+random()*.38);
    }
  }
  for(let i=0;i<145;i++){
    const x=.8+random()*3.7, z=-4.12-random()*2;
    splats.add(x,.009,z,.045+random()*.16,.002,.053,i,0,0x273733,.12+random()*.38);
  }
}

function wreckage(root,{box,group,mesh,lamp,bright},{frame,rust,enamel,stripe}) {
  function rack(parent,height,tornTop=false) {
    for(const x of [-.68,.68]) for(const z of [-.3,.3]){
      box(parent,frame,x,height/2,z,.073,height,.073);
      for(let i=1;i<9;i++) box(parent,tar,x,height*i/9,z+.037,.032,.04,.005);
      box(parent,rust,x,.09,z,.093,.17,.09);
    }
    for(const side of [-1,1]){
      box(parent,iron,0,height/2,-.294,.038,Math.hypot(height,1.34),.035)
        .rotation.z=side*Math.atan2(1.34,height);
    }
    for(const [i,y] of [.16,height*.37,height*.69,height-.05].entries()){
      const tray=group(parent,0,y,0);
      if(i===2) {
        tray.rotation.z=.21;
        tray.position.y-=.145;
      }
      if(tornTop && i===3) {
        // Only the rails and a few slats survived the impact.
        box(tray,iron,0,0,-.276,1.34,.07,.05);
        for(const x of [-.61,-.49,.19,.31,.59]){
          box(tray,x===.19 ? rust : frame,x,0,0,.09,.048,.54).rotation.x=x===.19 ? .31 : 0;
        }
      } else box(tray,i===2?rust:frame,0,0,0,1.34,.068,.59);
      box(tray,i===3?stripe:iron,0,.03,.307,1.36,.096,.034);
      box(tray,enamel,-.31,.03,.329,.186,.052,.009);
    }
  }
  function bin(parent,x,y,z,yaw,color){
    const g=group(parent,x,y,z,yaw);
    box(g,color,0,0,0,.46,.29,.38);
    box(g,iron,0,.136,0,.48,.037,.39);
    box(g,tar,0,.056,.195,.18,.056,.014);
    box(g,0xcac39f,0,-.036,.196,.24,.062,.013);
    return g;
  }

  // A rack on its side in the window light. Its bins spilled towards the aisle.
  const fallen=group(root,-3.59,.724,1.87,.09);
  const frameOnFloor=group(fallen,0,0,0);
  frameOnFloor.rotation.z=-Math.PI/2;
  rack(frameOnFloor,2.26);
  bin(fallen,.47,-.56,.02,.13,rust);
  bin(fallen,1.84,-.56,.14,-.29,enamel);
  bin(fallen,1.19,-.507,.76,.3,frame).rotation.x=1.46;
  bin(fallen,2.54,-.57,-.28,-.63,rust);
  for(let i=0;i<7;i++) {
    const binder=group(fallen,.28+i*.38,-.68,.57+(i%3)*.28,Math.sin(i*1.7));
    box(binder,0xb5ad8a,0,0,0,.27,.046,.32);
    box(binder,i%2?old:iron,-.115,0,0,.058,.057,.34);
  }

  // The second rack tore loose from the right wall and caught on a crate.
  for(const x of [5.48,6.84]){
    box(root,tar,x,2.36,-3.994,.17,.29,.09);
    box(root,old,x,2.37,-3.89,.107,.09,.27).rotation.x=.49;
  }
  const tipped=group(root,6.18,.29,-3.46,-.23);
  tipped.rotation.order='YXZ';
  tipped.rotation.x=.82;
  rack(tipped,2.47,true);
  box(root,frame,5.93,.68,-1.19,1.12,1.36,.84);
  box(root,rust,5.93,1.39,-1.19,1.17,.09,.87);
  for(const x of [5.56,6.27]) box(root,tar,x,.72,-1.19,.051,1.45,.88);
  const torch=group(root,5.63,1.54,-1.1,-.42);
  box(torch,iron,0,0,0,.6,.19,.19);
  box(torch,bright(0xffcf88),0,.1,0,.42,.032,.13);
  for(const x of [-.17,0,.17]) box(torch,tar,x,.123,0,.022,.022,.17);
  lamp(torch,0xffc683,.04,.52,0,3.35,2.64);
  bin(root,4.9,.15,-1.69,.38,enamel);
  bin(root,4.47,.202,-1.22,-.57,rust).rotation.x=-1.55;
  for(const [x,z,yaw] of [[4.1,-1.65,.61],[4.48,-2.04,-.72],[3.92,-1.21,1.4]]){
    const can=group(root,x,.109,z,yaw);
    const tube=mesh(can,new THREE.CylinderGeometry(.104,.104,.34,9),brass,0,0,0);
    tube.rotation.z=Math.PI/2;
    box(can,tar,-.2,0,0,.07,.09,.09);
  }
}

function damagedLockers(root,{box,group},frame,green) {
  // The narrow lockers share the fixed scenery batch; only hers has a live hinge.
  function locker(parent,paint,ajar=false) {
    parent.scale.z=.86;
    box(parent,iron,0,.057,0,.69,.114,.56);
    box(parent,tar,0,1.05,-.247,.68,1.9,.05);
    for(const side of [-1,1]) box(parent,paint,side*.316,1.07,0,.048,1.93,.54);
    box(parent,paint,0,2.014,0,.68,.072,.55);
    for(const y of [.55,1.51]) box(parent,iron,0,y,0,.59,.04,.5);
    const hinge=group(parent,-.31,0,.283,ajar ? -.39 : 0);
    if(ajar) hinge.rotation.z=-.046;
    box(hinge,paint,.31,1.05,0,.612,1.8,.043);
    for(let i=0;i<6;i++) box(hinge,tar,.31,1.6-i*.068,.027,.385,.024,.014);
    for(const y of [.33,1.72]) box(hinge,old,.01,y,.03,.044,.119,.034);
    box(hinge,0xc2b893,.31,1.816,.03,.21,.118,.015);
    box(hinge,iron,.31,1.82,.04,.12,.021,.01);
    box(hinge,tar,.525,1.03,.04,.087,.29,.034);
    box(hinge,brass,.525,1.04,.072,.043,.192,.043);
    for(const [x,y] of [[.09,.19],[.14,.24],[.54,.56],[.46,.51],[.22,1.26]]) {
      box(hinge,old,x,y,.026,.062,.038,.012).rotation.z=x;
    }
  }
  const {x,z}=lockerPosition;
  locker(group(root,x-.92,0,z-.068),green);
  locker(group(root,x-1.64,0,z-.068),frame,true);
  const down=group(root,.19,.241,-.74,-2.12);
  down.rotation.order='YXZ';
  down.rotation.x=-Math.PI/2;
  locker(down,green);
}

function workbench(root,kit,enamel,frame,rust) {
  const {group,box,pipe,bright,lamp,random,mesh}=kit;
  const desk=group(root,4.9,0,.7,-1.37);
  box(desk,frame,0,.64,-.06,2.85,1.22,1.24,.045);
  box(desk,iron,0,1.23,0,3.16,.16,1.46,.05);
  box(desk,enamel,0,1.315,0,3.1,.045,1.39);
  for(let i=0;i<4;i++){
    const drawer=group(desk,-.74,.27+i*.26,.585+[0,.09,0,.47][i]);
    if(i===3){
      box(drawer,tar,0,-.086,-.264,1.17,.052,.49);
      for(const s of [-1,1]) box(drawer,iron,s*.57,0,-.264,.042,.196,.49);
      box(drawer,old,-.2,-.018,-.28,.53,.074,.3).rotation.y=.2;
      box(drawer,brass,.23,-.016,-.22,.29,.078,.095).rotation.y=-.5;
    }
    box(drawer,enamel,0,0,0,1.22,.23,.088);
    box(drawer,iron,0,.02,.074,.46,.046,.052);
  }
  box(desk,rust,.68,.67,.59,1.32,1.01,.07);
  box(desk,tar,.68,.67,.64,.61,.91,.068);
  const rise=1.338;
  // A few bottles survived upright; the rest rolled across the top and over the edge.
  const bottles=[
    [-1.32,-.39],[-1.04,-.31],[-1.34,-.06],
    [-.72,.26,.41],[-.44,-.39,-.24],[-1.05,1.73,.92],[.58,2.4,-.46]
  ];
  for(const [i,[x,z,yaw]] of bottles.entries()) {
    const r=.095,h=.29+random()*.18;
    const floor=z>1 ? .008 : rise;
    const bottle=group(desk,x,floor+(yaw ? r : h/2),z,yaw);
    if(yaw) bottle.rotation.z=-Math.PI/2;
    mesh(bottle,new THREE.CylinderGeometry(r,r,h,8),[0x98512d,0x558079,0x365857][i%3],0,0,0);
    mesh(bottle,new THREE.CylinderGeometry(r+.002,r+.002,.117,8),0xddd6b3,0,-.025,0);
    box(bottle,tar,0,h/2+.04,0,.127,.087,.127);
  }
  const files=[[.55,.22,.14,0],[.35,.39,-.57,1],[.81,.24,.34,2],[.26,.08,-.28,3],[1.1,.38,.62,3]];
  for(const [i,[x,z,yaw,layer]] of files.entries()){
    const folder=group(desk,x,rise+.018+layer*.041,z,yaw+random()*.08);
    box(folder,i%2 ? old : 0x907d53,0,0,0,.72,.034,.46);
    box(folder,0xd3c7a3,.03,.018,.012,.59,.007,.395);
    for(let line=0;line<3;line++) box(folder,0x7e7963,-.02,.023,-.09+line*.055,.33,.003,.014);
  }
  for(const [x,z,yaw] of [[.14,1.46,.47],[1.24,1.38,-.31],[.98,2.02,.6],[-.39,2.21,-.69]]){
    const sheet=group(desk,x,.018,z,yaw);
    box(sheet,0xb5af94,0,0,0,.47,.014,.36);
    box(sheet,0x846448,-.075,.009,-.084,.22,.004,.034);
    for(let i=0;i<3;i++) box(sheet,0x645e4a,0,.009,i*.041,.33,.004,.012);
  }
  const driver=group(desk,-.2,rise+.047,.52,-.72);
  box(driver,iron,0,0,0,.45,.029,.029);
  box(driver,rust,-.18,0,0,.24,.09,.096);
  box(driver,tar,-.072,0,0,.035,.092,.097);
  box(desk,iron,1.12,1.42,-.35,.5,.14,.42,.05);
  pipe(desk,brass,.052,[1.1,1.46,-.34],[1.24,2.17,-.4],[.87,2.67,-.37],[.31,2.45,-.21]);
  mesh(desk,new THREE.CylinderGeometry(.124,.316,.302,10),rust,.24,2.32,-.18).rotation.z=-.42;
  mesh(desk,new THREE.CylinderGeometry(.265,.24,.068,10),bright(0xffdd91),.17,2.18,-.18).rotation.z=-.42;
  lamp(desk,0xffb764,.13,1.99,-.05,2.1,2.65);
}
