// Bagian yang dipakai bersama jurus-jurus besar Naruto: Bijuudama Kurama (summon.js), Chou Biju Rasenshuriken (chou.js), Rasen Tarengan (tarengan.js):
//   BIJUUDAMA (anime Naruto Shippuden): butiran chakra biru dan merah tersedot dari segala arah menjadi bola ungu-hitam raksasa, dimampatkan sampai berurat lava,
//     ditembakkan; ledakannya bola cahaya bertepi jingga, selubung bening di luarnya, cincin seperti Saturnus, dinding debu
// Tahan tombol: terus mengisi (bola dan ledakan makin besar). Ledakan berjalan sendiri walau Naruto sudah bebas bergerak.
import * as THREE from 'three';
import { pose, blend, C, ANKLE } from '../tokoh/rig.js';
import { base, towardSun } from './thor.js';
import { jagged, ribbon, makeBoltMesh } from '../inti/lightning.js';
import { SCARS, syncScars } from '../inti/world.js';

const rnd = THREE.MathUtils.randFloat, FORE = new THREE.Vector3(0, 0, 1);
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0), STAND = pose();

export const NOISE = `float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
  float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
  float fbm(vec2 q){ return .5 * n2(q) + .3 * n2(q * 2.1 + 7.) + .2 * n2(q * 4.3 + 19.); }
  float skin(vec3 o, float s, float t){ vec3 w = abs(o); w /= w.x + w.y + w.z; return fbm(o.yz * s + t) * w.x + fbm(o.zx * s - t) * w.y + fbm(o.xy * s + t * .7) * w.z; }`; // derau di permukaan bola tanpa sambungan
export const FLAT = 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
export const BALL = 'varying vec3 o, n, v; void main(){ o = position; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
export const FACE = 'float face(vec3 n, vec3 v){ return clamp(abs(dot(normalize(n), normalize(v))), 0., 1.); }';
export const put = (scene, geo, vertexShader, fragmentShader, uniforms = {}, { order = 1, add = false, side = THREE.DoubleSide } = {}) => {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, k: { value: 0 }, ...uniforms }, vertexShader, fragmentShader, transparent: true, depthWrite: false, fog: false, side, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.visible = false; m.frustumCulled = false; m.layers.set(1); m.renderOrder = order; scene.add(m);
  m.show = (at, r, time, k) => { m.visible = k > 0.005 && r > 0.001; if (!m.visible) return false; if (at) m.position.copy(at); m.scale.setScalar(r); m.material.uniforms.time.value = time; m.material.uniforms.k.value = k; return true; };
  return m;
};
export const tint = (c = [1, 1, 1]) => ({ value: new THREE.Color(...c) });

// ---- bola Bijuudama: ungu-hitam berawan; hot 0..1 = urat lava dan inti menyala ----
const DAMA = `uniform float time, k, hot; varying vec3 o, n, v; ${NOISE} ${FACE}
  void main(){ float f = face(n, v), rim = 1. - f, c = skin(o, 3.2, time * .35), d = skin(o, 7., -time * .6);
    float crack = pow(1. - abs(skin(o, 4.6, time * .8) * 2. - 1.), 9.), fine = pow(1. - abs(d * 2. - 1.), 12.);
    vec3 col = mix(vec3(.006, .0, .008), vec3(.075, .006, .085), smoothstep(.3, .72, c)) + vec3(.4, .03, .55) * pow(rim, 3.) * (1. - .5 * hot);
    col += (vec3(1.7, .24, .01) * crack + vec3(1.3, .1, .02) * fine) * hot + mix(vec3(.9, .05, .01), vec3(1.6, .75, .12), pow(f, 5.)) * pow(f, 3.) * hot * (.35 + .4 * d) + vec3(1.2, .1, .02) * pow(rim, 2.5) * hot;
    gl_FragColor = vec4(col, smoothstep(0., .1, f) * k); }`;
export const AURA = `uniform float time, k; uniform vec3 tint; varying vec2 p; ${NOISE}
  void main(){ float r = length(p); if (r > 1.) discard; vec2 c = p / max(r, .001);
    float ray = pow(n2(c * 7. + time * 1.3), 3.) * 1.3 + pow(n2(c * 19. - time * 2.), 4.), fall = exp(-max(0., r - .3) * 5.) * smoothstep(1., .7, r);
    gl_FragColor = vec4(tint * (fall * .5 + ray * fall) * k, 1.); }`;
