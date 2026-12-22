// Skill charge (tahan Spasi), plug n play untuk semua karakter humanoid (HOST di skill.js). Ketuk Spasi sebentar = lepas landas seperti biasa.
// Urutan mengikuti video "Sparking Zero - All Ki Charge Animations" (detik video 15,6-20,8, dibaca frame demi frame):
// Di udara: ketuk lalu tahan Spasi.
//   tahan   kuda-kuda lebar membungkuk, tinju di depan pinggul; aura telur berlidah api yang mengalir ke atas, warnanya mengikuti karakter, tengahnya tembus pandang; batu terangkat, benang cahaya putih meliuk
//   lepas   badan tegak, dada membusung, kepala mendongak berteriak, tinju terangkat; aura meledak tinggi, garis cahaya memancar, batu dan debu terlempar, lalu padam
import * as THREE from 'three';
import { pose, blend, C } from './rig.js';
import { makeParticles } from './fx.js';
import { ribbon, makeBoltMesh } from './lightning.js';
import { makeGroundAura } from './aura.js';
import { FULL, refill } from './skill.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, clamp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

const TAP = 0.22; // batas ketuk/tahan (dtk)
const FIRE = { stand: 1.7, done: 2.6 }; // pose teriak ditahan, lalu kembali berdiri dan aura padam

const HOLD = pose({ hy: -12, bp: 0.2, sp: 0.36, np: -0.12, cu: 0.4, cf: 0.15, u: [0.74, -0.64, 0.12], f: [-0.12, -0.38, 0.92], curl: 1.4, hp: 0, a: [19, 5.6, 0.5], kn: 0.6, ty: 0.5 });
const SHOUT = pose({ hy: -2.5, bp: -0.08, sp: -0.3, np: -0.6, cu: 0.3, u: [0.6, -0.78, -0.1], f: [0.3, 0.82, 0.48], curl: 1.4, hp: 0, a: [13, 5.6, 0], kn: 0.2, ty: 0.35 });
// di udara: kaki menggantung ditekuk, tidak menapak
const AIR = [[HOLD, pose({ a: [11, 10, -1], tp: 0.6, kn: 0.55, air: 1 })], [SHOUT, pose({ a: [9, 6.5, -2], tp: 0.9, kn: 0.3, air: 1 })]].map(([up, legs]) => { const out = pose(); out.set(up); for (const k of ['ax', 'ay', 'az', 'tp', 'ty', 'kn']) for (const s of ['R', 'L']) out[C[k + s]] = legs[C[k + s]]; out[C.air] = 1; return out; });

// warna aura: tepi luar, tengah, inti terang. Karakter tanpa warna khas memakai abu-abu putih
const tone = (...c) => c.map(v => new THREE.Color(...v));
const TONES = { grey: tone([0.09, 0.1, 0.14], [0.3, 0.32, 0.37], [0.8, 0.82, 0.87]), blue: tone([0.0, 0.04, 0.6], [0.0, 0.22, 1.05], [0.12, 0.72, 1.4]), gold: tone([0.75, 0.24, 0.0], [0.98, 0.46, 0.0], [1.12, 0.78, 0.07]), orange: tone([0.6, 0.05, 0.0], [0.95, 0.2, 0.0], [1.12, 0.52, 0.03]) };
const toneOf = host => host.skill?.list.some(s => s.blue) ? 'blue' : host.hammer ? host.hammer.gold > 0.5 ? 'gold' : 'blue' : host.gold ? 'orange' : 'grey';

const AURA = `uniform float time, power, wild; uniform vec3 c0, c1, c2; varying vec2 p;
  float h(float n){ return fract(sin(mod(n, 289.) * 91.7) * 43758.5); }
  float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
  float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
  // lidah api di tepi: naik pelan dari bawah lalu patah tajam di ujung atasnya; s = 0 di puncak, 1 di kaki
  float tongue(float s, float n, float speed, float shift, float seed){ float u = s * n + time * speed + shift, f = fract(u); return smoothstep(0., .16, f) * pow(1. - f, .8) * (.45 + .55 * h(floor(u) + seed)); }
  void main(){
    vec2 q = p; q.x *= 1. + .16 * q.y; // telur: bawah lebar, atas meruncing
    float a = atan(q.x, q.y), s = abs(a) / 3.14159, up = 1. - s, side = sign(a) * smoothstep(.0, .3, s);
    float edge = 1. + wild * (tongue(s, 9., 2.6, side * .35, 40.) * .34 + tongue(s, 17., 4.2, side * .6, 90.) * .2) * (.45 + .75 * up) + .12 * (n2(q * 3. - vec2(0., time * 5.)) - .5);
    float r = length(q) / edge; if (r > 1.) discard;
    float lick = n2(vec2(a * 5., r * 3. - time * 5.)), inner = smoothstep(.6, .84, r + .2 * (lick - .5));
    float streak = pow(n2(vec2(q.x * 11., q.y * 1.3 - time * 3.5)), 4.) * smoothstep(.85, .4, r); // garis cahaya naik di dalam aura
    vec3 col = mix(c0, c1, smoothstep(.62, .82, r));
    col = mix(col, c2, smoothstep(.8, .9, r) * (1. - smoothstep(.93, .97, r)) * (.35 + .65 * lick)); // inti tepi paling terang
    col = mix(col, c0 * 1.25, smoothstep(.96, .985, r));
    col = mix(col, c2, streak);
    float alpha = max(mix(.13, .94, inner), streak * .5) * (1. - smoothstep(.985, 1., r));
    gl_FragColor = vec4(col, alpha * power);
  }`;

