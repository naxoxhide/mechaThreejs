import * as THREE from 'three';

// Both surfaces are flat XZ planes under the same orthographic camera.
const vertexShader=`
varying vec2 plane;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  plane=p.xz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`;

const surface=`
varying vec2 plane;
uniform sampler2D mirrorMap;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec2 axes(vec2 p){
  return vec2(dot(p,vec2(.633,-.774)),dot(p,vec2(.774,.633)));
}
float ripple(float r,float age,float spread){
  float u=clamp(age/1.28,0.,1.);
  float d=r-(.025+spread*u*(1.55-.55*u));
  return smoothstep(0.,.07,age)*(1.-u)*exp(-abs(d)*31.)*cos(d*119.);
}`;

const floodShader=surface+`
uniform float clock,span,tilt;
uniform sampler2D mirrorDepth,below,depth;
uniform vec4 shoal[FISH];
uniform vec3 drops[LEAKS];
void main(){
  vec2 size=vec2(textureSize(below,0));
  vec2 uv=gl_FragCoord.xy/size;
  float t=clock;
  vec2 p=axes(plane);
  float swell=sin(3.8*p.y+1.6*sin(p.x*1.7+t*.48)+t*.75);
  vec2 v=vec2(p.x,p.y+.032*swell+.042*sin(p.x*2.-t*.35));
  float n=noise(v*vec2(2.4,11.)+vec2(t*.32,-t*.65))-.5;
  float m=noise(v*vec2(4.8,22.)-vec2(.19,.88)*t)-.5;
  float fine=1.-smoothstep(.045,.115,fwidth(p.y));
  float slope=.62*n+.42*m*fine+.08*swell+.13*sin(13.*v.y+v.x*1.6+t*.88);
  float rings=0.;
  for(int i=0;i<LEAKS;i++){
    float age=drops[i].z;
    if(age<0.)continue;
    float r=distance(plane,drops[i].xy);
    rings+=ripple(r,age,.46)+.49*ripple(r,age-.19,.46);
  }
  float wake=0.;
  for(int i=0;i<FISH;i++){
    vec2 q=plane-shoal[i].xy;
    if(dot(q,q)>.6)continue;
    float a=-dot(q,shoal[i].zw);
    float b=abs(dot(q,shoal[i].wz*vec2(-1.,1.)));
    float l=b-.06-.31*a;
    wake+=exp(-abs(l)*32.)*smoothstep(.02,.18,a)*(1.-smoothstep(.18,.65,a));
  }
  slope+=.42*rings+.14*wake;
  vec2 bend=vec2(.22*n+.05*swell,slope);

  // Orthographic depth is linear. Reject refraction onto a foreground rail.
  float d=max(0.,texture2D(depth,uv).r-gl_FragCoord.z)*span*tilt;
  float footprint=max(fwidth(p.x),.002);
  vec2 scale=1./(footprint*size);
  vec2 through=uv+.085*bend*scale*smoothstep(.12,2.4,d);
  float db=(texture2D(depth,through).r-gl_FragCoord.z)*span*tilt;
  if(db<.14||d<.15)through=uv;
  vec3 sub=texture2D(below,through).rgb;
  vec2 ref=vec2(uv.x,1.-uv.y);
  float dist=texture2D(mirrorDepth,ref).r*MIRROR_HEIGHT/tilt;
  vec2 reflUV=ref+scale*bend*min(dist,10.)*.121;
  vec3 mirrored=texture2D(mirrorMap,reflUV).rgb;
  vec2 border=min(reflUV,1.-reflUV);
  float mask=smoothstep(.02,.1,min(border.x,border.y));

  // The two bands of window light reveal the submerged deck, not the shaft.
  float body=1.-smoothstep(4.,10.,p.y);
  float sun=exp(-pow(abs(plane.y-3.9-.12*plane.x)*.56,2.))+.62*exp(-pow(abs(plane.y+3.6-.15*plane.x)*.57,2.));
  sun*=.55+.45*noise(plane*.8);
  float rim=1.-smoothstep(.015,.065+footprint,abs(max(abs(plane.x),abs(plane.y))-1.99+.016*swell));
  float nearFish=exp(-pow(length((plane-vec2(0,3.85))*vec2(.82,1.1)),2.));
  float pool=smoothstep(.12,.77,sun)*(.42+.58*body);
  float jade=.055+.895*pool;
  float facet=smoothstep(.2,.46,slope);
  float transmission=exp(-d*mix(.39,.23,jade));
  vec3 tint=mix(vec3(.002,.017,.024),vec3(.004,.049,.047),jade)*(.6+.4*body);
  vec3 water=sub*mix(vec3(.67,.85,.9),vec3(.72,.99,.91),jade)*transmission+tint*(1.-transmission);
  vec2 bed=plane-vec2(.29,1.16)*d+.28*bend;
  bed+=vec2(.19*sin(3.5*bed.y+.45*t),.155*cos(3.8*bed.x-.32*t));
  float caustic=sin(6.*bed.x+.9*sin(4.2*bed.y+.68*t)+t*.53)+sin(5.*bed.y+1.2*cos(3.7*bed.x-.44*t)-t*.79);
  float lace=(1.-smoothstep(.035,.174+min(.42,.5*fwidth(caustic)),abs(caustic)))*(1.-smoothstep(.74,1.75,fwidth(caustic)));
  float lit=smoothstep(.25,.95,d)*(1.-smoothstep(2.5,4.4,d))*sun;
  water+=.58*pool*lit*(vec3(.009,.032,.023)+lace*vec3(.021,.053,.033)+sub*lace*1.1);
  float sparkle=smoothstep(.245,.41,slope)*(.24+.76*noise(v*vec2(3.,7.)+.53*t));
  vec3 reflection=mirrored*vec3(1.,.94,.8)*mask;
  water+=reflection*(.23+.34*facet)*(.84-.32*pool)*(1.-.66*nearFish);
  float shaft=pow(.5+.5*sin(3.3*plane.y-.36*plane.x+.12*swell+slope),1.5);
  water+=vec3(.42,.255,.079)*sun*(.03+.94*sparkle)*(.22+1.22*shaft)*.89;
  water+=vec3(.0,.019,.022)*jade*nearFish*(.65+.35*swell);
  water+=pool*vec3(.001,.017,.016)*(.55+.45*noise(plane*2.+.16*t));
  water+=vec3(.068,.137,.122)*(rim*(.38+.37*swell)+1.6*max(0.,rings)+sparkle*(.28+.45*jade)*body);
  water+=vec3(.045,.113,.094)*wake*.88;
  gl_FragColor=vec4(water,1.);
}`;

