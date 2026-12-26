// Grafiti: selalu muat di dindingnya, tidak melewati puncak atau tanah, tidak saling menindih, dan hanya di dinding yang memang buta.
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import assert from 'node:assert/strict'; import { susunGrafiti } from '../kota/grafiti.js';
const D = []; for (let i = 0; i < 400; i++) D.push({ ax: 0, az: i * 50, bx: 2 + i % 17, bz: i * 50, nx: 0, nz: 1, y0: 3, y1: 3 + 1.2 + i % 9, benih: i * 7 + 1 });
const L = susunGrafiti(D); assert.ok(L.length > 300); const per = new Map(); for (const g of L) { const d = D[Math.round((g.z - .02) / 50)], n = d.bx; assert.ok(g.x - g.w / 2 > -.01 && g.x + g.w / 2 < n + .01, 'keluar tepi dinding'); assert.ok(g.y - g.h / 2 >= 3 && g.y + g.h / 2 <= d.y1 + .01, 'keluar tinggi dinding ' + [g.y, g.h, d.y1]); (per.get(d) ?? per.set(d, []).get(d)).push(g); }
for (const l of per.values()) { l.sort((a, b) => a.x - b.x); for (let i = 1; i < l.length; i++) assert.ok(l[i].x - l[i].w / 2 >= l[i - 1].x + l[i - 1].w / 2, 'saling menindih'); }
const M = JSON.parse(readFileSync(new URL('../assets/city/grafiti.json', import.meta.url))), S = gunzipSync(readFileSync(new URL('../assets/city/sisi.bin.gz', import.meta.url))), C = JSON.parse(gunzipSync(readFileSync(new URL('../assets/city/city.json.gz', import.meta.url))));
assert.ok(M.length > 1000 && M.length < 5000, 'jumlah dinding ' + M.length); for (const [i, k] of M) { const q = C.b.o[i] / 2 + k; assert.equal(S[q >> 2] >> (q & 3) * 2 & 3, 3, 'dinding berjendela'); }
console.log('grafiti OK', M.length, 'dinding');
