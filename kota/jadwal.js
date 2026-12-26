// Jadwal kereta: selang antarkereta tiap arah (menit) saat padat dan biasa, serta jam berangkat pertama dan terakhir. Hari kerja.
// KRL: Gapeka 2026 (berlaku 1 Desember 2026), 1.079 perjalanan sehari; LRT 452 perjalanan (uji coba November-Desember 2026); MRT 05.00-24.00. Sumber di CREDITS.md.
// Selang KRL dan LRT dihitung dari jumlah perjalanan sehari di petak yang ada di peta: Bogor + Nambo 422, Cikarang 299 dibagi lewat Manggarai dan lewat Senen, LRT dua lintas berbagi rel Dukuh Atas-Cawang.
// Selang memakai waktu sungguhan (menunggu 5 menit = 5 menit), jam layanan memakai jam langit di permainan yang berputar 24 jam dalam 6 menit.
export const JADWAL = {
  mrt: { padat: 5, biasa: 10, jam: [5, 24], puncak: [[7, 9], [17, 19]] },
  lrt: { padat: 4, biasa: 5.33, jam: [5.17, 23.88], puncak: [[6, 9], [16, 20]], hari: 452 },
  bogor: { padat: 5, biasa: 6, jam: [4.62, 23.92], hari: 422 },
  cikarang: { padat: 12, biasa: 17, jam: [5.6, 23.92], hari: 150 },
  rangkasbitung: { padat: 10, biasa: 12, jam: [4.8, 23.5], hari: 206 },
  tangerang: { padat: 15, biasa: 20, jam: [5.17, 23.83], hari: 124 },
  priok: { padat: 30, biasa: 30, jam: [5, 20.5], hari: 64 },
  senen: { padat: 30, biasa: 30, jam: [4.33, 5.33] } // Kota - Cikarang lewat Senen: hanya dini hari
};
const PUNCAK = [[6, 9], [16, 20]];
export const buka = (lin, h) => { const [a, b] = JADWAL[lin].jam; return h >= a && h < b; };
export const selang = (lin, h) => { const J = JADWAL[lin]; return 60 * ((J.puncak ?? PUNCAK).some(([a, b]) => h >= a && h < b) ? J.padat : J.biasa); }; // detik
// lintas sebuah rel menurut stasiun yang dilewatinya; rel langsir dan depo tidak berjadwal
export const lintas = c => { if (c.sys !== 'krl') return c.sys; const ada = n => c.plat.some(p => p.st.name === n); if (ada('Gondangdia')) return 'bogor'; if (ada('Sudirman')) return 'cikarang'; if (ada('Palmerah')) return 'rangkasbitung'; if (ada('Kampung Bandan') && ada('Jakarta Kota')) return Math.min(c.p[0].z, c.p.at(-1).z) < -5400 ? 'priok' : 'senen'; return ada('Duri') ? 'tangerang' : null; };

// stasiun akhir (keluar kota, masuk kota); lintas LRT Bekasi saja, Harjamukti berbagi rel yang sama
const TUJUAN = { mrt: ['Lebak Bulus', 'Bundaran HI'], lrt: ['Jatimulya', 'Dukuh Atas'], bogor: ['Bogor', 'Jakarta Kota'], cikarang: ['Cikarang', 'Angke'], rangkasbitung: ['Rangkasbitung', 'Tanah Abang'], tangerang: ['Tangerang', 'Duri'], priok: ['Tanjung Priok', 'Jakarta Kota'], senen: ['Cikarang', 'Jakarta Kota'] };
export const SEMUA_TUJUAN = [...new Set(Object.values(TUJUAN).flat())];
export const tujuan = ({ c, dir }) => { const keluar = c.dari ? true : c.sambung ? false : (c.p.at(-1).z - c.p[0].z) * c.dir > 0; return TUJUAN[c.lin]?.[keluar === (dir === c.dir) ? 0 : 1]; }; // rel tanpa stasiun ujung: +z = selatan = keluar kota
