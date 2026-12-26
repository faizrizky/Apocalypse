// Gedung negara: isi paket cocok dengan denah kota, indeksnya sah, modelnya berdiri di atas denahnya sendiri, dan nama panjang dibelah seimbang.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import assert from 'node:assert/strict';
import { bacaNegara, baris } from '../kota/negara.js';
const buka = f => gunzipSync(readFileSync(new URL('../assets/city/' + f, import.meta.url))), B = JSON.parse(buka('city.json.gz')).b, NG = bacaNegara(new Uint8Array(buka('negara.bin.gz')), B.h);
assert.ok(NG.gedung.length > 120 && NG.sisa.length > 400); assert.equal(new Set(NG.g.map(g => g.i)).size, NG.g.length, 'gedung dobel');
for (const { data: g, utama, rinci } of NG.gedung) {
  assert.ok(g.n && g.h > 3 && g.r < 160, g.n); const p = utama.attributes.position, n = p.count; let lo = 1e9, luar = 0;
  for (const geo of [utama, rinci]) if (geo) for (const k of geo.index.array) if (k >= n) assert.fail('indeks di luar titik: ' + g.n);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of [g.i, ...g.l]) for (let k = B.o[i]; k < B.o[i + 1]; k += 2) { const x = B.c[k] / 4 - g.c[0], z = B.c[k + 1] / 4 - g.c[1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (const k of utama.index.array) { lo = Math.min(lo, p.getY(k)); luar = Math.max(luar, x0 - p.getX(k), p.getX(k) - x1, z0 - p.getZ(k), p.getZ(k) - z1); } assert.ok(lo > -.5 && lo < 1, 'melayang: ' + g.n + ' ' + lo); assert.ok(luar < 13, `keluar denah ${luar.toFixed(1)} m: ${g.n}`);
  for (let k = 0; k < n; k++) if (utama.attributes.color.array[k * 4 + 1] >= NG.b.length) assert.fail('bahan tidak ada: ' + g.n);
}
for (const i of [80, 36432, 22953, 2370, 3738]) assert.ok(NG.milik.has(i)); assert.ok(NG.milik.get(82) > 70, 'tinggi asli tersimpan');
assert.deepEqual(baris('DPR'), ['DPR']); const b = baris('KEMENTERIAN KOORDINATOR BIDANG PEREKONOMIAN'); assert.equal(b.length, 2); assert.ok(Math.abs(b[0].length - b[1].length) < 14);
console.log('negara ok', NG.gedung.length, 'model', NG.sisa.length, 'lain');
