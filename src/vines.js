import * as THREE from 'three';
import { foliage, meadow } from './palette.js';
import { createRandom } from './workshop.js';

// One batch per room. Each node carries its distance from the fixed end;
// the leaf bases and their stems therefore follow the very same gust.
export function createVines(scene,random){
  const positions=[],normals=[],colors=[],anchors=[],indices=[];
  const detail=createRandom(407),tint=new THREE.Color();
  const bark=new THREE.Color(0x49532b);
  function vertex(p,anchor,color,nx,ny){
    positions.push(p.x,p.y,p.z);
    normals.push(nx,ny,.48);
    colors.push(color.r,color.g,color.b);
    anchors.push(...anchor);
  }
  function stem(a,b,width){
    const i=positions.length/3;
    for(const p of [a,b]){
      for(const side of [-width,width]){
        vertex({x:p.x+side,y:p.y,z:p.z-side},p.anchor,bark,.25,.48);
      }
    }
    indices.push(i,i+2,i+1,i+1,i+2,i+3);
  }
  function leaf(p,size,angle,color){
    const i=positions.length/3;
    const dx=Math.cos(angle)*size,dz=Math.sin(angle)*size;
    const dy=-(.32+detail()*.92)*size;
    const nx=detail()-.59,ny=.38+detail()*.62;
    // Unequal shoulders and a pointed tip break up the backlit silhouette.
    for(const [along,across] of [[0,0],[.41,-.39],[1,0],[.59,.37]]){
      vertex({x:p.x+dx*along-dz*across,y:p.y+dy*along+.41*size*across,
        z:p.z+dz*along+dx*across},p.anchor,color,nx,ny);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function strand(x,y,z,length){
    let previous;
    return (u,v,w)=>{
      const t=(y-v)/length;
      const anchor=[x,z,t*t,Math.min(length,3)*.19];
      const p={x:u,y:v,z:w,anchor};
      if(previous) stem(previous,p,.012-.006*t);
      previous=p;
      // Keep the original seven scene samples per node. Extra foliage
      // detail uses its own seed so the debris and lighting stay put.
      const angle=random()*Math.PI*2, reach=(.065+random()*.22)*(1-.69*t);
      const size=(.069+.08*random())*(1-.5*t);
      const shade=foliage[Math.floor(random()*foliage.length)];
      const count=Math.floor((3+random()*5)*(1-t*.72));
      const slope=.28+random()*.84,light=.76+random()*.78;
      if(!count) return;
      const tip={x:u+Math.cos(angle)*reach,y:v-slope*reach,z:w+Math.sin(angle)*reach,anchor};
      stem(p,tip,.006);
      for(let j=0;j<count;j++){
        const f=(j+1)/count;
        const bud={x:u+(tip.x-u)*f,y:v+(tip.y-v)*f,z:w+(tip.z-w)*f,anchor};
        const rim=f===1 && detail()<.35;
        tint.setHex(rim ? meadow[Math.floor(detail()*meadow.length)] : shade)
          .multiplyScalar(light*(.58+.75*f));
        leaf(bud,size*(.68+detail()*.57),angle+(j%2 ? -1 : 1)*(.5+detail()),tint);
      }
    };
  }
  function build(){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.setAttribute('tether',new THREE.Float32BufferAttribute(anchors,4));
    geometry.setIndex(indices);
    const vines=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
    vines.name='Lianas colgantes';
    vines.castShadow=vines.receiveShadow=true;
    scene.add(vines);
    return vines;
  }
  return {strand,build};
}
