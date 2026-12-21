import * as THREE from 'three';
import { fallenBeam, partition } from './recovery.js';
import { workshop } from './workshop.js';

export function createBreach(scene,splats) {
  const kit = workshop(scene);
  const {box,group,mesh,pipe,random} = kit;
  const wall = group(scene,partition.x,0,partition.z,partition.yaw);
  const steel = 0x263432, rust = 0x8a502f;
  const outline = [
    [-1.18,0],[-1.18,3.64],[-.82,3.64],[-.76,3.43],[-.59,3.38],[-.6,3.05],
    [-.36,2.91],[-.33,2.62],[.07,2.67],[.22,2.39],[.5,2.48],[.58,2.16],
    [.9,2.1],[.78,1.85],[1.17,1.7],[1.31,1.32],[1.68,1.36],[1.79,.92],
    [2.1,.74],[2.04,.53],[2.42,.42],[2.49,0]
  ];
  const slab = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y))),
    {depth:.4,bevelEnabled:false});
  // Keep the painted bands level even where the concrete has sheared away.
  const pos=slab.attributes.position, uv=slab.attributes.uv;
  for(let i=0;i<pos.count;i++) uv.setXY(i,(pos.getX(i)+1.18)/3.67,pos.getY(i)/3.64);
  const paint=kit.surface(220,218,c=>{
    c.fillStyle='#aaa789'; c.fillRect(0,0,220,218);
    c.fillStyle='#42605a'; c.fillRect(0,115,220,103);
    c.fillStyle='#a54c28'; c.fillRect(0,117,220,6);
    c.fillStyle='#364443'; c.fillRect(0,195,220,23);
    for(let i=0;i<2200;i++){
      const x=random()*220, y=random()*218;
      c.globalAlpha=.06+random()*.22;
      c.fillStyle=i%4?'#271e12':'#fbe9b8';
      c.fillRect(x,y,random()*6+1,random()*3+1);
      if(i%16===0)c.fillRect(x,y,random()*2+1,random()*26);
    }
    c.globalAlpha=1;
    for(const [x,y] of outline.slice(2,-1)){
      for(let i=0;i<65;i++){
        c.fillStyle=i%3?'#555347':'#79725f';
        c.fillRect((x+1.18)*60+(random()-.5)*27,218-y*60+(random()-.5)*27,random()*8,random()*8);
      }
    }
  });
  mesh(wall,slab,paint,0,0,-.4);
  const cracks=[
    [[.54,2.26],[.37,1.99],[.43,1.8],[.25,1.58],[.33,1.34],[.21,1.18]],
    [[.43,1.8],[.66,1.65],[.75,1.68],[1.07,1.4]],
    [[-.36,2.72],[-.51,2.47],[-.44,2.2],[-.67,1.86]],
    [[1.58,1.31],[1.3,1.12],[1.36,.95],[1.08,.72],[1.04,.34]]
  ];
  for(const line of cracks) for(let i=1;i<line.length;i++){
    const [x,y]=line[i-1], [u,v]=line[i];
    box(wall,0x232921,(x+u)/2,(y+v)/2,.004,Math.hypot(u-x,v-y)+.025,.042-i*.005,.01)
      .rotation.z=Math.atan2(v-y,u-x);
  }
  // Bent reinforcement, a torn conduit and the last emergency lamp.
  for(const [x,h,dx] of [[-.56,2.82,.48],[-.1,2.49,.13],[.62,1.94,.31],[1.46,1.19,.45],[1.72,.86,.62]]){
    pipe(wall,rust,.027,[x,h,-.16],[x,h+.37,-.16],[x+dx,h+.72,-.03],[x+dx+.22,h+.75,.05]);
  }
  box(wall,steel,-1.08,1.89,-.16,.23,3.78,.54);
  for(const y of [.3,1.24,2.37,3.5]) box(wall,rust,-1.08,y,-.16,.27,.1,.56);
  pipe(wall,steel,.049,[-.89,.08,.082],[-.89,3.39,.082],[-.66,3.57,.08],[-.19,3.42,.16],[.13,3.07,.14]);
  box(wall,steel,-.98,1.83,.17,.34,.7,.2,.04);
  box(wall,kit.bright(0xffc66e),-.98,1.83,.277,.16,.47,.04);
  for(const y of [1.69,1.85,2.01]) box(wall,steel,-.98,y,.31,.23,.025,.044);
  kit.lamp(wall,0xffb967,-.79,1.73,.53,2.65,2.9);
  const {z,depth,height} = fallenBeam;
  const beam=group(wall,0,0,z);
  box(beam,0x8b8876,0,height/2,0,1.46,height,depth,.025);
  box(beam,0x4e6259,0,height/2,depth/2,1.38,.102,.01);
  for(const side of [-1,1]){
    box(beam,0xb46136,side*.53,height,.002,.088,.01,depth);
    box(beam,rust,side*.81,.05,0,.25,.036,.04).rotation.y=side*.24;
  }

  // Concentrate fragments at the broken end; leave room for her knees and first steps.
  const stones=[0x79776b,0x9e9079,0x514e45,0x67675e,0x465453,0xaca48e];
  const chip=new THREE.DodecahedronGeometry(1);
  const fragments=new THREE.InstancedMesh(chip,new THREE.MeshLambertMaterial({flatShading:true}),166);
  const piece=new THREE.Object3D();
  for(let i=0;i<fragments.count;i++){
    const right=i<115, r=random();
    const x=right ? .66+r*.97 : -1.68+random()*.83;
    const z=.06+random()**2*(right?1.16:2.39);
    const size=.025+random()**3*(right ? .36 : .28)*(1-z*.31);
    piece.position.set(right ? Math.min(x,1.64-size) : x,size*.33,z);
    piece.scale.set(size,size*(.42+random()*.5),size*.87);
    piece.rotation.set(random(),random()*6,random());
    piece.updateMatrix();
    fragments.setMatrixAt(i,piece.matrix);
    fragments.setColorAt(i,new THREE.Color(stones[i%stones.length]));
    const radius=.067+size*.83;
    splats.add(partition.x+piece.position.x,.012,partition.z+z,radius,.004,radius*.7,
      piece.rotation.y,0,i%4 ? 0x191b17 : 0x857156,.39);
  }
  fragments.receiveShadow=fragments.castShadow=true;
  wall.add(fragments);
  for(const [x,y,z,tilt] of [[1.17,.35,.37,.42],[1.19,.15,.96,-.21],[-1.24,.14,.46,.22]]){
    const block=group(wall,x,y,z,tilt);
    block.rotation.x=tilt*1.35;
    box(block,0x797769,0,0,0,.72,.26,.51);
    box(block,0x45605b,0,.14,0,.72,.034,.51);
    box(block,0xa7502d,.21,.161,0,.093,.012,.51);
  }
  // Scorch the surviving concrete just inside its broken contour.
  for(const [x,y] of outline.slice(2,-1)){
    for(let i=0;i<9;i++){
      const r=.04+random()*.145;
      splats.add(partition.x+x-r-random()*.13,y-r,partition.z+.011,
        r,.085+random()*.24,.003,0,.13,0x1c1712,.18+random()*.28);
    }
  }
  kit.batch(wall);
}
