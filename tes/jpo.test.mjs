// JPO: tiap ujungnya bisa dituruni, tangganya landai, dan tidak ada pagar yang menutup jalan orang di bordesnya.
import fs from 'node:fs'; import zlib from 'node:zlib'; import assert from 'node:assert/strict';
import { betulkanJpo, susunJpo, turunTangga, BORDES, TINGGI } from '../kota/jpo.js'; import { MODEL_JALAN, gayaJpo, rangkaian } from '../kota/jalanan.js';
const c = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../assets/city/city.json.gz', import.meta.url)))), betul = betulkanJpo(c.r, c.u * 2), J = susunJpo(c.r, c.u * 2);
assert(betul >= 4 && !betulkanJpo(c.r, c.u * 2), 'pembetulan data JPO berulang'); assert(J.tinggi.size >= 100 && J.tangga.length > 100);
for (const { P } of J.tangga) { const l = P.at(-1)[2]; assert(l >= 7.6 && l < 10.7, `tangga ${l} m`); assert(TINGGI / (l - BORDES) < .95, 'tangga terlalu curam'); assert.equal(turunTangga(l, BORDES), TINGGI); assert.equal(turunTangga(l, l), 0); }
const kepala = new Set(J.tangga.map(t => t.n)), semua = [...J.tinggi, ...J.datar]; // dari tiap JPO harus ada jalan ke tanah
const grup = new Map(); rangkaian(semua.map(i => J.ruas(i).map(q => q[3]))).forEach((a, k) => (grup.get(a) ?? grup.set(a, []).get(a)).push(semua[k]));
for (const G of grup.values()) assert(G.some(i => J.ujung.get(i)?.includes(undefined) || J.ruas(i).some(q => kepala.has(q[3]))), `JPO ${G} tidak punya jalan turun`);
for (const b of J.bordes.values()) assert(b.tutup.length <= 3 && !b.tutup.includes(0));
assert.deepEqual(rangkaian([[1, 2], [3, 4, 5], [2, 9, 4], [7, 8]]).map((v, i, l) => l.indexOf(v)), [0, 0, 0, 3]);
assert.equal(gayaJpo(2247, 4021, .9), 'karat'); assert.equal(gayaJpo(-9e3, 0, .5), 'putih');
for (const n of MODEL_JALAN) assert(fs.existsSync(new URL(`../assets/city/kota/${n}.glb.gz`, import.meta.url)), n);
console.log('jpo OK', J.tinggi.size, 'JPO', J.tangga.length, 'tangga', J.bordes.size, 'bordes');
