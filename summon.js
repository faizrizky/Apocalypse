// Kuchiyose: Kurama (Ctrl+4). Gigit ibu jari, segel, tangan menapak tanah, garis segel menjalar, asap meledak, dan Kurama muncul dengan Naruto di atas kepalanya.
// Naruto biasa: Kurama normal. Biju Mode: Kurama Biju, terbentuk dari api chakra. Sesudah itu Kurama ditunggangi (host.ride, dibaca jaeger.js): W/S/A/D dan Shift menggerakkannya
// dengan klip larinya sendiri, klik mencakar, Ctrl+1/2 Odama Rasengan dan Rasenshuriken gabungan (rasengan.js; Biju: chou.js), Ctrl+3 Bijuudama Rasenshuriken, Ctrl+4 Bijuudama, Ctrl+5 memulangkannya.
import * as THREE from 'three';
import { pose, blend, C, ANKLE } from './rig.js';
import { base } from './thor.js';
import { makeBeast, makeGolden } from './kurama.js';
import { makeWipe } from './biju.js';
import { fillOf, percent, common, put, makeDama, makeFeed, SWING, NOISE, FLAT, AZURE, VIOLET, RED } from './bijuudama.js';
import { makeBlades } from './chou.js';
import { makePuffs } from './chakra.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const UP = new THREE.Vector3(0, 1, 0), STAND = pose(), SIZE = 44; // SIZE x tinggi Naruto = skala Kurama: badannya sekitar 85 m, kepalanya sembilan kali tinggi Naruto (perkiraan penggemar: Kurama ±100 m)

const INK = `uniform float time, k, draw; varying vec2 p; ${NOISE}
  float line(float x, float w){ return 1. - smoothstep(w * .45, w, abs(x)); }
  void main(){ float r = length(p), a = atan(p.y, p.x); if (r > 1. || r > draw) discard;
    float s = a / 6.2831853 * 16., id = floor(s + .5), x = (fract(s + .5) - .5) * r * .39, reach = .55 + .42 * h2(vec2(id, 3.)), v = line(x + .012 * sin(r * 40. + id * 5.), .011) * step(r, reach);
    float cell = floor(r * 34.), glyph = step(.45, h2(vec2(id, cell))) * line(x, .006 + .034 * h2(vec2(cell, id + 7.))) * step(.22, fract(r * 34.)) * step(r, reach) * step(.16, r); // huruf-huruf segel di sepanjang garis
    v = max(v, glyph); for (int i = 0; i < 3; i++) v = max(v, line(r - vec3(.15, .42, .72)[i], .008)); v = max(v, line(length(p) - .09, .02));
    float edge = smoothstep(draw, draw - .08, r); gl_FragColor = vec4(mix(vec3(.9, .1, .01), vec3(.012, .004, .004), edge), v * k); }`;
// berdiri rapat; berlutut: lutut kanan di tanah di bawah pinggul, telapak kiri rata di depan dengan betis tegak. Tangan ditaruh lewat IK (self.reach), jadi pas di mulut, dada, dan tanah
const FEET = { R: { a: [7, ANKLE, -3], kn: 0.15, ty: 0.25 }, L: { a: [7, ANKLE, 4], kn: 0.15, ty: 0.15 } }, KNEE = { R: { a: [6, 10, -12], tp: 1.05, kn: 0.08 }, L: { a: [8, ANKLE, 15], kn: 0.18 } };
const BITE = pose({ hy: -1.2, bp: 0.03, sp: 0.1, np: 0.16, R: { u: [0.45, -0.7, 0.55], f: [-0.4, 0.8, 0.45], curl: 1.25, ...FEET.R }, L: { u: [0.3, -0.94, -0.1], f: [0.15, -0.9, 0.35], curl: 1, ...FEET.L } });
const SEALS = pose({ hy: -2, bp: 0.04, sp: 0.08, np: 0.1, R: { u: [0.6, -0.72, 0.35], f: [-0.7, 0.35, 0.6], curl: 0.1, ...FEET.R }, L: { u: [0.6, -0.72, 0.35], f: [-0.7, 0.35, 0.6], curl: 0.1, ...FEET.L } });
const SLAP = pose({ hy: -15.8, hz: 2, bp: 0.86, sp: 0.6, np: -0.8, R: { cf: 0.5, u: [0.15, -0.7, 0.7], f: [0, -0.9, 0.43], curl: 0, ...KNEE.R }, L: { u: [0.5, -0.5, 0.7], f: [-0.1, -0.5, 0.86], curl: 0.35, ...KNEE.L } });
const LOOKUP = pose({ hy: -15.8, hz: 2, bp: 0.8, sp: 0.5, np: -1, R: { cf: 0.5, u: [0.15, -0.7, 0.7], f: [0, -0.9, 0.43], curl: 0, ...KNEE.R }, L: { u: [0.5, -0.5, 0.7], f: [-0.1, -0.5, 0.86], curl: 0.35, ...KNEE.L } }); // mengangkat wajah di atas kepala Kurama
const TALL = pose({ hy: -1, sp: -0.05, np: -0.02, R: { u: [0.42, -0.9, -0.1], f: [0.2, -0.95, 0.2], curl: 1.2, ...FEET.R }, L: { u: [0.42, -0.9, -0.1], f: [0.2, -0.95, 0.2], curl: 1.2, ...FEET.L } });
const RUNNING = pose({ hy: -8.5, hz: 1.5, bp: 0.34, sp: 0.2, np: -0.42, R: { u: [0.5, -0.72, -0.48], f: [0.3, -0.65, 0.7], curl: 1.2, a: [9, ANKLE, -8], kn: 0.25, ty: 0.3 }, L: { u: [0.5, -0.72, -0.4], f: [0.3, -0.6, 0.74], curl: 1.2, a: [9, ANKLE, 9], kn: 0.25, ty: 0.2 } }); // Kurama berlari: merunduk, satu kaki di depan
export const RAISE = pose({ hy: -5, bp: -0.02, sp: -0.08, np: -0.2, R: { cu: 0.6, u: [0.2, 0.96, 0.12], f: [0.05, 0.99, 0.06], curl: 0.05, a: [9.5, ANKLE, -5], kn: 0.3, ty: 0.35 }, L: { u: [0.5, -0.8, -0.3], f: [0.3, -0.5, 0.8], curl: 1.3, a: [9.5, ANKLE, 7], kn: 0.3, ty: 0.25 } }); // lengan kanan lurus ke atas menyalurkan chakra
const rubble = () => { const g = new THREE.IcosahedronGeometry(1, 1), at = g.attributes.position, q = new THREE.Vector3(); for (let i = 0; i < at.count; i++) { q.fromBufferAttribute(at, i); const k = 0.72 + 0.5 * Math.abs(Math.sin(q.x * 5.1 + 1.3) * Math.cos(q.y * 4.3 + q.z * 3.7)); at.setXYZ(i, q.x * k * 1.25, q.y * k * 0.62, q.z * k); } g.computeVertexNormals(); return g; }; // pecahan tanah pipih tak beraturan

