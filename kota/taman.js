// Taman Monas: denahnya (rumput, hutan kota, batu, lapangan, proyek MRT, pohon, perabot) dibuat scripts/taman.py dari OSM; bentuknya mengikuti citra satelit dan Street View yang hanya dilihat.
import * as THREE from 'three';
import { bahanRakit } from './stasiun.js';
import { bayangAmbruk, rusak } from './rusak.js';

export const MODEL_TAMAN = ['tm_pot', 'tm_lampu', 'tm_sorot', 'tm_hoarding', 'jl_bangku', 'jl_sampah', 'tm_main', 'py_krane', 'py_ekskavator', 'py_kontainer', 'py_bahan'];
// [x, z, jenis, arah] patung di taman, dunia dalam meter; letaknya dicocokkan dengan Google Maps
export const PATUNG = [['merak', 'Patung Merak Monas', 1889, -1263.5, 0, 3, 5, .8], ['diponegoro', 'Patung Pangeran Diponegoro', 1683.8, -1256.3, Math.PI, 7, 12, 1.2], ['ikada', 'Patung IKADA', 1675, -764.6, 0, 9, 10, 1.2], ['chairil', 'Patung Chairil Anwar', 1690.5, -1351.8, Math.PI, 3.2, 3.6, .7], ['kartini', 'Patung Kartini', 1925.6, -1005.8, -Math.PI / 2, 6, 4.8, 1]];
export const AIR_MENARI = { x: 1357, z: -1020, r: 21.5 }; // Taman Air Mancur Pesona Monas di kolam barat
const MODEL = { pot: 'tm_pot', lampu: 'tm_lampu', sorot: 'tm_sorot', bangku: 'jl_bangku', sampah: 'jl_sampah', main: 'tm_main', krane: 'py_krane', ekskavator: 'py_ekskavator', kontainer: 'py_kontainer', bahan: 'py_bahan' }, JARAK = { pot: 230, lampu: 420, sorot: 900, bangku: 170, sampah: 170, main: 300, krane: 2400, ekskavator: 420, kontainer: 420, bahan: 260 }, TEBAL = { pot: .42, lampu: .2, sorot: .35, sampah: .5, bangku: .6, main: 2.6, krane: 3, ekskavator: 2.2, kontainer: 2.4, bahan: 1.8 };
const WARNA = { 1: '#56703a', 9: '#3c5029', 6: '#73716c', 7: '#82766a', 8: '#98938a', 10: '#3c6054', 11: '#8c7050', 12: '#5c743c', 13: '#5e6c38', 14: '#6a6a69', 15: '#5a6e3e', 16: '#3e5029', 17: '#8a4a38', 18: '#5a3b36' }; // warna dari jauh, per jenis bidang

const dalam = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
// bidang taman ditambahkan ke daftar petak trotoar (susunan berkasnya sama)
export const gabung = (petak, taman) => { for (const [k, l] of taman) petak.has(k) ? petak.get(k).push(...l) : petak.set(k, l); return petak; };
// jalan setapak yang sudah menjadi bidang tidak digambar lagi, dan pagar proyek masuk ke data pagar kota (jenis 4)
export function siapkan(data, T, U) { data.r.tutup = new Set(T.jalan); const B = data.bar; for (const p of T.proyek) { for (const [x, z] of [...p, p[0]]) B.c.push(x * U, z * U); B.o.push(B.c.length); B.k.push(4); B.h.push(2.4); } }
// lukisan tanah dari jauh: satu jalur per jenis supaya sambungan antarpetak tidak bergaris; tanpa closePath: fill menutupnya sendiri, sedangkan closePath menghitung ulang seluruh jalur tiap kali (7 detik)
export function lukis(g, petak, toPx, X0, Z0, sisi) { for (const j in WARNA) { g.fillStyle = WARNA[j]; g.beginPath(); for (const [k, l] of petak) { const [tx, tz] = k.split(',').map(Number); for (const p of l) if (p.j == j) for (const { x, z } of p.cincin) { x.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](...toPx(X0 + tx * sisi + v, Z0 + tz * sisi + z[i]))); } } g.fill('evenodd'); } }

