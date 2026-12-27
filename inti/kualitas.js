// Pengaturan gambar: empat tingkat kualitas, tiga kualitas tekstur, efek yang bisa dinyalakan satu per satu, waktu, dan geseran warna (Setting).
// Q dibaca langsung; saat() untuk yang perlu menyusun ulang buffernya.
export const HP = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
// Tingkat hanya mengisi yang terlihat di Setting: tiga pilihan (resolusi, bayangan, tekstur) dan centang efek. Tidak ada bawaan tersembunyi, jadi centang dan pilihan yang sama selalu memberi gambar yang sama
// ratio: resolusi tertinggi · min: terendah saat berat · msaa: hanya bila aa menyala
export const RESOLUSI = { low: { nama: 'Rendah', ratio: .8, min: .6, msaa: 0 }, medium: { nama: 'Sedang', ratio: 1.1, min: .75, msaa: 0 }, high: { nama: 'Tinggi', ratio: 1.5, min: .65, msaa: 0 }, ultra: { nama: 'Sangat Tinggi', ratio: 2, min: .85, msaa: 2 } };
// bayang: piksel peta bayangan
export const BAYANGAN = { low: { nama: 'Rendah', bayang: 1024 }, medium: { nama: 'Sedang', bayang: 2048 }, high: { nama: 'Tinggi', bayang: 2048 }, ultra: { nama: 'Sangat Tinggi', bayang: 4096 } };
export const TINGKAT = {
  low: { nama: 'Rendah', ket: 'Paling lancar, tanpa hiasan gambar.', resolusi: 'low', bayangan: 'low', tekstur: 'low', efek: '' },
  medium: { nama: 'Sedang', ket: 'Seimbang antara lancar dan bagus. Cocok untuk laptop biasa.', resolusi: 'medium', bayangan: 'medium', tekstur: 'medium', efek: 'halus suasana' },
  high: { nama: 'Tinggi', ket: 'Gambar tajam dengan suasana seperti film.', resolusi: 'high', bayangan: 'high', tekstur: 'high', efek: 'halus suasana timbul kamera' },
  ultra: { nama: 'Sangat Tinggi', ket: 'Tampilan terbaik. Butuh komputer yang kuat.', resolusi: 'ultra', bayangan: HP ? 'high' : 'ultra', tekstur: 'high', efek: 'halus suasana timbul kamera penuh' }
};
// satu centang = satu kelompok efek: [nama, penjelasan, efek yang dinyalakannya]. Efek satuannya dibaca kode lain lewat Q
export const EFEK = {
  halus: ['Garis halus', 'Tepi batu, daun, dan badan karakter tidak bergerigi.', 'aa'],
  suasana: ['Warna film', 'Warna seperti film dan cahaya tipis di tepi karakter.', 'warna mikro garis'],
  timbul: ['Bayangan sudut', 'Celah dan lipatan terlihat lebih gelap.', 'ao'],
  kamera: ['Efek kamera', 'Silau matahari, mata menyesuaikan gelap terang, dan latar kabur saat jurus.', 'fokus mata silau'],
  penuh: ['Cahaya paling nyata', 'Cahaya memantul antar permukaan. Paling berat.', 'gi']
};
// berlaku di semua tingkat: waktu, lalu geseran [nama, terendah, bawaan, tertinggi, langkah, satuan]
// jam: kedudukan langit yang ditahan (0 terbit, PI/2 tengah hari, PI terbenam); auto = berjalan terus
export const WAKTU = { auto: { nama: 'Berjalan terus' }, pagi: { nama: 'Pagi', jam: .42 }, siang: { nama: 'Siang', jam: 1.3 }, sore: { nama: 'Sore', jam: 2.93 }, malam: { nama: 'Malam', jam: 4.6 } };
export const GESERAN = { terang: ['Kecerahan', 50, 100, 150, 5, '%'], kontras: ['Beda terang dan gelap', 70, 100, 130, 5, '%'], jenuh: ['Kuat warna', 0, 100, 160, 5, '%'], suhu: ['Warna hangat ke dingin', 4000, 6500, 10000, 250, ' K'], bukaan: ['Kuat kabur latar', 0, 100, 250, 10, '%'] };
// lewat: tingkat mip tertajam yang dilompati (1 = setengah ukuran); saring: penyaringan anisotropik, ketajaman tekstur yang dilihat miring seperti aspal
export const TEKSTUR = { low: { nama: 'Rendah', lewat: 1, saring: 2 }, medium: { nama: 'Sedang', lewat: 0, saring: 6 }, high: { nama: 'Tinggi', lewat: 0, saring: 16 } };
const baca = k => { try { return localStorage.getItem(k); } catch { return null; } }, tulis = (k, v) => { try { localStorage.setItem(k, v); } catch { /* mode privat */ } }, daftar = [];
export const Q = { id: '', ringan: 1, gerak: false, tepi: false, lengkung: false, hdr: false }; // empat efek terakhir tidak ditawarkan di Setting: jarang dipakai atau terlalu berat
// ringan: pengali jarak gambar dari pengatur laju di main.js; 1 = penuh
export const saat = f => { daftar.push(f); f(Q); };
const MATI_HP = HP ? ['gi'] : []; // batas memori dan panas HP
export const MATI = Object.keys(EFEK).filter(g => EFEK[g][2].split(' ').every(e => MATI_HP.includes(e))); // kelompok yang tidak menyisakan apa-apa di HP: centangnya dikunci, bukan diam-diam diabaikan
if (HP) { for (const g of MATI) EFEK[g][1] = 'Terlalu berat untuk HP.'; }
const PILIH = { resolusi: RESOLUSI, bayangan: BAYANGAN, tekstur: TEKSTUR }, isi = (id, ubah = {}) => { const T = TINGKAT[id], ada = T.efek.split(' '), o = {}; for (const k in PILIH) o[k] = Object.hasOwn(PILIH[k], ubah[k] ?? '') ? ubah[k] : T[k]; for (const k in EFEK) o[k] = !MATI.includes(k) && (typeof ubah[k] === 'boolean' ? ubah[k] : ada.includes(k) && (!HP || k === 'halus' || k === 'suasana')); return o; };
// ubah: yang dipilih pemain sendiri di atas bawaan tingkatnya, misalnya { tekstur: 'low', kamera: false }
export const pasangKualitas = (id, ubah = {}) => {
  if (!Object.hasOwn(TINGKAT, id ?? '')) id = HP ? 'medium' : 'high'; const I = isi(id, ubah), beda = t => { const B = isi(t); return Object.keys(I).filter(k => I[k] !== B[k]); }, sama = [id, ...Object.keys(TINGKAT)].find(t => !beda(t).length); if (sama) { id = sama; ubah = {}; } // hasilnya persis salah satu tingkat: namanya ikut tingkat itu
  Object.assign(Q, RESOLUSI[I.resolusi], BAYANGAN[I.bayangan], I); for (const g in EFEK) for (const e of EFEK[g][2].split(' ')) Q[e] = I[g] && !MATI_HP.includes(e); Object.assign(Q, { id, ubah, beda: beda(id) }); delete Q.nama; if (!Q.aa) Q.msaa = 0; Q.cahaya = Q.ao || Q.gi; // cahaya: CahayaPass jalan
  if (HP) Q.bayang = Math.min(Q.bayang, 2048); // HP: batas memori
  tulis('kualitas', id); tulis('grafik', JSON.stringify(ubah)); for (const f of daftar) f(Q);
};
// waktu dan geseran: tidak ikut berubah saat tingkat kualitas diganti
export const SETEL = { waktu: 'auto' }; for (const k in GESERAN) SETEL[k] = GESERAN[k][2];
export const aturSetel = (k, v) => { if (k === 'waktu' ? !Object.hasOwn(WAKTU, v) : !(GESERAN[k] && v >= GESERAN[k][1] && v <= GESERAN[k][3])) return; SETEL[k] = v; tulis('setel', JSON.stringify(SETEL)); };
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