export const BEAM = `uniform float time, k; uniform vec3 tint; varying vec3 o, n, v; ${NOISE} ${FACE}
  void main(){ float f = face(n, v), a = atan(o.x, o.z), s = n2(vec2(a * 3., o.y * 30. - time * 26.)) * .6 + n2(vec2(a * 7., o.y * 70. - time * 44.)) * .4, tail = o.y + .5; // o.y: 0 = pangkal, 1 = bola
    gl_FragColor = vec4((tint * (.35 + s) + vec3(1., .75, .6) * pow(f, 5.) * .5 * tail) * pow(f, 1.4) * pow(tail, 4.) * k, 1.); }`;
export const RING = `uniform float time, k; uniform vec3 tint; varying vec2 p; ${NOISE}
  void main(){ float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard; float w = fbm(vec2(cos(a), sin(a)) * 5. + r * 6. - time * .6), b = smoothstep(.55, .82 + .1 * w, r) * smoothstep(1., .9, r);
    gl_FragColor = vec4(tint * b * (.35 + 1.1 * w) * k, 1.); }`;

// ---- ledakan raksasa: bola cahaya bertepi api, selubung bening bercoretan angin, cincin Saturnus, tiang cahaya ----
export const CORE = `uniform float time, k, own, fade; uniform vec3 tint; varying vec3 o, n, v; ${NOISE} ${FACE}
  void main(){ float f = face(n, v), c = skin(o, 3., time * .5), d = skin(o, 8., -time * .9);
    vec3 edge = tint, warm = mix(vec3(1.2, .46, .04), edge * 1.35 + .04, own), hot = mix(vec3(1.35, .82, .26), edge * .8 + vec3(.75, .6, .45), own);
    float heat = f + (c - .5) * .55, veil = smoothstep(fade - .12, fade + .12, .15 + .7 * c + .25 * d), vein = pow(1. - abs(d * 2. - 1.), 10.);
    vec3 col = mix(edge * .75, warm, smoothstep(.2, .6, heat)); col = mix(col, hot, smoothstep(.66, 1.1, heat)); col += (edge + .15) * vein * .7;
    if (own > 1.5) { col = mix(vec3(1.1, .12, .3), vec3(1.5, .34, .01), smoothstep(.05, .28, heat)); col = mix(col, vec3(1.35, .62, .04), smoothstep(.32, .62, heat)); col = mix(col, vec3(1.3, .98, .42), smoothstep(.66, 1.05, heat)) + vec3(.7, .2, .01) * vein * .6; } // inti kuning menyala, tepi jingga berpusar, bibir magenta (video gim)
    gl_FragColor = vec4(col, smoothstep(.0, .16, f + (d - .5) * .22) * veil * k); }`;
const SHELL = `uniform float time, k; uniform vec3 tint; varying vec3 o, n, v; ${NOISE} ${FACE}
  void main(){ float f = face(n, v), w = smoothstep(.55, .78, fbm(vec2(atan(o.z, o.x) * 2. + time * .5, o.y * 9. + sin(atan(o.z, o.x) * 3.) + time * .2)));
    gl_FragColor = vec4((tint * pow(1. - f, 4.) * .9 + vec3(.75, .7, .75) * w * pow(1. - f, 1.2) * .3) * k, 1.); }`;
const PILLAR = `uniform float time, k; uniform vec3 tint; varying vec3 o, n, v; ${NOISE} ${FACE}
  void main(){ float f = face(n, v), a = atan(o.x, o.z), s = n2(vec2(a * 4., o.y * 14. - time * 7.)); gl_FragColor = vec4((tint + vec3(.5, .35, .2) * f) * pow(f, 2.) * (.4 + .8 * s) * smoothstep(.5, .1, o.y) * k, 1.); }`;

