// Benturan badan panjang (truk): lima lingkaran di sepanjang badan diselesaikan bersama, bukan bergantian, supaya dua tembok yang berhadapan tidak saling melempar.
// Janjinya: hasilnya tidak pernah lebih jauh dari tempat asal daripada gerak frame itu + LEPAS m/s, dan badan yang diam menempel di tembok tetap diam.
export const TITIK = [3.6, 1.8, 0, -1.8, -3.6], SLOP = .03, LEPAS = 1.5, INERSIA = 9; // m dari titik tengah; tindihan yang dibiarkan (m); laju keluar dari benda yang sudah telanjur menindih (m/s); inersia putar per massa (m²)

// kontak({ x, z }, i) menggeser titiknya keluar dari penghalang. lalu, kini: { x, z, heading }.
// -> { x, z, heading, kena, maju, nx, nz }; maju: bagian gerak ke arah hadap yang benar-benar terjadi (0..1), n: arah dorongan
export function geser(lalu, kini, kontak, dt) {
  const q = { x: 0, z: 0 }, ukur = p => { // titik yang paling dalam menindih; dorongannya dibagi antara geser dan putar menurut lengannya, tepat habis untuk titik itu
    const s = Math.sin(p.heading), c = Math.cos(p.heading), h = { dalam: 0, x: 0, z: 0, putar: 0, dx: 0, dz: 0 };
    TITIK.forEach((o, i) => { const ax = q.x = p.x + s * o, az = q.z = p.z + c * o; kontak(q, i); const dx = q.x - ax, dz = q.z - az, d = Math.hypot(dx, dz); if (d <= SLOP + 1e-4 || d <= h.dalam) return; const k = (d - SLOP) / d, lengan = o * (dx * c - dz * s) / d, bagi = 1 / (1 + lengan * lengan / INERSIA); h.dalam = d; h.dx = dx; h.dz = dz; h.x = dx * k * bagi; h.z = dz * k * bagi; h.putar = (d - SLOP) * lengan / INERSIA * bagi; });
    return h; };
  const jauh = Math.hypot(kini.x - lalu.x, kini.z - lalu.z), belok = Math.abs(kini.heading - lalu.heading), p = { x: kini.x, z: kini.z, heading: kini.heading };
  let m = ukur(p); if (!m.dalam) return { ...p, kena: false, maju: 1, nx: 0, nz: 0 };
  const awal = m, batas = jauh + LEPAS * dt, batasPutar = belok + (jauh * .2 + .5 * dt);
  for (let k = 0; k < 12 && m.dalam; k++) {
    p.x += m.x; p.z += m.z; p.heading += m.putar;
    const dx = p.x - kini.x, dz = p.z - kini.z, L = Math.hypot(dx, dz); if (L > batas) { p.x = kini.x + dx / L * batas; p.z = kini.z + dz / L * batas; }
    p.heading = Math.max(kini.heading - batasPutar, Math.min(kini.heading + batasPutar, p.heading)); m = ukur(p); }
  if (m.dalam) { // tidak muat (terjepit dua sisi): dorongan yang berlawanan tidak boleh menang bergantian. Boleh bergerak selama jepitannya tidak bertambah dalam, supaya selalu bisa mundur keluar; selain itu diam
    const a = ukur(lalu).dalam, pilih = awal.dalam <= a + 1e-3 ? kini : m.dalam < a * .9 - .002 ? p : lalu; p.x = pilih.x; p.z = pilih.z; p.heading = pilih.heading; }
  const l = awal.dalam, s = Math.sin(kini.heading), c = Math.cos(kini.heading), mau = (kini.x - lalu.x) * s + (kini.z - lalu.z) * c, dapat = (p.x - lalu.x) * s + (p.z - lalu.z) * c;
  return { ...p, kena: true, maju: Math.abs(mau) < 1e-6 ? 1 : Math.max(0, Math.min(1, dapat / mau)), nx: awal.dx / l, nz: awal.dz / l };
}
// laju yang tersisa: menabrak dari depan memakan laju seketika, menyerempet hanya gesekan (bukan dikali tiap frame, supaya truk tidak merayap di gang)
export const sisaLaju = (g, dt) => !g.kena ? 1 : g.maju < .6 ? g.maju : Math.exp(-(.3 + 6 * (1 - g.maju)) * dt);
// tersangkut: gas atau mundur ditekan beberapa detik tetapi kendaraan tidak beranjak. Hasilnya true sekali, lalu hitungannya mulai lagi
export const makeTersangkut = (tahan = 3.5, ruang = 1.2) => { let t = 0, x = NaN, z = NaN; return (p, gas, dt) => { if (!(Math.hypot(p.x - x, p.z - z) <= ruang)) { x = p.x; z = p.z; t = 0; return false; } t = gas ? t + dt : Math.max(0, t - dt); if (t < tahan) return false; t = 0; return true; }; };
