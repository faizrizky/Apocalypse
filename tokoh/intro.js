// Pembukaan Iron Man (main bebas), mengikuti adegan masuk di youtube.com/watch?v=4LIIhSHgjTw detik 18-58, dipadatkan jadi 20 detik:
//   0-1,3      gelap total, hanya deru pesawat
//   1,3-5,2    kabin pesawat kargo: lampu jingga di dinding, Iron Man dari belakang; pintu belakang turun, lampu merah berkedip, kota malam terlihat
//   5,2-8      ia berjalan, berlari ke ujung pintu, lalu melompat
//   8-10,2     jatuh di atas lautan lampu kota, pesawatnya lewat di atas; pendorong menyala
//   10,2-18,2  menukik meliuk-liuk di antara kembang api, jejak cahaya di belakangnya
//   18,2       superhero landing
// Pesawat: "Antonov An-26 - full interior" oleh 42manako, CC BY 4.0 (assets/an26.glb, dibuat scripts/plane-glb.py: titik nol di engsel pintu, z ke ekor, meter)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { pose, blend, clip, ARMOR as HERO } from './rig.js';
import { HERO_SLAM } from './jaeger.js';
import { makeDirector } from '../jurus/thor.js';
import { put, tint, NOISE, FLAT, RING } from '../jurus/bijuudama.js';
import { VEIL_V } from '../jurus/genkidama.js';
import { SKY } from '../inti/atmosphere.js';

const { smoothstep, lerp, clamp } = THREE.MathUtils, rnd = THREE.MathUtils.randFloat, UP = new THREE.Vector3(0, 1, 0);
// open, jet, dan hit jatuh tepat di bunyi pintu, pendorong, dan hantaman pada ironman-entrance.m4a: ubah bersama potongan lagunya (CREDITS.md)
export const SHOW = { light: 1.3, open: 3.2, walk: 5.2, leap: 8, jet: 10.2, front: 15.4, ground: 17, hit: 18.29, done: 20.2 };
const T = SHOW, K = 1.35 /* pesawat dibesarkan: kabin aslinya lebih rendah dari Iron Man */, RAMP = Math.atan(0.47), AWAY = 1450, HIGH = 900, NIGHT = -2.55; // NIGHT: sudut matahari, awal malam: sesudah mendarat pun masih gelap hampir dua menit
// video 24,6-26 dtk: kedua lengan mengayun turun, lalu lepas dengan kaki kanan lurus menolak ke belakang dan lutut kiri naik tinggi; lengan kanan terentang, lengan kiri menekuk dengan tinju ke depan (tidak simetris); badan langsung menukik
const GATHER = pose({ air: 0.3, hy: -4, bp: 0.2, sp: 0.02, sy: 0.1, np: -0.2, curl: 1.15, u: [0.36, -0.9, -0.24], f: [0.26, -0.95, 0.14], R: { a: [4, 9, -19], tp: 0.9, kn: 0.1 }, L: { a: [4.5, 12, 2], tp: 0.4, kn: 0.2 } });
const LEAP = pose({ air: 1, hy: 2, bp: 0.22, by: -0.14, br: 0.08, sp: -0.16, sy: 0.24, np: -0.16, curl: 1.15, R: { cu: 0.1, u: [0.92, -0.22, -0.36], f: [0.9, -0.08, -0.2], a: [4.5, 5, -15], tp: 1.25, kn: 0.1 }, L: { cu: 0.25, u: [0.88, 0.05, 0.05], f: [0.12, 0.42, 0.9], a: [7, 20, 4], tp: 0.6, kn: 0.45 } });
const PLUNGE = pose({ air: 1, bp: 0.05, sp: -0.2, sy: 0.08, np: -0.5, curl: 0.9, R: { cu: 0.1, u: [0.88, -0.2, -0.42], f: [0.8, -0.35, -0.48], a: [5, 7, -11], tp: 1.2, kn: 0.15 }, L: { cu: 0.1, u: [0.9, -0.16, -0.28], f: [0.62, 0.1, 0.5], a: [6, 13, -3], tp: 0.9, kn: 0.3 } });
const REACH = pose({ air: 1, hy: 1, bp: 0.14, by: -0.06, br: 0.04, sp: -0.2, sy: 0.15, np: -0.32, curl: 1, R: { cu: 0.12, u: [0.9, -0.12, -0.4], f: [0.86, -0.14, -0.4], a: [5, 8, -16], tp: 1.25, kn: 0.15 }, L: { cu: 0.2, u: [0.9, -0.02, -0.12], f: [0.42, 0.28, 0.75], a: [6.8, 14, -2], tp: 0.8, kn: 0.4 } });
const DART = pose({ air: 1, sp: -0.12, np: -0.95, cu: -0.1, cf: -0.2, u: [0.36, -0.9, -0.24], f: [0.24, -0.95, -0.2], curl: 0.1, hp: 0.15, a: [2.9, 4.6, -1.5], tp: 1.25 });
// detik terhadap saat lepas (T.leap). Satu kurva dari ancang-ancang sampai menukik: tidak ada pose yang ditahan, badannya terus bergerak
const JUMP = [[-0.3, GATHER], [-0.06, GATHER], [0.34, LEAP], [0.85, REACH], [1.5, PLUNGE], [2.45, DART]];
const BRAKE = pose({ air: 1, bp: 0.1, sp: 0.25, np: 0.2, u: [0.75, -0.55, 0.25], f: [0.55, -0.6, 0.55], curl: 0.2, hp: 0.9, R: { a: [6, 14, 7], tp: 0.2, kn: 0.3 }, L: { a: [6, 9, -7], tp: 0.7, kn: 0.2 } });

