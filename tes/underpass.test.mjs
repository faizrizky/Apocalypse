import assert from 'node:assert'; import { koridor, DALAM } from '../kota/underpass.js';
// jalan lurus 200 m ke timur, tertutup di 80..120 m, tanah miring 1 %
const data = { r: { k: [2], w: [6.6], o: [0, 4], c: [0, 0, 200, 0] }, bawah: [[0, 80, 120]] }, g = x => x * .01, U = koridor({ data, wx: v => v, wz: v => v, ground: g }), dekat = (a, b) => Math.abs(a - b) < .02;
assert(dekat(U.lantai(100, 0, -5), g(100) - DALAM)); assert.equal(U.lantai(100, 0, g(100)), null); // di bawah atap: lantai terowongan; di atasnya: tanah biasa
assert(dekat(U.lantai(40, 2, 0), g(40) - DALAM / 2)); assert.equal(U.lantai(40, 6, 0), null); assert.equal(U.lantai(300, 0, 0), null); // turunan terbuka, di luar dinding, di luar jalan
let naik = 0; for (let x = 1; x < 200; x++) naik = Math.max(naik, Math.abs(U.lantai(x, 0, -9) - U.lantai(x - 1, 0, -9))); assert(naik < .13, naik); // landai: tidak lebih dari 13 %
assert(U.kotak.every(q => q.x + q.k.a1 < 80.2 || q.x + q.k.a0 > 119.8)); console.log('underpass OK');
