// "Zeus - god" oleh Brian Trepanier (CC-BY-4.0): https://sketchfab.com/3d-models/zeus-god-291eddc9b3ba44ca80896805b1670949
// Zeus raksasa: bangkit, murka (mata menyala, listrik), lalu mengayunkan tangan kiri melempar petir.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BONES, bone, bindSkin } from './zeus-rig.js';
import { jagged, ribbon, makeBoltMesh } from '../inti/lightning.js';
import { makeParticles, puff } from '../inti/fx.js';
import { SKY } from '../inti/atmosphere.js';
import { zeusState, ZEUS, FX } from '../inti/drive.js';

const rnd = THREE.MathUtils.randFloat;
const SCALE = 27; // tinggi ±98 m, yang tampak hanya pinggang ke atas
const CLOUD = 40; // tinggi lapisan awan di atas tanah
const WAIST = 1.85; // tinggi pinggang di ruang model
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// pose kunci tangan kiri: arah lengan atas dan lengan bawah (ruang model, hadap +Z)
const dir = name => V(...BONES[bone(name)][2]);
const REST_UPPER = dir('foreL').sub(dir('armL')).normalize(), REST_FORE = dir('handL').sub(dir('foreL')).normalize();
const POSE = {
  rest: [REST_UPPER, REST_FORE],
  wind: [V(0.75, 0.45, -0.5).normalize(), V(0.1, 0.95, -0.3).normalize()],
  release: [V(0.35, 0.2, 0.9).normalize(), V(0.05, 0.05, 1).normalize()],
  follow: [V(0.3, -0.45, 0.85).normalize(), V(-0.2, -0.55, 0.8).normalize()]
};

async function loadMesh(url, onProgress) {
  const { scene: model } = await new GLTFLoader().loadAsync(url, onProgress);
  model.updateMatrixWorld(true);
  const list = [];
  let material;
  model.traverse(o => {
    if (!o.isMesh) return;
    material = o.material;
    list.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
  });
  const geo = mergeGeometries(list);
  if (!geo) throw new Error('gagal menggabungkan mesh Zeus');
  geo.rotateY(-Math.PI / 2); // model aslinya menghadap +X
  const { skinIndex, skinWeight, index } = bindSkin(geo.attributes.position.array, geo.index.array);
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  return { geo, material };
}

// kulit dual quaternion: sendi tidak mengempis saat diputar jauh (seperti rig game modern)
const DQS_PARS = `
#include <skinning_pars_vertex>
vec4 dqReal, dqDual;
vec4 qmul(vec4 a, vec4 b){ return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
vec3 qrot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 qfrom(mat3 m){ // matriks rotasi -> quaternion
  float t = m[0][0] + m[1][1] + m[2][2];
  if (t > 0.) { float s = sqrt(t + 1.) * 2.; return vec4((m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, s / 4.); }
  if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { float s = sqrt(1. + m[0][0] - m[1][1] - m[2][2]) * 2.; return vec4(s / 4., (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s); }
  if (m[1][1] > m[2][2]) { float s = sqrt(1. + m[1][1] - m[0][0] - m[2][2]) * 2.; return vec4((m[1][0] + m[0][1]) / s, s / 4., (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s); }
  float s = sqrt(1. + m[2][2] - m[0][0] - m[1][1]) * 2.; return vec4((m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, s / 4., (m[0][1] - m[1][0]) / s);
}`;
const DQS_BASE = `
vec4 first = vec4(0.);
dqReal = dqDual = vec4(0.);
for (int i = 0; i < 4; i++) {
  float w = skinWeight[i];
  if (w <= 0.) continue;
  mat4 m = bindMatrixInverse * getBoneMatrix(skinIndex[i]) * bindMatrix;
  vec4 r = qfrom(mat3(m)), d = .5 * qmul(vec4(m[3].xyz, 0.), r);
  if (i == 0) first = r;
  if (dot(r, first) < 0.) w = -w;
  dqReal += r * w; dqDual += d * w;
}
float len = length(dqReal);
dqReal /= len; dqDual /= len;`;
const DQS_SKIN = 'transformed = qrot(dqReal, transformed) + 2. * (dqReal.w * dqDual.xyz - dqDual.w * dqReal.xyz + cross(dqReal.xyz, dqDual.xyz));';

