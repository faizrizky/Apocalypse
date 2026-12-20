// Lemparan bebas Mjolnir (tahan Shift + klik kiri, atau tombol Mjolnir di HP):
//   ditahan   palu diputar terus; listriknya tumbuh dari percikan kecil sampai menyambar tanah dan langit
//   dilepas   palu melesat lurus ke titik bidik, menghantam, lalu tertancap di sana; Thor bebas berjalan
//   dipanggil (klik kanan) palu pulang sendiri, makin jauh makin lama, dan ditangkap sambil jalan pun bisa
import * as THREE from 'three';
import { blend, pose } from './rig.js';
import { jagged, ribbon, makeBoltMesh } from './lightning.js';
import { BODY_VERT, BODY_FRAG } from './ssb.js';
import { base, crackle, towardSun, spinWobble, SPIN, WINDUP, RELEASE, FOLLOW, GRIP, HEAD } from './thor.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const UP = new THREE.Vector3(0, 1, 0), STAND = pose();
const TOSS = { spin: 0.35, wind: 0.52, go: 0.64, follow: 0.88, rest: 1.1, done: 1.55 }, FULL = 4.5; // FULL: detik menahan sampai tenaga penuh
export const returnTime = distance => clamp(0.8 + distance / 45, 1.2, 9); // detik perjalanan pulang

