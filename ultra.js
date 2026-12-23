// Ultra Instinct (Ctrl+4, Goku). Dibaca frame demi frame dari youtube.com/shorts/_W4Gj1lZALY (detik video = detik skill + 6,3) dan youtube.com/watch?v=BdyAiBHu8t0 (2,6-13 dtk, adegan yang sama):
//   0-2,3     berdiri tenang dari belakang, lalu badan dari dekat; api putih-ungu sobek membungkus siluet
//   2,3-2,95  tangan terbuka mengepal (rambut menjadi perak di luar gambar); 2,95 wajah, lalu menunduk dengan lengan terbuka
//   3,6-4,4   membungkuk, kedua tangan mencakar ke arah kamera; 4,4 kepala terangkat, berteriak, lengan terlempar
//   5,05      gambar jauh; 5,2 layar hitam dengan sabetan cahaya; 5,5 pilar api putih-biru, batu hitam beterbangan; 6,5 pita putih berputar melebar
//   6,85-7,75 merunduk, kamera menerjang ke rambutnya; 7,75 berdiri mengangkat wajah; 8,35 menatap tajam dari bawah alis
// Sesudahnya rambut perak, api sobek, dan sobekan cahaya tetap menempel; Ctrl+4 lagi untuk kembali normal.
import * as THREE from 'three';
import { pose, blend, C } from './rig.js';
import { base, makeDirector } from './thor.js';
import { put, tint, NOISE } from './bijuudama.js';
import { TONES, COLUMN, makeDome, makeMantle, makeSwirl, makeWisps } from './kiaura.js';
import { straightWrists, paintHair } from './goku.js';
import { VEIL_V } from './genkidama.js';

const { smoothstep, lerp } = THREE.MathUtils, rnd = THREE.MathUtils.randFloat;
export const ULTRA = { torso: 1.3, hand: 2.3, fist: 2.6, face: 2.95, bow: 3.3, claw: 3.62, shout: 4.4, burst: 5.05, dark: 5.22, pillar: 5.5, swirl: 6.5, crouch: 6.85, near: 7.2, rise: 7.75, stare: 8.4, done: 10.9 };
const T = ULTRA, OPEN = { curl: 0.3, hp: 0, kn: 0.2, ty: 0.4 };
const STAND = pose({ ...OPEN, curl: 0.25, hy: -2, sp: -0.05, np: 0.02, u: [0.4, -0.9, -0.1], f: [0.32, -0.9, 0.3], a: [12, 5.6, 0] });
export const GRIP = { f: [-0.25, -0.05, 0.95], n: [0.75, 0.6, 0.1] }; // arah kepalan kanan: buku jari ke kamera, telapak ke dalam, ibu jari di atas
const CLENCH = pose({ ...OPEN, curl: 1.4, hy: -2, sp: -0.05, np: 0.02, cu: 0.05, u: [0.55, -0.8, 0.2], f: [0.1, -0.6, 0.8], a: [12, 5.6, 0] });
const BOW = pose({ ...OPEN, curl: 0.7, hy: -8, bp: 0.22, sp: 0.42, np: 0.55, cu: 0.2, u: [0.93, -0.3, -0.1], f: [0.93, -0.28, 0.2], a: [15, 5.6, 0], kn: 0.4 });
const CLAW = pose({ hp: 0, curl: 0.5, hy: -10, bp: 0.3, sp: 0.34, np: -0.3, cf: 0.3, u: [0.3, 0.55, 0.78], f: [-0.12, 0.9, 0.42], a: [16, 5.6, 0], kn: 0.45, ty: 0.5 });
const SHOUT = pose({ hp: 0, curl: 1.1, hy: -8, bp: -0.06, sp: -0.32, np: -0.18, cu: 0.3, u: [0.86, -0.18, -0.46], f: [0.78, 0.28, 0.5], a: [17, 5.6, 0], kn: 0.5, ty: 0.6 });
const HUNCH = pose({ hp: 0, curl: 1.4, hy: -15, bp: 0.4, sp: 0.5, np: 0.6, cu: 0.1, u: [0.62, -0.75, -0.2], f: [0.3, -0.72, 0.62], a: [18, 5.6, 0], kn: 0.6, ty: 0.6 });
const RISE = pose({ hp: 0, curl: 1.4, hy: -3, sp: -0.12, np: -0.06, u: [0.36, -0.92, -0.18], f: [0.18, -0.88, 0.42], a: [13, 5.6, 0], kn: 0.3, ty: 0.5 });
const STARE = RISE.slice(); STARE[C.np] = 0.2; STARE[C.sp] = 0;
const hold = (at, till, p) => [[at, p], [at + 0.05, p], [till, p]];
const KEYS = [...hold(0.4, T.hand, STAND), ...hold(T.fist + 0.04, T.bow - 0.05, CLENCH), ...hold(T.bow + 0.25, T.claw - 0.1, BOW), ...hold(T.claw + 0.15, T.shout - 0.08, CLAW), ...hold(T.shout + 0.14, 6.2, SHOUT), ...hold(6.5, T.rise - 0.1, HUNCH), ...hold(T.rise + 0.45, T.stare - 0.05, RISE), ...hold(T.stare + 0.4, T.done, STARE)];

