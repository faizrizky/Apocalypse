// Biju Mode Naruto (Ctrl+3). Urutan mengikuti gambar referensi (telapak dirapatkan di dada, kaki terbuka lebar) dan perubahan pertama Kurama Mode di anime (episode 329):
//   telapak dirapatkan -> lingkaran segel oranye tergambar di tanah dan berputar -> api chakra naik dari tepinya dan menelan Naruto
//   -> jubah Biju terbakar naik dari kaki sampai rambut -> siluet gelap di depan ledakan cahaya -> sembilan ekor api mengembang -> jubah menyala
// Setelah berubah: semua gerakan dan jurus tetap jalan dengan wujud Biju dan aura api; Ctrl+3 lagi untuk kembali.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneModel } from 'three/addons/utils/SkeletonUtils.js';
import { makeRig, pose, blend, C, ANKLE } from '../tokoh/rig.js';
import { base } from './thor.js';
import { makeParticles } from '../inti/fx.js';
import { makeGroundAura } from './aura.js';
import { SCARS, syncScars } from '../inti/world.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const UP = new THREE.Vector3(0, 1, 0), STAND = pose();
// detik: segel mulai tergambar, api menelan badan, jubah mulai dan selesai terbentuk, ledakan, ekor surut, selesai
const T = { seal: 0.5, swallow: 3.1, wipe: 4.1, clad: 5.7, burst: 6.1, tails: 9.2, done: 10.4 };

const NOISE = `float h2(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
  float n2(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
  float fbm(vec2 q){ return .5 * n2(q) + .3 * n2(q * 2.1 + 7.) + .2 * n2(q * 4.3 + 19.); }
  vec3 fire(float x){ return mix(mix(vec3(.55, .03, .0), vec3(1.1, .13, .002), smoothstep(.0, .5, x)), vec3(1.3, .4, .02), smoothstep(.55, 1.05, x)); }`; // merah -> oranye -> emas; hijau dan biru sengaja rendah: penyesuaian nada layar (ACES) dan bloom memucatkan oranye

// ---- wujud: model Biju menyalin pose Naruto ----
// Kedua rangka dipasang ke pose berdiri yang sama; selisih putaran tiap pasang tulang di pose itu tetap, jadi tiap frame cukup: putaran Biju = putaran Naruto x selisih.
// Berlaku untuk pose jurus maupun klip bawaan (lari, pukul, diam), tanpa animasi tambahan.
const FINGERS = [['Index', 'FORE'], ['Middle', 'MIDDLE'], ['Ring', 'MEDICINAL'], ['Pinky', 'LITTLE'], ['Thumb', 'THUMB']];
const pelvisOf = rig => { let p = rig.R.thigh.parent; while (!rig.data.has(p)) p = p.parent; return p; };
function pairsOf(rig, src) {
  const spread = (t, s) => t.map((b, i) => [b, s[Math.round(i * (s.length - 1) / Math.max(1, t.length - 1))]]), out = [[pelvisOf(rig), pelvisOf(src)], ...spread(rig.spine, src.spine), ...spread(rig.neck, src.neck)];
  for (const s of ['R', 'L']) {
    for (const k of ['clav', 'up', 'fore', 'wrist', 'thigh', 'calf', 'ankle', 'sole']) out.push([rig[s][k], src[s][k]]);
    for (const [from, to] of FINGERS) for (let i = 1; i <= 3; i++) { const a = rig.bones.find(b => b.name === `F_${to}${i}_${s}`), b = src.bones.find(b => b.name.startsWith(`${s === 'R' ? 'Right' : 'Left'}Hand${from}${i}_`)); if (a && b) out.push([a, b]); }
  }
  return out;
}
export const loadBiju = onBytes => new GLTFLoader().loadAsync('./assets/biju.glb', e => onBytes?.('biju', e)).then(g => g.scene);

