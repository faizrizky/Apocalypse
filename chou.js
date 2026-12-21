// Senpou: Chou Biju Rasenshuriken (Ctrl+2 saat menunggangi Kurama Biju), mengikuti video gim Ultimate Ninja Storm detik 5–14:
//   Naruto melayang di antara telinga Kurama Biju dengan tangan kanan terangkat, delapan bunshin mengelilinginya; masing-masing memikul Rasenshuriken satu biju
//   -> busur sembilan planet bercincin di depan Kurama, pita angin putih berputar -> Naruto mengayun, semuanya melesat beruntun dengan ekor cahaya
//   -> berkumpul di sasaran -> mulut Kurama menembakkan Bijuudama merah, sinar magenta menembusnya -> satu ledakan raksasa
// Tahan tombol: terus mengisi; dilepas: Naruto meneriakkan nama jurusnya, lalu melempar.
import * as THREE from 'three';
import { pose, blend, ANKLE } from './rig.js';
import { fillOf, percent, common, put, makeDama, makeFeed, tint, SWING, NOISE, FLAT, BALL, FACE, AURA, BEAM, RING, CORE, WIDE } from './bijuudama.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0), FORE = new THREE.Vector3(0, 0, 1), STAND = pose();

// ---- bilah angin Rasenshuriken: tiga piringan pekat bersilang ditambah lensa angin supaya tetap tebal dilihat dari samping (video: cincin Saturnus putih kebiruan yang padat) ----
const BLADES = `uniform float time, k; uniform vec3 tint; varying vec2 p; ${NOISE}
  void main(){ float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard;
    float sw = a + 2.2 * pow(r, .75) - time * 15., sec = sw / 6.2831853 * 4., u = fract(sec), id = mod(floor(sec), 4.), wisp = fbm(vec2(u * 3. + id * 7., r * 6. - time * 4.)), grain = n2(vec2(sw * 5., r * 26. - time * 6.));
    float width = .96 * pow(1. - smoothstep(.34, 1., r), .55) + .02, lead = 1. - smoothstep(width - .035, width + .012, u), blade = lead * smoothstep(0., .22 * width + .02, u + (wisp - .5) * .12) * smoothstep(1., .94, r), edge = lead * smoothstep(width - .16, width - .015, u) * smoothstep(1., .9, r), hub = smoothstep(.62, .3, r + (wisp - .5) * .2);
    float body = max(blade, hub * .85); vec3 deep = mix(vec3(.12, .42, .95), tint, .45), c = mix(deep, vec3(1.02, 1.05, 1.1), clamp(.32 + .5 * wisp + .35 * grain + .55 * edge - .25 * hub, 0., 1.)); // badan putih pekat, alur biru di sela-selanya
    c = mix(c, deep * .75, smoothstep(.05, .0, abs(u - width)) * .6 * (1. - hub)); gl_FragColor = vec4(c, clamp(body * (.86 + .2 * wisp) + edge * .5, 0., .97) * k); }`;
const LENS = `uniform float time, k; uniform vec3 tint; varying vec3 o, n, v; ${NOISE}
  void main(){ float r = length(o.xy), a = atan(o.y, o.x), w = fbm(vec2(a * 3. + r * 6. - time * 9., r * 5.)); gl_FragColor = vec4(mix(mix(vec3(.2, .55, 1.), tint, .4), vec3(1.05), smoothstep(.35, .7, w)), smoothstep(.36, .62, w + .25 * (1. - r)) * smoothstep(1., .82, r) * k * .8); }`;
