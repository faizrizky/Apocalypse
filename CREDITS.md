# Kredit

Game ini memakai model dan suara dari pihak lain. Semuanya dipakai sesuai lisensinya masing-masing.

## Model 3D

- **URAL-4320 Soviet Army Truck** oleh zhe_kan — [sketchfab.com](https://sketchfab.com/3d-models/ural-4320-soviet-army-truck-e3aadc206ef2413c90f350a3f4e8a5cd) — lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Roda dipisah dan dibuat berputar.
- **Tekstur kota** (`assets/city/tex/`): Asphalt 02, Concrete Pavement, Clay Roof Tiles 02, Concrete Pavers 02, Corrugated Iron 02, Painted Plaster Wall, Concrete Wall 008, dan Gravel Floor 02 dari [Poly Haven](https://polyhaven.com/), lisensi CC0; dikompres ke WebP (`scripts/city-tex.py`).
- **Fasad dan marmer** (`assets/city/tex/facade*.webp`, `marmer*.webp`): Facade006, Facade018A, Marble012, Marble016 dari [ambientCG](https://ambientcg.com/), CC0. `halaman.webp` dibuat dengan bahan contoh [Material Maker](https://github.com/RodZill4/material-maker) (MIT).
- **Antonov An-26 - full interior** oleh 42manako — [sketchfab.com](https://sketchfab.com/3d-models/antonov-an-26-full-interior-df3d6b1359144a459d170abef262211d) — lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Dipakai di pembukaan Iron Man (`tokoh/intro.js`). Pintu belakang dipisah supaya bisa dibuka; roda, tong, dan garis tepi dibuang; tekstur jadi WebP (`scripts/plane-glb.py`).
- **Drone Design** oleh 3DHaupt — [sketchfab.com](https://sketchfab.com/3d-models/drone-design-592c49fb806c42dba309e4d7a31d4a57) — lisensi [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/).
- **Zeus - god** oleh Brian Trepanier — [sketchfab.com](https://sketchfab.com/3d-models/zeus-god-291eddc9b3ba44ca80896805b1670949) — lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Tulang dan skinning ditambahkan.

- **The Buddha statue in a mountain** oleh AshSkag — [sketchfab.com](https://sketchfab.com/3d-models/the-buddha-statue-in-a-mountain-53d144d6c081439f9aa5dc1b753ce1ce) — lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Dipakai untuk adegan Abhaya Mudra.

- **Goku (goku_animaciones)**, **Naruto (naruto_animaciones)** — unduhan Sketchfab; pembuat dan lisensi belum dicatat, lengkapi sebelum dibagikan. Karakter milik pemegang haknya masing-masing.
- **Thor (Marvel Rivals)** dan **Iron Man Mark VII** — unduhan Sketchfab (thor__marvel_rivals.glb, iron-man-with_no_rig.glb); pembuat dan lisensi belum dicatat, lengkapi sebelum dibagikan. Karakter milik Marvel. Thor: animasi yang tidak dipakai dibuang, tekstur jadi WebP. Iron Man: rangka Mixamo dan skinning dibuat otomatis (jarak ke ruas tulang). Tulang jari dan tekstur zirahnya (warna, kekasaran/logam, alur panel) dibuat ulang oleh `scripts/ironman-glb.py` dari tekstur aslinya; pose jalan, loncat, dan mendarat meniru Iron Man 2 (youtube.com/watch?v=4LIIhSHgjTw, youtube.com/shorts/pkUkgr8rL6w).
- **Iron Man Mark 50** (`assets/ironman2.glb`) dan **Thor Stormbreaker** (`assets/thor2.glb`) — model gim Marvel Future Fight (MFF_IronMan_s04, MFF_Thor_s08), diberikan pemilik proyek; hak cipta pada Netmarble dan Marvel, tidak berlisensi bebas. Diubah dengan `scripts/mff-glb.py`: rangka disusun ulang, tekstur diperbesar, relief ditambahkan; gerak diam, jalan, dan lari Thor dipindahkan dari model Thor (Marvel Rivals).
- `assets/nano.glb`: senjata nano (bilah dan meriam lengan) dari model yang sama, diolah oleh `scripts/nano-glb.py`.

## Musik dan efek suara (CC0, tanpa kewajiban kredit)

- rain-thunder.ogg, shake.flac, rumble.wav, explosion.wav (Muffled Distant Explosion oleh NenadSimic), roar.wav (monster roar), laugh.ogg (evil laugh), charge.wav, crackle.wav — dari [opengameart.org](https://opengameart.org).

## Musik

- **Apocalypse** oleh Grand_Project — [pixabay.com](https://pixabay.com/music/build-up-scenes-apocalypse-128378/) — Pixabay Content License (bebas dipakai, tanpa kewajiban kredit). Musik latar Abhaya Mudra.
- **Backsound bencana** oleh Kevin MacLeod ([incompetech.com](https://incompetech.com)), lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (wajib kredit). Dikecilkan jadi m4a (`assets/sfx/tense-*.m4a`):
  - "Impending Boom" — bencana 1 Nuklir
  - "Volatile Reaction" — bencana 2 Tornado
  - "Oppressive Gloom" — bencana 3 Gempa
  - "Ossuary 6 - Air" — bencana 4 Planet hancur
  - "Disquiet" — bencana 5 Hujan petir
  
  Kredit: musik oleh Kevin MacLeod (incompetech.com), Creative Commons: By Attribution 4.0 — http://creativecommons.org/licenses/by/4.0/
- **Gipsy Danger/Pacific Rim** oleh Elite Big Speakerman — [sketchfab.com](https://sketchfab.com/3d-models/gipsy-dangerpacific-rim-efcc74441fe148ac9f2c5e56b2ed7455) — lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Tekstur dikecilkan (WebP 1024 px), dipose lewat kode untuk mode terbang.
- **jci21-rocket-launch-sfx** — efek suara roket meluncur, dipakai saat Gipsy Danger terbang (diberikan pemilik game; sumber dan lisensi aslinya belum dipastikan, periksa sebelum dibagikan).

## Peta kota Jakarta

- **Geometri Jakarta Pusat** (denah dan tinggi gedung, jalan, sungai, taman, pohon): data **OpenStreetMap contributors**, lisensi [ODbL](https://www.openstreetmap.org/copyright). Ekstrak peta dan elevasi (Copernicus DEM GLO-90 lewat Open-Meteo) diambil dari proyek **JakSim** oleh alexandephilia ([github.com/alexandephilia/JakSim](https://github.com/alexandephilia/JakSim), lisensi MIT). Seluruh irisan data dipakai (kira-kira 2,8 x 4,5 km nyata; satuan data peta 2x meter nyata: gedung, jalan, sungai, rel, taman, tata guna lahan, zebra cross, halte, air mancur, pagar/tembok, lampu lalu lintas, pohon), dipadatkan oleh `scripts/build-city.mjs` menjadi `assets/city/city.json.gz`. Kode penyajian kota (`kota/city.js`), tekstur prosedural, bentuk gedung, jalan, dan efek runtuh dibuat sendiri; logo dan kode JakSim tidak disalin.


### Tekstur tanah kota

`assets/city/ground_albedo.webp` dan `assets/city/ground_data.webp` diambil dari **JakSim** (alexandephilia, [github.com/alexandephilia/JakSim](https://github.com/alexandephilia/JakSim), lisensi MIT, Copyright (c) 2026 0xNihilist). Dipakai untuk rumput dan tanah di peta kota (`kota/city.js`): `ground_albedo` untuk warna, `ground_data` (tinggi, kekasaran, AO) untuk bayangan dan kilau permukaan. Pemberitahuan lisensi MIT tetap berlaku untuk berkas-berkas itu. Logo merek dan model landmark JakSim tidak disertakan.

### Kehidupan kota, landmark, dan cuaca

Daftar fitur ini mengikuti yang ada di **JakSim** (alexandephilia, MIT): kendaraan di jalan, pejalan kaki, kereta, helikopter, landmark Jakarta Pusat, dan sel hujan lokal (juga Istiqlal dan Katedral). Kodenya **ditulis sendiri** di game ini (`kota/life.js`, `kota/landmarks.js`, `kota/weather.js`). Kode dan model JakSim tidak disalin; lokasi tugu diambil dari data OSM yang sama.

### Kendaraan dan bangunan terkenal

Model berikut berlisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Semuanya **diubah**: disederhanakan, diberi roda terpisah, dicat ulang (pelat nomor, livery, tulisan), dan teksturnya dipanggang ulang di Blender (`scripts/blender-kendaraan.py`, `scripts/pack-kendaraan.py`, `scripts/blender-bangunan.py`, `scripts/blender-monumen.py`).

- Mobil keluarga dan mobil kompak: [Generic passenger car pack](https://sketchfab.com/3d-models/generic-passenger-car-pack-20f9af9b8a404d5cb022ac6fe87f21f5) oleh [Comrade1280](https://sketchfab.com/comrade1280)
- Hatchback: [- NISSAN MICRA -](https://sketchfab.com/3d-models/nissan-micra-66aa00a8fd2c44498d1541c399df3673) oleh [Nissan France](https://sketchfab.com/NissanFR)
- SUV kecil: [Honda HRV](https://sketchfab.com/3d-models/honda-hrv-387f00b59ff142ec850b993e50848e28) oleh [timadrianh](https://sketchfab.com/timadrianh)
- SUV besar: [2020 Toyota Fortuner Legender](https://sketchfab.com/3d-models/2020-toyota-fortuner-legender-3d9701bc2610466198f2cea996bd0fdc) oleh [David_Holiday](https://sketchfab.com/David_Holiday)
- Sedan: [Mercedes E Class W212](https://sketchfab.com/3d-models/mercedes-e-class-w212-119c5e10733142b197aa53b86f6aeb04) oleh [Peter_D](https://sketchfab.com/better_peter)
- Angkot: [Suzuki Carry Minivan](https://sketchfab.com/3d-models/suzuki-carry-minivan-5c0007c0c6ed4d298b8c80646efa09d2) oleh [ProPolyModels](https://sketchfab.com/ProPolyModels)
- Pikap: [Mitsubishi Minicab 2005](https://sketchfab.com/3d-models/mitsubishi-minicab-2005-0203f5e1bda44380914a2280e4d99689) oleh [own.guest](https://sketchfab.com/own.guest)
- Truk boks: ['90 Light Commercial Truck - Low poly model](https://sketchfab.com/3d-models/90-light-commercial-truck-low-poly-model-663a0953c038434a918cb85725c88ffa) oleh [Daniel Zhabotinsky](https://sketchfab.com/DanielZhabotinsky)
- Taksi: [2001 Crown Victoria Taxi Game Prop](https://sketchfab.com/3d-models/2001-crown-victoria-taxi-game-prop-2429a825ff1646568e8e6e1453f9c501) oleh [8sianDude](https://sketchfab.com/haoliu95)
- Mobil polisi: [Mitsubishi Lancer Evolution Police Detroit](https://sketchfab.com/3d-models/mitsubishi-lancer-evolution-police-detroit-ab29b0d3386549ea948568a07fb18d3a) oleh [David_Holiday](https://sketchfab.com/David_Holiday)
- Ambulans: [Ambulance](https://sketchfab.com/3d-models/ambulance-1061168f9ec345db81cffb81c17f3649) oleh [RCC Design](https://sketchfab.com/retrovalorem)
- Truk pemadam: [Generic civil service vehicles pack](https://sketchfab.com/3d-models/generic-civil-service-vehicles-pack-8ff2a13f30914932a70c7950cfa58465) oleh [Comrade1280](https://sketchfab.com/comrade1280)
- Bus dan TransJakarta tunggal: [indonesian bus Ecoline](https://sketchfab.com/3d-models/indonesian-bus-ecoline-fda12812ab1147b79c1a6c7aa3adc5f8) oleh [agungkuncoro13021986](https://sketchfab.com/agungkuncoro13021986)
- Bus kota: [Generic Town Bus](https://sketchfab.com/3d-models/generic-town-bus-14fe03d792914d51b6c6250b393c44fd) oleh [own.guest](https://sketchfab.com/own.guest)
- TransJakarta gandeng: [Marcopolo Gran Viale](https://sketchfab.com/3d-models/marcopolo-gran-viale-1d32015c67f8404e8f0d92ddbebf9574) oleh [FrankFkN](https://sketchfab.com/frankfkn)
- Skuter: [Vino](https://sketchfab.com/3d-models/vino-2205f4e69bc64df3aab03c71ab9d7492) oleh [minghauLoh](https://sketchfab.com/minghau)
- Motor: [pulsar 135 ls](https://sketchfab.com/3d-models/pulsar-135-ls-36d04d99171e4d59b540c25d8650dbd5) oleh [e-restrepo1114](https://sketchfab.com/EmanuelRestrepoVelez)
- Motor besar: [Honda Motorcycle](https://sketchfab.com/3d-models/honda-motorcycle-1461991851cb496e8d80e3000c644258) oleh [Bezxx_Chihuahua](https://sketchfab.com/bluepeno)
- Stadion GBK: [Gelora Bung Karno Senayan Jakarta](https://sketchfab.com/3d-models/gelora-bung-karno-senayan-jakarta-90ae9f43e5734cb4a49984bcadda35eb) oleh [alif.iqbal.rizki](https://sketchfab.com/alif.iqbal.rizki)
- Stadion Akuatik: [Stadion Akuatik Senayan Jakarta](https://sketchfab.com/3d-models/stadion-akuatik-senayan-jakarta-8a4205bdbfe54c1b824fcc0304420272) oleh [alif.iqbal.rizki](https://sketchfab.com/alif.iqbal.rizki)
- Gedung DPR/MPR: [Low Poly DPR RI](https://sketchfab.com/3d-models/low-poly-dpr-ri-51ebd65dcabb46ec9a335fa7db44b151) oleh [Adbel Hasyir](https://sketchfab.com/adbel7705)
- Istana Merdeka: [Istana Merdeka Finalll](https://sketchfab.com/3d-models/istana-merdeka-finalll-0af236c5e8274122954fff397d13710b) oleh [leorenaldo25](https://sketchfab.com/leorenaldo25)
- Museum Fatahillah: [MUSEUM KOTA TUA JAKARTA](https://sketchfab.com/3d-models/museum-kota-tua-jakarta-85e1f061de9b4d11ac06d7baab3d013f) oleh [darmawandwisanjaya1](https://sketchfab.com/darmawandwisanjaya1)
- Museum Bank Indonesia: [Museum Bank Indonesia Finpro Lengkap 7](https://sketchfab.com/3d-models/museum-bank-indonesia-finpro-lengkap-7-f5316f339a8749a388ce61e841c21a49) oleh [muhammadrifki](https://sketchfab.com/muhammadrifki)
- The Peak: [The Peak Residences (Jakarta)](https://sketchfab.com/3d-models/the-peak-residences-jakarta-99f42491dddf4836b194aeb76f46c477) oleh [aitortilla01](https://sketchfab.com/aitortilla01)
- Kuda pada Patung Arjuna Wijaya: [Animated Rigged Horse With Saddle](https://sketchfab.com/3d-models/animated-rigged-horse-with-saddle-b08743c2c4734fb98a4e0a2f5767c318) oleh [Ayan](https://sketchfab.com/ayanahmadbutt)

Bajaj, KRL, MRT, LRT, stasiun, pintu masuk MRT, SPBU, pintu mal, muka toko, halte, Monas, Istiqlal, Katedral, Monumen Selamat Datang, dan hiasan gedung dimodelkan sendiri di Blender (`scripts/blender-*.py`) dengan melihat foto; fotonya sendiri tidak disertakan. Begitu juga mobil listrik, taksi Bluebird, mobil dinas dan motor patwal, kuda pasukan, gerbang dan jalan tol, mahkota dan logo gedung perusahaan, pagar, gerbang, pos satpam, serta perabot jalan. Acuan aula MRT Bundaran HI: foto "Bundaran HI MRT Station Concourse" oleh RasyaAbhirama13 (Wikimedia Commons, CC BY-SA 4.0), hanya dilihat.

### Foto dan video acuan (hanya dilihat, tidak disimpan dan tidak disertakan)

- **Tampilan**: reel [ali.builds.things](https://www.instagram.com/reel/DhVKMwOzeMP/) dan [rigmatik](https://www.instagram.com/reel/DhVpJ4YObnr/), dipelajari bingkai demi bingkai untuk cahaya tepi, kain, kaca, dan bayangan.
- **Tepi jalan dan pagar** (`kota/tepi.js`, `kota/pagar.js`): Google Street View di 64 titik yang disebar merata (jalan besar, sedang, kecil, dan tol di tiap petak peta), dilihat di peramban. Titiknya (lintang,bujur): -6.1354,106.7928; -6.1373,106.8017; -6.1296,106.7936; -6.1322,106.7922; -6.1591,106.7917; -6.1615,106.7990; -6.1499,106.7992; -6.1562,106.7930; -6.1748,106.7920; -6.1758,106.7939; -6.1834,106.8006; -6.1745,106.7915; -6.1896,106.7981; -6.1920,106.8015; -6.1907,106.8011; -6.1914,106.7970; -6.2184,106.7983; -6.2095,106.7957; -6.2180,106.7936; -6.2066,106.8024; -6.2386,106.8024; -6.2351,106.7990; -6.2367,106.7968; -6.1310,106.8180; -6.1309,106.8146; -6.1320,106.8122; -6.1313,106.8054; -6.1659,106.8088; -6.1525,106.8134; -6.1477,106.8093; -6.1710,106.8116; -6.1720,106.8158; -6.1667,106.8059; -6.1897,106.8131; -6.1954,106.8127; -6.1929,106.8062; -6.2166,106.8158; -6.2204,106.8146; -6.2215,106.8180; -6.2144,106.8088; -6.2218,106.8143; -6.2382,106.8183; -6.2355,106.8146; -6.2244,106.8159; -6.1301,106.8326; -6.1443,106.8201; -6.1385,106.8293; -6.1311,106.8271; -6.1626,106.8198; -6.1523,106.8201; -6.1651,106.8324; -6.1791,106.8315; -6.1734,106.8202; -6.1677,106.8306; -6.1944,106.8231; -6.1932,106.8243; -6.1945,106.8221; -6.2034,106.8242; -6.2155,106.8289; -6.2156,106.8269; -6.2368,106.8268; -6.2263,106.8271; -6.2343,106.8317; -6.2299,106.8198. Foto pagar, gerbang, dan pos satpam: Lamhar, pagarbesibrc.co.id, dan hasil Bing Images. Ruas jalan lainnya diisi aturan menurut kelas jalan dan data OpenStreetMap, bukan dilihat satu per satu.
- **Tol** (`kota/tol.js`): [Katadata](https://katadata.co.id/amp/berita/nasional/68b27171072bf/daftar-tol-dalam-kota-jakarta-ditutup-sementara-ada-yang-dibakar-massa-demo/), [detikOto](https://oto.detik.com/berita/d-7977463/daftar-gerbang-tol-yang-sudah-bisa-bayar-tanpa-berhenti), [Wikipedia](https://www.wikipedia.org/wiki/Jakarta_Inner_Ring_Road), dan foto Liputan6. Nama gerbang kira-kira.
- **Gedung perusahaan** (`kota/perusahaan.js`, `scripts/blender-pt.py`): letak, denah, tinggi, dan nama dari OpenStreetMap; daftarnya dari [Wikipedia](https://www.wikipedia.org/wiki/List_of_tallest_buildings_in_Jakarta), [Rumah123](https://www.rumah123.com/panduan-properti/?p=114862), [Pinhome](https://www.pinhome.id/info-area/gedung-tertinggi-di-jakarta), [Skyscraper Center](https://www.skyscrapercenter.com/building/idx-building-i/16151), [Bisnis](https://market.bisnis.com/read/20250612/192/1884377/rosan-bagikan-momen-peresmian-kantor-pusat-baru-danantara-di-plaza-mandiri), dan [Cushman & Wakefield](https://www.cushmanwakefield.com/en/indonesia/properties/for-lease/office/dki-jakarta/central-jakarta/jl-mh-thamrin-no-1/menara-bca-l).
- **Hyundai Ioniq 5** (`scripts/blender-ioniq5.py`): model buatan sendiri; bentuk dan peleknya diamati dari [foto Wikipedia](https://en.wikipedia.org/wiki/Hyundai_Ioniq_5) dan [model niev di Sketchfab](https://sketchfab.com/3d-models/hyundai-ioniq-5-4eb80dca84b24c54b1ca8bf935ef959a) (CC Attribution; hanya dilihat, tidak diunduh).
- **Mobil listrik dan Bluebird** (`scripts/mobil_bentuk.py`): foto dan brosur warna di detikOto, Liputan6, IDN Times, RACV, RACQ, paultan, Arista, dan Oto; taksi dari [Liputan6](https://www.liputan6.com/otomotif/read/3931270/toyota-bakal-sediakan-taksi-listrik-untuk-blue-bird) dan [detikOto](https://oto.detik.com/berita/d-8577296/toyota-kijang-innova-zenix-jadi-armada-baru-blue-bird).
- **Rombongan RI** (`kota/pejabat.js`, `scripts/blender-iring.py`): [daftar pelat](https://oto.detik.com/berita/d-8450080/daftar-pelat-nomor-mobil-dinas-pejabat-ri-dari-presiden-hingga-menteri), [iring-iringan](https://oto.detik.com/mobil/d-7598257/iring-iringan-mobil-presiden-prabowo-subianto-curi-perhatian-serba-putih), [ukuran MV3 Garuda](https://oto.detik.com/berita/d-7597194/antipeluru-ini-spek-mobil-pindad-mv3-garuda-limousine-tunggangan-prabowo). Isi mobilnya tidak menggambarkan tokoh nyata.
- **Motor di tol** (`kota/tilang.js`): [ancaman sanksi](https://oto.detik.com/motor/d-4197712/ini-ancaman-sanksi-pemotor-yang-masuk-tol) (PP 44/2009 pasal 38, UU 22/2009 pasal 287) dan [penindakan Polda Metro](https://news.republika.co.id/berita/r8bipe382/polda-metro-sanksi-tilang-21-pengendara-supermoto-terobos-tol).
- **Reklame** (`kota/reklame.js`, `scripts/reklame-titik.py`): titik dan ukuran dari pengumuman Pemprov DKI [2025](https://www.jakarta.go.id/uploads/pages/downloads/page_file-pengumuman-pemilihan-mitra-sewa-titik-reklame-tahun-2025-20251206201001.pdf) dan [2026](https://www.jakarta.go.id/uploads/pages/downloads/page_file-pengumuman-pemilihan-mitra-sewa-titik-reklame-tahun-2026-20260605100412.pdf), serta katalog publik [epb.co.id](https://www.epb.co.id/), [firstboard.com](https://firstboard.com/), dan [ivi.co.id](https://www.ivi.co.id/); layar raksasanya dari [Kontan](https://industri.kontan.co.id/news/prisma-advertising-luncurkan-brin-grande-led-videotron-raksasa-8k-di-jantung-jakarta), [Liputan6](https://www.liputan6.com/tekno/read/4133528/layaknya-time-square-new-york-jakarta-kini-dihiasi-billboard-digital-raksasa), dan [FOOH](https://www.fooh.com/screens/gi-kempinski-mall-3d-billboard). Gambar iklannya buatan sendiri, mereknya karangan.
- **Kamera tilang ETLE** (`kota/etle.js`): titik dari [Antara](https://www.antaranews.com/berita/4803597/catat-ini-daftar-lokasi-penempatan-kamera-etle-di-jakarta), [GridOto](https://otomotifnet.gridoto.com/read/233563458/coba-celingukan-letak-cctv-e-tilang-kawasan-jakarta-tersebar-di-sini?page=all), [Daihatsu](https://daihatsu.co.id/en/tips-and-event/tips-sahabat/detail-content/cek-lokasi-kamera-etle-di-jakarta-ada-109-lho/), dan [RRI](https://rri.co.id/nasional/2484711/operasi-patuh-2026-ini-daftar-titik-etle-hingga-jenis-pelanggaran-yang-ditilang); kilatnya dari [GridOto](https://www.gridoto.com/amp/read/224307054/baru-tahu-ini-sebab-flash-kamera-etle-berkedip-lebih-dari-sekali-saat-memotret-satu-kendaraan).
- **JPO, halte, dan stasiun yang tersambung** (`kota/jpo.js`, `kota/integrasi.js`, `kota/halte.js`, `kota/stasiun.js`): Google Street View (dilihat di peramban), [ArchDaily](https://www.archdaily.com/988214/cakra-selaras-wahana-station-studio-lawang) untuk CSW, [detikcom](https://news.detik.com/berita/d-6929385/resmikan-jembatan-multiguna-dukuh-atas-menhub-puji-heru-budi) untuk jembatan Dukuh Atas, [JawaPos](https://www.jawapos.com/jabodetabek/011745164/halte-transjakarta-hi-kini-terintegrasi-stasiun-mrt), [Katadata](https://katadata.co.id/berita/industri/6a85998eaed6b/stasiun-mrt-bundaran-hi-diperluas-terhubung-ke-plaza-indonesia-hingga-pullman), dan [Bisnis](https://ekonomi.bisnis.com/read/20260219/98/1953891/mrt-perluas-jalur-bawah-tanah-terintegrasi-dengan-grand-hyatt-dan-plaza-indonesia) untuk Bundaran HI, [CNN Indonesia](https://www.cnnindonesia.com/nasional/20260804131002-20-1388430/2-jpo-rasuna-said-berdekatan-tapi-tak-terhubung-ini-kata-pemprov-dki/amp), Wikipedia ([halte](https://en.wikipedia.org/wiki/Setiabudi_(Transjakarta)), [stasiun](https://en.wikipedia.org/wiki/Setiabudi_LRT_station)), dan [detikFinance](https://finance.detik.com/foto-bisnis/d-6636532/halte-transjakarta-terintegrasi-lrt-mulai-uji-coba) untuk Rasuna Said.
- **Fasilitas umum dan halaman gedung** (`scripts/blender-umum.py`, `scripts/halaman.py`): letak dan denah dari OpenStreetMap; rupa rumah sakit, kampus, dan mal besar mengikuti foto gedungnya di internet, yang kecil mengikuti ciri jenisnya. Model buatan sendiri.
- **Alamat dan nama tempat tambahan** (`assets/city/alamat.json.gz`, `scripts/overture-alamat.mjs`): data tempat [Overture Maps Foundation](https://overturemaps.org), rilis 2026-12-16.0, berlisensi [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/). Data dari Meta, Microsoft, AllThePlaces (CC0 1.0), Uberall, PinMeTo, dan DAC; baris Foursquare tidak dipakai. Digabung ke alamat © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- **Reklame, baliho, dan videotron** (`kota/reklame.js`, `assets/city/reklame.json`): koordinat, ukuran, dan bentuknya dari pengumuman titik reklame Pemprov DKI Jakarta (2025, 2026) dan katalog publik epb.co.id, firstboard.com, dan ivi.co.id; hanya faktanya yang dipakai. Merek dan nomor telepon di gambarnya rekaan, fotonya dari game ini sendiri (`scripts/reklame-tex.py`).
- **Ciri jalan dan tanaman tepi jalan** (`kota/ciri.js`): Google Street View di 3.102 dari 3.121 jalan bernama, minimal satu titik per jalan, dilihat di peramban tanpa disimpan; 19 sisanya tidak punya Street View.
- **Asap ban, jejak uap, dan warna langit** (`kota/debu.js`, `inti/fx.js`, `inti/warna.js`): reel [DhXUFgOOPyW](https://www.instagram.com/reel/DhXUFgOOPyW/) dan [DhZDkxzRTNp](https://www.instagram.com/reel/DhZDkxzRTNp/), hanya dilihat.
- **Ambulans dan polisi**: smartcity.jakarta.go.id, Suara.com, Antara, iNews, detikOto. **Kabel listrik atas kereta**: foto.espos.id, naratimes.com, etechno.id, kaorinusantara.or.id. **JPO dan halte**: Kompas.com, detikcom, viva.co.id, gotravelly.com. **Kantor malam, stiker kaca, dan aspal**: iStock, Shutterstock, phuinfra.com. **Cahaya sore dan aula Stasiun Kota**: Adobe Stock, detikcom. **Pohon jalan**: Antara, Liputan6, KASKUS, IDN Times.

### Teknik gambar (ditulis sendiri dari rumus dan penjelasan terbuka, tanpa menyalin kode Unity HDRP)

- Cahaya pantul dan bayangan sudut (`inti/cahaya.js`): [Screen Space Indirect Lighting with Visibility Bitmask](https://arxiv.org/abs/2301.11376).
- Awan 3D (`inti/awan.js`): [Nubis, Guerrilla Games](https://advances.realtimerendering.com/s2017/Nubis%20-%20Authoring%20Realtime%20Volumetric%20Cloudscapes%20with%20the%20Decima%20Engine%20-%20Final%20.pdf) dan [arXiv 1609.05344](https://arxiv.org/pdf/1609.05344).
- Kabut di sekitar lampu: [Sun dkk. 2005](https://cave.cs.columbia.edu/old/publications/pdfs/Sun_TOG05.pdf). Permukaan basah (`inti/permukaan.js`): [Sébastien Lagarde](https://seblagarde.wordpress.com/2013/04/14/water-drop-3b-physically-based-wet-surfaces/).
- Silau lensa: [John Chapman](https://john-chapman.github.io/2017/11/05/pseudo-lens-flare.html). Proyeksi Panini: [arXiv 1704.07528](https://arxiv.org/pdf/1704.07528). Depth of field: [GPU Gems 3 bab 28](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-28-practical-post-process-depth-field). TAA: [Marco Salvi, GDC 2016](https://developer.download.nvidia.com/gameworks/events/GDC2016/msalvi_temporal_supersampling.pdf).

### Orang dan pohon

- Pejalan kaki, polisi, pengemudi, dan penumpang: badan, pakaian, dan kulit dari [MakeHuman](https://github.com/makehumancommunity/makehuman) (aset CC0).
- Pohon jalan dan pohon lebar: Jacaranda Tree dan Tree Small 02 dari [Poly Haven](https://polyhaven.com/) (CC0), diubah menjadi kartu daun (`scripts/blender-pohon.py`). Palem, pisang, perdu, dan bugenvil dibuat sendiri (`scripts/blender-palem.py`, `scripts/blender-tanaman.py`); perdu dan bugenvil memakai kartu daun Tree Small 02.

### Tinggi gedung

Sebagian tinggi gedung yang tidak ada di OSM ditaksir dari [Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/) oleh Google, lisensi CC BY 4.0 (`scripts/city-heights.mjs`).

### Merek

Pertamina, Gojek, Grab, Maxim, Transjakarta, Blue Bird, Hyundai, BYD, Wuling, Jaecoo, Toyota, Pindad, BMW, Indomaret, Alfamart, nama perusahaan di puncak gedung, dan nama toko, mal, serta gedung lain adalah merek milik pemiliknya masing-masing. Dipakai hanya untuk menggambarkan suasana Jakarta, dengan tulisan yang disederhanakan; tidak ada hubungan atau dukungan resmi. Harga BBM di papan SPBU hanya contoh.

### Suara kota (`assets/sfx/kota/`)

Rekaman dari [Internet Archive](https://archive.org), dipotong dan disambung menjadi putaran (`scripts/suara-kota.py`, `scripts/suara-kereta.py`):

- Mesin, gas, dan rem kendaraan (`mesin*`, `gas*`, `brong*`, `remBus`), roda di sambungan rel (`jes`), suara ban (`ban`), strobo pengawal (`strobo`), derap kuda (`kuda`), dan riuh orang (`ramai`, disusun dari `orang`): dibuat sendiri oleh `scripts/suara-mesin.py`, bukan rekaman
- Domain publik (Radio Aporee): jalan [aporee_19198_22287](https://archive.org/details/aporee_19198_22287), burung [aporee_23183_26945](https://archive.org/details/aporee_23183_26945), lonceng perlintasan [aporee_18716_21725](https://archive.org/details/aporee_18716_21725) (rekaman Taiwan), dan MRT [aporee_22895_26590](https://archive.org/details/aporee_22895_26590) oleh Wu Tsan-Cheng; air [aporee_66136_76457](https://archive.org/details/aporee_66136_76457) oleh Martin Lauer; kereta lewat [aporee_53823_61529](https://archive.org/details/aporee_53823_61529) oleh Alex K
- CC0: SSE Library [Vehicles](https://archive.org/details/SSE_Library_VEHICLES), [Crowds](https://archive.org/details/SSE_Library_CROWDS), [Fire](https://archive.org/details/SSE_Library_FIRE), [Water](https://archive.org/details/SSE_Library_WATER), [Trains](https://archive.org/details/SSE_Library_TRAINS); Red Library [Motorcycles](https://archive.org/details/Red_Library_Motorcycles) dan [Aircraft](https://archive.org/details/Red_Library_Aircraft_Misc)

Lonceng stasiun, nada pintu, sirene, klakson kereta, dan dengung motor kereta disintesis sendiri.

**Suara orang dan pengumuman stasiun** (`orang`, `darurat`, `umumkan`, `polisi`) **dibuat oleh komputer** dengan [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (lisensi OpenRAIL-M), bukan rekaman orang, KAI Commuter, MRT Jakarta, atau LRT Jabodebek. Kalimatnya ditulis sendiri (`scripts/suara-indonesia.py`).

### Alat

[Blender](https://www.blender.org/), [Material Maker](https://github.com/RodZill4/material-maker) (MIT), dan [meshoptimizer](https://github.com/zeux/meshoptimizer) (MIT, penyederhanaan LOD). Cara kerja di Blender mengikuti [arjun988/blender-skills](https://github.com/arjun988/blender-skills) dan [el4cteo/blender-skills](https://github.com/el4cteo/blender-skills).

### LOD fasad gedung

Penyaringan kotak analitik atas jejak piksel untuk jendela, pita lantai, spandrel, dan pilaster di `kota/city.js` (`bldBoxPulse`, `bldMacroBands`, dan rumus fasad di pecahan shader dinding) diadaptasi dari **JakSim** (alexandephilia, MIT, Copyright (c) 2026 0xNihilist): `src/world/buildings/building-albedo.js` dan `building-mat.js`. Pemberitahuan lisensi MIT tetap berlaku untuk bagian itu. Rumus fasad lama buatan sendiri sudah dihapus dan digantikan.

### Data peta tambahan (Overpass)

Petak utara dan Senayan diunduh dari **OpenStreetMap** lewat Overpass API publik (`overpass-api.de`), lisensi [ODbL](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors. Diubah ke format game oleh `scripts/extend-city.mjs` dan digabung ke `assets/city/city.json.gz`. Data itu diambil langsung dari OSM, bukan dari JakSim.

### Guntur skill Thor

`thunder-peal.mp3` (peals of thunder, Universfield), `thunder-big.mp3` (thunder for anime, LordSonny), `thunder-clap.mp3` (thunder clap, u_q2hb2391vb): diberikan pemilik game. Nama berkasnya berpola unduhan Pixabay, tetapi halaman sumber dan lisensinya belum dipastikan; periksa sebelum dibagikan.

### Suara palu Thor dan lagu All Father

`mjolnir.mp3` dan `mjolnir-hum.flac` (dibuat dari ekor rekaman yang sama): "Thor's Hammer sound FX (Mjolnir)", unduhan YouTube dari pemilik game; pembuat dan lisensinya belum dipastikan, periksa sebelum dibagikan.

`allfather-theme.mp3`: "Immigrant Song" oleh Led Zeppelin (Jimmy Page & Robert Plant), album *Led Zeppelin III* (1970). Hak cipta milik pemegang haknya (Atlantic Records / Warner). Tidak disertakan di repo (lihat `.gitignore`), hanya untuk dimainkan di komputer pemilik game.

`allfather-voice.mp3`: seruan "All-fathers, give me strength", potongan adegan film Marvel. Hak cipta © Marvel Studios / Disney. Tidak disertakan di repo (lihat `.gitignore`).

Suara Naruto: `rasengan.mp3`, `rasenshuriken.mp3`, `rasenshuriken-blast.mp3`, `kagebunshin.mp3`, dan `oodama-voice.mp3` adalah potongan dari efek suara dan adegan anime Naruto Shippuden (unduhan pemilik game); hak cipta pada pemegang haknya masing-masing.
- Wujud Biju Mode Naruto (`assets/biju.glb`): model `chr0121` hasil ekstrak gim Naruto (nama aset dan tekstur `T_Chr0121_*`), diberikan pemilik proyek sebagai DAE/FBX, dikonversi dengan `scripts/storm-glb.py`. Karakter dan modelnya milik Masashi Kishimoto / Bandai Namco: tidak berlisensi bebas.
- Kurama Biju (`assets/kurama-biju.glb`): model `chr2121` dari gim Naruto yang sama, dikonversi dengan `scripts/storm-glb.py`; tidak berlisensi bebas.
- Kurama normal (`assets/kurama.glb`): ["Kurama"](https://sketchfab.com/3d-models/kurama-4740ec530150447382648c06ab3bb4b9) oleh [Witsanu Superball](https://sketchfab.com/witsanusuperball), CC-BY-4.0.
- Suara Rasengan (`assets/sfx/rasengan/`): potongan adegan anime dan gim Naruto yang diunggah pengguna [MyInstants](https://www.myinstants.com/en/search/?name=rasengan), diunduh 21 Desember 2026. Hak cipta pada pemegang haknya (Pierrot / TV Tokyo / Bandai Namco), tidak berlisensi bebas. Berkas asal: `klasik` = rasengansound, `shippuden` = naruto-rasenganshippuden-mp3cut, `shippuden-panjang` = naruto-rasenganshippuden, `teriakan` = naruto-rasengan-voice, `minato` = naruto-minato-o-supremo-rasengan-taikyoku-rasengan, `konohamaru` = rasengan, `konohamaru-2` = rasengan-2, `fuuton-rasenshuriken` = fuuton-rasen-shuriken-naruto, `kyuubi-auman` = kyubbi-roar. Yang dipakai di game: klasik, shippuden-panjang, minato, fuuton-rasenshuriken, kyuubi-auman.
- Suara jurus Naruto lainnya (`assets/sfx/naruto/`), unggahan pengguna [MyInstants](https://www.myinstants.com/en/search/?name=naruto), diunduh 21 Desember 2026; hak cipta pada pemegang haknya, tidak berlisensi bebas: `segel` = ytmp3free_BaQB7oM, `jutsu-aktif` = jutsuactivatesfx, `asap` = shadow-clone-cancelation-sound-effect, `jubah-chakra` = susanoo-sfx, `langkah` = godzilla-foodstep-mp3cut, `mampat` = energy-implosion, `gemuruh` = energy-explosion. `dama-isi`, `dama-sinar`, `dama-bumi` dipotong dari video gim "Super Tailed Beast Rasen-Shuriken Barrage" milik pemilik proyek (detik 10,9–17,9).
- Suara Naruto dan Kurama (`assets/sfx/naruto/`), unggahan pengguna, diunduh 21 Desember 2026 lalu dipotong dan disamakan kerasnya; hak cipta pada pemegang hak anime dan gim Naruto, tidak berlisensi bebas: `kuchiyose` = "Naruto Kuchiyose" ([Zedge](https://www.zedge.net/find/kuchiyose)), `chou-bijuu` = "Rasengan das Bijus" ([Zedge](https://www.zedge.net/find/rasenshuriken)), `kurama-auman` = "Kurama rugido" ([Zedge](https://www.zedge.net/find/kurama)), `bijuudama-teriak` = teriakan "Tailed Beast Bomb" dari [video ini](https://www.youtube.com/watch?v=ioCsijlkSRo), audionya diunduh pemilik proyek, dipotong detik 6,0-7,5.
- Tambahan suara Naruto (`assets/sfx/naruto/`), dipotong dan dikeraskan; hak cipta pada pemegang hak anime dan gim Naruto: `rasen-tarengan` = naruto-vs-kyuubi-mp3cut ([MyInstants](https://www.myinstants.com/en/instant/rasen-chou-tarengan/)), `bijuudama-tembak` dan `bijuudama-ledak` = sisa klip "Bijuu dama" (Voicy, sama dengan `bijuudama-teriak`), `bijuu-rasenshuriken` = bagian akhir `chou-bijuu`, `fuuton-teriak` = `rasengan/fuuton-rasenshuriken` yang dikeraskan, `biju-terbakar`, `biju-menyala`, `biju-jubah` = video gim milik pemilik proyek, detik 0-5,4; `kyuubi-panjang` dan `kyuubi-pendek` = dua auman dalam `rasengan/kyuubi-auman`. Urutan jurus Chou Oodama Rasen Tarengan mengikuti [video ini](https://www.youtube.com/watch?v=kqbNqoyn4c0).
- `assets/sfx/naruto/puff-kurama.mp3`: "Smoke clone naruto" (MyInstants), diberikan pemilik proyek; dipakai saat Kurama muncul dan pulang.
- `assets/sfx/ironman-entrance.m4a`: "Entrance.mp3" (adegan masuk Iron Man 2, musik "Shoot to Thrill" oleh AC/DC), diberikan pemilik proyek; hak cipta pada Marvel Studios dan AC/DC/Sony Music, tidak berlisensi bebas. Dipakai di pembukaan Iron Man. Potongan detik 18,08-26,80 + 31,07-36,18 + 53,54-62,2, disambung di ketukan, supaya pintu, pendorong, dan pendaratannya jatuh di `SHOW` (`tokoh/intro.js`).
- `assets/sfx/ironman-unibeam.m4a` dan `ironman-unibeam-hold.m4a`: detik 43,30-45,95 dari "sound ironman.mp3" yang diberikan pemilik proyek, sama dengan ["Iron Man Repulsor Blasts Supercut"](https://www.youtube.com/watch?v=FINPwdn4gnY) (suara film Iron Man); hak cipta pada Marvel Studios, tidak berlisensi bebas. `scripts/unibeam-sfx.py`.
- `assets/sfx/ironman-repulsor.m4a` dan `ironman-walk.m4a`: potongan "Iron Man Sound Effects - Repulsor Blasts.mp3" dan "walk.mp3" yang diberikan pemilik proyek; sumber dan lisensi aslinya belum dipastikan. Isi petak: tiga tembakan pendek, satu tembakan penuh, dengung bersiap; dua hentakan kaki, dua dengung servo.
- **Isi lahan kosong** (`assets/city/lahan.bin.gz`, `lahan.json.gz`): jenis tanah, lapangan, parkir, makam, dan proyek dari © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), dilengkapi pengamatan citra satelit Google Maps (hanya dilihat, tidak disimpan). Model krane, ekskavator, kontainer, alat bermain, dan makam dibuat sendiri di Blender (`scripts/blender-kota.py`).