export function makeCharge(host, world) {
  const { scene, heightAt, dust } = world, audio = () => world.audio();
  const self = { key: { code: 'Space', ctrl: false }, busy: false, reach: null, phase: 'idle', held: false, stiff: 1.4 };
  const h = host.hip * host.scale * 1.65, dk = Math.min(1, h / 13.5); // tinggi karakter (m); efek mengecil bersama karakter (Gipsy = 1)
  host.energy = FULL;

  const now = tone([0, 0, 0], [0, 0, 0], [0, 0, 0]); // warna yang sedang tampil, berpindah halus ke warna mode
  // selalu menghadap kamera (tetap tegak). Kedalamannya digeser (back) supaya karakter tampil di depan aura; bagian paling bawah justru ke depan supaya tidak terpotong tanah
  const flame = back => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 24), new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, power: { value: 0 }, wild: { value: 1 }, back: { value: back * h }, c0: { value: now[0] }, c1: { value: now[1] }, c2: { value: now[2] } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, fragmentShader: AURA,
      vertexShader: 'uniform float back; varying vec2 p; void main(){ p = position.xy * 1.6; vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; vec4 far = projectionMatrix * (v + vec4(normalize(v.xyz) * mix(-2. * back, back, smoothstep(-.6, -.36, position.y)), 0.)); gl_Position.z = far.z / far.w * gl_Position.w; }' }));
    m.layers.set(1); m.frustumCulled = false; m.visible = false; scene.add(m); return m;
  };
  const aura = flame(0.4);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  ring.material.color = now[2]; ring.layers.set(1); ring.visible = false; scene.add(ring);
  const ROCKS = 26, rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.95, flatShading: true }), ROCKS);
  rocks.castShadow = true; rocks.frustumCulled = false; rocks.visible = false; scene.add(rocks);
  const stones = Array.from({ length: ROCKS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: 0, top: 0 }));
  const threads = makeBoltMesh(scene, [1.8, 1.8, 1.7]), curls = Array.from({ length: 9 }, () => ({ age: 9, life: 1 }));
  const sparks = makeParticles({ max: 700, color: 0xffd23a, drag: 0.6, fire: true }); scene.add(sparks.mesh);
  const floor = makeGroundAura(host, world, { tint: [1.2, 0.6, 0.04] });
  const lamp = new THREE.Color(); sparks.mesh.material.uniforms.color.value = now[2]; floor.mesh.material.uniforms.tint.value = now[1];

  let strain = false, pend = false, down = 0, t = 0, enter = 0, air = false, tapped = -1e9, wide = 0.6 * h, high = h, shown = 0, kick = 0, force = 0, sparkDue = 0, dustDue = 0, zoom = 0, loop = null, live = false, trail = false;
  const tmp = pose(), feet = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3();
  const palm = { R: { f: new THREE.Vector3(), n: new THREE.Vector3(), in: 1 }, L: { f: new THREE.Vector3(), n: new THREE.Vector3(), in: -1 } }, reach = { k: 0, R: null, L: null, palm }; // R/L null = lengan ikut pose, hanya telapak yang diarahkan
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
    self.phase = 'hold'; t = 0; live = true; air = host.mode === 'fly'; TONES[toneOf(host)].forEach((c, i) => now[i].copy(c));
    for (const s of stones) seed(s, -rnd(0.05, 0.7) * h); // muncul bergantian dari dalam tanah
    const a = audio(); Promise.all([a?.preload('kiBurst'), a?.preload('kiLoop')]).then(() => { // aura menyala, lalu mendengung selama ditahan
      if (self.phase !== 'hold' || loop) return;
      audio()?.play('kiBurst', { volume: 0.5 }); loop = audio()?.play('kiLoop', { volume: 0.8, loop: true, loopStart: 0.5, loopEnd: 14 });
    }).catch(() => {});
  }
  function fire() {
    self.phase = 'fire'; t = 0; kick = 1; force = clamp(0.35 + t / 4, 0, 1); // makin lama ditahan makin besar
    host.kick({ hy: 40, sp: -4 }); world.flash(0.18 + 0.3 * force); world.shake((0.6 + 2 * force) * Math.max(dk, 0.3));
    hush(1.2); audio()?.play('kiBurst', { volume: 0.7 + 0.5 * force, rate: 0.86, wet: 0.35 }); audio()?.play('nuclear', { volume: 0.25 + 0.4 * force, wet: 0.4 }); audio()?.play('bassDrop', { volume: 0.9 + 1.3 * force, wet: 0.3 });
    for (const s of stones) { V.set(s.p.x - host.x, 0, s.p.z - host.z).normalize(); const out = rnd(2, 6) * h * force; s.v.set(V.x * out, rnd(1.5, 4) * h * force, V.z * out); }
    if (!air) for (let i = 0; i < 56; i++) { const a = Math.random() * 6.28, sp = rnd(3, 9) * h * force; dust.emit(P.set(feet.x + Math.cos(a) * h, feet.y + 0.05 * h, feet.z + Math.sin(a) * h), V.set(Math.cos(a) * sp, rnd(0.05, 0.4) * h, Math.sin(a) * sp), rnd(0.9, 2), rnd(0.3, 0.7) * h, 0.24, feet.y); }
  }
  // padam seketika (terpental, kembali ke menu)
  const stop = () => {
    strain = pend = self.busy = live = false; self.reach = null; self.phase = 'idle'; enter = shown = kick = 0; hush(0.3);
    for (const m of [aura, ring, rocks, threads]) m.visible = false; floor.kill(); for (const c of curls) c.age = 9;
    if (host.flare.color === lamp) { host.flare.color = null; host.flare.k = 0; } world.screen.lines = world.screen.vignette = world.screen.wave.w = 0;
  };
  self.kill = () => { stop(); self.held = false; host.energy = FULL; sparks.update(1e9); };

  self.pose = (want, dt, time) => {
    const hold = self.phase === 'hold' || strain, on = hold || (self.phase === 'fire' && t < FIRE.stand);
    enter = approach(enter, on ? 1 : 0, on ? 9 : 4, dt); self.busy = on && !strain; // saat ngeden, super dash yang sibuk
    self.stiff = self.phase === 'fire' ? 2.4 : 1.4; // lepas: badan menyentak tegak
    if (enter < 0.001) { self.reach = null; return; }
    tmp.set(air ? AIR[hold ? 0 : 1] : hold ? HOLD : SHOUT);
    const shake = strain ? 1.2 : hold ? 0.3 + 0.7 * smoothstep(t, 0, 5) : kick; // gemetar menahan tenaga
    tmp[C.hy] += shake * 0.45 * Math.sin(time * 41); tmp[C.uxR] += shake * 0.03 * Math.sin(time * 47); tmp[C.uxL] += shake * 0.03 * Math.sin(time * 43); tmp[C.np] += shake * 0.03 * Math.sin(time * 37);
    blend(want, want, tmp, enter);
    reach.k = enter; self.reach = reach;
    for (const side of ['R', 'L']) { const p = palm[side], ch = host.rig.chest; p.f.set(-p.in * tmp[C['fx' + side]], tmp[C['fy' + side]], tmp[C['fz' + side]]).normalize().applyQuaternion(ch); p.n.set(p.in, 0, 0).applyQuaternion(ch); } // kepalan lurus dengan lengan bawah, telapak ke dalam: pergelangan tidak terpuntir
  };

  // super dash: ngeden dulu (host.strain) dengan pose, aura, dan suara charge, lalu melesat
  const dashing = () => !!(host.rush || host.dashing) && host.mode === 'fly';
  self.update = (dt, time) => {
    if (dashing() && self.phase !== 'dash') { self.phase = 'dash'; live = air = true; pend = false; t = force = 0; kick = 0.6; TONES[toneOf(host)].forEach((c, i) => now[i].copy(c)); strain = false; hush(0.3); audio()?.play('kiBurst', { volume: 0.8 }); loop = audio()?.play('kiLoop', { volume: 0.9, loop: true, loopStart: 0.5, loopEnd: 14 }); } // super dash: dibungkus aura yang sama
    const streak = self.phase === 'dash'; if (streak && strain && !host.strain) { kick = 1; audio()?.play('kiBurst', { volume: 1.1, rate: 0.86, wet: 0.35 }); } strain = streak && !!host.strain;
    if (streak && !dashing()) { self.phase = 'idle'; trail = true; hush(0.9); } else if (streak || self.phase !== 'idle') trail = false;
    world.camera.fov -= zoom; zoom = 0; // kamera utama menghaluskan fov-nya sendiri: tambahan frame lalu harus dicabut supaya tidak menumpuk
    if (pend) { if (!can() || host.mode !== 'stand') pend = false; else if ((down += dt) >= TAP) { pend = false; begin(); } }
    if (!live) return;
    if (!host.active || (trail ? host.mode === 'rag' : host.mode !== (air ? 'fly' : 'stand'))) { stop(); return; } // trail: sisa aura super dash memudar walau sudah mendarat
    t += dt; host.root.getWorldPosition(feet);
    const hold = self.phase === 'hold';
    if (hold) host.energy = refill(host.energy, dt);
    const fill = smoothstep(t, 0, 5) * +hold, burst = self.phase === 'fire';
    if (burst && t >= FIRE.done) self.phase = 'idle';
    kick = approach(kick, 0, 3, dt);
    shown = approach(shown, streak ? 1 : hold ? smoothstep(t, 0.1, 0.7) : burst && t < FIRE.stand - 0.3 ? 1 : 0, 9, dt);
    TONES[toneOf(host)].forEach((c, i) => now[i].lerp(c, 1 - Math.exp(-5 * dt)));
    if (self.phase === 'idle' && shown < 0.01) { stop(); return; }

    // aura membungkus badan yang sebenarnya: selebar siku/tangan/kaki terluar dan setinggi kepala, jadi Gipsy yang bahunya lebar dapat aura lebar
    const { R, L, headBone } = host.rig; let reach = 0;
    for (const b of [R.fore, R.wrist, R.ankle, L.fore, L.wrist, L.ankle]) { b.getWorldPosition(P); reach = Math.max(reach, Math.hypot(P.x - feet.x, P.z - feet.z)); }
    wide = approach(wide, reach * 1.2 + 0.24 * h, 6, dt); high = approach(high, headBone.getWorldPosition(P).y - feet.y + 0.8 * h, 6, dt);
    const grow = hold ? 0.72 + 0.28 * fill : 0.88 + 0.17 * force + 0.3 * kick * force, tall = 1 + (burst ? 0.35 * kick : 0) + 0.03 * Math.sin(time * 31), half = (high + 0.14 * h) / 2 * grow * tall, u = aura.material.uniforms;
    aura.visible = shown > 0.01; aura.scale.set(wide * grow * 1.6, half * 1.6, 1); aura.position.set(feet.x, feet.y - 0.14 * h + half, feet.z); aura.rotation.y = Math.atan2(world.camera.position.x - feet.x, world.camera.position.z - feet.z);
    u.time.value = time; u.power.value = shown * (hold ? 0.8 + 0.2 * fill : 1); u.wild.value = hold ? 0.75 + 0.35 * fill : 1.5;
    ring.visible = burst && t < 0.9; if (ring.visible) { const k = t / 0.9; ring.position.copy(feet).y = (air ? feet.y : heightAt(feet.x, feet.z)) + 0.06 * h; ring.scale.setScalar(h * (0.6 + 6 * force * (1 - (1 - k) ** 3))); ring.material.opacity = 0.8 * (1 - k) ** 2; }
    floor.update(dt, +!air * shown * (0.5 + 0.8 * Math.max(fill * +hold, kick)), h * (1.8 + 1.6 * kick), 2 + 3 * kick);
    host.flare.color = lamp.copy(now[1]).multiplyScalar(1 / Math.max(now[1].r, now[1].g, now[1].b)); host.flare.k = h * shown * (1.5 + 1.5 * fill * +hold + 7 * kick) * rnd(0.85, 1); host.flare.at.copy(world.camera.position).sub(feet).setY(0).setLength(1.1 * h).add(feet).y += 1.1 * h; // di antara kamera dan badan: tidak membakar satu titik di kulit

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
      const k = t / 0.8, c = V.copy(feet).project(world.camera); // gelombang kejut membengkokkan layar
      if (k < 1) { P.set(1, 0, 0).applyQuaternion(world.camera.quaternion).multiplyScalar(h * (0.6 + 6 * (1 - (1 - k) ** 3))).add(feet).project(world.camera); world.screen.wave.set(c.x * 0.5 + 0.5, c.y * 0.5 + 0.5, Math.abs(P.x - c.x) * 0.5 * world.camera.aspect, 0.8 * force * (1 - k) ** 1.5); } else world.screen.wave.w = 0;
    }
    world.screen.vignette = shown * (hold ? 0.35 * fill : 0.4);
  };
  self.frame = camera => { if (live) camera.fov += zoom = 9 * kick * force - (self.phase === 'hold' ? 5 * smoothstep(t, 0, 3) : 0); }; // merapat selama mengisi, tersentak mundur saat lepas
  return self;
}
