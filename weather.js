// Sel hujan lokal yang melintas di atas kota: tirai hujan terlihat dari jauh, dan bila kamera masuk ke dalam sel turun garis-garis hujan.
// Gagasan dari JakSim (MIT); dibuat sendiri. Pagi tetap cerah: sel kecil dan jauh dari titik mulai.
import * as THREE from 'three';

const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

export function makeWeather(scene, half, home = { x: 0, z: 0 }) { // sel hujan berkeliling di sekitar home (titik mulai), dalam setengah lebar half
  const group = new THREE.Group(); group.name = 'weather'; scene.add(group);
  const curtainMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime;
      float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
      void main(){
        float col = floor(vUv.x * 220.), streak = step(.55, h(col)) * (.4 + .6 * h(col + 7.)), y = fract(vUv.y * 6. + uTime * (.9 + h(col)) + h(col + 3.));
        float a = (.16 + .5 * streak * smoothstep(.0, .35, y) * (1. - smoothstep(.55, 1., y))) * smoothstep(0., .08, vUv.y) * (1. - smoothstep(.75, 1., vUv.y));
        gl_FragColor = vec4(.62, .68, .75, a * .55);
      }`
  });
  const cells = [];
  for (let i = 0; i < 3; i++) {
    const R = 500 + hash(i + 2) * 500, g = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.8, 1100, 40, 1, true), curtainMat); g.frustumCulled = false; g.renderOrder = 5; group.add(g);
    const cloud = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.4, R * 1.1, 160, 24), new THREE.MeshBasicMaterial({ color: 0x59606b, transparent: true, opacity: 0.32, depthWrite: false, fog: false })); cloud.position.y = 1130; g.add(cloud);
    cells.push({ g, R, x: home.x + (hash(i) - 0.5) * half.x * 1.6, z: home.z + (hash(i + 5) - 0.5) * half.z * 1.6, vx: 6 + hash(i + 9) * 6, vz: (hash(i + 11) - 0.5) * 6 });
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
      c.g.position.set(c.x, ground(c.x, c.z) + 520, c.z); const d = Math.hypot(cp.x - c.x, cp.z - c.z); inside = Math.max(inside, THREE.MathUtils.smoothstep(c.R - d, 0, c.R * 0.35));
    }
    intensity += (inside - intensity) * Math.min(1, dt * 2); rain.visible = intensity > 0.02; rain.material.opacity = 0.45 * intensity;
    if (rain.visible) { // garis hujan yang jatuh miring di kotak 160 m sekitar kamera
      const R = 80, H = 90, fall = (t * 60) % H;
      for (let i = 0; i < N; i++) { const x = cp.x + seeds[i * 3] * R, z = cp.z + seeds[i * 3 + 2] * R, y = cp.y + H / 2 - ((seeds[i * 3 + 1] * H + fall) % H) + 10; P[i * 6] = x; P[i * 6 + 1] = y; P[i * 6 + 2] = z; P[i * 6 + 3] = x + 0.5; P[i * 6 + 4] = y + 3.2; P[i * 6 + 5] = z + 0.3; }
      rain.geometry.attributes.position.needsUpdate = true;
    }
  };
  return { update, setVisible: v => { group.visible = v; }, cells, get intensity() { return intensity; } };
}
