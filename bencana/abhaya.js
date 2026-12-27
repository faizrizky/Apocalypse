// Abhaya Mudra: patung Buddha raksasa muncul dari awan putih berkilau matahari, lebur jadi cahaya, lalu sebuah tangan
// raksasa (mudra "jangan takut", telapak ke depan) terbentuk dari reruntuhan di tanah yang terbelah.
// "The Buddha statue in a mountain" oleh AshSkag (CC-BY-4.0): https://sketchfab.com/3d-models/the-buddha-statue-in-a-mountain-53d144d6c081439f9aa5dc1b753ce1ce
import { panaskanBenda } from '../inti/panas.js';
import * as THREE from 'three';
import { bertekstur } from '../inti/foto.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildHand } from './hand.js';
import { makeParticles, puff } from '../inti/fx.js';
import { SKY, SUN_DIR } from '../inti/atmosphere.js';
import { ABHAYA, DISASTERS, abhayaStage, envelope, FX } from '../inti/drive.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp } = THREE.MathUtils;
const STATUE = 46, HAND = 78;       // skala: patung ±156 m, tangan ±200 m dari lengan sampai ujung jari
const STATUE_AWAY = 290, HAND_AWAY = 250, CLOUD = 95;   // jarak dari pemain (m) dan tinggi lapisan awan di atas tanah

