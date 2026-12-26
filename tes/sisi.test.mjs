// Sisi gedung: ruko deret di tepi jalan harus punya satu muka, dinding rapat di antara dua ruko, dan belakang yang membelakangi jalan.
import assert from 'node:assert/strict'; import { sisiGedung, mampat } from '../scripts/sisi.mjs';
const q = v => v.map(n => n * 4), kotak = (x, z, w, d) => q([x, z, x + w, z, x + w, z + d, x, z + d]);
const c = [...kotak(0, 5, 5, 12), ...kotak(5.5, 5, 5, 12), ...kotak(30, 5, 6, 12).reduce((a, v, i, s) => i % 2 ? a : [...a, s[s.length - 2 - i], s[s.length - 1 - i]], [])]; // gedung ketiga berputar terbalik
const b = { h: [9, 9, 6], o: [0, 8, 16, 24], c }, r = { k: [4], y: [0], o: [0, 4], c: q([-40, 0, 80, 0]) }, s = sisiGedung({ b, r });
const arah = (i, nz) => { let P = []; for (let k = b.o[i]; k < b.o[i + 1]; k += 2) P.push([b.c[k], b.c[k + 1]]); let L = 0; P.forEach((p, k) => { const w = P[(k + 1) % 4]; L += p[0] * w[1] - w[0] * p[1]; }); if (L < 0) P.reverse(); return P.map((p, k) => { const w = P[(k + 1) % 4], l = Math.hypot(w[0] - p[0], w[1] - p[1]); return [(w[1] - p[1]) / l, -(w[0] - p[0]) / l, s[b.o[i] / 2 + k]]; }); };
for (const i of [0, 1, 2]) { const A = arah(i); assert.equal(A.find(a => a[1] < -.9)[2], 0, 'muka menghadap jalan'); assert.equal(A.find(a => a[1] > .9)[2], 2, 'belakang'); }
assert.equal(arah(0).find(a => a[0] > .9)[2], 3, 'dinding di antara dua ruko'); assert.equal(arah(1).find(a => a[0] < -.9)[2], 3); assert.equal(arah(0).find(a => a[0] < -.9)[2], 1, 'samping bebas');
const m = mampat(Uint8Array.from([0, 1, 2, 3, 3])); assert.deepEqual([...m], [0 | 1 << 2 | 2 << 4 | 3 << 6, 3]); console.log('sisi OK');