export function makeTaman({ T, wx, wz, U }) {
  const X = v => wx(v * U), Z = v => wz(v * U), batas = T.batas.map(p => p.map(([x, z]) => [X(x), Z(z)])), perabot = [], lampuT = [], sorotT = [], B = batas.flat(), kotak = [0, 1].flatMap(i => [Math.min(...B.map(p => p[i])), Math.max(...B.map(p => p[i]))]);
  const di = (x, z) => x > kotak[0] && x < kotak[1] && z > kotak[2] && z < kotak[3] && batas.some(p => dalam(p, x, z)), dekatPatung = (x, z, r) => PATUNG.some(p => Math.hypot(p[2] - x, p[3] - z) < p[5] + r);
  // lapangan olahraga: titik dunia -> [sepanjang, melintang, setengah panjang, setengah lebar]
  const L = T.lapangan.map(q => { const p = q.map(([x, z]) => [X(x), Z(z)]), a = [p[1][0] - p[0][0], p[1][1] - p[0][1]], b = [p[3][0] - p[0][0], p[3][1] - p[0][1]], la = Math.hypot(...a), lb = Math.hypot(...b), [u, l, w] = la > lb ? [a, la, lb] : [b, lb, la]; return { x: (p[0][0] + p[2][0]) / 2, z: (p[0][1] + p[2][1]) / 2, ux: u[0] / l, uz: u[1] / l, l: l / 2, w: w / 2 }; });
  const lapangan = (x, z) => { const q = L.reduce((m, q) => Math.hypot(q.x - x, q.z - z) < Math.hypot(m.x - x, m.z - z) ? q : m); return { q, uv: (a, b) => [(a - q.x) * q.ux + (b - q.z) * q.uz, (b - q.z) * q.ux - (a - q.x) * q.uz] }; };
  // pohon data di dalam taman diganti tanaman menurut citra satelit
  const tanam = (list, boleh) => { for (let i = list.length; i--;) if (di(list[i][0], list[i][1])) list.splice(i, 1); T.pohon.forEach(([x, z, j, s], i) => { const a = X(x), b = Z(z); if (!dekatPatung(a, b, 1.5) && boleh(a, b, j)) list.push([a, b, j, s, 5e6 + i * 7]); }); T.perabot.forEach(([x, z, j], i) => { if (j === 'pot' && !dekatPatung(X(x), Z(z), 1)) list.push([X(x), Z(z), 'bugenvil', .78, 6e6 + i * 7]); }); };
  const pasang = ({ M, injak, tileOf, bebas, props, obstacles, genang }) => { const kel = new Map(), O = new THREE.Object3D(), terang = [];
    for (const [x, z, j, r] of T.perabot) { const a = X(x), b = Z(z); if (dekatPatung(a, b, 1) || !bebas(a, b, TEBAL[j])) continue; const k = j + '|' + tileOf(a, b), y = injak(a, b); (kel.get(k) ?? kel.set(k, []).get(k)).push([a, y, b, r]); perabot.push([a, b, j]); obstacles.push([a, b, TEBAL[j]]);
      if (j === 'lampu') { const c = Math.cos(r), s = Math.sin(r); lampuT.push([a, y + 3.5, b, s, 0, c, 0, 190, 160, 112, .3, 22]); terang.push([a, b, r]); } else if (j === 'sorot') { lampuT.push([a, y + 17.4, b, Math.sin(r), 0, Math.cos(r), 0, 1500, 1420, 1280, .5, 62]); sorotT.push([a, b, r]); } }
    for (const [k, l] of kel) { const j = k.split('|')[0]; for (const { geo, bahan, rinci } of M[MODEL[j]]) { const m = new THREE.InstancedMesh(geo, bahanRakit(bahan, true, true), l.length); l.forEach(([a, y, b, r], i) => { O.position.set(a, y, b); O.rotation.set(0, r, 0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.receiveShadow = true; m.castShadow = !rinci; m.customDepthMaterial = bayangAmbruk; m.userData.jarak = rinci ? 90 : JARAK[j]; m.computeBoundingSphere(); props.push(m); } }
    genang(terang); genang(sorotT, 84); };
  const lampu = (calon, x, z) => { for (const l of lampuT) if (Math.abs(l[0] - x) < 140 && Math.abs(l[2] - z) < 140 && rusak.hempasAt(l[0], l[2]) < .3) calon.push([...l]); };
  return { di, dekatPatung, lapangan, tanam, pasang, lampu, perabot, kotak };
}
