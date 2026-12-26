import assert from 'node:assert'; import { makeNet } from '../kota/jaringan.js';
// jalan lurus 40 × 100 m, ditambah satu ruas yang tidak terhubung ke mana pun di dekat ujungnya
const jalan = Array.from({ length: 40 }, (_, i) => [i * 100, 0, i * 100 + 100, 0]); jalan.push([0, 60, 80, 60]);
const RK = { k: jalan.map(() => 3), w: jalan.map(() => 8), ow: jalan.map(() => 0), ln: jalan.map(() => 2), o: [0], c: jalan.flat() }; for (const j of jalan) RK.o.push(RK.o.at(-1) + j.length);
const net = makeNet({ RK, wx: v => v, wz: v => v, K: 1, lift: () => null }), di = (x, z) => net.dekat(x, z, () => true, 3);
let dilihat = 0; const hitung = { padat: () => (dilihat++, 0) }, rute = (a, b, o) => { dilihat = 0; return net.rute(a, b, { ...hitung, ...o }); };
const dekat = [di(350, 0), di(50, 0)], biasa = rute(...dekat); assert(biasa?.length === 4, 'rute empat ruas');
assert.deepEqual(rute(...dekat, { jauh: 900 }), biasa, 'batas jarak tidak mengubah rute yang dekat');
assert.equal(rute(di(350, 0), di(40, 60)), null, 'tujuan tak terhubung'); const semua = dilihat;
assert.equal(rute(di(350, 0), di(40, 60), { jauh: 900 }), null); assert(dilihat < semua / 2, `pencarian dibatasi: ${dilihat} dari ${semua} ruas`);
console.log('jaringan OK');
