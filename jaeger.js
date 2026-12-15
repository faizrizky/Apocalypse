// Gipsy Danger terbang ala Iron Man. Model sudah punya rangka Valve Biped (95 tulang, skinning bawaan), jadi tidak perlu
// rigging ulang atau library IK: tulang diposekan lewat kode (FK per arah tulang), dan pose diatur oleh mesin keadaan:
//   berdiri -> periksa roket (tangan lalu kaki) -> jongkok -> lepas landas meledak -> terbang -> mendarat.
// "Gipsy Danger/Pacific Rim" oleh Elite Big Speakerman (CC-BY-4.0): https://sketchfab.com/3d-models/gipsy-dangerpacific-rim-efcc74441fe148ac9f2c5e56b2ed7455
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeFlame, makeParticles } from './fx.js';
import { LIMIT } from './drive.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const S = 0.2, HIP = 41, THIGH = 15.4, CALF = 18.2;   // skala (tinggi ±13,5 m), tinggi pinggul dan panjang tulang paha/betis (satuan model)
const RUNUP = 3.0;                                      // detik: melangkah, berlari makin cepat, lalu lepas landas dari lari (seperti video referensi)
const UP = new THREE.Vector3(0, 1, 0);
const pulse = (t, a, b) => smoothstep(t, a, a + 0.06) * (1 - smoothstep(t, b - 0.06, b));
const mix = (a, b, w) => a.clone().lerp(b, w).normalize();

