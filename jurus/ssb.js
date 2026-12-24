// Skill Super Saiyan Blue (Ctrl+2), plug n play untuk karakter mana pun yang memenuhi HOST di skill.js.
// Urutan mengikuti video referensi "Goku Awakens Super Saiyan Blue" (detik video -> detik skill, suara teriakan dipotong dari 9,0 dtk):
// Gerakan badan mengikuti video Sparking Zero (goku.js):
//   0-3,6   berdiri tegak kaki lebar mengumpulkan tenaga; debu berputar, batu melayang, petir kecil
//   3,3-4,8 kamera merapat ke wajah, rambut menjadi biru, lengan menyilang di depan wajah
//   4,8     LEDAKAN: kilat putih, pita tenaga berputar, cincin kejut, kawah di tanah, batu terlempar (video 13,8)
//   4,8     merendah dalam dengan tinju terbuka; 8,2 berdiri lagi di dalam aura; 11,5 auranya meledak sekali lagi (lembaran V terbuka, pita merah dan biru berputar melebar, sobekan api terlempar), badan tetap diam; 12,4 kembali ke pose diam
//   4,8-11,5 pilar aura raksasa menembus langit, serpihan kristal biru beterbangan (video 16-20)
//   11,5-14,5 pilar menyusut menjadi aura api tipis yang membungkus badan, berdiri tegak tenang (video 23-25)
// Setelah berubah: aura tetap menyala dan berkilau naik, musik tema DBS mengalun; Ctrl+2 lagi untuk kembali normal.
import * as THREE from 'three';
import { pose, blend, clip, C } from '../tokoh/rig.js';
import { BRACE, CROSS, LUNGE, straightWrists, paintHair as paint } from './goku.js';
import { makeParticles } from '../inti/fx.js';
import { jagged, ribbon, makeBoltMesh } from '../inti/lightning.js';
import { SCARS, syncScars } from '../inti/world.js';
import { makeGroundAura, limbsOf, wrap, carry } from './aura.js';
import { TONES, makeDome, makeSheets, makeSwirl, makeWisps } from './kiaura.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, clamp, lerp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
export const SSB = { strain: 2.4, burst: 4.8, settle: 11.5, done: 14.5, hair: 4 };
const MOVES = [[0.9, BRACE], [1, BRACE], [4.2, BRACE], [SSB.burst - 0.2, CROSS], [SSB.burst + 0.15, LUNGE], [SSB.burst + 0.2, LUNGE], [8.2, LUNGE], [9.2, BRACE], [9.3, BRACE], [SSB.done, BRACE]]; // sesudah CALM badan kembali sendiri ke pose diam, tanpa gerakan lengan
const CALM = 12.4;

// di udara: kaki menggantung lurus sedikit terbuka
const AIR = pose({ air: 1, R: { a: [8, 9, 1], tp: 0.8, kn: 0.15 }, L: { a: [8, 9, -1], tp: 0.8, kn: 0.15 } });
const LEGS = ['ax', 'ay', 'az', 'tp', 'ty', 'kn'].flatMap(k => [C[k + 'R'], C[k + 'L']]);

const NOISE = `float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
  float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
  float fbm(vec2 q){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * n2(q); q = q * 2.03 + 17.3; a *= .5; } return v; }`;
