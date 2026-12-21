import * as THREE from 'three';

// Bahía 07: one batch of world-space Gaussian ellipsoids. Orthographic pans,
// zoom and resize preserve both the projected covariance and the depth order.
export function createSplats(camera) {
  const samples=[];
  const geometry=new THREE.InstancedBufferGeometry();
  const axes=new THREE.Matrix4(), rotation=new THREE.Euler();
  const center=new THREE.Vector3();

  function add(x,y,z,sx,sy,sz,yaw,tilt,color,opacity) {
    const sample={x,y,z,sx,sy,sz,yaw,tilt,color:new THREE.Color(color),opacity};
    samples.push(sample);
    return sample;
  }

  function refresh() {
    camera.updateMatrixWorld();
    const view=camera.matrixWorldInverse;
    for(const s of samples) s.depth=center.set(s.x,s.y,s.z).applyMatrix4(view).z;
    samples.sort((a,b)=>a.depth-b.depth);
    const {origin,axisU,axisV,tint}=geometry.attributes;
    samples.forEach((s,i)=>{
      axes.makeRotationFromEuler(rotation.set(0,s.yaw,s.tilt,'YXZ'));
      axes.premultiply(view);
      const m=axes.elements;
      let xx=0,xy=0,yy=0,xz=0,yz=0;
      for(let k=0;k<=8;k+=4) {
        const r=k===0 ? s.sx : k===4 ? s.sy : s.sz;
        const x=m[k]*r, y=m[k+1]*r, z=m[k+2]*r;
        xx+=x*x; xy+=x*y; yy+=y*y; xz+=x*z; yz+=y*z;
      }
      // Cholesky projection, including the depth gradient so a thin splat
      // follows the floor or wall instead of being cut in half by it.
      const a=Math.sqrt(Math.max(xx,1e-12)), b=xy/a, c=Math.sqrt(Math.max(yy-b*b,1e-12));
      origin.setXYZ(i,s.x,s.y,s.z);
      axisU.setXYZ(i,a,b,xz/a);
      axisV.setXYZ(i,0,c,(yz-b*xz/a)/c);
      tint.setXYZW(i,s.color.r,s.color.g,s.color.b,s.opacity);
    });
    origin.needsUpdate=axisU.needsUpdate=axisV.needsUpdate=tint.needsUpdate=true;
  }

  function build(name,{dynamic=false}={}) {
    geometry.setIndex([0,1,2,0,2,3]);
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([
      -1,-1,0, 1,-1,0, 1,1,0, -1,1,0
    ],3));
    geometry.instanceCount=samples.length;
    for(const key of ['origin','axisU','axisV','tint']) {
      const size=key==='tint' ? 4 : 3;
      const attr=new THREE.InstancedBufferAttribute(new Float32Array(samples.length*size),size);
      if(dynamic) attr.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(key,attr);
    }
    refresh();
    if(!dynamic) samples.length=0;
    const material=new THREE.ShaderMaterial({
      transparent:true,depthTest:true,depthWrite:false,
      vertexShader:`
        attribute vec3 origin, axisU, axisV;
        attribute vec4 tint;
        varying vec2 q;
        varying vec4 pigment;
        void main(){
          q=position.xy*3.0;
          pigment=tint;
          vec4 p=modelViewMatrix*vec4(origin,1.0);
          p.xyz+=axisU*q.x+axisV*q.y;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 q;
        varying vec4 pigment;
        void main(){
          float alpha=pigment.a*exp(-0.5*dot(q,q));
          if(alpha<0.004) discard;
          gl_FragColor=vec4(pigment.rgb,alpha);
        }`
    });
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=name;
    mesh.frustumCulled=false;
    mesh.renderOrder=dynamic ? -1 : -2;
    return mesh;
  }
  return {add,build,refresh};
}
