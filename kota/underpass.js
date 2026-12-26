// Underpass: jalan yang turun di antara dua dinding, lewat di bawah persimpangan, lalu naik lagi. data.bawah = [nomor ruas, awal dan akhir bagian yang tertutup] dari scripts/tambah-jalan.mjs.
export const DALAM = 5.6, PELAT = .62; // kedalaman jalan dan tebal pelat atapnya (m): sisa tinggi bebas ±4,9 m
const halus = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export function koridor({ data, wx, wz, ground }) {
  const RK = data.r, daftar = new Map(), petak = new Map(), kp = (x, z) => Math.floor(x / 12) * 65536 + Math.floor(z / 12), kotak = [];
  for (const [i, a0, a1] of data.bawah ?? []) { const p = []; for (let k = RK.o[i]; k < RK.o[i + 1]; k += 2) p.push([wx(RK.c[k]), wz(RK.c[k + 1])]); const cum = [0]; for (let k = 1; k < p.length; k++) cum.push(cum[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
    const len = cum.at(-1), up = v => -DALAM * halus(v / a0) * halus((len - v) / (len - a1)), hw = RK.w[i] / 2 + .3, u = { i, a0, a1, len, up, hw }; daftar.set(i, u);
    const di = v => { let k = 1; while (k < p.length - 1 && cum[k] < v) k++; const t = (v - cum[k - 1]) / (cum[k] - cum[k - 1] || 1), fx = (p[k][0] - p[k - 1][0]) / (cum[k] - cum[k - 1] || 1), fz = (p[k][1] - p[k - 1][1]) / (cum[k] - cum[k - 1] || 1); return [p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t, fx, fz]; };
    for (const [s, e] of [[3, a0], [a1, len - 3]]) { const n = Math.ceil((e - s) / 6); for (let k = 0; k < n; k++) { const h = (e - s) / n / 2, [x, z, fx, fz] = di(s + h * (2 * k + 1)); kotak.push({ x, z, fx, fz, y: ground(x, z), k: { a0: -h - .06, a1: h + .06, b: hw + .3 } }); } } // tanah di atas turunan dibuang; di atas bagian tertutup tetap ada
    for (let v = 0; v <= len; v += 1.5) { const [x, z, fx, fz] = di(v), q = [x, z, fx, fz, v, u]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = kp(x + a * 5, z + b * 5), l = petak.get(k) ?? petak.set(k, []).get(k); if (!l.includes(q)) l.push(q); } } }
  // lantai di (x, z) untuk yang berada di ketinggian y: null = tidak di underpass, atau berdiri di atas atapnya
  const lantai = (x, z, y) => { const l = petak.get(kp(x, z)); if (!l) return null; let m = 1e9, r = null; for (const q of l) { const dx = x - q[0], dz = z - q[1], s = dx * q[2] + dz * q[3], o = Math.abs(dx * q[3] - dz * q[2]); if (Math.abs(s) < 1.2 && o < q[5].hw + .02 && o < m) { m = o; r = [q[4] + s, q[5]]; } } if (!r) return null; const [v, u] = r, g = ground(x, z); if (v > u.a0 && v < u.a1 && y > g - 1.7) return null; return g + u.up(v); };
  return { daftar, kotak, lantai };
}
