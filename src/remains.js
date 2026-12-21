import * as THREE from 'three';
import { addImpact, impactMaterial } from './impacts.js';
import { fallenPistol } from './plasma.js';
import { enamel, palette, uniform } from './palette.js';

const BONE=0xc1af8b, DRY=0x70513a, SHADE=0x392c24;
const DENIM=uniform.denimShadow, SHIRT=0xb4ae92, HEM=0x867e65;
const LEATHER=uniform.leather, GRAPH=uniform.rubber, ORANGE=enamel.handle;

export function addRemains(parent, kit, splats) {
  const g = new THREE.Group();
  g.name = 'remains';
  parent.add(g);

  const {box,mesh,group}=kit;
  const cloth=kit.patina('#385972','#4c3927',96,c=>{
    c.fillStyle='#25211a66';
    for(const [x,y,w,h] of [[14,60,19,9],[24,64,15,12],[65,18,24,6],[72,21,7,15],[49,51,6,24]]){
      c.fillRect(x,y,w,h);
    }
  });
  const bootM=kit.patina('#3a3028','#1c140e');
  const up=new THREE.Vector3(0,1,0);
  function segment(a,b,r0,r1,material) {
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const delta=end.clone().sub(start);
    const part=mesh(g,new THREE.CylinderGeometry(r1,r0,delta.length(),9),material,0,0,0);
    part.position.lerpVectors(start,end,.5);
    part.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  const spine=group(g,0,.162,.14);
  spine.rotation.set(-.26,.16,-.18);
  spine.scale.y=.82;
  box(g,cloth,0,.132,.174,.403,.237,.323,.071);
  box(spine,cloth,0,.189,0,.352,.451,.258,.071);
  box(spine,SHIRT,0,.56,.009,.377,.43,.228,.079);
  box(spine,LEATHER,0,.174,0,.384,.087,.287,.025);
  box(spine,0xb89558,0,.172,.153,.083,.063,.022);
  box(spine,bootM,-.207,.138,.033,.123,.175,.163,.028);
  box(spine,LEATHER,-.207,.169,.042,.139,.053,.17);
  const bib=group(spine,0,.412,.129);
  bib.rotation.z=.12;
  box(bib,cloth,0,0,0,.273,.245,.047,.021);
  box(bib,DENIM,0,.017,.029,.17,.091,.017);
  box(bib,cloth,0,.056,.041,.195,.025,.013);
  const badge=kit.surface(128,36,c=>{
    c.fillStyle='#c0af80'; c.fillRect(0,0,128,36);
    c.fillStyle='#242824'; c.font='bold 22px monospace'; c.fillText('E. VARELA',4,26);
  });
  box(bib,badge,.016,-.015,.047,.161,.045,.008);
  for(const s of [-1,1]){
    const strap=group(spine,s*.122,.618,.115);
    strap.rotation.set(-.25,0,s<0 ? .31 : -.12);
    box(strap,cloth,0,0,0,.057,.307,.028);
    box(strap,LEATHER,0,-.066,.019,.061,.049,.022);
    box(strap,0xb29457,0,-.061,.033,.051,.014,.009);
    box(spine,HEM,s*.058,.717,.112,.062,.118,.041).rotation.z=-s*.52;
  }
  box(spine,ORANGE,.051,.643,.131,.065,.033,.014);
  addImpact(spine,impactMaterial(kit,false),[-.034,.612,.146],[0,0,1],.209,-.37);

  // --- cuello y cráneo ladeado hacia +X ---
  const neck = kit.group(spine, 0, .80, .01);
  box(neck,DRY,0,.009,0,.088,.149,.089,.031);
  const skull = kit.group(neck, 0, .13, .064);
  skull.rotation.set(.095,.48,-.41,'YXZ');
  skull.scale.y=1.22;
  mesh(skull,new THREE.SphereGeometry(.141,12,9),BONE,0,.048,-.024);
  // Restos de piel seca en una mejilla y mechones grises en la nuca.
  mesh(skull,new THREE.SphereGeometry(.143,12,9),0x705d48,-.016,.056,-.042);
  for(let i=0;i<7;i++){
    const a=.82+i*.39;
    const lock=group(skull,-.129*Math.sin(a),.071,.13*Math.cos(a)-.04,-a);
    box(lock,i%3 ? 0x4f483c : 0x827968,0,0,0,.058,.138,.037).rotation.x=.19;
  }
  box(skull,0x947454,0,-.018,.074,.197,.148,.117,.036);
  box(skull,SHADE,0,-.092,.076,.135,.073,.108,.021);
  box(skull,0x887353,.01,-.122,.094,.127,.041,.085,.018);
  for(const s of [-1,1]){
    box(skull,0x261e1a,s*.05,.009,.13,.059,.052,.024,.013).rotation.z=s*.13;
    box(skull,s>0 ? BONE : DRY,s*.055,.043,.125,.081,.023,.037,.009).rotation.z=s*.09;
    box(skull,s>0 ? BONE : DRY,s*.082,-.032,.113,.048,.035,.056,.012);
  }
  box(skull,DRY,-.076,-.067,.092,.053,.103,.058,.02).rotation.z=-.31;
  box(skull,BONE,.081,-.076,.058,.025,.101,.041).rotation.z=-.19;
  box(skull,SHADE,0,-.032,.139,.029,.044,.012);
  for(let i=-1;i<3;i++) box(skull,BONE,.021*i,-.077,.134,.017,.023,.015);

  const left=[-.339,.391,.124],right=[.36,.435,.164];
  segment([-.085,.732,.042],left,.097,.056,SHIRT);
  segment([.277,.704,.011],right,.092,.062,SHIRT);
  segment([-.264,.501,.099],[-.301,.452,.115],.077,.069,HEM);
  segment([.319,.57,.087],[.335,.525,.12],.084,.077,HEM);
  box(g,HEM,-.211,.58,.146,.048,.084,.022).rotation.z=-.39;
  box(g,SHADE,-.227,.579,.16,.023,.057,.013).rotation.z=-.37;
  box(g,HEM,.385,.59,.14,.052,.062,.022).rotation.z=.47;
  segment(left,[-.49,.064,.348],.05,.029,DRY);
  segment(right,[.188,.514,.479],.061,.037,DRY);
  segment([-.339,.322,.19],[-.455,.097,.353],.017,.012,BONE);
  box(g,DRY,-.505,.052,.378,.099,.055,.108,.024);
  for(let i=0;i<4;i++){
    box(g,i<2 ? BONE : DRY,-.551+i*.025,.033,.468,.018,.021,.114).rotation.y=-.43+i*.09;
    box(g,i===3 ? BONE : DRY,.135+i*.024,.43,.61,.018,.024,.13).rotation.x=.95;
  }

  // MANTIS: carcasa grafito en la muñeca, pantalla hacia +Z/+Y/+X
  const wrist = kit.group(g, .19, .514, .489);
  wrist.rotation.set(.84,.51,-.11,'YXZ');
  box(wrist, GRAPH, 0, 0, 0, .182, .103, .168, .015);
  box(wrist, ORANGE, .094, 0, 0, .012, .063, .079);
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(.12, .014, .095),
    kit.bright(palette.amberLed));
  screen.position.set(0, .055, .012);
  wrist.add(screen);
  box(wrist, LEATHER, 0, -.02, -.075, .12, .03, .04);
  // luz de corto alcance junto a la pantalla
  const light = new THREE.PointLight(palette.amberLed, 0, 1.8, 1.6);
  light.position.set(0, .18, -.061);
  wrist.add(light);

  const kneeL=[-.24,.116,.644],kneeR=[.17,.394,.511];
  segment([-.11,.126,.18],kneeL,.117,.089,cloth);
  segment([.106,.126,.18],kneeR,.116,.092,cloth);
  box(g,cloth,...kneeL,.172,.166,.173,.053);
  box(g,cloth,...kneeR,.167,.149,.16,.057);
  box(g,DENIM,-.245,.142,.389,.054,.135,.172).rotation.y=-.27;
  box(g,SHADE,-.24,.198,.663,.111,.019,.058).rotation.y=-.43;
  box(g,HEM,-.256,.205,.653,.073,.011,.017).rotation.y=-.37;
  // One heel rests on the concrete, the other sole is planted. Both cuffs
  // follow the shin, independently of the angle of the foot.
  function bootAt(knee,ankle,yaw,pitch,roll) {
    const boot=group(g,...ankle);
    boot.name='Bota de Elías';
    boot.rotation.set(pitch,yaw,roll,'YXZ');
    const leg=new THREE.Vector3(...knee).sub(boot.position).normalize();
    const along=d=>boot.position.clone().addScaledVector(leg,d).toArray();
    segment(knee,along(.126),.086,.067,DENIM);
    segment(ankle,along(.171),.078,.089,bootM);
    segment(along(.142),along(.186),.093,.094,LEATHER);
    const cuff=group(g,...along(.163));
    cuff.quaternion.setFromUnitVectors(up,leg);
    box(cuff,ORANGE,.089,0,0,.014,.034,.052);
    mesh(boot,new THREE.SphereGeometry(.078,10,8),bootM,0,0,0);
    box(boot,bootM,0,0,.046,.146,.116,.254,.028);
    box(boot,GRAPH,0,-.066,.046,.153,.035,.262);
    box(boot,LEATHER,0,.013,.126,.147,.071,.088,.014);
    for(const z of [-.055,.012,.091,.148]) box(boot,0x161719,0,-.084,z,.143,.009,.032);
    const contact=boot.localToWorld(new THREE.Vector3(0,-.087,pitch ? -.074 : .046));
    splats.add(contact.x,.016,contact.z,.093,.006,pitch ? .085 : .145,yaw+parent.rotation.y,0,0x090c0b,.91);
  }
  bootAt(kneeL,[-.321,.113,1.105],-.36,-1.21,.12);
  bootAt(kneeR,[.24,.0885,.82],.29,0,0);

  const gun=fallenPistol(g,kit);
  return { screen, light, gun, bib };
}
