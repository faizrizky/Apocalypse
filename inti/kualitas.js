// Empat tingkat kualitas gambar. Q dibaca langsung oleh kota, pohon, dan lalu lintas setiap kali mereka menata ulang; saat() untuk yang perlu menyusun ulang buffernya.
const HP = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
// ratio: resolusi tertinggi · bayang: piksel peta bayangan · rentang: setengah lebar daerah berbayang (m) · cahaya: 0 mati, 1 AO + bayangan kontak, 2 ditambah berkas matahari · jarak: pengali jarak gambar · detail: pengali jarak model rinci
export const TINGKAT = {
  low: { nama: 'Low', ket: 'Paling ringan: benda jauh, pohon 3D, dan kendaraan dikurangi, tanpa AO dan pantulan air.', ratio: .8, min: .6, msaa: 0, bayang: 1024, rentang: 45, cahaya: 0, warna: 0, air: false, jarak: .65, detail: .6, rumput: 0, pohon: [26, 14], ramai: .4 },
  medium: { nama: 'Medium', ket: 'Seimbang: pantulan air dan bayangan halus, jumlah benda sedang.', ratio: 1.1, min: .75, msaa: 2, bayang: 2048, rentang: 65, cahaya: 0, warna: .5, air: true, jarak: .8, detail: .8, rumput: HP ? 0 : 10, pohon: [36, 32], ramai: .7 },
  high: { nama: 'High', ket: 'Bayangan sudut dan bayangan kontak, kota ramai, jarak pandang penuh.', ratio: 1.5, min: .75, msaa: 2, bayang: 2048, rentang: 80, cahaya: 1, warna: .8, air: true, jarak: 1, detail: 1, rumput: HP ? 8 : 15, pohon: [46, 56], ramai: 1 },
  ultra: { nama: 'Very High', ket: 'Semua efek: berkas matahari menembus pohon dan gedung, bayangan 4K, jarak pandang dan detail terjauh. Butuh perangkat kuat.', ratio: 2, min: 1, msaa: 4, bayang: 4096, rentang: 110, cahaya: 2, warna: 1, air: true, jarak: 1.35, detail: 1.6, rumput: HP ? 12 : 22, pohon: [62, 90], ramai: 1.25 }
};
export const POHON_MAKS = HP ? 14 : 90, ORANG_MAKS = HP ? 100 : 300;
const simpanan = () => { try { return localStorage.getItem('kualitas'); } catch { return null; } }, daftar = [];
export const Q = { id: '' };
export const saat = f => { daftar.push(f); f(Q); };
export const pasangKualitas = id => {
  if (!TINGKAT[id]) id = HP ? 'medium' : 'high';
  Object.assign(Q, TINGKAT[id], { id }); if (HP) Object.assign(Q, { rentang: Math.min(Q.rentang, 45), bayang: Math.min(Q.bayang, 2048), air: false, cahaya: Math.min(Q.cahaya, id === 'ultra' ? 1 : 0), pohon: [Q.pohon[0] * .6, Math.min(POHON_MAKS, Math.round(Q.pohon[1] * .3))], ramai: Q.ramai * .6 }); // HP: batas memori dan panas
  Q.orang = Math.min(ORANG_MAKS, Math.round((HP ? 130 : 240) * Q.ramai)); try { localStorage.setItem('kualitas', id); } catch { /* mode privat */ } for (const f of daftar) f(Q);
};
pasangKualitas(simpanan());
