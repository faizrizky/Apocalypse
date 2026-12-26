// Ruang dalam yang terdekat dari kamera: aula stasiun, sungkup stasiun layang, dan gerbong yang sedang dinaiki, masing-masing satu kotak berputar.
// Di dalam kotak cahaya langit diredam (Unity menyebutnya lapisan probe dalam dan luar yang terpisah) dan debunya menyalakan berkas matahari dari jendela (inti/cahaya.js).
import { RUANG } from '../inti/permukaan.js';

const ISI = { // u0, u1, v0, v1, lantai, sedikit di atas jendela tertingginya (sama dengan scripts/blender-stasiun-luar.py), seberapa tertutup
  kota: [-8.2, 38, -44.5, 43.5, 0, 9.6, 1], tanahabang: [31.4, 232.6, 7.6, 38.7, 8.1, 12.9, 1], tanahabang_lama: [-152.6, -110.4, -21.4, 10.3, 8, 12.9, 1], palmerah: [-10.7, 109, -11.6, 11.6, 7.9, 11.2, 1],
  sudirman: [-24.2, 23.6, -9.3, 13.2, 7.9, 13.6, 1], duri: [-23.6, 22.1, -25.6, 31.6, 7.9, 13.2, 1], bnicity: [-92, 92, -11.4, 11.4, .5, 13, .55]
};
// jarak titik ke kotak, negatif di dalam
export const jarakKotak = (k, x, y, z) => { const c = Math.cos(k.yaw), s = Math.sin(k.yaw), dx = x - k.x, dz = z - k.z; return Math.max(Math.abs(dx * c - dz * s) - k.hx, Math.abs(y - k.y) - k.hy, Math.abs(dx * s + dz * c) - k.hz); };
export const kotakAula = (l, [u0, u1, v0, v1, h0, h1, tutup], [au, av]) => { const s = Math.sin(l.yaw), c = Math.cos(l.yaw), u = (u0 + u1) / 2 - au, v = (v0 + v1) / 2 - av; return { x: l.x + u * s - v * c, y: l.y + (h0 + h1) / 2, z: l.z + u * c + v * s, yaw: l.yaw, hx: (v1 - v0) / 2, hy: (h1 - h0) / 2, hz: (u1 - u0) / 2, tutup }; };

export function makeRuang(tempat, rail) {
  const tetap = tempat.filter(l => l.st && ISI[l.st.file]).map(l => ({ l, k: kotakAula({ x: l.x, y: l.y, z: l.z, yaw: l.st.rot }, ISI[l.st.file], l.st.asal) }));
  // matahari = arah ke matahari (dunia), warna = warnanya kali kuatnya
  return (cam, matahari, warna) => {
    let k = rail?.ruang?.(cam), d = k ? jarakKotak(k, cam.x, cam.y, cam.z) : 90; if (d > 90) k = null; for (const t of tetap) { if (t.l.dead) continue; const e = jarakKotak(t.k, cam.x, cam.y, cam.z); if (e < d) { d = e; k = t.k; } }
    if (!k) { RUANG.uRuangH.value.w = RUANG.uRuangA.value.z = 0; return; } const c = Math.cos(k.yaw), s = Math.sin(k.yaw), masuk = Math.max(0, Math.min(1, 1 - d / 5)); // berkasnya hanya dari dalam atau di ambang pintu: dari luar sudut kotak menyembul dari atap
    RUANG.uRuangP.value.set(k.x, k.y, k.z, k.kereta ? 1 : 0); RUANG.uRuangH.value.set(k.hx, k.hy, k.hz, k.tutup); RUANG.uRuangA.value.set(c, s, masuk * (k.kereta ? .02 : .015) * k.tutup, k.kereta ?? 0);
    RUANG.uRuangS.value.set(matahari.x * c - matahari.z * s, matahari.y, matahari.x * s + matahari.z * c); RUANG.uRuangC.value.copy(warna); };
}