function makeForm(gltf, src, root, wipe) {
  const model = cloneModel(gltf), lean = new THREE.Group(), holder = new THREE.Group(), Q = new THREE.Quaternion(), W = new THREE.Quaternion(), P = new THREE.Vector3(), meshes = [];
  const rig = makeRig(model); rig.setUpright({ k: 1, fwd: 0 }); lean.position.y = rig.hip; model.position.y = -rig.hip; lean.add(model); holder.add(lean); root.add(holder);
  const body = root.children.find(c => c !== holder && c.isGroup), pairs = pairsOf(rig, src), hips = pairs[0];
  // disamakan di pose berdiri: root dinolkan dulu supaya ukurannya dalam satuan lokal
  const was = [root.position.clone(), root.quaternion.clone(), root.scale.clone()]; root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1);
  src.apply(STAND, body); rig.apply(STAND, lean); root.updateMatrixWorld(true);
  holder.scale.setScalar(hips[1].getWorldPosition(new THREE.Vector3()).y / hips[0].getWorldPosition(P).y); root.updateMatrixWorld(true);
  const map = pairs.map(([t, s]) => [t, s, s.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(t.getWorldQuaternion(new THREE.Quaternion()))]);
  lean.position.set(0, 0, 0); lean.quaternion.identity(); model.position.set(0, 0, 0);
  root.position.copy(was[0]); root.quaternion.copy(was[1]); root.scale.copy(was[2]); root.updateMatrixWorld(true);
  model.traverse(o => { if (!o.isMesh) return; meshes.push(o); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material = wipe.wrap(o.material, 1); if (o.name === 'eyelens') o.castShadow = o.receiveShadow = false; });
  holder.visible = false;
  return {
    holder, meshes, rig,
    follow() { // dipanggil setelah rangka Naruto final di frame ini
      if (!holder.visible) return;
      holder.updateWorldMatrix(true, false);
      map.forEach(([t, s, d], i) => {
        W.copy(s.getWorldQuaternion(Q)).multiply(d); t.parent.updateWorldMatrix(i === 0, false);
        t.quaternion.copy(t.parent.getWorldQuaternion(Q).invert().multiply(W)); if (i === 0) t.position.copy(t.parent.worldToLocal(s.getWorldPosition(P)));
        t.updateMatrix(); t.matrixWorld.multiplyMatrices(t.parent.matrixWorld, t.matrix);
      });
    }
  };
}

// pergantian wujud: garis api naik dari kaki; di bawahnya wujud Biju, di atasnya Naruto biasa. heat = badan memanas, dark = siluet di depan cahaya
export function makeWipe() {
  const u = { wLine: { value: -1e9 }, wSize: { value: 1 }, wTime: { value: 0 }, wHeat: { value: 0 }, wDark: { value: 0 }, wGlow: { value: 1 } }, done = new Map();
  return {
    u,
    wrap(material, side) { // side 1: tampil di bawah garis (Biju), -1: di atas garis (Naruto)
      const key = material.uuid + side; if (done.has(key)) return done.get(key);
      const m = material.clone(); done.set(key, m);
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, u);
        s.vertexShader = 'varying vec3 vWipe;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWipe = (modelMatrix * vec4(transformed, 1.)).xyz;');
        s.fragmentShader = `varying vec3 vWipe; uniform float wLine, wSize, wTime, wHeat, wDark, wGlow; ${NOISE}\n` + s.fragmentShader
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
            float wGap = (wLine + wSize * .16 * (fbm(vec2((vWipe.x + vWipe.z) * 7. / wSize, vWipe.y * 5. / wSize - wTime * 2.)) - .5) - vWipe.y) / wSize * ${side.toFixed(1)}; if (wGap < 0.) discard;`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            ${side > 0 ? 'totalEmissiveRadiance *= wGlow * .55;' : ''}
            totalEmissiveRadiance += vec3(2.4, .6, .04) * exp(-wGap * 26.) + vec3(.6, .1, .003) * wHeat * (.5 + .7 * fbm(vec2(vWipe.x + vWipe.z, vWipe.y * 1.5 - wTime * 2.5) * 3. / wSize));
            diffuseColor.rgb *= 1. - wDark; totalEmissiveRadiance *= 1. - .94 * wDark;`);
      };
      m.customProgramCacheKey = () => 'wipe' + side; return m;
    }
  };
}

