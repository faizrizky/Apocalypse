// Bangunan integrasi antarmoda: halte Transjakarta - MRT - LRT - KRL yang disambung langsung (scripts/integrasi-denah.py, scripts/blender-integrasi.py).
import { nk } from './layang.js';
const baris = (L, r) => L.slice(1).flatMap(([x, z], i) => { const [a, b] = L[i], n = Math.ceil(Math.hypot(x - a, z - b) / 6); return Array.from({ length: n + 1 }, (_, k) => [a + (x - a) * k / n, b + (z - b) * k / n, r]); });
const cincin = Array.from({ length: 24 }, (_, i) => [-1500 + 31.75 * Math.cos(i * Math.PI / 12), 6118.7 + 31.75 * Math.sin(i * Math.PI / 12), 3]);
// f: berkas di assets/city/monumen; tapak: lingkaran [x, z, r] yang harus bebas pohon
export const INTEGRASI = [
  { f: 'csw', name: 'Halte CSW Cakra Selaras Wahana', x: -1500, z: 6118.7, size: 75, height: 24, hp: 5, tapak: [...cincin, [-1541, 6117, 13], [-1555, 6117, 6], ...baris([[-1482, 6117], [-1452, 6117]], 5), ...baris([[-1517.8, 5983], [-1517.8, 6084]], 3), ...baris([[-1531, 6097], [-1520, 6086]], 8), ...baris([[-1500, 6152], [-1500, 6180]], 7)] },
  { f: 'jpm', name: 'Jembatan Penyeberangan Multiguna Dukuh Atas', x: 1475, z: 2130, size: 115, height: 14, hp: 4, tapak: [...baris([[1444, 2210], [1459, 2132]], 8), ...baris([[1459, 2132], [1491, 2088], [1500, 2046]], 6), ...baris([[1477, 2033], [1512, 2034], [1517, 2024], [1492, 2019]], 6), ...baris([[1449, 2212], [1461, 2232], [1470, 2234]], 3)] },
];
// jembatan penyeberangan OSM (titik awal ruas, satuan data) yang kini sudah berupa model di atas
export const JPO_DIGANTI = new Set([[-12943, 24753], [-1116, 9392], [-907, 8500], [-597, 9497]].map(p => nk(...p)));
// dinding stasiun yang dibuka supaya lorongnya tersambung: jembatan masuk MRT ASEAN sisi barat dan ujung barat ruang karcis LRT Dukuh Atas
export const BUKAAN = [[-1517.8, 5982.4], [1472.3, 2235]];
// tangga dari lantai tiket LRT turun ke halte Transjakarta di bawahnya (Street View; modul lrt_turun_* dan halte_*_t). u: tengah petak lantai yang berlubang (di antara pintu dan gerbang tiket, tidak kena tiang tengah), arah: turun ke +u atau -u, v: sumbu halte dari sumbu rel, [x, z, h]: tengah atap halte yang dibuka dan arah turunnya
export const TURUN = { Setiabudi: { f: 'lrt_turun_setiabudi', u: 0, arah: -1, v: .2, x: 2019.77, z: 2746.08, h: .2 }, 'Rasuna Said': { f: 'lrt_turun_rasunasaid', u: 8, arah: 1, v: 1.52, x: 2237.68, z: 4082.65, h: -2.9 }, Kuningan: { f: 'lrt_turun_kuningan', u: 8, arah: 1, v: .61, x: 2345.94, z: 4873.08, h: -3.07 } };
// petak halte di kiri dan kanan petak tangga: [tengah, skala] supaya seluruh panjangnya tetap terisi; a, b = batas badan halte, t = tengah petak tangga (8 m)
export const petakSisi = (a, b, t, petak) => [[a, t - 4], [t + 4, b]].flatMap(([p, q]) => { const l = q - p, n = Math.max(1, Math.round(l / petak)); return l < 1 ? [] : Array.from({ length: n }, (_, i) => [p + l * (i + .5) / n, l / n / petak]); });
// kaki tangga masuk stasiun layang yang sebenarnya (OSM, 27 Des 2026) [x, z]: stasiun.js memilih tempat kosong yang paling dekat ke salah satunya
export const KAKI_TANGGA = { ASEAN: [[-1481, 5910], [-1480, 6004]], Setiabudi: [[1997, 2740], [2037, 2686], [2005, 2782]], 'Rasuna Said': [[2209, 4071], [2254, 4052], [2230, 4141], [2249, 4219]], Kuningan: [[2320, 4790], [2328, 5008], [2328, 4961], [2373, 4927]], 'Dukuh Atas': [[1480, 2251], [1544, 2265], [1602, 2277]] };
export const terbuka = (x, z, r = 2.2) => BUKAAN.some(([a, b]) => Math.hypot(a - x, b - z) < r);
