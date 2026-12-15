// Gipsy Danger: jalan, lari, membidik dua tangan, lepas landas dan terbang ala Iron Man, terpental jadi ragdoll lalu bangkit.
// Model sudah punya rangka Valve Biped (95 tulang). Geraknya dibuat di sini dari pose kunci (dicocokkan ke video referensi) dan siklus
// langkah; rig.js menghaluskannya dengan pegas per sendi + IK, ragdoll.js mengurus fisika saat terpental.
// "Gipsy Danger/Pacific Rim" oleh Elite Big Speakerman (CC-BY-4.0): https://sketchfab.com/3d-models/gipsy-dangerpacific-rim-efcc74441fe148ac9f2c5e56b2ed7455
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeFlame, makeParticles } from './fx.js';
import { makeRig, makeSprings, pose, blend, clip, C, HIP, ANKLE } from './rig.js';
import { makeBody } from './ragdoll.js';
import { LIMIT } from './drive.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const S = 0.2;                       // skala: tinggi ±13,5 m
const BRACE = 3.1, GETUP = 3.3, WINDUP = 0.65;      // detik: mengumpulkan tenaga sebelum melesat, bangkit setelah terpental
const UP = new THREE.Vector3(0, 1, 0), Z_AXIS = new THREE.Vector3(0, 0, 1);
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const turnTo = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---- pose kunci (satuan model, lihat rig.js) ----
const STAND = pose();
// lepas landas, video 32-37 dtk: berdiri tegap -> satu kaki mundur -> merendah seperti pelari di garis start, siku melebar, gemetar -> melesat
const POWER = pose({ hy: -2, sp: -0.06, np: 0.05, cu: 0.1, u: [0.46, -0.88, -0.12], f: [0.2, -0.96, 0.12], curl: 0.15, hp: 0.3, a: [7, ANKLE, 1] });
const LUNGE = pose({ hy: -7, hz: 0, bp: 0.3, sp: 0.38, np: -0.4, cu: 0.3, u: [0.7, -0.67, 0.2], f: [0.16, -0.82, 0.54], curl: 0.1, hp: 0.5, R: { a: [7, ANKLE, 9], kn: 0.25 }, L: { a: [7.5, 9.6, -16], tp: 0.75, kn: 0.2 } });
const DEEP = pose({ hy: -10.5, hz: 1, bp: 0.44, sp: 0.55, np: -0.62, cu: 0.55, u: [0.84, -0.5, 0.18], f: [0.16, -0.7, 0.68], curl: 0.05, hp: 0.7, R: { a: [7.4, ANKLE, 11], kn: 0.3 }, L: { a: [8, 11, -20], tp: 0.9, kn: 0.25 } });
const COIL = pose({ hy: -14, hz: 0, bp: 0.6, sp: 0.62, np: -0.7, cu: 0.6, u: [0.76, -0.62, 0.02], f: [0.28, -0.82, 0.46], curl: 0.05, hp: 0.8, R: { a: [7.4, ANKLE, 11], kn: 0.3 }, L: { a: [8, 11.6, -20], tp: 0.95, kn: 0.25 } });
const BRACE_KEYS = [[0, STAND], [0.5, POWER], [1.35, LUNGE], [2.65, DEEP], [BRACE, COIL]];
// melesat: kaki menendang lurus, lengan menyapu ke belakang, satu lutut tertinggal menekuk lalu menyusul lurus
const KICK = pose({ air: 1, bp: 0.8, sp: -0.05, np: -0.5, cu: 0.2, u: [0.62, -0.62, -0.5], f: [0.45, -0.72, -0.55], curl: 0.1, hp: 0.6, R: { a: [5, 7, -5], tp: 1.1 }, L: { a: [5.5, 5.6, -4], tp: 1.2 } });
const SOAR = pose({ air: 1, bp: 1.15, sp: -0.24, np: -0.7, u: [0.8, -0.5, -0.36], f: [0.66, -0.7, -0.28], curl: 0.1, hp: 0.4, R: { a: [4.5, 19, -11], tp: 1.1, kn: 0.15 }, L: { a: [3.4, 6, -3], tp: 1.2 } });
// terbang: melayang (telapak menahan ke bawah), melaju (lengan terentang menyapu, video 37-39), turbo (anak panah, video 40-47)
const HOVER = pose({ air: 1, bp: 0.06, sp: 0.1, np: 0.05, cu: 0.12, u: [0.56, -0.8, 0.12], f: [0.42, -0.8, 0.42], curl: 0.08, hp: 0.95, R: { a: [5.8, 8, 1], tp: 0.6, kn: 0.15 }, L: { a: [5.4, 12, -5], tp: 0.9, kn: 0.15 } });
const CRUISE = pose({ air: 1, sp: -0.26, np: -0.78, cu: 0.1, u: [0.88, -0.4, -0.24], f: [0.74, -0.64, -0.2], curl: 0.08, hp: 0.45, R: { a: [4, 5.2, -2.5], tp: 1.15 }, L: { a: [3.6, 6.4, -4], tp: 1.2 } });
const DART = pose({ air: 1, sp: -0.16, np: -0.92, cu: -0.1, cf: -0.2, u: [0.36, -0.9, -0.24], f: [0.24, -0.95, -0.2], curl: 0.1, hp: 0.15, a: [2.9, 4.6, -1.5], tp: 1.25 });
// mengeden di udara sebelum turbo: badan meringkuk, lutut ditarik, siku melebar, tangan mengepal
const CHARGE = pose({ air: 1, hy: -2, bp: 0.72, sp: 0.6, np: -0.75, cu: 0.6, u: [0.86, -0.46, -0.1], f: [0.06, -0.62, 0.78], curl: 1.35, hp: 0, R: { a: [6, 21, 5], tp: 0.7, kn: 0.35 }, L: { a: [6, 17, -7], tp: 1.1, kn: 0.3 } });
const FLARE = pose({ air: 0.9, bp: -0.16, sp: 0.2, np: 0.35, cu: 0.15, u: [0.8, -0.5, 0.2], f: [0.6, -0.6, 0.5], curl: 0.05, hp: 0.9, R: { a: [6.5, 11, 8], tp: 0.1, kn: 0.2 }, L: { a: [6.5, 9, 2], tp: 0.5, kn: 0.2 } });
// mendarat satu lutut, tinju ke tanah
const SLAM = pose({ hy: -23, hz: -2, bp: 0.5, sp: 0.62, np: -0.25, R: { a: [8, ANKLE, 11], kn: 0.35, u: [0.2, -0.75, 0.62], f: [-0.05, -0.95, 0.3], curl: 1.3 }, L: { a: [8, 8.5, -13], tp: 1, kn: 0.2, u: [0.78, -0.3, -0.55], f: [0.6, -0.1, -0.8], curl: 0.2 } });
const RISE = pose({ hy: -9, bp: 0.22, sp: 0.36, np: -0.2, R: { a: [7, ANKLE, 6], u: [0.35, -0.9, 0.2], f: [0.1, -0.85, 0.5], curl: 1 }, L: { a: [7, ANKLE, -6], tp: 0.2, u: [0.4, -0.9, -0.1] } });
const TOUCH_KEYS = [[0, SLAM], [0.75, SLAM], [1.35, RISE], [2, STAND]];
// kuda-kuda menembak: kaki kiri di depan, badan menyerong, bahu naik, bungkuk sedikit; lengan diatur bidikan
const GUN = pose({ hy: -8.5, hz: 1, bp: 0.2, by: -0.3, sp: 0.22, sy: -0.38, np: -0.16, ny: 0.62, cu: 0.42, curl: 0.2, R: { a: [10, ANKLE, -13], ty: 0.75, kn: 0.35, curl: 1.3, cf: 0.3 }, L: { a: [7, ANKLE, 13], ty: 0.1, kn: 0.2, curl: 0.95, cf: 0.85 } });
const GUN_AIR = pose({ air: 1, by: -0.2, sy: -0.4, ny: 0.55, cu: 0.35, curl: 0.2, R: { curl: 1.3, cf: 0.3 }, L: { curl: 0.95, cf: 0.85 } });
// bangkit dari telungkup dan dari telentang
const PUSHUP = pose({ hy: -28, bp: 1.12, sp: -0.1, np: -0.5, cu: 0.3, u: [0.5, -0.25, 0.83], f: [0.02, -0.08, 1], curl: 0, hp: 0.9, R: { a: [6, 8, -22], tp: 1 }, L: { a: [6, 8, -27], tp: 1.1 } });
const KNEEL = pose({ hy: -20, bp: 0.72, sp: 0.4, np: -0.35, R: { a: [8, ANKLE, 11], kn: 0.3, u: [0.35, -0.6, 0.7], f: [0, -0.8, 0.6], curl: 0.9 }, L: { a: [7, 8.5, -15], tp: 1, u: [0.5, -0.82, 0.3], f: [0.1, -0.9, 0.4] } });
const SITUP = pose({ hy: -33, bp: -0.5, sp: 0.55, np: 0.35, cu: 0.3, u: [0.5, -0.7, -0.55], f: [0.35, -0.8, -0.5], curl: 0, hp: 0.9, R: { a: [8, ANKLE, 17], kn: 0.3 }, L: { a: [8, ANKLE, 23], kn: 0.3 } });
const SQUAT = pose({ hy: -23, hz: 2, bp: 0.6, sp: 0.45, np: -0.3, R: { a: [8, ANKLE, 7], kn: 0.4, u: [0.4, -0.55, 0.72], f: [0.05, -0.75, 0.65] }, L: { a: [8, ANKLE, 3], kn: 0.4, u: [0.5, -0.6, 0.5], f: [0.1, -0.6, 0.8] } });
const DAZED = pose({ hy: -5, bp: 0.2, sp: 0.42, np: 0.4, u: [0.34, -0.93, 0.1], f: [0.1, -0.95, 0.3], R: { a: [8, ANKLE, 4] }, L: { a: [7.5, ANKLE, -4] } });

