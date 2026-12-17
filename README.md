# Apocalypse

Game Three.js di browser: truk, drone, dan karakter (Gipsy Danger, Goku, Naruto, Mint, Thor, Iron Man) di tengah bencana (nuklir, tornado, gempa, planet hancur, hujan petir). Dua peta: **Gurun** dan **Jakarta Pusat**.

Jalankan: `python serve.py` lalu buka http://localhost:5179/

## Kredit

- **Peta Jakarta**: data OpenStreetMap (ODbL) lewat ekstrak proyek [JakSim](https://github.com/alexandephilia/JakSim) (MIT, © 2026 0xNihilist), termasuk tekstur tanah `assets/city/ground_*.webp`.
- **Fitur peta kota yang mengikuti JakSim** (kendaraan, pejalan kaki, kereta, helikopter, landmark Jakarta Pusat, sel hujan, GTAO opsional, LOD fasad gedung): daftar fitur dan letak landmark mengacu ke [JakSim](https://github.com/alexandephilia/JakSim) oleh alexandephilia (MIT, © 2026 0xNihilist). Kodenya ditulis ulang sendiri (`life.js`, `landmarks.js`, `weather.js`). Pengecualian: **LOD fasad gedung** di `city.js` (fungsi `bldBoxPulse` dan `bldMacroBands`, serta rumus jendela, pita lantai, spandrel, dan pilaster) diadaptasi langsung dari `building-albedo.js` dan `building-mat.js` milik JakSim (MIT, © 2026 0xNihilist), dengan satuan disesuaikan ke skala game.
  - Landmark yang ada: Monas, Monumen Selamat Datang, Patung Kuda Arjuna Wijaya, Tugu Jam, Monumen '66, Tugu Sepeda, Masjid Istiqlal, Katedral Jakarta, Stadion Utama Gelora Bung Karno, Gedung Nusantara (DPR/MPR), serta hiasan atap Hotel Indonesia Kempinski, Plaza Indonesia, dan Stasiun Gambir.
  - Peta diperluas dengan data **OpenStreetMap** (ODbL) yang diunduh lewat Overpass API (`scripts/extend-city.mjs`): petak utara (Monas utara, Istana, Istiqlal, Katedral, Lapangan Banteng, Pasar Baru) dan Senayan (GBK, DPR/MPR). Isinya gedung, jalan, sungai, rel, taman, pagar, lampu lalu lintas, halte, dan pohon taman. Letak landmark diambil dari denah OSM itu.
  - Tidak ada: logo merek (merek dagang pihak ketiga, tidak dicakup lisensi MIT) dan ketinggian tanah di luar irisan lama (tanah baru dibuat datar).
  - GTAO bisa dinyalakan dengan membuka game dengan `?gtao` di alamat; sengaja mati bawaan karena berat.
- Daftar lengkap model, musik, dan lisensi: lihat [CREDITS.md](CREDITS.md).
