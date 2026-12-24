// Fasad gedung kota: satu shader untuk semua jenis (rumah, ruko, menara kaca, gedung berpita jendela, apartemen, kantor batu, sipil, gudang).
// Ukuran lantai, jendela, dan panel memakai meter nyata. Dari jauh semuanya menyatu ke rata-rata supaya tidak berkedip (bldBoxPulse, lihat CREDITS.md).
import { QUAKE, SKY } from '../inti/atmosphere.js';
import { QUAKE_GLSL } from '../inti/world.js';

export const ST = { house: 0, shop: 1, glass: 2, civic: 3, shed: 4, band: 5, flat: 6, stone: 7 }, IDK = 262144; // aId = jenis x IDK + nomor gedung
// warna dinding (linear) per jenis; untuk menara kaca = warna pantulan kacanya
export const PAL = [
  [[0.62, 0.56, 0.45], [0.7, 0.68, 0.62], [0.45, 0.52, 0.46], [0.66, 0.5, 0.36], [0.72, 0.72, 0.7], [0.5, 0.56, 0.62]],
  [[0.62, 0.6, 0.55], [0.66, 0.55, 0.4], [0.5, 0.52, 0.55], [0.72, 0.7, 0.66], [0.42, 0.3, 0.24], [0.4, 0.46, 0.5]],
  [[0.34, 0.47, 0.58], [0.42, 0.54, 0.6], [0.24, 0.35, 0.47], [0.5, 0.58, 0.62], [0.3, 0.44, 0.46], [0.2, 0.26, 0.33]],
  [[0.72, 0.7, 0.64], [0.66, 0.62, 0.52], [0.6, 0.62, 0.62], [0.7, 0.64, 0.5], [0.74, 0.74, 0.72], [0.56, 0.5, 0.42]],
  [[0.5, 0.5, 0.48], [0.4, 0.45, 0.5], [0.55, 0.5, 0.42], [0.42, 0.44, 0.42], [0.6, 0.6, 0.58], [0.3, 0.38, 0.46]],
  [[0.78, 0.78, 0.76], [0.72, 0.7, 0.65], [0.6, 0.6, 0.6], [0.76, 0.74, 0.7], [0.5, 0.42, 0.34], [0.8, 0.8, 0.8]],
  [[0.74, 0.72, 0.67], [0.66, 0.58, 0.46], [0.7, 0.7, 0.7], [0.6, 0.46, 0.36], [0.76, 0.74, 0.7], [0.55, 0.55, 0.54]],
  [[0.6, 0.5, 0.38], [0.5, 0.46, 0.4], [0.44, 0.3, 0.24], [0.64, 0.6, 0.52], [0.4, 0.4, 0.4], [0.56, 0.44, 0.34]]
];
// rupa menara yang dikenal: [jenis, warna] perkiraan dari pengetahuan umum; yang tidak terdaftar memakai jenis dari data OSM
const G = 'glass', L = 'band', F = 'flat', S = 'stone';
export const KNOWN = [
  [/^Autograph Tower|^Luminary Tower|Thamrin Nine/, G, 0xaebfc9], [/^Menara BCA/, G, 0x8fa9b8], [/^Wisma 46/, L, 0xe6e8ea], [/^Menara Astra/, G, 0x7fa0b6], [/^Treasury Tower/, G, 0x9db4c2], [/^Jakarta Mori/, G, 0xa9bcc6],
  [/^Indonesia-1/, G, 0x9fb6c4], [/^Sinarmas MSIG/, G, 0x6d93b0], [/^Menara SMBC|^Menara BTPN/, G, 0x88a5b5], [/^Equity Tower/, G, 0x5d87a8], [/^The Energy/, G, 0x5b7487], [/^Pacific Century/, G, 0x9bb3bd], [/^World Trade Cent/, G, 0x7ea3ba],
  [/^UOB Plaza/, G, 0xa3b7c2], [/^DBS Bank|^Raffles Hotel/, G, 0x93aab6], [/^AXA Tower|^Trinity Tower|^World Capital/, G, 0x86a2b2], [/^Allianz/, L, 0xf0f0ee], [/Intiland/, L, 0xf2f2ee, [4.6, 2.2, .16]], [/^Wisma Nusantara/, L, 0xd9d5cc], [/^Hotel Indonesia Kempinski/, L, 0xf1efe8],
  [/^Sampoerna Strategic/, S, 0xcdb894], [/^Menara Kadin/, S, 0xc4a48e], [/^Plaza Indonesia|^The Plaza|^Keraton/, S, 0xb9aa94], [/^Grand Hyatt/, S, 0xcfc0a8], [/^Sarinah/, L, 0xd8d6d0], [/^Menara Mandiri|^Plaza Mandiri/, G, 0x5f86a5], [/^Bank Indonesia|^Menara (Radius|Sjafruddin)/, L, 0xe4e0d6],
  [/^The City Tower/, G, 0x5a7f9b], [/^Graha Mandiri/, S, 0xa9968a], [/^Menara (Thamrin|Cakrawala|Topas)/, L, 0xc9c6bf], [/^Ratu Plaza/, S, 0x8a7058], [/^Menara Standard Chartered|^Sentral Senayan/, G, 0x7f9cad], [/^BNI|^Menara BNI/, L, 0xdcdcd8], [/^Telkom|^Menara Telkom|^The Telkom/, G, 0x9aa9b2], [/^Sequis/, G, 0x9fb0b4]
];

