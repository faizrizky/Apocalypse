// Kumpulan bahan pindaian (Poly Haven dan ambientCG, scripts/foto-bahan.py) yang dipakai bersama semua benda kota: noda, karat, serat, dan relief asli di atas warna bendanya.
// Dua tekstur berlapis untuk seluruh kota, dua cuplikan per piksel, dan hanya di dekat kamera; benda jauh tidak membayar apa pun.
import * as THREE from 'three';
import { HP } from './kualitas.js';

export const LAPIS = { beton: 0, plester: 1, cat: 2, karat: 3, kayu: 4, kain: 5, tanah: 6, batu: 7, liat: 8, kali: 9, pelat: 10, teraso: 11, marmer: 12 };
// [ukuran satu lembar (m), kuat warna, kuat kasar, kuat relief]
const SIFAT = [[2, .9, .8, .9], [1.8, .8, .5, .9], [1.3, .8, .9, .7], [1.1, .6, .8, .6], [.9, 1, .7, .6], [.35, .7, .3, .8], [1.1, 1, .5, 1.2], [1.5, .75, .9, .7], [1.6, .8, .7, .9], [1.9, .8, .8, 1.1], [1.6, .6, .8, .7], [.8, .42, .5, .15], [1.7, .4, .5, .2]], JAUH = 90; // m
const N = Object.keys(LAPIS).length, satu = v => { const d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) d.set(v, i * 4); const t = new THREE.DataArrayTexture(d, 1, 1, N); t.needsUpdate = true; return t; };
const U = { tFotoW: { value: satu([180, 180, 180, 255]) }, tFotoN: { value: satu([128, 128, 128, 255]) } }; // netral sampai gambarnya selesai dimuat
let mulai = false;
export const muatFoto = () => { if (!mulai && !HP) { mulai = true; for (const [k, f] of [['tFotoW', 'foto_w'], ['tFotoN', 'foto_n']]) new THREE.ImageLoader().load(`./assets/city/tex/${f}.webp`, im => {
  const w = im.width, c = document.createElement('canvas'), d = new Uint8Array(w * w * 4 * N); c.width = w; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); d.set(g.getImageData(0, 0, w, w * N).data);
  const t = new THREE.DataArrayTexture(d, w, w, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; U[k].value = t; }); } return U; };

const f1 = v => v.toFixed(3);
// fotoAmbil(lapis, titik dalam meter, turunannya, jarak) mengisi fotoR = (arah x, y, kasar) dan mengembalikan pengali warna
export const FOTO_GLSL = HP ? 'vec3 fotoR = vec3(0.); vec4 fotoS = vec4(0.); vec3 fotoAmbil(int l, vec2 u, vec2 dx, vec2 dy, float d) { return vec3(1.); }' : `uniform highp sampler2DArray tFotoW, tFotoN; vec3 fotoR = vec3(0.); vec4 fotoS = vec4(0.);
  vec3 fotoAmbil(int l, vec2 u, vec2 dx, vec2 dy, float d) { if (l < 0 || d > ${f1(JAUH)}) return vec3(1.); ${SIFAT.map((s, i) => `${i ? 'else ' : ''}if (l == ${i}) fotoS = vec4(${s.map(f1).join(', ')});`).join(' ')}
    float k = 1. - smoothstep(${f1(JAUH * .5)}, ${f1(JAUH)}, d); u /= fotoS.x; dx /= fotoS.x; dy /= fotoS.x; vec3 w = textureGrad(tFotoW, vec3(u, float(l)), dx, dy).rgb, n = textureGrad(tFotoN, vec3(u, float(l)), dx, dy).rgb; fotoR = vec3((n.rg * 2. - 1.) * fotoS.w, (n.b - .5) * fotoS.z) * k; return mix(vec3(1.), 2. * w * w, fotoS.y * k); }`;
// relief untuk benda ber-uv: sumbu gambarnya dicari dari turunan layar
export const FOTO_RELIEF = `vec3 fotoRelief(vec3 n, vec3 p, vec2 u) { if (fotoR.x == 0. && fotoR.y == 0.) return n; vec3 a = dFdx(-p), b = dFdy(-p); vec2 c = dFdx(u), d = dFdy(u); float k = c.x * d.y - c.y * d.x; if (abs(k) < 1e-14) return n; vec3 T = normalize(a * d.y - b * c.y + 1e-12) * sign(k), B = normalize(b * c.x - a * d.x + 1e-12) * sign(k); return normalize(n + T * fotoR.x + B * fotoR.y); }`;

