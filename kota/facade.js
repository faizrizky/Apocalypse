// Fasad gedung kota: satu shader untuk semua jenis (rumah, ruko, menara kaca, gedung berpita jendela, apartemen, kantor batu, sipil, gudang).
// Ukuran lantai, jendela, dan panel memakai meter nyata. Dari jauh semuanya menyatu ke rata-rata supaya tidak berkedip (bldBoxPulse, lihat CREDITS.md).
import { QUAKE, SKY } from '../inti/atmosphere.js';
import { QUAKE_GLSL } from '../inti/world.js';
import { DEKAL, DEKAL_GLSL } from '../inti/permukaan.js';
import { NGACA } from '../inti/probe.js';
import { gambarTempelan } from './tempelan.js';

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
export const papanToko = THREE => { const W = 1024, H = 2048, h = H / 20, cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H; /* separuh kanan: tempelan.js */ const g = cv.getContext('2d'), CAT = [['#b3201b', '#fff', '#ffd84a'], ['#0e4d92', '#fff', '#ffe27a'], ['#f0c419', '#1b1b1b', '#a3130f'], ['#f4f1ea', '#a3130f', '#333'], ['#14663a', '#fff', '#f6e27a'], ['#222427', '#f2c14e', '#ddd'], ['#e8630a', '#fff', '#2b1400'], ['#f4f1ea', '#0e4d92', '#c22']], fit = (t, w, s) => { do g.font = `800 ${s}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; while (g.measureText(t).width > w && --s > 12); };
  TOKO.forEach(([a, b], i) => { const x = (i % 2) * W / 2, y = Math.floor(i / 2) * h, [bg, fg, ak] = CAT[(i * 5 + (i >> 3)) % 8]; g.fillStyle = bg; g.fillRect(x, y, W / 2, h); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = gr; g.fillRect(x, y, W / 2, h); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, W / 2 - 4, h - 4); if (i % 3 === 1) { g.fillStyle = ak; g.fillRect(x + 4, y + h - 34, W / 2 - 8, 30); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; fit(a, W / 2 - 40, 58); g.fillText(a, x + W / 4, y + h * .39); g.fillStyle = i % 3 === 1 ? bg : ak; fit(b, W / 2 - 60, 26); g.fillText(b, x + W / 4, y + h - 19); });
  gambarTempelan(g, W); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export const facadeShader = (sh, u, DW, K) => {
  Object.assign(sh.uniforms, QUAKE, DEKAL, NGACA, { uDay: SKY.day }, u);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>
      attribute float aId, aU; uniform sampler2D tBld, tDmg; uniform float uTime; varying vec2 vB; flat varying vec3 vI; flat varying vec4 vD; flat varying float vHt; varying vec3 vWp, vWn; ${QUAKE_GLSL}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      float sty = floor(aId / ${IDK}.); int bid = int(aId - sty * ${IDK}. + .5); float sisi = floor(sty / 8.); sty -= sisi * 8.; ivec2 tc = ivec2(bid & ${DW - 1}, bid >> 8);
      vec4 bi = texelFetch(tBld, tc, 0), dm = texelFetch(tDmg, tc, 0);
      float rel = transformed.y - bi.z, rnd = fract(sin(float(bid) * 12.9898) * 43758.5453);
      vB = vec2(rel, aU); vI = vec3(sty, rnd, sisi); vD = dm; vHt = bi.w / ${K.toFixed(2)}; vWn = normal;
      float c = dm.r, k = c * c * (3. - 2. * c);
      vec2 qk = quake(bi.xy);
      // runtuh bersusun: garis patahan turun dari atap makin cepat (c^1,7); lantai di atasnya sudah menjadi puing (partikel dan serpihan di luar shader)
      float Hh = bi.w, Rb = Hh * (.04 + .05 * rnd), Fr = Rb + (Hh - Rb) * (1. - pow(c, 1.7)), relC = c > 0. ? min(rel, Fr) : rel;
      float ang = dm.g * 6.2831853, tilt = k * (1. - k) * (.4 + rnd) * smoothstep(0., Fr + 1., relC);
      transformed.y = bi.z + relC + qk.x;
      transformed.xz += vec2(cos(ang), sin(ang)) * relC * tilt * .55 + vec2(sin(uTime * 41. + float(bid)), cos(uTime * 37. + float(bid) * 1.3)) * dm.a * .7 * min(relC, 3.5) / 12.;
      transformed.xz = bi.xy + (transformed.xz - bi.xy) * (1. + .12 * k * smoothstep(0., Fr + 1., relC));
      vWp = transformed;`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
varying vec2 vB; flat varying vec3 vI; /* z: 0 muka, 1 samping, 2 belakang, 3 rapat ke tetangga (scripts/sisi.mjs) */ /* tanpa flat, pembulatan interpolasi mengubah nilai acaknya di tiap piksel: lampu jendela padam-menyala saat kamera bergerak */ flat varying vec4 vD; flat varying float vHt; varying vec3 vWp, vWn; uniform float uTime, uDay; uniform sampler2DArray tTembok, tTembokN; /* lapis 0 cat, 1 beton (satu slot tekstur masing-masing; batasnya 16) */ uniform sampler2D tRoof, tRoofN, tZinc, tPave, tF6, tF18, tPapan, tMir; uniform vec4 uMir; uniform mat4 vpMir;
const vec2 SEL_[8] = vec2[8](${SEL.map(v => `vec2(${v.map(x => x.toFixed(3))})`)}), BAGIAN_[8] = vec2[8](${BAGIAN.map(v => `vec2(${v.map(x => x.toFixed(3))})`)});
float bldHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float bldNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bldHash(i), bldHash(i + vec2(1, 0)), f.x), mix(bldHash(i + vec2(0, 1)), bldHash(i + 1.), f.x), f.y); }
/* penyaringan kotak analitik atas jejak piksel, dari JakSim (MIT, (c) 2026 0xNihilist): jendela tidak pernah moire */
float bldBoxPulse(float x, float w, float fw) {
  float f = max(fw, 1e-4), h = .5 * clamp(w, 0., 1.), x0 = x - .5 * f, x1 = x + .5 * f;
  float i0 = floor(x0) * w + clamp(fract(x0) - (.5 - h), 0., w), i1 = floor(x1) * w + clamp(fract(x1) - (.5 - h), 0., w);
  return clamp((i1 - i0) / f, 0., 1.);
}
// lampu jendela (warna x terang), disaring bertingkat: jendela yang lebih kecil dari beberapa piksel digabung 2x2, 4x4, ... dan kontrasnya turun sebanding, jadi menara jauh tetap berbintik tanpa berkelip
vec3 lampuPetak(vec2 id, float seed, bool kantor, float l) {
  float k = exp2(l), lt = bldHash(vec2(floor(id.y / k) * 1.7, seed)); vec2 b = floor(id / k); if (kantor) b.x = floor(b.x * k / (5. + floor(9. * lt)) + lt * 7.); float a = bldHash(b + seed), t = bldHash(b + seed + 9.), penuh = kantor ? .1 + .72 * step(.74, lt) : .2 + .14 * seed / 91.; // kantor: ruang kerja sebaris menyala bersama, sebagian lantai lembur penuh
  vec3 hangat = vec3(.74, .47, .22), putih = vec3(.56, .56, .5), w = kantor ? mix(hangat, putih, step(.3, fract(seed * 1.7))) * (.35 + .6 * t) : mix(hangat, putih, step(.72, t)) * (.25 + .85 * fract(a * 13.7)), rata = kantor ? mix(hangat, putih, step(.3, fract(seed * 1.7))) * .165 : mix(hangat, putih, .28) * .675 * penuh;
  if (kantor && k < 1.5) { float j = bldHash(floor(id) + seed * 1.3); w *= (.55 + .75 * fract(j * 7.7)) * step(.12, j); } /* tiap jendela sedikit beda: ada yang tirainya turun, ada yang lampunya mati */
  return mix(rata, w * 1.5 * step(1. - penuh, a), pow(k, -.7)); }
