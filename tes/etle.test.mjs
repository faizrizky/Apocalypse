// node tes/etle.test.mjs  (butuh paket three; tanpa itu jalankan salinannya seperti tes/tabrak.test.mjs)
import assert from 'node:assert';
const { letakEtle, terang, langgar } = await import('../kota/etle.js');
// dua jalan satu arah dan satu jalan dua arah bertemu di (0, 0); tol lewat di sampingnya
const roads = [{ k: 1, len: 200, ow: true, w: 12, p: [-200, 0, 1, 0] }, { k: 2, len: 200, ow: false, w: 14, p: [0, -200, 0, 1] }, { k: 0, len: 400, ow: true, w: 11, p: [-200, 30, 1, 0] }];
const net = { roads, sample: (r, s, o) => Object.assign(o, { x: r.p[0] + r.p[2] * s, z: r.p[1] + r.p[3] * s, dx: r.p[2], dz: r.p[3] }), dekat: (x, z, ok) => ok(roads[1]) ? { id: 1, s: z + 200, d: 7 } : null }, lajur = r => r.ow ? 3 : 2;
const { gantri } = letakEtle({ net, K: 1, lajur, titik: [['A', 0, 0, 4, 45]] });
assert.equal(gantri.length, 2, 'dua arah datang, tol tidak ikut'); for (const g of gantri) assert(g.road !== 2 && g.unit.length === lajur(roads[g.road]));
const a = gantri.find(g => g.road === 0); assert(Math.abs(a.x + 45) < 9 && a.z < -6, 'di kiri arah maju (+x -> kiri = -z)'); assert(a.jebak < a.s, 'garis jebak sebelum gantri'); assert(a.unit.every(u => u > 1.3 && u < a.L), 'kamera di atas lajur, tidak melewati ujung lengan');
assert.equal(letakEtle({ net, K: 1, lajur, titik: [['T', 0, 30, 2, 0, 1]] }).gantri[0].road, 2); assert.equal(letakEtle({ net, K: 1, lajur, bebas: () => false, titik: [['A', 0, 0, 4, 45]] }).gantri.length, 0, 'tidak di dalam gedung');
const puncak = []; for (let t = 0; t < .6; t += .002) if (terang(t) > terang(t - .002) + .3) puncak.push(t); assert.equal(puncak.length, 3, 'tiga kedipan'); assert(terang(.5) < .01);
assert.equal(langgar({ batas: 50 }, 52), null); assert(langgar({ batas: 50 }, 80)[0].startsWith('80 km')); assert(/merah/.test(langgar({ batas: 50 }, 20, true)[0]));
console.log('etle OK');