export function makeSummon(host, world, stage, [plain, biju]) {
  const { scene, heightAt, dust } = world, h = stage.h, S = SIZE * h, beast = makeBeast(plain), wipe = makeWipe(), golden = makeGolden(biju, beast, m => wipe.wrap(m, 1)), v = () => new THREE.Vector3(), P = v(), V = v(), F = v(), L = v(), foot = v(), ground = v();
  beast.group.scale.setScalar(S); beast.group.rotation.order = 'YXZ'; beast.group.visible = golden.group.visible = false; golden.group.rotation.order = 'YXZ'; scene.add(beast.group, golden.group); wipe.u.wSize.value = 0.5 * S; wipe.u.wGlow.value = 1.9;
  let body = beast, burn = 1, ash = 0; // burn: garis api pembentuk Kurama Biju 0..1, ash: sisa detik Kurama Biju larut saat pulang
  const act = { strain: 0, open: 0, raise: 0, still: 0, fan: 0, pour: { at: new THREE.Vector3(), r: 1, k: 0 } }, calm = () => { Object.assign(act, { strain: 0, open: 0, raise: 0, still: 0, fan: 0, exact: false }); act.pour.k = 0; }; // still: Kurama Biju duduk tegak, fan: ekornya mengipas, pour: ujung ekor mendekati bola dan menyalurkan chakra // diatur jurus; dibaca tiap langkah
  // ---- tunggangan ----
  let lastStep = 0, hitDue = [], hits = 0, tilt = 0, climb = 1, falling = -1, hover = 0, speed = 0, yell = 0, yelled = 1; const from = v();
  const ride = {
    act, calm, S, get body() { return body; }, get gold() { return body === golden; }, hover: 0, // hover: meter di atas ubun-ubun (melayang di antara telinganya)
    seat: v(), focus: v(), reach: 1.05 * S, get pitch() { return body === golden ? 0.66 : 0.44; }, get tilt() { return body === golden ? 0.14 : 0.2; } /* kamera tetap di atas ekor tapi pandangannya diangkat: horizon dan langit terlihat */, /* kamera bawaan: seluruh badan terlihat; Kurama Biju dilihat lebih dari atas supaya ekornya tidak menutupi */ stance(out) { return blend(out, TALL, RUNNING, smoothstep(Math.abs(speed), 36, 76)); }, jog: 36, dash: 92, turn: 0.6, margin: 45, shadow: 0.95 * S,
    step(dt, time, walk, yawRate) {
      speed = approach(speed, walk, 3, dt);
      F.set(Math.sin(host.heading), 0, Math.cos(host.heading)); L.set(F.z, 0, -F.x); foot.set(host.x, 0, host.z);
      const front = Math.max(heightAt(host.x + F.x * 0.28 * S, host.z + F.z * 0.28 * S), heightAt(host.x, host.z) - 4), back = Math.max(heightAt(host.x - F.x * 0.24 * S, host.z - F.z * 0.24 * S), heightAt(host.x, host.z) - 4), y = (front + back) / 2;
      ground.y = ride.fresh ? y : approach(ground.y, y, 3, dt); tilt = ride.fresh ? 0 : approach(tilt, -Math.atan2(front - back, 0.52 * S), 2, dt); ride.fresh = false; foot.y = ground.y;
      body.group.position.copy(foot); body.group.rotation.set(tilt, host.heading, 0);
      if (body === golden) { burn = Math.min(1, burn + dt / 1.5); wipe.u.wTime.value = time; wipe.u.wLine.value = burn < 1 ? foot.y + S * lerp(-0.1, 1.9, burn ** 1.4) : 1e6; }
      yell = Math.max(0, yell - dt); const jaw = yell > 0 ? smoothstep(yelled - yell, 0, 0.16) * smoothstep(yell, 0, 0.32 * yelled) * (0.92 + 0.08 * Math.sin(time * 38)) : 0; // rahang: menyentak terbuka, menutup seiring aumannya mengecil
      body.update(dt, { ...act, open: Math.max(act.open, jaw), raise: act.exact ? act.raise : Math.max(act.raise, 0.62), still: Math.max(act.still, body === golden ? 0.5 * (1 - 0.8 * smoothstep(Math.abs(speed), 26, 70)) : 0) /* dada lebih tegak: Naruto di kepalanya terlihat dari belakang */, move: walk, stride: 0.72 * S, turning: Math.abs(walk) < 2 ? yawRate * 0.9 : 0 });
      body.seat(ride.seat); hover = approach(hover, ride.hover, 2.2, dt); ride.seat.y += hover; if (climb < 1) { climb = Math.min(1, climb + dt / 0.9); ride.seat.lerpVectors(from, P.copy(ride.seat), smoothstep(climb, 0, 1)); } // terangkat bersama Kurama di balik asap
      ride.focus.copy(ride.seat); ride.focus.y -= 0.03 * S;
      if (body.stepped !== lastStep) { // tiap pijakan: bumi bergetar, debu, bangunan di bawahnya hancur
        lastStep = body.stepped; const run = smoothstep(Math.abs(walk), 38, 84), side = lastStep % 2 ? 1 : -1; pound(0.27 * side, 0.12 + 0.12 * run, 0.7 + 1.2 * run, 14 + 12 * run); world.blast?.(host.x + F.x * 0.1 * S, host.z + F.z * 0.1 * S, 0.3 * S, 0.7);
      }
      hitDue = hitDue.filter(x => { if ((x.t -= dt) > 0) return true; pound(0, 0.42, 3.2, 46); world.blast?.(host.x + F.x * 0.42 * S, host.z + F.z * 0.42 * S, 0.34 * S, 1.3); world.audio()?.play('blast', { volume: 1.6, rate: 0.5, wet: 0.5 }); world.audio()?.play('langkah', { volume: 1.3, rate: 0.8 }); return false; });
    },
    yell(s) { yell = yelled = s; }, // Kurama mengaum s detik
    attack() { if (hitDue.length) return; hitDue.push({ t: body.attack(hits++) * 0.42 }); world.audio()?.play('kyuubiPendek', { volume: 1.3, wet: 0.4 }); ride.yell(1.9); world.audio()?.whoosh(1.6); },
    quit() { end(); }
  };
  const pound = (side, ahead, power, n) => { // hantaman telapak: posisi relatif badan
    const x = host.x + F.x * ahead * S + L.x * side * S * 0.6, z = host.z + F.z * ahead * S + L.z * side * S * 0.6, y = heightAt(x, z); world.shake(power); world.audio()?.play('langkah', { volume: 0.35 + 0.3 * power, rate: 0.85 + 0.15 * Math.random() }); world.audio()?.thud?.(4 + 4 * power);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = rnd(4, 15) * (0.8 + 0.4 * power); dust.emit(P.set(x + Math.cos(a) * 0.04 * S, y + 0.4, z + Math.sin(a) * 0.04 * S), V.set(Math.cos(a) * s, rnd(0.6, 4), Math.sin(a) * s), rnd(1.2, 2.6), rnd(2.5, 7), 0.4, y); }
  };
  const clouds = makePuffs(scene, 900, 0xffffff, 0.5), CAM = world.camera.position;
  // kepulan kartun: gumpalan besar menutupi seluruh badan (kepala sampai ekor) dalam sekejap, lalu mengembang, naik, dan menipis. Gumpalan yang tepat di depan kamera dilewati, supaya layar tidak putih.
  const smoke = (life, n, size = 1) => { for (let i = 0; i < n; i++) { const wave = i < n * 0.55 ? 0 : i < n * 0.85 ? 1 : 2, a = Math.random() * 6.28, d = S * rnd(0, 0.34), z = rnd(-0.62, 0.55) * S, y = S * rnd(0, 0.5) * size; P.copy(foot).addScaledVector(F, z).addScaledVector(L, Math.cos(a) * d).setY(foot.y + y); if (P.distanceTo(CAM) < S * 0.3) continue; clouds.emit(P, V.set(Math.cos(a) * S * rnd(0.1, 0.32), rnd(0.04, 0.3) * S, Math.sin(a) * S * rnd(0.1, 0.32)), rnd(1.05, 1.9) * life, S * rnd(0.055, 0.13) * size * (1 + 0.25 * wave), wave * 0.18 + rnd(0, 0.12)); } for (let i = 0; i < 120; i++) { const a = Math.random() * 6.28, s = rnd(14, 60); dust.emit(P.set(foot.x + Math.cos(a) * S * 0.2, foot.y + 0.5, foot.z + Math.sin(a) * S * 0.2), V.set(Math.cos(a) * s, rnd(1, 10), Math.sin(a) * s), rnd(1.6, 3.2), rnd(4, 12), 0.45, foot.y); } };
  const end = () => { host.ride = null; beast.group.visible = golden.group.visible = false; ash = 0; calm(); ride.hover = hover = 0; hitDue = []; climb = 1; falling = -1; };
  // Kurama berdiri di bawah Naruto: badannya ditaruh di belakang supaya kepalanya tepat di titik pemanggilan. Dipakai juga oleh Chou Biju Rasenshuriken
  const mount = stage.mount = (gold, at) => {
    F.set(Math.sin(host.heading), 0, Math.cos(host.heading)); L.set(F.z, 0, -F.x); body = gold ? golden : beast; beast.group.visible = golden.group.visible = false; ash = 0; burn = gold ? 0 : 1; wipe.u.wLine.value = -1e6; ride.hover = hover = 0;
    beast.group.scale.setScalar(S); body.group.position.copy(at); body.group.rotation.set(0, host.heading, 0); body.update(0.016, { ...act, raise: 0.62 }); body.seat(P); from.copy(at); climb = 0; ride.fresh = true;
    host.x -= P.x - at.x; host.z -= P.z - at.z; foot.set(host.x, at.y, host.z); body.group.visible = true; host.ride = ride; ride.focus.copy(at); lastStep = body.stepped;
    smoke(1, 340); // Kurama Biju juga muncul di balik kepulan asap
    const a = world.audio(); world.shake(14); world.flash(0.15); world.blast?.(host.x, host.z, S * 0.45, 0.9); a?.play('blast', { volume: 2.4, rate: 0.4, wet: 0.6 }); a?.play('rumble', { volume: 2.2, rate: 0.5, length: 5 }); a?.play('puffKurama', { volume: 3.2, wet: 0.3 }); if (gold) a?.play('jubah', { volume: 2, rate: 0.75, wet: 0.4 });
  };
  // pulang: Kurama menjadi asap, Naruto turun ke tanah dari ketinggian kepalanya
  const fall = { seat: v(), focus: v(), reach: 20, jog: 0, dash: 0, turn: 0, margin: 0, shadow: 60, step(dt) { falling += dt / 1.25; const y = heightAt(host.x, host.z), k = Math.min(1, falling); fall.seat.set(host.x, lerp(from.y, y, k * k), host.z); fall.focus.copy(fall.seat).y += 0.5 * h; if (falling >= 1) { host.ride = null; falling = -1; world.shake(2); host.kick({ hy: -80, sp: 3 }); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, s = rnd(3, 11); dust.emit(P.set(host.x, y + 0.2, host.z), V.set(Math.cos(a) * s, rnd(0.4, 2), Math.sin(a) * s), rnd(0.7, 1.5), rnd(0.6, 1.8), 0.4, y); } } }, attack() {}, quit() { end(); } };

  // ---- pemanggilan ----
  const T = { slap: 1.25, ink: 1.32, smoke: 1.95, roar: 3.35, rise: 6.7, done: 7.9 }, self = base(host, world, { code: 'Digit4', ctrl: true }, T.done); self.h = h; const hands = { k: 0, R: v(), L: v(), pole: [0.9, -0.5, -0.2], palm: {} };
  const PALMS = { bite: { R: { f: new THREE.Vector3(0.5, 0.8, 0.2), n: new THREE.Vector3(0.3, 0, -1) } }, seal: { R: { f: new THREE.Vector3(0.13, 1, 0.12), n: new THREE.Vector3(1, -0.13, 0) }, L: { f: new THREE.Vector3(-0.13, 1, 0.12), n: new THREE.Vector3(-1, -0.13, 0) } }, slap: { R: { f: new THREE.Vector3(0.15, -0.12, 1), n: new THREE.Vector3(0, -1, -0.1) }, L: { f: new THREE.Vector3(-0.35, -0.35, 0.9), n: new THREE.Vector3(0, -1, -0.3) } } };
  const spotOf = (out, f, l, u) => host.root.worldToLocal(out.copy(self.feet).addScaledVector(self.F, f * h).addScaledVector(self.L, l * h).setY(self.feet.y + u * h));
  const inkGeo = new THREE.PlaneGeometry(2, 2, 40, 40).rotateX(-Math.PI / 2), inkAt = inkGeo.attributes.position, inkBase = inkAt.array.slice(), ink = put(scene, inkGeo, FLAT, INK, { draw: { value: 0 } }, { order: 0 }); Object.assign(ink.material, { polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 }); const spot = v();
  self.stopped = () => { ink.visible = false; end(); };
  const kill = self.kill; self.kill = () => { kill(); self.stopped(); clouds.kill(); };
  self.press = () => { if (!host.ride) self.start(); }; const none = () => {}, home = { key: { code: 'Digit5', ctrl: true }, busy: false, reach: null, phase: 'idle', t: 0, press() { if (host.ride === ride && !host.skill?.busy) leave(); }, release: none, space: none, pose: none, update: none, kill: none }; // Ctrl+5: Kurama pulang
  const leave = stage.dismount = () => {
    from.copy(ride.seat); F.set(Math.sin(host.heading), 0, Math.cos(host.heading)); L.set(F.z, 0, -F.x); if (body === golden) { ash = 1; world.audio()?.whoosh(1.8); smoke(0.8, 300, 0.85); } else { smoke(0.8, 300, 0.85); beast.group.visible = false; } world.shake(6); world.audio()?.play('puffKurama', { volume: 3.2, wet: 0.3 }); hitDue = []; calm(); ride.hover = hover = 0;
    host.x = from.x; host.z = from.z; falling = 0; host.ride = fall; fall.seat.copy(from); fall.focus.copy(from);
  };
  self.start = () => {
    if (!self.begin()) return; world.audio()?.whoosh(1.2); self.sound('segel', { volume: 1.6, offset: 0.38 }); self.sound('kuchiyose', { volume: 1.5, delay: 0.4 }); /* selesai diucapkan tepat saat telapak menghantam tanah */ spot.set(host.x, heightAt(host.x, host.z), host.z);
    for (let i = 0; i < inkAt.count; i++) { const x = inkBase[i * 3] * 6 * h, z = inkBase[i * 3 + 2] * 6 * h; inkAt.setXYZ(i, x, heightAt(spot.x + x, spot.z + z) - spot.y, z); } inkAt.needsUpdate = true; ink.position.copy(spot).y += 0.03 * h;
  };
  self.hud = () => `KUCHIYOSE: KURAMA · ${self.t < T.smoke ? 'Kuchiyose no Jutsu!' : 'KURAMA!'}`;
  self.pose = (want, dt, time) => {
    const out = self.drive(want, [[0.32, BITE], [0.5, BITE], [0.72, SEALS], [1.05, SEALS], [T.slap, SLAP], [T.smoke + 0.3, SLAP], [T.roar, LOOKUP], [T.rise, LOOKUP], [T.rise + 0.6, TALL], [T.done, STAND]], dt, false); if (!out) { self.reach = null; return; }
    const t = self.t, on = self.phase === 'on', win = (a, b, c, d) => on ? smoothstep(t, a, b) * (1 - smoothstep(t, c, d)) : 0, bite = win(0.05, 0.3, 0.5, 0.62), seal = win(0.55, 0.72, 1.02, 1.12), slap = win(1.1, T.slap, T.rise - 0.1, T.rise + 0.25);
    self.stiff = on && Math.abs(t - T.slap) < 0.25 ? 3.4 : 1.8; blend(want, want, out, self.enter); hands.k = Math.max(bite, seal, slap); self.reach = hands.k > 0.001 ? hands : null;
    if (slap >= seal && slap >= bite) { spotOf(hands.R, 0.36, -0.06, 0.05); spotOf(hands.L, 0.3, 0.13, 0.335); hands.palm = PALMS.slap; hands.pole = [0.9, 0.1, -0.5]; } // telapak kanan menapak, tangan kiri di atas lutut
    else if (seal >= bite) { const jab = 0.012 * Math.sin(time * 26); spotOf(hands.R, 0.2, -0.016, 0.7 + jab); spotOf(hands.L, 0.2, 0.016, 0.7 + jab); hands.palm = PALMS.seal; hands.pole = [1, -0.15, 0]; }
    else { spotOf(hands.R, 0.17, -0.05, 0.79); spotOf(hands.L, 0.05, 0.2, 0.42); hands.palm = PALMS.bite; hands.pole = [0.9, -0.6, 0.1]; } // ibu jari kanan di mulut
  };
  self.update = (dt, time) => {
    self.frameOf(); if (host.ride && !host.active) end();
    clouds.update(dt, 2.2);
    if (ash > 0) { ash = Math.max(0, ash - dt / 1.1); wipe.u.wTime.value = time; wipe.u.wLine.value = foot.y + S * lerp(-0.2, 1.9, ash); if (ash === 0) golden.group.visible = false; } // Kurama Biju larut dari atas ke bawah
    if (self.phase !== 'on') return;
    const before = self.t, t = self.t += dt * (self.t < T.smoke ? 0.85 : 1), passed = x => before < x && t >= x, a = world.audio();
    if (passed(T.ink)) { world.shake(3); a?.play('shake', { volume: 1.6, rate: 0.8 }); a?.play('blast', { volume: 0.8, rate: 1.1 }); self.puff(26, 9); }
    if (passed(T.smoke)) mount(!!host.gold, spot);
    if (passed(T.roar)) { a?.play('kuramaAuman', { volume: 2.2, wet: 0.4 }); ride.yell(3.9); a?.play('bassDrop', { volume: 2 }); }
    const roar = smoothstep(t, T.roar - 0.45, T.roar + 0.15) * (1 - smoothstep(t, T.roar + 3.1, T.roar + 4)); Object.assign(act, { strain: 0.85 * roar, raise: roar });
    if (ink.show(null, 1, time, 0.92 * smoothstep(t, T.ink, T.ink + 0.05) * (1 - smoothstep(t, T.roar + 0.5, T.done - 0.3)))) ink.material.uniforms.draw.value = smoothstep(t, T.ink, T.smoke + 0.05);
    world.shake(6 * roar); const s = world.screen, dusk = smoothstep(t, T.smoke, T.roar) * (1 - smoothstep(t, T.done - 0.8, T.done)); s.center.set(0.5, 0.5); s.dim = 0.3 * dusk; s.vignette = 0.4 * dusk; s.chroma = 0.9 * roar; s.lines = 0.5 * roar;
    if (t >= T.done) { ink.visible = false; calm(); self.finish(); }
  };
  const wide = stage.wide = () => Math.max(1, 0.95 / world.camera.aspect); /* layar tegak (HP): mundur supaya badannya tetap muat */ const eye = v(), look = v(), shot = (at, d, a, y, aim, fov, id) => { eye.copy(at).addScaledVector(self.F, Math.cos(a) * d).addScaledVector(self.L, Math.sin(a) * d).setY(at.y + y); self.shot(eye, look.copy(at).setY(at.y + aim), fov, id); };
  self.frame = () => { // sesudah mengaum, kamera kembali ke kamera permainan di belakang kepala Kurama
    const t = self.t; if (self.phase !== 'on' || t < 0.08 || t > T.done - 0.75) return;
    if (t < 1.1) shot(self.feet, lerp(2.1, 1.8, t) * h, 0.35, 0.85 * h, 0.66 * h, 44, 'clasp'); else if (t < T.smoke - 0.05) shot(self.feet, lerp(2.4, 4.4, smoothstep(t, T.slap, T.smoke)) * h, 0.65, lerp(0.8, 2.3, smoothstep(t, T.slap, T.smoke)) * h, 0.25 * h, 52, 'ink'); // segel menjalar dari telapak
    else { const k = smoothstep(t, T.smoke, T.roar + 0.4); shot(spot, S * lerp(0.95, 0.72, k) * wide(), lerp(0.6, 0.38, k), 0.06 * S, lerp(0.2, 0.33, k) * S, 62, 'appear'); } // dari tanah, mendongak ke raksasa itu
  };

  return [self, makeKuramaDama(host, world, stage, ride), makeKuramaDama(host, world, stage, ride, true), home];
}