vec3 lampuJendela(vec2 id, vec2 fw, float seed, bool kantor) { float l = max(0., log2(max(fw.x, fw.y) * 4.5)), f = floor(l); return mix(lampuPetak(id, seed, kantor, f), lampuPetak(id, seed, kantor, f + 1.), l - f); }
// puing: bongkahan beton tak beraturan; xy = kemiringan, z = nada, w = jarak ke celah
vec4 puing(vec2 p) { vec2 n = floor(p), f = p - n; float a = 9., b = 9.; vec2 m = n; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = vec2(bldHash(n + g), bldHash(n + g + 41.)); vec2 r = g + o - f; float d = max(abs(r.x + r.y * (o.x - .5)), abs(r.y - r.x * (o.y - .5))); if (d < a) { b = a; a = d; m = n + g; } else if (d < b) b = d; } return vec4(bldHash(m + 3.) - .5, bldHash(m + 7.) - .5, bldHash(m + 11.), b - a); }
/* tempelan ke-n (tempelan.js); q = letak di dalam petaknya 0..1; x dibalik karena ux dinding naik ke kiri, sama seperti papan toko */
vec4 tempel(float n, vec2 q, vec2 dx, vec2 dy) { if (abs(q.x - .5) > .5 || abs(q.y - .5) > .5) return vec4(0.); return textureGrad(tPapan, vec2(.5 + (mod(n, 4.) + .98 - q.x * .96) * .125, 1. - (floor(n * .25) + 1. - q.y * .96 - .02) * .125), dx * vec2(-.12, .12), dy * vec2(-.12, .12)); }
/* ruangan di balik kaca (interior mapping): sinar pandang diteruskan sampai mengenai dinding belakang, samping, lantai, atau plafon kotak ruangan, dengan selapis perabot di tengahnya.
   jn: 0 rumah (satu lampu plafon), 1 kantor (panel lampu berjajar, sekat meja, monitor, orang), 2 toko (rak penuh barang, meja kasir) */
