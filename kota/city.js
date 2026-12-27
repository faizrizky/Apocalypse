// Peta kedua: Jakarta Pusat dari data OpenStreetMap (ekstrak peta: github.com/alexandephilia/JakSim, MIT; data asli ODbL).
// Hanya geometrinya yang dipakai (denah gedung, tinggi, jalan, sungai, taman, pohon, elevasi); semua penyajian dibuat sendiri di sini.
// Dunia digeser supaya pusat irisan peta ada di (0, 0). File data dibuat oleh scripts/osm-city.mjs.
import { betulkanJpo } from './jpo.js';
import { potongPagar } from './lega.js';
import { mulaiTutup, tambahTutup, selesaiTutup, matikanTutup, tertutup, JANGKAU } from './tutup.js';
import { keTarget } from '../inti/panas.js';
import { gabungPetak } from '../inti/hemat.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundShader } from '../inti/world.js';
import { makeBayangan } from './bayangan.js';
import { SKY } from '../inti/atmosphere.js';
import { RUMPUT as HELAI, SERPIH_GLSL } from '../inti/permukaan.js';
import { PATUNG_KOTA } from './patung.js';
import { ST, IDK, PAL, KNOWN, facadeShader, SEL as KACA, petakDinding, papanToko } from './facade.js';
import { petakAtap } from './atap.js';
import { makeRoads, paint } from './roads.js';
import { makeTrotoar, baca, diDalam, PETAK } from './trotoar.js';
import { petakHalaman } from './halaman.js';
import { makeLahan, pelataranGerbang, MODEL_LAHAN, KOLAM, RUMPUT, SEMAK, MAKAM } from './lahan.js';
import { makeTaman, MODEL_TAMAN, AIR_MENARI, gabung, siapkan as siapkanTaman, lukis } from './taman.js';
import { makeJalanan, MODEL_JALAN } from './jalanan.js';
import { makeReklame, muatReklame } from './reklame.js';
import { makeGrafiti, muatGrafiti } from './grafiti.js';
import { diLapangan, makeLapangan } from './lapangan.js';
import { DENAH_HALTE, makePapanHalte } from './halte.js';
import { ciri, pohonJalan } from './ciri.js';
import { makeTol, MODEL_TOL } from './tol.js';
import { bacaNegara, gabungGedung, isiNegara } from './negara.js';
import { makePerusahaan, MODEL_PT, RUPA_PT, HAPUS_PT } from './perusahaan.js';
import { makeWater } from './water.js';
import { makeAirMancur } from './airmancur.js';
import { covered, PLACES } from './tempat.js';
import { HP, Q } from '../inti/kualitas.js';
import { makeRails } from './kereta.js';
import { muatPetak, muatRakit, bahanRakit } from './stasiun.js';
import { makeTrees, loadTreeModels, SARING } from './trees.js';
import { RUSAK, RUSAK_GLSL, rusak, robohkan, amblaskan, lubangi, bayangRoboh, bayangAmbruk } from './rusak.js';
import { potongTanah, kenaLubang } from './gerbang.js';
import { koridor } from './underpass.js';

const { clamp, smoothstep } = THREE.MathUtils;
const K = 1; // satuan dunia per meter nyata: karakter permainan tingginya 1,96 satuan, jadi kota 1:1
const TILE = 150, STEP = 15, DW = 256, CELL = 24;
let angkat = 1, ringan = 1; const JARAK = () => Q.jarak * angkat * ringan; // terbang: makin tinggi makin jauh benda rinci digambar, karena tidak ada gedung yang menghalangi pandangan
const DRAW = { buildings: 760, roads: 560, ground: 1600, trees: 500, props: 330, skyline: 2600 }; // jarak gambar: di luar ini tidak dikirim ke GPU sama sekali; kabut kota sudah menelannya
const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

// jenis bangunan -> gaya: 0 rumah, 1 menengah, 2 menara kaca, 3 sipil/ibadah, 4 gudang/industri
const CIVIC = new Set(['mosque', 'church', 'school', 'hospital', 'government_office', 'governor_office', 'townhall', 'museum', 'university', 'kindergarten', 'police', 'fire_station', 'train_station', 'sports_centre', 'subdistrict_office', 'clinic', 'embassy', 'public', 'military']);
const INDUSTRIAL = new Set(['warehouse', 'power_substation', 'pumping_station', 'service', 'parking', 'transportation', 'roof', 'marketplace']);
const HOME = new Set(['apartments', 'residential', 'dormitory', 'house']), SHOP = new Set(['retail', 'commercial', 'bank', 'supermarket', 'restaurant']);

async function readJson(url) {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  return JSON.parse(new TextDecoder().decode(buf)); // server sudah membuka gzip sendiri
}
const readBiner = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); const buf = new Uint8Array(await r.arrayBuffer()); return buf[0] === 0x1f && buf[1] === 0x8b ? new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : buf; };
const frame = () => new Promise(r => requestAnimationFrame(r));

// bongkahan beton pecah: balok yang sudut dan rusuknya gompal
const bongkah = () => { const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, h = (x, y, z, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.3) * 43758.5453; return v - Math.floor(v) - .5; }; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.abs(x) + Math.abs(y) + Math.abs(z), k = n > 1.4 ? .74 : n > .9 ? .9 : 1.02; p.setXYZ(i, x * k + h(x, y, z, 1) * .2, y * k + h(x, y, z, 2) * .2, z * k + h(x, y, z, 3) * .2); } return g; };
// kolam yang di OSM hampir lingkaran memang lingkaran: titiknya dirapatkan supaya tepinya tidak bersegi (aturan yang sama di scripts/trotoar.py)
export const bundarkan = (A, U) => { const c = [], o = [0], bundar = []; for (let i = 0; i < A.t.length; i++) { const r = A.c.slice(A.o[i], A.o[i + 1]), n = r.length / 2; let L = 0, S = 0, X = 0, Z = 0; if (A.t[i] === 2) for (let k = 0, j = n - 1; k < n; j = k++) { const x0 = r[j * 2] / U, z0 = r[j * 2 + 1] / U, x1 = r[k * 2] / U, z1 = r[k * 2 + 1] / U, f = x0 * z1 - x1 * z0; L += Math.hypot(x1 - x0, z1 - z0); S += f / 2; X += (x0 + x1) * f / 6; Z += (z0 + z1) * f / 6; }
    const a = Math.abs(S); if (a > 300 && 4 * Math.PI * a / L ** 2 > .965) { const R = Math.sqrt(a / Math.PI), x = X / S, z = Z / S; for (let k = 0; k < 96; k++) c.push((x + R * Math.cos(k / 96 * 6.2831853)) * U, (z + R * Math.sin(k / 96 * 6.2831853)) * U); bundar.push({ x: x * U, z: z * U, r: R }); } else c.push(...r); o.push(c.length); } return Object.assign(A, { c, o, bundar }); };