// lapisan awan badai tebal tempat Zeus muncul: ratusan gumpalan yang disinari petir
function makeClouds(scene) {
  const COUNT = 260, geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  geo.instanceCount = COUNT;
  const offset = new Float32Array(COUNT * 4), seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) { // x, tinggi, z (ruang Zeus, +z ke arah pemain), ukuran
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()), high = i % 6 === 0;
    offset.set(high ? [rnd(-170, 170), rnd(22, 85), rnd(-90, -35), rnd(45, 85)] // awan menjulang di belakangnya
      : [Math.cos(a) * r * 175, rnd(-19, -7), Math.sin(a) * r * 55, rnd(22, 42)], i * 4);
    seed[i] = Math.random();
  }
  geo.setAttribute('offset', new THREE.InstancedBufferAttribute(offset, 4));
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 1));
  const uniforms = { map: { value: puff }, time: { value: 0 }, power: { value: 0 }, bolt: SKY.bolt, hand: { value: new THREE.Vector3() }, glow: { value: 0 } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: `
      attribute vec4 offset; attribute float seed; uniform float time;
      varying vec2 vUv; varying vec3 vWorld; varying float vSeed, vUp;
      void main(){
        vec3 p = offset.xyz + vec3(sin(time * .11 + seed * 30.) * 7., sin(time * .23 + seed * 17.) * 1.5, cos(time * .09 + seed * 11.) * 4.);
        vec4 world = modelMatrix * vec4(p, 1.);
        float a = seed * 6.28 + time * (seed - .5) * .12;
        vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * offset.w;
        vec4 mv = viewMatrix * world; mv.xy += q * vec2(1.35, .8);
        vUv = uv; vSeed = seed; vWorld = world.xyz; vUp = position.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform float time, power, bolt, glow; uniform vec3 hand;
      varying vec2 vUv; varying vec3 vWorld; varying float vSeed, vUp;
      void main(){
        float d = texture2D(map, vUv).a;
        d *= .65 + .35 * texture2D(map, fract(vUv * 2.3 + vSeed + time * .006)).a;
        if (d < .01) discard;
        vec3 col = mix(vec3(.012, .016, .028), vec3(.12, .15, .22), clamp(vUp + .5 + (vSeed - .5) * .5, 0., 1.));
        float flicker = smoothstep(.93, 1., sin(time * (3. + vSeed * 5.) + vSeed * 60.));   // kilat di dalam awan
        col += vec3(.35, .5, 1.1) * flicker * d * .7 + vec3(.3, .4, .7) * bolt * (.3 + vSeed * .5);
        col += vec3(.3, .55, 1.4) * glow * .35 * exp(-distance(vWorld, hand) / 18.);
        gl_FragColor = vec4(col, d * power * .9);
      }`
  }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.layers.set(1);
  scene.add(mesh);
  return { mesh, uniforms };
}

