// Panggil petir (tahan Shift + klik kanan, atau tombol Petir di HP):
//   ditahan   Mjolnir diangkat tinggi; petir dari langit dan dari segala arah tersedot ke palu, cahaya turun dari atas, lingkaran bidik membesar di tanah
//   dilepas   gerakan melempar tanpa melepas palu: seluruh petirnya dimuntahkan ke lingkaran bidik (tebal dan tipis), bisa diarahkan selama menyala
//   mode All Father: lebih lebar, lebih lama, gelombang sambaran menjalar keluar dan rentetan ledakan
import * as THREE from 'three';
import { pose, blend, C, ANKLE } from './rig.js';
import { makeParticles } from './fx.js';
import { jagged, ribbon, makeBoltMesh } from './lightning.js';
import { SCARS, syncScars } from './world.js';
import { base, crackle, towardSun, WINDUP, RELEASE, GRIP } from './thor.js';
import { AURA_VERT, AURA_FRAG } from './ssb.js';
import { makeGroundAura, limbsOf, wrap } from './aura.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0), STAND = pose();
const CAST = { raise: 0.45, wind: 0.66, go: 0.82, hold: 0.95, done: 1.6 }, FULL = 5; // detik; FULL = ditahan sampai penuh
const RAISE = pose({ hy: -3.5, hz: 0, bp: -0.06, sp: -0.16, sr: 0.08, np: -0.35, R: { cu: 0.6, u: [0.16, 0.98, 0.08], f: [0.03, 1, 0.04], curl: 1.35, a: [9.5, ANKLE, -4], kn: 0.25, ty: 0.35 }, L: { cu: 0.1, u: [0.72, -0.66, -0.1], f: [0.55, -0.7, 0.4], curl: 1.3, a: [9.5, ANKLE, 6], kn: 0.25, ty: 0.25 } });
const POINT = RELEASE.slice(); POINT[C.curlR] = 1.35; // seperti melempar, tapi palunya tetap digenggam

