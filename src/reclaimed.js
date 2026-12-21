import * as THREE from 'three';
import { createFish } from './fish.js';
import { createDrips } from './drips.js';
import { createBreeze } from './breeze.js';
import { createGrass } from './grass.js';
import { foliage as greens, meadow } from './palette.js';
import { waterline as level } from './sublevel.js';
import { createWater } from './water.js';
import { createVines } from './vines.js';
import { createSplats } from './splats.js';
import { PANE } from './patrol.js';

// The upper shafts pass above the K-7. Project its silhouette onto the lower
// panes along the sun rays; only the dust lit through those panes goes dark.
export function windowLight(scene,camera,sun,drone){
  const shafts=createSplats(camera);
  const ray=sun.position.clone().divideScalar(sun.position.x);
  const tilt=Math.atan(ray.y), yaw=-Math.atan(ray.z);
  const panes=[];
  for(let i=0;i<9;i++){
    const z=5.65+(i-4.5)*.74;
    const samples=[];
    for(let j=0;j<9;j++){
      const d=.51+j*.72;
      const opacity=.052*(1-.075*j);
      const sample=shafts.add(-7.5+d,2.42+d*ray.y,z+d*ray.z,.63,.14+d*.016,.16+d*.011,
        yaw,tilt,0xffcf78,opacity);
      samples.push({sample,opacity});
    }
    panes.push({z,samples,shade:0});
  }
  scene.add(shafts.build('Luz del ventanal',{dynamic:true}));
  return ()=>{
    const {x,y,z}=drone.position;
    const distance=-7.5-x;
    const height=y+distance*ray.y-2.42;
    const strength=drone.visible && distance>0 ? 1-THREE.MathUtils.smoothstep(Math.abs(height),.13,.57) : 0;
    let changed=false;
    for(const pane of panes){
      const offset=Math.abs(pane.z-z-distance*ray.z);
      const shade=strength*(1-THREE.MathUtils.smoothstep(offset,.2,.83));
      if(shade===pane.shade) continue;
      pane.shade=shade;
      changed=true;
      for(const {sample,opacity} of pane.samples) sample.opacity=opacity*(1-.96*shade);
    }
    if(changed) shafts.refresh();
  };
}