// warna ledakan: api emas (bawaan) atau biru-putih (Bijuudama Kurama di anime, kubah di cakrawala)
const GOLD = { edge: [1.15, .2, .01], shell: [.9, .22, .1], rays: [1.2, .34, .04], belt: [1, .5, .22], pillar: [1.1, .3, .04], own: 0 }; export const TARE = { edge: [.12, .4, 1.2], shell: [.3, .6, 1.2], rays: [.3, .6, 1.3], belt: [.5, .75, 1.2], pillar: [.25, .55, 1.2], own: 1 }; export const AZURE = { edge: [.1, .26, 1.3], shell: [.2, .4, 1.2], rays: [.25, .45, 1.4], belt: [.45, .65, 1.25], pillar: [.2, .4, 1.2], own: 1 };
function makeNova(scene, camera, hue = GOLD) {
  const sphere = new THREE.SphereGeometry(1, 72, 48), col = hue.edge;
  const core = put(scene, sphere, BALL, CORE, { tint: tint(col), own: { value: hue.own }, fade: { value: -1 } }, { order: 2, side: THREE.FrontSide });
  const shell = put(scene, sphere, BALL, SHELL, { tint: tint(hue.shell) }, { order: 3, add: true }), rays = put(scene, new THREE.PlaneGeometry(2, 2), FLAT, AURA, { tint: tint(hue.rays) }, { order: 1, add: true });
  const belts = [0, 1].map(() => put(scene, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), FLAT, RING, { tint: tint(hue.belt) }, { order: 3, add: true }));
  const pillar = put(scene, new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), BALL, PILLAR, { tint: tint(hue.pillar) }, { order: 1, add: true }), all = [core, shell, rays, ...belts, pillar], P = new THREE.Vector3();
  return {
    update(at, R, t, time) { // t: detik sejak hantaman
      const star = smoothstep(t, 0, 0.12) * (1 - smoothstep(t, 0.3, 0.6)), g = Math.max(0, t - 0.22), grow = 1 - Math.exp(-g * 2.7), r = R * (0.05 * star + grow * (1 + 0.05 * g)), out = smoothstep(t, 3.1, 5.2);
      core.show(at, r * (1 + 0.012 * Math.sin(time * 37)), time, 1); core.material.uniforms.fade.value = lerp(-0.3, 1.25, out);
      shell.show(at, R * (0.4 + 1.55 * (1 - Math.exp(-g * 1.5))), time, smoothstep(g, 0, 0.3) * (1 - smoothstep(t, 2.6, 4.4)));
      if (rays.show(at, R * (1.2 + 2.6 * grow), time, 0.9 * star + 0.75 * Math.exp(-g * 0.8) * (g > 0 ? 1 : 0) * (1 - out))) rays.quaternion.copy(camera.quaternion);
      belts.forEach((m, i) => { const q = g - 0.35 - i * 0.55; if (m.show(at, R * (1.1 + 2.2 * (1 - Math.exp(-Math.max(0, q) * 1.1))), time, smoothstep(q, 0, 0.3) * (1 - smoothstep(q, 1.6, 3)))) m.rotation.set(0.16 * (i ? -1 : 1), time * 0.2, 0.1); });
      if (pillar.show(P.copy(at).setY(at.y + R * 3), 1, time, smoothstep(g, 0.2, 0.7) * (1 - smoothstep(t, 2.4, 3.8)))) pillar.scale.set(R * 0.42, R * 7, R * 0.42);
    },
    hide() { for (const m of all) m.visible = false; }
  };
}

// ---- pose ----
export const WIDE = { R: { a: [16, ANKLE, -1], kn: 0.6, ty: 0.6 }, L: { a: [16, ANKLE, 2], kn: 0.6, ty: 0.5 } };
export const both = (o, body) => pose({ ...body, R: { ...o, ...WIDE.R }, L: { ...o, ...WIDE.L } });
const CALL = both({ cu: 0.3, u: [0.8, -0.2, 0.45], f: [0.6, 0.5, 0.6], curl: 0.4 }, { hy: -10, bp: 0.1, sp: 0.12, np: -0.2 });
const BEAR = both({ cu: 0.6, u: [0.42, 0.88, 0.12], f: [0.12, 0.98, 0.1], curl: 0.3 }, { hy: -11, bp: -0.04, sp: -0.12, np: -0.3 }); // dua telapak memikul bola di atas kepala
const CRUSH = both({ cu: 0.5, u: [0.6, 0.72, 0.3], f: [-0.5, 0.82, 0.25], curl: 0.2 }, { hy: -13, bp: 0.02, sp: 0, np: -0.25 }); // memampatkan
const BACK = both({ cu: 0.5, u: [0.4, 0.8, -0.45], f: [0.1, 0.8, -0.6], curl: 0.2 }, { hy: -10, hz: -4, bp: -0.2, sp: -0.3, np: 0.1 });
const LAUNCH = pose({ hy: -11, hz: 6, bp: 0.42, sp: 0.3, np: -0.5, R: { cf: 0.4, u: [0.15, 0.12, 0.98], f: [0, 0, 1], curl: 0.05, a: [9, 9, -16], tp: 0.75, kn: 0.2 }, L: { cf: 0.4, u: [0.15, 0.12, 0.98], f: [0, 0, 1], curl: 0.05, a: [9, ANKLE, 15], kn: 0.3 } });
export const HOIST = pose({ hy: -12, sp: -0.08, np: -0.15, R: { cu: 0.6, u: [0.22, 0.95, 0.1], f: [0.06, 0.99, 0.05], curl: 0.1, ...WIDE.R }, L: { u: [0.62, -0.72, -0.3], f: [0.3, 0.15, 0.94], curl: 1.35, ...WIDE.L } });
export const SWING = pose({ hy: -10, hz: 5, bp: 0.36, by: 0.3, sp: 0.24, sy: 0.45, np: -0.35, ny: -0.4, R: { cf: 0.45, u: [0.15, 0.15, 0.98], f: [0.02, 0, 1], curl: 0.05, a: [8, 9, -17], tp: 0.75, kn: 0.2, ty: -0.6 }, L: { u: [0.7, -0.5, -0.5], f: [0.55, -0.55, -0.6], curl: 1.1, a: [8, ANKLE, 15], kn: 0.3 } });

