// node tes/rambu.test.mjs  (butuh paket three; tanpa itu jalankan salinannya seperti tes/tabrak.test.mjs)
import assert from 'node:assert';
const { letakRambu, DAUN, PELAT } = await import('../kota/rambu.js');
// jalan utama satu arah ke +x (dua ruas), jalan kecil dua arah dari utara bertemu di (0, 0), dan gang buntu di ujungnya
const mk = (k, w, ow, p, n0, n1, nama) => ({ k, w, ow, p, n0, n1, nama, len: Math.hypot(p[2] - p[0], p[3] - p[1]) });
const roads = [mk(2, 12, true, [-150, 0, 0, 0], 0, 1, 'Jalan Besar'), mk(2, 12, true, [0, 0, 150, 0], 1, 2, 'Jalan Besar'), mk(4, 7, false, [0, -120, 0, 0], 3, 1, 'Jalan Kecil'), mk(5, 5, false, [0, -120, 60, -120], 3, 4, 'Gang Buntu'), mk(5, 5, false, [0, -120, 0, -200], 3, 5, 'Jalan Lain'), mk(5, 5, false, [0, -200, 40, -200], 5, 6, '')];
const nodes = Array.from({ length: 7 }, (_, i) => ({ id: i, x: 0, z: 0, e: roads.flatMap((r, id) => [[r.n0, 0], [r.n1, 1]].filter(a => a[0] === i).map(a => [id, a[1]])) })); roads.forEach(r => { [nodes[r.n0].x, nodes[r.n0].z] = r.p; [nodes[r.n1].x, nodes[r.n1].z] = r.p.slice(2); });
const net = { roads, nodes, sample: (r, s, o) => { const t = s / r.len; o.dx = (r.p[2] - r.p[0]) / r.len; o.dz = (r.p[3] - r.p[1]) / r.len; o.x = r.p[0] + (r.p[2] - r.p[0]) * t; o.z = r.p[1] + (r.p[3] - r.p[1]) * t; return o; }, dekat: (x, z, ok) => { let b = null; roads.forEach((r, id) => { if (!ok(r)) return; const dx = (r.p[2] - r.p[0]) / r.len, dz = (r.p[3] - r.p[1]) / r.len, s = Math.max(0, Math.min(r.len, (x - r.p[0]) * dx + (z - r.p[1]) * dz)), d = Math.hypot(r.p[0] + dx * s - x, r.p[1] + dz * s - z); if (!b || d < b.d) b = { id, s, d }; }); return b; } };
const L = letakRambu({ net, K: 1, nama: r => r.nama, nyebrang: [[-60, 0]] });
const cari = d => L.filter(s => s.d === d);
assert(L.every(s => (!s.d || DAUN[s.d]) && (!s.p || s.p === 'ganjil' || PELAT[s.p])));
assert.equal(cari('sebrang').length, 1); assert(cari('sebrang')[0].x < -60 && cari('sebrang')[0].z < -6, 'di kiri arah laju, sebelum zebra');
assert.equal(cari('w_kiri').length, 1, 'jalan kecil masuk jalan satu arah: wajib kiri'); assert(Math.abs(cari('w_kiri')[0].yaw - Math.PI) < .01 || Math.abs(cari('w_kiri')[0].yaw + Math.PI) < .01, 'menghadap pengemudi yang datang dari utara');
assert.equal(cari('buntu').length >= 1, true); assert(cari('stop').length >= 2); assert(cari('maks30').length >= 1);
for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) assert(Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z) > 1.6, 'tidak bertumpuk');
assert.equal(letakRambu({ net, K: 1, bebas: () => false }).length, 0);
console.log('rambu OK', L.length);
