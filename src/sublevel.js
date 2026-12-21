import * as THREE from 'three';
import { enamel, palette } from './palette.js';

export const waterline=-2.48;
const deck=-5.34;
export const floor=-10.6;

export function buildSublevel(root,kit,{bridge,gate,concrete,masonry,iron,oxide,warning}){
  const {box,group,surface,lamp}=kit;
  const {graphite,petrol,seam,copper}=enamel;
  const core=group(root,0,0,0);
  core.name='Nucleo del cruce / S1';
  // Recess the shaft behind the original four steel posts. The horizontal
  // joints continue around both visible faces, including below the water.
  box(core,masonry,0,(floor-.55)/2,0,3.86,-floor-.55,3.86);
  const mark=surface(128,96,c=>{
    c.fillStyle='#495349';
    c.fillRect(0,0,128,96);
    c.fillStyle='#d6c89a';
    c.font='bold 82px monospace';
    c.fillText('S1',12,76);
    c.fillStyle='#495349';
    c.fillRect(0,47,128,3);
    for(let i=0;i<92;i++) c.fillRect(i*27%128,i*i*13%95,i%5+1,2);
  });
  for(const yaw of [0,Math.PI/2]){
    const face=group(core,yaw ? 1.94 : 0,0,yaw ? 0 : 1.94,yaw);
    for(let row=0;row<8;row++){
      const y=-1.18-row*1.25;
      for(const side of [-1,1]){
        box(face,concrete,side*.965,y,0,1.91,1.227,.071);
        for(const x of [.32,1.54]) box(face,graphite,side*x,y+.34,.038,.046,.052,.01);
      }
    }
    box(face,iron,0,-.66,.064,3.96,.17,.16);
    box(face,oxide,0,-.85,.05,3.94,.052,.093);
    box(face,petrol,0,deck-.18,.07,3.94,.36,.17);
    box(face,oxide,0,deck-.38,.09,3.97,.081,.19);
    box(face,0x394739,0,waterline+.045,.043,3.94,.17,.019);
    for(let i=0;i<26;i++){
      const x=1.86*Math.sin(i*2.4), h=.07+.26*Math.sin(i*5.7)**2;
      box(face,i%3 ? 0x485236 : 0x304536,x,waterline+h*.4,.056,.05+i%4*.03,h,.013);
    }
    if(!yaw){
      box(face,mark,-.43,-1.7,.045,1.39,.99,.015);
      for(const x of [.66,1.37]){
        box(face,iron,x,deck/2,.21,.076,-deck,.09);
        for(const y of [-.97,-2.16,-3.74,-5.19]) box(face,copper,x,y,.115,.12,.07,.22);
      }
      for(let i=0;i<15;i++) box(face,oxide,1.015,-.78-i*.302,.215,.72,.042,.06);
    } else {
      const entry=group(face,0,deck,.034);
      entry.scale.set(.86,.76,.76);
      gate(entry,0,'13');
      // Cool reflected light on the two shutters, not an active door light.
      lamp(face,0x91c9bc,0,deck+1.79,1.91,4.1,2.72);
      box(face,warning,0,-1.16,.05,2.19,.119,.035);
      for(const x of [-1.33,-1.14,1.34]){
        box(face,x<0 ? petrol : oxide,x,-1.69,.12,.095,1.84,.112);
        for(const y of [-1,-2.09]) box(face,graphite,x,y,.14,.144,.083,.149);
      }
    }
  }

  // Two submerged runs end on a common landing, not at the water plane.
  function span(x,z,length,yaw=0){
    const run=bridge(x,z,length,yaw,[]);
    run.position.y=deck;
    run.scale.set(.86,.86,1);
  }
  const turn=Math.PI/2;
  for(const [x,z,w,d] of [[2.57,0,1.21,3.01],[0,2.57,3.01,1.21],
    [5.33,0,1.34,1.34],[5.33,5.33,1.34,1.34],[0,5.33,1.34,1.34]]){
    box(root,concrete,x,deck-.13,z,w,.26,d);
    box(root,graphite,x,deck-.31,z,w+.04,.1,d+.04);
    if(x>5 || z>5) box(root,petrol,x,(deck+floor)/2,z,.34,deck-floor,.34);
  }
  span(3.17,0,1.49,turn);
  span(0,3.17,1.49);
  // Set the end of the submerged run on the same pier as the wall gallery.
  const pier=group(root,5.33,0,-7.55);
  box(pier,masonry,0,(deck+floor)/2,.72,2.02,deck-floor,1.44);
  box(pier,concrete,0,deck-.11,.72,2.11,.22,1.51);
  box(pier,iron,0,deck-.31,1.43,2.06,.17,.13);
  for(const side of [-1,1]){
    box(pier,petrol,side*.9,(floor-2.75)/2,1.26,.23,-2.75-floor,.24);
    for(const h of [-2.94,-4.5,deck-.29]) box(pier,oxide,side*.9,h,1.26,.32,.15,.32);
    box(pier,iron,side*.33,(deck-1.75)/2,1.62,.07,-1.75-deck,.08);
    for(const h of [-1.75,-2.75,deck]) box(pier,graphite,side*.33,h,1.51,.1,.09,.28);
  }
  for(let i=0;i<11;i++) box(pier,oxide,0,-2.04-i*.295,1.64,.69,.044,.066);
  span(5.33,-6.11,5.44);
  span(5.33,.67,3.99);
  span(.67,5.33,3.99,turn);
  span(-7.5,5.33,6.83,turn);
  // Terminate the runs at the workshop foundation and the far abutment.
  span(0,6,1.64);
  span(6,0,6.6,turn);
  box(root,masonry,13.55,(deck+floor)/2,0,1.9,deck-floor,3.2);
  box(root,concrete,13.55,deck-.08,0,1.96,.16,3.26);
  box(root,palette.shadow,0,floor-.15,0,88,.3,88);
}

