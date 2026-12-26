// Semua modul yang disebut kode stasiun ada berkasnya: satu yang hilang membuat seluruh stasiun jatuh ke bentuk sederhana.
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert';
const s = readFileSync('kota/stasiun.js', 'utf8'), P = [...s.match(/const PETAK = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
assert(P.length > 30); for (const f of P) assert(existsSync(`assets/city/stasiun/luar/${f}.glb.gz`), 'petak stasiun hilang: ' + f);
const { INTEGRASI, TURUN, petakSisi } = await import('../kota/integrasi.js'); for (const g of INTEGRASI) assert(existsSync(`assets/city/monumen/${g.f}.glb.gz`), 'gedung integrasi hilang: ' + g.f);
for (const t of Object.values(TURUN)) assert(existsSync(`assets/city/stasiun/luar/${t.f}.glb.gz`), 'tangga halte hilang: ' + t.f);
// petak halte di kiri kanan tangga LRT: tanpa celah dan tanpa tumpang tindih, dari ujung ke ujung
for (const [a, b, t] of [[-38.4, 38.4, -18.35], [-51.5, 51.5, -26.05], [-26.2, 26.2, -2.67], [-20, 20, -15.6]]) { let x = a; for (const [c, k] of [...petakSisi(a, b, t, 6), [t, 8 / 6]].sort((p, q) => p[0] - q[0])) { assert(Math.abs(c - k * 3 - x) < .5, `celah di ${x}`); assert(k > .6 && k < 1.5); x = c + k * 3; } assert(Math.abs(x - b) < .5); }
console.log('petak OK', P.length, 'modul,', INTEGRASI.length, 'gedung integrasi');
