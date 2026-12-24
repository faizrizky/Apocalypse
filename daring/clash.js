// Adu jurus (multiplayer): dua jurus bertemu di tengah, bola tenaga raksasa terdorong ke yang kalah kuat menekan Spasi (aturannya di pvp.js, barnya di versus.js).
// Pose kedua petarung = makeClashPose (skill di slot karakter), semua cahayanya digambar di sini sekali untuk kedua sisi.
import * as THREE from 'three';
import { pose, blend, C } from '../tokoh/rig.js';
import { base } from '../jurus/thor.js';
import { makeParticles } from '../inti/fx.js';
import { jagged, makeBoltMesh, ribbon } from '../inti/lightning.js';
import { AURA, BALL, both, CORE, FACE, FLAT, NOISE, put, RING, SWING, tint } from '../jurus/bijuudama.js';

const { smoothstep, lerp, clamp, randFloat: rnd } = THREE.MathUtils, UP = new THREE.Vector3(0, 1, 0);
const PUSH = both({ cu: 0.25, u: [0.1, -0.02, 0.98], f: [-0.1, 0.04, 0.99], curl: 0.02 }, { hy: -10, hz: 4, bp: 0.2, sp: 0.16, np: -0.3 }); // dua telapak mendorong
const SWEEP = 0.45, AFTER = 1.9; // detik: sinar pemenang menyapu ke lawan · sisa adegan sesudah ledakan

export function makeClashPose(host, world) {
  const self = base(host, world, { code: 'Clash' }, 9), tmp = pose(); let stance = PUSH;
  self.start = () => {}; self.stiff = 2.6;
  self.enterClash = kind => { stance = kind === 'beam' ? PUSH : SWING; self.phase = 'on'; self.t = 0; self.busy = self.fresh = true; self.air = host.mode === 'fly'; };
  self.leaveClash = () => { if (self.phase === 'on') self.finish(); };
  self.pose = (want, dt, time) => {
    const out = self.drive(want, [[0.18, stance], [9, stance]], dt, self.air); if (!out) return;
    tmp.set(out); tmp[C.hy] += 0.5 * Math.sin(time * 43); tmp[C.sp] += 0.025 * Math.sin(time * 37); // gemetar menahan dorongan
    blend(want, want, tmp, self.enter); self.stiff = 2.6;
  };
  self.update = dt => { self.frameOf(); if (self.phase === 'on') self.t = Math.min(8.9, self.t + dt); };
  return self;
}

// ---- sinar: tabung bergelombang, inti putih, coretan tenaga melesat ke titik temu ----
const STREAM_V = `uniform float time, len, thin; varying vec3 o, n, v; varying float s;
  void main(){ s = position.z; float a = atan(position.y, position.x), r = mix(thin, 1., smoothstep(0., 1., s)) * (1. + .09 * sin(s * len * 1.5 - time * 36. + a * 2.) + .06 * sin(a * 5. + time * 23. + s * len * 2.6));
    vec3 q = vec3(position.xy * r, s); o = q; vec4 m = modelViewMatrix * vec4(q, 1.); n = normalize(normalMatrix * vec3(position.xy, 0.)); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`;
const STREAM_F = outer => `uniform float time, k, len; uniform vec3 tint; varying vec3 o, n, v; varying float s; ${NOISE} ${FACE}
  void main(){ float f = face(n, v), a = atan(o.y, o.x), w = n2(vec2(a * 2.5, s * len * .16 - time * 9.)) * .6 + n2(vec2(a * 6., s * len * .4 - time * 17.)) * .4;
    ${outer ? 'gl_FragColor = vec4(tint * pow(f, 1.8) * (.12 + .75 * w * w) * k, 1.);' : 'gl_FragColor = vec4(mix(tint * (.55 + .7 * w), vec3(1.3), smoothstep(.72, 1.15, f * (.75 + .5 * w))), smoothstep(0., .3, f) * k);'} }`;
