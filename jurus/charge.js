// Skill charge (tahan Spasi), plug n play untuk semua karakter humanoid (HOST di skill.js). Ketuk Spasi sebentar = lepas landas seperti biasa.
// Urutan mengikuti video "Sparking Zero - All Ki Charge Animations" (detik video 15,6-20,8, dibaca frame demi frame):
// Di udara: ketuk lalu tahan Spasi.
//   tahan   kuda-kuda lebar membungkuk, tinju di depan pinggul; aura telur berlidah api yang mengalir ke atas, warnanya mengikuti karakter, tengahnya tembus pandang; batu terangkat, benang cahaya putih meliuk
// Goku (goku.js): mengisi = berdiri tegak kaki lebar; mana penuh = lengan menyilang lalu merendah dalam + pilar cahaya; lepas = menyilang, hempas ke samping, kembali siaga.
// Ultra Instinct: tong api cyan raksasa (makeBarrel di kiaura.js); mana penuh = kolom menembus langit, lepas = pita berputar melebar
//   lepas   badan tegak, dada membusung, kepala mendongak berteriak, tinju terangkat; aura meledak tinggi, garis cahaya memancar, batu dan debu terlempar, lalu padam
import * as THREE from 'three';
import { pose, blend, clip, C } from '../tokoh/rig.js';
import { makeParticles } from '../inti/fx.js';
import { ribbon, makeBoltMesh } from '../inti/lightning.js';
import { makeGroundAura } from './aura.js';
import { TONES, makeBarrel, makeDome, makeSheets, makeSwirl, makeWisps } from './kiaura.js';
import { BRACE, CROSS, LUNGE, FLING, straightWrists } from './goku.js';
import { makeUdara } from './udara.js';
import { FULL, refill, peakStart } from './skill.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, clamp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

const TAP = 0.22; // batas ketuk/tahan (dtk)
const FIRE = { stand: 1.7, done: 2.6 }; // pose teriak ditahan, lalu kembali berdiri dan aura padam

const HOLD = pose({ hy: -12, bp: 0.2, sp: 0.36, np: -0.12, cu: 0.4, cf: 0.15, u: [0.74, -0.64, 0.12], f: [-0.12, -0.38, 0.92], curl: 1.4, hp: 0, a: [19, 5.6, 0.5], kn: 0.6, ty: 0.5 });
const SHOUT = pose({ hy: -2.5, bp: -0.08, sp: -0.3, np: -0.6, cu: 0.3, u: [0.6, -0.78, -0.1], f: [0.3, 0.82, 0.48], curl: 1.4, hp: 0, a: [13, 5.6, 0], kn: 0.2, ty: 0.35 });
// di udara: kaki menggantung ditekuk, tidak menapak
const TUCK = pose({ a: [11, 10, -1], tp: 0.6, kn: 0.55, air: 1 }), HANG = pose({ a: [9, 6.5, -2], tp: 0.9, kn: 0.3, air: 1 });
const airborne = (up, legs) => { const out = pose(); out.set(up); for (const k of ['ax', 'ay', 'az', 'tp', 'ty', 'kn']) for (const s of ['R', 'L']) out[C[k + s]] = legs[C[k + s]]; out[C.air] = 1; return out; };
const AIR = [airborne(HOLD, TUCK), airborne(SHOUT, HANG)];
// Goku: SNAP detik lengan menyilang sebelum tenaganya meledak (puncak dan lepas)
const SNAP = 0.3, THROWN = 1.1, GOKU = { brace: BRACE, cross: CROSS, lunge: LUNGE, fling: FLING }, GOKU_AIR = { brace: airborne(BRACE, TUCK), cross: airborne(CROSS, TUCK), lunge: airborne(LUNGE, TUCK), fling: airborne(FLING, HANG) };

const toneOf = host => host.skill?.list.some(s => s.blue) ? 'blue' : host.hammer ? host.hammer.gold > 0.5 ? 'gold' : 'azure' : host.gold ? 'orange' : 'white';