// pilar All Father Thor (allfather.js): cangkang tetesan air terbalik (lebar di pinggang, runcing di atas); lidah api mengalir ke atas di tepi siluet,
// tengahnya tembus pandang supaya badan tetap terlihat, inti tepi cyan-putih, luar biru (warna referensi)
export const AURA_VERT = `uniform float time, flare; varying vec3 vN, vW; varying float vY, vA;
  ${NOISE}
  void main(){
    vec3 p = position; float y = uv.y, a = atan(p.z, p.x);
    float n = n2(vec2(a * 2.2 + y * 1.5, y * 3. - time * 2.4)) * .65 + n2(vec2(a * 5. - time * .7, y * 7. - time * 4.5)) * .35, tip = smoothstep(.4, 1., y);
    p.xz *= 1. + (n - .5) * .55 * (.35 + tip);
    p.y += tip * (n - .25) * .9 * flare; // lidah api menjulur ke atas
    vec4 w = modelMatrix * vec4(p, 1.);
    vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; vY = y; vA = a;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
export const AURA_FRAG = `uniform float time, power, white; uniform vec3 tint; varying vec3 vN, vW; varying float vY, vA;
  ${NOISE}
  void main(){
    vec3 v = normalize(cameraPosition - vW);
    float f = abs(dot(normalize(vN), v)), rim = pow(1. - f, 2.);
    float flow = fbm(vec2(vA * 2.5 + sin(vY * 3. + time) * .2, vY * 4. - time * 3.5));
    float streak = pow(n2(vec2(vA * 9., vY * 2.5 - time * 6.)), 3.);
    // lidah api: hanya bagian aliran yang kuat yang menyala, jadi tepinya pecah-pecah seperti api, bukan cangkang mulus
    float tongue = smoothstep(.38, .7, flow + rim * .35 - vY * .2);
    float body = rim * tongue * (.6 + .8 * flow) + streak * .5 * rim * tongue + .04 * flow;
    float fade = smoothstep(0., .1, vY) * (1. - smoothstep(.55, 1., vY));
    vec3 col = mix(tint, vec3(.08, 1.1, 2.8), smoothstep(.45, .85, flow));
    col = mix(col, vec3(.9, 2.2, 3.), smoothstep(.75, 1., rim * flow * 1.4) * white);
    gl_FragColor = vec4(col * body * fade * power, 1.);
  }`;
// aura yang menempel di badan (cara game anime: salinan mesh karakter yang digelembungkan mengikuti normal, ikut skinning/animasi),
// lalu ditarik ke atas oleh noise menjadi lidah api biru listrik; tepinya tajam seperti anime, tengahnya tembus pandang
export const BODY_VERT = `#include <common>
  #include <skinning_pars_vertex>
  uniform float time, inflate, lift; varying vec3 vW, vN;
  ${NOISE}
  void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 wp = modelMatrix * vec4(transformed, 1.);
    vec3 wn = normalize(mat3(modelMatrix) * objectNormal);
    float fl = n2(vec2((wp.x + wp.z) * .3 + wn.x * 2., wp.y * .25 - time * 2.6)) * .7 + n2(vec2((wp.x - wp.z) * .9, wp.y * .7 - time * 5.)) * .3;
    wp.xyz += wn * inflate * (.55 + .9 * fl);
    wp.y += lift * fl * fl * smoothstep(-.6, 1., wn.y + .2); // bagian yang menghadap ke atas menjulur paling tinggi
    vW = wp.xyz; vN = wn;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
export const BODY_FRAG = `uniform float time, power, edge, white, crisp; uniform vec3 tint; varying vec3 vW, vN;
  ${NOISE}
  void main(){
    vec3 v = normalize(cameraPosition - vW);
    float rim = 1. - abs(dot(normalize(vN), v));
    float flow = fbm(vec2((vW.x + vW.z) * .32, vW.y * .28 - time * 3.2));
    float flame = smoothstep(.5 - crisp, .5 + crisp, flow * .9 + rim * .45 + .05);
    float a = pow(rim, edge) * flame;
    vec3 col = mix(tint, vec3(.0, .95, 3.2), smoothstep(.45, .85, flow));
    col = mix(col, vec3(.7, 2.2, 3.6), pow(rim, 5.) * white);
    gl_FragColor = vec4(col * a * power, 1.);
  }`;
// sinar jarum yang memancar dari badan saat ledakan: dipakai allfather.js
export const SPIKES = `uniform float time, power; varying vec2 p;
  float h(float x){ return fract(sin(x * 78.233) * 43758.5); }
  void main(){
    float r = length(p), a = atan(p.y, p.x), u = a / 6.2831853 * 40.;
    float id = floor(u), f = abs(fract(u) - .5), len = .35 + .6 * h(id) + .1 * sin(time * 7. + id);
    float ray = (1. - smoothstep(0., .22 * (1. - r), f)) * smoothstep(len, len * .2, r) * step(.25, h(id + 9.));
    vec3 col = vec3(.35, .75, 2.4) * ray * 2. + vec3(2.2, 2.8, 3.4) * exp(-r * r * 30.) + vec3(.3, .6, 2.) * exp(-r * 5.) * .6;
    gl_FragColor = vec4(col * power * (1. - smoothstep(.9, 1., r)), 1.);
  }`;