// ---- kabin: cahayanya dihitung sendiri (deretan lampu jingga, lampu merah di pintu, bulan di luar), jadi jumlah lampu di scene tetap ----
const HULL_V = 'uniform float unit; varying vec3 p, n; varying vec2 t; void main(){ p = position * unit; n = normal; t = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const HULL = `uniform sampler2D map; uniform vec3 tint; uniform float mapped, alpha, lamp, red, open; varying vec3 p, n; varying vec2 t;
  vec3 glow(vec3 at, vec3 N, vec3 c){ vec3 L = at - p; float d = dot(L, L); return c * max(dot(N, L) / sqrt(d) * .8 + .2, 0.) / (.05 + d); }
  void main(){ vec3 N = normalize(n), base = tint * mix(vec3(1.), texture2D(map, t).rgb, mapped); base *= base;
    float cabin = step(abs(p.x), 1.36) * step(-.12, p.y) * step(p.y, 2.) * step(-12., p.z) * step(p.z, 4.6) * step(-.05, dot(N.xy, vec2(0., .95) - p.xy) + abs(N.z) * .3);
    vec3 l = vec3(.004); float z = clamp(floor(p.z / 1.1), -9., -1.);
    for (int i = -1; i < 2; i++) { float q = (min(z + float(i), -1.) + .5) * 1.1; l += (glow(vec3(1.02, 1.32, q), N, vec3(1., .36, .07)) + glow(vec3(-1.02, 1.32, q), N, vec3(1., .36, .07))) * .55 * lamp; }
    l += (glow(vec3(1.1, .3, .5), N, vec3(1., .03, .01)) + glow(vec3(-1.1, .3, .5), N, vec3(1., .03, .01))) * .9 * red; l += vec3(.2, .3, .6) * open * max(N.z * .7 + .3, 0.) * smoothstep(-5., 3., p.z);
    vec3 o = vec3(.05, .065, .11) + vec3(.7, .9, 1.35) * max(dot(N, normalize(vec3(.5, .75, .4))), 0.) + vec3(.16, .13, .12) * max(-N.y, 0.);
    if (!gl_FrontFacing) o *= .06; // kulit luar yang terlihat dari dalam lewat celah pintu
    gl_FragColor = vec4(base * mix(o, l, cabin), alpha); }`;
// ---- lautan lampu kota di bawah: titik-titik menyusuri jalan, bergeser selama pesawatnya melaju ----
const LIGHTS_V = `uniform float k, time, shift, px; attribute vec3 hue; attribute float big; varying vec3 c;
  void main(){ vec3 q = position; q.z = mod(q.z + shift + 3000., 6000.) - 3000.; vec4 m = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * m; float far = -m.z, s = big * px / max(far, 1.);
    c = hue * k * (.75 + .25 * sin(time * (2. + big) + position.x)) * smoothstep(3600., 1500., far) * min(1., s / 1.5); gl_PointSize = clamp(s, 1.5, 14.); }`;
const DOT = 'varying vec3 c; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; gl_FragColor = vec4(c * (exp(-r * r * 5.) * 1.4 + .15 * (1. - r)), 1.); }';
const SPARK_V = 'uniform float age, px, R; attribute vec3 hue; varying vec3 c; void main(){ float g = 1. - exp(-age * 2.6); vec3 q = position * R * g; q.y -= 7. * age * age; vec4 m = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * m; c = hue * 3. * exp(-age * 1.5) * (.5 + .5 * sin(age * 40. + position.x * 90.)); gl_PointSize = clamp(1.1 * px / max(-m.z, 1.), 1.5, 16.); }';
const TRAIL_V = 'varying vec2 t; varying float far; void main(){ t = uv; vec4 m = modelViewMatrix * vec4(position, 1.); far = -m.z; gl_Position = projectionMatrix * m; }';
const TRAIL = 'uniform float head, span, k; varying vec2 t; varying float far; void main(){ float d = (head - t.x) / span; if (d < 0. || d > 1.) discard; gl_FragColor = vec4(mix(vec3(1.9, 1.25, .6), vec3(.5, .22, .08), smoothstep(0., .35, d)) * pow(1. - d, 2.2) * k * smoothstep(9., 30., far), 1.); }';
const MIST = `uniform float time, k, soft; uniform vec3 tint; varying vec2 p; ${NOISE} void main(){ gl_FragColor = vec4(tint, k * mix(1., .35 + .9 * fbm(p * 1.6 + vec2(0., time * 2.5)), soft)); }`;

export async function loadIntro(world, onBytes) {
  const gltf = await new GLTFLoader().loadAsync('./assets/an26.glb', e => onBytes?.('an26', e));
  const { scene, camera, screen } = world, v = () => new THREE.Vector3(), plane = gltf.scene, door = plane.getObjectByName('door'), blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;
  const cabin = { lamp: { value: 0 }, red: { value: 0 }, open: { value: 0 } };
  plane.traverse(o => {
    if (!o.isMesh) return; const m = o.material, clear = m.transparent;
    if (!o.geometry.attributes.uv) o.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count * 2), 2));
    o.material = new THREE.ShaderMaterial({ uniforms: { ...cabin, unit: { value: 1 / 1500 }, map: { value: m.map ?? blank }, mapped: { value: m.map ? 1 : 0 }, tint: { value: m.color.clone() }, alpha: { value: clear ? m.opacity : 1 } }, vertexShader: HULL_V, fragmentShader: HULL, side: THREE.DoubleSide, transparent: clear, depthWrite: !clear });
    o.frustumCulled = false;
  });
  plane.scale.setScalar(K); plane.visible = false; scene.add(plane);
  const points = (list, vertexShader, uniforms) => { const g = new THREE.BufferGeometry(); for (const [name, n, data] of list) g.setAttribute(name, new THREE.Float32BufferAttribute(data, n)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { px: { value: 900 }, ...uniforms }, vertexShader, fragmentShader: DOT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.visible = false; m.layers.set(1); return m; };
  // lampu kabin yang terlihat bohlamnya
  const bulbs = points([['position', 3, [...Array(9)].flatMap((_, i) => [1.12, 1.36, -(i + 0.5) * 1.1, -1.12, 1.36, -(i + 0.5) * 1.1])], ['hue', 3, Array(18).fill([2.4, 0.95, 0.2]).flat()], ['big', 1, Array(18).fill(0.17)]], LIGHTS_V, { k: { value: 0 }, time: { value: 0 }, shift: { value: 0 } });
  const alarms = points([['position', 3, [1.14, 0.3, 0.5, -1.14, 0.3, 0.5]], ['hue', 3, [3, 0.1, 0.05, 3, 0.1, 0.05]], ['big', 1, [0.24, 0.24]]], LIGHTS_V, { k: { value: 0 }, time: { value: 0 }, shift: { value: 0 } }); plane.add(bulbs, alarms); bulbs.visible = alarms.visible = true;
  const P0 = [], HUE = [], BIG = [], dot = (x, z, c, s) => { P0.push(x, rnd(0, 8), z); HUE.push(...c.map(q => q * rnd(0.5, 1.3))); BIG.push(s); }, WARM = [1.2, 0.75, 0.32], COLD = [0.75, 0.95, 1.4], CYAN = [0.15, 0.7, 1.3], spread = () => (Math.random() + Math.random() + Math.random() - 1.5) * 4000;
  for (let i = 0; i < 80; i++) { const a = Math.random() < 0.5 ? 0.3 : 1.87, x = spread(), z = rnd(-3000, 3000), c = i % 9 === 0 ? CYAN : i % 3 ? WARM : COLD, len = rnd(500, 2200), s = a + rnd(-0.12, 0.12), bend = rnd(-0.0004, 0.0004); for (let d = 0; d < len; d += rnd(8, 14)) dot(x + Math.cos(s + d * bend) * d, z + Math.sin(s + d * bend) * d, c, rnd(5, 10)); } // jalan raya
  for (let i = 0; i < 190; i++) { const x = spread(), z = rnd(-3000, 3000), r = rnd(50, 260), c = Math.random() < 0.6 ? WARM : COLD; for (let j = 0; j < 110; j++) dot(x + (Math.random() + Math.random() - 1) * r, z + (Math.random() + Math.random() - 1) * r, c, rnd(3, 8)); } // permukiman
  for (let i = 0; i < 60; i++) dot(spread(), rnd(-3000, 3000), Math.random() < 0.3 ? CYAN : COLD, rnd(18, 34));
  const lights = points([['position', 3, P0], ['hue', 3, HUE], ['big', 1, BIG]], LIGHTS_V, { k: { value: 0 }, time: { value: 0 }, shift: { value: 0 } }); scene.add(lights);
  const bursts = [[1.6, 0.75, 0.25], [1.5, 1.2, 0.7], [0.5, 0.8, 1.7], [1.6, 0.6, 0.2]].map(c => { const at = [], hue = []; for (let i = 0; i < 420; i++) { const d = v().randomDirection().multiplyScalar(rnd(0.55, 1)); at.push(...d); hue.push(...c.map(q => q * rnd(0.5, 1.2))); } const m = points([['position', 3, at], ['hue', 3, hue]], SPARK_V, { age: { value: 9 }, R: { value: 34 } }); scene.add(m); return m; });
  // tanah gelap di bawah lampu-lampu itu: dari ketinggian gurunnya kosong dan tepi petanya kelihatan
  const gloom = put(scene, new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), FLAT, 'uniform float k; varying vec2 p; void main(){ gl_FragColor = vec4(.004, .006, .012, k * smoothstep(1., .75, length(p))); }', {}, { order: -6 });
  const trail = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { head: { value: 0 }, span: { value: 0.1 }, k: { value: 1 } }, vertexShader: TRAIL_V, fragmentShader: TRAIL, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); trail.geometry = new THREE.TubeGeometry(new THREE.LineCurve3(v(), UP), 2, 1, 5); trail.frustumCulled = false; trail.visible = false; trail.layers.set(1); scene.add(trail);
  const veil = put(scene, new THREE.PlaneGeometry(2, 2), VEIL_V, MIST, { depth: { value: -0.999 }, tint: tint([0, 0, 0]), soft: { value: 0 } }, { order: 60 }), wave = put(scene, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), FLAT, RING, { tint: tint([1.4, 1, 0.6]) }, { order: 3, add: true });

  const D = v(), R = v(), L = v(), E = v(), edge = v(), at = v(), was = v(), eye = v(), look = v(), A = v(), B = v(), N = v(), X = v(), Y = v(), Z = v(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), upright = new THREE.Quaternion();
  let host = null, curve = null, length = 1, t = 0, age = 0, roll = 0, sounds = [], song = null, skin = [], hip = 1, tilt = 0, landed = false;
  const mark = (f, r, u, out = v()) => out.copy(L).addScaledVector(D, f).addScaledVector(R, r).addScaledVector(UP, u);
  const cabinAt = (x, y, z, out) => plane.localToWorld(out.set(x, y, z)), floor = z => z < 0 ? 0 : Math.tan(RAMP - tilt) * z; // lantai kabin lalu pintu miring, satuan pesawat
  const step = (s = t) => lerp(-3.4, 4.1, clamp((s - T.walk) / (T.leap - T.walk), 0, 1) ** 2.1), /* melangkah, lalu berlari makin cepat sampai lepas dari ujung pintu (video 23,2-24,9 dtk) */ run = x => { const u = clamp(x, 0, 1); return 0.16 * u + 0.84 * u ** 1.5; }, u = () => run((t - T.jet) / (T.hit - T.jet));
  const play = (name, o) => { if (song) return; /* lagunya sudah memuat bunyi pintu, pendorong, dan hantaman */ const s = world.audio()?.play(name, o); if (s) sounds.push(s); return s; };
  const whoosh = k => { if (!song) world.audio()?.whoosh(k); };
  const TINT = new THREE.Color(), COOL = new THREE.Color(0x8fb4ff), tmp = pose(), act = { phase: 0.22 /* langkahnya jatuh pas: kaki kanan yang menolak di ujung pintu (T.leap) */, at: v(), quat: new THREE.Quaternion(), vel: v(), heading: 0, hands: 0, feet: 0, walk: 0, stiff: 1, loose: 0, pose(want) {
    want.set(HERO); if (t > T.leap - 0.3) clip(JUMP, t - T.leap, want); if (t > T.hit - 0.6) blend(want, DART, BRAKE, smoothstep(t, T.hit - 0.6, T.hit - 0.15)); if (t > T.hit - 0.34) blend(want, want, HERO_SLAM, smoothstep(t, T.hit - 0.34, T.hit - 0.06)); // sudah merunduk sebelum menyentuh tanah
  } };
  act.after = want => { const k = smoothstep(t, T.leap - 0.26, T.leap + 0.1); if (k > 0 && t < T.jet) { clip(JUMP, t - T.leap, tmp); blend(want, want, tmp, k); } }; // langkah lari melebur ke loncatan
  let hitAge = 9; const struck = v();
  const self = {
    get active() { return !!host; }, get t() { return t; }, night: NIGHT, plane,
    start(j) {
      host = j; skin.length = 0; j.root.traverse(o => { if (o.isMesh && o.material.metalness === 1) { o.material.userData.rough = o.material.roughness; skin.push(o.material); } }); host.director ??= makeDirector(host, world); t = age = roll = 0; landed = false; hip = host.hip * host.scale; const ground = world.heightAt(host.x, host.z);
      L.set(host.x, ground, host.z); D.set(Math.sin(host.heading), 0, Math.cos(host.heading)); R.set(D.z, 0, -D.x); act.heading = host.heading; upright.setFromAxisAngle(UP, host.heading);
      mark(-AWAY, 0, HIGH, E); plane.position.copy(E); plane.quaternion.copy(upright); lights.position.copy(L).y += 4; lights.quaternion.copy(upright);
      tilt = 0.8; door.rotation.x = 0; plane.updateMatrixWorld(true); cabinAt(0, floor(4.1), 4.1, edge); fall(T.jet - T.leap, A);
      const way = [A.clone(), ...[[-1390, 30, 690], [-1190, 95, 560], [-960, -110, 470], [-730, 105, 370], [-520, -85, 300], [-330, 60, 235], [-170, -22, 190], [-62, 0, 128], [-14, 0, 46]].map(p => mark(...p)), mark(0, 0, hip)];
      way.forEach((p, i) => { if (i && i < way.length - 2) p.y = Math.max(p.y, world.solid(p.x, p.z) + 45); }); // gedung di jalurnya dilewati dari atas
      curve = new THREE.CatmullRomCurve3(way, false, 'centripetal'); curve.arcLengthDivisions = 600; length = curve.getLength(); trail.geometry.dispose(); trail.geometry = new THREE.TubeGeometry(curve, 420, 0.2, 6); bursts.forEach(m => { m.at = 0; m.material.uniforms.age.value = 9; });
      plane.visible = lights.visible = true; act.hands = act.feet = act.walk = 0; host.perform(act); self.move(0);
      song = null; sing(0); play('rumble', { volume: 1.5, rate: 0.55, loop: true, length: 40, wet: 0.3 }); play('rumble', { volume: 0.8, rate: 0.9, loop: true, length: 40 });
    },
    skip() { if (host && t > 0.4 && t < T.hit - 1.1) { t = T.hit - 1.05; quiet(0.3); sing(t); } },
    stop() { if (!host) return; host.flare.k = 0; host.flare.color = undefined; host = null; quiet(t >= T.done ? 2 : 0.4); for (const m of [plane, lights, gloom, trail, veil, wave, ...bursts]) m.visible = false; Object.assign(screen, { vignette: 0, lines: 0, chroma: 0, film: 0 }); },
    // hantaman superhero landing: di akhir pembukaan, dan tiap kali Iron Man turun dari terbang
    impact(x, y, z, sound = (name, o) => world.audio()?.play(name, o)) {
      hitAge = 0; struck.set(x, y + 0.25, z); world.shake(6); world.flash(0.2); sound('massive', { volume: 1.8, rate: 0.9, wet: 0.5 }); sound('blast', { volume: 2.2, rate: 0.55, wet: 0.6 }); sound('bassDrop', { volume: 2.6, rate: 0.8 });
      for (let i = 0; i < 90; i++) { const a = rnd(0, 6.283), q = rnd(4, 17); world.dust.emit(A.set(x + Math.cos(a) * 0.8, y + 0.15, z + Math.sin(a) * 0.8), B.set(Math.cos(a) * q, rnd(0.3, 3), Math.sin(a) * q), rnd(0.7, 1.8), rnd(0.3, 1.1), 0.32, y); }
    },
    // tempat badan pada detik t
    move(dt) {
      was.copy(at);
      if (t < T.leap) { const z = step(); cabinAt(0, floor(z), z, act.at); act.at.y += PUSH * Math.max(0, t - T.leap + 0.12) ** 2; act.quat.copy(upright); at.copy(act.at).addScaledVector(UP, hip); act.walk = t > T.walk ? (step() - step(t - 0.05)) * K / 0.05 : 0; return; }
      act.walk = 7.6 * (1 - smoothstep(t, T.leap, T.leap + 0.12)); // kakinya menyelesaikan ayunan di udara
      if (t < T.jet) { const q = t - T.leap; fall(q, at); act.quat.setFromAxisAngle(R, 2.35 * smoothstep(q, 0, 1.85)).multiply(upright); }
      else {
        const s = u(), e = 6 / length; curve.getPointAt(s, at); curve.getPointAt(Math.max(0, s - e), A); curve.getPointAt(Math.min(1, s + e), B); Y.copy(B).sub(A).normalize(); N.copy(A).add(B).addScaledVector(at, -2);
        X.crossVectors(UP, Y); if (X.lengthSq() < 1e-3) X.copy(R); X.normalize(); const bend = clamp(N.dot(X) * 5.5, -1.25, 1.25), spin = Math.PI * 2 * (smoothstep(t, 12.1, 13.1) - smoothstep(t, 14.2, 15.1)); roll += (bend - roll) * (1 - Math.exp(-7 * dt)); // miring ke dalam tikungan, ditambah dua putaran penuh
        X.applyAxisAngle(Y, roll + spin); Z.crossVectors(X, Y); Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); act.quat.setFromAxisAngle(R, 2.35).multiply(upright).slerp(Q, smoothstep(t, T.jet, T.jet + 0.5)).slerp(upright, smoothstep(t, T.hit - 0.42, T.hit - 0.08));
      }
      act.at.copy(at).addScaledVector(A.copy(UP).applyQuaternion(act.quat), -hip); if (dt > 0) act.vel.copy(at).sub(was).divideScalar(dt);
    },
    update(dt, time) {
      const night = 1 - SKY.day.value; for (const m of skin) { m.metalness = 1 - 0.45 * night; m.roughness = m.userData.rough + 0.12 * night; } // logam murni hanya memantulkan langit: di malam hari zirahnya hitam total
      if (hitAge < 1) { hitAge += dt; const q = hitAge / 0.9; wave.show(struck, 1 + 15 * Math.sqrt(q), time, q < 1 ? (1 - q) * 1.6 : 0); }
      if (!host) return; if (!host.active || (host.mode !== 'scene' && !landed)) { self.stop(); return; }
      if (song) dt = clamp(song.at + song.from - t, dt * 0.5, Math.max(dt * 2, 0.02)); // gambar mengikuti jam lagunya, juga saat frame tersendat
      const before = t, passed = x => before < x && t >= x; t += dt; age += dt; const s = screen;
      tilt = 0.8 * smoothstep(t, T.open, T.walk + 0.3); door.rotation.x = tilt; plane.position.copy(E).addScaledVector(UP, 0.05 * Math.sin(time * 2.3) + 0.012 * Math.sin(time * 31)); plane.updateMatrixWorld(true);
      cabin.lamp.value = smoothstep(t, T.light - 0.2, T.light + 0.5) * (0.93 + 0.07 * Math.sin(time * 23)); cabin.open.value = tilt / 0.8; cabin.red.value = t > T.open - 0.3 && t < T.leap + 2 ? 0.25 + 0.75 * smoothstep(Math.sin(time * 9), -0.2, 0.5) : 0;
      if (!landed) self.move(dt);
      for (const [m, k] of [[bulbs, cabin.lamp.value], [alarms, cabin.red.value], [lights, smoothstep(camera.position.y - L.y, 25, 140)]]) { const un = m.material.uniforms; un.k.value = k; un.time.value = time; un.px.value = innerHeight * 1.1; }
      gloom.show(A.copy(L).setY(L.y + 30), 9000, time, (world.reach() > 1 ? 0.85 : 1) * smoothstep(camera.position.y - L.y, 45, 170));
      lights.material.uniforms.shift.value = 70 * Math.min(t, T.leap + 1) + 35 * (1 - Math.exp(-Math.max(0, t - T.leap - 1))); if (t > T.jet + 3) plane.visible = false;
      act.stiff = t > T.jet ? 1.6 : t > T.walk ? lerp(1.6, 1.1, smoothstep(t, T.leap - 0.1, T.leap + 0.5)) : 1; act.loose = t < T.jet ? 0.6 * smoothstep(t, T.leap + 0.1, T.leap + 0.7) : 0.6 * (1 - smoothstep(t, T.hit - 0.4, T.hit - 0.2)); const burn = smoothstep(t, T.jet, T.jet + 0.12); const afar = t > T.ground ? 1 : 0; act.feet = (0.24 + 0.7 * afar + 1.2 * Math.exp(-Math.max(0, t - T.jet) * 2)) * burn; act.hands = (0.08 + 0.6 * afar) * burn; act.left = t < T.jet ? smoothstep(t, T.leap + 0.45, T.leap + 0.65) : 1; /* film: roket kaki kanan dulu, kiri menyusul */ if (t > T.leap && t < T.jet) act.feet = 0.6 * smoothstep(t, T.leap, T.leap + 0.1) * (1 - smoothstep(t, T.leap + 0.7, T.leap + 1.3)); if (t > T.hit - 0.45) { act.feet = 1; act.hands = 0.8; }
      const f = host.flare; if (t < T.leap) { f.color = 0xffa868; f.k = (6 + 9 * smoothstep(t, T.walk + 1, T.leap - 0.3)) * cabin.lamp.value; cabinAt(0.95, 1.5, step() - 0.5, f.at); const k = smoothstep(t, T.leap - 0.3, T.leap); if (k > 0) { f.color = TINT.set(0xffa868).lerp(COOL, k); f.k = lerp(f.k, 14, k); f.at.lerp(A.copy(act.at).addScaledVector(D, -1.6).setY(act.at.y + hip + 2), k); } } else if (t < T.jet) { f.color = 0x8fb4ff; f.k = 14; f.at.copy(at).addScaledVector(D, -1.6).y += 2; } else if (t < T.hit - 0.3) { f.color = 0xffb880; f.k = t < T.front ? 40 : 16; /* dari depan: 55 menyilaukan wajahnya */ f.at.copy(at).addScaledVector(Y, t < T.front ? -2 : 2).y += t < T.front ? 1.8 : 0.4; /* dari badannya, bukan dari kamera: kamera masih di tempat frame lalu, 3 m di belakang */ } else if (t > T.hit) { f.color = 0xffc48a; f.k = 5 + 16 * Math.exp(-(t - T.hit) * 5) /* cukup menerangi zirahnya: lebih dari ini pasirnya jadi seterang siang */; mark(2.6, -2.4, 3, f.at); } else { f.color = undefined; f.k = 0; }
      trail.visible = t > T.jet && t < T.hit + 0.5; trail.material.uniforms.head.value = t < T.hit ? u() - 1.5 / length : 1; trail.material.uniforms.span.value = 210 / length; trail.material.uniforms.k.value = 1.2 * (1 - smoothstep(t, T.hit, T.hit + 0.45));
      // kembang api di kanan-kiri jalur terbangnya
      bursts.forEach((m, i) => { const when = [11.7, 12.9, 14.3, 15.2][i], un = m.material.uniforms; if (passed(when) && t < T.ground) { curve.getPointAt(Math.min(1, run((when + 0.5 - T.jet) / (T.hit - T.jet))), m.position).addScaledVector(R, i % 2 ? 40 : -40).addScaledVector(UP, 8); un.age.value = 0; play('blast', { volume: 0.7, rate: 1.4, wet: 0.7 }); } un.age.value += dt; un.px.value = innerHeight * 1.1; m.visible = un.age.value < 3; });
      if (passed(T.open)) { play('shake', { volume: 1.3, rate: 0.45, length: 3 }); play('charge', { volume: 0.7, rate: 0.35, length: 3, wet: 0.5 }); } if (passed(T.open + 0.9)) { whoosh(2.2); play('rain', { volume: 0.35, rate: 0.5, length: 7 }); }
      if (passed(T.leap)) { whoosh(3); play('bassDrop', { volume: 1.6, wet: 0.4 }); }
      if (passed(T.jet)) { host.kick({ hy: 20, sp: -3 }); world.shake(3); play('blast', { volume: 2.4, rate: 0.8, wet: 0.7 }); play('bassDrop', { volume: 2.6, wet: 0.3 }); quietPlane(); }
      for (const x of [12.1, 14.2, T.front, T.ground + 0.3]) if (passed(x)) whoosh(2.6);
      if (passed(T.hit)) {
        landed = true; act.hands = act.feet = 0; host.slam(L.x, L.z, act.heading); self.impact(L.x, L.y, L.z, play);
      }
      // layar: gradasi film, garis kecepatan, layar hitam di awal, kilat jingga saat pendorong menyala, kabut awan yang ditembus
      const fast = smoothstep(t, T.jet, T.jet + 1.5) * (1 - smoothstep(t, T.ground - 0.1, T.ground)); s.center.set(0.5, 0.5); s.film = 1 - smoothstep(t, T.hit + 1, T.done); s.lines = 0.35 * fast; s.chroma = 0.35 * fast + 1.6 * Math.exp(-Math.max(0, t - T.hit) * 5) * (t > T.hit ? 1 : 0); s.vignette = 0.55 * (1 - smoothstep(t, T.hit, T.done));
      const dark = 1 - smoothstep(t, T.light, T.light + 0.9), flash = t > T.jet ? Math.exp(-(t - T.jet) * 4.5) : 0, fog = Math.max(...[560, 330].map(y => Math.exp(-(((camera.position.y - L.y - y) / 26) ** 2)))) * (t > T.jet ? 0.8 : 0), un = veil.material.uniforms;
      if (dark > 0) { un.tint.value.setRGB(0, 0, 0); un.soft.value = 0; } else if (flash > fog) { un.tint.value.setRGB(1.5, 0.95, 0.4); un.soft.value = 0; } else { un.tint.value.setRGB(0.05, 0.06, 0.085); un.soft.value = 1; } veil.show(null, 1, time, Math.max(dark, flash * 0.85, fog));
      if (t >= T.done) self.stop();
    },
    frame() {
      if (!host) return; const go = (a, b) => smoothstep(t, a, b), sway = 0.012, hx = sway * Math.sin(age * 1.7), hy = sway * Math.sin(age * 2.3 + 1);
      const shot = (id, fov) => { camera.fov = fov; host.director.shot(id, look); camera.position.copy(eye); camera.lookAt(look); };
      if (t < T.walk + 0.2) { const k = go(T.light, T.walk); cabinAt(0.55 + hx, 1.08 + hy, step() - lerp(2.1, 1.75, k), eye); cabinAt(0.05, 0.9, step() + 2.2, look); shot('kabin!', 48); }
      else if (t < T.leap + 0.95) { // satu tembakan tanpa potongan: mengikuti dari belakang, lalu berhenti di tepi pintu sementara ia menukik
        const z = step() - lerp(1.35, 2, go(T.walk, T.leap)), k = go(T.leap - 0.6, T.leap + 0.45), q = go(T.leap, T.leap + 0.95);
        cabinAt(-0.3 + hx, 0.72 + floor(Math.max(z, 0)) + hy, z, eye); cabinAt(lerp(0.3, 0.75, q), floor(3.2) + 1.2, lerp(2.5, 4.1, q), A); eye.lerp(A, k);
        if (t < T.leap) cabinAt(0, 0.62 + floor(step()), step(), look); else look.copy(at).addScaledVector(UP, 0.62 * K - hip); look.lerp(A.copy(eye).addScaledVector(D, 6).addScaledVector(UP, -5), 0.35 * q); shot('jalan!', lerp(62, 72, k)); }
      else if (t < T.jet - 0.25) { eye.copy(edge).addScaledVector(D, 17).addScaledVector(R, 10).addScaledVector(UP, -10); look.copy(at).lerp(E, lerp(0.5, 0.12, go(T.leap + 0.95, T.jet - 0.4))); shot('luar!', 72); }
      else if (t < T.jet + 0.75) { const k = go(T.jet - 0.25, T.jet + 0.75); eye.copy(at).addScaledVector(UP, lerp(3, 4.6, k)).addScaledVector(D, -2.4).addScaledVector(R, 1); look.copy(at); shot('nyala!', 70); }
      else if (t < T.front) { const s = u(), back = lerp(3.2, 4.4, go(T.jet, T.jet + 3)) / length; curve.getPointAt(Math.max(0, s - back), eye).addScaledVector(UP, 2.9); curve.getPointAt(Math.min(1, s + 5 / length), look).lerp(at, 0.6); shot('kejar!', 78); camera.rotateZ(-roll * 0.4); }
      else if (t < T.ground) { const s = u(); curve.getPointAt(Math.min(1, s + lerp(3.8, 2.7, go(T.front, T.ground)) / length), eye).addScaledVector(R, 1.5).addScaledVector(UP, -0.7); look.copy(at); shot('depan!', 66); camera.rotateZ(roll * 0.25); }
      else if (t < T.hit) { mark(12, 5.5, 1.1, eye); look.copy(at); shot('tanah!', lerp(38, 62, go(T.ground, T.hit - 0.1))); }
      else { const k = go(T.hit, T.done); mark(lerp(3.7, 4.6, k), lerp(-0.5, 0, k), 1.05, eye); mark(0, 0, lerp(0.62, 1.05, go(T.hit + 0.8, T.done)), look); shot('mendarat', 50); }
      eye.copy(camera.position); if (t > T.leap + 1 && eye.y < world.heightAt(eye.x, eye.z) + 0.4) camera.position.y = world.heightAt(eye.x, eye.z) + 0.4;
    }
  };
  const PUSH = 15; // m/dtk²: di 0,12 dtk terakhir tolakan kakinya membelokkan laju turun menyusuri pintu jadi sedikit naik, tanpa patah
  const fall = (q, out) => out.copy(edge).addScaledVector(UP, hip + PUSH * 0.0144 + 0.7 * q - 5.4 * q * q).addScaledVector(D, 7.6 * q - 0.9 * q * q);
  const sing = from => { song = world.audio()?.play('entrance', { volume: 2, offset: from }) ?? null; if (song) { song.from = from; sounds.push(song); } };
  const quiet = s => { for (const x of sounds) x.stop?.(s); sounds = []; }, quietPlane = () => { if (!song) for (const x of sounds.slice(0, 2)) x.stop?.(1.2); };
  return self;
}
