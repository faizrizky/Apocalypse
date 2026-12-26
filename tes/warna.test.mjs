import assert from 'node:assert'; import fs from 'node:fs';
// rumus suhu warna dan Panini diuji tanpa browser: impor three diganti pengganti kecil yang cukup untuk Matrix3 dan Vector3
const src = fs.readFileSync(new URL('../inti/warna.js', import.meta.url), 'utf8'), ambil = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const mul = (A, B) => A.map((_, i) => [0, 1, 2].reduce((s, k) => s + A[Math.floor(i / 3) * 3 + k] * B[k * 3 + i % 3], 0));
class Matrix3 { constructor() { this.e = [1, 0, 0, 0, 1, 0, 0, 0, 1]; } set(...v) { this.e = v; return this; } clone() { return new Matrix3().set(...this.e); } copy(m) { this.e = [...m.e]; return this; } multiply(m) { this.e = mul(this.e, m.e); return this; }
  invert() { const [a, b, c, d, e, f, g, h, i] = this.e, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g); this.e = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map(v => v / D); return this; } }
class Vector3 { constructor(x, y, z) { Object.assign(this, { x, y, z }); } applyMatrix3({ e }) { return new Vector3(e[0] * this.x + e[1] * this.y + e[2] * this.z, e[3] * this.x + e[4] * this.y + e[5] * this.z, e[6] * this.x + e[7] * this.y + e[8] * this.z); } }
const { suhu, panini } = new Function('THREE', (ambil('const siangXy', '// Proyeksi Panini') + ambil('export const panini', 'const U = ')).replaceAll('export ', '') + 'return { suhu, panini };')({ Matrix3, Vector3 });
const putih = K => { const { e } = suhu(K); return [0, 1, 2].map(i => e[i * 3] + e[i * 3 + 1] + e[i * 3 + 2]); };
putih(6500).forEach(v => assert(Math.abs(v - 1) < 1e-6)); const h = putih(4000), s = putih(10000); assert(h[0] > 1.1 && h[2] < .75 && s[0] < .95 && s[2] > 1.1, `${h} ${s}`); // rendah = hangat, tinggi = sejuk
for (const d of [.2, .85]) for (const [tx, ty] of [[1, .56], [1.6, .9]]) { for (const x of [-1, -.6, .3, 1]) for (const y of [-1, .4]) { // bolak-balik: gambar perspektif -> Panini maju -> kebalikannya
  const f0 = Math.atan(tx), e = (d + 1) * Math.sin(f0) / (d + Math.cos(f0)), f = Math.atan(x * tx), t = y * ty * Math.cos(f), S = (d + 1) / (d + Math.cos(f)), [X, Y] = panini(S * Math.sin(f) / e, S * t / (e * ty / tx), d, tx, ty); assert(Math.abs(X - x) < 1e-9 && Math.abs(Y - y) < 1e-9, [x, y, X, Y].join()); }
  const [X, Y] = panini(1, 1, d, tx, ty); assert(Math.abs(X - 1) < 1e-9 && Math.abs(Y - 1) < 1e-9); } // sudut layar tepat menutup
// jam langit: laju yang dipakai per frame sama dengan turunan jam yang dipakai multiplayer; satu putaran tetap satu hari
const atm = fs.readFileSync(new URL('../inti/atmosphere.js', import.meta.url), 'utf8'), { jamLangit, lajuLangit } = new Function(atm.match(/export const jamLangit = .*/)[0].replace('export ', '') + '\n return { jamLangit, lajuLangit };')();
for (const f of [.1, .8, 1.5, 2.6, 4, 5.9]) { const d = (jamLangit(f + 1e-5) - jamLangit(f - 1e-5)) / 2e-5; assert(Math.abs(d - lajuLangit(jamLangit(f))) < 1e-4, `${f} ${d}`); } assert(lajuLangit(0) === .5 && Math.abs(lajuLangit(Math.PI / 2) - 2) < 1e-9);
console.log('warna OK');