const TILT = new THREE.Quaternion(), Q = new THREE.Quaternion(), SIDE = new THREE.Vector3(1, 0, 0), SPIN = new THREE.Quaternion();
export function makeBlades(scene, color, order = 2) {
  const disc = new THREE.PlaneGeometry(2, 2), layers = [0, 1, 2].map(j => put(scene, disc, FLAT, BLADES, { tint: tint(color) }, { order: order + (j ? 1 : 0) })), lens = put(scene, new THREE.SphereGeometry(1, 40, 14), BALL, LENS, { tint: tint(color) }, { order });
  return {
    show(at, r, time, k, normal) {
      Q.setFromUnitVectors(FORE, normal); layers.forEach((m, j) => { if (m.show(at, r * [1, 0.9, 0.78][j], time + j * 0.11, k * [1, 0.8, 0.8][j])) m.quaternion.copy(Q).multiply(SPIN.setFromAxisAngle(FORE, j * 2.1 + time)).multiply(TILT.setFromAxisAngle(SIDE, [0, 0.11, -0.13][j])); });
      if (lens.show(at, r * 0.86, time, k)) { lens.quaternion.copy(Q); lens.scale.z = r * 0.085; }
    },
    hide() { for (const m of [...layers, lens]) m.visible = false; }
  };
}

// ---- sembilan inti, tiap biju punya permukaan sendiri. Urut dari kiri bawah ke kanan bawah dilihat dari depan, seperti di video ----
//                    warna cincin/ekor, jenis permukaan
const BEASTS = [
  { c: [1.1, 0.7, 0.08], kind: 0 }, // Chomei: serbuk sisik, garis emas dan hitam
  { c: [0.35, 0.12, 0.7], kind: 1 }, // Gyuki: tinta
  { c: [0.08, 0.55, 1.2], kind: 2 }, // Isobu: air
  { c: [1, 0.85, 0.5], kind: 3 }, // Kokuo: uap
  { c: [0.75, 0.9, 1.15], kind: 4 }, // Kurama: Rasenshuriken biasa, dipegang Naruto sendiri
  { c: [0.2, 0.55, 1.1], kind: 5 }, // Saiken: gelembung
  { c: [0.04, 0.25, 1.3], kind: 6 }, // Matatabi: api biru
  { c: [0.95, 0.75, 0.42], kind: 7 }, // Shukaku: pasir
  { c: [1.4, 0.3, 0.02], kind: 8 }]; // Son Goku: lava
const NARUTO = 4;
const PLANET = `uniform float time, k, kind; uniform vec3 tint; varying vec3 o, n, v; ${NOISE} ${FACE}
  void main(){ float f = face(n, v), rim = 1. - f, c = skin(o, 3.4, time * .5), d = skin(o, 8., -time * .8), y = o.y + (c - .5) * .35, vein = pow(1. - abs(skin(o, 4.4, time * .3) * 2. - 1.), 9.); vec3 col;
    if (kind < .5) { float s = smoothstep(.35, .6, fract(y * 5.5 + d * .5)); col = mix(vec3(.09, .05, .0), vec3(1.25, .82, .1), s) + vec3(.5, .35, .02) * pow(f, 6.); }
    else if (kind < 1.5) col = mix(vec3(.012, .004, .03), vec3(.12, .05, .2), smoothstep(.45, .75, c)) + vec3(.45, .22, .85) * pow(rim, 3.);
    else if (kind < 2.5) { float s = smoothstep(.62, .75, fract(y * 3. + d * .8 - time * .7)); col = mix(vec3(.02, .3, .75), vec3(.1, .65, 1.05), c) + vec3(.8, .95, 1.) * (s * .7 + pow(f, 18.)); }
    else if (kind < 3.5) col = mix(vec3(.75, .6, .35), vec3(1.1, 1., .75), smoothstep(.3, .7, d)) + .25 * pow(f, 8.);
    else if (kind < 4.5) { float a = atan(o.z, o.x), s = pow(1. - abs(fract(a * .8 + o.y * 2.4 + c * 1.4 - time * 2.6) * 2. - 1.), 4.); col = mix(vec3(.3, .5, .85), vec3(.85, .95, 1.05), f) + s * .4 + pow(f, 10.) * .5; }
    else if (kind < 5.5) { vec3 w = abs(o); vec2 q = (w.x > w.y && w.x > w.z ? o.yz : w.y > w.z ? o.zx : o.xy) * 4. + time * .2, g = floor(q); float r = .2 + .25 * h2(g), e = length(fract(q) - .5) - r; col = mix(vec3(.12, .42, .85), vec3(.3, .7, 1.1), c) + vec3(.6, .85, 1.) * (1. - smoothstep(.015, .05, abs(e))) * .8 + vec3(.5, .8, 1.) * pow(rim, 3.); }
    else if (kind < 6.5) col = mix(vec3(.01, .05, .5), vec3(.05, .55, 1.3), smoothstep(.35, .7, skin(o * vec3(1., .6, 1.), 5., time * 1.6))) + vec3(.4, .8, 1.) * vein * .8;
    else if (kind < 7.5) col = mix(vec3(.42, .27, .12), vec3(1., .8, .5), smoothstep(.25, .75, d * .6 + c * .5)) * (.75 + .35 * f);
    else col = mix(vec3(.16, .015, .0), vec3(.6, .07, .0), c) + vec3(1.7, .55, .03) * vein + vec3(1.2, .4, .02) * pow(f, 7.) * .7;
    gl_FragColor = vec4(col * .78 + tint * pow(rim, 3.) * .5, smoothstep(0., .12, f) * k); }`;