// petak jendela per jenis (lebar, tinggi lantai) dalam meter dan bagian kacanya; dipakai shader, pembuat dinding (city.js), dan hias.js
export const SEL = [[3.4, 3.2], [2.6, 3.5], [1.5, 4], [3.4, 4], [6, 5], [1.6, 3.8], [3.6, 3.2], [2.4, 3.8]], BAGIAN = [[.4, .42], [.66, .46], [.95, .975], [.4, .5], [.4, .16], [.94, .46], [.58, .56], [.6, .6]];
export const lantai = (S, h) => S === ST.glass || S === ST.band ? SEL[S][1] : h / Math.max(1, Math.floor(h / SEL[S][1] + .5)); // tinggi satu lantai; sama dengan cell.y di shader
export const lobi = (S, h) => (S === ST.shop || h > 18) && S !== ST.shed && S !== ST.civic ? h > 60 ? 7 : h > 18 ? 5 : 3.8 : 0; // tinggi lantai dasar yang berupa toko atau lobi; 0 = tidak ada
// tiap sisi denah dibagi rata menjadi petak utuh supaya jendela tidak pernah terpotong di sudut; sisi yang terlalu pendek (n = 0) polos
export const petakDinding = (r, S) => { const out = [], N = r.length / 2; let k0 = 0; for (let k = 0; k < N; k++) { const m = (k + 1) % N, ax = r[k * 2], az = r[k * 2 + 1], bx = r[m * 2], bz = r[m * 2 + 1], len = Math.hypot(bx - ax, bz - az); if (len < .05) continue; let n = len < SEL[S][0] * .62 ? 0 : Math.max(1, Math.round(len / SEL[S][0])); if (S === ST.shop && n > 1) n = 2 * Math.round(n / 2 + .01); /* satu toko = dua petak */ out.push({ ax, az, bx, bz, len, n, k0: n === 1 ? k0 + 600 : k0, no: k }); k0 += Math.max(1, n); if (S === ST.shop) k0 += k0 % 2; } return out; }; // k0 >= 600: sisi sempit, tanpa papan nama

