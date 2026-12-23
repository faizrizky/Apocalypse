// Skill Kamehameha, bisa dipasang ke karakter mana pun yang memenuhi HOST di skill.js (plug n play).
// Tahan Ctrl+1: gerak mengikuti suara "Ka-me-ha-me" dengan pelan (tangan bertemu di depan dada, ditarik ke pinggang kanan, bola tumbuh
// tepat di tengah kedua telapak). Lepas 1: "HA!", sinar keluar dan menggali parit berpenampang U di sepanjang jalurnya.
// Spasi selagi 1 masih ditahan: "HA!" lagi, sinar membesar berlipat dengan gelombang kejut seperti ledakan nuklir; lepas 1 untuk berhenti.
// Gerak dan cahaya mengikuti dua video referensi (Fortnite: jari-jari biru + sinar bercincin; anime SSJ4: bola bercincin, sinar komet).
import * as THREE from 'three';
import { pose, blend, clip, C } from './rig.js';
import { skillInput } from './skill.js';
import { damageOf } from './pvp.js';
import { makeParticles } from './fx.js';
import { jagged, ribbon, makeBoltMesh } from './lightning.js';
import { aimPoint } from './drive.js';
import { SCARS, syncScars } from './world.js';
import { CHANT, chargeAt } from './chant.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const Z = new THREE.Vector3(0, 0, 1);

// pose badan (kanal rig.js, ukuran Gipsy; rig menskalakannya ke karakter lain). Tangan diatur IK (reach).
const STANCE = pose({ hy: -5, sp: 0.05, np: -0.04, curl: 0.3, hp: 0.4, R: { a: [11, 5.6, -5], kn: 0.3, ty: 0.4 }, L: { a: [10, 5.6, 7], kn: 0.25, ty: 0.15 } });
const DRAW = pose({ hy: -7, bp: -0.03, by: -0.25, sp: 0.08, sy: -0.3, np: 0.02, ny: 0.5, curl: 0.4, hp: 0.5, R: { a: [12, 5.6, -7], kn: 0.33, ty: 0.5 }, L: { a: [10, 5.6, 8], kn: 0.28, ty: 0.15 } });
const CHARGE = pose({ hy: -9, bp: -0.05, by: -0.4, sp: 0.12, sy: -0.5, np: 0.06, ny: 0.85, curl: 0.75, hp: 0.6, R: { a: [12, 5.6, -8], kn: 0.35, ty: 0.55 }, L: { a: [10, 5.6, 9], kn: 0.3, ty: 0.15 } });
const DEEP = pose({ hy: -11.5, bp: -0.02, by: -0.45, sp: 0.18, sy: -0.55, np: 0.12, ny: 0.9, curl: 0.8, hp: 0.65, R: { a: [13, 5.6, -9], kn: 0.4, ty: 0.55 }, L: { a: [11, 5.6, 10], kn: 0.34, ty: 0.15 } });
const FIRE = pose({ hy: -10, hz: 1, bp: 0.15, by: 0.05, sp: 0.1, sy: 0.04, np: -0.1, ny: 0, curl: 0.12, hp: 1.15, R: { a: [11, 5.6, -11], kn: 0.35, ty: 0.45 }, L: { a: [10, 5.6, 11], kn: 0.3, ty: 0.12 } });
// di udara: kaki menggantung, satu lutut sedikit ditekuk ke belakang, badan sedikit condong ke belakang menahan dorongan sinar
const AIR = pose({ air: 1, R: { a: [6, 13, 3], tp: 0.75, kn: 0.2 }, L: { a: [6, 17, -5], tp: 1, kn: 0.2 } });
const LEGS = ['ax', 'ay', 'az', 'tp', 'ty', 'kn'].flatMap(k => [C[k + 'R'], C[k + 'L']]);
const PUSH = pose({ hy: -15, hz: -1, bp: 0.24, by: 0.02, sp: 0.2, np: 0.12, curl: 0.1, hp: 1.25, R: { a: [13, 5.6, -14], kn: 0.45, ty: 0.5 }, L: { a: [12, 5.6, 13], kn: 0.4, ty: 0.15 } });

const QUAD = new THREE.PlaneGeometry(2, 2);
const additive = (fragmentShader, uniforms) => new THREE.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader
});
// bola energi: inti putih menyilaukan, cahaya biru, cincin tipis dengan tepi pelangi (anime SSJ4); berdenyut pelan, bukan berkedip
const ORB = `uniform float time, power, ring; varying vec2 p;
  void main(){
    float r = length(p);
    // warna kamehameha anime/game: inti putih kecil, badan cyan terang, pendar luar biru tua (kanal merah hampir nol agar tidak memutih)
    float core = exp(-r * r * 55.), body = exp(-r * r * 9.), glow = exp(-r * 3.8), shell = exp(-pow((r - .5) * 24., 2.));
    vec3 col = vec3(2.2, 3., 3.2) * core + vec3(0., 1., 1.7) * body * 1.1 + vec3(0., .16, 1.35) * glow * 1.3 + vec3(.05, .8, 1.9) * shell * ring;
    gl_FragColor = vec4(col * power * (.94 + .06 * sin(time * 9.)), 1.);
  }`;
// sinar jari-jari dari bola (Fortnite): panjang tiap sinar berubah halus, berputar pelan
const SPOKES = `uniform float time, power, seed; varying vec2 p;
  float h(float x){ return fract(sin(x * 78.233 + seed) * 43758.5); }
  void main(){
    float r = length(p), a = atan(p.y, p.x), u = (a + time * .35) / 6.2831853 * 24.;
    float id = floor(u), f = abs(fract(u) - .5), len = .3 + .6 * (.5 + .5 * sin(time * (1.3 + h(id) * 2.) + h(id + 1.) * 6.28));
    float ray = (1. - smoothstep(0., (.08 + .14 * h(id + 3.)) * (1. - r * .8), f)) * smoothstep(len, len * .15, r) * step(.3, h(id + 5.));
    vec3 col = vec3(.03, .75, 1.7) * ray * 1.5 + vec3(0., .25, 1.4) * exp(-r * 7.) * .6;
    gl_FragColor = vec4(col * power * (1. - smoothstep(.85, 1., r)), 1.);
  }`;
