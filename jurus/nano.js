// Jurus 3 Iron Man Mark 50: Nano Cannon, meniru adegan New York di Avengers: Infinity War.
// Kedua lengan berubah jadi meriam, empat bilah melengkung keluar dari punggung, melayang di kiri-kanan dan membuka; semuanya menembak ke satu titik jadi satu sinar.
// Sesudahnya bilah meredup, terlipat, dan pulang ke punggung; meriam surut jadi tangan lagi. Modelnya: scripts/nano-glb.py. Dipasang lewat make() di ironman.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { pose, ANKLE, ARMOR } from '../tokoh/rig.js';
import { SOON } from '../daring/pvp.js';

const { smoothstep, clamp, lerp } = THREE.MathUtils, rnd = THREE.MathUtils.randFloat, UP = new THREE.Vector3(0, 1, 0);
const LEGS = { R: { a: [12, ANKLE, -8], kn: 0.38, ty: 0.45 }, L: { a: [12, ANKLE, 9], kn: 0.38, ty: 0.3 } };
const WIND = pose({ hy: -3, bp: -0.05, sp: -0.12, np: -0.05, cu: 0.1, u: [0.62, -0.78, -0.05], f: [0.42, -0.62, 0.66], curl: 1.2, hp: 0.5, ...LEGS }); // lengan dibuka rendah sebelum diayun ke depan
const AIM = pose({ hy: -4.5, hz: -1, bp: 0.1, sp: 0.06, np: -0.1, curl: 1.3, hp: 0.7, ...LEGS, R: { ...LEGS.R, u: [0.3, -0.25, 0.9], f: [0.05, 0, 1] }, L: { ...LEGS.L, u: [0.3, -0.25, 0.9], f: [0.05, 0, 1] } });
const T = { arms: 0.5, show: 1.35, go: 1.9, hit: 2.4, end: 3.15, close: 4.65, done: 5.95 }, SOUND = T.go - 1.33; // rekaman unibeam meledak di detik 1,33
// di = jarak ke samping, up, back (tinggi badan) · size · on, off = detik mulai membuka dan menutup (bilah dalam dulu, seperti di filmnya)
const SLOTS = [1, -1].flatMap(side => [{ side, di: 0.44, up: 0.03, back: 0.22, size: 1.35, on: 0.5, off: 0 }, { side, di: 0.68, up: 0, back: 0.32, size: 1.1, on: 0.66, off: 0.35 }]);

// nano: permukaan tersusun dari butir-butir kecil; tepi yang sedang terbentuk menyala
const nanoSkin = (source, sweep) => {
  const m = source.clone(), g = { value: 0 }; m.userData.g = g; m.emissiveIntensity = 0;
  m.onBeforeCompile = s => {
    s.uniforms.grow = g; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNano;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNano = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float grow; varying vec3 vNano;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nvec3 cell = floor(vNano * vec3(70., 70., ${sweep ? '40.' : '70.'})); float grain = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453), born = ${sweep ? 'mix(vNano.z, grain, .3)' : 'grain'} * .9; if (born >= grow) discard;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.5, 1.5, 2.6) * (1. - smoothstep(0., .14, grow - born)) * step(grow, .999);');
  };
  m.customProgramCacheKey = () => 'nano' + sweep; return m;
};

export const loadNano = async () => { const { scene } = await new GLTFLoader().loadAsync('./assets/nano.glb'), get = n => scene.getObjectByName(n); return { arm: get('Meriam'), blade: get('BilahTengah') }; };