// aura tipis di permukaan palu: salinan mesh palu dengan shader aura badan; pola apinya dirapatkan karena palunya kecil. Ikut ke mana pun palunya terbang
function makeHammerAura(host) {
  const meshes = []; host.root.traverse(o => { if (o.isSkinnedMesh && /hammer/i.test(o.material.name)) meshes.push(o); });
  const { h, gold } = { h: host.hip * host.scale * 1.65, gold: { value: 0 } };
  const frag = 'uniform float gold;' + BODY_FRAG.replace('* .32, vW.y * .28', '* 3., vW.y * 2.4').replace(/}\s*$/, 'gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.bgr * vec3(1., 1.05, .3), gold); }');
  const layers = [{ inflate: 0.009, lift: 0, edge: 2, white: 0.5, crisp: 0.3, power: 0.6 }, { inflate: 0.028, lift: 0.06, edge: 1.7, white: 0.2, crisp: 0.15, power: 0.42 }]
    .map(l => ({ power: l.power, u: { gold, time: { value: 0 }, power: { value: 0 }, inflate: { value: l.inflate * h }, lift: { value: l.lift * h }, edge: { value: l.edge }, white: { value: l.white }, crisp: { value: l.crisp }, tint: { value: new THREE.Color(0.05, 0.7, 2.4) } } }));
  const shells = meshes.flatMap(o => layers.map(l => {
    const m = o.clone(); m.material = new THREE.ShaderMaterial({ uniforms: l.u, vertexShader: BODY_VERT, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    m.castShadow = m.receiveShadow = m.visible = m.frustumCulled = false; m.userData.aura = true; m.layers.set(1); o.parent.add(m); return m;
  }));
  let k = 0;
  return (want, dt, time) => {
    k = approach(k, want, 6, dt); gold.value = host.hammer.gold;
    for (const m of shells) m.visible = k > 0.01;
    for (const l of layers) { l.u.time.value = time; l.u.power.value = k * l.power; }
  };
}

export function makeMjolnir(host, world) {
  const { camera, heightAt, weapons } = world, hammer = host.hammer, { rig } = host;
  const self = base(host, world, { code: 'Mjolnir' }, TOSS.done), { h } = self;
  const arcs = makeBoltMesh(self.scene, [0, 0, 0]), aura = makeHammerAura(host), ends = [0, 1, 2].map(() => new THREE.Vector3());
  // listrik menempel di palunya sendiri: melintang di kepala dan merambat di gagang
  const cling = (out, k) => {
    hammer.marks.forEach((m, i) => ends[i].setFromMatrixPosition(m.matrixWorld)); const [a, b, grip] = ends, w = h * (0.0022 + 0.002 * k);
    for (let i = 1 + Math.round(k); i > 0; i--) ribbon(jagged(a.clone(), b.clone(), h * 0.07, 4), w, camera, out);
    ribbon(jagged(grip.clone(), a.clone().lerp(b, rnd(0.2, 0.8)), h * 0.05, 4), w, camera, out);
    crackle(out, hammer.locate(), h * 0.15, 1 + Math.round(2 * k), w, camera);
  };
  const P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), at = new THREE.Vector3(), vel = new THREE.Vector3(), from = new THREE.Vector3(), start = new THREE.Vector3(), aim = new THREE.Vector3();
  let sunward = false, state = 'held', go = false, held = 0, power = 0, age = 0, speed = 0, range = 0, gone = 0, roll = 0, lift = 0, back = 1, called = 9, caught = 9, buzz = null, arcDue = 0, stormDue = 0;
  // state palu: held (di tangan) | out (melesat) | stuck (tertancap) | back (pulang)

  self.start = () => { if (!self.begin()) return; go = false; held = power = 0; caught = 9; buzz = world.audio()?.play('crackle', { volume: 0.3, rate: 1.2, loop: true }) ?? null; };
  self.release = () => { if (self.phase === 'on') go = true; };
  self.stopped = () => { buzz?.stop(0.3); buzz = null; arcs.visible = false; };
  const kill = self.kill;
  self.kill = () => { kill(); self.stopped(); state = 'held'; hammer.away = false; aura(0, 9, 0); host.raise.k = 0; caught = 9; };
  self.hud = () => go ? 'LEMPAR MJOLNIR!' : `MEMUTAR MJOLNIR · tenaga ${Math.round(power * 100)}% · lepas: lempar ke bidikan`;

  hammer.recall = () => {
    if (state !== 'out' && state !== 'stuck') return;
    state = 'back'; age = called = 0; roll = 0; start.copy(at); back = returnTime(at.distanceTo(self.palm)); hammer.ease(0.4); hammer.sfx.hit('call', 0.45);
    lift = h; // cukup tinggi untuk melewati bukit dan gedung di jalur pulang
    for (let i = 2; i < 23; i++) { const u = i / 24, e = ease(u); P.lerpVectors(start, self.palm, e); lift = Math.max(lift, (world.solid(P.x, P.z) + 1.5 * h - P.y) / Math.sin(Math.PI * u)); }
  };
  const ease = u => lerp(smoothstep(u, 0, 1), u * u, 0.35); // tercabut pelan, melaju, melambat sedikit sebelum tangan

  const launch = () => {
    state = 'out'; hammer.away = true; age = gone = roll = 0; from.copy(self.palm); at.copy(from);
    vel.copy(aim).sub(from); if (vel.lengthSq() < 4) vel.copy(self.F); vel.normalize();
    speed = lerp(75, 130, power) * Math.sqrt(world.reach()); range = lerp(90, 270, power) * world.reach();
    sunward = towardSun(world, N.copy(aim).sub(host.focus)); if (sunward) vel.copy(world.sun.dir);
    self.whoosh(0.8); hammer.sfx.hit('toss', 0.9 + 0.4 * power); host.kick({ hz: 30, sp: 3 }); world.shake(0.4 + power); buzz?.stop(0.4); buzz = null;
  };
  const strike = () => {
    const k = power, air = at.y - world.solid(at.x, at.z) > 4 * h, spot = { x: at.x, z: at.z, ...(air ? { y: at.y, air } : {}) };
    weapons.explode(P.copy(at), 0.8 + 2.4 * k); world.blast?.(at.x, at.z, 40 + 150 * k, 0.6 + 0.5 * k);
    host.strikes.add({ ...spot, power: 0.9 + 1.6 * k, life: 0.4 + 0.35 * k, mute: true });
    for (let i = 0, n = Math.round(12 * k); i < n; i++) { const a = i * 2.4 + rnd(-0.4, 0.4), d = h * rnd(3, 4 + 9 * k); host.strikes.add({ x: at.x + Math.cos(a) * d, z: at.z + Math.sin(a) * d, above: at.y, power: rnd(0.5, 0.7 + 0.6 * k), delay: 0.07 + i * 0.1, loud: i % 4 === 1 }); }
    hammer.sfx.hit('strike', 0.6 + 0.3 * k); if (k > 0.3) { host.strikes.hush(); world.audio()?.play('clap', { offset: 0.5, volume: 0.5 * k }); }
    if (k > 0.5) world.beam?.(from.x, from.z, at.x, at.z, 5 * k, 0.6 * k);
    world.flash(0.08 + 0.3 * k); world.shake(1.5 + 4 * k);
  };

  self.pose = (want, dt) => {
    const out = self.drive(want, [[TOSS.spin, SPIN], [TOSS.wind, WINDUP], [TOSS.go + 0.03, RELEASE], [TOSS.follow, FOLLOW], [TOSS.rest, FOLLOW], [TOSS.done, STAND]], dt, self.air);
    if (!out) return;
    const on = self.phase === 'on';
    if (on && self.t <= TOSS.spin) spinWobble(out, hammer.theta, smoothstep(held, 0.15, 0.6) * (1 + 0.5 * power));
    self.stiff = !on ? 1 : self.t > TOSS.spin && self.t < TOSS.follow ? 4.2 : 1.6;
    blend(want, want, out, self.enter);
  };

  self.update = (dt, time) => {
    self.frameOf();
    if (!host.active) { if (state !== 'held') self.kill(); else aura(0, dt, time); return; }
    const on = self.phase === 'on', { F, L, palm } = self; let out = null, flare = 0;
    if (on) {
      held += dt; self.t = Math.min(self.t + dt, go ? 99 : TOSS.spin);
      if (state === 'held') { // berputar, atau mengayun tepat sebelum lepas
        aim.copy(host.target); const a = Math.atan2(aim.x - host.x, aim.z - host.z) - host.heading;
        host.heading += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-6 * dt));
        if (!go) power = smoothstep(held, 0.3, FULL);
        const ready = smoothstep(held, 0.05, 0.4), k = power;
        hammer.whirl(dt, lerp(8, 24, Math.min(1, held / 2.5)) * ready, host.heading, palm, ready);
        hammer.zap(dt, 0.12 + 0.88 * k); hammer.trail(dt, [0.12, 0.2, 0.38]); buzz?.level(0.3 + 1.8 * k);
        host.eyes.want = smoothstep(held, 0.2, 1.2); world.shake(0.5 * k * k); flare = 7 * h * (0.08 + 0.92 * k) * rnd(0.6, 1);
        world.screen.center.set(0.5, 0.5); world.screen.dim = 0.28 * k; world.screen.vignette = 0.35 * k;
        if (Math.random() < dt * 40 * k) self.puff(1, 6);
        if ((arcDue -= dt) <= 0) { // percikan kecil di palu -> melompat ke badan -> menyambar tanah di sekeliling
          arcDue = 0.02; out = []; cling(out, 0.4 + 0.6 * k); // palunya berputar cepat: digambar ulang rapat supaya listriknya tidak tertinggal
          crackle(out, hammer.head, h * (0.07 + 0.75 * k * k), 1 + Math.round(8 * k), h * (0.002 + 0.007 * k), camera);
          for (const b of [rig.R.up, rig.R.fore, rig.L.fore, rig.chestBone, rig.R.calf, rig.L.calf]) if (Math.random() < 0.9 * smoothstep(k, 0.3, 0.9)) crackle(out, b.getWorldPosition(P), h * 0.2, 1, h * 0.005, camera);
          for (let i = Math.floor(5 * smoothstep(k, 0.4, 1) + Math.random()); i > 0 && k > 0.4; i--) { const b = Math.random() * 6.28, d = h * rnd(0.8, 1 + 4.5 * k); P.set(hammer.head.x + Math.cos(b) * d, 0, hammer.head.z + Math.sin(b) * d); P.y = heightAt(P.x, P.z) + 0.04 * h; ribbon(jagged(hammer.head.clone(), P.clone(), d * 0.22, 5), h * (0.004 + 0.008 * k), camera, out); }
        }
        if (k > 0.6 && (stormDue -= dt) <= 0) { // hampir penuh: langit ikut menyambar
          stormDue = lerp(0.9, 0.3, (k - 0.6) / 0.4); const b = Math.random() * 6.28, d = h * rnd(6, 15);
          host.strikes.add(Math.random() < 0.35 ? { to: hammer.head, power: 0.9, life: 0.3, loud: true } : { x: host.x + Math.cos(b) * d, z: host.z + Math.sin(b) * d, power: rnd(0.5, 0.95), loud: Math.random() < 0.4 });
        }
        if (self.t >= TOSS.go) { launch(); world.screen.dim = world.screen.vignette = 0; }
      }
      if (self.t >= TOSS.done) self.finish();
    }
    called += dt; caught += dt; age += dt;

    if (state === 'out') {
      if (gone > range && !sunward) { vel.multiplyScalar(speed); vel.y -= 45 * dt; speed = vel.length(); vel.divideScalar(speed); } // habis jangkauan: jatuh
      const step = speed * dt, n = Math.ceil(step); let hit = false;
      for (let i = 0; i < n && !hit; i++) {
        P.copy(at).addScaledVector(vel, step / n); gone += step / n;
        hit = gone > 2 && !sunward && (world.solid(P.x, P.z) > P.y || (weapons.barrels ?? []).some(b => !b.dead && Math.hypot(b.x - P.x, b.y - P.y, b.z - P.z) < 1.8)); // gedung, tanah, atau tong
        if (!hit) at.copy(P);
      }
      roll += 14 * dt; N.crossVectors(UP, vel); if (N.lengthSq() < 0.01) N.copy(L);
      hammer.place(at, vel, N.applyAxisAngle(vel, roll), GRIP); hammer.streak(0.07); hammer.sfx.use('fly', 0.8); flare = 7 * h * (0.3 + 0.5 * power);
      if (sunward && age > 1.8) { world.sun.hit(); world.audio()?.play('clap', { offset: 0.5, volume: 0.6 }); world.flash(0.15); sunward = false; state = 'stuck'; age = speed = 0; vel.set(0, -1, 0); hammer.ease(0.5); } // matahari kena; palunya jatuh kembali ke bumi
      else if (hit || age > 20) { strike(); state = 'stuck'; age = 0; V.copy(vel); vel.lerp(N.copy(UP).negate(), 0.65).normalize(); hammer.ease(0.15); speed = 0; }
    } else if (state === 'stuck') { // kepala palu di permukaan, gagang miring ke arah datangnya. Penopangnya runtuh = ikut jatuh
      const floor = world.solid(at.x, at.z) + (HEAD - GRIP) * hammer.scale * -vel.y; speed = at.y > floor + 0.02 ? speed + 30 * dt : 0; at.y = Math.max(floor, at.y - speed * dt);
      N.crossVectors(UP, vel); if (N.lengthSq() < 0.01) N.copy(L);
      hammer.place(at, vel, N, GRIP); flare = 7 * h * power * Math.exp(-age * 2);
    } else if (state === 'back') {
      if (host.mode === 'rag') age = Math.min(age, back * 0.8); // Thor sedang terpental: palu menunggu
      const u = clamp(age / back, 0, 1); V.copy(at); at.lerpVectors(start, palm, ease(u)); at.y += lift * Math.sin(Math.PI * u) * (1 - u * u);
      V.sub(at); if (V.lengthSq() < 1e-6) V.copy(UP); V.normalize(); // gagang lebih dulu, menuju tangan
      V.lerp(UP, smoothstep(age, back - 0.4, back - 0.05)).normalize(); N.crossVectors(UP, V); if (N.lengthSq() < 0.01) N.copy(L);
      hammer.place(at, V, N.lerp(L, smoothstep(age, back - 0.4, back - 0.05)), GRIP); hammer.streak(0.05); hammer.sfx.use('fly', 0.25 + 0.6 * u); flare = 2 * h;
      const lead = back - hammer.sfx.lead('arrive'); if (age >= lead && age - dt < lead) hammer.sfx.hit('arrive', 0.8);
      if (u >= 1) { state = 'held'; hammer.away = false; hammer.grip = GRIP; caught = 0; hammer.ease(0.25); world.shake(0.9); host.kick({ hz: -30, sp: -1.5 }); host.strikes.add({ to: hammer.head, power: 0.8, life: 0.35, mute: true }); }
    }
    if (state !== 'held') {
      hammer.trail(dt, undefined, 0.2); if (called < 0.7 || state === 'back') host.eyes.want = Math.max(host.eyes.want, 0.6);
      if ((arcDue -= dt) <= 0) { arcDue = 0.05; out = []; if (state !== 'stuck' || hammer.charge > 0.5) cling(out, 0.6); if (state !== 'stuck' || Math.random() < 0.25 + Math.exp(-age)) crackle(out, hammer.head, h * (state === 'stuck' ? 0.16 : 0.12 + 0.35 * power), state === 'stuck' ? 1 : 2 + Math.round(3 * power), h * 0.0035, camera); }
    } else if (caught < 1.1 && !host.skill?.busy) { // baru tertangkap: palu tegak di tangan, lalu kembali ke genggaman biasa
      hammer.place(palm, UP, L, GRIP, 1 - smoothstep(caught, 0.3, 1)); hammer.trail(dt); flare = 5 * h * Math.exp(-caught * 4);
    }
    if (!on && state === 'held' && hammer.charge > 0.03) { if ((arcDue -= dt) <= 0) { arcDue = 0.045; out = []; if (Math.random() < 0.4 + 0.6 * hammer.charge) cling(out, hammer.charge); } } // All Father: listrik menetap di palu
    aura(Math.max(hammer.charge, on && state === 'held' ? 0.45 + 0.55 * power : state === 'stuck' ? 0.35 : state !== 'held' ? 0.8 : Math.exp(-caught * 1.5)), dt, time);
    // lengan kanan: terulur sebentar saat memanggil, lalu menyambut palu yang datang
    const reach = !host.skill?.busy && host.mode !== 'rag' ? state === 'back' ? Math.max(1 - smoothstep(called, 0.5, 1.1), smoothstep(age, back - 1, back - 0.45)) : 1 - smoothstep(caught, 0.25, 0.8) : 0;
    host.raise.k = approach(host.raise.k, reach, 10, dt);
    if (state === 'back') { V.copy(hammer.head).sub(palm).setY(0).normalize(); host.raise.dir.lerp(N.copy(V).multiplyScalar(0.75).addScaledVector(UP, 0.65).addScaledVector(F, 0.25).normalize(), 1 - Math.exp(-8 * dt)); }
    else host.raise.dir.lerp(N.copy(UP).addScaledVector(F, 0.35).normalize(), 1 - Math.exp(-8 * dt));

    if (flare > 0 && (on || hammer.away || caught < 1.1)) { host.flare.k = Math.max(flare, hammer.away ? 0 : host.flare.k); host.flare.at.copy(hammer.head); }
    if (out) { hammer.paint(arcs.material.color, 4, 7, 14); if (out.length) arcs.set(out); else arcs.visible = false; }
    else if (!on && state === 'held' && hammer.charge <= 0.03) arcs.visible = false;
  };
  return self;
}
