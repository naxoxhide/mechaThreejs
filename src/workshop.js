import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createRandom(seed=74) {
  return ()=>{
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function workshop(scene) {
  const random=createRandom();
  const paint = new Map();
  function material(color) {
    if (color.isMaterial) return color;
    if (!paint.has(color)) paint.set(color, new THREE.MeshLambertMaterial({color}));
    return paint.get(color);
  }
  function mesh(parent, geometry, color, x, y, z) {
    const m = new THREE.Mesh(geometry, material(color));
    m.position.set(x,y,z);
    m.receiveShadow = m.castShadow = !m.material.isMeshBasicMaterial;
    parent.add(m);
    return m;
  }
  const solid = new THREE.BoxGeometry();
  function box(parent, color, x,y,z, w,h,d, radius=0) {
    if (radius) return mesh(parent,new RoundedBoxGeometry(w,h,d,1,radius),color,x,y,z);
    const m = mesh(parent,solid,color,x,y,z);
    m.scale.set(w,h,d);
    return m;
  }
  function group(parent,x,y,z,rotation=0) {
    const g = new THREE.Group();
    g.position.set(x,y,z);
    g.rotation.y = rotation;
    parent.add(g);
    return g;
  }
  function pipe(parent,color,radius,...points) {
    const path = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return mesh(parent,new THREE.TubeGeometry(path, points.length*5,radius,7,false),color,0,0,0);
  }
  function lamp(parent,color,x,y,z,power,reach) {
    const lamp = new THREE.PointLight(color,power,reach);
    lamp.position.set(x,y,z);
    parent.add(lamp);
    return lamp;
  }
  function bright(color) {
    return new THREE.MeshBasicMaterial({color,toneMapped:false});
  }
  function surface(w,h,draw) {
    const canvas = document.createElement('canvas');
    canvas.width=w;
    canvas.height=h;
    draw(canvas.getContext('2d'));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.minFilter = map.magFilter = THREE.NearestFilter;
    return new THREE.MeshLambertMaterial({map, transparent:true,alphaTest:.35});
  }
  // Scatter contiguous flakes rather than fine noise that would shimmer.
  function patina(base, edge, h=96, stripe=null) {
    const paint=surface(96,h,c=>{
      c.fillStyle=base;
      c.fillRect(0,0,96,h);
      if(stripe) stripe(c);
      for(let i=0;i<450;i++){
        const x=random()*96|0, y=random()*h|0;
        c.fillStyle=i%2?'#100b0c':'#eee9c2';
        c.globalAlpha=random()*.1;
        c.fillRect(x,y,1+random()*6,1+random()*5);
      }
      c.fillStyle=edge;
      for(let i=0;i<170;i++) {
        const x=random()*96|0, y=random()*h|0;
        c.globalAlpha=random()*.62;
        const worn = Math.min(x,96-x,y,h-y)<5;
        c.fillRect(x,y,worn?random()*10:2,1+random()*(worn?6:2));
        c.globalAlpha*=.23;
        c.fillRect(x,y,2,random()*22);
      }
    });
    // The base coat covers the whole canvas, even under translucent weathering.
    paint.transparent=false;
    return paint;
  }
  // Batch the fixed scenery by geometry and paint after construction.
  function batch(root) {
    root.updateWorldMatrix(true,true);
    const sets = new Map();
    root.traverse(o=>{
      if(o.geometry!==solid || o.material.isMeshBasicMaterial) return;
      const key = o.material.map ? o.material : null;
      if(!sets.has(key)) sets.set(key,[]);
      sets.get(key).push(o);
    });
    for(const [key,items] of sets) {
      if(items.length<3) continue;
      const b=new THREE.InstancedMesh(solid,key||material(0xffffff),items.length);
      items.forEach((item,i)=>{
        b.setMatrixAt(i,item.matrixWorld);
        if(!key) b.setColorAt(i,item.material.color);
        item.removeFromParent();
      });
      b.receiveShadow = b.castShadow = true;
      scene.add(b);
    }
  }
  return {random,mesh,box,pipe,group,lamp,bright,patina,batch,surface};
}