// ---- Ctrl+3 di atas Kurama, gabungan (Bijuudama Rasenshuriken, avatar Kurama melawan Sasuke): Bijuudama memadat di mulut Kurama yang mendongak, Naruto menyalurkan angin dari
// tangannya sampai bola itu berbilah Rasenshuriken, lalu Kurama menunduk ke sasaran dan menembak ----
// plain (Ctrl+4): Bijuudama saja, seperti Kurama melawan Minato; tanpa bilah angin Naruto
function makeKuramaDama(host, world, stage, ride, plain = false) {
  const { act, S } = ride;
  const T = { form: 0.7, full: 3.6, crush: 3.8, ready: 4.6, wind: 4.75, go: 5.4, done: 1.6 }, { scene, heightAt, dust } = world, self = common(host, world, stage, plain ? 'Digit4' : 'Digit3', T, { hue: AZURE, ready: () => !!host.ride?.jog }), { h, target } = self;
  const v = () => new THREE.Vector3(), damas = [makeDama(world, h, VIOLET, 80), makeDama(world, h, RED, 80)], blades = makeBlades(scene, [0.5, 0.85, 1.25], 1), gust = makeFeed(world, [0.45, 0.85, 1.3], 46), feed = makeFeed(world), spin = v(); let dama = damas[0]; const at = v(), from = v(), dir = v(), jaw = v(), P = v(), V = v(), N = v(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = v(), base0 = v();
  const SLABS = 60, slabs = new THREE.InstancedMesh(rubble(), new THREE.MeshStandardMaterial({ color: 0x9a6236, roughness: 0.95, flatShading: true }), SLABS), slab = Array.from({ length: SLABS }, () => ({ p: v(), v: v(), r: new THREE.Euler(), s: 0, home: 0, lag: 0 })); slabs.castShadow = true; slabs.visible = false; slabs.frustumCulled = false; scene.add(slabs);
  let radius = 0, hitAt = 1e9, flight = 1, trim = 0; // trim: koreksi dongak kepala supaya mulut tepat mengarah ke sasaran
  self.stopped = () => { dama.hide(); blades.hide(); gust.hide(); feed.hide(); slabs.visible = false; self.hum(null); host.flare.color = undefined; ride.calm(); };
  self.start = () => {
    if (!self.begin()) return; self.endBlast(); self.charge = 0; hitAt = 1e9; trim = 0; self.aim(30 * h); dama = damas[+ride.gold]; self.sound('charge', { volume: 1.8, rate: 0.42, wet: 0.4 }); self.sound('rumble', { volume: 1.6, rate: 0.5, length: 9 });
    const yaw = Math.atan2(target.x - host.x, target.z - host.z); base0.set(host.x + Math.sin(yaw) * 0.42 * S, 0, host.z + Math.cos(yaw) * 0.42 * S); base0.y = heightAt(base0.x, base0.z);
    for (const s of slab) { const q = Math.random() * 6.28, d = S * rnd(0.02, 0.2); s.p.set(base0.x + Math.cos(q) * d, 0, base0.z + Math.sin(q) * d); s.home = heightAt(s.p.x, s.p.z); s.p.y = s.home; s.v.set(0, 0, 0); s.s = S * rnd(0.005, 0.02); s.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); s.lag = rnd(0, 0.6); }
  };
  self.hud = () => `${plain ? 'BIJUUDAMA' : 'BIJUUDAMA RASENSHURIKEN'} · ${self.t < T.crush ? (self.held && self.t >= T.full ? `mengisi terus ${percent(self.charge)}% · lepas: tembak` : `Kurama memadatkan chakra${plain ? '' : ', Naruto memberi bilah angin'} · tahan: terus mengisi`) : self.t < T.go ? 'memampatkan…' : self.t < hitAt ? 'DITEMBAKKAN!' : 'KEHANCURAN!'}`;
  self.pose = (want, dt) => { const out = self.drive(want, [[0.55, RAISE], [T.wind, RAISE], [T.go - 0.08, RAISE], [T.go + 0.08, SWING], [T.go + 0.9, SWING], [T.go + T.done, STAND]], dt, false); if (!out) return; self.stiff = self.phase === 'on' && Math.abs(self.t - T.go) < 0.4 ? 3.2 : 1.5; blend(want, want, out, self.enter); };
  self.update = (dt, time) => {
    self.frameOf(); self.updateBlast(dt, time); if (self.phase !== 'on') return; if (!host.ride) { self.cancel(); return; }
    const passed = self.tick(dt), t = self.t, pw = self.power(), sw = self.swell(), more = fillOf(self.charge), a = world.audio(), { F } = self;
    if (t < T.go) { const y = Math.atan2(target.x - host.x, target.z - host.z) - host.heading; host.heading += Math.atan2(Math.sin(y), Math.cos(y)) * (1 - Math.exp(-1.6 * dt)); } // badan sebesar itu berputar pelan
    if (passed(T.form)) a?.play('kyuubi', { volume: 1.6, rate: 0.85, wet: 0.5 });
    if (passed(T.form)) self.hum('dama'); if (!plain && passed(T.form + 1.2)) self.sound('rasenshuriken', { volume: 1.1, rate: 0.7, length: 3 });
    if (passed(T.go - (plain ? 1.35 : 1.7))) self.sound(plain ? 'bijuudamaTeriak' : 'bijuuRasen', { volume: 1.7 });
    if (passed(T.crush)) self.sound('mampat', { volume: 1.5, rate: 0.75, wet: 0.3 });
    if (passed(T.ready)) { world.shake(10); world.flash(0.12); self.sound('blast', { volume: 1.8, rate: 0.45, wet: 0.5 }); for (const s of slab) s.v.set((s.p.x - base0.x) * rnd(0.6, 1.5), rnd(12, 34), (s.p.z - base0.z) * rnd(0.6, 1.5)); } // tanah di bawah bola pecah terlempar
    // mendongak tinggi saat memadatkan, menunduk ke sasaran tepat sebelum menembak
    // kepala mendongak tinggi saat memadatkan, lalu menyesuaikan sudutnya dengan bidikan tepat sebelum menembak: mulutnya mengarah ke sasaran, bola keluar searah mulut
    const jawK = smoothstep(t, T.form - 0.35, T.form + 0.35) * (1 - smoothstep(t, T.go + 0.8, T.go + 1.4)), want = Math.atan2(target.y - at.y, Math.hypot(target.x - at.x, target.z - at.z)), got = Math.asin(clamp(jaw.y, -1, 1)); // sudut ke sasaran dan sudut mulut sebenarnya (frame lalu)
    const spit = smoothstep(t, T.go - 0.95, T.go - 0.45); // 0: kepala mendongak tinggi memadatkan, 1: menghadap bidikan (dimuntahkan ke depan)
    if (spit > 0.3 && t < T.go + 0.02) trim = clamp(trim + clamp(want - got, -0.6, 0.6) * 5 * dt, -1.4, 1.1); // rahang terbuka membelokkan arah mulut ke bawah: dikoreksi sambil jalan, bukan ditebak
    const raise = lerp(lerp(lerp(0.62, 1.25, smoothstep(t, 0.1, T.form + 0.7)), 0.62 + trim, spit), 0.62, smoothstep(t, T.go + 0.5, T.go + 1.5)); act.exact = true;
    Object.assign(act, { open: jawK, raise, strain: 0.9 * smoothstep(t, 0.2, T.form + 0.8) * (1 - smoothstep(t, T.go + 0.4, T.go + 1.5)) });
    const grown = smoothstep(t, T.form, T.full), crush = smoothstep(t, T.crush, T.ready), u = clamp((t - T.go) / flight, 0, 1), flying = t >= T.go && t < hitAt;
    if (t < T.go) { ride.body.muzzle(at, jaw); radius = (t > T.form ? 1 : 0) * S * lerp((0.006 + 0.105 * grown) * sw, 0.058 * sw, crush) * (1 + 0.02 * Math.sin(time * 27)); at.addScaledVector(jaw, radius * 0.9); } // tepat di bukaan mulut, searah rahangnya
    if (t < T.go) { const pour = smoothstep(t, T.form, T.form + 0.8) * (1 - smoothstep(t, T.wind, T.go)), p = act.pour; p.at.copy(at); p.r = Math.max(radius, h); p.k = pour; feed.show(ride, at, p.r, time, pour * smoothstep(t, T.form + 0.4, T.form + 1.2)); } else { act.pour.k = 0; feed.hide(); } // kesembilan ekor Kurama melengkung ke bola dan menuangkan chakranya selama memadat dan ditahan
    if (passed(T.go)) {
      from.copy(at); self.block(from); dir.copy(target).sub(from); flight = clamp(dir.length() / 150, 0.6, 1.5); dir.normalize(); hitAt = T.go + flight; dama.shoot(from, dir); self.hum(null); self.whoosh(2.6); world.shake(14); world.flash(0.22); world.beam?.(from.x, from.z, target.x, target.z, 20, 1.2);
      a?.play('kyuubiPendek', { volume: 1.7, rate: 0.8, wet: 0.5 }); a?.play('damaTembak', { volume: 2 }); a?.play('blast', { volume: 2.4, rate: 0.45, wet: 0.5 }); a?.play('rocket', { volume: 1.6, rate: 1.1, length: 1.6, wet: 0.3 });
    }
    if (flying) { at.lerpVectors(from, target, u * (0.7 + 0.3 * u)); radius = S * lerp(0.058, 0.13, smoothstep(u, 0, 0.6)) * sw; at.y = Math.max(at.y, heightAt(at.x, at.z) + radius * 0.7); for (let i = 0; i < 5; i++) { N.crossVectors(dir, UP).multiplyScalar(rnd(-1, 1)); P.copy(at).addScaledVector(N, radius).setY(heightAt(at.x, at.z) + 0.4); dust.emit(P, V.copy(N).multiplyScalar(40).setY(rnd(4, 18)), rnd(1.2, 2.6), rnd(4, 10), 0.45, P.y); } } // alur debu terbelah
    if (passed(hitAt)) { dama.gone(); blades.hide(); self.explode(32 * h * Math.sqrt(world.reach()) * pw); }
    if (t > T.form && t < hitAt) dama.show(dt, time, at, radius, { k: grown, hot: 0.22 * crush + 0.1 * more, flying, pull: smoothstep(t, T.form, T.form + 0.4) * (1 - smoothstep(t, T.crush, T.ready - 0.1)), quick: more, reach: 0.5 * S, size: 0.34 * S });
    const cut = plain ? 0 : smoothstep(t, T.form + 1.2, T.full + 0.1); // bilah angin Naruto melingkari bola
    if (t < hitAt && cut > 0) blades.show(at, radius * lerp(1.3, flying ? 3.2 : 2.7, cut), time, 0.95 * cut, spin.copy(UP).addScaledVector(self.L, 0.22 * Math.sin(time * 2)).normalize()); 
    if (t < T.go) { if (!plain) gust.link(self.palm, at, Math.max(radius, h), time, smoothstep(t, T.form + 0.9, T.form + 1.6) * (1 - smoothstep(t, T.wind, T.go))); gust.breath(at, Math.max(3.2 * radius, 0.16 * S), time, smoothstep(t, 0.35, T.form + 0.4) * (1 - smoothstep(t, T.crush, T.ready))); } else gust.hide();
    if (t > T.form + 0.5 && t < T.go) dama.spark(dt, at, radius, crush, base0); else dama.quiet();
    if (t >= T.go) dama.fly(time, at, radius, u, t < hitAt ? 1 : 1 - smoothstep(t, hitAt, hitAt + 0.7));
    slabs.visible = t > T.form + 0.4 && t < T.go + 3.4; if (slabs.visible) { slab.forEach((s, i) => { // bongkahan tanah terangkat, lalu terlempar
      const lift = smoothstep(t, T.form + 0.4 + s.lag, T.crush); if (t < T.ready) s.p.y = s.home + S * (-0.01 + (0.02 + 0.06 * s.lag) * lift) + 0.003 * S * Math.sin(time * 1.6 + i) * lift; else { s.v.y -= 26 * dt; s.p.addScaledVector(s.v, dt); }
      s.r.x += dt * (t < T.ready ? 0.3 * lift : 2.4); s.r.z += dt * (t < T.ready ? 0.2 * lift : 1.8); slabs.setMatrixAt(i, M.compose(s.p, Q.setFromEuler(E.copy(s.r)), Z.setScalar(s.s * Math.min(1, lift * 3) * (1 - smoothstep(t, T.go + 2, T.go + 3.3)))));
    }); slabs.instanceMatrix.needsUpdate = true; }
    if (t > T.form && t < T.go) for (let i = Math.floor(dt * 60 * (0.4 + grown) + Math.random()); i > 0; i--) { const q = Math.random() * 6.28, d = S * rnd(0.06, 0.34); P.set(base0.x + Math.cos(q) * d, 0, base0.z + Math.sin(q) * d); P.y = heightAt(P.x, P.z) + 0.3; dust.emit(P, V.set(-Math.sin(q) * 22 - Math.cos(q) * 12, rnd(1, 8), Math.cos(q) * 22 - Math.sin(q) * 12), rnd(1.2, 2.6), rnd(3, 8), 0.4, P.y); }
    world.shake((1.2 * grown + 2 * crush + more) * (1 - smoothstep(t, T.go, T.go + 0.5))); host.flare.color = 0x8a50ff; host.flare.k = t > T.form && t < hitAt ? h * (5 * grown + 4 * crush) : 0; host.flare.at.copy(at);
    const s = world.screen, dusk = smoothstep(t, 0.2, T.form + 1) * (1 - smoothstep(t, hitAt, hitAt + 0.4)); s.center.set(0.5, 0.5); s.dim = Math.max(t > hitAt ? s.dim : 0, 0.4 * dusk); if (t < hitAt) { s.vignette = 0.4 * dusk; s.chroma = 0.35 * crush; } s.lines = flying ? 0.6 : 0;
    if (t >= Math.max(hitAt + 0.9, T.go + T.done)) { self.stopped(); self.finish(); }
  };
  self.frame = () => { // sorotan singkat dari samping depan, lalu kembali ke kamera di belakang kepala Kurama
    const t = self.t; if (self.phase !== 'on' || t < 0.08 || t > T.full - 0.3) return; const q = smoothstep(t, 0.1, T.form + 2), d = (0.72 + 0.1 * q) * stage.wide() * S / h; self.shotAt(base0, d, lerp(1.25, 0.95, q), 0.07 * S / h, 0.4 * S / h, 60, 'maw');
  };
  return self;
}