vec3 room(vec2 uv, vec2 size, vec3 v, float seed, float on, int jn) {
  vec2 id = floor(uv / size), f = fract(uv / size) * size; float a = bldHash(id + seed), h1 = bldHash(id + seed * 3.1), h2 = bldHash(id * 1.7 + seed), D = jn == 1 ? 6. + 3. * a : jn == 2 ? 4.2 + 1.5 * a : 3.2 + 1.8 * a;
  vec3 iv = 1. / (v + sign(v) * 1e-4); float tz = D * abs(iv.z), tx = (v.x > 0. ? size.x - f.x : -f.x) * iv.x, ty = (v.y > 0. ? size.y - f.y : -f.y) * iv.y, t = min(tz, min(tx, ty)), zf = jn == 1 ? 1.5 + 1.6 * h1 : jn == 2 ? 1.3 : 1.1 + 1.2 * h1, tf = zf * abs(iv.z);
  vec3 p = vec3(f, 0.) + v * t, c = mix(vec3(.5, .46, .4), mix(vec3(.55, .42, .3), vec3(.42, .48, .52), h1), .7), e = vec3(0.); p.z = abs(p.z);
  if (tf < t) { vec2 q = f + v.xy * tf; float k; /* perabot: bidang tegak di kedalaman zf */
    if (jn == 1) { float mj = floor(q.x / 1.55 + h2), mx = (fract(q.x / 1.55 + h2) - .5) * 1.55, hm = bldHash(vec2(mj, id.y) + seed); bool sekat = q.y < 1.16, layar = q.y < 1.62 && q.y > 1.2 && abs(mx) < .3; vec2 kp = vec2(mx - .1 - .4 * (hm - .5), q.y - 1.5); bool orang = hm > .66 && (dot(kp, kp) < .012 || (q.y < 1.38 && q.y > 1. && abs(kp.x) < .22 - .25 * max(0., q.y - 1.26)));
      if (sekat || layar || orang) { p = vec3(q, zf); t = tf; tz = -1.; ty = -1.; c = orang ? (dot(kp, kp) < .012 ? vec3(.12, .075, .05) : mix(vec3(.5, .52, .58), vec3(.16, .2, .3), hm * 3. - 2.)) : sekat ? mix(vec3(.2, .23, .27), vec3(.3, .24, .18), h2) * (q.y > 1.11 ? 1.7 : fract(q.x / 1.55 + h2) < .03 ? .5 : 1.) : vec3(.05); if (layar && !orang && hm > .25 && abs(mx) < .27 && q.y > 1.24 && q.y < 1.59) e = vec3(.35, .5, .75) * (.6 + .5 * step(.5, fract(q.y * 14.))) * on; } }
    else if (jn == 2) { float kn = floor(q.x / .5), tb = 1. + .28 * step(.45, bldHash(vec2(kn, seed))) * bldHash(vec2(kn, seed + 3.)); if (q.y < tb && fract(q.x / 5.2 + h2) < .7) { p = vec3(q, zf); t = tf; tz = -1.; ty = -1.; c = q.y < .96 ? mix(vec3(.42, .3, .2), vec3(.6, .6, .58), step(.5, h1)) : mix(vec3(.3), vec3(bldHash(vec2(kn, 5.)), bldHash(vec2(kn, 7.)), bldHash(vec2(kn, 9.))), .4) * .7; } }
    else { float x0 = size.x * (.2 + .5 * h2), dx = abs(q.x - x0); if ((q.y < .72 && dx < .8) || (q.y < .98 && dx < .8 && dx > .62) || (h1 > .6 && q.y < 1.9 && abs(q.x - x0 - 1.15) < .14 + .1 * sin(q.y * 9.) && q.y > .5)) { p = vec3(q, zf); t = tf; tz = -1.; ty = -1.; c = dx < .82 ? mix(vec3(.36, .22, .15), vec3(.24, .3, .36), h2) : vec3(.08, .17, .06); } } }
  if (t == ty) c = v.y > 0. ? vec3(.62) : jn == 0 ? vec3(.36, .3, .25) * (.8 + .2 * step(.03, fract(p.x * 2.5))) : vec3(.2, .19, .18);
  else if (t == tz) { if (jn == 2) { float br = floor(p.y / .42), fy = fract(p.y / .42), kl = floor(p.x / .13), gr = floor(p.x / .65 + bldHash(vec2(br, seed))), tk = .55 + .3 * bldHash(vec2(gr, br + 3.)); vec3 wr = vec3(bldHash(vec2(gr, br)), bldHash(vec2(gr + 7., br)), bldHash(vec2(gr + 13., br))); wr = mix(vec3(dot(wr, vec3(.33))), wr, .55); c = fy < .1 ? vec3(.34) : fy > tk ? vec3(.07) : wr * (.42 + .16 * bldHash(vec2(kl, br))) * (fract(p.x / .13) < .1 ? .45 : 1.) * (abs(fy - tk * .55) < .07 ? 1.5 : 1.); if (p.y > 2.1) c = vec3(.38, .36, .33); } else c *= mix(1., .35, step(.35, fract(p.x / size.x * 1.7 + h1)) * step(p.y, size.y * (.3 + .3 * h2))); if (jn == 0 && abs(p.x - size.x * .55) < .34 && abs(p.y - 1.75) < .25) c = abs(p.x - size.x * .55) < .29 && abs(p.y - 1.75) < .2 ? .2 + .5 * vec3(h1, h2, a) : vec3(.14, .1, .06); }
  else if (t == tx) c *= .72;
  float siang = .10 + .30 * exp(-p.z * .55), L = .9;
  if (jn == 0) { vec3 lp = vec3(size.x * .5, size.y - .2, D * .45); vec3 q = p - lp; L = .25 + 1.5 / (1. + dot(q, q) * .9); if (t == ty && v.y > 0.) e += on * 3.4 * (1. - smoothstep(.17, .2, length(q.xz))); }
  else { L = (jn == 1 ? .34 : .5) + .34 * p.y / size.y + .16 * exp(-p.z * .3); if (t == ty && v.y > 0.) { vec2 k = abs(fract(vec2(p.x / 2.4, p.z / (jn == 1 ? 1.9 : 1.4))) - .5) * vec2(2.4, jn == 1 ? 1.9 : 1.4); e += on * vec3(2.9, 2.8, 2.55) * (jn == 1 ? step(k.x, .6) * step(k.y, .15) * step(.02, k.y) : step(k.x, .62) * step(k.y, .06)); } }
  return c * (siang * (.6 + .6 * h2) + on * L) + e; }
