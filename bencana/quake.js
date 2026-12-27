// Gempa kiamat: jurang raksasa merambat membelah peta (lihat world.js), semburan lava, batu beterbangan, dinding debu.
import * as THREE from 'three';
import { bertekstur } from '../inti/foto.js';
import { QUAKE } from '../inti/atmosphere.js';
import { envelope, quakeOffset, quakeStages, DISASTERS, QUAKE_TIME, CHASM, FX } from '../inti/drive.js';
import { makeParticles } from '../inti/fx.js';

const rnd = THREE.MathUtils.randFloat;

// bongkahan tidak beraturan, bukan bentuk dadu yang rapi
function boulder() {
  const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + Math.sin(v.x * 4.1 + v.y * 2.3) * 0.28 + Math.sin(v.z * 5.3 - v.x * 3.7) * 0.22);
    p.setXYZ(i, v.x, v.y * 0.7, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function makeQuake({ scene, heightAt, dust, spray, onCue }) {
  const lava = makeParticles({ max: 1600, color: 0xffffff, drag: 0.25, grow: 0.5, gravity: -16, fire: true });
  const smoke = makeParticles({ max: 700, color: 0x2a1a16, drag: 0.5, grow: 4, gravity: 2.5, swirl: 2 });
  const glow = new THREE.PointLight(0xff5a14, 0, 220, 1); // selalu di scene supaya shader tidak dikompilasi ulang
  scene.add(lava.mesh, smoke.mesh, glow);
  const COUNT = 700, rocks = new THREE.InstancedMesh(boulder(), bertekstur(new THREE.MeshStandardMaterial({ color: 0x6e3f2a, roughness: 1, flatShading: true }), 'batu'), COUNT);
  const pieces = Array.from({ length: COUNT }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), size: 1, spin: 0, live: false }));
  rocks.frustumCulled = false;
  rocks.visible = false;
  rocks.layers.set(1);
  scene.add(rocks);

  const dummy = new THREE.Object3D(), P = new THREE.Vector3(), V = new THREE.Vector3();
  const state = { k: 1, time: 0, amp: 0, open: 0, reach: 0, x: 0, z: 0, dx: 1, dz: 0 };
  // shake = kuatnya guncangan (0..1), chaos = tahap akhir
  const self = { age: null, power: 0, shake: 0, chaos: 0, state };
  let next = 0, due = 0, lavaDue = 0, aftershock = 0, spit = 0;

  self.start = (player, heading, ahead = 46) => {
    self.age = 0; aftershock = 0; state.k = FX.k; QUAKE.quakeK.value = state.k; // skala terkunci saat mulai
    onCue('start');
    // jurang membentang melintang di depan pemain
    Object.assign(state, { x: player.x + Math.sin(heading) * ahead * state.k, z: player.z + Math.cos(heading) * ahead * state.k, dx: Math.cos(heading), dz: -Math.sin(heading) });
    rocks.visible = true;
  };
  self.stop = () => { if (self.age !== null) self.age = Math.max(self.age, QUAKE_TIME.calm); };
  self.offset = (x, z) => quakeOffset(x, z, state);

  // titik di sepanjang retakan utama
  const onFault = u => {
    const v = Math.sin(u * 0.045) * 14 + Math.sin(u * 0.13) * 5, k = state.k;
    P.set(state.x + (state.dx * u - state.dz * v) * k, 0, state.z + (state.dz * u + state.dx * v) * k);
    P.y = heightAt(P.x, P.z);
    return P;
  };

  self.update = (dt, time, player) => {
    lava.update(time); smoke.update(time);
    if (self.age === null) return;
    const before = self.age;
    self.age += dt;
    const passed = t => before < t && self.age >= t, { crack, split, chaos } = QUAKE_TIME;
    if (passed(crack)) onCue('crack');
    if (passed(split) || passed(split + 4)) onCue('aftershock');
    if (passed(split + 9) || passed(split + 14)) onCue('jolt');
    if (passed(chaos)) onCue('split');
    if (self.age > chaos + 3 && self.age < QUAKE_TIME.calm && (aftershock -= dt) <= 0) { aftershock = rnd(1.4, 3); onCue(Math.random() < 0.4 ? 'jolt' : 'aftershock'); }
    const stage = quakeStages(self.age);
    self.power = envelope(self.age, DISASTERS.quake);
    self.shake = stage.shake; self.chaos = stage.chaos;
    state.time = time;
    state.amp = 0.12 * stage.crack + 0.5 * stage.open + 2.6 * stage.chaos;
    state.open = stage.open;
    state.reach = stage.reach;
    QUAKE.quakeWave.value.set(state.time, state.amp, state.open);
    QUAKE.quakeFault.value.set(state.x, state.z, state.dx, state.dz);
    QUAKE.quakeReach.value = state.reach;
    QUAKE.quakeCrack.value = stage.crack;
    QUAKE.quakeChaos.value = stage.chaos;

    const k = state.k, span = Math.min(state.reach, 170);
    // ujung retakan yang merambat menyemburkan debu
    if (stage.crack > 0 && state.reach < 340) for (let i = 0; i < 4; i++) {
      onFault((i % 2 ? 1 : -1) * Math.max(0, state.reach - rnd(2, 14)));
      if (Math.random() < dt * 22 * k) dust.emit(P, V.set(rnd(-3, 3) * k, rnd(3, 11) * k, rnd(-3, 3) * k), rnd(1.2, 2.6), rnd(1, 3) * k, 0.55, P.y - 1);
    }
    // semburan lava dan asap dari dalam celah: kecil dulu, lalu menggila
    if (span > 0) for (lavaDue += dt * (330 * state.open * state.open + 260 * stage.chaos); lavaDue >= 1; lavaDue--) {
      const u = rnd(-span, span), jet = Math.sin(u * 0.21 + Math.floor(self.age * 1.3) * 2.1) > 0.8 - 0.35 * stage.chaos; // pancuran berpindah-pindah
      onFault(u);
      P.y -= CHASM.depth * k * state.open * (jet ? 0.8 : 0.9);
      lava.emit(P, V.set(rnd(-3, 3) * k, (jet ? rnd(32, 56 + 26 * stage.chaos) : rnd(4, 18)) * k, rnd(-3, 3) * k), rnd(1.6, 4) * Math.sqrt(k), rnd(0.4, jet ? 3 + 2 * stage.chaos : 1.6) * k, 1, P.y - 4);
      if (Math.random() < 0.06 + 0.1 * stage.chaos) smoke.emit(P.setY(P.y + CHASM.depth * k * 0.8), V.set(rnd(-2, 2) * k, rnd(6, 14 + 12 * stage.chaos) * k, rnd(-2, 2) * k), rnd(4, 7) * Math.sqrt(k), rnd(5, 11 + 8 * stage.chaos) * k, 0.55, -200);
    }
    glow.distance = 220 * k; glow.intensity = 130 * k * state.open * (0.8 + 0.2 * Math.sin(time * 13)) * (1 + stage.chaos);
    glow.position.set(state.x, heightAt(state.x, state.z) - 30, state.z);

    // batu besar terlempar dari retakan dan sekitar pemain; saat chaos jauh lebih banyak dan lebih besar
    for (due += dt * (10 * state.open + 260 * stage.chaos); due >= 1; due--) {
      onFault(rnd(-1, 1) * Math.max(20, span));
      if (Math.random() < 0.3 * stage.chaos) { const a = Math.random() * 6.28, r = rnd(34, 100) * k; P.set(player.x + Math.cos(a) * r, 0, player.z + Math.sin(a) * r); P.y = heightAt(P.x, P.z); }
      const c = pieces[next++ % COUNT];
      c.p.copy(P);
      c.v.set(rnd(-9, 9) * k, rnd(9, 24 + 26 * stage.chaos) * k, rnd(-9, 9) * k);
      c.size = (0.25 + Math.random() ** 4 * 4) * (0.6 + 0.7 * stage.chaos) * k;
      c.spin = rnd(-6, 6);
      c.live = true;
      dust.emit(P, V.set(rnd(-3, 3) * k, rnd(6, 20) * k, rnd(-3, 3) * k), rnd(2, 4), rnd(2.5, 6) * k, 0.45, P.y - 8);
    }
    // bongkahan tanah raksasa meloncat dari bibir jurang
    if (stage.chaos > 0.4 && (spit -= dt) <= 0) {
      spit = rnd(0.25, 0.7);
      onFault(rnd(-90, 90));
      for (let n = 0; n < 24; n++) spray.emit(P, V.set(rnd(-14, 14) * k, rnd(14, 42) * k, rnd(-14, 14) * k), rnd(1.2, 2.4), rnd(0.2, 0.9) * k, 0.9, P.y - 8);
      const c = pieces[next++ % COUNT];
      c.p.copy(P); c.v.set(rnd(-6, 6) * k, rnd(30, 46) * k, rnd(-6, 6) * k); c.size = rnd(3.5, 7) * k; c.spin = rnd(-1.5, 1.5); c.live = true;
    }
    pieces.forEach((c, i) => {
      if (c.live) {
        c.v.y -= 22 * k * dt;
        c.p.addScaledVector(c.v, dt);
        if (c.v.y < 0 && c.p.y < heightAt(c.p.x, c.p.z) - k) c.live = false;
      }
      dummy.position.copy(c.p);
      dummy.rotation.set(self.age * c.spin, self.age * c.spin * 0.6, 0);
      dummy.scale.setScalar(c.live ? c.size : 0);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    });
    rocks.instanceMatrix.needsUpdate = true;
    if (self.age >= DISASTERS.quake) {
      self.age = null; self.power = 0;
      state.amp = state.open = state.reach = glow.intensity = self.shake = self.chaos = 0;
      QUAKE.quakeReach.value = QUAKE.quakeCrack.value = QUAKE.quakeChaos.value = 0;
      QUAKE.quakeWave.value.set(0, 0, 0);
      rocks.visible = false;
      for (const c of pieces) c.live = false;
    }
  };
  return self;
}
