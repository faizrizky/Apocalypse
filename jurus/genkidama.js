// Genkidama (Ctrl+3, Goku), mengikuti video Budokai Tenkaichi 3 youtube.com/shorts/o4NMphb5GAs. Detik skill = detik video:
//   Goku langsung terangkat melayang sejak awal.
//   0-0,5     dari kuda-kuda kedua lengan disapu ke samping lalu ke atas; kamera berputar dari belakang ke depan
//   0,5-2,5   lengan lurus ke atas, telapak menadah; bola raksasa terbentuk, garis cahaya berjatuhan
//   2,4       tombol masih ditahan: waktu berhenti di sini, bola membesar dari 100% ke 1000% dalam 3 detik dan mouse atau Q/E mengarahkan sasaran; dilepas = dilempar
//   2,75-3,2  ayunan: badan melipat sampai ke paha, kaki kiri menjulur ke sasaran, bola melesat
//   3,25-4,7  multiplayer: lawannya sendiri menahan bola dengan kedua tangan, latar putih bergaris hitam; main bebas: bolanya saja, tanpa lawan
//   4,7-5,8   Goku melayang di tepi bola, satu lengan menahannya; 5,8-6,4 lengannya lepas, badan meringkuk
//   6,4-7,9   berubah menjadi Super Saiyan Blue (Ultra Instinct tetap Ultra Instinct): aura biru dan petir, dan wujudnya tetap sesudah jurus selesai; 7,9-11 lengan dibuang ke samping, wajah menoleh lalu kembali ke depan
//   11-13,35  tangan kiri naik, lalu telapak kanan didorong ke depan dengan tangan kiri menggenggam lengannya, teriak
//   13,4-15,2 bola terdorong, sinar dan cincin, putih penuh; meledak di sasaran, Goku kembali berdiri
import * as THREE from 'three';
import { pose, blend, clip, C } from '../tokoh/rig.js';
import { makePuffs } from './chakra.js';
import { crackle, makeDirector } from './thor.js';
import { jagged, ribbon, makeBoltMesh } from '../inti/lightning.js';
import { limbsOf, wrap } from './aura.js';
import { common, put, tint, standOff, fillOf, NOISE, FACE, FLAT, BALL, AURA, RING, BEAM, AZURE } from './bijuudama.js';
import { TONES, makeDome } from './kiaura.js';
import { paintHair } from './goku.js';
import { makeDoom } from './doom.js';

const rnd = THREE.MathUtils.randFloat, { smoothstep, lerp, clamp } = THREE.MathUtils, UP = new THREE.Vector3(0, 1, 0), FORE = new THREE.Vector3(0, 0, 1);
export const GENKI = { up: 0.5, full: 2.4, swing: 2.72, throw: 2.88, held: 3.3, foe: 3.25, push: 4.7, drop: 5.8, burst: 6.42, wide: 7.88, aim: 11, thrust: 11.48, shove: 13.38, fly: 13.75, hit: 14.2, clear: 14.75, done: 15.9 };
const T = GENKI, BIG = 3.2, HIGH = 5; // jari-jari bola dan tinggi melayang, dalam tinggi badan
const GIANT = 10, BANG = T.clear + 0.1, OVER = BANG + 6; // 1000% dalam wujud Super Saiyan Blue atau Ultra Instinct: bola dan ledakannya 10x lebih lebar (100x lebih luas di layar), meledak sesudah hening sejenak, adegan ledakannya selesai di OVER

