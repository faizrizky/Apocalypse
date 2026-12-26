import assert from 'node:assert'; import { petakAtap } from '../kota/atap.js';
const putar = (P, a) => P.flatMap(([x, z]) => [x * Math.cos(a) - z * Math.sin(a) + 50, x * Math.sin(a) + z * Math.cos(a) - 20]);
const di = (R, x, z) => R.some(k => Math.abs((x - k.x) * k.ux + (z - k.z) * k.uz) < k.L + .01 && Math.abs((z - k.z) * k.ux - (x - k.x) * k.uz) < k.W + .01), titik = (x, z, a) => putar([[x, z]], a);
for (const a of [0, .4, 2.1]) {
  assert.equal(petakAtap(putar([[0, 0], [12, 0], [12, 8], [0, 8]], a), 9).length, 1);
  const L = petakAtap(putar([[0, 0], [40, 0], [40, 10], [12, 10], [12, 30], [0, 30]], a), 9); assert.equal(L.length, 2);                    // rumah L: dua atap
  assert(di(L, ...titik(6, 25, a)) && di(L, ...titik(35, 5, a)) && !di(L, ...titik(25, 20, a)), 'halaman rumah L tidak boleh beratap');
  const U = petakAtap(putar([[0, 0], [30, 0], [30, 20], [20, 20], [20, 8], [10, 8], [10, 20], [0, 20]], a), 9); assert(U.length >= 3 && !di(U, ...titik(15, 15, a)));
}
assert.equal(petakAtap(putar([[0, 0], [40, 0], [40, 30], [0, 30]], 0), 9), null); assert.equal(petakAtap([0, 0, 20, 0, 0, 20], 9), null); console.log('atap OK'); // terlalu lebar; segitiga
