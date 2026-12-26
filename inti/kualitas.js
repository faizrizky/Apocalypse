// Pengaturan gambar: empat tingkat kualitas, tiga kualitas tekstur, efek yang bisa dinyalakan satu per satu, cuaca, dan geseran warna (Setting).
// Q dibaca langsung oleh kota, pohon, dan lalu lintas setiap kali mereka menata ulang; saat() untuk yang perlu menyusun ulang buffernya.
export const HP = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
// ratio: resolusi tertinggi · bayang: piksel peta bayangan · rentang: setengah lebar daerah berbayang (m) · jarak: pengali jarak gambar · detail: pengali jarak model rinci · tekstur dan efek: bawaan tingkat itu
export const TINGKAT = {
  low: { nama: 'Rendah', ket: 'Paling lancar. Benda jauh, pohon, dan kendaraan dikurangi, tanpa hiasan gambar.', ratio: .8, min: .6, msaa: 0, bayang: 1024, rentang: 45, air: false, jarak: .65, detail: .6, rumput: 0, pohon: [26, 14], ramai: .4, tekstur: 'low', lampuN: 10, awanN: 512, efek: '' },
  medium: { nama: 'Sedang', ket: 'Seimbang antara lancar dan bagus. Cocok untuk laptop biasa.', ratio: 1.1, min: .75, msaa: 0, bayang: 2048, rentang: 65, air: true, jarak: .8, detail: .8, rumput: HP ? 0 : 10, pohon: [36, 32], ramai: .7, tekstur: 'medium', lampuN: 16, awanN: 512, efek: 'aa warna mikro garis lampu bawan awan sinar' },
  high: { nama: 'Tinggi', ket: 'Kota ramai, terlihat sampai jauh, dengan pantulan dan suasana seperti film.', ratio: 1.5, min: .65, msaa: 0, bayang: 2048, rentang: 80, air: true, jarak: 1, detail: 1, rumput: HP ? 8 : 15, pohon: [46, 56], ramai: 1, tekstur: 'high', lampuN: 24, awanN: 1024, efek: 'aa ao fokus mata warna mikro garis lampu bawan awan pantul ngaca silau relief sinar kabut' },
  ultra: { nama: 'Sangat Tinggi', ket: 'Tampilan terbaik, semuanya menyala. Butuh komputer yang kuat.', ratio: 2, min: .85, msaa: 2, bayang: 2048, rentang: 80, air: true, jarak: 1, detail: 1, rumput: HP ? 12 : 15, pohon: [46, 56], ramai: 1, tekstur: 'high', lampuN: 32, awanN: 1024, efek: 'aa ao fokus mata warna mikro garis lampu bawan awan pantul ngaca silau relief sinar gi kabut probe jauh tinggi' }
};
export const EFEK = {
  aa: ['Tepi benda halus', 'Garis gedung, kabel, dan daun terlihat halus, tidak bergerigi dan tidak berkedip.'],
  ao: ['Bayangan di sudut', 'Sudut ruangan, celah, dan kaki benda di tanah jadi lebih gelap seperti aslinya.'],
  fokus: ['Latar kabur', 'Saat jurus, benda yang jauh atau terlalu dekat sedikit kabur, seperti foto.'],
  gerak: ['Kabur saat ngebut', 'Gambar sedikit terseret waktu bergerak cepat, seperti rekaman video.'],
  mata: ['Mata menyesuaikan cahaya', 'Masuk tempat gelap, gambar pelan-pelan jadi terang. Keluar ke tempat terang, sebaliknya.'],
  warna: ['Warna seperti film', 'Terang terasa hangat, gelap terasa sejuk, seperti di bioskop.'],
  jauh: ['Lihat lebih jauh', 'Gedung, pohon, dan kendaraan terlihat dari jarak lebih jauh.'],
  tinggi: ['Detail paling penuh', 'Bayangan paling tajam, benda paling rinci, dan kota paling ramai. Paling berat.'],
  gi: ['Cahaya saling memantul', 'Tembok yang kena matahari ikut menerangi trotoar dan orang di dekatnya.'],
  mikro: ['Bayangan retakan kecil', 'Celah kecil di aspal, bata, dan kain terlihat berlekuk saat cahaya datang miring.'],
  lampu: ['Lampu malam menyinari jalan', 'Lampu jalan dan lampu mobil benar-benar menerangi jalan, mobil, dan orang di dekatnya.'],
  kabut: ['Kabut dan berkas cahaya', 'Cahaya matahari menembus sela gedung, ada kabut tipis di taman, dan lampu tampak berpendar.'],
  sinar: ['Sinar matahari lewat jendela', 'Di dalam stasiun dan kereta, cahaya yang masuk dari kaca terlihat menyorot ke lantai.'],
  awan: ['Awan bergerak', 'Awan tebal yang bergerak dan berubah warna saat pagi, sore, dan malam.'],
  bawan: ['Bayangan awan', 'Bayangan awan berjalan melewati kota.'],
  pantul: ['Pantulan di jalan dan lantai', 'Jalan basah dan lantai mengilap memantulkan yang ada di sekitarnya.'],
  probe: ['Pantulan di bodi mobil', 'Mobil dan karakter memantulkan gedung di sekitarnya.'],
  cermin: ['Pantulan sejernih cermin', 'Genangan dan lantai memantul sangat jelas. Sangat berat.'],
  ngaca: ['Ngaca di gedung', 'Kaca gedung di dekatmu memantulkan karakter, orang, dan kendaraan.'],
  relief: ['Permukaan timbul', 'Paving, bata, dan tembok terlihat timbul dari dekat, tidak rata seperti gambar tempel.'],
  garis: ['Cahaya di tepi benda', 'Orang, mobil, dan karakter punya garis terang di tepinya saat membelakangi cahaya, jadi tidak menyatu dengan latar.'],
  silau: ['Silau matahari dan lampu', 'Muncul kilau saat melihat ke arah matahari atau lampu terang.'],
  tepi: ['Gaya kamera jadul', 'Warna sedikit meluber di pinggir gambar, seperti kamera tua.'],
  lengkung: ['Pinggir gambar tidak melar', 'Benda di pinggir layar tetap wajar saat bergerak sangat cepat.'],
  hdr: ['Terang maksimal', 'Matahari dan lampu lebih terang di layar yang mendukung.']
};
// urutan dan pengelompokan di Setting
export const BAGIAN = { 'Gambar': 'aa jauh tinggi relief', 'Cahaya dan bayangan': 'ao gi mikro garis lampu bawan', 'Langit dan udara': 'awan kabut sinar', 'Pantulan': 'pantul probe ngaca cermin', 'Kamera': 'fokus gerak mata silau warna tepi lengkung hdr' };
// berlaku di semua tingkat: cuaca, lalu geseran [nama, terendah, bawaan, tertinggi, langkah, satuan]
export const CUACA = { auto: { nama: 'Berubah sendiri' }, cerah: { nama: 'Cerah' }, awan: { nama: 'Berawan' }, hujan: { nama: 'Hujan' } };
// jam: kedudukan langit yang ditahan (0 terbit, PI/2 tengah hari, PI terbenam); auto = berjalan terus
export const WAKTU = { auto: { nama: 'Berjalan terus' }, pagi: { nama: 'Pagi', jam: .42 }, siang: { nama: 'Siang', jam: 1.3 }, sore: { nama: 'Sore', jam: 2.93 }, malam: { nama: 'Malam', jam: 4.6 } };
export const GESERAN = { terang: ['Kecerahan', 50, 100, 150, 5, '%'], kontras: ['Beda terang dan gelap', 70, 100, 130, 5, '%'], jenuh: ['Kuat warna', 0, 100, 160, 5, '%'], suhu: ['Warna hangat ke dingin', 4000, 6500, 10000, 250, ' K'], bukaan: ['Kuat kabur latar', 0, 100, 250, 10, '%'] };
// lewat: tingkat mip tertajam yang dilompati (1 = setengah ukuran); saring: penyaringan anisotropik, ketajaman tekstur yang dilihat miring seperti aspal
export const TEKSTUR = { low: { nama: 'Rendah', lewat: 1, saring: 2 }, medium: { nama: 'Sedang', lewat: 0, saring: 6 }, high: { nama: 'Tinggi', lewat: 0, saring: 16 } };
const TINGGI = { bayang: 4096, rentang: 110, detail: 1.6, rumput: HP ? 12 : 22, pohon: [62, 90], ramai: 1.25 };
export const POHON_MAKS = HP ? 14 : 90, ORANG_MAKS = HP ? 100 : 300;
const baca = k => { try { return localStorage.getItem(k); } catch { return null; } }, tulis = (k, v) => { try { localStorage.setItem(k, v); } catch { /* mode privat */ } }, daftar = [];
export const Q = { id: '', ringan: 1 }; // ringan: pengali jarak gambar dari pengatur laju di main.js; 1 = penuh
export const saat = f => { daftar.push(f); f(Q); };
// ubah: yang dipilih pemain sendiri di atas bawaan tingkatnya, misalnya { tekstur: 'low', fokus: false }
export const pasangKualitas = (id, ubah = {}) => {
  if (!TINGKAT[id]) id = HP ? 'medium' : 'high'; const T = TINGKAT[id], bawaan = T.efek.split(' ');
  Object.assign(Q, T, { id, tekstur: TEKSTUR[ubah.tekstur] ? ubah.tekstur : T.tekstur }); for (const k in EFEK) Q[k] = typeof ubah[k] === 'boolean' ? ubah[k] : bawaan.includes(k) && !(HP && k !== 'aa' && k !== 'warna' && k !== 'mikro' && k !== 'garis');
  if (Q.tinggi) Object.assign(Q, TINGGI); if (Q.jauh) Q.jarak *= 1.35; if (!Q.aa) Q.msaa = 0; Q.cahaya = Q.ao || Q.gi || Q.kabut; if (!Q.lampu) Q.lampuN = 0; if (!Q.awan) Q.awanN = 0; // cahaya: CahayaPass jalan; lampuN: lampu malam sungguhan sekaligus; awanN: sisi peta awan
  if (HP) Object.assign(Q, { rentang: Math.min(Q.rentang, 45), bayang: Math.min(Q.bayang, 2048), air: false, cahaya: Q.ao, gi: false, kabut: false, pantul: false, cermin: false, ngaca: false, sinar: false, probe: false, lampuN: Math.min(Q.lampuN, 6), awanN: Math.min(Q.awanN, 512), pohon: [Q.pohon[0] * .6, Math.min(POHON_MAKS, Math.round(Q.pohon[1] * .3))], ramai: Q.ramai * .6 }); // HP: batas memori dan panas
  Q.orang = Math.min(ORANG_MAKS, Math.round((HP ? 130 : 240) * Q.ramai)); tulis('kualitas', id); tulis('grafik', JSON.stringify(ubah)); Q.ubah = ubah; for (const f of daftar) f(Q);
};
// cuaca, waktu, dan geseran: tidak ikut berubah saat tingkat kualitas diganti
export const SETEL = { cuaca: 'auto', waktu: 'auto' }; for (const k in GESERAN) SETEL[k] = GESERAN[k][2];
export const aturSetel = (k, v) => { if (k === 'cuaca' || k === 'waktu' ? !Object.hasOwn(k === 'cuaca' ? CUACA : WAKTU, v) : !(GESERAN[k] && v >= GESERAN[k][1] && v <= GESERAN[k][3])) return; SETEL[k] = v; tulis('setel', JSON.stringify(SETEL)); };
{ let u = {}; try { u = JSON.parse(baca('setel')) ?? {}; } catch { /* simpanan rusak: pakai bawaan */ } for (const k in SETEL) if (k in u) aturSetel(k, u[k]); }
{ let u = {}; try { u = JSON.parse(baca('grafik')) ?? {}; } catch { /* simpanan rusak: pakai bawaan */ } pasangKualitas(baca('kualitas'), u); }