`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float win = 0., tutup = 0., metal = 0., rough = .85, kaca = 0.; vec3 tint = vec3(1.); vec2 pane = vec2(0.); vec3 glow = vec3(0.), roofN = vec3(0.);
      int S = int(vI.x + .5); float iK = 1. / ${K.toFixed(2)}, rnd = vI.y;
      if (vB.y >= 0.) {
        float Hm = vHt, yb = vB.x * iK, ux = vB.y * iK; vec2 uv = vec2(ux, yb), fwUv = max(abs(dFdx(uv)) + abs(dFdy(uv)), vec2(1e-4));
        vec3 base = diffuseColor.rgb, vw = normalize(vWp - cameraPosition), T = vec3(-vWn.z, 0., vWn.x), vt = vec3(dot(vw, T), vw.y, dot(vw, -vWn));
        float nearK = 1. - smoothstep(.05, .35, max(fwUv.x, fwUv.y)), lobbyH = Hm > 60. ? 7. : Hm > 18. ? 5. : 3.8, noise = bldNoise(uv * .35 + rnd * 17.);
        float papan = 0.; vec3 sgn = vec3(0.);
        bool rapat = vI.z > 2.5 && (S < 2 || S == 3 || S == 4 || S == 6 || Hm < 14.), pinggir = vI.z > .5 && S < 2, store = (S == 1 || Hm > 18.) && yb < lobbyH && S != 4 && S != 3 && !rapat && !(pinggir && S == 1);
        // cell = ukuran petak jendela, duty = bagian kacanya
        vec2 cell = SEL_[S], duty = BAGIAN_[S]; if (S != 2 && S != 5) { float t_ = cell.y; cell.y = Hm / max(1., floor(Hm / t_ + .5)); duty.y *= t_ / cell.y; } // lantai dibagi rata: baris jendela teratas tidak terpotong atap
        if (store) { cell = vec2(S == 1 ? 2.6 : cell.x * floor((Hm > 60. ? 3. : 4.) / cell.x + .5), lobbyH); duty = vec2(.92, .7); }
        if (pinggir) duty *= vI.z > 1.5 ? vec2(.62, .6) : vec2(.56, .5); /* jendela samping dan belakang kecil dan jarang */
        vec2 g = uv / cell, fw = fwUv / cell, cf = fract(g), id = floor(g);
        float top = S == 0 || S == 6 ? 0. : Hm > 40. ? 2.2 : .9, inside_ = store ? 1. : (1. - smoothstep(Hm - top - fwUv.y, Hm - top + fwUv.y, yb));
        vec2 lod = smoothstep(vec2(.3), vec2(.8), fw);
        win = mix(bldBoxPulse(g.x, duty.x, fw.x), duty.x, lod.x) * mix(bldBoxPulse(g.y, duty.y, fw.y), duty.y, lod.y) * inside_;
        float solo = (1. - lod.x) * (1. - lod.y), one = bldHash(id + rnd * 91.); { float isi = rapat ? 0. : pinggir ? vI.z > 1.5 ? .6 : .32 : 1., ada = rapat ? 0. : pinggir ? step(bldHash(id * 1.31 + rnd * 37.), isi) : 1.; win *= mix(ada, isi, max(lod.x, lod.y)); solo *= ada; }
        // dinding: cat atau beton bertekstur, noda air tropis, kaki gedung kusam
        vec3 paint = S == 5 || S == 7 || S == 4 ? texture(tTembok, vec3(uv * .22 + rnd * 7., 1.)).rgb / vec3(.266, .237, .161) : texture(tTembok, vec3(uv * .24 + rnd * 7., 0.)).rgb / vec3(.407, .365, .35);
        paint = mix(vec3(dot(paint, vec3(.3, .55, .15))), paint, .35);
        vec3 wall = base * mix(vec3(1.), paint, .7) * (S == 2 ? vec3(1.) : vec3(1.12, 1.03, .88)); // cahaya langit membirukan dinding di tempat teduh; diimbangi cat yang lebih hangat
        wall *= 1. - nearK * .3 * smoothstep(.5, .95, bldNoise(vec2(ux * 1.1, yb * .06 + rnd * 40.))) * (S == 0 || S == 1 || S == 6 ? 1. : .5);
        wall *= (.88 + .24 * noise) * mix(.7, 1., smoothstep(0., 2.5, yb)); vec2 relB = vec2(0.); bool bataK = false;
        if (vI.z > .5 && (S < 2 || (rapat && (S == 3 || S == 6)))) { /* samping dan belakang jarang dicat: semen plesteran, bata telanjang di antara kolom praktis, atau cat muka yang sudah pudar */
          float jb = fract(rnd * 23.7) * (S == 0 ? 1.35 : 1.); vec3 semen = vec3(.37, .355, .33) * mix(vec3(1.), paint, .85) * (.72 + .5 * noise);
          if (jb < .4) { wall = semen; float smb = 1. - smoothstep(.012, .02 + fwUv.y, abs(fract(yb / 1.25 + rnd) - .5) * 1.25); wall *= 1. - .16 * smb * nearK; }
          else if (jb < .66) { bataK = true; vec2 b = uv / vec2(.21, .068); b.x += .5 * mod(floor(b.y), 2.); vec2 bf = fract(b), be = min(bf, 1. - bf) * vec2(.21, .068); float jh = smoothstep(.015, .06, max(fwUv.x, fwUv.y)), nat = mix(1. - smoothstep(.004, .007 + max(fwUv.x, fwUv.y), min(be.x, be.y)), .2, jh);
            vec3 bt = mix(vec3(.34, .15, .09), vec3(.47, .25, .16), mix(bldHash(floor(b) + rnd), .5, jh)) * (.7 + .55 * noise) * mix(vec3(1.), paint, .4); bt = mix(bt, vec3(.38, .36, .33), nat); float kolom = 1. - smoothstep(.075, .08 + fwUv.x, abs(fract(ux / 3.4 + .5) - .5) * 3.4), balok = 1. - smoothstep(.09, .095 + fwUv.y, abs(fract(yb / cell.y + .5) - .5) * cell.y); wall = mix(bt, semen, max(kolom, balok)); relB = .3 * nearK * (1. - jh) * (1. - max(kolom, balok)) * vec2(be.x < .007 ? sign(bf.x - .5) : 0., be.y < .007 ? sign(bf.y - .5) : 0.); }
          else wall = mix(vec3(dot(wall, vec3(.3, .55, .15))), wall, .6) * .88; }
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
        vec3 pal = base; bool kantor = (S == 2 || S == 5 || S == 7) && !store; vec3 lampu = store ? mix(vec3(.62, .52, .36), mix(vec3(.8, .55, .3), vec3(.62, .66, .66), step(.5, one)), solo) : lampuJendela(id, fw, rnd * 91., kantor); float on = step(.02, dot(lampu, vec3(1.))) * (1. - smoothstep(.15, .5, uDay)), dayOn = step(.8, one) * .16;
        vec3 inner = solo > .02 && nearK > .01 ? room(uv + vec2(0., .4), store ? vec2(5.2, cell.y) : vec2(kantor ? cell.x * 8. : max(cell.x * 2., 3.4), cell.y), vt, rnd * 31., on + dayOn, store ? S == 1 ? 2 : 1 : kantor ? 1 : 0) : vec3(.07, .08, .085);
        float curtain = step(.62, bldHash(id + rnd * 7.)) * step(cf.x, .5 + .45 * one) * (S == 0 || S == 6 || S == 1 ? 1. : .5); inner = mix(inner, vec3(.5, .47, .4) * (.62 + .1 * sin(cf.x * cell.x * 38.) * nearK), curtain * .75 * float(!store));
        if (kantor) { float gy = 1. - ((cf.y - .5) / duty.y + .5), bl = bldHash(id + rnd * 13.), turun = bl > .5 ? (bl - .5) * 1.8 : 0.; if (gy < turun) inner = mix(inner, vec3(.5, .48, .43) * (on > .5 ? .55 : .5) * (.8 + .2 * step(.25, fract(cf.y * cell.y * 14.))), .9 * solo); } // krei turun sebagian
        inner = mix(vec3(.07, .08, .085), inner, nearK);
        vec3 glassC; float mirror = 0.;
        if (S == 2 && !store) { // tirai kaca: memantulkan langit, tiap panel sedikit beda miring; pita spandrel antarlantai
          float sp = mix(bldBoxPulse(g.y + .5, .24, fw.y), .24, lod.y); mirror = .52 - .2 * fract(rnd * 3.3); { float lp = dot(pal, vec3(.3, .55, .15)); tint = mix(vec3(lp), pal, .3) / max(lp, .1) * mix(.62, .95, smoothstep(.2, .55, lp)); }
          glassC = pal * (.13 + .1 * (one - .5) * solo) * mix(1., fract(rnd * 11.) > .5 ? .7 : 2.6, sp); mirror *= mix(1., .55, sp);
          if (fract(rnd * 21.) > .6) { float fin = mix(bldBoxPulse(ux / 6., .05, fwUv.x / 6.), .05, smoothstep(.3, .8, fwUv.x / 6.)); wall = mix(wall, vec3(.6), .5); win *= 1. - fin; }
          wall = pal * .3 + .05; pane = (vec2(one, bldHash(id + 5.)) - .5) * .022 * solo; glassC += inner * .3 * nearK * (1. - sp);
        } else { mirror = S == 5 || S == 7 ? .26 : S == 6 ? .16 : .1; glassC = mix(inner, vec3(.07, .085, .095), mirror * 1.6); pane = (vec2(one, bldHash(id + 5.)) - .5) * .02 * solo; }
        if (S == 7 && !store) { vec4 ph = fract(rnd * 7.31) > .5 ? texture2D(tF18, (uv + rnd * 53.) / vec2(19.2, 21.)) : texture2D(tF6, (uv + rnd * 53.) / vec2(42., 31.2)); float gm = clamp((1. - ph.a) * 2., 0., 1.); wall = ph.rgb * mix(vec3(1.), base / max(dot(base, vec3(.3, .55, .15)), .05), .7) * 1.5; win = gm * inside_; glassC = ph.rgb * .8; mirror = .24; }
        if (S == 6 && !store) { // apartemen: balkon berselang, pagar, unit AC
          float bay = step(.7, fract(floor(g.x) * .25 + .1)), rail = step(cf.y, .34) * step(.04, cf.y); float bal = bay * step(abs(cf.x - .5), .42) * inside_ * solo;
          wall = mix(wall, wall * .32, bal * step(.34, cf.y) * (1. - win)); wall = mix(wall, wall * (.75 + .25 * step(.35, fract(ux * 7.))), bal * rail);
          float ac = (1. - bay) * step(.45, one) * step(abs(cf.x - .5), .13) * step(.06, cf.y) * step(cf.y, .2) * solo; wall = mix(wall, vec3(.6) * (.7 + .3 * step(.4, fract(uv.y * 14.))), ac);
        }
        if (store) { // lobi kaca atau deret toko dengan papan nama
          float band_ = step(lobbyH - 1.1, yb);
          if (S == 1) { float tk = floor(ux / 5.2), no = floor(bldHash(vec2(tk, rnd)) * 40.); vec2 sp = vec2(1. - fract(ux / 5.2), (yb - lobbyH + 1.1) / 1.1); papan = band_ * step(.22, bldHash(vec2(tk, rnd * 3.))) * step(ux, 1500.) * step(abs(sp.x - .5), .475) * step(abs(sp.y - .5), .45); sp = clamp((sp - .5) / vec2(.95, .9) + .5, .004, .996); sgn = textureGrad(tPapan, vec2((mod(no, 2.) + sp.x) * .25, 1. - (floor(no * .5) + 1. - sp.y) * .05), dFdx(uv) / vec2(20.8, 22.), dFdy(uv) / vec2(20.8, 22.)).rgb; wall = mix(wall, sgn * .9, papan); float roll = step(.45, bldHash(vec2(tk, rnd * 5.))); win *= 1. - band_; tutup = roll; if (roll > .5) { mirror = 0.; /* pintu gulung: bilah baja melengkung tiap 9 cm, rel di kiri kanan, palang bawah, dan gembok */
              float by = yb * 11., bf = fract(by), jd = 1. - smoothstep(.25, .9, fwUv.y * 11.), hw = bldHash(vec2(tk, rnd * 9.)), rx = abs(cf.x - .5) * cell.x, sisi = duty.x * .5 * cell.x - rx; vec3 cr = hw < .5 ? vec3(.37, .38, .39) : hw < .66 ? vec3(.16, .25, .2) : hw < .82 ? vec3(.17, .22, .31) : vec3(.3, .25, .2);
              cr *= mix(.86, .62 + .42 * smoothstep(0., .22, bf) - .5 * smoothstep(.9, 1., bf), jd) * (.86 + .2 * bldHash(vec2(floor(by), tk))) * (.8 + .3 * bldNoise(uv * vec2(3., 1.1) + rnd * 20.)); pane = vec2(0., cos(bf * 3.14159) * .42 * jd);
              float bawah = 1. - step(.13, yb), rl = 1. - step(.06, sisi); cr = mix(cr, vec3(.13), max(bawah, rl) * nearK); pane *= 1. - max(bawah, rl); vec2 kn = vec2(rx, yb - .55); if (nearK > .3 && max(abs(kn.x) * .5, abs(kn.y)) < .045) { cr = vec3(.46, .4, .24); pane = kn * 6.; } glassC = cr; } }
          else { win *= 1. - band_; mirror = .12; }
        }
        vec2 rel = relB; float licin = 0.;
        if (S != 2) { // dinding yang menua: lelehan hujan dari atap dan ambang jendela, cipratan tanah, lumut, sambungan panel, relief plester, dan tempelan
          bool plester = S == 0 || S == 1 || S == 3 || S == 6; float usia = (.35 + .65 * fract(rnd * 5.7)) * (plester ? 1. : .5), jauh2 = 1. - smoothstep(.25, 1.2, max(fwUv.x, fwUv.y)), halus = bldNoise(vec2(ux * 11., yb * .5 + rnd * 9.)), alur = mix(.5, bldNoise(vec2(ux * 2.7 + rnd * 40., yb * .2)), jauh2) * .6 + mix(.5, halus, nearK) * .4;
          float leleh = smoothstep(.4, .78, alur) * exp(-(Hm - yb) * .28), dj = (.5 - .5 * duty.y - cf.y) * cell.y; if (!store) leleh += solo * step(0., dj) * smoothstep(duty.x * .5 + .05, duty.x * .5, abs(cf.x - .5)) * exp(-dj * 1.5) * smoothstep(.3, .75, halus) * nearK * .9;
          float ciprat = exp(-yb * 2.4) * smoothstep(.1, .6, mix(.5, bldNoise(vec2(ux * 2.3, yb * 3.)), nearK)), basahK = plester ? smoothstep(.5, .75, mix(.5, bldNoise(vec2(ux * .7 + 3., rnd * 60.)), jauh2)) * exp(-yb * 1.1) : 0.;
          wall *= mix(vec3(1.), vec3(.42, .4, .36), min(1., leleh) * usia * .75); wall = mix(wall, wall * vec3(.5, .44, .36), ciprat * usia * .75); wall = mix(wall, vec3(.055, .07, .032) * (.6 + .8 * noise), basahK * usia * .6);
          if (S == 5 || S == 7) { vec2 pn = uv / vec2(1.25, .95), pf = fract(pn), pj = min(pf, 1. - pf) * vec2(1.25, .95); wall *= .93 + .14 * mix(.5, bldHash(floor(pn) + rnd), nearK); float nat = 1. - smoothstep(.006, .010 + max(fwUv.x, fwUv.y), min(pj.x, pj.y)); wall *= 1. - .6 * nat * nearK; licin = S == 7 ? .4 : .28; if (nearK > .3) rel += .22 * nearK * vec2(pj.x < .018 ? sign(pf.x - .5) : 0., pj.y < .018 ? sign(pf.y - .5) : 0.); } // panel granit dan ACP
          if (S == 4) { float gl = ux * 31.4; rel.x += .5 * cos(gl) * nearK; wall *= 1. - .22 * nearK * smoothstep(.2, -1., sin(gl)); licin = .3; float krt = smoothstep(.62, .8, bldNoise(vec2(ux * .8, yb * .5) + rnd * 30.)) * smoothstep(.3, .7, halus); wall = mix(wall, vec3(.2, .09, .04), krt * .6 * nearK); } // seng gelombang berkarat
          float dkt = 1. - smoothstep(.004, .03, max(fwUv.x, fwUv.y)); if (dkt > .01) { vec2 q = uv * (plester ? .24 : .22) + rnd * 7.; float hh = .0035; vec3 Y = vec3(.3, .55, .15); float a0, a1, a2; if (plester) { a0 = dot(texture(tTembok, vec3(q, 0.)).rgb, Y); a1 = dot(texture(tTembok, vec3(q + vec2(hh, 0.), 0.)).rgb, Y); a2 = dot(texture(tTembok, vec3(q + vec2(0., hh), 0.)).rgb, Y); } else { a0 = dot(texture(tTembok, vec3(q, 1.)).rgb, Y); a1 = dot(texture(tTembok, vec3(q + vec2(hh, 0.), 1.)).rgb, Y); a2 = dot(texture(tTembok, vec3(q + vec2(0., hh), 1.)).rgb, Y); }
            vec4 m = texture(tTembokN, vec3(q, plester ? 0. : 1.)); float kuat = S == 5 || S == 7 ? .4 : 1.; rel += (m.rg * 2. - 1.) * 1.2 * dkt * kuat; licin += ((plester ? .919 : .737) - m.b) * dkt; /* .919, .737 = kekasaran rata-rata peta */ wall *= 1. - .5 * clamp((a1 + a2 - 2. * a0) * 3., -.25, .5) * dkt;
            float dkh = 1. - smoothstep(.0012, .006, max(fwUv.x, fwUv.y)); if (dkh > .01) { q = uv * 1.61 + rnd * 3.; hh = .0022; if (plester) { a0 = dot(texture(tTembok, vec3(q, 0.)).rgb, Y); a1 = dot(texture(tTembok, vec3(q + vec2(hh, 0.), 0.)).rgb, Y); a2 = dot(texture(tTembok, vec3(q + vec2(0., hh), 0.)).rgb, Y); } else { a0 = dot(texture(tTembok, vec3(q, 1.)).rgb, Y); a1 = dot(texture(tTembok, vec3(q + vec2(hh, 0.), 1.)).rgb, Y); a2 = dot(texture(tTembok, vec3(q + vec2(0., hh), 1.)).rgb, Y); }
              rel += (texture(tTembokN, vec3(q, plester ? 0. : 1.)).rg * 2. - 1.) * .7 * dkh; wall *= mix(1., clamp(a0 / (plester ? .375 : .234), .6, 1.4), .6 * dkh); } } // relief dan celah plester dari teksturnya; dari sangat dekat ditambah butiran yang lebih halus
          if (plester && max(fwUv.x, fwUv.y) < .12) { vec2 dx = dFdx(uv), dy = dFdy(uv), kn = floor(uv / vec2(4.1, 3.3)), sz = vec2(2.2 + 1.2 * bldHash(kn + rnd)); float hn = bldHash(kn * 1.3 + rnd * 53.), jenis = 24. + floor(bldHash(kn + rnd * 19.) * 8.); vec2 pus = (kn + .5) * vec2(4.1, 3.3) + (vec2(bldHash(kn + 4.), bldHash(kn + 6.)) - .5) * vec2(.7, .1); if (jenis > 25.5 && jenis < 27.5) { pus.y = sz.y * .5; if (kn.y > .5) hn = 9.; }
            if (hn < .5 * usia && !(bataK && jenis < 27.5)) { vec4 n = tempel(jenis, (uv - pus) / sz + .5, dx / sz, dy / sz); wall = mix(wall, n.rgb * (jenis == 30. ? .5 + dot(wall, vec3(.5)) : 1.), n.a * (jenis < 27.5 ? .75 : .9)); }
            if (yb < 3.1 && S != 3) { float k = floor(ux / 2.9), h1 = bldHash(vec2(k, rnd * 77.)), h2 = bldHash(vec2(k + 5., rnd * 31.)); if (h1 < (store ? .34 : .3)) { float n = floor(h2 * 24.), w = n < 7.5 ? .5 : n < 11.5 ? 1.1 : n < 17.5 ? 1.9 : n < 19.5 ? .75 : n > 22.5 ? 1.6 : .55; vec2 c = vec2((k + .5) * 2.9 + (h1 * 3. - .5) * (2.6 - w), n > 22.5 ? .8 : n < 17.5 && n > 11.5 ? 1.15 : 1.35 + .5 * fract(h2 * 77.));
              vec4 d = tempel(n, (uv - c) / w + .5, dx / w, dy / w); wall = mix(wall, d.rgb * .85, d.a * (1. - papan)); if (tutup > .5) glassC = mix(glassC, d.rgb * .85, d.a * step(yb, lobbyH - 1.2)); } } }
        }
        pane = mix(rel, pane, smoothstep(.3, .7, win));
        glassC *= 1. - .5 * sill * float(S != 2); diffuseColor.rgb = mix(wall, glassC, win); kaca = win * mirror; rough = mix((S == 2 ? .35 : .86) - licin, mix(.07 + .1 * (1. - nearK), .5, tutup), win);
glow = lampu * mix(1., .55 + .9 * cf.y, solo) * mix(vec3(1.), inner * 1.5, solo * nearK * .85) * win * (1. - tutup) * (1. - smoothstep(.15, .55, uDay)); // lampu dalam: hangat di rumah, sebagian putih di kantor; terangnya mengikuti isi ruangan
        if (Hm > 60. && uDay < .5 && (S == 2 || S == 5 || S == 7)) { // lampu mahkota dan garis LED menara, tiap menara berbeda
          float mal = 1. - smoothstep(.15, .5, uDay), md = bldHash(vec2(rnd, 3.)); vec3 lw = md < .42 ? vec3(.95, .95, .9) : md < .64 ? vec3(1., .72, .38) : md < .8 ? vec3(.3, .55, 1.) : md < .9 ? vec3(.95, .3, .55) : vec3(.35, .9, .6);
          if (fract(rnd * 41.) > .45) glow += lw * mal * .55 * exp(-(Hm - yb) * .3) * (.5 + .5 * (1. - win)); float gr = fract(rnd * 67.); if (gr > .74) glow += lw * mal * 1.5 * mix(bldBoxPulse(ux / 12., .016, fwUv.x / 12.), .016, smoothstep(.3, .8, fwUv.x / 12.)); else if (gr > .6) glow += lw * mal * 1.3 * mix(bldBoxPulse(g.y * .2, .02, fw.y * .2), .02, smoothstep(.3, .8, fw.y * .2)); }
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
        vec3 bt = mix(vec3(.33, .31, .29), vec3(.36, .2, .14), step(.84, pg.z)) * (.55 + .7 * pg.z) * (texture(tTembok, vec3(q * .35, 1.)).g / .237) * mix(.75, 1.15, db);
        diffuseColor.rgb = mix(diffuseColor.rgb, bt * (1. - .8 * celah), at); bara = (1. - smoothstep(.01, .07, pg.w)) * smoothstep(.6, .8, db + .12 * vD.b) * at; float jh = smoothstep(.08, .5, fwidth(q.x) + fwidth(q.y)); bara = mix(bara, .05 * smoothstep(.5, .8, db) * at, jh); }
      diffuseColor.rgb *= 1. - .6 * vD.b * smoothstep(.2, .7, bldNoise(vWp.xz * .22 + 5.) + .3 * kk);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(rough, .9, kk); if (uDekalN > 0) dekalK(vWp, diffuseColor.rgb, roughnessFactor, totalEmissiveRadiance);')
    .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + DEKAL_GLSL)
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = metal * (1. - kk);')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nkilapK *= 1. - step(.01, kaca);') // kacanya sudah memantulkan sendiri di bawah ini; pantulan layar (WaterPass) hanya membuatnya muncul saat didekati
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 b = vB.y >= 0. ? vec3(-vWn.z, 0., vWn.x) * pane.x + vec3(0., pane.y, 0.) : roofN * .8; if (kk > .02) b = mix(b, vB.y >= 0. ? vec3(pg.x, pg.y, pg.y) * .5 : vec3(pg.x, 0., pg.y) * 1.5, smoothstep(.1, .6, kk)); normal = normalize(normal + (viewMatrix * vec4(b, 0.)).xyz); }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (kaca > .01 && kk < .98) { // kaca memantulkan langit dan gedung yang benar-benar ada di seberangnya (sinar pantul ditelusuri di peta tinggi kota)
        vec3 wn = normalize((vec4(normal, 0.) * viewMatrix).xyz), rv = vWp - cameraPosition; float jk = length(rv); rv /= jk; vec3 rd = reflect(rv, wn); float hz = max(length(rd.xz), .05), te = rd.y / hz, sk = .06, dk = 700.; vec2 dh = rd.xz / hz;
        if (uKota.w > 0. && jk < 1100.) { sk = -9.; for (int i = 0; i < 8; i++) { float d = 7. * pow(1.8, float(i)); vec2 q = (vWp.xz + vWn.xz * 3. + dh * d - uKota.xy) * uKota.z; if (abs(q.x - .5) > .49 || abs(q.y - .5) > .49) break; float m = (textureLod(tKota, q, 0.).a - vWp.y) / d; if (m > sk) { sk = m; if (te < m) { float a = d / 1.8, b = d; for (int j = 0; j < 4; j++) { float c = (a + b) * .5; if (textureLod(tKota, (vWp.xz + vWn.xz * 3. + dh * c - uKota.xy) * uKota.z, 0.).a - vWp.y > te * c) b = c; else a = c; } dk = b; break; } } } /* jarak kenanya dirapatkan, supaya gambar gedungnya tidak melompat antarlangkah saat kamera bergerak */ sk = max(sk, .03); }
        vec3 sd = fogSun(fogDensity), hor = airSky(normalize(vec3(rd.x, .1, rd.z))), up = airSky(vec3(rd.x, max(rd.y, 0.), rd.z)) * (.88 + .3 * bldNoise(rd.xz * 3. / (rd.y + .35)));
        float yh = vWp.y + te * dk, ff = 1. - smoothstep(.12, .45, (jk + dk) * .0004), kena = smoothstep(-.1, .5, -dot(dh, sd.xz)) * smoothstep(.0, .25, sd.y), uh = dot(vWp.xz + dh * dk, vec2(-dh.y, dh.x)); vec2 kt = vec2(uh / 3.4, yh / 3.8); float jd = mix(.72, step(.42, fract(kt.y)) * (.55 + .45 * step(.3, fract(kt.x))), ff);
        vec3 dn = hor * (.16 + .5 * kena) * mix(.72, 1.12, jd) * (.75 + .5 * bldHash(floor(vec2(uh, dk) / 23.))) + vec3(.34, .24, .13) * step(.72, bldHash(floor(kt) + 3.)) * ff * (1. - smoothstep(.15, .5, uDay)); if (yh < 1.5) dn = hor * .2;
        float cs = 1. - abs(dot(rv, wn)), fr = kaca + (win - kaca) * cs * cs * cs * cs * cs; vec3 pt = mix(dn, up, smoothstep(sk - .004, sk + .012, te)); float kt_ = 0.; if (uMir.w > 0. && dot(vWn.xz, uMir.xy) > .99 && abs(dot(vWp.xz, uMir.xy) - uMir.z) < .6) { vec4 h = vpMir * vec4(vWp + (wn - vWn) * 2., 1.); vec2 um = h.xy / h.w * .5 + .5, tp = smoothstep(vec2(0.), vec2(.03), um) * smoothstep(vec2(0.), vec2(.03), 1. - um); vec4 m = texture2D(tMir, um); kt_ = smoothstep(.1, .4, m.a) * uMir.w * tp.x * tp.y; pt = mix(pt, m.rgb, kt_); } /* orang, kendaraan, pohon, dan karakter: adegan yang dicerminkan ke dinding ini (probe.js) */
        totalEmissiveRadiance += pt * mix(tint, vec3(1.), cs * cs * cs) * min(1., fr * (1. + .7 * kt_)) * (1. - kk); }
totalEmissiveRadiance += glow * (1. - kk) + vec3(2.6, .5, .08) * vD.b * bara * (.7 + .3 * sin(uTime * 2.3 + pg.z * 40.)) * 1.6;`);
};
