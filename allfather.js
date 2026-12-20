// Skill "All Father Strength" Thor (Ctrl+3):
//   0-3,2     palu diangkat pelan ke atas, badan mulai melayang, lutut kanan naik setinggi pinggang, kaki kiri menekuk sedikit (±20 derajat)
//   1,6-7,5   petir biru berdatangan dari langit ke palu, makin banyak, lalu merambat ke seluruh badan
//   5-7,2     semua listrik perlahan berubah dari biru ke kuning
//   7,5       LEDAKAN: kilat, sinar jarum, pilar cahaya, cincin kejut, petir kuning ke segala arah
//   sesudahnya turun pelan; aura kuning tipis dan listrik kuning menetap sampai Ctrl+3 ditekan lagi
import * as THREE from 'three';
import { pose, blend, C, ANKLE } from './rig.js';
import { makeParticles } from './fx.js';
import { jagged, ribbon, makeBoltMesh } from './lightning.js';
import { SCARS, syncScars } from './world.js';
import { base, crackle, makeEyes, makeHammerSound, GRIP } from './thor.js';
import { makeOdinFx } from './odin.js';
import { AURA_VERT, AURA_FRAG, BODY_VERT, BODY_FRAG, SPIKES } from './ssb.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const UP = new THREE.Vector3(0, 1, 0);
export const ALL = { lift: 1.2, strike: 1.6, voice: 3.3, high: 3.2, body: 3.2, turn: 5, gold: 7.2, burst: 7.5, fall: 9.6, land: 11.2, done: 12 };

// pose: tangan kanan memegang palu, dari samping paha lewat depan badan sampai lurus ke atas
const LOW = pose({ hy: -2, sp: 0.06, np: 0.12, R: { u: [0.32, -0.93, 0.18], f: [0.14, -0.72, 0.68], curl: 1.35, a: [7, ANKLE, 0] }, L: { u: [0.42, -0.9, 0], f: [0.3, -0.9, 0.3], curl: 0.9, a: [7.5, ANKLE, 2] } });
const MID = pose({ hy: -1, sp: 0, sr: 0.03, np: -0.1, R: { cu: 0.2, u: [0.36, -0.08, 0.93], f: [0.1, 0.6, 0.8], curl: 1.35, a: [6.5, ANKLE, 1] }, L: { u: [0.5, -0.86, -0.06], f: [0.4, -0.86, 0.3], curl: 0.8, a: [7, ANKLE, 0] } });
// melayang: paha kanan mendatar (lutut setinggi pinggang), betis menggantung; kaki kiri hampir lurus dengan jari menunjuk ke bawah
const LEG = { R: { a: [5.5, 17.5, 11], tp: 0.55, kn: 0.12 }, L: { a: [5, 6.7, -3.5], tp: 0.85, kn: 0.1 } };
const FLOAT = pose({ air: 1, hy: 0, bp: -0.02, sp: -0.1, sr: 0.08, np: -0.42, R: { cu: 0.6, u: [0.16, 0.98, 0.1], f: [0.03, 1, 0.05], curl: 1.35, ...LEG.R }, L: { u: [0.6, -0.78, -0.05], f: [0.5, -0.8, 0.32], curl: 0.5, ...LEG.L } });
const TENSE = pose({ air: 1, hy: 0, bp: 0.1, sp: 0.12, sr: 0.06, np: 0.05, R: { cu: 0.6, u: [0.22, 0.95, 0.2], f: [0, 0.98, 0.18], curl: 1.35, a: [5.5, 19, 11], tp: 0.5, kn: 0.12 }, L: { cu: 0.2, u: [0.5, -0.8, 0.3], f: [0.1, -0.2, 0.97], curl: 1.35, a: [5, 8, -5], tp: 0.85, kn: 0.1 } });
const BURST = pose({ air: 1, hy: 1, bp: -0.1, sp: -0.32, sr: 0.08, np: -0.5, R: { cu: 0.65, u: [0.18, 0.98, 0], f: [0.04, 1, -0.02], curl: 1.35, a: [6, 17, 10], tp: 0.6, kn: 0.15 }, L: { cu: 0.2, u: [0.86, -0.48, -0.2], f: [0.82, -0.5, 0.1], curl: 1.3, a: [5.5, 5.8, -4], tp: 0.95, kn: 0.1 } });
const DESCEND = pose({ air: 1, sp: -0.05, np: 0.02, R: { cu: 0.1, u: [0.46, -0.6, 0.62], f: [0.2, 0.1, 0.97], curl: 1.35, a: [6, 8.5, 2], tp: 0.6, kn: 0.12 }, L: { u: [0.5, -0.85, -0.04], f: [0.4, -0.88, 0.2], curl: 1.2, a: [6, 6, -2], tp: 0.6, kn: 0.1 } });
const LAND = pose({ hy: -4, sp: 0.08, np: 0.04, R: { u: [0.4, -0.88, 0.2], f: [0.2, -0.78, 0.58], curl: 1.35, a: [7.5, ANKLE, 1] }, L: { u: [0.44, -0.89, -0.04], f: [0.3, -0.92, 0.2], curl: 1.2, a: [7.5, ANKLE, 1] } });
const STAND = pose();

