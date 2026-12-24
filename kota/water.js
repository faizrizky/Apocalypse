// Kali dan kanal: permukaan air keruh yang bergerak di dasar saluran (kedalaman semu, tanah tidak dilubangi), dinding turap beton, bibir tanggul, dan pagar.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { concrete } from './roads.js';
import { AIR_GLSL, SKY } from '../inti/atmosphere.js';

const DEPTH = 2.6, SSR = { value: 0 }; // dalamnya saluran (meter); SSR 1 = pantulan dikerjakan WaterPass, 0 = pantulan langit saja (HP)
// riak: jumlah gelombang sinus berarah acak dengan bilangan gelombang bulat, jadi teksturnya bisa diulang tanpa sambungan. RG = kemiringan
const WAVE = (() => { const N = 256, sx = new Float32Array(N * N), sy = new Float32Array(N * N), sin = Float32Array.from({ length: N }, (_, i) => Math.sin(i / N * 6.28319)), rnd = i => { const v = Math.sin(i * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let i = 1; i <= 54; i++) { const a = rnd(i) * 6.283, k = 2 + 17 * rnd(i + 99) ** 1.6, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), ph = Math.floor(rnd(i + 7) * N), A = 1 / Math.max(1, Math.hypot(kx, ky)) ** .15; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = sin[(kx * x + ky * y + ph) & 255] * A, l = Math.hypot(kx, ky) || 1; sx[y * N + x] += c * kx / l; sy[y * N + x] += c * ky / l; } }
  let m = 0; for (const v of sx) m += v * v; m = Math.sqrt(m / sx.length) * 3; const d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { d[i * 4] = 127.5 + 127.5 * Math.max(-1, Math.min(1, sx[i] / m)); d[i * 4 + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, sy[i] / m)); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
let waveTex = null; const wave = () => waveTex ??= WAVE();
const WAVES = `uniform sampler2D tWave; vec2 slopes(vec2 p, float t) { return (texture2D(tWave, p * .043 + t * vec2(.006, .0035)).rg - .5) * .045 + (texture2D(tWave, p * .137 + t * vec2(-.012, .009)).rg - .5) * .045 + (texture2D(tWave, p * .41 + t * vec2(.021, .03)).rg - .5) * .035; }`;

// pantulan layar untuk air: di piksel air (alfa < 1) sinar pantul ditelusuri di kedalaman layar, jadi gedung, pohon, jembatan, dan kereta sungguhan terpantul beriak
export class WaterPass extends Pass {
  constructor(camera, uTime) { super(); this.camera = camera; this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.uniforms = { tDiffuse: { value: null }, tDepth: { value: null }, tWave: { value: wave() }, uTime, sd: SKY.sunDir, air: SKY.air, cam: { value: new THREE.Vector3() }, vp: { value: new THREE.Matrix4() }, vpInv: { value: new THREE.Matrix4() }, nf: { value: new THREE.Vector2() } };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
      varying vec2 vUv; uniform sampler2D tDiffuse, tDepth; uniform float uTime; uniform vec3 cam, sd, air; uniform mat4 vp, vpInv; uniform vec2 nf; ${WAVES} ${AIR_GLSL}
      float lin(float d) { return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
      void main() {
        vec4 c = texture2D(tDiffuse, vUv); float w = clamp(1. - c.a, 0., 1.); gl_FragColor = vec4(c.rgb, 1.); if (w < .03) return;
        vec4 q = vpInv * vec4(vec3(vUv, texture2D(tDepth, vUv).x) * 2. - 1., 1.); vec3 P = q.xyz / q.w, rd = normalize(P - cam); float river = step(.75, w); if (rd.y > -.004) return; P += rd * river * ${DEPTH.toFixed(2)} / max(-rd.y, .02);
        float dist = length(P - cam); vec2 g = slopes(P.xz, uTime) * (1. - .45 * smoothstep(30., 260., dist)); vec3 n = normalize(vec3(-g.x, 1., -g.y)), R = reflect(rd, n); R.y = abs(R.y) + .004; R = normalize(R); float fr = .02 + .88 * pow(1. - max(dot(-rd, n), 0.), 5.);
        vec3 ref = jakartaAir(R, sd) * (1. - .8 * max(air.y, air.z)); float t = .9 * (.8 + .4 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))))), last = 0.;
        for (int i = 0; i < 26; i++) { vec4 h = vp * vec4(P + R * t, 1.); vec2 u = h.xy / h.w * .5 + .5; if (h.w < .1 || any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) break; float z = lin(texture2D(tDepth, u).x), d = h.w - z;
          if (d > .03 && d < 1.2 + t * .3 && texture2D(tDiffuse, u).a > .9) { float a = last, b = t; for (int j = 0; j < 6; j++) { float m = (a + b) * .5; vec4 k = vp * vec4(P + R * m, 1.); vec2 v = k.xy / k.w * .5 + .5; if (k.w > lin(texture2D(tDepth, v).x)) { b = m; u = v; } else a = m; }
            vec2 e = smoothstep(vec2(0.), vec2(.07, .1), u) * smoothstep(vec2(0.), vec2(.07, .1), 1. - u); ref = mix(ref, min(texture2D(tDiffuse, u).rgb, vec3(6.)), e.x * e.y); break; }
          last = t; t *= 1.31; }
        gl_FragColor.rgb += ref * fr * mix(w / .6, w, river) * exp(-pow(dist / 3200., 1.35)); }` })); }
  setSize(w, h) { this.target.setSize(w, h); }
  draw(renderer, from) { const c = this.camera, u = this.uniforms; u.tDiffuse.value = from.texture; u.tDepth.value = from.depthTexture; u.cam.value.setFromMatrixPosition(c.matrixWorld); u.vp.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u.vpInv.value.copy(u.vp.value).invert(); u.nf.value.set(c.near, c.far); renderer.setRenderTarget(this.target); this.quad.render(renderer); return this.target; }
  set on(v) { SSR.value = +v; } get on() { return SSR.value > 0; }
}

export function makeWater({ data, K, wx, wz, ground, tileOf, uTime, uDay, tConcrete }) {
  const W = data.w, R = data.r, meshes = [], walls = [], DEEP = DEPTH * K, CELL = 12 * K, near = new Map(), ck = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
  const line = i => { const p = []; for (let k = W.o[i]; k < W.o[i + 1]; k += 2) p.push([wx(W.c[k]), wz(W.c[k + 1])]); const out = []; for (let k = 0; k + 1 < p.length; k++) { const [ax, az] = p[k], [bx, bz] = p[k + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (5 * K))); for (let s = 0; s < n; s++) out.push([ax + (bx - ax) * s / n, az + (bz - az) * s / n]); } if (p.length) out.push(p.at(-1)); let a = 0; return out.map((q, k) => { const u = out[Math.max(0, k - 1)], v = out[Math.min(out.length - 1, k + 1)], dx = v[0] - u[0], dz = v[1] - u[1], l = Math.hypot(dx, dz) || 1; if (k) a += Math.hypot(q[0] - u[0], q[1] - u[1]); return [q[0], q[1], a, dx / l, dz / l]; }); };
  // badan air dari OSM. Yang memanjang adalah sungai dengan lebar aslinya: alur di dalamnya dilebarkan sampai kedua tepi poligon; yang membulat tetap danau atau kolam
  const A = data.a, ponds = []; for (let i = 0; i < A.t.length; i++) { if (A.t[i] !== 2) continue; const v = []; for (let k = A.o[i]; k < A.o[i + 1]; k += 2) v.push(new THREE.Vector2(wx(A.c[k]), wz(A.c[k + 1]))); if (v.length > 1 && v[0].distanceTo(v.at(-1)) < .1) v.pop(); if (v.length < 3) continue; const len = v.reduce((m, p, k) => m + p.distanceTo(v[(k + 1) % v.length]), 0), area = Math.abs(THREE.ShapeUtils.area(v)); ponds.push({ v, area, long: 12.566 * area / len / len < .3, box: new THREE.Box2().setFromPoints(v), used: 0 }); }
  const inside = (v, x, z) => { let c = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) if ((v[i].y > z) !== (v[j].y > z) && x < (v[j].x - v[i].x) * (z - v[i].y) / (v[j].y - v[i].y) + v[i].x) c = !c; return c; };
  const reach = (v, x, z, nx, nz) => { let t = 1e9; for (let i = 0, j = v.length - 1; i < v.length; j = i++) { const ex = v[i].x - v[j].x, ez = v[i].y - v[j].y, det = nx * ez - nz * ex; if (Math.abs(det) < 1e-6) continue; const ax = v[j].x - x, az = v[j].y - z, d = (ax * ez - az * ex) / det, u = (ax * nz - az * nx) / det; if (d > 0 && u >= 0 && u <= 1 && d < t) t = d; } return t; };
  const pt = new THREE.Vector2(), L = [];
  for (let i = 0; i < W.w.length; i++) { const d = line(i), hw = Math.max(1.6, W.w[i]) * K / 2; if (d.length < 2) continue;
    if (hw > 2.2 * K) { const lo = d.map(() => hw), hi = d.map(() => hw); d.forEach(([x, z, , dx, dz], k) => { pt.set(x, z); const p = ponds.find(p => p.long && p.box.containsPoint(pt) && inside(p.v, x, z)); if (!p) return; const a = reach(p.v, x, z, -dz, dx), b = reach(p.v, x, z, dz, -dx); if (a + b < 90 * K) { hi[k] = Math.max(3 * K, a); lo[k] = Math.max(3 * K, b); p.used += (a + b) * 5 * K; } });
      const soft = f => f.map((_, k) => { let m = 0, n = 0; for (let j = Math.max(0, k - 3); j <= Math.min(f.length - 1, k + 3); j++) { m += f[j]; n++; } return m / n; }), a = soft(hi), b = soft(lo); d.forEach((q, k) => { const s = (a[k] - b[k]) / 2; q[0] -= q[4] * s; q[1] += q[3] * s; q[5] = (a[k] + b[k]) / 2; }); }
    else for (const q of d) q[5] = hw;
    L.push([hw, d]); for (const q of d) for (const v of [-1, 0, 1]) near.set(ck(q[0] - q[4] * q[5] * v, q[1] + q[3] * q[5] * v), []); }
  for (const p of ponds) if (!(p.done = p.used > p.area * .55)) p.v.forEach((a, k) => { const b = p.v[(k + 1) % p.v.length], n = Math.ceil(a.distanceTo(b) / (CELL * .7)) || 1; for (let s = 0; s < n; s++) near.set(ck(a.x + (b.x - a.x) * s / n, a.y + (b.y - a.y) * s / n), []); });
  // jalan yang menyeberang: bibir dan pagar tanggul dibuka di sana
  for (let i = 0; i < R.k.length; i++) for (let k = R.o[i]; k + 3 < R.o[i + 1]; k += 2) { const ax = wx(R.c[k]), az = wz(R.c[k + 1]), bx = wx(R.c[k + 2]), bz = wz(R.c[k + 3]), n = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL * .5)) || 1, seg = [ax, az, bx, bz, (R.w[i] / 2 + (R.k[i] <= 5 ? 2 : .6)) * K]; let last = -1; for (let s = 0; s <= n; s++) for (const [u, v] of [[0, 0], [CELL, 0], [-CELL, 0], [0, CELL], [0, -CELL]]) { const key = ck(ax + (bx - ax) * s / n + u, az + (bz - az) * s / n + v); if (key === last) continue; last = key; const c = near.get(key); if (c && c.at(-1) !== seg) c.push(seg); } }
  const onRoad = (x, z) => (near.get(ck(x, z)) ?? []).some(([ax, az, bx, bz, w]) => { const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - ax - ex * t, z - az - ez * t) < w; });

  const mat = new THREE.MeshStandardMaterial({ roughness: .9, polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime, tConcrete, uSSR: SSR, tWave: { value: wave() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRiver; attribute vec2 aDir; varying vec4 vRiver; varying vec2 vDir; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRiver = aRiver; vDir = aDir; vWp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vRiver; varying vec2 vDir; varying vec3 vWp; uniform float uTime, uSSR; uniform sampler2D tConcrete; float wR = .9, wA = 1.; vec3 wN = vec3(0., 1., 0.), wSky = vec3(0.); vec3 airSky(vec3 rd); ${WAVES}
float wh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + 1.), f.x), f.y); }
// talud batu kali: baris batu tak rata, siar, tiang beton tiap 3 m, makin basah dan berlumut ke bawah
vec3 revet(float u, float h, float deep, out float wet) { float fw = max(fwidth(u) + fwidth(h), 1e-3), nr = 1. - smoothstep(.08, .4, fw); vec2 p = vec2(u / .62, h / .44), ip = floor(p), fp = fract(p); float d1 = 9., d2 = 9.; vec2 id = ip; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 o = vec2(a, b), q = ip + o, c0 = o + .5 + .38 * (vec2(wh(q), wh(q + 41.)) * 2. - 1.) - fp; float dd = dot(c0, c0); if (dd < d1) { d2 = d1; d1 = dd; id = q; } else if (dd < d2) d2 = dd; }
  float gap = sqrt(d2) - sqrt(d1), joint = (1. - smoothstep(.03, .13, gap)) * nr, tone = mix(.5, wh(id + 7.), nr), bump = mix(.9, .72 + .45 * smoothstep(.0, .5, gap), nr);
  vec3 g = texture2D(tConcrete, vec2(u, h) * .55).rgb / .237, c = mix(vec3(.17, .15, .128), vec3(.235, .21, .18), tone) * mix(vec3(1.), g, .7) * bump; c = mix(c, vec3(.215, .205, .185) * g, joint * .75); float post = 1. - smoothstep(.11, .14, abs(fract(u / 3.) - .5) * 3.); c = mix(c, vec3(.3, .285, .255) * g, post); float run = wn(vec2(u * 2.1, h * .3)); c *= .72 + .4 * run;
  wet = smoothstep(deep - 1.2, deep - .15, h + .6 * wn(vec2(u * .8, 1.))); return mix(c, c * vec3(.42, .46, .3), wet); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 ax = normalize(vDir), sd = vec2(-ax.y, ax.x); float along = vRiver.x, y = vRiver.y, hw = vRiver.z, D = ${DEPTH.toFixed(2)}; vec3 rd = normalize(vWp - cameraPosition), l = vec3(dot(rd.xz, ax), min(rd.y, -.02), dot(rd.xz, sd)); if (abs(l.z) < 1e-4) l.z = 1e-4;
        bool pond = vRiver.w > .5; float led = !pond && hw > 4. ? .8 : 0., D1 = D - .32, side = sign(l.z), ts = (side * hw - y) / l.z, t1 = D1 / -l.y, tb = pond ? 0. : D / -l.y, lat = y + l.z * t1, tl = (side * (hw - led) - y) / l.z, wet = 0.;
        if (!pond && ts < t1) { float h = -l.y * ts; diffuseColor.rgb = revet(along + l.x * ts, h, D, wet) * (1. - .35 * h / D); wR = mix(.92, .45, wet); wN = normalize(vec3(-side * sd.x, .55, -side * sd.y)); }
        else if (led > 0. && abs(lat) > hw - led) { vec2 u = vec2(along + l.x * t1, lat); vec3 g = texture2D(tConcrete, u * .4).rgb / .237; diffuseColor.rgb = vec3(.2, .185, .155) * g * (.6 + .5 * wn(u * vec2(.6, 1.7))) * (1. - .25 * step(.985, fract(u.x / 3.))); wR = .75; }
        else if (led > 0. && tl < tb && tl > 0.) { float u = along + l.x * tl; diffuseColor.rgb = vec3(.075, .075, .05) * (texture2D(tConcrete, vec2(u, -l.y * tl) * .5).rgb / .237); wR = .4; wN = vec3(-side * sd.x, .3, -side * sd.y); }
        else { vec2 P = vWp.xz + rd.xz * (pond ? 0. : D / max(-rd.y, .02)), p = vec2(along + l.x * tb, y + l.z * tb); float dist = length(vWp - cameraPosition); vec2 g = slopes(P, uTime) * (1. - .45 * smoothstep(30., 260., dist)); wN = normalize(vec3(-g.x, 1., -g.y));
          // badan air keruh zaitun kecokelatan; lumpur dan buih tipis hanyut searah arus
          float nr = 1. - smoothstep(.15, 1., fwidth(p.x) + fwidth(p.y)), murk = wn(p * vec2(.045, .15) - vec2(uTime * .018, 0.)) * .6 + wn(p * vec2(.16, .5) - vec2(uTime * .06, 0.)) * .4; diffuseColor.rgb = pond ? mix(vec3(.034, .046, .026), vec3(.052, .062, .032), murk) : mix(vec3(.082, .073, .037), vec3(.124, .106, .056), murk);
          if (!pond) { float s = wn(p * vec2(.3, 2.2) - vec2(uTime * .13, 0.)) * .6 + wn(p * vec2(1.1, 5.) - vec2(uTime * .4, 1.)) * .4, edge = smoothstep(1.6, .1, hw - led - abs(p.y)), foam = smoothstep(.8 - .22 * edge, .96 - .2 * edge, s) * nr; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.26, .24, .18), foam * (.12 + .4 * edge)); diffuseColor.rgb *= 1. - .35 * edge; wR = mix(.1, .5, foam); }
          else wR = .08;
          vec3 R = reflect(rd, wN); R.y = abs(R.y) + .004; R = normalize(R); float fr = .02 + .88 * pow(1. - max(dot(-rd, wN), 0.), 5.), tr = pond ? 1e5 : (sign(R.x * sd.x + R.z * sd.y) * hw - p.y) / (dot(R.xz, sd) + 1e-4), hr = R.y * abs(tr); // pantulan talud seberang dihitung langsung; sisanya oleh WaterPass
          float bank = pond ? 0. : 1. - smoothstep(D - .35, D + .1, hr), w2; if (bank > 0.) { vec3 b = revet(p.x + dot(R.xz, ax) * abs(tr), D - hr, D, w2); wSky = b * airSky(vec3(0., .6, .8)) * 1.5 * fr * bank; }
          vec3 far = mix(airSky(R), airSky(vec3(R.x, .1, R.z)) * vec3(.3, .33, .26), .75 * (1. - smoothstep(.1, .3, R.y))); wSky += far * fr * (1. - bank) * (1. - uSSR); wA = 1. - uSSR * (1. - bank) * (pond ? .6 : 1.); } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = wR;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(wN, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += wSky;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = wA;'); };
  const lipMat = concrete(tConcrete);
  const tiles = new Map(), T = (x, z) => { const k = tileOf(x, z); return tiles.get(k) ?? tiles.set(k, { P: [], A: [], D: [], I: [], WP: [], WC: [], WI: [] }).get(k); };
  for (const [hw, d] of L) { // potongan <= 40 titik supaya tiap potongan ikut petaknya
    for (let s = 0; s + 1 < d.length; s += 40) { const part = d.slice(s, s + 41), t = T(part[0][0], part[0][1]), base = t.P.length / 3;
      part.forEach(([x, z, a, dx, dz, hw], k) => { let y = -1e9; for (let v = -1; v <= 1; v += hw > 6 ? .25 : 1) y = Math.max(y, ground(x - dz * hw * v, z + dx * hw * v)); for (const v of [1, -1]) { const X = x - dz * hw * v, Z = z + dx * hw * v; t.P.push(X, (hw > 9 ? y : ground(X, Z)) + .02, Z); t.A.push(a / K, hw * v / K, hw / K, 0); t.D.push(dx, dz); } if (k) { const q = base + k * 2 - 2; t.I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } });
      if (hw < 2.2 * K) continue; // selokan: tanpa tanggul
      for (const v of [1, -1]) { let prev = -1; part.forEach(([x, z, , dx, dz, hw]) => { const X = x - dz * hw * v, Z = z + dx * hw * v; if (onRoad(X, Z)) { prev = -1; return; } const ox = -dz * v * .45 * K, oz = dx * v * .45 * K, y = ground(X, Z), b = t.WP.length / 3, h = .55 * K; // penampang bibir tanggul: dalam, atas dalam, atas luar, luar
        for (const [px, py, pz, c] of [[X, y - .1, Z, .2], [X, y + h, Z, .42], [X + ox, y + h, Z + oz, .46], [X + ox, y - .1, Z + oz, .24]]) { t.WP.push(px, py, pz); t.WC.push(c, c * .97, c * .9); }
        if (prev >= 0) for (let e = 0; e < 3; e++) t.WI.push(prev + e, prev + e + 1, b + e, prev + e + 1, b + e + 1, b + e); prev = b; }); } } }
  // danau, waduk, kolam: poligon datar dengan air yang sama
  for (const { v, done } of ponds) { if (done) continue;
    const t = T(v[0].x, v[0].y), base = t.P.length / 3, y = v.reduce((m, p) => Math.max(m, ground(p.x, p.y)), -1e9) + .02; for (const p of v) { t.P.push(p.x, y, p.y); t.A.push(0, 0, 1, 1); t.D.push(1, 0); } for (const f of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, b, c] = f, up = (v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[b].y - v[a].y) * (v[c].x - v[a].x); t.I.push(base + a, base + (up > 0 ? c : b), base + (up > 0 ? b : c)); }
    const cw = THREE.ShapeUtils.area(v) > 0 ? 1 : -1; v.forEach((a, k) => { const b = v[(k + 1) % v.length], l = a.distanceTo(b), n = Math.ceil(l / (6 * K)); if (l < .2) return; const ox = (b.y - a.y) / l * cw * .4 * K, oz = -(b.x - a.x) / l * cw * .4 * K; for (let s = 0; s < n; s++) { const x0 = a.x + (b.x - a.x) * s / n, z0 = a.y + (b.y - a.y) * s / n, x1 = a.x + (b.x - a.x) * (s + 1) / n, z1 = a.y + (b.y - a.y) * (s + 1) / n; if (onRoad(x0, z0) || onRoad(x1, z1)) continue; const q = t.WP.length / 3; for (const [px, pz] of [[x0, z0], [x1, z1]]) for (const [e, h, c] of [[0, -.1, .2], [0, .3, .42], [1, .3, .46], [1, -.3, .24]]) { t.WP.push(px + ox * e, (h > 0 ? y : Math.min(y, ground(px + ox * e, pz + oz * e))) + h * K, pz + oz * e); t.WC.push(c, c * .97, c * .9); } for (let e = 0; e < 3; e++) t.WI.push(q + e, q + e + 1, q + 4 + e, q + e + 1, q + 5 + e, q + 4 + e); } }); }
  for (const t of tiles.values()) { const g = new THREE.BufferGeometry(), n = new Float32Array(t.P.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(t.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aRiver', new THREE.Float32BufferAttribute(t.A, 4)); g.setAttribute('aDir', new THREE.Float32BufferAttribute(t.D, 2)); g.setIndex(t.I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; meshes.push(m);
    if (t.WI.length) { const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(t.WP, 3)); w.setAttribute('color', new THREE.Float32BufferAttribute(t.WC, 3)); w.setIndex(t.WI); const flat = w.toNonIndexed(); flat.computeVertexNormals(); flat.computeBoundingSphere(); const l = new THREE.Mesh(flat, lipMat); l.castShadow = l.receiveShadow = true; walls.push(l); } }
  // seberapa dekat ke kali: 1 di tepinya, 0,45 di petak sebelahnya
  const WC = 22 * K, wet = new Set(), wk = (x, z) => Math.floor(x / WC) * 65536 + Math.floor(z / WC); for (const [hw, d] of L) if (hw > 2.2 * K) for (const q of d) wet.add(wk(q[0], q[1]));
  const waterNear = (x, z) => { if (wet.has(wk(x, z))) return 1; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (wet.has(wk(x + a * WC, z + b * WC))) return .45; return 0; };
  // ada air di layar dalam jarak pantul? kalau tidak, WaterPass dimatikan
  const fr = new THREE.Frustum(), mt = new THREE.Matrix4(), visible = cam => { fr.setFromProjectionMatrix(mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); return meshes.some(m => m.geometry.boundingSphere.center.distanceTo(cam.position) - m.geometry.boundingSphere.radius < 420 && fr.intersectsSphere(m.geometry.boundingSphere)); };
  return { meshes, walls, waterNear, visible };
}
