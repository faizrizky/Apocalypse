import assert from 'node:assert'; import fs from 'node:fs';
// isiDenah diambil dari sumbernya: berkas aslinya mengimpor three dari CDN
const s = fs.readFileSync(new URL('../kota/bayangan.js', import.meta.url), 'utf8'), isiDenah = new Function(s.slice(s.indexOf('export const isiDenah'), s.indexOf('const TITIK')).replace('export ', '') + 'return isiDenah')();
const luas = r => { const T = new Set(); isiDenah(r, 0, 0, 1, 20, 20, i => T.add(i)); return T.size; };
assert.equal(luas([2, 2, 12, 2, 12, 7, 2, 7]), 50, 'persegi panjang'); assert.equal(luas([0, 0, 10, 0, 10, 10, 5, 10, 5, 5, 0, 5]), 75, 'bentuk L'); assert.equal(luas([-5, -5, 30, -5, 30, 30, -5, 30]), 400, 'dipotong tepi peta');
console.log('bayangan OK');