// pita angin putih yang melingkari Kurama: tabung pendek terbuka, hanya sepotong busur yang tampak dan meruncing
const GUST = `uniform float time, k; varying vec2 p; ${NOISE}
  void main(){ float a = fract(p.x * .5 + .5 - time * .22), y = p.y, tail = smoothstep(0., .5, a) * smoothstep(1., .93, a), w = .2 + .8 * a, n = fbm(vec2(a * 9. - time, y * 3.));
    gl_FragColor = vec4(vec3(.95, .97, 1.08), smoothstep(w, w * .35, abs(y) + (n - .5) * .5) * tail * k * .5); }`;
export const HANG = pose({ hy: 1, bp: 0.06, sp: -0.1, sr: 0.05, np: -0.12, R: { cu: 0.6, u: [0.16, 0.98, 0.08], f: [0.04, 1, 0.03], curl: 0.1, a: [5, 7, -2], tp: 0.95, kn: 0.15 }, L: { u: [0.62, -0.72, -0.2], f: [0.45, -0.75, 0.3], curl: 0.8, a: [6, 15, 5], tp: 0.75, kn: 0.25 } }); // melayang, lengan kanan memikul bola, satu lutut ditarik
export const WIND = pose({ hy: 0, bp: -0.12, by: -0.5, sp: -0.14, sy: -0.45, ny: 0.8, np: 0.02, R: { cu: 0.45, u: [0.55, 0.6, -0.58], f: [0.2, 0.85, -0.48], curl: 0.05 }, L: { u: [0.4, -0.15, 0.9], f: [0.1, 0.05, 1], curl: 0.2 } });
const BLAST = { edge: [1.35, 0.42, 0.02], shell: [1.1, 0.12, 0.75], rays: [1.25, 0.2, 0.6], belt: [1.1, 0.5, 0.8], pillar: [1.2, 0.3, 0.55], own: 2 };