const puddleShader=surface+`
uniform vec3 impact;
uniform vec2 center;
uniform float seed;
void main(){
  vec2 p=plane-center;
  vec2 q=axes(p);
  vec2 ij=p+seed;
  float grit=noise(ij*69.);
  float shape=.65*(noise(ij*4.3)-.5)+.27*(noise(ij*15.)-.5)+.135*(grit-.5);
  float edge=length((p+vec2(.02,-.025))*vec2(1.67,2.48))+shape;
  edge=min(edge,length((p-vec2(.52,-.14))*vec2(4.7,7.))+shape*1.55);
  edge=min(edge,length((p+vec2(.34,-.31))*vec2(5.,8.))+shape*1.3);
  float wet=1.-smoothstep(.95,1.15,edge);
  if(wet<.001)discard;
  float inner=1.-smoothstep(.81,.855,edge);
  vec2 delta=plane-impact.xy;
  float r=length(delta);
  float ring=ripple(r,impact.z,.31)+.49*ripple(r,impact.z-.19,.31);
  vec2 tilt=axes(delta/(r+.005));
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(mirrorMap,0));
  float grain=noise(q*vec2(11.,65.)+seed);
  vec2 duv=.034*tilt*ring+vec2(.001,.002)*(grain-.5);
  vec3 reflection=texture2D(mirrorMap,vec2(uv.x,1.-uv.y)+duv).rgb;
  float strip=q.y+.43*q.x+ring*.072+.018*(grain-.5);
  float shaft=(1.-smoothstep(.025,.14,abs(strip+.09)))+.5*(1.-smoothstep(.02,.09,abs(strip-.19)));
  float warm=shaft*(.21+.79*smoothstep(.32,.84,grain));
  float silver=smoothstep(.73,.81,edge)*(1.-smoothstep(.81,.87,edge))*smoothstep(.43,.7,noise(ij*6.));
  vec3 ink=vec3(.003,.009,.009);
  vec3 tint=vec3(.003,.017,.017)+vec3(.003,.031,.023)*noise(ij*4.);
  vec3 sky=min(reflection,vec3(.39,.34,.21))*.67;
  vec3 water=tint+sky+vec3(.177,.101,.022)*warm;
  water+=vec3(.17,.29,.208)*max(0.,ring)*(.78+.22*tilt.y);
  water*=1.+.47*min(0.,ring);
  vec3 c=mix(ink,water,inner)+silver*mix(vec3(.038,.091,.069),vec3(.16,.125,.062),shaft);
  gl_FragColor=vec4(c,wet*mix(.42,.77,inner));
}`;

