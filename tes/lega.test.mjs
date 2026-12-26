// node tes/lega.test.mjs
import assert from 'node:assert';
import { potongPagar, makeLega } from '../kota/lega.js';
const R = { k: [5], o: [0, 4], c: [0, -400, 0, 400], w: [6], y: [0] }; // jalan lurus searah z selebar 6 m
const B = potongPagar({ k: [1, 1], h: [0, 0], o: [0, 4, 8], c: [-100, 0, 100, 0, 100, -80, 100, 80] }, R);
assert.equal(B.k.length, 3, 'pagar melintang jadi dua, yang sejajar di luar tetap utuh'); for (let i = 0; i < B.c.length; i += 2) assert(Math.abs(B.c[i]) >= 13, `titik pagar di jalan ${B.c[i]}`); assert.deepEqual(B.c.slice(-4), [100, -80, 100, 80]);
const sample = (r, s, o) => Object.assign(o, { x: 0, z: s, dx: 0, dz: 1 }), r = { len: 40, w: 8 };
const L = makeLega({ sample, halang: (x, z) => x > 1 && z > 18 && z < 22 }); // sudut gedung menjorok dari sisi +x
assert(Math.abs(L.letak(r, 2, 2, 1) - 2) < 1e-6, 'jauh dari gedung tetap di lajurnya'); assert(L.letak(r, 20, 2, 1) <= .01, 'di samping gedung bergeser'); assert(L.lebar(r) > 4.4 && L.lebar(r) < 5.4);
const T = { len: 20, w: 5 }; assert.equal(makeLega({ sample, halang: () => true }).lebar(T), 0, 'jalan yang tertutup gedung'); assert.equal(makeLega({ sample, halang: () => false }).lebar({ len: 9, w: 5 }), 5);
console.log('lega ok');
