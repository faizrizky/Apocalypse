// Logo gedung PT: nomor gedung masih cocok dengan nama di data peta, dan pemilihan dinding menghadap keluar serta melewati dinding yang tertutup.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import assert from 'node:assert/strict';
import { PT, MAHKOTA, sisiLogo } from '../kota/perusahaan.js';
const d = JSON.parse(gunzipSync(readFileSync(new URL('../assets/city/city.json.gz', import.meta.url)))), nama = new Map(d.names), glb = JSON.parse(gunzipSync(readFileSync(new URL('../assets/city/kota/pt_tulisan.glb.gz', import.meta.url))).subarray(20).toString('utf8').split('\u0000')[0].replace(/\}[^}]*$/, '}'));
const ada = new Set(glb.nodes.map(n => n.name.replace('pt__', '')));
for (const [i, n, t] of PT) { assert.ok(i < d.b.h.length); if (n) assert.ok(nama.get(i)?.startsWith(n), `${i}: ${nama.get(i)} bukan ${n}`); assert.ok(ada.has(t), 'tulisan tidak ada: ' + t); }
for (const [, i, x, z] of MAHKOTA) { const a = d.b.o[i], X = d.b.c[a] / 4 + 1717.9, Z = d.b.c[a + 1] / 4 - 104.5; assert.ok(Math.hypot(X - x, Z - z) < 65, 'mahkota jauh dari gedungnya: ' + i); }
const kotak = [0, 0, 20, 0, 20, 30, 0, 30], S = sisiLogo(kotak, 100, 4, { sisi: 4 });
assert.equal(S.length, 4); for (const s of S) { const px = s.x + s.nx, pz = s.z + s.nz; assert.ok(px < 0 || px > 20 || pz < 0 || pz > 30, 'logo menghadap ke dalam'); assert.ok(s.s * 4 <= s.len && s.y + s.s < 100); }
assert.ok(sisiLogo(kotak, 100, 4, { tertutup: x => x < 0 }).every(s => s.nx > -.5));
console.log('perusahaan ok', PT.length);