export function reclaimFactory(scene,root,{random,box,pipe,group},splats) {
  const piece=new THREE.Object3D();
  const leaves=[],tufts=[];
  const vines=createVines(scene,random);
  function leaf(x,y,z,h,tilt,shade) {
    piece.position.set(x,y,z);
    piece.scale.set(.47*h,h,.16*h);
    piece.rotation.set(.5-random(),random()*6.28,tilt);
    piece.updateMatrix();
    leaves.push([piece.matrix.clone(),shade]);
  }
  function moss(x,y,z,r) {
    for(let i=0;i<12;i++){
      const u=x+(random()-.5)*r,v=z+(random()-.5)*r;
      splats.add(u,y+.024,v,r*.19,.035,r*.14,i,.05,i%2 ? 0x405221 : 0x14271b,.66);
      for(let j=0;j<5;j++){
        if(y===0){
          const height=(.14+.34*random())*(.83+.17*Math.sin(5*u+3*v));
          tufts.push({x:u+(random()-.5)*.29,z:v+(random()-.5)*.29,
            height:height*(.75+.38*random()),stems:5+Math.floor(random()*9),tint:Math.floor(random()*meadow.length)});
          continue;
        }
        const h=.048+random()**2*.21;
        leaf(u+random()*.11,y+h*.61,v,h,(random()-.5)*1.86,greens[Math.floor(random()*greens.length)]);
      }
    }
  }
  function vine(x,y,z,len,atGlass=false) {
    const grow=vines.strand(x,y,z,len);
    let last=-1;
    const offset=random()*5;
    // Gather the long strands on either side of the painted bay numbers.
    const atLeft=y>4 && x<-5.7 && Math.abs(z)<.91;
    const atFar=y>4 && z<-5.7 && Math.abs(x+1.39)<.87;
    for(let i=0;i<len;i+=.088){
      const gather=THREE.MathUtils.smoothstep(i,1.12,2.4);
      const a=x+.107*Math.sin(i*3+offset)+(atFar ? (x<-1.39 ? -1 : 1)*gather : 0);
      const b=z+.091*Math.cos(i*4-offset)+(atLeft ? (z<0 ? -1 : 1)*gather : 0);
      if(i-last>.28){
        last=i;
        const r=.14-.1*i/len;
        // Static shading must not leave a ghost stem when the K-7 parts the vines.
        const shade=atGlass ? 1-THREE.MathUtils.smoothstep(i,.35,1.12) : 1;
        if(shade>0) splats.add(a,y-i,b,r,r*1.52,r*.9,0,.15,0x1d3821,.45*shade);
      }
      grow(a,y-i,b);
    }
  }
  for(let i=0;i<45;i++){
    const z=random()*16-7.4, x=random()*14-7;
    // Keep the flight path clear in projection as well as at the glass.
    const gap=z>PANE.z0 && z<-1.95;
    const vineX=random()*.42-6.12, drop=random()*3.72+.84;
    vine(vineX,z>3.6 ? Math.max(5.17,4.65+drop) : 5.17,gap ? (z<-3.9 ? -5.86 : -1.67) : z,drop);
    const wallZ=-6.16+random()*.31,hang=random()*(x>.4 && x<2.93 ? 1.51 : 3.55)+.46;
    vine(x,x>-2.1 && x<2.9 ? Math.max(4.97,3.65+hang) : 4.97,wallZ,hang);
    if(Math.abs(z)>2.14){
      moss(-7.12,1.045,z,.64);
      vine(-7.59,4.7,z,random()*2.7+.84,z>PANE.z0 && z<PANE.z1);
    }
    if(i%2===0) moss(x,-2.63,-6.39,.65);
  }
  for(const [x,z,r] of [[-2,1.82,.82],[2,2,.55],[2.03,-1.89,.86],[-2,-1.68,.54],
    [-1.59,1.93,.67],[-.85,-1.9,.31],[1.66,.94,.35],[-1.67,-.66,.32],
    [-1.52,7.92,.68],[1.21,7.82,.56],[-2.31,-5.2,.74],[3,-6.65,.69],
    [2.21,-7.02,.73],[.16,-7.12,.31],[1.69,-6.8,.36],[2.46,-5.23,.34],
    [-6.16,1.43,.93],[-6.19,-1.48,.88]]) moss(x,0,z,r);
  for(const [x,z] of [[-2.41,1.4],[.96,2.41],[2.41,-1.61],[1.52,-4.61],[-.93,7.33],[-2,-4.65]]){
    for(let i=0;i<6;i++)vine(x+random()*.32,-.05,z+random()*.17,random()*2.48+.42);
  }
  for(let i=0;i<100;i++){
    const z=random()*14-7;
    if(Math.abs(z)<1.94) continue;
    for(let j=0;j<7;j++){
      const y=1+random()*3.3;
      leaf(-7.95,(z>1.8 || z<-3.35) && y>1.97 && y<3.38 ? y+1.8 : y,
        z+random()*.66,.033+random()*.086,random()*2-1,greens[j%greens.length]);
    }
  }
  const vegetation=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshLambertMaterial({flatShading:true}),leaves.length);
  leaves.forEach(([matrix,color],i)=>{
    vegetation.setMatrixAt(i,matrix);
    vegetation.setColorAt(i,new THREE.Color(color));
  });
  vegetation.receiveShadow=vegetation.castShadow=true;
  scene.add(vegetation);

  const rubble=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1),
    new THREE.MeshLambertMaterial({flatShading:true}),228);
  const palette=[0x827761,0x48403a,0x69655c,0x42473e,0xa3997a];
  const scars=[[-1.72,.15],[1.15,.43],[2.75,-5.42],[1.59,-6.74],[-1.82,1.26],[1.55,7.93]];
  for(let i=0;i<rubble.count;i++){
    const [x,z]=scars[i%scars.length];
    const r=.024+random()**3*(i%6===4 ? .36 : .126);
    piece.position.set(x+(random()-.5)*1.58,r*.32,z+(random()-.5)*1.43);
    piece.scale.set(r,r*.66,r*.87);
    piece.rotation.set(random(),random()*6,random());
    piece.updateMatrix();
    rubble.setMatrixAt(i,piece.matrix);
    rubble.setColorAt(i,new THREE.Color(palette[i%5]));
    splats.add(piece.position.x,.01,piece.position.z,r+.068,.003,r+.043,i,0,0x191a14,.62);
  }
  scene.add(rubble);
  for(const [x,z] of scars){
    splats.add(x,.021,z,.47,.006,.47,0,0,0x100e07,.95);
    for(let i=0;i<52;i++) splats.add(x+random()*1.68-.84,.009,z+random()*1.47-.735,
      .08+random()*.2,.005,.04+random()*.12,i,0,i%3 ? 0x17150e : 0x4a321b,.35);
    for(let i=0;i<4;i++){
      const cut=group(root,x,.013,z,random()*6.28);
      box(cut,0x403224,0,0,.48,.025,.008,.63);
      box(cut,0x403224,.038,0,.88,.018,.008,.21).rotation.y=.39;
    }
  }
  for(const [x,z] of [[-1.84,1.68],[2.05,-1.58],[-1.8,-4.99]]){
    box(root,0x77735e,x,.13,z,.73,.26,.51).rotation.set(.22,.72,-.21);
    pipe(root,0x703b23,.024,[x,.19,z],[x-.16,.33,z+.17],[x-.19,.48,z+.3],[x-.17,.48,z+.48]);
  }
  for(const z of [-4.27,-3.5,2.64,4.17,4.66,6.44]){
    for(let j=0;j<12;j++){
      const x=-6.84+j*.73;
      splats.add(x,1.16-x*.54,z+.1*(x+7),.95,.13+.013*j,.19+.04*Math.sin(z),0,-.495,0xffcb65,.024);
    }
  }

  const {swim,wakes}=createFish(scene,level);
  for(let i=0;i<640;i++){
    const x=random()*21-9, z=random()*24-11;
    const warm=x<-2 && Math.abs(z)>2 && random()<.38;
    splats.add(x,level+.016,z,.043+random()*.23,.007,.013+random()*.028,.885,0,
      warm ? 0xd4a456 : i%2 ? 0x0e272a : 0x658677,warm ? .34 : .22);
  }
  const drips=createDrips(scene,level,splats,random);
  const water=createWater(scene,level,wakes,drips);
  const dust=new THREE.BufferGeometry();
  const motes=new Float32Array(165*3);
  for(let i=0;i<motes.length;i+=3){
    motes[i]=random()*9-6;
    motes[i+1]=random()*4;
    motes[i+2]=random()*15-7;
  }
  dust.setAttribute('position',new THREE.BufferAttribute(motes,3));
  const specks=new THREE.Points(dust,new THREE.PointsMaterial({
    color:0xffdda3,size:1.26,opacity:.53,transparent:true,depthWrite:false
  }));
  scene.add(specks);
  // Keep the crossings clear. Only the sheltered seams at the foot of
  // the walls and railings support continuous strips of grass.
  for(const [x,z,r] of [[-1.94,-.9,.45],[1.93,-1.07,.52],[1.98,1.53,.41],
    [-2.04,8.26,.58],[1.94,7.98,.62],[-2.39,-6.13,.56],[-1.92,-6.91,.56],
    [-.34,-6.92,.43],[2.59,-6.66,.57],[3.12,-6,.46],[-6.9,1.44,.46],
    [-2.99,10.42,.47],[-2.34,10.37,.33],[1.61,10.37,.31]]){
    moss(x,0,z,r);
  }
  const grass=createGrass(scene,tufts,random);
  const breeze=createBreeze(vegetation,grass,vines.build());
  return (t,reduced,wake)=>{
    swim(t,reduced);
    drips.update(t,reduced);
    water(t,reduced);
    breeze(t,reduced,wake);
    specks.position.set(reduced ? 0 : Math.sin(t*.28)*.59,reduced ? 0 : Math.cos(t*.46)*.25,0);
  };
}