// papan nama toko umum (bukan merek): 2 x 20 petak di satu tekstur
const TOKO = 'WARUNG MAKAN PADANG|Masakan Minang;NASI GORENG|Buka Malam;AYAM GEPREK|Pedas Sesuai Selera;BAKSO & MIE AYAM|Halal;SOTO BETAWI|Kuah Santan;SATE MADURA|Ayam & Kambing;MARTABAK MANIS|Telur & Terang Bulan;KEDAI KOPI|Kopi Susu Gula Aren;ES TEH JUMBO|Segar;ROTI BAKAR|Aneka Rasa;WARKOP|Buka 24 Jam;LAUNDRY KILOAN|Cuci Setrika;FOTOCOPY & PRINT|Jilid, Laminating;CETAK FOTO|Pas Foto Kilat;APOTEK|Obat & Alat Kesehatan;KLINIK GIGI|Terima Pasien Umum;OPTIK|Periksa Mata;SALON|Potong, Creambath;PANGKAS RAMBUT|Pria & Anak;BENGKEL MOTOR|Servis, Ganti Oli;TAMBAL BAN|Tubeless, Nitrogen;TOKO BANGUNAN|Cat, Semen, Pipa;TOKO LISTRIK|Lampu & Kabel;TOKO KELONTONG|Sembako;SERVIS HP|Ganti LCD, Baterai;PULSA & KUOTA|Token Listrik;TOKO EMAS|Jual Beli;PENJAHIT|Permak Jeans;BUSANA MUSLIM|Grosir & Eceran;TOKO SEPATU|Pria & Wanita;TOKO BUKU|Baru & Bekas;ALAT TULIS|Kantor & Sekolah;PET SHOP|Grooming;TOKO KUE|Terima Pesanan;GROSIR SEMBAKO|Beras, Minyak, Gula;TIKET TRAVEL|Bus, Kereta, Pesawat;NOTARIS|PPAT;KURSUS BAHASA|Inggris, Mandarin;RUMAH KOST|Putra & Putri;AIR ISI ULANG|Galon'.split(';').map(t => t.split('|'));
export const papanToko = THREE => { const W = 1024, H = 2048, h = H / 20, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), CAT = [['#b3201b', '#fff', '#ffd84a'], ['#0e4d92', '#fff', '#ffe27a'], ['#f0c419', '#1b1b1b', '#a3130f'], ['#f4f1ea', '#a3130f', '#333'], ['#14663a', '#fff', '#f6e27a'], ['#222427', '#f2c14e', '#ddd'], ['#e8630a', '#fff', '#2b1400'], ['#f4f1ea', '#0e4d92', '#c22']], fit = (t, w, s) => { do g.font = `800 ${s}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; while (g.measureText(t).width > w && --s > 12); };
  TOKO.forEach(([a, b], i) => { const x = (i % 2) * W / 2, y = Math.floor(i / 2) * h, [bg, fg, ak] = CAT[(i * 5 + (i >> 3)) % 8]; g.fillStyle = bg; g.fillRect(x, y, W / 2, h); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = gr; g.fillRect(x, y, W / 2, h); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, W / 2 - 4, h - 4); if (i % 3 === 1) { g.fillStyle = ak; g.fillRect(x + 4, y + h - 34, W / 2 - 8, 30); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; fit(a, W / 2 - 40, 58); g.fillText(a, x + W / 4, y + h * .39); g.fillStyle = i % 3 === 1 ? bg : ak; fit(b, W / 2 - 60, 26); g.fillText(b, x + W / 4, y + h - 19); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export const facadeShader = (sh, u, DW, K) => {
  Object.assign(sh.uniforms, QUAKE, { uDay: SKY.day }, u);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>
      attribute float aId, aU; uniform sampler2D tBld, tDmg; uniform float uTime; varying vec4 vB, vD; varying float vHt; varying vec3 vWp, vWn; ${QUAKE_GLSL}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      float sty = floor(aId / ${IDK}.); int bid = int(aId - sty * ${IDK}. + .5); ivec2 tc = ivec2(bid & ${DW - 1}, bid >> 8);
      vec4 bi = texelFetch(tBld, tc, 0), dm = texelFetch(tDmg, tc, 0);
      float rel = transformed.y - bi.z, rnd = fract(sin(float(bid) * 12.9898) * 43758.5453);
      vB = vec4(rel, aU, sty, rnd); vD = dm; vHt = bi.w / ${K.toFixed(2)}; vWn = normal;
      float c = dm.r, k = c * c * (3. - 2. * c);
      vec2 qk = quake(bi.xy);
      // runtuh bersusun: garis patahan turun dari atap makin cepat (c^1,7); lantai di atasnya sudah menjadi puing (partikel dan serpihan di luar shader)
      float Hh = bi.w, Rb = Hh * (.04 + .05 * rnd), Fr = Rb + (Hh - Rb) * (1. - pow(c, 1.7)), relC = c > 0. ? min(rel, Fr) : rel;
      float ang = dm.g * 6.2831853, tilt = k * (1. - k) * (.4 + rnd) * smoothstep(0., Fr + 1., relC);
      transformed.y = bi.z + relC + qk.x;
      transformed.xz += vec2(cos(ang), sin(ang)) * relC * tilt * .55 + vec2(sin(uTime * 41. + aId), cos(uTime * 37. + aId * 1.3)) * dm.a * .7 * min(relC, 3.5) / 12.;
      transformed.xz = bi.xy + (transformed.xz - bi.xy) * (1. + .12 * k * smoothstep(0., Fr + 1., relC));
      vWp = transformed;`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
varying vec4 vB, vD; varying float vHt; varying vec3 vWp, vWn; uniform float uTime, uDay; uniform sampler2D tPaint, tConcrete, tRoof, tRoofN, tZinc, tPave, tF6, tF18, tPapan;
const vec2 SEL_[8] = vec2[8](${SEL.map(v => `vec2(${v.map(x => x.toFixed(3))})`)}), BAGIAN_[8] = vec2[8](${BAGIAN.map(v => `vec2(${v.map(x => x.toFixed(3))})`)});
float bldHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float bldNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bldHash(i), bldHash(i + vec2(1, 0)), f.x), mix(bldHash(i + vec2(0, 1)), bldHash(i + 1.), f.x), f.y); }
/* penyaringan kotak analitik atas jejak piksel, dari JakSim (MIT, (c) 2026 0xNihilist): jendela tidak pernah moire */
float bldBoxPulse(float x, float w, float fw) {
  float f = max(fw, 1e-4), h = .5 * clamp(w, 0., 1.), x0 = x - .5 * f, x1 = x + .5 * f;
  float i0 = floor(x0) * w + clamp(fract(x0) - (.5 - h), 0., w), i1 = floor(x1) * w + clamp(fract(x1) - (.5 - h), 0., w);
  return clamp((i1 - i0) / f, 0., 1.);
}
// puing: bongkahan beton tak beraturan; xy = kemiringan, z = nada, w = jarak ke celah
vec4 puing(vec2 p) { vec2 n = floor(p), f = p - n; float a = 9., b = 9.; vec2 m = n; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = vec2(bldHash(n + g), bldHash(n + g + 41.)); vec2 r = g + o - f; float d = max(abs(r.x + r.y * (o.x - .5)), abs(r.y - r.x * (o.y - .5))); if (d < a) { b = a; a = d; m = n + g; } else if (d < b) b = d; } return vec4(bldHash(m + 3.) - .5, bldHash(m + 7.) - .5, bldHash(m + 11.), b - a); }
// ruangan di balik kaca (interior mapping): sinar pandang diteruskan sampai mengenai dinding belakang, samping, lantai, atau plafon kotak ruangan
vec3 room(vec2 uv, vec2 size, vec3 v, float seed, float on) {
  vec2 id = floor(uv / size), f = fract(uv / size) * size; float D = 3.5 + 2.5 * bldHash(id + seed);
  vec3 iv = 1. / (v + sign(v) * 1e-4); float tz = D * abs(iv.z), tx = (v.x > 0. ? size.x - f.x : -f.x) * iv.x, ty = (v.y > 0. ? size.y - f.y : -f.y) * iv.y, t = min(tz, min(tx, ty));
  vec3 p = vec3(f, 0.) + v * t; float h1 = bldHash(id + seed * 3.1), h2 = bldHash(id * 1.7 + seed);
  vec3 wall = mix(vec3(.5, .46, .4), mix(vec3(.55, .42, .3), vec3(.42, .48, .52), h1), .7), c = t == ty ? (v.y > 0. ? vec3(.62) : vec3(.2, .15, .11)) : wall * (t == tz ? 1. : .72);
  if (t == tz) c *= mix(1., .35, step(.35, fract(p.x / size.x * 1.7 + h1)) * step(p.y, size.y * (.3 + .3 * h2))); // perabot di dinding belakang
  c *= (.10 + .30 * exp(-abs(p.z) * .55)) * (.6 + .6 * h2) + on * .9;
  if (t == ty && v.y > 0.) c += on * vec3(2.2, 2., 1.6) * step(.3, fract(p.x * .5)) * step(fract(p.x * .5), .5) * step(.4, fract(p.z * .35));
  return c;
}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float win = 0., lit = 0., metal = 0., rough = .85; vec2 pane = vec2(0.); vec3 glow = vec3(0.), roofN = vec3(0.);
      int S = int(vB.z + .5); float iK = 1. / ${K.toFixed(2)}, rnd = vB.w;
      if (vB.y >= 0.) {
        float Hm = vHt, yb = vB.x * iK, ux = vB.y * iK; vec2 uv = vec2(ux, yb), fwUv = max(abs(dFdx(uv)) + abs(dFdy(uv)), vec2(1e-4));
        vec3 base = diffuseColor.rgb, vw = normalize(vWp - cameraPosition), T = vec3(-vWn.z, 0., vWn.x), vt = vec3(dot(vw, T), vw.y, dot(vw, -vWn));
        float nearK = 1. - smoothstep(.05, .35, max(fwUv.x, fwUv.y)), lobbyH = Hm > 60. ? 7. : Hm > 18. ? 5. : 3.8, noise = bldNoise(uv * .35 + rnd * 17.);
        float papan = 0.; vec3 sgn = vec3(0.);
        bool store = (S == 1 || Hm > 18.) && yb < lobbyH && S != 4 && S != 3;
        // cell = ukuran petak jendela, duty = bagian kacanya
        vec2 cell = SEL_[S], duty = BAGIAN_[S]; if (S != 2 && S != 5) { float t_ = cell.y; cell.y = Hm / max(1., floor(Hm / t_ + .5)); duty.y *= t_ / cell.y; } // lantai dibagi rata: baris jendela teratas tidak terpotong atap
        if (store) { cell = vec2(S == 1 ? 2.6 : cell.x * floor((Hm > 60. ? 3. : 4.) / cell.x + .5), lobbyH); duty = vec2(.92, .7); }
        vec2 g = uv / cell, fw = fwUv / cell, cf = fract(g), id = floor(g);
        float top = S == 0 || S == 6 ? 0. : Hm > 40. ? 2.2 : .9, inside_ = store ? 1. : (1. - smoothstep(Hm - top - fwUv.y, Hm - top + fwUv.y, yb));
        vec2 lod = smoothstep(vec2(.3), vec2(.8), fw);
        win = mix(bldBoxPulse(g.x, duty.x, fw.x), duty.x, lod.x) * mix(bldBoxPulse(g.y, duty.y, fw.y), duty.y, lod.y) * inside_;
        float solo = (1. - lod.x) * (1. - lod.y), one = bldHash(id + rnd * 91.);
        // dinding: cat atau beton bertekstur, noda air tropis, kaki gedung kusam
        vec3 paint = S == 5 || S == 7 || S == 4 ? texture2D(tConcrete, uv * .22 + rnd * 7.).rgb / vec3(.266, .237, .161) : texture2D(tPaint, uv * .24 + rnd * 7.).rgb / vec3(.407, .365, .35);
        paint = mix(vec3(dot(paint, vec3(.3, .55, .15))), paint, .35);
        vec3 wall = base * mix(vec3(1.), paint, .7) * (S == 2 ? vec3(1.) : vec3(1.12, 1.03, .88)); // cahaya langit membirukan dinding di tempat teduh; diimbangi cat yang lebih hangat
        wall *= 1. - nearK * .3 * smoothstep(.5, .95, bldNoise(vec2(ux * 1.1, yb * .06 + rnd * 40.))) * (S == 0 || S == 1 || S == 6 ? 1. : .5);
        wall *= (.88 + .24 * noise) * mix(.7, 1., smoothstep(0., 2.5, yb));
        if (!store && S != 2) { // garis lantai dan pilaster
          wall *= 1. - .22 * mix(bldBoxPulse(g.y + .5, .05, fw.y), .05, lod.y) * inside_;
          if (S == 7) wall *= 1. + .12 * mix(bldBoxPulse(g.x * .5, .16, fw.x * .5), .16, lod.x);
          if (S == 5) wall *= 1. - .1 * mix(bldBoxPulse(g.x * .25 + .5, .03, fw.x * .25), .03, lod.x);
        }
        // kusen terang dan bayangan lekukan di atas jendela: kedalaman tanpa geometri
        vec2 e = (abs(cf - .5) - duty * .5) * cell; float edge = max(e.x, e.y);
        wall = mix(wall, vec3(.62, .61, .58) * (.7 + .5 * fract(rnd * 9.1)), solo * nearK * step(edge, .1) * step(0., edge) * (S < 2 || S == 6 ? .75 : .25));
        wall *= 1. - .45 * solo * nearK * step(e.x, .05) * smoothstep(.45, 0., .5 * cell.y * (1. - duty.y) - (cf.y * cell.y)) * step(cf.y, .5) * (S == 2 ? 0. : .6);
        float sill = solo * smoothstep(.3, 0., (.5 + .5 * duty.y - cf.y) * cell.y);
        if (S < 2 || S == 6) { // kusen tengah dan ambang atas: jendela rumah tidak pernah selembar kaca polos
          vec2 bar = vec2(abs(cf.x - .5) * cell.x, abs(cf.y - .5 - duty.y * .2) * cell.y); float mull = (1. - smoothstep(.025, .025 + fwUv.x, bar.x)) + (1. - smoothstep(.022, .022 + fwUv.y, bar.y)); mull = clamp(mull, 0., 1.) * solo * nearK * step(edge, 0.) * float(!store); win *= 1. - mull; wall = mix(wall, vec3(.6, .585, .55) * (.7 + .5 * fract(rnd * 9.1)), mull); }
        // kaca
        vec3 pal = base; float on = step(.66, one) * (1. - smoothstep(.15, .5, uDay)), dayOn = step(.8, one) * .16;
        vec3 inner = solo > .02 && nearK > .01 ? room(uv + vec2(0., .4), store ? cell : vec2(max(cell.x * 2., 3.4), cell.y), vt, rnd * 31., on + dayOn) : vec3(.07, .08, .085);
        float curtain = step(.62, bldHash(id + rnd * 7.)) * step(cf.x, .5 + .45 * one) * (S == 0 || S == 6 || S == 1 ? 1. : .5); inner = mix(inner, vec3(.5, .47, .4) * (.62 + .1 * sin(cf.x * cell.x * 38.) * nearK), curtain * .75 * float(!store));
        inner = mix(vec3(.07, .08, .085), inner, nearK);
        vec3 glassC; float mirror = 0.;
        if (S == 2 && !store) { // tirai kaca: memantulkan langit, tiap panel sedikit beda miring; pita spandrel antarlantai
          float sp = mix(bldBoxPulse(g.y + .5, .24, fw.y), .24, lod.y); mirror = .86 - .2 * fract(rnd * 3.3);
          glassC = pal * (1. + (one - .5) * .16 * solo) * mix(1., fract(rnd * 11.) > .5 ? .62 : 1.12, sp);
          if (fract(rnd * 21.) > .6) { float fin = mix(bldBoxPulse(ux / 6., .05, fwUv.x / 6.), .05, smoothstep(.3, .8, fwUv.x / 6.)); wall = mix(wall, vec3(.6), .5); win *= 1. - fin; }
          wall = pal * .5 + .06; pane = (vec2(one, bldHash(id + 5.)) - .5) * .022 * solo; glassC += inner * .12 * nearK * (1. - sp);
        } else { mirror = S == 5 || S == 7 ? .46 : S == 6 ? .4 : .3; glassC = mix(inner, vec3(.2, .27, .32), mirror) ; pane = (vec2(one, bldHash(id + 5.)) - .5) * .02 * solo; }
        if (S == 7 && !store) { vec4 ph = fract(rnd * 7.31) > .5 ? texture2D(tF18, (uv + rnd * 53.) / vec2(19.2, 21.)) : texture2D(tF6, (uv + rnd * 53.) / vec2(42., 31.2)); float gm = clamp((1. - ph.a) * 2., 0., 1.); wall = ph.rgb * mix(vec3(1.), base / max(dot(base, vec3(.3, .55, .15)), .05), .7) * 1.5; win = gm * inside_; glassC = ph.rgb * 1.3; mirror = .35; }
        if (S == 6 && !store) { // apartemen: balkon berselang, pagar, unit AC
          float bay = step(.7, fract(floor(g.x) * .25 + .1)), rail = step(cf.y, .34) * step(.04, cf.y); float bal = bay * step(abs(cf.x - .5), .42) * inside_ * solo;
          wall = mix(wall, wall * .32, bal * step(.34, cf.y) * (1. - win)); wall = mix(wall, wall * (.75 + .25 * step(.35, fract(ux * 7.))), bal * rail);
          float ac = (1. - bay) * step(.45, one) * step(abs(cf.x - .5), .13) * step(.06, cf.y) * step(cf.y, .2) * solo; wall = mix(wall, vec3(.6) * (.7 + .3 * step(.4, fract(uv.y * 14.))), ac);
        }
        if (store) { // lobi kaca atau deret toko dengan papan nama
          float band_ = step(lobbyH - 1.1, yb);
          if (S == 1) { float tk = floor(ux / 5.2), no = floor(bldHash(vec2(tk, rnd)) * 40.); vec2 sp = vec2(1. - fract(ux / 5.2), (yb - lobbyH + 1.1) / 1.1); papan = band_ * step(.22, bldHash(vec2(tk, rnd * 3.))) * step(ux, 1500.) * step(abs(sp.x - .5), .475) * step(abs(sp.y - .5), .45); sp = clamp((sp - .5) / vec2(.95, .9) + .5, .004, .996); sgn = textureGrad(tPapan, vec2((mod(no, 2.) + sp.x) * .5, 1. - (floor(no * .5) + 1. - sp.y) * .05), dFdx(uv) / vec2(10.4, 22.), dFdy(uv) / vec2(10.4, 22.)).rgb; wall = mix(wall, sgn * .9, papan); float roll = step(.45, bldHash(vec2(tk, rnd * 5.))); glassC = mix(glassC, vec3(.34, .36, .38) * (.7 + .3 * step(.5, fract(yb * 7.))), roll); win *= 1. - band_; lit = 0.; if (roll > .5) mirror = 0.; }
          else { win *= 1. - band_; mirror = .25; }
        }
        glassC *= 1. - .5 * sill * float(S != 2); diffuseColor.rgb = mix(wall, glassC, win); metal = win * mirror; rough = mix(S == 2 ? .35 : .82, .06 + .1 * (1. - nearK), win);
        lit = win * mix(.3, on, solo) * step(vB.z, 7.5); glow = mix(vec3(.62, .4, .19), vec3(.5, .52, .5), step(.62, fract(one * 7.3)) * (S == 2 || S == 5 ? 1. : .35)) * mix(vec3(1.), inner * 1.5, solo * nearK * .85) * (.35 + .9 * fract(one * 13.7)) * lit * (1. - smoothstep(.15, .55, uDay)); // lampu dalam: hangat di rumah, sebagian putih di kantor; terangnya mengikuti isi ruangan
        glow += sgn * papan * .55 * step(.35, fract(rnd * 17.)) * (1. - smoothstep(.15, .55, uDay)); // papan nama menyala malam hari
      } else if (vB.y > -1.5) { // dak datar: beton bernoda, unit AC, talang
        vec2 p = vWp.xz * iK; float blot = bldNoise(p * .45) * .6 + bldNoise(p * 2.4) * .4, zinc = S == 4 || (S == 0 && rnd < .55) ? 1. : 0.;
        vec3 rust = mix(vec3(1.), vec3(1.5, .75, .42), smoothstep(.35, .8, blot) * step(.5, fract(rnd * 13.)));
        diffuseColor.rgb = mix(vec3(dot(texture2D(tPave, p * .22).rgb, vec3(.3, .55, .15))) * mix(.55, 1.35, rnd), texture2D(tZinc, p * .3).rgb * 1.8 * rust, zinc) * (.6 + .8 * blot); metal = zinc * .3; rough = mix(.9, .5, zinc);
        if (S != 0 && zinc < .5) { vec2 rc = p / 4.6 + rnd * 31., id = floor(rc), rf = fract(rc) * 4.6; float has = step(.5, bldHash(id)), sharp = 1. - smoothstep(.12, .5, fwidth(p.x) + fwidth(p.y));
          vec2 o = .6 + 1.9 * vec2(bldHash(id + 3.), bldHash(id + 7.)), sz = vec2(.8, .6) + .7 * vec2(bldHash(id + 11.), bldHash(id + 13.)), d = step(o, rf) * step(rf, o + sz), ds = step(o + .3, rf) * step(rf, o + sz + .3);
          diffuseColor.rgb *= 1. - .5 * has * sharp * ds.x * ds.y * (1. - d.x * d.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5) * (.8 + .5 * bldHash(id + 17.)), has * sharp * d.x * d.y); }
      } else if (vB.y > -2.5) { // atap limas genteng: baris genteng mengikuti kemiringan
        vec3 n = normalize(vWn); vec2 dn = normalize(n.xz + 1e-4), p = vWp.xz * iK, q = vec2(dot(p, vec2(-dn.y, dn.x)), dot(p, dn) / max(n.y, .3)) * .42; float far = smoothstep(.04, .3, fwidth(q.x) + fwidth(q.y));
        vec3 clay = texture2D(tRoof, q).rgb, tone = rnd < .62 ? vec3(1.) : rnd < .8 ? vec3(.45, .75, 1.1) : vec3(.42, .95, 1.6); // sebagian genteng beton kelabu
        diffuseColor.rgb = clay * tone * mix(.6, 1.35, fract(rnd * 17.)) * (.65 + .6 * bldNoise(p * .8)); vec2 nn = (texture2D(tRoofN, q).rg * 2. - 1.) * (1. - far); roofN = vec3(-dn.y, 0., dn.x) * nn.x + vec3(dn.x, 0., dn.y) * nn.y; rough = .8;
      } else { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .51, .52), .3) * (.8 + .3 * step(.5, fract(vWp.y * iK * 2.2))); rough = .6; metal = .2; } // rumah lift dan menara pendingin
      float cc = vD.r, kk = cc * cc * (3. - 2. * cc);
      vec4 pg = vec4(0., 0., .5, 1.); float bara = 0.;
      if (kk > .02) { // yang tersisa: bongkahan beton, batu bata, dan debu; jelaga dan bara hanya di celahnya
        vec2 q = vB.y >= 0. ? vec2(vB.y, vB.x) : vWp.xz; vec4 g1 = puing(q * .55), g2 = puing(q * 1.7 + 9.); pg = mix(g1, g2, step(.45, g1.z) * .75); float celah = 1. - smoothstep(.02, .16, pg.w), at = vB.y >= 0. ? smoothstep(.25, 1., kk) * .75 : smoothstep(.1, .6, kk), db = bldNoise(vWp.xz * .3) * .5 + bldNoise(vWp.xz * 1.3) * .5;
        vec3 bt = mix(vec3(.33, .31, .29), vec3(.36, .2, .14), step(.84, pg.z)) * (.55 + .7 * pg.z) * (texture2D(tConcrete, q * .35).g / .237) * mix(.75, 1.15, db);
        diffuseColor.rgb = mix(diffuseColor.rgb, bt * (1. - .8 * celah), at); bara = (1. - smoothstep(.01, .07, pg.w)) * smoothstep(.6, .8, db + .12 * vD.b) * at; float jh = smoothstep(.08, .5, fwidth(q.x) + fwidth(q.y)); bara = mix(bara, .05 * smoothstep(.5, .8, db) * at, jh); }
      diffuseColor.rgb *= 1. - .6 * vD.b * smoothstep(.2, .7, bldNoise(vWp.xz * .22 + 5.) + .3 * kk);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(rough, .9, kk);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = metal * (1. - kk);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 b = vB.y >= 0. ? vec3(-vWn.z, 0., vWn.x) * pane.x + vec3(0., pane.y, 0.) : roofN * .8; if (kk > .02) b = mix(b, vB.y >= 0. ? vec3(pg.x, pg.y, pg.y) * .5 : vec3(pg.x, 0., pg.y) * 1.5, smoothstep(.1, .6, kk)); normal = normalize(normal + (viewMatrix * vec4(b, 0.)).xyz); }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { // kaca memantulkan langit dan siluet kota di seberangnya
        vec3 wn = normalize((vec4(normal, 0.) * viewMatrix).xyz), rv = normalize(vWp - cameraPosition), rd = reflect(rv, wn); float az = atan(rd.x, rd.z) * 9. + floor(vWp.x / 75.) * 3.7 + floor(vWp.z / 75.) * 5.1;
        float skyl = -.04 + .34 * bldHash(vec2(floor(az), 3.)) * step(.35, bldHash(vec2(floor(az), 8.))), fr = mix(1., 2.2, pow(1. - abs(dot(rv, wn)), 4.));
        vec3 up = airSky(vec3(rd.x, max(rd.y, .0), rd.z)), dn = airSky(normalize(vec3(rd.x, .12, rd.z))) * mix(.42, .66, bldHash(vec2(floor(az), 5.))) * (.75 + .25 * step(.5, fract(rd.y * 60.)));
        up *= .9 + .25 * bldNoise(rd.xz * 3. / (rd.y + .35)); totalEmissiveRadiance += mix(dn, up, smoothstep(skyl - .006, skyl + .012, rd.y)) * mix(vec3(1.), diffuseColor.rgb * 1.7, metal * .8) * metal * fr * .62 * (1. - kk); }
totalEmissiveRadiance += glow * (1. - kk) + vec3(2.6, .5, .08) * vD.b * bara * (.7 + .3 * sin(uTime * 2.3 + pg.z * 40.)) * 1.6;`);
};