// arah bidikan (relatif ke titik fokus) jadi titik sasaran. Bidikan ke tanah: jarak mendatarnya yang dijaga, kalau tidak bidikan curam mendarat di kaki sendiri
export const farAim = (target, host, near, far) => {
  if (host.prey) near = 0; // lawan terkunci (multiplayer): meledak tepat di badannya, sedekat apa pun
  if (target.y >= 0) { target.setLength(clamp(target.length(), near, far)).add(host.focus); return; }
  const flat = Math.hypot(target.x, target.z), k = clamp(flat, near, far) / Math.max(flat, 0.01);
  if (flat > near * 0.2) { target.x *= k; target.z *= k; } else target.set(Math.sin(host.heading), 0, Math.cos(host.heading)).multiplyScalar(near);
  target.add(host.focus); target.y = -1e9;
};
// tahan tombol: 100% saat bola penuh, naik rata sampai 1000% dalam FILL detik (3 detik); tidak ditahan: tetap 100%
export const FILL = 3, fillOf = charge => Math.min(1, charge / FILL);
// sasaran yang terlalu dekat untuk ledakan sebesar R digeser menjauh searah bidikan: Naruto tidak berdiri di dalamnya
export const standOff = (target, host, R, world) => { const x = target.x - host.x, z = target.z - host.z, d = Math.hypot(x, z); if (!host.prey && d < R && d > 0.01) { const low = target.y - world.heightAt(target.x, target.z) < 6; target.x = host.x + x / d * R; target.z = host.z + z / d * R; if (low) target.y = world.heightAt(target.x, target.z) + 0.6; } };
// bagian yang sama untuk semua jurus sekelas Bijuudama: tahan untuk mengisi, bidikan, ledakan
export function common(host, world, stage, code, T, { hue = GOLD, ready = () => host.gold && !host.ride } = {}) {
  const { scene, camera, heightAt, dust, weapons } = world, self = base(host, world, { code, ctrl: true }, T.go + T.done), v = () => new THREE.Vector3();
  self.h = stage.h; const h = self.h, nova = makeNova(scene, camera, hue), target = v(), P = v(), V = v(); let boom = null, scar = null;
  Object.assign(self, { target, held: false, charge: 0, loop: null });
  self.power = () => 1 + 1.6 * fillOf(self.charge); /* pengali ledakan */ self.swell = () => 1 + 0.9 * fillOf(self.charge); // pengali bola
  self.hum = kind => { self.loop?.stop(0.7); self.loop = kind ? world.audio()?.hold(kind) ?? null : null; }; // suara mengisi: menyambung terus dari bola terbentuk sampai dilempar
  const begin = self.begin; self.begin = () => { const ok = begin(); if (ok) self.reaimed = false; return ok; };
  self.press = () => { if (ready()) { self.held = true; self.start(); } }; self.release = () => { self.held = false; };
  self.tick = dt => { const filling = self.held && self.t >= T.full && self.t < T.full + 0.1; if (filling) { self.charge += dt; self.loop?.level(fillOf(self.charge)); } if (!self.reaimed && self.t >= T.full + 0.12 && self.phase === 'on') { self.reaimed = true; self.aim(self.R); } /* bidikan yang dipakai: yang terakhir, saat tombol dilepas */ const before = self.t; self.t += filling ? 0 : dt * (self.t < T.go - 0.1 ? 0.76 : 1); /* ancang-ancang lebih berat, lemparannya tetap cepat */ return x => before < x && self.t >= x; };
  self.aim = R => { // cukup jauh supaya Naruto tidak di dalam ledakannya sendiri
    self.R = R;
    target.copy(host.target).sub(host.focus); if (target.lengthSq() < 1) target.set(Math.sin(host.heading), 0, Math.cos(host.heading)).multiplyScalar(80);
    self.sunward = towardSun(world, target); farAim(target, host, R * 1.6, world.range()); target.y = Math.max(target.y, heightAt(target.x, target.z) + h * 0.4);
  };
  self.face = dt => { const a = Math.atan2(target.x - host.x, target.z - host.z) - host.heading; host.heading += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-6 * dt)); };
  self.block = from => { V.copy(target).sub(from); for (let i = 4, n = Math.ceil(V.length() / 2); i <= n; i++) { P.copy(from).addScaledVector(V, i / n); if (world.solid(P.x, P.z) > P.y) { target.copy(P); self.sunward = false; return; } } }; // gedung atau bukit di jalurnya kena lebih dulu
  self.explode = (size, giant = false) => { // giant: ukurannya mutlak, tidak dibatasi jarak (kamera adegannya sendiri yang menjauh)
    if (self.sunward) world.sun.hit();
    const ground = world.solid(target.x, target.z), low = target.y - ground < 5 * h, away = Math.hypot(target.x - host.x, target.z - host.z), R = giant ? size : Math.min(size * clamp(away / 120, 1, 4), Math.max(5 * h, away / 1.2)); // sasaran jauh: ledakannya dibesarkan supaya tetap menjulang
    boom = { age: 0, giant, at: target.clone().setY(low ? ground + (giant ? 0.12 : 0.28) * R : target.y), ground, low, R, due: 0, puff: 0 }; const a = world.audio(); a?.play('damaBumi', { volume: 1.7, wet: 0.3 }); if (hue !== TARE) a?.play('damaLedak', { volume: 1.8 }); a?.play('gemuruh', { volume: 1.2, rate: 0.75, wet: 0.5 });
    world.shake(16); world.flash(0.35); world.blast?.(target.x, target.z, R * 2, 1.6, target.y);
    a?.play('nuclear', { volume: 2.2, rate: 0.85, wet: 0.5 }); a?.play('massive', { volume: 2, rate: 0.5, wet: 0.6 }); a?.play('bassDrop', { volume: 3, rate: 0.8, wet: 0.4 }); a?.play('massive', { volume: 1.6, rate: 0.8, delay: 0.55, wet: 0.6 });
    if (low && Math.abs(ground - heightAt(target.x, target.z)) < 1) { scar = SCARS.find(s => s.depth === 0) ?? SCARS.reduce((p, q) => p.heat < q.heat ? p : q); Object.assign(scar, { ax: target.x, az: target.z, bx: target.x, bz: target.z + 0.01, width: Math.min(R * 1.3, 420), depth: 0, heat: 0.7 }); }
    for (const b of weapons.barrels ?? []) if (!b.dead && !b.fuse && Math.hypot(b.x - target.x, b.z - target.z) < R * 2.2) b.fuse = rnd(0.05, 0.8);
  };
  const wall = (r, n, speed, size, life) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, x = boom.at.x + Math.cos(a) * r, z = boom.at.z + Math.sin(a) * r, y = world.solid(x, z); if (Math.hypot(x - host.x, z - host.z) < 11 * h + size * 3) continue; /* jangan menggulung menutupi Naruto dan kamera */ stage.dust.emit(P.set(x, y + size * rnd(0, 0.9), z), V.set(Math.cos(a) * speed, rnd(0.15, 0.6) * speed, Math.sin(a) * speed), life * rnd(0.7, 1.2), size * rnd(0.4, 1.2)); } };
  self.endBlast = () => { if (!boom) return; boom = null; scar = null; nova.hide(); if (!host.skill?.busy) Object.assign(world.screen, { dim: 0, chroma: 0, vignette: 0 }); };
  self.updateBlast = (dt, time) => {
    if (!boom) return; const b = boom, t = b.age += b.giant ? dt * 0.7 : dt, R = b.R; nova.update(b.at, R, t, time);
    if (scar) { scar.depth = Math.min(R * 0.2, 60, scar.depth + dt * R * 0.16); scar.heat = Math.max(0, scar.heat - dt * 0.05); syncScars(); }
    if (t > 0.2 && t < 3) { world.shake(6.5 - 1.6 * t); if ((b.due -= dt) <= 0) { b.due = 0.4; world.blast?.(b.at.x, b.at.z, R * (1.3 + 0.6 * t), 1.4, b.at.y); } }
    if (b.low && t > 0.25 && t < 3 && (b.puff -= dt) <= 0) { b.puff = 0.09; wall(R * (0.8 + 0.3 * t), 20, R * rnd(0.12, 0.3), R * 0.085, 2.1); } // dinding debu bergulung keluar
    const s = world.screen, k = 1 - smoothstep(t, 2.2, 4.5); s.dim = Math.max(self.busy ? s.dim ?? 0 : 0, (b.giant ? 0.78 : 0.6) * smoothstep(t, 0.05, 0.4) * k); s.chroma = 1.6 * Math.exp(-t * 1.6); s.vignette = 0.35 * k; // langit menggelap, siluet di depan cahaya
    if (t > 5.4) self.endBlast();
  };
  const kill = self.kill; self.kill = () => { kill(); self.stopped(); self.endBlast(); };
  self.shotAt = (at, d, a, y, aim, fov, id, ahead = 0) => { const eye = V.copy(at).addScaledVector(self.F, Math.cos(a) * d * h).addScaledVector(self.L, Math.sin(a) * d * h).setY(at.y + y * h); self.shot(eye, P.copy(at).addScaledVector(self.F, ahead * h).setY(at.y + aim * h), fov, id); }; // at: titik pusat, ukuran dalam tinggi badan Naruto; ahead: tatapan digeser ke arah sasaran
  self.shotFront = (d, a, y, aim, fov, id) => { const at = self.feet, eye = V.copy(at).addScaledVector(self.F, Math.cos(a) * d * h).addScaledVector(self.L, Math.sin(a) * d * h).setY(at.y + y * h); self.shot(eye, P.copy(at).setY(at.y + aim * h), fov, id); };
  return self;
}
// ---- kelopak chakra (Kurama memadatkan Bijuudama di anime): butir lonjong biru dan merah tua melayang melengkung ke bola, kepala tumpul di depan, ekor meruncing ----
const petalGeo = (() => { const g = new THREE.SphereGeometry(1, 12, 10).rotateX(Math.PI / 2), at = g.attributes.position; for (let i = 0; i < at.count; i++) { const z = at.getZ(i), w = 0.34 * (z < 0 ? Math.pow(1 + z, 0.75) : 1) + 0.02; at.setXYZ(i, at.getX(i) * w, at.getY(i) * w, z < 0 ? z * 1.5 : z * 0.55); } g.computeVertexNormals(); return g; })();
// sapuan angin pucat yang tersedot berpusar ke mulut: bidang menghadap kamera, coretan tipis terputus-putus
const WISPS = `uniform float time, k; varying vec2 p; ${NOISE}
  void main(){ float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard; float v = 0.; // tiga lapis coretan melengkung, makin dekat makin cepat
    for (int i = 0; i < 3; i++) { float f = float(i), q = (a + 1.5 * log(r + .08) * (f == 1. ? .7 : 1.) + f * 2.1) / 6.2831853 * (7. + 2. * f), id = floor(q), u = fract(q) - .5, h = h2(vec2(id, f)), run = fract(log(r + .05) * .9 + time * (.55 + .35 * h) + h * 7.); v += smoothstep(.16 * (1. - run) + .02, 0., abs(u + .18 * sin(r * 9. + h * 6.))) * smoothstep(0., .25, run) * smoothstep(1., .5, run) * step(.35, h); }
    gl_FragColor = vec4(vec3(.86, .9, .98), clamp(v, 0., 1.) * smoothstep(1., .7, r) * smoothstep(.2, .4, r) * k * .55); }`;
