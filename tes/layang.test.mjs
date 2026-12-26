// Sambungan jalan layang tidak patah, tanjakannya masuk akal, dan ujung yang menyentuh tanah memang turun ke tanah.
import fs from 'node:fs'; import zlib from 'node:zlib'; import assert from 'node:assert/strict';
import { nk, simpulLayang, profil } from '../kota/layang.js';
const c = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../assets/city/city.json.gz', import.meta.url)))), RK = c.r, m = c.u * 2, { h, H } = simpulLayang(RK, m, c.l), U = new Map(); let curam = [0], n = 0;
for (let i = 0; i < RK.k.length; i++) { if (!(RK.y[i] > 0) || RK.k[i] === 7) continue; const a = RK.o[i], b = RK.o[i + 1] - 2; let len = 0; for (let j = a + 2; j <= b; j += 2) len += Math.hypot(RK.c[j] - RK.c[j - 2], RK.c[j + 1] - RK.c[j - 1]) / m; const A = nk(RK.c[a], RK.c[a + 1]), B = nk(RK.c[b], RK.c[b + 1]), hA = h.get(A), hB = h.get(B); if (len < 60 && hA === undefined && hB === undefined) continue; n++;
  const p = profil(H.get(i), len, hA, hB); for (const [k, y] of [[A, p(0)], [B, p(len)]]) (U.get(k) ?? U.set(k, []).get(k)).push(y);
  if (hA === undefined) assert(Math.abs(p(0)) < .01, `ruas ${i} tidak menyentuh tanah`); if (hB === undefined) assert(Math.abs(p(len)) < .01, `ruas ${i} tidak menyentuh tanah`);
  if (hA !== undefined && hB !== undefined) for (let v = 0; v < len; v += 2) { const s = Math.abs(p(Math.min(len, v + 2)) - p(v)) / 2; if (s > curam[0]) curam = [s, i, len, hA, hB]; assert(p(v) > -.01, `ruas ${i} masuk ke tanah`); } }
for (const [k, l] of U) assert(Math.max(...l) - Math.min(...l) < .05, `sambungan patah ${k}: ${l}`);
assert(curam[0] < .22, `tanjakan di antara dua simpul terlalu curam: ${curam}`);
console.log('layang OK', n, 'ruas', U.size, 'simpul, tanjakan sambungan terbesar', (curam[0] * 100).toFixed(1) + '%');