// Kualitas tekstur berlaku langsung pada foto yang sudah ada di GPU. shortcut: menghemat kerja GPU, bukan memorinya; kalau HP masih kehabisan memori, kecilkan gambarnya sebelum diunggah
export const jagaTekstur = renderer => {
  const gl = renderer.getContext(), ext = gl.getExtension('EXT_texture_filter_anisotropic'), maks = ext ? gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1, foto = new Map() /* tekstur -> sasarannya: 2D atau berlapis (tembok) */, unggah = gl.texSubImage2D, mip = gl.generateMipmap; let baru = null;
  const atur = sasaran => { const t = TEKSTUR[Q.tekstur]; gl.texParameteri(sasaran, gl.TEXTURE_BASE_LEVEL, t.lewat); if (ext) gl.texParameterf(sasaran, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(maks, t.saring)); };
  gl.texSubImage2D = function (...a) { const s = a.at(-1); if (a[0] === gl.TEXTURE_2D && a[1] === 0 && s?.width >= 512 && (s instanceof ImageBitmap || s instanceof HTMLImageElement)) baru = gl.getParameter(gl.TEXTURE_BINDING_2D); return unggah.apply(gl, a); };
  gl.generateMipmap = function (t) { mip.call(gl, t); if (baru && t === gl.TEXTURE_2D) { foto.set(baru, t); atur(t); } else if (t === gl.TEXTURE_2D_ARRAY) { foto.set(gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY), t); atur(t); } baru = null; };
  let kini = Q.tekstur; saat(() => { if (Q.tekstur === kini) return; kini = Q.tekstur; for (const [t, sasaran] of foto) if (gl.isTexture(t)) { gl.bindTexture(sasaran, t); atur(sasaran); } else foto.delete(t); renderer.resetState(); });
};