export async function makeZeus({ scene, url, onProgress }) {
  const { geo, material } = await loadMesh(url, onProgress);
  const glow = { uTime: { value: 0 }, uRage: { value: 0 }, uRoar: { value: 0 }, uCloud: { value: 0 } };
  Object.assign(material, { fog: false, transparent: false, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.15 });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, glow);
    shader.vertexShader = shader.vertexShader
      .replace('#include <skinning_pars_vertex>', DQS_PARS)
      .replace('#include <skinbase_vertex>', DQS_BASE)
      .replace('#include <skinnormal_vertex>', 'objectNormal = qrot(dqReal, objectNormal);')
      .replace('#include <skinning_vertex>', DQS_SKIN)
      .replace('#include <common>', '#include <common>\nuniform float uRage, uRoar; varying vec3 vModel; varying float vHigh;')
      // wajah murka: alis bagian dalam turun menukik, rahang dan janggut terbuka saat meraung
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vModel = position;
      vec3 p = position; float ax = abs(p.x);
      float brow = exp(-pow((ax - .058) / .05, 2.) - pow((p.y - 3.372) / .032, 2.)) * smoothstep(.12, .19, p.z);
      transformed.y -= uRage * brow * mix(.045, -.02, smoothstep(.02, .11, ax));
      transformed.z += uRage * brow * .016;
      float jaw = smoothstep(3.212, 3.19, p.y) * smoothstep(2.72, 3., p.y) * (1. - smoothstep(.07, .19, ax)) * smoothstep(.15, .21, p.z);
      transformed.y -= uRoar * jaw * .085;
      transformed.z += uRoar * jaw * .02;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * vec4(transformed, 1.)).y;');
    // di bawah garis awan tidak digambar; cahaya tepi biru, urat listrik, dan mulut menyala saat murka
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uTime, uRage, uRoar, uCloud; varying vec3 vModel; varying float vHigh;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vHigh < uCloud - 7. + sin(vModel.x * 23. + uTime) * sin(vModel.z * 19. - uTime * .7) * 3.) discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.);
      vec3 w = vModel * 9. + vec3(sin(vModel.y * 13. + uTime * 7.), sin(vModel.z * 11. - uTime * 9.), sin(vModel.x * 17. + uTime * 5.)) * .7;
      float vein = pow(1. - abs(sin(w.x + sin(w.y)) * sin(w.y + sin(w.z)) * sin(w.z + sin(w.x))), 40.);
      float crawl = smoothstep(.6, 1., sin(vModel.y * 5. - uTime * 11.) * .5 + .5);
      float mouth = (1. - smoothstep(.5, 1., length(vec2(vModel.x / .085, (vModel.y - 3.19) / .026)))) * step(.15, vModel.z);
      float scowl = exp(-pow((abs(vModel.x) - .062) / .048, 2.) - pow((vModel.y - 3.335) / .022, 2.)) * step(.14, vModel.z);
      diffuseColor.rgb *= 1. - .96 * max(mouth * uRoar, scowl * uRage * .85);
      totalEmissiveRadiance += vec3(.1, .2, .6) * mouth * uRoar * .12;
      totalEmissiveRadiance += diffuseColor.rgb * vec3(.55, .6, .78) + vec3(.25, .5, 1.3) * rim * (.5 + uRage) + vec3(1.2, 2.6, 7.) * vein * crawl * uRage * .35;`);
  };

  const bones = BONES.map(([name]) => Object.assign(new THREE.Bone(), { name }));
  BONES.forEach(([, parent, at], i) => {
    const from = parent < 0 ? [0, 0, 0] : BONES[parent][2];
    bones[i].position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
    if (parent >= 0) bones[parent].add(bones[i]);
  });
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.add(bones[0]);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.frustumCulled = false;
  const root = new THREE.Group();
  root.add(mesh);
  root.scale.setScalar(SCALE);
  root.visible = false;
  scene.add(root);
  const B = Object.fromEntries(bones.map(b => [b.name, b]));

  // mata menyala: bola panas di dalam rongga + halo
  const halo = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#fff'); grad.addColorStop(0.18, '#bfe0ff'); grad.addColorStop(0.5, '#2a66ff55'); grad.addColorStop(1, '#0000');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const sprite = color => new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: new THREE.Color(...color), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  const eyes = [-0.065, 0.065].map(x => {
    const eye = sprite([4, 6, 13]);
    eye.position.set(x, 0.215, 0.25);
    B.head.add(eye);
    return eye;
  });
  const orb = sprite([8, 10, 18]); // bola petir di telapak kiri
  orb.position.set(0.03, -0.18, 0.08);
  B.handL.add(orb);

  const clouds = makeClouds(scene);
  const arcs = makeBoltMesh(scene, [3, 5, 14]);
  const handLight = new THREE.PointLight(0x7fb4ff, 0, 320, 1);
  const shotLight = new THREE.PointLight(0x9cc4ff, 0, 160, 1);
  scene.add(handLight, shotLight);
  const sparks = makeParticles({ max: 1600, color: 0xbfe0ff, drag: 0.5, gravity: -14, fire: false });
  scene.add(sparks.mesh);
  const hole = new THREE.RingGeometry(0.82, 1, 96).rotateX(-Math.PI / 2);
  // peluru petir: inti menyala + ekor bergerigi; satu besar dan beberapa kecil tiap lemparan
  const shots = Array.from({ length: 10 }, () => {
    const core = sprite([9, 12, 22]), aura = sprite([1.2, 2.2, 7]);
    const trail = makeBoltMesh(scene, [4, 6, 15]), strike = makeBoltMesh(scene, [3.5, 5, 13]);
    const ring = new THREE.Mesh(hole, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 5, 12), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    for (const m of [core, aura, ring]) { m.visible = false; m.layers.set(1); m.frustumCulled = false; scene.add(m); }
    return { core, aura, trail, strike, ring, from: new THREE.Vector3(), to: new THREE.Vector3(), age: 9, wait: 0, time: 1, size: 1, done: null, hit: true, live: false, redraw: 0 };
  });

  const home = new THREE.Vector3(), hand = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), W = new THREE.Vector3(), at = new THREE.Vector3();
  const q = new THREE.Quaternion(), upperQ = new THREE.Quaternion(), foreQ = new THREE.Quaternion(), parentQ = new THREE.Quaternion();
  const upper = new THREE.Vector3(), fore = new THREE.Vector3();
  let arcDue = 0, cloudY = 0;

  const path = (s, k, out) => out.lerpVectors(s.from, s.to, k).setY(THREE.MathUtils.lerp(s.from.y, s.to.y, k) + Math.sin(k * Math.PI) * 9 * s.size);
  const fly = (s, dt, camera) => {
    if (!s.live) return;
    if ((s.wait -= dt) > 0) return;
    s.age += dt;
    const k = Math.min(1, (s.age / s.time) ** 1.2), flying = k < 1;
    s.core.visible = s.aura.visible = s.trail.visible = flying;
    if (flying) {
      path(s, k, s.core.position);
      s.aura.position.copy(s.core.position);
      const beat = 0.85 + Math.random() * 0.3;
      s.core.scale.setScalar(4.5 * s.size * beat);
      s.aura.scale.setScalar(13 * s.size * beat);
      if ((s.redraw -= dt) <= 0) {
        s.redraw = 0.035;
        const tail = [], out = [];
        for (let i = 0; i <= 14; i++) {
          path(s, Math.max(0, k - 0.3 + 0.3 * i / 14), P);
          const loose = (1 - i / 14) * 2.6 * s.size;
          tail.push(P.clone().add(W.set(rnd(-loose, loose), rnd(-loose, loose), rnd(-loose, loose))));
        }
        ribbon(tail.reverse(), 0.75 * s.size, camera, out);
        for (let i = 0; i < 9; i++) { // lidah listrik di sekeliling peluru
          Q.copy(s.core.position).add(W.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(9 * s.size));
          ribbon(jagged(s.core.position.clone(), Q.clone(), 2.5 * s.size, 4), 0.22 * s.size, camera, out);
        }
        s.trail.set(out);
      }
      for (let i = 0; i < 3; i++) sparks.emit(s.core.position, W.set(rnd(-9, 9), rnd(-4, 9), rnd(-9, 9)), rnd(0.3, 0.8), rnd(0.2, 0.7) * s.size, 1, -1e3);
      shotLight.position.copy(s.core.position);
      shotLight.intensity = Math.max(shotLight.intensity, 500 * s.size);
      return;
    }
    if (!s.hit) { // tiba: ledakan listrik
      s.hit = true; s.age = s.time; s.redraw = 0;
      s.done?.(s.to);
      for (let i = 0; i < Math.min(90 * s.size, 300); i++) sparks.emit(s.to, W.set(rnd(-34, 34) * self.k, rnd(8, 46) * self.k, rnd(-34, 34) * self.k), rnd(0.6, 1.8), rnd(0.15, 0.8) * self.k, 1, s.to.y - 4);
    }
    const after = s.age - s.time, fade = 1 - THREE.MathUtils.smoothstep(after, 0.35, 0.8), ringK = after / 1.3;
    s.strike.visible = after < 0.8;
    if (s.strike.visible && (s.redraw -= dt) <= 0) {
      s.redraw = 0.07;
      const out = [];
      for (let i = 0; i < Math.min(9 * s.size + 3, 30); i++) { // akar petir menyambar ke segala arah dari titik hantam
        const a = Math.random() * 6.28, r = rnd(8, 34) * s.size;
        ribbon(jagged(s.to.clone().setY(s.to.y + 0.3), s.to.clone().add(W.set(Math.cos(a) * r, i % 3 ? 0.4 : rnd(12, 46) * s.size, Math.sin(a) * r)), 6 * s.size, 5), 0.24 * s.size, camera, out);
      }
      s.strike.set(out);
    }
    s.strike.material.opacity = fade;
    if (fade > 0) SKY.bolt.value = Math.max(SKY.bolt.value, fade * 0.3 * Math.min(s.size, 3));
    s.ring.visible = ringK < 1;
    s.ring.position.copy(s.to).setY(s.to.y + 0.8);
    s.ring.scale.setScalar(3 + 62 * s.size * (1 - (1 - Math.min(ringK, 1)) ** 3));
    s.ring.material.opacity = Math.max(0, 1 - ringK) ** 2;
    if (ringK >= 1) { s.live = s.ring.visible = s.strike.visible = false; }
  };

  const self = {
    root, head: new THREE.Vector3(), focusY: 0, k: 1,
    start(player, heading, heightAt) {
      const k = self.k = FX.k; // skala terkunci saat mulai (kota 10x)
      root.scale.setScalar(SCALE * k); clouds.mesh.scale.setScalar(k);
      home.set(player.x + Math.sin(heading) * 86 * k, 0, player.z + Math.cos(heading) * 86 * k);
      cloudY = heightAt(home.x, home.z) + CLOUD * k;
      self.focusY = cloudY + 12 * k;
      home.y = cloudY - WAIST * SCALE * k;
      root.position.copy(home);
      root.rotation.y = heading + Math.PI; // menghadap pemain
      clouds.mesh.position.set(home.x, cloudY, home.z);
      clouds.mesh.rotation.y = heading + Math.PI;
      glow.uCloud.value = cloudY;
    },
    hide() {
      root.visible = arcs.visible = clouds.mesh.visible = false;
      for (const s of shots) s.live = s.core.visible = s.aura.visible = s.trail.visible = s.strike.visible = s.ring.visible = false;
      handLight.intensity = shotLight.intensity = 0;
    },
    // lempar: satu peluru raksasa ke sasaran (done dipanggil saat tiba) dan beberapa peluru kecil berpencar
    launch(target, done, heightAt) {
      const free = shots.filter(s => !s.live);
      free.slice(0, 6).forEach((s, i) => {
        s.from.copy(hand);
        s.to.copy(target);
        if (i) { s.to.x += rnd(-34, 34) * self.k; s.to.z += rnd(-34, 34) * self.k; s.to.y = heightAt(s.to.x, s.to.z); }
        Object.assign(s, { age: 0, wait: i ? 0.08 * i + rnd(0, 0.15) : 0, time: i ? rnd(1.1, 1.5) : 1.35, size: (i ? rnd(0.3, 0.45) : 1) * self.k, done: i ? null : done, hit: false, live: true, redraw: 0 });
      });
    },
    update(dt, time, age, camera) {
      sparks.update(time);
      shotLight.intensity = 0;
      for (const s of shots) fly(s, dt, camera);
      const s = zeusState(age);
      if (age === null) return;
      clouds.uniforms.hand.value.copy(hand);
      clouds.mesh.visible = true;
      clouds.uniforms.time.value = time;
      clouds.uniforms.power.value = THREE.MathUtils.smoothstep(age, 0, 2.5) * (1 - THREE.MathUtils.smoothstep(age, ZEUS.gone + 4, ZEUS.gone + 9));
      clouds.uniforms.glow.value = s.charge + s.rage * 0.2;
      root.visible = s.visible;
      arcs.visible = s.rage > 0.05;
      handLight.intensity = 0;
      if (!s.visible) return;
      glow.uTime.value = time;
      glow.uRage.value = s.rage;
      glow.uRoar.value = Math.max(s.roar, s.swing * 0.8); // mulut terbuka saat meraung dan melempar
      root.position.y = home.y - 1.95 * SCALE * self.k * (1 - s.rise); // muncul dari balik awan

      // napas, dada memutar mengikuti ayunan, kepala menunduk murka
      const breathe = Math.sin(time * 1.7) * 0.02, shake = s.roar * 0.035;
      B.spine.rotation.set(breathe - 0.1 * s.wind + 0.16 * s.swing, 0.15 * s.wind - 0.12 * s.swing, 0);
      B.chest.rotation.set(breathe + rnd(-shake, shake), 0.32 * s.wind - 0.3 * s.swing, -0.05 * s.wind);
      B.neck.rotation.set(0.08 * s.rage, -0.15 * s.wind, 0);
      B.head.rotation.set(0.2 * s.rage - 0.38 * s.roar + rnd(-shake, shake), -0.12 * s.wind + rnd(-shake, shake), rnd(-shake, shake));
      for (const [i, name] of ['cape1', 'cape2', 'cape3'].entries()) // jubah berkibar, makin ke bawah makin besar
        B[name].rotation.set(0.05 + Math.sin(time * 2.6 - i * 1.1) * (0.04 + 0.03 * i) + 0.05 * s.rage, 0, Math.sin(time * 1.9 - i) * 0.03);

      // campuran pose lengan: istirahat -> ancang-ancang -> lepas -> lanjutan
      upper.copy(POSE.rest[0]); fore.copy(POSE.rest[1]);
      for (const [name, k] of [['wind', s.wind], ['release', s.swing], ['follow', s.follow]]) {
        upper.lerp(POSE[name][0], k).normalize();
        fore.lerp(POSE[name][1], k).normalize();
      }
      parentQ.copy(B.spine.quaternion).multiply(B.chest.quaternion);
      upperQ.setFromUnitVectors(REST_UPPER, upper);
      foreQ.setFromUnitVectors(REST_FORE, fore);
      q.identity().slerp(upperQ, 0.3); // selangka menanggung sebagian putaran supaya bahu tidak kempis
      B.clavL.quaternion.copy(q);
      parentQ.multiply(q);
      B.armL.quaternion.copy(parentQ).invert().multiply(upperQ);
      B.foreL.quaternion.copy(upperQ).invert().multiply(foreQ);
      root.updateMatrixWorld(true);

      B.head.getWorldPosition(self.head);
      B.handL.getWorldPosition(hand);
      const flicker = 0.8 + 0.2 * Math.sin(time * 41) * Math.sin(time * 23);
      for (const eye of eyes) eye.scale.setScalar(0.085 * s.eyes * flicker);
      orb.scale.setScalar(s.charge * 0.55 * flicker);
      handLight.position.copy(hand);
      handLight.intensity = s.charge * 320 * flicker;

      // busur listrik di badan, tangan, dan mata
      if ((arcDue -= dt) <= 0) {
        arcDue = 0.05;
        const out = [];
        const spark = (from, spread, width, n) => {
          for (let i = 0; i < n; i++) {
            P.copy(from);
            Q.copy(from).add(W.set(rnd(-spread, spread), rnd(-spread, spread), rnd(-spread, spread)));
            ribbon(jagged(P.clone(), Q.clone(), spread * 0.3, 4), width, camera, out);
          }
        };
        spark(hand, 3 + 7 * s.charge, 0.09, Math.round(s.rage * 3 + s.charge * 10));
        for (const name of ['chest', 'armL', 'foreL', 'armR', 'handR']) if (Math.random() < s.rage * 0.7) spark(B[name].getWorldPosition(new THREE.Vector3()), 6, 0.07, 1);
        for (const eye of eyes) if (Math.random() < s.eyes * 0.6) spark(eye.getWorldPosition(new THREE.Vector3()), 1.4, 0.02, 1);
        arcs.set(out);
      }

    },
    hand
  };
  return self;
}
