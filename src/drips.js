import * as THREE from 'three';

// The first two leaks fall from the underside of the walkways. The other
// two land on the concrete, where the smaller pools limit the ripple size.
export function createDrips(scene,level,splats,random) {
  const bead=new THREE.SphereGeometry(1,7,5);
  const crest=new THREE.RingGeometry(.905,1,36);
  const wideCrest=new THREE.RingGeometry(.845,1,32);
  const water=()=>new THREE.MeshBasicMaterial({
    color:0xc9e7de,transparent:true,depthWrite:false
  });
  function leak(x,z,flooded,first,period) {
    const surface=new THREE.Group();
    surface.position.set(x,flooded ? level : .017,z);
    scene.add(surface);
    if(!flooded){
      for(let i=0;i<16;i++) splats.add(x+(random()-.5)*.65,.011,z+(random()-.5)*.55,
        .186,.004,.12,i,0,i%4 ? 0x162421 : 0x819692,.65);
    }
    const drop=new THREE.Mesh(bead,water());
    const ring=new THREE.Mesh(flooded ? wideCrest : crest,water());
    const echo=new THREE.Mesh(crest,water());
    drop.name='Gota';
    ring.name='Onda';
    echo.name='Onda secundaria';
    ring.rotation.x=echo.rotation.x=-Math.PI/2;
    surface.add(drop,ring,echo);
    const height=flooded ? -level-.4 : 3.65;
    const fall=Math.sqrt(2*height/9.81);
    const size=flooded ? .032 : .019;
    const spread=flooded ? .46 : .31;
    function ripple(mesh,age,duration,opacity) {
      mesh.visible=age>=0 && age<duration;
      if(!mesh.visible) return;
      const u=age/duration;
      mesh.scale.setScalar(.025+spread*u*(1.55-.55*u));
      mesh.material.opacity=opacity*(1-u)**1.6;
    }
    return (t,reduced)=>{
      // Jitter the arrival, not the fall speed. The same clock drives the
      // impact and both crests, even when paused or restarting mid-fall.
      const cycle=Math.round((t-first)/period);
      const age=t-first-cycle*period-.83*Math.sin(cycle*2.37);
      surface.visible=!reduced && age>=-fall && age<1.28;
      if(!surface.visible) return;
      drop.visible=age<.13;
      if(age<0){
        const u=1+age/fall;
        const length=size*(1.1+2.2*u);
        drop.position.y=height*(1-u*u)+length;
        drop.scale.set(size,length,size);
        drop.material.opacity=.88*Math.min(1,5*u);
      } else if(drop.visible){
        const u=age/.13;
        drop.position.y=.06*Math.sin(u*Math.PI);
        drop.scale.setScalar(size*(1.5-u));
        drop.material.opacity=.84*(1-u);
      }
      ripple(ring,age,1.28,.66);
      ripple(echo,age-.19,.83,.34);
    };
  }
  const leaks=[
    leak(-.49,3.85,true,1.39,7.55),
    leak(.58,-3.68,true,3.96,8.93),
    leak(-1.18,1.26,false,2.62,6.42),
    leak(1.17,-5.49,false,5.64,8.83)
  ];
  return (t,reduced)=>{
    for(const update of leaks) update(t,reduced);
  };
}
