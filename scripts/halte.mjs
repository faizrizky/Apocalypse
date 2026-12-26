// Data semua halte Transjakarta di dalam peta -> assets/city/halte.json.gz
// node scripts/halte.mjs <folder JSON OSM: halte, misc, u_misc>
// tepi: [x, z, nama, berpeneduh, rute]   halte pinggir jalan; tanpa peneduh = hanya tiang rambu
// brt:  [x, z, nama, nomor, rute, tingkat, sudut, lebar, panjang] halte BRT; tingkat > 0 = di jalan layang; lebar > 0 = belum punya denah gedung, dipasang di median selebar itu
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';

export const keDunia = (lat, lon) => [1225.25 + (lon - 106.82305) * 110670, 1151.25 + (-6.19497 - lat) * 110574];
export const jarakRuas = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
// nama rute dirapikan: pemisah ; atau , dan tanpa kembar
export const rute = s => [...new Set(String(s ?? '').split(/[;,]/).map(t => t.trim()).filter(Boolean))];

export function kumpulkan(elemen, jalur) {
  const tepi = [], brt = [], sudah = new Set();
  for (const e of elemen) {
    const t = e.tags ?? {}, kunci = e.type + e.id; if (sudah.has(kunci)) continue;
    const stasiun = t.amenity === 'bus_station', rambu = t.highway === 'bus_stop'; if (!stasiun && !rambu) continue;
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon; if (lat == null) continue;
    const [x, z] = keDunia(lat, lon); if (Math.abs(x) > 2435 || Math.abs(z) > 6130) continue; sudah.add(kunci);
    const nama = (t.name ?? '').replace(/^Halte (Transjakarta )?/i, ''), R = rute(t.route_ref);
    if (stasiun) {
      if (!t.ref && !R.length) continue; // terminal, DAMRI, dan bus kampus bukan halte BRT
      const dekat = jalur.map(j => [jarakRuas(x, z, ...j), j]).filter(j => j[0] < 30).sort((a, b) => a[0] - b[0]), tinggi = +t.layer > 1 || /13-/.test(t.ref ?? '');
      const pilih = (tinggi ? dekat.filter(j => j[1][4] > 1) : dekat.filter(j => j[1][4] === 0))[0] ?? dekat[0], j = pilih?.[1];
      brt.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, nama, t.ref ?? '', R, tinggi ? j?.[4] ?? 0 : 0, j ? Math.round(Math.atan2(j[3] - j[1], j[2] - j[0]) * 1000) / 1000 : 0]);
    } else tepi.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, nama, t.shelter === 'yes' || t.covered === 'yes' ? 1 : 0, R]);
  }
  // titik pinggir jalan yang sebenarnya halte BRT (jarak di bawah 12 m) tidak dihitung dua kali
  return { tepi: tepi.filter(a => !brt.some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < 12)), brt };
}

// letak yang dibetulkan dari citra satelit dan Street View (hanya dilihat): Pecenongan = dua peron pendek di kedua tepi kali; CSW 2 di median bawah menara barat; Taman Sari di antara busway dan kali, bukan di tengah kali
const LETAK = { Pecenongan: [[1794.8, -1874.3, .205, 5.7, 23.4], [1793.4, -1852, .205, 5.7, 13.6]], 'CSW 2': [[-1559.5, 6116.4, 3.1416, 5.6, 26]], 'Taman Sari': [[527.2, -3899.5, 1.335, 5.6, 41]] };
// halte BRT yang belum punya denah digeser ke celah terlebar di antara aspal; celah di bawah 3,2 m berarti halte sementara di tepi jalan
export function letakkan(h, denah, aspal) {
  const pindah = []; h.brt = h.brt.filter(b => { const [x, z, nama, , R, tingkat, sudut] = b; b[7] = 0; if (tingkat || denah.some(q => x > q[0] - 18 && x < q[1] + 18 && z > q[2] - 18 && z < q[3] + 18)) return true;
    const dekat = aspal.filter(q => jarakRuas(x, z, ...q) < 40), c = Math.cos(sudut), s = Math.sin(sudut); let baik = [-9]; for (let o = -8; o <= 8; o += .5) { let m = 9; for (const a of [-15, -7, 0, 7, 15]) for (const q of dekat) m = Math.min(m, jarakRuas(x + c * a - s * o, z + s * a + c * o, ...q) - q[5]); if (m - Math.abs(o) * .05 > baik[0]) baik = [m - Math.abs(o) * .05, o, m]; }
    if (!(baik[2] >= 1.6)) { pindah.push([x, z, nama, 1, R]); return false; } b[0] = Math.round((x - s * baik[1]) * 10) / 10; b[1] = Math.round((z + c * baik[1]) * 10) / 10; b[7] = Math.round(Math.min(5.6, baik[2] * 2) * 10) / 10; return true; });
  h.brt = h.brt.flatMap(b => LETAK[b[2]] ? LETAK[b[2]].map(([x, z, s, l, p]) => [x, z, ...b.slice(2, 6), s, l, p]) : [b]); h.tepi.push(...pindah); return h;
}

if (process.argv[1]?.endsWith('halte.mjs')) {
  const F = process.argv[2], el = ['halte', 'misc', 'u_misc'].filter(f => existsSync(`${F}/${f}.json`)).flatMap(f => { const d = JSON.parse(readFileSync(`${F}/${f}.json`)); return d.elements ?? d; });
  const kota = JSON.parse(gunzipSync(readFileSync('assets/city/city.json.gz'))), r = kota.r, b = kota.b, X = v => v / 4 + 1717.75, Z = v => v / 4 - 104.75, jalur = [];
  for (let i = 0; i < r.k.length; i++) if (r.k[i] === 8) for (let q = r.o[i]; q < r.o[i + 1] - 2; q += 2) jalur.push([X(r.c[q]), Z(r.c[q + 1]), X(r.c[q + 2]), Z(r.c[q + 3]), r.y[i]]);
  const denah = kota.names.filter(([, n]) => /^Halte /.test(n)).map(([i]) => { const D = [1e9, -1e9, 1e9, -1e9]; for (let q = b.o[i]; q < b.o[i + 1]; q += 2) { const x = X(b.c[q]), z = Z(b.c[q + 1]); D[0] = Math.min(D[0], x); D[1] = Math.max(D[1], x); D[2] = Math.min(D[2], z); D[3] = Math.max(D[3], z); } return D; });
  const aspal = []; for (let i = 0; i < r.k.length; i++) if (!r.y[i] && r.k[i] !== 7) for (let q = r.o[i]; q < r.o[i + 1] - 2; q += 2) aspal.push([X(r.c[q]), Z(r.c[q + 1]), X(r.c[q + 2]), Z(r.c[q + 3]), 0, Math.max(r.w[i], 1.2) / 2]);
  const h = letakkan(kumpulkan(el, jalur), denah, aspal); writeFileSync('assets/city/halte.json.gz', gzipSync(JSON.stringify(h), { level: 9 }));
  console.log('tepi', h.tepi.length, 'berpeneduh', h.tepi.filter(t => t[3]).length, 'bernama', h.tepi.filter(t => t[2]).length, '| brt', h.brt.length, 'layang', h.brt.filter(b => b[5] > 0).map(b => `${b[2]} y${b[5]}`).join(', '), '| tanpa denah', h.brt.filter(b => b[7]).map(b => `${b[2]} ${b[7]} m`).join(', '));
}