export function makeStormcall(host, world) {
  const { camera, heightAt, weapons, dust, scene } = world, hammer = host.hammer;
  const self = base(host, world, { code: 'MjolnirStorm' }, CAST.done), { h } = self;
  const bolts = makeBoltMesh(scene, [0, 0, 0]), limbs = limbsOf(host.rig);
  const sparks = makeParticles({ max: 1600, color: 0xbfdcff, drag: 0.1, fire: true }); scene.add(sparks.mesh);

  // cahaya yang turun dari langit ke palu, dan pilar di titik sasaran
  const gold = { value: 0 }, frag = 'uniform float gold;' + AURA_FRAG.slice(0, AURA_FRAG.lastIndexOf('}')) + 'gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.bgr * vec3(1., 1.05, .3), gold); }';
  const beam = (top, bottom) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, 1, 56, 36, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, vertexShader: AURA_VERT, fragmentShader: frag,
      uniforms: { gold, time: { value: 0 }, power: { value: 0 }, flare: { value: 1 }, white: { value: 0.5 }, tint: { value: new THREE.Color(0.05, 0.5, 2.3) } } }));
    m.visible = false; m.frustumCulled = false; m.layers.set(1); scene.add(m); return m;
  };
  const funnel = beam(1.5, 0.3), pillar = beam(0.8, 1), wall = beam(1, 1); // wall: tirai cahaya rendah di tepi lingkaran bidik, supaya terlihat walau kameranya rendah

  // lingkaran bidik: menempel di permukaan (tanah atau atap) di bawah kursor
  const spot = { x: 0, y: 0, z: 0, hip: host.hip, scale: host.scale };
  const circle = makeGroundAura(spot, { scene, heightAt: (x, z) => { const y = world.solid(x, z); return Math.abs(y - spot.y) < 2 * h ? y : spot.y; } }, { tint: [0.4, 1.2, 3], runes: true });

  const P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), at = new THREE.Vector3();
  let held = 0, power = 0, go = false, spent = 0, length = 1, fired = false, radius = 0, due = 0, stormDue = 0, clapDue = 0, blastDue = 0, waveN = 0, buzz = null, scar = null, parkedAt = 0;
  const far = () => hammer.gold > 0.5 ? 1 : 0; // mode All Father

  self.start = () => {
    if (!self.begin()) return;
    held = power = spent = waveN = 0; go = fired = false; clapDue = 1; scar = null; parkedAt = -1; hammer.sfx.hit('grab', 0.4);
    buzz = world.audio()?.play('crackle', { volume: 0.4, rate: 1, loop: true }) ?? null; self.peal(6, 1.3);
  };
  self.release = () => { if (self.phase === 'on') go = true; };
  self.stopped = () => { buzz?.stop(0.4); buzz = null; bolts.visible = funnel.visible = pillar.visible = wall.visible = false; };
  const kill = self.kill; self.kill = () => { kill(); self.stopped(); circle.kill(); sparks.update(1e9); };
  self.hud = () => fired ? 'PETIR MJOLNIR DILEPAS! · arahkan dengan kursor' : `MENARIK PETIR · tenaga ${Math.round(power * 100)}% · lepas: muntahkan ke lingkaran`;

  self.pose = (want, dt, time) => {
    const out = self.drive(want, [[CAST.raise, RAISE], [CAST.wind, WINDUP], [CAST.go + 0.02, POINT], [CAST.hold + 0.1, POINT], [CAST.done, STAND]], dt, self.air);
    if (!out) return;
    const on = self.phase === 'on', shake = on ? fired ? (spent < length ? 1 : 0) : power : 0;
    out[C.hy] += 0.5 * shake * Math.sin(time * 43); out[C.sr] += 0.02 * shake * Math.sin(time * 39); out[C.fyR] += 0.03 * shake * Math.sin(time * 51); // badan bergetar menahan petir
    self.stiff = !on ? 1 : self.t > CAST.raise && self.t < CAST.hold ? 4.2 : 1.7;
    blend(want, want, out, self.enter);
  };

  // sasaran mengikuti kursor, dibatasi jaraknya; kursor ke langit = jatuh di tanah pada arah itu
  const steer = dt => {
    V.copy(host.target).sub(host.focus); if (V.lengthSq() < 1) V.copy(self.F).multiplyScalar(40);
    const flat = Math.hypot(V.x, V.z) || 1, d = clamp(flat, 3 * h, 170 * world.reach()), x = host.x + V.x / flat * d, z = host.z + V.z / flat * d, k = parkedAt < 0 ? 1 : 1 - Math.exp(-(fired ? 4 : 16) * dt);
    parkedAt = 0; spot.x += (x - spot.x) * k; spot.z += (z - spot.z) * k; spot.y = world.solid(spot.x, spot.z); at.set(spot.x, spot.y, spot.z);
  };
  const inside = (out, r) => { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r; out.set(spot.x + Math.cos(a) * d, 0, spot.z + Math.sin(a) * d); out.y = world.solid(out.x, out.z); return out; };

  const discharge = () => {
    if (towardSun(world, N.copy(host.target).sub(host.focus))) world.sun.hit(); // dibidikkan ke matahari/bulan: petirnya ikut menghantamnya
    const k = power, G = far(); fired = true; spent = 0; length = (0.8 + 1.5 * k) * (1 + 0.5 * G);
    hammer.sfx.hit('smash', 0.8); hammer.sfx.hit('strike', 0.7); self.boom(0.6 + 0.3 * k); self.clap(0.4 + 0.3 * k); self.whoosh(1.2); buzz?.level(2.4);
    host.kick({ hz: 34, sp: 3.5 }); world.flash(0.14 + 0.2 * k); world.shake(3 + 6 * k + 4 * G);
    weapons.explode(P.copy(at), 1.2 + 2.4 * k + G); world.blast?.(at.x, at.z, (60 + 200 * k) * (1 + G), 0.8 + 0.5 * k);
    if (k > 0.5) world.beam?.(host.x, host.z, at.x, at.z, 6 * k, 0.5 * k);
    host.strikes.add({ x: at.x, z: at.z, power: 1.4 + 1.3 * k, life: 0.7, mute: true });
    if (Math.abs(spot.y - heightAt(spot.x, spot.z)) < 1) { scar = SCARS.find(s => s.depth === 0) ?? SCARS.reduce((a, b) => a.heat < b.heat ? a : b); Object.assign(scar, { ax: at.x, az: at.z, bx: at.x, bz: at.z + 0.01, width: radius * 0.6, depth: 0, heat: 0.35 }); }
    for (let i = 0; i < 60 + 120 * k; i++) { const a = Math.random() * 6.28, s = rnd(6, 16 + 20 * k); dust.emit(P.set(at.x, at.y + 0.3, at.z), V.set(Math.cos(a) * s, rnd(1, 9), Math.sin(a) * s), rnd(1, 2.6), rnd(1, 3.4), 0.4, at.y); }
  };

  const drawCharge = out => {
    const k = power, G = far(), head = hammer.head;
    for (let i = 0, n = 1 + Math.round(k * (6 + 6 * G)); i < n; i++) { // dari langit: sebagian tebal, sisanya benang tipis
      const a = Math.random() * 6.28, r = h * rnd(1, 7), thick = i % 3 === 0, pts = jagged(P.set(head.x + Math.cos(a) * r, head.y + h * rnd(9, 16), head.z + Math.sin(a) * r).clone(), head.clone(), h * 1.4, 6);
      ribbon(pts, h * (thick ? rnd(0.02, 0.03) + 0.03 * k * (1 + 0.5 * G) : rnd(0.006, 0.014)), camera, out);
      if (thick) for (const j of [20, 40]) ribbon(jagged(pts[j], pts[j].clone().add(V.set(rnd(-1, 1), rnd(-0.8, 0.1), rnd(-1, 1)).multiplyScalar(h * 1.8)), h * 0.4, 4), h * 0.01, camera, out);
    }
    for (let i = 0, n = 2 + Math.round(k * (9 + 10 * G)); i < n; i++) { // dari mana-mana: samping, belakang, dan tanah
      V.set(rnd(-1, 1), rnd(-0.5, 0.7), rnd(-1, 1)).normalize().multiplyScalar(h * rnd(1.5, 3 + 5 * k)); P.copy(head).add(V); P.y = Math.max(P.y, heightAt(P.x, P.z) + 0.04 * h);
      ribbon(jagged(P.clone(), head.clone(), V.length() * 0.16, 5), h * (i % 4 ? rnd(0.004, 0.009) : 0.012 + 0.01 * k), camera, out);
    }
    crackle(out, head, h * (0.15 + 0.3 * k), 2 + Math.round(3 * k), h * 0.007, camera);
    for (const l of limbs) if (Math.random() < 0.5 * smoothstep(k, 0.25, 0.9)) wrap(out, l, h * 0.005, h, camera);
  };
  const drawBlast = (out, f) => { // f = 1 penuh, mereda ke 0 di ujung
    const k = power, G = far(), head = hammer.head, d = head.distanceTo(at), w = h * (0.045 + 0.075 * k) * (1 + 0.25 * G) * f, size = Math.max(1, d / (14 * h)) ** 0.5; // sasaran jauh: pitanya dilebarkan supaya tetap terasa tebal
    for (let i = 0, n = 2 + Math.round(3 * k + 2 * G); i < n; i++) { // batang utama yang tebal, bercabang
      const end = inside(new THREE.Vector3(), radius * 0.45), pts = jagged(head.clone(), end, d * 0.07, 6); ribbon(pts.slice().reverse(), w * size * rnd(0.6, 1.1), camera, out); // pangkal tebalnya di sasaran, menipis ke palu
      for (const j of [16, 30, 44, 54]) if (Math.random() < 0.7) ribbon(jagged(pts[j], inside(P, radius * 1.3).clone(), d * 0.06, 5), w * 0.25 * size, camera, out);
    }
    for (let i = 0, n = 6 + Math.round(12 * k + 8 * G); i < n; i++) ribbon(jagged(head.clone(), inside(new THREE.Vector3(), radius * 1.2), d * rnd(0.1, 0.2), 5), h * rnd(0.006, 0.016) * size * f, camera, out); // selubung benang tipis
    for (let i = 0, n = 5 + Math.round(8 * k + 5 * G); i < n; i++) { // menjalar di tanah keluar lingkaran
      let a = Math.random() * 6.28, x = spot.x, z = spot.z; const step = radius * rnd(0.2, 0.36), pts = [new THREE.Vector3(x, spot.y + 0.08 * h, z)];
      for (let j = 0; j < 7; j++) { a += rnd(-0.5, 0.5); x += Math.cos(a) * step; z += Math.sin(a) * step; pts.push(new THREE.Vector3(x, world.solid(x, z) + 0.08 * h, z)); }
      ribbon(pts.flatMap((p, j) => j < 7 ? jagged(p, pts[j + 1], step * 0.2, 2).slice(0, -1) : [p]), h * (i % 3 ? 0.012 : 0.035) * size * f, camera, out);
    }
    crackle(out, head, h * 0.35, 3, h * 0.007, camera);
  };

  self.update = (dt, time) => {
    self.frameOf(); sparks.update(time); hammer.paint(sparks.mesh.material.uniforms.color.value, 0.6, 0.8, 1); gold.value = hammer.gold;
    const on = self.phase === 'on', { F, L, palm } = self;
    hammer.paint(circle.mesh.material.uniforms.tint.value, 0.4, 1.2, 3);
    if (!on) { circle.update(dt, 0, radius); if (scar) { scar = null; } if (bolts.visible) self.stopped(); return; }
    const before = self.t, G = far(); self.t = Math.min(self.t + dt, !go ? CAST.raise : fired && spent < length ? CAST.hold : 99); const t = self.t; held += dt;
    if (!go) power = smoothstep(held, 0.25, FULL);
    const k = power, blasting = fired && spent < length;
    if (!fired || blasting) steer(dt);
    radius = h * (2.2 + 4.2 * k) * (1 + 0.8 * G) * clamp(Math.sqrt(Math.hypot(spot.x - host.x, spot.z - host.z) / (12 * h)), 1, 2.2); // jauh = lebih besar, supaya tetap terbaca
    circle.update(dt, fired ? blasting ? 1.8 : 0 : 1.1 + 0.9 * k, radius, 1 + 3 * k + (fired ? 4 : 0));
    const a = Math.atan2(spot.x - host.x, spot.z - host.z) - host.heading; host.heading += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-7 * dt));

    // palu: tegak di atas kepala, lalu mengikuti ayunan lengan sampai menunjuk sasaran, akhirnya kembali ke genggaman biasa
    host.rig.R.fore.getWorldPosition(N); V.copy(palm).sub(N).normalize().lerp(UP, go ? 0 : 0.8).normalize(); if (fired && blasting) V.lerp(N.copy(at).sub(palm).normalize(), 0.7).normalize();
    hammer.grip = GRIP; hammer.place(palm, V, L, GRIP, smoothstep(held, 0.05, 0.4) * (1 - smoothstep(t, CAST.hold + 0.15, CAST.done - 0.05)));
    if (t > CAST.raise && t < CAST.hold) hammer.streak(0.22); hammer.trail(dt, [0.2, 0.3, 0.55], 0.16);
    if (before < CAST.go && t >= CAST.go) discharge();

    host.eyes.want = 1; hammer.charge = Math.max(hammer.charge, fired ? (blasting ? 1 : 0) : 0.3 + 0.7 * k);
    if (!fired) {
      hammer.sfx.use('fly', 0.3 + 0.6 * k); buzz?.level(0.4 + 1.8 * k); world.shake(0.6 * k * k);
      if ((clapDue -= dt) <= 0) { clapDue = lerp(1.6, 0.8, k); self.clap(0.18 + 0.2 * k, rnd(0.9, 1.2), 1.6); world.flash(0.04 + 0.05 * k); }
      for (let i = Math.floor(dt * (40 + 260 * k * (1 + G)) + Math.random()); i > 0; i--) { // percikan tersedot ke palu
        V.set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize().multiplyScalar(h * rnd(1.5, 4)); const life = rnd(0.35, 0.7); sparks.emit(P.copy(hammer.head).add(V), V.multiplyScalar(-1 / life), life, rnd(0.03, 0.08), 1, -1e3);
      }
      if (k > 0.35 && (stormDue -= dt) <= 0) { stormDue = lerp(0.7, 0.28, k); const b = Math.random() * 6.28, d = h * rnd(7, 18); host.strikes.add({ x: host.x + Math.cos(b) * d, z: host.z + Math.sin(b) * d, power: rnd(0.5, 0.95), mute: Math.random() > 0.2, loud: true, satellite: true, faint: true }); }
    } else {
      spent += dt;
      if (blasting) {
        world.shake(1.5 + 3 * k + 2 * G);
        if ((stormDue -= dt) <= 0) { stormDue = lerp(0.12, 0.07, k); inside(P, radius); host.strikes.add({ x: P.x, z: P.z, power: rnd(0.7, 1.1 + 0.6 * k), mute: Math.random() > 0.15, loud: true, faint: true }); }
        if (G && (blastDue -= dt) <= 0) { // All Father: rentetan ledakan, dan cincin sambaran yang menjalar makin jauh
          blastDue = 0.3; weapons.explode(inside(P, radius), rnd(1.4, 2.6)); world.blast?.(P.x, P.z, 150, 1); waveN++;
          for (let i = 0; i < 7; i++) { const b = i / 7 * 6.28 + waveN * 0.45, d = radius * (0.9 + 0.5 * waveN); host.strikes.add({ x: spot.x + Math.cos(b) * d, z: spot.z + Math.sin(b) * d, power: rnd(1.1, 1.8), life: 0.5, delay: i * 0.02, mute: i > 0, loud: true, satellite: true, faint: true }); }
        }
        for (let i = Math.floor(dt * 300 + Math.random()); i > 0; i--) { inside(P, radius * 0.7); sparks.emit(P, V.set(rnd(-9, 9), rnd(6, 26), rnd(-9, 9)), rnd(0.4, 1.1), rnd(0.06, 0.16), 1, -1e3); }
      } else if (buzz) { buzz.stop(0.5); buzz = null; }
    }

    const fade = blasting ? Math.min(1, (length - spent) / 0.3) : 0;
    if ((due -= dt) <= 0) { due = 0.033; const out = []; if (!fired) drawCharge(out); else if (blasting) drawBlast(out, fade); if (out.length) { hammer.paint(bolts.material.color, 5, 8, 14); bolts.set(out); } else bolts.visible = false; }
    funnel.visible = !fired && k > 0.02;
    if (funnel.visible) { const wide = h * (0.25 + 0.7 * k) * (1 + 0.6 * G); funnel.position.copy(hammer.head).y -= 0.1 * h; funnel.scale.set(wide, h * 13, wide); funnel.material.uniforms.time.value = -time * 1.5; /* mengalir turun ke palu */ funnel.material.uniforms.power.value = (0.12 + 0.16 * k) * (1 - 0.4 * G) * smoothstep(held, 0.3, 0.8); }
    wall.visible = !fired || blasting;
    if (wall.visible) { wall.position.copy(at).y -= 0.2 * h; wall.scale.set(radius, h * (1 + 0.8 * k) * Math.max(1, radius / (6 * h)), radius); wall.material.uniforms.time.value = time; wall.material.uniforms.power.value = 0.35 * smoothstep(held, 0.1, 0.5) * (fired ? fade : 1); }
    pillar.visible = fade > 0;
    if (pillar.visible) { const wide = radius * (0.35 + 0.25 * G); pillar.position.copy(at).y -= 0.3 * h; pillar.scale.set(wide, h * (10 + 22 * k) * (1 + G), wide); pillar.material.uniforms.time.value = time * 2; pillar.material.uniforms.power.value = (0.2 + 0.2 * k) * (1 - 0.45 * G) * fade; }
    if (scar) { scar.depth = Math.min(radius * 0.1, scar.depth + dt * radius * 0.4); scar.heat = Math.max(0, scar.heat - dt * 0.04); syncScars(); }

    host.flare.k = 7 * h * (fired ? blasting ? rnd(0.5, 1) : 0 : (0.15 + 0.8 * k) * rnd(0.6, 1)); host.flare.at.copy(hammer.head);
    const s = world.screen, dark = fired ? fade : k; s.center.set(0.5, 0.5); s.dim = (0.34 + 0.16 * G) * dark; s.vignette = 0.45 * dark; s.lines = fired ? 0.5 * fade : 0; s.chroma = fired ? 0.5 * fade * k : 0;
    if (t >= CAST.done) { self.finish(); self.stopped(); }
  };
  return self;
}