// ---- efek ----
const layer = (scene, geo, fragment, uniforms, { vertex = 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', order = 1, add = true, offset = false } = {}) => {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, k: { value: 0 }, ...uniforms }, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, ...(offset ? { polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 } : {}) }));
  m.visible = false; m.frustumCulled = false; m.layers.set(1); m.renderOrder = order; scene.add(m); return m;
};
// segel di tanah: tergambar memutar, cincin luar berlidah api, sembilan magatama (sembilan ekor), jari-jari segel, pusaran Uzumaki di tengah
const SEAL = `uniform float time, k, draw; varying vec2 p; ${NOISE}
  float line(float x, float w){ return 1. - smoothstep(w * .4, w, abs(x)); }
  void main(){ float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard;
    float turn = a / 6.2831853 + .5, pen = smoothstep(0., .03, draw * 1.03 - turn), spin = time * .35; // pen: garisnya digambar berkeliling
    float s = a - spin, v = line(r - .8, .014) + line(r - .74, .007) + line(r - .5, .012) + line(r - .27, .009);
    float cell = (fract(s / 6.2831853 * 9.) - .5) * 6.2831853 / 9. * .62; vec2 q = vec2(cell, r - .62); // magatama: bulatan berekor
    float head = 1. - smoothstep(.042, .05, length(q - vec2(.012, .012))), hole = smoothstep(.012, .017, length(q - vec2(.012, .012)));
    float curl = length(q - vec2(-.03, .012)), tail = line(curl - .055, .026 * smoothstep(-.09, .03, q.x)) * step(q.y, .012); v += head * hole + tail;
    float s2 = a + spin * 1.6; v += line((fract(s2 / 6.2831853 * 36.) - .5) * r * .17, .006) * step(.745, r) * step(r, .795) + line((fract(s2 / 6.2831853 * 8.) - .5) * r * .78, .008) * step(.27, r) * step(r, .5) * .8;
    float spiral = (a + time * 1.6) / 6.2831853 - r * 13.; v += line((fract(spiral) - .5) / 13., .011) * (1. - smoothstep(.235, .25, r)); // pusaran Uzumaki
    float tongue = fbm(vec2(a * 5., r * 9. - time * 2.2)), rim = smoothstep(.95 - .13 * tongue, .8, r) * smoothstep(.77, .82, r) * (.4 + .9 * tongue);
    float pool = exp(-r * 2.6) * .28 * (.6 + .6 * fbm(p * 5. + time * .6)) * draw;
    float sweep = exp(-pow((turn - draw) * 26., 2.)) * step(draw, .995) * step(.2, r) * step(r, .85);
    gl_FragColor = vec4((vec3(1.2, .13, .002) * v * (1. + .25 * v) + fire(tongue * .8) * rim * .9) * pen * k + vec3(.75, .12, .004) * pool * k + vec3(1.6, .55, .06) * sweep * k, 1.); }`;
// dinding api: tabung terbuka; lidahnya pecah di puncak. normal blending supaya oranye tetap pekat di langit terang
const WALL = `uniform float time, k, tall; varying vec2 p; ${NOISE}
  void main(){ float y = p.y * .5 + .5, a = p.x * 3.14159265; vec2 c = vec2(cos(a), sin(a));
    float n = fbm(c * 3.2 + vec2(0., y * 3. * tall - time * 3.2)) * .65 + fbm(c.yx * 7. + vec2(time * .3, y * 6. * tall - time * 5.5)) * .5;
    float f = smoothstep(.0, .3, n - y * .85 - .08), hot = clamp((n - y * .6) * 1.5, 0., 1.);
    gl_FragColor = vec4(fire(hot) * (.75 + .35 * hot), f * smoothstep(0., .04, y) * k * (.45 + .5 * hot)); }`;
// cahaya di belakang siluet: cakram emas dengan berkas memancar (anime 5:21)
const HALO = `uniform float time, k; varying vec2 p; ${NOISE}
  void main(){ float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard; vec2 c = vec2(cos(a), sin(a));
    float ray = pow(n2(c * 9. + time * .7), 2.) * .7 + pow(n2(c * 23. - time * 1.1), 3.) * .7, glow = exp(-r * r * 7.);
    float v = glow * 1.1 + ray * exp(-r * 2.6) * .9; v *= smoothstep(1., .55, r);
    gl_FragColor = vec4(mix(vec3(1., .22, .01), vec3(1.25, .72, .16), glow), clamp(v, 0., 1.) * k); }`;
const FLASH = `uniform float time, k; varying vec2 p; void main(){ float r = length(p); gl_FragColor = vec4(vec3(1.2, .32, .02) * smoothstep(.75, .97, r) * smoothstep(1., .97, r) * k, 1.); }`;
// ekor api: tabung yang dibengkokkan di vertex shader menurut kurva melambai
const TAIL_VERT = `uniform float time, k, side, grow; varying vec2 u; varying vec3 vN, vV;
  vec3 path(float t){ float s = side, l = t * grow, w = time * 1.7 + s * 4.;
    return vec3(sin(s * 1.35) * l * (1.05 - .15 * l) + .2 * sin(w - t * 5.) * t * t + s * s * s * .35 * t * t * grow, l * (.45 + .75 * cos(s * 1.35)) + .32 * l * l * abs(s) + .1 * sin(w * 1.3 - t * 5.) * t, -l * (.75 - .35 * l) + .08 * cos(w - t * 3.) * t); }
  void main(){ u = uv; float t = uv.y, a = uv.x * 6.2831853; vec3 c = path(t), d = normalize(path(t + .02) - path(t - .02) + 1e-5), x = normalize(cross(d, vec3(0., .3, 1.))), y = cross(x, d);
    float fat = (.018 + .1 * sin(3.14159 * pow(t, .62))) * (1. - pow(t, 5.)) * min(1., grow * 1.5) * (1. + .16 * sin(a * 3. + t * 22. - time * 9.) * t);
    vN = normalize(normalMatrix * (x * cos(a) + y * sin(a))); vec4 m = modelViewMatrix * vec4(c + (x * cos(a) + y * sin(a)) * fat, 1.); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`;
const TAIL = `uniform float time, k, side; varying vec2 u; varying vec3 vN, vV; ${NOISE}
  void main(){ float f = abs(dot(normalize(vN), normalize(vV))), c = abs(u.x - .5) * 2., n = fbm(vec2(c * 3. + side * 9., u.y * 7. - time * 2.6));
    float body = smoothstep(.08, .55, f + (n - .5) * .7), tip = smoothstep(1., .7, u.y + (n - .5) * .4);
    gl_FragColor = vec4(fire(clamp(f * .75 + n * .45 - u.y * .25, 0., 1.)), body * tip * k * .96); }`;
// aura di badan: salinan mesh yang digelembungkan, hanya lidah api di tepi siluet
const AURA_VERT = `#include <common>
  #include <skinning_pars_vertex>
  uniform float time, size, puff; varying vec3 vW, vN; ${NOISE}
  void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.); vec3 n = normalize(mat3(modelMatrix) * objectNormal), q = w.xyz / size;
    float f = fbm(vec2((q.x + q.z) * 7. + n.x, q.y * 5. - time * 2.4)); w.xyz += n * size * puff * (.25 + 1.1 * f); w.y += size * puff * 2.2 * f * f * smoothstep(-.4, 1., n.y + .3);
    vW = w.xyz; vN = n; gl_Position = projectionMatrix * viewMatrix * w; }`;
const AURA = `uniform float time, size, k; varying vec3 vW, vN; ${NOISE}
  void main(){ float rim = 1. - abs(dot(normalize(vN), normalize(cameraPosition - vW))); vec3 q = vW / size;
    float f = fbm(vec2((q.x + q.z) * 9., q.y * 7. - time * 2.8)), a = smoothstep(.35, .8, rim) * smoothstep(1., .84, rim) * smoothstep(.4, .62, f + rim * .15); // tepi terluar selubung memudar, jadi tidak ada garis ganda
    gl_FragColor = vec4(fire(f * .8 + rim * .15) * a * k, 1.); }`;

// ---- pose ----
const WIDE = { R: { a: [15, ANKLE, 1], kn: 0.25, ty: 0.45 }, L: { a: [15, ANKLE, 1], kn: 0.25, ty: 0.45 } };
const side2 = o => ({ R: { ...o, ...WIDE.R }, L: { ...o, ...WIDE.L } });
const PRAY = pose({ hy: -3, bp: 0.02, sp: 0.02, np: 0.05, ...side2({ cu: 0.05, u: [0.6, -0.72, 0.35], f: [-0.7, 0.35, 0.6], curl: 0 }) });
const TENSE = pose({ hy: -6.5, bp: 0.16, sp: 0.22, np: 0.3, ...side2({ cu: 0.3, u: [0.55, -0.7, 0.45], f: [-0.7, 0.4, 0.6], curl: 0 }) });
const OPEN = pose({ hy: -3.2, bp: -0.1, sp: -0.26, np: -0.42, ...side2({ cu: 0.35, u: [0.93, -0.12, -0.3], f: [0.95, 0.22, -0.12], curl: 0.05 }) }); // lengan terbentang (anime 4:27)
const PROUD = pose({ hy: -2.8, sp: -0.05, np: -0.04, ...side2({ u: [0.55, -0.82, -0.12], f: [0.35, -0.9, 0.25], curl: 1.2 }) });

export function makeBiju(host, world, gltf, doubles) {
  const { scene, camera, heightAt, dust } = world, { rig } = host, self = base(host, world, { code: 'Digit3', ctrl: true }, T.done);
  const h = self.h = (host.hip + (rig.upright.k - 1) * 35.4) * host.scale * 1.65, v3 = () => new THREE.Vector3(), P = v3(), V = v3(), eye = v3(), look = v3(), spot = v3();
  const wipe = makeWipe(), plain = [];
  host.root.traverse(o => { if (o.isMesh) plain.push([o, o.material, wipe.wrap(o.material, -1)]); }); host.spares = plain; // ikut dipanaskan (jaeger.js warm)
  const form = makeForm(gltf, rig, host.root, wipe); wipe.u.wSize.value = h;
  for (const d of doubles) { const base = []; d.root.traverse(o => { if (o.isMesh) base.push(o); }); d.base = base; d.form = makeForm(gltf, d.rig, d.root, wipe); }

  const sealGeo = new THREE.PlaneGeometry(2, 2, 44, 44).rotateX(-Math.PI / 2), sealAt = sealGeo.attributes.position, sealBase = sealAt.array.slice(), SEAL_R = 2.1 * h;
  const flat = 'varying vec2 p; void main(){ p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const seal = layer(scene, sealGeo, SEAL, { draw: { value: 0 } }, { vertex: flat, offset: true }), tube = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0);
  const walls = [0, 1].map(i => layer(scene, tube, WALL, { tall: { value: 1 } }, { order: 3 + i, add: false }));
  const halo = layer(scene, new THREE.PlaneGeometry(2, 2), HALO, {}, { order: 0, add: false }), wave = layer(scene, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), FLASH, {}, { offset: true });
  const tailGeo = new THREE.CylinderGeometry(1, 1, 1, 14, 48, true), tails = Array.from({ length: 9 }, (_, i) => layer(scene, tailGeo, TAIL, { side: { value: (i - 4) / 4 }, grow: { value: 0 } }, { vertex: TAIL_VERT, order: 1, add: false }));
  const auraU = [0.012, 0.034].map(puff => ({ time: { value: 0 }, k: { value: 0 }, size: { value: h }, puff: { value: puff } })), auras = [];
  for (const m of form.meshes) if (/Cloth/.test(m.name)) for (const u of auraU) { // salinan memakai rangka yang sama, jadi apinya ikut bergerak
    const a = m.clone(); a.material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: AURA_VERT, fragmentShader: AURA, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    a.castShadow = a.receiveShadow = false; a.frustumCulled = false; a.layers.set(1); a.visible = false; m.parent.add(a); auras.push(a);
  }
  const embers = makeParticles({ max: 1600, color: 0xff5a08, drag: 0.7, gravity: 1.5, swirl: 1.2, fire: true }); scene.add(embers.mesh);
  const floor = makeGroundAura(host, world, { tint: [1.6, 0.62, 0.08] });

  const reach = { k: 0, R: v3(), L: v3(), pole: [1, -0.15, 0], palm: { R: { f: new THREE.Vector3(0.13, 1, 0.12), n: new THREE.Vector3(1, -0.13, 0) }, L: { f: new THREE.Vector3(-0.13, 1, 0.12), n: new THREE.Vector3(-1, -0.13, 0) } } };
  let aura = 0, revert = -1, scar = null, hum = null, due = 0;
  self.gold = false; // sudah berubah: dibaca menu skill ("Kembali normal") dan jurus lain (tenaganya naik)
  const swap = on => { // on: bahan bergaris api dipakai selama perubahan; sesudahnya wujud yang tidak tampil benar-benar disembunyikan
    for (const [o, own, burning] of plain) { o.material = on ? burning : own; o.visible = on || !self.gold; }
    form.holder.visible = on || self.gold;
    for (const d of doubles) { for (const o of d.base) o.visible = !self.gold; d.form.holder.visible = self.gold; }
  };
  const settle = gold => { self.gold = gold; host.gold = gold; revert = -1; swap(false); wipe.u.wLine.value = gold ? 1e6 : -1e6; wipe.u.wHeat.value = wipe.u.wDark.value = 0; if (gold) { hum?.stop(0.2); hum = world.audio()?.hold('jubah', { volume: 0.55, fade: 1.2 }) ?? null; } else { hum?.stop(1); hum = null; } };
  self.setForm = settle; // wujud tanpa animasi perubahan: menyamakan model lawan (net.js)
  const hideFx = () => { host.flare.color = undefined; world.screen.ember = 0;  for (const m of [seal, ...walls, halo, wave, ...tails]) m.visible = false; };

  self.press = () => { if (host.ride) return; if (self.gold) { if (revert < 0 && !host.skill?.busy) { revert = 0; hum?.stop(1.2); hum = null; swap(true); world.audio()?.whoosh(1); } } else if (revert < 0) self.start(); };
  self.start = () => {
    if (!self.begin()) return;
    spot.copy(host.root.position); const y = heightAt(spot.x, spot.z); // segel menempel di kontur pasir
    for (let i = 0; i < sealAt.count; i++) { const x = sealBase[i * 3] * SEAL_R, z = sealBase[i * 3 + 2] * SEAL_R; sealAt.setXYZ(i, x, heightAt(spot.x + x, spot.z + z) - y, z); } sealAt.needsUpdate = true;
    seal.position.set(spot.x, y + 0.03 * h, spot.z); wave.position.set(spot.x, y + 0.25 * h, spot.z);
    swap(true); wipe.u.wLine.value = -1e6; scar = null;
    self.sound('jutsu', { volume: 1.8 }); self.sound('charge', { volume: 1.6, rate: 0.55, wet: 0.4 }); self.sound('rumble', { volume: 1.2, rate: 0.7, length: 7 });
  };
  self.stopped = () => { hideFx(); scar = null; settle(false); }; // jurus terputus sebelum jadi
  const kill = self.kill; self.kill = () => { const was = self.gold || revert >= 0; kill(); if (was) settle(false); aura = 0; floor.kill(); hideFx(); embers.update(1e9); for (const a of auras) a.visible = false; };

  self.pose = (want, dt, time) => {
    const out = self.drive(want, [[0.55, PRAY], [T.swallow, PRAY], [T.burst - 0.5, TENSE], [T.burst - 0.08, TENSE], [T.burst + 0.22, OPEN], [T.tails - 0.4, OPEN], [T.done, PROUD]], dt, self.air); if (!out) { if (self.reach) self.reach = null; return; }
    const t = self.t, on = self.phase === 'on', strain = on ? smoothstep(t, 1.5, T.burst) * (1 - smoothstep(t, T.burst + 1, T.tails)) : 0;
    out[C.hy] += 0.35 * strain * Math.sin(time * 43); out[C.sp] += 0.015 * Math.sin(time * 2.2);
    self.stiff = on && t > T.burst - 0.1 && t < T.burst + 0.6 ? 3.4 : 1.6; blend(want, want, out, self.enter);
    reach.k = on ? smoothstep(t, 0.1, 0.55) * (1 - smoothstep(t, T.burst - 0.12, T.burst + 0.02)) : 0; self.reach = reach.k > 0.001 ? reach : null;
    const low = 0.07 * smoothstep(t, T.swallow, T.burst - 0.5), k = h / host.scale; // telapak rapat di depan dada, jari ke atas (gambar referensi)
    reach.R.set(-0.016 * k, (0.735 - low) * k, 0.2 * k); reach.L.set(0.016 * k, (0.735 - low) * k, 0.2 * k);
  };

  const burst = () => {
    world.shake(9); world.flash(0.22); host.kick({ hy: 40, sp: -4 }); world.blast?.(spot.x, spot.z, 9 * h, 1, spot.y);
    const a = world.audio(); a?.play('massive', { volume: 1.7, rate: 0.75, wet: 0.5 }); a?.play('bassDrop', { volume: 2.4, wet: 0.3 }); a?.play('kyuubi', { volume: 1.7, rate: 0.9, wet: 0.5, delay: 0.15 }); self.sound('bijuNyala', { volume: 2.2, wet: 0.3 }); self.sound('powerup', { volume: 1.3 }); // jubah menyala, auman Kurama
    if (!self.air && Math.abs(world.solid(spot.x, spot.z) - heightAt(spot.x, spot.z)) < 1) { scar = SCARS.find(s => s.depth === 0) ?? SCARS.reduce((p, q) => p.heat < q.heat ? p : q); Object.assign(scar, { ax: spot.x, az: spot.z, bx: spot.x, bz: spot.z + 0.01, width: h * 1.4, depth: 0, heat: 0.4 }); }
    for (let i = 0; i < 150; i++) { const q = Math.random() * 6.28, s = rnd(8, 34); dust.emit(P.set(spot.x + Math.cos(q) * 0.4 * h, spot.y + 0.3, spot.z + Math.sin(q) * 0.4 * h), V.set(Math.cos(q) * s, rnd(0.5, 6), Math.sin(q) * s), rnd(1.2, 2.6), rnd(0.8, 2.6), 0.45, spot.y); }
    for (let i = 0; i < 420; i++) { V.randomDirection().multiplyScalar(rnd(4, 26)); V.y = Math.abs(V.y); embers.emit(P.copy(spot).setY(spot.y + h * rnd(0.2, 0.9)), V, rnd(0.8, 2.4), rnd(0.02, 0.065) * h, 1, -1e3); }
  };

  self.update = (dt, time) => {
    self.frameOf(); const on = self.phase === 'on', u = wipe.u; u.wTime.value = time;
    if (on) {
      const before = self.t, t = self.t += dt * (self.t < T.burst - 0.3 ? 0.82 : 1), passed = x => before < x && t >= x; if (self.phase !== 'on') return;
      const drawn = smoothstep(t, T.seal, T.seal + 1.7), gone = smoothstep(t, T.tails - 0.6, T.done), swallow = smoothstep(t, T.swallow, T.wipe + 0.3), out = smoothstep(t, T.burst, T.burst + 0.5);
      if (passed(T.seal + 1.7)) { world.shake(1.4); self.whoosh(1.4); self.sound('blast', { volume: 0.7, rate: 0.7, wet: 0.4 }); }
      if (passed(T.wipe - 0.1)) self.sound('jubah', { volume: 1.9, wet: 0.3 });
      if (passed(T.swallow)) { self.sound('bijuBakar', { volume: 1.7 }); self.sound('powerup', { volume: 1.2, rate: 0.8 }); self.whoosh(1.8); }
      if (passed(T.burst)) burst();
      // segel
      seal.visible = true; seal.material.uniforms.time.value = time * (1 + 2.2 * swallow); seal.material.uniforms.draw.value = drawn; seal.material.uniforms.k.value = (0.8 + 0.5 * swallow + 0.5 * Math.exp(-Math.max(0, t - T.burst) * 2) * out) * (1 - gone);
      // dinding api: rendah di tepi segel, lalu menguncup dan meninggi menelan badan, terhempas saat ledakan
      walls.forEach((m, i) => {
        const rise = smoothstep(t, T.seal + 1.4 + i * 0.3, T.swallow), r = lerp(SEAL_R * (0.8 - 0.14 * i), h * (0.5 - 0.1 * i), swallow) + h * 4 * out, y = h * (lerp(0.28 + 0.12 * i, 1.7 - 0.3 * i, swallow) * rise) * (1 - 0.5 * out), w = m.material.uniforms;
        m.visible = rise > 0.01 && out < 1; m.position.set(spot.x, spot.y - 0.06 * h, spot.z); m.rotation.y = time * (i ? -1.1 : 0.8); m.scale.set(r, y, r); w.time.value = time; w.tall.value = y / h * 1.3 + 0.5; w.k.value = rise * (1 - out) * (0.95 - 0.35 * smoothstep(t, T.wipe, T.clad));
      });
      // jubah terbentuk dari kaki ke rambut
      u.wLine.value = spot.y + (host.root.position.y - spot.y) + h * lerp(-0.15, 1.35, smoothstep(t, T.wipe, T.clad)); u.wHeat.value = 0.9 * smoothstep(t, T.swallow + 0.2, T.wipe) * (1 - smoothstep(t, T.burst + 0.6, T.burst + 2)) + 0.1 * drawn * (1 - gone);
      if (t > T.clad + 0.05 && plain[0][0].visible) for (const [o] of plain) o.visible = false;
      // siluet gelap di depan cahaya, lalu warnanya kembali
      const back = smoothstep(t, T.burst - 0.12, T.burst + 0.05) * (1 - smoothstep(t, T.burst + 1.0, T.burst + 1.9)); u.wDark.value = 0.93 * back;
      halo.visible = back > 0.01; if (halo.visible) { P.copy(host.root.position).setY(host.root.position.y + 0.55 * h); V.copy(P).sub(camera.position).normalize(); halo.position.copy(P).addScaledVector(V, 0.9 * h); halo.quaternion.copy(camera.quaternion); halo.scale.setScalar(h * (2.2 + 1.6 * out)); halo.material.uniforms.time.value = time; halo.material.uniforms.k.value = back; }
      const w = (t - T.burst) / 1.1; wave.visible = w > 0 && w < 1; if (wave.visible) { wave.scale.setScalar(h * (1 + 13 * (1 - (1 - w) ** 3))); wave.material.uniforms.k.value = (1 - w) ** 2; }
      // sembilan ekor mengembang satu per satu
      tails.forEach((m, i) => {
        const x = m.material.uniforms, late = Math.abs(i - 4) * 0.09, g = smoothstep(t, T.burst + 0.15 + late, T.burst + 1.1 + late) * (1 - smoothstep(t, T.tails - 0.5, T.done - 0.1)); m.visible = g > 0.01; if (!m.visible) return;
        P.copy(host.root.position).addScaledVector(self.F, -0.1 * h); P.y += 0.48 * h; m.position.copy(P); m.rotation.y = host.heading; m.scale.setScalar(h * 2.3); x.time.value = time; x.grow.value = g; x.k.value = Math.min(1, g * 2);
      });
      if (scar) { scar.depth = Math.min(h * 0.22, scar.depth + dt * h * 0.7); scar.heat = Math.max(0, scar.heat - dt * 0.05); syncScars(); }
      // bara naik dari segel, tersedot ke badan sebelum ledakan
      for (due += dt * (t < T.seal ? 0 : 70 + 170 * swallow) * (1 - gone); due >= 1; due--) { const q = Math.random() * 6.28, d = lerp(SEAL_R * rnd(0.3, 0.85), h * rnd(0.3, 0.7), swallow * 0.7); embers.emit(P.set(spot.x + Math.cos(q) * d, spot.y + rnd(0, 0.2) * h, spot.z + Math.sin(q) * d), V.set(-Math.sin(q) * 3 - Math.cos(q) * 2.5 * swallow, rnd(1.5, 5) * (1 + swallow), Math.cos(q) * 3 - Math.sin(q) * 2.5 * swallow), rnd(0.8, 1.9), rnd(0.012, 0.034) * h, 1, -1e3); }
      if (t > T.seal + 1 && t < T.burst && Math.random() < dt * 60) { const q = Math.random() * 6.28, d = SEAL_R * rnd(0.85, 1.2); P.set(spot.x + Math.cos(q) * d, 0, spot.z + Math.sin(q) * d); P.y = heightAt(P.x, P.z) + 0.15; dust.emit(P, V.set(-Math.sin(q) * 8 - Math.cos(q) * 4, rnd(0.4, 2.5), Math.cos(q) * 8 - Math.sin(q) * 4), rnd(0.7, 1.5), rnd(0.6, 1.6), 0.35, P.y); }
      world.shake(0.5 * swallow * (1 - out) + 1.1 * out * (1 - smoothstep(t, T.burst + 0.8, T.tails))); host.flare.k = h * (1.6 * drawn + 3 * swallow + 5 * Math.exp(-Math.max(0, t - T.burst) * 1.5) * out) * (1 - gone); host.flare.color = 0xff9a30; host.flare.at.copy(host.root.position).setY(host.root.position.y + 0.5 * h).addScaledVector(self.F, 0.6 * h);
      const s = world.screen; s.center.set(0.5, 0.5); s.ember = 0.9 * smoothstep(t, 0.2, 2) * (1 - smoothstep(t, T.tails - 0.6, T.done)); s.vignette = 0.6 * drawn * (1 - gone); s.lines = 0.5 * out * (1 - smoothstep(t, T.burst + 0.5, T.burst + 1.6)); s.chroma = 0.9 * Math.exp(-Math.max(0, t - T.burst) * 3) * out;
      if (t >= T.done) { hideFx(); scar = null; settle(true); self.finish(); }
    } else if (revert >= 0) { // kembali: garis api turun dari rambut ke kaki
      revert += dt; u.wLine.value = host.root.position.y + h * lerp(1.35, -0.15, smoothstep(revert, 0, 1.1)); if (revert > 1.15) settle(false);
    } else if (self.gold && (host.mode === 'hidden' || !host.active)) settle(false);
    // aura menetap
    aura = approach(aura, on ? smoothstep(self.t, T.burst + 0.6, T.burst + 1.6) : self.gold && revert < 0 ? 1 : 0, 4, dt); u.wGlow.value = 1 + 0.12 * Math.sin(time * 3.1);
    for (const a of auras) a.visible = aura > 0.02; auraU.forEach((x, i) => { x.time.value = time; x.k.value = aura * (i ? 0.85 : 0.6); });
    floor.update(dt, aura * 0.5, h * 1.3, 1.2);
    if (aura > 0.3 && Math.random() < dt * 26) { const q = Math.random() * 6.28; embers.emit(P.copy(host.root.position).add(V.set(Math.cos(q) * 0.24 * h, rnd(0.05, 0.9) * h, Math.sin(q) * 0.24 * h)), V.set(rnd(-0.5, 0.5), rnd(1, 3), rnd(-0.5, 0.5)), rnd(0.5, 1.2), rnd(0.008, 0.02) * h, 1, -1e3); }
    embers.update(time);
    form.follow(); for (const d of doubles) if (d.root.visible) d.form.follow();
  };

  self.frame = () => {
    const t = self.t; if (self.phase !== 'on' || t < 0.08 || t > T.done - 0.9) return; const { F, L } = self, at = host.root.position;
    const shot = (d, a, y, aim, fov, id) => { eye.copy(at).addScaledVector(F, Math.cos(a) * d * h).addScaledVector(L, Math.sin(a) * d * h).setY(at.y + y * h); self.shot(eye, look.copy(at).setY(at.y + aim * h), fov, id); };
    if (t < 1.2) shot(1.7 - 0.15 * t, 0.12, 0.72, 0.68, 42, 'pray'); // telapak dirapatkan
    else if (t < T.swallow) { const k = smoothstep(t, 1.2, T.swallow); shot(lerp(3.4, 3, k), lerp(-0.35, 0.3, k), lerp(2.3, 1.3, k), 0.28, 52, 'seal'); } // lingkaran dari atas
    else if (t < T.wipe) shot(2.7, 0.3, 0.6, 0.6, 50, 'fire');
    else if (t < T.burst - 0.25) { const k = smoothstep(t, T.wipe, T.clad); shot(1.75, lerp(0.5, 0.2, k), lerp(0.35, 0.95, k), lerp(0.28, 0.82, k), 44, 'clad'); } // mengikuti jubah naik sampai wajah
    else { const k = smoothstep(t, T.burst, T.burst + 2.4); shot(lerp(2.7, 4.6, k), 0.12 * (1 - k), lerp(0.3, 0.42, k), lerp(0.55, 0.95, k), 54, 'burst'); }
  };
  return self;
}
