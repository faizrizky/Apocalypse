// node tes/tilang.test.mjs  (butuh paket three; tanpa itu jalankan salinannya seperti tes/tabrak.test.mjs)
import assert from 'node:assert';
import * as THREE from 'three';
const { makeTilang, aturTahap } = await import('../kota/tilang.js');
// jalan tol lurus 900 m lalu jalan biasa; kendaraan tiruan bergerak lurus menuruti ciri yang dipasang tilang.js
const roads = [{ k: 0, len: 900, ow: true, w: 11 }, { k: 2, len: 400, ow: false, w: 9 }], veh = [];
const net = { roads, sample: (r, s, o) => Object.assign(o, { x: 0, z: s + (r === roads[1] ? 900 : 0), dx: 0, dz: 1 }), dekat: (x, z, ok) => ok(roads[0]) ? { id: 0, s: Math.max(0, Math.min(900, z)), d: 5 } : null };
const TF = { tambah: (name, id, s, dir, c) => { const v = { name, road: id, s, dir, v: 8, x: 0, y: 0, z: s, yaw: 0, plan: [], h: { L: name === 'polisi' ? 4.6 : 1.9, W: name === 'polisi' ? 1.8 : .7 }, ...c }; veh.push(v); return v; }, lepaskan() {} };
const petugas = { n: 0, taruh() { this.n++; } }, T = makeTilang({ net, TF, ground: () => 0, group: new THREE.Group(), petugas }), cam = { x: 0, y: 2, z: 260 };
T.paksa(cam); assert(T.kasus, 'kasus dimulai'); const [m, p] = [T.kasus.motor, T.kasus.polisi], urut = []; assert(m.liar && p.ikut === m && p.siren);
for (let i = 0, dt = 1 / 30; i < 30 * 200 && T.kasus; i++) { for (const v of veh) { let mau = Math.min(v === p ? 16 : 10, v.batas ?? 99); if (v === p && v.jaga && m.road === p.road) mau = Math.min(mau, Math.max(0, m.s - p.s - 3.3 - p.jaga)); v.v += Math.max(-7 * dt, Math.min(3 * dt, mau - v.v)); if (v.v < .02 && mau < .1) v.v = 0; v.s += v.v * dt; if (v.s > roads[v.road].len && v.road < 1) { v.s -= 900; v.road = 1; } v.z = v.s + v.road * 900; }
  T.update(dt, cam); if (T.kasus && urut.at(-1) !== T.kasus.tahap) urut.push(T.kasus.tahap); }
assert.deepEqual(urut, ['melaju', 'menepi', 'turun', 'tilang', 'kembali', 'kawal']); assert.equal(T.kasus, null, 'selesai setelah keluar tol'); assert(!m.liar && !m.menepi && !p.path && !p.siren, 'keduanya kembali menjadi kendaraan biasa'); assert(petugas.n > 100, 'petugasnya digambar'); assert.deepEqual(T.kabar.map(k => k.g), ['tilang_stop', 'tilang', 'tilang_keluar']);
assert.equal(aturTahap('melaju', { d: 80 }), 'melaju'); console.log('tilang OK');