// ---- bola titik temu: dua warna berpusar berebut, inti putih panas ----
const CLASH_F = `uniform float time, k; uniform vec3 ta, tb, axis; varying vec3 o, n, v; ${NOISE} ${FACE}
  void main(){ float f = face(n, v), c = skin(o, 2.6, time * 1.1), d = skin(o, 7., -time * 1.9), side = smoothstep(-.22, .22, dot(o, axis) + (c - .5) * 1.1);
    vec3 t = mix(ta, tb, side); vec3 col = mix(t * (.35 + .5 * c), vec3(1.35), smoothstep(.95, 1.35, f + (c - .5) * .8)) + (t + .12) * pow(1. - abs(d * 2. - 1.), 9.) * .9;
    gl_FragColor = vec4(col, smoothstep(0., .16, f + (d - .5) * .2) * k); }`;

// world: skillWorld dari index.html (layar, suara, guncangan, debu, tanah)
export function makeClashScene(world) {
  const { scene, camera, dust, weapons } = world, v = () => new THREE.Vector3(), quad = new THREE.PlaneGeometry(2, 2), sphere = new THREE.SphereGeometry(1, 64, 44);
  const tube = new THREE.CylinderGeometry(1, 1, 1, 36, 40, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const side = () => ({
    core: put(scene, tube, STREAM_V, STREAM_F(false), { tint: tint(), len: { value: 1 }, thin: { value: 1 } }, { order: 3, side: THREE.FrontSide }), sheath: put(scene, tube, STREAM_V, STREAM_F(true), { tint: tint(), len: { value: 1 }, thin: { value: 1 } }, { order: 2, add: true, side: THREE.FrontSide }),
    head: put(scene, sphere, BALL, CORE, { tint: tint(), own: { value: 1 }, fade: { value: -1 } }, { order: 4, side: THREE.FrontSide }), blade: put(scene, quad, FLAT, RING, { tint: tint() }, { order: 5, add: true }),
    muzzle: put(scene, quad, FLAT, AURA, { tint: tint() }, { order: 4, add: true }), sparks: makeParticles({ max: 1600, color: 0xffffff, drag: 0.9, fire: true, gravity: -6 }), arcs: makeBoltMesh(scene, [3, 5, 9]), at: v(), dir: v(), color: new THREE.Color()
  });
  const mine = side(), foe = side(), sides = [mine, foe]; for (const s of sides) scene.add(s.sparks.mesh);
  const orb = put(scene, sphere, BALL, CLASH_F, { ta: tint(), tb: tint(), axis: { value: v() } }, { order: 6, side: THREE.FrontSide }), halo = put(scene, quad, FLAT, AURA, { tint: tint([0.55, 0.65, 1.1]) }, { order: 5, add: true }), forks = makeBoltMesh(scene, [6, 7, 10]);
  const waves = Array.from({ length: 5 }, () => put(scene, quad, FLAT, RING, { tint: tint([1, 1.1, 1.3]) }, { order: 7, add: true })), boom = put(scene, sphere, BALL, CORE, { tint: tint(), own: { value: 1 }, fade: { value: -1 } }, { order: 8, side: THREE.FrontSide });
  const STONES = 44, stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.95, flatShading: true }), STONES); stones.frustumCulled = false; stones.visible = false; scene.add(stones);
  const seeds = Array.from({ length: STONES }, () => ({ a: Math.random() * 6.28, d: rnd(1, 2.1), s: rnd(0.015, 0.09), v: rnd(0.25, 0.7), p: Math.random() }));
  const mid = v(), axis = v(), perp = v(), eye = v(), look = v(), P = v(), V = v(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = v();
  const self = { on: false, result: null, room: 0 }; // room: jarak kedua petarung supaya bola muat di antaranya
  let t = 0, endAt = 0, k = 0, R = 1, gap = 1, hit = false, hum = [], hits = [], arcDue = 0, waveDue = 0, waveNext = 0, pulse = 0, onHit = null, tall = 2;
  const flat = m => m.quaternion.copy(camera.quaternion), audio = () => world.audio(), shown = [orb, halo, forks, boom, stones, ...waves, ...sides.flatMap(s => [s.core, s.sheath, s.head, s.blade, s.muzzle, s.arcs])];
  const paint = (s, c) => { s.kind = c.kind; s.color.setRGB(...c.color); for (const m of [s.core, s.sheath, s.head, s.blade, s.muzzle]) m.material.uniforms.tint.value.copy(s.color); s.sparks.mesh.material.uniforms.color.value.copy(s.color); s.arcs.material.color.copy(s.color).multiplyScalar(5); };

  self.start = (a, b) => { // a, b: jurus pemain ini dan lawannya (CLASHES di pvp.js)
    paint(mine, a); const near = Math.hypot(...a.color.map((x, i) => x - b.color[i])) < 0.75; paint(foe, near ? { ...b, color: [0.75, 0.22, 1.35] } : b); // warnanya mirip: sisi lawan dibuat ungu supaya jelas siapa mendorong siapa
    orb.material.uniforms.ta.value.copy(mine.color); orb.material.uniforms.tb.value.copy(foe.color);
    Object.assign(self, { on: true, result: null, room: 0 }); t = k = pulse = 0; hit = false; for (const w of waves) w.age = 9;
    world.flash(0.3); world.shake(12); const s = audio(); hits = [];
    for (const [name, o] of [['nuclear', { volume: 1.8, rate: 1.1, wet: 0.5 }], ['kiBurst', { volume: 1.3 }], ['bassDrop', { volume: 2.4, wet: 0.3 }]]) hits.push(s?.play(name, o));
    hum = [s?.hold('clash', { volume: 1.1, fade: 0.5 })];
  };
  self.press = () => { pulse = 1; world.shake(1.4); }; // tiap tekanan Spasi terasa: sinar menebal, bola berdenyut
  self.finish = (result, hurt) => { if (self.result) return; self.result = result; endAt = t; onHit = hurt; for (const h of hits) h?.stop(1); /* sisa benturan awal mengecil: ledakan akhir dapat ruang penuh */ audio()?.play('kiBurst', { volume: 1.2, rate: 1.2 }); audio()?.whoosh(2.4); }; // hurt(): dipanggil sekali tepat saat jurus pemenang sampai
  self.stop = () => {
    if (!self.on) return; self.on = false; for (const m of shown) m.visible = false; for (const h of [...hum, ...hits]) h?.stop(0.8); hum = []; hits = [];
    for (const s of sides) s.sparks.update(1e9); Object.assign(world.screen, { chroma: 0, vignette: 0, lines: 0, dim: 0 }); world.screen.wave.w = 0;
  };

  const drawSide = (s, target, power, time) => { // satu sisi: sinar, bola yang mendorong, piringan, atau petir, dari tangan ke titik temu
    s.dir.copy(target).sub(s.at); const len = Math.max(0.1, s.dir.length()); s.dir.divideScalar(len);
    const wide = s.kind === 'beam' ? R * 0.42 : s.kind === 'bolt' ? R * 0.1 : R * 0.16, r = wide * power * (1 + 0.06 * Math.sin(time * 53)), thin = Math.min(1, 0.22 * s.h / wide), at = s.kind === 'beam' ? 1 : 0.8;
    for (const [m, w, a] of [[s.core, r, at], [s.sheath, r * 2.3, 0.9]]) if (m.show(s.at, 1, time, a * Math.min(1, power))) { m.scale.set(w, w, len); m.quaternion.setFromUnitVectors(P.set(0, 0, 1), s.dir); m.material.uniforms.len.value = Math.min(60, len / Math.max(w, 0.1)); m.material.uniforms.thin.value = thin; } // selebar badan di tangan, melebar sampai bola
    if (s.muzzle.show(P.copy(s.at).addScaledVector(s.dir, 0.2 * s.h), s.h * (0.8 + 0.25 * Math.sin(time * 47)) * power, time, 0.8)) flat(s.muzzle);
    const push = s.kind === 'ball' || s.kind === 'disc', size = R * (s.kind === 'ball' ? 0.45 : 0.28) * power;
    P.copy(target).addScaledVector(s.dir, -R * 0.9); s.head.visible = s.blade.visible = false;
    if (push) s.head.show(P, size, time * 1.6, 0.95);
    if (s.kind === 'disc') { s.blade.show(P, R * 0.95 * power * (1 + 0.05 * Math.sin(time * 61)), time * 9, 1.1); s.blade.quaternion.setFromUnitVectors(V.set(0, 0, 1), s.dir); s.blade.rotateZ(time * 21); s.blade.rotateX(0.5); }
  };
  const drawArcs = time => {
    for (const s of sides) { // petir merambat di sepanjang sinar; jurus Thor seluruhnya petir
      const out = [], n = s.kind === 'bolt' ? 7 : 2, w = Math.min(R * 0.07, s.h * 0.16) * (s.kind === 'bolt' ? 1 : 0.35);
      for (let i = 0; i < n; i++) ribbon(jagged(s.at.clone(), mid.clone(), Math.min(gap * 0.09, R * 1.4) * (i ? 1 : 0.4), 5), w * (i ? 1 : 2), camera, out);
      s.arcs.set(out);
    }
    const out = [];
    for (let i = 0; i < 9; i++) { V.randomDirection(); V.y = Math.abs(V.y) * (i % 3 ? 1 : -1); const from = mid.clone().addScaledVector(V, R * 0.8), to = mid.clone().addScaledVector(V, R * rnd(1.3, 2.4)); to.y = Math.max(to.y, world.solid(to.x, to.z)); ribbon(jagged(from, to, R * 0.7, 4), R * rnd(0.005, 0.018), camera, out); }
    forks.set(out); void time;
  };

  // a, b: { at: titik tangan, h: tinggi } pemain ini dan lawan · strength: -1..1 dari makeClash. Mengembalikan true saat seluruh adegan selesai
  self.update = (dt, time, a, b, strength) => {
    if (!self.on) return false; t += dt; pulse *= Math.exp(-7 * dt);
    mine.at.copy(a.at); mine.h = a.h; foe.at.copy(b.at); foe.h = b.h; tall = (a.h + b.h) / 2;
    axis.copy(foe.at).sub(mine.at); gap = Math.max(1, axis.length()); axis.divideScalar(gap); perp.crossVectors(axis, UP).normalize(); if (perp.lengthSq() < 0.5) perp.set(1, 0, 0);
    const won = self.result === 'win', lost = self.result === 'lose', over = self.result ? t - endAt : 0, sweep = self.result ? smoothstep(over, 0, SWEEP) : 0;
    k += (strength - k) * (1 - Math.exp(-9 * dt)); const at = lerp(0.5 + Math.max(0.1, 0.5 - 1.05 * R / gap) * k, won ? 1 : lost ? 0 : 0.5, sweep), birth = smoothstep(t, 0, 0.25), heat = clamp(t / 6, 0, 1);
    mid.copy(mine.at).addScaledVector(axis, gap * at).addScaledVector(perp, 0.04 * R * Math.sin(time * 29)); mid.y += 0.05 * R * Math.sin(time * 41); mid.y = Math.max(mid.y, world.solid(mid.x, mid.z) + 0.45 * R); // setengah terbenam: kubah raksasa
    const full = 10 * (0.6 * tall + 1.5) * (1 + 0.25 * heat); self.room = 3 * full; // sepuluh kali ukuran semula; petarung terdorong mundur sejauh room
    R = Math.min(full, 0.36 * gap) * (1 + 0.05 * pulse + 0.02 * Math.sin(time * 33)) * lerp(0.3, 1, birth);
    if (self.result && over >= SWEEP && !hit) { hit = true; blast(time); onHit?.(); }
    const gone = hit ? smoothstep(over, SWEEP, SWEEP + 0.5) : 0, fade = 1 - gone;

    drawSide(mine, mid, (lost ? 1 - sweep : 1 + 0.5 * sweep * +won + 0.35 * pulse) * birth * fade, time); drawSide(foe, mid, (won ? 1 - sweep : 1 + 0.5 * sweep * +lost) * birth * fade, time);
    orb.show(mid, R * (1 - 0.6 * gone), time, fade); orb.material.uniforms.axis.value.copy(axis); if (halo.show(mid, R * 2.7 * (1 + 0.06 * Math.sin(time * 27)), time, 0.3 * fade)) flat(halo);
    if ((arcDue -= dt) <= 0) { arcDue = 0.045; if (hit) for (const m of [forks, mine.arcs, foe.arcs]) m.visible = false; else drawArcs(time); }
    if ((waveDue -= dt) <= 0 && !hit) { waveDue = 0.42 - 0.2 * heat; waves[waveNext++ % waves.length].age = 0; world.shake(2.2 + 2.5 * heat); hum[0]?.level(heat); }
    for (const w of waves) { w.age += dt; const u = w.age / 0.75; if (w.show(mid, R * (1 + 2.6 * (1 - (1 - Math.min(1, u)) ** 2)), time, 0.45 * (1 - u))) flat(w); }

    if (!hit) for (const [s, back] of [[mine, -1], [foe, 1]]) for (let i = Math.floor(dt * (260 + 300 * heat) + Math.random()); i > 0; i--) { // tenaga muncrat ke samping dan terlempar balik
      V.randomDirection().addScaledVector(axis, back * 0.7).multiplyScalar(R * rnd(1.5, 5)); s.sparks.emit(P.copy(mid).addScaledVector(V, 0.05), V, rnd(0.3, 0.9), R * rnd(0.012, 0.045), 1, -1e3);
    }
    for (const s of sides) s.sparks.update(time);
    const ground = world.solid(mid.x, mid.z), low = mid.y - ground < R * 4;
    if (low && !hit) for (let i = Math.floor(dt * 70 + Math.random()); i > 0; i--) { const q = Math.random() * 6.28, sp = R * rnd(1.2, 3); P.set(mid.x + Math.cos(q) * R, ground + 0.2, mid.z + Math.sin(q) * R); dust.emit(P, V.set(Math.cos(q) * sp, rnd(0.1, 0.6) * R, Math.sin(q) * sp), rnd(0.8, 1.8), R * rnd(0.12, 0.35), 0.35, ground); }
    stones.visible = low && fade > 0.05; if (stones.visible) { seeds.forEach((q, i) => { const u = (q.p + t * q.v) % 1, d = R * q.d, a2 = q.a + t * (0.8 + q.v); P.set(mid.x + Math.cos(a2) * d, ground + u * R * 2.4, mid.z + Math.sin(a2) * d); M.compose(P, Q.setFromEuler(E.set(t * 3 + i, t * 2, i)), S.setScalar(R * q.s * Math.sin(Math.PI * u) * fade * birth)); stones.setMatrixAt(i, M); }); stones.instanceMatrix.needsUpdate = true; }

    if (hit) { const u = over - SWEEP, big = 1.15 * R + 4 * tall; boom.show(null, big * (1 - Math.exp(-u * 6)), time * 1.3, 1); boom.material.uniforms.fade.value = lerp(-0.3, 1.25, smoothstep(u, 0.45, 1.5)); if (u > 1.6) boom.visible = false; }
    const s = world.screen; P.copy(mid).project(camera); s.center.set(clamp(P.x * 0.5 + 0.5, 0, 1), clamp(P.y * 0.5 + 0.5, 0, 1)); s.dim = 0.55 * birth * fade; s.lines = (0.35 + 0.35 * heat) * fade; s.chroma = (0.35 + 0.5 * pulse + 0.4 * heat) * fade; s.vignette = 0.45 * fade;
    if (over > SWEEP + AFTER) { self.stop(); return true; }
    return false;
  };
  const blast = () => { // jurus pemenang sampai (seri: meledak di tengah)
    const c = self.result === 'win' ? mine : self.result === 'lose' ? foe : null, spot = self.result === 'win' ? foe.at : self.result === 'lose' ? mine.at : mid;
    boom.position.copy(spot); boom.material.uniforms.tint.value.copy(c?.color ?? P.set(1, 1, 1.2)); if (!c) boom.material.uniforms.tint.value.setRGB(1, 1, 1.2);
    weapons.explode(P.copy(spot), clamp(tall * 0.8, 1, 4)); world.flash(0.4); world.shake(16); for (const h of hum) h?.stop(1.2); hum = [];
    for (const [name, o] of [['bassDrop', { volume: 2.2, rate: 0.8, wet: 0.4 }], ['nuclear', { volume: 2.2, rate: 0.85, wet: 0.5 }], ['massive', { volume: 1.6, rate: 0.6, wet: 0.6, delay: 0.12 }]]) audio()?.play(name, o);
    const y = world.solid(spot.x, spot.z); for (let i = 0; i < 90; i++) { const q = Math.random() * 6.28, sp = tall * rnd(5, 14); dust.emit(P.set(spot.x, y + 0.3, spot.z), V.set(Math.cos(q) * sp, rnd(0.3, 4) * tall, Math.sin(q) * sp), rnd(1.2, 2.8), tall * rnd(0.4, 1.3), 0.4, y); }
    for (const s of c ? [c] : sides) for (let i = 0; i < 260; i++) { V.randomDirection().multiplyScalar(tall * rnd(6, 26)); s.sparks.emit(P.copy(spot), V, rnd(0.5, 1.4), tall * rnd(0.03, 0.1), 1, -1e3); }
  };

  // kamera: hentakan di titik temu -> dari samping -> bahu pemain ini -> bahu lawan (berulang) -> yang kena
  self.frame = () => {
    if (!self.on) return; const fovFor = f => camera.aspect < 1 ? f + 14 : f; let fov;
    if (self.result) { const loser = self.result === 'win' ? foe : mine, way = self.result === 'win' ? -1 : 1; look.copy(self.result === 'draw' ? mid : loser.at); const d = 9 * tall + 1.7 * R; eye.copy(look).addScaledVector(perp, d * 0.8).addScaledVector(axis, way * d * 0.5).addScaledVector(UP, d * 0.22); fov = fovFor(58); }
    else if (t < 0.6) { look.copy(mid); eye.copy(mid).addScaledVector(perp, R * lerp(2.6, 3.6, t / 0.6)).addScaledVector(UP, R * 0.8); fov = fovFor(lerp(46, 62, smoothstep(t, 0, 0.6))); }
    else {
      const shot = Math.floor((t - 0.6) / 1.7) % 3, u = ((t - 0.6) / 1.7) % 1;
      if (shot === 0) { fov = 58; const wide = Math.tan(Math.atan(Math.tan(fov * Math.PI / 360) * camera.aspect)), d = Math.max((gap / 2 + 3 * tall) / wide, 2 * R); look.copy(mine.at).lerp(foe.at, 0.5).lerp(mid, 0.5); eye.copy(look).addScaledVector(perp, d * (1 - 0.1 * u)).addScaledVector(axis, d * 0.16 * (u - 0.5)).addScaledVector(UP, d * 0.12 + 0.3 * tall); }
      else { const s = shot === 1 ? mine : foe, w = shot === 1 ? 1 : -1; fov = fovFor(60); look.copy(mid); eye.copy(s.at).addScaledVector(axis, -w * (3.4 - 0.5 * u) * s.h).addScaledVector(perp, 1.5 * s.h).addScaledVector(UP, 0.75 * s.h); }
    }
    for (let i = 0; i <= 8; i++) { const u = i / 10; P.lerpVectors(eye, look, u); eye.y += Math.max(0, world.solid(P.x, P.z) + 0.5 * tall - P.y) / (1 - u); } // bukit pasir di antaranya: kamera dinaikkan sampai pandangannya bersih
    look.y -= self.result ? 0 : 0.16 * eye.distanceTo(look); /* bar di bawah tidak menutupi petarung */ camera.position.copy(eye); camera.lookAt(look); camera.fov = fov;
  };
  return self;
}
