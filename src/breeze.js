import * as THREE from 'three';

// Blades, hanging vines and their shadows share one travelling gust.
export function createBreeze(...batches) {
  const uniforms={uT:{value:0},uAmp:{value:.19},uWake:{value:new THREE.Vector4(0,0,0,0)}};
  const hook=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
uniform float uT, uAmp;
uniform vec4 uWake;
#ifndef USE_INSTANCING
  attribute vec4 tether;
#endif`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
  vec2 bOrigin=instanceMatrix[3].xz;
  float bHeight=clamp(transformed.y*.5+.5,0.,1.);
  bHeight*=bHeight;
  float bLength=length(instanceMatrix[1].xyz);
#else
  vec2 bOrigin=tether.xy;
  float bHeight=tether.z,bLength=tether.w;
#endif
  float bPhase=dot(bOrigin,vec2(.83,.55));
  float bEnvelope=.22+.78*smoothstep(.1,.9,.5+.5*sin(uT*.64+bPhase*.29));
  float bGust=.5+.5*sin(bPhase*.9-uT*1.55);
  float bSway=bEnvelope*(bGust+.3*sin(uT*1.1+bPhase*1.6));
  // Project the breeze onto each blade's own axes, cancelling their
  // different widths so narrow stems bend as far as broad leaves.
  vec3 drift=vec3(.81,0.,-.58)*bLength*uAmp*bHeight*bSway;
  vec2 offset=bOrigin-uWake.xy;
  drift.x+=uWake.z*bHeight*(1.-smoothstep(.7,2.9,length(offset)));
#ifdef USE_INSTANCING
  vec3 bx=instanceMatrix[0].xyz, bz=instanceMatrix[2].xyz;
  transformed.x+=dot(bx,drift)/dot(bx,bx);
  transformed.z+=dot(bz,drift)/dot(bz,bz);
#else
  // Only long strands within reach of the hull swing apart at the window.
  float swing=uWake.w*(1.-smoothstep(.24,.85,length(offset)))*smoothstep(.24,.5,bLength);
  float bend=swing*sqrt(bHeight);
  drift.z+=sign(offset.y)*bend;
  drift.y+=.16*swing*bend;
  transformed+=drift;
#endif`);
  };
  for(const vegetation of batches){
    vegetation.material.onBeforeCompile=hook;
    if(vegetation.castShadow){
      vegetation.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
      vegetation.customDepthMaterial.onBeforeCompile=hook;
    }
  }
  return (t,reduced,wake)=>{
    uniforms.uT.value=t;
    uniforms.uAmp.value=reduced ? 0 : .19;
    if(wake && !reduced) uniforms.uWake.value.set(wake.x,wake.z,wake.blast,wake.swing);
    else uniforms.uWake.value.set(0,0,0,0);
  };
}