// bunshin yang jauh dari kamera: satu pose dipanggang dari bunshin sungguhan, digambar sekaligus (tidak perlu rangka sendiri-sendiri)
export function bakeClones(stage, scene, stance, count) {
  const clones = [], d = stage.doubles[0], x = new THREE.Vector3(); d.show(stance); d.form.holder.visible = true; for (let i = 0; i < 40; i++) d.step(stance, 0.03, 0, 0, 0, 0); d.form.follow(); d.root.updateMatrixWorld(true);
    for (const m of d.form.meshes) { if (!m.isSkinnedMesh) continue; m.skeleton.update(); const g = new THREE.BufferGeometry(), src = m.geometry.attributes.position, at = new Float32Array(src.count * 3); for (let i = 0; i < src.count; i++) { m.getVertexPosition(i, x).applyMatrix4(m.matrixWorld).toArray(at, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(at, 3)); if (m.geometry.attributes.uv) g.setAttribute('uv', m.geometry.attributes.uv); if (m.geometry.index) g.setIndex(m.geometry.index); if (m.geometry.attributes.color) g.setAttribute('color', m.geometry.attributes.color); g.computeVertexNormals(); const many = new THREE.InstancedMesh(g, m.material, count); many.frustumCulled = false; many.visible = false; scene.add(many); clones.push(many); }
    d.form.holder.visible = false; d.hide(); return clones;
}

export function makeChou(host, world, stage) {
  const T = { rise: 0.35, poof: 1.75, form: 2.1, full: 3.9, wind: 6.55, go: 7.2, done: 5.2 }, { scene, camera, heightAt } = world, self = common(host, world, stage, 'Digit2', T, { hue: BLAST, ready: () => host.gold && host.ride?.jog && host.ride.gold }), { h, target } = self, S = 44 * h;
  const v = () => new THREE.Vector3(), P = v(), V = v(), N = v(), up = v(), centre = v(), C = v(), W = v(), mid = v(), shot = v(), jaw = v(), way = v(), aimed = v(), seatAt = v(), M = new THREE.Matrix4(), one = new THREE.Vector3(), R3 = new THREE.Quaternion(), disc = new THREE.PlaneGeometry(2, 2), sphere = new THREE.SphereGeometry(1, 40, 28), tube = new THREE.CylinderGeometry(1, 0.35, 1, 20, 1, true);
  const flight = 1.15, gap = 0.075, met = T.go + 8 * gap + flight, load = T.go + 0.95, shoot = met + 0.55, merge = shoot + 0.6, end = merge + 2.3;
  // bola ke-i di busur: a = sudut dari puncak; urutan lepas dari tengah ke tepi
  const stars = BEASTS.map((b, i) => ({ ...b, i, a: (i - NARUTO) / 4 * 2.2, late: Math.abs(i - NARUTO) * 0.16, order: i === NARUTO ? 0 : i < NARUTO ? (NARUTO - i) * 2 - 1 : (i - NARUTO) * 2, at: v(), from: v(), bend: v(), last: v(), dir: v(),
    blades: makeBlades(scene, b.c.map(x => 0.4 * x + 0.45), 3), heart: put(scene, sphere, BALL, PLANET, { tint: tint(b.c), kind: { value: b.kind } }, { order: 5, side: THREE.FrontSide }), glow: put(scene, disc, FLAT, AURA, { tint: tint(b.c) }, { order: 2, add: true }), trail: put(scene, tube, BALL, BEAM, { tint: tint(b.c) }, { order: 2, add: true }), burst: put(scene, sphere, BALL, CORE, { tint: tint(b.c), own: { value: 1 }, fade: { value: -1 } }, { order: 2, side: THREE.FrontSide }) }));
  const rings = Array.from({ length: 12 }, () => Object.assign(put(scene, disc, FLAT, RING, { tint: tint([0.7, 0.8, 1]) }, { order: 3, add: true }), { born: -9 })), gusts = [0, 1, 2].map(i => put(scene, new THREE.CylinderGeometry(1, 1, 0.16, 72, 1, true), FLAT, GUST, {}, { order: 4 })), dama = makeDama(world, h, { fly: [1.4, 0.3, 0.03], beam: [1.35, 0.1, 0.95], ring: [1.1, 0.6, 0.35] }, 60), breath = makeFeed(world, [1, 1, 1], 1);
  const clones = bakeClones(stage, scene, HANG, 8);
  const RAD = i => h * (i === NARUTO ? 3.2 : 2.9), hideStar = s => { s.blades.hide(); s.heart.visible = s.glow.visible = s.trail.visible = false; };
  const clear = () => { for (const s of stars) { hideStar(s); s.burst.visible = false; } for (const m of [...rings, ...gusts, ...clones]) m.visible = false; dama.hide(); breath.hide(); };
  const leave = () => { if (host.ride) { host.ride.calm(); host.ride.hover = 0; } };
  self.stopped = () => { clear(); self.hum(null); host.flare.color = undefined; leave(); };
  self.start = () => { if (!self.begin()) return; self.endBlast(); self.charge = 0; self.aim(34 * h); self.sound('segel', { volume: 2.2, offset: 0.38 }); self.sound('kagebunshin', { volume: 1.1 }); self.sound('charge', { volume: 1.6, rate: 0.6, wet: 0.4 }); for (const m of rings) m.born = -9; };
  self.hud = () => `CHOU BIJU RASENSHURIKEN · ${self.t < T.wind ? (self.held && self.t >= T.full ? `mengisi terus ${percent(self.charge)}% · lepas: lempar` : 'sembilan biju meminjamkan chakranya · tahan: terus mengisi') : self.t < shoot ? 'SEMBILAN RASENSHURIKEN!' : self.t < merge ? 'BIJUUDAMA!' : 'KEHANCURAN!'}`;
  self.pose = (want, dt, time) => {
    const t = self.t, out = self.drive(want, [[0.4, HANG], [T.wind, HANG], [T.go - 0.1, WIND], [T.go + 0.07, SWING], [T.go + 1, SWING], [T.go + 1.7, HANG], [end - 0.4, HANG], [T.go + T.done, STAND]], dt, self.phase === 'on' && t > T.rise + 0.4 && t < end - 0.3); if (!out) return;
    self.stiff = self.phase === 'on' && Math.abs(t - T.go) < 0.4 ? 3.6 : 1.6; blend(want, want, out, self.enter);
  };
  const ringAt = (at, dir, size, time) => { const m = rings.reduce((a, b) => a.born < b.born ? a : b); m.born = time; m.position.copy(at); m.size = size; m.quaternion.setFromUnitVectors(FORE, dir); };
  self.update = (dt, time) => {
    self.frameOf(); self.updateBlast(dt, time); if (self.phase !== 'on') return; if (!host.ride) { self.cancel(); return; }
    const passed = self.tick(dt), t = self.t, { F, L } = self, pw = self.power(), more = fillOf(self.charge), a = world.audio();
    if (passed(T.rise)) { self.whoosh(2); host.ride.hover = 3 * h; }
    const { ride } = host; if (passed(T.full + 0.12)) self.sound('chouBijuu', { volume: 1.7 }); // "Senpou... Chou Bijuu... Rasenshuriken!"
    if (t < T.go) { const y = Math.atan2(target.x - host.x, target.z - host.z) - host.heading; host.heading += Math.atan2(Math.sin(y), Math.cos(y)) * (1 - Math.exp(-2.2 * dt)); }
    seatAt.copy(ride.seat);
    if (passed(1.35)) { a?.play('kyuubiPendek', { volume: 1.9, rate: 0.9, wet: 0.5 }); ride.yell(2.1); world.shake(6); } if (passed(T.form)) self.hum('chou');
    // Kurama duduk tegak bertumpu kedua tangan; mengaum saat muncul, lalu membuka mulut untuk Bijuudama
    const roar = smoothstep(t, 1.2, 1.4) * (1 - smoothstep(t, 2, 2.4)), maw = smoothstep(t, load - 0.2, load + 0.25) * (1 - smoothstep(t, merge + 0.5, merge + 1.1));
    Object.assign(ride.act, { fan: smoothstep(t, T.rise + 0.1, 1.3) * (1 - smoothstep(t, end - 0.7, end - 0.05)), still: smoothstep(t, T.rise + 0.1, 1.3) * (1 - smoothstep(t, end - 0.7, end - 0.05)), open: Math.max(roar, maw), raise: 0 });
    // pusat busur di depan dada; bola puncaknya tepat di atas telapak Naruto
    const top = RAD(NARUTO) * (1 + 0.6 * more) + 0.12 * h, rx = 0.42 * S, ry = 0.36 * S; if (t < T.go) centre.copy(self.palm).addScaledVector(UP, top - ry);
    if (passed(T.poof)) { for (let i = 0; i < 4; i++) self.sound('asap', { volume: 1, rate: rnd(0.85, 1.15), delay: i * 0.06 }); for (const s of stars) if (s.i !== NARUTO) for (let i = 0; i < 9; i++) { V.randomDirection(); stage.poof.emit(P.copy(centre).addScaledVector(L, Math.sin(s.a) * rx).addScaledVector(UP, Math.cos(s.a) * ry - top - h * rnd(0, 1)), V.multiplyScalar(h * rnd(1, 3)), rnd(0.5, 1), h * rnd(0.3, 0.6), rnd(0, 0.08)); } }
    if (passed(T.go)) {
      self.block(P.copy(centre).addScaledVector(UP, ry)); host.kick({ hz: 30, sp: 4 }); world.shake(7); self.hum(null); a?.play('shurikenBlast', { volume: 1.6, offset: 0.4, length: 4 });
      C.copy(target); if (C.y - heightAt(C.x, C.z) < 9 * h) C.y = heightAt(C.x, C.z) + 9 * h; way.copy(C).sub(centre).normalize(); // berkumpul melayang di atas sasaran
      for (const s of stars) { s.from.copy(s.at); s.last.copy(s.at); s.bend.copy(L).multiplyScalar(Math.sin(s.a) * 0.18 * S).addScaledVector(UP, Math.cos(s.a) * 0.12 * S); }
    }
    let k8 = 0; const cloneOn = smoothstep(t, T.poof, T.poof + 0.12) * (1 - smoothstep(t, T.go + 0.75, T.go + 0.95)); mid.set(0, 0, 0);
    for (const s of stars) {
      const born = smoothstep(t, T.form + s.late, T.form + s.late + 0.9), go = T.go + s.order * gap, u = clamp((t - go) / flight, 0, 1), rad = RAD(s.i) * (1 + 0.6 * more) * (1 + 0.02 * Math.sin(time * 27 + s.i)), swirl = time * 1.5 + s.i / 9 * 6.283;
      P.copy(centre).addScaledVector(L, Math.sin(s.a) * rx).addScaledVector(UP, Math.cos(s.a) * ry + (s.i === NARUTO ? 0 : 0.4 * h * Math.sin(time * 1.4 + s.i))).addScaledVector(F, (1 - Math.cos(s.a)) * 0.05 * S);
      if (t < go) s.at.copy(P); else { // melesat hampir sejajar, mendekat, lalu mengitari titik kumpul
        const e = u * u * (3 - 2 * u) * 0.45 + u * 0.55, q = (1 - smoothstep(t, shoot, merge)) * smoothstep(u, 0.5, 1); s.last.copy(s.at); V.copy(C).addScaledVector(L, Math.cos(swirl) * 5.5 * h * q).addScaledVector(UP, Math.sin(swirl) * 5.5 * h * q); s.at.lerpVectors(s.from, V, e).addScaledVector(s.bend, Math.sin(Math.PI * u)); }
      mid.addScaledVector(s.at, 1 / 9); V.copy(s.at).sub(s.last); if (t >= go && V.lengthSq() > 1e-6) s.dir.copy(V).normalize(); else if (t < go) s.dir.copy(F);
      if (passed(go)) { self.whoosh(1.3); ringAt(s.at, s.dir, rad * 2.4, time); } if (passed(go + 0.14) || passed(go + 0.3)) ringAt(s.at, s.dir, rad * 2, time);
      if (s.i !== NARUTO) { // bunshin di bawah bolanya; ikut mengayun ke depan saat melempar, lalu lenyap
        const j = k8++, lunge = smoothstep(t, go - 0.08, go + 0.3); W.copy(P).addScaledVector(UP, -rad - 1.28 * h).addScaledVector(F, lunge * 2.4 * h); R3.setFromAxisAngle(UP, host.heading).multiply(TILT.setFromAxisAngle(SIDE, 0.9 * lunge)); one.setScalar(cloneOn); M.compose(W, R3, one); for (const m of clones) m.setMatrixAt(j, M);
      }
      if (born > 0 && t < merge) {
        const size = rad * born * lerp(1, 0.9, u); up.copy(UP).addScaledVector(s.dir, t < go ? 0.12 : 0.9 * smoothstep(u, 0, 0.3)).addScaledVector(L, 0.18 * Math.sin(time * 1.7 + s.i * 2)).normalize(); s.blades.show(s.at, size * (2.75 + 0.3 * more), time * (1 + 0.5 * more) + s.i * 0.7, 0.95 * born, up);
        s.heart.show(s.at, size, time + s.i, born); if (s.glow.show(s.at, size * 2.4, time, 0.34 * born)) s.glow.quaternion.copy(camera.quaternion);
        if (u > 0.01) { const len = Math.min(s.from.distanceTo(s.at), 0.9 * S) * (1 - smoothstep(t, go + flight, go + flight + 0.4)); if (len > h) { P.copy(s.at).addScaledVector(s.dir, -len / 2); s.trail.show(P, 1, time, 1); s.trail.quaternion.setFromUnitVectors(UP, s.dir); s.trail.scale.set(size * 0.8, len, size * 0.8); } else s.trail.visible = false; }
      } else hideStar(s);
      // sinar menembus: tiap bola pecah berurutan dengan warnanya sendiri, sesaat sebelum semuanya ditelan ledakan
      const w = t - (merge - 0.28 + 0.045 * s.order); if (w > 0 && w < 1.5) { s.burst.show(s.at, h * 10 * (1 - Math.exp(-w * 7)), time + s.i, 1); s.burst.material.uniforms.fade.value = lerp(-0.3, 1.25, smoothstep(w, 0.35, 1.4)); if (passed(merge - 0.28 + 0.045 * s.order)) { a?.play('blast', { volume: 1.2, rate: rnd(0.6, 1), wet: 0.5 }); world.shake(6); } } else s.burst.visible = false;
    }
    for (const m of clones) { m.visible = cloneOn > 0.01; if (m.visible) m.instanceMatrix.needsUpdate = true; }
    for (const m of rings) { const q = (time - m.born) / 0.8; if (q < 1) m.show(null, m.size * (1 + 2.2 * Math.sqrt(q)), time, 0.4 * (1 - q) ** 1.5); else m.visible = false; }
    const blow = smoothstep(t, T.form - 0.3, T.form + 0.6) * (1 - smoothstep(t, T.go + 0.2, T.go + 0.9)); gusts.forEach((m, i) => { const r = S * [0.42, 0.58, 0.5][i]; if (m.show(P.copy(ride.body.group.position).addScaledVector(F, 0.25 * S).setY(seatAt.y - S * [0.05, 0.22, 0.36][i]), r, time * (1 + 0.6 * more) * [1, 0.8, 1.2][i] + i * 1.9, blow)) m.rotation.set(0.12 * (i - 1), i * 2.1, 0.1 - 0.12 * i); });
    // Bijuudama penutup
    if (t > load && t < merge) {
      const q = smoothstep(t, load, shoot - 0.3), tight = smoothstep(t, shoot - 0.3, shoot - 0.05), u = clamp((t - shoot) / (merge - shoot), 0, 1); let rad = S * lerp(0.115 * q, 0.085, tight) * self.swell();
      if (passed(load)) { self.hum('dama'); self.sound('damaIsi', { volume: 1.6 }); }
      if (t < shoot) { ride.body.muzzle(shot, jaw); shot.addScaledVector(jaw, rad * 0.95); aimed.copy(shot); /* titik tolak tembakan: selalu bola yang terakhir di mulut */ } else shot.lerpVectors(aimed, C, u * (0.6 + 0.4 * u));
      if (passed(shoot)) { aimed.copy(shot); way.copy(C).sub(shot).normalize(); dama.shoot(shot, way); self.hum(null); self.whoosh(2.4); world.shake(12); world.flash(0.2); a?.play('damaSinar', { volume: 2 }); a?.play('blast', { volume: 2.2, rate: 0.5, wet: 0.5 }); world.beam?.(shot.x, shot.z, C.x, C.z, 16, 1); }
      dama.show(dt, time, shot, Math.max(0.01, rad), { hot: Math.max(0.55 * q, tight, t > shoot ? 1 : 0), flying: t > shoot, pull: q * (1 - tight), reach: 0.5 * S, size: 0.32 * S, quick: 1 }); breath.breath(shot, Math.max(3 * rad, 0.2 * S), time, q * (1 - smoothstep(t, shoot - 0.15, shoot))); if (t < shoot && q > 0.2) dama.spark(dt, shot, rad, tight, ride.body.group.position); else dama.quiet();
      if (t > shoot) dama.fly(time, shot, rad, u, 1);
    }
    if (passed(merge)) { dama.gone(); target.copy(C); self.explode(36 * h * Math.sqrt(world.reach()) * pw); }
    if (t >= merge) dama.fly(time, C, S * 0.06, 1, 1 - smoothstep(t, merge + 0.6, merge + 1.5)); // sinarnya bertahan sementara ledakan mengembang
    const formed = smoothstep(t, T.form, T.full), over = smoothstep(t, T.go, T.go + 1);
    world.shake((0.8 * formed + 0.8 * more) * (1 - over) + (t > load && t < shoot ? 1.5 : 0)); host.flare.color = 0xffa050; host.flare.k = h * 6 * formed * (1 - over); host.flare.at.copy(seatAt).y += 2 * h;
    const s = world.screen, dusk = smoothstep(t, 0.2, T.form) * (1 - smoothstep(t, merge, merge + 0.4)); s.center.set(0.5, 0.5); s.dim = Math.max(t > merge ? s.dim : 0, 0.42 * dusk); if (t < merge) { s.vignette = 0.45 * dusk; s.chroma = 0; } s.lines = 0.6 * smoothstep(t, T.go, T.go + 0.1) * (1 - over);
    if (t >= end) { clear(); host.flare.color = undefined; self.finish(); leave(); }
  };
  self.frame = () => { // potongan gambar mengikuti video
    const t = self.t; if (self.phase !== 'on' || t < 0.08 || t > merge + 1.9) return; const wide = stage.wide(), at = host.ride ? seatAt : self.feet;
    if (t < T.rise + 0.02) self.shotFront(2.6, 0.3, 0.9, 0.75, 50, 'naruto');
    else if (t < T.wind) { const y = Math.atan2(target.x - host.x, target.z - host.z); self.F.set(Math.sin(y), 0, Math.cos(y)); self.L.set(self.F.z, 0, -self.F.x); } // sumbu bidikan, bukan badan yang masih memutar: kamera tidak ikut berputar
    if (t < T.rise + 0.02) return;
    if (t < 1.5) { const k = smoothstep(t, T.rise, 1.5); self.shotAt(at, lerp(14, 54, k) * wide, lerp(0.5, 0.15, k), lerp(-2, -8, k), lerp(1, -8, k), 62, 'ring'); } // Kurama muncul, kamera mundur dari Naruto
    else if (t < T.full - 0.2) self.shotAt(at, 54 * wide, 0, -10, -6, 64, 'ring'); // simetris dari depan: busur sembilan bola mengelilingi Kurama (6,5)
    else if (t < T.full + 0.12) return; // mengisi dan membidik: kamera permainan di belakang, tidak berputar
    else if (t < T.wind) self.shotAt(at, 54 * wide, 0, -10, -6, 64, 'ring2'); // dilepas: baru kembali menampilkan Kurama dan Naruto yang bersiap melempar
    else if (t < T.go + 0.04) self.shotAt(at, 2.5, 0.05, 0.9, 0.85, 52, 'swing'); // wajah Naruto saat mengayun (7–7,6)
    else if (t < T.go + 0.7) self.shotAt(at, 7 * wide, 2.75, 3, 1.5, 72, 'throw', 14); // dari belakang bahunya: bola melesat ke depan (8,6)
    else if (t < load + 0.35) { P.copy(mid).addScaledVector(way, -16 * h).addScaledVector(self.L, 6 * h).addScaledVector(UP, 5 * h); self.shot(P, V.copy(mid).addScaledVector(way, 8 * h), 66, 'chase'); } // mengejar bola (9–11,3)
    else if (t < shoot - 0.05) self.shotAt(shot, 24 * wide, 1.45, 1, 0.5, 60, 'jaw', -5); // mulut Kurama dan bola merah dari samping (11,5)
    else self.shotAt(at, 17, 2.25, 5.5, 1, 74, 'end', 34); // dari belakang Kurama: sinar magenta dan ledakan (12–14)
  };
  return self;
}
