// node tes/tutup.test.mjs — yang dinyatakan tertutup harus benar-benar tidak punya garis pandang
import assert from 'node:assert';
import { mulaiTutup, tambahTutup, selesaiTutup, tertutup, matikanTutup } from '../kota/tutup.js';
const kotak = (x, z, a, b) => [x - a, z - b, x + a, z - b, x + a, z + b, x - a, z + b];
mulaiTutup(0, 2, 0); tambahTutup(kotak(40, 0, 5, 30), 20); selesaiTutup();
assert(tertutup(80, 90, -5, 5, 5), 'di belakang gedung'); assert(!tertutup(80, 90, -5, 5, 80), 'menjulang di atasnya'); assert(!tertutup(20, 24, -2, 2, 3), 'di depan gedung'); assert(!tertutup(80, 90, 40, 90, 5), 'mengintip di samping'); assert(!tertutup(-90, -80, -5, 5, 5), 'arah lain');
mulaiTutup(40, 2, 0); tambahTutup(kotak(40, 0, 5, 30), 20); selesaiTutup(); assert(!tertutup(80, 90, -5, 5, 5), 'kamera di dalam gedung');
matikanTutup(); assert(!tertutup(80, 90, -5, 5, 5), 'mati');
// adegan acak dibandingkan dengan sinar sungguhan
let b = 7; const r = () => (b = b * 16807 % 2147483647) / 2147483647; let sembunyi = 0;
for (let t = 0; t < 300; t++) {
  const cy = r() < .3 ? 30 + r() * 60 : 2, G = []; for (let i = 0; i < 40; i++) { const w = r() * TAU(), R = 15 + r() * 160, L = r() < .3; const x = Math.cos(w) * R, z = Math.sin(w) * R, a = 3 + r() * 18, c = 3 + r() * 18; G.push({ h: 4 + r() * 40, P: L ? [x - a, z - c, x + a, z - c, x + a, z, x, z, x, z + c, x - a, z + c] : kotak(x, z, a, c) }); }
  const potong = (g, X, Y, Z) => { const n = g.P.length, ts = []; let dalam = false; for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const ax = g.P[j], az = g.P[j + 1], ex = g.P[i] - ax, ez = g.P[i + 1] - az, D = X * ez - Z * ex; if (Math.abs(D) < 1e-9) continue; const u = (ax * ez - az * ex) / D, v = (ax * Z - az * X) / D; if (v >= 0 && v <= 1 && u > 0 && u < 1) ts.push(u); } return ts.some(u => cy + (Y - cy) * u <= g.h) || dalam; };
  mulaiTutup(0, cy, 0); for (const g of G) tambahTutup(g.P, g.h); selesaiTutup();
  for (let k = 0; k < 60; k++) { const w = r() * TAU(), R = 30 + r() * 250, x = Math.cos(w) * R, z = Math.sin(w) * R, s = 1 + r() * 10, y = 1 + r() * 15; if (!tertutup(x - s, x + s, z - s, z + s, y)) continue; sembunyi++;
    for (let q = 0; q < 40; q++) { const X = x + (r() * 2 - 1) * s, Z = z + (r() * 2 - 1) * s, Y = r() * y; assert(G.some(g => potong(g, X, Y, Z)), `terlihat padahal disembunyikan (adegan ${t})`); } }
}
function TAU() { return Math.PI * 2; }
assert(sembunyi > 1000, 'tidak ada yang disembunyikan: ' + sembunyi); console.log('tutup ok,', sembunyi, 'kotak tersembunyi, semuanya benar');