const DARK = `uniform float k; varying vec2 p; ${NOISE} void main(){ gl_FragColor = vec4(vec3(.004, .002, .02), k); }`;
export function makeUltraInstinct(host, world) {
  const { scene, camera, heightAt } = world, self = base(host, world, { code: 'Digit4', ctrl: true }, T.done), h = self.h, v = () => new THREE.Vector3(), P = v(), V = v(), eye = v(), at2 = v(), tmp = pose(), wrists = straightWrists(host.rig), hands = {};
  host.director ??= makeDirector(host, world);
  const mantle = makeMantle(host, world, h, TONES.silver), column = makeDome(world, h, { frag: COLUMN, order: 1 }), dome = makeDome(world, h, { order: 1 }), swirl = makeSwirl(world, new THREE.Color(0.8, 1, 1.2), new THREE.Color(0.2, 0.55, 1.2), { count: 14, front: 0.6 }), streak = makeSwirl(world, new THREE.Color(0.75, 0.98, 1.2), new THREE.Color(0.12, 0.42, 1.15), { count: 22, front: 1 }), wisps = makeWisps(world, [new THREE.Color(0.1, 0.75, 1.1), new THREE.Color(0.55, 0.8, 1.15), new THREE.Color(0.12, 0.5, 1.15)], 8);
  [[0, 0.28, 0.95], [0.04, 0.55, 1.1], [0.6, 1, 1.2], [0.04, 0.24, 1.1]].forEach((c, i) => dome.col[i].setRGB(...c)); // pilar biru menyala berinti putih
  const dark = put(scene, new THREE.PlaneGeometry(2, 2), VEIL_V, DARK, { depth: { value: 0 } }, { order: 2 });
  const ROCKS = 30, rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x2a2438, roughness: 1, flatShading: true }), ROCKS), seeds = Array.from({ length: ROCKS }, () => ({ a: rnd(0, 6.28), r: rnd(0.6, 2.2), out: rnd(0.6, 2.4), up: rnd(4, 9), s: rnd(0.04, 0.2) ** 1.3, spin: rnd(-6, 6) })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = v();
  rocks.frustumCulled = false; rocks.visible = false; scene.add(rocks);

  let music = null, loop = null, cloak = 0, last = 0; self.ultra = false;
  const calm = () => { loop?.stop(0.6); loop = null; }, hide = () => { dark.visible = rocks.visible = false; column.hide(); dome.hide(); swirl.hide(); streak.hide(); };
  const theme = lag => { host.music = 'ultra'; music ??= world.audio()?.play('ultra', { offset: lag, volume: 1.5, loop: true, loopStart: 9, loopEnd: 140 }); };
  const off = () => { self.ultra = false; music?.stop(2); music = null; if (host.music === 'ultra') host.music = null; paintHair(host); };
  self.setForm = on => { if (on) { self.ultra = true; paintHair(host); } else off(); }; // tanpa animasi: menyamakan model lawan (net.js)
  self.stopped = () => { calm(); hide(); host.flare.color = undefined; off(); }; // terhantam di tengah jurus: batal berubah
  const stop = self.kill; self.kill = () => { stop(); hide(); off(); mantle.hide(); wisps.hide(); cloak = 0; };
  self.start = () => {
    if (!self.begin()) return; host.skill?.list.find(s => s.blue)?.setForm(false); host.kame = null; theme(9 - T.burst); // musiknya masuk penuh tepat di ledakan
    for (const n of ['kiBurst', 'kiLoop', 'ssbVoice']) world.audio()?.preload?.(n)?.catch?.(() => {});
    loop = world.audio()?.play('kiLoop', { volume: 0.5, rate: 0.9, loop: true, loopStart: 0.5, loopEnd: 14 });
  };
  self.press = () => { if (host.ride) return; if (self.ultra && self.phase === 'idle') { if (!host.skill?.busy) off(); } else self.start(); };

  self.pose = (want, dt, time) => {
    const out = self.drive(want, KEYS, dt, self.air); if (!out) { self.reach = null; return; } const t = self.t;
    tmp.set(out); const shake = 0.35 * smoothstep(t, T.claw, T.shout) * (1 - smoothstep(t, T.swirl, T.crouch)); tmp[C.hy] += shake * Math.sin(time * 43); tmp[C.np] += shake * 0.03 * Math.sin(time * 39);
    self.stiff = Math.abs(t - T.shout) < 0.35 || Math.abs(t - T.claw) < 0.3 || Math.abs(t - T.fist) < 0.35 ? 2.8 : 1.6; blend(want, want, tmp, self.enter); self.reach = t > T.hand - 0.4 ? wrists(tmp, self.enter) : null;
    if (self.reach) { // cakar: kedua tangan terjulur ke kamera di kiri-kanan wajah, telapak ke depan, jari merenggang dan menekuk; menutup ke wajah lalu terlempar
      const c = smoothstep(t, T.claw - 0.12, T.claw + 0.1) * (1 - smoothstep(t, T.shout - 0.04, T.shout + 0.1)), pull = smoothstep(t, T.shout - 0.25, T.shout - 0.04), r = self.reach, u = host.rig.unit;
      const show = smoothstep(t, T.hand - 0.35, T.hand - 0.05) * (1 - smoothstep(t, T.face, T.face + 0.2)); // mengepal: sisi jari menghadap kamera
      const grip = smoothstep(t, T.fist - 0.1, T.fist + 0.12); r.palm.R.f.lerp(V.set(0.1, -0.95, 0.25).lerp(P.set(...GRIP.f), grip), show).normalize(); r.palm.R.n.lerp(V.set(0.2, 0.2, 0.95).lerp(P.set(...GRIP.n), grip), show).normalize();
      r.arm = c; r.claw = Math.max(c, smoothstep(t, T.shout, T.shout + 0.1) * (1 - smoothstep(t, 6.2, 6.4))); r.pole = [1, -0.75, 0];
      for (const [s, x] of [['R', -1], ['L', 1]]) {
        r[s] = c > 0.001 ? (hands[s] ??= v()).set(x * (14 - 3 * pull), 49 + shake * Math.sin(time * 47 + x), 40 - 6 * pull).multiplyScalar(u) : null;
        r.palm[s].f.lerp(V.set(x * 0.12, 0.8, 0.55), c).normalize(); r.palm[s].n.lerp(V.set(-x * (0.55 + 0.3 * pull), -0.25, 0.8 - 0.6 * pull), c).normalize();
      }
    }
  };

  self.update = (dt, time) => {
    self.frameOf(); const { feet, F, L } = self, on = self.phase === 'on', mid = P.copy(feet).setY(feet.y + 0.55 * h).clone();
    if (self.ultra && (host.mode === 'rag' || !host.active)) off();
    cloak += ((on || self.ultra ? 1 : 0) - cloak) * (1 - Math.exp(-(on ? 4 : 3) * dt));
    const busy = host.skill?.list.at(-1).busy || host.bare; mantle.show(mid, time, cloak * (busy ? 0 : 1), on ? 1.2 + 0.25 * smoothstep(self.t, T.claw, T.burst) * (1 - smoothstep(self.t, T.swirl, T.rise)) : 0.85);
    const t = on ? self.t += dt : 0, before = last, passed = x => on && before < x && t >= x; last = t;
    if (self.ultra && !on && !busy) wisps.show(feet, h, dt, time, 3); else if (on && t > T.pillar && t < T.rise) wisps.show(feet, h, dt, time, 26, 1); else wisps.show(feet, h, dt, time, 0);
    if (!on) return; const a = world.audio();
    if (passed(T.fist)) { self.ultra = true; paintHair(host); self.whoosh(1.2); self.sound('kiBurst', { volume: 0.7, rate: 1.2 }); }
    if (passed(3.6)) self.sound('ssbVoice', { offset: 4.8 - (T.burst - 3.6), volume: 1.5, length: 3.4 });
    if (passed(T.claw)) { self.whoosh(1.8); self.sound('charge', { volume: 1.2, rate: 0.6, wet: 0.3 }); }
    if (passed(T.shout)) { world.shake(0.5); self.sound('kiBurst', { volume: 1.1, wet: 0.3 }); }
    if (passed(T.dark)) { self.whoosh(2.4); self.sound('kiBurst', { volume: 1.2, rate: 1.3 }); }
    if (passed(T.pillar)) {
      world.flash(0.9); world.shake(2.5); self.sound('nuclear', { volume: 0.9, wet: 0.5 }); self.sound('bassDrop', { volume: 2.4, wet: 0.3 }); world.blast?.(host.x, host.z, 40 + 25 * h, 0.8, host.y);
      for (let i = 0; i < 70; i++) { const q = rnd(0, 6.28), sp = rnd(2, 7) * h; world.dust.emit(V.set(feet.x + Math.cos(q) * h, feet.y + 0.05 * h, feet.z + Math.sin(q) * h), at2.set(Math.cos(q) * sp, rnd(0.1, 0.8) * h, Math.sin(q) * sp), rnd(0.8, 1.8), rnd(0.3, 0.8) * h, 0.22, feet.y); }
    }
    if (passed(T.swirl)) { self.whoosh(2.6); self.sound('bassDrop', { volume: 1.4, wet: 0.3 }); }
    if (passed(T.stare)) { calm(); a?.dim(1); }

    const env = (from, till, rise = 0.12, fall = 0.4) => smoothstep(t, from, from + rise) * (1 - smoothstep(t, till, till + fall)), pillar = env(T.pillar, T.swirl - 0.05, 0.1, 0.35);
    streak.show(feet, 2.2 * h, 8 * h, time, smoothstep(t, T.dark, T.pillar + 0.3) * 0.6, env(T.dark, T.pillar + 0.1, 0.06, 0.25));
    const age = (t - T.pillar) / (T.near + 0.2 - T.pillar); if (age > 0 && age < 1) swirl.show(feet, h * (1.6 + 2.6 * age), h * (2.8 - 1.2 * age), time, age, smoothstep(age, 0, 0.1) * (1 - smoothstep(age, 0.6, 1))); else swirl.hide();
    if (pillar > 0.01) { column.show(feet, 1.7 * h, 7 * h, { time: time * 1.3, k: pillar, hollow: 1 }); dome.show(feet, 2 * h, 3.2 * h, { time: time * 1.4, k: pillar * 0.9, wild: 2.4, hollow: 0.35 }); } else { column.hide(); dome.hide(); }
    const fly = t - T.pillar; rocks.visible = fly > 0 && fly < 2.2; if (rocks.visible) { seeds.forEach((s, i) => { const r = (s.r + s.out * fly) * h; M.compose(V.set(feet.x + Math.cos(s.a) * r, feet.y + h * (s.up * fly - 4.2 * fly * fly), feet.z + Math.sin(s.a) * r), Q.setFromEuler(E.set(fly * s.spin, i, fly * s.spin * 0.7)), S.set(1.2, 0.7, 0.95).multiplyScalar(s.s * h * 2.2 * smoothstep(V.distanceTo(camera.position), 1.5 * h, 3 * h))) /* yang mendekati kamera mengecil, tidak menutup layar */; rocks.setMatrixAt(i, M); }); rocks.instanceMatrix.needsUpdate = true; }
    if (!self.air && t > 0.3 && t < T.crouch && Math.random() < dt * 40) { const q = rnd(0, 6.28), d = rnd(0.6, 2) * h; V.set(feet.x + Math.cos(q) * d, 0, feet.z + Math.sin(q) * d); V.y = heightAt(V.x, V.z); world.dust.emit(V, at2.set(-Math.sin(q) * h, rnd(0.1, 0.5) * h, Math.cos(q) * h), rnd(0.8, 1.5), rnd(0.1, 0.35) * h, 0.14, V.y); }
    // wajah: tenang, menggeram saat mencakar, berteriak, lalu menatap dari bawah alis
    host.mien?.show(t < T.claw ? { calm: 0.35, y: t > T.bow ? 0.4 : 0 } : t < T.shout - 0.05 ? { grit: 1, rage: 1 } : t < T.swirl ? { open: 1, rage: 1 } : t < T.rise ? { rage: 0.7, blink: 0.9 } : t < T.stare ? { rage: 0.35 } : { rage: 0.4, blink: 0.12, y: 0.32 });
    const f = host.flare, surge = Math.exp(-Math.max(0, t - T.pillar) * 1.5) * (t > T.pillar ? 1 : 0); f.color = 0xc9b8ff; f.k = h * (1.6 * cloak + 6 * surge) * (1 - smoothstep(t, T.done - 0.6, T.done)); f.at.copy(feet).addScaledVector(F, 1.1 * h).addScaledVector(L, 0.5 * h).y += 0.9 * h;
    if (t > T.claw && t < T.swirl) world.shake(t > T.pillar ? 0.5 : 0.06);
    const s = world.screen; s.center.set(0.5, 0.5); s.dim = 0; s.vignette = 0.35; s.chroma = 1.2 * surge + (t > T.shout && t < T.burst ? 0.5 : 0); s.lines = t > T.shout && t < T.burst || t > T.crouch && t < T.near ? 0.8 : 0;
    if (t >= T.done) { hide(); host.flare.color = undefined; self.finish(); }
  };

  self.frame = () => {
    const t = self.t; dark.visible = false; if (self.phase !== 'on' || t > T.done - 0.5) return; const { feet, F, L } = self, go = (a, b) => smoothstep(t, a, b);
    const at = (d, a, y, aim, fov, id) => self.shot(eye.copy(feet).addScaledVector(F, Math.cos(a) * d * h).addScaledVector(L, Math.sin(a) * d * h).setY(feet.y + y * h), P.copy(feet).setY(feet.y + aim * h), fov, id);
    const face = (d, a, y, fov, id, aimY = 0) => { host.rig.headBone.getWorldPosition(at2); self.shot(eye.copy(at2).addScaledVector(F, Math.cos(a) * d * h).addScaledVector(L, Math.sin(a) * d * h).setY(at2.y + y * h), P.copy(at2).setY(at2.y + aimY * h), fov, id); };
    if (t < T.torso) { const k = go(0, T.torso); at(lerp(1.5, 0.95, k), lerp(2.85, 2.3, k), lerp(0.42, 0.5, k), lerp(0.72, 0.6, k), 48, 'back!'); }
    else if (t < T.hand) { const k = go(T.torso, T.hand); at(0.66, lerp(0.45, 0.2, k), 0.62, lerp(0.66, 0.62, k), 48, 'torso!'); }
    else if (t < T.face) self.shot(eye.copy(self.palm).addScaledVector(F, 0.3 * h).addScaledVector(L, -0.12 * h).addScaledVector(THREE.Object3D.DEFAULT_UP, 0.02 * h), P.copy(self.palm), 38, 'hand!');
    else if (t < T.claw) { const k = go(T.face, T.face + 0.25); at(0.78, 0.12, 0.95, lerp(0.7, 0.88, k), 44, 'face!'); }
    else if (t < T.shout) { const k = go(T.claw, T.shout); at(lerp(0.86, 0.92, k), 0.05, 0.72, 0.72, 48, 'claw!'); }
    else if (t < T.burst) { const k = go(T.shout, T.shout + 0.3), q = go(T.burst - 0.16, T.burst); at(lerp(lerp(0.92, 0.66, k), 2.4, q), 0.06, lerp(0.72, 0.84, k), lerp(0.88, 0.75, q), 50, 'claw!'); }
    else if (t < T.swirl) { const k = go(T.burst, T.swirl), black = t > T.dark && t < T.pillar; at(lerp(5.4, 6.4, k), 0.3, 0.14, lerp(1.1, 1.9, k), 54, 'far!'); if (black) { dark.visible = true; dark.material.uniforms.k.value = 0.985; dark.material.uniforms.depth.value = -0.999; } }
    else if (t < T.near) { const k = go(T.swirl, T.near); at(lerp(5.2, 0.95, k), lerp(0.3, 0, k), lerp(0.3, 0.78, k), lerp(1.2, 0.62, k), 52, 'rush!'); }
    else if (t < T.rise) face(lerp(0.62, 0.52, go(T.near, T.rise)), 0, 0.12, 40, 'hair!', 0.05);
    else if (t < T.stare) { const k = go(T.rise, T.stare); at(0.72, 0, lerp(0.8, 0.92, k), lerp(0.7, 0.9, k), 42, 'rise!'); }
    else face(lerp(0.58, 0.46, go(T.stare, T.done)), 0.03, 0.02, 34, 'stare!', 0.03);
  };
  return self;
}
