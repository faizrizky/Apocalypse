// Chou Oodama Rasen Tarengan (Ctrl+1 saat Biju Mode, di tanah), mengikuti adegan Naruto menaklukkan Kurama di Shippuden:
//   Naruto melesat ke langit dengan tangan terangkat, puluhan bunshin muncul di sekelilingnya -> Rasengan di telapak mereka membengkak sampai bergerombol memenuhi langit
//   -> Naruto meneriakkan nama jurusnya, semuanya dijatuhkan beruntun ke sasaran -> kubah-kubah biru meletup, lalu menyatu jadi satu ledakan
// Tahan tombol: bola makin besar dan makin banyak, sampai 1000%.
import * as THREE from 'three';
import { pose, blend } from './rig.js';
import { common, put, tint, fillOf, percent, standOff, stirSand, SWING, NOISE, FACE, FLAT, BALL, CORE, AURA, TARE } from './bijuudama.js';
import { bakeClones, HANG, WIND } from './chou.js';

const rnd = THREE.MathUtils.randFloat, { smoothstep, lerp, clamp } = THREE.MathUtils, UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), STAND = pose();
const N = 40, FEW = 22, BURSTS = 9; // bola: 22 biasa, 40 saat 1000%
// Rasengan bergerombol: digambar sekaligus; kulit biru pucat, serat berputar, inti putih, tepi menyala
const SKIN_V = 'attribute float seed; varying float s; varying vec3 o, n, v; void main(){ s = seed; o = position; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
const SKIN = `uniform float time, k; varying float s; varying vec3 o, n, v; ${NOISE} ${FACE}
  float band(vec3 q, float a, float w){ float c = cos(a), d = sin(a); q.xy = mat2(c, -d, d, c) * q.xy; float u = atan(q.z, q.x) / 6.2831853 * 3. + q.y * 5. + w; return pow(1. - abs(fract(u + n2(q.xy * 3. + s) * .9) * 2. - 1.), 7.); }
  void main(){ float f = face(n, v), t = time * 2.2 + s * 9., b = band(o, s * 3., t) + band(o.yzx, 1. + s, -t * 1.3) * .8 + band(o.zxy, 2.1, t * .9) * .6;
    vec3 c = mix(vec3(.16, .42, .95), vec3(.6, .84, 1.08), f) + vec3(.55, .75, .9) * b * .55 + vec3(.9, .98, 1.) * pow(f, 7.) * .5 + vec3(.35, .65, 1.1) * pow(1. - f, 3.);
    gl_FragColor = vec4(c, smoothstep(0., .1, f) * (.88 + .12 * f) * k); }`;
const HALO_V = 'varying vec2 p; void main(){ p = uv * 2. - 1.; vec4 m = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); float r = length(vec3(instanceMatrix[0])); m.xy += position.xy * r; gl_Position = projectionMatrix * m; }';
const HALO = 'uniform float k; varying vec2 p; void main(){ float r = length(p); if (r > 1.) discard; gl_FragColor = vec4(vec3(.14, .4, 1.) * exp(-max(0., r - .5) * 6.) * smoothstep(1., .6, r) * .42 * k, 1.); }';