export function makeCharge(host, world) {
  const { scene, heightAt, dust } = world, audio = () => world.audio();
  const self = { key: { code: 'Space', ctrl: false }, busy: false, reach: null, phase: 'idle', held: false, stiff: 1.4 };
  const h = host.hip * host.scale * 1.65, dk = Math.min(1, h / 13.5); // tinggi karakter (m); efek mengecil bersama karakter (Gipsy = 1)
  host.energy = FULL;

  const aura = makeDome(world, h), now = aura.col, sheets = makeSheets(world, now), pillar = host.id === 'goku' && makeBarrel(world), whirl = pillar && makeSwirl(world, new THREE.Color(0.16, 0.8, 1.12), new THREE.Color(0.35, 0.55, 1.15), { count: 14, front: 0.7 }), shards = pillar && makeWisps(world, [new THREE.Color(0.1, 0.3, 1.15), new THREE.Color(0.15, 0.7, 1.15)], 12, { rim: 1, low: 0.35 }); // pillar, whirl, shards: hanya Ultra Instinct; now: warna yang sedang tampil, berpindah halus ke warna mode
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  ring.material.color = now[2]; ring.layers.set(1); ring.visible = false; scene.add(ring);
  const ROCKS = 26, rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.95, flatShading: true }), ROCKS);
  rocks.castShadow = true; rocks.frustumCulled = false; rocks.visible = false; scene.add(rocks);
  const stones = Array.from({ length: ROCKS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: 0, top: 0 }));
  const threads = makeBoltMesh(scene, [1.8, 1.8, 1.7]), curls = Array.from({ length: 9 }, () => ({ age: 9, life: 1 }));
  const sparks = makeParticles({ max: 700, color: 0xffd23a, drag: 0.6, fire: true }); scene.add(sparks.mesh);
  const floor = makeGroundAura(host, world, { tint: [1.2, 0.6, 0.04] });
  const udara = host.id === 'goku' ? null : makeUdara(host, world, h); // super dash: aura hanya milik Goku, yang lain membelah udara
  const lamp = new THREE.Color(); sparks.mesh.material.uniforms.color.value = now[2]; floor.mesh.material.uniforms.tint.value = now[1];

  let strain = false, pend = false, down = 0, t = 0, enter = 0, air = false, tapped = -1e9, wide = 0.6 * h, high = h, shown = 0, kick = 0, force = 0, sparkDue = 0, dustDue = 0, zoom = 0, loop = null, live = false, trail = false;
  let peakAt = -1, peakK = 0, ui = 0; const instinct = () => !!pillar && host.skill.list.some(s => s.ultra);
  const goku = () => host.id === 'goku', peaking = () => self.phase === 'hold' && peakAt >= 0, late = () => goku() ? SNAP : 0;
  const tmp = pose(), from = pose(), feet = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3();
  const wrists = straightWrists(host.rig);
  const hush = fade => { loop?.stop(fade); loop = null; };
  const can = () => host.active && (host.mode === 'stand' || host.mode === 'fly') && !host.ride && !host.skill?.busy && host.aim < 0.3;

  // di tanah: ketuk = lepas landas, tahan = charge. Di udara Spasi tunggal dipakai naik, jadi charge = ketuk lalu tahan (tombol Charge di HP: langsung)
  self.press = code => {
    self.held = true; if (!can()) return;
    if (host.mode === 'stand') { pend = true; down = 0; }
    else if (code === 'Charge' || performance.now() - tapped < 350) begin();
    else tapped = performance.now();
  };
  self.release = () => {
    self.held = false;
    if (pend) { pend = false; if (can() && host.mode === 'stand') host.takeoff(); } // ketukan pendek: terbang
    else if (self.phase === 'hold') fire();
  };
  self.space = () => {};

  const seed = (s, y = 0) => { const a = Math.random() * 6.28, d = rnd(0.45, 1.7) * h; s.p.set(host.x + Math.cos(a) * d, 0, host.z + Math.sin(a) * d); s.p.y = heightAt(s.p.x, s.p.z) + y; s.v.set(0, rnd(0.12, 0.4) * h, 0); s.r.set(rnd(0, 6), rnd(0, 6), 0); s.s = rnd(0.012, 0.04) * h; s.top = rnd(0.5, 1.7) * h; };
  function begin() {
    self.phase = 'hold'; t = 0; peakAt = -1; peakK = 0; live = true; air = host.mode === 'fly'; TONES[toneOf(host)].forEach((c, i) => now[i].copy(c));
    for (const s of stones) seed(s, -rnd(0.05, 0.7) * h); // muncul bergantian dari dalam tanah
    const a = audio(); Promise.all([a?.preload('kiBurst'), a?.preload('kiLoop')]).then(() => { // aura menyala, lalu mendengung selama ditahan
      if (self.phase !== 'hold' || loop) return;
      audio()?.play('kiBurst', { volume: 0.5 }); loop = audio()?.play('kiLoop', { volume: 0.8, loop: true, loopStart: 0.5, loopEnd: 14 });
    }).catch(() => {});
  }
  function fire() {
    force = clamp(0.35 + t / 4, 0, 1); self.phase = 'fire'; t = 0; from.set(tmp); // makin lama ditahan makin besar
    if (!late()) blast();
  }
  function blast() {
    kick = 1;
    host.kick({ hy: 40, sp: -4 }); world.flash(0.18 + 0.3 * force); world.shake((0.6 + 2 * force) * Math.max(dk, 0.3));
    hush(1.2); audio()?.play('kiBurst', { volume: 0.7 + 0.5 * force, rate: 0.86, wet: 0.35 }); audio()?.play('nuclear', { volume: 0.25 + 0.4 * force, wet: 0.4 }); audio()?.play('bassDrop', { volume: 0.9 + 1.3 * force, wet: 0.3 });
    for (const s of stones) { V.set(s.p.x - host.x, 0, s.p.z - host.z).normalize(); const out = rnd(2, 6) * h * force; s.v.set(V.x * out, rnd(1.5, 4) * h * force, V.z * out); }
    blowDust(force);
  }
  const blowDust = f => { if (!air) for (let i = 0; i < 56; i++) { const a = Math.random() * 6.28, sp = rnd(3, 9) * h * f; dust.emit(P.set(feet.x + Math.cos(a) * h, feet.y + 0.05 * h, feet.z + Math.sin(a) * h), V.set(Math.cos(a) * sp, rnd(0.05, 0.4) * h, Math.sin(a) * sp), rnd(0.9, 2), rnd(0.3, 0.7) * h, 0.24, feet.y); } };
  // puncak (Goku): gelombang di tanah, debu tersapu, pilar aura
  function surge() {
    kick = 1; world.flash(0.3); world.shake(1.8 * Math.max(dk, 0.3)); blowDust(0.8);
    audio()?.play('kiBurst', { volume: 1.1, rate: 0.86, wet: 0.35 }); audio()?.play('bassDrop', { volume: 1.4, wet: 0.3 });
  }
  // padam seketika (terpental, kembali ke menu)
  const stop = () => {
    if (ui) world.screen.dim = ui = 0;
    strain = pend = self.busy = live = false; self.reach = null; self.phase = 'idle'; enter = shown = kick = 0; hush(0.3);
    for (const m of [ring, rocks, threads]) m.visible = false; aura.hide(); sheets.hide(); if (pillar) { pillar.hide(); whirl.hide(); shards.hide(); } floor.kill(); for (const c of curls) c.age = 9;
    if (host.flare.color === lamp) { host.flare.color = null; host.flare.k = 0; } world.screen.lines = world.screen.vignette = world.screen.wave.w = 0;
  };
  self.kill = () => { stop(); udara?.hide(); self.held = false; host.energy = FULL; sparks.update(1e9); };

  self.pose = (want, dt, time) => {
    const hold = self.phase === 'hold' || strain, on = hold || (self.phase === 'fire' && t < (goku() ? THROWN : FIRE.stand));
    enter = approach(enter, on ? 1 : 0, on ? 9 : 4, dt); self.busy = on && !strain; // saat ngeden, super dash yang sibuk
    self.stiff = self.phase === 'fire' || peaking() ? 2.4 : 1.4; // lepas: badan menyentak tegak
    if (enter < 0.001) { self.reach = null; return; }
    const mine = goku() && !strain; // ngeden super dash tetap pose umum
    peakK = approach(peakK, +(peaking() && t - peakAt >= SNAP), 9, dt);
    const moves = air ? GOKU_AIR : GOKU;
    if (!mine) tmp.set(air ? AIR[hold ? 0 : 1] : hold ? HOLD : SHOUT);
    else if (!hold) clip([[0, from], [SNAP - 0.05, moves.cross], [SNAP + 0.15, moves.fling], [SNAP + 0.2, moves.fling], [THROWN, moves.fling]], t, tmp);
    else if (peaking()) clip([[0, moves.brace], [SNAP - 0.05, moves.cross], [SNAP + 0.15, moves.lunge], [SNAP + 0.2, moves.lunge], [1e9, moves.lunge]], t - peakAt, tmp);
    else tmp.set(moves.brace);
    const shake = strain ? 1.2 : !hold ? kick : mine ? 0.15 + 0.2 * smoothstep(t, 0, 5) + 0.65 * peakK : 0.3 + 0.7 * smoothstep(t, 0, 5); // gemetar menahan tenaga
    tmp[C.hy] += shake * 0.45 * Math.sin(time * 41); tmp[C.uxR] += shake * 0.03 * Math.sin(time * 47); tmp[C.uxL] += shake * 0.03 * Math.sin(time * 43); tmp[C.np] += shake * 0.03 * Math.sin(time * 37);
    blend(want, want, tmp, enter);
    self.reach = wrists(tmp, enter);
  };

  // super dash: ngeden dulu (host.strain) dengan pose, aura, dan suara charge, lalu melesat
  const dashing = () => !!(host.rush || host.dashing) && host.mode === 'fly';
  self.update = (dt, time) => {
    if (dashing() && self.phase !== 'dash') { self.phase = 'dash'; live = air = true; pend = false; t = force = 0; kick = 0.6; TONES[toneOf(host)].forEach((c, i) => now[i].copy(c)); strain = false; hush(0.3); if (goku()) { audio()?.play('kiBurst', { volume: 0.8 }); loop = audio()?.play('kiLoop', { volume: 0.9, loop: true, loopStart: 0.5, loopEnd: 14 }); } } // super dash Goku: dibungkus aura yang sama
    const streak = self.phase === 'dash'; if (streak && strain && !host.strain) { kick = 1; if (goku()) audio()?.play('kiBurst', { volume: 1.1, rate: 0.86, wet: 0.35 }); } strain = streak && !!host.strain;
    if (streak && !dashing()) { self.phase = 'idle'; trail = true; hush(0.9); } else if (streak || self.phase !== 'idle') trail = false;
    udara?.update(dt, time, !!host.active && dashing() && !host.strain);
    world.camera.fov -= zoom; zoom = 0; // kamera utama menghaluskan fov-nya sendiri: tambahan frame lalu harus dicabut supaya tidak menumpuk
    if (pend) { if (!can() || host.mode !== 'stand') pend = false; else if ((down += dt) >= TAP) { pend = false; begin(); } }
    if (!live) return;
    if (!host.active || (trail ? host.mode === 'rag' : host.mode !== (air ? 'fly' : 'stand'))) { stop(); return; } // trail: sisa aura super dash memudar walau sudah mendarat
    t += dt; host.root.getWorldPosition(feet);
    const hold = self.phase === 'hold';
    if (hold) host.energy = refill(host.energy, dt);
    if (hold || strain) host.mien?.show(peaking() ? { open: 1, rage: 1 } : { grit: 0.9, rage: 0.9 }); else if (self.phase === 'fire' && t < 0.9) host.mien?.show({ open: 0.9, rage: 1 });
    if (hold && goku()) peakAt = peakStart(t, host.energy, peakAt);
    const crossed = s => s >= SNAP && s - dt < SNAP, top = peaking();
    if (top && crossed(t - peakAt)) surge();
    const fill = smoothstep(t, 0, 5) * +hold, burst = self.phase === 'fire';
    if (burst && goku() && crossed(t)) blast();
    if (burst && t >= FIRE.done) self.phase = 'idle';
    kick = approach(kick, 0, 3, dt);
    shown = approach(shown, streak ? +goku() : hold ? smoothstep(t, 0.1, 0.7) : burst && t < FIRE.stand - 0.3 ? 1 : 0, 9, dt);
    TONES[toneOf(host)].forEach((c, i) => now[i].lerp(c, 1 - Math.exp(-5 * dt)));
    if (self.phase === 'idle' && shown < 0.01) { stop(); return; }

    // aura membungkus badan yang sebenarnya: selebar siku/tangan/kaki terluar dan setinggi kepala, jadi Gipsy yang bahunya lebar dapat aura lebar
    const { R, L, headBone } = host.rig; let reach = 0;
    for (const b of [R.fore, R.wrist, R.ankle, L.fore, L.wrist, L.ankle]) { b.getWorldPosition(P); reach = Math.max(reach, Math.hypot(P.x - feet.x, P.z - feet.z)); }
    wide = approach(wide, reach * 1.2 + 0.24 * h, 6, dt); high = approach(high, headBone.getWorldPosition(P).y - feet.y + 0.8 * h, 6, dt);
    // mengisi: kubah tumbuh sampai 2,1 kali tinggi badan (video 19-21 dtk); lepas: membuncah lalu padam; super dash: pas badan
    ui = shown < 0.02 ? +instinct() : ui; const egg = shown * (1 - ui);
    const grow = hold ? 0.6 + 0.4 * smoothstep(t, 0, 1.6) : 1 + 0.45 * kick * force, breath = 1 + 0.025 * Math.sin(time * 31);
    if (streak || trail) aura.show(P.copy(feet).setY(feet.y - 0.14 * h), wide * 0.95, high * 1.1, { time, k: shown, wild: 0.9 });
    else aura.show(feet, Math.max(wide, 0.85 * h) * grow * breath * (1 + 0.15 * peakK), Math.max(high, 2.1 * h) * grow * breath, { time, k: egg * (1 - 0.35 * peakK), wild: burst ? 1.35 : 0.9 + 0.25 * fill });
    const since = burst ? t - late() : top ? t - peakAt - SNAP : 9; ring.visible = since >= 0 && since < 0.9; if (ring.visible) { const k = since / 0.9; ring.position.copy(feet).y = (air ? feet.y : heightAt(feet.x, feet.z)) + 0.06 * h; ring.scale.setScalar(h * (0.6 + 6 * (burst ? force : 1) * (1 - (1 - k) ** 3))); ring.material.opacity = 0.8 * (1 - k) ** 2; }
    sheets.show(feet, 2.2 * h * (0.6 + 0.4 * peakK), 6 * h * peakK, time, peakK * (1 - ui));
    if (pillar) {
      const k = streak || trail ? 0 : shown * ui, q = burst ? (t - late()) / 0.9 : 1;
      P.copy(feet).y -= air * 1.4 * h; pillar.show(P, h, 1.9 * grow * breath, 7, { time, k, ground: !air, hollow: Math.max(peakK, burst ? kick : 0) });
      shards.show(feet, h, dt, time, hold ? k * (14 + 16 * peakK) : 0, 1);
      whirl.show(feet, h * (1.3 + 2.6 * q), h * 2.4, time, clamp(q, 0, 1), ui && q > 0 && q < 1 ? smoothstep(q, 0, 0.08) * (1 - smoothstep(q, 0.55, 1)) : 0);
    }
    floor.update(dt, +!air * shown * (0.5 + 0.8 * Math.max(fill * +hold, kick)), h * (1.8 + 1.6 * kick), 2 + 3 * kick);
    host.flare.color = lamp.copy(now[1]).multiplyScalar(1 / Math.max(now[1].r, now[1].g, now[1].b)); host.flare.k = h * shown * (1.5 + 3 * ui + 1.5 * fill * +hold + 7 * kick) * rnd(0.85, 1); host.flare.at.copy(world.camera.position).sub(feet).setY(0).setLength(1.1 * h).add(feet).y += 1.1 * h; // di antara kamera dan badan: tidak membakar satu titik di kulit

    for (sparkDue += dt * shown * (40 + 90 * fill + 400 * kick + 260 * streak); sparkDue >= 1; sparkDue--) { const a = Math.random() * 6.28, d = rnd(0.3, 1) * h; sparks.emit(P.set(feet.x + Math.cos(a) * d, feet.y + rnd(0, 0.6) * h, feet.z + Math.sin(a) * d), V.set(Math.cos(a) * kick * 3 * h, rnd(0.8, 2.4) * h, Math.sin(a) * kick * 3 * h), rnd(0.4, 1), rnd(0.02, 0.06) * h, 1, -1e3); }
    if (hold && !air) for (dustDue += dt * (12 + 30 * fill); dustDue >= 1; dustDue--) { const a = Math.random() * 6.28; P.set(feet.x + Math.cos(a) * 0.8 * h, 0, feet.z + Math.sin(a) * 0.8 * h).y = heightAt(P.x, P.z) + 0.03 * h; dust.emit(P, V.set(Math.cos(a) * 1.6 * h, rnd(0.05, 0.3) * h, Math.sin(a) * 1.6 * h), rnd(0.6, 1.4), rnd(0.2, 0.5) * h, 0.22, P.y); }
    sparks.update(time);

    // batu: terangkat pelan selama ditahan, terlempar saat dilepas
    stones.forEach((s, i) => {
      if (!hold) s.v.y -= 3 * h * dt;
      s.p.addScaledVector(s.v, dt); s.r.x += dt * (hold ? 1 : 6); s.r.y += dt * 0.8;
      const y = s.p.y - heightAt(s.p.x, s.p.z); if (hold && y > s.top) seed(s, -0.05 * h);
      const size = y < -0.04 * h ? 0 : hold ? s.s * (1 - smoothstep(y, 0.8 * s.top, s.top)) : s.s * smoothstep(s.p.distanceTo(world.camera.position), h, 2 * h); // yang terlempar ke kamera mengecil, tidak menutup layar
      rocks.setMatrixAt(i, M.compose(s.p, Q.setFromEuler(s.r), S3.setScalar(size)));
    });
    rocks.visible = !air && (hold || burst); rocks.instanceMatrix.needsUpdate = true;

    // benang cahaya putih meliuk naik di sekeliling badan (gambar 1)
    const out = [];
    for (const c of curls) {
      if ((c.age += dt) > c.life) { if (!hold || Math.random() > dt * 6) continue; Object.assign(c, { age: 0, life: rnd(0.5, 1), a: Math.random() * 6.28, d: rnd(0.4, 0.85) * h, y: rnd(0, 0.9) * h, len: rnd(0.25, 0.5) * h, w: rnd(0, 6), turn: rnd(-1.4, 1.4) }); }
      const k = c.age / c.life, pts = [];
      for (let i = 0; i <= 28; i++) { const u = i / 28, a = c.a + c.turn * 0.7 * u + 0.14 * Math.sin(u * 5 + c.w + time * 3); pts.push(new THREE.Vector3(feet.x + Math.cos(a) * c.d, feet.y + c.y + (u + k * 0.8) * c.len, feet.z + Math.sin(a) * c.d)); }
      ribbon(pts, 0.0035 * h * Math.sin(Math.PI * k), world.camera, out);
    }
    if (out.length) threads.set(out); else threads.visible = false;

    if (burst) { // garis cahaya memancar dari badan (gambar 2)
      P.copy(feet).setY(feet.y + 0.6 * h).project(world.camera); world.screen.center.set(clamp(P.x * 0.5 + 0.5, 0, 1), clamp(P.y * 0.5 + 0.5, 0, 1));
      world.screen.lines = shown * (0.35 + 0.5 * kick); world.screen.chroma = 1.1 * kick * force;
      const k = (t - late()) / 0.8, c = V.copy(feet).project(world.camera); // gelombang kejut membengkokkan layar
      if (k >= 0 && k < 1) { P.set(1, 0, 0).applyQuaternion(world.camera.quaternion).multiplyScalar(h * (0.6 + 6 * (1 - (1 - k) ** 3))).add(feet).project(world.camera); world.screen.wave.set(c.x * 0.5 + 0.5, c.y * 0.5 + 0.5, Math.abs(P.x - c.x) * 0.5 * world.camera.aspect, 0.8 * force * (1 - k) ** 1.5); } else world.screen.wave.w = 0;
    }
    const dusk = 0.85 * ui * shown * +!(streak || trail); world.screen.vignette = shown * (hold ? 0.35 * fill : 0.4) + 0.5 * dusk; if (ui) world.screen.dim = dusk; // Ultra Instinct: sekeliling menggelap, pilarnya terang
  };
  self.frame = camera => { if (live) camera.fov += zoom = 9 * kick * force - (self.phase === 'hold' ? 5 * smoothstep(t, 0, 3) : 0); }; // merapat selama mengisi, tersentak mundur saat lepas
  return self;
}
