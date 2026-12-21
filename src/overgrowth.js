import * as THREE from 'three';
import { createGrass } from './grass.js';
import { createVines } from './vines.js';
import { createBreeze } from './breeze.js';
import { createRandom } from './workshop.js';
import { foliage, meadow } from './palette.js';

export function overgrowth(scene,{random},splats) {
  const vines=createVines(scene,random);
  const points=[],ground=[];
  const shape = new THREE.Object3D();
  const choose=()=>foliage[Math.floor(random()*foliage.length)];
  function leaf(x,y,z,size,color=choose(),angle=random()*2-1) {
    shape.position.set(x,y,z);
    shape.rotation.set(random()*2-1,random()*Math.PI,angle);
    shape.scale.set(size*.55,size,size*.21);
    shape.updateMatrix();
    points.push([shape.matrix.clone(),new THREE.Color(color)]);
  }
  function vine(x,y,z,length) {
    const grow=vines.strand(x,y,z,length);
    const phase=random()*15;
    // Let the long tendrils frame the printed names rather than cover them.
    const drape=x>.53 && x<1.3 ? .36 : x>6.02 && x<6.68 ? .63 : 0;
    for(let d=0;d<length;d+=.076) {
      const xx=x+.08*Math.sin(3*d+phase)-drape*THREE.MathUtils.smoothstep(d,.75,1.6);
      const zz=z+.082*Math.cos(4*d+phase);
      if(d%.3<.076) {
        const r=.145-.11*d/length;
        splats.add(xx,y-d,zz,r,r*1.45,r,.3,xx-x,0x1a2e1b,.4);
        if(Math.floor(d/.3)%2===1) {
          splats.add(xx-.055,y-d+.034,zz+.06,r*.5,r*.68,r*.56,0,phase,
            x<-3 ? 0x879641 : 0x52652c,.44);
        }
      }
      grow(xx,y-d,zz);
    }
  }
  for(let i=0;i<42;i++) {
    vine(-5.58+random()*.15,4.66,-3.7+random()*7,random()*1.92+.26);
    vine(-5.3+random()*11.7,4.66,-3.17,random()*2.3+.32);
  }
  for(let i=0;i<94;i++){
    leaf(-6.27,1.9+random()*2.86,random()*6.7-4,random()*.095+.025);
  }
  const beds=[[-5.6,.7,2.95],[-4.61,3.38,1.6],[-4.89,-2,.74],[-2.21,-2.58,.41],
    [1.4,-3,.53],[5.6,-2.8,1.5],[5.5,2.5,1.25],[2.5,3.56,1.33],[-.28,4.68,1.52]];
  for(const [x,z,spread] of beds){
    for(let j=0;j<spread*40;j++) {
      const xx=x+(random()-.5)*spread*1.25, zz=z+(random()-.5)*spread*1.78;
      shape.position.set(xx,.018,zz);
      shape.scale.set(.12+random()*.21,.018,.11+random()*.19);
      shape.rotation.set(0,random()*4,0);
      shape.updateMatrix();
      ground.push([shape.matrix.clone(),new THREE.Color(0x3c482b)]);
      const h=.08+random()*.29;
      splats.add(xx,.042,zz,.21,.035,.17,xx,0,0x1b2918,.71);
      // The soft layer binds the roots, not the tips that move in the wind.
      splats.add(xx,h*.21,zz+.13,.13,h*.13,.12,zz,.17,
        h>.29 ? 0x3d481e : 0x26361b,.32);
      if(h>.25 && xx<-1.8 && zz<2.4) {
        splats.add(xx-.042,h*.47,zz+.07,.062,.032,.065,zz,.45,0xa39a45,.07);
      }
      for(let i=0;i<8;i++) {
        leaf(xx+(random()-.5)*.35,h*.24,zz+random()*.38,h*(.23+random()*.19));
      }
    }
  }
  for(let i=0;i<280;i++) {
    shape.position.set(random()*12-6,.02,random()*8-3.9);
    shape.scale.set(.01+random()*.085,.009,.02+random()*.055);
    shape.rotation.set(0,random()*4,0);
    shape.updateMatrix();
    ground.push([shape.matrix.clone(),new THREE.Color(i%4?0x514229:0xb08c3a)]);
  }
  // Keep moss and loose debris out of the moving leaf batch.
  const geometry=new THREE.IcosahedronGeometry(1);
  function batch(items){
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshLambertMaterial({flatShading:true}),items.length);
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
    mesh.receiveShadow=mesh.castShadow=true;
    scene.add(mesh);
    return mesh;
  }
  batch(ground);
  const leaves=batch(points);
  // Density changes must not move the weathering and debris in the next room.
  const grassRandom=createRandom(74);
  const grassBeds=[...beds,[-3.25,1.97,.65],[-4.94,-1.6,.84],[-1.15,-3.12,.49],
    [3.92,1.87,.87],[-3.14,3.82,.98],[.52,4.3,1.33],[-1.88,4,.66]];
  const tufts=[];
  for(const [x,z,spread] of grassBeds){
    for(let i=0;i<spread*57;i++){
      tufts.push({
        x:x+(grassRandom()-.5)*spread*1.62,
        z:z+(grassRandom()-.5)*spread*1.94,
        height:.09+grassRandom()*.33,
        stems:7+Math.floor(grassRandom()*8),
        tint:Math.floor(grassRandom()*meadow.length)
      });
    }
  }
  const grass=createGrass(scene,tufts,grassRandom);
  const breeze=createBreeze(leaves,grass,vines.build());

  // A soft core and two narrower streaks for each sunlit window bay.
  for(const z of [-2.32,-1.45,.04,1.65]) {
    for(let i=0;i<4;i++){
      const x=-5.34+i*1.43, y=3.18-i*.74, depth=z+.13+i*.31;
      const strength=(1-i*.235)*(z<-.5 ? .72 : .4);
      splats.add(x,y,depth,.31,1.02,.38,-.21,1.09,0xffda92,.094*strength);
      for(const side of [-1,1]){
        splats.add(x,y+side*.16,depth-side*.2,.056,.98,.081,-.21,1.09,
          0xffe6ac,(side<0 ? .078 : .041)*strength);
      }
    }
  }
  const dust=new THREE.BufferGeometry();
  const positions=Float32Array.from({length:600},(_,i)=>random()*[9,4.75,5.5][i%3]-[5.72,0,3.35][i%3]);
  dust.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const motes=new THREE.Points(dust,new THREE.PointsMaterial({
    color:0xffde96,size:1.1,sizeAttenuation:false,transparent:true,opacity:.32,depthWrite:false
  }));
  scene.add(motes);
  return (time,reduced)=>{
    breeze(time,reduced);
    if(reduced) return;
    for(let i=1;i<positions.length;i+=3) {
      positions[i]=((i*.072+time*(.047+.004*(i%7)))%4.8)-.03;
    }
    motes.position.x=Math.sin(time*.34)*.12;
    dust.attributes.position.needsUpdate=true;
  };
}
