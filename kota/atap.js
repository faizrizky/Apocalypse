// Denah rumah -> kotak-kotak beratap limas. Rumah L, U, atau T dipecah jadi beberapa kotak yang atapnya saling memotong,
// sebab satu atap dari kotak pembungkus akan menggantung di atas halaman yang kosong.
const luas = r => { let a = 0; for (let k = 0, j = r.length - 2; k < r.length; j = k, k += 2) a += r[j] * r[k + 1] - r[k] * r[j + 1]; return Math.abs(a) / 2; };
// kotak terkecil yang memuat denah: pusat, sumbu panjang (ux, uz), setengah panjang L, setengah lebar W, luas A
export const kotakDenah = r => {
  let best = null; for (let k = 0, j = r.length - 2; k < r.length; j = k, k += 2) {
    let ux = r[k] - r[j], uz = r[k + 1] - r[j + 1]; const l = Math.hypot(ux, uz); if (l < 1) continue; ux /= l; uz /= l;
    let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity; for (let i = 0; i < r.length; i += 2) { const p = r[i] * ux + r[i + 1] * uz, q = r[i + 1] * ux - r[i] * uz; p0 = Math.min(p0, p); p1 = Math.max(p1, p); q0 = Math.min(q0, q); q1 = Math.max(q1, q); }
    const A = (p1 - p0) * (q1 - q0); if (!best || A < best.A) best = { A, ux, uz, p0, p1, q0, q1 }; }
  return best && { ...kotak(best, best.p0, best.p1, best.q0, best.q1), A: best.A }; };
const kotak = ({ ux, uz }, p0, p1, q0, q1) => { const p = (p0 + p1) / 2, q = (q0 + q1) / 2, L = (p1 - p0) / 2, W = (q1 - q0) / 2, o = { x: p * ux - q * uz, z: p * uz + q * ux }; return W > L ? { ...o, ux: -uz, uz: ux, L: W, W: L } : { ...o, ux, uz, L, W }; };
const dalam = (P, x, z) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > z) !== (P[b][1] > z) && x < (P[b][0] - P[a][0]) * (z - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) c = !c; return c; };
const garis = v => { const o = []; for (const x of v.sort((a, b) => a - b)) if (!o.length || x - o.at(-1) > .4) o.push(x); return o; };
// null: denahnya terlalu miring, rumit, atau lebar untuk atap limas (pakai atap datar)
export const petakAtap = (r, lebar) => {
  const o = kotakDenah(r); if (!o) return null; const A = luas(r); if (A > o.A * .93) return o.W < lebar ? [o] : null;
  const P = []; for (let k = 0; k < r.length; k += 2) P.push([r[k] * o.ux + r[k + 1] * o.uz, r[k + 1] * o.ux - r[k] * o.uz]);
  let miring = 0, keliling = 0; P.forEach((p, k) => { const q = P[(k + 1) % P.length], a = Math.abs(p[0] - q[0]), b = Math.abs(p[1] - q[1]); miring += Math.min(a, b); keliling += Math.hypot(a, b); }); if (miring > keliling * .08) return null; // sisi serong: kotak tidak bisa mewakilinya
  const X = garis(P.map(p => p[0])), Z = garis(P.map(p => p[1])), nx = X.length - 1, nz = Z.length - 1; if (nx < 1 || nz < 1 || nx > 14 || nz > 14) return null;
  const isi = [], sisa = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) isi.push(sisa[i * nz + j] = dalam(P, (X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2));
  const el = (i, j) => (X[i + 1] - X[i]) * (Z[j + 1] - Z[j]); let S = 0; isi.forEach((b, k) => { if (b) S += el(Math.floor(k / nz), k % nz); }); if (Math.abs(S - A) > A * .08) return null;
  const hasil = []; let kurang = S; while (kurang > S * .04 && hasil.length < 6) {
    let best = null; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { let batas = nz; for (let a = i; a < nx; a++) { let b = j; while (b < batas && isi[a * nz + b]) b++; batas = b; if (b === j) break;
      let baru = 0; for (let c = i; c <= a; c++) for (let d = j; d < b; d++) if (sisa[c * nz + d]) baru += el(c, d); const u = (X[a + 1] - X[i]) * (Z[b] - Z[j]); if (baru > 0 && (!best || baru > best.baru + .01 || (baru > best.baru - .01 && u > best.u))) best = { baru, u, i, j, a, b }; } }
    if (!best) break; for (let c = best.i; c <= best.a; c++) for (let d = best.j; d < best.b; d++) sisa[c * nz + d] = false; kurang -= best.baru;
    const k = kotak(o, X[best.i], X[best.a + 1], Z[best.j], Z[best.b]); if (k.W >= lebar) return null; if (k.W > .7) hasil.push(k); }
  return hasil.length ? hasil : null; };
