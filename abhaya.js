// Abhaya Mudra: patung Buddha raksasa muncul dari awan putih berkilau matahari, lebur jadi cahaya, lalu sebuah tangan
// raksasa (mudra "jangan takut", telapak ke depan) terbentuk dari reruntuhan di tanah yang terbelah.
// "The Buddha statue in a mountain" oleh AshSkag (CC-BY-4.0): https://sketchfab.com/3d-models/the-buddha-statue-in-a-mountain-53d144d6c081439f9aa5dc1b753ce1ce
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildHand } from './hand.js';
import { makeParticles, puff } from './fx.js';
import { SKY, SUN_DIR } from './atmosphere.js';
import { ABHAYA, DISASTERS, abhayaStage, envelope } from './drive.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp } = THREE.MathUtils;
const STATUE = 46, HAND = 78;       // skala: patung ±156 m, tangan ±200 m dari lengan sampai ujung jari
const STATUE_AWAY = 290, HAND_AWAY = 165, CLOUD = 95;   // jarak dari pemain (m) dan tinggi lapisan awan di atas tanah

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

  const player = new THREE.Vector3(), site = new THREE.Vector3(), tower = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Vector3(), look = new THREE.Vector3(), cam = new THREE.Vector3();
  const self = { age: null, power: 0, cinema: 0, site, stage: null };
  let pending = false, cloudY = 0, burstDue = 0, hailDue = 0, dustDue = 0, flightDue = 0, moteDue = 0, theme = null;

  self.start = (at, loadedHeading) => {
    if (self.age !== null || pending) return;
    pending = true;
    player.set(at.x, heightAt(at.x, at.z), at.z);
    site.copy(player).addScaledVector(away, HAND_AWAY);
    site.y = heightAt(site.x, site.z);
    tower.copy(player).addScaledVector(away, STATUE_AWAY);
    tower.y = heightAt(tower.x, tower.z);
    cloudY = player.y + CLOUD;
    Promise.all([loadStatue(), preload?.()]).then(() => { pending = false; self.age = 0; self.power = 0; burstDue = hailDue = 0; onCue('start'); });
  };
  self.stop = () => { if (self.age !== null) { self.age = Math.max(self.age, ABHAYA.sink); quake.stop(); theme?.stop(3); } };

  self.update = (dt, time, camera) => {
    if (self.age === null) return;
    const before = self.age;
    self.age += dt;
    const age = self.age, s = abhayaStage(age), passed = t => before < t && age >= t;
    self.stage = s;
    self.power = envelope(age, DISASTERS.abhaya);
    self.cinema = smoothstep(age, 0.4, 3) * (1 - smoothstep(age, DISASTERS.abhaya - 4, DISASTERS.abhaya));
    if (passed(ABHAYA.rise)) onCue('rise');
    if (passed(ABHAYA.quake)) { quake.start(player, heading, HAND_AWAY); onCue('quake'); }
    if (passed(ABHAYA.build)) onCue('build');
    if (passed(ABHAYA.burst)) { onCue('burst', site); burstDue = 0; }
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
    statue.position.copy(tower).setY(cloudY - 0.25 * STATUE - (1 - s.statue) * 190);
    statue.rotation.y = Math.atan2(-away.x, -away.z);
    statueUniforms.uGlow.value = s.glow;
    statueUniforms.uDissolve.value = s.dissolve;
    statueUniforms.uCut.value = cloudY;
    statueUniforms.uTime.value = time;
    halo.visible = statue.visible;
    halo.position.copy(statue.position).addScaledVector(away, 30).setY(statue.position.y + 3.4 * STATUE);
    halo.scale.setScalar(110 + 150 * s.glow + 30 * Math.sin(time * 1.3));
    halo.material.opacity = 0.12 + 0.4 * s.glow;
    if (s.dissolve > 0 && s.dissolve < 1 && statue.visible) for (moteDue += dt * 900 * s.dissolve; moteDue >= 1; moteDue--) { // butiran cahaya naik dari patung
      P.copy(statue.position).add(V.set(rnd(-70, 70), rnd(10, 160), rnd(-60, 60)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, statue.rotation.y));
      motes.emit(P, V.set(rnd(-4, 4), rnd(10, 38), rnd(-4, 4)), rnd(2.5, 5), rnd(1.5, 4.5), 0.8, -1e3);
    }

    // tangan: terbentuk dari serpihan yang terbang masuk, tenggelam di akhir
    hand.visible = s.build > 0 && s.sink < 0.999;
    hand.position.set(site.x, site.y + 0.4 * HAND, site.z);
    hand.rotation.y = Math.atan2(-away.x, -away.z); // telapak menghadap pemain
    uniforms.uBuild.value = s.build;
    uniforms.uSink.value = s.sink;
    uniforms.uForge.value = s.forge;
    uniforms.uTime.value = time;
    glowLight.position.set(site.x, site.y + 70, site.z);
    glowLight.intensity = 5000 * s.forge * (1 + 0.15 * Math.sin(time * 3));

    // debu dan percikan saat serpihan menghantam tanah di sekitar tangan
    if (s.build > 0.02 && s.build < 1 && s.sink === 0) for (dustDue += dt * (8 + 60 * s.build); dustDue >= 1; dustDue--) {
      const a = Math.random() * 6.28, r = rnd(0, 70);
      P.set(site.x + Math.cos(a) * r, 0, site.z + Math.sin(a) * r);
      P.y = heightAt(P.x, P.z);
      dust.emit(P, V.set(rnd(-6, 6), rnd(6, 26), rnd(-6, 6)), rnd(2, 4.5), rnd(3, 9), 0.5, P.y - 6);
      if (Math.random() < 0.12) ember.emit(P, V.set(rnd(-8, 8), rnd(10, 36), rnd(-8, 8)), rnd(1.2, 2.6), rnd(0.5, 1.4), 0.45, P.y - 4);
    }
    // setelah hantaman: ledakan beruntun dan hujan puing
    if (age > ABHAYA.burst && age < ABHAYA.burst + 14) {
      for (burstDue += dt * 1.6; burstDue >= 1; burstDue--) {
        const a = Math.random() * 6.28, r = rnd(20, 130);
        weapons.explode(P.set(site.x + Math.cos(a) * r, 0, site.z + Math.sin(a) * r).setY(heightAt(site.x + Math.cos(a) * r, site.z + Math.sin(a) * r)), rnd(1.5, 2.6));
      }
      for (hailDue += dt * 2.2; hailDue >= 1; hailDue--) {
        const a = Math.random() * 6.28, r = rnd(30, 190);
        Q.set(site.x + Math.cos(a) * r, 0, site.z + Math.sin(a) * r);
        Q.y = heightAt(Q.x, Q.z);
        weapons.meteor(V.copy(Q).add(P.set(rnd(-60, 60), rnd(150, 230), rnd(-60, 60))), Q);
      }
    }
    // cincin kejut berlapis
    const after = age - ABHAYA.burst;
    rings.forEach((ring, i) => {
      const t = after - i * 0.45;
      ring.visible = t > 0 && t < 5;
      ring.position.set(site.x, site.y + 1, site.z);
      ring.scale.setScalar(Math.max(1, t * 150));
      ring.material.opacity = Math.max(0, 1 - t / 5) ** 2;
    });
    motes.update(time); ember.update(time);
  };

  const hide = () => { hand.visible = statue.visible = clouds.mesh.visible = halo.visible = false; glowLight.intensity = 0; for (const r of rings) r.visible = false; };

  // kamera: menatap patung, lalu lokasi tangan, lalu mundur melihat kehancuran
  self.frame = (camera, truck) => {
    if (self.age === null || self.cinema <= 0) return;
    const age = self.age, toHand = smoothstep(age, ABHAYA.fade - 4, ABHAYA.build + 2), pull = smoothstep(age, ABHAYA.burst - 1, ABHAYA.burst + 5);
    cam.copy(truck.position).addScaledVector(away, -(18 + 16 * pull)).setY(truck.position.y + 8 + 12 * pull);
    look.copy(tower).setY(cloudY + 78);
    look.lerp(V.copy(site).setY(site.y + 60), toHand);
    camera.getWorldDirection(Q).multiplyScalar(40).add(camera.position);
    camera.position.lerp(cam, self.cinema);
    camera.lookAt(Q.lerp(look, self.cinema));
    camera.fov += (lerp(68, 78, pull) - camera.fov) * self.cinema;
  };
  return self;
}
