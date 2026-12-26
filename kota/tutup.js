// Benda yang seluruhnya tertutup gedung tidak perlu digambar (occlusion culling). Gedung di sekitar kamera membentuk garis cakrawala:
// untuk tiap arah mata angin dan tiap jarak, setinggi apa pandangan sudah terhalang. Kotak yang semua arahnya berada di bawah garis itu pasti tidak terlihat.
// Dihitung di CPU dari denah, jadi tidak telat beberapa frame seperti occlusion query. Selalu berhati-hati: kalau ragu dianggap terlihat.
const ARAH = 1024, PITA = 20, TAU = Math.PI * 2, batas = Array.from({ length: PITA }, (_, i) => 12 * 1.2 ** i); // pita ke-i: penghalang yang sisi terjauhnya <= batas[i] (12 m sampai 383 m)
const garis = new Float32Array(ARAH * PITA), C = { x: 0, y: 0, z: 0, siap: false };
export const JANGKAU = batas[PITA - 1];
export const mulaiTutup = (x, y, z) => { garis.fill(-1e9); C.x = x; C.y = y; C.z = z; C.siap = false; };
// denah: [x, z, x, z, ...] tertutup; atap: tinggi yang pasti padat dari tanah
export const tambahTutup = (denah, atap) => {
  const n = denah.length; let a0 = 0, a = 0, lo = 0, hi = 0, jauh = 0, dekat = 1e9;
  for (let k = 0; k <= n; k += 2) { const i = k % n, dx = denah[i] - C.x, dz = denah[i + 1] - C.z, t = Math.atan2(dz, dx);
    if (!k) a0 = a = lo = hi = t; else { let d = t - a; d -= Math.round(d / TAU) * TAU; a += d; if (a < lo) lo = a; if (a > hi) hi = a;
      const px = denah[k - 2] - C.x, pz = denah[k - 1] - C.z, ex = dx - px, ez = dz - pz, u = Math.max(0, Math.min(1, -(px * ex + pz * ez) / (ex * ex + ez * ez || 1))); dekat = Math.min(dekat, Math.hypot(px + ex * u, pz + ez * u)); }
    jauh = Math.max(jauh, Math.hypot(dx, dz)); }
  if (Math.abs(a - a0) > 1 || hi - lo > Math.PI || dekat < .5 || jauh > JANGKAU) return; // kamera di dalam denah, menempel di dindingnya, atau terlalu jauh
  let p = 0; while (batas[p] < jauh) p++;
  const h = atap - C.y, s = h > 0 ? h / jauh : h / dekat; // denah itu garis tersambung: tiap arah di antara kedua ujungnya pasti memotongnya, paling jauh di `jauh`
  for (let q = Math.ceil(lo / TAU * ARAH), e = Math.floor(hi / TAU * ARAH); q < e; q++) { const o = ((q % ARAH + ARAH) % ARAH) * PITA + p; if (garis[o] < s) garis[o] = s; }
};
export const selesaiTutup = () => { for (let q = 0; q < ARAH; q++) for (let p = 1, o = q * PITA + 1; p < PITA; p++, o++) if (garis[o] < garis[o - 1]) garis[o] = garis[o - 1]; C.siap = true; };
export const matikanTutup = () => { C.siap = false; };
// true hanya kalau kotak (x0..x1, z0..z1, puncak y1) seluruhnya tertutup
export const tertutup = (x0, x1, z0, z1, y1) => {
  if (!C.siap) return false; const dx = Math.max(x0 - C.x, 0, C.x - x1), dz = Math.max(z0 - C.z, 0, C.z - z1), d = Math.hypot(dx, dz); if (d < batas[0]) return false;
  let p = PITA - 1; while (batas[p] > d) p--; const mx = (x0 + x1) / 2 - C.x, mz = (z0 + z1) / 2 - C.z, m = Math.atan2(mz, mx); let lo = 0, hi = 0, jauh = 0;
  for (let i = 0; i < 4; i++) { const x = (i & 1 ? x1 : x0) - C.x, z = (i & 2 ? z1 : z0) - C.z, t = Math.atan2(mx * z - mz * x, mx * x + mz * z); if (t < lo) lo = t; if (t > hi) hi = t; jauh = Math.max(jauh, Math.hypot(x, z)); }
  const h = y1 - C.y, s = h > 0 ? h / d : h / jauh;
  for (let q = Math.floor((m + lo) / TAU * ARAH), e = Math.floor((m + hi) / TAU * ARAH); q <= e; q++) if (garis[((q % ARAH + ARAH) % ARAH) * PITA + p] <= s) return false;
  return true;
};