const SPIN = `vec3 spin(vec3 p, vec3 axis, float a){ return p * cos(a) + cross(axis, p) * sin(a) + axis * dot(axis, p) * (1. - cos(a)); }`;
const HASH = `float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

// tangan dipecah jadi serpihan batu: tiap segitiga ikut benih terdekat; gerak tiap serpihan dihitung di shader dari uBuild
function chunkedHand() {
  const { position, normal, index } = buildHand(0.03), COUNT = 150;
  const seeds = Array.from({ length: COUNT }, () => new THREE.Vector3(rnd(-1, 1), rnd(-1.7, 1.45), rnd(-0.3, 0.3)));
  const P = new Float32Array(index.length * 3), N = new Float32Array(index.length * 3), C = new Float32Array(index.length * 3), R = new Float32Array(index.length * 4);
  const seedRandom = seeds.map(() => [Math.random(), Math.random(), Math.random(), Math.random()]);
  const mid = new THREE.Vector3();
  for (let t = 0; t < index.length; t += 3) {
    mid.set(0, 0, 0);
    for (let k = 0; k < 3; k++) mid.x += position[index[t + k] * 3] / 3, mid.y += position[index[t + k] * 3 + 1] / 3, mid.z += position[index[t + k] * 3 + 2] / 3;
    let best = 0, near = 1e9;
    seeds.forEach((s, i) => { const d = s.distanceToSquared(mid); if (d < near) { near = d; best = i; } });
    for (let k = 0; k < 3; k++) {
      const v = (t + k), src = index[t + k] * 3;
      P.set(position.subarray(src, src + 3), v * 3); N.set(normal.subarray(src, src + 3), v * 3);
      C.set([seeds[best].x, seeds[best].y, seeds[best].z], v * 3); R.set(seedRandom[best], v * 4);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('centre', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(R, 4));
  return geo;
}

// awan putih tebal tempat patung muncul (gumpalan billboard yang disinari matahari dari belakang)
function whiteClouds(scene) {
  const COUNT = 320, geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  geo.instanceCount = COUNT;
  const offset = new Float32Array(COUNT * 4), seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()), top = i % 5 === 0;
    offset.set(top ? [rnd(-240, 240), rnd(20, 120), rnd(-300, -120), rnd(70, 130)] : [Math.cos(a) * r * 240, rnd(-46, -8), Math.sin(a) * r * 110, rnd(40, 80)], i * 4);
    seed[i] = Math.random();
  }
  geo.setAttribute('offset', new THREE.InstancedBufferAttribute(offset, 4));
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1));
  const uniforms = { map: { value: puff }, time: { value: 0 }, power: { value: 0 }, sun: { value: SUN_DIR } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: `
      attribute vec4 offset; attribute float seed; uniform float time;
      varying vec2 vUv; varying float vSeed, vUp;
      void main(){
        vec3 p = offset.xyz + vec3(sin(time * .09 + seed * 30.) * 9., sin(time * .2 + seed * 17.) * 2., cos(time * .07 + seed * 11.) * 6.);
        float a = seed * 6.28 + time * (seed - .5) * .06;
        vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * offset.w;
        vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.); mv.xy += q * vec2(1.4, .8);
        vUv = uv; vSeed = seed; vUp = position.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform float time, power; varying vec2 vUv; varying float vSeed, vUp;
      void main(){
        float d = texture2D(map, vUv).a;
        d *= .6 + .4 * texture2D(map, fract(vUv * 2.1 + vSeed + time * .005)).a;
        if (d < .01) discard;
        vec3 col = mix(vec3(.34, .4, .56), vec3(1., .94, .82), clamp(vUp + .5 + (vSeed - .5) * .5, 0., 1.));  // dasar keabuan, puncak diterangi
        col = mix(col, vec3(1.1, .9, .65), smoothstep(.55, 1., vSeed) * .35);                                      // sebagian menyala keemasan
        gl_FragColor = vec4(col, d * power * .78);
      }`
  }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.layers.set(1);
  scene.add(mesh);
  return { mesh, uniforms };
}

export function makeAbhaya({ scene, heightAt, weapons, quake, dust, spray, onCue, preload }) {
  const away = new THREE.Vector3(SUN_DIR.x, 0, SUN_DIR.z).normalize(); // semuanya di arah matahari: terbit tepat di depan cahaya
  const heading = Math.atan2(away.x, away.z);
  const uniforms = { uBuild: { value: 0 }, uSink: { value: 0 }, uForge: { value: 0 }, uTime: { value: 0 } };

  // tangan batu
  const handMaterial = new THREE.MeshStandardMaterial({ color: 0xb88f5e, roughness: 0.95, metalness: 0.02, side: THREE.DoubleSide });
  handMaterial.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 centre; attribute vec4 seed; uniform float uBuild, uSink; varying vec3 vLocal; varying float vFlight;
      ${SPIN}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float order = (centre.y + 1.7) / 3.2, delay = order * .5 + seed.x * .12;
      float p = clamp((uBuild - delay) / .38, 0., 1.), e = p * p * (3. - 2. * p);
      vec3 axis = normalize(seed.yzw - .5), scatter = normalize(vec3(seed.y - .5, seed.z * .9 + .25, seed.w - .5));
      objectNormal = spin(objectNormal, axis, (1. - e) * (seed.w * 9. + 2.));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        vec3 flying = centre + spin(position - centre, axis, (1. - e) * (seed.w * 9. + 2.)) + scatter * (3. + 8. * seed.x) * (1. - e) * (1. - e) + vec3(0., 3.5, 0.) * (1. - e) * (1. - e);
        transformed = flying - vec3(0., 3.6 * uSink, 0.);
        vLocal = position; vFlight = 1. - e;
      }`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uForge, uTime; varying vec3 vLocal; varying float vFlight;
      ${HASH}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float strata = n3(vec3(vLocal.x * 3., vLocal.y * 9., vLocal.z * 3.)) * .6 + n3(vLocal * 26.) * .4;
      diffuseColor.rgb *= mix(vec3(.72, .52, .36), vec3(1.15, .95, .72), strata);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float seam = 1. - smoothstep(0., .03, abs(n3(vLocal * 7. + 3.) * .65 + n3(vLocal * 15.) * .35 - .5));
      float pulse = .75 + .25 * sin(uTime * 2.2 + vLocal.y * 5.);
      totalEmissiveRadiance += vec3(1.6, .75, .22) * (vFlight * 1.2 + uForge * seam * pulse * 1.1) + vec3(.3, .2, .08) * uForge * .08;`);
  };
  const hand = new THREE.Mesh(chunkedHand(), handMaterial);
  hand.scale.setScalar(HAND);
  hand.frustumCulled = false;
  hand.visible = false;
  scene.add(hand);

  const clouds = whiteClouds(scene);
  const motes = makeParticles({ max: 2600, color: 0xffd890, drag: 0.4, gravity: -3, grow: 0.4, fire: true });
  const ember = makeParticles({ max: 900, color: 0xffb060, drag: 0.8, gravity: 4, grow: 2, swirl: 1, fire: true });
  scene.add(motes.mesh, ember.mesh);
  const glowLight = new THREE.PointLight(0xffc880, 0, 600, 1);
  scene.add(glowLight);

  // cincin kejut di tanah
  const ringGeo = new THREE.RingGeometry(0.94, 1, 128).rotateX(-Math.PI / 2);
  const rings = [0, 1, 2].map(() => new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })));
  for (const r of rings) { r.visible = false; r.layers.set(1); r.frustumCulled = false; scene.add(r); }

  // ledakan "nuklir suci" tiap tepukan: bola api emas, kubah gelombang, dan pilar cahaya ke langit
  const gold = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const blasts = [0, 1, 2, 3].map(() => {
    const fire = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), gold(new THREE.Color(5, 2.6, 0.7)));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), gold(new THREE.Color(1.6, 1, 0.45)));
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 1, 32, 1, true), gold(new THREE.Color(3.5, 2.6, 1.1)));
    const b = { fire, dome, pillar, t0: -99, x: 0, y: 0, z: 0 };
    for (const m of [fire, dome, pillar]) { m.visible = false; m.layers.set(1); m.frustumCulled = false; scene.add(m); }
    return b;
  });
  let blastN = 0;

  // halo cahaya ilahi di belakang kepala patung
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#fff'); grad.addColorStop(0.2, '#ffe9b0'); grad.addColorStop(0.5, '#ffb04066'); grad.addColorStop(1, '#0000');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  halo.layers.set(1);
  halo.visible = false;
  scene.add(halo);

  // patung dimuat saat pertama dipakai (11 MB, jangan memperlambat pemuatan game)
  const statueUniforms = { uGlow: { value: 0 }, uDissolve: { value: 0 }, uCut: { value: 0 }, uTime: { value: 0 } };
  const statue = new THREE.Group();
  statue.visible = false;
  scene.add(statue);
  let loading = null;
  const loadStatue = () => loading ??= new GLTFLoader().loadAsync('./assets/buddha.glb').then(({ scene: model }) => {
    model.updateMatrixWorld(true);
    model.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      m.fog = false;
      m.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, statueUniforms);
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal; varying float vHigh;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvLocal = position; vHigh = (modelMatrix * vec4(transformed, 1.)).y;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
          uniform float uGlow, uDissolve, uCut, uTime; varying vec3 vLocal; varying float vHigh;
          ${HASH}`)
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          if (vHigh < uCut - 6. + sin(vLocal.x * 21. + uTime) * sin(vLocal.z * 17.) * 4.) discard;
          float burn = n3(vLocal * 2.4) * .75 + (vLocal.y / 4.) * .25;
          if (burn < uDissolve * 1.15 - .08) discard;`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float edge = 1. - smoothstep(0., .1, burn - (uDissolve * 1.15 - .08));
          float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .82, .55) * (.4 + uGlow * .6) + vec3(1., .72, .35) * rim * (.5 + uGlow * 1.2) + vec3(6., 3.2, .9) * edge * uDissolve;`);
      };
    });
    // file ini ber-skala 0,01: normalkan jadi tinggi 3,9 satuan, tengah di sumbu, alas rata di y = 0
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    model.scale.multiplyScalar(3.9 / size.y);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model), centre = box.getCenter(new THREE.Vector3());
    model.position.set(-centre.x, -box.min.y, -centre.z);
    const holder = new THREE.Group();
    holder.add(model);
    holder.scale.setScalar(STATUE);
    statue.add(holder);
  });

  // hujan tangan: tangan batu jatuh dari langit, hancur jadi pecahan, dan menekan cap lima jari ke dalam pasir
  const PRINT_N = 48, SHARD_N = 3000, GRID = 40;
  const shards = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), bertekstur(new THREE.MeshStandardMaterial({ color: 0xa98055, roughness: 1, flatShading: true }), 'batu'), SHARD_N);

  // peta tinggi cap tangan (jari ke atas, x -0.8..0.8, y -0.3..1.5): dalam di dalam telapak, tanggul pasir terdorong di tepinya
  const W = 384, H = 432, X = v => (v + 0.8) / 1.6 * W, Y = v => (1.5 - v) / 1.8 * H;
  const blur = (a, r) => { // kotak 2 lintasan, cukup halus untuk tekstur kecil
    const out = new Float32Array(a.length), tmp = new Float32Array(a.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let k = -r; k <= r; k++) t += a[y * W + Math.min(W - 1, Math.max(0, x + k))]; tmp[y * W + x] = t / (2 * r + 1); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let k = -r; k <= r; k++) t += tmp[Math.min(H - 1, Math.max(0, y + k)) * W + x]; out[y * W + x] = t / (2 * r + 1); }
    return out;
  };
  const { alphaMap: printAlpha, normalMap: printNormal } = (() => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round';
    x.beginPath(); x.roundRect(X(-0.43), Y(0.46), X(0.43) - X(-0.43), Y(-0.05) - Y(0.46), 45); x.fill();
    for (const [fx, len, r, lean] of [[-0.37, 0.58, 0.078, -0.12], [-0.125, 0.76, 0.088, -0.04], [0.125, 0.8, 0.09, 0.04], [0.37, 0.68, 0.084, 0.11]]) {
      x.lineWidth = r * 2 / 1.6 * W; x.beginPath(); x.moveTo(X(fx), Y(0.42)); x.lineTo(X(fx + lean * len), Y(0.42 + len)); x.stroke();
    }
    x.lineWidth = 0.17 / 1.6 * W; x.beginPath(); x.moveTo(X(0.4), Y(0.1)); x.lineTo(X(0.78), Y(0.42)); x.stroke(); // ibu jari
    const d = x.getImageData(0, 0, W, H).data, mask = new Float32Array(W * H);
    for (let i = 0; i < mask.length; i++) mask[i] = d[i * 4] / 255;
    const b2 = blur(mask, 3), b8 = blur(mask, 13), b20 = blur(mask, 30);
    const height = new Float32Array(W * H), alpha = new Uint8ClampedArray(W * H * 4), nrm = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < height.length; i++) {
      height[i] = -b2[i] * 1.0 + Math.max(0, b20[i] - b2[i] * 0.6) * 0.8; // cekungan + tanggul
      const a = Math.min(1, b2[i] * 2.2 + Math.max(0, b8[i] - b2[i]) * 0.5) * 255;
      alpha.set([a, a, a, 255], i * 4);
    }
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const at = (u, v) => height[Math.min(H - 1, Math.max(0, v)) * W + Math.min(W - 1, Math.max(0, u))];
      const nx = (at(xx - 1, y) - at(xx + 1, y)) * 3.2, ny = (at(xx, y + 1) - at(xx, y - 1)) * 3.2, l = Math.hypot(nx, ny, 1);
      nrm.set([(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255], (y * W + xx) * 4);
    }
    const tex = data => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(new ImageData(data, W, H), 0, 0); const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; return t; };
    return { alphaMap: tex(alpha), normalMap: tex(nrm) };
  })();
  const printMat = new THREE.MeshStandardMaterial({ color: 0x5e3a22, roughness: 1, alphaMap: printAlpha, normalMap: printNormal, normalScale: new THREE.Vector2(3, 3), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
  const prints = Array.from({ length: PRINT_N }, () => { // tiap cap menempel di kontur pasir (grid yang mengikuti heightAt)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.8, GRID, GRID), printMat);
    m.frustumCulled = false; m.visible = false; m.layers.set(0); scene.add(m); return m;
  });
  for (const m of [shards]) { m.visible = false; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  const bits = Array.from({ length: SHARD_N }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, rx: 0, ry: 0, spin: 0 }));
  const dummy = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  let printN = 0, shardN = 0;
  const stamp = (x, z, yaw, size) => {
    const m = prints[printN++ % PRINT_N], pos = m.geometry.attributes.position, ca = Math.cos(yaw), sa = Math.sin(yaw);
    for (let i = 0; i < pos.count; i++) { // posisi lokal (jari ke +y lokal) diputar ke tanah, lalu dipasang pada tinggi pasir
      const lx = (i % (GRID + 1)) / GRID * 1.6 - 0.8, ly = 1.5 - Math.floor(i / (GRID + 1)) / GRID * 1.8;
      const wx = x + (lx * ca + ly * sa) * size, wz = z + (-lx * sa + ly * ca) * size;
      pos.setXYZ(i, wx, heightAt(wx, wz) + 0.5, wz);
    }
    pos.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); m.visible = true;
  };
  const shatter = (x, ground, z, size, vx, vz) => {
    for (let k = 0; k < 9; k++) {
      const b = bits[shardN++ % SHARD_N], a = Math.random() * 6.28, sp = rnd(10, 38) * (0.6 + size / 40);
      Object.assign(b, { life: rnd(3, 6), x: x + rnd(-1, 1) * size * 0.4, y: ground + 0.5, z: z + rnd(-1, 1) * size * 0.4, vx: Math.cos(a) * sp + vx * 0.1, vy: rnd(14, 55), vz: Math.sin(a) * sp + vz * 0.1, s: rnd(0.3, 1.2) * size / 18, rx: Math.random() * 6, ry: Math.random() * 6, spin: rnd(-6, 6) });
    }
  };
  const debris = dt => { // pecahan batu: terlempar, jatuh, diam di pasir, lalu menyusut
    shards.visible = true;
    bits.forEach((b, i) => {
      if (b.life <= 0) return shards.setMatrixAt(i, ZERO);
      b.life -= dt;
      if (b.y > heightAt(b.x, b.z) + b.s * 0.4) { b.vy -= 70 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.spin * dt; b.ry += b.spin * 0.7 * dt; }
      else { b.y = heightAt(b.x, b.z) + b.s * 0.3; b.vx = b.vy = b.vz = 0; }
      dummy.rotation.set(b.rx, b.ry, 0); dummy.position.set(b.x, b.y, b.z); dummy.scale.setScalar(b.s * Math.min(1, b.life));
      dummy.updateMatrix(); shards.setMatrixAt(i, dummy.matrix);
    });
    shards.instanceMatrix.needsUpdate = true;
  };

  // tepukan: tangan terangkat, jatuh tepat di ketukan musik, cap telapak menekan pasir. Pola: tiap PERIOD detik
  const PERIOD = 1.1, LAST = ABHAYA.sink - 2;
  const ease3 = t => t * t * t;
  const down = age => { // 0 = terangkat, 1 = menempel di tanah
    if (age > LAST) return 1;
    const u = (age - ABHAYA.burst) / PERIOD;
    if (u < -0.18) return 0;
    if (u < 0) return ease3((u + 0.18) / 0.18);
    const f = u - Math.floor(u);
    return f < 0.12 ? 1 : f < 0.7 ? (1 - (f - 0.12) / 0.58) ** 3 : f < 0.82 ? 0 : ease3((f - 0.82) / 0.18);
  };
  const aim = { x: 0, z: 0, yaw: 0 }, nextAim = { x: 0, z: 0, yaw: 0 };
  const pick = (o, first) => { o.x = first ? site.x : site.x + rnd(-120, 120) * K; o.z = first ? site.z : site.z + rnd(-120, 120) * K; o.yaw = first ? 0 : rnd(-0.7, 0.7); };
  const ringAt = [-9, -9, -9], ringXZ = [[0, 0], [0, 0], [0, 0]];
  let slamK = -1, flash = 0;
  const slam = (age, k) => {
    const ry = Math.atan2(-away.x, -away.z) + aim.yaw, ground = heightAt(aim.x, aim.z);
    stamp(aim.x, aim.z, ry, HAND * K);
    for (let n = 0; n < 14; n++) shatter(aim.x + rnd(-50, 50) * K, heightAt(aim.x, aim.z), aim.z + rnd(-50, 50) * K, 60 * K, 0, 0);
    for (let n = 0; n < 240; n++) { // dinding debu ke segala arah + semburan pasir tinggi
      const a = Math.random() * 6.28, d = rnd(0, 70) * K, sp = rnd(30, 95) * K;
      P.set(aim.x + Math.sin(ry) * 45 * K + Math.cos(a) * d, 0, aim.z + Math.cos(ry) * 45 * K + Math.sin(a) * d); P.y = heightAt(P.x, P.z);
      dust.emit(P, V.set(Math.cos(a) * sp, rnd(2, 14) * K, Math.sin(a) * sp), rnd(3, 6), rnd(9, 20) * K, 0.5, P.y - 4);
      if (n % 2) dust.emit(P, V.set(rnd(-14, 14) * K, rnd(60, 260) * K, rnd(-14, 14) * K), rnd(4, 9), rnd(16, 40) * K, 0.4, P.y - 4);
      if (n % 5 === 0) ember.emit(P, V.set(rnd(-40, 40), rnd(30, 90), rnd(-40, 40)), rnd(1, 2.4), rnd(1, 2.5), 0.5, P.y - 4);
    }
    for (let n = 0; n < 3; n++) { const a = Math.random() * 6.28, r = rnd(40, 150) * K; weapons.explode(P.set(aim.x + Math.cos(a) * r, 0, aim.z + Math.sin(a) * r).setY(heightAt(aim.x + Math.cos(a) * r, aim.z + Math.sin(a) * r)), rnd(1.5, 2.6)); }
    ringAt[k % 3] = age; ringXZ[k % 3] = [aim.x, aim.z];
    Object.assign(blasts[blastN++ % 4], { t0: age, x: aim.x, y: ground, z: aim.z });
    flash += 30000;
    onCue(k === 0 ? 'burst' : 'slam', P.set(aim.x, ground, aim.z), k);
  };

  const player = new THREE.Vector3(), site = new THREE.Vector3(), tower = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Vector3(), look = new THREE.Vector3(), cam = new THREE.Vector3();
  const self = { age: null, power: 0, cinema: 0, site, stage: null };
  let K = 1; // skala bencana, terkunci saat mulai (kota 10x)
  let pending = false, dropped = false, cloudY = 0, dustDue = 0, flightDue = 0, moteDue = 0, theme = null;

  self.start = (at, loadedHeading) => {
    if (self.age !== null || pending) return;
    pending = true; dropped = false; K = FX.k; hand.scale.setScalar(HAND * K); statue.scale.setScalar(K); clouds.mesh.scale.setScalar(K);
    player.set(at.x, heightAt(at.x, at.z), at.z);
    site.copy(player).addScaledVector(away, HAND_AWAY * K);
    site.y = heightAt(site.x, site.z);
    tower.copy(player).addScaledVector(away, STATUE_AWAY * K);
    tower.y = heightAt(tower.x, tower.z);
    cloudY = player.y + CLOUD * K;
    Promise.all([loadStatue(), preload?.()]).then(() => { pending = false; if (dropped) return; self.age = 0; self.power = 0; slamK = -1; pick(aim, true); pick(nextAim); printN = 0; for (const p of prints) p.visible = false; onCue('start'); }).catch(e => { pending = false; loading = null; console.warn('Abhaya Mudra gagal dimuat, coba lagi:', e); }); // gagal muat tidak boleh membuat tombol 6 mati selamanya
  };
  // pemanasan di latar belakang: unduh patung dan musik, unggah tekstur satu per frame, kompilasi shader tanpa menahan frame
  self.warm = async (renderer, scene, camera) => {
    await Promise.all([loadStatue(), preload?.()]);
    const frame = () => new Promise(r => requestAnimationFrame(r)), tex = new Set();
    statue.traverse(o => { if (o.isMesh) for (const k in o.material) if (o.material[k]?.isTexture) tex.add(o.material[k]); });
    await Promise.all([...tex].map(t => t.image?.decode?.().catch(() => {}))); for (const t of tex) { renderer.initTexture(t); await frame(); }
    if (self.age !== null || pending) return;
    const parts = [hand, statue, clouds.mesh, halo, shards, ...rings, ...blasts.flatMap(b => [b.fire, b.dome, b.pillar])], was = parts.map(p => p.visible);
    hand.position.y = statue.position.y = clouds.mesh.position.y = halo.position.y = -3000;
    parts.forEach(p => { p.visible = true; });
    await panaskanBenda(renderer, scene, camera, parts); // hanya benda tarian ini: menelusuri seluruh kota menahan gambar
    await frame(); await frame(); // dua frame sungguhan: kompilasi shader bayangan dan unggah geometri terjadi sekarang, bukan saat dipakai
    if (self.age === null && !pending) parts.forEach((p, i) => { p.visible = was[i]; });
  };
  Object.defineProperty(self, 'pending', { get: () => pending }); // true selama patung dan musik (±17 MB) dimuat pertama kali
  self.stop = () => { dropped = pending; /* masih dimuat: batal muncul */ if (self.age !== null) { self.age = Math.max(self.age, ABHAYA.sink); quake.stop(); theme?.stop(3); } };

  self.update = (dt, time, camera) => {
    if (self.age === null) return;
    const before = self.age;
    self.age += dt;
    const age = self.age, s = abhayaStage(age), passed = t => before < t && age >= t;
    self.stage = s;
    self.power = envelope(age, DISASTERS.abhaya);
    self.cinema = smoothstep(age, 0.4, 3) * (1 - smoothstep(age, DISASTERS.abhaya - 4, DISASTERS.abhaya));
    if (passed(ABHAYA.rise)) onCue('rise');
    if (passed(ABHAYA.build)) onCue('build');
    if (passed(ABHAYA.sink)) onCue('sink');
    if (age >= DISASTERS.abhaya) { self.age = null; self.power = self.cinema = 0; self.stage = null; SKY.heaven.value = 0; hide(); return; }

    SKY.heaven.value = s.sky;
    clouds.mesh.visible = s.clouds > 0.01;
    clouds.mesh.position.copy(tower).setY(cloudY);
    clouds.mesh.rotation.y = Math.atan2(-away.x, -away.z);
    clouds.uniforms.time.value = time;
    clouds.uniforms.power.value = s.clouds;

    // patung: naik dari balik awan, bersinar, lalu lebur
    statue.visible = s.statue > 0.001 && s.dissolve < 0.999;
    statue.position.copy(tower).setY(cloudY - (0.25 * STATUE + (1 - s.statue) * 190) * K);
    statue.rotation.y = Math.atan2(-away.x, -away.z);
    statueUniforms.uGlow.value = s.glow;
    statueUniforms.uDissolve.value = s.dissolve;
    statueUniforms.uCut.value = cloudY;
    statueUniforms.uTime.value = time;
    halo.visible = statue.visible;
    halo.position.copy(statue.position).addScaledVector(away, 30 * K).setY(statue.position.y + 3.4 * STATUE * K);
    halo.scale.setScalar((110 + 150 * s.glow + 30 * Math.sin(time * 1.3)) * K);
    halo.material.opacity = 0.12 + 0.4 * s.glow;
    if (s.dissolve > 0 && s.dissolve < 1 && statue.visible) for (moteDue += dt * 900 * s.dissolve; moteDue >= 1; moteDue--) { // butiran cahaya naik dari patung
      P.copy(statue.position).add(V.set(rnd(-70, 70) * K, rnd(10, 160) * K, rnd(-60, 60) * K).applyAxisAngle(THREE.Object3D.DEFAULT_UP, statue.rotation.y));
      motes.emit(P, V.set(rnd(-4, 4) * K, rnd(10, 38) * K, rnd(-4, 4) * K), rnd(2.5, 5), rnd(1.5, 4.5) * K, 0.8, -1e3);
    }

    // tangan: terbentuk dari serpihan yang terbang masuk, tenggelam di akhir
    hand.visible = s.build > 0 && s.sink < 0.999;
    const d = down(age), u = (age - ABHAYA.burst) / PERIOD, f = u - Math.floor(u);
    const wind = smoothstep(age, ABHAYA.built, ABHAYA.burst - 0.4);              // mengumpulkan tenaga sebelum tepukan pertama
    const move = u < 0 || age > LAST ? 0 : smoothstep(f, 0.25, 0.78);
    const hx = lerp(aim.x, nextAim.x, move), hz = lerp(aim.z, nextAim.z, move), yaw = lerp(aim.yaw, nextAim.yaw, move);
    const shake = age < ABHAYA.burst ? wind * Math.sin(time * 55) * 0.6 : 0;
    hand.position.set(hx, heightAt(hx, hz) + lerp(0.4 * HAND + 60 * wind + shake, 0.15 * HAND, d) * K, hz);
    hand.rotation.set(lerp(-0.3 * wind, Math.PI / 2, d), Math.atan2(-away.x, -away.z) + yaw, 0, 'YXZ'); // telapak ke pemain, lalu menghantam ke bawah
    if (age >= ABHAYA.burst && age <= LAST) while (slamK < Math.floor(u)) { slamK++; aim.x = nextAim.x; aim.z = nextAim.z; aim.yaw = nextAim.yaw; if (slamK === 0) { pick(aim, true); } pick(nextAim); slam(age, slamK); }
    uniforms.uBuild.value = s.build;
    uniforms.uSink.value = s.sink;
    uniforms.uForge.value = s.forge;
    uniforms.uTime.value = time;
    glowLight.position.set(site.x, site.y + 70 * K, site.z);
    for (const b of blasts) {
      const t = age - b.t0, on = t >= 0 && t < 2.4;
      b.fire.visible = on && t < 1.8; b.dome.visible = on; b.pillar.visible = on && t < 1.5;
      if (!on) continue;
      b.fire.position.set(b.x, b.y + 35 * K, b.z); b.fire.scale.setScalar((12 + 70 * (1 - Math.exp(-t * 4)) + rnd(-2, 2)) * K); b.fire.material.opacity = 0.55 * Math.max(0, 1 - t / 1.2) ** 2;
      const r = Math.max(1, t * 460 * K); b.dome.position.set(b.x, b.y, b.z); b.dome.scale.setScalar(r); b.dome.material.opacity = 0.1 * Math.max(0, 1 - t / 2.4) ** 1.5;
      const w = (18 + t * 14) * K; b.pillar.position.set(b.x, b.y + 420 * K, b.z); b.pillar.scale.set(w, 840 * K, w); b.pillar.material.opacity = Math.max(0, 1 - t / 1.2) ** 2 * 0.35;
    }
    glowLight.intensity = 5000 * K * s.forge * (1 + 0.15 * Math.sin(time * 3)) + flash;
    flash *= Math.exp(-dt * 6);

    // debu dan percikan saat serpihan menghantam tanah di sekitar tangan
    if (s.build > 0.02 && s.build < 1 && s.sink === 0) for (dustDue += dt * (8 + 60 * s.build); dustDue >= 1; dustDue--) {
      const a = Math.random() * 6.28, r = rnd(0, 70) * K;
      P.set(site.x + Math.cos(a) * r, 0, site.z + Math.sin(a) * r);
      P.y = heightAt(P.x, P.z);
      dust.emit(P, V.set(rnd(-6, 6) * K, rnd(6, 26) * K, rnd(-6, 6) * K), rnd(2, 4.5), rnd(3, 9) * K, 0.5, P.y - 6);
      if (Math.random() < 0.12) ember.emit(P, V.set(rnd(-8, 8), rnd(10, 36), rnd(-8, 8)), rnd(1.2, 2.6), rnd(0.5, 1.4), 0.45, P.y - 4);
    }
    debris(dt);
    rings.forEach((ring, i) => { // cincin kejut tiap tepukan
      const t = age - ringAt[i];
      ring.visible = t > 0 && t < 3.5;
      ring.position.set(ringXZ[i][0], heightAt(ringXZ[i][0], ringXZ[i][1]) + 1, ringXZ[i][1]);
      ring.scale.setScalar(Math.max(1, t * 170 * K));
      ring.material.opacity = Math.max(0, 1 - t / 3.5) ** 2;
    });
        motes.update(time); ember.update(time);
  };

  const hide = () => { for (const b of blasts) b.fire.visible = b.dome.visible = b.pillar.visible = false; shards.visible = false; for (const b of bits) b.life = 0; hand.visible = statue.visible = clouds.mesh.visible = halo.visible = false; glowLight.intensity = 0; for (const r of rings) r.visible = false; };

  // kamera: menatap patung, lalu lokasi tangan, lalu mundur melihat kehancuran
  const anchor = new THREE.Vector3();
  self.frame = (camera, truck) => {
    if (self.age === null || self.cinema <= 0) return;
    const age = self.age, toHand = smoothstep(age, ABHAYA.fade - 4, ABHAYA.build + 2), pull = smoothstep(age, ABHAYA.burst - 1, ABHAYA.burst + 5);
    if (anchor.distanceToSquared(truck.position) > 1e4 || age < 1) anchor.copy(truck.position); else anchor.lerp(truck.position, 0.035); // pemain bisa terpental: kamera mengikuti pelan
    cam.copy(anchor).addScaledVector(away, -(18 + 30 * pull) * K);
    cam.y = Math.max(anchor.y + (8 + 8 * pull) * K, heightAt(cam.x, cam.z) + 4);
    look.copy(tower).setY(cloudY + 78 * K);
    look.lerp(V.copy(site).setY(site.y + lerp(60, 14, pull) * K), toHand); // setelah tepukan pertama tatapan turun supaya yang terpental ikut terlihat
    camera.getWorldDirection(Q).multiplyScalar(40).add(camera.position);
    camera.position.lerp(cam, self.cinema);
    camera.lookAt(Q.lerp(look, self.cinema));
    camera.fov += (lerp(68, 78, pull) - camera.fov) * self.cinema;
  };
  return self;
}