// beri bahan polos tekstur dari kumpulan itu, menurut letaknya di dunia (sisi yang paling menghadap): tidak perlu uv. kuat 0..1 untuk benda yang terawat
export function bertekstur(m, jenis, kuat = 1) {
  if (HP) return m; const l = LAPIS[jenis], dulu = m.onBeforeCompile, k0 = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : String(dulu);
  const tambah = (s, a, b) => { if (!s.includes(a)) { console.warn('bertekstur: potongan shader tidak ada', a, m.name); return s; } return s.replace(a, a + '\n' + b); };
  m.onBeforeCompile = (sh, r) => { dulu?.call(m, sh, r); Object.assign(sh.uniforms, muatFoto());
    sh.vertexShader = tambah(tambah(sh.vertexShader, '#include <common>', 'varying vec3 vFoto;'), '#include <begin_vertex>', `{ vec4 q = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      q = instanceMatrix * q;
      #endif
      vFoto = (modelMatrix * q).xyz; }`);
    let f = tambah(sh.fragmentShader, '#include <common>', `varying vec3 vFoto; vec3 fotoT = vec3(0.), fotoB = vec3(0.); ${FOTO_GLSL}`);
    if (!f.includes('#include <color_fragment>')) f = f.replace('#include <roughnessmap_fragment>', '#include <color_fragment>\n#include <roughnessmap_fragment>').replace('void main() {', '#undef USE_COLOR\n#undef USE_COLOR_ALPHA\nvoid main() {'); // bahan yang mengolah warna titiknya sendiri: jangan dikali dua kali
    f = tambah(f, '#include <color_fragment>', `{ vec3 fx = dFdx(vFoto), fy = dFdy(vFoto), g = abs(cross(fx, fy)); float d = length(vViewPosition); vec3 w;
      if (g.y > g.x && g.y > g.z) { w = fotoAmbil(${l}, vFoto.xz, fx.xz, fy.xz, d); fotoT = vec3(1., 0., 0.); fotoB = vec3(0., 0., 1.); }
      else if (g.x > g.z) { w = fotoAmbil(${l}, vFoto.zy, fx.zy, fy.zy, d); fotoT = vec3(0., 0., 1.); fotoB = vec3(0., 1., 0.); }
      else { w = fotoAmbil(${l}, vFoto.xy, fx.xy, fy.xy, d); fotoT = vec3(1., 0., 0.); fotoB = vec3(0., 1., 0.); }
      diffuseColor.rgb *= mix(vec3(1.), w, ${f1(kuat)}); }`);
    f = tambah(f, '#include <roughnessmap_fragment>', `roughnessFactor = clamp(roughnessFactor + fotoR.z * ${f1(kuat)}, .04, 1.);`);
    sh.fragmentShader = tambah(f, '#include <normal_fragment_maps>', `normal = normalize(normal + mat3(viewMatrix) * (fotoT * fotoR.x + fotoB * fotoR.y) * ${f1(kuat)});`); };
  m.customProgramCacheKey = () => `foto${l}|${kuat}|${k0}`; return m;
}
// nama bahan rakitan (BAHAN di kota/stasiun.js) -> lapisnya, -1 = tanpa tekstur (kaca, lampu, daun, barang baru yang mengilap)
const ATURAN = [[/^(kaca|lampu|layar|cermin|daun|bunga|rumput|plafon|hitam_kilap|baja_sikat|merah_plastik|emas|taktil|logam_bilah)/, -1], [/^ubin(_gelap|_tua)?$/, 11], [/^(ubin_putih|keramik)/, 12], [/^(tol_biru|kanopi|cat_(hijau|merah|besi)|biru_cat|tiang_cat|besi_hitam|baja_tua|kuning|hijau|merah|jingga|abu_tua|panel_abu|aksen|biru|kisi$|sisik|atap_putih|[cg]_[0-9a-f]{6})/, 2], [/^pelat/, 10], [/^(seng|cat_karat|baja)/, 3], [/^(kayu|dek_kayu|coklat|kisi_coklat)/, 4], [/^kain/, 5], [/^(tanah|kerikil)/, 6], [/^(genteng|bata)/, 8], [/^batu_kali/, 9], [/^(granit|travertin|batu)/, 7], [/^beton/, 0]];
export const lapisBahan = n => ATURAN.find(([r]) => r.test(n))?.[1] ?? 1;