// ---- pose, dibaca frame demi frame ----
const FEET = { R: { a: [12, 5.6, -2] }, L: { a: [12, 5.6, 2] }, kn: 0.3, ty: 0.4 }, limbs2 = (R, L, body = {}) => pose({ curl: 0, hp: 0, ...body, R, L });
const SWEEP = limbs2({ cu: 0.2, u: [0.95, -0.1, 0.15], f: [0.9, 0.35, 0.2], ...FEET.R }, { cu: 0.2, u: [0.95, -0.1, 0.15], f: [0.9, 0.35, 0.2], ...FEET.L }, { hy: -4, bp: 0.04, sp: -0.1, np: -0.05, kn: 0.3, ty: 0.4 });
const RAISE = limbs2({ cu: 0.6, u: [0.42, 0.9, 0.08], f: [0.1, 0.99, 0.06], ...FEET.R }, { cu: 0.6, u: [0.42, 0.9, 0.08], f: [0.1, 0.99, 0.06], ...FEET.L }, { hy: -3, sp: -0.08, np: 0.02, kn: 0.3, ty: 0.4 });
const COCK = limbs2({ cu: 0.6, u: [0.35, 0.85, -0.38], f: [0.08, 0.9, -0.42], a: [9, 5.6, -8], kn: 0.3, ty: 0.5 }, { cu: 0.6, u: [0.35, 0.85, -0.38], f: [0.08, 0.9, -0.42], a: [7, 11, 13], tp: -0.2, kn: 0.1 }, { hy: -5, hz: -3, bp: -0.12, sp: -0.28, np: 0.1 });
const FOLD = limbs2({ cf: 0.5, u: [0.12, -0.42, 0.9], f: [0.02, -0.6, 0.8], a: [9, 7.5, -9], tp: 0.5, kn: 0.55, ty: 0.6 }, { cf: 0.5, u: [0.12, -0.42, 0.9], f: [0.02, -0.6, 0.8], a: [7, 5.6, 27], tp: -0.1, kn: 0.05, ty: 0.1 }, { hy: -18, hz: 1, bp: 0.95, sp: 0.75, np: 0.25 });
const HOLDOFF = limbs2({ cf: 0.4, u: [0.08, 0.12, 0.99], f: [0, 0.1, 1], a: [6, 17, -9], tp: 0.9, kn: 0.2 }, { u: [0.6, -0.72, -0.3], f: [0.4, -0.5, 0.75], curl: 1.4, a: [6, 13, 21], tp: 0.1, kn: 0.1 }, { air: 1, bp: 0.35, sp: 0.18, sy: 0.35, np: -0.3 });
const CURL = limbs2({ cu: 0.35, u: [0.75, 0.1, -0.62], f: [-0.3, -0.35, 0.88], curl: 1.4, a: [6, 22, -6], tp: 0.9, kn: 0.3 }, { cf: 0.3, u: [0.35, -0.5, 0.78], f: [-0.75, 0.55, 0.3], curl: 1.4, a: [7, 24, 3], tp: 0.8, kn: 0.3 }, { air: 1, bp: 0.45, sp: 0.65, np: 0.5 });
const GATHER = limbs2({ cf: 0.3, u: [0.55, -0.6, 0.5], f: [-0.7, 0.5, 0.5], curl: 1.4, a: [13, 14, -3], tp: 0.7, kn: 0.6 }, { cf: 0.3, u: [0.55, -0.6, 0.5], f: [-0.7, 0.5, 0.5], curl: 1.4, a: [13, 14, -3], tp: 0.7, kn: 0.6 }, { air: 1, bp: 0.15, sp: 0.35, np: 0.4 });
const WIDE = limbs2({ cu: 0.1, u: [0.78, -0.6, -0.15], f: [0.72, -0.66, 0.2], curl: 1.4, a: [13, 9, -2], tp: 0.75, kn: 0.4 }, { cu: 0.1, u: [0.78, -0.6, -0.15], f: [0.72, -0.66, 0.2], curl: 1.4, a: [12, 11, 1], tp: 0.7, kn: 0.4 }, { air: 1, bp: -0.05, sp: -0.25, np: 0.15, ny: -0.75 });
const STARE = WIDE.slice(); STARE[C.ny] = 0; STARE[C.np] = 0.02;
const READY = limbs2({ u: [0.42, -0.86, 0.1], f: [0.2, -0.75, 0.6], curl: 0.4, a: [13, 9, -3], tp: 0.75, kn: 0.4 }, { cu: 0.3, u: [0.72, 0.05, 0.6], f: [-0.25, 0.92, 0.3], curl: 0.3, a: [12, 11, 2], tp: 0.7, kn: 0.4 }, { air: 1, sp: -0.05, sy: -0.2, np: 0 });
const THRUST = limbs2({ cf: 0.5, u: [0.06, 0.05, 1], f: [-0.02, 0.08, 1], a: [13, 10, -8], tp: 0.75, kn: 0.4 }, { cf: 0.4, u: [0.25, -0.35, 0.9], f: [-0.93, 0.22, 0.3], curl: 1.1, a: [12, 11, 8], tp: 0.6, kn: 0.4 }, { air: 1, bp: 0.12, by: 0.15, sp: 0.08, sy: 0.25, np: -0.12, ny: -0.3 });
const HEAVE = THRUST.slice(); HEAVE[C.bp] = 0.3; HEAVE[C.hz] = 5; HEAVE[C.np] = -0.4;
// kaki saat melayang: satu lutut sedikit terangkat, ujung kaki ke bawah
const HOVER = limbs2({ a: [8, 9, -2], tp: 0.8, kn: 0.15 }, { a: [8, 15, 6], tp: 0.75, kn: 0.2 }), LEGS = ['ax', 'ay', 'az', 'tp', 'ty', 'kn'].flatMap(k => [C[k + 'R'], C[k + 'L']]);
const hold = (at, till, p) => [[at, p], [at + 0.05, p], [till, p]];
const KEYS = [...hold(0.24, 0.26, SWEEP), ...hold(T.up, 2.6, RAISE), [T.swing, COCK], ...hold(T.throw + 0.05, 3.3, FOLD), ...hold(3.7, 5.75, HOLDOFF), ...hold(6.1, 7.2, CURL), ...hold(7.55, T.wide - 0.08, GATHER), ...hold(T.wide + 0.12, 9.6, WIDE), ...hold(9.95, T.aim - 0.05, STARE), ...hold(T.aim + 0.25, T.thrust - 0.08, READY), ...hold(T.thrust + 0.1, 13.3, THRUST), ...hold(T.shove + 0.1, 30, HEAVE)];
// arah telapak di kerangka badan: [detik mulai, sampai, sisi, jari, hadap]. x+ = kiri Goku
const PALMS = [[0.35, 2.95, 'R', [-0.45, 0.1, -0.9], [0, 1, 0.1]], [0.35, 2.95, 'L', [0.45, 0.1, -0.9], [0, 1, 0.1]], [3.6, 5.8, 'R', [0, 1, 0.15], [0, -0.1, 1]], [T.thrust, T.hit + 0.6, 'R', [0, 1, 0.12], [0, -0.1, 1]]];

