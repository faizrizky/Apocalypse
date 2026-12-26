// Terbang otomatis ke satu titik: naik melewati gedung yang menghadang, melepas gas sebelum sampai, lalu turun tegak. Tanpa three.js supaya bisa diuji (tes/otomatis.test.mjs).
const BEBAS = 18; // meter di atas atap dan pohon
// p, t = {x, y, z, vx, vz} dan {x, z}; halang(x, z) = puncak penghalang di titik itu; naik = laju naik (m/dtk); luncur = detik meluncur setelah gas dilepas
export function terbangKe(p, t, halang, { naik, luncur, ngebut = false }) { // ngebut: sudah melesat, gasnya diatur (bukan dilepas) supaya tidak mengumpulkan tenaga lagi tiap melewati atap
  const dx = t.x - p.x, dz = t.z - p.z, D = Math.hypot(dx, dz), v = Math.hypot(p.vx, p.vz), ux = dx / (D || 1), uz = dz / (D || 1), L = Math.min(D, Math.max(260, v * 4));
  if (D < 7 && v < 6) return { D, maju: false, naik: false, turun: true, cepat: false, gas: 1, sampai: true };
  let H = -Infinity, kurang = false, tahan = false;
  for (let s = 0; s <= L + 7; s += 8) for (const o of [-5, 0, 5]) {
    const h = halang(p.x + ux * s - uz * o, p.z + uz * s + ux * o), lebih = h + BEBAS - p.y; H = Math.max(H, h);
    if (lebih > 0) { kurang = true; if (h > p.y - 6 && s - 12 < v * (lebih / naik + .7)) tahan = true; } // tidak sempat naik: gas dilepas dulu
  }
  const lanjut = ngebut && D > 120, maju = !tahan && D > v * luncur + 3;
  return { D, maju: maju || lanjut, naik: kurang, turun: !kurang && p.y > H + 50 && D < (p.y - H) * 2.2, cepat: lanjut || (!kurang && D > v * luncur + 160), gas: !lanjut ? 1 : maju ? Math.min(1, D / 420) : .1, sampai: false };
}
