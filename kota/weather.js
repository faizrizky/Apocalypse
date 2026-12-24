// Sel hujan lokal yang melintas di atas kota: tirai hujan terlihat dari jauh, dan bila kamera masuk ke dalam sel turun garis-garis hujan.
// Gagasan dari JakSim (MIT); dibuat sendiri. Pagi tetap cerah: sel kecil dan jauh dari titik mulai.
import * as THREE from 'three';
import { SKY } from '../inti/atmosphere.js';

const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

export function makeWeather(scene, half, home = { x: 0, z: 0 }) { // sel hujan berkeliling di sekitar home (titik mulai), dalam setengah lebar half
  const group = new THREE.Group(); group.name = 'weather'; scene.add(group);
  const curtainMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: { uTime: { value: 0 }, uDay: SKY.day },
    vertexShader: 'varying vec2 vUv; varying float vN; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vN = abs(dot(normalize(normalMatrix * normal).xz, normalize(-p.xyz).xz)); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vUv; varying float vN; uniform float uTime, uDay; // tirai kelabu halus: makin tebal di tengah kolom, pudar di tepi, seratnya lebar dan miring tertiup angin
      float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
      float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(i), h(i + 1.), f); }
      void main(){
        float x = vUv.x + (1. - vUv.y) * .03, serat = .5 * n1(mod(x * 26., 26.) + uTime * .15) + .32 * n1(x * 71. - uTime * .2) + .18 * n1(x * 190. + floor(vUv.y * 1.) + uTime * .3);
        float a = (.3 + .75 * smoothstep(.25, .85, serat)) * vN * vN * smoothstep(0., .05, vUv.y) * (1. - smoothstep(.72, 1., vUv.y));
        gl_FragColor = vec4(mix(vec3(.035, .04, .055), vec3(.5, .55, .6), smoothstep(.1, .7, uDay)), a * .5);
      }`
  });
  const cells = [];
  for (let i = 0; i < 3; i++) {
    const R = 150 + hash(i + 2) * 150, g = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.8, 320, 40, 1, true), curtainMat); g.frustumCulled = false; g.renderOrder = 5; group.add(g);
    cells.push({ g, R, x: home.x + (hash(i) - 0.5) * half.x * 1.6, z: home.z + (hash(i + 5) - 0.5) * half.z * 1.6, vx: 2 + hash(i + 9) * 2, vz: (hash(i + 11) - 0.5) * 2 });
  }
  const N = 3000, P = new Float32Array(N * 6), rain = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xaab6c4, transparent: true, opacity: 0.45, depthWrite: false, fog: false }));
  rain.geometry.setAttribute('position', new THREE.BufferAttribute(P, 3)); rain.frustumCulled = false; rain.visible = false; group.add(rain);
  const seeds = new Float32Array(N * 3); for (let i = 0; i < N; i++) { seeds[i * 3] = hash(i) * 2 - 1; seeds[i * 3 + 1] = hash(i + 3); seeds[i * 3 + 2] = hash(i + 7) * 2 - 1; }
  let t = 0, intensity = 0;
  const update = (dt, camera, ground) => {
    t += dt; curtainMat.uniforms.uTime.value = t * 0.35;
    const cp = camera.position; let inside = 0;
    for (const c of cells) {
      c.x += c.vx * dt; c.z += c.vz * dt; if (c.x > home.x + half.x) c.x = home.x - half.x; if (c.x < home.x - half.x) c.x = home.x + half.x; if (c.z > home.z + half.z) c.z = home.z - half.z; if (c.z < home.z - half.z) c.z = home.z + half.z;
      c.g.position.set(c.x, ground(c.x, c.z) + 150, c.z); const d = Math.hypot(cp.x - c.x, cp.z - c.z); inside = Math.max(inside, THREE.MathUtils.smoothstep(c.R - d, 0, c.R * 0.35));
    }
    intensity += (inside - intensity) * Math.min(1, dt * 2); rain.visible = intensity > 0.02; rain.material.opacity = 0.45 * intensity * (.35 + .65 * SKY.day.value);
    if (rain.visible) { // garis hujan yang jatuh miring di kotak 160 m sekitar kamera
      const R = 80, H = 90, fall = (t * 60) % H;
      for (let i = 0; i < N; i++) { const x = cp.x + seeds[i * 3] * R, z = cp.z + seeds[i * 3 + 2] * R, y = cp.y + H / 2 - ((seeds[i * 3 + 1] * H + fall) % H) + 10; P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x + 0.5; P[i * 6 + 4] = y + 3.2; P[i * 6 + 5] = z + 0.3; }
      rain.geometry.attributes.position.needsUpdate = true;
    }
  };
  return { update, setVisible: v => { group.visible = v; }, cells, get intensity() { return intensity; } };
}
