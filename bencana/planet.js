// Planet raksasa mendekat pelan, menghantam di cakrawala, lalu tanah pecah jadi bongkahan yang beterbangan
// sampai tinggal galaksi Bimasakti; kemudian waktu diputar mundur. Dilihat dari posisi truk.
// Semua gerak adalah fungsi murni dari T, jadi mundur cukup dengan mengecilkan T.
import * as THREE from 'three';
import { bertekstur } from '../inti/foto.js';
import { fractured, planetMaterial, milkyWay } from './cosmos.js';
import { DISASTERS, PLANET, planetTime, FX } from '../inti/drive.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const RADIUS = 200, AHEAD = 360, FAR = 420, WAVE = 92; // m, m, m, m/detik

// seluruh peta dibelah jadi bongkahan tebal tak beraturan yang pas menutupi tanah asli
function slabs(heightAt, normalMap) {
  const N = 38, size = 600 / N, SEG = 4, DEPTH = 14;
  const corner = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => new THREE.Vector2(
    -300 + i * size + (i && i < N ? rnd(-0.36, 0.36) * size : 0), -300 + j * size + (j && j < N ? rnd(-0.36, 0.36) * size : 0))));
  const position = [], centre = [], seed = [], rock = [], uv = [], color = [];
  const sand = new THREE.Color(0xd98d4e), stone = new THREE.Color(0x3a1c12), a = new THREE.Vector2(), b = new THREE.Vector2();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const q = [corner[i][j], corner[i + 1][j], corner[i + 1][j + 1], corner[i][j + 1]];
    const mid = q.reduce((s, p) => s.add(p), new THREE.Vector2()).multiplyScalar(0.25);
    const c = [mid.x, heightAt(mid.x, mid.y) - DEPTH * 0.3, mid.y], r = [Math.random(), Math.random(), Math.random(), Math.random()];
    const at = (u, v) => a.lerpVectors(q[0], q[1], u).lerp(b.lerpVectors(q[3], q[2], u), v).clone();
    const push = (p, drop, kind) => {
      position.push(p.x, heightAt(p.x, p.y) - drop, p.y); centre.push(...c); seed.push(...r); rock.push(kind); uv.push(p.x / 600, -p.y / 600);
      color.push(...(kind ? stone : sand).toArray());
    };
    const grid = Array.from({ length: SEG + 1 }, (_, x) => Array.from({ length: SEG + 1 }, (_, y) => at(x / SEG, y / SEG)));
    for (let x = 0; x < SEG; x++) for (let y = 0; y < SEG; y++)
      for (const [dx, dy] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) push(grid[x + dx][y + dy], 0, 0);
    const rim = [...grid.map(col => col[0]), ...grid[SEG].slice(1), ...grid.map(col => col[SEG]).reverse().slice(1), ...grid[0].slice().reverse().slice(1)];
    const tip = () => push(mid, DEPTH * (1 + r[0]), 1); // bawahnya meruncing seperti pulau batu
    for (let k = 0; k < rim.length - 1; k++) {
      const p = rim[k], n = rim[k + 1];
      push(p, 0, 1); push(n, 0, 1); push(n, DEPTH * 0.45, 1);
      push(p, 0, 1); push(n, DEPTH * 0.45, 1); push(p, DEPTH * 0.45, 1);
      push(p, DEPTH * 0.45, 1); push(n, DEPTH * 0.45, 1); tip();
    }
  }
  const geo = new THREE.BufferGeometry();
  for (const [name, data, n] of [['position', position, 3], ['centre', centre, 3], ['seed', seed, 4], ['rock', rock, 1], ['uv', uv, 2], ['color', color, 3]])
    geo.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
  geo.computeVertexNormals();
  const uniforms = { since: { value: -1 }, fade: { value: 0 }, contact: { value: new THREE.Vector3() } };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, normalMap, normalScale: new THREE.Vector2(0.45, 0.45), side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 centre; attribute vec4 seed; attribute float rock; uniform float since, fade; uniform vec3 contact;
      varying float vRock, vHot; varying vec3 vAt;
      vec3 spin(vec3 p, vec3 axis, float a){ return p * cos(a) + cross(axis, p) * sin(a) + axis * dot(axis, p) * (1. - cos(a)); }
      float local(){ return since - distance(centre.xz, contact.xz) / ${WAVE.toFixed(1)} - seed.x * .5; }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      { float t = max(local(), 0.); objectNormal = spin(objectNormal, normalize(seed.yzw - .5), t * (seed.x - .5) * 1.3); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        float l = local(), t = max(l, 0.);
        vec3 outward = vec3(centre.x - contact.x, 0., centre.z - contact.z); outward /= max(length(outward), 1.);
        vec3 piece = spin(position - centre, normalize(seed.yzw - .5), t * (seed.x - .5) * 1.3) * (1. - fade);
        float kick = 1. - exp(-t * 2.5);
        transformed = centre + piece + outward * t * (7. + 16. * seed.y) + vec3(0., kick * (3. + 15. * seed.z * seed.z) + t * t * (.3 + 1.2 * seed.w), 0.);
        vRock = rock; vHot = smoothstep(-.7, 0., l) * exp(-t / 3.5); vAt = position;
      }`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying float vRock, vHot; varying vec3 vAt; uniform float since;
      float rh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + 1.), f.x), f.y); }`)
      // bongkahan yang melintas tepat di depan kamera tidak digambar, supaya pandangan tidak tertutup
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (since > 0. && length(vViewPosition) < 30.) discard;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // urat lava tak beraturan di sisi batu yang pecah
      float n1 = rn(vec2(vAt.x + vAt.z, vAt.y * 1.6) * .28), n2 = rn(vec2(vAt.x - vAt.z, vAt.y) * .9 + 7.);
      float seam = 1. - smoothstep(0., .05, abs(n1 * .75 + n2 * .25 - .5));
      totalEmissiveRadiance += vec3(4., .8, .05) * vHot * vRock * (.04 + seam * 1.3);`);
  };
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { mesh, uniforms };
}

export function makePlanet({ scene, heightAt, weapons, ground, world, onCue }) {
  const dir = new THREE.Vector3(), toward = new THREE.Vector3(), forward = new THREE.Vector3();
  const start = new THREE.Vector3(), end = new THREE.Vector3(), contact = new THREE.Vector3(), eye = new THREE.Vector3();
  const hitDir = new THREE.Vector3(0, -1, 0);
  const material = planetMaterial(hitDir);
  const ball = new THREE.Mesh(fractured(1, 130, 40, 0.55), material);
  const slab = slabs(heightAt, ground.children[0].material.normalMap);
  const galaxy = milkyWay();

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#fff'); grad.addColorStop(0.18, '#ffd9a0'); grad.addColorStop(0.5, '#ff5a1466'); grad.addColorStop(1, '#0000');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  // kubah gelombang kejut yang membesar dari titik tabrak
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, uniforms: { strength: { value: 0 } },
    vertexShader: 'varying vec3 n, e; void main(){ vec4 w = modelMatrix * vec4(position, 1.); n = normalize(mat3(modelMatrix) * normal); e = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float strength; varying vec3 n, e; void main(){ float rim = pow(1. - abs(dot(normalize(n), normalize(e))), 2.5); gl_FragColor = vec4(vec3(2.6, 1.1, .35) * rim * strength, 1.); }'
  }));
  // batu-batu yang kehilangan gravitasi
  const COUNT = 260, floaters = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), bertekstur(new THREE.MeshStandardMaterial({ color: 0x70412c, roughness: 1, flatShading: true }), 'batu'), COUNT);
  const rocks = Array.from({ length: COUNT }, () => ({ x: 0, z: 0, y: 0, size: 1, rise: 1, spin: 0, delay: 0 }));
  for (const m of [ball, fire, dome, floaters, galaxy]) { m.frustumCulled = false; m.visible = false; }
  for (const m of [ball, fire, dome, floaters, galaxy]) m.layers.set(1);
  scene.add(ball, slab.mesh, fire, dome, floaters, galaxy);

  const dummy = new THREE.Object3D(), from = new THREE.Vector3(), to = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3();
  // cinema = 0..1 seberapa kamera diambil alih; space = 0..1 langit sudah jadi galaksi; broken = tanah sudah pecah
  const self = { age: null, T: 0, power: 0, cinema: 0, space: 0, rewind: false, broken: false };
  let due = 0, k = 1; // k = skala bencana, terkunci saat mulai (kota 10x)

  const show = on => { ball.visible = floaters.visible = on; if (!on) slab.mesh.visible = fire.visible = dome.visible = galaxy.visible = false; };
  const ruined = on => { if (self.broken === on) return; self.broken = on; ground.visible = !on; for (const o of world) o.visible = !on; };

  self.start = (player, heading) => {
    self.age = 0; self.T = 0; k = self.k = FX.k;
    forward.set(Math.sin(heading), 0, Math.cos(heading));
    eye.set(player.x, heightAt(player.x, player.z) + 7, player.z);
    contact.copy(eye).addScaledVector(forward, AHEAD * k);
    contact.y = heightAt(contact.x, contact.z);
    end.copy(contact).setY(contact.y + RADIUS * k * 0.55).sub(eye);
    start.copy(forward).multiplyScalar(0.8).setY(0.6).normalize();
    slab.uniforms.contact.value.copy(contact);
    galaxy.quaternion.setFromUnitVectors(new THREE.Vector3(-0.35, -0.05, -0.93).normalize(), P.copy(forward).setY(0.45).normalize());
    for (const c of rocks) {
      const a = Math.random() * 6.28, r = rnd(10, 130) * k;
      c.x = player.x + Math.cos(a) * r; c.z = player.z + Math.sin(a) * r; c.y = heightAt(c.x, c.z);
      c.size = (0.3 + Math.random() ** 3 * 3.5) * k; c.rise = rnd(8, 60) * k; c.spin = rnd(-1.2, 1.2); c.delay = rnd(0, 0.3);
    }
    show(true);
    onCue('approach');
  };
  // dihentikan di tengah jalan: langsung putar mundur dari keadaan sekarang
  self.stop = () => {
    if (self.age === null || self.age >= PLANET.rewind) return;
    const left = clamp(1 - self.T / PLANET.rewind, 0, 1);
    self.age = PLANET.rewind + (0.5 - Math.sin(Math.asin(1 - 2 * left) / 3)) * (PLANET.end - PLANET.rewind);
    onCue('rewind');
  };

  // seberapa jauh bongkahan di titik (x, z) sudah terbang; dipakai truk dan drone
  self.lift = (x, z, out) => {
    const since = self.age === null ? -1 : self.T - PLANET.hit;
    const t = Math.max(0, since - Math.hypot(x - contact.x, z - contact.z) / (WAVE * k) - 0.25);
    const away = Math.hypot(x - contact.x, z - contact.z) || 1;
    out.set((x - contact.x) / away * t * 5 * k, ((1 - Math.exp(-t * 2.5)) * 9 + t * t * 1.2) * k, (z - contact.z) / away * t * 5 * k);
    return t;
  };
  self.shrink = () => self.age === null ? 1 : 1 - smoothstep(self.T, PLANET.galaxy - 3.5, PLANET.galaxy + 2.5);

  self.update = (dt, time, player) => {
    if (self.age === null) return;
    const before = self.age, was = self.T;
    self.age += dt;
    const phase = planetTime(self.age), T = self.T = phase.T;
    self.rewind = phase.rewind;
    const passed = t => !self.rewind && was < t && T >= t;
    if (passed(PLANET.hit - 6)) onCue('near');
    if (passed(PLANET.hit)) onCue('impact');
    if (passed(PLANET.hit + 3.9)) onCue('wave');
    if (passed(PLANET.galaxy + 1)) onCue('silence');
    if (before < PLANET.rewind && self.age >= PLANET.rewind) onCue('rewind');
    self.power = smoothstep(self.age, 0, 3) * (1 - smoothstep(self.age, PLANET.end - 3, PLANET.end));
    self.cinema = smoothstep(self.age, 0.3, 3.5) * (1 - smoothstep(self.age, PLANET.end - 2, PLANET.end));
    self.space = smoothstep(T, PLANET.galaxy - 5, PLANET.galaxy + 2);

    // planet: jarak sebenarnya menyusut pelan; di layar diskalakan supaya tetap di dalam kubah langit
    const near = clamp(T / PLANET.hit, 0, 1), since = T - PLANET.hit;
    const hitDistance = end.length(), distance = since < 0 ? Math.exp(lerp(Math.log(3200 * k), Math.log(hitDistance), near)) : hitDistance - 34 * k * (1 - Math.exp(-since / 2));
    dir.copy(start).lerp(toward.copy(end).normalize(), smoothstep(near, 0.25, 1)).normalize();
    const shown = Math.min(distance, FAR * k);
    ball.position.copy(eye).addScaledVector(dir, shown);
    ball.scale.setScalar(RADIUS * k * shown / distance);
    ball.rotation.set(0, Math.min(T, PLANET.hit) * 0.05, 0);
    ball.updateMatrixWorld();
    hitDir.copy(contact).sub(ball.position).normalize().applyQuaternion(ball.quaternion.clone().invert());
    material.uniforms.since.value = since;
    material.uniforms.clock.value = T;
    material.uniforms.warn.value = smoothstep(near, 0.55, 1);
    material.uniforms.fade.value = smoothstep(T, PLANET.galaxy - 2, PLANET.galaxy + 2);
    ball.visible = material.uniforms.fade.value < 0.999;

    // ledakan di titik tabrak
    const after = Math.max(since, 0);
    fire.visible = since > -0.2 && self.space < 1;
    fire.position.copy(contact).setY(contact.y + (20 + after * 9) * k);
    fire.scale.setScalar((40 + 230 * (1 - Math.exp(-after * 0.9))) * k);
    fire.material.opacity = 0.55 * smoothstep(since, -0.2, 0.05) * Math.exp(-after / 4) * (1 - self.space);
    dome.visible = since > 0 && since < 7;
    dome.position.copy(contact);
    dome.scale.setScalar(Math.max(1, after * WAVE * k));
    dome.material.uniforms.strength.value = Math.exp(-after / 2.6) * smoothstep(since, 0, 0.2);

    // tanah diganti bongkahan tepat saat menghantam (tertutup kilat)
    ruined(since >= 0);
    slab.mesh.visible = since >= 0 && self.shrink() > 0;
    slab.uniforms.since.value = since;
    slab.uniforms.fade.value = 1 - self.shrink();

    galaxy.visible = self.space > 0;
    galaxy.material.uniforms.opacity.value = self.space;
    galaxy.position.copy(eye);

    rocks.forEach((c, i) => {
      const k = smoothstep(near - c.delay, 0.3, 0.7);
      self.lift(c.x, c.z, P);
      dummy.position.set(c.x, c.y + k * c.rise + Math.sin(T * 1.7 + i) * k, c.z).add(P);
      dummy.rotation.set(T * c.spin, T * c.spin * 0.6, 0);
      dummy.scale.setScalar(c.size * Math.min(1, k * 4) * self.shrink() * (1 - 0.65 * smoothstep(since, 0, 3))); // setelah hantaman tinggal kerikil
      dummy.updateMatrix();
      floaters.setMatrixAt(i, dummy.matrix);
    });
    floaters.instanceMatrix.needsUpdate = true;
    if (!self.rewind && T > 11 && T < PLANET.hit) for (due += dt * 7; due >= 1; due--) { // pecahan menghujani gurun
      const a = Math.random() * 6.28, r = rnd(22, 180) * k;
      to.set(player.x + Math.cos(a) * r, 0, player.z + Math.sin(a) * r);
      to.y = heightAt(to.x, to.z);
      weapons.meteor(from.copy(to).addScaledVector(dir, rnd(200, 300)).setY(to.y + rnd(130, 220)), to);
    }
    if (self.age >= DISASTERS.planet) { self.age = null; self.T = self.power = self.cinema = self.space = 0; self.rewind = false; ruined(false); show(false); }
  };

  // kamera: diam di belakang posisi awal, menatap planet, lalu mundur melihat dunia pecah, lalu menatap galaksi
  self.frame = (camera, truck, calm) => {
    if (self.age === null || self.cinema <= 0) return;
    const T = self.T, away = smoothstep(T, PLANET.hit + 0.5, PLANET.hit + 6), gaze = smoothstep(T, PLANET.galaxy - 2, PLANET.galaxy + 4);
    P.copy(eye).addScaledVector(forward, (-16 - 34 * away) * k);
    P.y = eye.y + (2 + 52 * away) * k;
    // sasaran pandang: planet -> titik tabrak -> truk yang terangkat -> galaksi
    Q.copy(ball.position).lerp(to.copy(contact).setY(contact.y + 55 * k), smoothstep(T, PLANET.hit - 2, PLANET.hit + 0.5));
    Q.lerp(to.copy(truck.position).addScaledVector(forward, 45 * k).setY(truck.position.y + 14 * k), away);
    Q.lerp(to.copy(P).addScaledVector(forward, 100 * k).setY(P.y + 45 * k), gaze);
    from.copy(Q).sub(P).normalize();
    from.y = Math.min(from.y, 0.5); // planet tetap di atas, truk tetap di bingkai
    if (T < PLANET.hit - 2) from.y = Math.min(from.y, 0.3);
    Q.copy(P).addScaledVector(from.normalize(), 40 * k);
    const jolt = calm || T < PLANET.hit ? 0 : 2.4 * Math.exp(-(T - PLANET.hit) / 2.5) * (1 - gaze);
    camera.getWorldDirection(to).multiplyScalar(40).add(camera.position);
    camera.position.lerp(P, self.cinema);
    camera.position.x += rnd(-jolt, jolt); camera.position.y += rnd(-jolt, jolt);
    camera.lookAt(to.lerp(Q, self.cinema));
    camera.fov += (74 - camera.fov) * self.cinema;
  };
  return self;
}
