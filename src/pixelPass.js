import * as THREE from "three";

// Low-resolution internal render upscaled with NearestFilter, plus a very
// gentle fixed dither/grade before the enlarge. Internal scale starts at 1/3.
const INTERNAL_SCALE = 1 / 3;

const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const quadFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tDiffuse;
  uniform float uFade;
  vec3 glow(vec2 uv) {
    vec3 c = texture2D(tDiffuse,uv).rgb;
    float phosphor = max(c.b - c.r, c.g - max(c.r,c.b));
    return min(c,vec3(2.)) * smoothstep(.22,.8,phosphor);
  }

  // Bayer 8x8 ordered dither matrix lookup.
  float bayer(vec2 p) {
    int x = int(mod(p.x, 8.0));
    int y = int(mod(p.y, 8.0));
    int i = y * 8 + x;
    // 8x8 Bayer matrix, values 0..63
    float m[64];
    m[0]=0.;m[1]=32.;m[2]=8.;m[3]=40.;m[4]=2.;m[5]=34.;m[6]=10.;m[7]=42.;
    m[8]=48.;m[9]=16.;m[10]=56.;m[11]=24.;m[12]=50.;m[13]=18.;m[14]=58.;m[15]=26.;
    m[16]=12.;m[17]=44.;m[18]=4.;m[19]=36.;m[20]=14.;m[21]=46.;m[22]=6.;m[23]=38.;
    m[24]=60.;m[25]=28.;m[26]=52.;m[27]=20.;m[28]=62.;m[29]=30.;m[30]=54.;m[31]=22.;
    m[32]=15.;m[33]=47.;m[34]=7.;m[35]=39.;m[36]=13.;m[37]=45.;m[38]=5.;m[39]=37.;
    m[40]=63.;m[41]=31.;m[42]=55.;m[43]=23.;m[44]=61.;m[45]=29.;m[46]=53.;m[47]=21.;
    m[48]=3.;m[49]=35.;m[50]=11.;m[51]=43.;m[52]=1.;m[53]=33.;m[54]=9.;m[55]=41.;
    m[56]=51.;m[57]=19.;m[58]=59.;m[59]=27.;m[60]=49.;m[61]=17.;m[62]=57.;m[63]=25.;
    return m[i] / 64.0 - 0.5;
  }

  void main() {
    vec2 size = vec2(textureSize(tDiffuse, 0));
    vec2 cell = floor(vUv * size);
    vec2 uv = (cell + .5) / size;
    vec3 color = texture2D(tDiffuse, uv).rgb;
    for (int i=0; i<8; ++i) {
      float angle = float(i) * .785398;
      vec2 stepUV = vec2(cos(angle),sin(angle)) / size;
      color += glow(uv + stepUV * 1.6) * .032 + glow(uv + stepUV * 3.2) * .013;
    }
    color = pow(max(color * vec3(.97,1.08,1.17),vec3(0.)),vec3(.47));
    color += vec3(.033,.069,.061);
    vec2 vc = (vUv - vec2(0.5, 0.55)) * vec2(1.2, 1.0);
    color *= 1. - .31 * smoothstep(.29, .89, length(vc));
    color += bayer(cell) * (6. / 255.);
    // story fade to black (driven by sequence.getFade())
    color *= 1.0 - uFade;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createPixelPass(renderer, scene, camera) {
  let rt = null;
  let width = 2;
  let height = 2;

  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postMaterial = new THREE.ShaderMaterial({
    vertexShader: quadVertex,
    fragmentShader: quadFragment,
    uniforms: {
      tDiffuse: { value: null },
      uFade: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.PlaneGeometry(2, 2);
  postScene.add(new THREE.Mesh(quad, postMaterial));

  function makeTarget(w, h) {
    if (rt) rt.dispose();
    rt = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      type: THREE.HalfFloatType,
      depthBuffer: true,
    });
    postMaterial.uniforms.tDiffuse.value = rt.texture;
  }

  function setSize(w, h) {
    width = Math.max(2, w);
    height = Math.max(2, h);
    const scale = Math.min(1, Math.max(INTERNAL_SCALE, 412 / height, 253 / width));
    const iw = Math.max(2, Math.round(width * scale));
    const ih = Math.max(2, Math.round(height * scale));
    makeTarget(iw, ih);
    renderer.setSize(width, height, false);
  }

  function render(fade) {
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    postMaterial.uniforms.uFade.value = fade;
    renderer.render(postScene, postCamera);
  }

  function dispose() {
    if (rt) rt.dispose();
    quad.dispose();
    postMaterial.dispose();
  }

  return { setSize, render, dispose, INTERNAL_SCALE };
}