export async function loadJaeger(url, { scene, heightAt, waterAt, weapons, dust, onCue }) {
  const { scene: model } = await new GLTFLoader().loadAsync(url);
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } });
  model.updateMatrixWorld(true);

  // ---- tulang ----
  let skinned; model.traverse(o => { if (o.isSkinnedMesh) skinned ??= o; });
  const find = key => skinned.skeleton.bones.find(b => b.name.includes(key));
  const B = {
    pelvis: find('Pelvis'),
    uR: find('R_UpperArm'), fR: find('R_Forearm'), uL: find('L_UpperArm'), fL: find('L_Forearm'),
    tR: find('R_Thigh'), cR: find('R_Calf'), aR: find('R_Foot001'), sR: find('R_Foot_'),
    tL: find('L_Thigh'), cL: find('L_Calf'), aL: find('L_Foot001'), sL: find('L_Foot_'),
    hR: find('R_Hand_'), hL: find('L_Hand_')
  };
  for (const k in B) if (!B[k]) throw new Error('tulang Gipsy tidak ditemukan: ' + k);

  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), modelQ = new THREE.Quaternion();
  const bones = skinned.skeleton.bones;
  const rest = new Map(bones.map(b => [b, { q: b.quaternion.clone(), p: b.position.clone(), w: b.getWorldQuaternion(new THREE.Quaternion()) }]));
  // arah tulang = dari tulang ke rata-rata anaknya (hanya tulang anggota badan yang dipakai)
  const dirOf = bone => {
    bone.getWorldPosition(p0);
    p1.set(0, 0, 0);
    let n = 0;
    for (const c of bone.children) if (c.isBone && !/wing/i.test(c.name)) { p1.add(c.getWorldPosition(new THREE.Vector3())); n++; }
    return p1.divideScalar(n).sub(p0).normalize();
  };
  const limbs = [B.uR, B.fR, B.uL, B.fL, B.tR, B.cR, B.tL, B.cL, B.aR, B.aL];
  const restDir = new Map(limbs.map(b => [b, dirOf(b)]));

  // ---- susunan: root (di tanah) > lean (pinggul, untuk miring badan) > model ----
  const root = new THREE.Group(), lean = new THREE.Group();
  root.scale.setScalar(S);
  root.rotation.order = lean.rotation.order = 'YXZ';
  lean.position.y = HIP;
  model.position.y = -HIP;
  lean.add(model); root.add(lean);
  root.visible = false;
  scene.add(root);

  // ---- api, asap, cahaya ----
  const hot = new THREE.Color(3.6, 2.6, 1.6), cool = new THREE.Color(2.2, 0.7, 0.1);
  const nozzles = ['hR', 'hL', 'aR', 'aL'].map(key => { // api putih-panas di pangkal, jingga di ujung (bukan biru seperti api NOS truk)
    const flame = makeFlame(2.2), pos = flame.geometry.attributes.position, col = flame.geometry.attributes.color, c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const t = pos.getY(i) / 2.2; c.copy(hot).lerp(cool, Math.min(1, t * 1.8)).multiplyScalar(1 - t * t); col.setXYZ(i, c.r, c.g, c.b); }
    scene.add(flame); return { key, flame, power: 0 };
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
  const self = { root, active: false, mode: 'hidden', heading: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, pitch: 0, roll: 0, speed: 0, power: 0, flash: 0, systems: [sparks, smoke], focus: new THREE.Vector3() };
  let yawRate = 0, crouch = 0, armsOut = 0, armsBack = 0, legsFly = 0, phase = 0, walkV = 0, planted = [0, 0], boom = -9, groundY = 0, thrustLoop = null, blipDone = new Set();
  const X_AXIS = new THREE.Vector3(1, 0, 0), Z_AXIS = new THREE.Vector3(0, 0, 1);
  const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt)); // gerak halus tanpa patah
  const P = new THREE.Vector3(), V = new THREE.Vector3(), D = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Quaternion();

  const floorAt = (x, z) => Math.max(heightAt(x, z), waterAt(x, z));
  const to = (mode) => { self.mode = mode; self.t = 0; blipDone.clear(); };

  self.enter = (x, z, heading) => {
    self.active = true; root.visible = true;
    self.x = x; self.z = z; self.heading = heading; self.y = floorAt(x, z);
    self.vx = self.vy = self.vz = 0; self.pitch = self.roll = 0;
    to('stand');
  };
  self.leave = () => { if (self.mode === 'stand') { self.active = false; } };
  self.takeoff = () => { if (self.mode === 'stand') { to('runup'); onCue('prep'); } };

  // ---- pose: arah tulang di kerangka model (+y kepala, +z depan, +x kiri model) ----
  const dir = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
  const swingDir = (side, angle, spread = 0.1) => dir(side * spread, -Math.cos(angle), Math.sin(angle)); // ayunan di bidang depan-belakang (angle + = ke depan)
  const aim = (bone, local) => { // putar tulang (dan semua anaknya) supaya mengarah ke `local` di kerangka model
    model.getWorldQuaternion(modelQ);
    D.copy(local).applyQuaternion(modelQ);
    bone.updateWorldMatrix(true, false);
    const cur = dirOf(bone);
    qa.setFromUnitVectors(cur, D);
    bone.getWorldQuaternion(qb).premultiply(qa);
    bone.parent.getWorldQuaternion(qa).invert();
    bone.quaternion.copy(qa.multiply(qb));
    bone.updateMatrixWorld(true);
  };
  const setWorld = (bone, qModel) => { // atur orientasi bone di kerangka model (untuk telapak kaki)
    model.getWorldQuaternion(modelQ);
    qb.copy(modelQ).multiply(qModel);
    bone.parent.getWorldQuaternion(qa).invert();
    bone.quaternion.copy(qa.multiply(qb));
    bone.updateMatrixWorld(true);
  };
  // `ground`: arah di kerangka bumi (kaki dan lengan berjalan tidak ikut miring bersama badan), diputar balik ke kerangka model
  const fromGround = (v, k) => v.applyAxisAngle(X_AXIS, -self.pitch * k).applyAxisAngle(Z_AXIS, -self.roll * k);
  const applyPose = time => {
    for (const [b, r] of rest) { b.quaternion.copy(r.q); b.position.copy(r.p); }
    const moving = clamp(Math.max(Math.abs(walkV) / 9, Math.abs(yawRate) / 3), 0, 1), runK = smoothstep(Math.abs(walkV), 11, 22), onGround = 1 - legsFly;
    const amp = lerp(0.32, 0.72, runK) * moving, flexMax = lerp(0.55, 1.5, runK) * moving, armAmp = amp * 1.15, elbow = (0.22 + 0.85 * runK) * moving;
    const idle = Math.sin(time * 1.6) * 0.012 * (1 - moving);           // napas pelan saat diam
    const wob = (f, o = 0) => Math.sin(time * f + o);                    // goyangan halus saat melayang
    const legs = [];
    for (const [i, side, thigh, calf, ankle] of [[0, -1, B.tR, B.cR, B.aR], [1, 1, B.tL, B.cL, B.aL]]) {
      const phi = phase + i * Math.PI, swing = amp * Math.sin(phi);
      const aC = (crouch + idle) * 0.95, cC = Math.asin(Math.min(1, THIGH * Math.sin(aC) / CALF));
      const a = aC + swing * onGround;                                    // sudut paha (+ = ke depan)
      const k = (aC + cC) + (flexMax * Math.max(0, Math.cos(phi)) ** 1.3 + 0.08 * moving) * onGround;   // tekukan lutut
      legs.push({ side, thigh, calf, ankle, a, b: a - k, swing, h: THIGH * Math.cos(a) + CALF * Math.cos(a - k) });
    }
    // pinggul turun ke kaki yang lebih rendah supaya telapak yang menapak tetap di tanah (jalan, lari, jongkok)
    B.pelvis.position.y = rest.get(B.pelvis).p.y - ((THIGH + CALF) - Math.max(legs[0].h, legs[1].h)) * onGround;
    model.updateMatrixWorld(true);
    const spd = clamp(Math.hypot(self.vx, self.vz) / 95, 0, 1);
    for (const [i, side, up, fore] of [[0, -1, B.uR, B.fR], [1, 1, B.uL, B.fL]]) {
      const L = legs[i], other = legs[1 - i];
      // lengan: terentang (periksa roket) -> menjuntai ke belakang (terbang), atau berayun berlawanan dengan kaki (jalan/lari)
      const ready = [dir(side * 0.85, -0.2, 0.45), dir(side * 0.5, -0.1, 0.85)], fly = [dir(side * 0.92, -0.3 - 0.25 * spd, -0.12 + 0.06 * wob(2.1, i)), dir(side * 0.9, -0.28 - 0.3 * spd, -0.2 + 0.08 * wob(2.7, i + 1))]; // sayap: lengan terentang ke samping, menyapu ke belakang saat melaju (seperti Iron Man)
      const s = -armAmp * Math.sin(phase + i * Math.PI) * onGround;
      const walk = [swingDir(side, s, 0.14), swingDir(side, s + elbow, 0.14)];
      const rd = [restDir.get(up), restDir.get(fore)];
      const use = [up, fore].map((bone, n) => {
        let d = mix(mix(rd[n], ready[n], armsOut), fly[n], armsBack);
        d = mix(d, walk[n], moving * (1 - armsOut) * (1 - armsBack));
        return fromGround(d, onGround * (1 - armsBack));
      });
      aim(up, use[0]); aim(fore, use[1]);
      // kaki
      const flyLeg = dir(side * (0.05 + 0.16 * spd), -1, -0.06 - 0.2 * spd + 0.05 * wob(1.9, i * 2));
      const flyCalf = dir(side * (0.04 + 0.1 * spd), -1, -0.1 - 0.35 * spd + 0.07 * wob(2.4, i * 3));
      const tD = fromGround(swingDir(side, L.a, 0.1), onGround), cD = fromGround(swingDir(side, L.b, 0.08), onGround);
      aim(L.thigh, mix(tD, flyLeg, legsFly)); aim(L.calf, mix(cD, flyCalf, legsFly));
      // telapak: rata dengan tanah, ujung kaki terangkat saat mengayun dan menunjuk ke bawah saat terbang
      const toe = (0.55 * Math.max(0, -Math.sin(phase + i * Math.PI)) - 0.3 * Math.max(0, Math.sin(phase + i * Math.PI))) * moving; // ujung kaki turun saat lepas, naik saat mendarat
      qa.setFromAxisAngle(X_AXIS, 0.75 * legsFly + toe * onGround - self.pitch * onGround);
      setWorld(L.ankle, qa.multiply(rest.get(L.ankle).w));
    }
  };

  // ---- efek ----
  const nozzlePos = (key, out) => {
    const bone = key === 'hR' ? B.hR : key === 'hL' ? B.hL : key === 'aR' ? B.sR : B.sL;
    bone.getWorldPosition(out);
    return out;
  };
  const jet = (dt, n, thrust, ground) => { // api + percikan + asap dari satu nosel
    n.flame.visible = n.power > 0.02;
    if (!n.flame.visible) return;
    const len = (n.key[0] === 'a' ? 15 : 10) * n.power * (0.85 + Math.random() * 0.3), wide = 3.2 * (0.5 + n.power * 0.6);
    nozzlePos(n.key, P);
    n.flame.position.copy(P);
    n.flame.quaternion.setFromUnitVectors(UP, thrust);
    n.flame.scale.set(wide, len / 2.2, wide);
    for (let i = Math.floor(dt * 160 * n.power + Math.random()); i > 0; i--) {
      V.copy(thrust).multiplyScalar(rnd(14, 40) * n.power).add(N.set(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)));
      sparks.emit(P, V, rnd(0.3, 0.9), rnd(0.8, 2.4) * (0.6 + n.power), 0.9, -1e3);
    }
    for (let i = Math.floor(dt * 55 * n.power + Math.random()); i > 0; i--) {
      V.copy(thrust).multiplyScalar(rnd(6, 16) * n.power).add(N.set(rnd(-2, 2), rnd(-1, 2), rnd(-2, 2)));
      smoke.emit(P.addScaledVector(thrust, 2), V, rnd(1.4, 3.2), rnd(1.5, 3.2), 0.4, -1e3);
    }
    // jet yang menghantam tanah: pasir menyembur ke samping
    const above = P.y - ground;
    if (thrust.y < -0.4 && above < 30) for (let i = Math.floor(dt * 150 * n.power * (1 - above / 30) + Math.random()); i > 0; i--) {
      const a = Math.random() * 6.28, sp = rnd(10, 38) * n.power;
      V.set(Math.cos(a) * sp, rnd(1, 9), Math.sin(a) * sp);
      dust.emit(N.set(P.x + Math.cos(a) * rnd(0, 3), ground + 0.2, P.z + Math.sin(a) * rnd(0, 3)), V, rnd(1.5, 3.2), rnd(2, 6), 0.4, ground);
    }
  };
  const blast = (age, ground) => { // ledakan lepas landas
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * 6.28, sp = rnd(25, 85);
      V.set(Math.cos(a) * sp, rnd(2, 14), Math.sin(a) * sp);
      dust.emit(P.set(self.x + Math.cos(a) * 2, ground + 0.3, self.z + Math.sin(a) * 2), V, rnd(2.5, 5.5), rnd(6, 16), 0.5, ground);
      if (i % 2) { V.set(rnd(-8, 8), rnd(20, 70), rnd(-8, 8)); dust.emit(P, V, rnd(3, 6), rnd(8, 20), 0.45, ground); }
      if (i % 3 === 0) { V.set(Math.cos(a) * sp * 0.7, rnd(10, 55), Math.sin(a) * sp * 0.7); sparks.emit(P, V, rnd(0.8, 2), rnd(0.6, 1.6), 0.9, ground - 3); }
    }
    for (let i = 0; i < 3; i++) weapons.explode(P.set(self.x + rnd(-6, 6), ground, self.z + rnd(-6, 6)), rnd(1.6, 2.4));
    boom = age;
    self.flash = 1;
  };

  // ---- langkah per frame ----
  self.update = (dt, input, time) => {
    if (!self.active && self.mode !== 'hidden') return;
    if (self.mode === 'hidden') return;
    self.t += dt;
    const t = self.t, ground = floorAt(self.x, self.z);
    let hands = 0, feet = 0;                        // daya nosel 0..1,3
    const yawIn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const flyingNow = self.mode === 'fly' || self.mode === 'land' || self.mode === 'launch';
    yawRate = approach(yawRate, yawIn * (flyingNow ? 1.9 : 1.5), 4.5, dt); // belok dihaluskan: tidak langsung berputar

    let tOut = armsOut, tBack = armsBack, tCrouch = crouch, tFly = legsFly, rate = 6; // sasaran pose; semua dihaluskan di bawah
    const grounded = self.mode === 'stand' || self.mode === 'runup';

    // berjalan dan berlari di tanah (W/S, Shift = lari); sisa gerak ditahan saat bersiap meluncur
    if (grounded) {
      const fwd = self.mode === 'stand' ? (input.up ? 1 : 0) - (input.down ? 0.5 : 0) : 1;
      const top = self.mode === 'runup' ? (t < 1 ? 7 : 24) : input.boost ? 24 : 10;
      walkV = approach(walkV, fwd * top, fwd ? (self.mode === 'runup' ? 1.5 : 2.2) : 5, dt);
      self.heading += yawRate * dt;
      const nx = clamp(self.x + Math.sin(self.heading) * walkV * dt, -LIMIT, LIMIT), nz = clamp(self.z + Math.cos(self.heading) * walkV * dt, -LIMIT, LIMIT);
      if (waterAt(nx, nz) === -Infinity) { self.x = nx; self.z = nz; } else walkV = 0; // tidak masuk danau
      self.y = floorAt(self.x, self.z);
      self.vx = Math.sin(self.heading) * walkV; self.vz = Math.cos(self.heading) * walkV; self.vy = 0;
      phase += dt * (0.35 + 0.06 * Math.abs(walkV)) * Math.PI * 2 * Math.sign(walkV || 1) * (Math.abs(walkV) > 0.6 ? 1 : 0.9 * Math.abs(yawRate) / 1.5); // diam sambil berbelok: kaki melangkah di tempat
      for (const i of [0, 1]) { // telapak menapak (paha paling depan): debu dan hentakan
        const n = Math.floor((phase + i * Math.PI - Math.PI / 2) / (Math.PI * 2));
        if (n !== planted[i] && Math.abs(walkV) > 1.5) {
          const run = smoothstep(Math.abs(walkV), 11, 22);
          (i ? B.sL : B.sR).getWorldPosition(P);
          for (let k = 0; k < 14 + 30 * run; k++) { const a = Math.random() * 6.28, sp = rnd(3, 9 + 14 * run); V.set(Math.cos(a) * sp, rnd(0.5, 4 + 4 * run), Math.sin(a) * sp); dust.emit(N.set(P.x, floorAt(P.x, P.z) + 0.3, P.z), V, rnd(1.2, 2.6), rnd(2, 5 + 4 * run), 0.4, floorAt(P.x, P.z)); }
          onCue('step', run);
        }
        planted[i] = n;
      }
    } else walkV = approach(walkV, 0, 3, dt);

    if (self.mode === 'stand') {
      tOut = tBack = tCrouch = tFly = 0; rate = 7;
      if (input.brake) self.takeoff();
    } else if (self.mode === 'runup') {
      // video referensi: melangkah, lalu berlari makin cepat dengan lengan menekuk, lalu lepas landas dari lari
      tOut = t < 1 ? 0.3 : 0; tBack = tFly = tCrouch = 0; rate = 5;
      hands = 0.45 * Math.max(pulse(t, 0.3, 0.6), pulse(t, 0.7, 1.0)); // cek roket tangan
      feet = 0.9 * smoothstep(t, 1.9, RUNUP);                          // roket kaki menyala menjelang lepas landas
      for (const [at, tag] of [[0.3, 'h1'], [0.7, 'h2']]) if (t >= at && !blipDone.has(tag)) { blipDone.add(tag); onCue('blip', tag); }
      if (t >= RUNUP) { to('launch'); self.vy = 5; blast(time, ground); onCue('launch'); }
    } else if (self.mode === 'launch') {
      tCrouch = 0; tOut = 0; tBack = 1; tFly = t > 0.05 ? 1 : 0; rate = 4.5;
      hands = feet = 1.3 - 0.25 * smoothstep(t, 0.8, 1.8);
      const go = approach(Math.hypot(self.vx, self.vz), 40, 1.6, dt);
      self.vx = Math.sin(self.heading) * go; self.vz = Math.cos(self.heading) * go;
      self.vy = lerp(5, 30, smoothstep(t, 0, 0.9)) * (1 - 0.75 * smoothstep(t, 1.1, 2.0));
      self.heading += yawRate * dt;
      if (t > 1.9) to('fly');
    } else { // fly / land
      const landing = self.mode === 'land';
      const fwd = landing ? 0 : (input.up ? 1 : 0) - (input.down ? 0.5 : 0), lift = landing ? -1 : (input.brake ? 1 : 0) - (input.descend ? 1 : 0);
      const top = input.boost ? 95 : 42, climb = input.boost ? 34 : 22;
      self.heading += (landing ? 0 : yawRate) * dt;
      const s = Math.sin(self.heading), c = Math.cos(self.heading), ease = 1 - Math.exp(-1.8 * dt);
      self.vx += (s * fwd * top - self.vx) * ease; self.vz += (c * fwd * top - self.vz) * ease;
      self.vy += (lift * climb - self.vy) * (1 - Math.exp(-2.4 * dt));
      const sp = clamp(Math.hypot(self.vx, self.vz) / 60, 0, 1);
      tOut = 0.5 * (1 - sp); tBack = 0.3 + 0.7 * sp; tCrouch = 0; tFly = 1; rate = 2.8; // melayang: lengan sedikit terbuka; melaju: menjuntai ke belakang
      hands = feet = clamp(0.35 + Math.hypot(self.vx, self.vz) / top * 0.5 + Math.max(0, self.vy) / climb * 0.3 + (input.boost ? 0.3 : 0), 0.3, 1.3);
      if (landing) { // turun pelan, pose berdiri kembali menjelang mendarat
        const h = self.y - ground, k = smoothstep(h, 16, 0);
        tBack = 1 - k; tFly = 1 - k; tOut = 0.4 * k; tCrouch = 0.3 * k; rate = 4; hands = feet = 0.9 * (1 - k) + 0.25;
        self.vy = -Math.min(16, 2 + h * 0.9);
      }
      if (!landing && input.descend && self.y - ground < 40) to('land');
    }
    armsOut = approach(armsOut, tOut, rate, dt); armsBack = approach(armsBack, tBack, rate, dt);
    crouch = approach(crouch, tCrouch, rate + 1, dt); legsFly = approach(legsFly, tFly, rate, dt);

    // gerak dan batas di udara
    if (self.mode === 'launch' || self.mode === 'fly' || self.mode === 'land') {
      self.x = clamp(self.x + self.vx * dt, -LIMIT, LIMIT); self.z = clamp(self.z + self.vz * dt, -LIMIT, LIMIT);
      self.y += self.vy * dt;
      const g = floorAt(self.x, self.z);
      self.y = Math.min(self.y, g + 320);
      if (self.y <= g && self.vy <= 0 && self.mode !== 'launch') { // mendarat: hentakan, debu, kembali berdiri
        self.y = g; to('stand'); onCue('land'); crouch = 0.55; walkV = 0;
        for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, sp = rnd(8, 30); V.set(Math.cos(a) * sp, rnd(1, 6), Math.sin(a) * sp); dust.emit(P.set(self.x, g + 0.3, self.z), V, rnd(2, 4), rnd(4, 10), 0.45, g); }
      }
    }

    // badan: condong ke depan mengikuti kecepatan (terbang) atau sedikit saat lari, bergulir saat berbelok, dengan goyangan halus
    const spd = Math.hypot(self.vx, self.vz), fwdSpeed = self.vx * Math.sin(self.heading) + self.vz * Math.cos(self.heading);
    const flying = self.mode === 'fly' || self.mode === 'land' || self.mode === 'launch';
    const wantPitch = flying ? (self.mode === 'launch' ? 1.0 : clamp(fwdSpeed / 95 * 1.35, -0.35, 1.3) + 0.05 + 0.03 * Math.sin(time * 1.3)) : 0.2 * smoothstep(Math.abs(walkV), 11, 22) * Math.sign(walkV);
    self.pitch = approach(self.pitch, wantPitch, flying ? 2.4 : 5, dt);
    self.roll = approach(self.roll, flying ? -yawRate * 0.3 * (0.4 + 0.6 * clamp(spd / 40, 0, 1)) + 0.025 * Math.sin(time * 1.1) : -yawRate * 0.05 * clamp(Math.abs(walkV) / 12, 0, 1), 3, dt); // miring ke arah belok, halus
    root.position.set(self.x, self.y, self.z);
    root.rotation.y = self.heading;
    lean.rotation.set(self.pitch, 0, self.roll);
    applyPose(time);
    root.updateMatrixWorld(true);

    // semburan: arah dorong = ke bawah badan (-y badan), jadi berdiri = ke tanah, terbang mendatar = ke belakang
    lean.getWorldQuaternion(Q);
    const thrust = D.set(0, -1, 0).applyQuaternion(Q).clone();
    for (const n of nozzles) { n.power += ((n.key[0] === 'h' ? hands : feet) - n.power) * (1 - Math.exp(-18 * dt)); jet(dt, n, thrust, ground); }
    self.power = Math.max(hands, feet);
    light.position.set(self.x, self.y + 4, self.z);
    light.intensity = (2500 * self.power + 25000 * Math.max(0, 1 - (time - boom) / 0.6)) * (0.9 + Math.random() * 0.2);
    self.flash = Math.max(0, self.flash - dt * 2.2);

    // ledakan lepas landas: bola api, cincin kejut, tiang debu
    const b = time - boom, on = b >= 0 && b < 2.4;
    fireball.visible = on && b < 1.2; ring.visible = on; column.visible = on && b < 1.4;
    if (on) {
      fireball.position.set(self.x, ground + 8, self.z); fireball.scale.setScalar(6 + 38 * (1 - Math.exp(-b * 5))); fireball.material.opacity = Math.max(0, 1 - b / 1.2) ** 1.5;
      ring.position.set(self.x, ground + 0.8, self.z); ring.scale.setScalar(Math.max(1, b * 150)); ring.material.opacity = Math.max(0, 1 - b / 2.4) ** 2;
      const w = 5 + b * 14; column.position.set(self.x, ground + 90, self.z); column.scale.set(w, 180, w); column.material.opacity = Math.max(0, 1 - b / 1.4) ** 2 * 0.6;
    }
    if (self.mode === 'fly' || self.mode === 'launch') { // suara dorong menyala selama terbang
      if (!thrustLoop) thrustLoop = onCue('thrust');
    } else if (thrustLoop) { thrustLoop.stop?.(1.2); thrustLoop = null; onCue('thrust-end'); }
    self.focus.set(self.x, self.y + 7, self.z);
    sparks.update(time); smoke.update(time);
  };
  return self;
}
