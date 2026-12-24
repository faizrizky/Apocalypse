// Jalan kota: aspal dengan jumlah lajur dan arah asli (OSM), bahan trotoar dan kanstin (bentuknya di trotoar.js), jalan layang dan jembatan penyeberangan, tiang lampu, tiang listrik dan kabelnya.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundShader, SCAR_GLSL } from '../inti/world.js';
import { RUSAK, RUSAK_GLSL, robohkan, amblaskan, struktur, bayangRoboh, bayangAmbruk } from './rusak.js';

const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const DECK = 6.2; // tinggi satu tingkat jalan layang (m)
export const paint = (g, c) => { const a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set(c, i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };

// beton bertekstur untuk benda besar (jalan layang, pilar, peron): dipetakan dari posisi dunia, dengan lelehan air hujan di sisi tegak
export const concrete = tConcrete => { const m = new THREE.MeshStandardMaterial({ roughness: .88, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.tConcrete = tConcrete;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCw, vCn;').replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
    mat4 cm = modelMatrix * instanceMatrix;
    #else
    mat4 cm = modelMatrix;
    #endif
    vCw = (cm * vec4(position, 1.)).xyz; vCn = mat3(cm) * normal;`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCw, vCn; uniform sampler2D tConcrete;').replace('#include <color_fragment>', `{ vec3 n = normalize(vCn), a = abs(n); vec2 h = vec2(dot(vCw.xz, normalize(vec2(-n.z, n.x) + 1e-5)), vCw.y); vec3 c = a.y > .6 ? texture2D(tConcrete, vCw.xz * .28).rgb : texture2D(tConcrete, h * .28).rgb; float big = texture2D(tConcrete, (a.y > .6 ? vCw.xz : h) * .021).g / .237, run = texture2D(tConcrete, vec2(h.x * .35, h.y * .012)).g / .237; diffuseColor.rgb = c * 1.25 * mix(1., big, .5) * mix(1., clamp(run, .5, 1.15), .55 * (1. - a.y)); }`); }; return m; };

export function makeRoads({ data, K, wx, wz, ground, tileOf, tex, uDay, blocked }) {
  const RK = data.r, meshes = [], decks = [], dek = [], props = [], obstacles = [];
  // ---- simpul: di persimpangan garis lajur dihapus; jembatan yang bersambung tetap tinggi ----
  const node = new Map(), high = new Map(), nk = (x, z) => Math.round(x) * 4194304 + Math.round(z);
  for (let i = 0; i < RK.k.length; i++) { const a = RK.o[i], b = RK.o[i + 1];
    if (RK.k[i] <= 6) for (let k = a; k < b; k += 2) { const key = nk(RK.c[k], RK.c[k + 1]), n = node.get(key) ?? node.set(key, []).get(key); n.push(i); if (k > a && k < b - 2) n.push(i); }
    if (RK.y[i]) for (const k of [a, b - 2]) { const key = nk(RK.c[k], RK.c[k + 1]); high.set(key, Math.max(high.get(key) ?? 0, 0) + 1); }
  }
  const junction = (i, key) => { const l = node.get(key); if (!l) return 0; let n = 0, w = 0; for (const j of l) if (RK.k[j] <= Math.min(5, RK.k[i] + 1)) { n++; if (j !== i) w = Math.max(w, RK.w[j]); } return n >= 3 ? w / 2 + 2.5 : 0; };
  const line = i => { const p = []; for (let k = RK.o[i]; k < RK.o[i + 1]; k += 2) p.push([wx(RK.c[k]), wz(RK.c[k + 1]), junction(i, nk(RK.c[k], RK.c[k + 1]))]); return p; };
  // titik tambahan tiap <=2 m: pita mengikuti kontur dan ikut melesak di parit/retakan
  const dense = (pts, step = 2) => { const out = []; let along = 0; for (let k = 0; k < pts.length - 1; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / step)); for (let s = 0; s < n; s++) out.push([ax + (bx - ax) * s / n, az + (bz - az) * s / n, along + l * s / n]); along += l; } out.push([pts.at(-1)[0], pts.at(-1)[1], along]);
    for (let k = 0; k < out.length; k++) { const p = out[Math.max(0, k - 1)], q = out[Math.min(out.length - 1, k + 1)], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; out[k].push(dx / l, dz / l); } return out; };

  const make = (kind, off, layang) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off * 4 });
    m.onBeforeCompile = sh => {
      groundShader(sh); Object.assign(sh.uniforms, tex, RUSAK);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRoad; attribute vec2 aLane; varying vec4 vRoad; varying vec2 vLane;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = aRoad; vLane = aLane;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vRoad; varying vec2 vLane; uniform sampler2D tAsphalt, tAsphaltN, tPaver, tPaverN, tPave, tConcrete, tAtlas; vec2 rN = vec2(0.); float rR = .9; ${RUSAK_GLSL} ${SCAR_GLSL}
float rh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float rn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + 1.), f.x), f.y); }
float stripe(float x, float w, float fw) { return clamp((w * .5 - abs(x)) / fw + .5, 0., 1.) * min(1., w / fw); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vGround.xz / ${K.toFixed(2)}; float along = vRoad.x, y = vRoad.y, hw = vRoad.z, mk = vRoad.w, fy = max(fwidth(y), 1e-3), fx = max(fwidth(along), 1e-3), near = 1. - smoothstep(.02, .3, fx * .5 + fy * .5);
      ${kind === 'trotoar' ? `
        near = 1. - smoothstep(.02, .3, fwidth(p.x) * .5 + fwidth(p.y) * .5); float big = rn(p * .3), kotor = rn(p * 1.7); vec3 t = texture2D(tPaver, p / 2.6).rgb, n = texture2D(tPaverN, p / 2.6).rgb; // y = jenis permukaan (trotoar.js)
        diffuseColor.rgb = mix(vec3(dot(t, vec3(.3, .55, .15))), t, .55) * 2.1 * (.75 + .5 * big); rN = (n.rg * 2. - 1.) * near; rR = .5 + .45 * n.b;
        if (y > 4.5) { // kanstin: ruas 60 cm dengan nat, cat hitam putih di jalan besar, kaki yang kotor kena air
          float s = fract(along / .6), nat = 1. - smoothstep(.0, .025 + fx, min(s, 1. - s)) * .6 - .4, cat = clamp((abs(fract(along / 1.2) - .5) - .25) * 1.2 / fx + .5, 0., 1.), aus = smoothstep(.3, .62, rn(vec2(along * 5., vLane.x * 3. + 7.)) * .6 + big * .5); vec3 b = texture2D(tConcrete, p * .5).rgb * 1.45;
          diffuseColor.rgb = mix(b, mix(vec3(.045), vec3(.6), cat), clamp(y - 5., 0., 1.) * mix(.55, .95, aus)) * mix(1., .55, nat * near) * mix(.5 + .3 * kotor, 1., smoothstep(0., .7, vLane.x)); rN = vec2(0.); rR = .85; }
        else if (y > 3.5) { vec2 u = abs(fract(p / .06) - .5); diffuseColor.rgb = vec3(.56, .4, .05) * (.65 + .5 * kotor) * mix(1., .72 + .4 * step(max(u.x, u.y), .3), near); rN = vec2(0.); rR = .7; }
        else if (y > 2.5) { diffuseColor.rgb = texture2D(tConcrete, p * .28).rgb * 1.3 * (.8 + .3 * kotor); rN = vec2(0.); }
        else if (y > .5) { vec2 f = fract(p * .5), g = fract(p * .152); vec3 a = textureGrad(tAtlas, vec2(f.x, f.y * .25), dFdx(p * .5) * vec2(1., .25), dFdy(p * .5) * vec2(1., .25)).rgb, c = textureGrad(tAtlas, vec2(g.x, (1. + g.y) * .25), dFdx(p * .152) * vec2(1., .25), dFdy(p * .152) * vec2(1., .25)).rgb; diffuseColor.rgb = mix(a, c, .45) * (.75 + .5 * big); rN = vec2(0.); rR = .95; } // median berumput
      ` : `
        float cls = vLane.y, lanes = abs(vLane.x), one = step(0., vLane.x), bus = step(7.5, cls), lane = (y + hw) / (2. * hw) * lanes, li = floor(lane + .5), lw = 2. * hw / lanes, d = (lane - li) * lw;
        vec3 t = texture2D(tAsphalt, p / 4.2).rgb, n = texture2D(tAsphaltN, p / 4.2).rgb; float big = rn(p * .11), mid = rn(p * .9), g = dot(t, vec3(.3, .55, .15));
        vec3 c = vec3(g) * mix(vec3(1.), vec3(1.06, 1., .93), big) * mix(.62, .85, smoothstep(4., 5., cls)) * (.75 + .5 * big) * (.86 + .28 * mid);
        float wheel = 1. - smoothstep(.1, .55, abs(abs(fract(lane) - .5) * lw - .8)); c *= 1. - .16 * wheel * step(cls, 4.5); // jejak roda
        float oil = 1. - smoothstep(.05, .5, abs(fract(lane) - .5) * lw); c *= 1. - .14 * oil * smoothstep(.3, .8, rn(vec2(along * .15, li)));
        vec2 pc = floor(vec2(along / 9., lane + hash1)); float patch_ = step(.93, rh(pc)) * step(.12, fract(along / 9.)) * step(fract(along / 9.), .78); c *= 1. - .3 * patch_ * near; // tambalan aspal
        float crack = smoothstep(.035, .0, abs(rn(p * .8) - rn(p * .8 + 7.3)) ) * smoothstep(.55, .8, big); c *= 1. - .5 * crack * near;
        if (cls > 6.5 && bus < .5) { vec3 q = texture2D(tPaver, p / 2.6).rgb; n = texture2D(tPaverN, p / 2.6).rgb; c = mix(vec3(dot(q, vec3(.3, .55, .15))), q, .55) * 2. * (.7 + .5 * big); } // jalan setapak: paving, bukan aspal
        if (bus > .5) c = vec3(dot(texture2D(tPave, p / 5.).rgb, vec3(.3, .55, .15))) * vec3(1.25, 1.2, 1.12) * (.8 + .4 * mid); // jalur Transjakarta: beton
        rN = (n.rg * 2. - 1.) * near * .9; rR = mix(.72, .95, n.b) - .12 * wheel; 
        float wear = .55 + .45 * smoothstep(.2, .55, rn(p * 2.3)), paintK = 0.; vec3 pc_ = vec3(.74, .74, .71);
        if (cls < 4.5 && lanes > 1.5) { float inner = step(.5, li) * step(li, lanes - .5), centre = (1. - one) * step(abs(li - lanes * .5), .1), dash = clamp((.1875 - abs(fract(along / 8.) - .5)) * 8. / fx + .5, 0., 1.); dash = mix(dash, .375, smoothstep(2., 8., fx));
          paintK = stripe(d, .13, fy) * inner * mix(dash, 1., centre * step(3.5, lanes)); if (centre > .5 && lanes > 3.5) paintK = max(stripe(d - .14, .12, fy), stripe(d + .14, .12, fy)); }
        if (cls < 3.5) paintK = max(paintK, stripe(hw - abs(y) - .35, .13, fy));
        if (bus > .5) { paintK = stripe(hw - abs(y) - .16, .3, fy) * step(.25, fract(along / 1.6)); pc_ = vec3(.72, .5, .05); }
        c = mix(c, pc_ * (.8 + .3 * mid), paintK * wear * mk); rR = mix(rR, .6, paintK * mk); diffuseColor.rgb = c;`}
      ${layang ? '' : `{ vec4 q = rusakAt(vGround.xz); float D = rusakD(q), panas; D = max(D, scarDepth(vGround.xz, panas)); // kawah: aspalnya hilang, tepinya patah menurut lempeng; sekitarnya retak
        if (q.g + D > .012) { float g = smoothstep(.02, .8, q.g); vec4 L = rsRetak(p, g); if (D > .03 + .4 * L.y * step(.35, q.g + D)) discard;
          diffuseColor.rgb *= (1. - .85 * L.x) * (1. - .45 * g * g) * mix(1., .78 + .4 * L.y, g); rN += L.zw * .55 * g * g; rR = mix(rR, .97, g); } }`} }`.replace('hash1', '.37'))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = rR;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(rN.x, 0., -rN.y, 0.)).xyz);');
    }; m.customProgramCacheKey = () => 'jalan-' + kind + !!layang; return m;
  };
  const MAT = { road: make('road', -3), trotoar: make('trotoar', 0), layang: make('road', -3, true) };
  const conc = struktur(concrete(tex.tConcrete)); struktur(MAT.layang);
  const buf = () => ({ P: [], N: [], R: [], L: [], I: [] });
  const ribbon = (b, d, off, hw, y, rw, mask, lane) => { const base = b.P.length / 3; d.forEach(([x, z, a, dx, dz], k) => { const h = y(x, z, a, k), m = mask ? mask[k] : 1; for (const s of [1, -1]) { b.P.push(x - dz * (off + hw * s), h, z + dx * (off + hw * s)); b.R.push(a / K, -hw * s / K, rw, m); b.L.push(lane[0], lane[2]?.[k] ?? lane[1]); } if (k) { const q = base + (k - 1) * 2; b.I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }); };
  const flush = (b, mat, list) => { if (!b.P.length) return null; const g = new THREE.BufferGeometry(), n = new Int8Array(b.P.length); for (let i = 1; i < n.length; i += 3) n[i] = 127; g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(b.R, 4)); g.setAttribute('aLane', new THREE.Float32BufferAttribute(b.L, 2)); g.setIndex(b.I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; list.push(m); return m; };

  // ---- profil ketinggian jalan layang: naik dari ujung yang menyentuh tanah, tetap tinggi di sambungan antarjembatan ----
  // jembatan pejalan kaki ditinggikan hanya kalau menyeberangi jalan besar (yang di atas kali tetap datar)
  const big = new Map(), bk = (x, z) => Math.floor(x / (20 * K)) * 65536 + Math.floor(z / (20 * K));
  for (let i = 0; i < RK.k.length; i++) if (RK.k[i] <= 4 || RK.k[i] === 8) for (const [x, z] of dense(line(i), 12 * K)) big.set(bk(x, z), 1);
  const crosses = i => dense(line(i), 8 * K).some(([x, z]) => big.has(bk(x, z)));
  const lift = (i, len) => { if (!RK.y[i] || (RK.k[i] === 7 && !crosses(i))) return null; const H = RK.k[i] === 7 ? 5.4 * K : DECK * Math.min(3, RK.y[i]) * K, a = RK.o[i], b = RK.o[i + 1] - 2, A = high.get(nk(RK.c[a], RK.c[a + 1])) > 1, B = high.get(nk(RK.c[b], RK.c[b + 1])) > 1; if (RK.k[i] !== 7 && len < 60 * K && !A && !B) return null; // jembatan kali yang pendek: datar
    const foot = RK.k[i] === 7, ramp = foot ? Math.min(len * .3, 14 * K) : Math.min(len * (A || B ? .9 : .45), 110 * K), s = t => t * t * (3 - 2 * t); return v => H * (A ? 1 : s(Math.min(1, v / ramp))) * (B ? 1 : s(Math.min(1, (len - v) / ramp))); };

  // titik garis tengah jalan di sekitar penyeberangan: garis zebra hanya dicat di aspal dan searah jalannya
  const dekatZ = new Map(), dz_ = (x, z) => Math.floor(x / 12) * 65536 + Math.floor(z / 12); for (let k = 0; k < data.xw.c.length; k += 2) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) dekatZ.set(dz_(wx(data.xw.c[k]) + a * 12, wz(data.xw.c[k + 1]) + b * 12), []);
  const aspal = (x, z) => { let D = 0, r = null; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of dekatZ.get(dz_(x + a * 12, z + b * 12)) ?? []) { const m = p[2] - .3 - Math.hypot(p[0] - x, p[1] - z); if (m > D) { D = m; r = p; } } return r; };
  const tiles = new Map(), lamps = new Map(), poles = new Map(), wires = new Map(), at = (m, key, v) => (m.get(key) ?? m.set(key, []).get(key)).push(v);
  for (let i = 0; i < RK.k.length; i++) at(tiles, tileOf(wx(RK.c[RK.o[i]]), wz(RK.c[RK.o[i] + 1])), i);
  const lampAt = new Set(), placeLamp = (key, x, z, dx, dz, dbl) => { const c = Math.round(x / (13 * K)) * 65536 + Math.round(z / (13 * K)); if (lampAt.has(c) || blocked(x, z)) return; lampAt.add(c); at(lamps, key, [x, z, Math.atan2(dx, dz), dbl]); obstacles.push([x, z, .18]); };
  for (const [key, list] of tiles) {
    const road = buf(), dk = buf(), side = { P: [], I: [] };
    for (const i of list) {
      const cls = RK.k[i], hw = Math.max(RK.w[i], 1.2) * K / 2, pts = line(i), d = dense(pts); if (d.length < 2) continue;
      const len = d.at(-1)[2], up = lift(i, len), y0 = .03 - Math.min(cls, 7) * .0023 + (cls === 8 ? .02 : 0), lanes = RK.ln[i] || (cls <= 4 ? Math.max(1, Math.round(RK.w[i] / 3.3)) : 1), lane = [RK.ow[i] ? lanes : -lanes, cls];
      const J = []; { let a = 0; pts.forEach((p, k) => { if (k) a += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]); if (p[2]) J.push([a, p[2] * K]); }); }
      if (cls === 5 || cls === 6) { const M = pts.map((p, k) => (node.get(nk(RK.c[RK.o[i] + k * 2], RK.c[RK.o[i] + k * 2 + 1])) ?? []).some(j => RK.k[j] <= 4)); if (M.some(Boolean)) { const S = []; let a = 0; pts.forEach((p, k) => { if (k) a += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]); if (M[k]) S.push(a); }); lane[2] = d.map(p => 4 + Math.min(cls - 4, Math.max(0, (Math.min(...S.map(s => Math.abs(p[2] - s))) - 9) / 9))); } } // aspal gang menyatu dengan jalan besar di mulut simpang
      const mask = d.map(p => { let m = 1; for (const [a, r] of J) m = Math.min(m, Math.max(0, Math.min(1, (Math.abs(p[2] - a) - r) / K + 1))); return m; });
      if (up) { // jalan layang dan JPO: pelat, balok tepi, pagar, dan tiang; lalu lintas dan pemain bisa melaju di atasnya
        const foot = cls === 7, h2 = foot ? Math.max(hw, 1.5 * K) : hw + .5 * K, y = (x, z, a) => ground(x, z) + up(a) + (up(a) > .3 ? 0 : y0); ribbon(dk, d, 0, h2, y, h2 / K, mask, foot ? [1, 6] : lane);
        for (let k = 0; k < d.length; k += 2) if (up(d[k][2]) > 1) dek.push([d[k][0], d[k][1], h2]); // pohon tidak boleh menembus geladak
        const th = foot ? .5 * K : 1.5 * K, rail = foot ? 1.2 * K : .9 * K; for (const s of [1, -1]) { const base = side.P.length / 3; d.forEach(([x, z, a, dx, dz], k) => { const h = y(x, z, a), g = ground(x, z), X = x - dz * h2 * s, Z = z + dx * h2 * s; side.P.push(X, h + rail * Math.min(1, up(a) / K), Z, X, Math.max(g - .15, h - th), Z); if (k) { const q = base + (k - 1) * 2; side.I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); }
        { const base = side.P.length / 3; d.forEach(([x, z, a, dx, dz], k) => { const h = Math.max(ground(x, z) - .15, y(x, z, a) - th); side.P.push(x - dz * h2, h, z + dx * h2, x + dz * h2, h, z - dx * h2); if (k) { const q = base + (k - 1) * 2; side.I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); }
        let next = 12 * K; for (const [x, z, a, dx, dz] of d) if (a > next && up(a) > 3.4 * K) { next = a + (foot ? 16 : 30) * K; decks.push([x, z, ground(x, z), up(a) - th, foot ? .35 * K : Math.min(1.5, hw / K * .28) * K, Math.atan2(dx, dz), foot ? 0 : h2]); obstacles.push([x, z, foot ? .4 : 1]); }
        continue;
      }
            ribbon(road, d, 0, hw, (x, z) => ground(x, z) + y0, hw / K, mask, lane); if (cls !== 7) for (const p of d) dekatZ.get(dz_(p[0], p[1]))?.push([p[0], p[1], hw, p[3], p[4]]);
      if (cls >= 1 && cls <= 4) { const S = (cls <= 3 ? 32 : 40) * K; for (let a = S * (.2 + .5 * hash(i)), n = 0; a < len; a += S, n++) { const p = d.reduce((m, q) => Math.abs(q[2] - a) < Math.abs(m[2] - a) ? q : m), s = RK.ow[i] ? -1 : n % 2 ? 1 : -1, o = hw + .7 * K; placeLamp(key, p[0] - p[4] * o * s, p[1] + p[3] * o * s, p[4] * s, -p[3] * s, cls <= 2 && RK.ow[i]); } }
      if (cls === 5 && len > 30 * K && hash(i * 3) < .75) { const S = 34 * K, s = hash(i) < .5 ? 1 : -1; let prev = null; for (let a = S * .3; a < len; a += S) { const p = d.reduce((m, q) => Math.abs(q[2] - a) < Math.abs(m[2] - a) ? q : m), o = hw + .5 * K, x = p[0] - p[4] * o * s, z = p[1] + p[3] * o * s; if (blocked(x, z)) { prev = null; continue; } const Y = ground(x, z), yaw = Math.atan2(p[3], p[4]); at(poles, key, [x, z, yaw]); obstacles.push([x, z, .18]);
        if (prev) for (const [h, lat] of [[8.6, -.7], [8.6, 0], [8.6, .7], [7.1, .1], [6.8, .1], [6.5, .1]]) { const n = 6, W = wires.get(key) ?? wires.set(key, []).get(key), pt = t => [prev[0] + (x - prev[0]) * t + p[4] * lat * K, prev[2] + (Y - prev[2]) * t + h * K - (1 + (h < 8 ? .8 : 0)) * K * .55 * 4 * t * (1 - t), prev[1] + (z - prev[1]) * t - p[3] * lat * K]; for (let q = 0; q < n; q++) W.push(...pt(q / n), ...pt((q + 1) / n)); }
        prev = [x, z, Y]; } }
    }
    flush(road, MAT.road, meshes); const geladak = flush(dk, MAT.layang, meshes); if (geladak) geladak.userData.padat = true; // bisa dinaiki (tabrak.js)
    if (side.P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(side.P, 3)); g.setIndex(side.I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, conc); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = bayangAmbruk; m.userData.padat = true; meshes.push(m); }
  }

  // ---- tiang (dipasang per petak, dibuang per petak) ----
  const q4 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = THREE.Object3D.DEFAULT_UP, cyl = (a, b, h, x = 0, y = 0, z = 0, n = 8) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y + h / 2, z), box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const arm = s => [paint(new THREE.CylinderGeometry(.05, .07, 2.7, 6).rotateX(s * 1.25).translate(0, 9.35, s * 1.25), [.62, .65, .68]), paint(box(.3, .1, .8, 0, 9.82, s * 2.75), [.5, .52, .55]), paint(box(.24, .03, .66, 0, 9.75, s * 2.75), [6, 5.2, 3.6])];
  const base = [paint(cyl(.07, .13, 9.2), [.62, .65, .68]), paint(cyl(.2, .24, .5), [.4, .42, .44])], lamp1 = mergeGeometries([...base, ...arm(1)]).scale(K, K, K), lamp2 = mergeGeometries([...base, ...arm(1), ...arm(-1)]).scale(K, K, K);
  const pole = mergeGeometries([paint(cyl(.11, .19, 9.2), [.42, .41, .39]), paint(box(1.9, .12, .12, 0, 8.55, 0), [.35, .34, .33]), ...[-.7, 0, .7].map(x => paint(cyl(.05, .07, .22, x, 8.6, 0), [.3, .16, .1])), paint(cyl(.28, .28, .8, .42, 6.9, 0, 10), [.45, .48, .5]), paint(box(.35, .5, .25, -.25, 4.6, 0), [.55, .55, .52])]).scale(K, K, K);
  const lampMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .5 }); lampMat.onBeforeCompile = sh => { sh.uniforms.uDay = uDay; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDay;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 led = max(vec3(0.), diffuseColor.rgb - 1.); diffuseColor.rgb = min(diffuseColor.rgb, vec3(.8));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += led * (1. - smoothstep(.15, .55, uDay));'); };
  robohkan(lampMat); const instance = (geo, mat, list, cast = true) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, z, yaw], n) => m.setMatrixAt(n, m4.compose(p3.set(x, ground(x, z), z), q4.setFromAxisAngle(UP, yaw), s3.setScalar(1)))); m.castShadow = cast; if (cast) m.customDepthMaterial = bayangRoboh; m.computeBoundingSphere(); props.push(m); };
  // genangan cahaya lampu jalan di aspal: bidang aditif, hilang di siang hari. shortcut: tidak menerangi mobil dan orang, pakai lampu sungguhan kalau GPU sudah longgar
  const pool = s => new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2).translate(0, .05, s * 3.2), pool1 = pool(1).scale(K, K, K), pool2 = mergeGeometries([pool(1), pool(-1)]).scale(K, K, K);
  const poolMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -40, uniforms: { uDay, ...RUSAK },
    vertexShader: RUSAK_GLSL + 'uniform float uDay; varying vec2 vUv; varying float vD; void main() { vUv = uv * 2. - 1.; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = uDay > .5 || rusakAt((modelMatrix * instanceMatrix[3]).xz).b > .3 ? vec4(2., 2., 2., 1.) : projectionMatrix * mv; }',
    fragmentShader: 'uniform float uDay; varying vec2 vUv; varying float vD; void main() { float r = length(vUv), k = max(0., 1. - r); gl_FragColor = vec4(vec3(1., .78, .46) * k * k * (.35 + .65 * k) * .34 * (1. - smoothstep(.15, .5, uDay)) * (1. - smoothstep(260., 490., vD)), 1.); }' });
  for (const l of lamps.values()) for (const [geo, light, two] of [[lamp1, pool1, false], [lamp2, pool2, true]]) { const part = l.filter(p => !!p[3] === two); instance(geo, lampMat, part); instance(light, poolMat, part, false); }
  const poleMat = robohkan(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })); for (const l of poles.values()) instance(pole, poleMat, l);
  const wireMat = amblaskan(new THREE.LineBasicMaterial({ color: 0x15171a }), 9); for (const w of wires.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); g.computeBoundingSphere(); props.push(new THREE.LineSegments(g, wireMat)); }
  if (decks.length) { const column = new THREE.CylinderGeometry(1, 1.08, 1, 12).translate(0, .5, 0), cap = new THREE.BoxGeometry(1, 1, 1), byT = new Map(); for (const p of decks) at(byT, tileOf(p[0], p[1]), p);
    for (const l of byT.values()) { const c = new THREE.InstancedMesh(column, conc, l.length), h = l.filter(p => p[6]), t = h.length && new THREE.InstancedMesh(cap, conc, h.length); l.forEach(([x, z, y, H, r], n) => c.setMatrixAt(n, m4.compose(p3.set(x, y - .3, z), q4.identity(), s3.set(r, H + .3, r)))); h.forEach(([x, z, y, H, r, yaw, w], n) => t.setMatrixAt(n, m4.compose(p3.set(x, y + H - .7 * K, z), q4.setFromAxisAngle(UP, yaw), s3.set(w * 1.8, 1.4 * K, r * 2)))); for (const m of [c, t]) if (m) { m.castShadow = m.receiveShadow = true; m.customDepthMaterial = bayangAmbruk; m.computeBoundingSphere(); props.push(m); } } }
  // titik di tepi jalan terdekat (kelas 1..5) dan arah menghadap ke jalannya: untuk halte
  const align = (x, z) => { let best = 60 * K, out = [x, z, 0]; for (const i of tiles.get(tileOf(x, z)) ?? []) { if (RK.k[i] < 1 || RK.k[i] > 5 || RK.y[i]) continue; const p = line(i); for (let k = 1; k < p.length; k++) { const [ax, az] = p[k - 1], ex = p[k][0] - ax, ez = p[k][1] - az, l = Math.hypot(ex, ez) || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l / l)), qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(x - qx, z - qz);
    if (d < best) { best = d; const s = (x - qx) * -ez + (z - qz) * ex < 0 ? -1 : 1, nx = -ez / l * s, nz = ex / l * s, o = Math.max(d, (RK.w[i] / 2 + 2) * K); out = [qx + nx * o, qz + nz * o, Math.atan2(-nx, -nz)]; } } } return out; };
  return { aspal, bahan: { trotoar: MAT.trotoar, jalan: MAT.road }, meshes, props, obstacles, align, lift, dek, stats: { lampu: lampAt.size, tiang: [...poles.values()].reduce((a, l) => a + l.length, 0), pilar: decks.length } };
}
