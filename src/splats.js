import * as THREE from 'three';

// With a fixed orthographic view the projected covariance in camera units
// survives a resize. Only the final projection to pixels changes.
export function createSplats(camera) {
  const samples = [];
  const axes = new THREE.Matrix4();
  const rotation = new THREE.Euler();
  const center = new THREE.Vector3();

  function add(x, y, z, sx, sy, sz, yaw, tilt, color, opacity) {
    center.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
    axes.makeRotationFromEuler(rotation.set(0, yaw, tilt, 'YXZ'));
    axes.premultiply(camera.matrixWorldInverse);
    const m = axes.elements;
    let xx = 0, xy = 0, yy = 0;
    for (const [k, radius] of [[0, sx], [4, sy], [8, sz]]) {
      const u = m[k] * radius, v = m[k + 1] * radius;
      xx += u * u;
      xy += u * v;
      yy += v * v;
    }
    // Cholesky factor maps the circular Gaussian to its oriented ellipse.
    const a = Math.sqrt(xx), b = xy / a, c = Math.sqrt(Math.max(0, yy - b * b));
    samples.push({ depth: center.z, position: [x, y, z], shape: [a, b, c], tint: [...color.toArray(), opacity] });
  }

  function build() {
    samples.sort((a, b) => a.depth - b.depth);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      -1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0,
    ], 3));
    for (const [name, key, size] of [['origin', 'position', 3], ['ellipse', 'shape', 3], ['tint', 'tint', 4]]) {
      const data = new Float32Array(samples.length * size);
      samples.forEach((sample, i) => data.set(sample[key], i * size));
      geometry.setAttribute(name, new THREE.InstancedBufferAttribute(data, size));
    }
    geometry.instanceCount = samples.length;
    samples.length = 0;
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      vertexShader: `
        attribute vec3 origin, ellipse;
        attribute vec4 tint;
        varying vec2 q;
        varying vec4 pigment;
        void main() {
          q = position.xy * 3.0;
          pigment = tint;
          vec4 p = modelViewMatrix * vec4(origin, 1.0);
          p.xy += vec2(ellipse.x * q.x, dot(ellipse.yz, q));
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        varying vec2 q;
        varying vec4 pigment;
        void main() {
          float coverage = pigment.a * exp(-0.5 * dot(q, q));
          if (coverage < 0.008) discard;
          gl_FragColor = vec4(pigment.rgb, coverage);
        }`,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'Patina and moss / 3D Gaussians';
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    return mesh;
  }
  return { add, build };
}
