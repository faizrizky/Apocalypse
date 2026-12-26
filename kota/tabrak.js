// Badan padat dari bentuk yang terlihat: lantai yang bisa dipijak, dinding yang menahan, dan penghalang kamera.
// Mesh didaftarkan dengan add(); segitiganya baru disusun ke petak 2,5 m saat pemain mendekat, dan dibuang lagi saat jauh.
import * as THREE from 'three';

const PETAK = 2.5, DEKAT = 45, BUANG = 140, kunci = (a, b) => a * 73856 + b;
export function makeTabrak({ putus = () => false } = {}) {
  const benda = [], aktif = [], M = new THREE.Matrix4(), v = new THREE.Vector3(); let tanda = 0;
  // geo di posisi matrix; mati() true = sudah hancur, tidak menahan lagi
  const tambah = (geo, matrix, mati) => { if (!geo.boundingSphere) geo.computeBoundingSphere(); const s = geo.boundingSphere.clone().applyMatrix4(matrix); benda.push({ geo, m: matrix.clone(), x: s.center.x, z: s.center.z, r: s.radius, mati, isi: null }); };
  const add = (o, mati) => { o.updateWorldMatrix(true, true); o.traverse(m => { if (!m.isMesh || m.userData.lunak) return; if (!m.isInstancedMesh) return tambah(m.geometry, m.matrixWorld, mati); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); tambah(m.geometry, M.premultiply(m.matrixWorld), mati); } }); };
  // segitiga: 9 angka titik + jenis (1 lantai, 0 dinding) + y terendah dan tertinggi
  const susun = b => {
    const p = b.geo.attributes.position, ix = b.geo.index, n = (ix ? ix.count : p.count) / 3, T = new Float32Array(n * 12), grid = new Map(); let k = 0;
    for (let i = 0; i < n; i++) {
      const o = k * 12; for (let c = 0; c < 3; c++) { v.fromBufferAttribute(p, ix ? ix.getX(i * 3 + c) : i * 3 + c).applyMatrix4(b.m); T[o + c * 3] = v.x; T[o + c * 3 + 1] = v.y; T[o + c * 3 + 2] = v.z; }
      const ax = T[o + 3] - T[o], ay = T[o + 4] - T[o + 1], az = T[o + 5] - T[o + 2], bx = T[o + 6] - T[o], by = T[o + 7] - T[o + 1], bz = T[o + 8] - T[o + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz); if (l < 1e-5) continue;
      T[o + 9] = Math.abs(ny) / l > .6 ? 1 : 0; T[o + 10] = Math.min(T[o + 1], T[o + 4], T[o + 7]); T[o + 11] = Math.max(T[o + 1], T[o + 4], T[o + 7]);
      const x0 = Math.min(T[o], T[o + 3], T[o + 6]), x1 = Math.max(T[o], T[o + 3], T[o + 6]), z0 = Math.min(T[o + 2], T[o + 5], T[o + 8]), z1 = Math.max(T[o + 2], T[o + 5], T[o + 8]);
      for (let a = Math.floor(x0 / PETAK); a <= Math.floor(x1 / PETAK); a++) for (let c = Math.floor(z0 / PETAK); c <= Math.floor(z1 / PETAK); c++) { const q = kunci(a, c), g = grid.get(q); if (g) g.push(k); else grid.set(q, [k]); }
      k++;
    }
    b.isi = { T, grid, cap: new Int32Array(k) };
  };
  // dipanggil tiap gambar dengan letak pemain: paling banyak satu benda disusun per panggilan supaya tidak tersendat
  let giliran = 0; const update = (x, z) => {
    let kerja = 6000; for (let n = 0; n < 400 && benda.length; n++) { const b = benda[giliran = (giliran + 1) % benda.length], d = Math.hypot(b.x - x, b.z - z) - b.r; if (d < DEKAT && !b.isi && kerja > 0) { susun(b); aktif.push(b); kerja -= b.isi.cap.length; } else if (d > BUANG && b.isi) { b.isi = null; aktif.splice(aktif.indexOf(b), 1); } }
  };
  const siap = (x, z) => { for (const b of benda) if (!b.isi && Math.hypot(b.x - x, b.z - z) - b.r < DEKAT) { susun(b); aktif.push(b); } }; // pindah tempat mendadak: susun semuanya sekarang
  const tiap = (x0, z0, x1, z1, f) => { tanda++; for (const b of aktif) { if (b.x + b.r < x0 || b.x - b.r > x1 || b.z + b.r < z0 || b.z - b.r > z1 || b.mati?.()) continue; const { T, grid, cap } = b.isi; for (let a = Math.floor(x0 / PETAK); a <= Math.floor(x1 / PETAK); a++) for (let c = Math.floor(z0 / PETAK); c <= Math.floor(z1 / PETAK); c++) for (const k of grid.get(kunci(a, c)) ?? []) if (cap[k] !== tanda) { cap[k] = tanda; f(T, k * 12); } } };
  // lantai tertinggi yang masih bisa dilangkahi dari ketinggian y
  const lantaiTitik = (x, z, y, naik) => { let g = -1e9; if (!aktif.length || putus(x, z)) return g; tiap(x, z, x, z, (T, o) => { if (!T[o + 9] || T[o + 10] > y + naik || T[o + 11] < g) return; const ax = T[o], az = T[o + 2], bx = T[o + 3] - ax, bz = T[o + 5] - az, cx = T[o + 6] - ax, cz = T[o + 8] - az, D = bx * cz - bz * cx, px = x - ax, pz = z - az, u = (px * cz - pz * cx) / D, w = (bx * pz - bz * px) / D; if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) return; const h = T[o + 1] + (T[o + 4] - T[o + 1]) * u + (T[o + 7] - T[o + 1]) * w; if (h <= y + naik && h > g) g = h; }); return g; };
  // sambungan dua potong lantai di rel melengkung menyisakan celah beberapa senti: yang berdiri di atasnya tidak jatuh
  const lantai = (x, z, y, naik = .55) => { let g = lantaiTitik(x, z, y, naik); if (g < y - .6) for (const [a, b] of [[.12, 0], [-.12, 0], [0, .12], [0, -.12]]) { const q = lantaiTitik(x + a, z + b, y, naik); if (q > y - .6 && q > g) g = q; } return g; };
  // dorong titik p keluar dari dinding yang memotong badan (antara tinggi langkah dan kepala)
  const poli = new Float32Array(32), poli2 = new Float32Array(32), potong = (A, n, B, h, s) => { let m = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = (A[i * 3 + 1] - h) * s, b = (A[j * 3 + 1] - h) * s; if (a >= 0) { B[m * 3] = A[i * 3]; B[m * 3 + 1] = A[i * 3 + 1]; B[m++ * 3 + 2] = A[i * 3 + 2]; } if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); for (let c = 0; c < 3; c++) B[m * 3 + c] = A[i * 3 + c] + (A[j * 3 + c] - A[i * 3 + c]) * t; m++; } } return m; };
  const dorong = (p, r, y, tinggi = 1.7, naik = .55) => { if (!aktif.length || putus(p.x, p.z)) return false; let kena = false; const y0 = y + naik, y1 = y + tinggi;
    for (let ulang = 0; ulang < 2; ulang++) { let dx = 0, dz = 0, dalam = 0; tiap(p.x - r, p.z - r, p.x + r, p.z + r, (T, o) => { if (T[o + 9] || T[o + 11] <= y0 || T[o + 10] >= y1) return; for (let i = 0; i < 9; i++) poli[i] = T[o + i]; let n = potong(poli, 3, poli2, y0, 1); n = potong(poli2, n, poli, y1, -1); if (n < 2) return;
      let ax = poli[0], az = poli[2], bx = ax, bz = az, jauh = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = (poli[i * 3] - poli[j * 3]) ** 2 + (poli[i * 3 + 2] - poli[j * 3 + 2]) ** 2; if (d > jauh) { jauh = d; ax = poli[i * 3]; az = poli[i * 3 + 2]; bx = poli[j * 3]; bz = poli[j * 3 + 2]; } }
      const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((p.x - ax) * ex + (p.z - az) * ez) / (jauh || 1))), qx = p.x - ax - ex * t, qz = p.z - az - ez * t, d = Math.hypot(qx, qz), masuk = r - d; if (masuk > dalam && d > 1e-5) { dalam = masuk; dx = qx / d * masuk; dz = qz / d * masuk; } });
      if (!dalam) break; p.x += dx * 1.01; p.z += dz * 1.01; kena = true; } return kena; };
  // jarak (0..1) ke penghalang pertama di ruas a -> b; 1 = bebas
  const sinar = (ax, ay, az, bx, by, bz) => { let t0 = 1; if (!aktif.length) return t0; const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / PETAK)); const uji = (T, o) => { // Möller–Trumbore
      if (T[o + 10] > Math.max(ay, by) || T[o + 11] < Math.min(ay, by)) return; const e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2], hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, a = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(a) < 1e-9) return; const f = 1 / a, sx = ax - T[o], sy = ay - T[o + 1], sz = az - T[o + 2], u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) return; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = f * (dx * qx + dy * qy + dz * qz); if (w < 0 || u + w > 1) return; const t = f * (e2x * qx + e2y * qy + e2z * qz); if (t > 0 && t < t0) t0 = t; };
    for (let i = 0; i < n && t0 * n >= i; i++) { const xa = ax + dx * i / n, xb = ax + dx * (i + 1) / n, za = az + dz * i / n, zb = az + dz * (i + 1) / n; tiap(Math.min(xa, xb), Math.min(za, zb), Math.max(xa, xb), Math.max(za, zb), uji); } return t0; };
  return { add, tambah, update, siap, lantai, dorong, sinar, benda, aktif };
}
