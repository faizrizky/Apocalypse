# Apocalypse

Game Three.js di browser: truk, drone, dan karakter (Gipsy Danger, Goku, Naruto, Thor, Iron Man) di tengah bencana (nuklir, tornado, gempa, planet hancur, hujan petir). Dua peta: **Gurun** dan **Jakarta Pusat**.

Jalankan: `python3 serve.py 5179` lalu buka http://localhost:5179/

Di Jakarta: **M** peta (klik kanan memilih tujuan, klik kanan lagi membatalkan), **T** jalan otomatis ke tujuan, **E** naik kereta atau masuk stasiun, **N** mematikan suara. Kualitas gambar dan volume ada di **Setting**.

## Isi folder

| Folder | Isi |
|---|---|
| `index.html`, `gaya.css`, `main.js` | halaman, tampilan, dan perekat semua bagian |
| `inti/` | dunia, langit, suara, partikel, fisika kendaraan, kualitas gambar, pemuatan |
| `tokoh/` | rangka dan gerak karakter, truk, drone, pembukaan Iron Man |
| `jurus/` | jurus tiap karakter dan bagian yang dipakai bersama |
| `bencana/` | nuklir, tornado, gempa, planet, badai, Abhaya Mudra |
| `kota/` | Jakarta: gedung, jalan, lalu lintas, kereta, MRT bawah tanah, pejalan kaki, peta |
| `daring/` | multiplayer |
| `scripts/` | pembuat aset (Blender, OSM, tekstur, suara) |
| `tes/` | `node tes/drive.test.mjs`; `tabrak.test.mjs` butuh `npm i --no-save three@0.170.0` |

## Kredit

- **Peta Jakarta**: data OpenStreetMap (ODbL) lewat ekstrak proyek [JakSim](https://github.com/alexandephilia/JakSim) (MIT, © 2026 0xNihilist). Tekstur tanah dan rumput: foto CC0 dari ambientCG dan Poly Haven.
- **Fitur peta kota yang mengikuti JakSim** (kendaraan, pejalan kaki, kereta, helikopter, landmark Jakarta Pusat, sel hujan, GTAO opsional, LOD fasad gedung): daftar fitur dan letak landmark mengacu ke [JakSim](https://github.com/alexandephilia/JakSim) oleh alexandephilia (MIT, © 2026 0xNihilist). Kodenya ditulis ulang sendiri (`kota/life.js`, `kota/landmarks.js`, `kota/weather.js`). Pengecualian: **LOD fasad gedung** di `kota/city.js` (fungsi `bldBoxPulse` dan `bldMacroBands`, serta rumus jendela, pita lantai, spandrel, dan pilaster) diadaptasi langsung dari `building-albedo.js` dan `building-mat.js` milik JakSim (MIT, © 2026 0xNihilist), dengan satuan disesuaikan ke skala game.
  - Landmark yang ada: Monas, Monumen Selamat Datang, Patung Kuda Arjuna Wijaya, Tugu Jam, Monumen '66, Tugu Sepeda, Masjid Istiqlal, Katedral Jakarta, Stadion Utama Gelora Bung Karno, Gedung Nusantara (DPR/MPR), serta hiasan atap Hotel Indonesia Kempinski, Plaza Indonesia, dan Stasiun Gambir.
  - Peta diperluas dengan data **OpenStreetMap** (ODbL) yang diunduh lewat Overpass API (`scripts/extend-city.mjs`): petak utara (Monas utara, Istana, Istiqlal, Katedral, Lapangan Banteng, Pasar Baru) dan Senayan (GBK, DPR/MPR). Isinya gedung, jalan, sungai, rel, taman, pagar, lampu lalu lintas, halte, dan pohon taman. Letak landmark diambil dari denah OSM itu.
  - Tidak ada: logo merek (merek dagang pihak ketiga, tidak dicakup lisensi MIT) dan ketinggian tanah di luar irisan lama (tanah baru dibuat datar).
  - GTAO bisa dinyalakan dengan membuka game dengan `?gtao` di alamat; sengaja mati bawaan karena berat.
- Daftar lengkap model, musik, dan lisensi: lihat [CREDITS.md](CREDITS.md).
