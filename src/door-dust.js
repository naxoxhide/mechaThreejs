import * as THREE from 'three';
import { release } from './recovery.js';
import { createSplats } from './splats.js';

export function createDoorDust(scene,random,camera) {
  const count=280;
  const geometry=new THREE.BufferGeometry();
  const positions=new THREE.BufferAttribute(new Float32Array(count*3),3);
  const colors=new THREE.BufferAttribute(new Float32Array(count*4),4);
  geometry.setAttribute('position',positions.setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color',colors.setUsage(THREE.DynamicDrawUsage));
  const dust=new THREE.Points(geometry,new THREE.PointsMaterial({
    size:1.6,vertexColors:true,transparent:true,depthWrite:false
  }));
  dust.name='Door track dust';
  dust.position.set(3.5,2.98,-3.44);
  dust.frustumCulled=false;
  scene.add(dust);

  const splats=createSplats(camera);
  const plumes=Array.from({length:12},(_,i)=>{
    const start=i===0 ? release.catch : release.unlock+(i-1)*.204;
    const side=i%2===0 ? -1 : 1;
    const lobes=[-1,0,1].map(j=>splats.add(0,0,0,.08,.1,.07,.3*j,
      side*.21+j*.32,j===0 ? 0xd5b887 : 0x9a7950,0));
    return {lobes,start,x:i===0 ? -1 : side*(.22+i*.065),side};
  });
  const cloud=splats.build('Door dust / 3D Gaussians',{dynamic:true});
  scene.add(cloud);

  // Seed once, then evaluate each fall from narrative time, including replay.
  const grains=Array.from({length:count},(_,i)=>{
    const first=i<24;
    const start=first ? release.catch+random()*.15 : release.unlock+random()**1.4*2.52;
    return {
      start, x:first ? -1.17+random()*.44 : random()*2.12-1.06,
      drift:random()-.5, depth:.16+random()*.53,
      life:.55+random()*.86, drop:.6+random()*2.1, light:i%4===0 ? .09 : .52+random()*.85
    };
  });
  let lastTime,lastReduced;
  return function update(t,reduced) {
    if(t===lastTime && reduced===lastReduced) return;
    lastTime=t;
    lastReduced=reduced;
    cloud.visible=dust.visible=t>=release.catch && t<release.open+.45;
    if(!dust.visible) return;
    const settle=1-THREE.MathUtils.smoothstep(t,release.open,release.open+.45);
    for(const {lobes,start,x,side} of plumes) {
      const u=THREE.MathUtils.clamp((t-start)/1.25,0,1);
      const opacity=Math.sin(Math.PI*u)*settle*(reduced ? .053 : .2);
      lobes.forEach((s,i)=>{
        const offset=i-1;
        s.x=dust.position.x+x+u*(side*.23+offset*.32);
        s.y=dust.position.y-.07-u*(.96+offset*.28);
        s.z=dust.position.z+.03+u*(.47-offset*.22);
        s.sx=.069+u*.18;
        s.sy=.052+u*.29;
        s.sz=.052+u*.12;
        s.opacity=offset===0 ? opacity : opacity*.52;
      });
    }
    splats.refresh();
    let live=0;
    for(let i=0;i<count;i+=reduced ? 3 : 1) {
      const g=grains[i];
      const u=(t-g.start)/g.life;
      if(u<0 || u>=1) continue;
      const alpha=Math.sin(Math.PI*u)**.55*settle;
      positions.setXYZ(live,g.x+g.drift*u,-g.drop*u*(.45+.55*u),g.depth*u);
      colors.setXYZW(live,g.light,g.light*.77,g.light*.47,alpha*.76);
      live++;
    }
    geometry.setDrawRange(0,live);
    positions.needsUpdate=colors.needsUpdate=true;
  };
}