const mirrorHeight=16;

export function createWater(scene,level,wakes,{drops,puddles}){
  const target=()=>new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(1,1)
  });
  const below=target(),mirror=target();
  const reflected=new THREE.OrthographicCamera(),dir=new THREE.Vector3();
  const mirrorMap={value:mirror.texture};
  const uniforms={
    mirrorMap,mirrorDepth:{value:mirror.depthTexture},
    below:{value:below.texture},depth:{value:below.depthTexture},
    clock:{value:0},span:{value:0},tilt:{value:0},shoal:{value:wakes},drops:{value:drops}
  };
  // Stop at the back walls so the surface cannot appear outside the windows.
  const plane=new THREE.PlaneGeometry(52,52).translate(18.5,-18.45,0);
  const flood=new THREE.Mesh(plane,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,vertexShader,fragmentShader:floodShader,
    defines:{FISH:wakes.length,LEAKS:drops.length,MIRROR_HEIGHT:mirrorHeight.toFixed(1)}
  }));
  flood.name='Agua / S1';
  flood.rotation.x=-Math.PI/2;
  flood.position.y=level;
  flood.renderOrder=-3;
  scene.add(flood);
  flood.material.addEventListener('dispose',()=>{
    below.dispose();
    mirror.dispose();
  });

  let initialized=false,reflectedLevel;
  function reflect(renderer,scene,camera){
    const y=this.position.y;
    // The two puddles share a reflection. Always resample the opaque frame
    // on S1, including redraws without an intervening animation update.
    if(this!==flood && reflectedLevel===y)return;
    reflectedLevel=y;
    if(!initialized){
      // Reflect only opaque objects and their lights, never the water itself.
      scene.traverse(o=>{
        if(o.isLight || (o.isMesh && !o.material.transparent))o.layers.enable(1);
      });
      initialized=true;
    }
    const frame=renderer.getRenderTarget();
    const {width,height}=frame;
    const shadows=renderer.shadowMap.autoUpdate;
    try{
      camera.getWorldDirection(dir);
      if(this===flood){
        // First transparent draw: reuse the opaque pass, including the fish.
        below.setSize(width,height);
        renderer.initRenderTarget(below);
        renderer.copyTextureToTexture(frame.texture,below.texture);
        renderer.copyTextureToTexture(frame.depthTexture,below.depthTexture);
        uniforms.span.value=camera.far-camera.near;
        uniforms.tilt.value=-dir.y;
      }
      mirror.setSize(width,height);
      reflected.copy(camera);
      reflected.layers.set(1);
      reflected.position.y=2*y-camera.position.y;
      dir.y=-dir.y;
      reflected.lookAt(dir.add(reflected.position));
      reflected.updateMatrixWorld();
      // Orthographic clip depth = height above this plane. Clip the underside
      // and preserve a linear distance for bending distant reflections only.
      const p=reflected.projectionMatrix.elements,m=reflected.matrixWorld.elements;
      for(let i=0;i<16;i+=4)p[i+2]=2*m[i+1]/mirrorHeight;
      p[14]-=1+2*y/mirrorHeight;
      reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert();
      renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(mirror);
      renderer.render(scene,reflected);
    } finally {
      renderer.setRenderTarget(frame);
      renderer.shadowMap.autoUpdate=shadows;
    }
  }
  flood.onBeforeRender=reflect;
  puddles.forEach(({center,impact,y},i)=>{
    const mat=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,vertexShader,fragmentShader:puddleShader,
      uniforms:{mirrorMap,center:{value:center},impact:{value:impact},seed:{value:i*2.29}}
    });
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.84,1.46),mat);
    mesh.name=`Charco / ${i+1}`;
    mesh.position.set(center.x,y,center.y);
    mesh.rotation.x=-Math.PI/2;
    mesh.renderOrder=-1;
    mesh.onBeforeRender=reflect;
    scene.add(mesh);
  });
  return (t,reduced)=>{
    uniforms.clock.value=reduced ? 0 : t;
    reflectedLevel=undefined;
  };
}
