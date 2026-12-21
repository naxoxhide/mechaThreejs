import * as THREE from 'three';

// The outer edge is soot, not a live glow. The melted rim catches the light
// on steel; on the overalls it becomes a narrow band of scorched fabric.
export function impactMaterial({surface},metal) {
  const material=surface(64,64,c=>{
    const noise=i=>.5+.5*Math.sin(i*73.4+Math.cos(i*4.7)*18);
    function patch(radius,jaggedness,paint) {
      c.fillStyle=paint;
      c.beginPath();
      for(let i=0;i<38;i++){
        const a=i*Math.PI/19;
        const r=radius*(1-jaggedness*noise(i));
        c.lineTo(32+r*Math.cos(a),32+r*Math.sin(a));
      }
      c.closePath();
      c.fill();
    }
    patch(32,.45,'#342520b0');
    patch(24,.33,'#211a17');
    for(let i=0;i<11;i++){
      c.save();
      c.translate(32,32);
      c.rotate(i*2.4);
      c.fillStyle='#151413';
      c.fillRect(6,-1,12+noise(i)*13,1+i%3);
      c.restore();
    }
    patch(17,.34,metal ? '#c48050' : '#85462a');
    patch(11,.25,'#0c1010');
    c.fillStyle=metal ? '#e5ad65' : '#b67942';
    for(let i=0;i<6;i++){
      const a=3.2+i*.31;
      c.fillRect(31+13*Math.cos(a),31+13*Math.sin(a),3,2);
    }
  });
  material.transparent=false;
  return material;
}

export function addImpact(parent,material,position,normal,diameter,angle,curve=0) {
  const plane=new THREE.PlaneGeometry(diameter,diameter,6,6);
  const p=plane.attributes.position;
  for(let i=0;i<p.count;i++){
    p.setZ(i,-curve*(p.getX(i)**2+p.getY(i)**2));
  }
  plane.computeVertexNormals();
  const mark=new THREE.Mesh(plane,material);
  mark.position.set(...position);
  mark.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(...normal).normalize());
  mark.rotateZ(angle);
  mark.receiveShadow=true;
  parent.add(mark);
  return mark;
}
