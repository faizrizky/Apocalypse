// Sel hujan lokal yang melintas di atas kota: tirai hujan terlihat dari jauh, dan bila kamera masuk ke dalam sel turun garis-garis hujan. Cuaca bisa juga dipilih sendiri di Setting.
// Gagasan dari JakSim (MIT); dibuat sendiri. Pagi tetap cerah: sel kecil dan jauh dari titik mulai.
import * as THREE from 'three';
import { SKY, KOTA } from '../inti/atmosphere.js';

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
  // garis hujan di kotak 90 m sekitar kamera, jatuhnya dihitung GPU; garis di bawah atap (peta tinggi kota) dibuang
  const N = matchMedia('(pointer: coarse)').matches ? 4000 : 14000, P = new Float32Array(N * 6), rainGeo = new THREE.BufferGeometry(); for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) P.set([hash(i), hash(i + 3), hash(i + 7) + j * 2], (i * 2 + j) * 3); rainGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uT: { value: 0 }, uKuat: { value: 0 }, uDay: SKY.day, tKota: KOTA.tKota, uKota: KOTA.uKota }, vertexShader: `uniform float uT; uniform sampler2D tKota; uniform vec4 uKota; varying float vA;
      void main() { vec3 h = vec3(position.xy, fract(position.z)); float ujung = step(1.5, position.z); const vec3 K = vec3(90., 46., 90.); vec3 jatuh = vec3(1.2, -(11. + 5. * h.x), .7) * uT, p = mod(h * K + jatuh - cameraPosition, K) - K * .5 + cameraPosition; /* tetes diam di dunia: kamera yang bergerak lewat di antaranya */
        vA = 1.; if (uKota.w > 0.) vA = smoothstep(-.5, .5, p.y - texture2D(tKota, (p.xz - uKota.xy) * uKota.z).a); vec4 q = viewMatrix * vec4(p + vec3(1.2, -13., .7) * .045 * ujung, 1.); vA *= smoothstep(1.5, 5., -q.z) * (1. - smoothstep(26., 44., -q.z)); gl_Position = projectionMatrix * q; }`,
    fragmentShader: 'varying float vA; uniform float uKuat, uDay; void main() { gl_FragColor = vec4(mix(vec3(.05, .055, .065), vec3(.62, .67, .72), uDay), vA * uKuat * .24); }' }));
  rain.frustumCulled = false; rain.visible = false; group.add(rain);
  let t = 0, intensity = 0;
  // cuaca: 'auto' = sel hujan berkeliling, 'cerah' dan 'awan' = tidak hujan, 'hujan' = hujan di seluruh kota
  const update = (dt, camera, ground, cuaca = 'auto') => {
    t += dt; curtainMat.uniforms.uTime.value = t * 0.35;
    const cp = camera.position; let inside = 0;
    for (const c of cells) {
      c.x += c.vx * dt; c.z += c.vz * dt; if (c.x > home.x + half.x) c.x = home.x - half.x; if (c.x < home.x - half.x) c.x = home.x + half.x; if (c.z > home.z + half.z) c.z = home.z - half.z; if (c.z < home.z - half.z) c.z = home.z + half.z;
      c.g.visible = cuaca === 'auto'; c.g.position.set(c.x, ground(c.x, c.z) + 150, c.z); const d = Math.hypot(cp.x - c.x, cp.z - c.z); inside = Math.max(inside, THREE.MathUtils.smoothstep(c.R - d, 0, c.R * 0.35));
    }
    if (cuaca !== 'auto') inside = +(cuaca === 'hujan'); intensity += (inside - intensity) * Math.min(1, dt * 1.2); rain.visible = intensity > 0.02; rain.material.uniforms.uKuat.value = intensity; rain.material.uniforms.uT.value = t % 3600;
  };
  return { update, setVisible: v => { group.visible = v; }, cells, get intensity() { return intensity; } };
}
