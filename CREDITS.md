# Kredit

Game ini memakai model dan suara dari pihak lain. Semuanya dipakai sesuai lisensinya masing-masing.

## Model 3D

- **URAL-4320 Soviet Army Truck** oleh zhe_kan — [sketchfab.com](https://sketchfab.com/3d-models/ural-4320-soviet-army-truck-e3aadc206ef2413c90f350a3f4e8a5cd) — lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Roda dipisah dan dibuat berputar.
- **Tekstur kota** (`assets/city/tex/`): White Plaster 02, Asphalt 02, Concrete Pavement, Clay Roof Tiles 02 dari [Poly Haven](https://polyhaven.com/), lisensi CC0; dikompres ke WebP (`scripts/city-tex.py`).
- **Fasad, daun, kulit kayu** (`assets/city/tex/facade*.webp`, `tree.webp`): Facade001, 005, 006, 018A, LeafSet010, Bark012 dari [ambientCG](https://ambientcg.com/), CC0.
- **Langit** (`assets/city/tex/sky.hdr`): Kloofendal 48d Partly Cloudy (Pure Sky) dari [Poly Haven](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), CC0.
- **Antonov An-26 - full interior** oleh 42manako — [sketchfab.com](https://sketchfab.com/3d-models/antonov-an-26-full-interior-df3d6b1359144a459d170abef262211d) — lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Dipakai di pembukaan Iron Man (`intro.js`). Pintu belakang dipisah supaya bisa dibuka; roda, tong, dan garis tepi dibuang; tekstur jadi WebP (`scripts/plane-glb.py`).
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

- **Geometri Jakarta Pusat** (denah dan tinggi gedung, jalan, sungai, taman, pohon): data **OpenStreetMap contributors**, lisensi [ODbL](https://www.openstreetmap.org/copyright). Ekstrak peta dan elevasi (Copernicus DEM GLO-90 lewat Open-Meteo) diambil dari proyek **JakSim** oleh alexandephilia ([github.com/alexandephilia/JakSim](https://github.com/alexandephilia/JakSim), lisensi MIT). Seluruh irisan data dipakai (kira-kira 2,8 x 4,5 km nyata; satuan data peta 2x meter nyata: gedung, jalan, sungai, rel, taman, tata guna lahan, zebra cross, halte, air mancur, pagar/tembok, lampu lalu lintas, pohon), dipadatkan oleh `scripts/build-city.mjs` menjadi `assets/city/city.json.gz`. Kode penyajian kota (`city.js`), tekstur prosedural, bentuk gedung, jalan, dan efek runtuh dibuat sendiri; logo dan kode JakSim tidak disalin.


### Tekstur tanah kota

`assets/city/ground_albedo.webp` dan `assets/city/ground_data.webp` diambil dari **JakSim** (alexandephilia, [github.com/alexandephilia/JakSim](https://github.com/alexandephilia/JakSim), lisensi MIT, Copyright (c) 2026 0xNihilist). Dipakai untuk rumput dan tanah di peta kota (`city.js`): `ground_albedo` untuk warna, `ground_data` (tinggi, kekasaran, AO) untuk bayangan dan kilau permukaan. Pemberitahuan lisensi MIT tetap berlaku untuk berkas-berkas itu. Logo merek dan model landmark JakSim tidak disertakan.

### Kehidupan kota, landmark, dan cuaca

Daftar fitur ini mengikuti yang ada di **JakSim** (alexandephilia, MIT): kendaraan di jalan, pejalan kaki, kereta, helikopter, landmark Jakarta Pusat, dan sel hujan lokal (juga Istiqlal dan Katedral). Kodenya **ditulis sendiri** di game ini (`life.js`, `landmarks.js`, `weather.js`), dengan bentuk dari kotak dan silinder sederhana. Kode dan model JakSim tidak disalin; lokasi tugu diambil dari data OSM yang sama.

### LOD fasad gedung

Penyaringan kotak analitik atas jejak piksel untuk jendela, pita lantai, spandrel, dan pilaster di `city.js` (`bldBoxPulse`, `bldMacroBands`, dan rumus fasad di pecahan shader dinding) diadaptasi dari **JakSim** (alexandephilia, MIT, Copyright (c) 2026 0xNihilist): `src/world/buildings/building-albedo.js` dan `building-mat.js`. Pemberitahuan lisensi MIT tetap berlaku untuk bagian itu. Rumus fasad lama buatan sendiri sudah dihapus dan digantikan.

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
- `assets/sfx/ironman-entrance.m4a`: "Entrance.mp3" (adegan masuk Iron Man 2, musik "Shoot to Thrill" oleh AC/DC), diberikan pemilik proyek; hak cipta pada Marvel Studios dan AC/DC/Sony Music, tidak berlisensi bebas. Dipakai di pembukaan Iron Man. Potongan detik 18,08-26,80 + 31,07-36,18 + 53,54-62,2, disambung di ketukan, supaya pintu, pendorong, dan pendaratannya jatuh di `SHOW` (`intro.js`).
- `assets/sfx/ironman-unibeam.m4a` dan `ironman-unibeam-hold.m4a`: detik 43,30-45,95 dari "sound ironman.mp3" yang diberikan pemilik proyek, sama dengan ["Iron Man Repulsor Blasts Supercut"](https://www.youtube.com/watch?v=FINPwdn4gnY) (suara film Iron Man); hak cipta pada Marvel Studios, tidak berlisensi bebas. `scripts/unibeam-sfx.py`.
- `assets/sfx/ironman-repulsor.m4a` dan `ironman-walk.m4a`: potongan "Iron Man Sound Effects - Repulsor Blasts.mp3" dan "walk.mp3" yang diberikan pemilik proyek; sumber dan lisensi aslinya belum dipastikan. Isi petak: tiga tembakan pendek, satu tembakan penuh, dengung bersiap; dua hentakan kaki, dua dengung servo.
