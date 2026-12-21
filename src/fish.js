import * as THREE from 'three';

// La profundidad del agua desplaza la proyección hacia el frente de la
// maqueta. Los dos recorridos pasan por las aberturas entre las columnas.
const SCHOOLS = [
  { cx:-.1, cz:3.85, ax:.91, az:.78 },
  { cx:1.53, cz:-3.68, ax:1.34, az:.62 }
];

// Guppies low-poly vistos desde arriba: cuerpo nácar/celeste, cola
// triangular coral y manchas naranjas sobre el lomo.
const BODY_COLORS=[0xf3ede1,0xbfe8e2,0xa6dcd7,0xe9e3d5];
const TAIL_COLORS=[0xff7a4e,0xff8a5c,0xf96836,0xff7f52];

export function createFish(scene,level) {
  const count=SCHOOLS.length*BODY_COLORS.length;
  const wakes=Array.from({length:count},()=>new THREE.Vector4());

  // Cuerpo: elipsoide facetado afilado hacia la cola (silueta de guppy
  // en planta). Pocos segmentos para lectura low-poly a 10-15 px.
  const bodyGeo=new THREE.SphereGeometry(1,6,4);
  {
    const p=bodyGeo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i);
      p.setZ(i,p.getZ(i)*(1-.5*Math.max(0,-x)));
      p.setY(i,p.getY(i)*(1-.3*Math.max(0,-x)));
    }
    bodyGeo.computeVertexNormals();
  }
  // Water attenuates the pale scales; keep them below the MANTIS glow.
  const submerged=new THREE.MeshBasicMaterial({color:0xbac9c5});
  const bodies=new THREE.InstancedMesh(bodyGeo,submerged,count);

  // Cola: abanico triangular plano (cono de 3 caras aplastado en Y),
  // apuntando hacia atrás en -X.
  const fin=new THREE.ConeGeometry(1,1,3);
  fin.rotateZ(-Math.PI/2);
  fin.translate(-.5,0,0);
  const tails=new THREE.InstancedMesh(fin,submerged,count);

  // Manchas: dos motas aplanadas sobre el lomo, naranja coral fijo.
  const spotGeo=new THREE.OctahedronGeometry(1,0);
  const spots=new THREE.InstancedMesh(spotGeo,submerged,count*2);

  bodies.name='Peces';
  tails.name='Aletas';
  spots.name='Manchas';
  scene.add(bodies,tails,spots);
  const batches=[bodies,tails,spots];
  for(const batch of batches){
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.renderOrder=-3;
  }
  for(let i=0;i<count;i++){
    bodies.setColorAt(i,new THREE.Color(BODY_COLORS[i%BODY_COLORS.length]));
    tails.setColorAt(i,new THREE.Color(TAIL_COLORS[i%TAIL_COLORS.length]));
    spots.setColorAt(i*2,new THREE.Color(0xf2602e));
    spots.setColorAt(i*2+1,new THREE.Color(0xe8552a));
  }

  const fish=new THREE.Object3D(), part=new THREE.Object3D();
  function swim(time,reduced){
    const t=time*(reduced ? .3 : 1);
    for(let i=0;i<count;i++){
      const school=Math.floor(i/BODY_COLORS.length), j=i%BODY_COLORS.length;
      const {cx,cz,ax,az}=SCHOOLS[school];
      const a=t*(.37-.044*school)+j*.83+school*2.41;
      const r=1-(j%2)*.31;
      const wag=Math.sin(t*6.3+i*2.17)*(reduced ? .18 : .54);
      fish.position.set(cx+r*ax*Math.sin(a),level-.11+.018*Math.sin(a*3),cz+r*az*Math.cos(a));
      fish.rotation.y=Math.atan2(az*Math.sin(a),ax*Math.cos(a))+.16*wag;
      wakes[i].set(fish.position.x,fish.position.z,Math.cos(fish.rotation.y),-Math.sin(fish.rotation.y));
      fish.scale.setScalar(.75+.065*j);
      fish.updateMatrix();
      // Cuerpo: lenteja alargada, cabeza roma en +X.
      part.position.set(0,0,0);
      part.scale.set(.185,.052,.07);
      part.rotation.y=0;
      part.updateMatrix();
      bodies.setMatrixAt(i,part.matrix.premultiply(fish.matrix));
      // Cola triangular tras el cuerpo, con aleteo.
      part.position.x=-.17;
      part.position.y=0;
      part.position.z=0;
      part.scale.set(.14,.028,.115);
      part.rotation.y=wag;
      part.updateMatrix();
      tails.setMatrixAt(i,part.matrix.premultiply(fish.matrix));
      // Dos manchas sobre el lomo, visibles desde la cámara cenital.
      part.rotation.y=0;
      part.position.set(.055,.055,.018);
      part.scale.set(.045,.014,.032);
      part.updateMatrix();
      spots.setMatrixAt(i*2,part.matrix.premultiply(fish.matrix));
      part.position.set(-.05,.052,-.022);
      part.scale.set(.032,.012,.026);
      part.updateMatrix();
      spots.setMatrixAt(i*2+1,part.matrix.premultiply(fish.matrix));
    }
    for(const batch of batches){
      batch.instanceMatrix.needsUpdate=true;
      batch.computeBoundingSphere();
    }
  }
  return {swim,wakes};
}