export function makeTarengan(host, world, stage) {
  const T = { leap: 0.3, form: 0.95, full: 3.1, wind: 5.35, go: 5.8, done: 2.2 }, { scene, camera, heightAt, dust } = world, self = common(host, world, stage, 'Digit1', T, { hue: TARE }), { h, target } = self;
  const v = () => new THREE.Vector3(), P = v(), V = v(), C = v(), S = v(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), TURN = new THREE.Quaternion(), sphere = new THREE.SphereGeometry(1, 36, 24);
  const many = (geo, vert, frag, add, order) => { const m = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, k: { value: 1 } }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: !add, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }), N); m.visible = false; m.frustumCulled = false; m.layers.set(1); m.renderOrder = order; scene.add(m); return m; };
  sphere.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N }, () => Math.random()), 1));
  const skins = many(sphere, SKIN_V, SKIN, false, 3), halos = many(new THREE.PlaneGeometry(2, 2), HALO_V, HALO, true, 2), clones = bakeClones(stage, scene, HANG, N);
  const bursts = Array.from({ length: BURSTS }, () => Object.assign(put(scene, new THREE.SphereGeometry(1, 40, 28), BALL, CORE, { tint: tint([0.12, 0.4, 1.2]), own: { value: 1 }, fade: { value: -1 } }, { order: 2, side: THREE.FrontSide }), { age: 9, size: 1 })), glow = put(scene, new THREE.PlaneGeometry(2, 2), FLAT, AURA, { tint: tint([0.2, 0.5, 1.2]) }, { order: 0, add: true });
  // susunan gerombol: bola 0 di telapak Naruto, sisanya memenuhi kubah di belakang dan atasnya (spiral emas, sedikit acak)
  const balls = Array.from({ length: N }, (_, i) => { const u = i / N, a = i * 2.39996, r = Math.sqrt(u); return { i, x: Math.cos(a) * r * 11.5 + rnd(-0.6, 0.6), y: 4.6 + (1 - r) * 5 + Math.sin(a) * r * 4.4 + rnd(-0.5, 0.5), z: -1.5 - (1 - r) * 3.5 + rnd(-2, 1), size: rnd(1.15, 1.85), late: 0.05 + 0.9 * u + rnd(0, 0.15), order: i, at: v(), from: v(), to: v(), dir: v(), hit: false }; });
  const gap = 0.05, flight = 0.72; let count = FEW, next = 0, last = 0, high = 0;
  const hideAll = () => { for (const m of [skins, halos, glow, ...bursts, ...clones]) m.visible = false; };
  self.stopped = () => { hideAll(); self.hum(null); self.rise = 0; host.flare.color = undefined; };
  self.start = () => { if (!self.begin()) return; self.endBlast(); self.charge = 0; self.aim(12 * h); for (const b of balls) b.hit = false; for (const b of bursts) b.age = 9; self.shadow = 60; self.sound('segel', { volume: 1.6, offset: 0.38 }); self.sound('kagebunshin', { volume: 1, delay: 0.1 }); };
  self.hud = () => `CHOU OODAMA RASEN TARENGAN · ${self.t < T.wind ? (self.held && self.t >= T.full ? `mengisi terus ${percent(self.charge)}% · lepas: jatuhkan` : 'puluhan Rasengan membengkak di langit · tahan: terus mengisi') : self.t < last ? 'RASENGAN BERUNTUN!' : 'KEHANCURAN!'}`;
  self.pose = (want, dt) => {
    const t = self.t, air = self.phase === 'on' && high > 0.6 * h, out = self.drive(want, [[0.35, HANG], [T.wind, HANG], [T.go - 0.1, WIND], [T.go + 0.07, SWING], [T.go + 0.9, SWING], [T.go + 1.5, HANG], [T.go + T.done, STAND]], dt, air); if (!out) return;
    self.stiff = self.phase === 'on' && Math.abs(t - T.go) < 0.4 ? 3.4 : 1.6; blend(want, want, out, self.enter);
  };
  self.update = (dt, time) => {
    self.frameOf(); self.updateBlast(dt, time); if (self.phase !== 'on') return;
    const passed = self.tick(dt), t = self.t, { F, L } = self, u = fillOf(self.charge), a = world.audio(); if (t < T.go) { self.face(dt); count = Math.round(lerp(FEW, N, u)); last = T.go + (count - 1) * gap + flight; }
    // melesat ke langit, melayang, turun perlahan sesudah melempar
    high = h * 6.5 * smoothstep(t, T.leap, T.leap + 1) * (1 - smoothstep(t, last + 0.1, last + 1.3)); self.rise = high + (high > h ? 0.12 * h * Math.sin(time * 1.7) : 0);
    if (passed(T.leap)) { self.whoosh(2); world.shake(2.5); self.puff(30, 10); } if (passed(T.form)) { self.hum('tarengan'); self.sound('rasengan', { volume: 1.4, length: 2 }); for (let i = 0; i < 5; i++) self.sound('asap', { volume: 0.9, rate: rnd(0.85, 1.2), delay: i * 0.12 }); }
    if (passed(T.full + 0.12)) self.sound('tarengan', { volume: 1.5 });
    if (passed(T.go)) { const R = 9 * h * self.power(); standOff(target, host, R * 1.35, world); self.block(self.palm); self.hum(null); self.whoosh(2.4); self.sound('rasenganMinato', { volume: 2, offset: 2.4 }); host.kick({ hz: 30, sp: 4 }); world.shake(6); for (const b of balls) { const q = Math.random() * 6.28, d = Math.sqrt(b.i / count) * R * 0.85; b.from.copy(b.at); b.to.set(target.x + Math.cos(q) * d, 0, target.z + Math.sin(q) * d); b.to.y = Math.max(target.y, world.solid(b.to.x, b.to.z)); } }
    let live = 0; C.copy(self.palm);
    for (const b of balls) {
      const born = b.i < count ? smoothstep(t, T.form + b.late, T.form + b.late + 1) : 0, go = T.go + b.order * gap, w = clamp((t - go) / flight, 0, 1), r = h * b.size * (b.i ? 1 : 1.35) * born * (0.55 + 0.45 * smoothstep(t, T.form, T.full)) * (1 + 0.75 * u) * (1 + 0.03 * Math.sin(time * 21 + b.i));
      const spread = 1 + 0.55 * u; P.copy(C); if (b.i) P.addScaledVector(L, b.x * h * 0.8 * spread).addScaledVector(F, b.z * h * spread).addScaledVector(UP, b.y * h * 0.85 * spread + 0.12 * h * Math.sin(time * 1.3 + b.i)); else P.addScaledVector(UP, r + 0.1 * h);
      if (t < go) { b.at.copy(P); b.dir.copy(F); } else { S.copy(b.at); const e = w * (0.35 + 0.65 * w); b.at.lerpVectors(b.from, b.to, e); b.dir.copy(b.to).sub(b.from).normalize(); }
      const shown = born > 0.01 && w < 1; S.setScalar(shown ? r : 0); skins.setMatrixAt(b.i, M.compose(b.at, Q.identity(), S)); halos.setMatrixAt(b.i, M.compose(b.at, Q, S.multiplyScalar(1.9)));
      // bunshin di bawah bolanya, ikut mendorong ke depan lalu lenyap
      const lunge = smoothstep(t, go - 0.05, go + 0.25), on = b.i ? smoothstep(t, T.form + b.late - 0.15, T.form + b.late) * (b.i < count ? 1 : 0) * (1 - smoothstep(t, go + 0.3, go + 0.45)) : 0; P.addScaledVector(UP, -r - 1.25 * h).addScaledVector(F, lunge * 2 * h); Q.setFromAxisAngle(UP, host.heading).multiply(TURN.setFromAxisAngle(X, 0.8 * lunge)); for (const m of clones) m.setMatrixAt(b.i, M.compose(P, Q, S.setScalar(on)));
      if (shown) live++;
      if (w >= 1 && !b.hit && b.i < count) { // satu bola jatuh: kubah kecil, tanah terhempas
        b.hit = true; const c = bursts[next++ % BURSTS]; c.age = 0; c.size = h * 5.5 * b.size * (1 + 0.8 * u); c.position.copy(b.to); world.shake(4 + 3 * u); if (b.i % 3 === 0) { a?.play('blast', { volume: 1.1, rate: rnd(0.6, 1.05), wet: 0.4 }); world.blast?.(b.to.x, b.to.z, c.size, 0.9); }
        for (let i = 0; i < 5; i++) { const g = Math.random() * 6.28; stage.dust.emit(P.copy(b.to), V.set(Math.cos(g) * h * 5, rnd(1, 4) * h, Math.sin(g) * h * 5), rnd(0.9, 1.7), h * rnd(0.5, 1.3)); }
      }
    }
    for (const m of [skins, halos]) { m.visible = live > 0; m.instanceMatrix.needsUpdate = true; m.material.uniforms.time.value = time; } for (const m of clones) { m.visible = t > T.form - 0.2 && t < last; if (m.visible) m.instanceMatrix.needsUpdate = true; }
    for (const b of bursts) { b.age += dt; if (b.age < 1.3) { b.show(null, b.size * (1 - Math.exp(-b.age * 8)), time, 1); b.material.uniforms.fade.value = lerp(-0.3, 1.25, smoothstep(b.age, 0.35, 1.25)); } else b.visible = false; }
    const formed = smoothstep(t, T.form, T.full), over = smoothstep(t, T.go, T.go + 0.8); if (glow.show(P.copy(C).addScaledVector(UP, 6 * h).addScaledVector(F, -3 * h), h * 17 * (1 + 0.4 * u), time, 0.35 * formed * (1 - over))) glow.quaternion.copy(camera.quaternion);
    if (passed(last)) self.explode(13 * h * Math.sqrt(world.reach()) * self.power());
    if (t > T.form && t < T.go) stirSand(self, world, h, dt, 0.4 + 0.6 * formed); world.shake((0.7 * formed + 1.6 * u) * (1 - over)); host.flare.color = 0x7fc0ff; host.flare.k = h * 7 * formed * (1 - over); host.flare.at.copy(C).addScaledVector(UP, 2 * h);
    const s = world.screen, dusk = smoothstep(t, 0.2, T.form + 0.6) * (1 - smoothstep(t, last, last + 0.4)); s.center.set(0.5, 0.5); s.dim = Math.max(t > last ? s.dim : 0, 0.45 * dusk); if (t < last) { s.vignette = 0.45 * dusk; s.chroma = 0; } s.lines = 0.6 * smoothstep(t, T.go, T.go + 0.1) * (1 - smoothstep(t, last, last + 0.3));
    if (t >= last + 1.5) { hideAll(); self.rise = 0; host.flare.color = undefined; self.finish(); }
  };
  self.frame = () => { // seperti di anime: Naruto di depan gerombolan bola, lalu dari bawah
    const t = self.t; if (self.phase !== 'on' || t < 0.08) return; const w = stage.wide();
    if (t < T.leap + 0.15) self.shotFront(2.4, 0.3, 0.8, 0.8, 48, 'raise');
    else if (t < T.form + 0.9) { const k = smoothstep(t, T.leap, T.form + 0.9); self.shotFront(lerp(3, 9, k) * w, lerp(0.35, 0.1, k), lerp(0.3, -1, k), lerp(1, 2.5, k), 58, 'sky'); }
    else if (t < T.full + 0.12) return; // mengisi dan membidik: kamera permainan di belakang Naruto, sampai tombol dilepas
    else if (t < T.go - 0.03) { const u = fillOf(self.charge); self.shotFront(21 * w * (1 + 0.5 * u), 0, -2.5, 5 * (1 + 0.4 * u), 60, 'sky'); } // baru sesudah dilepas: dari depan, gerombolannya ada di belakang Naruto
    else if (t < last + 0.7) { const u = fillOf(self.charge); self.shotAt(self.feet, (17 + 9 * u) * w, 2.8, 6 + 4 * u, 1, 66, 'rain', 13); } // dari belakang atas: bola-bola menghujani sasaran
  };
  return self;
}
