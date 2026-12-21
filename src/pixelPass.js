import * as THREE from 'three';

// Hangar 03: one sample grid for geometry, glow and ordered dither. Only the
// vignette varies continuously across the final display.
const fragmentShader=`
uniform sampler2D frame;
uniform float brightness,loss;
varying vec2 uv0;

float bayer8(ivec2 cell){
  int rank=0;
  for(int bit=0;bit<3;bit++){
    int x=(cell.x>>bit)&1;
    int y=(cell.y>>bit)&1;
    rank=rank*4+2*(x^y)+y;
  }
  return float(rank)/64.-.5;
}

vec3 glow(vec2 uv){
  vec3 c=texture2D(frame,uv).rgb;
  float phosphor=max(c.b-c.r,c.g-max(c.r,c.b));
  return min(c,vec3(2.))*smoothstep(.22,.8,phosphor);
}

// Discrete video fields: seeking or pausing reproduces the same interference.
float snow(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}

vec3 loseSync(vec2 size,vec2 cell,vec3 picture){
  float field=floor(loss*36.);
  vec2 center=uv0-.5;
  float grain=snow(vec3(cell,field));
  float row=snow(vec3(cell.y,field,1.));
  float band=1.-smoothstep(.015,.094,abs(uv0.y-fract(1.12-loss*2.06)));
  float tear=(snow(vec3(floor(cell.y/6.),field,2.))-.5)*(.012+.19*band);
  float collapse=smoothstep(.46,.7,loss);
  float height=max(1.5/size.y,1.-collapse);
  vec2 uv=vec2(uv0.x+tear,.5+center.y/height);
  vec3 ghost=texture2D(frame,uv).rgb;
  float luminance=sqrt(max(0.,dot(ghost,vec3(.26,.62,.12))));
  float scan=1.-.26*mod(cell.y,2.);
  float noise=grain*grain*(.21+.21*row+.34*band)+.32*step(.975,row)*grain;
  float edge=1.-smoothstep(.33,.76,length(center));
  vec3 raster=vec3(.76,1.,.91)*(.59*luminance+noise)*scan*edge;
  float mask=1.-smoothstep(.49,.51,abs(uv.y-.5));
  vec3 image=mix(picture,raster,smoothstep(0.,.23,loss))*mask;

  // Vertical deflection fails first. The last phosphor line contracts to a dot.
  float span=.48*(1.-smoothstep(.71,.89,loss));
  vec2 d=vec2(max(0.,abs(center.x)-span),center.y)*size;
  float line=exp(-dot(d,d)*.58)+.27*exp(-length(d)*.16);
  image*=1.-smoothstep(.66,.71,loss);
  image+=vec3(.68,1.,.88)*line*smoothstep(.63,.71,loss);
  return image*(1.-smoothstep(.85,.97,loss));
}

void main(){
  vec2 size=vec2(textureSize(frame,0));
  vec2 cell=floor(uv0*size);
  vec2 uv=(cell+.5)/size;
  vec3 c=texture2D(frame,uv).rgb;
  for(int i=0;i<8;i++){
    float angle=float(i)*.785398;
    vec2 stepUV=vec2(cos(angle),sin(angle))/size;
    c+=.032*glow(uv+1.6*stepUV)+.013*glow(uv+3.2*stepUV);
  }

  // This curve already produces display colour. No second sRGB transfer.
  c=pow(max(c*vec3(.97,1.08,1.17),vec3(0.)),vec3(.47));
  c+=vec3(.033,.069,.061);
  vec2 edge=(uv0-vec2(.5,.55))*vec2(1.2,1.);
  c*=1.-.31*smoothstep(.29,.89,length(edge));
  c+=bayer8(ivec2(cell))*(6./255.);
  c*=brightness;
  if(loss>0. && loss<1.) c=loseSync(size,cell,c);
  gl_FragColor=vec4(c,1.);
}`;

export function createPixelPass(renderer,scene,camera,{depth=false}={}) {
  const frame=new THREE.WebGLRenderTarget(1,1,{
    depthTexture:depth ? new THREE.DepthTexture(1,1) : null,
    type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter
  });
  const post=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms:{frame:{value:frame.texture},brightness:{value:1},loss:{value:0}},
    vertexShader:'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader,depthTest:false,depthWrite:false
  }));
  post.frustumCulled=false;
  const screen=new THREE.Camera();
  function resize(w,h) {
    const scale=Math.min(1,Math.max(1/3,412/h,253/w));
    frame.setSize(Math.max(2,Math.round(w*scale)),Math.max(2,Math.round(h*scale)));
    renderer.setSize(w,h,false);
  }
  function draw(brightness=1,loss=0) {
    post.material.uniforms.brightness.value=brightness;
    post.material.uniforms.loss.value=loss;
    renderer.setRenderTarget(frame);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(post,screen);
  }
  function dispose() {
    frame.dispose();
    post.geometry.dispose();
    post.material.dispose();
  }
  return {resize,draw,dispose};
}