const EMBER = [[1.5, 0.4, 0.03], [1.35, 0.7, 0.12], [1.4, 0.24, 0.02]], MAW = [[0.08, 0.36, 1.5], [0.42, 0.02, 0.02], [0.1, 0.42, 1.6]];
// Kurama menyalurkan chakranya ke bola: kelopak keemasan dari ujung ekor, biru dan merah tua dari mulut
export function makeFeed(world, color = null, N = 170) {
  const v = () => new THREE.Vector3(), A = v(), B = v(), P = v(), P2 = v(), S = v(), J = v(), src = Array.from({ length: 10 }, v), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), hue = new THREE.Color(); let last = 0;
  const mesh = new THREE.InstancedMesh(petalGeo, new THREE.MeshBasicMaterial({ fog: false }), N); mesh.visible = false; mesh.frustumCulled = false; mesh.layers.set(1); world.scene.add(mesh);
  const bits = Array.from({ length: N }, (_, i) => { const from = i % 5 < 2 ? 9 : i % 9; mesh.setColorAt(i, hue.setRGB(...(color ? color.map(c => c * rnd(0.7, 1.2)) : (from === 9 ? MAW : EMBER)[i % 3]))); return { from, p: Math.random(), s: rnd(0.55, 1.1), size: rnd(0.55, 1.25), d: v().randomDirection(), turn: rnd(-1, 1) }; });
  const halo = put(world.scene, new THREE.PlaneGeometry(2, 2), FLAT, AURA, { tint: tint([1.3, 0.34, 0.03]) }, { order: 1, add: true }), wisps = put(world.scene, new THREE.PlaneGeometry(2, 2), FLAT, WISPS, {}, { order: 4 });
  // lintasan: keluar dari sumber, menggembung ke arahnya sendiri, lalu masuk ke permukaan bola sambil berputar
  const path = (o, u, at, radius, out) => { const a = src[o.from], d = a.distanceTo(at), e = 1 - u; B.copy(o.d).applyAxisAngle(UP, o.turn * 2.4 * u); return out.copy(a).multiplyScalar(e * e).addScaledVector(A.copy(a).lerp(at, 0.5).addScaledVector(o.d, 0.32 * d + 0.5 * radius).addScaledVector(UP, 0.12 * d), 2 * e * u).addScaledVector(A.copy(at).addScaledVector(B, radius * 0.88), u * u); };
  const run = (at, radius, time, k, size) => {
    const dt = Math.min(0.05, Math.max(0, time - last)); last = time; mesh.visible = k > 0.01; if (!mesh.visible) return;
    bits.forEach((o, i) => { o.p += dt * o.s * (0.55 + 0.75 * o.p); if (o.p > 1) { o.p -= 1; o.d.randomDirection(); o.turn = rnd(-1, 1); } path(o, o.p, at, radius, P); path(o, Math.min(1, o.p + 0.02), at, radius, P2); P2.sub(P); if (P2.lengthSq() > 1e-9) Q.setFromUnitVectors(FORE, P2.normalize()); const g = size * o.size * k * smoothstep(o.p, 0, 0.12) * (1 - 0.55 * smoothstep(o.p, 0.7, 1)); mesh.setMatrixAt(i, M.compose(P, Q, S.set(g, g, g * (1 + 0.5 * o.p)))); }); mesh.instanceMatrix.needsUpdate = true;
  };
  return {
    show(ride, at, radius, time, k) {
      for (let i = 0; i < 9; i++) ride.body.tail(i, src[i]); ride.body.muzzle(src[9], J); run(at, radius, time, k, 0.02 * ride.S);
      if (halo.show(at, radius * 2.7, time, 0.75 * k)) halo.quaternion.copy(world.camera.quaternion); if (wisps.show(src[9], 0.24 * ride.S, time, k)) wisps.quaternion.copy(world.camera.quaternion);
    },
    link(from, to, wide, time, k) { for (const p of src) p.copy(from); run(to, wide, time, k, 0.16 * wide); }, // dari telapak Naruto ke satu titik
    breath(at, size, time, k) { if (wisps.show(at, size, time, k)) wisps.quaternion.copy(world.camera.quaternion); }, // angin tersedot ke mulut selama Bijuudama memadat
    hide() { mesh.visible = halo.visible = wisps.visible = false; }
  };
}