export function makeSuperSaiyanBlue(host, world) {
  const { scene, heightAt, dust } = world;
  const key = { code: 'Digit2', ctrl: true };
  const audio = () => world.audio();

  // ---- benda efek ----
  const flat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 128).rotateX(-Math.PI / 2), flat(new THREE.Color(1.6, 3, 6)));
  // serpihan kristal biru (video 17-18) dan batu yang terangkat lalu terlempar
  const SHARDS = 120, ROCKS = 40;
  const shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0).scale(0.3, 1, 0.3), flat(new THREE.Color(1.4, 3, 4.6)), SHARDS);
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.95, flatShading: true }), ROCKS);
  rocks.castShadow = true;
  const shardS = Array.from({ length: SHARDS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), age: 9, life: 1, s: 1, spin: 0 }));
  const rockS = Array.from({ length: ROCKS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: 1, lift: 0, home: 0, state: 'off' }));
  // tiga lapis aura badan: garis cahaya tipis di kulit, lidah api biru, dan api luar besar yang lebih gelap
  const layers = [
    { inflate: 0.18, lift: 0, edge: 3, white: 0.5, crisp: 0.2, tint: [0.05, 0.7, 2.6], power: 0.45 },
    { inflate: 0.9, lift: 3.5, edge: 1.6, white: 0.3, crisp: 0.07, tint: [0.0, 0.3, 2.2], power: 0.32 },
    { inflate: 2.2, lift: 8, edge: 1.3, white: 0.1, crisp: 0.05, tint: [0.0, 0.1, 1.4], power: 0.18 }
  ].map(o => ({ ...o, uniforms: { time: { value: 0 }, power: { value: 0 }, inflate: { value: o.inflate }, lift: { value: o.lift }, edge: { value: o.edge }, white: { value: o.white }, crisp: { value: o.crisp }, tint: { value: new THREE.Color(...o.tint) } } }));
  const shells = [];
  // aura hanya di mesh terbesar (maks. 4): model dengan belasan potongan mesh (Goku 17) kalau semuanya diberi lapisan, layar ditimpa puluhan lapis transparan dan FPS jatuh
  const bodyMeshes = []; host.root.traverse(o => { if (o.isMesh && !o.userData.aura) bodyMeshes.push(o); });
  bodyMeshes.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count);
  for (const o of bodyMeshes.slice(0, 4)) for (const l of layers) {
    const m = o.clone(); // SkinnedMesh.clone memakai rangka yang sama, jadi aura ikut bergerak
    m.material = new THREE.ShaderMaterial({ uniforms: l.uniforms, vertexShader: BODY_VERT, fragmentShader: BODY_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, fog: false }); // satu sisi: separuh lapisan transparan
    m.castShadow = m.receiveShadow = false; m.userData.aura = true; m.visible = false; m.frustumCulled = false; m.layers.set(1);
    shells.push({ m, parent: o.parent });
  }
  for (const s of shells) s.parent.add(s.m);
  const dome = makeDome(world, host.hip * host.scale * 1.65, { order: 5 /* di depan bola ledakan jurus */ }), sheets = makeSheets(world, TONES.blue); dome.col.forEach((c, i) => c.copy(TONES.blue[i]));
  const swirl = makeSwirl(world, new THREE.Color(0, 0.42, 1), new THREE.Color(1, 0.015, 0.1), { count: 18 }), wisps = makeWisps(world, [new THREE.Color(0, 0.62, 1), new THREE.Color(1, 0.03, 0.04), new THREE.Color(0, 0.4, 1)], 12);
  const parts = [ring, shards];
  const paintHair = on => on ? paint(host, 'blue') : paint(host);
  for (const m of parts) { m.layers.set(1); m.frustumCulled = false; m.visible = false; scene.add(m); }
  rocks.frustumCulled = false; rocks.visible = false; scene.add(rocks);
  const arcs = makeBoltMesh(scene, [3, 6, 14]), follow = carry(arcs, host), limbs = limbsOf(host.rig, 0.85), floor = makeGroundAura(host, world, { tint: [0.1, 0.75, 2.6] });
  const sparks = makeParticles({ max: 2400, color: 0x9fe4ff, drag: 0.4, fire: true });
  const glow = makeParticles({ max: 900, color: 0x6fc4ff, drag: 1.1, grow: 3, swirl: 1.2, fire: true });
  scene.add(sparks.mesh, glow.mesh);
  const light = new THREE.PointLight(0x5fb8ff, 0, 160, 1.3);
  scene.add(light);

  // ---- keadaan ----
  // phase: idle (biasa) · rise (sedang berubah, badan terkunci) · blue (sudah berubah, bebas bergerak) · down (kembali normal)
  const self = { key, busy: false, reach: null, phase: 'idle', blue: false };
  let t = 0, enter = 0, aura = 0, pillarK = 0, burstK = 0, flashK = 0, ringT = 9, hug = 1, shardDue = 0, sparkDue = 0, dustDue = 0, arcDue = 0, scar = null, warmed = false, music = null, voice = null, hum = null;
  const start = pose(), tmp = pose(), keys = [[0, start], ...MOVES], wrists = straightWrists(host.rig);
  const feet = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), camPos = new THREE.Vector3(), lean = new THREE.Vector3(0, 1, 0), trailV = new THREE.Vector3(), lastFeet = new THREE.Vector3(), look = new THREE.Vector3(), from = new THREE.Vector3();
  let cam = 0, camYaw = 0;
  const size = () => host.hip * host.scale * 1.65; // tinggi karakter (m)
  const dk = () => Math.min(1, size() / 13.5); // efek mengecil bersama karakter (Gipsy = 1)
  const warm = () => Promise.all(['ssbVoice', 'dbs', 'powerup'].map(n => audio()?.preload(n))).catch(() => {});

  const can = () => host.active && (host.mode === 'stand' || host.mode === 'fly');
  self.setForm = on => { if (on) { self.phase = 'blue'; self.blue = true; paintHair(true); } else if (self.phase === 'blue') powerDown(); }; // tanpa animasi: menyamakan model lawan (net.js)
  const theme = () => { music ??= audio()?.play('dbs', { offset: 0, volume: 1.3, loop: true, loopStart: 9.4, loopEnd: 69.2 }); };
  const settle = () => { self.phase = 'blue'; self.blue = true; host.music = 'dbs'; hum?.stop(0.2); hum = audio()?.play('powerup', { volume: 1.2, loop: true, loopStart: 3.0, loopEnd: 8.2431 }); };
  self.wear = () => { if (self.phase === 'blue') return; settle(); theme(); paintHair(true); }; // berubah di dalam jurus lain (genkidama.js)
  self.press = () => {
    if (self.phase === 'idle' && can() && !host.skill?.busy) begin();
    else if (self.phase === 'blue' && !host.skill?.busy) powerDown();
  };
  self.release = () => {};
  self.space = () => {};

  function begin() {
    host.skill?.list.find(s => s.ultra)?.setForm(false);
    self.phase = 'rise'; t = 0; start.set(host.lastPose ?? start); camYaw = host.heading;
    audio()?.dim(0.4);
    warm().then(() => { if (self.phase === 'rise') voice = audio()?.play('ssbVoice', { offset: t, volume: 1.5 }); }); // disusulkan bila baru selesai dimuat
    for (const r of rockS) { // batu di sekeliling mulai terangkat
      const a = Math.PI / 2 - camYaw - 0.35 + rnd(0.7, 5.58) /* tidak di antara kamera dan karakter */, d = rnd(0.6, 2) * size();
      r.p.set(host.x + Math.cos(a) * d, 0, host.z + Math.sin(a) * d); r.p.y = heightAt(r.p.x, r.p.z) - 0.6;
      r.home = r.p.y; r.lift = rnd(0.15, 0.6) * size(); r.s = rnd(0.25, 0.9) * size() * 0.08; r.v.set(0, 0, 0); r.r.set(rnd(0, 6), rnd(0, 6), 0); r.state = 'rise'; r.delay = rnd(0, 2.5);
    }
  }
  function burst() {
    const h = size();
    paintHair(true);
    world.flash(0.6); world.shake(3); flashK = 0.8; ringT = 0; host.kick({ hy: -30, sp: -3 });
    theme(); // suara berubah lalu tema DBS, menyambung
    audio()?.play('nuclear', { volume: 0.7, wet: 0.5 }); audio()?.play('bassDrop', { volume: 2.5, wet: 0.3 });
    // kawah bundar di bawah kaki (bentuk parit dengan dua ujung di titik yang sama)
    const low = feet.y - heightAt(feet.x, feet.z) < 4; // di udara: tanah tidak berkawah
    world.blast?.(host.x, host.z, 140 + 260 * dk(), 1.0, host.y); // ledakan aura merobohkan gedung di sekitar (peta kota)
    if (low) scar = SCARS.find(s => s.depth === 0) ?? SCARS.reduce((a, b) => a.heat < b.heat ? a : b);
    if (scar) Object.assign(scar, { ax: host.x, az: host.z, bx: host.x, bz: host.z + 0.01, width: h * 1.1, depth: 0, heat: 0.35 });
    for (let i = 0, n = Math.ceil(420 * dk() ** 1.5), k = dk(); i < n; i++) { const a = Math.random() * 6.28, sp = rnd(40, 120) * k; dust.emit(P.set(feet.x + Math.cos(a) * 4 * k, feet.y + 0.5, feet.z + Math.sin(a) * 4 * k), V.set(Math.cos(a) * sp, rnd(2, 14) * k, Math.sin(a) * sp), rnd(1.4, 3), rnd(6, 16) * k, 0.5, feet.y); }
    for (const r of rockS) if (r.state === 'rise') { // batu terlempar keluar
      N.set(r.p.x - host.x, 0, r.p.z - host.z).normalize();
      r.v.set(N.x * rnd(25, 60) * dk(), rnd(18, 45) * Math.sqrt(dk()), N.z * rnd(25, 60) * dk()); r.state = 'fly';
    }
  }
  function powerDown() { self.phase = 'down'; music?.stop(3); music = null; hum?.stop(2.5); hum = null; host.music = null; }
  self.cancel = () => {
    if (self.phase === 'idle') return;
    voice?.stop(0.3); voice = null; music?.stop(1.5); music = null; hum?.stop(1.2); hum = null; host.music = null; self.phase = 'down'; audio()?.dim(1);
  };
  self.reset = () => { scar = null; };
  // kembali ke menu: karakter berhenti di-update, jadi aura, batu, cahaya, dan rambut biru dimatikan seketika
  self.kill = () => {
    self.cancel();
    self.phase = 'idle'; self.blue = self.busy = false; paintHair(false);
    aura = pillarK = burstK = flashK = enter = cam = 0; ringT = 9;
    floor.kill();
    dome.hide(); sheets.hide(); swirl.hide(); wisps.hide();
    for (const m of [...parts, ...shells.map(s => s.m), rocks, arcs]) m.visible = false;
    for (const r of rockS) r.state = 'off';
    for (const s of shardS) s.age = 9;
    light.intensity = 0; sparks.update(1e9); glow.update(1e9);
    Object.assign(world.screen, { chroma: 0, vignette: 0, lines: 0, dim: 0 }); world.screen.wave.w = 0;
  };

  // ---- pose ----
  self.pose = (want, dt, time) => {
    if (!warmed && audio()) { warmed = true; warm(); }
    host.lastPose = want;
    const on = self.phase === 'rise' && t < CALM;
    if (on && t < 0.02) start.set(want);
    enter = approach(enter, on ? 1 : 0, on ? 4 : 2.5, dt);
    self.busy = self.phase === 'rise' || enter > 0.05;
    if (enter < 0.001) { self.reach = null; return; }
    clip(keys, on ? t : SSB.done, tmp);
    self.stiff = on && t > 4 && t < 10 ? 2.2 : 1;
    // gemetar menahan tenaga: naik-turun saja, makin kuat menjelang ledakan
    const shake = on ? smoothstep(t, 1, SSB.burst) * (1 - smoothstep(t, SSB.settle, CALM)) : 0;
    tmp[C.hy] += shake * 0.6 * Math.sin(time * 37);
    if (host.mode === 'fly') { for (const i of LEGS) tmp[i] = AIR[i]; tmp[C.air] = 1; tmp[C.hy] *= 0.3; }
    blend(want, want, tmp, enter); self.reach = wrists(tmp, enter);
  };

  // ---- efek tiap frame ----
  self.update = (dt, time) => {
    if (self.phase !== 'idle' && !host.active) self.cancel();
    if (self.phase === 'blue' && host.mode === 'rag') self.cancel();
    host.root.getWorldPosition(feet);
    const h = size(), mid = P.copy(feet).setY(feet.y + h * 0.55);
    const rise = self.phase === 'rise';
    if (rise) {
      const before = t; t += dt;
      if (before < SSB.hair && t >= SSB.hair) { paintHair(true); world.flash(0.25); flashK = 0.5; }
      if (before < SSB.burst && t >= SSB.burst) burst();
      if (before < SSB.settle && t >= SSB.settle) { // aura meledak sekali lagi lalu menyusut membungkus badan
        world.flash(0.4); world.shake(2.2); flashK = 0.6; ringT = 0; audio()?.play('kiBurst', { volume: 1.2, rate: 0.86, wet: 0.35 }); audio()?.play('bassDrop', { volume: 1.6, wet: 0.3 });
        for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, sp = rnd(3, 9) * h; dust.emit(N.set(feet.x + Math.cos(a) * h, feet.y + 0.05 * h, feet.z + Math.sin(a) * h), V.set(Math.cos(a) * sp, rnd(0.05, 0.5) * h, Math.sin(a) * sp), rnd(0.9, 2), rnd(0.3, 0.8) * h, 0.24, feet.y); }
      }
      if (t >= SSB.done) { settle(); audio()?.dim(1); } // selesai berubah: suara aura diulang (bagian 3,0 dtk sampai akhir sudah disambung halus) selama masih mode SSB
    }
    const gather = rise ? smoothstep(t, 0.3, SSB.burst) : 0;
    const after = rise ? smoothstep(t, SSB.burst, SSB.burst + 0.4) : 0;
    // aura: berkedip-kedip saat menegang, menyala penuh setelah ledakan, tetap menyala saat sudah berubah
    const want = self.phase === 'blue' ? 0.65 : rise ? Math.max(after, gather * (0.25 + 0.2 * Math.sin(time * 23) ** 2)) : 0;
    aura = approach(aura, want, self.phase === 'down' ? 1.2 : 5, dt);
    pillarK = approach(pillarK, rise && t >= SSB.burst && t < SSB.settle ? 1 : 0, rise && t < SSB.settle ? 6 : 0.9, dt);
    const since = t - (t >= SSB.settle ? SSB.settle : SSB.burst); burstK = rise && t >= SSB.burst && t < SSB.settle ? Math.exp(-since * 1.6) : 0;
    const wave = rise && t >= SSB.settle ? smoothstep(since, 0, 0.08) * (1 - smoothstep(since, 0.9, 2.1)) : 0; // ledakan penutup
    flashK = approach(flashK, 0, 3, dt);
    if (self.phase === 'down' && aura < 0.01 && pillarK < 0.01) { self.phase = 'idle'; self.blue = false; paintHair(false); }

    const on = aura > 0.005 || pillarK > 0.005;
    for (const s of shells) s.m.visible = on;
    if (on) for (const l of layers) { // api makin tinggi dan lebar saat pilar/ledakan
      const u = l.uniforms; u.time.value = time; u.power.value = aura * l.power * (host.bare ? 0 : rise || host.skill?.list.at(-1).busy ? 0.12 : 0.4); // kubahnya yang menyala; badan jangan tertutup cahaya
      u.inflate.value = l.inflate * (1 + 0.8 * pillarK) * dk(); u.lift.value = l.lift * (1 + 1.2 * pillarK) * dk(); // dalam meter: ikut tinggi karakter, kalau tidak aura manusia 1,9 m menjulang 7 m dan menutupi layar
    }
    // kubah aura: tumbuh selama menegang, membuncah di tiap ledakan; sesudah berubah menyusut jadi telur api yang membungkus badan dan tertinggal di belakang gerak (video 16,9-18,7)
    trailV.lerp(V.copy(feet).sub(lastFeet).divideScalar(Math.max(dt, 1e-3)), 1 - Math.exp(-6 * dt)); lastFeet.copy(feet); const fast = trailV.length() / h;
    lean.set(0, 1, 0).addScaledVector(trailV, -0.55 / h / Math.max(1, fast)).normalize(); hug = approach(hug, rise && t < SSB.settle + 0.4 ? 0 : 1, 2.2, dt);
    const big = lerp(rise ? 0.55 + 0.45 * smoothstep(t, 0.5, 2.6) : 1, 0, hug), pop = 1 + 0.55 * burstK;
    dome.show(P.copy(feet).addScaledVector(lean, -0.06 * h), h * (0.42 + 0.48 * big) * pop, h * (1.45 + 0.75 * big) * pop, { time, k: rise ? Math.max(smoothstep(t, 0.4, 1.6), aura) * (1 - 0.9 * wave) : smoothstep(aura, 0, 0.5) * (host.skill?.list.at(-1).busy || host.bare ? 0 : 1), wild: 1 + 0.5 * burstK, hollow: hug, lean });
    sheets.show(feet, h * 2.4 * (0.6 + 0.4 * pillarK + 0.5 * wave), h * (2 + 7 * pillarK + 2.5 * wave), time, Math.max(pillarK, wave), t >= SSB.settle ? smoothstep(since, 0, 0.5) : 0);
    const spin = rise && t >= SSB.burst ? since / 1.8 : 1; if (spin < 1) swirl.show(feet, h * (2.2 + 1.6 * spin), h * 2.6, time, spin, smoothstep(spin, 0, 0.06) * (1 - smoothstep(spin, 0.5, 1))); else swirl.hide();
    wisps.show(feet, h, dt, time, wave > 0.1 ? 45 : self.phase === 'blue' && !host.bare && !host.skill?.list.at(-1).busy ? 3 : 0, wave > 0.1 ? 1 : 0);
    if (rise) host.mien?.show(t < 3.3 ? { grit: 0.55, rage: 0.8 } : t < SSB.burst - 0.12 ? { grit: 1, rage: 1 } : t < 8 ? { open: 1 - 0.25 * smoothstep(t, 6.5, 8), rage: 1 } : t < SSB.settle ? { grit: 0.7, rage: 0.8 } : t < SSB.settle + 0.7 ? { open: 0.8, rage: 1 } : { rage: 0.25 });

    // cincin kejut di tanah
    ringT += dt;
    ring.visible = ringT < 2.4;
    if (ring.visible) { const r = ringT / 2.4; ring.position.set(feet.x, heightAt(feet.x, feet.z) + 0.5, feet.z); ring.scale.setScalar(4 * dk() + h * 18 * (1 - (1 - r) ** 3)); ring.material.opacity = (1 - r) ** 2; }

    // kawah tumbuh cepat lalu panasnya mereda
    if (scar) {
      scar.depth = Math.min(h * 0.28, scar.depth + dt * h * 0.9);
      scar.heat = Math.max(0, scar.heat - dt * 0.05);
      syncScars();
      if (!rise) scar = null;
    }

    // percikan naik (sudah berubah: berkilau pelan; saat berubah: deras), debu berputar ke dalam, petir kecil saat menegang
    const rate = self.phase === 'blue' ? 40 : rise ? 60 + 500 * Math.max(gather * 0.4, pillarK) : 0;
    for (sparkDue += dt * rate * Math.max(0.3, dk()); sparkDue >= 1; sparkDue--) {
      const a = Math.random() * 6.28, d = rnd(0.1, 0.45) * h * (1 + pillarK);
      sparks.emit(N.set(feet.x + Math.cos(a) * d, feet.y + rnd(0, h * 1.1), feet.z + Math.sin(a) * d), V.set(rnd(-1, 1), rnd(6, 18) * (1 + 2 * pillarK) * dk(), rnd(-1, 1)), rnd(0.8, 2), rnd(0.15, 0.45) * dk(), 1, -1e3);
    }
    if (rise) {
      for (dustDue += dt * (40 + 160 * gather) * dk(); dustDue >= 1; dustDue--) { // angin berputar ke arah badan
        const a = Math.random() * 6.28, d = rnd(1, 2.6) * h;
        N.set(feet.x + Math.cos(a) * d, 0, feet.z + Math.sin(a) * d); N.y = heightAt(N.x, N.z) + 0.3;
        dust.emit(N, V.set(-Math.sin(a) * 14 - Math.cos(a) * 6, rnd(0.5, 4), Math.cos(a) * 14 - Math.sin(a) * 6).multiplyScalar(dk()), rnd(1.5, 3), rnd(4, 10) * dk(), 0.35 * (0.4 + gather), N.y);
      }
      for (let i = 0; i < 3; i++) glow.emit(N.set(feet.x + rnd(-1, 1) * h * 0.3, feet.y + rnd(0.1, 1) * h, feet.z + rnd(-1, 1) * h * 0.3), V.set(0, rnd(3, 9), 0), rnd(0.6, 1.2), rnd(1.5, 4) * dk(), 0.12 * Math.max(gather, pillarK) * (1 - 0.8 * pillarK), -1e3); // saat pilar menyala kabutnya ditipiskan: badan harus tetap terlihat
    }
    arcs.visible = false;
    if (rise && t > 1.2 && t < SSB.settle && (arcDue -= dt) <= 0) {
      arcDue = rnd(0.03, 0.09);
      const out = [];
      for (let i = 0; i < 2 + Math.floor(3 * Math.max(gather, pillarK)); i++) {
        const a = Math.random() * 6.28, y = feet.y + rnd(0.15, 1) * h, d = h * rnd(0.25, 0.5);
        ribbon(jagged(N.set(feet.x + Math.cos(a) * d * 0.4, y, feet.z + Math.sin(a) * d * 0.4), V.set(feet.x + Math.cos(a + rnd(-0.6, 0.6)) * d, y + rnd(-2, 4) * dk(), feet.z + Math.sin(a + rnd(-0.6, 0.6)) * d), d * 0.3, 4), 0.07 * Math.max(dk(), 0.25), world.camera, out); // petir seukuran badan
      }
      arcs.set(out);
    } else if (rise && t > 1.2 && t < SSB.settle) arcs.visible = true;
    else if (self.phase === 'blue' || rise && t >= SSB.settle) { // sudah berubah: listrik halus sesekali melilit badan, jauh lebih sedikit dan tipis daripada All Father
      if ((arcDue -= dt) <= 0) {
        arcDue = rnd(0.06, 0.1); const out = [];
        for (const l of limbs) if (Math.random() < 0.16) wrap(out, l, h * 0.0028, h, world.camera);
        arcs.set(out);
      }
      arcs.visible = true;
    }
    follow();
    floor.update(dt, self.phase === 'blue' ? 0.8 : rise ? Math.max(0.5 * gather, after) : 0, h * (1.5 + 1.5 * pillarK), 1 + 2 * pillarK);

    // batu: terangkat pelan lalu terlempar saat ledakan, jatuh, hilang
    let anyRock = false;
    for (let i = 0; i < ROCKS; i++) {
      const r = rockS[i];
      if (r.state === 'off') { M.makeScale(0, 0, 0); rocks.setMatrixAt(i, M); continue; }
      anyRock = true;
      if (r.state === 'rise') { const k = smoothstep(t - r.delay, 0, 2.2); r.p.y = r.home + r.lift * k + Math.sin(time * 2 + i) * 0.3 * k; r.r.x += dt * 0.6; r.r.y += dt * 0.4; }
      else if (r.state === 'fly') {
        r.v.y -= 30 * dt; r.p.addScaledVector(r.v, dt); r.r.x += dt * 5; r.r.z += dt * 3;
        if (r.p.y < heightAt(r.p.x, r.p.z) - 1) { r.state = 'off'; dust.emit(N.copy(r.p), V.set(0, 3, 0), 2, r.s * 6, 0.4, r.p.y); }
      }
      if (self.phase !== 'rise' && r.state === 'rise') r.state = 'off';
      M.compose(r.p, Q.setFromEuler(r.r), S3.setScalar(r.s)); rocks.setMatrixAt(i, M);
    }
    rocks.visible = anyRock; rocks.instanceMatrix.needsUpdate = true;

    // serpihan kristal beterbangan saat pilar
    for (shardDue += dt * (pillarK * 70 + (self.phase === 'blue' ? 3 : 0)); shardDue >= 1; shardDue--) {
      const s = shardS.find(x => x.age >= x.life); if (!s) break;
      const a = Math.random() * 6.28, d = rnd(0.2, 0.8) * h;
      s.p.set(feet.x + Math.cos(a) * d, feet.y + rnd(0, h), feet.z + Math.sin(a) * d); s.v.set(Math.cos(a) * rnd(2, 8), rnd(8, 26), Math.sin(a) * rnd(2, 8));
      s.age = 0; s.life = rnd(1.2, 2.8); s.s = rnd(0.15, 0.45) * h * 0.1; s.spin = rnd(-6, 6);
    }
    let anyShard = false;
    for (let i = 0; i < SHARDS; i++) {
      const s = shardS[i];
      if (s.age >= s.life) { M.makeScale(0, 0, 0); shards.setMatrixAt(i, M); continue; }
      anyShard = true; s.age += dt; s.p.addScaledVector(s.v, dt); s.v.multiplyScalar(1 - dt * 0.6);
      const k = s.s * Math.sin(Math.PI * Math.min(1, s.age / s.life));
      M.compose(s.p, Q.setFromEuler(new THREE.Euler(s.age * s.spin, s.age * s.spin * 0.7, 0)), S3.setScalar(k)); shards.setMatrixAt(i, M);
    }
    shards.visible = anyShard; shards.instanceMatrix.needsUpdate = true;
    sparks.update(time); glow.update(time);

    // cahaya biru yang menerangi badan dan tanah
    light.position.copy(mid);
    light.intensity = (aura * (rise ? 15 : 50) + flashK * 250) * dk() ** 1.5; light.distance = 160 * Math.max(dk(), 0.2); // seukuran karakter

    // layar: hanya saat berubah (kamehameha mengurus layarnya sendiri)
    if (!rise) world.screen.dim = 0;
    if (rise) {
      V.copy(mid).project(world.camera);
      world.screen.center.set(clamp(V.x * 0.5 + 0.5, 0, 1), clamp(V.y * 0.5 + 0.5, 0, 1));
      world.screen.chroma = 0.4 * gather + 1.8 * flashK + 0.4 * pillarK;
      world.screen.vignette = 0.75 * Math.max(gather, pillarK * 0.8);
      world.screen.lines = pillarK * 0.7 + burstK * 0.5;
      world.screen.dim = 0.85 * Math.max(gather * gather, pillarK) * (1 - smoothstep(t, SSB.settle, SSB.done)); // seperti video: sekeliling gelap biru, aura terang
      if (ringT < 1.6) {
        const r = ringT / 1.6; N.copy(feet).addScaledVector(V.set(1, 0, 0).applyQuaternion(world.camera.quaternion), 4 + h * 18 * (1 - (1 - r) ** 3)).project(world.camera);
        const c = P.copy(feet).project(world.camera);
        world.screen.wave.set(c.x * 0.5 + 0.5, c.y * 0.5 + 0.5, Math.abs(N.x - c.x) * 0.5 * world.camera.aspect, (1 - r) ** 1.5);
      } else world.screen.wave.w = 0;
    }
  };

  // ---- kamera: dari depan agak bawah (seperti video), mundur jauh saat pilar supaya puncaknya terlihat, lalu kembali ----
  self.frame = (camera, dt) => {
    const want = self.phase === 'rise' && t < SSB.done - 0.8 ? 1 : 0;
    cam = approach(cam, want, want ? 1.6 : 1.4, dt);
    if (cam < 0.002) return;
    const h = size(), f = host.focus, k = rise01(), yaw = camYaw + 0.18 + t * 0.025; // kamera di depan karakter, menatap wajahnya, bergeser pelan
    const dist = h * (2.1 - 0.5 * smoothstep(t, 0, SSB.burst) + 1.5 * k), up = -h * 0.15 + h * 0.5 * k;
    camPos.set(f.x + Math.sin(yaw) * dist, Math.max(heightAt(f.x, f.z) + 2, f.y + up), f.z + Math.cos(yaw) * dist);
    look.copy(f).y += h * (0.1 + 0.55 * k);
    camera.getWorldDirection(from).multiplyScalar(camera.position.distanceTo(f)).add(camera.position);
    const near = self.phase === 'rise' ? smoothstep(t, 3.1, 3.9) * (1 - smoothstep(t, SSB.burst, SSB.burst + 0.25)) : 0; // merapat ke wajah saat rambut berubah, tersentak mundur saat ledakan
    if (near > 0) { host.rig.headBone.getWorldPosition(P).y += h * 0.05; look.lerp(P, near); camPos.lerp(P.add(V.set(Math.sin(yaw) * 0.6, -0.04, Math.cos(yaw) * 0.6).multiplyScalar(h)), near); }
    // berputar mengelilingi badan, bukan lurus: kamera main ada di belakang, jalur lurus menembus badan
    const p = camera.position, a0 = Math.atan2(p.x - f.x, p.z - f.z), a1 = Math.atan2(camPos.x - f.x, camPos.z - f.z), a = a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * cam, r0 = Math.hypot(p.x - f.x, p.z - f.z), r = r0 + (Math.hypot(camPos.x - f.x, camPos.z - f.z) - r0) * cam;
    p.set(f.x + Math.sin(a) * r, p.y + (camPos.y - p.y) * cam, f.z + Math.cos(a) * r);
    camera.lookAt(from.lerp(look, cam));
    camera.fov += (55 + 15 * k - 15 * near - camera.fov) * cam;
  };
  const rise01 = () => self.phase === 'rise' ? smoothstep(t, SSB.burst, SSB.burst + 1.5) * (1 - smoothstep(t, SSB.settle + 0.9, SSB.done - 0.6)) : 0;
  return self;
}