// A thin, transparent surface over real geometry. Keep the surface before
// the Gaussian window streaks and the impact rings, but after opaque fish.
export function createWater(scene){
  const clock={value:0};
  // Stop at the two back walls. A plane extending behind them would show
  // through the high windows and over the roof in the portrait crop.
  const plane=new THREE.PlaneGeometry(52,52);
  plane.translate(18.5,-18.45,0);
  // Absorption beyond the first deck hides the shaft's foot without
  // obscuring the grating, fish or submerged door.
  const deep=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({
    color:0x071e21,transparent:true,opacity:.86,depthWrite:false,fog:false
  }));
  deep.rotation.x=-Math.PI/2;
  deep.position.y=deck-.65;
  deep.renderOrder=-4;
  scene.add(deep);
  const water=new THREE.Mesh(plane,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock},
    vertexShader:`
      varying vec2 plane;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        plane=p.xz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec2 plane;
      void main(){
        float along=dot(plane,vec2(.633,-.774));
        float across=dot(plane,vec2(.774,.633));
        float wave=sin(across*8.+sin(along*2.4+clock)+clock*.67)
                 +.6*sin(across*15.-along*.76-clock*.81);
        float glint=smoothstep(1.36,1.6,wave);
        float wall=max(abs(plane.x),abs(plane.y))-1.98;
        float rim=1.-smoothstep(.02,.085,wall+.026*wave);
        float deep=smoothstep(5.,12.,across);
        vec3 tint=mix(vec3(.003,.028,.035),vec3(.002,.011,.014),deep);
        float streaks=.5+.5*sin(.84*along+across*.62+sin(1.4*along));
        tint+=glint*vec3(.026,.066,.058)*streaks*(1.-.8*deep);
        tint+=rim*vec3(.026,.076,.058)*(.65+.35*wave);
        gl_FragColor=vec4(tint,.45+.045*wave+.35*deep);
      }`
  }));
  water.name='Agua / S1';
  water.rotation.x=-Math.PI/2;
  water.position.y=waterline;
  water.renderOrder=-3;
  scene.add(water);
  return (t,reduced)=>{clock.value=reduced ? 0 : t;};
}