// suar mendatar di telapak (anamorfik)
const FLARE = `uniform float power; varying vec2 p;
  void main(){ float k = exp(-abs(p.y) * 40.) * exp(-abs(p.x) * 2.2) + exp(-dot(p, p) * 30.) * .6; gl_FragColor = vec4(vec3(.6, .9, 1.8) * k * power, 1.); }`;
// sinar: tabung yang melebar dari telapak, kepala menggembung di ujung, tepi bergerigi seperti lidah api (anime),
// cincin konsentris melaju ke depan dan pusaran (Fortnite), inti putih di tengah, tepi biru pekat
const NOISE = `float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
  float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }`;
const BEAM_VERT = `
  uniform float len, rad, time, head, jag, start; varying vec3 vN, vView, vWorld; varying float vZ, vA, vR;
  ${NOISE}
  void main(){
    float z = mix(start, len, position.z), a = atan(position.y, position.x);
    float base = .25 + .75 * smoothstep(0., rad * 3.5, z - start * .3);
    float bulge = 1. + head * exp(-pow((len - z) / (rad * 2.2), 2.));
    float feather = n2(vec2(a * 2.6 + z * .02, z / max(rad, .5) * .35 - time * 7.)) * .7 + n2(vec2(a * 7., z / max(rad, .5) - time * 13.)) * .3;
    float r = rad * base * bulge * (1. + jag * (feather - .45) * 1.3) * smoothstep(len + rad * .05, len - rad * 1.2, z);
    vec4 world = modelMatrix * vec4(position.xy * r, z, 1.);
    vN = normalize(mat3(modelMatrix) * vec3(position.xy, 0.)); vView = cameraPosition - world.xyz; vZ = z; vA = a; vWorld = world.xyz; vR = max(r, .01);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;
// plasma volumetrik ala game AAA: inti putih-panas bernilai HDR (bloom yang membuatnya menyala), gradasi mulus ke biru listrik,
// turbulensi fbm yang mengalir sepanjang sinar, filamen petir tipis di dalam badan sinar, dan tepi yang lembut (tanpa kontur datar).
const BEAM_FRAG = `
  uniform float time, power, glow, rad, white, solid; uniform vec3 axis, origin; varying vec3 vN, vView, vWorld; varying float vZ, vA, vR;
  ${NOISE}
  float fbm(vec2 q){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * n2(q); q = q * 2.03 + 17.3; a *= .5; } return v; }
  void main(){
    float facing = max(abs(dot(normalize(vN), normalize(vView))), pow(abs(dot(normalize(vView), axis)), 2.) * .9), s = vZ / max(rad, .5);
    float tur = fbm(vec2(vA * 1.7 + s * .12, s * .5 - time * 6.)) * .65 + fbm(vec2(vA * 4.5 - time * 1.5, s * 1.5 - time * 15.)) * .35;
    if (solid < .5) { // pendar luar: kabut energi lembut
      float g = pow(facing, 1.4) * (.45 + .8 * tur);
      gl_FragColor = vec4(vec3(.05, .45, 1.6) * g * power, 1.);
      return;
    }
    // kedekatan garis pandang ke sumbu sinar (1 = tengah, 0 = tepi), benar dari sudut mana pun
    vec3 ray = normalize(vWorld - cameraPosition), n = cross(ray, axis);
    float d = length(n) < 1e-3 ? 0. : abs(dot(origin - cameraPosition, normalize(n)));
    float c = clamp(1. - d / vR, 0., 1.);
    float e = clamp(c + (tur - .5) * .45, 0., 1.);
    // gelombang tekanan yang melaju di sepanjang sinar
    float pulse = .88 + .12 * sin(s * 1.6 - time * 34.) * (.5 + .5 * tur);
    vec3 deep = vec3(.0, .12, .9), mid = vec3(.04, .55, 1.9), hot = vec3(1.5, 2.1, 2.6);
    vec3 col = mix(deep, mid, smoothstep(.05, .6, e));
    col = mix(col, hot, smoothstep(.72, .98, e) * mix(.6, 1., white));
    // filamen listrik tipis berkelok di dalam badan sinar
    float fil = pow(1. - abs(sin(vA * 5. + tur * 5. + s * .35 - time * 3.)), 18.) + pow(1. - abs(sin(vA * 9. - tur * 4. - s * .6 + time * 5.)), 26.) * .8;
    col += vec3(.7, 1.5, 2.6) * fil * smoothstep(.1, .6, c) * (1. - c * .5);
    // pinggiran sedikit lebih terang dan pucat (rim cahaya)
    col += vec3(.1, .5, 1.2) * pow(1. - c, 3.) * .5;
    gl_FragColor = vec4(col * power * pulse, smoothstep(.0, .22, e)); // tepi memudar halus, inti pekat
  }`;

export function makeKamehameha(host, world) {
  const { scene, heightAt, weapons, dust } = world;
  const key = { code: 'Digit1', ctrl: true };
  let state = { phase: 'idle', hold: false };

  // ---- benda efek ----
  const u = seed => ({ time: { value: 0 }, power: { value: 0 }, ring: { value: 1 }, seed: { value: seed } });
  const orbU = u(0), haloU = u(0), spokeU = u(0), tipU = u(3), tipSpokeU = u(3), flareU = u(0);
  const orb = new THREE.Mesh(QUAD, additive(ORB, orbU)), halo = new THREE.Mesh(QUAD, additive(ORB, haloU)), spokes = new THREE.Mesh(QUAD, additive(SPOKES, spokeU));
  const tip = new THREE.Mesh(QUAD, additive(ORB, tipU)), tipSpokes = new THREE.Mesh(QUAD, additive(SPOKES, tipSpokeU)), flare = new THREE.Mesh(QUAD, additive(FLARE, flareU));
  const flat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const squash = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96), flat(new THREE.Color(2.2, 3.4, 6)));
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 72, 90, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  const beamU = { len: { value: 1 }, rad: { value: 1 }, time: { value: 0 }, head: { value: 0.95 }, jag: { value: 0.35 }, start: { value: 0 }, power: { value: 0 }, glow: { value: 0 }, white: { value: 1 }, solid: { value: 1 }, axis: { value: new THREE.Vector3(0, 0, 1) }, origin: { value: new THREE.Vector3() } };
  const sheathU = { ...beamU, head: { value: 0.9 }, jag: { value: 0.8 }, power: { value: 0 }, glow: { value: 0.45 }, rad: { value: 1 }, white: { value: 0.25 }, solid: { value: 0 } };
  const beamMat = v => new THREE.ShaderMaterial({ uniforms: v, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, blending: v.solid.value ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.FrontSide, fog: false });
  const beam = new THREE.Group(), core = new THREE.Mesh(beamGeo, beamMat(beamU)), sheath = new THREE.Mesh(beamGeo, beamMat(sheathU));
  beam.add(core, sheath);
  // cincin pusaran yang melaju sepanjang sinar (video Fortnite 11,5-13 dtk)
  const ringGeo = new THREE.TorusGeometry(1, 0.025, 8, 80);
  const swirls = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(ringGeo, flat(new THREE.Color(1.2, 2.4, 5))); m.visible = false; beam.add(m); return { m, z: 0, age: 9 }; });
  // gelombang kejut mode besar: cincin di tanah dan kubah yang mengembang
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 128).rotateX(-Math.PI / 2), flat(new THREE.Color(2.5, 3.5, 6)));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { strength: { value: 0 } },
    vertexShader: 'varying vec3 n, e; void main(){ vec4 w = modelMatrix * vec4(position, 1.); n = normalize(mat3(modelMatrix) * normal); e = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float strength; varying vec3 n, e; void main(){ float rim = pow(1. - abs(dot(normalize(n), normalize(e))), 3.); gl_FragColor = vec4(vec3(.8, 1.6, 3.) * rim * strength, 1.); }'
  }));
  // gelombang kejut di udara: cincin tegak lurus sinar (vertikal saat sinar mendatar) memancar keluar dari bola, tiap tembakan dan tiap Spasi
  const blasts = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 96), flat(new THREE.Color(2.6, 3.8, 6.5))); m.visible = false; m.layers.set(1); m.frustumCulled = false; scene.add(m); return { m, age: 9, size: 1 }; });
  const blastRing = size => { const b = blasts.reduce((a, c) => a.age > c.age ? a : c); b.age = 0; b.size = size; };
  const parts = [orb, halo, spokes, tip, tipSpokes, flare, squash, beam, shockRing, dome, ...blasts.map(b => b.m)];
  for (const m of [...parts, core, sheath]) { m.layers.set(1); m.frustumCulled = false; }
  for (const m of parts) { m.visible = false; scene.add(m); }
  core.visible = sheath.visible = true;
  const arcs = makeBoltMesh(scene, [0.1, 3.6, 10]), coils = makeBoltMesh(scene, [1.4, 2.8, 7]);
  const sparks = makeParticles({ max: 2600, color: 0x35d2ff, drag: 0.001, fire: true });
  const mist = makeParticles({ max: 1400, color: 0x8fd8ff, drag: 1.2, grow: 3, swirl: 0.8, fire: true });
  scene.add(sparks.mesh, mist.mesh);
  const light = new THREE.PointLight(0x12b4ff, 0, 160, 1.4), tipLight = new THREE.PointLight(0x8fdcff, 0, 240, 1.4);
  scene.add(light, tipLight);

  // ---- keadaan ----
  // ukuran relatif Gipsy (1 = Gipsy 13,5 m, manusia ±0,14): sinar, gelombang kejut, dan kamera mengikuti besar karakter
  const K = () => clamp(host.scale / 0.2, 0.12, 1), Kc = () => Math.max(K(), 0.2), glowK = () => K() < 1 ? 0.5 : 1; // glowK: cahaya bola tidak menelan karakter kecil
  const self = { key, kind: 'kame', busy: false, reach: null, phase: 'idle' }; // kind: karakter bisa memutar klipnya sendiri untuk skill ini (jaeger.js moves.skills)
  const lockDir = new THREE.Vector3(0, 0, 1);
  let beamDue = 0, blastDue = 0, skipAim = 0, turn = 0, beamRad = 6, charge = 0, power = 0, big = 0, bigTarget = 0, t = 0, enter = 0, fireK = 0, cam = 0, ext = 0, endT = 0, fireDur = 0, boomDue = 0, debrisDue = 0, swirlDue = 0, arcDue = 0, flashK = 0, idleFor = 9, shockT = 9, scar = null;
  const snd = {};
  const P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), palmR = new THREE.Vector3(), palmL = new THREE.Vector3();
  const camBase = { heading: 0, start: null, last: 0 }, goal = new THREE.Vector3(), center = new THREE.Vector3(), dir = new THREE.Vector3(0, 0, 1), hit = new THREE.Vector3(), from = new THREE.Vector3(), lookAt = new THREE.Vector3(), camPos = new THREE.Vector3(), shockAt = new THREE.Vector3();
  const faceR = { f: new THREE.Vector3(), n: new THREE.Vector3() }, faceL = { f: new THREE.Vector3(), n: new THREE.Vector3() };
  const reachR = new THREE.Vector3(), reachL = new THREE.Vector3(), tmp = pose(), start = pose();
  const keysR = Array.from({ length: 5 }, () => [0, new THREE.Vector3()]), keysL = Array.from({ length: 5 }, () => [0, new THREE.Vector3()]);
  const audio = () => world.audio();
  const warm = () => Promise.all(['kameVoice', 'kamePower', 'ultra'].map(n => audio()?.preload(n))).catch(() => {});
  let warmed = false;
  const shout = (volume, rate = 1) => audio()?.play('kameVoice', { offset: CHANT.shout, volume, rate });

  // gelombang kejut mode besar: "HA!" lagi, sinar membesar, cincin, kubah, riak layar, debu menyapu
  const shockwave = () => {
    shockT = 0; shockAt.copy(host.focus); shockAt.y = heightAt(shockAt.x, shockAt.z);
    shout(1.7, 0.92); audio()?.play('kamePower', { offset: 40.3, volume: 1, length: 3.6 }); audio()?.play('nuclear', { volume: 0.9, wet: 0.4 });
    world.flash(0.25); world.shake(2.2); flashK = 1; host.kick({ hz: -30, hy: -26 });
    for (let i = 0, k = Kc(), n = Math.ceil(360 * k); i < n; i++) { const a = Math.random() * 6.28, sp = rnd(50, 140) * k; dust.emit(P.set(shockAt.x + Math.cos(a) * 6 * k, shockAt.y + 0.4, shockAt.z + Math.sin(a) * 6 * k), V.set(Math.cos(a) * sp, rnd(2, 16) * k, Math.sin(a) * sp), rnd(1.4, 3), rnd(6, 16) * k, 0.5, shockAt.y); }
  };

  const go = event => {
    const before = state.phase;
    state = skillInput(state, event);
    if (state.phase === before) return;
    self.phase = state.phase; t = 0;
    audio()?.dim(state.phase === 'idle' ? 1 : 0.2); // suara lain diredam selama skill aktif
    if (state.phase === 'charge') {
      charge = power = big = bigTarget = 0; idleFor = 0;
      goal.set(host.focus.x + Math.sin(host.heading) * 220, 0, host.focus.z + Math.cos(host.heading) * 220); // sasaran: tanah di depan, dikunci saat mulai
      goal.y = heightAt(goal.x, goal.z);
      camBase.heading = host.heading; camBase.start = world.look?.(); camBase.last = camBase.start?.yaw ?? 0; skipAim = 0.08; // kamera tetap di arah semula; sasaran lalu mengikuti kursor
      // suara dimuat malas: kalau belum siap saat tombol ditekan, mulai begitu selesai dimuat, disusulkan ke waktu muat (tetap sinkron dengan gerakan)
      const begin = () => {
        if (state.phase !== 'charge') return;
        const lag = t, a = audio();
        snd.chant = a?.play('kameVoice', { offset: CHANT.voice + lag, until: CHANT.until, volume: 1.3 }); // hanya "Ka-me-ha-me", HA menunggu tombol dilepas
        snd.whine = a?.play('kamePower', { offset: 1.2 + lag, volume: 0.15, length: 22 });
        if (!host.music) snd.music ??= a?.play('ultra', { offset: lag, volume: 1.7, loop: true, loopStart: 9, loopEnd: 140 }); // Ultra Instinct: masuk penuh sekitar "HA"
      };
      warm().then(begin);
    } else if (state.phase === 'fire') {
      power = 0.7 + 0.7 * charge; fireDur = 1.6 + 2.8 * charge; ext = 0; flashK = 1;
      snd.chant?.stop(0.05); snd.whine?.stop(0.2);
      shout(1.5);
      snd.blast = audio()?.play('kamePower', { offset: 45.2, volume: 1, length: 8.1 });
      if (state.hold) { snd.roar = audio()?.play('kamePower', { offset: 31, loop: true, loopStart: 31, loopEnd: 38, volume: 0.35 }); bigTarget = 1; shockwave(); }
      world.flash(0.15); world.shake(1.6);
      host.kick({ hz: -40, sp: -2.4, bp: -0.8, np: 1.2 });
      // parit baru di sepanjang jalur sinar (yang terlama didaur ulang)
      scar = SCARS.find(s => s.depth === 0) ?? SCARS.reduce((a, b) => a.heat < b.heat ? a : b);
      Object.assign(scar, { depth: 0, heat: 1, width: 1 });
    } else if (state.phase === 'end') {
      snd.roar?.stop(0.9); snd.blast?.stop(1.4); endT = 0;
    } else if (state.phase === 'idle') { snd.chant?.stop(0.5); snd.whine?.stop(0.5); snd.roar?.stop(0.7); snd.blast?.stop(1); }
  };
  const can = () => host.active && (host.mode === 'stand' || host.mode === 'fly');
  self.press = () => { if (state.phase === 'idle' && can() && !host.skill?.busy) go('press'); };
  self.release = () => {
    if (state.phase === 'fire' && state.hold) { state = skillInput(state, 'release'); fireDur = t + 3; return; } // mode besar: sinar tetap menyala 3 detik setelah 1 dilepas
    go('release');
  };
  const BOOST = 100; // mana per Spasi
  const boost = () => { // bayar satu pembesaran dan tambah damage jurusnya; false: mana habis. world.free: model lawan, hanya memutar ulang
    if (world.free) return true;
    if (!(host.energy > 0)) return false;
    const paid = Math.min(BOOST, host.energy); host.energy -= paid; if (self.cast) self.cast.damage += damageOf(paid);
    return true;
  };
  self.dry = () => { if (state.phase === 'fire' && state.hold) { state = skillInput(state, 'release'); fireDur = t + 1.2; } }; // mana habis: ledakan terakhir masih terlihat, lalu selesai
  self.space = on => {
    if (!on) return;
    if (state.phase === 'charge') { if (boost()) go('space'); }
    else if (state.phase === 'fire' && state.hold && boost()) { bigTarget = Math.min(3, bigTarget + 0.7); shockwave(); blastRing(12 + 4 * bigTarget); world.blast?.(center.x, center.z, 200 + 120 * bigTarget, 1.2); }
  };
  self.clash = () => state.phase === 'fire' ? 'kame' : null; // adu jurus (pvp.js)
  self.cancel = () => { go('cancel'); hideAll(); };
  self.reset = () => { scar = null; }; // R: parit dikembalikan oleh dunia, jangan digali lagi
  // kembali ke menu: karakter berhenti di-update, jadi tidak boleh ada yang menunggu memudar (cancel saja menyisakan musik dan efek)
  self.kill = () => {
    self.cancel();
    for (const s of Object.values(snd)) s?.stop?.(0.3);
    snd.music = null; audio()?.dim(1);
    sparks.update(1e9); mist.update(1e9); // partikel dianggap sudah habis umurnya
    for (const b of blasts) b.age = 9;
    for (const r of swirls) r.age = 9;
    shockT = 9; flashK = cam = enter = fireK = charge = big = bigTarget = 0; self.busy = false; self.reach = null; self.phase = 'idle';
  };

  // ---- pose (dipanggil karakter sebelum pegas) ----
  const keyVec = (keys, k, out) => { // titik kunci [[detik, Vector3]] disambung halus
    let i = 0; while (i < keys.length - 2 && k >= keys[i + 1][0]) i++;
    return out.lerpVectors(keys[i][1], keys[i + 1][1], smoothstep(k, keys[i][0], keys[i + 1][0]));
  };
  const setKeys = (keys, list) => list.forEach(([time, x, y, z], i) => { keys[i][0] = time; keys[i][1].set(x, y, z); });
  self.pose = (want, dt, time) => {
    if (!warmed && audio()) { warmed = true; warm(); } // unduh suara di latar begitu Gipsy dipakai, supaya tembakan pertama sudah berbunyi
    const on = state.phase !== 'idle';
    if (state.phase === 'charge' && t < 0.02) start.set(want); // mulai dari pose apa pun karakter sedang berdiri
    enter = approach(enter, on && state.phase !== 'end' ? 1 : 0, on ? 2.6 : 2.4, dt); // masuk pelan, ikut suara
    fireK = approach(fireK, state.phase === 'fire' || state.phase === 'end' ? 1 : 0, state.phase === 'fire' ? 16 : 4, dt);
    self.busy = on || enter > 0.05;
    if (enter < 0.001) { self.reach = null; return; }
    const ct = state.phase === 'charge' ? t : CHANT.me2;
    clip([[0, start], [CHANT.ka, STANCE], [CHANT.me, DRAW], [CHANT.ha, CHARGE], [CHANT.me2, DEEP]], ct, tmp);
    blend(tmp, tmp, FIRE, fireK); blend(tmp, tmp, PUSH, smoothstep(big, 0.3, 2) * fireK);
    // gemetar menahan tenaga: hanya naik-turun, tidak bergoyang ke samping
    tmp[C.hy] += (state.phase === 'charge' ? charge * 0.5 : fireK * (0.3 + 0.25 * big)) * 0.5 * Math.sin(time * 31);
    if (host.mode === 'fly') { // melayang: kaki ikut badan, tidak menapak
      for (const i of LEGS) tmp[i] = AIR[i];
      tmp[C.air] = 1; tmp[C.hy] *= 0.3; tmp[C.bp] -= 0.12 * fireK * (1 + big);
    }
    blend(want, want, tmp, enter);

    // tangan: bertemu di depan dada (Ka) -> ditarik ke pinggang kanan (Me-Ha) -> menangkup (Me) -> lurus ke depan (HA)
    const L = host.rig.armLength, sh = host.rig.shoulder, hip = host.rig.hip, gap = 0.05 + 0.1 * charge;
    setKeys(keysR, [[0, sh.x * 0.6, hip + 0.15 * L, sh.z + 0.2 * L], [CHANT.ka, -gap * L, sh.y - 0.22 * L, sh.z + 0.6 * L], [CHANT.me, sh.x * 0.7, hip + 0.3 * L, sh.z + 0.15 * L], [CHANT.ha, sh.x * 1.05, hip + 0.06 * L, sh.z - 0.24 * L], [CHANT.me2, sh.x * 1.08, hip + 0.02 * L, sh.z - 0.26 * L]]);
    setKeys(keysL, [[0, -sh.x * 0.6, hip + 0.15 * L, sh.z + 0.2 * L], [CHANT.ka, gap * L, sh.y - 0.22 * L, sh.z + 0.6 * L], [CHANT.me, sh.x * 0.55, hip + 0.52 * L, sh.z + 0.2 * L], [CHANT.ha, sh.x * 0.9, hip + (0.3 + 0.08 * charge) * L, sh.z - 0.2 * L], [CHANT.me2, sh.x * 0.92, hip + 0.4 * L, sh.z - 0.22 * L]]);
    keyVec(keysR, ct, reachR).lerp(A.set(-0.05 * L, sh.y - 0.1 * L, sh.z + 1.05 * L), fireK);
    keyVec(keysL, ct, reachL).lerp(B.set(0.05 * L, sh.y - 0.1 * L, sh.z + 1.05 * L), fireK);
    // telapak (referensi): saat mengisi, kedua telapak menangkup bola (kanan di bawah menghadap atas, kiri di atas menghadap bawah, jari ke depan);
    // saat "HA", kedua telapak didorong menghadap ke depan, pangkal telapak bertemu, jari kanan ke bawah dan jari kiri ke atas
    faceR.f.set(-0.25, 0, 1).lerp(P.set(0, -1, 0.35), fireK); faceR.n.set(0, 1, 0).lerp(N.set(0, 0, 1), fireK);
    faceL.f.set(-0.25, 0, 1).lerp(P.set(0, 1, 0.35), fireK); faceL.n.set(0, -1, 0).lerp(N.set(0, 0, 1), fireK);
    self.reach = { k: enter, R: reachR, L: reachL, pole: [0.7, -1, -0.3], palm: { R: faceR, L: faceL } };
    // badan menghadap ke arah kursor (kamera diam): setelah skill selesai tombol W berjalan ke arah itu
    if (state.phase === 'charge' && skipAim <= 0) { // hanya selama mengisi: begitu dilepas, arah terkunci
      const want = Math.atan2(goal.x - host.focus.x, goal.z - host.focus.z), diff = Math.atan2(Math.sin(want - host.heading), Math.cos(want - host.heading));
      host.heading += diff * (1 - Math.exp(-(state.phase === 'charge' ? 3.2 : 6) * dt));
    }
  };

  // ---- efek (dipanggil karakter setelah rig.apply) ----
  const billboard = (m, at, size, sx = 1) => { m.position.copy(at); m.quaternion.copy(world.camera.quaternion); m.scale.set(size * sx, size, size); };
  const hideAll = () => { for (const m of parts) m.visible = false; arcs.visible = coils.visible = false; light.intensity = tipLight.intensity = 0; Object.assign(world.screen, { chroma: 0, vignette: 0, lines: 0 }); world.screen.wave.w = 0; };
  self.update = (dt, time) => {
    sparks.update(time); mist.update(time);
    if (scar) { // parit: memanas saat ditembus sinar, lalu mendingin
      if (state.phase !== 'fire') scar.heat = Math.max(0, scar.heat - dt * 0.12);
      syncScars();
      if (scar.heat === 0) scar = null;
    }
    if (state.phase !== 'idle' && !can()) { self.cancel(); return; } // terpental / keluar / mendarat: batalkan
    if (state.phase === 'idle') { // musik memudar beberapa detik setelah skill selesai
      idleFor += dt;
      if (idleFor > 4 && snd.music) { snd.music.stop(3); snd.music = null; }
      if (enter < 0.001) hideAll();
      return;
    }
    t += dt;
    if (state.phase === 'fire' && state.hold && !world.free && host.energy <= 0) self.dry(); // lewat self supaya ikut terkirim ke lawan
    if ((skipAim -= dt) <= 0 && state.phase === 'charge' && host.target.distanceToSquared(host.focus) > 25) { goal.copy(host.target); goal.y = Math.max(goal.y, 0); } // sasaran dari kursor (kalau menunjuk langit, titik jauh di arah itu)
    const armM = host.rig.armLength * host.scale;
    // bola tepat di tengah kedua telapak
    host.rig.palm(host.rig.R, palmR); host.rig.palm(host.rig.L, palmL);
    center.copy(palmR).add(palmL).multiplyScalar(0.5);
    if (state.phase === 'charge') {
      V.copy(goal).sub(center).normalize(); V.y = clamp(V.y, -0.55, 0.45); V.normalize();
      if (world.sun?.ready() && V.dot(world.sun.dir) > 0.96) V.copy(world.sun.dir); // bidikan dekat matahari "menempel" ke matahari
      dir.lerp(V, 1 - Math.exp(-10 * dt)).normalize(); // sinar menyusul kursor, tapi hanya sebelum dilepas
      lockDir.copy(dir);
    } else dir.copy(lockDir); // sudah dilepas: arah terkunci, tidak bisa dibelokkan lagi
    if (fireK > 0.3) center.addScaledVector(dir, armM * 0.06 * fireK); // telapak terbuka ke depan: bola sedikit di depannya, tetap di tengah

    // --- mengumpulkan tenaga, pelan mengikuti suku kata ---
    if (state.phase === 'charge') charge = chargeAt(t);
    if (state.phase === 'charge') host.mien?.show({ rage: 0.7, grit: 0.4, open: 0.4 * Math.max(0, Math.sin(t * 4.6)) }); else if (state.phase === 'fire') host.mien?.show({ open: 1, rage: 1 }); // mulut mengikuti suku kata, lalu "HA"
    self.progress = charge; // dipakai karakter berklip: pose mengisi ikut suku kata ka-me-ha-me
    const gather = state.phase === 'charge' ? charge : 0, ballR = armM * (0.04 + 0.3 * gather);
    orb.visible = (state.phase === 'charge' && charge > 0.02) || (state.phase === 'fire' && t < 0.3);
    if (orb.visible) { billboard(orb, center, ballR * 3.2 * (state.phase === 'fire' ? 1 - 0.85 * smoothstep(t, 0, 0.12) : 1)); orbU.time.value = time; orbU.power.value = 0.7 + 0.8 * gather; orbU.ring.value = smoothstep(gather, 0.25, 0.7); }
    // pendar raksasa di sekitar bola: makin penuh tenaga makin besar, menyelimuti badan
    halo.visible = orb.visible;
    if (halo.visible) { billboard(halo, center, armM * glowK() * (1.2 + 5 * gather * gather) * (state.phase === 'fire' ? 1 - smoothstep(t, 0, 0.25) : 1)); haloU.time.value = time; haloU.power.value = 0.12 + 0.22 * gather; haloU.ring.value = 0; }
    spokes.visible = state.phase === 'charge' && charge > 0.12;
    if (spokes.visible) { billboard(spokes, center, armM * glowK() * (2 + 11 * smoothstep(charge, 0.12, 1))); spokeU.time.value = time; spokeU.power.value = 1.6 * smoothstep(charge, 0.12, 0.8); }
    if (state.phase === 'charge') {
      for (let i = Math.floor(dt * (40 + 700 * charge * charge) + Math.random()); i > 0; i--) { // percikan tersedot ke bola
        const life = rnd(0.35, 0.8); P.copy(center).add(N.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(armM * rnd(0.6, 2.2) * (0.4 + charge)));
        sparks.emit(P, V.copy(center).sub(P).divideScalar(life), life, rnd(0.15, 0.6) * (0.6 + charge) * Kc(), 1, -1e3);
      }
      if (charge > 0.35 && (arcDue -= dt) <= 0) { // petir kecil di sekitar bola (Ha, Me)
        arcDue = 0.07; const out = [];
        for (let i = 0; i < 1 + Math.floor(smoothstep(charge, 0.55, 1) * 4); i++) ribbon(jagged(center.clone(), center.clone().add(N.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(ballR * rnd(1.6, 3.5))), ballR * 0.5, 4), 0.05, world.camera, out);
        arcs.set(out);
      }
      if (charge > 0.6 && Math.random() < dt * 25 * charge) { // pasir di kaki berputar terangkat
        const a = Math.random() * 6.28, r = rnd(4, 14) * Kc(), g = heightAt(host.focus.x + Math.cos(a) * r, host.focus.z + Math.sin(a) * r);
        dust.emit(P.set(host.focus.x + Math.cos(a) * r, g + 0.3, host.focus.z + Math.sin(a) * r), V.set(-Math.sin(a) * 9, rnd(1, 6), Math.cos(a) * 9).multiplyScalar(Kc()), rnd(1, 2.4), rnd(1.5, 4) * Kc(), 0.35, g);
      }
      snd.whine?.level?.(0.15 + 0.6 * charge);
      world.shake(0.1 + 0.5 * charge * charge);
    }
    arcs.visible = state.phase === 'charge' && charge > 0.35;
    light.position.copy(center);
    light.intensity = (state.phase === 'charge' ? 40 + 700 * charge : Math.max(0, 50 * power * (1 + big) * (state.phase === 'end' ? 1 - endT / 0.7 : 1))) * K() ** 1.5; light.distance = 160 * Kc(); // lampu seukuran karakter: kalau tidak, tanah di sekitar karakter kecil terbakar putih

    // --- menciut lalu meledak: cincin singkat saat "HA" ---
    for (const b of blasts) { // cincin mengembang dan memudar dalam 0,7 detik
      b.age += dt; b.m.visible = b.age < 0.7;
      if (b.m.visible) { const k = 1 - (1 - b.age / 0.7) ** 3; b.m.position.copy(center); b.m.quaternion.setFromUnitVectors(Z, dir); b.m.scale.setScalar(armM * (0.5 + b.size * k)); b.m.material.opacity = (1 - b.age / 0.7) ** 1.5 * 0.9; }
    }
    if (state.phase === 'fire' && (blastDue -= dt) <= 0) { blastDue = big > 0.05 ? 0.45 : 9; blastRing(big > 0.05 ? 9 + 5 * big : 7); } // tiap tembakan, lalu berulang selama sinar besar ditahan
    if (state.phase !== 'fire') blastDue = 0;
    squash.visible = state.phase === 'fire' && t < 0.35;
    if (squash.visible) { squash.position.copy(center); squash.quaternion.setFromUnitVectors(Z, dir); squash.scale.setScalar((2 + 50 * smoothstep(t, 0.08, 0.35)) * K()); squash.material.opacity = 1 - smoothstep(t, 0.1, 0.35); }

    // --- sinar ---
    const firing = state.phase === 'fire' || state.phase === 'end';
    if (state.phase === 'fire') {
      big = approach(big, bigTarget, 1.6, dt);
      if (state.hold) snd.roar?.level?.(0.3 + 0.3 * big);
      else if (t > fireDur) go('timeout');
      if (t > 0.5 && world.sun?.ready() && dir.dot(world.sun.dir) > 0.985) world.sun.hit(); // sinar mengarah ke matahari: kena
      world.shake(0.5 + 0.6 * big);
    }
    if (state.phase === 'end') { endT += dt; if (endT > 1.1) { go('done'); hideAll(); return; } }
    beam.visible = flare.visible = firing && t > 0.06;
    if (beam.visible) {
      const fade = state.phase === 'end' ? 1 - smoothstep(endT, 0, 0.9) : 1;
      const rad = (9 + 10 * charge) * (1 + (K() < 1 ? 2.8 : 1.8) * big) * K() * (K() < 1 ? 0.5 : 1); beamRad = rad * fade * smoothstep(t, 0.06, 0.24); // karakter kecil: sinar seramping bahu, tidak menutupi badan
      // sinar menjulur 520 m/detik sampai menabrak tanah (atau 700 m)
      const ground = aimPoint(center.clone(), dir, world.solid ?? heightAt, [], 700 * (world.reach?.() ?? 1)); // sinar tertahan atap gedung sampai gedungnya runtuh
      hit.set(ground.x, ground.y, ground.z);
      const full = center.distanceTo(hit);
      if (state.phase === 'fire' && (beamDue -= dt) <= 0) { beamDue = 0.15; world.beam?.(center.x, center.z, center.x + dir.x * ext, center.z + dir.z * ext, Math.max(rad * 1.8, 14 * (world.mapScale?.() ?? 1)), 1.4 + big, center.y, center.y + dir.y * ext); } // menyapu gedung sepanjang sinar
      ext = Math.min(full, ext + dt * 520 * (world.reach?.() ?? 1));
      const onGround = ext >= full - 0.5 && full < 690 * (world.reach?.() ?? 1);
      const retract = state.phase === 'end' ? ext * smoothstep(endT, 0, 0.9) : 0; // akhir: ekor menyusul ke depan
      beam.position.copy(center); beam.quaternion.setFromUnitVectors(Z, dir);
      for (const v of [beamU, sheathU]) { v.len.value = Math.max(ext, 0.5); v.start.value = retract; v.time.value = time; }
      beamU.axis.value.copy(dir); beamU.origin.value.copy(center);
      beamU.rad.value = rad; sheathU.rad.value = rad * 1.55;
      beamU.power.value = 0.95; sheathU.power.value = 0.45;
      if ((swirlDue -= dt) <= 0 && state.phase === 'fire') { swirlDue = 0.08; const r = swirls.find(r => r.age > 0.7) ?? swirls[0]; r.age = 0; r.z = rnd(2, 12); }
      for (const r of swirls) {
        r.age += dt; r.z += dt * 280; r.m.visible = r.age < 0.7 && r.z < ext;
        if (r.m.visible) { r.m.position.set(0, 0, r.z); r.m.scale.setScalar(rad * (1.4 + 1.6 * r.age)); r.m.material.opacity = (1 - r.age / 0.7) * 0.2; } // riak tekanan tipis di sekeliling sinar
      }
      // pusaran petir berputar mengelilingi sinar
      const out = [];
      for (let k = 0; k < 2; k++) {
        const pts = [];
        for (let i = 0; i <= 40; i++) { const z = ext * i / 40, a = z * 0.08 - time * 9 + k * Math.PI; pts.push(V.set(Math.cos(a) * rad * 1.15, Math.sin(a) * rad * 1.15, z).applyQuaternion(beam.quaternion).add(center).add(N.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(rad * 0.12)).clone()); }
        ribbon(pts, rad * 0.05, world.camera, out);
      }
      coils.set(out); coils.visible = true;
      billboard(flare, center, armM * glowK() * (0.5 + 0.6 * big), 7);
      flareU.power.value = 0.8 * fade;
      P.copy(center).addScaledVector(dir, ext);
      tip.visible = tipSpokes.visible = true;
      billboard(tip, P, rad * 3.2 * smoothstep(ext, 6, 40)); tipU.time.value = time; tipU.power.value = 1.1 * fade;
      billboard(tipSpokes, P, rad * 8); tipSpokeU.time.value = time; tipSpokeU.power.value = (onGround ? 1 : 0.4) * fade;
      tipLight.position.copy(P).addScaledVector(dir, -4); tipLight.intensity = 1800 * power * (1 + big) * fade * K(); tipLight.distance = 240 * Kc();
      for (let i = Math.floor(dt * 60 * (1 + big) + Math.random()); i > 0; i--) { P.copy(center).addScaledVector(dir, rnd(0, ext)); mist.emit(P.add(N.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(rad)), N.multiplyScalar(3), rnd(0.4, 0.9), rad * rnd(0.5, 1.1), 0.12, -1e3); }

      // --- parit U di sepanjang jalur sinar, ledakan dan bongkahan di ujungnya ---
      if (state.phase === 'fire' && scar) {
        // parit mulai di titik sinar pertama kali menyentuh tanah (di tanah: depan kaki; terbang: jauh di depan)
        let i = 0; for (; i < 30; i++) { P.copy(center).addScaledVector(dir, ext * i / 30); if (P.y - heightAt(P.x, P.z) < rad * 1.1) break; }
        scar.ax = P.x; scar.az = P.z;
        scar.bx = hit.x + dir.x * rad; scar.bz = hit.z + dir.z * rad;
        const ms = world.mapScale?.() ?? 1; // peta kota 3,5x lebih besar: parit ikut membesar supaya tetap terlihat
        scar.width = Math.max(scar.width, rad * 1.35 * ms);
        scar.depth = Math.min(rad * 1.2 * ms, scar.depth + dt * rad * 1.4 * ms * (onGround ? 1 : 0.6));
        scar.heat = 1;
      }
      if (onGround && state.phase === 'fire') {
        for (boomDue += dt * (2.5 + 2 * big); boomDue >= 1; boomDue--) weapons.explode(P.copy(hit).add(N.set(rnd(-1, 1), 0, rnd(-1, 1)).multiplyScalar(rad)).setY(hit.y), 1.2 + 0.8 * big);
        for (debrisDue += dt * (2 + 3 * big); debrisDue >= 1; debrisDue--) {
          const a = Math.random() * 6.28, r = rnd(25, 90 + 50 * big);
          A.set(hit.x + Math.cos(a) * r, 0, hit.z + Math.sin(a) * r); A.y = heightAt(A.x, A.z);
          weapons.meteor(B.copy(hit).add(N.set(rnd(-6, 6), rnd(50, 120), rnd(-6, 6))), A);
        }
        for (let i = Math.floor(dt * 140 * (1 + big) + Math.random()); i > 0; i--) { const a = Math.random() * 6.28, sp = rnd(20, 70) * (0.7 + 0.4 * big); dust.emit(P.set(hit.x, hit.y + 0.5, hit.z), V.set(Math.cos(a) * sp, rnd(4, 30), Math.sin(a) * sp), rnd(1.5, 3.5), rnd(4, 12) * (0.8 + 0.4 * big) * Kc(), 0.5, hit.y); }
        for (let i = Math.floor(dt * 200 + Math.random()); i > 0; i--) sparks.emit(P.copy(hit), V.set(rnd(-1, 1), rnd(0.2, 1.4), rnd(-1, 1)).normalize().multiplyScalar(rnd(20, 90)), rnd(0.4, 1.1), rnd(0.3, 1.1), 1, hit.y - 2);
      }
    } else { for (const m of [tip, tipSpokes, flare]) m.visible = false; coils.visible = false; tipLight.intensity = 0; for (const r of swirls) r.m.visible = false; }

    // --- gelombang kejut mode besar ---
    shockT += dt;
    const sk = shockT / 2.2, grow = (4 + 150 * (1 - (1 - Math.min(1, sk * 1.6)) ** 2)) * Kc();
    shockRing.visible = dome.visible = sk < 1;
    if (sk < 1) {
      shockRing.position.copy(shockAt).y += 0.6; shockRing.scale.setScalar((4 + 260 * (1 - (1 - sk) ** 3)) * Kc()); shockRing.material.opacity = (1 - sk) ** 2;
      dome.position.copy(shockAt); dome.scale.setScalar(grow); dome.material.uniforms.strength.value = 0.5 * (1 - Math.min(1, sk * 1.6)) ** 2;
      P.copy(shockAt).project(world.camera);
      A.copy(shockAt).addScaledVector(N.set(1, 0, 0).applyQuaternion(world.camera.quaternion), grow).project(world.camera);
      world.screen.wave.set(P.x * 0.5 + 0.5, P.y * 0.5 + 0.5, Math.abs(A.x - P.x) * 0.5 * world.camera.aspect, (1 - sk) ** 1.5);
    } else world.screen.wave.w = 0;

    // --- layar: tepi pelangi, pinggiran gelap, garis kecepatan; pusatnya di bola ---
    flashK = approach(flashK, 0, 4, dt);
    P.copy(center).project(world.camera);
    world.screen.center.set(clamp(P.x * 0.5 + 0.5, 0, 1), clamp(P.y * 0.5 + 0.5, 0, 1));
    world.screen.chroma = 0.5 * gather * gather + 1.6 * flashK + (state.phase === 'fire' ? 0.25 + 0.3 * big : 0);
    world.screen.vignette = 0.7 * Math.max(gather, fireK * (state.phase === 'end' ? 1 - endT : 1));
    world.screen.lines = state.phase === 'fire' ? 0.6 + 0.25 * big : 0;
  };

  // ---- kamera: tetap di belakang bahu karakter, menatap ke arah sinar; mundur sedikit saat sinar membesar ----
  self.frame = (camera, dt) => {
    const want = state.phase === 'idle' ? 0 : 1;
    cam = approach(cam, want, want ? 2.2 : 1.6, dt);
    if (cam < 0.002) return;
    // saat menembak kamera naik di atas bahu kanan supaya sinar terlihat memanjang ke kejauhan, bukan cuma ujungnya
    // kamera tetap di belakang arah semula (camBase), mundur sesuai besar sinar supaya semuanya masuk layar
    // geser klik kanan / dua jari touchpad / Q/E: kamera ikut berputar dan mendongak; selagi mengisi, bidikan ikut karena kursor menunjuk tempat lain
    const look = camBase.start && world.look(); let tilt = 0;
    if (look) { const d = look.yaw - camBase.last; camBase.heading += Math.atan2(Math.sin(d), Math.cos(d)); camBase.last = look.yaw; tilt = Math.tan(clamp(look.pitch - camBase.start.pitch, -0.7, 0.7)); }
    const f = host.focus, fx = Math.sin(camBase.heading), fz = Math.cos(camBase.heading), back = (26 + 10 * fireK) * Kc() + 1.2 * beamRad, side = (6 + 4 * fireK) * Kc();
    camPos.set(f.x - fx * back - fz * side, f.y + (5 + 9 * fireK) * Kc() + 0.5 * beamRad, f.z - fz * back + fx * side);
    // menatap arah semula, bukan arah sinar: kalau kamera ikut sinar, ray kursor ikut bergeser dan sinar berputar terus (umpan balik)
    lookAt.set(f.x + fx * (55 + 60 * fireK), f.y + (2 - 6 * fireK) * Kc() + 0.3 * beamRad * fireK - tilt * (55 + 60 * fireK), f.z + fz * (55 + 60 * fireK));
    camera.getWorldDirection(from).multiplyScalar(30).add(camera.position);
    camera.position.lerp(camPos, cam);
    camera.lookAt(from.lerp(lookAt, cam));
    camera.fov += (58 + 12 * fireK + 8 * big - camera.fov) * cam;
  };
  return self;
}