export async function loadCity({ url = './assets/city/city.json.gz', onProgress = () => {} } = {}) {
  const dasar = url.replace(/city\.json.*/, ''), [data, relData, luar, laa, jalanan, modelPt, dataTaman, petakTaman, binNegara, binSisi, dataHalte, dataReklame, dataGrafiti, binUmum, dataLahan, petakLahan, binHalaman] = await Promise.all([readJson(url), readJson(url.replace(/city\.json/, 'kereta.json')), muatPetak(dasar).catch(e => console.warn('petak stasiun tidak dimuat:', e)), muatRakit(dasar, ['tiang', 'balok', 'gantung', 'pendek', 'pipa', 'lengan'].map(n => 'laa_' + n)).catch(e => console.warn('listrik aliran atas tidak dimuat:', e)), muatRakit(dasar, [...MODEL_JALAN, ...MODEL_TOL, ...MODEL_TAMAN, ...MODEL_LAHAN, 'pg_besi', 'pg_tembok', 'pg_bata']).catch(e => console.warn('JPO dan halte tidak dimuat:', e)), muatRakit(dasar, MODEL_PT).catch(e => console.warn('logo dan mahkota gedung PT tidak dimuat:', e)), readJson(url.replace(/city\.json/, 'taman.json')).catch(e => console.warn('taman Monas tidak dimuat:', e)), readBiner(url.replace(/city\.json/, 'taman.bin')).then(baca).catch(() => null), readBiner(url.replace(/city\.json/, 'negara.bin')).catch(e => console.warn('gedung negara tidak dimuat:', e)), readBiner(url.replace(/city\.json/, 'sisi.bin')).catch(e => console.warn('sisi gedung tidak dimuat:', e)), readJson(url.replace(/city\.json/, 'halte.json')).catch(e => console.warn('data halte tidak dimuat:', e)), muatReklame(dasar).catch(e => console.warn('reklame tidak dimuat:', e)), muatGrafiti(dasar).catch(e => console.warn('grafiti tidak dimuat:', e)), readBiner(url.replace(/city\.json/, 'umum.bin')).catch(e => console.warn('gedung layanan umum tidak dimuat:', e)), readJson(url.replace(/city\.json/, 'lahan.json')).catch(e => console.warn('isi lahan tidak dimuat:', e)), readBiner(url.replace(/city\.json/, 'lahan.bin')).then(baca).catch(() => null), readBiner(url.replace(/city\.json/, 'halaman.bin')).catch(e => console.warn('Lantai halaman tidak dimuat:', e))]); if (luar) luar.laa = laa;
  onProgress('Menata tanah kota…', 0.1);
  const HS = 2, U = data.u * HS, [SX0, SZ0, SX1, SZ1] = data.slab.map(v => v / HS), /* koordinat data = 2 x meter nyata (ekstrak aslinya begitu): dibagi 2 supaya denah mendatar sama skalanya dengan tinggi gedung */ CX = (SX0 + SX1) / 2, CZ = (SZ0 + SZ1) / 2;
  const W = (SX1 - SX0) * K, H = (SZ1 - SZ0) * K, X0 = -W / 2, Z0 = -H / 2;
  const group = new THREE.Group();
  const wx = v => (v / U - CX) * K, wz = v => (v / U - CZ) * K; // koordinat data -> dunia
  bundarkan(data.a, U); const HI = data.a.bundar.map(b => ({ x: wx(b.x), z: wz(b.z), r: b.r * K })).find(b => data.art.some(a => /Selamat Datang/.test(a[2]) && Math.hypot(wx(a[0]) - b.x, wz(a[1]) - b.z) < b.r)) ?? null; // kolam Bundaran HI
  if (petakLahan) pelataranGerbang(petakLahan, relData.gate, m => wx(m * U), m => wz(m * U), X0, Z0);
  const LAHAN = dataLahan && petakLahan ? makeLahan({ petak: new Map([...petakLahan].map(([k, l]) => [k, l.slice()])), T: dataLahan, X: v => wx(v * U), Z: v => wz(v * U), X0, Z0 }) : null; if (LAHAN) { if (dataTaman) dataTaman.perabot.push(...dataLahan.perabot); const B = data.bar; for (const p of dataLahan.proyek) { for (const [x, z] of p) B.c.push(x * U, z * U); B.o.push(B.c.length); B.k.push(4); B.h.push(2.4); } }
  const TAMAN = dataTaman && petakTaman ? makeTaman({ T: dataTaman, wx, wz, U }) : null; if (TAMAN) siapkanTaman(data, dataTaman, U);
  betulkanJpo(data.r, U);
  data.bar = potongPagar(data.bar, data.r, U); // pagar dan tembok tidak memotong badan jalan

  // ---- tanah: elevasi DEM (sel ±235 m), dihaluskan ----
  const dem = data.dem, elev = dem.elevDm, lowest = dem.minASL;
  const demAt = (i, j) => elev[clamp(j, 0, dem.h - 1) * dem.w + clamp(i, 0, dem.w - 1)] / 10;
  const [DX0, DZ0, DX1, DZ1] = dem.slab.map(v => v / HS);
  const ground = (x, z) => {
    const u = clamp((x / K + CX - DX0) / (DX1 - DX0), 0, 1) * (dem.w - 1), v = clamp((z / K + CZ - DZ0) / (DZ1 - DZ0), 0, 1) * (dem.h - 1), i = Math.min(Math.floor(u), dem.w - 2), j = Math.min(Math.floor(v), dem.h - 2);
    const fu = smoothstep(u - i, 0, 1), fv = smoothstep(v - j, 0, 1);
    return (demAt(i, j) * (1 - fu) * (1 - fv) + demAt(i + 1, j) * fu * (1 - fv) + demAt(i, j + 1) * (1 - fu) * fv + demAt(i + 1, j + 1) * fu * fv - lowest) * K * 0.5; // lereng dilunakkan agar truk tidak terlalu miring
  };

  // ---- peta penutup lahan (taman, air, lapangan) dilukis di kanvas 4,6 m/piksel, dibaca shader tanah ----
  const PX = Math.max(4.6, Math.max(W, H) / 4000), LW = Math.ceil(W / PX), LH = Math.ceil(H / PX), canvas = document.createElement('canvas'); canvas.width = LW; canvas.height = LH;
  const g2 = canvas.getContext('2d'), toPx = (x, z) => [(x - X0) / PX, (z - Z0) / PX];
  const LAND = ['rgba(86,112,58,1)', 'rgba(130,126,108,1)', 'rgba(52,82,92,1)', 'rgba(150,144,130,1)'];
  const LU = data.lu, LUC = ['rgba(150,142,128,.5)', 'rgba(166,150,128,.5)', 'rgba(150,150,154,.5)', 'rgba(128,128,132,.55)', 'rgba(112,128,92,.6)', 'rgba(104,128,96,.6)', 'rgba(140,130,118,.5)', 'rgba(120,134,100,.55)', 'rgba(158,146,124,.5)', 'rgba(138,138,134,.5)'];
  for (let i = 0; i < LU.t.length; i++) { // tata guna lahan: tint halus di bawah jalan dan taman
    g2.fillStyle = LUC[LU.t[i] % LUC.length]; g2.beginPath();
    for (let k = LU.o[i]; k < LU.o[i + 1]; k += 2) { const [px, pz] = toPx(wx(LU.c[k]), wz(LU.c[k + 1])); k === LU.o[i] ? g2.moveTo(px, pz) : g2.lineTo(px, pz); }
    g2.closePath(); g2.fill();
  }
  for (const pass of [3, 1, 0, 2]) for (let i = 0; i < data.a.t.length; i++) {
    if (data.a.t[i] !== pass) continue;
    g2.fillStyle = LAND[pass]; g2.beginPath();
    for (let k = data.a.o[i]; k < data.a.o[i + 1]; k += 2) { const [px, pz] = toPx(wx(data.a.c[k]), wz(data.a.c[k + 1])); k === data.a.o[i] ? g2.moveTo(px, pz) : g2.lineTo(px, pz); }
    g2.closePath(); if (pass === 2) { g2.strokeStyle = LAND[0]; g2.lineJoin = 'round'; g2.lineWidth = 18 * K / PX; g2.stroke(); } g2.fill(); // tepi air berumput
  }
  if (LAHAN) lukis(g2, petakLahan, toPx, X0, Z0, PETAK);
  if (TAMAN) { lukis(g2, petakTaman, toPx, X0, Z0, PETAK); g2.fillStyle = LAND[2]; g2.beginPath(); for (let i = 0; i < data.a.t.length; i++) if (data.a.t[i] === 2) for (let k = data.a.o[i]; k < data.a.o[i + 1]; k += 2) g2[k === data.a.o[i] ? 'moveTo' : 'lineTo'](...toPx(wx(data.a.c[k]), wz(data.a.c[k + 1]))); g2.fill(); }
  g2.fillStyle = LAND[2]; for (let i = 0; i < data.fount.length; i += 2) { const [px, pz] = toPx(wx(data.fount[i]), wz(data.fount[i + 1])); g2.beginPath(); g2.arc(px, pz, 4 * K / PX, 0, 6.2832); g2.fill(); } // air mancur
  g2.strokeStyle = LAND[0]; g2.lineJoin = g2.lineCap = 'round'; // bantaran berumput; airnya sendiri di water.js
  for (let i = 0; i < data.w.w.length; i++) { g2.lineWidth = Math.max(1, (data.w.w[i] + 7) * K / PX); g2.beginPath(); for (let k = data.w.o[i]; k < data.w.o[i + 1]; k += 2) { const [px, pz] = toPx(wx(data.w.c[k]), wz(data.w.c[k + 1])); k === data.w.o[i] ? g2.moveTo(px, pz) : g2.lineTo(px, pz); } g2.stroke(); }
  // jalur hijau dan median jalan protokol: di bawah aspal dan trotoar, jadi hanya tampak di sela-selanya
  g2.strokeStyle = LAND[0]; for (let i = 0; i < data.r.k.length; i++) { if (data.r.k[i] < 1 || data.r.k[i] > 2) continue; g2.lineWidth = (data.r.w[i] + 15) * K / PX; g2.beginPath(); for (let k = data.r.o[i]; k < data.r.o[i + 1]; k += 2) { const [px, pz] = toPx(wx(data.r.c[k]), wz(data.r.c[k + 1])); k === data.r.o[i] ? g2.moveTo(px, pz) : g2.lineTo(px, pz); } g2.stroke(); }
  { const p = PLACES.find(p => p.file === 'fatahillah'), c = Math.cos(p.rot), s = Math.sin(p.rot); g2.fillStyle = 'rgba(156,138,124,1)'; g2.beginPath(); for (const [u, v] of [[-46, -122], [46, -122], [46, -40], [-46, -40]]) g2.lineTo(...toPx(wx((p.x + u * c + v * s) * U), wz((p.z - u * s + v * c) * U))); g2.closePath(); g2.fill(); } // Lapangan Fatahillah: pelataran batu, bukan tanah
  const kosong = new Uint8Array(LW * LH); // bukan taman, lapangan, parkir, atau air
  const hijau = (() => { const d = g2.getImageData(0, 0, LW, LH).data, m = new Uint8Array(LW * LH); for (let i = 0; i < m.length; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; m[i] = d[i * 4 + 3] > 200 && g > r * 1.1 && g > b * 1.2 ? 1 : 0; kosong[i] = d[i * 4 + 3] < 158 ? 1 : 0; } return (x, z) => { const u = (x - X0) / PX - .5, v = (z - Z0) / PX - .5, i = Math.floor(u), j = Math.floor(v); return i >= 0 && j >= 0 && i < LW - 1 && j < LH - 1 && m[j * LW + i] + m[j * LW + i + 1] + m[(j + 1) * LW + i] + m[(j + 1) * LW + i + 1] === 4; }; })(); // keempat piksel hijau: tidak melewati tepi rumput
  const landTex = new THREE.CanvasTexture(canvas); landTex.flipY = false; landTex.colorSpace = THREE.SRGBColorSpace; landTex.generateMipmaps = true; landTex.minFilter = THREE.LinearMipmapLinearFilter; landTex.anisotropy = 4;
  // jalan jauh: merah = aspal (ruas jalannya sendiri hanya digambar sampai 560 m), hijau = terang lampu jalannya pada malam hari
  const cJ = document.createElement('canvas'); cJ.width = LW; cJ.height = LH; const g3 = cJ.getContext('2d'); g3.fillStyle = '#000'; g3.fillRect(0, 0, LW, LH); g3.lineJoin = g3.lineCap = 'round'; g3.globalCompositeOperation = 'lighten';
  for (let i = 0; i < data.r.k.length; i++) { const k = data.r.k[i]; if (k > 6) continue; g3.strokeStyle = `rgb(255,${[255, 255, 235, 190, 130, 80, 50][k]},0)`; g3.lineWidth = Math.max(1, data.r.w[i] * K / PX); g3.beginPath(); for (let q = data.r.o[i]; q < data.r.o[i + 1]; q += 2) { const [px, pz] = toPx(wx(data.r.c[q]), wz(data.r.c[q + 1])); q === data.r.o[i] ? g3.moveTo(px, pz) : g3.lineTo(px, pz); } g3.stroke(); }
  const tJalan = new THREE.CanvasTexture(cJ); tJalan.flipY = false; tJalan.generateMipmaps = true; tJalan.minFilter = THREE.LinearMipmapLinearFilter; tJalan.anisotropy = 4;
  // atlas tanah (rumput, rumput gelap, tanah berlumut, tanah kering): 4 petak 512 px tersusun ke bawah; dari repo JakSim (MIT), lihat CREDITS.md
  const atlas = await new Promise(r => new THREE.TextureLoader().load(url.replace(/city\.json\.gz.*$/, 'ground_albedo.webp'), r, undefined, () => r(null)));
  if (atlas) { atlas.flipY = false; atlas.wrapS = atlas.wrapT = THREE.RepeatWrapping; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; }
  const gdata = await new Promise(r => new THREE.TextureLoader().load(url.replace(/city\.json\.gz.*$/, 'ground_data.webp'), r, undefined, () => r(null))); // (arah permukaan x, y, celah) per petak, sama tata letaknya
  if (gdata) { gdata.flipY = false; gdata.wrapS = gdata.wrapT = THREE.RepeatWrapping; gdata.anisotropy = 4; gdata.generateMipmaps = true; gdata.minFilter = THREE.LinearMipmapLinearFilter; }
  // tekstur asli (Poly Haven, CC0): scripts/city-tex.py. mean = warna rata-ratanya (linear), dipakai kalau unduhan gagal supaya gedung tidak hitam
  const photo = async (name, mean, linear) => {
    const t = await new Promise(r => new THREE.TextureLoader().load(url.replace(/city\.json\.gz.*$/, `tex/${name}.webp`), r, undefined, () => { const c = new THREE.Color(...mean).convertLinearToSRGB(); if (linear) c.setRGB(...mean, THREE.LinearSRGBColorSpace); const d = new THREE.DataTexture(new Uint8Array([c.r * 255, c.g * 255, c.b * 255, 255]), 1, 1); d.needsUpdate = true; r(d); }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; return { value: t };
  };
  // beberapa foto ditumpuk jadi satu tekstur berlapis supaya hanya memakai satu slot di shader dinding
  const lapis = async (names, means, linear) => {
    const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(N * N * 4 * names.length);
    for (let i = 0; i < names.length; i++) {
      const im = await new THREE.ImageLoader().loadAsync(url.replace(/city\.json\.gz.*$/, `tex/${names[i]}.webp`)).catch(() => null);
      g.setTransform(1, 0, 0, -1, 0, N); // dibalik seperti TextureLoader (flipY)
      if (im) g.drawImage(im, 0, 0, N, N); else { const c = new THREE.Color(...means[i]).convertLinearToSRGB(); if (linear) c.setRGB(...means[i], THREE.LinearSRGBColorSpace); g.fillStyle = `rgb(${c.r * 255}, ${c.g * 255}, ${c.b * 255})`; g.fillRect(0, 0, N, N); }
      data.set(g.getImageData(0, 0, N, N).data, N * N * 4 * i);
    }
    const t = new THREE.DataArrayTexture(data, N, N, names.length);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.needsUpdate = true; return { value: t };
  };
  const [tTembok, tTembokN] = await Promise.all([lapis(['paint', 'concrete'], [[.407, .365, .35], [.266, .237, .161]]), lapis(['paint_n', 'concrete_n'], [[.5, .5, .919], [.5, .5, .737]], true)]);
  const [tAsphalt, tPave, tRoof, tF6, tF18, tConcrete, tZinc, tPaver, tAsphaltN, tPaverN, tRoofN, tHal, tBalas, tBalasN] = await Promise.all([
    photo('asphalt', [.104, .102, .09]), photo('pave', [.214, .176, .134]), photo('roof', [.299, .083, .025]), photo('facade006', [.2, .22, .22]), photo('facade018A', [.14, .11, .1]), photo('concrete', [.266, .237, .161]), photo('zinc', [.099, .098, .083]), photo('paver', [.169, .118, .081]),
    photo('asphalt_n', [.5, .5, .85], true), photo('paver_n', [.5, .5, .8], true), photo('roof_n', [.5, .5, 1], true), photo('halaman', [1, .3, .5], true), photo('balas', [.193, .184, .16]), photo('balas_n', [.5, .5, .8], true)]);
  const landUniforms = { uDay: SKY.day, tJalan: { value: tJalan }, tUtuh: { value: null }, uUtuh: { value: new THREE.Vector4() }, tPave, tHal, ...HELAI, tData: { value: gdata ?? atlas }, tAtlas: { value: atlas }, tLand: { value: landTex }, uLandO: { value: new THREE.Vector2(X0, Z0) }, uLandS: { value: new THREE.Vector2(W, H) } };
  await frame();

  // ---- tanah: petak 150 m, simpul tiap 15 m ----
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  groundMat.onBeforeCompile = sh => {
    groundShader(sh); Object.assign(sh.uniforms, landUniforms, RUSAK);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + RUSAK_GLSL).replace('transformed.y -= scar;', 'transformed.y -= max(scar, rusakD(rusakAt(position.xz)));');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uDay, uRum; vec3 lampuJ = vec3(0.); uniform vec4 uUtuh; uniform sampler2D tUtuh, tJalan, tLand, tAtlas, tData, tPave, tHal; uniform vec2 uLandO, uLandS; float gR = .95; vec2 rsN = vec2(0.); ${RUSAK_GLSL} ${SERPIH_GLSL}
vec3 atd(float t, vec2 p) { vec2 f = fract(p); return textureGrad(tData, vec2(f.x, (t + f.y) * .25), dFdx(p) * vec2(1., .25), dFdy(p) * vec2(1., .25)).rgb; }
vec3 atl(float t, vec2 p) { vec2 f = fract(p); return textureGrad(tAtlas, vec2(f.x, (t + f.y) * .25), dFdx(p) * vec2(1., .25), dFdy(p) * vec2(1., .25)).rgb; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 luv = (vGround.xz - uLandO) / uLandS; float dalam = step(0., min(min(luv.x, luv.y), min(1. - luv.x, 1. - luv.y))); luv = 1. - abs(1. - mod(luv, 2.)); vec4 lc = texture2D(tLand, luv); if (lc.a > .9 && lc.b > lc.r) lc.rgb = mix(vec3(.093, .162, .042), lc.rgb, smoothstep(240., 300., length(vGround - cameraPosition))); /* warna air hanya untuk kejauhan: dari dekat airnya dari water.js, dan piksel 4,6 m ini bocor ke luar dinding kali */ /* di luar data: kotanya dicerminkan, jadi Jakarta terlihat berlanjut sampai cakrawala */ vec3 flatC = lc.rgb * (.88 + .24 * fract(sin(dot(floor(vGround.xz * .5), vec2(12.9, 78.2))) * 43758.5));
  vec3 base = mix(diffuseColor.rgb, flatC, lc.a);
  float fade = 1. - smoothstep(40., 150., length(vGround.xz - cameraPosition.xz)); // jauh: warna rata (tanpa pengulangan pola)
  vec2 p = vGround.xz * 3.5;
  bool rinci = fade > .001; vec3 grass = vec3(0.), dirt = vec3(0.), detail = base; if (rinci) { grass = mix(atl(0., p / 7.), atl(1., p / 23.), .45); dirt = mix(atl(3., p / 9.), atl(2., p / 31.), .35); } // selusin cuplikan tekstur hanya untuk tanah yang dekat
  float isGrass = lc.a > .5 && lc.g > lc.r * 1.15 && lc.g > lc.b * 1.2 ? 1. : 0.;
  float dl = dot(dirt, vec3(.3, .55, .15));
  if (rinci) detail = mix(base * (.55 + 1.1 * dl), mix(base, grass * 1.15, .8), isGrass); if (isGrass > .5) { float k1 = gn(vGround.xz * .045) * .55 + gn(vGround.xz * .21 + 9.) * .3 + gn(vGround.xz * 1.3) * .15, l1 = dot(detail, vec3(.3, .55, .15)), l2 = dot(base, vec3(.3, .55, .15)); vec3 kering = vec3(1.17, 1.09, .68), subur = vec3(.78, .94, .5), wr = mix(subur, kering, smoothstep(.42, .72, k1)); detail = l1 * wr * (.52 + .66 * k1); base = l2 * wr * (.52 + .66 * k1); if (rinci) detail = mix(detail, dirt * .75, smoothstep(.66, .8, gn(vGround.xz * .13 + 21.) * .7 + gn(vGround.xz * .9) * .3) * .8); if (uRum > 0.) { float dR = length(vGround - cameraPosition); detail *= mix(1., .4 + .35 * gn(vGround.xz * 7.), 1. - smoothstep(uRum * .5, uRum, dR)); } } // rumput kota: belang, menguning, sebagian gundul; di bawah helai 3D tanahnya gelap
  if (rinci && isGrass < .5 && lc.b < lc.r * 1.15) detail = mix(base * .45, base * .45 * texture2D(tPave, p / 11.).rgb / vec3(.214, .176, .134), fade); // halaman diperkeras tidak seterang atap // halaman diperkeras (bukan air)
  float liar = 0.; if (isGrass < .5 && lc.b < lc.r * 1.15) { float a_ = gn(p / 46.) * .65 + gn(p / 11.) * .35, b_ = gn(p / 27. + 40.); float w_ = smoothstep(.4, .7, b_ * .6 + a_ * .25 + gn(p / 3.) * .15) * .85; liar = w_; detail *= .5 + .45 * a_; base *= .5 + .45 * a_; detail = mix(detail, grass * .8, w_); base = mix(base, vec3(.085, .1, .045), w_); } // halaman: noda dan petak rumput liar
  float lapang = isGrass < .5 && lc.a < .62 ? 1. - smoothstep(.15, 1.1, textureLod(tUtuh, (vGround.xz - uUtuh.xy) * uUtuh.zw, 2.3).r - vGround.y + (gn(vGround.xz * .12) - .5) * .9) : 0.; // tidak ada bangunan di sekitar: tanah merah dan rumput liar
  if (lapang > 0.) { vec2 w = vGround.xz; float k = gn(w * .07) * .5 + gn(w * .31 + 4.) * .3 + gn(w * 1.7) * .2, r = smoothstep(.3, .47, k); vec3 tm = vec3(.128, .1, .07) * (.72 + .55 * gn(w * .4 + 3.)), rl = vec3(.095, .105, .042) * (.7 + .7 * k); base = mix(base, mix(tm, rl, r * .85), lapang); if (rinci) detail = mix(detail, mix(tm * (.45 + 1.7 * dl), dot(grass, vec3(.3, .55, .15)) * vec3(1.02, 1.12, .5) * (.7 + .6 * k), r), lapang); }
  if (isGrass < .5 && fade > .01 && lapang < .99) { vec3 det0 = detail; // halaman semen: retak dan noda lumut (Poly Haven)
    vec2 w = vGround.xz; vec4 h1 = texture2D(tHal, w / 7.3); float rt = (1. - smoothstep(.12, .3, h1.r)) * smoothstep(.55, .72, gn(w * .06 + 17.)), nd = smoothstep(.35, .75, texture2D(tHal, w / 19. + .37).g) * smoothstep(.3, .6, gn(w * .11 + 5.)), hl = texture2D(tHal, w / 2.1).b;
    detail *= (.82 + .36 * hl) * (1. - .34 * rt); { vec2 nt = abs(fract(w / 3.) - .5) * 3., fn = max(fwidth(w), vec2(1e-3)); vec2 gs = smoothstep(vec2(1.49) - fn, vec2(1.5), nt); float sm = 1. - smoothstep(.15, .5, liar); detail *= 1. - .4 * sm * max(gs.x, gs.y) * smoothstep(.45, .1, max(fn.x, fn.y)); detail *= 1. + sm * .2 * (gh(floor(w / 3.)) - .5); } /* pelat cor 3 m dengan nat */ detail = mix(detail, detail * vec3(.55, .58, .5), nd * .7); float e = .012, dk = 1. - smoothstep(8., 26., length(w - cameraPosition.xz)); if (dk > .01 && rt > .01) rsN += dk * .5 * vec2(h1.r - texture2D(tHal, (w + vec2(e * 7., 0.)) / 7.3).r, h1.r - texture2D(tHal, (w + vec2(0., e * 7.)) / 7.3).r); detail = mix(detail, det0, lapang); }
  if (lc.a > .9 && lc.r > lc.g * 1.15) { float st = rinci ? dot(texture2D(tPave, p / 9.).rgb, vec3(.3, .55, .15)) / .18 : 1.; detail = vec3(.2, .19, .175) * st * (.85 + .3 * gn(p / 19.)); base = vec3(.19, .18, .165); }
  if (rinci) { vec3 gd = mix(isGrass > .5 ? atd(0., p / 7.) : atd(3., p / 9.), isGrass > .5 ? atd(1., p / 23.) : atd(2., p / 31.), .4); // arah permukaan dan celah petak tanah (scripts/tanah-foto.py)
  ${gdata ? `detail *= mix(.62, 1.14, gd.b); gR = .94; float dR = 1. - smoothstep(12., 45., length(vGround - cameraPosition)); rsN += (gd.rg - .5) * vec2(1., -1.) * dR * mix(.55, 1.1, isGrass);` : ''} }
  float jd = length(vGround - cameraPosition); if (jd > 280.) { // tanah jauh: jalan, atap rumah (dari peta tinggi kota), pohon, dan lampunya dilukis di sini karena bendanya sendiri tidak lagi digambar
    vec2 w = vGround.xz, jl = texture2D(tJalan, luv).rg; float mal = 1. - smoothstep(.15, .5, uDay), px = max(fwidth(w.x), fwidth(w.y)), hb = dalam > .5 ? max(0., texture2D(tUtuh, (w - uUtuh.xy) * uUtuh.zw).r - vGround.y) : 5. * (1. - isGrass) * (1. - jl.r) * step(.42, gn(w * .021)) * step(lc.b, lc.r * 1.15), atap = smoothstep(1., 2.6, hb) * smoothstep(540., 640., jd), kj = smoothstep(380., 440., jd);
    float ph = smoothstep(.5, .62, gn(w * .035) * .5 + gn(w * .11 + 3.) * .5) * smoothstep(400., 480., jd) * (1. - jl.r); base = mix(base, vec3(.045, .062, .028) * (.7 + .8 * gn(w * .3)), ph * .85);
    base = mix(base, vec3(.062, .06, .058) * (.8 + .4 * gn(w * .02)), jl.r * kj);
    if (atap > 0.) { vec2 c = floor(w / 11.); float h = gh(c), n = 1. - smoothstep(3., 9., px); vec3 a = h < .5 ? vec3(.29, .1, .048) : h < .78 ? vec3(.27, .25, .22) : h < .92 ? vec3(.2, .22, .23) : vec3(.1, .1, .11); base = mix(base, mix(vec3(.25, .16, .115), a * (.7 + .6 * gh(c + 5.)), n), atap); angkatK = hb * atap; }
    if (mal > 0.) { float k = gn(w * .06), hu = step(.42, gh(floor(w / 260.))); lampuJ = mix(vec3(1., .6, .26), vec3(.9, .88, .78), hu) * jl.g * jl.g * (.12 + 1.1 * k * k) * smoothstep(290., 350., jd) * .55;
      vec2 c = floor(w / 13.), t = (fract(w / 13.) - .2 - .6 * vec2(gh(c + 1.), gh(c + 2.))) * 13.; float h = gh(c + 3.), titik = step(.45, h) * exp(-dot(t, t) / 2.6) * 1.5; lampuJ += mix(vec3(1., .62, .3), vec3(.85, .9, 1.), step(.75, h)) * mix(titik, .04, smoothstep(2., 7., px)) * smoothstep(.4, 2., hb) * smoothstep(640., 720., jd); lampuJ *= mal; } }
  #ifdef TANAH_JAUH
  if (jd < 1250.) discard;
  #endif
  diffuseColor.rgb = mix(base, detail, fade * ${atlas ? '1.' : '0.'});
  if (rinci) { vec4 sp = serpih(vGround.xz, max(fwidth(vGround.x), fwidth(vGround.z)), isGrass > .5 ? .9 : .65); diffuseColor.rgb = mix(diffuseColor.rgb, sp.rgb, sp.a * fade); }
  vec4 rq = rusakAt(vGround.xz); float rD = rusakD(rq); if (rq.g + rD > .004) { // kawah: tanah dan bongkahan aspal, tepinya gosong
    vec2 w = vGround.xz; float e = .6; rsN = vec2(rusakD(rusakAt(w + vec2(e, 0.))) - rusakD(rusakAt(w - vec2(e, 0.))), rusakD(rusakAt(w + vec2(0., e))) - rusakD(rusakAt(w - vec2(0., e)))) / (2. * e);
    vec3 S = rsLempeng(w * 1.1 + .4 * vec2(gn(w * 2.), gn(w * 2. + 7.))); float bongkah = step(.52, S.y) * smoothstep(.03, .09, S.x);
    vec3 tanah = mix(vec3(.052, .036, .024), vec3(.15, .115, .08), gn(w * .9) * .6 + gn(w * 4.7) * .4), pecahan = vec3(.075, .073, .07) * (.7 + .9 * S.z); tanah = mix(tanah, pecahan, bongkah); rsN += bongkah * (S.yz - .5) * .9 + (vec2(gn(w * 5.), gn(w * 5. + 31.)) - .5) * .5;
    float buka = smoothstep(.02, .1, rD); if (isGrass < .5 && buka < 1.) { float g = smoothstep(.02, .8, rq.g); vec4 L = rsRetak(w, g); diffuseColor.rgb *= (1. - .8 * L.x * fade) * mix(1., .8 + .36 * L.y, g); } diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .45 * rq.g), tanah * (1. - .5 * rq.g * rq.g), buka); rsN *= buka; gR = mix(gR, .97, buka); } }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (rsN.x != 0. || rsN.y != 0.) normal = normalize(normal + (viewMatrix * vec4(rsN.x, 0., rsN.y, 0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = gR;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lampuJ;');
  };
  const EXTRA = 1600, GX0 = X0 - EXTRA, GZ0 = Z0 - EXTRA, GW = W + EXTRA * 2, GH = H + EXTRA * 2; // dataran melewati tepi peta; petak dibangun hanya saat kamera mendekat (dunia puluhan kilometer)
  const groundTiles = [], earth = new THREE.Color(0x8c877b), n3 = new THREE.Vector3();
  // petak tanah: simpul tiap 15 m di kejauhan; dekat pemain diganti versi halus (1,25 m) supaya parit Kamehameha, retakan gempa, dan kawah tampak benar
  const FINE = 1.25, FINE_NEAR = 120, FINE_KEEP = 260;
  const UB = koridor({ data, wx, wz, ground }), lubang = [...UB.kotak], lubangAir = [] /* alur sungai: hanya tanah yang dilubangi, trotoar dan jalan tetap */; // turunan underpass, lalu lubang tangga MRT (gerbang.js)
  const groundGeo = (tx, tz, step) => {
    const seg = Math.round(TILE / step), geo = new THREE.PlaneGeometry(TILE, TILE, seg, seg).rotateX(-Math.PI / 2).translate(GX0 + (tx + 0.5) * TILE, 0, GZ0 + (tz + 0.5) * TILE);
    const pos = geo.attributes.position, nor = geo.attributes.normal, col = new Float32Array(pos.count * 3);
    // versi halus: tinggi dihitung sekali per simpul (ditambah satu baris pinggir), normalnya dari selisih tetangga; lima kali lebih murah
    const M = seg + 3, x0 = GX0 + tx * TILE, z0 = GZ0 + tz * TILE, Y = step === FINE ? new Float32Array(M * M) : null; if (Y) for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) Y[b * M + a] = ground(x0 + (a - 1) * step, z0 + (b - 1) * step);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      if (Y) { const o = (Math.floor(i / (seg + 1)) + 1) * M + i % (seg + 1) + 1; pos.setY(i, Y[o]); n3.set(Y[o - 1] - Y[o + 1], 2 * step, Y[o - M] - Y[o + M]); } else { pos.setY(i, ground(x, z)); n3.set(ground(x - 1, z) - ground(x + 1, z), 2, ground(x, z - 1) - ground(x, z + 1)); }
      n3.normalize(); nor.setXYZ(i, n3.x, n3.y, n3.z);
      const sh = 0.92 + 0.16 * hash(Math.floor(x / 12) * 131 + Math.floor(z / 12)); col[i * 3] = earth.r * sh; col[i * 3 + 1] = earth.g * sh; col[i * 3 + 2] = earth.b * sh;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeBoundingSphere();
    const R = [...kenaLubang(geo, lubang), ...kenaLubang(geo, lubangAir)]; return R.length ? potongTanah(geo, R) : geo;
  };
  const NTX = Math.ceil(GW / TILE), NTZ = Math.ceil(GH / TILE), tileMap = new Set();
  const ensureTile = (tx, tz) => {
    if (tileMap.has(tx * 100003 + tz)) return false; tileMap.add(tx * 100003 + tz); if (tx < 0 || tz < 0 || tx >= NTX || tz >= NTZ) return false;
    const coarse = groundGeo(tx, tz, STEP), m = new THREE.Mesh(coarse, groundMat); m.receiveShadow = true; m.renderOrder = 2; m.userData = { tx, tz, coarse, fine: null };
    m.matrixAutoUpdate = false; group.add(m); groundTiles.push(m); return true;
  };
  const bukaTanah = (R, L = lubang) => { L.push(...R); for (const m of groundTiles) for (const k of ['coarse', 'fine']) { const g = m.userData[k]; if (!g || !kenaLubang(g, R).length) continue; const h = potongTanah(g, R); if (m.geometry === g) m.geometry = h; m.userData[k] = h; if (h !== g) g.dispose(); } };
  // petak tanah kasar yang jauh disatukan per blok 4×4 (600 m): bahannya sama, jadi satu panggilan gambar menggantikan sampai 16. Petak dekat tetap sendiri-sendiri (diganti versi halus)
  const blok = new Map();
  const buang = (k, b) => { group.remove(b.m); b.m.geometry.dispose(); blok.delete(k); };
  const gabungTanah = (cx, cz, seen) => {
    const isi = new Map();
    for (const t of groundTiles) { const c = t.userData.coarse.boundingSphere.center; if (t.geometry !== t.userData.coarse || Math.hypot(c.x - cx, c.z - cz) < FINE_KEEP + TILE) continue; const a = t.geometry.attributes, k = `${t.userData.tx >> 2},${t.userData.tz >> 2},${a.normal.array.constructor.name},${a.color.array.constructor.name}`; /* jenis data ikut kunci: sebagian petak sudah dipadatkan, dan yang beda jenis tidak bisa disatukan */ (isi.get(k) ?? isi.set(k, []).get(k)).push(t); }
    for (const [k, b] of blok) if (!isi.has(k)) buang(k, b);
    let jatah = 2;
    for (const [k, l] of isi) {
      let b = blok.get(k); const tanda = l.map(t => t.geometry.id).join();
      if (b && b.tanda !== tanda) { buang(k, b); b = null; }
      if (!b && jatah > 0 && l.length > 1) { const g = mergeGeometries(l.map(t => t.geometry)); if (g) { jatah--; g.computeBoundingSphere(); const m = new THREE.Mesh(g, groundMat); m.receiveShadow = true; m.renderOrder = 2; m.matrixAutoUpdate = false; group.add(m); blok.set(k, b = { m, tanda }); } }
      if (b) { for (const t of l) t.visible = false; b.m.visible = seen(b.m.geometry.boundingSphere, DRAW.ground); }
    }
  };
  const prefill = (px, pz, r) => { for (let tx = Math.floor((px - r - GX0) / TILE); tx <= Math.floor((px + r - GX0) / TILE); tx++) for (let tz = Math.floor((pz - r - GZ0) / TILE); tz <= Math.floor((pz + r - GZ0) / TILE); tz++) ensureTile(tx, tz); };
  // satu hamparan kasar sampai ujung kota: tanpa ini tanahnya habis di 1,6 km dan gedung jauh tampak melayang
  { const n = 100, g = new THREE.PlaneGeometry(GW, GH, Math.ceil(GW / n), Math.ceil(GH / n)).rotateX(-Math.PI / 2).translate(GX0 + GW / 2, 0, GZ0 + GH / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)) - 1.5); g.computeVertexNormals(); g.computeBoundingSphere(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).map((_, i) => [earth.r, earth.g, earth.b][i % 3]), 3));
    const m = groundMat.clone(); m.defines = { ...m.defines, TANAH_JAUH: '' }; m.onBeforeCompile = groundMat.onBeforeCompile; const h = new THREE.Mesh(g, m); h.renderOrder = 3; h.matrixAutoUpdate = false; group.add(h); }
  onProgress('Membangun gedung…', 0.3); await frame();

  // ---- gedung ----
  for (const [i, nm] of data.names) if (/^(Monumen Nasional|Masjid Istiqlal|Katedral Jakarta)$/.test(nm)) data.b.h[i] = 0.3; // denah landmark diratakan: bangunannya dipasang landmarks.js
  { const halte = new Set(data.names.filter(([, n]) => DENAH_HALTE.test(n)).map(([i]) => i)); for (let i = 0; i < data.b.h.length; i++) { let x = 0, z = 0, n = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = data.b.o[i]; k < data.b.o[i + 1]; k += 2, n++) { const a = data.b.c[k], b = data.b.c[k + 1]; x += a; z += b; x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); } if (covered(x / n / U, z / n / U) || halte.has(i)) data.b.h[i] = 0.3; } }
  const lewat = new Set(); // bekas denah stasiun: tidak lagi menahan siapa pun
  { // bangunan yang denahnya dilewati rel (atap peron, hanggar): diratakan, diganti stasiun di kereta.js
    const tracks = new Map(), kk = (x, z) => Math.floor(x / 20) * 65536 + Math.floor(z / 20); for (const c of relData.chains) for (let k = 0; k < c.p.length; k += 3) { const key = kk(c.p[k], c.p[k + 1]); (tracks.get(key) ?? tracks.set(key, []).get(key)).push([c.p[k], c.p[k + 1], c.p[k + 2]]); }
    const b = data.b; for (let i = 0; i < b.h.length; i++) { const r = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = b.o[i]; k < b.o[i + 1]; k += 2) { const x = b.c[k] / U, z = b.c[k + 1] / U; r.push(x, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } let hit = false;
      for (let gx = Math.floor(x0 / 20); gx <= Math.floor(x1 / 20) && !hit; gx++) for (let gz = Math.floor(z0 / 20); gz <= Math.floor(z1 / 20) && !hit; gz++) for (const [x, z, h] of tracks.get(gx * 65536 + gz) ?? []) { let c = false; for (let a = 0, d = r.length - 2; a < r.length; d = a, a += 2) if ((r[a + 1] > z) !== (r[d + 1] > z) && x < (r[d] - r[a]) * (z - r[a + 1]) / (r[d + 1] - r[a + 1]) + r[a]) c = !c; if (c && (b.h[i] > h - 2.5 || data.types[b.t[i]] === 'train_station')) { hit = true; break; } }
      if (hit) { b.h[i] = .3; lewat.add(i); } } }
  if (modelPt) for (const i of HAPUS_PT) data.b.h[i] = 0;
  const NG = gabungGedung(binNegara && bacaNegara(binNegara, data.b.h), binUmum && bacaNegara(binUmum, data.b.h), new Set(data.names.filter(([, n]) => DENAH_HALTE.test(n)).map(([i]) => i))); if (NG) { for (const i of NG.milik.keys()) data.b.h[i] = 0; for (const i in NG.tinggi) data.b.h[i] = NG.tinggi[i]; } // digambar sebagai model sendiri (landmarks.js)
  const B = data.b, N = B.h.length, bx = new Float32Array(N), bz = new Float32Array(N), brad = new Float32Array(N), bbase = new Float32Array(N), bcol = new Float32Array(N * 3), bstyle = new Uint8Array(N), rings = new Array(N), cur = new Float32Array(N), lean = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = []; for (let k = B.o[i]; k < B.o[i + 1]; k += 2) r.push(wx(B.c[k]), wz(B.c[k + 1])); { let L = 0; for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) L += r[b] * r[a + 1] - r[a] * r[b + 1]; if (L < 0) { const t = []; for (let k = r.length - 2; k >= 0; k -= 2) t.push(r[k], r[k + 1]); r.splice(0, r.length, ...t); } } /* arah putar sama, kalau tidak dindingnya menghadap ke dalam */ rings[i] = r;
    let sx = 0, sz = 0, low = Infinity; const n = r.length / 2;
    for (let k = 0; k < r.length; k += 2) { sx += r[k]; sz += r[k + 1]; low = Math.min(low, ground(r[k], r[k + 1])); }
    bx[i] = sx / n; bz[i] = sz / n; let rad = 0;
    for (let k = 0; k < r.length; k += 2) rad = Math.max(rad, Math.hypot(r[k] - bx[i], r[k + 1] - bz[i]));
    brad[i] = rad; bbase[i] = Math.min(low, ground(bx[i], bz[i])) - 0.3;
    const t = data.types[B.t[i]], h = B.h[i], q = hash(i + 17);
    bstyle[i] = CIVIC.has(t) ? ST.civic : INDUSTRIAL.has(t) ? ST.shed : HOME.has(t) && h >= 12 ? ST.flat
      : h >= 35 ? (t === 'hotel' ? (q < .5 ? ST.band : ST.flat) : t === '' ? (q < .35 ? ST.flat : q < .7 ? ST.glass : ST.band) : q < .55 ? ST.glass : q < .82 ? ST.band : ST.stone)
      : h >= 12 ? (t === 'office' || t === 'hotel' || q < .3 ? ST.band : ST.shop) : SHOP.has(t) || h >= 8.5 ? ST.shop : ST.house;
  }
  const tint = new THREE.Color();
  for (let i = 0; i < N; i++) {
    if (B.col[i]) { tint.setHex(B.col[i] - 1); bcol.set([tint.r, tint.g, tint.b], i * 3); } // tag building:colour
    else { const c = PAL[bstyle[i]][Math.floor(hash(i) * 6) % 6], sh = 0.88 + 0.24 * hash(i + 91); bcol.set([c[0] * sh, c[1] * sh, c[2] * sh], i * 3); }
  }
  const rows = Math.ceil(N / DW), bld = new Float32Array(DW * rows * 4), dmgData = new Uint8Array(DW * rows * 4);
  for (let i = 0; i < N; i++) { bld[i * 4] = bx[i]; bld[i * 4 + 1] = bz[i]; bld[i * 4 + 2] = bbase[i]; bld[i * 4 + 3] = B.h[i] * K; }
  const mkTex = (arr, type) => { const t = new THREE.DataTexture(arr, DW, rows, THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  const tBld = mkTex(bld, THREE.FloatType), tDmg = mkTex(dmgData, THREE.UnsignedByteType), uTime = { value: 0 };

  const wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.04 });
  wallMat.onBeforeCompile = sh => facadeShader(sh, { tBld: { value: tBld }, tDmg: { value: tDmg }, uTime, tTembok, tTembokN, tRoof, tRoofN, tZinc, tPave, tF6, tF18, tPapan: { value: papanToko(THREE) } }, DW, K);

  const tiles = new Map();
  for (let i = 0; i < N; i++) { const key = Math.floor((bx[i] - X0) / TILE) + ',' + Math.floor((bz[i] - Z0) / TILE); if (!tiles.has(key)) tiles.set(key, []); tiles.get(key).push(i); }
  // ---- grid ruang untuk pencarian cepat ----
  const grid = new Map(), cellKey = (cx, cz) => cx * 100003 + cz;
  for (let i = 0; i < N; i++) {
    for (let cx = Math.floor((bx[i] - brad[i]) / CELL); cx <= Math.floor((bx[i] + brad[i]) / CELL); cx++) for (let cz = Math.floor((bz[i] - brad[i]) / CELL); cz <= Math.floor((bz[i] + brad[i]) / CELL); cz++) {
      const k = cellKey(cx, cz); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i);
    }
  }
  const near = (x, z, r, fn) => {
    const seen = near.seen = (near.seen ?? 0) + 1;
    for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++) for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) {
      const a = grid.get(cellKey(cx, cz)); if (!a) continue;
      for (const i of a) { if (stamp[i] === seen) continue; stamp[i] = seen; fn(i); }
    }
  };
  const stamp = new Int32Array(N);

  const inside = (i, x, z) => { const r = rings[i]; let c = false; for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) if ((r[a + 1] > z) !== (r[b + 1] > z) && x < (r[b] - r[a]) * (z - r[a + 1]) / (r[b + 1] - r[a + 1]) + r[a]) c = !c; return c; };
  // menara yang dikenal: jenis dan warna aslinya, juga untuk bagian-bagian tanpa nama di dalam denahnya
  const named = new Set(data.names.map(([i]) => i)), slabs = new Map();
  for (const [i, nm] of data.names) { const k = KNOWN.find(([re]) => re.test(nm)); if (!k) continue; tint.setHex(k[2]);
    for (let j = 0; j < N; j++) if (j === i ? B.h[i] >= 12 : B.h[j] >= 20 && !named.has(j) && Math.abs(bx[j] - bx[i]) < brad[i] && Math.abs(bz[j] - bz[i]) < brad[i] && inside(i, bx[j], bz[j])) { bstyle[j] = ST[k[1]]; bcol.set([tint.r, tint.g, tint.b], j * 3); if (k[3] && B.h[j] >= 40) slabs.set(j, k[3]); }
  }
  for (const [i, [gaya, warna]] of Object.entries(RUPA_PT)) { tint.setHex(warna); bstyle[i] = ST[gaya]; bcol.set([tint.r, tint.g, tint.b], i * 3); }
  const PRS = modelPt && makePerusahaan({ M: modelPt, B, rings, dasar: i => bbase[i] + .3, cur, lean, near, inside }); if (PRS) group.add(PRS.akar);
  // jembatan gedung dan atap yang denahnya melintang di atas jalan: digantung, jalannya tetap terbuka di bawahnya
  const gantung = new Set(); { const R = data.r, T = data.types; for (let i = 0; i < R.k.length; i++) { if (R.k[i] > 6 || R.y[i]) continue; for (let q = R.o[i]; q + 3 < R.o[i + 1]; q += 2) { const x = wx(R.c[q]), z = wz(R.c[q + 1]), dx = wx(R.c[q + 2]) - x, dz = wz(R.c[q + 3]) - z, m = Math.ceil(Math.hypot(dx, dz) / 5) || 1; for (let k = 0; k <= m; k++) near(x + dx * k / m, z + dz * k / m, 1, b => { if (B.h[b] > .3 && !gantung.has(b) && /^(bridge|roof)$/.test(T[B.t[b]]) && inside(b, x + dx * k / m, z + dz * k / m)) gantung.add(b); }); } }
    for (const i of gantung) { B.h[i] = Math.max(B.h[i], 6.6); bld[i * 4 + 3] = B.h[i] * K; bstyle[i] = ST.band; lewat.add(i); } }
  const rata = i => B.h[i] <= .3, plaza = new Set(data.names.filter(([, n]) => /^(Monumen Nasional|Masjid Istiqlal|Katedral Jakarta)$/.test(n)).map(([i]) => i)); // denah yang diratakan tidak digambar dan tidak menahan siapa pun; hanya pelataran landmark yang tampak
  const sisiDinding = (i, no) => { const k = B.o[i] / 2 + no; return binSisi ? binSisi[k >> 2] >> (k & 3) * 2 & 3 : 0; }; // 0 muka, 1 samping, 2 belakang, 3 rapat (scripts/sisi.mjs)
  const buildTile = list => {
    const pos = [], nor = [], col = [], aid = [], au = [], idx = []; let id = 0, c = null, dim = 1;
    const put = (x, y, z, nx, ny, nz, u) => { pos.push(x, y, z); nor.push(nx * 127, ny * 127, nz * 127); col.push(Math.min(255, c[0] * 255 * dim), Math.min(255, c[1] * 255 * dim), Math.min(255, c[2] * 255 * dim)); aid.push(id); au.push(u); return aid.length - 1; };
    const wall = (ax, az, bx_, bz_, y0, y1, u, inward, uAkhir) => { const dx = bx_ - ax, dz = bz_ - az, len = Math.hypot(dx, dz); if (len < 0.05) return 0; const s = inward ? -1 : 1, nx = dz / len * s, nz = -dx / len * s, u2 = uAkhir ?? (u < 0 ? u : u + len), a = put(ax, y0, az, nx, 0, nz, u), b = put(bx_, y0, bz_, nx, 0, nz, u2), e = put(bx_, y1, bz_, nx, 0, nz, u2), d = put(ax, y1, az, nx, 0, nz, u); inward ? idx.push(a, b, e, a, e, d) : idx.push(a, e, b, a, d, e); return len; };
    const slope = pts => { const [a, b, d] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const flip = ny < 0, l = Math.hypot(nx, ny, nz) * (flip ? -1 : 1) || 1; nx /= l; ny /= l; nz /= l; const q = pts.map(p => put(p[0], p[1], p[2], nx, ny, nz, -2)); for (let k = 1; k + 1 < q.length; k++) flip ? idx.push(q[0], q[k + 1], q[k]) : idx.push(q[0], q[k], q[k + 1]); };
    for (const i of list) { if (rata(i) && !plaza.has(i)) continue;
      const r = rings[i], n = r.length / 2, y0 = gantung.has(i) ? bbase[i] + .3 + Math.max(5, B.h[i] - 4.5) * K : bbase[i] - 1.2, y1 = bbase[i] + (rata(i) ? .1 : 0.3 + B.h[i] * K); id = bstyle[i] * IDK + i; c = [bcol[i * 3], bcol[i * 3 + 1], bcol[i * 3 + 2]]; dim = 1;
      const cx = KACA[bstyle[i]][0], id0 = id; for (const d of petakDinding(r, bstyle[i])) { id = id0 + sisiDinding(i, d.no) * 8 * IDK; d.n ? wall(d.ax, d.az, d.bx, d.bz, y0, y1, d.k0 * cx, false, (d.k0 + d.n) * cx) : wall(d.ax, d.az, d.bx, d.bz, y0, y1, d.k0 * cx - d.len / 2 + (d.k0 ? 0 : 1000 * cx), false, d.k0 * cx + d.len / 2 + (d.k0 ? 0 : 1000 * cx)); } id = id0;
      const sl = slabs.get(i); if (sl) for (let y = sl[0], q = 0; y < B.h[i]; y += sl[0], q++) { // lantai menjorok: [jarak, tonjolan, putaran]
        const s = 1 + sl[1] * K / brad[i], a = (q % 2 ? 1 : -1) * sl[2], ca = Math.cos(a) * s, sa = Math.sin(a) * s, P = []; for (let k = 0; k < n; k++) { const X = r[k * 2] - bx[i], Z = r[k * 2 + 1] - bz[i]; P.push([bx[i] + X * ca - Z * sa, bz[i] + X * sa + Z * ca]); }
        const lo = bbase[i] + y * K, hi = lo + 1.1 * K, tri = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []); for (let k = 0; k < n; k++) { const m = (k + 1) % n; wall(P[k][0], P[k][1], P[m][0], P[m][1], lo, hi, -3); }
        for (const [yy, ny] of [[hi, 1], [lo, -1]]) { const f = aid.length; for (const p of P) put(p[0], yy, p[1], 0, ny, 0, -3); for (const [p, q2, t] of tri) { const ar = (P[q2][0] - P[p][0]) * (P[t][1] - P[p][1]) - (P[q2][1] - P[p][1]) * (P[t][0] - P[p][0]); (ar > 0) === (ny > 0) ? idx.push(f + p, f + t, f + q2) : idx.push(f + p, f + q2, f + t); } }
      }
      const limas = bstyle[i] === ST.house && B.h[i] > 2 && hash(i + 29) < .8 ? petakAtap(r, 9 * K) : null;
      for (const o of limas ?? []) { // atap limas bertritisan 0,6 m, kemiringan 28 derajat; rumah L dan U memakai beberapa yang saling memotong
        const L = o.L + .6 * K, w = o.W + .6 * K, ye = y1 - .1 * K, yr = ye + w * .53, rl = L - w, at = (p, q, y) => [o.x + o.ux * p - o.uz * q, y, o.z + o.uz * p + o.ux * q];
        const A = at(-L, -w, ye), B_ = at(L, -w, ye), C = at(L, w, ye), D = at(-L, w, ye), R0 = at(-rl, 0, yr), R1 = at(rl, 0, yr);
        slope([A, B_, R1, R0]); slope([C, D, R0, R1]); slope([B_, C, R1]); slope([D, A, R0]);
        dim = .6; const f = aid.length; for (const p of [A, B_, C, D]) put(...p, 0, -1, 0, -3); idx.push(f, f + 1, f + 2, f, f + 2, f + 3); dim = 1; // plafon tritisan, supaya dari bawah tidak tembus ke langit
      }
      if (limas?.length === 1) continue; // selain kotak utuh, atap datarnya tetap dibuat di bawah limas untuk menutup sela kecil
      const lip = B.h[i] >= 9 ? 1.1 * K : 0, yt = y1 - lip, contour = []; for (let k = 0; k < n; k++) contour.push(new THREE.Vector2(r[k * 2], r[k * 2 + 1]));
      if (gantung.has(i)) { dim = .7; const f = aid.length; for (let k = 0; k < n; k++) put(r[k * 2], y0, r[k * 2 + 1], 0, -1, 0, -3); for (const [p, q, s] of THREE.ShapeUtils.triangulateShape(contour, [])) { const area = (contour[q].x - contour[p].x) * (contour[s].y - contour[p].y) - (contour[q].y - contour[p].y) * (contour[s].x - contour[p].x); area > 0 ? idx.push(f + p, f + q, f + s) : idx.push(f + p, f + s, f + q); } } // sisi bawah
      dim = .85; const first = aid.length; for (let k = 0; k < n; k++) put(r[k * 2], yt, r[k * 2 + 1], 0, 1, 0, -1);
      for (const [p, q, s] of THREE.ShapeUtils.triangulateShape(contour, [])) { const area = (contour[q].x - contour[p].x) * (contour[s].y - contour[p].y) - (contour[q].y - contour[p].y) * (contour[s].x - contour[p].x); area > 0 ? idx.push(first + p, first + s, first + q) : idx.push(first + p, first + q, first + s); }
      if (!lip) continue;
      for (let k = 0; k < n; k++) { const m = (k + 1) % n; wall(r[k * 2], r[k * 2 + 1], r[m * 2], r[m * 2 + 1], yt, y1, -3, true); } // sisi dalam pagar atap
      if (B.h[i] >= 18 && brad[i] > 8 * K && !PRS?.atap.has(i)) for (const [f, h, ox] of [[.3, 3.6, -.12], [.16, 2.4, .3]]) { // rumah lift dan menara pendingin
        const e = brad[i] * f, a = hash(i + 51) * .3 + Math.atan2(r[3] - r[1], r[2] - r[0]), ca = Math.cos(a), sa = Math.sin(a), P = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([p, q]) => { const X = e * p + ox * brad[i], Z = e * q * .7; return [bx[i] + X * ca - Z * sa, bz[i] + X * sa + Z * ca]; });
        if (!P.every(([x, z]) => inside(i, x, z))) continue; let ar = 0; P.forEach((p, k) => { const q = P[(k + 1) % 4]; ar += p[0] * q[1] - q[0] * p[1]; }); const cw = ar > 0 ? P : P.reverse();
        cw.forEach((p, k) => { const q = cw[(k + 1) % 4]; wall(p[0], p[1], q[0], q[1], yt, yt + h * K, -3); }); const t0 = aid.length; for (const p of cw) put(p[0], yt + h * K, p[1], 0, 1, 0, -3); idx.push(t0, t0 + 2, t0 + 1, t0, t0 + 3, t0 + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 3, true)); geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 3, true)); geo.setAttribute('aId', new THREE.Float32BufferAttribute(aid, 1)); geo.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); geo.setIndex(idx);
    geo.computeBoundingBox(); geo.boundingBox.expandByScalar(10); geo.boundingSphere = new THREE.Sphere(); geo.boundingBox.getBoundingSphere(geo.boundingSphere);
    return geo;
  };
  // petak gedung dibangun saat kamera mendekat dan dibuang saat jauh (94 ribu gedung sekaligus terlalu besar); gedung >= 15 m di petak jauh tetap digambar sebagai cakrawala
  const bldTiles = [], skyTiles = [];
  for (const [key, list] of tiles) { const [tx, tz] = key.split(',').map(Number); bldTiles.push({ list, x: X0 + (tx + .5) * TILE, z: Z0 + (tz + .5) * TILE, mesh: null }); }
  const addMesh = geo => { const m = new THREE.Mesh(geo, wallMat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); return m; };
  { const K3 = new Map(); for (const t of bldTiles) { const tall = t.list.filter(i => B.h[i] >= 15); if (!tall.length) continue; const k = Math.floor(t.x / (3 * TILE)) + ',' + Math.floor(t.z / (3 * TILE)), s = K3.get(k) ?? K3.set(k, { isi: [], tall: [] }).get(k); s.isi.push(t); s.tall.push(...tall); } for (const s of K3.values()) { s.sky = addMesh(buildTile(s.tall)); s.sky.castShadow = false; skyTiles.push(s); } } // cakrawala per 450 m
  const ensureBld = (cx, cz, lanjut) => { const R = DRAW.buildings * JARAK() + TILE * .71, need = []; for (const t of bldTiles) { const d = Math.hypot(t.x - cx, t.z - cz); if (d < R) { if (!t.mesh) need.push([d, t]); } else if (t.mesh && d > R + 350) { group.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh = null; } } need.sort((a, b) => a[0] - b[0]); for (const [, t] of need) { t.mesh = addMesh(buildTile(t.list)); if (!lanjut(need.length)) break; } return need.length; };

  let TOL = null, PHL = null, GRF = null; const stopsHalte = [], isiTepi = new Map(); // ---- jalan, trotoar, jalan layang, tiang (roads.js), tol (tol.js) ----
  onProgress('Mengaspal jalan…', 0.6); await frame();
  const RK = data.r, tileOf = (x, z) => Math.floor((x - X0) / TILE) + ',' + Math.floor((z - Z0) / TILE);
  // benda diam yang dibuat instanced dikelompokkan per 300 m (seukuran sel penyaringnya): petak 150 m menghasilkan ratusan panggilan gambar berisi 1-3 benda
  const petakBenda = (x, z) => Math.floor((x - X0) / (TILE * 2)) + ',' + Math.floor((z - Z0) / (TILE * 2));
  const isiN = NG ? NG.isi = isiNegara(NG, wx, wz, U, inside) : () => -1; const blocked = (x, z) => { let hit = isiN(x, z) >= 0; if (!hit) near(x, z, 2, i => { hit ||= inside(i, x, z); }); return hit; };
  // aspal jalan di tanah dan halte: dipakai pemasang tiang, pilar, dan pohon supaya tidak saling tembus
  const ruas = new Map(), krR = (x, z) => Math.floor(x / 24) * 65536 + Math.floor(z / 24); { const R = data.r; for (let i = 0; i < R.k.length; i++) { if (R.y[i]) continue; for (let q = R.o[i]; q + 3 < R.o[i + 1]; q += 2) { const s = [wx(R.c[q]), wz(R.c[q + 1]), wx(R.c[q + 2]), wz(R.c[q + 3]), R.w[i] * K / 2 - .1, R.k[i]], m = Math.ceil(Math.hypot(s[2] - s[0], s[3] - s[1]) / 12) || 1; let l = null; for (let k = 0; k <= m; k++) { const c = krR(s[0] + (s[2] - s[0]) * k / m, s[1] + (s[3] - s[1]) * k / m); if (c !== l) (ruas.get(c) ?? ruas.set(c, []).get(c)).push(s); l = c; } } } }
  const diAspal = (x, z, jarak = 0, kelas = 6) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [x0, z0, x1, z1, w, k] of ruas.get(krR(x + a * 24, z + b * 24)) ?? []) { if (k > kelas || k === 7) continue; const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x0 + dx * t - x, z0 + dz * t - z) < w + jarak) return true; } return false; };
  const halte = new Set(data.names.filter(([, n]) => DENAH_HALTE.test(n)).map(([i]) => i)), diHalte = (x, z, r = 2.5) => { let ya = false; near(x, z, r + 1.5, i => { if (!ya && halte.has(i)) ya = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => inside(i, x + a, z + b)); }); return ya; };
  const bebasTiang = (x, z, r) => !diAspal(x, z, r, 8) && !diHalte(x, z, r + 1) && ![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => blocked(x + a, z + b)); // tempat pilar: bukan di lajur, halte, atau gedung
  const geladakRel = relData.chains.flatMap(c => { const l = []; for (let k = 0; k + 5 < c.p.length; k += 3) { const a = c.p, d = Math.hypot(a[k + 3] - a[k], a[k + 4] - a[k + 1]), n = Math.max(1, Math.ceil(d / 3)); if (Math.max(a[k + 2], a[k + 5]) > 1) for (let j = 0; j < n; j++) { const t = j / n; l.push([wx((a[k] + (a[k + 3] - a[k]) * t) * U), wz((a[k + 1] + (a[k + 4] - a[k + 1]) * t) * U), 2.9, a[k + 2] + (a[k + 5] - a[k + 2]) * t]); } } return l; });
  const kotakGaris = (o, c) => { const B = new Float32Array((o.length - 1) * 4); for (let i = 0; i + 1 < o.length; i++) { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let k = o[i]; k < o[i + 1]; k += 2) { const x = wx(c[k]), z = wz(c[k + 1]); a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, z); e = Math.max(e, z); } B.set([a, b, d, e], i * 4); } return B; }, BR = kotakGaris(data.r.o, data.r.c); // kotak batas tiap garis: yang jauh langsung dilewati
  const basah = (() => { // sungai (garis berlebar) dan poligon air OSM, ditambah bantaran 2 m
    const A = data.a, W = data.w, di = (o, i, c, x, z, r, B) => { if (x < B[i * 4] - r || x > B[i * 4 + 1] + r || z < B[i * 4 + 2] - r || z > B[i * 4 + 3] + r) return 0; let dalam = false; for (let k = o[i]; k + 3 < o[i + 1]; k += 2) { const ax = wx(c[k]), az = wz(c[k + 1]), bx = wx(c[k + 2]), bz = wz(c[k + 3]), ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < r) return 1; if ((az > z) !== (bz > z) && x < ex * (z - az) / ez + ax) dalam = !dalam; } return dalam ? 2 : 0; };
    const BA = kotakGaris(A.o, A.c), BW = kotakGaris(W.o, W.c); return (x, z, tepi = 2, min = 0) => { for (let i = 0; i < A.t.length; i++) if (A.t[i] === 2 && di(A.o, i, A.c, x, z, tepi * K, BA)) return true; for (let i = 0; i < W.w.length; i++) if (W.w[i] >= min && di(W.o, i, W.c, x, z, (W.w[i] / 2 + tepi) * K, BW) === 1) return true; return false; };
  })();
  const relTanah = new Set(), kr2 = (x, z) => Math.floor(x / 2) * 65536 + Math.floor(z / 2); for (const c of relData.chains) for (let k = 0; k + 5 < c.p.length; k += 3) { if (Math.min(c.p[k + 2], c.p[k + 5]) > .8) continue; const x0 = wx(c.p[k] * U), z0 = wz(c.p[k + 1] * U), x1 = wx(c.p[k + 3] * U), z1 = wz(c.p[k + 4] * U), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0)) || 1; for (let j = 0; j <= n; j++) for (const e of [-2, 0, 2]) for (const f of [-2, 0, 2]) relTanah.add(kr2(x0 + (x1 - x0) * j / n + e, z0 + (z1 - z0) * j / n + f)); } // tiang lampu dan listrik tidak berdiri di rel
  const RD = makeRoads({ data, UB, bebasTiang, basah, diHalte, geladakRel, K, wx, wz, ground, tileOf, tex: { tAsphalt, tAsphaltN, tPaver, tPaverN, tPave, tConcrete, tAtlas: { value: atlas } }, uDay: SKY.day, blocked: (x, z) => relTanah.has(kr2(x, z)) || blocked(x, z) }), roadMeshes = RD.meshes, propMeshes = RD.props;
  const TR_ = makeTrotoar({ luas: new Set(petakTaman?.keys()), petak: gabung(gabung(baca(await readBiner(url.replace(/city\.json/, 'trotoar.bin'))), petakTaman ?? []), petakLahan ?? []), lapangan: TAMAN?.lapangan, X0, Z0, ground, group, bahan: RD.bahan, tampil: (m, s, cx, cz, k) => tampil(m, s, DRAW.roads * k, cx, cz), lubang, plaza: HI, jalan: i => { const p = []; for (let q = data.r.o[i]; q < data.r.o[i + 1]; q += 2) p.push(wx(data.r.c[q]), wz(data.r.c[q + 1])); return { p, k: data.r.k[i] <= 4 && ciri(data.street[data.r.n[i]] ?? '').merah ? 9 : data.r.k[i] }; } }), injak = (x, z) => ground(x, z) + TR_.tinggi(x, z); // injak: termasuk trotoar
  const HLM = binHalaman && petakHalaman(binHalaman, X0, Z0, PETAK), HL_ = HLM && makeTrotoar({ luas: new Set(), petak: HLM.petak, X0, Z0, ground, group, bahan: RD.bahan, tampil: (m, s, cx, cz) => tampil(m, s, 170 * Q.detail, cx, cz), lubang }), diHalaman = (x, z) => HLM ? HLM.jenis(x, z, diDalam) : 0; // lantai halaman gedung
  // air mancur: nosel di dalam kolam OSM kalau ada, kalau tidak di kolam batu bundar kecil sendiri; yang jatuh di jalan atau gedung dilewati
  const muka_ = r => r.reduce((m, p) => Math.max(m, ground(p[0], p[1])), -1e9) + .02, lingkar_ = (x, z, r, n) => Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * 6.2831853) * r, z + Math.sin(k / n * 6.2831853) * r]), mancur = HI ? [{ ...HI, y: muka_(lingkar_(HI.x, HI.z, HI.r, 96)), besar: true }] : [], kolamBaru = KOLAM.map(r => r.map(p => new THREE.Vector2(...p))); { const A = data.a, kolam = []; for (let i = 0; i < A.t.length; i++) if (A.t[i] === 2) { const r = []; for (let k = A.o[i]; k < A.o[i + 1]; k += 2) r.push([wx(A.c[k]), wz(A.c[k + 1])]); kolam.push(r); }
    for (let i = 0; i < data.fount.length; i += 2) { const x = wx(data.fount[i]), z = wz(data.fount[i + 1]), di = kolam.find(r => { let c = false; for (let a = 0, b = r.length - 1; a < r.length; b = a++) if (r[a][1] > z !== r[b][1] > z && x < (r[b][0] - r[a][0]) * (z - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) c = !c; return c; }); if (mancur.some(m => Math.hypot(m.x - x, m.z - z) < m.r + 3.5)) continue;
      const luas = di ? Math.min(6, ...di.map((p, a) => { const q = di[(a + 1) % di.length], dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z); })) - .5 : 3.2; if (luas < 1.4 || (!di && !bebasTiang(x, z, 4))) continue; const tepi = di ?? lingkar_(x, z, 3.6, 40); mancur.push({ x, z, r: luas, y: muka_(tepi) }); if (!di) kolamBaru.push(tepi.map(p => new THREE.Vector2(...p))); } }
  if (TAMAN && !mancur.some(m => Math.hypot(m.x - AIR_MENARI.x, m.z - AIR_MENARI.z) < 40)) mancur.push({ ...AIR_MENARI, y: muka_(lingkar_(AIR_MENARI.x, AIR_MENARI.z, 40, 32)), besar: true });
  const WT = makeWater({ data, buang: PATUNG_KOTA.filter(p => p[0] === 'kuda'), kolamBaru, keruh: HI && [HI], K, wx, wz, ground, tileOf, uTime, uDay: SKY.day, tConcrete }); roadMeshes.push(...WT.meshes); propMeshes.push(...WT.walls); bukaTanah(WT.lubang, lubangAir); const MANCUR = makeAirMancur({ titik: mancur, uTime, K, HP, tConcrete: null }); group.add(MANCUR.group);
  await frame();

  // ---- pohon (trees.js) ----
  onProgress('Menanam pohon…', 0.85); await frame();
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), TR = data.trees, treeList = [], TUGU = [...data.art.filter(a => /Selamat Datang|Tugu Jam|'66|Sepeda/.test(a[2])).map(a => [wx(a[0]), wz(a[1]), 15]), ...PATUNG_KOTA.map(p => [p[2], p[3], p[8]])];
  const dek = new Map(), dk_ = (x, z) => Math.floor(x / 14) * 65536 + Math.floor(z / 14); for (const [x, z, r] of [...RD.dek, ...relData.chains.flatMap(c => { const l = []; for (let k = 0; k < c.p.length; k += 3) if (c.p[k + 2] > 1) l.push([wx(c.p[k] * U), wz(c.p[k + 1] * U), 2.6]); return l; })]) (dek.get(dk_(x, z)) ?? dek.set(dk_(x, z), []).get(dk_(x, z))).push([x, z, r]);
  const kenaDek = (x, z, tajuk, lebar = 0) => { /* lebar: hanya tapak selebar ini atau lebih (stasiun layang) */ for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [u, v, r] of dek.get(dk_(x + a * 14, z + b * 14)) ?? []) if (r >= lebar && Math.hypot(u - x, v - z) < r + tajuk) return true; return false; };
  for (let i = 0; i < TR.length / 3; i++) { const t = TR[i * 3 + 2], q = hash(i + 61), tx = wx(TR[i * 3]), tz = wz(TR[i * 3 + 1]); if (covered(TR[i * 3] / U, TR[i * 3 + 1] / U) || blocked(tx, tz) || TUGU.some(([x, z, r]) => Math.hypot(x - tx, z - tz) < r) || kenaDek(tx, tz, t === 3 ? 2 : 4.2) || diHalte(tx, tz)) continue; /* pohon data yang jatuh di dalam gedung atau tugu */ treeList.push([tx, tz, t === 3 || (t === 1 && q < .08) ? 'palm' : t === 2 || q > .7 ? 'wide' : 'street', [.75, 1, 1.15, 1][t], i]); }
  { // pohon data yang jatuh di aspal jalan lain (persimpangan) dibuang; median dan trotoar boleh
    const R = data.r;
    for (let i = treeList.length; i--;) if (!TR_.tinggi(treeList[i][0], treeList[i][1]) && diAspal(treeList[i][0], treeList[i][1])) treeList.splice(i, 1);
    // pekarangan: rumpun pisang dan perdu di sudut rumah (tengah dinding biasanya pintu)
    const luang = (x, z, r) => { for (let a = 0; a < 6; a++) if (blocked(x + Math.cos(a * 1.047) * r, z + Math.sin(a * 1.047) * r)) return false; return !TR_.tinggi(x, z) && !diAspal(x, z, r, 99) && !kenaDek(x, z, r) && !covered(x / K + CX, z / K + CZ); };
    for (let i = 0; i < N; i++) { const S = bstyle[i], q = hash(i + 401); if ((S !== ST.house && S !== ST.flat && S !== ST.civic) || q > (HP ? .12 : .34) || B.h[i] < 2) continue; const j = q < .05 ? 'pisang' : hash(i + 402) < .22 ? 'bugenvil' : 'perdu', n = j === 'pisang' ? 1 : 1 + Math.floor(hash(i + 403) * 3), r = rings[i], m = r.length / 2;
      for (let c = 0; c < 4; c++) { const e = Math.floor(hash(i * 5 + c) * m), f = (e + 1) % m, ax = r[e * 2], az = r[e * 2 + 1], dx = r[f * 2] - ax, dz = r[f * 2 + 1] - az, L = Math.hypot(dx, dz), J = j === 'pisang' ? 1.7 : .85; if (L < 3) continue; const u = hash(i * 7 + c) < .5 ? .9 : L - .9, x = ax + dx * u / L + dz / L * J, z = az + dz * u / L - dx / L * J; if (!luang(x, z, J * .8)) continue;
        for (let w = 0; w < n; w++) { const v = w * 1.15 * (u < L / 2 ? 1 : -1), X = x + dx * v / L, Z = z + dz * v / L; if (!w || (w * 1.15 < L * .35 && luang(X, Z, J * .8))) treeList.push([X, Z, j, 1, i * 4 + w + 7e5]); } break; } }
    // jalur hijau dan median jalan protokol: gerombol bugenvil dan perdu
    for (let i = 0; i < R.k.length; i++) { if (R.k[i] < 1 || R.k[i] > 2 || R.y[i]) continue; for (let q = R.o[i], S = hash(i + 77) * 30; q + 3 < R.o[i + 1]; q += 2) { const x0 = wx(R.c[q]), z0 = wz(R.c[q + 1]), dx = wx(R.c[q + 2]) - x0, dz = wz(R.c[q + 3]) - z0, L = Math.hypot(dx, dz); for (; S < L; S += 26 + 22 * hash(i * 9 + S)) for (const sg of [1, -1]) { const v = 3e6 + i * 64 + (Math.floor(S) & 31) * 2 + (sg > 0 ? 1 : 0), j = hash(v) < .55 ? 'bugenvil' : 'perdu', J = (R.w[i] * K / 2 + 1.5) * sg; for (let w = 0; w < 5; w++) { const u = (S + w * 1.25) / L, x = x0 + dx * u - dz / L * J, z = z0 + dz * u + dx / L * J; if ((TR_.rumput(x, z) > 0 || (TR_.rumput(x, z) === 0 && hijau(x, z))) && !diAspal(x, z, 1, 99) && !blocked(x, z) && !kenaDek(x, z, 1) && !diHalte(x, z)) treeList.push([x, z, j, .62 + .2 * hash(v + w), v + w]); } } S -= L; } }
    // lahan kosong jauh dari bangunan: semak bergerombol, pisang, dan pohon liar
    let id = 2e6; for (let gx = X0 + 9; gx < X0 + W; gx += 18) for (let gz = Z0 + 9; gz < Z0 + H; gz += 18) { id += 8; if (hash(id) > (HP ? .15 : .42)) continue; const x = gx + (hash(id + 1) - .5) * 16, z = gz + (hash(id + 2) - .5) * 16; if (!kosong[Math.floor((z - Z0) / PX) * LW + Math.floor((x - X0) / PX)]) continue; let dekat = false; near(x, z, 9, () => { dekat = true; }); if (dekat || !luang(x, z, 2.4)) continue;
      const q = hash(id + 3), j = q < .16 ? 'pisang' : 'perdu'; /* pohon besar hanya di tempat aslinya (scripts/pohon-asli.py) */ treeList.push([x, z, j, j === 'perdu' ? 1.25 : .9, id]); if (j === 'perdu') for (let w = 1; w < 4; w++) { const a = hash(id + 3 + w) * 6.28, d = 1.1 + hash(id + w) * .8, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (luang(X, Z, .8)) treeList.push([X, Z, 'perdu', .7 + .5 * hash(id + w + 4), id + w]); } } }
  { const R = data.r, dekatJ = new Map(), kj = (x, z) => Math.floor(x / 12) * 65536 + Math.floor(z / 12); /* jenis pohon tepi jalan menurut Street View (ciri.js) */
    for (let i = 0; i < R.k.length; i++) { const p = R.k[i] >= 1 && R.k[i] <= 6 && pohonJalan(data.street?.[R.n?.[i]]); if (!p) continue; for (let q = R.o[i]; q + 3 < R.o[i + 1]; q += 2) { const x0 = wx(R.c[q]), z0 = wz(R.c[q + 1]), dx = wx(R.c[q + 2]) - x0, dz = wz(R.c[q + 3]) - z0, n = Math.ceil(Math.hypot(dx, dz) / 6) || 1; for (let k = 0; k <= n; k++) for (const [a, b] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) dekatJ.set(kj(x0 + dx * k / n + a, z0 + dz * k / n + b), p); } }
    for (const t of treeList) { if (t[2] !== 'street' && t[2] !== 'wide') continue; const p = dekatJ.get(kj(t[0], t[1])); if (p && hash(t[4] + 17) < p[2]) t[2] = p[1]; } }
  for (let i = treeList.length; i--;) { const [x, z, j] = treeList[i], r = j === 'perdu' || j === 'bugenvil' || j === 'pisang' ? .4 : 1.1; if ([[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => WT.airDi(x + a, z + b))) treeList.splice(i, 1); } // titik pohon di OSM dan tajuk satelit menjorok ke kali: batangnya tidak berdiri di air
  for (let i = treeList.length; i--;) if (mancur.some(m => Math.hypot(treeList[i][0] - m.x, treeList[i][1] - m.z) < m.r + (m.besar ? 13 : 1.6))) treeList.splice(i, 1); // pulau Bundaran HI terbuka, tanpa pohon
  TAMAN?.tanam(treeList, (x, z, j) => !blocked(x, z) && !diAspal(x, z, .4) && !kenaDek(x, z, j === 'perdu' || j === 'bugenvil' ? 1 : 3) && !diHalte(x, z) && !mancur.some(m => Math.hypot(x - m.x, z - m.z) < m.r + 1.6));
  LAHAN?.tanam(treeList, (x, z, j) => { const semak = j === 'perdu' || j === 'bugenvil'; if (j === 'street' || j === 'wide') return false; return !TAMAN?.di(x, z) && !blocked(x, z) && !diAspal(x, z, semak ? .5 : 1.2) && !kenaDek(x, z, semak ? 1 : 4) && !diHalte(x, z) && !TUGU.some(([a, b, r]) => Math.hypot(a - x, b - z) < r); }, matchMedia('(pointer: coarse)').matches ? 1.45 : 1);
  // pohon trotoar tidak berdiri di jalur pemandu tunanetra: digeser ke sisi terdekat yang masih trotoar atau rumput
  { const kena = (x, z) => { for (let a = 0; a < 8; a++) if (TR_.pemandu(x + Math.cos(a * .785) * .9, z + Math.sin(a * .785) * .9)) return true; return TR_.pemandu(x, z); }; for (const t of treeList) if (TR_.tinggi(t[0], t[1]) && kena(t[0], t[1])) { let ok = false; for (const r of [1.2, 1.8, 2.4]) { for (let a = 0; a < 12 && !ok; a++) { const x = t[0] + Math.cos(a * .5236) * r, z = t[1] + Math.sin(a * .5236) * r; if (TR_.tinggi(x, z) && !kena(x, z) && !blocked(x, z)) { t[0] = x; t[1] = z; ok = true; } } if (ok) break; } if (!ok) t[3] = 0; } for (let i = treeList.length; i--;) if (!treeList[i][3]) treeList.splice(i, 1); }

  // ---- perlengkapan jalan: zebra cross, halte, lampu lalu lintas, pagar dan tembok ----
  {
    const decal = c => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.onBeforeCompile = groundShader; return lubangi(m); };
    const XW = data.xw, bucket = new Map(), part = (kind, x, z) => { const k = kind + tileOf(x, z); return bucket.get(k) ?? bucket.set(k, { kind, P: [], C: [], I: [] }).get(k); };
    const cat = new Map(), cz_ = (x, z) => Math.round(x) * 65536 + Math.round(z); // garis yang sudah dicat: dua data penyeberangan di tempat yang sama tidak bertumpuk
    for (let i = 0; i < XW.o.length - 1; i++) {
      const pts = []; for (let k = XW.o[i]; k < XW.o[i + 1]; k += 2) pts.push([wx(XW.c[k]), wz(XW.c[k + 1])]);
      let lebih = .5; for (let k = 0; k + 1 < pts.length; k++) {
        const [ax, az] = pts[k], [bx_, bz_] = pts[k + 1], len = Math.hypot(bx_ - ax, bz_ - az); if (len < .01) continue; const { P, I } = part('z', ax, az), ux = (bx_ - ax) / len, uz = (bz_ - az) / len; let t = lebih;
        while (t < len) { const x0 = ax + ux * t, z0 = az + uz * t, r = RD.aspal(x0, z0); if (!r) { t += .5; continue; }
          const vx = r[3], vz = r[4], c = Math.abs(ux * -vz + uz * vx); if (c < .5 || TR_.tinggi(x0, z0)) { t += .5; continue; } t += 1 / c; // garisnya searah jalan, berjarak 1 m
          let ada = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [X, Z, n] of cat.get(cz_(x0 + a, z0 + b)) ?? []) if (n !== i && Math.hypot(X - x0, Z - z0) < 1.4) ada = true; if (ada) continue; (cat.get(cz_(x0, z0)) ?? cat.set(cz_(x0, z0), []).get(cz_(x0, z0))).push([x0, z0, i]);
          const base = P.length / 3; for (const [su, sv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = x0 - vz * su * .25 + vx * sv * 1.6, z = z0 + vx * su * .25 + vz * sv * 1.6; P.push(x, ground(x, z) + .04, z); } I.push(base, base + 1, base + 2, base + 1, base + 3, base + 2); }
        lebih = Math.max(0, t - len);
      }
    }
    const strip = (P_, I_, mat) => { if (!P_.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P_, 3)); g.setIndex(I_); g.computeVertexNormals(); g.computeBoundingSphere(); const nr = g.attributes.normal; for (let k = 0; k < nr.count; k++) nr.setXYZ(k, 0, 1, 0); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; roadMeshes.push(m); };
    { const zebra = decal(0xdedbd2); for (const b of bucket.values()) strip(b.P, b.I, zebra); bucket.clear(); }
    // halte dan JPO (jalanan.js)
    const stops = stopsHalte; const isi = isiTepi, kI = (x, z) => Math.floor(x / 8) * 65536 + Math.floor(z / 8); for (const [x, z] of [...RD.obstacles, ...treeList.filter(t => t[2] !== 'perdu' && t[2] !== 'bugenvil')]) (isi.get(kI(x, z)) ?? isi.set(kI(x, z), []).get(kI(x, z))).push([x, z]); const penuh = ([x, z, yaw], kecil) => { const c = Math.cos(yaw), s = Math.sin(yaw); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [X, Z] of isi.get(kI(x + a * 8, z + b * 8)) ?? []) { const u = (X - x) * c - (Z - z) * s, v = (X - x) * s + (Z - z) * c; if (Math.abs(u) < (kecil ? .8 : 4.1) && v > -1.4 && v < 1.7) return true; } return (kecil ? [0] : [-3.4, 0, 3.4]).some(u => blocked(x + u * c, z - u * s) || diHalte(x + u * c, z - u * s, 1)); };
    // halte.json: yang berpeneduh memakai kanopi, sisanya tiang rambu (rambu baru bernama kalau rutenya diketahui); tanpa halte.json semua titik memakai kanopi seperti dulu
    const titikHalte = dataHalte?.tepi ?? Array.from({ length: data.stop.length / 2 }, (_, i) => [wx(data.stop[i * 2]), wz(data.stop[i * 2 + 1]), '', 1, []]); data.stop = []; const bendera = [];
    for (const [x, z, nama, teduh, rute] of titikHalte) { let a = RD.align(x, z); if (penuh(a, !teduh)) for (const g of teduh ? [4, -4, 8, -8, 12, -12, 16, -16] : [1.5, -1.5, 3, -3, 5, -5, 8, -8]) { const b = RD.align(a[0] + Math.cos(a[2]) * g, a[1] - Math.sin(a[2]) * g); if (!penuh(b, !teduh)) { a = b; break; } } /* digeser supaya tidak menimpa tiang, pohon, atau gedung */ a.model = teduh ? 'halte' : rute.length ? 'halte_bendera' : 'halte_rambu'; stops.push(a); data.stop.push(a[0], a[1], teduh ? .8 : .2); if (a.model === 'halte_bendera') bendera.push({ x: a[0], y: injak(a[0], a[1]), z: a[1], yaw: a[2] - Math.PI / 2, nama, rute }); }
    if (jalanan && bendera.length) { PHL = makePapanHalte({ daftar: bendera, K, uDay: SKY.day }); group.add(PHL.mesh); }
    if (jalanan) { TOL = makeTol({ M: jalanan, gerbang: RD.gerbang, papan: RD.papan, ground, tileOf: petakBenda, uDay: SKY.day }); propMeshes.push(...TOL.out); }
    if (jalanan) propMeshes.push(...makeJalanan({ M: jalanan, K, jpo: RD.jpo, bordes: RD.bordes, stops, injak, ground, tileOf: petakBenda, align: RD.align }));
    if (jalanan) TAMAN?.pasang({ M: jalanan, injak, tileOf: petakBenda, bebas: (x, z, r) => !blocked(x, z) && !diAspal(x, z, r), props: propMeshes, obstacles: RD.obstacles, genang: RD.genang });
    // pagar, tembok, pagar tanaman menurut OSM: dinding tipis tak terlihat sebagai badan padat, bentuknya modul 2 m (scripts/blender-kota.py)
    const modul = new Map(), JP = ['pg_besi', 'pg_tembok', 'pg_bata', null, 'tm_hoarding'], uM = new THREE.Matrix4(), uQ = new THREE.Quaternion();
    const BR = data.bar, BH = [1.8, 2.3, 1.6, 1.3, 2.4], BC = [[0.36, 0.38, 0.36], [0.74, 0.7, 0.62], [0.55, 0.52, 0.48], [0.22, 0.36, 0.18], [0.8, 0.8, 0.8]];
    for (let i = 0; i < BR.k.length; i++) {
      const kind = BR.k[i], h = Math.min(BR.h[i] || BH[kind], 6) * K, /* tinggi di OSM kadang salah ketik (10.000 m) */ { P: BP, C: BCOL, I: BI } = part('p', wx(BR.c[BR.o[i]]), wz(BR.c[BR.o[i] + 1])); let prev = -1;
      for (let k = BR.o[i]; k < BR.o[i + 1]; k += 2) {
        const x = wx(BR.c[k]), z = wz(BR.c[k + 1]), y = ground(x, z), a = BP.length / 3;
        BP.push(x, y - 0.3, z, x, y + h, z); BCOL.push(...BC[kind], ...BC[kind]);
        if (prev >= 0) BI.push(prev, prev + 1, a, prev + 1, a + 1, a); prev = a;
        if (k + 3 < BR.o[i + 1]) { const x1 = wx(BR.c[k + 2]), z1 = wz(BR.c[k + 3]), l = Math.hypot(x1 - x, z1 - z), n = Math.max(1, Math.round(l / (kind === 3 ? .95 : 2))), yaw = Math.atan2(z1 - z, -(x1 - x)); for (let j = 0; j < n && l > .4; j++) { const f = (j + .5) / n, X = x + (x1 - x) * f, Z = z + (z1 - z) * f; if (kind === 3) { if (!TAMAN?.di(X, Z)) treeList.push([X, Z, 'perdu', .8, i * 977 + k * 31 + j]); continue; }
          const key = petakBenda(X, Z) + '|' + JP[kind]; (modul.get(key) ?? modul.set(key, []).get(key)).push(uM.clone().compose(new THREE.Vector3(X, ground(X, Z), Z), uQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw), new THREE.Vector3(l / n / 2, h / [2.15, 2.3, 1.95, 1, 2.4][kind], 1))); } }
      }
    }
    const fence = amblaskan(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 6);
    for (const b of bucket.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3)); g.setIndex(b.I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, jalanan ? new THREE.MeshBasicMaterial({ visible: false }) : fence); m.userData.padat = true; propMeshes.push(m); }
    if (jalanan) for (const [key, l] of modul) for (const { geo, bahan, rinci } of jalanan[key.split('|')[1]]) { const m = new THREE.InstancedMesh(geo, bahanRakit(bahan === 'granit' ? 'granit_pagar' : bahan, true, true), l.length), cat = { cat_besi: 0x17191b, cat_tembok: 0xb9b2a4 }[bahan]; l.forEach((t, i) => { m.setMatrixAt(i, t); if (cat) m.setColorAt(i, new THREE.Color(cat)); }); m.receiveShadow = true; m.castShadow = !rinci; m.customDepthMaterial = bayangAmbruk; m.userData.jarak = rinci ? 60 : 320; m.computeBoundingSphere(); propMeshes.push(m); } bucket.clear(); modul.clear();
  }

  // ---- rel, stasiun, dan jalan layang kereta (kereta.js) ----
  const bebas = (x, z) => { let ok = true; near(x, z, 3, i => { if (ok && !lewat.has(i) && (inside(i, x, z) || inside(i, x + 1.2, z) || inside(i, x - 1.2, z) || inside(i, x, z + 1.2) || inside(i, x, z - 1.2))) ok = false; }); const R = data.r; for (let i = 0; ok && i < R.k.length; i++) { if (R.k[i] > 6 && R.k[i] !== 8) continue; const l = R.w[i] * K / 2 + 1.6; if (x < BR[i * 4] - l || x > BR[i * 4 + 1] + l || z < BR[i * 4 + 2] - l || z > BR[i * 4 + 3] + l) continue; for (let k = R.o[i]; k + 3 < R.o[i + 1]; k += 2) { const ax = wx(R.c[k]), az = wz(R.c[k + 1]), ex = wx(R.c[k + 2]) - ax, ez = wz(R.c[k + 3]) - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < l) { ok = false; break; } } } return ok && !basah(x, z); }; // bukan di badan jalan, gedung, atau air
  const RL = makeRails({ data: relData, wx, wz, U, ground, tex: { tConcrete, tBalas, tBalasN }, uDay: SKY.day, align: RD.align, bebas, bebasTiang: (x, z, r) => bebasTiang(x, z, r) && !RD.diJpo(x, z, r) && !RD.diDek(x, z, r, 1e9, false), diDek: (x, z, r) => RD.diDek(x, z, r, 1e9, false), luar });
  for (const q of RL.gerbang) for (let a = -5; a <= 5.5; a += 1.5) for (const b of [-2, 0, 2]) { const x = q.x + q.fx * a - q.fz * b, z = q.z + q.fz * a + q.fx * b; near(x, z, 3, i => { if (B.h[i] < 12 && B.h[i] > .3 && inside(i, x, z)) { B.h[i] = .3; lewat.add(i); } }); } // denah pintu masuk lama dari OSM: diganti gerbang.js
  for (const b of RL.bangunan) (dek.get(dk_(b[0], b[1])) ?? dek.set(dk_(b[0], b[1]), []).get(dk_(b[0], b[1]))).push(b); const relK = new Set(), kr6 = (x, z) => Math.floor(x / 6) * 65536 + Math.floor(z / 6); for (const c of RL.chains) c.p.forEach((q, i) => { const b = c.p[i + 1]; if (!b || Math.min(q.h, b.h) > 6) return; const m = Math.ceil(Math.hypot(b.x - q.x, b.z - q.z) / 4) || 1; for (let k = 0; k <= m; k++) for (const [e, f] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) relK.add(kr6(q.x + (b.x - q.x) * k / m + e, q.z + (b.z - q.z) * k / m + f)); });
  const didalam = (x, z, r) => { for (let a = 0; a < 8; a++) if (covered((x + Math.cos(a * .785) * r) / K + CX, (z + Math.sin(a * .785) * r) / K + CZ)) return true; return false; }; // tajuk selebar r masuk ke denah bangunan bermodel sendiri
  for (let i = treeList.length; i--;) { const [x, z, jenis, , id] = treeList[i], semak = jenis === 'perdu' || jenis === 'bugenvil'; if (kenaDek(x, z, 3) || !semak && kenaDek(x, z, 6.5, 9) || didalam(x, z, semak ? 1.5 : 6.5) || relK.has(kr6(x, z)) || (!semak && diAspal(x, z, .2, 8)) || (id >= 7e5 && basah(x, z))) treeList.splice(i, 1); } // pohon tidak menembus stasiun, menara tangga, dan jembatannya
  // baliho, videotron, dan spanduk jembatan (reklame.js): dipasang setelah rel, sebelum pohon
  const RKL = dataReklame && makeReklame({ data: dataReklame, tileOf, uDay: SKY.day, uTime, titik: dataReklame.titik.map(([la, lo, ...t]) => [1225.25 + (lo - 106.82305) * 110670, 1151.25 + (-6.19497 - la) * 110574, ...t]), alam: {
    tepi: RD.align, tanah: injak, jpo: RD.jpo, muka: RD.muka, geladak: (x, z, a, b) => RD.tertutup(x, z, a, b, .5),
    atap: (x, z) => { let y = null; near(x, z, 2, i => { if (!lewat.has(i) && inside(i, x, z)) y = Math.max(y ?? -1e9, bbase[i] + .3 + B.h[i] * K); }); const n = isiN(x, z); if (n >= 0) y = Math.max(y ?? -1e9, bbase[n] + .3 + (NG.milik.get(n) ?? B.h[n]) * K); return y; },
    bebasKaki: (x, z, r) => bebasTiang(x, z, r) && !RD.tertutup(x, z, injak(x, z), injak(x, z) + 14, r + .4) && ![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => TR_.pemandu(x + a, z + b)) && !relK.has(kr6(x, z)) && !basah(x, z) && !stopsHalte.some(s => Math.hypot(s[0] - x, s[1] - z) < 4.5) && !RL.obstacles.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + r + .4) && ![-1, 0, 1].some(a => [-1, 0, 1].some(b => isiTepi.get((Math.floor(x / 8) + a) * 65536 + Math.floor(z / 8) + b)?.some(o => Math.hypot(o[0] - x, o[1] - z) < r + .8))),
    dinding: (x, z, r) => { const l = []; near(x, z, r, i => { if (lewat.has(i) || rata(i) || NG?.milik.has(i)) return; const g = rings[i], n = g.length; for (let k = 0, j = n - 2; k < n; j = k, k += 2) { const ax = g[j], az = g[j + 1], bx = g[k], bz = g[k + 1], L = Math.hypot(bx - ax, bz - az); if (L < 2.5) continue; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L / L)); if (Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) > r) continue; let nx = (bz - az) / L, nz = -(bx - ax) / L; if (inside(i, (ax + bx) / 2 + nx * .25, (az + bz) / 2 + nz * .25)) { nx = -nx; nz = -nz; } l.push({ ax, az, bx, bz, nx, nz, alas: bbase[i] + .3, atap: bbase[i] + .3 + B.h[i] * K }); } }); return l; },
    layang: (x, z, r) => { let best = r, g = null; for (const j of RD.layang) j.d.forEach((p, k) => { const D = Math.hypot(p[0] - x, p[1] - z); if (D < best && j.y(p[0], p[1], p[2]) - ground(p[0], p[1]) > 4) { best = D; g = { ...j, k }; } }); return g; },
    pilar: (x, z, r) => [...RD.pilar.filter(p => p[6] > 0).map(p => [p[0], p[1], p[2], p[2] + p[3], p[4], p[5]]), ...[...RL.posts].filter(([k]) => k.startsWith('tiang|')).flatMap(([, l]) => l.filter(p => p[4] > .6).map(p => [p[0], p[2], p[1] + .3, p[1] + p[5], p[4], p[3]]))].filter(p => Math.hypot(p[0] - x, p[1] - z) < r).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)) } });
  if (RKL) { propMeshes.push(...RKL.out); RD.obstacles.push(...RKL.kaki); const S = RKL.jadi.filter(b => b.cara !== 'tempel'); for (let i = treeList.length; i--;) { const t = treeList[i]; if (t[2] === 'perdu' || t[2] === 'bugenvil') continue; if (S.some(b => { const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = t[0] - b.x, dz = t[1] - b.z, u = dx * c - dz * s, d = dx * s + dz * c; return Math.abs(u) < b.w / 2 + 3 && d > -3 && d < (b.cara === 'tiang' ? 30 : 11); })) treeList.splice(i, 1); } } // pohon yang menutup atau menembus papan ditebang, seperti di aslinya
  if (dataGrafiti) { const D = [], hadap = (ax, az, bx, bz, r) => { const l = Math.hypot(bx - ax, bz - az) || 1, nx = (bz - az) / l, nz = -(bx - ax) / l, T = RD.align((ax + bx) / 2, (az + bz) / 2), s = Math.sin(T[2]) * nx + Math.cos(T[2]) * nz < 0 ? -1 : 1; return s > 0 ? { ax: ax + nx * r, az: az + nz * r, bx: bx + nx * r, bz: bz + nz * r, nx, nz } : { ax: bx - nx * r, az: bz - nz * r, bx: ax - nx * r, bz: az - nz * r, nx: -nx, nz: -nz }; };
    for (const [i, k] of dataGrafiti.mural) { const g = rings[i], n = g?.length / 2; if (!g || k >= n || lewat.has(i) || rata(i) || NG?.milik.has(i) || RUPA_PT[i]) continue; const m = (k + 1) % n, ax = g[k * 2], az = g[k * 2 + 1], bx = g[m * 2], bz = g[m * 2 + 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = (bz - az) / l, nz = -(bx - ax) / l; D.push({ ax, az, bx, bz, nx, nz, y0: Math.max(...[.1, .5, .9].map(t => injak(ax + (bx - ax) * t + nx * .4, az + (bz - az) * t + nz * .4))), y1: bbase[i] + .3 + B.h[i] * K, benih: i }); }
    { const R = data.bar; for (let i = 0; i < R.k.length; i++) if (R.k[i] === 1 || R.k[i] === 2 || R.k[i] === 4) for (let k = R.o[i]; k + 3 < R.o[i + 1]; k += 2) { const a = [wx(R.c[k]), wz(R.c[k + 1])], b = [wx(R.c[k + 2]), wz(R.c[k + 3])], d = hadap(...a, ...b, .11), n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12) + 1; for (let j = 0; j < n; j++) if (hash(i * 31 + k + j * 7) < .5) { const f = t => [d.ax + (d.bx - d.ax) * t, d.az + (d.bz - d.az) * t], [ax, az] = f(j / n), [bx, bz] = f((j + 1) / n), g = Math.max(ground(ax, az), ground(bx, bz)); D.push({ ...d, ax, az, bx, bz, y0: g, y1: g + 1.9, benih: i * 97 + k + j, jenis: 'tembok' }); } } }
    RD.dindingBawah.forEach((d, i) => { if (hash(i + 911) < .6) D.push({ ...d, benih: i + 5e5, jenis: 'underpass' }); });
    const kaki = (x, z, y0, y1, r, yaw, i) => { for (const s of [0, 1]) if (hash(i * 2 + s + 77) < .3) { const a = yaw + s * Math.PI + .5, nx = Math.sin(a), nz = Math.cos(a), X = x + nx * r, Z = z + nz * r; D.push({ ax: X - nz * r, az: Z + nx * r, bx: X + nz * r, bz: Z - nx * r, nx, nz, y0, y1, R: r, benih: i * 2 + s }); } };
    RD.pilar.forEach((p, i) => { if (p[4] >= .6) kaki(p[0], p[1], p[2], p[2] + p[3], p[4], p[5], i); }); [...RL.posts].filter(([k]) => k.startsWith('tiang|')).flatMap(([, l]) => l).forEach((p, i) => { if (p[4] >= .8) kaki(p[0], p[2], p[1] + .3, p[1] + p[5], p[4], p[3], i + 9e4); });
    GRF = makeGrafiti({ tex: dataGrafiti.tex, tempat: D, tileOf }); propMeshes.push(...GRF.out); }
  let LAP = null; { // lapangan sekolah dan taman: hanya yang benar-benar bebas dari model gedung, selasar, dan aspal
    const lap = [...NG?.umum?.lap ?? [], ...LAHAN?.lap ?? []].filter(([x, z, a, hl, hw]) => { const c = Math.cos(a), s = Math.sin(a); for (let u = -1; u <= 1; u += .125) for (let v = -1; v <= 1; v += .25) { const X = x + c * u * hl - s * v * hw, Z = z + s * u * hl + c * v * hw; if (blocked(X, Z) || diAspal(X, Z)) return false; } return true; }), di = diLapangan(lap);
    LAP = { ...makeLapangan({ lap, tanah: ground, tileOf, rumput: { tAtlas: { value: atlas } } }), di }; propMeshes.push(...LAP.out); for (const [x, z] of LAP.tiang) RD.obstacles.push([x, z, .3]); for (let i = treeList.length; i--;) if (di(treeList[i][0], treeList[i][1], 1)) treeList.splice(i, 1); }
  const PH = makeTrees({ list: treeList, K, ground, tileOf, uTime, hash, model: await loadTreeModels('./assets/city/') }), treeTiles = PH.tiles; if (TAMAN) for (const m of treeTiles) if (TAMAN.di(m.boundingSphere.center.x, m.boundingSphere.center.z)) m.userData.jarak = m.userData.kecil ? 560 : 1250;

  // ---- kerusakan: tiap gedung punya target runtuh, nilai sekarang, arah roboh, api, getar ----
  const tgt = new Float32Array(N), burn = new Float32Array(N), shake = new Float32Array(N), delay = new Float32Array(N), live = new Set();
  let dirty = false;
  const state = { onCollapse: null };
  const damage = (x, z, r, power, { delay: delayFn = null, away = true } = {}) => { MANCUR.hancur(x, z, r, power);
    near(x, z, r + 35, i => {
      const d = Math.max(0, Math.hypot(bx[i] - x, bz[i] - z) - brad[i] * 0.6); if (d >= r) return;
      const f = 1 - d / r, hit = power * f * f * (1 + 0.5 * f), resist = 0.18 + Math.min(B.h[i], 200) / 486;
      if (hit > resist && tgt[i] < 1) { tgt[i] = 1; delay[i] = delayFn ? delayFn(d) : 0; lean[i] = (away ? Math.atan2(bz[i] - z, bx[i] - x) : hash(i) * 6.28) / 6.2831853 + 1; lean[i] -= Math.floor(lean[i]); live.add(i); }
      else if (hit > 0.05) { shake[i] = Math.max(shake[i], Math.min(1, hit * 1.5)); burn[i] = Math.max(burn[i], Math.min(0.7, hit * 0.8)); live.add(i); }
    });
  };
  const damageLine = (ax, az, bx_, bz_, r, power) => { // sinar: ruas garis (Kamehameha)
    const len = Math.hypot(bx_ - ax, bz_ - az), n = Math.max(1, Math.ceil(len / (r * 0.8)));
    for (let k = 0; k <= n; k++) damage(ax + (bx_ - ax) * k / n, az + (bz_ - az) * k / n, r, power, { delay: () => 0 });
  };
  // ---- serpihan beton: kolam 6000 balok yang jatuh, memantul, dan diam sebagai puing; dipancarkan dari garis patahan yang turun ----
  const NCH = 6000, chunks = new THREE.InstancedMesh(bongkah(), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, map: tConcrete.value }), NCH);
  chunks.frustumCulled = false; chunks.castShadow = false; chunks.count = 0; group.add(chunks);
  const CP = new Float32Array(NCH * 6), CS = new Float32Array(NCH * 3), CR = new Float32Array(NCH * 6), CA = new Uint8Array(NCH); // pos+vel, ukuran, sudut+putaran, aktif(1)/diam(2)
  let cNext = 0; const cD = new THREE.Object3D(), cC = new THREE.Color(), cE = new THREE.Euler();
  const spawnChunk = (x, y, z, vx, vy, vz, sx, sy, sz, shade) => {
    const n = cNext++ % NCH, a = n * 6; chunks.count = Math.max(chunks.count, n + 1);
    CP.set([x, y, z, vx, vy, vz], a); CS.set([sx, sy, sz], n * 3); CR.set([Math.random() * 6, Math.random() * 6, Math.random() * 6, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8], a); CA[n] = 1;
    chunks.setColorAt(n, cC.setRGB(shade * 1.45, shade * 1.6, shade * 1.85)); if (chunks.instanceColor) chunks.instanceColor.needsUpdate = true;
  };
  let tercebur = null; const airNyata = (x, z) => { const a = WT.airDi(x, z); return !a || diAspal(x, z, .3, 8) || TR_.tinggi(x, z) > 0 || relTanah.has(kr2(x, z)) || blocked(x, z) ? null : a; }; // jalan, trotoar, dan rel yang menyeberang menutup airnya
  const stepChunks = dt => {
    if (!chunks.count) return; let any = false;
    for (let n = 0; n < chunks.count; n++) {
      if (CA[n] !== 1) continue; any = true; const a = n * 6;
      CP[a + 4] -= 9.8 * dt; CP[a] += CP[a + 3] * dt; CP[a + 1] += CP[a + 4] * dt; CP[a + 2] += CP[a + 5] * dt;
      CR[a] += CR[a + 3] * dt; CR[a + 1] += CR[a + 4] * dt; CR[a + 2] += CR[a + 5] * dt;
      const half = Math.min(CS[n * 3 + 1], CS[n * 3]) * 0.5; let g = ground(CP[a], CP[a + 2]);
      if (CP[a + 1] < g + half) { const w = airNyata(CP[a], CP[a + 2]); if (w) { // puing jatuh ke kali: tercebur lalu tenggelam
        if (CP[a + 1] < w.y) { tercebur?.(CP[a], w.y, CP[a + 2], 2200 * CS[n * 3] * CS[n * 3 + 1] * CS[n * 3 + 2] * .5, -CP[a + 4], CP[a + 3], CP[a + 5]); CP[a + 1] = w.dasar; CA[n] = 2; } else g = w.dasar; } }
      if (CP[a + 1] < g + half) {
        CP[a + 1] = g + half;
        if (CP[a + 4] < 0) { CP[a + 4] *= -0.26; CP[a + 3] *= 0.72; CP[a + 5] *= 0.72; for (let k = 3; k < 6; k++) CR[a + k] *= 0.55; }
        if (Math.abs(CP[a + 4]) < .9 && Math.hypot(CP[a + 3], CP[a + 5]) < .8) CA[n] = 2; // diam jadi puing
      }
      cD.position.set(CP[a], CP[a + 1], CP[a + 2]); cD.rotation.set(CR[a], CR[a + 1], CR[a + 2]); cD.scale.set(CS[n * 3], CS[n * 3 + 1], CS[n * 3 + 2]); cD.updateMatrix(); chunks.setMatrixAt(n, cD.matrix);
    }
    if (any) chunks.instanceMatrix.needsUpdate = true;
  };
  const shardAcc = new Float32Array(N);
  const emitFall = (i, dt, c) => { // dari garis patahan: serpihan beton dan pelat lantai
    const H = B.h[i] * K, s = Math.sin(i * 12.9898) * 43758.5453, rr = s - Math.floor(s), Rb = H * (0.04 + 0.05 * rr), F = Rb + (H - Rb) * (1 - Math.pow(c, 1.7));
    const total = clamp(H * 3, 24, 260), dur = 1.3 + H / 6.3; shardAcc[i] += total * dt / dur; let n = Math.floor(shardAcc[i]); shardAcc[i] -= n;
    const shade = (bcol[i * 3] + bcol[i * 3 + 1] + bcol[i * 3 + 2]) / 3 * (0.8 + Math.random() * 0.5) + 0.12;
    for (; n > 0; n--) {
      const a = Math.random() * 6.2832, rad = brad[i] * Math.sqrt(Math.random()) * 0.9, sp = 1 + Math.random() * 4 * (0.5 + c), sz = (0.5 + Math.random() * 1.7) * K * 0.5, slab = Math.random() < 0.3;
      spawnChunk(bx[i] + Math.cos(a) * rad, bbase[i] + F * (0.88 + Math.random() * 0.12), bz[i] + Math.sin(a) * rad, Math.cos(a) * sp, Math.random() * 2 - 1, Math.sin(a) * sp, sz * (slab ? 2.4 : 1), sz * (slab ? 0.35 : 0.5 + Math.random()), sz * (slab ? 2 : 1), shade);
    }
    return F;
  };
  let cullTick = 0; const fwd = new THREE.Vector3();
  // petak di tepi jarak gambar memakai versi bahan yang larut sedikit demi sedikit, jadi benda muncul perlahan, bukan mendadak; petak yang lebih dekat memakai bahan biasa (lebih murah)
  const LARUT = new Map(), larut = (m, max, balik) => { const k = m.uuid + max + !!balik; let t = LARUT.get(k); if (!t) { t = m.clone(); t.onBeforeCompile = (sh, R) => { m.onBeforeCompile(sh, R); sh.uniforms.uGeser = SARING; sh.uniforms.uTepi = { get value() { return max * JARAK(); } }; sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform float uTepi, uGeser; void main() { if (smoothstep(uTepi * .78, uTepi * .98, length(vViewPosition)) ${balik ? '<=' : '>'} fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uGeser)) discard;`); }; t.customProgramCacheKey = () => 'larut' + !!balik + m.customProgramCacheKey(); LARUT.set(k, t); } return t; };
  const tampil = (m, s, max, cx, cz) => { const asli = m.userData.asli ??= m.material, dari = m.userData.dari; if (dari) m.material = Math.hypot(s.center.x - cx, s.center.z - cz) - s.radius < dari * JARAK() ? larut(asli, dari, true) : asli; /* bentuk jauh: muncul tepat di tempat bentuk dekatnya memudar */ else if (asli.isMeshStandardMaterial) m.material = Math.hypot(s.center.x - cx, s.center.z - cz) + s.radius > max * JARAK() * .78 ? larut(asli, max) : asli; };
  // benda diam (jalan, tiang, pohon, pagar) dikelompokkan per sel 300 m: sel yang jauh atau di belakang kamera tidak ditelusuri sama sekali
  const cells = new Map(), SEL = 300;
  for (const [list, max] of [[gabungPetak(roadMeshes, SEL), DRAW.roads], [gabungPetak(propMeshes, SEL), DRAW.props], [treeTiles.filter(m => !m.userData.kecil), DRAW.trees], [treeTiles.filter(m => m.userData.kecil), 420], [RL.far, 1500], [RL.near, 420]]) for (const m of list) { const s = m.boundingSphere ?? m.geometry.boundingSphere, k = Math.floor(s.center.x / SEL) + ',' + Math.floor(s.center.z / SEL); let c = cells.get(k); if (!c) { c = { g: new THREE.Group(), x: (Math.floor(s.center.x / SEL) + .5) * SEL, z: (Math.floor(s.center.z / SEL) + .5) * SEL, r: 0, max: 0, l: [] }; c.g.updateMatrixWorld = () => {}; c.g.visible = false; cells.set(k, c); group.add(c.g); } c.g.add(m); c.l.push([m, s, m.userData.jarak ?? max, m.userData.dari ?? 0]); c.r = Math.max(c.r, Math.hypot(s.center.x - c.x, s.center.z - c.z) + s.radius); c.max = Math.max(c.max, m.userData.jarak ?? max); }
  group.updateMatrixWorld = force => { for (const c of group.children) if (c.visible && c.matrixAutoUpdate) c.updateMatrixWorld(force); }; // petak kota tidak pernah pindah
  if (PH.dekat.length) group.add(...PH.dekat);
  let laju = 0, lajuX = 0, lajuZ = 0;
  // penghalang pandangan (tutup.js): gedung utuh di sekitar kamera. Yang berpilar, sudah diratakan, atau rusak tidak dihitung
  const petakSekitar = (x, z, R, f) => { for (const t of bldTiles) if (t.mesh && Math.abs(t.x - x) < R + TILE && Math.abs(t.z - z) < R + TILE) for (const i of t.list) f(i); };
  const susunTutup = p => { mulaiTutup(p.x, p.y, p.z); if (p.y - ground(p.x, p.z) < -1) return matikanTutup(); /* di bawah tanah */
    petakSekitar(p.x, p.z, JANGKAU, i => { const h = B.h[i] * K; if (h < 4 || lewat.has(i) || cur[i] > .001 || rata(i) || NG?.milik.has(i)) return; const d = Math.hypot(bx[i] - p.x, bz[i] - p.z); if (d + brad[i] > JANGKAU || brad[i] / Math.max(1, d) < .012) return; tambahTutup(rings[i], bbase[i] + h - 1.5); }); selesaiTutup(); };
  const kotakBenda = new WeakMap(), kotakDari = m => { let b = kotakBenda.get(m); if (!b) { if (m.isInstancedMesh) { if (!m.boundingBox) m.computeBoundingBox(); b = m.boundingBox; } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b = m.geometry.boundingBox; } b = b.clone(); kotakBenda.set(m, b); } return b; };
  // bayangan: benda pelempar bayangan di dekat kamera tetap digambar walau tertutup, bayangannya bisa jatuh ke tempat yang terlihat. Kotaknya dilebihkan menurut laju kamera karena giliran ini hanya tiap tiga frame
  const sembunyi = (m, cx, cz, aman) => { const b = kotakDari(m), l = 2 + laju * .12; if (m.castShadow && Math.hypot(Math.max(b.min.x - cx, 0, cx - b.max.x), Math.max(b.min.z - cz, 0, cz - b.max.z)) < aman) return false; return tertutup(b.min.x - l, b.max.x + l, b.min.z - l, b.max.z + l, b.max.y + 1 + l * .3); };
  const update = (dt, time, camera) => {
    PH.update(camera); PHL?.update(camera.position);
    uTime.value = time; MANCUR.update(camera.position);
    for (const i of live) {
      if (delay[i] > 0) { delay[i] -= dt; if (delay[i] > 0) { shake[i] = Math.max(shake[i], 0.6); dirty = true; continue; } }
      if (cur[i] < tgt[i]) {
        const before = cur[i], rate = 1 / (1.3 + B.h[i] * K / 6.3);
        cur[i] = Math.min(tgt[i], cur[i] + rate * dt); burn[i] = Math.min(1, burn[i] + dt * 0.5);
        if (before < 0.04 && cur[i] >= 0.04) state.onCollapse?.({ i, x: bx[i], y: bbase[i], z: bz[i], h: B.h[i] * K, r: brad[i] });
        const F = emitFall(i, dt, cur[i]); state.onCollapsing?.({ x: bx[i], y: bbase[i], z: bz[i], h: B.h[i] * K, r: brad[i], k: cur[i], front: F, dt });
        dirty = true; if (before < .5 && cur[i] >= .5) BY.runtuh(i);
      }
      shake[i] = Math.max(0, shake[i] - dt * 0.35);
      if (cur[i] >= tgt[i] && shake[i] <= 0 && burn[i] < 0.02) live.delete(i); else if (cur[i] >= tgt[i] && cur[i] > 0.99) shake[i] = 0;
      dirty = true;
      if (cur[i] >= tgt[i] && burn[i] > 0) burn[i] = Math.max(0, burn[i] - dt / 240); // tanpa pemadam pun api habis sendiri setelah beberapa menit
    }
    stepChunks(dt);
    if (dirty) {
      for (const i of live) { dmgData[i * 4] = cur[i] * 255; dmgData[i * 4 + 1] = lean[i] * 255; dmgData[i * 4 + 2] = burn[i] * 255; dmgData[i * 4 + 3] = shake[i] * 255; }
      tDmg.needsUpdate = true; dirty = live.size > 0;
    }
    if (!camera) return; const cx = camera.position.x, cz = camera.position.z; PRS?.update(camera.position, JARAK()); laju += (Math.min(400, Math.hypot(cx - lajuX, cz - lajuZ) / Math.max(dt, .004)) - laju) * .2; lajuX = cx; lajuZ = cz;
    ringan += (Q.ringan - ringan) * Math.min(1, (dt || 0) * .7); /* pelan: benda jauh larut, tidak hilang mendadak */ { const t = 1 + 0.55 * THREE.MathUtils.smoothstep(camera.position.y - ground(cx, cz), 14, 90); const baru = angkat + (t - angkat) * Math.min(1, (dt || 0) * 1.5); if (baru >= 1) angkat = baru; /* di frame pertama letak kamera belum berupa angka */ }
    // tiga giliran, satu per frame: membuang yang tidak terlihat, membangun gedung, membangun tanah dan trotoar. Pembangunan dicicil paling lama beberapa milidetik supaya terbang cepat tidak tersendat
    const mulai = performance.now(), sempat = sisa => performance.now() - mulai < 2 + Math.min(6, sisa * .12); cullTick = (cullTick + 1) % 3;
    if (cullTick === 1) ensureBld(cx, cz, sempat);
    if (cullTick !== 1) {
      camera.getWorldDirection(fwd); const fl = Math.hypot(fwd.x, fwd.z) || 1, fx = fwd.x / fl, fz = fwd.z / fl;
      // tidak digambar bila di luar jarak, atau seluruhnya di belakang kamera (bidang tegak lurus arah pandang); frustum three.js membuang sisanya yang di luar layar
      const seen = (s, max) => { const dx = s.center.x - cx, dz = s.center.z - cz, d = Math.hypot(dx, dz); return d - s.radius < max && (d < s.radius + 12 || dx * fx + dz * fz > -s.radius - 12); };
      const J = JARAK(); if (cullTick === 0) { susunTutup(camera.position); const aman = Q.rentang * 1.6; for (const t of bldTiles) if (t.mesh) { const s = t.mesh.geometry.boundingSphere; if (t.mesh.visible = seen(s, DRAW.buildings * J) && !sembunyi(t.mesh, cx, cz, aman + 120)) tampil(t.mesh, s, DRAW.buildings, cx, cz); }
      for (const t of skyTiles) { const s = t.sky.geometry.boundingSphere; t.sky.visible = seen(s, DRAW.skyline) && !sembunyi(t.sky, cx, cz, 0) && t.isi.some(t => !(t.mesh && Math.hypot(t.mesh.geometry.boundingSphere.center.x - cx, t.mesh.geometry.boundingSphere.center.z - cz) + t.mesh.geometry.boundingSphere.radius < DRAW.buildings * J * .78)); } // selagi petak rinci larut, gedung tingginya tetap digambar oleh petak cakrawala
      for (const c of cells.values()) { const dx = c.x - cx, dz = c.z - cz, d = Math.hypot(dx, dz); if (c.g.visible = d - c.r < c.max * J && (d < c.r + 12 || dx * fx + dz * fz > -c.r - 12)) for (const [m, s, max, dari] of c.l) if (m.visible = seen(s, max * J) && (!dari || Math.hypot(s.center.x - cx, s.center.z - cz) + s.radius > dari * J * .78) && !sembunyi(m, cx, cz, aman)) tampil(m, s, max, cx, cz); } return; }
      TR_.update(cx, cz, DRAW.roads * J, seen); HL_?.update(cx, cz, Math.min(DRAW.roads, 170 * Q.detail) * J, seen);
      let built = 0; const R = DRAW.ground + TILE, want = [];
      for (let tx = Math.floor((cx - R - GX0) / TILE); tx <= Math.floor((cx + R - GX0) / TILE); tx++) for (let tz = Math.floor((cz - R - GZ0) / TILE); tz <= Math.floor((cz + R - GZ0) / TILE); tz++) if (!tileMap.has(tx * 100003 + tz)) want.push([Math.hypot(GX0 + (tx + .5) * TILE - cx, GZ0 + (tz + .5) * TILE - cz), tx, tz]);
      want.sort((a, b) => a[0] - b[0]); for (const [, tx, tz] of want) { ensureTile(tx, tz); if (!sempat(want.length)) break; } // terdekat dulu
      for (let k = groundTiles.length - 1; k >= 0; k--) { const m = groundTiles[k];
        const s = m.userData.coarse.boundingSphere, dx = s.center.x - cx, dz = s.center.z - cz, d = Math.hypot(dx, dz);
        if (d > DRAW.ground + 700) { group.remove(m); m.userData.coarse.dispose(); m.userData.fine?.dispose(); tileMap.delete(m.userData.tx * 100003 + m.userData.tz); groundTiles.splice(k, 1); continue; } // sudah jauh: dibuang supaya memori tidak terus naik saat keliling kota
        m.visible = d - s.radius < DRAW.ground && (d < s.radius + 12 || dx * fx + dz * fz > -s.radius - 12);
        if (d < FINE_NEAR + TILE / 2) { if (!m.userData.fine && built < 1 && laju < 70) { /* lewat sekelebat: versi halusnya tidak akan sempat terlihat */ m.userData.fine = groundGeo(m.userData.tx, m.userData.tz, FINE); built++; } if (m.userData.fine) m.geometry = m.userData.fine; }
        else if (d > FINE_KEEP) { if (m.userData.fine) { m.userData.fine.dispose(); m.userData.fine = null; } m.geometry = m.userData.coarse; }
        else if (m.userData.fine && d > FINE_NEAR + TILE) m.geometry = m.userData.coarse;
      }
      gabungTanah(cx, cz, seen);
    }
  };
  // gedung terbakar terdekat dalam jarak R, dan pemadaman sedikit demi sedikit
  const apiDekat = (x, z, R) => { let b = null, bd = R; for (const i of live) if (burn[i] > .3 && !(delay[i] > 0)) { const d = Math.hypot(bx[i] - x, bz[i] - z) - brad[i]; if (d < bd) { bd = d; b = i; } } return b === null ? null : { i: b, x: bx[b], z: bz[b], h: B.h[b] * K * (1 - .9 * cur[b]), d: bd }; };
  const terbakar = i => burn[i] > .1;
  const padamkan = (i, k) => { burn[i] = Math.max(0, burn[i] - k); live.add(i); };
  const restore = () => { CA.fill(0); chunks.count = 0; cNext = 0; shardAcc.fill(0); cur.fill(0); tgt.fill(0); burn.fill(0); shake.fill(0); delay.fill(0); live.clear(); dmgData.fill(0); tDmg.needsUpdate = true; dirty = false; BY.ulang(); MANCUR.pulih(); };
  // serpihan beton dari sebuah benda buatan luar (landmark) yang runtuh
  const debris = (x, y, z, r, n, shade = 0.72, lempar = 0) => { for (; n > 0; n--) { const a = Math.random() * 6.2832, rad = r * Math.sqrt(Math.random()) * 0.9, sp = 1 + Math.random() * 4, sz = (0.5 + Math.random() * 1.7) * K * 0.5, slab = Math.random() < 0.3; spawnChunk(x + Math.cos(a) * rad, y, z + Math.sin(a) * rad, Math.cos(a) * (sp + lempar * .5), Math.random() * 2 - 1 + lempar * (.5 + Math.random()), Math.sin(a) * (sp + lempar * .5), sz * (slab ? 2.4 : 1), sz * (slab ? 0.35 : 0.5 + Math.random()), sz * (slab ? 2 : 1), shade * (0.8 + Math.random() * 0.5)); } };
  const collapseAll = (power = 2) => { for (let i = 0; i < N; i++) { tgt[i] = 1; delay[i] = hash(i) * 6; lean[i] = hash(i + 5); live.add(i); } void power; };

  // ---- tabrakan: titik/lingkaran terhadap denah gedung yang masih berdiri ----
  // dinding berkaca terdekat di depan kamera p yang memandang ke arah a: { nx, nz, d, ujungnya }; rumah dan gudang dilewati, kacanya kecil
  const kacaDekat = (p, a) => { const la = Math.hypot(a.x, a.z) || 1; let best = 80, out = null; near(p.x, p.z, 80, i => { if (cur[i] > .1 || rata(i) || lewat.has(i) || bstyle[i] === ST.house || bstyle[i] === ST.shed) return; const r = rings[i]; for (let k = 0, j = r.length - 2; k < r.length; j = k, k += 2) { const ax = r[j], az = r[j + 1], ex = r[k] - ax, ez = r[k + 1] - az, l = Math.hypot(ex, ez); if (l < 3) continue; let nx = ez / l, nz = -ex / l, d = nx * ax + nz * az, s = nx * p.x + nz * p.z - d; if (inside(i, ax + ex / 2 + nx * .3, az + ez / 2 + nz * .3)) { nx = -nx; nz = -nz; d = -d; s = -s; } if (s < .15) continue; const t = clamp(((p.x - ax) * ex + (p.z - az) * ez) / l / l, 0, 1), qx = ax + ex * t - p.x, qz = az + ez * t - p.z, D = Math.hypot(qx, qz), h = nx * a.x + nz * a.z; if (h > .35) continue; /* membelakangi pandangan */ const skor = D * (1.15 + .5 * h); if (skor < best && [0, .25, .5, .75, 1].some(u => { const vx = ax + ex * u - p.x, vz = az + ez * u - p.z; return (vx * a.x + vz * a.z) / la > .4 * Math.hypot(vx, vz); }) /* hanya dinding di dalam atau sedikit di luar pandangan */) { best = skor; out = { nx, nz, d, ax, az, ex, ez, l, D, kuat: 0 }; } } }); return out; };
  const kuatKaca = (k, p) => { const t = clamp(((p.x - k.ax) * k.ex + (p.z - k.az) * k.ez) / k.l / k.l, 0, 1); return k.nx * p.x + k.nz * p.z - k.d < .1 ? 0 : 1 - smoothstep(Math.hypot(k.ax + k.ex * t - p.x, k.az + k.ez * t - p.z), 50, 78); };
  // selama cermin digambar: hanya petak dalam r meter; mengembalikan fungsi pemulihnya
  const batasi = (x, z, r) => { const L = []; for (const c of cells.values()) if (c.g.visible) { if (Math.hypot(c.x - x, c.z - z) - c.r > r) { c.g.visible = false; L.push(c.g); } else for (const [m, s] of c.l) if (m.visible && Math.hypot(s.center.x - x, s.center.z - z) - s.radius > r) { m.visible = false; L.push(m); } } for (const t of bldTiles) if (t.mesh?.visible && Math.hypot(t.x - x, t.z - z) > r + TILE * .8) { t.mesh.visible = false; L.push(t.mesh); } return () => { for (const m of L) m.visible = true; }; };
  const buildingAt = (x, z) => { let hit = -1; near(x, z, 2, i => { if (hit < 0 && cur[i] < 0.5 && !gantung.has(i) && inside(i, x, z)) hit = i; }); if (hit < 0) { hit = isiN(x, z); if (hit >= 0 && cur[hit] >= .5) hit = -1; } return hit; };
  const halang = (x, z) => { let hit = false; near(x, z, .5, i => { if (!hit && !lewat.has(i) && (!rata(i) || NG?.milik.has(i)) && inside(i, x, z)) hit = true; }); return hit || isiN(x, z) >= 0; }; // denah gedung, dipakai menghitung ruang bebas di jalan (lega.js)
  // rintangan bulat kecil: batang pohon, tiang lampu, halte, dan titik-titik sepanjang pagar/tembok (tiap ≤2 m)
  const OC = 10, obs = new Map(), addOb = (x, z, rr) => { const k = Math.floor(x / OC) * 4096 + Math.floor(z / OC), l = obs.get(k) ?? obs.set(k, []).get(k); l.push(x, z, rr); const at = l.length - 1; return () => { l[at] = 0; }; };
  for (const [x, z, jenis, size] of treeList) if (jenis !== 'perdu' && jenis !== 'bugenvil') addOb(x, z, .35 * K * size); // perdu bisa diterobos
  for (const [x, z, rr] of [...RD.obstacles, ...RL.obstacles]) addOb(x, z, rr);
  for (let i = 0; i < data.stop.length; i += 3) addOb(data.stop[i], data.stop[i + 1], data.stop[i + 2]);
  const obAwal = new Map([...obs].map(([k, l]) => [k, l.length])), batangDi = (x, z, r) => { for (let a = Math.floor((x - r - 1) / OC); a <= Math.floor((x + r + 1) / OC); a++) for (let b = Math.floor((z - r - 1) / OC); b <= Math.floor((z + r + 1) / OC); b++) { const k = a * 4096 + b, l = obs.get(k); for (let q = 0, n = obAwal.get(k) ?? 0; q < n; q += 3) if (l[q + 2] && Math.hypot(l[q] - x, l[q + 1] - z) < r + l[q + 2]) return true; } return false; }; // pohon dan tiang bawaan kota saja, bukan benda yang ditambahkan belakangan
  { const BR = data.bar; for (let i = 0; i < BR.k.length; i++) for (let k = BR.o[i]; k + 3 < BR.o[i + 1]; k += 2) {
    const ax = wx(BR.c[k]), az = wz(BR.c[k + 1]), bx = wx(BR.c[k + 2]), bz = wz(BR.c[k + 3]), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
    for (let j = 0; j <= n; j++) addOb(ax + (bx - ax) * j / n, az + (bz - az) * j / n, 0.2);
  } }
  const pushOut = (p, r, y) => {
    let moved = false; if (y !== undefined && y - r > 14 * K) return false; /* rintangan jalan (pohon, tiang, pagar) lebih rendah dari ini */ const cx = Math.floor(p.x / OC), cz = Math.floor(p.z / OC);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = obs.get((cx + a) * 4096 + cz + b); if (!l) continue;
      for (let i = 0; i < l.length; i += 3) { if (!l[i + 2] || (l[i + 2] < .9 && rusak.hempas(l[i], l[i + 1]) > .42)) continue; /* yang sudah tumbang tidak menghalangi */ const dx = p.x - l[i], dz = p.z - l[i + 1], d = Math.hypot(dx, dz), m = r + l[i + 2]; if (d < m) { const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0; p.x = l[i] + ux * m; p.z = l[i + 1] + uz * m; moved = true; } } }
    return moved;
  };
  const batang = (x, z, r) => pushOut({ x, z }, r); // ada batang pohon, tiang, atau pagar di titik ini; dipakai pejalan kaki untuk mengitarinya
  // dorong p ({x, z}) keluar dari gedung dan rintangan bila terlalu dekat (r = jari-jari benda); true kalau bergeser
  // tinggi puncak gedung i sekarang (mengikuti garis patahan yang turun saat runtuh, sama dengan shader)
  const topOf = i => { const H = B.h[i] * K, s = Math.sin(i * 12.9898) * 43758.5453, Rb = H * (0.04 + 0.05 * (s - Math.floor(s))); return bbase[i] + 0.3 + Rb + (H - Rb) * (1 - Math.pow(cur[i], 1.7)); };
  // y (opsional) = tinggi benda: gedung yang puncaknya di bawah y tidak menahan (terbang di atas atap)
  const resolve = (p, r, y, layang) => { // layang: berdiri di jembatan atau peron, tiang dan pohon di bawahnya tidak menahan
    let moved = !layang && pushOut(p, r, y); const lx = W / 2 + 115; if (Math.abs(p.x) > lx) { p.x = Math.sign(p.x) * lx; moved = true; } // dinding tak terlihat di tepi peta (dunia persegi, irisan data persegi panjang)
    near(p.x, p.z, r + 4, i => {
      if (cur[i] >= 0.85 || lewat.has(i) || rata(i) || (y !== undefined && y - r > topOf(i))) return;
      const ring = rings[i]; let best = Infinity, nx = 0, nz = 0, px_ = 0, pz_ = 0;
      for (let a = 0, b = ring.length - 2; a < ring.length; b = a, a += 2) {
        const ax = ring[b], az = ring[b + 1], ex = ring[a] - ax, ez = ring[a + 1] - az, l2 = ex * ex + ez * ez || 1e-6, t = clamp(((p.x - ax) * ex + (p.z - az) * ez) / l2, 0, 1), qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(p.x - qx, p.z - qz);
        if (d < best) { best = d; px_ = qx; pz_ = qz; const l = Math.sqrt(l2); nx = ez / l; nz = -ex / l; }
      }
      const inn = inside(i, p.x, p.z);
      if (inn) { if (nx * (px_ - bx[i]) + nz * (pz_ - bz[i]) < 0) { nx = -nx; nz = -nz; } p.x = px_ + nx * (r + 0.05); p.z = pz_ + nz * (r + 0.05); moved = true; } // arah keluar = menjauhi pusat gedung, apa pun arah lilitan denahnya
      else if (best < r) { const l = Math.hypot(p.x - px_, p.z - pz_) || 1; p.x = px_ + (p.x - px_) / l * (r + 0.02); p.z = pz_ + (p.z - pz_) / l * (r + 0.02); moved = true; }
    });
    return moved;
  };

  // jarak (0..1) ke dinding gedung pertama di ruas a -> b; 1 = bebas. Dipakai kamera supaya tidak masuk ke dalam gedung
  const sinar = (ax, ay, az, bx_, by_, bz_) => { let t0 = 1; const dx = bx_ - ax, dy = by_ - ay, dz = bz_ - az; near(ax + dx / 2, az + dz / 2, Math.hypot(dx, dz) / 2 + 1, i => { if (cur[i] >= .85 || lewat.has(i) || rata(i)) return; const top = topOf(i); if (Math.min(ay, by_) > top || inside(i, ax, az)) return; const r = rings[i];
      for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) { const ex = r[a] - r[b], ez = r[a + 1] - r[b + 1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const px = r[b] - ax, pz = r[b + 1] - az, t = (px * ez - pz * ex) / D, u = (px * dz - pz * dx) / D; if (t > 0 && t < t0 && u >= 0 && u <= 1 && ay + dy * t < top) t0 = t; }
      if (dy < 0) { const t = (top - ay) / dy; if (t > 0 && t < t0 && inside(i, ax + dx * t, az + dz * t)) t0 = t; } }); return t0; };
  // tinggi atap gedung yang masih berdiri di titik ini (-Infinity kalau tidak ada); dipakai peluru dan sinar supaya mengenai gedung
  const roofAt = (x, z) => {
    let top = -Infinity;
    near(x, z, 2, i => { if (inside(i, x, z)) { if (cur[i] < 0.985) top = Math.max(top, topOf(i)); } });
    return top;
  };

  // ---- titik mulai: jalan besar terdekat dari Monas ----
  const monasI = data.names.find(([, n]) => n === 'Monumen Nasional')?.[0], monas = data.art.find(a => /Nasional|Monas/i.test(a[2])) ?? data.art[0], mx = monasI !== undefined ? bx[monasI] : wx(monas[0]), mz = monasI !== undefined ? bz[monasI] : wz(monas[1]); // titik mulai: jalan besar di depan Monas, menghadap ke Monas
  let spawn = { x: 0, z: 0, heading: 0 }, bestD = Infinity;
  // di data ini tidak ada jalan besar di sekitar Monas (irisan terpotong di utara), jadi truk mulai di halaman selatan Monas, menghadap tugu
  for (let off = 120; off < 260; off += 12) { if (buildingAt(mx, mz + off) < 0) { spawn = { x: mx, z: mz + off, heading: Math.PI }; break; } }
  const scatter = (cx, cz, n = 12) => { const out = []; for (let k = 0; out.length < n && k < 400; k++) { const a = hash(k * 3 + 1) * 6.28, d = 14 + hash(k * 5 + 2) * 46, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (buildingAt(x, z) < 0 && buildingAt(x + 3 * K, z) < 0 && buildingAt(x, z + 3 * K) < 0) out.push([x, z]); } return out; };
  prefill(spawn.x, spawn.z, DRAW.ground); TR_.update(spawn.x, spawn.z, DRAW.roads, null, true); HL_?.update(spawn.x, spawn.z, 60, null, true);
  onProgress('Membangun gedung…', 0.92); { let n = 0; while (ensureBld(spawn.x, spawn.z, () => ++n % 25) > 25) await frame(); }
  onProgress('Kota selesai dibangun', 1);
  // semua versi bahan dikompilasi saat memuat supaya tidak tersendat ketika pertama kali terlihat
  const siapkan = (R, scene, camera) => { const ganti = new Map(), tukar = (m, max, dari) => { const asli = m.userData.asli ?? m.material, k = asli.uuid; if (asli.isMeshStandardMaterial && !ganti.has(k + max)) ganti.set(k + max, [m, asli, larut(asli, max)]); if (dari && !ganti.has(k + 'd' + dari)) ganti.set(k + 'd' + dari, [m, asli, larut(asli, dari, true)]); }; /* yang sedang larut: pakai bahan aslinya, larut dua kali membuat shader rusak */ for (const c of cells.values()) for (const [m, , max, dari] of c.l) tukar(m, max, dari); for (const m of TR_.contoh()) tukar(m, DRAW.roads); for (const t of bldTiles) if (t.mesh) { tukar(t.mesh, DRAW.buildings); break; }
    PH.potret(R); keTarget(R, () => { R.compile(scene, camera); for (const g of ganti.values()) g[0].material = g[2]; R.compile(scene, camera); for (const g of ganti.values()) g[0].material = g[1]; }); };
  const BY = makeBayangan({ W, H, X0, Z0, N, rings, tinggi: i => (NG?.milik.get(i) ?? B.h[i]) * K, dasar: i => bbase[i] + .3, tanah: ground, lewati: i => (rata(i) && !NG?.milik.has(i)) || lewat.has(i), kecil: HP }); landUniforms.tUtuh.value = BY.kota; landUniforms.uUtuh.value.copy(BY.peta);
  const petakRel = new Set(), pr = (x, z) => Math.floor(x / 3) * 65536 + Math.floor(z / 3), diRel = (x, z) => petakRel.has(pr(x, z)); for (const c of RL.chains) c.p.forEach((q, i) => { const b = c.p[i + 1]; if (!b || Math.min(q.h, b.h) > 1.5) return; const n = Math.ceil(Math.hypot(b.x - q.x, b.z - q.z) / 2); for (let k = 0; k <= n; k++) for (let a = -4; a <= 4; a += 2) petakRel.add(pr(q.x + (b.x - q.x) * k / n - q.dz * a, q.z + (b.z - q.z) * k / n + q.dx * a)); });
  // untuk rambu.js: titik di tepi jalan yang bukan aspal, gedung, tiang, atau batang pohon; dan bangunan umum yang punya rambu petunjuk
  const tepiBebas = (x, z) => { if (buildingAt(x, z) >= 0 || diAspal(x, z, .05)) return false; const a = Math.floor(x / 8), b = Math.floor(z / 8); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [X, Z] of isiTepi.get((a + i) * 65536 + b + j) ?? []) if (Math.hypot(X - x, Z - z) < 1.1) return false; return true; }, UMUM = { 11: 'masjid', 19: 'anak', 20: 'anak', 21: 'sakit', 24: 'parkir_boleh', 45: 'parkir_boleh' }, umum = []; for (let i = 0; i < data.b.t.length; i++) { const j = UMUM[data.b.t[i]]; if (j) { let x = 0, z = 0, n = 0; for (let k = data.b.o[i]; k < data.b.o[i + 1]; k += 2) { x += data.b.c[k]; z += data.b.c[k + 1]; n++; } umum.push([wx(x / n), wz(z / n), j]); } }
  const nyebrang = Array.from({ length: data.xw.o.length - 1 }, (_, i) => { const a = data.xw.o[i], b = data.xw.o[i + 1] - 2; return [wx((data.xw.c[a] + data.xw.c[b]) / 2), wz((data.xw.c[a + 1] + data.xw.c[b + 1]) / 2)]; });
  const depanPintu = (x, z, m = 0) => RL.gerbang.some(q => { const dx = x - q.x, dz = z - q.z, a = dx * q.fx + dz * q.fz; return a > -7 - m && a < 12 + m && Math.abs(dz * q.fx - dx * q.fz) < 2.6 + m; }); // m: setengah lebar bendanya
  return { depanPintu, diHalaman, batangDi, diAspal, tepiBebas, umum, nyebrang, rakit: jalanan, reklame: RKL, grafiti: GRF, lapangan: LAP, liar: (x, z) => LAHAN?.jenis(x, z) === SEMAK, lahan: LAHAN, isiLahan: LAHAN?.pasang({ group, M: jalanan, tanah: ground, boleh: (x, z, r) => !blocked(x, z) && !diAspal(x, z, r) && !PATUNG_KOTA.some(p => Math.hypot(p[2] - x, p[3] - z) < p[5] / 2 + 2.6), addObstacle: addOb }), halte: dataHalte && { ...dataHalte, tepi: stopsHalte, rambu: dataHalte.tepi }, geladak: RD.geladak, jpo: RD.jpo, diAir: basah, diKali: (x, z) => basah(x, z, .5, 5), sisi: sisiDinding, negara: NG, mancur: MANCUR, batang, kacaDekat, kuatKaca, batasi, semak: PH.semak, semakTol: RD.semakTol, lampuDekat: (calon, x, z) => { RD.lampuDekat(calon, x, z); TOL?.lampu(calon, x, z); TAMAN?.lampu(calon, x, z); RKL?.lampu(calon, x, z); }, taman: TAMAN, siapkan, bayangan: BY, gantung, group, bukaTanah, lantaiBawah: UB.lantai, heightAt: injak, tanah: ground, tanahU: { tAtlas: landUniforms.tAtlas, tLand: landUniforms.tLand, uLandO: landUniforms.uLandO, uLandS: landUniforms.uLandS }, uTime, hijau: (x, z, kasar) => { /* kasar: seluruh kota sekaligus (peta kabut), tanpa mengurai lantai halaman */ if (UB.lantai(x, z, -1e4) !== null && UB.lantai(x, z, 1e4) !== null) return false; /* turunan underpass */ const t = TR_.rumput(x, z), j = t ? 0 : LAHAN?.jenis(x, z) ?? 0; if (j) return (j === RUMPUT || j === SEMAK || j === MAKAM) && !blocked(x, z) && !diAspal(x, z); const hl = t || kasar ? 0 : diHalaman(x, z); if (hl) return hl === RUMPUT && !blocked(x, z); return t < 0 ? false : t > 0 || (hijau(x, z) && !blocked(x, z) && !diRel(x, z) && WT.waterNear(x, z) < .4); }, diRel, half: { x: W / 2, z: H / 2 }, K, N, spawn, barrels: scatter(spawn.x, spawn.z), damage, damageLine, apiDekat, padamkan, terbakar, rusak: i => cur[i], dasar: i => bbase[i] + .3, update, restore, collapseAll, buildingAt, halang, roofAt, resolve, sinar, state, waterNear: WT.waterNear, airDi: airNyata, set tercebur(f) { tercebur = f; }, get tercebur() { return tercebur; }, waterVisible: WT.visible, heightOf: i => B.h[i] * K, centre: i => [bx[i], bz[i]], gaya: i => bstyle[i], warna: i => [bcol[i * 3], bcol[i * 3 + 1], bcol[i * 3 + 2]], addObstacle: addOb, debris, sekitar: near, net: { data, tol: TOL, pt: PRS, rail: RL, lift: RD.lift, U, wx, wz, RK, street: data.street, sig: Array.from({ length: data.sig.length / 2 }, (_, i) => [wx(data.sig[i * 2]), wz(data.sig[i * 2 + 1])]), L: data.l, art: data.art, names: data.names, B, ring: i => rings[i] }, stats: () => ({ buildings: N, roads: RK.k.length, trees: TR.length / 3, ...RD.stats, live: live.size, tiles: bldTiles.length }) };
}