export async function loadJaeger(url, { scene, heightAt, waterAt, weapons, dust, onCue }) {
  const { scene: model } = await new GLTFLoader().loadAsync(url);
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } });
  const rig = makeRig(model), springs = makeSprings(), { R, L } = rig;

  // ---- susunan: root (di tanah, menghadap heading) > lean (pinggul, miring badan) > model ----
  const root = new THREE.Group(), lean = new THREE.Group();
  root.scale.setScalar(S);
  lean.position.y = HIP;
  model.position.y = -HIP;
  lean.add(model); root.add(lean);
  root.visible = false;
  scene.add(root);

  // ---- api, asap, cahaya ----
  const hot = new THREE.Color(3.6, 2.6, 1.6), cool = new THREE.Color(2.2, 0.7, 0.1);
  const nozzles = [['hand', R.fore, R.wrist], ['hand', L.fore, L.wrist], ['foot', R.calf, R.sole], ['foot', L.calf, L.sole]].map(([kind, from, to]) => { // api putih-panas di pangkal, jingga di ujung (bukan biru seperti api NOS truk)
    const flame = makeFlame(2.2), pos = flame.geometry.attributes.position, col = flame.geometry.attributes.color, c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const t = pos.getY(i) / 2.2; c.copy(hot).lerp(cool, Math.min(1, t * 1.8)).multiplyScalar(1 - t * t); col.setXYZ(i, c.r, c.g, c.b); }
    scene.add(flame); return { kind, from, to, flame, power: 0, dir: new THREE.Vector3(0, -1, 0) };
  });
  const sparks = makeParticles({ max: 3200, color: 0xffa458, drag: 0.5, gravity: -5, fire: true });
  const smoke = makeParticles({ max: 2200, color: 0x6b5a4a, drag: 0.9, gravity: 1.6, grow: 6, swirl: 0.7 });
  scene.add(sparks.mesh, smoke.mesh);
  const light = new THREE.PointLight(0xff9a40, 0, 220, 1);
  scene.add(light);
  const additive = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const fireball = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), additive(new THREE.Color(9, 5, 1.6)));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96).rotateX(-Math.PI / 2), additive(new THREE.Color(5, 3, 1.3)));
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.8, 1, 24, 1, true), additive(new THREE.Color(3.4, 2.2, 0.9)));
  for (const m of [fireball, ring, column]) { m.visible = false; m.layers.set(1); m.frustumCulled = false; scene.add(m); }

  // ---- keadaan ----
  // host skill (lihat skill.js): rig, ukuran, hentakan pegas, slot skill
  const self = { rig, hip: HIP, scale: S, skill: null, kick: o => springs.kick(o), root, active: false, mode: 'hidden', heading: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, power: 0, boost: 0, charge: 0, punch: 0, aim: 0, bank: 0, focus: new THREE.Vector3(), target: new THREE.Vector3() };
  let yawRate = 0, phase = 0, walkV = 0, boostK = 0, windup = 0, boom = -9, thrustLoop = null, recoil = 0, aimHold = 0, aimAge = 0, speedWas = 0, surge = 0;
  const queue = [], done = new Set(), steps = [0, 0], want = pose(), tmp = pose(), from = pose(), aimDir = new THREE.Vector3(0, 0, 1);
  const P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4();
  const floorAt = (x, z) => Math.max(heightAt(x, z), waterAt(x, z));
  const to = mode => { self.mode = mode; self.t = 0; done.clear(); springs.cut = true; };
  const once = (key, when) => when && !done.has(key) && done.add(key);
  const airborne = () => self.mode === 'launch' || self.mode === 'fly' || self.mode === 'land';

  self.enter = (x, z, heading) => {
    self.active = true; root.visible = true;
    if (self.mode !== 'hidden') return; // sudah ada di gurun (mungkin sedang tergeletak): tinggal ambil kendali
    Object.assign(self, { x, z, heading, y: floorAt(x, z), vx: 0, vy: 0, vz: 0 });
    springs.x.set(STAND); springs.v.fill(0);
    to('stand');
  };
  self.leave = () => { if (self.mode === 'stand' && !self.skill?.busy) self.active = false; };
  self.equip = skill => { self.skill = skill; return self; };
  self.takeoff = () => { if (self.mode === 'stand') { to('brace'); onCue('prep'); } };

  // ---- menembak: angkat lengan dan bidik dulu, baru peluru keluar dari kepalan kanan ----
  self.canFire = () => self.mode === 'stand' || self.mode === 'fly';
  self.fire = (goal, options) => { if (!self.canFire() || queue.length > 2) return; self.target.copy(goal); queue.push(options); aimHold = 1.7; };
  const shootNow = () => {
    R.wrist.getWorldPosition(P); R.fore.getWorldPosition(V);
    D.copy(P).sub(V).normalize();
    P.addScaledVector(D, 1.5);
    const shot = queue[0];
    if (!weapons.shoot(P.clone(), self.target.clone(), { ...shot, size: 2.2 })) return; // masih mengisi: coba lagi frame berikutnya
    queue.shift();
    recoil = shot.nuke ? 1.6 : 1;
    springs.kick({ hz: -46 * recoil, sp: -2.6 * recoil, hy: -18 * recoil, bp: -0.9 * recoil, np: 1.6 * recoil });
    for (let i = 0; i < 46; i++) sparks.emit(P, V.copy(D).multiplyScalar(rnd(6, 46)).add(N.set(rnd(-7, 7), rnd(-7, 7), rnd(-7, 7))), rnd(0.12, 0.45), rnd(0.5, 1.8), 1, -1e3);
    for (let i = 0; i < 16; i++) smoke.emit(P, V.copy(D).multiplyScalar(rnd(2, 14)).add(N.set(rnd(-3, 3), rnd(-1, 4), rnd(-3, 3))), rnd(0.8, 1.8), rnd(0.8, 1.8), 0.4, -1e3);
    flashAt.copy(P); muzzle = 1;
    onCue('shot', shot.nuke);
  };
  const flashAt = new THREE.Vector3();
  let muzzle = 0;

  // ---- efek ----
  const jet = (dt, n, ground) => { // api + percikan + asap dari satu nosel, searah lengan bawah / betisnya
    n.flame.visible = n.power > 0.02;
    if (!n.flame.visible) return;
    const foot = n.kind === 'foot', len = (foot ? 13 : 7) * n.power * (0.88 + Math.random() * 0.24) * (1 + 2.4 * boostK), wide = (foot ? 3 : 2) * (0.45 + n.power * 0.5) * (1 + 0.7 * boostK);
    n.to.getWorldPosition(P);
    n.dir.copy(P).sub(n.from.getWorldPosition(V)).normalize();
    n.flame.position.copy(P);
    n.flame.quaternion.setFromUnitVectors(UP, n.dir);
    n.flame.scale.set(wide, len / 2.2, wide);
    n.flame.material.color.setRGB(lerp(1, 0.3, boostK), lerp(1, 1.1, boostK), lerp(1, 4.5, boostK)); // turbo: api membiru seperti di video
    for (let i = Math.floor(dt * (foot ? 120 : 50) * n.power * (1 + 3 * boostK) + Math.random()); i > 0; i--) {
      V.copy(n.dir).multiplyScalar(rnd(14, 40) * n.power).add(N.set(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)));
      sparks.emit(P, V, rnd(0.2, 0.7), rnd(0.5, 1.5) * (0.6 + n.power), 0.8, -1e3);
    }
    if (!foot) return;
    for (let i = Math.floor(dt * 40 * n.power + Math.random()); i > 0; i--) {
      V.copy(n.dir).multiplyScalar(rnd(8, 20) * n.power).add(N.set(rnd(-2, 2), rnd(-1, 2), rnd(-2, 2)));
      smoke.emit(N.copy(P).addScaledVector(n.dir, 4), V, rnd(1.2, 2.6), rnd(1.2, 2.6), 0.28, -1e3);
    }
    const above = P.y - ground; // jet yang menghantam tanah: pasir menyembur ke samping
    if (n.dir.y < -0.4 && above < 30) for (let i = Math.floor(dt * (self.mode === 'brace' ? 22 : 130) * n.power * (1 - above / 30) + Math.random()); i > 0; i--) {
      const a = Math.random() * 6.28, sp = rnd(10, 38) * n.power;
      dust.emit(N.set(P.x + Math.cos(a) * rnd(0, 3), ground + 0.2, P.z + Math.sin(a) * rnd(0, 3)), V.set(Math.cos(a) * sp, rnd(1, 9), Math.sin(a) * sp), rnd(1.5, 3.2), rnd(2, 6), 0.4, ground);
    }
  };
  const puffs = (x, z, count, speed, size) => { const g = floorAt(x, z); for (let i = 0; i < count; i++) { const a = Math.random() * 6.28, sp = rnd(0.3, 1) * speed; dust.emit(P.set(x, g + 0.3, z), V.set(Math.cos(a) * sp, rnd(0.5, speed * 0.25), Math.sin(a) * sp), rnd(1.4, 3.4), rnd(0.4, 1) * size, 0.42, g); } };
  const blastAt = new THREE.Vector3();
  const blast = (age, ground) => { // ledakan lepas landas
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * 6.28, sp = rnd(25, 85);
      V.set(Math.cos(a) * sp, rnd(2, 14), Math.sin(a) * sp);
      dust.emit(P.set(self.x + Math.cos(a) * 2, ground + 0.3, self.z + Math.sin(a) * 2), V, rnd(2.5, 5.5), rnd(6, 16), 0.5, ground);
      if (i % 2) { V.set(rnd(-8, 8), rnd(20, 70), rnd(-8, 8)); dust.emit(P, V, rnd(3, 6), rnd(8, 20), 0.45, ground); }
      if (i % 3 === 0) { V.set(Math.cos(a) * sp * 0.7, rnd(10, 55), Math.sin(a) * sp * 0.7); sparks.emit(P, V, rnd(0.8, 2), rnd(0.6, 1.6), 0.9, ground - 3); }
    }
    for (let i = 0; i < 3; i++) weapons.explode(P.set(self.x + rnd(-6, 6), ground, self.z + rnd(-6, 6)), rnd(1.6, 2.4));
    boom = age; blastAt.set(self.x, ground, self.z);
  };

  // turbo: cincin kejut + udara yang retak seperti kaca lalu pecahannya berhamburan, tertinggal di udara di belakang Gipsy
  const crackMaterial = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, seed: { value: 0 } },
    vertexShader: 'varying vec2 p; varying float far; void main(){ p = position.xy; vec4 mv = modelViewMatrix * vec4(position, 1.); far = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `
      uniform float k, seed; varying vec2 p; varying float far;
      vec2 h2(vec2 q){ q = vec2(dot(q, vec2(127.1, 311.7)), dot(q, vec2(269.5, 183.3))) + seed; return fract(sin(q) * 43758.5453); }
      void main(){
        float r = length(p); if (r > 1.) discard;
        // retakan: sel voronoi di koordinat polar, makin ke tengah makin rapat; jarak ke tepi sel = garis retak
        vec2 q = vec2(atan(p.y, p.x) * 5.093 + sin(r * 9. + seed) * .35, r * 6.), c = floor(q), f = fract(q), near, id; float d = 9., edge = 9.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), w = c + g; w.x = mod(w.x + 16., 32.); vec2 o = g + .1 + .8 * h2(w) - f; float m = dot(o, o); if (m < d) { d = m; near = o; id = w; } }
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = vec2(x, y), w = c + g; w.x = mod(w.x + 16., 32.); vec2 o = g + .1 + .8 * h2(w) - f; if (dot(o - near, o - near) > 1e-4) edge = min(edge, dot(.5 * (o + near), normalize(o - near))); }
        float front = smoothstep(-.04, .14, k) * 1.1, lit = 1. - smoothstep(front - .12, front, r);          // retak merambat dari tengah
        float gone = step(h2(id + 3.).x * .55 + .16, k);                                            // keping lepas satu per satu
        float line = 1. - smoothstep(0., .03 + .05 * h2(id + 7.).x, edge), glint = pow(h2(id).y, 3.) * .3;
        float rim = exp(-pow((r - front) * 14., 2.));
        float a = ((line * 2.2 + glint) * (1. - gone) + rim * .5) * lit * (1. - smoothstep(.55, 1., k)) * (1. - smoothstep(.85, 1., r)) * smoothstep(2., 9., far); // memudar saat kamera menembusnya
        gl_FragColor = vec4(vec3(1.1, 2., 3.4) * a, min(a, 1.));
      }`
  });
  const coneGeo = new THREE.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0).rotateX(Math.PI / 2); // ujung di depan, alas di belakang
  const bursts = [0, 1].map(() => {
    const rings = [0, 1, 2, 3].map(i => new THREE.Mesh(new THREE.TorusGeometry(1, 0.012 + 0.006 * i, 8, 96), additive(new THREE.Color(1.2 + i * 0.3, 3, 7))));
    const crack = new THREE.Mesh(new THREE.CircleGeometry(1, 64), crackMaterial());
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), additive(new THREE.Color(0.5, 1.1, 2.4)));
    const cone = new THREE.Mesh(coneGeo, additive(new THREE.Color(1, 2, 4)));
    const shards = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 3), additive(new THREE.Color(0.9, 1.7, 2.8)), 160), group = new THREE.Group();
    group.add(...rings, crack, dome, cone, shards);
    for (const m of group.children) { m.layers.set(1); m.frustumCulled = false; }
    group.visible = false; scene.add(group);
    return { group, rings, crack, dome, cone, shards, bits: [], t0: -9 };
  });
  const vapor = makeParticles({ max: 900, color: 0xe6eef6, drag: 2.2, grow: 3.5, gravity: 0.5, swirl: 0.6 });
  scene.add(vapor.mesh);
  let burstN = 0, shockLight = -9;
  const boostRing = time => {
    const b = bursts[burstN++ % 2];
    V.set(self.vx, self.vy, self.vz).normalize();
    b.group.quaternion.setFromUnitVectors(Z_AXIS, V);
    pelvisBone.getWorldPosition(b.group.position).addScaledVector(V, -2);
    b.t0 = time; b.crack.material.uniforms.seed.value = Math.random() * 9; shockLight = time; self.punch = 1;
    b.bits = Array.from({ length: 160 }, () => { const a = Math.random() * 6.28, r = 2 + Math.sqrt(Math.random()) * 52; return { x: Math.cos(a) * r, y: Math.sin(a) * r, out: rnd(18, 90), back: rnd(-70, 20), size: rnd(0.6, 4.2), spin: rnd(-11, 11), turn: rnd(0, 6), late: 0.05 + r * 0.006 }; });
    for (let i = 0; i < 320; i++) { // kerah uap: kabut putih terlempar melebar, ditarik ke belakang membentuk kerucut
      const a = Math.random() * 6.28, sp = rnd(30, 95);
      N.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(b.group.quaternion);
      vapor.emit(P.copy(b.group.position).addScaledVector(N, rnd(2, 6)), A.copy(N).multiplyScalar(sp).addScaledVector(V, rnd(-70, -10)), rnd(0.5, 1.3), rnd(2, 5), 0.16, -1e3);
    }
    const g = floorAt(self.x, self.z), low = self.y - g;
    if (low < 80) for (let i = 0; i < 260; i++) { // dekat tanah: gelombang kejut menyapu pasir ke segala arah
      const a = Math.random() * 6.28, sp = rnd(40, 130) * (1 - low / 100);
      dust.emit(N.set(self.x + Math.cos(a) * 3, g + 0.4, self.z + Math.sin(a) * 3), A.set(Math.cos(a) * sp, rnd(2, 22), Math.sin(a) * sp), rnd(2, 5), rnd(8, 22), 0.5, g);
    }
    for (let i = 0; i < 140; i++) sparks.emit(P.copy(b.group.position), A.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(30, 130)), rnd(0.3, 0.9), rnd(0.6, 1.8), 1, -1e3);
  };
  const bitM = new THREE.Object3D();
  const updateBursts = time => {
    for (const b of bursts) {
      const t = time - b.t0, k = t / 1.5;
      b.group.visible = k >= 0 && k < 1;
      if (!b.group.visible) continue;
      b.rings.forEach((r, i) => { // empat cincin susul-menyusul, makin lambat makin besar
        const u = clamp((t - i * 0.07) / (1.0 + i * 0.12), 0, 1), e = 1 - (1 - u) ** 3;
        r.visible = u > 0 && u < 1; r.scale.setScalar(3 + (62 + i * 26) * e); r.material.opacity = (1 - u) ** (1.4 + i * 0.3) * (1 - i * 0.12);
      });
      const d = clamp(t / 0.7, 0, 1);
      b.dome.visible = d < 1; b.dome.scale.setScalar(2 + 70 * (1 - (1 - d) ** 2.4)); b.dome.material.opacity = 0.14 * (1 - d) ** 2;
      const c = clamp(t / 1.1, 0, 1);
      b.cone.visible = c < 1; b.cone.scale.set(8 + 26 * c, 8 + 26 * c, 20 + 150 * (1 - (1 - c) ** 2)); b.cone.material.opacity = 0.34 * (1 - c) ** 1.6; // kerucut ledakan sonik
      b.crack.scale.setScalar(58 + 62 * (1 - (1 - Math.min(1, t / 0.9)) ** 3)); b.crack.material.uniforms.k.value = k; // selebar cincin terluar
      b.bits.forEach((q, i) => {
        const u = Math.max(0, t - q.late), go = (1 - Math.exp(-2.2 * u)) / 2.2, r = Math.hypot(q.x, q.y);
        bitM.position.set(q.x * (1 + q.out * go / r), q.y * (1 + q.out * go / r), q.back * go);
        bitM.rotation.set(q.spin * u, q.turn + q.spin * 0.7 * u, q.turn);
        bitM.scale.set(q.size, q.size * 0.55, 1).multiplyScalar(u > 0 ? Math.max(0, 1 - k) : 0);
        bitM.updateMatrix(); b.shards.setMatrixAt(i, bitM.matrix);
      });
      b.shards.instanceMatrix.needsUpdate = true;
    }
    vapor.update(time);
  };

  // ---- siklus langkah: telapak yang menapak bergerak mundur persis secepat badan maju, jadi tidak meluncur di pasir ----
  const gait = (out, dt) => {
    const v = Math.abs(walkV), run = smoothstep(v, 11, 20), turning = v < 1.5 ? Math.min(1, Math.abs(yawRate) / 0.9) : 0;
    const T = lerp(1.02, 0.62, run), duty = lerp(0.62, 0.38, run), half = turning ? 0 : v / S * T * duty / 2;
    phase += dt / (turning ? 0.95 : T) * (walkV < 0 ? -1 : 1) * (turning || 1);
    const osc = (f, o) => Math.cos(Math.PI * 2 * (f * phase - o));
    out.set(STAND);
    const set = (k, x) => { out[C[k]] = x; };
    let reach = 0; // pinggul hanya turun secukupnya supaya kaki yang menapak sampai ke tanah (lutut lurus di tengah pijakan)
    [['R', 0], ['L', 0.5]].forEach(([s, o], i) => {
      const n = Math.floor(phase + o), ph = phase + o - n;
      let z = half * (1 - 2 * ph / duty), y = ANKLE, tp = 0;
      if (ph < duty) { const roll = smoothstep(ph / duty, 0.62, 1); y += roll * lerp(2.2, 3.4, run); tp = roll * 0.6 - 0.3 * (1 - smoothstep(ph / duty, 0, 0.16)) * (1 - run * 0.6); }
      else {
        const u = (ph - duty) / (1 - duty), e = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI) * 0.75;
        z = -half + 2 * half * e;
        // tumit terangkat di belakang lalu telapak melintas rendah ke depan, bukan lutut diangkat tinggi
        y += Math.sin(Math.PI * Math.pow(u, lerp(0.75, 0.6, run))) * lerp(turning ? 2.5 : 3, 8.5, run) + lerp(2.2, 3.4, run) * (1 - u) ** 3;
        tp = lerp(lerp(0.65, 1.05, run), -0.28, smoothstep(u, 0.15, 0.85));
      }
      if (ph < duty) reach = Math.min(reach, y + Math.sqrt(Math.max(0, 33.4 ** 2 - (z + 1) ** 2)) - 39);
      set('ax' + s, lerp(5.6, 4, run)); set('ay' + s, y); set('az' + s, z + 1); set('tp' + s, tp); set('ty' + s, 0.1);
      // lengan berayun berlawanan dengan kaki di sisi yang sama; siku menekuk lebih dalam saat lari
      const swing = -Math.cos(2 * Math.PI * (ph - 0.06)) * lerp(0.38, 0.72, run) * (turning ? 0.3 : 1) - 0.05, elbow = lerp(0.3, 1.35, run) + 0.25 * Math.max(0, swing);
      set('ux' + s, 0.26); set('uy' + s, -Math.cos(swing)); set('uz' + s, Math.sin(swing));
      set('fx' + s, lerp(0.1, -0.12, run)); set('fy' + s, -Math.cos(swing + elbow)); set('fz' + s, Math.sin(swing + elbow)); set('curl' + s, lerp(0.6, 1.3, run));
      if (n !== steps[i] && v > 1.5) { const foot = i ? L.sole : R.sole; foot.getWorldPosition(A); puffs(A.x, A.z, 12 + 26 * run, 8 + 14 * run, 4 + 4 * run); onCue('step', run); springs.kick({ hy: -3 - 5 * run }); }
      steps[i] = n;
    });
    const mid = osc(2, duty), lead = osc(1, 0);
    set('hy', lerp(reach - 0.2, Math.min(reach, -0.9 - 0.8 * mid), run)); set('hx', -1.5 * osc(1, duty / 2) * (1 - run * 0.5));
    set('by', 0.13 * lead * (turning ? 0.3 : 1)); set('sy', -0.3 * lead * (turning ? 0.3 : 1)); set('ny', 0.17 * lead * (turning ? 0.3 : 1)); set('br', 0.045 * osc(1, duty / 2));
    set('bp', lerp(0.03, 0.2, run) * Math.sign(walkV || 1)); set('sp', lerp(0.04, 0.14, run)); set('np', lerp(-0.03, -0.24, run));
    return clamp(Math.max(v / 4, turning), 0, 1);
  };

  // ---- ragdoll ----
  const rest = b => rig.data.get(b).at.toArray(), chestBone = rig.bones.find(b => b.name.includes('Spine4_')), headBone = rig.bones.find(b => b.name.includes('Head1')), pelvisBone = rig.bones.find(b => b.name.includes('Pelvis'));
  const JOINTS = [pelvisBone, R.thigh, L.thigh, chestBone, R.up, L.up, headBone, R.fore, R.wrist, L.fore, L.wrist, R.calf, R.ankle, L.calf, L.ankle];
  const restPoints = [...JOINTS.map(rest), [0, 50, -7], [0, 50, 7]].map(p => p.map(x => x * S));
  const tri = (list, k) => list.flatMap((a, i) => list.slice(i + 1).map(b => [a, b, k]));
  const doll = makeBody({
    points: restPoints, limit: LIMIT, gravity: 15, bounce: 0.22, friction: 0.5,
    radius: [5, 4, 4, 5.5, 4.5, 4.5, 4, 2.6, 2.6, 2.6, 2.6, 3.2, 4.6, 3.2, 4.6, 2, 2].map(r => r * S),
    links: [...tri([0, 1, 2], 1), ...tri([3, 4, 5, 6], 1), ...[0, 1, 2].flatMap(a => [3, 4, 5].map(b => [a, b, 0.35])), ...[0, 1, 2, 3, 4, 5].flatMap(a => [[a, 15, 0.5], [a, 16, 0.5]]), [15, 16, 1], [4, 7], [7, 8], [5, 9], [9, 10], [1, 11], [11, 12], [2, 13], [13, 14]],
    mins: [[4, 8, 7], [5, 10, 7], [1, 12, 15], [2, 14, 15], [11, 13, 7], [12, 14, 8], [8, 16, 9], [10, 16, 9], [8, 15, 9], [10, 15, 9], [7, 3, 12], [9, 3, 12], [11, 3, 18], [13, 3, 18], [8, 0, 10], [10, 0, 10], [8, 6, 9], [10, 6, 9]].map(([a, b, d]) => [a, b, d * S]),
    maxs: [[11, 13, 19], [12, 14, 25], [7, 9, 46]].map(([a, b, d]) => [a, b, d * S])
  });
  const vec = (out, i) => out.fromArray(doll.p[i]);
  const basisOf = (out, left, up) => { // kuaternion dari arah kiri dan atas badan
    N.crossVectors(left, up).normalize(); up.normalize(); left.crossVectors(up, N);
    return out.setFromRotationMatrix(M.makeBasis(left, up, N));
  };
  const bodyBasis = out => basisOf(out, vec(A, 2).sub(vec(V, 1)), vec(B, 3).sub(vec(V, 0)));
  doll.shape = p => { // lutut hanya menekuk ke belakang dan siku ke depan
    const l = [p[2][0] - p[1][0], p[2][1] - p[1][1], p[2][2] - p[1][2]], u = [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]];
    const f = [l[1] * u[2] - l[2] * u[1], l[2] * u[0] - l[0] * u[2], l[0] * u[1] - l[1] * u[0]], m = Math.hypot(...f) || 1;
    for (const [a, j, b, way] of [[1, 11, 12, 1], [2, 13, 14, 1], [4, 7, 8, -1], [5, 9, 10, -1]]) {
      let d = 0; for (let k = 0; k < 3; k++) d += (p[j][k] - (p[a][k] + p[b][k]) / 2) * f[k] / m * way;
      if (d < 0) for (let k = 0; k < 3; k++) p[j][k] -= f[k] / m * way * d * 0.5;
    }
  };
  // terpental: dipanggil saat gelombang ledakan sampai. power 0..1
  self.hurl = (ox, oz, power) => {
    if (self.mode === 'hidden') return;
    const dx = self.x - ox, dz = self.z - oz, r = Math.hypot(dx, dz) || 1, nx = dx / r, nz = dz / r;
    if (self.mode !== 'rag') {
      root.updateMatrixWorld(true);
      const pts = JOINTS.map(b => b.getWorldPosition(new THREE.Vector3()).toArray());
      const mid = [0, 1, 2].map(k => (pts[0][k] + pts[3][k]) / 2);
      N.set(0, 0, 7 * S).applyQuaternion(Q.copy(root.quaternion).multiply(rig.chest));
      pts.push([mid[0] - N.x, mid[1] - N.y, mid[2] - N.z], [mid[0] + N.x, mid[1] + N.y, mid[2] + N.z]);
      doll.reset(pts, [self.vx, Math.max(0, self.vy), self.vz]);
      to('rag');
    }
    self.t = 0; queue.length = 0; aimHold = 0; walkV = 0;
    // dada dan kepala terdorong lebih dulu daripada kaki: badan terjungkal, ditambah putaran acak
    const spin = (1.1 + 1.9 * power) * rnd(0.8, 1.2);
    doll.impulse([nx * (9 + 22 * power), 9 + 15 * power, nz * (9 + 22 * power)], [nz * spin + rnd(-0.7, 0.7), rnd(-1.6, 1.6), -nx * spin + rnd(-0.7, 0.7)]);
    for (const i of [7, 8, 9, 10, 11, 12, 13, 14]) for (let k = 0; k < 3; k++) doll.v[i][k] += rnd(-7, 7) * power; // anggota badan terlempar liar
    puffs(self.x, self.z, 50, 30, 10);
    onCue('hurl', power);
  };
  self.jolt = () => { if (self.mode !== 'hidden' && self.mode !== 'rag') springs.kick({ hy: -70, sp: 3.2, br: rnd(-1.2, 1.2), np: 2 }); }; // tanah dihantam di kejauhan: lutut tersentak
  const setDir = (key, s, i, j) => { vec(A, j).sub(vec(V, i)).applyQuaternion(Q2).normalize(); springs.x[C[key + 'x' + s]] = A.x * (s === 'R' ? -1 : 1); springs.x[C[key + 'y' + s]] = A.y; springs.x[C[key + 'z' + s]] = A.z; };
  const dollPose = dt => { // posisi titik -> kanal pose, supaya bangkitnya menyambung mulus dari posisi jatuh
    const x = springs.x;
    springs.v.fill(0);
    vec(P, 0);
    self.x = P.x; self.z = P.z; self.y = floorAt(P.x, P.z);
    Q2.setFromAxisAngle(UP, -self.heading);
    bodyBasis(Q); rig.offset.copy(Q2).multiply(Q);
    for (const k of ['hx', 'hz', 'bp', 'by', 'br', 'sr']) x[C[k]] = 0;
    x[C.hy] = (P.y - self.y) / S - HIP; x[C.air] = 1;
    x[C.sp] = approach(x[C.sp], 0.1, 3, dt);
    const inv = Q.clone().invert();
    Q2.copy(inv);
    vec(A, 5).sub(vec(V, 4)).applyQuaternion(Q2); x[C.sy] = clamp(Math.atan2(-A.z, A.x), -0.9, 0.9);
    vec(A, 6).sub(vec(V, 3)).applyQuaternion(Q2); x[C.np] = clamp(Math.atan2(A.z, A.y), -0.7, 0.7); x[C.ny] = 0;
    for (const [s, sh, el, ha, an] of [['R', 4, 7, 8, 12], ['L', 5, 9, 10, 14]]) {
      const sign = s === 'R' ? -1 : 1;
      vec(A, an).sub(vec(V, 0)).applyQuaternion(Q2).divideScalar(S);
      x[C['ax' + s]] = A.x * sign; x[C['ay' + s]] = A.y + HIP; x[C['az' + s]] = A.z;
      for (const [k, v] of [['tp', 0.5], ['ty', 0.15], ['kn', 0.2], ['cu', 0], ['cf', 0], ['curl', 0.45], ['hp', 0.1]]) x[C[k + s]] = approach(x[C[k + s]], v, 5, dt);
    }
    Q2.setFromEuler(new THREE.Euler(x[C.sp], x[C.sy], 0, 'YXZ')).invert().multiply(inv);
    for (const [s, sh, el, ha] of [['R', 4, 7, 8], ['L', 5, 9, 10]]) { setDir('u', s, sh, el); setDir('f', s, el, ha); }
  };
  let getKeys = null;
  const standUp = () => { // pilih arah hadap dan cara bangkit dari posisi tergeletak
    bodyBasis(Q);
    const up = A.set(0, 1, 0).applyQuaternion(Q).clone(), front = B.set(0, 0, 1).applyQuaternion(Q).clone(), prone = front.y < 0;
    const heading = Math.hypot(up.x, up.z) > 0.3 ? Math.atan2(prone ? up.x : -up.x, prone ? up.z : -up.z) : Math.atan2(front.x, front.z);
    springs.x[C.bp] = clamp(Math.acos(clamp(up.y, -1, 1)), 0, 1.5) * (prone ? 1 : -1);
    self.heading = heading;
    Q2.setFromAxisAngle(UP, -heading);
    rig.offset.copy(Q2).multiply(Q).multiply(Q2.setFromAxisAngle(V.set(1, 0, 0), -springs.x[C.bp]));
    from.set(springs.x);
    getKeys = prone ? [[0, from], [0.75, PUSHUP], [1.6, KNEEL], [2.3, RISE], [2.8, DAZED], [GETUP, STAND]] : [[0, from], [0.8, SITUP], [1.65, SQUAT], [2.3, RISE], [2.8, DAZED], [GETUP, STAND]];
    to('getup');
    onCue('getup');
  };

  // ---- langkah per frame ----
  self.update = (dt, input, time) => {
    if (self.mode === 'hidden' || dt <= 0) return;
    if (self.skill?.busy) input = {}; // skill sedang dipakai: jalan dan lepas landas dikunci
    self.t += dt;
    const t = self.t, noise = (f, o) => Math.sin(time * f + o) * 0.6 + Math.sin(time * f * 1.73 + o * 2.1) * 0.4;
    let hands = 0, feet = 0, loose = 0, stiff = 1;
    const canMove = self.mode === 'stand';
    let yawIn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    // di tepi gurun sambil terbang ke luar: menikung sendiri kembali ke tengah, bukan berhenti menabrak batas
    if (self.mode === 'fly' && Math.max(Math.abs(self.x), Math.abs(self.z)) > LIMIT - (Math.hypot(self.vx, self.vz) > 100 ? 145 : 75) && self.x * self.vx + self.z * self.vz > 0 && Math.hypot(self.vx, self.vz) > 12) yawIn = Math.sign(turnTo(Math.atan2(-self.x, -self.z) - self.heading)) || 1;
    yawRate = approach(yawRate, self.mode === 'fly' || self.mode === 'launch' || canMove ? yawIn * (canMove ? 1.5 : 1.8) : 0, 4, dt);

    // bidikan: tahan posisi membidik sebentar setelah tembakan terakhir
    aimHold = Math.max(0, aimHold - dt);
    const aiming = aimHold > 0 && self.canFire();
    aimAge = aiming ? aimAge + dt : 0;
    self.aim = approach(self.aim, aiming ? 1 : 0, aiming ? 9 : 4.5, dt);
    recoil = approach(recoil, 0, 7, dt);
    if (!aiming) queue.length = 0;
    if (self.aim > 0.001) {
      R.up.getWorldPosition(P);
      A.copy(self.target).sub(P).normalize();
      const yaw = turnTo(Math.atan2(A.x, A.z) - self.heading);
      if (self.mode === 'stand' && aiming) self.heading += clamp(yaw, -1, 1) * (1 - Math.exp(-7 * dt));
      const y = clamp(yaw, -1.5, 1.5), tilt = clamp(Math.asin(clamp(A.y, -1, 1)), -0.9, 1.1) + recoil * 0.3;
      aimDir.lerp(V.set(Math.sin(y) * Math.cos(tilt), Math.sin(tilt), Math.cos(y) * Math.cos(tilt)), 1 - Math.exp(-14 * dt)).normalize();
    }

    if (self.mode === 'stand') {
      // aiming sambil diam = kuda-kuda; sambil bergerak lari melambat jadi jalan
      const fwd = (input.up ? 1 : 0) - (input.down ? 0.55 : 0);
      walkV = approach(walkV, fwd * (input.boost && !aiming ? 24 : 9.5), fwd ? 1.9 : 3.6, dt);
      self.heading += yawRate * dt;
      const nx = clamp(self.x + Math.sin(self.heading) * walkV * dt, -LIMIT, LIMIT), nz = clamp(self.z + Math.cos(self.heading) * walkV * dt, -LIMIT, LIMIT);
      if (waterAt(nx, nz) === -Infinity || waterAt(self.x, self.z) !== -Infinity) { self.x = nx; self.z = nz; } else walkV = 0; // tidak masuk danau
      self.y = approach(self.y, floorAt(self.x, self.z), 14, dt);
      self.vx = Math.sin(self.heading) * walkV; self.vz = Math.cos(self.heading) * walkV; self.vy = 0;
      const moving = gait(tmp, dt);
      want.set(STAND);
      want[C.hy] += 0.12 * noise(1.4, 0); want[C.sp] += 0.02 * noise(1.4, 0.6); want[C.hx] += 0.4 * noise(0.5, 2); want[C.ny] += 0.12 * noise(0.37, 1); want[C.cuR] = want[C.cuL] = 0.03 * noise(1.4, 0.9); // bernapas, berat badan berpindah
      blend(want, want, GUN, self.aim);
      if (moving > 0.01) { const keep = self.aim; blend(want, want, tmp, moving); if (keep > 0.01) for (const k of ['sy', 'ny', 'cuR', 'cuL', 'cfR', 'cfL', 'curlR', 'curlL']) want[C[k]] = lerp(want[C[k]], GUN[C[k]] * (k === 'sy' ? 1.9 : 1), keep); }
      want[C.br] -= yawRate * 0.07 * clamp(Math.abs(walkV) / 12, 0, 1); want[C.sy] += yawRate * 0.14; want[C.ny] += yawRate * 0.22; // kepala dan dada menoleh duluan ke arah belok
      if (input.brake && self.aim < 0.3) self.takeoff();
    } else if (self.mode === 'brace') {
      clip(BRACE_KEYS, t, want);
      const k = smoothstep(t, 0.9, 2.8); // tenaga menumpuk: gemetar makin kuat, telapak makin menyala
      const shake = k * k;
      want[C.hy] += shake * 0.35 * Math.sin(time * 44); want[C.sr] += shake * 0.018 * Math.sin(time * 37); want[C.np] += shake * 0.03 * Math.sin(time * 51);
      for (const s of ['R', 'L']) { const o = s === 'R' ? 0 : 2; want[C['ux' + s]] += shake * 0.07 * Math.sin(time * 47 + o); want[C['fz' + s]] += shake * 0.09 * Math.sin(time * 39 + o); }
      walkV = approach(walkV, 0, 8, dt); self.vx = self.vz = 0; self.y = approach(self.y, floorAt(self.x, self.z), 14, dt);
      hands = 0.06 + 0.42 * k; feet = 0.5 * smoothstep(t, 2.2, BRACE);
      stiff = 1.15;
      if (once('strain', t > 1.1)) onCue('strain');
      if (k > 0.2 && Math.random() < dt * 30 * k) { const a = Math.random() * 6.28, r = rnd(3, 8), g = floorAt(self.x, self.z); dust.emit(P.set(self.x + Math.cos(a) * r, g + 0.2, self.z + Math.sin(a) * r), V.set(Math.cos(a) * 7, rnd(0.5, 3), Math.sin(a) * 7), rnd(1, 2), rnd(1, 2.6), 0.3, g); }
      if (t >= BRACE) { to('launch'); self.vy = 9; blast(time, floorAt(self.x, self.z)); onCue('launch'); springs.kick({ hy: 60, sp: -5, bp: 1.5 }); }
    } else if (self.mode === 'launch') {
      clip([[0, KICK], [0.22, KICK], [0.7, SOAR], [1.7, CRUISE]], t, want);
      want[C.bp] = lerp(lerp(0.7, 1.12, smoothstep(t, 0, 0.5)), 1.28, smoothstep(t, 0.8, 1.8));
      hands = feet = 1.3 - 0.3 * smoothstep(t, 0.8, 1.8); loose = smoothstep(t, 0.15, 0.6); stiff = 1.5 - 0.5 * smoothstep(t, 0.2, 0.8);
      const go = approach(Math.hypot(self.vx, self.vz), 46, 1.9, dt);
      self.heading += yawRate * dt;
      self.vx = Math.sin(self.heading) * go; self.vz = Math.cos(self.heading) * go;
      self.vy = approach(self.vy, t < 0.9 ? 27 : 5, t < 0.9 ? 4 : 2, dt);
      if (t > 1.7) to('fly');
    } else if (self.mode === 'fly') {
      const fwd = (input.up ? 1 : 0) - (input.down ? 0.45 : 0), lift = (input.brake ? 1 : 0) - (input.descend ? 1 : 0), press = !!(input.boost && input.up), turbo = press && windup >= WINDUP, charging = press && !turbo;
      if (!press) windup = 0;
      const top = turbo ? 175 : charging ? 20 : 42, climb = turbo ? 46 : 22;
      self.heading += yawRate * dt * (turbo ? 0.75 : 1);
      const s = Math.sin(self.heading), c = Math.cos(self.heading), ease = 1 - Math.exp(-(turbo ? 2.6 : charging ? 2.2 : 1.15) * dt);
      self.vx += (s * fwd * top - self.vx) * ease; self.vz += (c * fwd * top - self.vz) * ease;
      self.vy = approach(self.vy, lift * climb, 2, dt);
      boostK = approach(boostK, turbo ? 1 : 0, turbo ? 3.4 : 2, dt);
      self.charge = approach(self.charge, charging ? 1 : 0, charging ? 8 : 16, dt);
      if (charging) {
        if (windup === 0) onCue('charge');
        windup += dt;
        if (windup >= WINDUP) { // lepas: badan terlontar lurus, udara pecah
          self.vx += s * 95; self.vz += c * 95; self.vy += 6;
          onCue('boost'); boostRing(time); springs.kick({ sp: -5, bp: 2.5, uzR: -9, uzL: -9 });
        }
      }
      const flat = self.vx * s + self.vz * c, v = Math.hypot(flat, self.vy), fast = smoothstep(v, 3, 34);
      surge = approach(surge, (flat - speedWas) / dt, 5, dt); speedWas = flat;
      blend(want, HOVER, CRUISE, fast); blend(want, want, DART, boostK);
      // badan mengikuti arah terbang: naik = mendongak, menukik = kepala di bawah; mengerem = badan tegak menahan angin
      const path = Math.acos(clamp(self.vy / Math.max(v, 1), -1, 1));
      want[C.bp] = flat >= 0 ? lerp(0.06, clamp(path * lerp(0.8, 0.93, boostK), 0.25, 2.1), fast) + clamp(surge, -24, 24) * 0.012 * (1 - boostK) : -0.22 * fast;
      const turn = yawRate / 1.8, gust = 0.35 + 0.65 * fast;
      want[C.br] = -turn * lerp(0.28, lerp(0.75, 1.05, boostK), fast) + 0.03 * noise(1.1, 0) * gust;
      want[C.sr] = -turn * 0.24; want[C.sy] = turn * 0.2; want[C.ny] += turn * 0.4;
      want[C.sp] += 0.035 * noise(1.5, 1) * gust; want[C.hy] += 1.2 * noise(1.2, 2) * (1 - fast);
      for (const [n, o] of [['R', -1], ['L', 1]]) { // kaki terlempar ke luar tikungan, lengan dalam merapat, lengan luar melebar; semuanya bergetar kena angin
        const inner = turn * o;
        want[C['ax' + n]] -= inner * 6 * fast; want[C['ay' + n]] += 0.8 * noise(2.3, o) * gust + Math.max(0, inner) * 3; want[C['az' + n]] += 0.9 * noise(1.9, o + 3) * gust;
        want[C['ux' + n]] -= inner * 0.34 * fast; want[C['uy' + n]] += (0.05 * noise(2.1, o + 1) - inner * 0.1) * gust; want[C['uz' + n]] += 0.06 * noise(1.7, o + 2) * gust; want[C['fz' + n]] += 0.08 * noise(2.6, o + 5) * gust;
      }
      if (self.aim > 0.001) for (const k of ['by', 'sy', 'ny', 'cuR', 'cuL', 'cfR', 'cfL', 'curlR', 'curlL']) want[C[k]] = lerp(want[C[k]], GUN_AIR[C[k]], self.aim * (1 - 0.5 * fast));
      if (self.charge > 0.001) {
        blend(want, want, CHARGE, self.charge);
        const shake = self.charge * smoothstep(windup, 0.1, WINDUP);
        want[C.sr] += shake * 0.03 * Math.sin(time * 43); want[C.np] += shake * 0.04 * Math.sin(time * 51);
        for (const [n, o] of [['R', 0], ['L', 2]]) { want[C['ux' + n]] += shake * 0.08 * Math.sin(time * 47 + o); want[C['fy' + n]] += shake * 0.1 * Math.sin(time * 39 + o); want[C['ay' + n]] += shake * 0.8 * Math.sin(time * 45 + o); }
      }
      loose = 1 - 0.7 * self.charge; stiff = 0.85 + 1.1 * self.charge + 0.5 * Math.max(0, 1 - boostK) * (turbo ? 1 : 0);
      hands = feet = clamp(0.4 + v / top * 0.45 + Math.max(0, self.vy) / climb * 0.25 + 0.3 * boostK, 0.35, 1.3);
      hands *= 1 - 0.9 * self.aim;
      hands *= 1 - 0.75 * self.charge; feet *= 1 - 0.6 * self.charge; // api mengecil selama menahan tenaga
      if (input.descend && self.y - floorAt(self.x, self.z) < 34) to('land');
    } else if (self.mode === 'land') {
      const h = self.y - floorAt(self.x, self.z);
      want.set(FLARE);
      want[C.hy] += 0.8 * noise(1.6, 1);
      self.vx = approach(self.vx, 0, 2, dt); self.vz = approach(self.vz, 0, 2, dt);
      self.vy = approach(self.vy, -Math.min(20, 7 + h * 0.8), 4, dt);
      loose = clamp(h / 10, 0, 1); hands = 0.5; feet = 0.8;
    } else if (self.mode === 'touch') {
      clip(TOUCH_KEYS, t, want);
      stiff = lerp(2, 1, smoothstep(t, 0.1, 0.5));
      if (t > 2) to('stand');
    } else if (self.mode === 'rag') {
      doll.step(Math.min(dt, 0.034), floorAt);
      if (t < 1.6 && !doll.grounded) for (const i of [8, 10, 12, 14]) for (let k = 0; k < 3; k++) doll.v[i][k] += Math.sin(time * 9 + i * 2.1 + k * 1.7) * 26 * dt; // meronta di udara
      if (doll.hit > 5) { const [x, , z] = doll.centre(); puffs(x, z, Math.min(70, doll.hit * 4), 8 + doll.hit, 4 + doll.hit * 0.4); onCue('thud', clamp(doll.hit / 24, 0, 1)); }
      dollPose(dt);
      [self.vx, self.vy, self.vz] = doll.v[0];
      if ((doll.calm > 0.4 && t > 1) || (t > 7 && doll.grounded)) standUp();
    }
    if (self.mode === 'getup') {
      clip(getKeys, self.t, want);
      rig.offset.slerp(Q.identity(), 1 - Math.exp(-3.2 * dt));
      self.vx = self.vy = self.vz = 0; self.y = approach(self.y, floorAt(self.x, self.z), 8, dt);
      if (self.t > GETUP) to('stand');
    } else if (self.mode !== 'rag') rig.offset.slerp(Q.identity(), 1 - Math.exp(-5 * dt));
    if (self.mode !== 'fly') { boostK = approach(boostK, 0, 3, dt); self.charge = approach(self.charge, 0, 8, dt); windup = 0; }
    self.boost = boostK; self.punch = approach(self.punch, 0, 3.2, dt);
    if (boostK > 0.2) { // selama turbo: garis kecepatan melesat melewati badan, uap menarik di belakang
      V.set(self.vx, self.vy, self.vz); const sp = V.length() || 1; V.divideScalar(sp);
      for (let i = Math.floor(dt * 320 * boostK + Math.random()); i > 0; i--) { const a = Math.random() * 6.28, r = rnd(3, 16); A.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(Q2.setFromUnitVectors(Z_AXIS, V)); sparks.emit(N.copy(self.focus).addScaledVector(A, r).addScaledVector(V, rnd(-6, 18)), B.copy(V).multiplyScalar(-rnd(120, 260)), rnd(0.25, 0.6), rnd(0.25, 0.6), 0.8, -1e3); }
      for (let i = Math.floor(dt * 70 * boostK + Math.random()); i > 0; i--) vapor.emit(N.copy(self.focus).addScaledVector(V, -3), B.copy(V).multiplyScalar(-rnd(10, 30)).add(A.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6))), rnd(0.6, 1.2), rnd(2, 4), 0.14, -1e3);
    }

    if (airborne()) {
      self.x = clamp(self.x + self.vx * dt, -LIMIT, LIMIT); self.z = clamp(self.z + self.vz * dt, -LIMIT, LIMIT);
      const g = floorAt(self.x, self.z);
      self.y = Math.min(self.y + self.vy * dt, g + 320);
      if (self.y <= g) {
        self.y = g;
        if (self.mode === 'land') { to('touch'); onCue('land'); puffs(self.x, self.z, 90, 30, 10); springs.kick({ hy: -90, sp: 4 }); walkV = 0; }
        else self.vy = Math.max(self.vy, 6); // terbang rendah menyusuri bukit pasir
      }
    }

    if (self.mode === 'stand' || self.mode === 'fly') self.skill?.pose(want, dt, time); // skill bisa di tanah atau sambil melayang
    if (self.mode !== 'rag') springs.step(want, dt, { loose, stiff });
    self.bank = springs.x[C.br];
    root.position.set(self.x, self.y, self.z);
    root.rotation.y = self.heading;
    const s = Math.sin(self.heading), c = Math.cos(self.heading);
    const drop = airborne() || self.mode === 'rag' ? null : (side, x, z) => clamp((floorAt(self.x + (c * x + s * z) * S, self.z + (c * z - s * x) * S) - self.y) / S, -9, 9); // telapak mengikuti kontur pasir
    rig.apply(springs.x, lean, { drop, aim: self.aim > 0.001 ? { k: self.aim, dir: aimDir } : null, reach: self.mode === 'stand' || self.mode === 'fly' ? self.skill?.reach : null });
    root.updateMatrixWorld(true);
    self.skill?.update(dt, time);

    if (queue.length && self.aim > 0.86 && aimAge > 0.22) { shootNow(); aimHold = Math.max(aimHold, 1.2); }

    // semburan
    const ground = floorAt(self.x, self.z);
    if (self.skill?.busy) { hands = 0; feet = Math.min(feet, 0.55); } // tangan dipakai skill: api tangan padam, kaki tetap menahan melayang
    for (const n of nozzles) { n.power = approach(n.power, n.kind === 'hand' ? hands : feet, 14, dt); jet(dt, n, ground); }
    self.power = Math.max(nozzles[0].power, nozzles[2].power);
    muzzle = approach(muzzle, 0, 12, dt);
    if (muzzle > 0.05) light.position.copy(flashAt); else light.position.set(self.x, self.y + 4, self.z);
    light.intensity = (1500 * self.power * (self.mode === 'brace' ? 0.35 : 1) + 1500 * muzzle + 5000 * Math.max(0, 1 - (time - boom) / 0.6) + 70000 * Math.max(0, 1 - (time - shockLight) / 0.35)) * (0.9 + Math.random() * 0.2);

    // ledakan lepas landas: bola api, cincin kejut, tiang debu
    const b = time - boom, on = b >= 0 && b < 2.4;
    fireball.visible = on && b < 1.2; ring.visible = on; column.visible = on && b < 1.4;
    if (on) {
      fireball.position.copy(blastAt).y += 4; fireball.scale.setScalar(3 + 9 * (1 - Math.exp(-b * 5))); fireball.material.opacity = 0.14 * Math.max(0, 1 - b / 0.8) ** 1.5;
      ring.position.copy(blastAt).y += 0.8; ring.scale.setScalar(Math.max(1, b * 150)); ring.material.opacity = Math.max(0, 1 - b / 2.4) ** 2;
      const w = 4 + b * 12; column.position.copy(blastAt).y += 60; column.scale.set(w, 120, w); column.material.opacity = Math.max(0, 1 - b / 1.4) ** 2 * 0.1;
    }
    if (self.mode === 'fly' || self.mode === 'launch') { // suara dorong menyala selama terbang
      if (!thrustLoop) thrustLoop = onCue('thrust');
    } else if (thrustLoop) { thrustLoop.stop?.(1.2); thrustLoop = null; }
    // kamera menatap titik berat badan, sedikit tertinggal
    if (self.mode === 'stand') P.set(self.x, self.y + 9.8, self.z); // di tanah kamera tenang, tidak ikut naik-turun langkah atau kuda-kuda
    else { pelvisBone.getWorldPosition(P); chestBone.getWorldPosition(V); P.lerp(V, 0.5); }
    if (self.focus.distanceToSquared(P) > 3600) self.focus.copy(P); else self.focus.lerp(P, 1 - Math.exp(-(self.mode === 'rag' ? 7 : 13) * dt));
    updateBursts(time);
    sparks.update(time); smoke.update(time);
  };
  // pemanasan: unggah tekstur satu per frame dan kompilasi shader tanpa menahan frame, supaya pemakaian pertama tidak lag
  self.warm = async (renderer, scene, camera) => {
    const frame = () => new Promise(r => requestAnimationFrame(r)), tex = new Set();
    model.traverse(o => { if (o.isMesh) for (const k in o.material) if (o.material[k]?.isTexture) tex.add(o.material[k]); });
    for (const t of tex) { renderer.initTexture(t); await frame(); }
    if (self.mode !== 'hidden') return;
    const parts = [root, ...nozzles.map(n => n.flame), fireball, ring, column, ...bursts.map(b => b.group)], was = parts.map(p => p.visible);
    root.position.y = -3000;
    parts.forEach(p => { p.visible = true; });
    await renderer.compileAsync(scene, camera);
    await frame(); await frame(); // dua frame sungguhan: kompilasi shader bayangan dan unggah geometri terjadi sekarang, bukan saat dipakai
    if (self.mode === 'hidden') parts.forEach((p, i) => { p.visible = was[i]; });
  };
  return self;
}
