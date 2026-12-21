import * as THREE from 'three';
import { createRandom } from './workshop.js';

// One sample per leak and cycle. Rewinding or pausing never resamples a drop.
export function createDrips(scene,level,splats,random) {
  const bead=new THREE.SphereGeometry(1,7,5);
  const drops=[],puddles=[];
  function leak(x,z,rx,rz,first,period,height,center){
    const impact=new THREE.Vector3(x,z,-1);
    const id=drops.length+puddles.length+1;
    const y=center ? .009 : level;
    if(!center)drops.push(impact);
    else {
      puddles.push({center,impact,y});
      // Keep the damp halo and the scenery's seeded scatter sequence.
      for(let i=0;i<16;i++) splats.add(center.x+(random()-.5)*.65,.011,center.y+(random()-.5)*.55,
        .186,.004,.12,i,0,i%4 ? 0x162421 : 0x819692,.065);
    }
    const drop=new THREE.Mesh(bead,new THREE.MeshBasicMaterial({
      color:0xc9e7de,transparent:true,depthWrite:false
    }));
    drop.name='Gota';
    scene.add(drop);
    const fall=Math.sqrt(2*height/9.81);
    const size=center ? .019 : .032;
    let last,arrival;
    return (t,reduced)=>{
      const cycle=Math.round((t-first)/period);
      if(cycle!==last){
        last=cycle;
        const sample=createRandom(Math.imul(cycle,0x9e3779b1)^Math.imul(id,0x85ebca6b));
        const angle=sample()*Math.PI*2,radius=Math.sqrt(sample());
        impact.x=x+rx*radius*Math.cos(angle);
        impact.y=z+rz*radius*Math.sin(angle);
        // Keep the whole fall and both crests inside the cycle's time slot.
        arrival=first+cycle*period+(sample()-.5)*(period-3.1);
      }
      const age=t-arrival;
      impact.z=!reduced && age>=0 && age<1.47 ? age : -1;
      drop.visible=!reduced && age>=-fall && age<.13;
      if(!drop.visible)return;
      drop.position.set(impact.x,y,impact.y);
      if(age<0){
        const u=1+age/fall;
        const length=size*(1.1+2.2*u);
        drop.position.y+=height*(1-u*u)+length;
        drop.scale.set(size,length,size);
        drop.material.opacity=.88*Math.min(1,5*u);
      } else {
        const u=age/.13;
        drop.position.y+=.06*Math.sin(u*Math.PI);
        drop.scale.setScalar(size*(1.5-u));
        drop.material.opacity=.84*(1-u);
      }
    };
  }
  // Ellipses under three bridge runs and in the open bay, clear of S1's
  // columns. The last two stay inside the wet cores on the upper landings.
  const leaks=[
    leak(0,4.45,.63,1.76,1.39,6.75,-level-.4),
    leak(0,-3.56,.63,.93,3.96,7.93,-level-.4),
    leak(4.32,0,1.45,.59,2.55,8.31,-level-1.14),
    leak(3.58,4.14,1.76,1.32,5.41,9.78,5.8),
    // The rubble on the west and south edges leaves the middle off-centre.
    leak(-1.13,1.22,.152,.075,2.62,6.42,3.65,new THREE.Vector2(-1.18,1.26)),
    leak(1.17,-5.49,.235,.135,5.64,8.83,3.65,new THREE.Vector2(1.17,-5.49))
  ];
  function update(t,reduced){
    for(const update of leaks) update(t,reduced);
  }
  return {drops,puddles,update};
}
