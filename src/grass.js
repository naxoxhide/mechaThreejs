import * as THREE from 'three';
import { meadow } from './palette.js';

// Fine, tapered silhouettes against the concrete. The dark roots sink into
// the moss splats; only the tallest stalks catch the gold of the windows.
export function createGrass(scene,tufts,random) {
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute([
    -1,-1,0, 1,-1,0, -.63,.25,0, .63,.25,0, -.35,.78,0, .35,.78,0, 0,1,0
  ],3));
  shape.setIndex([0,1,2, 1,3,2, 2,3,4, 3,5,4, 4,5,6]);
  shape.setAttribute('normal',new THREE.Float32BufferAttribute(
    Array.from({length:7},()=>[.04,.93,.36]).flat(),3));
  shape.setAttribute('color',new THREE.Float32BufferAttribute([
    .09,.12,.07, .09,.12,.07, .67,.74,.6, .69,.77,.64,
    1.26,1.15,.78, 1.31,1.19,.82, 1.92,1.67,1.16
  ],3));
  const count=tufts.reduce((n,t)=>n+t.stems,0);
  const grass=new THREE.InstancedMesh(shape,new THREE.MeshLambertMaterial({vertexColors:true}),count);
  grass.name='Hierba de las plataformas';
  grass.receiveShadow=true;
  const blade=new THREE.Object3D(), shade=new THREE.Color();
  let i=0;
  for(const {x,z,height,stems,tint} of tufts){
    for(let j=0;j<stems;j++){
      const angle=random()*Math.PI*2, radius=.228*random()**1.18;
      const dx=Math.cos(angle)*radius, dz=Math.sin(angle)*radius;
      const seed=j===0 && random()<.17;
      const h=height*(seed ? 1.22 : .47+.57*random())*(1-.5*radius/.228);
      const width=seed ? .010 : .007+.011*random();
      blade.rotation.set(dz*1.2,.885+(random()-.5)*.72,-dx*2.1,'YXZ');
      blade.scale.set(width,h*.5,width);
      // Offset by the rotated half-height so the root stays planted.
      blade.position.set(0,h*.5,0).applyQuaternion(blade.quaternion);
      blade.position.x+=x+dx;
      blade.position.z+=z+dz;
      blade.updateMatrix();
      shade.setHex(seed ? 0xe3bf72 : meadow[tint]).multiplyScalar(.59+random()*.57);
      grass.setMatrixAt(i,blade.matrix);
      grass.setColorAt(i++,shade);
    }
  }
  scene.add(grass);
  return grass;
}