export const stirSand = (self, world, h, dt, force) => { for (let i = Math.floor(dt * 80 * force + Math.random()); i > 0; i--) { const a = Math.random() * 6.28, d = h * rnd(0.7, 4), x = self.feet.x + Math.cos(a) * d, z = self.feet.z + Math.sin(a) * d, y = world.heightAt(x, z) + 0.15; world.dust.emit(new THREE.Vector3(x, y, z), new THREE.Vector3(-Math.sin(a) * 11 - Math.cos(a) * 5, rnd(0.6, 4), Math.cos(a) * 11 - Math.sin(a) * 5), rnd(0.8, 1.7), rnd(0.6, 1.9), 0.35 * (0.4 + force), y); } };

// ---- bola Bijuudama lengkap: butiran chakra tersedot, bola, petir, lalu ekor sinar dan cincin saat terbang. Dipakai Naruto, Kurama, dan Kurama Biju ----
export const RED = { fly: [1.3, .16, .1], beam: [1.3, .08, .35], ring: [1.3, .3, .2] };
export const VIOLET = { fly: [.6, .12, 1.3], beam: [.55, .1, 1.4], ring: [.55, .35, 1.3] };
export function makeDama(world, h, color = RED, N_ORB = 190) {
  const { scene, camera, heightAt } = world, v = () => new THREE.Vector3(), P = v(), V = v(), N = v(), S = v(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), from = v(), dir = v(); let due = 0, passed = 0;
  const ball = put(scene, new THREE.SphereGeometry(1, 64, 40), BALL, DAMA, { hot: { value: 0 } }, { order: 3, side: THREE.FrontSide }), aura = put(scene, new THREE.PlaneGeometry(2, 2), FLAT, AURA, { tint: tint() }, { order: 2, add: true });
  const beam = put(scene, new THREE.CylinderGeometry(1, 0.5, 1, 32, 1, true), BALL, BEAM, { tint: tint(color.beam) }, { order: 2, add: true }), rings = Array.from({ length: 6 }, () => put(scene, new THREE.PlaneGeometry(2, 2), FLAT, RING, { tint: tint(color.ring) }, { order: 3, add: true })), bolt = makeBoltMesh(scene, [4.5, 0.7, 6]);
  // butiran chakra: biru (positif) dan merah (negatif), tersedot memutar ke bola
  const orbs = new THREE.InstancedMesh(petalGeo, new THREE.MeshBasicMaterial({ fog: false }), N_ORB), P2 = v(), orb = Array.from({ length: N_ORB }, (_, i) => ({ d: v().randomDirection(), p: Math.random(), s: rnd(0.45, 1), r: rnd(0.03, 0.075), red: i % 5 < 2 }));
  orb.forEach((o, i) => { if (o.d.y < -0.15) o.d.y *= -1; orbs.setColorAt(i, new THREE.Color(...(o.red ? [0.75, 0.03, 0.03] : [0.08, 0.4, 1.6]))); }); orbs.visible = false; orbs.frustumCulled = false; orbs.layers.set(1); scene.add(orbs);
  const self = {
    hide() { for (const m of [ball, aura, beam, ...rings, orbs, bolt]) m.visible = false; for (const m of rings) m.born = 0; },
    // k: kekuatan aura, hot: 0 ungu-hitam .. 1 berurat lava, pull: butiran chakra, reach: jangkauan butiran (m), floor: tinggi tanah
    show(dt, time, at, radius, { k = 1, hot = 0, flying = false, pull = 0, quick = 0, reach = 5 * h, size = h, floor = -1e9 } = {}) {
      ball.show(at, radius, time, 1); ball.material.uniforms.hot.value = hot;
      if (aura.show(at, radius * (2.6 + 0.8 * hot), time, (0.55 + 0.6 * hot) * k)) { aura.quaternion.copy(camera.quaternion); aura.material.uniforms.tint.value.setRGB(...(flying ? color.fly : [lerp(0.4, 1.3, hot), lerp(0.06, 0.16, hot), lerp(1.1, 0.12, hot)])); }
      orbs.visible = pull > 0.01; if (!orbs.visible) return;
      orb.forEach((o, i) => { // makin dekat makin cepat, memutar mengitari bola
        o.p += dt * o.s * (0.32 + 0.5 * o.p + 0.2 * quick); if (o.p > 1) { o.p = 0; o.d.randomDirection(); if (o.d.y < -0.15) o.d.y *= -1; }
        const far = (1 - o.p) ** 1.4; P.copy(o.d).applyAxisAngle(UP, 3.2 * o.p + time * 0.3).multiplyScalar(radius * 0.85 + far * reach); P2.crossVectors(UP, P).multiplyScalar(1.6).addScaledVector(P, -1.5).normalize(); Q.setFromUnitVectors(FORE, P2); P.add(at); P.y = Math.max(P.y, floor); orbs.setMatrixAt(i, M.compose(P, Q, S.setScalar(size * o.r * pull * smoothstep(o.p, 0, 0.12) * (0.55 + 0.45 * far))));
      }); orbs.instanceMatrix.needsUpdate = true;
    },
    spark(dt, at, radius, hot, feet) { // petir ungu di sekeliling bola, sesekali menyambar tanah
      if ((due -= dt) > 0) return; due = 0.05; const out = [], w = Math.max(h * 0.012, radius * 0.016);
      for (let i = 0; i < 3 + Math.round(4 * hot); i++) { V.randomDirection(); N.randomDirection(); ribbon(jagged(P.copy(at).addScaledVector(V, radius), v().copy(at).addScaledVector(V.add(N.multiplyScalar(0.9)).normalize(), radius * rnd(1.15, 1.9)), radius * 0.35, 4), w, camera, out); }
      if (Math.random() < 0.4) { const q = Math.random() * 6.28, d = Math.max(h * 1.6, radius * 1.7); P.set(feet.x + Math.cos(q) * d, 0, feet.z + Math.sin(q) * d); P.y = heightAt(P.x, P.z); ribbon(jagged(v().copy(at).addScaledVector(UP, -radius * 0.8), P, d * 0.25, 5), w * 1.15, camera, out); }
      bolt.set(out); bolt.visible = true;
    },
    quiet() { bolt.visible = false; },
    shoot(a, d) { from.copy(a); dir.copy(d); passed = 0; for (const m of rings) m.born = 0; },
    fly(time, at, radius, u, after) { // u: 0..1 perjalanan, after: ekor sinar memudar setelah hantaman
      if (u < 1 && u > passed / rings.length) { const m = rings[passed++]; m.born = time; m.at = at.clone(); m.big = radius; m.quaternion.setFromUnitVectors(FORE, dir); }
      if (beam.show(P.copy(from).add(at).multiplyScalar(0.5), 1, time, after)) { const w = radius * 0.62 * (0.4 + 0.6 * after); beam.quaternion.setFromUnitVectors(UP, dir); beam.scale.set(w, Math.max(0.1, from.distanceTo(at)), w); }
      for (const m of rings) if (m.born) { const q = (time - m.born) / 0.9; if (q >= 1 || !m.show(m.at, Math.max(h, m.big * 1.2) * (1 + 3.4 * Math.sqrt(q)), time, (1 - q) ** 1.5)) { m.born = 0; m.visible = false; } }
    },
    gone() { ball.visible = aura.visible = orbs.visible = bolt.visible = false; }
  };
  return self;
}