export function nanoCannon(nano, host, world) {
  const { scene } = world, { rig } = host, v = () => new THREE.Vector3(), meshes = [];
  const add = o => { o.visible = false; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); scene.add(o); return o; };
  const blades = SLOTS.map(slot => {
    const o = add(nano.blade.clone()), skin = nanoSkin(nano.blade.material, false); o.traverse(m => { if (m.isMesh) m.material = skin; });
    return { ...slot, o, skin, high: o.getObjectByName('BilahAtas'), low: o.getObjectByName('BilahBawah'), tip: v(), phase: Math.random() * 6 };
  });
  const steel = new THREE.MeshStandardMaterial({ color: 0x59616c, metalness: 0.95, roughness: 0.28, side: THREE.DoubleSide }), petal = new THREE.SphereGeometry(1, 8, 8, -0.62, 1.24, 0.35, 1.25).rotateX(Math.PI / 2).translate(0, 0, 0); // kelopak baja di moncong
  const arms = ['R', 'L'].map(side => {
    const o = add(nano.arm.clone()), skin = nanoSkin(nano.arm.material, true); o.material = skin;
    const jaw = add(new THREE.Group()), leaves = [0, 1, 2, 3].map(i => { const turn = new THREE.Group(), leaf = new THREE.Mesh(petal, steel); turn.rotation.z = i * Math.PI / 2 + Math.PI / 4; turn.add(leaf); jaw.add(turn); leaf.castShadow = true; return leaf; });
    return { side, o, skin, jaw, leaves, tip: v() };
  });
  const A = v(), B = v(), C = v(), home = v(), slot = v(), mid = v(), meet = v(), lead = v(), R = v();
  // penutup: kubah energi, tiang cahaya, gumpalan api bertingkat, cincin kejut, dinding debu
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec3 n, e; void main(){ vec4 w = modelMatrix * vec4(position, 1.); n = normalize(mat3(modelMatrix) * normal); e = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float k; varying vec3 n, e; void main(){ float rim = pow(1. - abs(dot(normalize(n), normalize(e))), 3.); gl_FragColor = vec4((vec3(.5, 1.7, 3.2) * rim + vec3(.05, .16, .3)) * k, 1.); }' }));
  dome.visible = dome.castShadow = false; dome.frustumCulled = false; dome.layers.set(1); scene.add(dome);
  const nova = (c, at, r, big) => {
    const { h } = c; world.weapons.explode(P.copy(at), 4); world.blast?.(at.x, at.z, h * 11 * (1 + 0.8 * big), 2 + big, at.y); world.flash(0.75); world.shake(14 + 4 * big); c.crater(at, r * 0.7, r * 0.14);
    world.audio()?.play('massive', { volume: 1.8, rate: 0.75, wet: 0.4 }); world.audio()?.play('bassDrop', { volume: 2.2, wet: 0.3 });
    for (let i = 0; i < 3; i++) setTimeout(() => c.ring(at, r * (1.6 + i * 0.9)), i * 130);
    c.ball(P.set(at.x, at.y + r * 0.1, at.z), r * 0.62, 0, 1.7);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + rnd(-0.3, 0.3); c.ball(P.set(at.x + Math.cos(a) * r * 0.6, at.y, at.z + Math.sin(a) * r * 0.6), r * rnd(0.26, 0.42), 0.05 + i * 0.035, 1.5); } // melebar
    for (let i = 1; i <= 7; i++) c.ball(P.set(at.x + rnd(-1, 1) * r * 0.16, at.y + r * 0.3 * i, at.z + rnd(-1, 1) * r * 0.16), r * (0.5 - 0.03 * i), 0.1 + i * 0.075, 1.5 + 0.12 * i); // menjulang
    for (let i = 0; i < 150; i++) { const a = Math.random() * 6.28, y = Math.random(), s = rnd(0.1, 0.3) * r * (1.4 - y); c.smoke.emit(P.set(at.x + Math.cos(a) * s, at.y + y * r * 1.6, at.z + Math.sin(a) * s), c.V.set(Math.cos(a) * s * 0.7, r * rnd(0.3, 0.9), Math.sin(a) * s * 0.7), rnd(3, 6), rnd(0.1, 0.2) * r, 0.55, at.y); } // asap menggulung menggantikan apinya
    for (let i = 0; i < 420; i++) { const a = Math.random() * 6.28, s = rnd(0.2, 1.1) * r * 1.6; c.embers.emit(P.set(at.x, at.y + 0.5, at.z), c.V.set(Math.cos(a) * s, rnd(0.5, 2.2) * r, Math.sin(a) * s), rnd(1, 2.8), rnd(0.12, 0.42), 1); }
    for (let i = 0; i < 160; i++) { const a = Math.random() * 6.28, s = rnd(0.7, 1.2) * r * 2; world.dust.emit(P.set(at.x + Math.cos(a) * r * 0.4, at.y + 0.5, at.z + Math.sin(a) * r * 0.4), c.V.set(Math.cos(a) * s, rnd(1, 8), Math.sin(a) * s), rnd(1.6, 3.2), rnd(2.5, 6), 0.5, at.y); }
  };
  const P = v();
  const stopped = () => { dome.visible = false; for (const b of blades) b.o.visible = false; for (const a of arms) { a.o.visible = a.jaw.visible = false; rig[a.side].wrist.scale.setScalar(1); } };

  const show = (c, dt, time, power) => { // power: nyala sel cahaya
    const { self, h, chest, dir } = c, t = self.t, F = self.F, L = self.L; R.crossVectors(UP, dir).normalize();
    blades.forEach((b, i) => {
      const open = smoothstep(t, b.on, b.on + 0.85), shut = T.close + b.off, back = smoothstep(t, shut + 0.2, shut + 0.8), k = open * (1 - back), fold = Math.max(1 - smoothstep(t, b.on + 0.3, b.on + 0.95), smoothstep(t, shut, shut + 0.5));
      const grow = Math.min(clamp((t - b.on) / 0.3, 0, 1), 1 - clamp((t - shut - 0.6) / 0.25, 0, 1)); b.o.visible = grow > 0; b.skin.userData.g.value = grow; b.skin.emissiveIntensity = power; if (!b.o.visible) { c.glow(i, b.tip, 0, 0); return; }
      home.copy(chest).addScaledVector(F, -0.27 * h).addScaledVector(L, b.side * 0.08 * h).addScaledVector(UP, -0.02 * h);
      slot.copy(chest).addScaledVector(R, b.side * b.di * h).addScaledVector(F, -b.back * h).addScaledVector(UP, (b.up + 0.012 * Math.sin(time * 2.1 + b.phase)) * h);
      mid.copy(chest).addScaledVector(L, b.side * 0.42 * h).addScaledVector(F, -0.4 * h).addScaledVector(UP, -0.3 * h); // keluar rendah dari pinggang, lalu naik ke tempatnya
      b.o.position.copy(home).multiplyScalar((1 - k) ** 2).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(slot, k * k);
      if (self.shove) b.o.position.addScaledVector(dir, -self.shove * 0.05 * h);
      b.o.lookAt(A.copy(b.o.position).addScaledVector(dir, 4 * h).addScaledVector(R, -b.side * 0.5 * h)); b.o.rotateZ(b.side * (0.06 + 1.1 * (1 - k)));
      b.o.scale.setScalar(h / 1.89 * b.size * lerp(0.6, 1, k)); b.high.rotation.x = 2.1 * fold; b.low.rotation.x = -2.1 * fold;
      b.o.updateMatrixWorld(true); b.low.localToWorld(b.tip.set(0, -0.32, 0.02)); c.glow(i, b.tip, h * 0.075 * (0.85 + 0.15 * Math.sin(time * 40 + i)), grow * 0.9); // pendorong biru di ujung bawah
    });
    arms.forEach((a, i) => {
      const grow = Math.min(clamp((t - 0.28) / 0.45, 0, 1), 1 - clamp((t - T.close + 0.15) / 0.4, 0, 1)), arm = rig[a.side]; a.o.visible = a.jaw.visible = grow > 0; a.skin.userData.g.value = grow; a.skin.emissiveIntensity = 0.4 + power; arm.wrist.scale.setScalar(1 - 0.7 * smoothstep(grow, 0.5, 0.9)); // kepalannya melebur ke dalam laras
      if (!grow) { c.glow(4 + i, a.tip, 0, 0); return; }
      arm.fore.getWorldPosition(A); arm.wrist.getWorldPosition(B); C.copy(B).sub(A); const len = C.length(), long = len + 0.12 * h; C.normalize();
      const w = h / 1.89 * 0.66; a.o.position.copy(A).addScaledVector(C, -0.02 * h); a.o.lookAt(lead.copy(A).addScaledVector(C, h)); a.o.scale.set(a.side === 'R' ? -w : w, w, long);
      a.tip.copy(A).addScaledVector(C, long); const wide = smoothstep(t, T.arms + 0.15, T.show) * (1 - smoothstep(t, T.close - 0.35, T.close)), size = h * 0.052 * smoothstep(grow, 0.6, 1);
      a.jaw.position.copy(a.tip).addScaledVector(C, -0.012 * h); a.jaw.lookAt(lead.copy(a.tip).addScaledVector(C, h)); a.jaw.scale.setScalar(Math.max(1e-4, size)); for (const l of a.leaves) { l.rotation.x = -0.75 * wide; l.position.y = 0.45 * wide; }
      a.tip.addScaledVector(C, 0.03 * h);
    });
  };

  return {
    T, holdAt: T.go - 0.38, maxCharge: 2, air: false, stopped,
    clash: c => (!c.held || c.fired) && c.self.t > T.go - SOON && c.self.t < T.end && 'nano',
    keys: () => [[0.22, WIND], [T.arms, AIM], [T.close - 0.1, AIM], [T.close + 0.35, ARMOR], [T.done, ARMOR]],
    shake: c => c.self.t > T.go && c.self.t < T.end ? 1.2 : smoothstep(c.self.t, T.show, T.go) * (0.4 + 0.5 * c.charge) * (c.self.t < T.end ? 1 : 0),
    start: c => { c.say('Nano cannons, online.'); c.snd('ready', 0, 1.4); },
    update(c, dt, time) {
      const { self, st, h, dir, chest } = c, big = c.charge / 2; self.tick(dt); const t = self.t, on = t >= T.go && t < T.end;
      // suara: rekaman unibeam sebagai badannya, repulsor penuh saat meriamnya meletus
      if (!st.sung && t >= SOUND) { st.sung = true; c.beam = world.audio()?.unibeam(0.8) ?? null; }
      if (c.held && c.charge > 0 && !st.hold) { st.hold = true; c.beam?.stop(0.25); c.beam = world.audio()?.unibeamHold(0.75) ?? null; }
      if (!c.held && st.hold) { st.hold = false; c.beam?.stop(0.12); c.beam = world.audio()?.unibeam(0.8 + 0.15 * big, 1, t - SOUND) ?? null; }
      c.chestAt(chest); if (t < T.show + 0.1 && !host.prey && !world.free) c.target.copy(host.focus).addScaledVector(c.ax.F, 150); else if (t < T.hit || !st.hit || host.prey) c.target.copy(host.target); /* sesudahnya kamera di samping sasaran: bidikan terkunci di titik terakhir */ // selama kamera dari depan (dan beberapa frame sesudah dipotong) bidikan kursor tidak berlaku
      if (t < T.end) { c.face(dt, t < T.go ? 12 : 4); c.V.copy(c.target).sub(chest); if (c.V.lengthSq() < 4) c.V.copy(self.F); c.V.normalize(); if (st.aimed) dir.lerp(c.V, 1 - Math.exp(-14 * dt)).normalize(); else dir.copy(c.V); st.aimed = true; }
      if (t < T.close) { c.handTo('R', dir); c.handTo('L', dir); }
      const wind = smoothstep(t, T.show - 0.3, T.go), cool = 1 - smoothstep(t, T.end, T.end + 0.35), power = (0.25 + 1.6 * wind + 1.5 * big * wind + (on ? 3 : 0)) * cool; self.shove = on ? Math.exp(-(t - T.go) * 4) : 0;
      show(c, dt, time, power);
      arms.forEach((a, i) => c.glow(4 + i, a.tip, h * (0.1 + 0.16 * wind + 0.12 * big + (on ? 0.12 : 0)) * (1 + 0.08 * Math.sin(time * 47 + i)), wind * cool)); c.muzzle(0, arms[0].tip, dir, h * 0.06, wind * cool); c.muzzle(1, arms[1].tip, dir, h * 0.06, wind * cool);
      host.flare.k = h * (1 + 5 * wind + 5 * big) * cool; host.flare.at.copy(chest).addScaledVector(dir, 0.5 * h); host.flare.color = 0x9ae6ff;
      if (t > T.arms && t < T.go) for (let i = 0; i < 2 + 4 * big; i++) { const a = arms[i & 1]; c.P.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).setLength(h * rnd(0.2, 0.6)).add(a.tip); c.sparks.emit(c.P, c.V.copy(a.tip).sub(c.P).multiplyScalar(3.5), 0.28, 0.035, 1); } // energi tersedot ke moncong
      if (t < T.go && c.charge > 0) { world.shake(0.8 * big); c.fx(big * 0.6, { lines: 0.3, chroma: 0.2, vignette: 0.5 }); }
      if (!st.go && t >= T.go) { st.go = true; st.firedAt = st.age; c.fired = true; world.audio()?.dim(0.1); c.snd('full', 0, 0.9); world.flash(0.18 + 0.15 * big); world.shake(6 + 4 * big); host.kick({ hz: -45 - 20 * big, sp: -5 }); st.due = st.puff = st.skyFor = 0; }
      if (on) {
        const hit = c.trace(chest, dir, world.range(), c.to), grow = smoothstep(t, T.go, T.go + 0.12), r = h * (0.4 + 0.05 * Math.sin(time * 60)) * (1 + 0.9 * big) * grow;
        meet.copy(chest).addScaledVector(dir, Math.min(1.5 * h, chest.distanceTo(c.to) * 0.6)); // semua sinar bertemu di sini, lalu jadi satu
        c.ray(0, meet, c.to, r, 1); c.ray(1, meet, c.to, r * 2.2, 0.28); arms.forEach((a, i) => c.ray(2 + i, a.tip, meet, h * 0.05 * grow, 1)); blades.forEach((b, i) => c.ray(4 + i, b.o.position, meet, h * 0.04 * grow, 0.75));
        c.glow(6, meet, h * (0.55 + 0.4 * big) * grow, 0.8); c.helix(meet, c.to, r * 1.6, grow, time); st.hit = hit; st.at = (st.at ?? v()).copy(c.to); st.due -= dt; st.puff -= dt;
        if (!hit && c.sky(dir)) { st.skyFor += dt; if (st.skyFor > 0.3 && !st.sun) { st.sun = true; world.sun.hit(); } } else st.skyFor = 0;
        if (hit) {
          c.glow(7, c.to, h * 3, 0.9); host.flare.at.copy(c.to); host.flare.k = h * 16;
          if (st.puff <= 0) { st.puff = 0.05; for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, s = rnd(8, 34); c.embers.emit(c.to, c.V.set(Math.cos(a) * s, rnd(8, 34), Math.sin(a) * s), rnd(0.4, 1.1), rnd(0.05, 0.15), 1); world.dust.emit(c.to, c.V.set(Math.cos(a) * s * 0.6, rnd(3, 14), Math.sin(a) * s * 0.6), rnd(1, 2.2), rnd(1.2, 3.2), 0.4, c.to.y); } }
          if (st.due <= 0) { st.due = 0.2; c.explosion(c.to, h * 2.8 * (1 + 0.7 * big), 0.9 + 0.6 * big); world.beam?.(host.x, host.z, c.to.x, c.to.z, h * 1.4 * (1 + 0.6 * big), 0.55 + 0.3 * big, host.focus.y, c.to.y); if (!st.scar) { st.scar = true; c.crater(c.to, h * 2, h * 0.5); } }
        } else c.glow(7, c.to, 0, 0);
        world.shake(1.9); c.fx(0.8, { lines: 0.4, chroma: 0.5, vignette: 0.3 });
      } else if (t >= T.end && !st.cut) { st.cut = true; world.audio()?.dim(0.4); c.dark(); c.fx(0); if (st.hit) nova(c, st.at, h * 15 * (1 + 0.5 * big), big); }
      if (st.cut && st.hit) { // sisa cahaya penutup
        const a = t - T.end, r = h * 15 * (1 + 0.5 * big), pillar = Math.exp(-a * 2.6) * smoothstep(a, 0, 0.05); dome.visible = a < 1.1; dome.position.copy(st.at); dome.scale.setScalar(r * 2.6 * (1 - Math.exp(-a * 3.2)) + 0.1); dome.material.uniforms.k.value = 1.6 * (1 - smoothstep(a, 0.15, 1.1));
        A.copy(st.at).addScaledVector(UP, r * 9); c.ray(0, st.at, A, r * 0.16 * (0.3 + pillar), pillar); c.ray(1, st.at, A, r * 0.42 * (0.3 + pillar), pillar * 0.35);
        c.glow(7, B.copy(st.at).addScaledVector(UP, r * 0.25), r * (2.2 + a), Math.exp(-a * 3)); if (a < 1.4) { host.flare.at.copy(B); host.flare.k = h * 60 * Math.exp(-a * 2.2); }
      }
      if (t >= T.done) { self.finish(); self.stopped(); }
    },
    frame(c) { // dari depan saat senjata membuka dan menutup; dari belakang bahu saat membidik; ke ledakannya sebentar (semua potong langsung)
      const { self, st, h, ax } = c, t = self.t; c.chestAt(c.chest);
      const front = (dist, side, up, fov, id) => { c.eye.copy(c.chest).addScaledVector(self.F, dist * h).addScaledVector(self.L, side * h).addScaledVector(UP, up * h); c.look.copy(c.chest).addScaledVector(UP, -0.08 * h); self.shot(c.above(c.eye, 0.3), c.look, fov, id); };
      if (t < T.show) front(lerp(2.5, 2.25, t / T.show), 0.75, 0.05, 48, 'open!');
      else if (t < T.end && !(st.hit && t > T.hit)) { // menyerong di atas bahu: dari tepat di belakang, sinarnya tertutup badan
        const k = smoothstep(t, T.show, T.go), punch = st.go ? Math.exp(-(st.age - st.firedAt) * 5) : 0, back = 4.1 - 0.3 * k - (st.go ? 0 : 0.2 * c.charge) + 0.6 * punch;
        c.eye.copy(c.chest).addScaledVector(ax.F, -back * h).addScaledVector(ax.L, -1.7 * h).addScaledVector(UP, 0.95 * h); c.look.copy(c.chest).addScaledVector(ax.F, 12 * h).addScaledVector(ax.L, 0.5 * h).addScaledVector(UP, -0.4 * h); self.shot(c.above(c.eye, 0.3), c.look, 56 - 3 * k + 14 * punch, 'aim!');
      } else if (st.at && st.hit && t < T.end) { c.eye.copy(st.at).addScaledVector(ax.F, -9 * h).addScaledVector(ax.L, 13 * h).addScaledVector(UP, 4 * h); c.look.copy(st.at).addScaledVector(ax.F, -3 * h).addScaledVector(UP, 1.5 * h); self.shot(c.above(c.eye), c.look, 60, 'pour!'); } // sinar menghunjam sasaran, dilihat dari samping
      else if (st.at && st.hit && t < T.close - 0.05) { const r = h * 15 * (1 + 0.25 * c.charge), k = smoothstep(t, T.end, T.close); c.eye.copy(st.at).addScaledVector(ax.F, -r * lerp(3, 4.2, k)).addScaledVector(ax.L, r * 1.6).addScaledVector(UP, r * lerp(0.6, 1.1, k)); c.look.copy(st.at).addScaledVector(UP, r * lerp(0.6, 1.1, k)); self.shot(c.above(c.eye), c.look, 60, 'hit!'); }
      else if (t < T.done - 0.12) front(1.9, 0.35, 0.02, 50, 'close!');
    }
  };
}
