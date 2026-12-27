// Benda tercebur ke air: mahkota air, semburan di tengah, tetesan, riak melingkar di permukaan, dan suaranya. Besarnya dari hitungCebur (drive.js): massa dan kecepatan jatuh.
import * as THREE from 'three';
import { makeParticles } from './fx.js';
import { SKY } from './atmosphere.js';
import { hitungCebur } from './drive.js';

export const RIAK = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -1e3, 0)) }; // x, z, waktu, jari-jari rongga; dibaca shader air (kota/water.js)
const N = 10, rnd = THREE.MathUtils.randFloat;

export function makeCebur({ scene, audio, telinga }) {
  const tetes = makeParticles({ max: 1100, color: 0xcfdcd6, drag: .12, gravity: -9.8 }), kabut = makeParticles({ max: 160, color: 0xc9d6d2, drag: 1.4, grow: 1.6, gravity: -4 });
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.CylinderGeometry(1, 1, 1, 64, 10, true).translate(0, .5, 0)), tm = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-1e3), 4), uk = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); geo.instanceCount = N; geo.setAttribute('aTempat', tm); geo.setAttribute('aUkur', uk);
  const uWaktu = { value: 0 }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uWaktu, day: SKY.day }, vertexShader: `
    attribute vec4 aTempat, aUkur; uniform float uWaktu; varying vec3 vP; varying float vS, vJet; varying vec3 vN, vK;
    float h1(float n) { return fract(sin(n * 91.7) * 4375.5); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
    void main() { // aUkur: R, tinggi, benih, 1 = semburan tengah
      float R = aUkur.x, H = aUkur.y, s = (uWaktu - aTempat.w) / (2. * sqrt(2. * H / 9.81) + .001); vS = s; vJet = aUkur.w; if (s < 0. || s > 1. || R <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float v = position.y, a = atan(position.z, position.x), b = (a / 6.2831853 + .5), g = mix(n1(b * 13. + aUkur.z), n1((1. - b) * 13. + aUkur.z + 40.), smoothstep(.4, .6, abs(b - .5) * 2.)); // jari-jari mahkota
      float y = H * 4. * s * (1. - s) * v * mix(.55 + .75 * g, 1., vJet), r = mix(R * (.5 + .65 * sqrt(s) + .4 * v * v * (.4 + s)), R * .3 * (1. - .8 * v) * (1. + .3 * sin(v * 9. - s * 12.) + .5 * (n1(b * 9. + v * 7. + aUkur.z) - .5)), vJet);
      vec3 w = vec3(aTempat.x + cos(a) * r, aTempat.y + y, aTempat.z + sin(a) * r); vP = vec3(b * 24., v * 3., aUkur.z); vN = vec3(cos(a), .35, sin(a)); vK = cameraPosition - w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`, fragmentShader: `
    uniform float day; varying vec3 vP; varying float vS, vJet; varying vec3 vN, vK; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main() { vec2 p = vec2(vP.x, vP.y * 2. - vS * 5.) + vP.z; float f = n(p) * .6 + n(p * 2.7) * .4, v = vP.y / 3., a = smoothstep(.18 + .5 * vS * (.4 + v), .5 + .5 * vS, f + .22 * (1. - v)) * (1. - smoothstep(.7, 1., vS)); // lembar air robek jadi lubang dan jari
      float tepi = pow(1. - abs(dot(normalize(vN), normalize(vK))), 1.5), buih = smoothstep(.35, .8, f * .75 + v * .45); /* lembar airnya bening keruh, yang putih hanya buih, tepi, dan ujungnya */ vec3 c = mix(vec3(.17, .175, .13), vec3(.6, .64, .63), clamp(buih * .75 + tepi * .35, 0., 1.)); gl_FragColor = vec4(c * (.05 + .72 * day) * (.8 + .3 * f), a * mix(.42, .86, clamp(buih + tepi * .5, 0., 1.))); if (a < .02) discard; }` });
  const mahkota = new THREE.Mesh(geo, mat); mahkota.frustumCulled = false; mahkota.renderOrder = 5; mahkota.visible = false; scene.add(mahkota, tetes.mesh, kabut.mesh); tetes.mesh.visible = kabut.mesh.visible = false;
  let i = 0, j = 0, habis = 0; const P = new THREE.Vector3(), V = new THREE.Vector3();
  const pasang = (x, y, z, t, R, H, jet) => { tm.setXYZW(i, x, y, z, t); uk.setXYZW(i, R, H, Math.random() * 90, jet); tm.needsUpdate = uk.needsUpdate = true; i = (i + 1) % N; };
  const self = { waktu: 0,
    riak(x, z, R) { RIAK.value[j].set(x, z, self.waktu, R); j = (j + 1) % RIAK.value.length; },
    // y = muka air, m kg, v m/dtk ke bawah, (vx, vz) lajunya mendatar: cipratan condong ke arah gerak
    jatuh(x, y, z, m, v, vx = 0, vz = 0) { if (!(v > .5) || !Number.isFinite(y)) return null; const h = hitungCebur(m, v), { R, mahkota: H } = h, t = self.waktu, l = Math.hypot(vx, vz), c = l > 1 ? Math.min(.45, l / 60) : 0;
      self.riak(x, z, Math.min(9, R)); habis = Math.max(habis, t + 3 + 2 * h.waktu); mahkota.visible = tetes.mesh.visible = kabut.mesh.visible = true;
      if (R > .16) pasang(x, y, z, t, R, H, 0); if (h.semburan) pasang(x, y, z, t + h.waktu, R, h.semburan, 1);
      for (let n = Math.min(320, 24 + 120 * R) | 0; n > 0; n--) { const a = Math.random() * 6.2832, k = Math.sqrt(Math.random()), u = h.laju * rnd(.45, 1.15), o = R * rnd(.6, 1.05); tetes.emit(P.set(x + Math.cos(a) * o, y + .05, z + Math.sin(a) * o), V.set(Math.cos(a) * u * .5 * k + vx * c, u, Math.sin(a) * u * .5 * k + vz * c), 2.1 * u / 9.8 + .15, rnd(.03, .09) * (1 + R * .7), .95, y - .05); }
      for (let n = Math.min(26, 3 + 7 * R) | 0; n > 0; n--) { const a = Math.random() * 6.2832; kabut.emit(P.set(x + Math.cos(a) * R * .6, y + .1, z + Math.sin(a) * R * .6), V.set(Math.cos(a) * R, h.laju * rnd(.3, .7), Math.sin(a) * R), rnd(.6, 1.3), R * rnd(.5, 1), .3, y - .1); }
      const q = telinga(); audio()?.cebur?.(R, Math.hypot(q.x - x, q.y - y, q.z - z)); return h; },
    // kayuhan: riak kecil dan sedikit tetes
    kayuh(x, y, z, R) { self.riak(x, z, R); habis = Math.max(habis, self.waktu + 1.5); tetes.mesh.visible = true; for (let n = 7; n > 0; n--) { const a = Math.random() * 6.2832; tetes.emit(P.set(x, y + .03, z), V.set(Math.cos(a) * R * 2, rnd(1, 2.6) * Math.sqrt(R * 3), Math.sin(a) * R * 2), .5, rnd(.02, .05) * (1 + R), .8, y - .05); } },
    update(t) { self.waktu = uWaktu.value = t; if (!mahkota.visible && !tetes.mesh.visible) return; tetes.update(t); kabut.update(t); if (t > habis) mahkota.visible = tetes.mesh.visible = kabut.mesh.visible = false; } };
  return self;
}