// ---- bola: biru bertekstur awan, urat cahaya, pinggiran menyala ----
const ORB = `uniform float time, k, hot; varying vec3 o, n, v; ${NOISE} ${FACE}
  void main(){ float f = face(n, v), c = skin(o, 2.6, time * .25), d = skin(o, 6.5, -time * .45), vein = pow(1. - abs(skin(o, 4.2, time * .5) * 2. - 1.), 8.), fine = pow(1. - abs(d * 2. - 1.), 10.);
    vec3 col = mix(vec3(.0, .012, .22), vec3(.0, .12, .72), smoothstep(.3, .72, c + .25 * (d - .5))); col += vec3(.05, .45, .85) * (vein * .75 + fine * .3) + vec3(.05, .38, .95) * pow(1. - f, 2.2) + vec3(.1, .25, .4) * pow(f, 6.);
    gl_FragColor = vec4(mix(col, vec3(1.5, 1.65, 1.8), hot * smoothstep(.0, .9, hot + .5 * vein)), smoothstep(0., .1, f) * k); }`;
// ---- latar layar penuh milik kamera jurus: digambar di belakang benda yang lebih dekat dari `far` ----
export const VEIL_V = 'uniform float depth; varying vec2 p; void main(){ p = position.xy; gl_Position = vec4(position.xy, depth, 1.); }';
const VEIL = `uniform float time, k, fall, rush, fire, aspect; uniform vec3 a, b, ink; varying vec2 p; ${NOISE}
  void main(){ vec2 q = vec2(p.x * aspect, p.y); float r = length(q), an = atan(q.y, q.x);
    vec3 col = mix(a, b, smoothstep(.1, 1.7, r));
    float n = fbm(vec2(q.x * 1.6 + 3., q.y * 1.1 - time * 2.4)), m = fbm(vec2(q.x * 3.5 - 7., q.y * 2. - time * 4.) + n); col = mix(col, mix(vec3(0., .02, .42), mix(vec3(0., .2, .95), vec3(.08, .8, 1.25), smoothstep(.55, .8, m)), smoothstep(.3, .6, n * .6 + m * .5)), fire);
    float lane = floor(q.x * 34.), one = h2(vec2(lane, 3.)), drop = smoothstep(.75, 1., fract(q.y * .35 + time * (1.1 + one) + one * 9.)) * step(.62, one); col += vec3(.45, .75, 1.3) * drop * fall;
    float ray = floor(an * 38.), pick = h2(vec2(ray, floor(time * 14.))), wedge = 1. - smoothstep(.0, .42 , abs(fract(an * 38.) - .5) + .16 / max(r, .05)); col = mix(col, ink, step(.55, pick) * wedge * smoothstep(.45 + .5 * pick, 1.5, r) * rush);
    gl_FragColor = vec4(col, k); }`;

