// Kerusakan kota: kawah, retakan aspal, jejak kaki raksasa, dan benda yang tumbang. Semua peristiwa digambar ke dua peta kerusakan
// (dekat 0,5 m per titik, jauh 8 m per titik) yang dibaca shader tanah, jalan, tiang, pohon, dan pagar, dan dibaca heightAt lewat depthAt.
// saluran: R = kedalaman (akar), G = retakan dan jelaga, B = kekuatan hempasan, A = arah tumbang
import * as THREE from 'three';

const MAKS = 36, TAU = Math.PI * 2, HP = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const peta = (n, sel) => { const a = new Uint8Array(n * n * 4), t = new THREE.DataTexture(a, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { n, sel, a, t, u: { value: new THREE.Vector4(0, 0, n * sel, 0) } }; };
const D = peta(HP ? 384 : 768, .5), J = peta(512, 8);
export const RUSAK = { tRusak: { value: D.t }, uRusak: D.u, tRusakJ: { value: J.t }, uRusakJ: J.u };
export const RUSAK_GLSL = `
uniform sampler2D tRusak, tRusakJ; uniform vec4 uRusak, uRusakJ;
vec4 rusakAt(vec2 p) { if (uRusak.w < .5) return vec4(0.); vec2 a = (p - uRusak.xy) / uRusak.z, e = min(a, 1. - a); if (min(e.x, e.y) > .004) return texture2D(tRusak, a);
  a = (p - uRusakJ.xy) / uRusakJ.z; e = min(a, 1. - a); return min(e.x, e.y) > .004 ? texture2D(tRusakJ, a) : vec4(0.); }
float rusakD(vec4 q) { return q.r * q.r * ${MAKS.toFixed(1)}; }
vec2 rsH(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
vec3 rsLempeng(vec2 p) { vec2 n = floor(p), f = fract(p), mg = vec2(0.), mr = vec2(0.); float md = 8.; // lempeng pecah: jarak ke tepi sel dan nomor selnya
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + rsH(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  md = 8.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + rsH(n + g) - f; if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(.5 * (mr + r), normalize(r - mr))); }
  return vec3(md, rsH(n + mg)); }
float rsB(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rsH(i).x, rsH(i + vec2(1., 0.)).x, f.x), mix(rsH(i + vec2(0., 1.)).x, rsH(i + 1.).x, f.x), f.y); }
vec4 rsRetak(vec2 p, float g) { // celah (x), nada (y), dan kemiringan (zw) lempeng: retakan besar berkelok, pecahan halus hanya di dekat pusat
  vec2 k = vec2(rsB(p * 1.1), rsB(p * 1.1 + 17.)) + .4 * vec2(rsB(p * 3.7), rsB(p * 3.7 + 5.)); vec3 A = rsLempeng(p * .42 + k * .36), B = rsLempeng(p * 1.35 + k * .5 + 3.); float t = .25 + 1.1 * rsB(p * .8 + 40.);
  float a = 1. - smoothstep(.0, .012 + .045 * g * t, A.x), b = (1. - smoothstep(.0, .02 + .05 * g * t, B.x)) * smoothstep(.45, .8, g + .25 * B.z - .1); a *= smoothstep(.0, .3, g * 1.7 - .55 * A.z); return vec4(max(a, b * .85), mix(A.y, B.y, .5), mix(A.yz, B.yz, smoothstep(.45, .8, g)) - .5); }`;
const TUMBANG = `
vec3 tumbang(vec3 w, vec3 o) { // w = titik benda di dunia, o = kakinya: rebah searah hempasan, ikut turun ke dalam kawah
  vec4 q = rusakAt(o.xz); float d = rusakD(q), h = rsH(floor(o.xz * 3.)).x, a = smoothstep(.2 + .25 * h, .55 + .3 * h, q.b) * (1.42 + .12 * h); if (a + d < .001) return w;
  float th = q.a * 6.2831853 + (h - .5) * .7, c = cos(a), s = sin(a); vec2 u = vec2(sin(th), cos(th)); vec3 r = w - o; float y = r.y, m = dot(r.xz, u); r.xz += u * (y * s + m * c - m); r.y = y * c - m * s + .12 * s; return o + r - vec3(0., d, 0.); }`;
const WT = turun => `vec4 wT = vec4(transformed, 1.); vec3 oT = modelMatrix[3].xyz;
#ifdef USE_INSTANCING
 wT = instanceMatrix * wT; oT = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz;
#endif
 wT = modelMatrix * wT; oT.y -= ${turun.toFixed(2)}; `;
const LANJUT = ' vec4 mvPosition = viewMatrix * wT; gl_Position = projectionMatrix * mvPosition;', BAYANG = `#if defined(USE_ENVMAP) || defined(DISTANCE) || defined(USE_SHADOWMAP) || defined(USE_TRANSMISSION) || NUM_SPOT_LIGHT_COORDS > 0
 vec4 worldPosition = wT;
#endif`;
const sambung = (m, nama, ubah) => { const dulu = m.onBeforeCompile, k0 = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : String(dulu); m.onBeforeCompile = (sh, r) => { dulu?.call(m, sh, r); Object.assign(sh.uniforms, RUSAK); ubah(sh); }; m.customProgramCacheKey = () => nama + k0; return m; };
// benda berdiri (InstancedMesh, kaki di titik asalnya): rebah kalau terhempas. turun = tinggi titik asal di atas tanah
export const robohkan = (m, turun = 0) => sambung(m, 'roboh' + turun, sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RUSAK_GLSL + TUMBANG).replace('#include <project_vertex>', WT(turun) + 'wT.xyz = tumbang(wT.xyz, oT);' + LANJUT).replace('#include <worldpos_vertex>', BAYANG); });
// jala gabungan (pagar, kabel): bagian yang terhempas amblas sedalam `jatuh` meter
// kawat: garis selalu setebal satu piksel, jadi makin jauh makin tembus pandang sesuai tebal aslinya (dari udara tidak menjadi pita hitam)
export const kawat = m => { m.transparent = true; m.depthWrite = false; return sambung(m, 'kawat', sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= min(1., 22. * gl_FragCoord.w);'); }); };
export const amblaskan = (m, jatuh, ambang = .22) => sambung(m, 'amblas' + jatuh + ambang, sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RUSAK_GLSL).replace('#include <project_vertex>', WT(0) + `wT.y -= smoothstep(${ambang.toFixed(2)}, ${(ambang + .28).toFixed(2)}, rusakAt(wT.xz).b) * ${jatuh.toFixed(1)};` + LANJUT).replace('#include <worldpos_vertex>', BAYANG); });
// cat dan stiker di tanah: berlubang di atas kawah
export const lubangi = m => sambung(m, 'lubang', sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRs;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vRs = (modelMatrix * instanceMatrix * vec4(position, 1.)).xz;
#else
vRs = (modelMatrix * vec4(position, 1.)).xz;
#endif`); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRs;' + RUSAK_GLSL).replace('#include <color_fragment>', '#include <color_fragment>\nif (rusakD(rusakAt(vRs)) > .04) discard;'); });
export const bayangRoboh = robohkan(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
export const PUTUS = .62, struktur = m => sambung(m, 'ambruk', sh => { // patah per blok 7 m: tiap blok jatuh dan miring sendiri, segitiga yang melar di antara blok dibuang
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vPatah;' + RUSAK_GLSL).replace('#include <project_vertex>', WT(0) + `{ vec2 B = (floor(wT.xz / 7.) + .5) * 7., h = rsH(B); float b = rusakAt(B).b, a = smoothstep(.52, 1., b); vPatah = step(.52, b); wT.y -= a * a * 14.5 + a * dot(wT.xz - B, h - .5) * .9; wT.xz += a * (h - .5) * 2.4; }` + LANJUT).replace('#include <worldpos_vertex>', BAYANG);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPatah;').replace('void main() {', 'void main() {\nif (vPatah > .02 && vPatah < .98) discard;'); }), bayangAmbruk = struktur(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); // beton layang, rel, dan stasiun: hanya ambruk oleh hempasan kuat
export { TUMBANG };

const rh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, riak = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (rh(i, j) * (1 - u) + rh(i + 1, j) * u) * (1 - v) + (rh(i, j + 1) * (1 - u) + rh(i + 1, j + 1) * u) * v; };
const list = [], aktif = new Set(), antre = []; let ada = false, versi = 0, waktu = 0;
const cetak = (P, e, kotak, mulai = 0, batas = Infinity) => { // satu peristiwa ke satu peta (kotak = bagian peta yang digambar); nilai terbesar yang menang. Waktu habis: mengembalikan baris berikutnya
  const { n, sel, a } = P, ox = P.u.value.x, oz = P.u.value.y, R = Math.max(e.r * 1.25, e.retak, e.tumbang); if (P === J && R < sel) return -1;
  const x0 = Math.min(e.x, e.x2) - R, x1 = Math.max(e.x, e.x2) + R, z0 = Math.min(e.z, e.z2) - R, z1 = Math.max(e.z, e.z2) + R, [k0, l0, k1, l1] = kotak ?? [0, 0, n - 1, n - 1], i0 = Math.max(k0, Math.floor((x0 - ox) / sel)), i1 = Math.min(k1, Math.floor((x1 - ox) / sel)), j0 = Math.max(l0, mulai, Math.floor((z0 - oz) / sel)), j1 = Math.min(l1, Math.floor((z1 - oz) / sel)); if (i1 < i0 || j1 < j0) return -1;
  P.kotor = true;
  const ex = e.x2 - e.x, ez = e.z2 - e.z, l2 = ex * ex + ez * ez;
  for (let j = j0; j <= j1; j++) { if ((j & 7) === 7 && performance.now() > batas) return j; for (let i = i0; i <= i1; i++) {
    const wx = ox + (i + .5) * sel, wz = oz + (j + .5) * sel, t = l2 ? Math.max(0, Math.min(1, ((wx - e.x) * ex + (wz - e.z) * ez) / l2)) : 0, dx = wx - e.x - ex * t, dz = wz - e.z - ez * t, d = Math.sqrt(dx * dx + dz * dz); if (d > R) continue;
    const f = Math.min(1, (e.umur - d / e.laju) / .6); if (f <= 0) continue; const o = (j * n + i) * 4;
    if (e.d && d < e.r * 1.25) { const q = d / (e.r * (.8 + .42 * riak(wx * 2.2 / e.r + e.x, wz * 2.2 / e.r))); if (q < 1) { const v = Math.sqrt(Math.min(1, e.d * Math.pow(1 - q * q, .7) * (.82 + .36 * riak(wx * 1.3, wz * 1.3)) * f / MAKS)) * 255; if (v > a[o]) a[o] = v; } }
    if (d < e.retak) { const v = (1 - (d / e.retak) ** 2) * (.7 + .5 * riak(wx * .35, wz * .35)) * e.gelap * f * 255; if (v > a[o + 1]) a[o + 1] = Math.min(255, v); }
    if (d < e.tumbang) { const v0 = Math.min(1, 1.25 * (1 - d / e.tumbang)), g = e.umur - d / e.laju, v = (v0 > .5 ? g < .15 ? g / .3 : Math.min(1, .5 + (g - .15) * .5) : v0 * f) * 255; /* di atas .5 selalu penuh: batas ambruk tegas */ if (v > a[o + 2]) { a[o + 2] = v; const th = Math.atan2(dx, dz) / TAU + e.putar; a[o + 3] = (th - Math.floor(th)) * 255; } }
  } }
  return -1;
};
const pusat = (P, x, z) => { P.u.value.x = Math.round(x / P.sel) * P.sel - P.n * P.sel / 2; P.u.value.y = Math.round(z / P.sel) * P.sel - P.n * P.sel / 2; P.cx = x; P.cz = z; };
// peta ikut pemain: isi lama digeser, hanya tepi yang baru terbuka yang digambar ulang (bertahap)
const geser = (P, x, z) => { const { n, sel, a, u } = P, lx = u.value.x, lz = u.value.y; pusat(P, x, z); const di = Math.round((u.value.x - lx) / sel), dj = Math.round((u.value.y - lz) / sel), w = n * 4; P.kotor = true;
  for (let i = antre.length - 1; i >= 0; i--) if (antre[i].P === P) { const q = antre[i]; if (q.hidup) { q.e.menunggu--; q.e.usai = false; q.j = 0; } else P.setengah = true; antre.splice(i, 1); } // antrean tepi yang belum selesai: gambar ulang semuanya
  if (P.cx0 === undefined || Math.abs(di) >= n || Math.abs(dj) >= n || P.setengah) { P.cx0 = 1; a.fill(0); for (const e of list) antre.push({ P, e, j: 0 }); P.setengah = false; return; }
  for (let k = 0; k < n; k++) { const j = dj >= 0 ? k : n - 1 - k, s = j + dj; if (s < 0 || s >= n) { a.fill(0, j * w, j * w + w); continue; } const i0 = Math.max(0, -di), i1 = Math.min(n, n - di); a.copyWithin((j * n + i0) * 4, (s * n + i0 + di) * 4, (s * n + i1 + di) * 4); if (i0) a.fill(0, j * w, (j * n + i0) * 4); if (i1 < n) a.fill(0, (j * n + i1) * 4, j * w + w); }
  const K = []; if (di) K.push(di > 0 ? [n - di, 0, n - 1, n - 1] : [0, 0, -di - 1, n - 1]); if (dj) K.push(dj > 0 ? [0, n - dj, n - 1, n - 1] : [0, 0, n - 1, -dj - 1]); for (const e of list) for (const kotak of K) antre.push({ P, e, kotak, j: 0 }); };
export const rusak = {
  list, get versi() { return versi; },
  // r, d = jari-jari dan dalam kawah · retak = jari-jari aspal pecah · tumbang = jari-jari tiang dan pohon rebah · laju = kecepatan rambat (m/s)
  tambah: (x, z, { r = 0, d = 0, retak = r * 2.2, tumbang = 0, gelap = 1, laju = 500, putar = 0, x2 = x, z2 = z } = {}) => {
    const e = { x, z, x2, z2, r, d: Math.min(d, MAKS), retak, tumbang, gelap, laju, putar, umur: .05 }; list.push(e); aktif.add(e); versi++;
    if (list.length > 700) { const i = list.findIndex(q => q.r < 8 && q.tumbang < 20 && !aktif.has(q)); list.splice(Math.max(0, i), 1); } return e; },
  hempasAt: (x, z) => { if (!ada) return 0; for (const { n, sel, a, u } of [D, J]) { const i = Math.floor((x - u.value.x) / sel), j = Math.floor((z - u.value.y) / sel); if (i >= 0 && j >= 0 && i < n && j < n) return a[(j * n + i) * 4 + 2] / 255; } return 0; },
  depthAt: (x, z) => { if (!ada) return 0; const { n, sel, a, u } = D, p = (x - u.value.x) / sel - .5, q = (z - u.value.y) / sel - .5, i = Math.floor(p), j = Math.floor(q); if (i < 1 || j < 1 || i > n - 3 || j > n - 3) return 0; const f = p - i, g = q - j, o = (j * n + i) * 4, w = n * 4, v = ((a[o] * (1 - f) + a[o + 4] * f) * (1 - g) + (a[o + w] * (1 - f) + a[o + w + 4] * f) * g) / 255; return v * v * MAKS; },
  hempas: (x, z) => { if (!ada) return 0; for (const { n, sel, a, u } of [D, J]) { const i = Math.floor((x - u.value.x) / sel), j = Math.floor((z - u.value.y) / sel); if (i > 0 && j > 0 && i < n - 1 && j < n - 1) return a[(j * n + i) * 4 + 2] / 255; } return 0; },
  putus: (x, z) => ada && rusak.hempas((Math.floor(x / 7) + .5) * 7, (Math.floor(z / 7) + .5) * 7) > PUTUS, // blok beton di titik ini sudah jatuh
  update: (dt, x, z) => { const nyala = list.length > 0; if (nyala !== ada || (nyala && D.cx === undefined)) { ada = nyala; D.u.value.w = J.u.value.w = nyala ? 1 : 0; if (nyala) for (const P of [D, J]) { P.cx0 = undefined; geser(P, x, z); } } if (!nyala) return; waktu += dt;
    if (Math.hypot(x - D.cx, z - D.cz) > D.n * D.sel * .12) geser(D, x, z); if (Math.hypot(x - J.cx, z - J.cz) > 900) geser(J, x, z);
    for (const e of aktif) { e.umur += dt; if (e.menunggu > 0 || waktu - (e.kapan ?? -1) < .06) continue; if (e.usai) { aktif.delete(e); continue; } e.usai = e.umur > Math.max(e.r * 1.25, e.retak, e.tumbang) / e.laju + 1.25; e.kapan = waktu; e.menunggu = 2; antre.push({ P: D, e, j: 0, hidup: true }, { P: J, e, j: 0, hidup: true }); }
    const batas = performance.now() + (HP ? 2 : 3); while (antre.length) { const q = antre[0], j = cetak(q.P, q.e, q.kotak, q.j, batas); if (j >= 0) { q.j = j; break; } antre.shift(); if (q.hidup) q.e.menunggu--; if (performance.now() > batas) break; } // paling lama 3 ms per frame
    for (const P of [D, J]) if (P.kotor) { P.t.needsUpdate = true; P.kotor = false; } },
  bersih: () => { list.length = 0; aktif.clear(); antre.length = 0; D.cx = undefined; D.a.fill(0); J.a.fill(0); D.u.value.w = J.u.value.w = 0; ada = false; versi++; },
};
