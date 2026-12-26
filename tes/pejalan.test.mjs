// Pejalan kaki berjalan di trotoar yang bebas: di belakang bedeng tanaman, atau di depannya bila pagar tanamannya di sisi dalam.
import assert from 'node:assert/strict';
import { makeWalk } from '../kota/pejalan.js';
import { jalanKaki, jalurJalan, rencanaTepi } from '../kota/tepi.js';

const jalan = (nama, halang = () => false) => { // satu jalan lurus 200 m, lebar 10 m, menurut sumbu x
  const r = { p: [0, 0, 200, 0], len: 200, w: 10, k: 2, id0: 0, n0: 0, n1: 1, z0: 3, z1: 3 }, sample = (r, s, o) => Object.assign(o, { x: s, z: 0, dx: 1, dz: 0 }), node = { e: [[0, 0]] };
  const net = { roads: [r], nodes: [node, node], grid: new Map([['a', [0]]]), gk: () => 'a', sample, arah: () => [1, 0], dekat: () => null }, city = { net: { street: [nama], RK: { n: [0] } }, halang, resolve: () => false };
  return { r, net, sample, W: makeWalk({ net, TF: { cells: new Map(), stops: new Map() }, K: 1, ground: () => 0, city }) }; };
const rentang = (nama, halang) => { const { W } = jalan(nama, halang), d = []; for (let i = 0; i < 60; i++) { const p = W.spawn(100, 0, i * 3.7 + 1, 5); if (!p) continue; p.D = 99; W.step(p, .03); for (let k = 0; k < 90; k++) W.step(p, .05); d.push(Math.abs(p.z) - 5); } assert(d.length > 20, `${nama}: ${d.length} orang`); return [Math.min(...d), Math.max(...d)]; };
for (const nama of ['Jalan Uji', 'Jalan Profesor Doktor Satrio', 'Jalan Gerbang Pemuda', 'Jalan Pattimura', 'Jalan Tomang Raya', 'Jalan Teuku Umar']) {
  const { r, sample } = jalan(nama), T = rencanaTepi(3, { r, sample, trotoar: (x, z) => Math.abs(z) > 5.1 && Math.abs(z) < 11, kosong: () => true, jalan: () => null, nama }).filter(e => /^tt_(bak|pagar)$/.test(e.m) || (e.m === 'jl_bolar' && nama.includes('Satrio'))), [a, b] = rentang(nama);
  assert(T.every(e => { const t = Math.abs(e.z) - 5, m = e.m === 'jl_bolar' ? .1 : .47; return t + m < a - .2 || t - m > b + .2; }), `${nama}: orang di ${a.toFixed(2)}..${b.toFixed(2)} m menabrak bedeng`); }
{ const [a, b] = rentang('Jalan Gerbang Pemuda', (x, z) => Math.abs(z) > 7.6); assert(b < 2.5 && a > 1.3, 'trotoar sempit: kembali ke jarak biasa'); assert(jalanKaki('Jalan Gerbang Pemuda') > 2.7 && jalurJalan('Jalan Gerbang Pemuda').b.length === 2); }
console.log('pejalan OK');