export function makeGenkidama(host, world) {
  const { scene, camera, heightAt } = world, h = host.hip * host.scale * 1.65, stage = { h, dust: makePuffs(scene, 260, 0xdcae72, 0.42) };
  const self = common(host, world, stage, 'Digit3', { ...T, go: T.hit, done: T.done - T.hit }, { hue: AZURE }), { target } = self;
  const BOOM = 30 * h * Math.sqrt(world.reach()); // jari-jari ledakan
  const v = () => new THREE.Vector3(), P = v(), V = v(), at = v(), rest = v(), from = v(), dir = v(), eye = v(), tmp = pose(), start = pose(), sphere = new THREE.SphereGeometry(1, 72, 48), disc = new THREE.PlaneGeometry(2, 2);
  host.director ??= makeDirector(host, world);
  const orb = put(scene, sphere, BALL, ORB, { hot: { value: 0 } }, { order: 3, side: THREE.FrontSide }), glow = put(scene, disc, FLAT, AURA, { tint: tint([0.12, 0.42, 1.2]) }, { order: 2, add: true });
  const rings = [0, 1, 2].map(() => put(scene, disc, FLAT, RING, { tint: tint([0.7, 1, 1.4]) }, { order: 4, add: true })), beam = put(scene, new THREE.CylinderGeometry(1, 0.6, 1, 32, 1, true), BALL, BEAM, { tint: tint([0.8, 1.1, 1.5]) }, { order: 4, add: true });
  const veil = put(scene, disc, VEIL_V, VEIL, { depth: { value: 0 }, fall: { value: 0 }, rush: { value: 0 }, fire: { value: 0 }, aspect: { value: 1 }, a: tint(), b: tint(), ink: tint() }, { order: -5 }), vu = veil.material.uniforms;
  const dome = makeDome(world, h, { back: 0.6 }), doom = makeDoom(world);
  const bolt = makeBoltMesh(scene, [3, 5, 9]), limbs = limbsOf(host.rig, 0.9);
  const undye = () => { host.bare = false; if (changed) paintHair(host); changed = false; }, ultra = () => !!host.skill?.list.some(s => s.ultra);
  let changed = false, holder = null, rival = null, due = 0, loop = null, size = 0, aimed = 0, high = 0, mighty = false, farWas = 0;
  const fill = () => fillOf(self.charge), huge = () => mighty ? 1 + (GIANT - 1) * fill() ** 2 : 1, grow = () => (1 + 1.2 * fill()) * huge(), giant = () => huge() > 4; // grow: pengali bola
  self.percent = () => self.phase === 'on' && self.charge > 0 && self.t < T.throw ? Math.round(100 + 900 * fill()) : 0; // ditampilkan di layar
  const side = () => ({ f: v(), n: v() }), palm = { R: null, L: null }, box = { R: side(), L: side() }, reach = { k: 1, R: null, L: null, palm };
  const quiet = () => { loop?.stop(0.5); loop = null; }, hide = () => { for (const m of [orb, glow, beam, veil, bolt, ...rings]) m.visible = false; dome.hide(); };
  self.stopped = () => { quiet(); hide(); self.rise = 0; self.reach = null; host.flare.color = undefined; undye(); letGo(); doom.hide(); nearAgain(); };
  const nearAgain = () => { if (farWas) camera.far = farWas; farWas = 0; };
  const letGo = () => { holder?.leaveClash(); if (rival) rival.staged = null; holder = null; };
  self.start = () => {
    if (!self.begin()) return; self.endBlast(); self.charge = aimed = 0; mighty = ultra() || !!host.skill?.list.some(s => s.blue); /* dicatat di awal: adegannya sendiri mengubah Goku jadi biru */ self.aim(BOOM); dome.col.forEach((c, i) => c.copy(TONES[ultra() ? 'silver' : 'blue'][i]));
    for (const n of ['kiBurst', 'kiLoop', 'ssbVoice', 'kamePower', 'kameVoice']) world.audio()?.preload?.(n)?.catch?.(() => {});
    self.sound('kiBurst', { volume: 0.7 }); self.sound('rumble', { volume: 1, rate: 0.5, length: 3, wet: 0.3 });
  };
  self.press = () => { if (!host.ride) { self.held = true; self.start(); } };
  self.pose = (want, dt, time) => {
    const on = self.phase === 'on' && self.t < T.clear, t = self.t; if (self.fresh) { start.set(want); self.fresh = false; }
    self.enter += ((on ? 1 : 0) - self.enter) * (1 - Math.exp(-(on ? 14 : 5) * dt)); self.busy = self.phase === 'on' || self.enter > 0.08; if (self.enter < 0.001) { self.reach = null; return; }
    clip([[0, start], ...KEYS], Math.min(t, 29), tmp); if (t < 3.4) { tmp[C.air] = 1; tmp[C.hy] *= 0.2; const k = smoothstep(t, 0.05, 0.6) * (1 - smoothstep(t, 2.55, T.swing)); for (const i of LEGS) tmp[i] += (HOVER[i] - tmp[i]) * k; } // melayang sejak awal: kaki menggantung
    const shake = 0.25 * smoothstep(t, 1, 2.4) * (1 - smoothstep(t, 2.6, 2.7)) + (t > T.push && t < T.wide ? 0.6 : 0) + (t > T.thrust ? 0.5 + 0.8 * smoothstep(t, 12.7, 13.3) : 0); tmp[C.hy] += shake * 0.5 * Math.sin(time * 41); tmp[C.np] += shake * 0.02 * Math.sin(time * 37);
    self.stiff = !on ? 1 : Math.abs(t - T.throw) < 0.45 || Math.abs(t - T.wide) < 0.35 || Math.abs(t - T.thrust) < 0.3 ? 2.8 : 1.8;
    palm.R = palm.L = null; let k = 0; for (const [a, b, s, f, n] of PALMS) if (t > a && t < b) { palm[s] = box[s]; box[s].f.set(...f).normalize(); box[s].n.set(...n).normalize(); k = Math.max(k, smoothstep(t, a, a + 0.15) * (1 - smoothstep(t, b - 0.15, b))); }
    reach.k = k * self.enter; self.reach = k > 0 ? reach : null; blend(want, want, tmp, self.enter);
  };

  self.update = (dt, time) => {
    self.frameOf(); stage.dust.update(dt); self.updateBlast(dt, time); doom.update(dt, time); if (self.phase !== 'on') return;
    const filling = self.held && self.t >= T.full && self.t < T.full + 0.1; if (filling) self.charge += dt;
    const { F, L } = self, before = self.t, t = self.t += filling ? 0 : dt, passed = x => before < x && t >= x, a = world.audio(), R = BIG * h * grow(), blast = Math.min(BOOM * (1 + 0.8 * fill()) * huge(), Math.max(BOOM * 1.8, world.range() * 0.45)), end = giant() ? OVER : T.done;
    if (before < 0.05) self.aim(BOOM); // sasaran saat ditekan masih milik jurus sebelumnya; yang baru dihitung sebelum kamera adegan masuk
    if (filling && (aimed += dt) > 0.1) self.aim(blast); // sasaran mengikuti kursor; sepersepuluh detik pertama masih dari kamera adegan
    if (t < T.swing) self.face(dt); high = Math.max(HIGH * h, R * 1.05 - 0.45 * h); // bola lebih besar: melayang lebih tinggi supaya tidak menyentuh tanah
    // melayang di tepi bola, turun lagi di balik layar putih
    self.rise = high * smoothstep(t, 0.15, 2.3) * (1 - smoothstep(t, T.clear - 0.3, T.clear)) + (t > 2.3 && t < T.hit ? 0.05 * h * Math.sin(time * 2.1) : 0);
    const ground = self.feet.y - self.rise, grown = smoothstep(t, 0.9, 2.3), top = P.copy(self.feet).setY(self.feet.y + 1.3 * h + R * grown);
    if (t < T.throw) at.copy(top), size = R * grown;
    rest.copy(self.feet).addScaledVector(F, R + 0.72 * h).setY(ground + high + 0.75 * h); rest.y = Math.max(rest.y, heightAt(rest.x, rest.z) + R * 1.05);
    if (passed(T.throw)) from.copy(at);
    if (t >= T.throw && t < T.fly) { const u = smoothstep(t, T.throw, T.held + 0.4); at.lerpVectors(from, rest, u); P.copy(self.feet).setY(self.feet.y + 0.6 * h); V.copy(at).sub(P); at.copy(P).add(V.setLength(Math.max(V.length(), R + 0.7 * h))); /* mengitari badan, tidak menembusnya */ size = R * (1 + 0.06 * smoothstep(t, T.shove, T.fly)); }
    if (passed(T.fly)) { from.copy(at); standOff(target, host, self.R, world); self.block(at); }
    if (t >= T.fly) { const u = Math.min(1, (t - T.fly) / (T.hit - T.fly)); at.lerpVectors(from, target, u * u); }
    dir.copy(target).sub(rest).normalize();
    if (t >= T.fly && t < T.clear + 0.2) { const up = Math.atan2(target.y - host.focus.y, Math.hypot(target.x - host.x, target.z - host.z)); world.turn?.(Math.atan2(target.x - host.x, target.z - host.z), up > 0.05 ? -Math.min(0.6, up / 1.4) : 0.05); } // kamera permainan kembali menghadap ledakannya
    // suara dan hentakan tiap babak
    if (passed(0.9)) { loop = a?.play('kiLoop', { volume: 0.9, rate: 0.8, loop: true, loopStart: 0.5, loopEnd: 14 }); self.sound('charge', { volume: 1.1, rate: 0.5, wet: 0.4 }); }
    if (passed(T.swing)) { self.whoosh(2.2); self.sound('kameVoice', { offset: 10.2, volume: 1.2, length: 1.6 }); }
    if (passed(T.throw)) { if (self.cast) self.cast.damage = Math.round(self.cast.damage * (1 + fill())); self.whoosh(2.6); world.flash(0.6); world.shake(6); self.sound('bassDrop', { volume: 2.2, wet: 0.4 }); self.sound('nuclear', { volume: 0.7, wet: 0.5 }); self.puff(14, 9); host.kick({ hy: -30, sp: 3 }); }
    if (passed(T.held - 0.25)) { rival = world.rival?.() ?? null; const p = rival?.skill?.busy ? null : rival?.skill?.list.find(s => s.enterClash); if (p) { p.enterClash('beam'); holder = p; } }
    if (passed(T.push)) letGo();
    if (passed(T.foe)) self.sound('rumble', { volume: 1.8, rate: 0.5, length: 3.2, wet: 0.4 });
    if (passed(5)) self.sound('ssbVoice', { offset: 3.38, volume: 1.5, length: 5.2 }); // teriakan berubahnya memuncak di detik 4,8 rekaman
    if (passed(T.burst)) { changed = host.bare = true; paintHair(host, ultra() ? 'silver' : 'blue'); world.flash(0.8); world.shake(3); self.sound('kiBurst', { volume: 1.4, rate: 0.8, wet: 0.4 }); self.sound('nuclear', { volume: 1, wet: 0.5 }); self.sound('bassDrop', { volume: 2.4, wet: 0.3 }); }
    if (passed(T.wide)) { world.flash(0.35); world.shake(0.6); self.whoosh(2); self.sound('kiBurst', { volume: 1.2, wet: 0.3 }); }
    if (passed(T.thrust)) { self.whoosh(2.4); world.shake(0.6); self.sound('kiBurst', { volume: 1.1, rate: 1.1 }); }
    if (passed(12.75)) self.sound('kameVoice', { offset: 10.2, volume: 1.6, length: 2 });
    if (passed(T.shove)) { world.flash(0.4); world.shake(8); self.sound('kamePower', { offset: 45.2, volume: 1, length: 4 }); self.sound('bassDrop', { volume: 2.4, wet: 0.3 }); }
    if (passed(giant() ? BANG : T.hit)) { self.explode(blast, giant()); if (giant()) doom.start(target, blast); }
    if (passed(T.hit)) { self.blast = blast; quiet(); for (const m of [orb, glow, beam, bolt, ...rings]) m.visible = false; }
    if (passed(T.clear - 0.3)) { dome.hide(); if (!ultra()) host.skill?.list.find(s => s.wear)?.wear(); undye(); }
    host.mien?.show(t < 2.5 ? { calm: 0.3, y: 0.5 } : t < 3.3 ? { open: 0.9, rage: 1 } : t < T.burst - 0.1 ? { grit: 1, rage: 1 } : t < T.wide + 0.35 ? { open: 1, rage: 1 } : t < 9.65 ? { rage: 0.5, x: -0.3 } : t < T.thrust ? { rage: 0.6 } : t < 12.7 ? { grit: 0.9, rage: 1 } : { open: 1, rage: 1 });

    const alive = t > 0.9 && t < T.hit, hot = smoothstep(t, T.shove + 0.1, T.hit);
    if (!alive) orb.visible = glow.visible = false; else { orb.show(at, size * (1 + 0.012 * Math.sin(time * 29)), time, 1); orb.material.uniforms.hot.value = hot; if (glow.show(at, size * (2.1 + hot), time, 0.55 + 0.6 * hot)) glow.quaternion.copy(camera.quaternion); }
    rings.forEach((m, i) => { const q = (t - T.shove - i * 0.13) / 0.6; if (q > 0 && q < 1 && m.show(P.copy(rest).addScaledVector(F, -R * 0.95), h * (0.4 + 4.5 * Math.sqrt(q)) * huge(), time, (1 - q) * 1.3)) m.quaternion.setFromUnitVectors(FORE, F); else m.visible = false; });
    if (t > T.shove && t < T.hit) { P.copy(self.palm); V.copy(rest).sub(P); const len = V.length() - R * 0.7; if (beam.show(P.addScaledVector(V.normalize(), len / 2), 1, time, 1.2)) { beam.quaternion.setFromUnitVectors(UP, V); beam.scale.set(0.35 * h, Math.max(0.1, len), 0.35 * h); } } else beam.visible = false;

    // Super Saiyan Blue: api biru bertepi merah membungkus badan, petir putih-biru
    const saiyan = smoothstep(t, T.burst - 0.05, T.burst + 0.15) * (1 - smoothstep(t, T.clear - 0.5, T.clear - 0.3)), surge = Math.exp(-Math.max(0, t - T.burst) * 1.2) * (t > T.burst ? 1 : 0) + Math.exp(-Math.max(0, t - T.wide) * 2) * (t > T.wide ? 1 : 0);
    if (saiyan > 0.01) dome.show(P.copy(self.feet).addScaledVector(UP, -0.35 * h), h * (1.1 + 0.8 * surge), h * (2.1 + 0.9 * surge), { time, k: saiyan, wild: 1.2 }); else dome.hide();
    if ((due -= dt) <= 0) {
      due = 0.05; const out = []; if (alive && (t < T.drop || t > T.shove)) { crackle(out, at, size * 0.95, 4 + Math.round(6 * hot), h * 0.02 * huge(), camera); if (t > T.push && t < T.drop) for (let i = 0; i < 3; i++) ribbon(jagged(self.palm.clone(), v().copy(rest).addScaledVector(F, -R * 0.8).add(V.randomDirection().multiplyScalar(R * 0.55)), h * 0.35, 5), h * 0.014, camera, out); }
      if (t > T.burst - 0.4 && t < T.shove && !(t > 8.3 && t < T.aim) && t < 12.7) for (const l of limbs) if (Math.random() < (surge > 0.3 ? 0.5 : 0.15)) wrap(out, l, h * 0.005, h, camera);
      if (surge > 0.2 && t < 8.3) crackle(out, P.copy(self.feet).setY(self.feet.y + 0.6 * h), 1.1 * h, 4, h * 0.012, camera); bolt.set(out); bolt.visible = out.length > 0;
    }
    // debu berputar di kaki selagi bola terbentuk
    if (!self.air && t > 0.4 && t < T.throw) for (let i = 0; i < 2; i++) { const q = Math.random() * 6.28, d = rnd(1, 3.5) * h; P.set(self.feet.x + Math.cos(q) * d, 0, self.feet.z + Math.sin(q) * d).setY(heightAt(P.x, P.z)); world.dust.emit(P, V.set(-Math.sin(q) * 2 * h, rnd(0.1, 0.7) * h, Math.cos(q) * 2 * h), rnd(0.8, 1.6), rnd(0.2, 0.5) * h, 0.16, P.y); }
    const f = host.flare; f.color = saiyan > 0.3 ? 0x5fb8ff : 0x7fc0ff; f.k = h * (t > T.clear ? 0 : saiyan > 0.3 ? 3 + 4 * surge : 3.5 * grown); f.at.copy(self.feet).addScaledVector(F, 0.9 * h).addScaledVector(L, 0.6 * h).y += 1.2 * h;
    if (t < T.drop || t > T.shove) world.shake(0.25 * grown); // guncangan dalam meter: di gambar wajah wajahnya terlempar keluar layar
    veil.visible = false; const s = world.screen; s.center.set(0.5, 0.5); if (t < T.hit) { s.dim = 0; s.vignette = 0.35 * grown; s.chroma = 1.4 * Math.exp(-Math.max(0, t - T.throw) * 4) * (t > T.throw ? 1 : 0) + 0.8 * surge; s.lines = t > T.throw && t < T.foe || t > T.thrust && t < T.thrust + 0.4 ? 0.9 : 0; }
    if (t >= end) { hide(); nearAgain(); self.rise = 0; host.flare.color = undefined; self.finish(); }
  };

  // latar: far = jarak dari kamera (m); benda yang lebih dekat tetap terlihat. far 0 = menutup semuanya
  const back = (k, far, A, B, { fall = 0, rush = 0, fire = 0, line = [0, 0, 0] } = {}) => { veil.visible = k > 0.01; veil.renderOrder = far ? -5 : 50; vu.k.value = k; vu.time.value = self.t; vu.a.value.setRGB(...A); vu.b.value.setRGB(...B); vu.ink.value.setRGB(...line); vu.fall.value = fall; vu.rush.value = rush; vu.fire.value = fire; vu.aspect.value = camera.aspect; vu.depth.value = far ? V.set(0, 0, -far).applyMatrix4(camera.projectionMatrix).z : -0.999; };
  const NIGHT = [[0.01, 0.05, 0.22], [0.002, 0.008, 0.05]], WHITE = [[1.25, 1.3, 1.4], [0.95, 1, 1.1]], FIRE = [[0.02, 0.5, 1.05], [0, 0.07, 0.55]];
  self.frame = () => {
    const t = self.t; if (self.phase !== 'on' || t < 0.05 || t > (giant() ? OVER - 0.02 : T.clear + 0.45)) return; if (giant() && t > T.full) { farWas ||= camera.far; camera.far = 9000; }
    const face = (d, a, y, fov, id, aimY = 0.02) => { host.rig.headBone.getWorldPosition(at2); const { F, L } = self; self.shot(eye.copy(at2).addScaledVector(F, Math.cos(a) * d * h).addScaledVector(L, Math.sin(a) * d * h).addScaledVector(UP, y * h), P.copy(at2).addScaledVector(UP, aimY * h), fov, id); };
    if (t > T.drop && t < T.shove) orb.visible = glow.visible = false; // bolanya di luar gambar
    const go = (a, b) => smoothstep(t, a, b);
    if (t < 1.3) { const k = go(0, 0.52); self.shotFront(lerp(2.4, 1.25, k), lerp(2.9, 0.12, k), lerp(0.95, 1.0, k), lerp(0.75, 1.02, k), 46, 'raise'); back(go(0.85, 1.25) * 0.92, 5 * h, ...NIGHT); }
    else if (t >= T.full && t < 2.5 && (self.held || self.charge > 0)) { // membidik: di belakang Goku, lebih rendah dari dasar bola supaya tangan dan badannya tidak tertutup; arah pandang milik pemain
      const { yaw, pitch } = world.look(), x = Math.sin(yaw), z = Math.cos(yaw), d = lerp(6.5, 8.5, fill()) * (1 + 0.9 * (huge() - 1) / (GIANT - 1)) * h; eye.set(self.feet.x - x * d, self.feet.y + 0.75 * h, self.feet.z - z * d); self.shot(eye, P.set(x, -Math.tan(clamp(pitch < 0 ? pitch * 1.4 : pitch - 0.1, -0.4, 0.4) /* lebih dari ini Goku keluar dari gambar; sisanya dibidik dengan kursor */), z).multiplyScalar(d).add(eye), 62, 'aim!'); }
    else if (t < 2.5) { const k = go(1.3, 2.3); self.shotFront(lerp(1.4, 4.2, k), 0.12, lerp(0.95, 0.35, k), lerp(1.1, 1.75, k), lerp(46, 62, k), 'raise'); back(0.92, 14 * h, ...NIGHT, { fall: go(1.3, 1.7) }); }
    else if (giant() && t > T.throw && t < (holder ? T.foe : T.push)) { const k = go(T.throw, T.push); self.shotAt(at, lerp(1.75, 2.5, k) * BIG * grow(), lerp(1.9, 1.2, k), -0.5 * BIG * grow(), 0.05 * BIG * grow(), 66, 'giant!'); } // dari jauh: Goku hanya setitik di bawah bolanya
    else if (t < T.foe) { const k = go(2.5, 3.2); self.shotFront(lerp(3, 3.8, k), lerp(2, 1.62, k) + 0.75 * fill(), 0.7, lerp(1.05, 0.55, k), 54, 'throw!'); }
    else if (t < T.push && holder) { const { F, L } = self, k = go(T.foe, T.push), foe = foeAt.copy(at).addScaledVector(F, size + (0.3 + 0.03 * Math.sin(t * 47)) * h).addScaledVector(UP, -0.78 * h); rival.staged = { at: foe, heading: host.heading + Math.PI }; self.shot(eye.copy(foe).addScaledVector(F, lerp(1.3, 1.05, k) * h).addScaledVector(L, 0.5 * h).addScaledVector(UP, 0.62 * h), P.copy(foe).addScaledVector(UP, 0.72 * h), 68, 'foe!'); back(1, 30 * h, ...WHITE, { rush: 1 }); } // hanya gambarnya: tempat lawan yang sebenarnya tidak diubah
    else if (t < T.push) { const k = go(T.foe, T.push); self.shotAt(at, lerp(9, 8, k) * grow(), lerp(0.5, 0.35, k), -0.6, 0, 60, 'orb!', 0); back(1, 30 * h, ...WHITE, { rush: 1 }); }
    else if (t < T.drop) { const k = go(T.push, T.drop); self.shotFront(lerp(3.1, 2.3, k), lerp(1.75, 2, k), 0.75, 0.72, 54, 'edge!'); back(0.8, 14 * h, ...NIGHT); }
    else if (t < T.burst - 0.05) { self.shotFront(2, 1.1, 0.6, 0.62, 50, 'curl!'); back(1, 8 * h, ...NIGHT); }
    else if (t < T.wide) { const k = go(T.burst, T.wide); self.shotFront(lerp(3.4, 2.7, k), lerp(0.9, 0.35, k), 0.55, 0.62, 54, 'burst!'); back(1, 9 * h, [0.02, 0.05, 0.2], [0, 0, 0.03], { fire: 0.75 * go(T.burst + 0.5, T.wide) }); }
    else if (t < 8.3) { self.shotFront(2, 0.08, 0.7, 0.72, 50, 'wide!'); back(1, 6 * h, ...FIRE, { fire: 1 }); }
    else if (t < 9.65) { face(0.62, 0.35, 0.02, 40, 'side!'); back(1, 5 * h, ...FIRE, { fire: 1 }); }
    else if (t < T.aim) { face(lerp(0.62, 0.52, go(9.65, T.aim)), 0.05, 0, 40, 'stare!'); back(1, 5 * h, ...FIRE, { fire: 1 }); }
    else if (t < T.thrust - 0.02) { self.shotFront(1.35, 0.6, 0.85, 0.82, 48, 'ready!'); back(1, 6 * h, ...FIRE, { fire: 1 }); }
    else if (t < 12.5) { const k = go(T.thrust, 12.3); self.shotFront(lerp(1.5, 3.1, k), lerp(0.25, 0.42, k), lerp(0.85, 0.5, k), lerp(0.8, 0.55, k), 54, 'thrust!'); back(1, 8 * h, ...FIRE, { fire: 1 }); }
    else if (t < 12.75) { self.shotFront(1.5, 1.6, 0.85, 0.8, 46, 'arm!'); back(1, 6 * h, ...FIRE, { fire: 1 }); }
    else if (t < T.shove) { face(lerp(0.6, 0.48, go(12.75, T.shove)), 0.75, 0, 42, 'shout!'); back(1, 5 * h, ...FIRE, { fire: 1, rush: 0.8, line: [0.8, 1.25, 1.45] }); }
    else if (t < T.hit) { const w = go(T.hit - 0.35, T.hit - 0.05), tone = (c, x) => c.map(y => lerp(y, x, w)); self.shotAt(self.feet, 7.4 * grow(), 1.62, 0.9, 0.7, 60, 'blast!', 2.6 * grow()); back(1, w > 0.95 ? 0 : 40 * h * huge(), tone([0.25, 0.5, 1.1], 1.6), tone([0.01, 0.03, 0.15], 1.6), { rush: 0.7, line: [1.2, 1.35, 1.5] }); }
    else if (giant() && t > T.clear) { // ledakan raksasa: dulu dari balik punggung Goku, lalu dari langit
      const s = t - BANG, R = self.blast, out = V.copy(self.feet).sub(target).setY(0), away = out.length(); out.normalize(); const x = out.x, z = out.z;
      if (s < 3.1) { const d = Math.max(away + lerp(3.2, 5.5, go(BANG, BANG + 3.1)) * h, 1.45 * R); eye.set(target.x + x * d + z * 1.1 * h, 0, target.z + z * d - x * 1.1 * h); eye.y = (away > 1.4 * R ? self.feet.y : heightAt(eye.x, eye.z)) + 1.45 * h; /* guncangannya sampai 1 m: lebih rendah dari ini kamera masuk ke tanah */ self.shot(eye, P.copy(target).setY(target.y + 0.3 * R), 74, 'doom!'); }
      else { const k = go(BANG + 3.1, OVER), d = lerp(1.95, 2.25, k) * R; self.shot(eye.set(target.x + (x + z * 0.25) * d, target.y + lerp(0.04, 0.07, k) * R, target.z + (z - x * 0.25) * d) /* rendah: dari atas tepi peta kelihatan */, P.copy(target).setY(target.y + 0.62 * R), 70, 'doomsky!'); }
      const white = 1 - go(T.clear, BANG + 0.35); if (white > 0.02) back(white, 0, [1.6, 1.65, 1.7], [1.5, 1.6, 1.7]); else back(0.93 * go(BANG + 0.35, BANG + 0.9) * (1 - go(OVER - 0.35, OVER - 0.03)), 8000, ...NIGHT); // langit jadi gelap supaya cahayanya menonjol
    }
    else back(1 - go(T.clear, T.clear + 0.4), 0, [1.6, 1.65, 1.7], [1.5, 1.6, 1.7]); // putih penuh; di baliknya kamera sudah kembali ke permainan
  };
  const at2 = v(), foeAt = v();
  return self;
}