// shader SSB berwarna biru; kanal biru dan merah ditukar, hijau dinaikkan = kuning emas
const gold = glsl => glsl.slice(0, glsl.lastIndexOf('}')) + 'gl_FragColor.rgb = gl_FragColor.bgr * vec3(1., 1.05, .3); }';

export function makeAllFather(host, world) {
  const { camera, heightAt, dust, scene } = world, hammer = host.hammer, { rig } = host;
  const self = base(host, world, { code: 'Digit3', ctrl: true }, ALL.done), { h } = self, size = h / 13.5; // ukuran efek relatif Gipsy
  const eyes = host.eyes = makeEyes(host, scene), sfx = hammer.sfx = makeHammerSound(host, world);
  self.gold = false;

  // ---- benda efek ----
  const sky = makeBoltMesh(scene, [0, 0, 0]), body = makeBoltMesh(scene, [0, 0, 0]);
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1, 1, 72, 40, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, vertexShader: AURA_VERT, fragmentShader: gold(AURA_FRAG),
    uniforms: { time: { value: 0 }, power: { value: 0 }, flare: { value: 2.5 }, white: { value: 0.7 }, tint: { value: new THREE.Color(0.05, 0.7, 2.3) } } }));
  const spikes = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, depthTest: false, uniforms: { time: { value: 0 }, power: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: gold(SPIKES) }));
  const ringGeo = new THREE.RingGeometry(0.92, 1, 128), ringMat = () => new THREE.MeshBasicMaterial({ ...add, color: new THREE.Color(6, 3.6, 0.8), side: THREE.DoubleSide });
  const halo = new THREE.Mesh(ringGeo, ringMat()), ring = new THREE.Mesh(ringGeo.clone().rotateX(-Math.PI / 2), ringMat());
  const parts = [pillar, spikes, halo, ring];
  for (const m of parts) { m.visible = false; m.frustumCulled = false; m.layers.set(1); scene.add(m); }
  // aura tipis: garis cahaya di kulit dan lidah api pendek, menempel di badan (salinan mesh dengan rangka yang sama)
  const layers = [{ inflate: 0.12, lift: 0, edge: 2.6, white: 0.5, crisp: 0.25, power: 0.24 }, { inflate: 0.26, lift: 0.9, edge: 2.2, white: 0.25, crisp: 0.12, power: 0.13 }, { inflate: 0.55, lift: 2.4, edge: 1.9, white: 0.1, crisp: 0.2, power: 0.09 }]
    .map(l => ({ ...l, uniforms: { time: { value: 0 }, power: { value: 0 }, inflate: { value: l.inflate * size }, lift: { value: l.lift * size }, edge: { value: l.edge }, white: { value: l.white }, crisp: { value: l.crisp }, tint: { value: new THREE.Color(0.05, 0.8, 2.4) } } }));
  const meshes = []; host.root.traverse(o => { if (o.isSkinnedMesh && !/hair|eyes|tooth|hammer/i.test(o.material.name)) meshes.push(o); }); // rambut berlapis-lapis: auranya menumpuk jadi silau
  const shells = meshes.flatMap(o => layers.map(l => {
    const m = o.clone(); m.material = new THREE.ShaderMaterial({ ...add, uniforms: l.uniforms, vertexShader: BODY_VERT, fragmentShader: gold(BODY_FRAG) });
    m.castShadow = m.receiveShadow = m.visible = m.frustumCulled = false; m.userData.aura = true; m.layers.set(1); o.parent.add(m); return m;
  }));
  const odin = makeOdinFx(host, world);
  const sparks = makeParticles({ max: 2400, color: 0xffd257, drag: 0.6, fire: true });
  scene.add(sparks.mesh);

  // ---- keadaan ----
  const P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), mid = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3(), tint = new THREE.Color(), light = new THREE.Color();
  const forks = Array.from({ length: 8 }, () => new THREE.Vector3());
  // ruas badan yang dililit listrik: [tulang awal, tulang akhir, jari-jari dalam tinggi badan]
  const limbs = [rig.R, rig.L].flatMap(s => [[s.up, s.fore, 0.062], [s.fore, s.wrist, 0.055], [s.thigh, s.calf, 0.085], [s.calf, s.ankle, 0.065]]).concat([[rig.spine[0], rig.chestBone, 0.15], [rig.spine[0], rig.chestBone, 0.16], [rig.chestBone, rig.headBone, 0.13]]);
  let after = 9, aura = 0, skyDue = 0, bodyDue = 0, sparkDue = 0, flashDue = 0, hum = null, song = null, scar = null;
  // lagu All Father: riff mulai saat skill ditekan, teriakan pertamanya (detik 10,02 di rekaman) jatuh tepat di ledakan; diulang selama mode kuning
  const sing = at => { if (!song || song.ended) song = world.audio()?.play('allfather', { offset: at, loop: true, loopStart: 2.1, loopEnd: 141.5, volume: 0.001 }) ?? null; };
  const hush = fade => { song?.stop(fade); song = null; };

  const speaking = t => smoothstep(t, ALL.voice - 0.4, ALL.voice) * (1 - smoothstep(t, ALL.voice + 1.8, ALL.voice + 2.3)); // 1 selama seruan: lagu dan palu mengalah
  self.start = () => {
    if (self.gold) { powerDown(); return; }
    if (!self.begin()) return;
    after = 9; scar = null;
    self.sound('crackle', { volume: 1.3, rate: 0.8, loop: true, length: ALL.burst }); self.peal(ALL.voice, 1.7); // gemuruh pertama habis tepat saat seruannya mulai
    forks.forEach((f, i) => { const a = i / forks.length * 6.28 + rnd(-0.3, 0.3); f.set(Math.cos(a) * rnd(0.35, 1), rnd(1.1, 1.6), Math.sin(a) * rnd(0.35, 1)).multiplyScalar(h * 8); });
  };
  const powerDown = () => { self.gold = false; hum?.stop(1.2); hum = null; hush(3.5); };
  self.stopped = () => { if (!self.gold) hush(1.5); sky.visible = false; for (const m of parts) m.visible = false; after = 9; };
  const kill = self.kill;
  self.kill = () => { kill(); hush(1.2); powerDown(); sfx.kill(); odin.kill(); aura = 0; hammer.gold = hammer.charge = 0; eyes.kill(); host.flare.color = null; host.flare.k = 0; for (const m of [sky, body, ...parts, ...shells]) m.visible = false; sparks.update(1e9); };
  self.hud = () => `ALL FATHER STRENGTH · ${self.t < ALL.high ? 'mengangkat Mjolnir' : self.t < ALL.turn ? 'petir berdatangan' : self.t < ALL.burst ? 'kekuatan Odin…' : 'BANGKIT!'}`;

  self.pose = (want, dt, time) => {
    const out = self.drive(want, [[0.5, LOW], [1.7, MID], [ALL.high, FLOAT], [ALL.gold - 0.5, FLOAT], [ALL.burst - 0.1, TENSE], [ALL.burst + 0.06, BURST], [ALL.fall - 0.4, BURST], [ALL.fall + 0.8, DESCEND], [ALL.land - 0.15, DESCEND], [ALL.land + 0.1, LAND], [ALL.done, STAND]], dt, false);
    if (!out) return;
    const t = self.t, on = self.phase === 'on';
    if (on) {
      const hang = smoothstep(t, ALL.lift, ALL.high) * (1 - smoothstep(t, ALL.fall, ALL.land)), strain = smoothstep(t, ALL.body, ALL.burst) * (1 - smoothstep(t, ALL.burst, ALL.fall));
      out[C.sp] += 0.025 * hang * Math.sin(time * 1.6); out[C.azR] += 0.5 * hang * Math.sin(time * 1.3); out[C.azL] += 0.4 * hang * Math.sin(time * 1.1 + 1); // melayang: tidak pernah diam kaku
      out[C.hy] += 0.35 * strain * Math.sin(time * 43); out[C.sr] += 0.012 * strain * Math.sin(time * 39); // badan bergetar menahan listrik
      if (self.air) { out[C.air] = 1; } // dimulai saat terbang: kaki tidak mencari tanah
      const now = t + dt;
      self.rise = h * 1.5 * (smoothstep(now, ALL.lift, ALL.burst) ** 0.8) * (1 - smoothstep(now, ALL.fall, ALL.land)) + 0.03 * h * hang * Math.sin(time * 1.8);
      if (now >= ALL.land) self.rise = 0;
    }
    self.stiff = !on ? 1 : t > ALL.burst - 0.2 && t < ALL.burst + 0.6 ? 4 : 1.2;
    blend(want, want, out, self.enter);
  };

  const burst = () => {
    after = 0; self.gold = true;
    const ground = heightAt(self.feet.x, self.feet.z), low = self.feet.y - ground < h * 3;
    world.flash(0.45); world.shake(5); host.kick({ hy: -16, sp: -2.5 }); world.blast?.(host.x, host.z, 200, 1);
    sfx.hit('ring', 0.7); self.boom(0.7, 8); self.clap(0.4, 0.85, 3.5); self.sound('bassDrop', { volume: 0.8, wet: 0.3 }); self.sound('crackle', { volume: 1.4, rate: 1.1, loop: true, length: 2 });
    hum?.stop(0.1); hum = world.audio()?.play('crackle', { volume: 0.25, rate: 0.9, loop: true }) ?? null; // listrik pelan selama mode kuning
    for (let i = 0; i < 380; i++) { V.set(rnd(-1, 1), rnd(-0.7, 1), rnd(-1, 1)).normalize(); sparks.emit(P.copy(mid).addScaledVector(V, 0.2 * h), V.multiplyScalar(rnd(4, 24)), rnd(0.5, 1.8), rnd(0.04, 0.14), 1, -1e3); }
    odin.burst(); world.shake(9);
    if (!low) return;
    for (let i = 0; i < 150; i++) { const a = Math.random() * 6.28, s = rnd(7, 26); dust.emit(P.set(self.feet.x, ground + 0.2, self.feet.z), V.set(Math.cos(a) * s, rnd(0.4, 4), Math.sin(a) * s), rnd(0.8, 2), rnd(0.8, 2.4), 0.4, ground); }
    scar = SCARS.find(s => s.depth === 0) ?? SCARS.reduce((a, b) => a.heat < b.heat ? a : b);
    Object.assign(scar, { ax: host.x, az: host.z, bx: host.x, bz: host.z + 0.01, width: h * 1.2, depth: 0, heat: 0.25 });
  };

  // listrik melilit satu ruas badan, menempel di permukaannya
  const wrap = (out, [from, to, r], width) => {
    from.getWorldPosition(A); to.getWorldPosition(B); N.copy(B).sub(A).normalize();
    const side = new THREE.Vector3(N.z, 0.3, -N.x).cross(N).normalize(), other = new THREE.Vector3().crossVectors(N, side), a0 = rnd(0, 6.28), turn = rnd(2, 4.5) * (Math.random() < 0.5 ? -1 : 1), pts = [];
    for (let i = 0; i <= 5; i++) { const a = a0 + turn * i / 5, k = r * h * rnd(0.95, 1.25); pts.push(new THREE.Vector3().lerpVectors(A, B, i / 5).addScaledVector(side, Math.cos(a) * k).addScaledVector(other, Math.sin(a) * k)); }
    ribbon(pts.flatMap((p, i) => i < 5 ? jagged(p, pts[i + 1], 0.035 * h, 2).slice(0, -1) : [p]), width, camera, out);
  };

  self.update = (dt, time) => {
    self.frameOf();
    if (self.gold && !host.active) powerDown();
    const on = self.phase === 'on', { feet, palm, L } = self;
    hammer.gold = on && !self.gold ? smoothstep(self.t, ALL.turn, ALL.gold) : approach(hammer.gold, self.gold ? 1 : 0, 3, dt); // skill 1, skill 2, palu, dan mata ikut warna ini
    hammer.charge = on ? Math.max(self.gold ? 1 : 0, smoothstep(self.t, ALL.strike - 0.3, ALL.body)) : approach(hammer.charge, self.gold ? 1 : 0, 3, dt);
    if (on) eyes.want = smoothstep(self.t, ALL.strike, ALL.body + 0.6); else if (self.gold) eyes.want = 1;
    eyes.update(dt, camera, time);
    if (host.active && !host.skill?.busy) { if (host.mode === 'stand') { if (!hammer.away) sfx.use('idle', 0.24); } else if (host.mode === 'launch' || host.mode === 'fly') { const v = smoothstep(Math.hypot(host.vx, host.vy, host.vz), 5, 32); if (v > 0.02) sfx.use('fly', 0.45 * v); } } // melayang diam: palunya tidak bergerak, jadi senyap
    sfx.update();
    if (on || self.gold) { sing(on && self.t < ALL.burst ? 10.02 - ALL.burst + self.t : 10.02); song?.level(on && self.t < ALL.burst ? (0.22 + 0.2 * smoothstep(self.t, 1, ALL.burst)) * (1 - 0.8 * speaking(self.t)) : host.skill?.busy && !on ? 0.28 : 0.5); } // mengalah selama skill 1 dan 2
    odin.update(dt, time, { on, t: self.t, gold: self.gold, charge: on && !self.gold ? smoothstep(self.t, ALL.strike, ALL.burst) : self.gold ? 1 : 0, rage: !!host.skill?.busy });
    if (!on && !self.gold && aura < 0.004) { if (host.flare.color) { host.flare.color = null; body.visible = false; for (const m of shells) m.visible = false; } return; }
    const before = self.t, t = on ? self.t += dt : self.t, passed = x => on && before < x && t >= x;
    rig.spine[0].getWorldPosition(mid).addScaledVector(UP, 0.08 * h); after += dt;
    if (on) {
      rig.R.fore.getWorldPosition(N); V.copy(palm).sub(N).normalize().lerp(UP, 0.85 * smoothstep(t, 0.8, ALL.high) * (1 - smoothstep(t, ALL.fall, ALL.fall + 1))).normalize();
      hammer.grip = GRIP; hammer.place(palm, V, L, GRIP, smoothstep(t, 0.2, 1.2) * (1 - smoothstep(t, ALL.land - 0.5, ALL.done - 0.2)));
      for (const [x, v, rate, length] of [[ALL.strike, 0.35, 1.1, 1.8], [2.4, 0.45, 1, 1.1], [5.4, 0.55, 0.92, 3]]) if (passed(x)) self.clap(v, rate, length); // sambaran makin berat; tengahnya dikosongkan untuk seruan
      if (passed(ALL.voice)) self.sound('odin', { volume: 2, wet: 0.35 }); // "All-fathers, give me strength": di tengah naik, sesudahnya petirnya berubah kuning
      if (passed(ALL.voice + 1.9)) self.peal(ALL.burst - ALL.voice - 0.7, 1.7);
      if (passed(ALL.gold - 1.7)) self.sound('charge', { volume: 0.8, rate: 0.7, wet: 0.4 });
      if (passed(0.25)) sfx.hit('grab', 0.12);
      if (t > ALL.strike && t < ALL.burst) sfx.use('fly', 0.7 * (1 - 0.75 * speaking(t)));
      if (passed(ALL.lift) && !self.air) self.puff(40, 4);
      if (passed(ALL.burst)) burst();
      if (passed(ALL.land) && !self.air) { self.puff(30, 4); world.shake(0.4); }
    }
    hammer.paint(tint, 4, 7, 15); sky.material.color.copy(tint); body.material.color.copy(tint);

    // petir dari langit ke palu: satu dulu, makin lama makin banyak, berhenti setelah ledakan
    const charge = on ? smoothstep(t, ALL.strike - 0.05, ALL.body + 1) * (1 - smoothstep(t, ALL.burst + 0.3, ALL.burst + 0.9)) : 0;
    if (charge > 0.002 && t > ALL.strike && (skyDue -= dt) <= 0) {
      skyDue = rnd(0.04, 0.08); const out = [], n = 1 + Math.round(6 * charge);
      for (let i = 0; i < n; i++) {
        const f = forks[Math.floor(Math.random() * forks.length)], pts = jagged(P.copy(f).add(hammer.head).clone(), hammer.head.clone(), h * 1.5, 6);
        ribbon(pts, h * rnd(0.018, 0.036), camera, out);
        for (const j of [18, 34, 48]) if (Math.random() < 0.5) ribbon(jagged(pts[j], pts[j].clone().add(V.set(rnd(-1, 1), rnd(-0.9, 0.1), rnd(-1, 1)).multiplyScalar(h * 1.6)), h * 0.4, 4), h * 0.011, camera, out);
      }
      if (after < 0.8) for (let i = 0; i < 9; i++) { V.set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize(); ribbon(jagged(mid.clone().addScaledVector(V, 0.2 * h), mid.clone().addScaledVector(V, h * rnd(1.6, 3.6)), h * 0.5, 5), h * 0.025, camera, out); } // ledakan: petir kuning ke segala arah
      sky.set(out);
    } else if (charge <= 0.002) sky.visible = false;
    if (charge > 0.1 && (flashDue -= dt) <= 0) { flashDue = rnd(0.25, 0.6); world.flash(0.05 + 0.07 * charge); world.shake(0.3); }

    // listrik di palu, lalu merambat ke badan; setelah berubah menetap melilit badan
    const spread = on ? smoothstep(t, ALL.body - 0.4, ALL.turn + 0.8) : self.gold ? 1 : 0;
    if ((bodyDue -= dt) <= 0) {
      bodyDue = 0.05; const out = [], settled = on && t < ALL.fall ? 1 : 0.6, w = h * 0.0055;
      if (on && charge > 0.01) crackle(out, hammer.head, h * (0.16 + 0.22 * charge), 2 + Math.round(4 * charge), h * 0.007, camera);
      for (const l of limbs) if (Math.random() < spread * settled) wrap(out, l, w);
      if (Math.random() < spread * 0.5) crackle(out, mid, h * 0.4, 1, w, camera); // sesekali melompat keluar dari badan
      if (out.length) body.set(out); else body.visible = false;
    }

    // aura tipis kuning: baru menyala saat ledakan
    aura = approach(aura, self.gold ? 1 : 0, self.gold ? 6 : 2.5, dt);
    const kick = Math.exp(-after * 1.6);
    for (const m of shells) m.visible = aura > 0.004;
    for (const l of layers) { const u = l.uniforms; u.time.value = time; u.power.value = aura * l.power * (1 + 1.2 * kick); u.lift.value = l.lift * size * (1 + 2 * kick); }

    // ledakan: sinar jarum, pilar cahaya, cincin di badan dan di tanah
    spikes.visible = on && kick > 0.02 && after < 3;
    if (spikes.visible) { spikes.position.copy(mid); spikes.quaternion.copy(camera.quaternion); spikes.scale.setScalar(h * (1.6 + 2.6 * (1 - kick))); spikes.material.uniforms.time.value = time; spikes.material.uniforms.power.value = 0.45 * kick; }
    const column = on && after < 2.4 ? smoothstep(after, 0, 0.15) * (1 - smoothstep(after, 0.5, 1.7)) : 0;
    pillar.visible = column > 0.004;
    if (pillar.visible) { pillar.position.copy(feet).y = Math.min(feet.y, heightAt(feet.x, feet.z)) - 0.3 * h; pillar.scale.set(h * 0.75, h * (4 + 9 * column), h * 0.75); pillar.material.uniforms.time.value = time * 1.6; pillar.material.uniforms.power.value = 0.28 * column; }
    for (const [m, life, grow] of [[halo, 0.7, 4], [ring, 1.2, 12]]) {
      const r = after / life; m.visible = on && r < 1; if (!m.visible) continue;
      m.scale.setScalar(h * (0.3 + grow * (1 - (1 - r) ** 3))); m.material.opacity = (1 - r) ** 2;
      if (m === halo) { m.position.copy(mid); m.quaternion.copy(camera.quaternion); } else m.position.set(feet.x, heightAt(feet.x, feet.z) + 0.15 * h, feet.z);
    }
    if (scar) { scar.depth = Math.min(h * 0.14, scar.depth + dt * h * 1.2); scar.heat = Math.max(0, scar.heat - dt * 0.05); syncScars(); if (after > 2 || !on) scar = null; }
    if (self.gold) for (sparkDue += dt * 70; sparkDue >= 1; sparkDue--) { const a = Math.random() * 6.28, d = rnd(0.12, 0.9) * h; sparks.emit(P.set(feet.x + Math.cos(a) * d, feet.y + rnd(0, 1) * h, feet.z + Math.sin(a) * d), V.set(0, rnd(0.6, 1.8), 0), rnd(0.5, 1.1), rnd(0.02, 0.05), 1, -1e3); }
    sparks.update(time);

    // cahaya mengikuti warna listrik (skill lain yang sedang dipakai memegang lampunya sendiri)
    host.flare.color = light.copy(tint).multiplyScalar(1 / Math.max(tint.r, tint.b));
    if (on || !host.skill?.busy || self.busy) {
      host.flare.k = h / 2 * (on ? Math.max(rnd(14, 24) * charge * smoothstep(self.rise, 0, h), 4 * charge, after < 3 ? 30 * kick : 0, 2.2 * aura) : 2.2 * aura);
      host.flare.at.copy(on && after > 3 ? hammer.head : mid).addScaledVector(self.F, 0.5 * h);
    }
    if (on) {
      const dark = smoothstep(t, ALL.lift, ALL.body) * (1 - smoothstep(t, ALL.fall - 0.6, ALL.land));
      V.copy(mid).project(camera); world.screen.center.set(0.5, 0.5);
      world.screen.dim = 0.38 * dark; world.screen.vignette = 0.5 * dark; world.screen.chroma = after < 1 ? 1.1 * (1 - after) : 0.1 * charge; world.screen.lines = after < 2 ? 0.8 * (1 - after / 2) : 0;
      if (t >= ALL.done) { self.finish(); self.stopped(); }
    }
  };

  // kamera: depan agak serong, mendekat pelan selama mengumpulkan tenaga, terdorong mundur oleh ledakan, lalu mendekat lagi
  self.frame = () => {
    const t = self.t;
    if (self.phase !== 'on' || t < 0.1) return;
    const { F, L, feet } = self, push = smoothstep(t, ALL.burst, ALL.burst + 0.25) * (1 - smoothstep(t, ALL.burst + 0.9, ALL.fall + 0.6)), yaw = lerp(-0.5, 0.3, smoothstep(t, 0, ALL.burst));
    const dist = h * (2.7 - 0.45 * smoothstep(t, 0.5, ALL.burst) + 4 * push);
    eye.copy(feet).addScaledVector(F, Math.cos(yaw) * dist).addScaledVector(L, Math.sin(yaw) * dist); eye.y = feet.y + h * lerp(0.5, 0.25, smoothstep(t, ALL.lift, ALL.high));
    self.shot(eye, look.copy(feet).setY(feet.y + h * lerp(0.6, 0.82, smoothstep(t, 1, ALL.high) * (1 - smoothstep(t, ALL.fall, ALL.land)))), 50, 'rise');
  };
  return self;
}
