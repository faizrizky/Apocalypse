import assert from 'node:assert'; import { tataAula } from '../kota/aula.js';
// letak lift dan pintu kelima stasiun layang (diukur di game): dari pintu mana pun, lift hanya bisa dicapai lewat gerbang, dan perabot tidak menutupi pintu, lift, atau gerbang
for (const [lift, pintu, ujung] of [[[[16, -1], [-17.7, 1]], [[-12, 1], [12, -1]], 32], [[[12, -1], [-12.5, 1]], [[0, 1], [16, -1]], 28], [[[12, -1], [-12.5, 1]], [[0, 1], [0, -1]], 28], [[[12, -1], [-12.5, 1]], [[0, -1]], 28]]) {
  const { baris, isi } = tataAula(lift, pintu, ujung);
  for (const [l] of lift) for (const [p] of pintu) assert(baris.some(([u]) => (u - l) * (u - p) < 0), `lift ${l} tanpa gerbang dari pintu ${p}`);
  for (const [u, a] of baris) assert(pintu.some(([p]) => (p - u) * a > 0));
  const semua = Object.values(isi).flat(); assert(isi.aula_mesin && isi.aula_loket && semua.length > 8); assert.equal(new Set(semua.map(String)).size, semua.length);
  for (const [u, g] of semua) { assert(!pintu.some(([p, s]) => s === g && Math.abs(p - u) < 4.4) && !lift.some(([p, s]) => s === g && Math.abs(p - u) < 3) && !baris.some(([p]) => Math.abs(p - u) < 2.6) && Math.abs(u) + 1.8 <= ujung); }
}
console.log('aula OK');
