import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { terbangKe } from './inti/otomatis.js';
import { step, fly, nextRatio, stepDrone, makeDroneState, DRONE, aimPoint, SUN_REBUILD, LIMIT, DESERT_LIMIT, setLimit, FX, SHOCK_SPEED, doomLevel, ruinLevel, PLANET, QUAKE_TIME, ZEUS } from './inti/drive.js';
import { makeNuke } from './bencana/nuke.js';
import { NukePass } from './bencana/nukepass.js';
import { makeWeapons } from './inti/weapons.js';
import { loadDrone } from './tokoh/drone.js';
import { loadJaeger } from './tokoh/jaeger.js';
import { makeTumbler } from './tokoh/tumble.js';
import { makeAudio } from './inti/audio.js';
import { makeCitySound } from './kota/suara.js';
import { KOTA, SUN_DIR, SKY, BLAST, skyArc, jamLangit, lajuLangit, SKY_START, setSkyPath, cityLight, packFog } from './inti/atmosphere.js';
import { makeTornado } from './bencana/tornado.js';
import { makeQuake } from './bencana/quake.js';
import { makePlanet } from './bencana/planet.js';
import { makeStorm } from './bencana/storm.js';
import { makeZeus } from './bencana/zeus.js';
import { makeAbhaya } from './bencana/abhaya.js';
import { makeKamehameha } from './jurus/kamehameha.js';
import { bindSkills, skillSet, price, formOf, FULL } from './jurus/skill.js';
import { makeSuperSaiyanBlue } from './jurus/ssb.js';
import { makeHammerThrow, makeThunder } from './jurus/thor.js';
import { makeAllFather } from './jurus/allfather.js';
import { makeMjolnir } from './jurus/mjolnir.js';
import { makeStormcall } from './jurus/stormcall.js';
import { makeNarutoSkills } from './jurus/rasengan.js';
import { makeGenkidama } from './jurus/genkidama.js';
import { makeUltraInstinct } from './jurus/ultra.js';
import { makeMien } from './tokoh/wajah.js';
import { paintHair } from './jurus/goku.js';
import { makeIronMan } from './jurus/ironman.js';
import { loadNano } from './jurus/nano.js';
import { makeCharge } from './jurus/charge.js';
import { loadIntro } from './tokoh/intro.js';
import { joinRoom, openLobby } from './daring/net.js';
import { packKeys } from './daring/netstate.js';
import { makeVersus } from './daring/versus.js';
import { ballGap, cast, deal, fall, lineGap, LIGHT, makeVital, CLASHES, makeClash, flip, edge, damageOf, POINTS, starsOf, totalOf, makeStart, edgeArrow } from './daring/pvp.js';
import { makeSuperDash } from './jurus/superdash.js';
import { makeClashPose, makeClashScene } from './daring/clash.js';
import { loadBiju } from './jurus/biju.js';
import { loadKurama } from './jurus/kurama.js';
import { makeApocalypse } from './bencana/apocalypse.js';
import { makeSun, makeMoon, MOON_DIR } from './bencana/sun.js';
import { geser, sisaLaju, makeTersangkut } from './inti/dorong.js';
import { loadTruck, WHEEL_R, AXLES, TRACK } from './tokoh/truck.js';
import { makeCebur } from './inti/cebur.js';
import { makeParticles, SunPass, makeFlame, ScreenPass } from './inti/fx.js';
import { rusak } from './kota/rusak.js';
import { heightAt, WATER_Y, OASIS, makeSky, makeGround, makeOasis, makeRocks, makeTracks, SCARS, syncScars, MAP } from './inti/world.js';
import { loadCity } from './kota/city.js';
import { makeToko, warnaToko } from './kota/toko.js';
import { TAB, muatAlamat, susunTitik, susunAlamat, cariTempat, jenisTempat, tulisDaftar } from './kota/alamat.js';
import { makePintu } from './kota/pintu.js';
import { makeHias } from './kota/hias.js';
import { makePagar, MODEL_PAGAR } from './kota/pagar.js';
import { daftarUmum, makePapanNegara } from './kota/negara.js';
import { muatRakit } from './kota/stasiun.js';
import { padat } from './kota/bahan.js';
import { urutPadat, hematSeragam, segarkanSeragam, pisahBentuk, diamkan } from './inti/hemat.js';
import { panaskanDunia, panaskanBenda } from './inti/panas.js';
import { makeRumput } from './kota/rumput.js';
import { makePeta } from './kota/peta.js';
import { WaterPass } from './kota/water.js';
import { loadTrains, PINTU } from './kota/kereta.js';
import { loadPeople } from './kota/life.js';
import { makeLife } from './kota/life.js';
import { loadVehicles, LAMPU_DEPAN } from './kota/traffic.js';
import { loadPlaces, loadMonumen, PLACES } from './kota/tempat.js';
import { muatStasiunLuar } from './kota/stasiun.js';
import { makeLandmarks } from './kota/landmarks.js';
import { makeRuang } from './kota/ruang.js';
import { SOROT, SARING } from './kota/trees.js';
import { makeWeather } from './kota/weather.js';
import { makeBawah, ruangGerbong } from './kota/bawah.js';
import { makeGerbang } from './kota/gerbang.js';
import { makeSpbu } from './kota/spbu.js';
import { makeWarga } from './kota/warga.js';
import { makePangkalan } from './kota/pangkalan.js';
import { makeTanda } from './kota/tanda.js';
import { makeNaik, siapkanKepala } from './kota/naik.js';
import { makeDebu } from './kota/debu.js';
import { Q, TINGKAT, RESOLUSI, KEPADATAN, MATI, EFEK, BAGIAN, TEKSTUR, CUACA, WAKTU, GESERAN, SETEL, aturSetel, pasangKualitas, saat, jagaTekstur } from './inti/kualitas.js';
import { Lensa } from './inti/lensa.js';
import { LayarHdr, bisaHdr } from './inti/hdr.js';
import { CahayaPass, petaKabut } from './inti/cahaya.js';
import { ALAM, GARIS, PROBE, RELIEF, RUANG, aturLampu, hangus, dinginkan, hapusDekal } from './inti/permukaan.js';
import { Awan } from './inti/awan.js';
import { Probe, Cermin, NGACA, ngaca } from './inti/probe.js';
import { makePengukur } from './inti/pengukur.js';
import { WARNA, WARNA_GLSL, Silau, suhu, aturPanini, aturNada } from './inti/warna.js';
import { makeTabrak } from './kota/tabrak.js';

// HP: tab dimatikan browser ("Aw, Snap!") bila memorinya habis, jadi model bertekstur besar diganti versi ringannya (scripts/mobile-glb.py)
const coarse = matchMedia('(pointer: coarse)').matches;
if (coarse) THREE.DefaultLoadingManager.setURLModifier(url => url.replace(/assets\/(ural|drone|zeus|gipsy|goku|thor|ironman|buddha|biju|kurama-biju|an26)\.glb$/, 'assets/mobile/$1.glb'));
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); // adegan digambar ke composer yang punya MSAA sendiri
let maxRatio = Math.min(devicePixelRatio, Q.ratio), ratio = Math.min(maxRatio, 1.25), frames = 0, since = performance.now(), lowered = -1, puncakRatio = 9, laggy = 0, lastFrame = 0, shadeTurn = false, settle = 0; // settle: sebelum waktu ini laju frame tidak dinilai (sendatan saat memuat peta bukan ukuran)
renderer.setPixelRatio(Math.max(maxRatio, Math.min(devicePixelRatio, 1))); // kanvas selalu penuh; yang naik turun hanya resolusi adegan (composer)
renderer.shadowMap.enabled = true; jagaTekstur(renderer);
// kota memakai beberapa GB memori GPU: dilepas saat halaman ditutup, karena muat ulang memesan memori baru sebelum yang lama bebas dan konteks WebGL-nya bisa mati
addEventListener('pagehide', () => renderer.forceContextLoss()); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
// gambar yang sama cukup sekali di GPU: tekstur dari alamat yang sama berbagi Source
{ const muat = THREE.TextureLoader.prototype.load, sumber = new Map(); THREE.TextureLoader.prototype.load = function (url, ok, ...lain) { return muat.call(this, url, t => { const s = sumber.get(url); if (s) t.source = s; else sumber.set(url, t.source); ok?.(t); }, ...lain); }; }
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
let city = null, life = null, naik = null, debuJalan = null, ruang = null, landmarks = null, weather = null, citySound = null, soundDir = new THREE.Vector3(), mapId = 'desert', cityTick = 0, citySplit = false; // peta aktif: gurun (bawaan) atau kota Jakarta (city.js, dimuat saat dipilih pertama kali)
scene.fog = new THREE.FogExp2(0xffffff, 0.0038);
const camera = new THREE.PerspectiveCamera(55, 1, 0.3, 4000);
camera.layers.enable(1);
const sky = makeSky();
sky.renderOrder = 10; // paling akhir di antara benda padat, di bidang terjauh (lihat world.js)
// pantulan lingkungan diambil dari langit yang sama
const envScene = new THREE.Scene();
envScene.add(sky.clone());
const pmrem = new THREE.PMREMGenerator(renderer), duskEnv = pmrem.fromScene(envScene, 0, 0.1, 1000).texture;
scene.environment = duskEnv;
scene.environmentIntensity = 0.9;
// kota: pantulan lingkungan dipotret dari langitnya sendiri, diperbarui tiap matahari bergeser 4 derajat atau langit berubah (kiamat, badai); separuh bawah = tanah
const envGround = new THREE.Mesh(new THREE.CircleGeometry(400, 24).rotateX(-Math.PI / 2).translate(0, -6, 0), new THREE.MeshBasicMaterial({ fog: false, toneMapped: false })), LIT = [];
let cityEnv = null, envAt = [9, 0, 0];
const citySky = () => {
  if (cityEnv && envAt[3] === awan.versi && Math.abs(orbit - envAt[0]) < 0.07 && Math.abs(SKY.doom.value - envAt[1]) < 0.2 && Math.abs(SKY.storm.value - envAt[2]) < 0.2) { scene.environment = cityEnv.texture; return; }
  envAt = [orbit, SKY.doom.value, SKY.storm.value, awan.versi]; envGround.material.color.setRGB(LIT[7], LIT[8], LIT[9]).multiplyScalar((0.05 + 0.32 * Math.max(0, SUN_DIR.y) ** 0.5) * (1 - 0.8 * SKY.storm.value));
  envScene.add(envGround); const old = cityEnv; cityEnv = pmrem.fromScene(envScene, 0, 0.1, 1000); envScene.remove(envGround); scene.environment = cityEnv.texture; old?.dispose();
};

const ambient = new THREE.HemisphereLight(0x9a7be0, 0x8a4326, 0.9);
scene.add(sky, ambient);
const sun = new THREE.DirectionalLight(0xffa45c, 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(Q.bayang, Q.bayang);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, far: 200 });
scene.add(sun, sun.target);
const shadowDir = SUN_DIR.clone().multiplyScalar(80).add(new THREE.Vector3(0, 16, 0)).normalize();
const shadowRight = new THREE.Vector3(0, 1, 0).cross(shadowDir).normalize(), shadowUp = shadowDir.clone().cross(shadowRight).normalize();
let shadowSpan = 35; // setengah lebar daerah berbayang; makhluk raksasa (Kurama) butuh yang lebih lebar

// layar muat lalu menu pilih karakter; selama keduanya terbuka tombol game tidak diteruskan ke permainan
const load = document.getElementById('load'), loadText = load.querySelector('p'), loadBar = load.querySelector('.bar i');
const loading = (text, k) => { loadText.textContent = text; loadBar.style.width = k * 100 + '%'; };
const selectEl = document.getElementById('select'), modeEl = document.getElementById('mode');
let multi = false; // mode yang dipilih di menu awal
for (const type of ['keydown', 'keyup']) addEventListener(type, e => {
  if (!modeEl.hidden) { e.stopImmediatePropagation(); if (type === 'keydown' && e.code === 'Escape') showRooms(false); }
  else if (load.isConnected || !selectEl.hidden) { e.stopImmediatePropagation(); if (type === 'keydown' && !load.isConnected) menuKey(e); }
  else if (peta?.terbuka) { if (type === 'keydown') { e.stopImmediatePropagation(); peta.ketik(e); } } // peta terbuka: semua huruf dan spasi milik kotak carinya, permainan diam (lepasnya tombol tetap diteruskan)
  else if (type === 'keydown' && e.code === 'Escape' && !e.repeat && !document.querySelector('dialog[open]')) { e.preventDefault(); /* tanpa ini Esc yang sama langsung menutupnya lagi */ bukaSetting(); } // kembali ke pilihan karakter: tombol KARAKTER
}, true);
// data awal, berurutan: bar dan tulisan mengikuti byte yang benar-benar sudah diunduh (mb: cadangan bila server tidak menyebut ukuran)
let booted = 0;
const bootData = (name, mb) => {
  const from = booted; booted += mb;
  const show = (loaded, total) => loading(`Memuat data ${name} · ${Math.round(loaded / 1e6)} / ${Math.round(total / 1e6)} MB`, 0.05 + 0.85 * (from + mb * Math.min(1, loaded / total)) / 57); // 57: jumlah ketiga data
  show(0, mb * 1e6);
  return e => show(e.loaded, Math.max(e.total || mb * 1e6, e.loaded));
};
// tiga kali percobaan (jaringan HP sering putus sesaat), baru menyerah dengan tombol "Coba lagi"
const booting = async (what, make) => { for (let n = 1; ; n++) try { return await make(); } catch (e) {
  if (n < 3) { await new Promise(r => setTimeout(r, 1500 * n)); continue; }
  loadText.textContent = `Gagal memuat ${what}: ${e.message}`; document.getElementById('retry').hidden = false; throw e; } };
const truckData = bootData('truk Ural', 27), { truck, body, wheels } = await booting('truk', () => loadTruck('./assets/ural.glb', truckData));
const droneData = bootData('drone', 15), { drone, rotors } = await booting('drone', () => loadDrone('./assets/drone.glb', droneData));
const zeusData = bootData('dewa petir Zeus', 15), zeus = await booting('Zeus', () => makeZeus({ scene, url: './assets/zeus.glb', onProgress: zeusData }));
loading('Menyiapkan dunia: gurun, oasis, cuaca…', 0.92);
scene.add(drone);
const oasis = makeOasis(), tracks = makeTracks();
const dust = makeParticles({ max: 1400, color: 0xa8683a, drag: 1.3, grow: 5, gravity: 0.2, swirl: 0.9 });
const spray = makeParticles({ max: 900, color: 0xb97a48, drag: 0.6, gravity: -9 });
const drift = makeParticles({ max: 240, color: 0xc88656, drag: 0.05, grow: 0.8, swirl: 1.2 });
const motes = makeParticles({ max: 800, color: 0xffd9a0, drag: 0.05, swirl: 0.3 });
const splash = makeParticles({ max: 700, color: 0xbfe0dc, drag: 0.5, grow: 1.5, gravity: -9 });
const cdust = makeParticles({ max: 3600, color: 0xb4aea2, drag: 1.1, grow: 5, gravity: 0.5, swirl: 1.1 }); // debu beton abu-abu: gedung runtuh
const systems = [dust, spray, drift, motes, splash, cdust], cebur = makeCebur({ scene, audio: () => audio, telinga: () => camera.position }), tercebur = cebur.jatuh;
const ground = makeGround(), stones = makeRocks();
scene.add(ground, oasis.group, stones, tracks.mesh, truck, ...systems.map(s => s.mesh));

// knalpot belakang (menyembur ke belakang) dan empat jet di bawah sasis
const flames = [[-0.6, 1, -3.8, -Math.PI / 2], [0.6, 1, -3.8, -Math.PI / 2], [-0.9, 0.8, 1.6, Math.PI], [0.9, 0.8, 1.6, Math.PI], [-0.9, 0.8, -2, Math.PI], [0.9, 0.8, -2, Math.PI]]
  .map(([x, y, z, rx]) => { const m = makeFlame(); m.position.set(x, y, z); m.rotation.x = rx; body.add(m); return m; });

let shock = 0;
const aimRange = () => mapId === 'city' ? 1500 : 2200; // jarak bidik terjauh; jurus besar ikut memakainya, jadi ledakan jatuh tepat di titik yang dibidik
const solidHeight = (x, z) => mapId === 'city' && city ? airDi(x, z)?.y ?? Math.max(heightAt(x, z) + 0.25, city.roofAt(x, z)) : heightAt(x, z);
const weapons = makeWeapons({ scene, heightAt: solidHeight, dust, launchSound: () => audio?.launch(), reach: () => mapId === 'city' ? 1.15 : 1, onExplode: (at, power) => {
  if (airDi(at.x, at.z) && at.y - waterAt(at.x, at.z) < 3) { tercebur(at.x, waterAt(at.x, at.z), at.z, 900 * power, 45); city.damage(at.x, at.z, 20 + 20 * power, 1.8 * power); } // meledak di air: semburan, bukan kawah
  else if (mapId === 'city') { hangus(at.x, at.y, at.z, 2.5 + 3 * power); city.damage(at.x, at.z, 20 + 20 * power, 1.8 * power); if (at.y - heightAt(at.x, at.z) < 5) hempas(at.x, at.z, { r: 1.8 + 2.2 * power, d: .6 + .9 * power, retak: 5 + 6 * power, tumbang: 9 + 8 * power }); } // ledakan merobohkan gedung di sekitarnya
  const distance = camera.position.distanceTo(at);
  audio?.boom(distance);
  shock = Math.min(1.2, shock + power * 14 / (10 + distance));
  if (car && Math.hypot(car.x - at.x, car.z - at.z) < 9) sway.pitchV += 1.5; // bodi terhentak
}, targets: () => foesNow(), onHit: at => harm(cast(LIGHT.rocket), f => ballGap(f, at.x, at.y, at.z), 9, 1, 'special'), onNuke: at => {
  audio?.play('nuclear', { volume: 1.2, wet: 0.3 }); // suara ledakan nuklir ditambah di atas suara yang sudah ada
  detonateNuke(at);
}, onSun: () => skyBody().hit() });
function detonateNuke(at, quiet = false, safe = false) { // quiet: tanpa kilat putih penuh, supaya tepukan tetap kelihatan · safe: gelombangnya tidak melempar karakter (jurus: lukanya dihitung skillWorld.blast)
  // tanpa batas: kalau semua slot terpakai, awan tertua diganti
  const free = nukes.find(n => !n.active) ?? nukes.reduce((a, b) => a.age > b.age ? a : b);
  if (mapId === 'city' && !quiet) hempas(at.x, at.z, { r: 24 * FX.k, d: 5 * FX.k, retak: 260 * FX.k, tumbang: 1900 * FX.k, laju: SHOCK_SPEED * FX.k });
  if (mapId === 'city' && !quiet) city.damage(at.x, at.z, 2000 * FX.k, 3.2, { delay: d => d / (SHOCK_SPEED * FX.k) }); // gedung roboh berurutan mengikuti gelombang kejut
  BLAST.ruinBefore.value = BLAST.ruin.value; // yang sudah roboh tetap roboh
  free.detonate(at.x, at.z); nuke = free;
  // kilat penuh paling cepat tiap 4 detik supaya tidak berkedip-kedip
  free.safe = safe; free.quiet = quiet; // gelombangnya tidak melempar pemain: tepukan Abhaya punya gelombang sendiri
  free.bright = !quiet && time - lastFlash > 4;
  if (free.bright) lastFlash = time;
  BLAST.blastOrigin.value.copy(free.origin);
  apocalypse.ignite(free.origin);
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nukes = [0, 1, 2, 3].map(() => makeNuke({ scene, heightAt })); // 4 awan digambar sekaligus
let lastFlash = -9, stormLeft = 0, stormDue = 0;
const RED = new THREE.Color(0xff3a14);
const STEEL = new THREE.Color(0x7f93b8);
let nuke = nukes[0], nukeRequested = false, wide = 0, nova = 0, vast = 0; // nuke = yang terakhir meledak
addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat && !multi) nukeRequested = true; }); // ditahan = beruntun
// selalu di scene (intensitas 0) supaya shader tidak dikompilasi ulang saat meledak
const apocalypse = makeApocalypse({ scene, heightAt, weapons });
const blast = new THREE.PointLight(0xff8a40, 0, 1500, 1);
scene.add(blast);
const star = makeSun({ scene,
  onBurst: () => { audio?.play('sunSong', { volume: 2.2 }); audio?.play('nuclear', { volume: 1.2, wet: 0.3 }); audio?.nuke(); shock = calm ? 0.2 : 5; stormLeft = 6; sway.pitchV += 2; },
  onRebuild: () => audio?.rebirth(SUN_REBUILD) });
const moon = makeSun({ scene, dir: MOON_DIR, moon: true, onBurst: () => { audio?.play('nuclear', { volume: 1.2, wet: 0.3 }); audio?.nuke(); shock = calm ? 0.2 : 4; }, onRebuild: () => audio?.rebirth(SUN_REBUILD) }), moonDisc = makeMoon(scene);
// benda langit yang bisa dibidik: matahari di siang hari, bulan di malam hari
const night = () => SKY.day.value < 0.45, skyBody = () => { const b = night() ? { dir: MOON_DIR, body: moon } : { dir: SUN_DIR, body: star }; return { ...b, ready: b.body.age === null && b.dir.y > 0.02, hit: () => { if (b.body.age === null) audio?.play('bassDrop', { volume: 4, wet: 0.25 }); b.body.hit(); } }; };
const flash = document.getElementById('flash'), sunGlint = oasis.water.material.uniforms.sunColor.value.clone();

// ---- bencana: tekan lagi untuk menghentikan; boleh digabung ----
const tornado = makeTornado({ scene, heightAt, dust });
const quake = makeQuake({ scene, heightAt, dust, spray, onCue: cue => {
  if (cue === 'start') { audio?.play('rumble', { volume: 1.6, rate: 0.6, loop: true, length: 24 }); audio?.play('shake', { volume: 0.5, rate: 0.6, loop: true, length: 18 }); }
  else if (cue === 'crack') { audio?.play('crackle', { volume: 6, rate: 0.3, loop: true, length: 9, wet: 0.6 }); audio?.play('blast', { volume: 0.6, rate: 0.3, wet: 1 }); shock = Math.max(shock, 0.6); }
  else if (cue === 'jolt') { audio?.play('blast', { volume: 1.6, rate: 0.4, wet: 0.9 }); audio?.play('shake', { volume: 1.8, rate: 0.7 }); shock = Math.max(shock, calm ? 0.2 : 4); sway.pitchV += 1.5; }
  else if (cue === 'split') { // bumi terbelah habis-habisan
    audio?.play('rumble', { volume: 4.5, rate: 0.9, loop: true, length: 24 }); audio?.play('shake', { volume: 2.2, loop: true, length: 22 });
    audio?.play('blast', { volume: 2, rate: 0.6, wet: 0.8 }); audio?.play('blast', { volume: 1.5, rate: 0.35, delay: 0.25, wet: 1 }); audio?.play('shake', { volume: 2, rate: 0.55 });
    zeusFlash = 0.5; shock = calm ? 0.4 : 10; sway.pitchV += 4;
  } else { audio?.play('blast', { volume: 1.1, rate: 0.3 + Math.random() * 0.35, wet: 0.9 }); audio?.play('shake', { volume: 1.2, rate: 0.7 }); shock = Math.max(shock, calm ? 0.2 : 3.5); }
} });
const planet = makePlanet({ scene, heightAt, weapons, ground, world: [oasis.group, stones, tracks.mesh], onCue: cue => {
  if (cue === 'approach') { audio?.play('rumble', { volume: 1.2, rate: 0.45, loop: true, length: 23 }); audio?.play('shake', { volume: 0.4, rate: 0.4, loop: true, length: 20 }); }
  else if (cue === 'near') { audio?.play('rumble', { volume: 3.5, rate: 0.75, loop: true, length: 7 }); audio?.play('shake', { volume: 1.6, loop: true, length: 7 }); }
  else if (cue === 'impact') { // menghantam: dentuman berlapis
    for (const [rate, delay, volume] of [[0.7, 0, 2.4], [0.42, 0.1, 2.2], [0.28, 0.5, 2], [1, 0.9, 1.2]]) audio?.play('blast', { rate, delay, volume, wet: 1 });
    audio?.nuke(); shock = calm ? 0.4 : 8; planetFlash = 1.3; sway.pitchV += 4;
  } else if (cue === 'wave') { // gelombangnya sampai: tanah di bawah kita pecah
    audio?.play('blast', { volume: 2.5, rate: 0.5, wet: 0.8 }); audio?.play('shake', { volume: 2.2, rate: 0.6 }); audio?.play('rumble', { volume: 3, rate: 1.1, length: 7 }); planetFlash = 0.5;
  } else if (cue === 'silence') { audio?.stopAll(); audio?.play('rumble', { volume: 0.5, rate: 0.25, length: 7, wet: 1 }); }
  else if (cue === 'rewind') { // suara diputar terbalik selama waktu mundur
    audio?.stopAll();
    audio?.play('rumble', { volume: 3, rate: 1.5, reverse: true, length: 11.5 }); audio?.play('blast', { volume: 2, rate: 0.6, reverse: true, delay: 2.5, wet: 0.5 });
    audio?.play('blast', { volume: 2.2, rate: 0.8, reverse: true, delay: 5, wet: 0.5 }); audio?.play('charge', { volume: 1, rate: 1.3, delay: 5 });
  }
} });
// permukaan air di titik (x, z): banjir menutupi seluruh peta, kalau tidak hanya danau oasis (surut saat gempa). -Infinity = tidak ada air
const airDi = (x, z) => mapId === 'city' && city && !bawah?.aktif ? city.airDi(x, z) : null; // kali, waduk, kolam: { y, dasar }
const waterAt = (x, z) => storm.waterY ?? (mapId === 'city' ? airDi(x, z)?.y ?? -Infinity : Math.hypot(x - OASIS.x, z - OASIS.z) < 19 ? WATER_Y - 60 * quake.state.open : -Infinity);
let zeusFlash = 0, slow = 0;
const onCue = (cue, at) => {
  if (cue === 'rise') { // Zeus bangkit: guntur dan gemuruh
    audio?.play('rain', { volume: 0.9 }); audio?.play('rumble', { volume: 2.2, rate: 0.7, length: 6 }); audio?.play('blast', { volume: 1, rate: 0.55, wet: 0.8 });
    zeusFlash = 0.6; shock = Math.max(shock, calm ? 0.1 : 1.6);
  } else if (cue === 'rage') { // suara murka berlapis: raungan berat + tawa rendah, bergema
    audio?.play('roar', { volume: 1.6, rate: 0.62, wet: 1 }); audio?.play('roar', { volume: 0.9, rate: 0.45, delay: 0.12, wet: 1 });
    audio?.play('laugh', { volume: 1.1, rate: 0.5, delay: 1.6, wet: 1 }); audio?.play('crackle', { volume: 4, loop: true, length: 4 });
    shock = Math.max(shock, calm ? 0.1 : 2.2);
  } else if (cue === 'charge') {
    audio?.play('charge', { volume: 0.9, rate: 3.6, wet: 0.5 }); audio?.play('crackle', { volume: 5, rate: 1.4, loop: true, length: 2 });
    audio?.play('roar', { volume: 1, rate: 0.75, delay: 1.5, wet: 0.7 });
  } else if (cue === 'throw') { // peluru petir melesat
    audio?.play('charge', { volume: 1.2, rate: 6, wet: 0.4 }); audio?.play('crackle', { volume: 7, rate: 0.8, loop: true, length: 1.2 }); audio?.play('blast', { volume: 0.7, rate: 1.8, wet: 0.3 });
  } else { // petir Zeus menghantam
    audio?.play('blast', { volume: 1.8, wet: 0.7 }); audio?.play('blast', { volume: 1.2, rate: 0.42, delay: 0.08, wet: 1 }); audio?.thunder(0);
    zeusFlash = 0.3; slow = calm ? 0 : 0.45; shock = calm ? 0.4 : 6; sway.pitchV += 3;
    if (!car.airborne) { car.airborne = true; car.y = truck.position.y; car.vy = 9; }
    const away = Math.hypot(car.x - at.x, car.z - at.z) || 1;
    push.x = (car.x - at.x) / away * 14; push.z = (car.z - at.z) / away * 14;
    for (const b of weapons.barrels) if (!b.dead && !b.fuse && Math.hypot(b.x - at.x, b.z - at.z) < 30) b.fuse = 0.05;
    for (let n = 0; n < 260; n++) {
      const a = Math.random() * 6.28, r = Math.random() * 6;
      P.set(at.x + Math.cos(a) * r, at.y + 0.3, at.z + Math.sin(a) * r);
      (storm.waterY !== null ? splash : spray).emit(P, W.set(Math.cos(a) * rnd(4, 26), rnd(5, 30), Math.sin(a) * rnd(4, 26)), rnd(0.8, 2), rnd(0.2, 0.9), 0.9, at.y - 2);
    }
  }
};
const storm = makeStorm({ scene, heightAt, spray, calm, zeus, onCue, onStrike: (at, distance) => {
  if (mapId === 'city') { city.damage(at.x, at.z, 120 * FX.k * 0.6, 1); hempas(at.x, at.z, { r: 2.6, d: .9, retak: 16, tumbang: 22, gelap: 1 }); }
  audio?.thunder(distance);
  if (distance < 70) shock = Math.max(shock, calm ? 0.1 : 1.2 - distance / 70);
  for (const b of weapons.barrels) if (!b.dead && !b.fuse && Math.hypot(b.x - at.x, b.z - at.z) < 12) b.fuse = 0.05;
} });
let themeBack = 0;
const abhaya = makeAbhaya({ scene, heightAt, weapons, quake, dust, spray, preload: () => audio?.preload('theme'), onCue: (cue, at, k) => {
  if (cue === 'start') { audio?.dim(0.45); setTimeout(() => audio?.dim(1), 80000); theme = audio?.play('theme', { volume: 0.85, length: 80, wet: 0.2, offset: 4 }); audio?.play('rumble', { volume: 1.3, rate: 0.4, loop: true, length: 18 }); }
  else if (cue === 'rise') { audio?.play('massive', { volume: 0.9, rate: 0.35, wet: 1 }); audio?.play('shake', { volume: 0.6, rate: 0.4 }); }
  else if (cue === 'quake') audio?.play('blast', { volume: 1, rate: 0.3, wet: 1 });
  if ((cue === 'burst' || cue === 'slam') && theme) { theme.level(0.25); clearTimeout(themeBack); themeBack = setTimeout(() => theme?.level(0.85), 1400); } // musik merendah sesaat supaya dentuman terdengar dan limiter tidak menekan semuanya
  else if (cue === 'build') { audio?.play('rumble', { volume: 3, rate: 0.7, loop: true, length: 26 }); audio?.play('shake', { volume: 1.2, rate: 0.5, loop: true, length: 24 }); }
  else if (cue === 'burst') { // tangan selesai terbentuk: hantaman raksasa
    for (const [rate, delay, volume] of [[0.6, 0, 2.6], [0.38, 0.1, 2.4], [0.26, 0.4, 2.2], [0.9, 0.7, 1.4]]) audio?.play('blast', { rate, delay, volume, wet: 1 });
    audio?.play('nuclear', { volume: 2.4, wet: 0.4 }); audio?.play('shake', { volume: 2.4, rate: 0.5 });
    detonateNuke(at, true); if (mapId === 'city') city.damage(at.x, at.z, 500 * FX.k, 2.6, { delay: d => d / 420 / FX.k });
    planetFlash = 0.3; shock = calm ? 0.4 : 12; sway.pitchV += 5;
    waves.push({ x: at.x, z: at.z, radius: 0, previous: 0, power: 1 });
    for (const b of weapons.barrels) if (!b.dead && !b.fuse) b.fuse = rnd(0.05, 1.5);
  } else if (cue === 'slam') { // tepukan berikutnya: lebih ringan dari yang pertama, tapi tetap menghantam
    audio?.play('nuclear', { volume: 2.2, rate: 0.85 + Math.random() * 0.3, wet: 0.5 }); audio?.play('blast', { rate: 0.4, volume: 2.6, wet: 1 }); audio?.play('shake', { volume: 1.8, rate: 0.5 });
    planetFlash = Math.max(planetFlash, calm ? 0.1 : 0.12);
    if (mapId === 'city') city.damage(at.x, at.z, 320 * FX.k, 2);
    if (k % 8 === 0) detonateNuke(at, true); // tiap delapan tepukan: awan jamur nuklir sungguhan
    shock = Math.max(shock, calm ? 0.3 : 9); sway.pitchV += 4;
    if (k % 5 === 0) waves.push({ x: at.x, z: at.z, radius: 0, previous: 0, power: 0.75 }); // tiap lima tepukan semuanya terlempar lagi, di antaranya sempat bangkit
    else { jaeger?.jolt(); if (!wreck.active) { if (!car.airborne) { car.airborne = true; car.y = truck.position.y; car.vy = 4; } sway.rollV += rnd(-2, 2); } } // sisanya: tersentak
    for (const b of weapons.barrels) if (!b.dead && !b.fuse && Math.hypot(b.x - at.x, b.z - at.z) < 150) b.fuse = rnd(0.05, 0.8);
  } else if (cue === 'sink') { audio?.play('rumble', { volume: 1.5, rate: 0.5, length: 12, wet: 0.6 }); }
} });
// layanan dunia untuk skill karakter (skill.js): efek layar, guncangan, kilat
const screenState = { chroma: 0, vignette: 0, lines: 0, center: new THREE.Vector2(0.5, 0.5), wave: new THREE.Vector4(0, 0, 0, 0) }; // w = kekuatan; bawaan Vector4 adalah w = 1
// hempasan yang dipanggil tiap frame (tornado, gempa, sinar) dicatat paling sering tiap 0,45 detik per tempat
const hempasan = []; const hempas = (x, z, o) => { if (mapId !== 'city' || bawah?.aktif) return; const R = Math.max(o.tumbang ?? 0, o.retak ?? 0, o.r ?? 0); for (let i = hempasan.length - 1; i >= 0; i--) { const h = hempasan[i]; if (time - h.t > 6 || h.t > time) hempasan.splice(i, 1); else if ((!o.d || time - h.t < .45) && h.R >= R * .8 && Math.hypot(h.x - x, h.z - z) < R * .25) return; } hempasan.push({ x, z, R, t: time }); rusak.tambah(x, z, o); if (o.d > .25) city.debris(x, heightAt(x, z) + .4, z, o.r * .7, Math.min(70, 6 + o.r * 6), .34, 3 + Math.min(9, o.d * 3)); };
const wreckCity = (x, z, r, power) => { if (mapId === 'city') city.damage(x, z, r, power); }, wreckLine = (ax, az, bx, bz, r, power) => { if (mapId === 'city') { city.damageLine(ax, az, bx, bz, r, power); hempas(ax, az, { x2: bx, z2: bz, retak: r * .5, tumbang: r * .7 }); } };
const ledak = (x, z, r, power, y = heightAt(x, z)) => { if (mapId === 'city') hangus(x, y, z, Math.min(16, 1.5 + r * .22)); wreckCity(x, z, r, power); if (y - heightAt(x, z) < 3 + r * .2) hempas(x, z, { r: Math.min(26, .5 + r * .1), d: Math.min(5, .1 + r * .022), retak: Math.min(160, 2 + r * .42), tumbang: r * .75 }); };
// ---- PvP: yang kena dihitung di layar penyerang, di posisi lawan yang ia lihat (aturan di pvp.js) ----
// siapa saja yang menghalangi jalan: karakter pemain, truk pemain, dan lawan (dibaca life.js dan traffic.js)
const actorsNow = () => { const out = [], add = (j, main) => main && naik?.mengemudi ? null : out.push({ x: j.x, y: j.y, z: j.z, r: j.ride ? 9 : .45, main }); if (jaeger?.active) add(jaeger, true); else if (selectEl.hidden && !autoV) out.push({ x: car.x, y: car.y, z: car.z, yaw: car.heading, v: Math.abs(car.speed), h: { W: 3, L: 8, H: 3 }, main: true }); if (multi && net) for (const f of net.targets()) out.push({ x: f.x, y: f.y, z: f.z, r: .45 });
  for (const e of rusak.list) if (e.d > .35 && Math.abs(e.x - camera.position.x) < 200 && Math.abs(e.z - camera.position.z) < 200) out.push({ x: e.x, y: heightAt(e.x, e.z) + e.d, z: e.z, r: Math.min(9, e.r * .85), kawah: true }); return out; };
// ---- peta, tujuan, dan jalan otomatis (T): truk dititipkan ke sistem lalu lintas, karakter berjalan di trotoar mengikuti rute, di udara terbang lurus di atas gedung lalu mendarat (otomatis.js) ----
let toko = null, hias = null, pagar = null, papanNegara = null, rumput = null, peta = null, autoV = null, autoMacet = 0, autoGeser = 0, keJalan = 0; const maju = { d: 0, t: 0 }, serong = { t: 0, sisi: 0, a: 0, ke: 0, lama: 0, bebas: 0 }, autoInput = {}, arahKamera = new THREE.Vector3();
const dimanaPemain = () => { const j = !!jaeger?.active, p = j ? jaeger : piloting ? d : car; camera.getWorldDirection(arahKamera); return { x: p.x, z: p.z, yaw: Math.atan2(arahKamera.x, arahKamera.z), hadap: p.heading, cepat: !j, jalan: j, terbang: diUdara(), dalam: terkurung(), lain: multi && net ? net.targets() : [] }; };
const jurusDash = () => jaeger.skill?.list.find(s => s.key.code === 'Dash');
const diUdara = () => piloting ? !d.landed || peta.auto : !!jaeger?.active && !(jurusDash()?.busy && jurusDash().darat) /* dash menyusuri jalan bukan terbang */ && ['brace', 'launch', 'fly', 'land', 'touch'].includes(jaeger.mode);
// tempat mendarat: titik di peta bila kosong, kalau tidak trotoar di ujung rute (tujuan sering berada di dalam gedung atau di bawah atap stasiun)
let terbangAt = 0, titikMendarat = null, langkahTerbang = null;
const puncakDi = (x, z) => { let h = Math.max(heightAt(x, z), city.roofAt(x, z), waterAt(x, z)); for (const l of landmarks.list) if (!l.dead && Math.hypot(l.x - x, l.z - z) < l.size) h = Math.max(h, l.y + l.H); return h; };
const cariMendarat = (r, t) => { const n = r.P.length, ax = r.P[n - 4], az = r.P[n - 3], bx = r.P[n - 2], bz = r.P[n - 1], l = Math.hypot(bx - ax, bz - az) || 1, o = life.roads[r.b.id].w / 2 + 2.2, kosong = ([x, z]) => puncakDi(x, z) <= heightAt(x, z) + .1 && !city.resolve({ x, z }, 1.2, heightAt(x, z) + 1);
  const L = [[bx + (bz - az) / l * o, bz - (bx - ax) / l * o], [bx - (bz - az) / l * o, bz + (bx - ax) / l * o], [bx, bz]]; if (!t.j) L.unshift([t.x, t.z]); const [x, z] = L.find(kosong) ?? [bx, bz]; return { x, z }; };
// super dash saat mode otomatis: melesat ke titik di jalur (udara: lurus ke tujuan di atas atap; jalan: menyusuri rute); null = belum lapang
let sasaranDash = null, dashTekan = false, dashAt = 0;
const titikDash = () => {
  const p = jaeger, r = peta.rute; if (!r) return null;
  if (diUdara()) { const t = titikMendarat; if (!t) return null; const dx = t.x - p.x, dz = t.z - p.z, D = Math.hypot(dx, dz), d = Math.min(D - 60, 250); if (d < 60) return null;
    let miring = p.y > puncakDi(p.x, p.z) + 60 ? -.12 : 0; for (let s = 10; s <= d; s += 10) for (const o of [-5, 0, 5]) miring = Math.max(miring, (puncakDi(p.x + (dx * s - dz * o) / D, p.z + (dz * s + dx * o) / D) + 14 - p.y) / s); // naik secukupnya supaya lewat di atas atap
    if (miring > 1.4) return { x: p.x, y: p.y + miring * 10, z: p.z, lewat: 0 }; // atap di depan terlalu dekat: melesat ke atas dulu
    return { x: p.x + dx / D * d, y: p.y + miring * d, z: p.z + dz / D * d, lewat: .2 }; }
  /* selama Shift ditahan titiknya terus digeser ke depan (foe), jadi dash tidak putus lalu mengulang */
  // di jalan: titik rute terjauh (sampai 90 m) yang garis lurusnya tidak menembus gedung
  const P = r.P, uji = { x: 0, z: 0 }, lapang = (x, z) => { const D = Math.hypot(x - p.x, z - p.z); for (let s = 3; s < D; s += 3) { uji.x = p.x + (x - p.x) * s / D; uji.z = p.z + (z - p.z) * s / D; if (city.resolve(uji, .8, p.y + 1)) return false; } return true; };
  let k = 0; for (let c = r.i + 1; c < r.C.length && r.C[c] - r.C[r.i] < 90; c++) { if (lapang(P[c * 2], P[c * 2 + 1])) k = c; else if (k) break; }
  k ||= Math.min(r.i + 1, r.C.length - 1); const x = P[k * 2], z = P[k * 2 + 1]; return r.sisa < 14 ? null : { x, y: heightAt(x, z), z, lewat: 0 }; };
const titikMaju = () => { if (!sasaranDash || (input.boost && Math.abs(time - dashAt) > .1)) { dashAt = time; sasaranDash = titikDash(); } return sasaranDash; };
const dashOtomatis = () => { // dipanggil sesudah autoInput terisi
  const s = jurusDash(), mau = !!(input.boost && input.brake); if (!s?.busy) sasaranDash = null; if (!mau) dashTekan = false;
  if (mau && !dashTekan && !s?.busy) { dashTekan = true; if (sasaranDash = titikDash()) autoInput.super = true; else peta.kabar('Belum bisa dash', diUdara() ? 'Tunggu sampai terbang di atas atap' : 'Tunggu sampai jalan di depan lurus'); } };
const kemudiTerbang = dt => {
  const j = !piloting, p = j ? jaeger : d; if (langkahTerbang?.sampai && (j ? jaeger.mode !== 'fly' : d.landed)) { langkahTerbang = null; peta.tiba(); return autoInput; }
  const t = titikMendarat ??= cariMendarat(peta.rute, peta.tujuan); if ((terbangAt -= dt) <= 0) { terbangAt = .1; langkahTerbang = terbangKe(p, t, puncakDi, j ? { naik: jaeger.boost > .5 ? 50 : 26, luncur: .87, ngebut: !!input.boost && jaeger.boost > .5 } : { naik: DRONE.climb * 1.5, luncur: .4 }); }
  const a = langkahTerbang; Object.assign(autoInput, { up: a.maju || (j && a.naik && !!input.boost), brake: a.naik, descend: a.turun, boost: !!input.boost && (a.cepat && a.maju || j && a.naik), gas: a.maju || !j ? a.gas : 0 /* harus naik dulu: dash tegak lurus ke atas */ }); if (a.sampai) return autoInput;
  const face = Math.atan2(t.x - p.x, t.z - p.z), belok = dari => { const e = face - dari; return e - Math.round(e / 6.2832) * 6.2832; };
  if (j) { view.yaw += belok(follow + view.yaw) * Math.min(1, dt * 2.2); autoInput.face = face; dashOtomatis(); } else { const e = belok(d.heading); autoInput.left = e > .06; autoInput.right = e < -.06; autoInput.up &&= Math.abs(e) < .5; }
  return autoInput; };
const titipkan = r => { const [[id, dir], ...sisa] = r.path; autoV = life.traffic.titip({ L: 8.2, W: 2.6, H: 3.2, wb: 4.6, r: .6 }, id, r.a.s, dir, sisa, r.b.s, car.x, car.z, car.heading); };
const mulaiOtomatis = (on, r) => {
  if (autoV) { life.traffic.lepaskan(autoV); autoV = null; } autoMacet = autoGeser = keJalan = serong.sisi = serong.ke = 0; if (!on) return true;
  if (!jaeger?.active && !piloting) { if (wreck.active) return false; if (r.d > 9 || car.airborne) keJalan = 1e-3; else titipkan(r); maju.d = r.d; maju.t = 0; }
  terbangAt = 0; titikMendarat = langkahTerbang = null; if (diUdara()) { peta.kabar('Terbang otomatis', jaeger?.active ? 'Tahan Shift untuk ngebut, Shift + Spasi untuk dash, T untuk berhenti' : 'Tahan Shift untuk ngebut, T untuk berhenti'); return true; }
  peta.kabar('Jalan otomatis', jaeger?.active ? 'Tahan Shift untuk berlari, Shift + Spasi untuk dash, T untuk berhenti' : 'Tekan T atau kendalikan sendiri untuk berhenti'); return true; };
// karakter memutari gedung dan rintangan: sudut terkecil yang lapang, sisi belokan dipertahankan sampai arah lurus terbuka lagi
const putari = (p, face, dt, jr = .4, jauh = [.8, 1.8, 3]) => {
  if ((serong.t -= dt) <= 0) { serong.t = .1; const uji = { x: 0, z: 0 }, lapang = a => jauh.every(l => { uji.x = p.x + Math.sin(a) * l; uji.z = p.z + Math.cos(a) * l; return !city.resolve(uji, jr, p.y); });
    if (lapang(face)) { if ((serong.bebas += .1) > .5) serong.sisi = 0; if (!serong.sisi || serong.bebas > .25) serong.ke = 0; }
    else { serong.bebas = 0; const cari = s => { for (let k = 1; k < 9; k++) if (lapang(face + s * k * .33)) return k * .33; return 9; }; if (!serong.sisi) { serong.sisi = cari(1) <= cari(-1) ? 1 : -1; serong.lama = 0; } let a = cari(serong.sisi); if (a > 8 || (serong.lama += .1) > 25) { serong.sisi *= -1; serong.lama = 0; a = cari(serong.sisi); } serong.ke = a > 8 ? 0 : a * serong.sisi; } }
  return face + (serong.a += (serong.ke - serong.a) * Math.min(1, dt * 7)); };
const kemudiOtomatis = dt => { // mengembalikan masukan pengganti untuk karakter (jalan kaki, terbang) dan drone
  const r = peta.rute; if (!r) return input; for (const k in input) autoInput[k] = false; autoInput.super = false; autoInput.boost = !!input.boost; /* tahan Shift: berlari */ const p = jaeger, t = peta.tujuan, tx = t.px ?? t.x, tz = t.pz ?? t.z; if (diUdara()) return kemudiTerbang(dt);
  let gx = tx, gz = tz; { let k = r.i; while (k < r.C.length - 1 && r.C[k] - r.C[r.i] < (jaeger.ride ? 22 : 7)) k++; const a = Math.max(1, k), dx = r.P[a * 2] - r.P[a * 2 - 2], dz = r.P[a * 2 + 1] - r.P[a * 2 - 1], l = Math.hypot(dx, dz) || 1, q = life.roads[r.J[Math.min(k, r.J.length - 1)][0]], geser = jaeger.ride ? 0 : q.w / 2 + 1.3 - (q.ow || q.dalam ? 0 : q.w * .25) + autoGeser; gx = r.P[k * 2] + dz / l * geser; gz = r.P[k * 2 + 1] - dx / l * geser; if (r.sisa < 14) { gx = tx; gz = tz; } }
  const face = putari(p, Math.atan2(gx - p.x, gz - p.z), dt); let e = face - (follow + view.yaw); e -= Math.round(e / 6.2832) * 6.2832; view.yaw += e * Math.min(1, dt * 2.2); autoInput.face = face; autoInput.up = true; autoMacet = Math.hypot(jaeger.vx, jaeger.vz) < .5 ? autoMacet + dt : 0; if (autoMacet > 1.6) { autoMacet = 0; autoGeser = autoGeser ? 0 : -1.8; }
  dashOtomatis(); return autoInput; };
// truk yang parkir jauh dari jalan (taman, halaman) menyetir sendiri dulu ke jalan terdekat, baru ikut lalu lintas
const kemudiKeJalan = dt => {
  const r = peta.rute; if (!r) { peta.setAuto(false); return {}; } keJalan += dt; if (r.d < maju.d - 3) { maju.d = r.d; maju.t = 0; } else if ((maju.t += dt) > 9) { // terkurung pagar atau tembok: layar gelap sebentar, truk sudah di tepi jalan
    maju.t = -99; tirai.style.opacity = 1; setTimeout(() => { if (peta.auto && keJalan) { car.x = r.P[0]; car.z = r.P[1]; car.speed = 0; first = true; } tirai.style.opacity = 0; }, 350); return {}; } if (r.d < 7 && !car.airborne) { keJalan = 0; peta.hitung(); if (peta.rute) titipkan(peta.rute); return {}; }
  for (const k in input) autoInput[k] = false; const k = Math.min(r.i + 1, r.C.length - 1), face = putari({ x: car.x, z: car.z, y: car.y }, Math.atan2(r.P[k * 2] - car.x, r.P[k * 2 + 1] - car.z), dt, 2, [4, 7.5, 11]); let e = face - car.heading; e -= Math.round(e / 6.2832) * 6.2832;
  autoMacet = Math.abs(car.speed) < .6 ? autoMacet + dt : Math.max(0, autoMacet - dt * .5); if (autoMacet > 1.5) autoMacet = -1.6; const mundur = autoMacet < 0; if (mundur) autoMacet = Math.min(0, autoMacet + dt * 1.5); // mentok: mundur sambil membelok
  autoInput.left = mundur ? e < 0 : e > .05; autoInput.right = mundur ? e > 0 : e < -.05; autoInput.down = mundur; autoInput.up = !mundur && car.speed < (Math.abs(e) > .5 ? 4 : r.d < 25 ? 6 : 11); autoInput.brake = !mundur && car.speed > (Math.abs(e) > .5 ? 5 : r.d < 25 ? 7 : 13); return autoInput; };
// ---- naik kereta dan stasiun bawah tanah (kereta.js, bawah.js) ----
let bawah = null, pindahan = false, petunjuk = '', henti = null; const tirai = document.getElementById('tirai'), ATAS = new THREE.Vector3(.1, 1, .06).normalize();
const terkurung = () => mapId === 'city' && !!jaeger?.active && !!(bawah?.aktif || life?.rail?.naik); // di dalam ruangan: jurus, terbang, dan bencana ditahan
let badan = null; // badan padat jembatan, peron, halte, dan monumen (tabrak.js)
const arahHias = new THREE.Vector3(), injak = []; let gelotak = 0; // tinggi keempat titik roda truk
const tanahDi = (x, z, y) => (mapId === 'city' ? city?.lantaiBawah(x, z, y) : null) ?? heightAt(x, z); // tanah, atau lantai underpass bagi yang sedang di dalamnya
const dasarDi = (x, z, y) => y === undefined || !city?.lantaiBawah || mapId !== 'city' ? airDi(x, z)?.dasar ?? tanahDi(x, z, y) : city.lantaiBawah(x, z, y) ?? airDi(x, z)?.dasar ?? heightAt(x, z); // seperti tanahDi, tetapi di kali: dasarnya
const pijakBenda = (x, z, y, naik) => { const g = dasarDi(x, z, y); return mapId === 'city' && badan ? Math.max(g, badan.lantai(x, z, y, naik)) : g; }; // untuk truk dan drone
const pijak = (x, z, j) => { const g = dasarDi(x, z, j?.y); if (mapId !== 'city' || !life?.rail || !j) return g; if (bawah?.aktif && j === jaeger) return bawah.lantai(x, z, j.y + .3); const tg = bawah?.gerbang?.lantai(x, z, j.y); if (tg != null) return tg; const lf = life.rail.dalamLift(x, z, j.y); if (lf !== null) return lf; return Math.max(g, life.rail.lantai(x, z, j.y, bisaPanjat(j) ? PANJAT : undefined), badan?.lantai(x, z, j.y) ?? -1e9); };
const PANJAT = 1.75, bisaPanjat = j => j.mode === 'stand' && (HUMANOIDS[j.id]?.size ?? 1) < .4; // berjalan ke sisi peron = memanjatnya
const tampilBawah = on => { MAP.bawah = on; MAP.ground = on ? (x, z) => bawah.lantai(x, z, (jaeger?.y ?? bawah.Y) + .3) : city.heightAt; for (const g of [city.group, life.group, landmarks.group, weather.group ?? null]) if (g) g.visible = !on; life.setVisible(!on); weather.setVisible(!on); sky.visible = !on; bawah.group.visible = on; first = true; jaeger.vx = jaeger.vz = 0; follow = jaeger.heading; view.yaw = 0; };
const keluarBawah = () => { if (!bawah?.aktif) return; const o = bawah.keluar(jaeger ?? car); tampilBawah(false); return o; };
// tanda: { n, s, muat } = papan nama dan bilah selama ruangannya dimuat
const pindah = async (f, tanda) => { if (pindahan) return; pindahan = true; peta?.setAuto(false); const bilah = tirai.querySelector('u'), [b, s] = tirai.querySelectorAll('b, small'); tirai.classList.toggle('isi', !!tanda); if (tanda) { b.textContent = tanda.n; s.textContent = tanda.s; bilah.style.width = '8%'; } tirai.style.opacity = 1; const tunggu = t => new Promise(r => setTimeout(r, t)); await tunggu(330);
  try { if (tanda) { bilah.style.width = '55%'; await tanda.muat?.(); bilah.style.width = '85%'; } f(); } catch (e) { console.warn(e); peta?.kabar('Belum bisa dimuat', 'Coba lagi sebentar lagi'); tanda?.gagal?.(); } if (tanda) { await tunggu(350); bilah.style.width = '100%'; await tunggu(260); } else await tunggu(180); tirai.style.opacity = 0; pindahan = false; };
const kePeron = (KR, c, st, j) => { const p = KR.peron.find(p => p.c === c && p.st === st) ?? KR.peron.find(p => p.st === st); if (!p) return false; const q = p.pts[p.pts.length >> 1], o = p.sg * 3.4; KR.lepas(); j.x = q.x - q.dz * o; j.z = q.z + q.dx * o; j.y = q.y + 1.05; first = true; return true; };
const urusKereta = dt => {
  if (mapId !== 'city' || !life?.rail) return; const j = jaeger?.active && !jaeger.ride ? jaeger : null; if (!j) { life.rail.lepas(); if (bawah?.aktif) keluarBawah(); life.rail.lift(dt, null); return; }
  const di = bawah?.aktif, KR = di ? bawah.KR : life.rail, jalan = j.mode === 'stand' || di; if (!di) life.rail.lift(dt, j); if (!jalan) { KR.lepas(); return; }
  const w = KR.bawa(j, dt); follow += w; const n = KR.naik; if (pindahan) return;
  if (n) { const { t } = n, c = t.c, ujung = ((t.dir > 0 ? c.len : 0) - t.s) * t.dir, st = t.dibuka ? t.stop?.st : null;
    if (st && henti !== t.stop) { henti = t.stop; peta?.kabar('Stasiun ' + st.name, `Pintu terbuka di sebelah ${t.kiri && t.kanan ? 'kiri dan kanan' : t.kiri ? 'kiri' : 'kanan'}`); }
    if (!t.stop && henti) { henti = null; const l = c.plat.filter(p => (p.s - t.s) * t.dir > 0 && p !== t.done).sort((a, b) => (a.s - b.s) * t.dir)[0]; peta?.kabar(l ? 'Berikutnya: ' + l.st.name : 'Jurusan akhir', { krl: 'KRL Commuterline', mrt: 'MRT Jakarta', lrt: 'LRT Jabodebek' }[c.sys]); }
    // mulut terowongan MRT: keretanya jalan terus, hanya dunianya yang berganti. Ujung rel lain: kereta berbalik sendiri (kereta.js)
    const sen = !di && c.sys === 'mrt' && bawah?.st.at(-1), atas = di && life.rail.stations.find(s => s.name === 'ASEAN'); if (sen && ujung < 700) bawah.siap().then(() => { bawah.termuat = true; }).catch(() => {});
    if (ujung < 6 && !t.stop && KR.tembus(c, t.dir)) { if (sen && !bawah.termuat) { t.v = 0; return; } const KB = di ? life.rail : bawah.KR, st = di ? atas : sen; const w = KB.lanjutkan(j, n, st); if (w !== null) { KR.lepas(); bawah.aktif = !di; henti = null; const y = view.yaw; tampilBawah(!di); view.yaw = y; peta?.kabar(di ? 'Keluar dari terowongan' : 'Masuk terowongan', 'Berikutnya: ' + st.name); return; } }
    if (t.turn && t.ke && !t.kabarBalik) { t.kabarBalik = true; peta?.kabar('Ujung jalur', 'Kereta berbalik arah'); } if (!t.turn) t.kabarBalik = false; }
  if (di) { if (!n) bawah.eskalator(j, dt); if (!n && bawah.diTangga(j)) pindah(() => { const o = keluarBawah(); peta?.kabar('Pintu keluar ' + o.name, 'MRT Jakarta'); }, { n: 'Keluar', s: 'Stasiun ' + (bawah.di(j)?.name ?? 'MRT') }); }
  else if (bawah && !n) { const g = bawah.cari(j.x, j.z, j.y); if (g) pindah(() => { const o = bawah.masuk(j, g); tampilBawah(true); peta?.kabar('Stasiun ' + o.name, 'MRT Jakarta, bawah tanah'); }, { n: 'Stasiun ' + g.o.name, s: 'MRT Jakarta, memuat ruang bawah tanah', muat: bawah.siap, gagal: () => { j.x = g.x + g.fx * 6.4; j.z = g.z + g.fz * 6.4; j.y = heightAt(j.x, j.z); } }); }
};
addEventListener('keydown', e => { if (!terkurung() || e.metaKey || e.ctrlKey || !selectEl.hidden || !modeEl.hidden || e.target.matches?.('input') || /^(Key[WASDQEMNRF]|Arrow.*|Escape|Tab|F\d+)$/.test(e.code)) return; e.stopImmediatePropagation(); if (e.code === 'Space') e.preventDefault(); if (petunjuk !== 'jurus' && !e.repeat) { petunjuk = 'jurus'; setTimeout(() => { petunjuk = ''; }, 6000); peta?.kabar('Di dalam stasiun', 'Jurus, terbang, dan bencana baru bisa dipakai di luar'); } }, true);
// kendaraan yang tersangkut dipindahkan ke lajur terdekat yang setinggi, searah hadapnya
const keLajur = p => { const { net } = life, atas = p.y - tanahDi(p.x, p.z, p.y) > 2, mau = r => r.k <= 6 && r.w >= 3 && !r.dalam, n = net.dekat(p.x, p.z, r => mau(r) && !!r.up === atas) ?? net.dekat(p.x, p.z, mau, 4); if (!n) return null; const r = net.roads[n.id], q = net.sample(r, Math.max(4, Math.min(r.len - 4, n.s)), {}), s = q.dx * Math.sin(p.heading) + q.dz * Math.cos(p.heading) < 0 && !r.ow ? -1 : 1, o = r.ow ? 0 : r.w * .25 * s; peta?.kabar('Kendaraan tersangkut', 'Dipindahkan ke jalan terdekat'); return { x: q.x + q.dz * o, z: q.z - q.dx * o, y: heightAt(q.x, q.z) + (r.up?.(n.s) ?? 0) + .1, heading: Math.atan2(q.dx * s, q.dz * s) }; };
const trukMacet = makeTersangkut();
// ---- naik kendaraan dengan F (naik.js): selama di kendaraan hanya tombol kemudi yang bekerja ----
const bisaNaik = () => mapId === 'city' && naik && jaeger?.active && !jaeger.big && !multi && !pindahan && !bawah?.aktif && !intro?.active && selectEl.hidden && modeEl.hidden;
const pintuKereta = () => daftarTanda(true).filter(t => t.kereta).sort((a, b) => Math.hypot(a.x - jaeger.x, a.z - jaeger.z) - Math.hypot(b.x - jaeger.x, b.z - jaeger.z))[0] ?? null;
const lepasNaik = () => { naik?.lepas(); document.body.classList.remove('naik'); };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.target.matches?.('input, textarea') || e.target.closest?.('#peta, dialog') || !bisaNaik()) { if (!naik?.aktif || e.metaKey) return; } const aktif = naik.aktif;
  if (e.code === 'KeyF' && !e.repeat && !piloting) { if (peta?.auto) peta.setAuto(false); if (naik.tekan(jaeger, pintuKereta()) || aktif) { e.preventDefault(); e.stopImmediatePropagation(); wake(); } return; }
  if (!aktif || /^(Key[MNJ]|Escape|Tab|F\d+)$/.test(e.code)) return; e.stopImmediatePropagation(); if (e.code === 'KeyH' && !e.repeat) naik.klakson(); if (/^(Key[WASDQE]|Arrow.*|Space|Shift.*)$/.test(e.code)) setKey(e, true); }, true);
// ---- tanda masuk dan naik (tanda.js) ----
const tanda = makeTanda({ scene }), JALUR = { krl: 'KRL Commuterline', mrt: 'MRT Jakarta', lrt: 'LRT Jabodebek' };
const daftarTanda = hanyaKereta => { const j = jaeger, L = [], di = bawah?.aktif, KR = di ? bawah.KR : life.rail, n = KR.naik, dekat = (x, z, r) => Math.abs(x - j.x) < r && Math.abs(z - j.z) < r;
  for (const t of KR.trains) { if (t.buka < .5 || t.wreck || !t.badan || !t.stop || (n && n.t !== t)) continue; const S = PINTU[t.c.sys], c = t.c, tuj = c.plat.filter(p => (p.s - t.s) * t.dir > 0 && p !== t.stop).sort((a, b) => (b.s - a.s) * t.dir)[0]; let b0 = null, bd = 30; // pintu terbuka terdekat
    for (const b of t.badan) if (b && dekat(b.x, b.z, 40)) for (const lz of S.z) for (const sg of [1, -1]) { if (!(sg > 0 ? t.kiri : t.kanan)) continue; const lx = sg * (S.W / 2 + (n ? .5 : .1)), C = Math.cos(b.yaw), Q = Math.sin(b.yaw), x = b.x + lx * C + lz * Q, z = b.z - lx * Q + lz * C, d = Math.hypot(x - j.x, z - j.z); if (d < bd) { bd = d; b0 = { x, z, y: b.y + S.lantai, nx: -sg * C * (n ? -1 : 1), nz: sg * Q * (n ? -1 : 1), kereta: true }; } }
    if (b0) L.push(n ? { a: 'Turun', n: 'di ' + t.stop.st.name, s: 'Pintu sedang terbuka', ...b0, r: 12 } : { a: 'Naik', n: JALUR[c.sys], s: (tuj ? 'Arah ' + tuj.st.name : 'Pintu terbuka') + ', jalan masuk atau F', ...b0, r: 22 }); }
  if (n || hanyaKereta === true) return L; if (bisaNaik()) { const k = naik.tanda(j); if (k) L.push(k); document.body.classList.toggle('dekat', !!k); } if (di) { const o = bawah.di(j); if (o) for (const [x, z] of bawah.ujung(o)) L.push({ a: 'Keluar', n: 'ke jalan', s: 'Stasiun ' + o.name, x, z, y: bawah.Y + 5.6, r: 34 }); return L; }
  for (const g of bawah?.gerbang?.pintu ?? []) if (dekat(g.x, g.z, 60)) L.push({ a: 'Masuk', n: 'stasiun ' + g.o.name, s: 'MRT Jakarta, turun lewat tangga', x: g.x + g.fx * 5.5, z: g.z + g.fz * 5.5, y: heightAt(g.x + g.fx * 5.5, g.z + g.fz * 5.5), r: 55 });
  for (const t of life.rail.tangga) if (dekat(t.x, t.z, 40) && j.y < t.y + 2.5) L.push({ a: 'Naik', n: t.n, s: 'Stasiun ' + t.st.name, x: t.x, z: t.z, y: t.y, r: 34 });
  for (const l of life.rail.angkat) if (dekat(l.x, l.z, 40) && j.y > l.y0 - 2) L.push({ a: j.y > (l.y0 + l.y1) / 2 ? 'Turun' : 'Naik', n: 'lift', s: (j.y > (l.y0 + l.y1) / 2 ? l.dalam ? 'Ke lantai tiket, stasiun ' : 'Ke jalan, stasiun ' : 'Ke peron stasiun ') + l.st.name, x: l.x, z: l.z, y: l.y, r: 34 });
  for (const p of life.rail.peron) if (p.naik) { const A = p.pts[0], B = p.pts.at(-1), y = A.y + 1.05; if (j.y > y - .5 && Math.hypot(j.x - (A.x + B.x) / 2, j.z - (A.z + B.z) / 2) < Math.hypot(A.x - B.x, A.z - B.z) / 2) continue; for (const [q, e] of [[A, -1], [B, 1]]) { const o = p.sg * (p.a + p.b) / 2, x = q.x - q.dz * o + q.dx * e * 9.4, z = q.z + q.dx * o + q.dz * e * 9.4; if (dekat(x, z, 40)) L.push({ a: 'Naik', n: 'ke peron', s: 'Stasiun ' + p.st.name, x, z, y: heightAt(x, z), r: 34 }); } }
  return L; };
const langkahDalam = {}; // masukan yang tersisa di dalam ruangan: hanya berjalan
const inputDalam = () => { for (const k of ['up', 'down', 'left', 'right']) langkahDalam[k] = input[k]; return langkahDalam; };
// kereta yang melaju menabrak karakter: terlempar searah kereta, makin cepat makin keras; truk pemain terdorong keluar rel
let jedaTabrak = 0;
const tabrakKereta = dt => {
  jedaTabrak -= dt; const KR = bawah?.aktif ? bawah.KR : life?.rail; if (!KR || KR.naik) return;
  if (jaeger?.active && !jaeger.ride) { const h = jedaTabrak <= 0 && KR.sentuh(jaeger, .12, jaeger.y); if (h && h.t.v > 1.5) { jedaTabrak = 1.4; const s = Math.sin(h.yaw), c = Math.cos(h.yaw), k = Math.sign(h.lx || 1); jaeger.hurl(jaeger.x - s * 6 - c * k * 3, jaeger.z - c * 6 + s * k * 3, Math.min(1, .25 + h.t.v / 22)); } }
  else if (!jaeger?.active && selectEl.hidden && !wreck.active) { const h = KR.sentuh(car, 1.6, truck.position.y); if (h) { const s = Math.sin(h.yaw), c = Math.cos(h.yaw), k = Math.sign(h.lx || 1); car.x += c * k * h.ex; car.z -= s * k * h.ex; if (h.t.v > 3 && jedaTabrak <= 0) { jedaTabrak = 1.4; car.speed *= -.3; audio?.play('blast', { volume: 1, rate: 1.1, wet: .3 }); shock = Math.max(shock, calm ? .2 : 3); } } }
};
const vital = makeVital(), foesNow = () => multi && net && jaeger?.active ? net.targets() : [];
let stomp = null, stompAt = -9;
const caster = () => { // ledakan milik skill yang sedang berjalan; di luar itu hanya langkah dan cakaran Kurama
  const s = jaeger?.skill?.turn; if (s) return s.cast;
  if (!jaeger?.ride) return null;
  if (time - stompAt > 0.6 || time < stompAt) { stomp = cast(LIGHT.stomp); stompAt = time; } return stomp;
};
const harm = (c, gap, R, power = 1, type = kindOf()) => {
  if (!c || vital.phase !== 'play' || bout) return;
  for (const f of foesNow()) {
    const k = fall(gap(f) - f.tall / 2, R); if (!k) continue; if (tryClash(f)) return; // jurusnya bertemu jurus lawan: adu, bukan kena
    const dmg = deal(c, f.peer, k * Math.sqrt(Math.max(1, power / 1.6)) * edge(jaeger.id, net.foe(f.peer)?.state.id, type)); if (dmg) net.hit(f.peer, { cast: c.id, dmg, x: jaeger.x, z: jaeger.z }); }
};
const punch = j => setTimeout(() => { // pukulan combo kena sesaat sesudah diayun, hanya yang di depan
  if (jaeger !== j || !j.active || j.mode === 'rag') return;
  const reach = tallOf(j.id) * 1.3, fx = Math.sin(j.heading), fz = Math.cos(j.heading);
  harm(cast(LIGHT.punch), f => (f.x - j.x) * fx + (f.z - j.z) * fz < -0.2 * f.tall ? Infinity : ballGap(f, j.x, j.y + tallOf(j.id) / 2, j.z) - reach, 1, 1, 'strike');
}, 160);
const kindOf = () => { const s = jaeger.skill?.active?.clash?.(), k = CLASHES[s]?.kind; return k === 'disc' ? 'slash' : k === 'bolt' || jaeger.hammer ? 'strike' : 'special'; }; // jenis tahanan yang dipakai lawan
// ---- adu jurus: jurus pemain ini dan lawan sama-sama lepas dan saling mengarah (aturan di pvp.js, gambar di clash.js) ----
let bout = null; // { peer, me, foe, c: makeClash, ending }
const poseOf = j => j?.skill?.list.find(s => s.key.code === 'Clash'), toward = (from, to, aim) => { P.copy(to).sub(from); W.copy(aim).sub(from); return P.angleTo(W) < 0.45; };
const tryClash = f => {
  const mine = jaeger.skill?.active?.clash?.(), foe = net.foe(f.peer), theirs = foe?.state.clash; if (!mine || !theirs || bout) return false;
  const tx = new THREE.Vector3(foe.state.tx, foe.state.ty, foe.state.tz), at = new THREE.Vector3(f.x, f.y, f.z);
  if (!(jaeger.prey && lockId === f.peer || toward(jaeger.focus, at, jaeger.target)) || !(foe.state.lock || toward(at, jaeger.focus, tx))) return false;
  if (!startBout(f.peer, mine, theirs)) return false; net.clash(f.peer, { what: 'start', me: mine, you: theirs }); return true;
};
const startBout = (peer, me, theirs) => {
  const foe = net?.foe(peer); if (!foe || bout || !jaeger?.active || vital.phase !== 'play' || (jaeger.mode !== 'stand' && jaeger.mode !== 'fly')) return false;
  for (const j of [jaeger, foe.model]) if (j) { j.skill.active?.cancel?.(); j.rush = null; poseOf(j)?.enterClash(CLASHES[j === jaeger ? me : theirs].kind); }
  bout = { peer, me, foe: theirs, c: makeClash(me, theirs), ending: null }; clashScene.start(CLASHES[me], CLASHES[theirs]); versus.clash(true, CLASHES[me].name, CLASHES[theirs].name); return true;
};
const endBout = () => { if (!bout) return; const foe = net?.foe(bout.peer); bout = null; clashScene.stop(); versus.clash(false); poseOf(jaeger)?.leaveClash(); poseOf(foe?.model)?.leaveClash(); };
const settleBout = result => { // pemenang yang mengirim kerusakan, tepat saat jurusnya sampai
  if (!bout || bout.ending) return; bout.ending = result; const { peer, me } = bout, c = cast(1), id = net.foe(peer)?.state.id; versus.clash(false); document.body.classList.add('clashing'); // tombol skill tetap tersembunyi sampai adegannya selesai
 
  clashScene.finish(result, () => { if (result !== 'lose') net?.hit(peer, { cast: c.id, clash: true, dmg: damageOf(CLASHES[me].cost) * (result === 'win' ? 1.4 : 0.5) * edge(jaeger.id, id, 'special'), x: jaeger.x, z: jaeger.z }); poseOf(jaeger)?.leaveClash(); poseOf(net?.foe(peer)?.model)?.leaveClash(); });
};
const mash = () => { if (!bout || bout.ending) return; net.clash(bout.peer, { what: 'press', n: bout.c.press() }); clashScene.press(); versus.mash(); };
const boutNews = (d, peer) => {
  if (d.what === 'start') { if (bout?.peer !== peer && !startBout(peer, d.you, d.me)) net.clash(peer, { what: 'stop' }); }
  else if (bout?.peer !== peer) return;
  else if (d.what === 'press') bout.c.hear(d.n); else if (d.what === 'end') settleBout(d.result); else if (!bout.ending) endBout();
};
const handsOf = (j, at, tall) => { // titik keluar jurus: di antara kedua telapak; tanpa model (HP): di depan dada
  if (!j || j.mode === 'hidden') return { at: new THREE.Vector3(at.x, at.y + 0.65 * tall, at.z), h: tall }; const a = j.rig.palm(j.rig.R, new THREE.Vector3());
  return { at: CLASHES[j === jaeger ? bout.me : bout.foe].kind === 'beam' ? a.add(j.rig.palm(j.rig.L, new THREE.Vector3())).multiplyScalar(0.5) : a, h: tall };
};
function stepBout(dt) {
  if (!bout) { if (multi && net && jaeger?.active && jaeger.skill?.active?.clash?.()) for (const f of foesNow()) if (tryClash(f)) break; if (!bout) return; }
  const foe = net?.foe(bout.peer); if (!foe || !jaeger?.active) { endBout(); return; }
  const dx = foe.at.x - jaeger.x, dz = foe.at.z - jaeger.z, d = Math.hypot(dx, dz) || 1, back = Math.max(0, clashScene.room - d) * Math.min(1, 2 * dt), keep = v => THREE.MathUtils.clamp(v, -LIMIT, LIMIT);
  if (jaeger.mode === 'stand' || jaeger.mode === 'fly') { jaeger.heading = Math.atan2(dx, dz); jaeger.vx = jaeger.vy = jaeger.vz = 0; if (!bout.ending) { jaeger.x = keep(jaeger.x - dx / d * back); jaeger.z = keep(jaeger.z - dz / d * back); } } // bola raksasa membesar: keduanya terseret mundur
  if (!bout.ending) { const r = bout.c.update(dt); versus.tug(bout.c.k(), bout.c.left()); if (r && net.first(bout.peer)) { net.clash(bout.peer, { what: 'end', result: flip(r) }); settleBout(r); } else if (bout.c.t > 9) endBout(); /* kabar hasilnya tidak pernah sampai */ }
  if (bout && clashScene.update(dt, time, handsOf(jaeger, jaeger.focus, tallOf(jaeger.id)), handsOf(foe.model, foe.at, tallOf(foe.state.id)), bout.c.k())) endBout();
}
addEventListener('keydown', e => { if (intro?.active && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); intro.skip(); } }, true);
addEventListener('pointerdown', () => { if (intro?.active) intro.skip(); });
addEventListener('keydown', e => { if (bout && !bout.ending && (e.code === 'Space' || e.code === 'Charge')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) mash(); } }, true);
const inside = (p, step, f) => Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z) < Math.max(f.tall * 0.6, step * 0.6);
// kunci sasaran (multiplayer): lawan yang paling dekat dengan kursor; terkunci selama jurus berjalan, karena kamera jurus menggeser kursor dari sasarannya
let lockId = null;
const lockOn = (busy, dir) => {
  const foes = foesNow();
  if (!busy) { let best = Infinity; lockId = null; for (const f of foes) { W.copy(f).sub(camera.position); const far = W.length(), off = W.angleTo(dir) - f.tall / far; if (off < 0.14 && off < best) { best = off; lockId = f.peer; } } }
  return foes.find(f => f.peer === lockId) ?? null;
};
const skillWorld = {
  scene, heightAt, weapons, dust, camera, screen: screenState, audio: () => audio,
  look: () => ({ yaw: view.yaw + follow, pitch: view.pitch }), // arah kamera pemain: geser mouse/touchpad dan Q/E
  turn: (yaw, pitch) => { view.yaw = yaw - follow; view.pitch = pitch; }, // hadapkan kamera pemain ke sana
  solid: solidHeight, range: aimRange, reach: () => mapId === 'city' ? 1.15 : 1, mapScale: () => mapId === 'city' ? city.K : 1,
  blast: (x, z, r, power, y = heightAt(x, z)) => { ledak(x, z, r, power, y); harm(caster(), f => ballGap(f, x, y, z), Math.min(r * 0.55, (jaeger.ride ? 120 : 35) + 0.25 * Math.hypot(x - jaeger.x, z - jaeger.z)), power); }, // gelombang kejut skill: merusak gedung di sekitar
  nuke: at => detonateNuke(at, false, true), // jurus rudal nuklir: ledakan yang sama dengan bencana nuklir
  beam: (ax, az, bx, bz, r, power, ay = jaeger.focus.y, by = heightAt(bx, bz)) => { wreckLine(ax, az, bx, bz, r, power); harm(caster(), f => lineGap(f, ax, ay, az, bx, by, bz), r * 0.55, power); }, // sinar Kamehameha menyapu gedung di jalurnya
  body: (p, step) => foesNow().some(f => inside(p, step, f)), // sinar tertahan badan lawan
  foe: at => peta?.auto && at === jaeger ? titikMaju() : net?.nearest(at.x, at.z) ?? null, rival: () => { const f = multi && net ? rivalNow() : null; return f ? net.foe(f.peer)?.model ?? null : null; }, /* rival: model lawan untuk gambar jurus */ poor: () => manaShort(), // sasaran super dash; mana kurang
  flash: k => { zeusFlash = Math.max(zeusFlash, calm ? k * 0.25 : k); },
  shake: k => { shock = Math.max(shock, calm ? k * 0.1 : k); },
  sun: { get dir() { return skyBody().dir; }, ready: () => skyBody().ready, hit: () => skyBody().hit() } // sinar yang mengarah ke matahari mengenainya
};
// dunia untuk skill lawan: efeknya terlihat dan terdengar, tapi tidak melukai, tidak memakai kamera dan efek layar pemain ini
const clashScene = makeClashScene(skillWorld);
const rivalWorld = { ...skillWorld, free: true, screen: { chroma: 0, vignette: 0, lines: 0, center: new THREE.Vector2(), wave: new THREE.Vector4(0, 0, 0, 0) }, blast: ledak, beam: wreckLine, turn: () => {}, foe: () => null, rival: () => null, poor: () => {}, body: (p, step) => { if (!jaeger?.active) return false; const { ride, x, y, z } = jaeger, tall = 0.6 * (ride?.S ?? 0); return inside(p, step, tall ? { x, y: y + tall / 2, z, tall } : { ...jaeger.focus, tall: tallOf(jaeger.id) }); }, // menunggang Kurama: seluruh badannya, sama dengan targets di net.js
  flash: k => skillWorld.flash(k * 0.4), shake: k => skillWorld.shake(k * 0.4), sun: { get dir() { return skyBody().dir; }, ready: () => false, hit: () => {} } };
// Gipsy Danger: terbang ala Iron Man (J). Gagal memuat tidak boleh merusak game.
// di HP model (8,6 MB + tekstur) baru dimuat saat J ditekan pertama kali, supaya awal permainan ringan
// karakter humanoid: satu pengendali (jaeger.js) dan satu set skill untuk semuanya; yang bukan Gipsy tanpa booster
// kamehameha semua karakter memakai klip Goku: terbang = hit 6 (tangan di pinggang lalu didorong), di tanah = hit 8 (tangan diangkat lalu didorong).
// hold = detik pose mengisi (diikuti suku kata ka-me-ha-me), fire = detik pose menembak. Karakter lain mengambilnya dari kame.glb (rangka Goku tanpa tekstur, 1 MB) lewat retarget.
const KAME = { kame: [{ clip: 'rt:hit 6_', hold: 1.15, fire: 2.4, air: true, fixed: true }, { clip: 'rt:hit 8_', hold: 0.58, fire: 1.44, yaw: 0.39, fixed: true }] }; // rt: = hasil retarget
const BORROW = { borrow: { url: './assets/kame.glb', clips: ['hit 6_', 'hit 8_'] }, skills: KAME };
// face: tinggi wajah di atas tulang kepala, dalam tinggi badan (letak tulang itu berbeda di tiap model), untuk zoom wajah
const HUMANOIDS = {
  jaeger: { name: 'GIPSY DANGER', face: 0.03, url: './assets/gipsy.glb', boosters: true, moves: BORROW },
  goku: { name: 'GOKU', face: -0.03, skill3: 'Genkidama', skill4: 'Ultra Instinct', url: './assets/goku.glb', size: 0.14, gait: 'hero', moves: { // urutan combo dipilih dari isi klipnya: pukulan ringan -> tendangan -> uppercut -> hantaman dua tangan sebagai penutup
    idle: 'idle_', idleYaw: 1.2, walk: false, run: false, comboSpeed: 1.8, // diam: kuda-kuda menyamping; jalan dan lari: langkah prosedural Gipsy (gaya 'hero')
     combo: ['hit 4_', 'hit 2_', 'kick 1_', 'hit 10_', 'kick 2_', 'hit 5_', 'kick 4_', 'hit 1_', 'kick 3_', 'hit 7_', 'kick 5_', 'kick 6_', 'kick 7_', 'hit 9_', 'kick 8_', 'hit 3_'], skills: KAME, borrow: BORROW.borrow } },
  naruto: { name: 'NARUTO', face: 0.045, url: './assets/naruto.glb', size: 0.14, build: 0.575, takeoff: 'none', gait: 'hero', skill1: 'Odama Rasengan', skill2: 'Odama Rasen\u00ADshuriken', skill3: 'Biju Mode', skill4: 'Summon Kurama', gold1: 'Rasen Tarengan', gold2: 'Rasen\u00ADshuriken', rideGold2: 'Chou Biju Rasen\u00ADshuriken', moves: { doubles: true, idle: 'idle_', walk: false, run: 'run_', runAlways: true, jog: 11, dash: 30, cadence: 1.15, wind: true, comboSpeed: 1.45, combo: ['punch_', 'pocket knife kick_', 'pocket knife kick2_'] } },
  thor: { name: 'THOR', url: './assets/thor.glb', size: 0.14, takeoff: 'hammer', skill1: 'Lempar Mjolnir', skill2: 'Petir Mjolnir', skill3: 'All Father Strength' },
  ironman: { name: 'IRON MAN', face: 0.09, url: './assets/ironman.glb', size: 0.14, build: 0.77, boosters: true, gait: 'armor', skill1: 'Repulsor', skill2: 'Unibeam', skill3: 'Rudal Nuklir', skill4: 'Clean Slate', moves: {} }
};
// model kedua: jurus, suara, dan ukuran karakternya sama, hanya berkas modelnya yang lain (kecuali jurus 3 Mark 50: senjata nanonya)
HUMANOIDS.ironman2 = { ...HUMANOIDS.ironman, base: 'ironman', url: './assets/ironman2.glb', build: 1, toe: 2.2, splay: 0.11, skill3: 'Nano Cannon' };
HUMANOIDS.thor2 = { ...HUMANOIDS.thor, base: 'thor', url: './assets/thor2.glb' };
// semua model karakter diambil diam-diam sesudah game terbuka, satu per satu, lalu disimpan di memori halaman: saat karakter dipilih tidak ada yang diunduh lagi.
// Tidak mengandalkan cache browser (bisa dimatikan atau dibuang). Di HP atau mode hemat data tetap diambil saat dipilih saja (±90 MB).
const SIAP = new Map();
THREE.DefaultLoadingManager.setURLModifier(u => SIAP.get(u) ?? u);
if (!matchMedia('(pointer: coarse)').matches && !navigator.connection?.saveData) setTimeout(async () => {
  for (const url of new Set([...Object.values(HUMANOIDS).map(h => h.url), ...['kame', 'biju', 'kurama', 'kurama-biju', 'run', 'an26', 'nano', 'buddha'].map(n => `./assets/${n}.glb`)]))
    await fetch(url).then(async r => { if (r.ok) SIAP.set(url, URL.createObjectURL(await r.blob())); }).catch(() => {});
}, 3000);
const baseOf = id => HUMANOIDS[id]?.base ?? id;
const tallOf = id => 14 * (HUMANOIDS[id]?.size ?? 1); // meter
const fighters = {};
const makeSkills = async (j, who, world, onBytes) => {
  const id = baseOf(who);
  if (id === 'goku') { j.id = id; j.mien = makeMien(j); paintHair(j); }
  const [biju, kurama] = id === 'naruto' ? await Promise.all([loadBiju(onBytes), loadKurama(onBytes)]).catch(e => { console.warn('wujud Biju dan Kurama tidak dimuat:', e); return []; }) : [];
  return skillSet([...(j.hammer ? [makeHammerThrow(j, world), makeThunder(j, world), makeAllFather(j, world), makeMjolnir(j, world), makeStormcall(j, world)] : id === 'naruto' ? makeNarutoSkills(j, world, biju, kurama) : id === 'ironman' ? makeIronMan(j, world, who === 'ironman2' ? await loadNano() : null) : [makeKamehameha(j, world), makeSuperSaiyanBlue(j, world), ...(id === 'goku' ? [makeGenkidama(j, world), makeUltraInstinct(j, world)] : [])]), makeSuperDash(j, world), makeClashPose(j, world), makeCharge(j, world)]);
};
// tombol jurus dikabarkan ke lawan supaya jurus yang sama digambar di layarnya
const announce = set => {
  set.list.forEach((s, i) => { for (const what of ['press', 'release', 'space', 'tap', 'dry']) { const run = s[what]; if (run) s[what] = arg => { const send = multi && net && s.key.code !== 'Dash' && s.key.code !== 'Clash' && (what === 'press' || what === 'tap' ? !set.busy || set.active === s : what === 'release' || s.busy); run(arg); if (send) { net.push(); net.act([i, what, arg]); } }; } });
  return set;
};
// lampu titik milik karakter (booster, kamehameha, SSB): hanya karakter yang dipakai yang lampunya ada di scene.
// Tiap lampu dihitung shader di setiap piksel; 6 karakter x 4 lampu membuat FPS turun walau karakternya tidak dipakai.
// Jumlah lampu selalu sama untuk karakter mana pun, jadi shader yang sudah dikompilasi terus dipakai ulang.
const sceneLights = () => { const out = new Set(); scene.traverse(o => { if (o.isLight) out.add(o); }); return out; };
let kotaSiap = false; const siapkanKota = () => { if (kotaSiap || !city) return; kotaSiap = true; city.siapkan(renderer, scene, camera); };
const useLightsOf = who => { for (const f of Object.values(fighters)) if (f?.lights) for (const l of f.lights) { if (f === who) { if (!l.parent) l.userData.home.add(l); } else l.removeFromParent(); } };
let ironFoot = 0;
const ironStep = run => { // zirah menapak: hentakan logam kiri-kanan bergantian, disusul dengung servo kaki yang mengayun (kalau berjalan)
  const k = ironFoot ^= 1; audio?.play('ironStep', { offset: k * 0.5, until: k * 0.5 + 0.38, volume: 0.26 + 0.12 * run, rate: 0.96 + 0.08 * Math.random() + 0.08 * run, wet: 0.08 });
  if (run < 0.6) audio?.play('ironStep', { offset: k ? 1 : 1.7, until: k ? 1.52 : 2.1, volume: 0.14 * (1 - run), delay: 0.12, rate: 1.1 });
};
const makeFighter = (id, onBytes) => { const before = sceneLights(); let aku = null; return loadJaeger(HUMANOIDS[id].url, { onBytes, scene, heightAt: (x, z) => pijak(x, z, aku), waterAt, onAir: cebur, weapons, dust, boosters: !!HUMANOIDS[id].boosters, takeoff: HUMANOIDS[id].takeoff, moves: HUMANOIDS[id].moves, size: HUMANOIDS[id].size, build: HUMANOIDS[id].build, gaitStyle: HUMANOIDS[id].gait, toe: HUMANOIDS[id].toe, splay: HUMANOIDS[id].splay, collide: (p, r, y) => { if (mapId !== 'city' || !city) return false; const KR = life?.rail, ty = y ?? aku?.y; if (aku && aku === jaeger && (bawah?.aktif || KR?.naik)) return !!(bawah?.aktif ? bawah.tahan(p, .3, ty) : KR.tahan(p, .3, ty)); const mobil = life?.traffic.solid(p, .45, ty), /* ty, bukan y: di jembatan atau peron, mobil di jalan bawahnya tidak ikut mendorong */ t = KR?.sentuh(p, .4, ty), kereta = t && t.t.v < 1.5 ? KR.tahan(p, .3, ty) : null; const g = city.heightAt(p.x, p.z), diRel = KR && ty !== undefined && KR.lantai(p.x, p.z, ty) > g + .3, T = 14 * (HUMANOIDS[id].size ?? 1), diPeron = aku && bisaPanjat(aku) && KR && ty !== undefined && KR.lantai(p.x + Math.sin(aku.heading) * .5, p.z + Math.cos(aku.heading) * .5, ty, PANJAT) > ty + .55, keras = T < 6 && !diPeron && !!badan?.dorong(p, .125 * T /* setengah bahu: lorong gerbang tiket cuma 62 cm */, ty, .86 * T); /* di peron: bekas denah stasiun tidak menahan; di jembatan: hanya gedung yang menahan */ return keras || (!diRel && !(aku && aku === jaeger && bawah?.gerbang?.di(p.x, p.z)) && city.resolve(p, r, y, ty > g + .8 && badan?.lantai(p.x, p.z, ty) > g + .8)) || !!mobil || !!kereta; }, ambientDust: () => mapId !== 'city', onCue: (cue, at_, kaki) => {
  const at = jaeger;
  if (mapId === 'city' && (cue === 'launch' || cue === 'boost' || cue === 'land')) city.damage(at.x, at.z, cue === 'boost' ? 90 : 48, cue === 'boost' ? 0.8 : 1.0);
  if ((cue === 'launch' || cue === 'land') && !airDi(at.x, at.z) && (jaeger.big || at.y - heightAt(at.x, at.z) < 2)) { /* mendarat di atap atau peron: karakter kecil tidak menjebolnya */ const b = jaeger.big ? 1 : 0; hempas(at.x, at.z, { r: b ? 7 : 1.1, d: b ? 1.3 : .16, retak: b ? 26 : 4.2, tumbang: b ? 30 : 3, gelap: b ? .9 : .7 }); }
  if (cue === 'step' && kaki) hempas(kaki.x, kaki.z, { r: 2, d: .3 + .25 * at_, retak: 6.5 + 4 * at_, tumbang: 3.6, gelap: .8 }); // raksasa: aspal penyok dan retak di tiap tapaknya
  if (baseOf(id) === 'thor' && cue === 'prep') audio?.play('crackle', { volume: 1.4, rate: 1.2, loop: true, length: 2.4 }); // listrik di palu; suara putarannya dari hammer.whirl
  else if (cue === 'prep') audio?.play('charge', { volume: 1.6, rate: 0.8, wet: 0.2 });
  else if (cue === 'strain') { audio?.play('rumble', { volume: 1.4, rate: 0.6, length: 4, wet: 0.3 }); audio?.play('crackle', { volume: 1.2, rate: 0.5, length: 3 }); }
  else if (cue === 'shot') shock = Math.max(shock, calm ? 0.1 : at_ ? 1.2 : 0.25);
  else if (cue === 'hurl') { audio?.play('blast', { rate: 0.6, volume: 1.6, wet: 0.6 }); shock = Math.max(shock, calm ? 0.2 : 3); }
  else if (cue === 'unsummon') { audio?.play('puffKurama', { volume: 2.4, wet: 0.4 }); audio?.play('rumble', { volume: 1.6, rate: 0.6, length: 3 }); shock = Math.max(shock, calm ? 0.2 : 6); } // Kurama lenyap dihantam bencana
  else if (cue === 'thud') { if (baseOf(id) === 'jaeger') { audio?.thud(6 + 16 * at_); audio?.play('shake', { volume: 0.5 + 1.2 * at_, rate: 0.7 }); } /* dentum besi hanya milik Gipsy */ shock = Math.max(shock, calm ? 0.05 : 1.6 * at_); }
  else if (cue === 'getup' && baseOf(id) === 'ironman') ironStep(0);
  else if (cue === 'getup' && baseOf(id) === 'jaeger') audio?.play('charge', { volume: 0.7, rate: 0.6, wet: 0.2 });
  else if (cue === 'launch') {
    const boomLen = baseOf(id) === 'thor' ? 3.5 : undefined; // gemuruh panjangnya (15 detik) menutupi suara palu saat terbang
    for (const [rate, delay, volume] of [[0.55, 0, 2.4], [0.35, 0.08, 2.2], [0.9, 0.25, 1.4]]) audio?.play('blast', { rate, delay, volume, wet: 1, length: boomLen });
    audio?.play('nuclear', { volume: 1.5, rate: 0.9, wet: 0.4, length: boomLen }); audio?.play('shake', { volume: 2, rate: 0.6 });
    shock = calm ? 0.4 : 10; sway.pitchV += 4; planetFlash = Math.max(planetFlash, calm ? 0.2 : 0.6);
    const away = Math.hypot(car.x - at.x, car.z - at.z) || 1;
    push.x += (car.x - at.x) / away * 26; push.z += (car.z - at.z) / away * 26;
  } else if (cue === 'thrust') return intro?.active ? null : audio?.play('rocket', { volume: 1.4, loop: true, loopStart: 3, loopEnd: 17, length: 900, wet: 0.15 }); // suara 1: roket meluncur, bagian tengah diulang; di pembukaan Iron Man sudah ada di lagunya
  else if (cue === 'charge') audio?.play('charge', { volume: 1.2, rate: 1.5, wet: 0.2 });
  else if (cue === 'boost') { // ledakan sonik: empat lapis ledakan + nuklir + dentuman rendah
    for (const [rate, delay, volume] of [[1.1, 0, 3], [0.6, 0.05, 3.2], [0.35, 0.18, 2.6], [1.6, 0.3, 1.6]]) audio?.play('blast', { rate, delay, volume, wet: 1 });
    audio?.play('nuclear', { volume: 2.2, rate: 1.15, wet: 0.5 }); audio?.play('massive', { volume: 1.5, rate: 0.9, wet: 0.7 }); audio?.play('bassDrop', { volume: 2.2, wet: 0.3 });
    audio?.play('crackle', { volume: 2.4, rate: 1.5 }); audio?.play('shake', { volume: 2.4, rate: 0.55 });
    planetFlash = Math.max(planetFlash, calm ? 0.12 : 0.5); sway.pitchV += 3;
    shock = Math.max(shock, calm ? 0.2 : 9);
    for (const b of weapons.barrels) if (!b.dead && !b.fuse && Math.hypot(b.x - at.x, b.z - at.z) < 120) b.fuse = rnd(0.05, 0.5);
  }
  else if (cue === 'dash') { audio?.play('blast', { rate: 1.3, volume: 1.8, wet: 0.6 }); audio?.whoosh(1.6); audio?.play('bassDrop', { volume: 1.4, wet: 0.3 }); shock = Math.max(shock, calm ? 0.1 : 2.5); } // super dash: lebih pendek dari ledakan sonik turbo
  else if (cue === 'swing') { punch(at); shock = Math.max(shock, calm ? 0.02 : 0.25); } // pukulan combo: tanpa suara, hanya getar kecil
  else if (cue === 'step') { audio?.play('shake', { volume: 0.25 + 0.6 * at_, rate: 0.7 - 0.2 * at_ }); shock = Math.max(shock, calm ? 0.02 : 0.1 + 0.9 * at_); }
  else if (cue === 'stride') { if (baseOf(id) === 'ironman' && !intro?.active) ironStep(at_); }
  else if (cue === 'land' && baseOf(id) === 'ironman' && intro && !intro.active) intro.impact(at.x, at.y, at.z); // turun dari terbang: hantaman yang sama dengan pembukaannya
  else if (cue === 'land') { audio?.play('blast', { rate: 0.5, volume: 1.4, wet: 0.8 }); shock = Math.max(shock, calm ? 0.2 : 3); }
} }).then(async j => (aku = fighters[id] = Object.assign(j.equip(announce(await makeSkills(j, id, skillWorld, onBytes))), { id, name: HUMANOIDS[id].name, lights: [...sceneLights()].filter(l => !before.has(l)).map(l => { l.userData.home = l.parent; return l; }) }))).then(async f => { if (baseOf(id) === 'ironman') intro ??= await loadIntro(skillWorld, onBytes).catch(e => { console.warn('pembukaan Iron Man tidak dimuat:', e); return null; }); if (!f.big) siapkanKepala(f); return f; }).catch(e => { console.warn(HUMANOIDS[id].name, 'tidak dimuat:', e); return null; }); }; // skill dipasang di sini: plug n play
let intro = null, orbitWas = null; // pembukaan Iron Man (intro.js); orbitWas: jam langit sebelum adegannya
let jaeger = null; // tidak ada karakter yang dimuat sebelum dipilih di menu (Gipsy juga)
loading('Menyiapkan menu karakter…', 0.96);
const manaShort = () => { chargeEl.classList.remove('poor'); void chargeEl.offsetWidth; chargeEl.classList.add('poor'); setTimeout(() => chargeEl.classList.remove('poor'), 900); };
bindSkills(window, () => vital.phase === 'out' || locked() ? null : jaeger, manaShort); // Ctrl+1 tahan/lepas, Spasi memperbesar
const jaegerButton = document.getElementById('jaeger');
// pemanasan di latar belakang: unduh patung, unggah tekstur satu per frame, kompilasi shader tanpa menahan frame
// (tanpa ini menekan 6 atau ganti Gipsy pertama kali terasa lag)
let duniaPanas = false, warmedUp = false; // dipanaskan hanya setelah karakter pertama dipilih, bukan saat menu
const warmUp = () => { if (warmedUp) return; warmedUp = true; setTimeout(async () => { try { await jaeger?.warm(renderer, scene, camera); if (jaeger) jaeger.warmed = true; if (!coarse) await abhaya.warm(renderer, scene, camera); } // di HP tidak mengunduh patung dan musik (17 MB) sebelum dipakai
   catch (e) { console.warn('pemanasan gagal:', e); } }, 1200); };
if (!jaeger && !coarse) jaegerButton.hidden = true;
let theme = null;
const disasters = { tornado, quake, planet, storm, abhaya };
// backsound menegangkan tiap bencana (Abhaya Mudra punya lagunya sendiri): satu lagu berbeda per bencana, yang terbaru menggantikan yang sebelumnya
const TENSE = { nuke: 'tenseNuke', quake: 'tenseQuake', planet: 'tensePlanet', storm: 'tenseStorm', tornado: 'tenseTornado' };
const tenseOn = { nuke: () => nukes.some(n => n.active), quake: () => quake.age !== null, planet: () => planet.age !== null, storm: () => storm.age !== null, tornado: () => tornado.age !== null };
let tenseCur = null, tenseHandle = null, tenseWas = new Set();
const tenseMusic = () => {
  const on = Object.keys(TENSE).filter(k => tenseOn[k]()), fresh = on.find(k => !tenseWas.has(k));
  tenseWas = new Set(on);
  const want = fresh ?? (on.includes(tenseCur) ? tenseCur : on.at(-1) ?? null);
  if (want === tenseCur) return;
  tenseHandle?.stop(2.5); tenseHandle = null; if (tenseCur) { const old = TENSE[tenseCur]; setTimeout(() => { if (TENSE[tenseCur] !== old) audio?.forget(old); }, 4000); } tenseCur = want;
  if (!want || !audio) return;
  const name = TENSE[want]; audio.preload(name).then(() => { if (tenseCur === want && !tenseHandle) tenseHandle = audio.play(name, { volume: 0.9, loop: true, wet: 0.15 }); }); // dimuat saat dibutuhkan
};
let planetFlash = 0;
const toggleDisaster = name => {
  if (multi || terkurung()) return; // bencana belum disinkronkan antarpemain
  if (name === 'nuke') { nukeRequested = true; return; }
  wake();
  const d0 = disasters[name];
  if (d0.pending) return;
  if (d0.age !== null) { d0.stop(); audio?.fadeOut(2.5); return; } // klik lagi saat berjalan = batalkan (stop() meredakan bertahap, aman ditekan berulang)
  const who = jaeger?.active ? jaeger : piloting ? d : car;
  d0.start(who, who.heading);
};
for (const button of document.querySelectorAll('#disasters button')) button.addEventListener('pointerenter', () => { if (TENSE[button.dataset.d]) audio?.preload(TENSE[button.dataset.d]); }); // lagunya mulai diunduh begitu kursor di tombol
for (const button of document.querySelectorAll('#disasters button')) button.addEventListener('click', e => { toggleDisaster(button.dataset.d); e.currentTarget.blur(); });
addEventListener('keydown', e => {
  const name = { Digit1: 'nuke', Digit2: 'tornado', Digit3: 'quake', Digit4: 'planet', Digit5: 'storm', Digit6: 'abhaya' }[e.code];
  if (name && !e.repeat && !e.metaKey && !e.ctrlKey) toggleDisaster(name);
});

// hanya adegan 3D yang memakai MSAA; pass layar penuh sesudahnya memakai target biasa yang jauh lebih murah
const luar = () => Q.aa ? Math.min(Math.max(maxRatio, ratio), ratio * 1.4) : ratio; // resolusi sesudah dirakit lensa.js; adegannya sendiri digambar di ratio
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }));
composer.setPixelRatio(luar());
const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: Q.msaa, depthTexture: new THREE.DepthTexture() });
const ukur = makePengukur(renderer); let jedaKaca = 0, kacaDepan = null, kacaBaru = null, nyalaKaca = 0; const UP3 = new THREE.Vector3(0, 1, 0); // dinding kaca terdekat yang dicerminkan
const renderPass = new RenderPass(scene, camera), nukePass = new NukePass(camera, nukes), sunPass = new SunPass(), cahaya = new CahayaPass(camera, sun), lensa = new Lensa(), awan = new Awan(), probe = new Probe(renderer, scene, pmrem), cermin = new Cermin(), cerminKaca = new Cermin(), silau = new Silau(), ikut = { x: 0, y: 0, z: 0, r: 1, lantai: 0, bukaan: 0, dt: 0 }; // ikut: yang diikuti kamera, untuk lensa.js
const rendah = () => 1 - THREE.MathUtils.smoothstep(Math.abs(SUN_DIR.y - .1), .06, .3); // 1 = matahari rendah: gambar sedikit digelapkan supaya jingganya tidak memutih
const KUNCI = () => bawah?.aktif ? .3 : mapId === 'city' ? .026 + .125 * SKY.day.value * (1 - .3 * rendah()) : .25; // terang rata-rata yang dianggap pas oleh adaptasi cahaya
const waterPass = new WaterPass(camera, SKY.time); let seen = sceneRT, waterTick = 0; // seen = gambar adegan yang dibaca pass berikutnya (dengan atau tanpa pantulan air)
renderPass.setSize = (W, H) => { const s = ratio / luar(), w = Math.round(W * s), h = Math.round(H * s); sceneRT.setSize(w, h); waterPass.setSize(w, h); cahaya.setSize(w, h); lensa.setSize(W, H, w, h); };
renderPass.render = (R, write, read) => { const pakai = !nukePass.enabled; lensa.goyang(camera, Q.aa && pakai); ukur.tandai('Adegan+bayangan'); RenderPass.prototype.render.call(renderPass, R, write, sceneRT); ukur.tandai('Air dan SSR'); seen = waterPass.on ? waterPass.draw(R, sceneRT) : sceneRT; ukur.tandai('AO GI kabut'); if (cahaya.on) seen = cahaya.draw(R, seen, sceneRT.depthTexture, bawah?.aktif ? 0 : Math.min(1, sun.intensity / 2.5) * SKY.day.value); ukur.tandai('Lensa dan TAA'); lensa.tegak(camera); if (pakai) seen = lensa.draw(R, camera, seen, sceneRT.depthTexture, ikut.dt, Q, ikut, ikut.bukaan, KUNCI()); else lensa.putus(); ukur.tandai('Bloom dan layar'); if (!nukePass.enabled && !sunPass.enabled) composer.copyPass.render(R, read, seen); };
for (const p of [nukePass, sunPass]) { const draw = p.render; p.render = (R, write, read, ...more) => draw.call(p, R, write, p === nukePass || !nukePass.enabled ? seen : read, ...more); } // pass pertama membaca adegan
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.2, 0.45, 1.05), screenPass = new ScreenPass(), outputPass = new OutputPass();
{ const m = bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = min(texture2D( tDiffuse, vUv ), vec4(5.));'); } // kilau matahari di krom sangat terang tapi hanya sepiksel: dibatasi supaya bloom tidak jadi kotak putih
bloom.setSize = (w, h) => UnrealBloomPass.prototype.setSize.call(bloom, w / 2, h / 2);
outputPass.uniforms.uSize = { value: new THREE.Vector2() }; outputPass.setSize = (w, h) => outputPass.uniforms.uSize.value.set(w, h);
// naik ke resolusi layar: Catmull-Rom 5 cuplikan dijepit ke tetangganya, lalu penajam ringan
outputPass.material.fragmentShader = outputPass.material.fragmentShader.replace('void main() {', `uniform vec2 uSize; uniform sampler2D tPajan; uniform float uTajam;
    vec3 px(vec2 p) { return min(texture2D(tDiffuse, p).rgb, vec3(64.)); }
    vec3 upscale(vec2 uv) {
      vec2 size = uSize, t = 1. / size, p = uv * size, c = floor(p - .5) + .5, f = p - c;
      vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, m = (c + w2 / w) * t, lo = (c - 1.) * t, hi = (c + 2.) * t;
      float a = w.x * w0.y, b = w0.x * w.y, d = w.x * w.y, e = w3.x * w.y, g = w.x * w3.y;
      vec3 col = (px(vec2(m.x, lo.y)) * a + px(vec2(lo.x, m.y)) * b + px(m) * d + px(vec2(hi.x, m.y)) * e + px(vec2(m.x, hi.y)) * g) / (a + b + d + e + g);
      vec3 n = px(uv + vec2(0., t.y)), s = px(uv - vec2(0., t.y)), l = px(uv - vec2(t.x, 0.)), r = px(uv + vec2(t.x, 0.)), k = px(uv);
      col += (col - (n + s + l + r) * .25) * uTajam; return clamp(col, min(k, min(min(n, s), min(l, r))), max(k, max(max(n, s), max(l, r)))); }
    void main() {`).replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'vec2 uvL = lengkung(vUv); vec3 cL = upscale(uvL); if (uTepi > 0.) { vec2 e = uvL - .5; e *= dot(e, e) * uTepi; cL.r += px(uvL + e).r - px(uvL).r; cL.b += px(uvL - e).b - px(uvL).b; } if (uSilau > 0.) cL += texture2D(tSilau, uvL).rgb * uSilau; gl_FragColor = vec4(max(uPutih * cL, 0.) * texture2D(tPajan, vec2(.5)).r * uTerang, 1.);');
Object.assign(outputPass.uniforms, WARNA); outputPass.uniforms.uTajam = { value: .35 }; outputPass.uniforms.tPajan = lensa.tPajan; { const f = outputPass.material.fragmentShader, i = f.lastIndexOf('}'); outputPass.material.fragmentShader = f.slice(0, i).replace('uniform vec2 uSize;', 'uniform vec2 uSize; ' + WARNA_GLSL) + '\ngl_FragColor.rgb = rona(gl_FragColor.rgb, vUv); if (uHdr > 0.) gl_FragColor.rgb *= 1. + uHdr * smoothstep(.9, 8., dot(texture2D(tDiffuse, vUv).rgb, vec3(.3, .55, .15))); /* yang di adegan memang jauh lebih terang dari putih (matahari, lampu, kilau) memakai kecerahan lebih layar HDR */ }'; }
{ const draw = outputPass.render; outputPass.render = (R, ...a) => { if (Q.silau) silau.draw(R, bloom.renderTargetsVertical[1].texture, innerWidth, innerHeight); draw.call(outputPass, R, ...a); }; } // sumber silau: bagian terang yang sudah dihitung bloom
for (const p of [renderPass, nukePass, sunPass, bloom, screenPass, outputPass]) composer.addPass(p);

const car = { x: 0, z: 0, heading: 0, speed: 0 };
const input = {};
const keys = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'brake', Lift: 'brake', KeyG: 'nuke', KeyZ: 'strafeLeft', KeyC: 'strafeRight', KeyX: 'descend', KeyQ: 'camLeft', KeyE: 'camRight', ShiftLeft: 'boost', ShiftRight: 'boost' };
const setKey = (e, on) => { if (on && peta?.auto && (jaeger?.active ? /^(down|left|right)$/ : /^(up|down|left|right)$/).test(keys[e.code] ?? '')) peta.setAuto(false); /* karakter: maju tidak menghentikan mode otomatis, supaya maju sambil dash tidak memutusnya */ if (keys[e.code] && !(multi && keys[e.code] === 'nuke')) { input[keys[e.code]] = on; e.preventDefault(); } };
addEventListener('keydown', e => setKey(e, true));
addEventListener('keyup', e => setKey(e, false));
addEventListener('blur', () => { for (const k in input) input[k] = false; });

// kamera: sudut relatif terhadap arah truk
const view = { yaw: -0.32, pitch: 0.17, zoom: 1 }; // zoom: pengali jarak kamera (kecil = dekat)
const bodyReach = () => jaeger.ride?.reach ?? 30 * Math.max(0.3, jaeger.scale / 0.2); // jarak kamera biasa untuk karakter ini
const nearest = () => jaeger?.active ? 0.42 * jaeger.hip * jaeger.scale * 1.65 / bodyReach() : 0.3; // karakter: sampai wajahnya memenuhi layar, sebanding tinggi badan
const zoomBy = k => { if (!(piloting && fpv)) view.zoom = THREE.MathUtils.clamp(Math.max(view.zoom, nearest()) * k, nearest(), 4); };
const dom = renderer.domElement;
const aim = document.getElementById('aim'), pointer = new THREE.Vector2(0, 0.1), ray = new THREE.Raycaster();
let dragged = 0, firing = false;
const touches = new Map();
const placeAim = () => { aim.style.left = (pointer.x + 1) / 2 * innerWidth + 'px'; aim.style.top = (1 - pointer.y) / 2 * innerHeight + 'px'; };
placeAim();
dom.addEventListener('wheel', e => { // scroll, atau cubit di trackpad (terkirim sebagai wheel + ctrlKey)
  e.preventDefault();
  zoomBy(Math.exp(THREE.MathUtils.clamp(e.deltaY * (e.deltaMode ? 16 : 1) * (e.ctrlKey ? 0.01 : 0.0015), -0.25, 0.25)));
}, { passive: false });
dom.addEventListener('pointermove', e => {
  if (touches.size > 1) { // cubit dua jari: zoom, kamera dan bidikan diam
    if (!touches.has(e.pointerId)) return;
    const gap = () => { const [a, b] = [...touches.values()]; return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); }, before = gap();
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); zoomBy(before / gap());
    return;
  }
  pointer.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  placeAim();
  const from = touches.get(e.pointerId);
  if (!from) return;
  const dx = e.clientX - from.x, dy = e.clientY - from.y;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  dragged += Math.abs(dx) + Math.abs(dy);
  if (dragged < 6 || (e.pointerType !== 'mouse' && jaeger?.active && jaeger.hammer && jaeger.skill?.busy)) return; // HP: selama jurus palu ditahan, jari lain menggeser bidikan, bukan kamera
  view.yaw -= dx * 0.006;
  view.pitch = THREE.MathUtils.clamp(view.pitch + dy * 0.004, jaeger?.active && jaeger.ride ? -0.85 : -0.6, 1.2); // boleh mendongak (negatif): Monas dan menara di kota, matahari dan bulan yang beredar tinggi di langit
});
// mouse/trackpad: klik kanan (tekan 2 jari di trackpad) lalu geser memutar kamera; klik kiri menembak. Layar sentuh: geser dengan satu jari.
dom.addEventListener('pointerdown', e => { dragged = touches.size ? 99 : 0; /* jari kedua = cubit, bukan tembakan */ if (e.pointerType === 'mouse' && (e.button !== 2 || (e.shiftKey && jaeger?.active && jaeger.hammer))) return; /* Shift + klik kanan Thor: kursor membidik, kamera diam */ dom.setPointerCapture(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (e.pointerType !== 'mouse' && touches.size === 1) { pointer.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); placeAim(); } }); // sentuhan: bidikan langsung ke titik yang disentuh
dom.addEventListener('contextmenu', e => e.preventDefault());
dom.addEventListener('lostpointercapture', e => touches.delete(e.pointerId));
dom.addEventListener('pointerup', e => { if (e.button === 0 && dragged < 6 && !terkurung()) firing = true; });

// Thor: tahan Shift + klik kiri = putar Mjolnir, lepas = lempar, klik kanan (tanpa geser) = panggil; tahan Shift + klik kanan = tarik petir, lepas = muntahkan ke bidikan. Pakai mousedown/up: pointerdown tidak terkirim untuk tombol kedua
let held = null, callFrom = null; // held: tombol mouse yang sedang menahan jurus palu
const sendMjolnir = type => dispatchEvent(new KeyboardEvent(type, { code: held === 2 ? 'MjolnirStorm' : 'Mjolnir' }));
dom.addEventListener('mousedown', e => {
  if (e.shiftKey && e.button !== 1 && held === null && jaeger?.active && jaeger.hammer && !terkurung()) { held = e.button; sendMjolnir('keydown'); }
  else if (e.button === 2) callFrom = { x: e.clientX, y: e.clientY };
});
addEventListener('mouseup', e => {
  if (e.button === held) { sendMjolnir('keyup'); held = null; }
  else if (e.button === 2 && callFrom) { if (jaeger?.active && Math.hypot(e.clientX - callFrom.x, e.clientY - callFrom.y) < 6) { const h = jaeger.hammer; if (locked()) return; if (h?.away) net?.act([-1, 'recall']); h?.recall(); } callFrom = null; }
});

// browser baru mengizinkan suara setelah ada tombol atau klik
let audio;
const wake = () => { if (!audio) { audio = makeAudio(coarse); audio.duck(true); audio.still(true); /* mesin truk diam di menu */ audio.volume(volEl.value / 100); if (!coarse) setTimeout(() => audio.preload('theme'), 1500); } audio.resume(); }; // musik Abhaya dimuat diam-diam supaya tombol 6 tidak lag
addEventListener('keydown', wake);
addEventListener('pointerdown', wake);
addEventListener('pointerup', wake); // iOS baru membuka suara saat jari diangkat
// tombol sentuh mengirim tombol keyboard yang sama, jadi semua logikanya satu jalur
for (const button of document.querySelectorAll('#touch button')) {
  const send = type => { for (const code of button.dataset.code.split(' ')) dispatchEvent(new KeyboardEvent(type, { code, ctrlKey: 'ctrl' in button.dataset })); }; // data-ctrl: skill (Ctrl+angka), bukan bencana
  button.addEventListener('pointerdown', e => { button.setPointerCapture(e.pointerId); send('keydown'); });
  button.addEventListener('lostpointercapture', () => send('keyup'));
  button.addEventListener('contextmenu', e => e.preventDefault());
}
// joystick: atas/bawah/kiri/kanan lewat ambang 35% jadi tombol keyboard (up, down, left, right)
for (const pad of document.querySelectorAll('.stick')) {
  const [up, down, left, right] = pad.dataset.keys.split(' '), knob = pad.firstElementChild, held = new Set();
  const press = (code, on) => { if (held.has(code) === on) return; on ? held.add(code) : held.delete(code); dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); };
  const aimStick = e => {
    const r = pad.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    knob.style.transform = `translate(${x * R * 0.7}px, ${y * R * 0.7}px)`;
    press(up, y < -0.35); press(down, y > 0.35); press(left, x < -0.35); press(right, x > 0.35);
  };
  const release = () => { knob.style.transform = ''; pad.classList.remove('on'); for (const code of [up, down, left, right]) press(code, false); };
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); pad.classList.add('on'); aimStick(e); });
  pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) aimStick(e); });
  pad.addEventListener('lostpointercapture', release);
}
document.getElementById('menu').addEventListener('click', () => document.body.classList.toggle('menu'));
document.getElementById('disasters').addEventListener('click', () => document.body.classList.remove('menu'));
const d = makeDroneState();
let piloting = false, fpv = false, spinSpeed = 0;
const handheld = matchMedia('(pointer: coarse)');
const percentEl = document.getElementById('percent'), chargeEl = document.getElementById('charge'); let manaShown = 1000; const swapButton = document.getElementById('swap');
const placeDrone = () => { // taruh di samping truk
  d.x = car.x - Math.cos(car.heading) * 5; d.z = car.z + Math.sin(car.heading) * 5;
  d.y = heightAt(d.x, d.z) + DRONE.skid; d.heading = car.heading;
};
placeDrone();
const swap = () => {
  wake();
  if (jaeger?.active) { toggleJaeger(); if (jaeger.active) return; } // keluar dari Gipsy dulu (tidak bisa saat sedang terbang atau terpental)
  piloting = !piloting;
  if (!piloting && !d.landed) d.rth = true; // ditinggal di udara: pulang sendiri
  if (piloting) d.rth = false;
  view.yaw = piloting ? 0 : -0.32;
  follow = piloting ? d.heading : car.heading;
  first = true;
  swapButton.textContent = handheld.matches ? (piloting ? '🚚' : '🛸') : piloting ? 'Truk (V)' : 'Drone (V)';
  document.body.classList.toggle('pilot', piloting);
  for (const k in input) input[k] = false;
  audio.duck(piloting);
};
swapButton.addEventListener('click', e => { swap(); e.currentTarget.blur(); });
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (piloting && e.code === 'KeyF') { fpv = !fpv; first = true; }
  if (piloting && e.code === 'KeyR' && !e.metaKey && !e.ctrlKey && !d.landed) d.rth = true;
  if (!piloting && e.code === 'KeyR' && !e.metaKey && !e.ctrlKey) restoreWorld();
});

// R: semua yang rusak kembali seperti semula: bencana dihentikan (mereda/memutar mundur), tong muncul lagi, parit dan kawah tertutup pelan
let restoring = 0;
const restoreWorld = fresh => { // fresh: ganti karakter, semua bencana langsung hilang tanpa mereda dulu
  hapusDekal();
  if (bawah?.aktif) keluarBawah(); life?.rail?.lepas(); toko?.segar?.();
  restoring = fresh ? 0.001 : 1.6;
  for (const dz of Object.values(disasters)) dz.stop();
  for (const n of nukes) n.stop();
  if (fresh) {
    const droneWas = droneWreck.active;
    for (const dz of [tornado, quake, planet, storm, abhaya, star, moon]) if (dz.age !== null) { dz.age = 1e4; dz.update(0, time, dz === abhaya || dz === star || dz === moon ? camera : car, camera); } // lewat ujungnya: pembersihan milik tiap bencana sendiri yang berjalan
    waves.length = 0; nukeRequested = false; stormLeft = shock = zeusFlash = planetFlash = slow = 0; moonBack = 1;
    wreck.active = droneWreck.active = false; Object.assign(car, { y: heightAt(car.x, car.z), vy: 0, airborne: false }); push.x = push.z = 0; // tanah gempa kembali seketika: yang sedang terguling jangan ikut terlontar
    if (droneWas) { Object.assign(d, makeDroneState()); placeDrone(); }
  }
  audio?.fadeOut(2.5); // musik dan efek bencana mengecil halus
  life?.clear(); landmarks?.restore();
  for (const b of weapons.barrels) { b.dead = 0; b.fuse = 0; b.mesh.visible = true; }
  jaeger?.skill?.reset?.();
  city?.restore(); rusak.bersih(); citySplit = false;
};
const seatNow = () => { // [x, z, arah] tempat muncul di samping truk
  const base = multi ? (mapId === 'city' ? city.spawn : { x: 0, z: 0, heading: 0 }) : car; // multiplayer: patokan yang sama di semua layar, bukan truk masing-masing
  return seatBeside(base);
};
const seatBeside = car => {
  const s = Math.sin(car.heading), c = Math.cos(car.heading); // sisi truk yang bukan danau
  const [x, z] = [[car.x + c * 16, car.z - s * 16], [car.x - c * 16, car.z + s * 16]].find(([x, z]) => waterAt(x, z) === -Infinity) ?? [car.x + c * 16, car.z - s * 16];
  if (!multi) return dudukMulai ?? [x, z, car.heading];
  // pemain berdiri melingkar, saling berhadapan (radius 14 m, di sisi yang jauh dari truk)
  const side = Math.atan2(x - car.x, z - car.z), SUDUT = [0, Math.PI, Math.PI / 2, -Math.PI / 2], a = side + Math.PI + SUDUT[(net?.seat(roomHost) ?? +!roomHost) % 4]; let mx = x + Math.sin(side) * 14, mz = z + Math.cos(side) * 14;
  if (mapId === 'city') for (let k = 1; k < 60 && SUDUT.some(q => city.resolve({ x: mx + Math.sin(side + q) * 14, z: mz + Math.cos(side + q) * 14 }, 9)); k++) { mx = x + Math.sin(side) * 14 + Math.sin(k * 2.4) * k * 2; mz = z + Math.cos(side) * 14 + Math.cos(k * 2.4) * k * 2; } // geser sampai keempat tempat bebas pohon; hitungannya sama di semua layar
  view.pitch = 0.17; // bidikan awal ke arah lawan, bukan ke Monas
  return [mx + Math.sin(a) * 14, mz + Math.cos(a) * 14, a + Math.PI];
};
const toggleJaeger = async () => {
  if (!jaeger) return;
  wake();
  if (jaeger.active) { lepasNaik(); jaeger.leave(); if (jaeger.active) return; }
  else {
    if (piloting) swap();
    jaeger.enter(...seatNow()); dudukMulai = null; // sekali pakai: sesudah itu muncul di samping truk lagi
    if (view.zoom < 0.5) view.zoom = 1; // zoom wajah karakter sebelumnya tidak terbawa
  }
  view.yaw = jaeger.active ? 0 : -0.32; follow = jaeger.active ? jaeger.heading : car.heading; first = true;
  jaegerButton.setAttribute('aria-pressed', jaeger.active);
  document.body.classList.toggle('jag', jaeger.active);
  audio.duck(jaeger.active || piloting); // mesin truk diam selama Gipsy dipakai
  for (const k in input) input[k] = false;
};
jaegerButton.addEventListener('click', e => { toggleJaeger(); e.currentTarget.blur(); });

// ---- peta: gurun (bawaan) atau kota Jakarta; kota dimuat saat dipilih pertama kali ----
let mapChoice = 'desert', mapBusy = false;
const mulaiEl = document.getElementById('mulai'), tombolMulai = document.getElementById('tempatMulai'); let tempatMulai = null, mulaiBaru = false, dudukMulai = null; // tempat mulai yang dipilih di menu (meter nyata), dan [x, z, arah] karakternya

const SLOWMO = +new URLSearchParams(location.search).get('slow') || 1; /* ?slow=0.15: gerak lambat untuk mencoba efek */
const DAY_RATE = Math.PI * 2 / 360 * (+new URLSearchParams(location.search).get('daySpeed') || 1) /* ?daySpeed=8: percepat untuk mencoba */, DESERT_FOG = scene.fog.density, desertParts = [ground, oasis.group, stones, tracks.mesh];
const syncMapButtons = () => { for (const b of selectEl.querySelectorAll('.maps [data-map]')) b.setAttribute('aria-pressed', b.dataset.map === mapChoice); tombolMulai.hidden = mapChoice !== 'city' || multi; };
const setMap = async id => {
  if (id === mapId || mapBusy) return true;
  mapBusy = true;
  const button = document.getElementById('deploy'), label = button.textContent;
  try {
    if (id === 'city' && !city) {
      const tahap = async (text, k) => { button.textContent = `◈ ${text}… ${Math.round(k * 100)}%`; enterStep(text.toUpperCase(), k); await new Promise(r => setTimeout(r, 16)); }; // tulisannya mengikuti pekerjaan yang sungguh sedang berjalan
      const B = './assets/city/', coba = (p, nama, ganti) => p.catch(e => { console.warn(nama + ' tidak dimuat:', e); return ganti; }); await tahap('Mengunduh kota', .02);
      const kendaraan = coba(loadVehicles(B), 'kendaraan', {}), sepur = coba(loadTrains(B), 'kereta', null), warga = coba(loadPeople(B), 'orang', null), tempat = Promise.all([loadPlaces(B), loadMonumen(B), muatStasiunLuar(B, PLACES)]); tempat.catch(() => {}); // diunduh bersamaan dengan kota
      city = await loadCity({ onProgress: (text, k) => tahap(text.replace('…', ''), .02 + .5 * k) });
      scene.add(city.group);
      city.state.onCollapse = ({ x, y, z, h, r }) => cityCollapse(x, y, z, h, r);
      city.state.onCollapsing = collapsing;
      await tahap('Memuat kendaraan', .54); const mobil = await kendaraan; await tahap('Memuat kereta', .58); const kereta_ = await sepur; await tahap('Memuat warga', .61); const orang_ = await warga; await tahap('Mengisi jalan', .64);
      life = makeLife(city, scene, mobil, SKY.day, matchMedia('(pointer: coarse)').matches, kereta_, orang_); citySound = makeCitySound({ city, life, K: city.K });
      await tahap('Membangun monumen', .67); landmarks = makeLandmarks(city, scene, Object.assign(...await tempat)); weather = makeWeather(scene, { x: 2600, z: 3400 }, city.spawn);
      ruang = makeRuang(landmarks.list, life.rail); badan = makeTabrak({ putus: rusak.putus }); for (const g of [city.group, life.group]) g.traverse(o => { if (o.userData.padat) badan.add(o, o.userData.mati); }); for (const l of landmarks.list) badan.add(l.g, () => l.k > .3); landmarks.onIsi = l => badan.add(l.g, () => l.k > .3); landmarks.sebelumIsi = g => panaskanBenda(renderer, scene, camera, g); life.badan = badan;
      await tahap('Memasang toko dan peta', .7); try { const [[alamat, poi, dataKereta], pintu, muka] = await Promise.all([muatAlamat('./assets/city/'), makePintu({ group: life.group, base: './assets/city/', uDay: SKY.day, mobile: coarse, warna: warnaToko }).catch(e => console.warn('pintu masuk tidak dimuat:', e)), new THREE.TextureLoader().loadAsync('./assets/city/tex/toko.webp'), document.fonts?.load('700 20px "Barlow Condensed"')]); muka.colorSpace = THREE.SRGBColorSpace; muka.anisotropy = 8; const { wx, wz, U } = city.net;
        city.tercebur = tercebur; toko = makeToko({ poi, tex: muka, city, net: life.net, pintu, group: life.group, uDay: SKY.day, K: city.K, mobile: matchMedia('(pointer: coarse)').matches }); life.toko = toko; if (pintu) life.sisip.push(pintu.satpam); hias = makeHias({ city, net: life.net, group: life.group, toko: toko.list }); pagar = await muatRakit('./assets/city/', MODEL_PAGAR).then(M => makePagar({ city, net: life.net, group: life.group, M, toko: toko.list, parkir: life.traffic.parkir })).catch(e => (console.warn('Pagar tidak dimuat:', e), null)); if (city.negara) try { life.sisip.push((papanNegara = makePapanNegara({ city, net: life.net, group: life.group, NG: city.negara, pagar })).update); } catch (e) { console.warn('papan nama gedung negara tidak dibuat:', e); } if (city.negara?.umum) try { life.sisip.push(makePapanNegara({ city, net: life.net, group: life.group, NG: city.negara, pagar, daftar: daftarUmum(city.negara.umum), T: 1 }).update); } catch (e) { console.warn('papan nama layanan umum tidak dibuat:', e); } { const net = life.net; rumput = makeRumput({ group: life.group, uTime: city.uTime, tanah: city.tanahU, liar: city.liar, letak: (x, z) => { if (!city.hijau(x, z) || city.lapangan?.di(x, z) || bawah?.gerbang?.di(x, z)) return NaN; const d = net.dekat(x, z, r => !r.up, 0); return d && d.d < net.roads[d.id].w / 2 + .3 ? NaN : city.heightAt(x, z); } }); }
        peta = makePeta({ city, life, poi, alamat, kereta: dataKereta, K: city.K, scene, siapa: dimanaPemain, onAuto: mulaiOtomatis, tempat: [...PLACES.filter(p => !p.st).map(p => ({ name: p.name, x: wx(p.x * U), z: wz(p.z * U), r: Math.max(p.w, p.d) + 45 })), ...landmarks.tempat.filter(t => !t.name.startsWith('Stasiun ') || /GBK|Akuatik|Lama/.test(t.name))] }); } catch (e) { console.warn('toko atau peta tidak dimuat:', e); }
      if (!coarse) petaKabut(city, cahaya.uniforms); await tahap('Membangun MRT bawah tanah', .73); try { bawah = makeBawah({ city, life, scene, trainModels: life.trainModels, people: life.people, base: './assets/city/', mobile: coarse }); if (bawah) { const S = bawah.st.at(-1); life.rail.tembus = (c, d) => { const e = c.p.at(d > 0 ? -1 : 0); return c.sys === 'mrt' && Math.hypot(e.x - S.x, e.z - S.z) < 900; }; bawah.KR.tembus = (c, d) => d > 0; } } catch (e) { console.warn('MRT bawah tanah tidak dibuat:', e); }
      try { const s = await makeSpbu({ city, life, group: life.group, badan, uDay: SKY.day, base: './assets/city/', mobile: coarse }); s.update.clear = s.clear; life.sisip.push(s.update); life.spbu = s; const T = []; for (const [x, z] of [...life.rail.stations.map(s => [s.x, s.z]), ...(toko?.list ?? []).filter(t => t.j === 5).map(t => [t.x, t.z])]) if (!T.some(q => Math.hypot(q[0] - x, q[1] - z) < 90)) T.push([x, z]); life.sisip.push(makePangkalan({ city, life, titik: T }), life.warga = makeWarga({ city, life, group: life.group })); } catch (e) { console.warn('SPBU tidak dibuat:', e); }
      naik = makeNaik({ keLajur, traffic: life.traffic, life, scene, city, badan: () => badan, pijak: (x, z, y) => pijakBenda(x, z, y), air: (x, z) => waterAt(x, z), tercebur, batas: () => LIMIT, suara: () => audio, kabar: (...a) => peta?.kabar(...a), kamera: d => { view.yaw -= d; follow += d; } });
      { const bekas = makeTracks(1200, (x, z, y) => pijakBenda(x, z, y), 0x0b0b0c); bekas.mesh.material.opacity = .55; life.group.add(bekas.mesh); debuJalan = makeDebu({ asap: cdust, debu: dust, bekas, TF: life.traffic, aspal: (x, z, y) => city.diAspal(x, z, .4, 8) || y > city.tanah(x, z) + .8, jarak: coarse ? 30 : 60 }); }
      if (bawah) try { bawah.gerbang = await makeGerbang({ pintu: bawah.pintu, city, group: life.group, badan, uDay: SKY.day, base: './assets/city/' }); } catch (e) { console.warn('pintu masuk MRT tidak dibuat:', e); }
      await tahap('Menyiapkan pohon dan cahaya', .75); for (const g of [city.group, life.group, landmarks.group, weather.group, bawah?.group]) if (g) g.userData.kota = true, g.traverse(o => { for (const m of [].concat(o.material ?? [])) if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; }); /* tanpa ini kaca dua sisi disusun ulang dua kali tiap gambar */ padat(city.group); padat(landmarks.group); for (const g of [city.group, life.group, landmarks.group]) pisahBentuk(g); diamkan(life.group); scene.matrixAutoUpdate = false; /* adegan tidak pernah digeser: tanpa ini semua letak benda dihitung ulang tiap gambar */ if (!HUMANOIDS[chosen]) siapkanKota(); // bahan baru dikompilasi sekarang, bukan saat bencana pertama (menghindari macet sesaat). Karakter punya lampu sendiri: kotanya disiapkan sesudah karakternya dimuat, supaya tidak disusun dua kali
      { const dmg = city.damage; city.damage = (x, z, r, p, ...a) => { life.blast(x, z, Math.min(r, 200)); landmarks.hit(x, z, r, p); return dmg(x, z, r, p, ...a); }; } // ledakan dan runtuhan juga melempar kendaraan dan membuat orang lari
      await jaeger?.warm?.(renderer, scene, camera).catch(() => {});
    }
  } catch (e) { console.warn('kota tidak dimuat:', e); mapChoice = mapId; syncMapButtons(); button.textContent = '◈ Peta gagal dimuat · coba lagi'; mapBusy = false; return false; }
  if (jaeger?.active) { jaeger.kill(); jaegerButton.setAttribute('aria-pressed', false); document.body.classList.remove('jag'); }
  if (piloting) swap();
  restoreWorld();
  mapId = id; MAP.id = id; MAP.ground = id === 'city' ? city.heightAt : null; MAP.lubang = id === 'city' ? rusak.depthAt : () => 0; rusak.bersih();
  for (const part of desertParts) part.visible = id === 'desert';
  if (city) city.group.visible = id === 'city';
  if (id !== 'city') peta?.update(0, false); life?.setVisible(id === 'city'); landmarks?.setVisible(id === 'city'); weather?.setVisible(id === 'city');
  SKY.morning.value = id === 'city' ? 1 : 0; setSkyPath(id); envAt[0] = 9; // langit Jakarta hanya di kota
  FX.k = id === 'city' ? 3 : 1;
  setLimit(id === 'city' ? Math.max(city.half.x, city.half.z) + 1370 : DESERT_LIMIT); // melewati tepi data sampai Istiqlal dan Katedral; // irisan persegi panjang: batas simetris terpanjang, tepi sempit dijaga city.resolve
  camera.far = id === 'city' ? 6000 : 4000; camera.updateProjectionMatrix();
  view.pitch = id === 'city' ? -0.14 : 0.17; // di kota mulai dengan pandangan agak mendongak ke arah Monas
  Object.assign(car, id === 'city' ? { x: city.spawn.x, z: city.spawn.z, heading: city.spawn.heading } : { x: 0, z: 0, heading: 0 }, { speed: 0, vy: 0, airborne: false });
  car.y = heightAt(car.x, car.z);
  weapons.placeBarrels(id === 'city' ? city.barrels : undefined);
  placeDrone(); first = true; follow = car.heading;
  settle = performance.now() + 6000; lowered = -1; puncakRatio = 9; ratio = Math.min(maxRatio, 1.25); composer.setPixelRatio(luar());
  button.textContent = label; mapBusy = false;
  return true;
};
// gedung runtuh: debu tebal setinggi bangunan, dentum, getaran layar menurut jarak
const cityCollapse = (x, y, z, h, r) => {
  const away = camera.position.distanceTo(P.set(x, y + h * 0.3, z));
  const big = Math.min(1, h / 75);
  if (away < 900) for (let i = 0, n = Math.floor(18 + 70 * big); i < n; i++) { // letusan debu awal: cincin yang melebar di kaki gedung
    const a = Math.random() * 6.28, sp = rnd(3, 11 + h * 0.12);
    cdust.emit(P.set(x + Math.cos(a) * r * 0.7, y + rnd(0, 3), z + Math.sin(a) * r * 0.7), W.set(Math.cos(a) * sp, rnd(1, 4), Math.sin(a) * sp), rnd(4, 8), rnd(3, 7) * (0.5 + big), 0.55, y);
  }
  audio?.boom?.(away); shock = Math.min(1.2, shock + big * 80 / (60 + away * 3));
};
// selama runtuh: debu keluar dari kaki gedung dan dari garis patahan yang turun (dibatasi per frame agar ratusan gedung tidak membanjiri)
let dustBudget = 0;
const collapsing = ({ x, y, z, h, r, k, front, dt }) => {
  if (dustBudget <= 0) return;
  const dist = Math.hypot(camera.position.x - x, camera.position.z - z); if (dist > 900) return;
  const s = Math.min(2, 0.4 + h / 46), lod = dist < 260 ? 1 : 0.35;
  for (let n = Math.floor(dt * (30 + h * 1.7) * lod + Math.random()); n > 0 && dustBudget > 0; n--, dustBudget--) {
    const a = Math.random() * 6.28, sp = rnd(1.5, 6) * (0.6 + k * 0.6);
    cdust.emit(P.set(x + Math.cos(a) * r * rnd(0.4, 1), y + rnd(0, 2), z + Math.sin(a) * r * rnd(0.4, 1)), W.set(Math.cos(a) * sp, rnd(.5, 2.5), Math.sin(a) * sp), rnd(3.5, 7), rnd(2, 4.4) * s, 0.5, y);
    if (n % 2) cdust.emit(P.set(x + Math.cos(a) * r * rnd(0.2, 0.9), y + front, z + Math.sin(a) * r * rnd(0.2, 0.9)), W.set(Math.cos(a) * sp * 0.5, rnd(-1, 2), Math.sin(a) * sp * 0.5), rnd(2.5, 5), rnd(2.6, 5.5) * s, 0.55, y);
  }
};

// truk ditaruh di jalan terdekat dari tempat mulai yang dipilih, karakternya di tepi jalan itu menghadap ke tempatnya
const keTempatMulai = () => {
  dudukMulai = null; if (!tempatMulai) { Object.assign(car, city.spawn, { speed: 0 }); car.y = heightAt(car.x, car.z); placeDrone(); first = true; follow = car.heading; return; }
  const { wx, wz, U } = city.net, { net } = life, tx = wx((tempatMulai.px ?? tempatMulai.x) * U), tz = wz((tempatMulai.pz ?? tempatMulai.z) * U), d = net.dekat(tx, tz, r => r.k > 0 && r.k <= 6 && !r.tol && !r.dalam && !r.up, 3) ?? net.dekat(tx, tz, r => !r.up, 6); if (!d) return;
  const r = net.roads[d.id], p = net.sample(r, d.s, {}), sisi = (tx - p.x) * -p.dz + (tz - p.z) * p.dx > 0 ? 1 : -1; Object.assign(car, { x: p.x, z: p.z, heading: Math.atan2(p.dx, p.dz), speed: 0, vy: 0, airborne: false }); car.y = heightAt(car.x, car.z); placeDrone(); first = true; follow = car.heading;
  cari: for (const maju of [9, 14, -9, 20, -14, 26, -20]) { const q = net.sample(r, Math.max(1, Math.min(r.len - 1, d.s + maju)), {}); for (const lebar of [r.w / 2 + 1.4, r.w / 2 - 1.2, 0]) for (const k of [sisi, -sisi]) { const o = { x: q.x - q.dz * lebar * k, z: q.z + q.dx * lebar * k }; if (Math.hypot(o.x - car.x, o.z - car.z) > 5 && !city.resolve({ ...o }, 1.2) && waterAt(o.x, o.z) === -Infinity) { dudukMulai = [o.x, o.z, Math.atan2(tx - o.x, tz - o.z)]; break cari; } } }
};
{ const ul = mulaiEl.querySelector('.daftar'), cari = mulaiEl.querySelector('input'), tab = mulaiEl.querySelector('.tab'); let semua = null, saring = 'stasiun';
  const pilih = t => { tempatMulai = t; mulaiBaru = true; tombolMulai.textContent = 'Mulai di: ' + (t?.n ?? 'Monas'); mulaiEl.close(); }, isi = () => { const q = cari.value.trim(); for (const b of tab.children) b.setAttribute('aria-pressed', !q && b.dataset.j === saring); if (semua) tulisDaftar(ul, q ? cariTempat(semua, q, 0, 0, 80) : jenisTempat(semua, saring, 0, 0, 400), () => '', pilih); }; // urut dari Monas
  tab.innerHTML = TAB.map(([j, n]) => `<button type="button" data-j="${j}">${n}</button>`).join(''); tab.addEventListener('click', e => { const j = e.target.dataset?.j; if (j) { saring = j; cari.value = ''; isi(); } }); cari.addEventListener('input', isi);
  mulaiEl.addEventListener('click', e => { const a = e.target.dataset?.a; if (a === 'monas') pilih(null); else if (a === 'tutup' || e.target === mulaiEl) mulaiEl.close(); });
  tombolMulai.addEventListener('click', async () => { mulaiEl.showModal(); isi(); cari.focus(); if (semua) return; ul.textContent = 'Memuat daftar tempat…'; try { const [alamat, poi, kereta] = await muatAlamat('./assets/city/'), T = susunTitik(poi, kereta, PLACES.filter(p => !p.st)); semua = [...T, ...susunAlamat(alamat, T)]; isi(); } catch { ul.textContent = 'Daftar tempat gagal dimuat. Tutup lalu buka lagi.'; } }); }

// ---- menu pilih karakter (gaya referensi): pilih kartu, Mulai / klik dua kali / Enter masuk ke game; Esc atau tombol kiri atas kembali ----
const CHARS = [
  { id: 'truck', name: 'Truk Ural', level: 34, plus: 2, f: 'land', color: '#8a62d0' },
  { id: 'drone', name: 'Drone Elang', level: 33, plus: 1, f: 'air', color: '#3d8bd8' },
  { id: 'jaeger', name: 'Gipsy Danger', level: 33, plus: 1, f: 'mecha', color: '#e08a2c' },
  { id: 'goku', name: 'Goku', level: 34, plus: 2, f: 'land', color: '#e0612c' },
  { id: 'naruto', name: 'Naruto', level: 34, plus: 2, f: 'land', color: '#f08a24' },
  { id: 'thor', name: 'Thor', level: 35, plus: 2, f: 'air', color: '#3a6fd8', skins: [['thor', 'Marvel Rivals'], ['thor2', 'Stormbreaker']] },
  { id: 'ironman', name: 'Iron Man', level: 35, plus: 2, f: 'air', color: '#c8322a', skins: [['ironman', 'Mark VII'], ['ironman2', 'Mark 50']] }
];
const cardsEl = selectEl.querySelector('.cards'), backButton = document.getElementById('back');
cardsEl.innerHTML = CHARS.map(c => `<button type="button" class="card" data-id="${c.id}" data-f="${c.f}" aria-pressed="false"><img src="./assets/ui/${c.id}.webp" alt="" style="${c.fit ? `--fit: ${c.fit}; --fo: ${c.fo ?? '50% 100%'}` : ''}"><span class="band">— DIPILIH —</span><span class="foot"></span><span class="name">${c.name}</span><span class="stars">${POINTS[c.id] ? '★'.repeat(starsOf(POINTS[c.id])) + '☆'.repeat(7 - starsOf(POINTS[c.id])) : ''}</span><span class="meter" style="background: linear-gradient(90deg, ${c.color} 82%, #cfcfd4 82%)"></span></button>`).join('');
selectEl.querySelector('.sub b').textContent = CHARS.length; selectEl.querySelector('.sub small').textContent = '/' + CHARS.length;
let chosen = 'truck', deploying = false;
const charOf = id => CHARS.find(c => c.id === baseOf(id)), worn = Object.fromEntries(CHARS.map(c => [c.id, c.id])); // worn: model yang terakhir dipakai tiap karakter
// Iron Man dan Thor punya dua model: kartunya diklik, lalu modelnya dipilih di sini
const skinsEl = document.getElementById('skins');
const askSkin = id => { // memilih model langsung memulai permainan
  const c = charOf(id); skinsEl.querySelector('h2').textContent = `Pilih model ${c.name}`;
  skinsEl.querySelector('div').innerHTML = c.skins.map(([s, label]) => `<button type="button" class="card" data-skin="${s}" aria-pressed="${worn[c.id] === s}"><img src="./assets/ui/${s}.webp" alt=""><span class="foot"></span><span class="name">${label}</span></button>`).join('');
  const opened = performance.now(); skinsEl.onclick = e => { if (performance.now() - opened < 350) return; /* klik kedua dari klik dua kali pada kartunya */ const s = e.target.closest('[data-skin]')?.dataset.skin; if (s) { pick(s); skinsEl.close(); deploy(); } else if (e.target === skinsEl) skinsEl.close(); };
  skinsEl.showModal(); skinsEl.querySelector('[aria-pressed=true]').focus();
};
// layar memuat karakter di atas menu. Bilahnya mengikuti byte yang benar-benar terunduh, lalu tahap menyiapkan; tidak pernah mundur
const enterEl = document.getElementById('enter'), entering = { k: 0 };
const enterShow = (id, text) => { const c = charOf(id), img = enterEl.querySelector('img'); img.src = `./assets/ui/${id}.webp`; img.style.cssText = c.fit ? `--fit: ${c.fit}; --fo: ${c.fo ?? '50% 100%'}` : ''; enterEl.querySelector('h2').textContent = c.name; entering.k = 0; enterStep(text, 0.02); enterEl.hidden = false; enterEl.offsetWidth; enterEl.classList.add('on'); return new Promise(r => setTimeout(r, 240)); }; // tunggu sampai tampil: sesudah ini halaman bisa tertahan
// unduhan karakter/peta yang macet: 30 detik tanpa kemajuan = tawarkan muat ulang (room multiplayer ada di alamat, jadi ikut masuk lagi)
let stall = 0;
const enterStep = (text, k) => { const retry = enterEl.querySelector('.retry'); retry.hidden = true; clearTimeout(stall); stall = setTimeout(() => { retry.hidden = false; }, 30000); entering.k = Math.max(entering.k, k); enterEl.querySelector('.row span').textContent = text; enterEl.querySelector('.row b').textContent = Math.round(entering.k * 100) + '%'; enterEl.querySelector('.bar i').style.transform = `scaleX(${entering.k})`; };
const enterHide = () => { clearTimeout(stall); enterEl.classList.remove('on'); setTimeout(() => { if (!enterEl.classList.contains('on')) enterEl.hidden = true; }, 240); };
const drawPoints = p => { selectEl.querySelector('.points').innerHTML = p ? [['Nyawa', p.hp], ['Serangan', p.atk], ['Tahan pukulan', p.strike], ['Tahan tebasan', p.slash], ['Tahan jurus', p.special], ['Total poin', totalOf(p)]].map(([k, n]) => `<span>${k} <b>${n.toLocaleString('id-ID')}</b></span>`).join('') : ''; };
const pick = id => { const c = baseOf(id); chosen = id; worn[c] = id; drawPoints(POINTS[id]); for (const b of cardsEl.children) { b.setAttribute('aria-pressed', b.dataset.id === c); if (b.dataset.id === c) b.querySelector('img').src = `./assets/ui/${id}.webp`; } };
const current = () => jaeger?.active ? jaeger.id : piloting ? 'drone' : 'truck';
// kembali ke menu: dunia dipulihkan dan karakter dimatikan, supaya karakter apa pun bisa langsung dipilih (tidak tertahan karena sedang terbang/terpental)
const resetGame = () => {
  if (jaeger?.active) { jaeger.kill(); view.yaw = -0.32; follow = car.heading; first = true; jaegerButton.setAttribute('aria-pressed', false); document.body.classList.remove('jag'); }
  intro?.stop(); document.body.classList.remove('cine', 'film'); if (orbitWas !== null) { orbit = orbitWas; orbitWas = null; }
  audio?.duck(true); audio?.still(true); // di menu mesin truk diam; dinyalakan lagi hanya kalau truk yang dipilih
  weapons.clear();
  restoreWorld(true);
  tenseCur = tenseHandle = null; tenseWas = new Set();
  audio?.stopAll(); audio?.dim(1); // ekor suara karakter dan bencana tidak ikut ke menu
};
const canPick = c => !multi || !!HUMANOIDS[c.id]; // truk dan drone hanya untuk Free Play
let filter = 'all';
const drawCards = () => {
  for (const c of cardsEl.children) c.hidden = !canPick(CHARS.find(x => x.id === c.dataset.id)) || (filter !== 'all' && c.dataset.f !== filter);
  const n = CHARS.filter(canPick).length; selectEl.querySelector('.sub b').textContent = n; selectEl.querySelector('.sub small').textContent = '/' + n;
  if (!canPick(charOf(chosen))) pick('goku');
};
const openSelect = () => { endBout(); const was = current(); resetGame(); mapChoice = mapId; syncMapButtons(); pick(was); drawCards(); selectEl.hidden = false; backButton.hidden = true; for (const k in input) input[k] = false; drawRoom(); };
const deploy = async () => {
  if (deploying || document.getElementById('deploy').disabled) return;
  if (mapChoice !== mapId || (HUMANOIDS[chosen] && !fighters[chosen]?.warmed)) await enterShow(chosen, 'MENYIAPKAN');
  try { await deployNow(); if (selectEl.hidden) { enterStep('MASUK KE DUNIA', 0.95); for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r)); enterStep('SIAP', 1); } /* gambar pertama sudah benar-benar tampil */ } finally { enterHide(); }
};
const TEKS_EFEK = 'MENYIAPKAN EFEK · LAMA HANYA PERTAMA KALI';
const deployNow = async () => {
  if (deploying) return;
  const id = chosen; // pilihan bisa berubah selama model dimuat
  wake();
  if (mapChoice !== mapId) { deploying = true; const ok = await setMap(mapChoice); deploying = false; if (!ok) return; mulaiBaru = !!tempatMulai; }
  if (mulaiBaru && mapId === 'city' && !multi) { mulaiBaru = false; keTempatMulai(); }
  if (HUMANOIDS[id]) {
    for (const n of ['kiBurst', 'kiLoop', ...(multi ? ['powerup'] : [])]) audio.preload(n); // charge, super dash, adu jurus: siap sebelum pertama dipakai
    if (jaeger?.active && jaeger.id !== id) { await toggleJaeger(); if (jaeger.active) return; } // sedang terbang/terpental: belum bisa ditinggal
    if (!fighters[id]) { // dimuat saat pertama dipilih
      const button = document.getElementById('deploy'); deploying = true; button.textContent = '◈ Memuat…';
      const got = {}, from = entering.k, files = id === 'naruto' ? 4 : baseOf(id) === 'ironman' && !intro ? 2 : 1; // tiap berkas menyumbang menurut byte-nya; ukuran total dibaca dari server
      const f = await makeFighter(id, (name, e) => { got[name] = [e.loaded, e.total || Math.max(e.loaded * 1.5, 12e6)]; const all = Object.values(got), k = all.reduce((s, [a]) => s + a, 0) / all.reduce((s, [, b]) => s + b, 0) * all.length / files; enterStep('MEMUAT MODEL', from + (0.8 - from) * k); });
      enterStep(TEKS_EFEK, 0.8); await new Promise(r => setTimeout(r, 60));
      useLightsOf(f); // susunan lampu sama seperti saat dimainkan, baru dipanaskan: shader yang dikompilasi langsung terpakai
      if (f) siapkanKota(); await life?.rail?.siapDalam?.(); await f?.warm(renderer, scene, camera, k => enterStep(TEKS_EFEK, 0.8 + 0.15 * k)).catch(() => {}); if (f) f.warmed = true; enterStep('MASUK KE DUNIA', 0.95);
      deploying = false; button.textContent = f ? '◈ Mulai' : '◈ Unduhan gagal · tekan lagi';
    }
    if (!fighters[id]) return; // gagal dimuat: tetap di menu
    useLightsOf(fighters[id]); siapkanKota();
    if (!fighters[id].warmed) { enterStep(TEKS_EFEK, 0.8); fighters[id].warmed = true; await fighters[id].warm(renderer, scene, camera, k => enterStep(TEKS_EFEK, 0.8 + 0.15 * k)).catch(() => {}); enterStep('MASUK KE DUNIA', 0.95); } // pemanasan ulang sekali: objek yang dimuat setelah pemanasan awal (Zeus, patung) ikut dikompilasi
    jaeger = fighters[id];
    { const b = document.querySelector('#jfly .three'); b.hidden = !HUMANOIDS[id].skill3; for (const m of document.querySelectorAll('#jfly .mj')) m.hidden = !jaeger.hammer; b.querySelector('span').textContent = HUMANOIDS[id].skill3 ?? ''; document.querySelector('#jfly .four').hidden = !HUMANOIDS[id].skill4; }
    document.querySelector('#jfly .two span').textContent = HUMANOIDS[id].skill2 ?? 'Super Saiyan';
    if (baseOf(id) === 'ironman' && intro && !multi && !calm) await audio?.preload('entrance'); // musik pembukaannya harus siap sebelum adegan mulai
    if (baseOf(id) === 'ironman') for (const n of ['repulsorShot', 'unibeam', 'unibeamHold', 'ironStep']) audio?.preload(n);
    if (baseOf(id) === 'thor') for (const n of ['odin', 'mjolnir', 'hum', 'peal', 'bigThunder', 'clap', 'allfather']) audio?.preload(n); // palu, guntur, dan lagu Thor
    if (id === 'naruto') for (const n of ['powerup', 'puffKurama', 'tarengan', 'bijuuRasen', 'damaTembak', 'damaLedak', 'damaIsi', 'damaSinar', 'damaBumi', 'bijuBakar', 'bijuNyala', 'bijuJubah', 'kyuubiPendek', 'chouBijuu', 'bijuudamaTeriak', 'kuramaAuman', 'segel', 'jutsu', 'asap', 'kuchiyose', 'jubah', 'langkah', 'mampat', 'gemuruh', 'rasenganKlasik', 'rasenganHantam', 'rasenganMinato', 'fuuton', 'kyuubi', 'rasengan', 'rasenshuriken', 'shurikenBlast', 'kagebunshin', 'oodama']) audio?.preload(n);
    document.querySelector('#jfly .one span').textContent = HUMANOIDS[id].skill1 ?? 'Kamehameha'; // nama skill di tombol HP dan menu Ctrl
    if (!jaeger.active) await toggleJaeger();
    if (!jaeger.active) return;
    if (baseOf(id) === 'ironman' && intro && !multi && !calm) { orbitWas ??= orbit; orbit = intro.night; intro.start(jaeger); }
  }
  else {
    if (jaeger?.active) { await toggleJaeger(); if (jaeger.active) return; } // Gipsy sedang terbang/terpental: belum bisa ditinggal
    if ((id === 'drone') !== piloting) swap();
    if (mapId === 'city' && !duniaPanas) { duniaPanas = true; siapkanKota(); await life?.rail?.siapDalam?.(); await panaskanDunia(renderer, scene, camera, k => enterStep(TEKS_EFEK, .8 + .15 * k)).catch(e => console.warn('pemanasan kota gagal:', e)); } // karakter memanaskan dunia lewat warm() miliknya sendiri
  }
  hematkan(); segarkanSeragam(renderer, scene);
  selectEl.hidden = true; backButton.hidden = false; backButton.dataset.ready = '1';
  audio?.duck(current() !== 'truck'); audio?.still(false);
  warmUp();
};
const menuKey = e => {
  if (skinsEl.open || mulaiEl.open) return; // Esc, Tab, dan Enter ditangani dialognya sendiri
  const list = CHARS.filter(c => !cardsEl.querySelector(`[data-id="${c.id}"]`).hidden), i = list.findIndex(c => c.id === baseOf(chosen));
  if (e.target.closest?.('button:not(.card)') && (e.code === 'Enter' || e.code === 'Space')) return; // tombol yang sedang difokus bekerja sendiri
  if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (charOf(chosen).skins) askSkin(chosen); else deploy(); }
  else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { if (list.length) pick(worn[list[(i + (e.code === 'ArrowRight' ? 1 : list.length - 1) + list.length) % list.length].id]); }
  else if (e.code === 'Escape' && backButton.dataset.ready) { selectEl.hidden = true; backButton.hidden = false; audio?.duck(current() !== 'truck'); audio?.still(false); } // kembali ke game tanpa ganti karakter
};
cardsEl.addEventListener('click', e => { const c = e.target.closest('.card'); if (!c) return; pick(worn[c.dataset.id]); if (charOf(chosen).skins) askSkin(chosen); });
cardsEl.addEventListener('dblclick', e => { if (e.target.closest('.card') && !charOf(chosen).skins) deploy(); });
document.getElementById('deploy').addEventListener('click', deploy);
for (const b of selectEl.querySelectorAll('.maps [data-map]')) b.addEventListener('click', () => { mapChoice = b.dataset.map; syncMapButtons(); });
document.getElementById('resetWorld').addEventListener('click', () => restoreWorld());
backButton.addEventListener('click', e => { openSelect(); e.currentTarget.blur(); });
for (const t of selectEl.querySelectorAll('nav button')) t.addEventListener('click', () => {
  for (const u of selectEl.querySelectorAll('nav button')) u.setAttribute('aria-pressed', u === t);
  filter = t.dataset.f; drawCards();
});
// menu skill: selalu tampil selama memakai karakter, redup; menyala saat Ctrl ditahan, lalu tekan angkanya
const skillsEl = document.getElementById('skills');
// UI disembunyikan selama kamera jurus tampil, dan muncul lagi saat jurus selesai atau kamera sudah 1 detik kembali ke pemain (jeda supaya tidak berkedip di antara dua gambar). Adu jurus punya layarnya sendiri
let cine = false, filmed = -9;
const film = moved => {
  const skill = jaeger?.active ? jaeger.skill : null, id = skill ? jaeger.director?.id ?? null : null;
  if (skill && (id !== null || (skill.busy && moved))) filmed = time;
  cine = !!skill && !bout && (id !== null || (!!skill.busy && time >= filmed && time - filmed < 1));
  document.body.classList.toggle('cine', cine); document.body.classList.toggle('film', !!intro?.active);
  document.body.classList.toggle('aiming', cine && (id?.endsWith('aim!') || (id === null && !skill.active?.setForm)));
};
let ctrlHeld = false, skillsHtml = '';
const drawSkills = () => {
  const on = !!jaeger?.active && selectEl.hidden, ready = on && !jaeger.skill?.busy && (jaeger.mode === 'stand' || jaeger.mode === 'fly');
  skillsEl.classList.toggle('on', on); skillsEl.classList.toggle('armed', ready && ctrlHeld);
  if (!on) return;
  const who = HUMANOIDS[jaeger.id], gold = !!jaeger.gold, list = jaeger.ride ? [['1', 'Kurama Odama Rasengan', '#2f7de1'], ['2', gold ? who.rideGold2 : 'Kurama Rasen\u00ADshuriken', '#17b3c8'], ['3', 'Bijuu\u00ADdama Rasen\u00ADshuriken', '#6a3fe0'], ['4', 'Bijuu\u00ADdama', '#8a1fb8'], ['5', 'Kurama pulang', '#d9541e']] : [['1', (gold ? who?.gold1 : null) ?? who?.skill1 ?? 'Kamehameha', '#2f7de1'], ['2', jaeger.skill?.list[1]?.blue ? 'Kembali normal' : (gold ? who?.gold2 : null) ?? who?.skill2 ?? 'Super Saiyan Blue', '#17b3c8'], ...(who?.skill3 ? [['3', jaeger.skill?.list[2]?.gold ? 'Kembali normal' : who.skill3, '#e0a41a']] : []), ...(who?.skill4 ? [['4', jaeger.skill?.list[3]?.ultra ? 'Kembali normal' : who.skill4, '#d9541e']] : [])];
  const html = `<small>${jaeger.hammer ? jaeger.hammer.away ? 'Klik kanan: panggil Mjolnir' : 'Tahan Shift + klik: putar & lempar' : ''}</small>${jaeger.hammer && !jaeger.hammer.away ? '<small>Tahan Shift + klik kanan: tarik petir</small>' : ''}<small>Shift: dash · Shift + Spasi: super dash</small><small>Tahan Ctrl + angka</small>` + list.map(([k, n, c]) => { const cost = Math.min(...jaeger.skill.list.filter(s => s.key.code === 'Digit' + k && !(jaeger.ride && (s.setForm || s.free))) /* di atas Kurama, ubah wujud dan summon tidak berlaku: harga 0-nya jangan menyalakan label */.map(price)); return `<div${jaeger.energy < cost ? ' class="poor"' : ''}><b style="background: ${c}">${k}</b>${n}</div>`; }).join('') + (jaeger.ride ? '' : `<div><b class="key">${jaeger.mode === 'fly' ? '2× Spasi' : 'Spasi'}</b>Charge</div>`); // di udara: ketuk lalu tahan
  if (html !== skillsHtml) {
    skillsEl.innerHTML = skillsHtml = html;
    ['one', 'two', 'three', 'four'].forEach((c, i) => { const b = document.querySelector('#jfly .' + c), item = list.find(([k]) => k === String(i + 1)); b.style.visibility = item ? '' : 'hidden'; if (item) b.querySelector('span').textContent = item[1]; });
    { const b = document.querySelector('#jfly .five'), item = list.find(([k]) => k === '5'); b.hidden = !item; if (item) b.querySelector('span').textContent = item[1]; } // tombol HP ikut berganti ("Kembali normal")
    if (jaeger.hammer) document.querySelector('#jfly .mj').textContent = jaeger.hammer.away ? 'Panggil Palu' : 'Putar Palu';
  }
};
addEventListener('keydown', e => { if (e.key === 'Control') ctrlHeld = true; });
addEventListener('keyup', e => { if (e.key === 'Control') ctrlHeld = false; });
addEventListener('blur', () => { ctrlHeld = false; });
loading('Siap', 1);
// ---- menu mode: Free Play atau Multiplayer (buat atau join room). Tautan ?room=KODE langsung masuk ke room-nya
const roomEl = document.getElementById('room'), roomsEl = modeEl.querySelector('.rooms'), errEl = modeEl.querySelector('.err'), codeEl = document.getElementById('roomCode');
const cleanCode = text => String(text ?? '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
const el = id => document.getElementById(id), listEl = el('roomList'), noteEl = el('roomNote'), makePass = el('makePass'), joinPass = el('joinPass'), usePass = el('usePass');
let rooms = [], lobby = null, noteTimer = 0; // lobby: promise sambungan ke daftar room
const setLobby = on => {
  if (on === !!lobby) return;
  if (!on) { lobby.then(l => l?.leave()); lobby = null; rooms = []; drawRooms(); return; }
  const mine = lobby = openLobby({ maps: Object.keys(MAPS), mine: () => roomHost && roomCode ? { code: roomCode, map: meNow().map, locked: !!roomPass, players: 1 + (net?.list().length ?? 0) } : null, onList: r => { if (lobby === mine) { rooms = r; drawRooms(); } } })
    .catch(e => { console.warn('daftar room gagal:', e); noteEl.textContent = 'Daftar room tidak bisa dimuat. Kode room tetap bisa dipakai.'; if (lobby === mine) lobby = null; return null; });
};
const pickRoom = (code, locked) => { codeEl.value = code; joinPass.hidden = !locked; if (!locked) joinPass.value = ''; errEl.textContent = ''; drawRooms(); };
function drawRooms() {
  const picked = cleanCode(codeEl.value), focus = document.activeElement?.dataset?.code;
  listEl.replaceChildren(...rooms.map(r => { const li = document.createElement('li'), b = document.createElement('button'), code = document.createElement('b'), info = document.createElement('span'); b.type = 'button'; b.dataset.code = code.textContent = r.code; b.setAttribute('aria-pressed', r.code === picked); info.textContent = `${r.locked ? '🔒 ' : ''}${MAPS[r.map]} · ${r.players} pemain`; b.append(code, info); b.addEventListener('click', () => { pickRoom(r.code, r.locked); if (r.locked) joinPass.focus(); }); li.append(b); return li; }));
  if (focus) listEl.querySelector(`[data-code="${focus}"]`)?.focus(); // daftar digambar ulang: fokus keyboard tidak hilang
  if (roomCode && !roomHost && !roomPass && !withHost() && rooms.some(r => r.code === roomCode && r.locked)) { denied(roomCode, ''); return; }
  if (rooms.length) noteEl.textContent = rooms.length + ' room tersedia. Pilih salah satu.'; else noteEl.textContent = noteTimer ? 'Mencari room…' : 'Belum ada room yang dibuat.';
}
const showRooms = on => {
  roomsEl.hidden = !on; modeEl.querySelector('.pick').hidden = on; modeEl.querySelector('h2').textContent = on ? 'Multiplayer' : 'Pilih mode'; errEl.textContent = '';
  clearTimeout(noteTimer); noteTimer = on ? setTimeout(() => { noteTimer = 0; if (!rooms.length && lobby) drawRooms(); }, 9000) : 0; if (on && !rooms.length) noteEl.textContent = 'Mencari room…';
  setLobby(on); if (!on) pickRoom('', false);
  if (!modeEl.hidden && !handheld.matches) (on ? el('makeForm').querySelector('button') : modeEl.querySelector('.pick button')).focus();
};
const openMode = () => { leaveRoom(); audio?.still(true); selectEl.hidden = true; modeEl.hidden = false; showRooms(false); };
const enterMode = on => { multi = on; document.body.classList.toggle('vs', on); delete backButton.dataset.ready; modeEl.hidden = true; openSelect(); };
const enterRoom = (code, host, pass = '') => { startRoom(code, host, pass); enterMode(true); };
const denied = (code, pass) => { openMode(); showRooms(true); pickRoom(code, true); errEl.textContent = pass ? 'Password salah. Coba lagi.' : 'Room ini dikunci. Masukkan password-nya.'; joinPass.focus(); };
modeEl.querySelector('[data-mode=free]').addEventListener('click', () => enterMode(false));
modeEl.querySelector('[data-mode=multi]').addEventListener('click', () => showRooms(true));
modeEl.querySelector('.back').addEventListener('click', () => showRooms(false));
usePass.addEventListener('change', () => { makePass.hidden = !usePass.checked; if (usePass.checked) makePass.focus(); });
codeEl.addEventListener('input', () => { const r = rooms.find(r => r.code === cleanCode(codeEl.value)); joinPass.hidden = !r?.locked; drawRooms(); });
el('makeForm').addEventListener('submit', e => {
  e.preventDefault(); const pass = usePass.checked ? makePass.value.trim() : '';
  if (usePass.checked && !pass) { errEl.textContent = 'Isi password-nya, atau matikan "Pakai password".'; makePass.focus(); return; }
  enterRoom(Array.from(crypto.getRandomValues(new Uint8Array(5)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join(''), true, pass);
});
el('joinForm').addEventListener('submit', e => {
  e.preventDefault(); const code = cleanCode(codeEl.value), pass = joinPass.hidden ? '' : joinPass.value.trim();
  if (code.length < 3) { errEl.textContent = 'Pilih room dari daftar, atau tulis kodenya.'; codeEl.focus(); return; }
  if (!joinPass.hidden && !pass) { errEl.textContent = 'Room ini dikunci. Masukkan password-nya.'; joinPass.focus(); return; }
  enterRoom(code, false, pass);
});
document.getElementById('toMode').addEventListener('click', openMode);
roomEl.querySelector('button').addEventListener('click', async e => { const b = e.currentTarget, link = `${location.origin}${location.pathname}?room=${roomCode}`; try { await navigator.clipboard.writeText(link); b.textContent = 'Tersalin ✓'; } catch { prompt('Salin tautan ini:', link); } setTimeout(() => { b.textContent = 'Salin tautan'; }, 1600); });
setTimeout(() => { load.remove(); const code = cleanCode(new URLSearchParams(location.search).get('room')); const last = JSON.parse(sessionStorage.getItem('room') ?? 'null'), same = last?.code === code; if (code.length >= 3) enterRoom(code, same && last.host, same ? last.pass : ''); else openMode(); }, 450);

const muteButton = document.getElementById('mute');
if (handheld.matches) selectEl.querySelector('.hint').textContent = 'KETUK KARTU UNTUK MEMILIH · KETUK MULAI UNTUK MASUK';
if (handheld.matches) { jaegerButton.textContent = '🤖'; jaegerButton.setAttribute('aria-label', 'Gipsy Danger'); swapButton.textContent = '🛸'; muteButton.textContent = '⚙'; swapButton.setAttribute('aria-label', 'Ganti truk/drone'); muteButton.setAttribute('aria-label', 'Suara'); }
const settingEl = document.getElementById('setting'), volEl = document.getElementById('settingV'); let bisu = false; try { volEl.value = localStorage.getItem('volume') ?? 100; } catch { volEl.value = 100; }
const PILIHAN = { resolusi: RESOLUSI, kota: KEPADATAN, tekstur: TEKSTUR, grafik: TINGKAT, cuaca: CUACA, waktu: WAKTU }, pilihanKini = p => p === 'grafik' ? Q.id : p === 'cuaca' || p === 'waktu' ? SETEL[p] : Q[p], ketSetting = settingEl.querySelector('.ket'); settingEl.querySelector('.efek').innerHTML = Object.entries(BAGIAN).map(([judul, isi]) => `<fieldset><legend>${judul}</legend>${isi.split(' ').map(k => `<label><input type="checkbox" data-e="${k}">${EFEK[k][0]}</label>`).join('')}</fieldset>`).join(''); settingEl.querySelector('.geser').innerHTML = Object.entries(GESERAN).map(([k, [nama, a, , b, s]]) => `<label for="geser-${k}">${nama}</label><input id="geser-${k}" type="range" data-s="${k}" min="${a}" max="${b}" step="${s}"><output for="geser-${k}"></output>`).join('');
const gambarSetting = () => { for (const [p, D] of Object.entries(PILIHAN)) { const kini = pilihanKini(p), ids = Object.keys(D), el = settingEl.querySelector(`[data-p=${p}]`); el.querySelector('output').textContent = D[kini].nama + (p === 'grafik' && Q.beda.length ? ' · diubah' : ''); el.querySelector('[data-g="-1"]').disabled = kini === ids[0]; el.querySelector('[data-g="1"]').disabled = kini === ids.at(-1); } for (const el of settingEl.querySelectorAll('[data-e]')) { el.checked = Q[el.dataset.e]; if (MATI.includes(el.dataset.e)) el.disabled = true; } const balik = settingEl.querySelector('.kembali'); balik.hidden = !Q.beda.length; balik.textContent = `Kembalikan ke ${TINGKAT[Q.id].nama}`; for (const el of settingEl.querySelectorAll('[data-s]')) { el.value = SETEL[el.dataset.s]; el.nextElementSibling.textContent = SETEL[el.dataset.s] + GESERAN[el.dataset.s][5]; } settingEl.querySelector('.volume').textContent = bisu ? 'mati' : volEl.value + '%'; settingEl.querySelector('.bisu').textContent = bisu ? 'Nyalakan (N)' : 'Matikan (N)'; };
const toggleSound = () => { wake(); bisu = audio.toggle(); muteButton.textContent = handheld.matches ? (bisu ? '🔇' : '⚙') : bisu ? '⚙ Setting · suara mati' : '⚙ Setting'; gambarSetting(); };
const fpsEl = settingEl.querySelector('.fps b'); let gambarFps = 0, sejakFps = 0;
const bukaSetting = e => { e?.currentTarget.blur(); gambarSetting(); jelaskan(); for (const k in input) input[k] = false; settingEl.showModal(); };
muteButton.addEventListener('click', bukaSetting); document.getElementById('settingMenu').addEventListener('click', bukaSetting);
const terapkan = (id, ubah, fokus) => { ketSetting.textContent = 'Menerapkan… gambar bisa berhenti beberapa detik.'; requestAnimationFrame(() => setTimeout(() => { pasangKualitas(id, ubah); requestAnimationFrame(() => setTimeout(() => { for (const p of [...renderer.info.programs]) p.getUniforms(); gambarSetting(); jelaskan(fokus); if (fokus.disabled) fokus.parentElement.querySelector('button:enabled')?.focus(); }, 0)); }, 30)); }; // MSAA yang berubah membuat GPU menyusun ulang semua bahan
const jelaskan = el => { const e = el?.closest?.('label')?.querySelector('[data-e]')?.dataset.e, p = el?.closest?.('[data-p]')?.dataset.p; ketSetting.textContent = e ? EFEK[e][1] + (MATI.includes(e) ? ' Dikunci di HP supaya tidak kehabisan memori.' : '') : p === 'resolusi' ? 'Seberapa tajam seluruh gambar. Paling berpengaruh ke kelancaran.' : p === 'kota' ? 'Seberapa jauh kota terlihat, serapat apa pohon dan rumput, seramai apa jalan, dan setajam apa bayangan.' : p === 'tekstur' ? 'Seberapa tajam gambar aspal, tembok, dan baju saat dilihat dari dekat.' : p === 'cuaca' ? 'Hujan membasahi jalan dalam beberapa detik; sesudah reda, jalan mengering sekitar satu menit.' : p === 'waktu' ? (multi ? 'Di mode bersama, jam langit mengikuti semua pemain; pilihan ini berlaku saat bermain sendiri.' : 'Pilih jam yang ditahan, atau biarkan berjalan: satu hari penuh enam menit.') : TINGKAT[Q.id].ket; };
for (const t of ['pointerover', 'focusin']) settingEl.addEventListener(t, e => { if (e.target.closest('label, [data-p]')) jelaskan(e.target); });
settingEl.addEventListener('change', e => { const k = e.target.dataset.e; if (k) terapkan(Q.id, { ...Q.ubah, [k]: e.target.checked }, e.target); });
settingEl.addEventListener('click', e => { const g = +e.target.dataset?.g, p = e.target.closest('[data-p]')?.dataset.p; if (g) { const ids = Object.keys(PILIHAN[p]), id = ids[ids.indexOf(pilihanKini(p)) + g]; if (id) p === 'cuaca' || p === 'waktu' ? (aturSetel(p, id), gambarSetting(), jelaskan(e.target)) : p === 'grafik' ? terapkan(id, {}, e.target) : terapkan(Q.id, { ...Q.ubah, [p]: id }, e.target); } /* tingkat baru membawa centang bawaannya */ else if (e.target.closest('.kembali')) terapkan(Q.id, {}, settingEl.querySelector('[data-p=grafik] button:enabled')); else if (e.target.closest('.asal')) { for (const k in GESERAN) aturSetel(k, GESERAN[k][2]); gambarSetting(); } else if (e.target.closest('.bisu')) toggleSound(); else if (e.target === settingEl || e.target.closest('.tutup')) settingEl.close(); });
settingEl.addEventListener('keydown', e => { if (e.code !== 'KeyN') e.stopPropagation(); }); // tombol permainan diam selama Setting terbuka
settingEl.addEventListener('input', e => { const k = e.target.dataset.s; if (k) { aturSetel(k, +e.target.value); gambarSetting(); } });
volEl.addEventListener('input', () => { wake(); audio.volume(volEl.value / 100); try { localStorage.setItem('volume', volEl.value); } catch { /* mode privat */ } gambarSetting(); });
addEventListener('keydown', e => { if (e.repeat || e.target.matches?.('input')) return; if (e.code === 'KeyN') toggleSound(); if (!peta || mapId !== 'city' || !selectEl.hidden || !modeEl.hidden) return; if (e.code === 'KeyM') { e.preventDefault(); /* hurufnya jangan ikut tertulis di kotak cari */ for (const k in input) input[k] = false; peta.buka(); } if (e.code === 'KeyT') { if (!peta.tujuan) peta.kabar('Belum ada tujuan', 'Buka peta (M), lalu klik kanan untuk memilih'); else peta.setAuto(!peta.auto); } });
window.sound = () => audio?.state();

const resize = () => {
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  sunPass.uniforms.aspect.value = camera.aspect;
};
addEventListener('resize', resize);
resize();
const layarHdr = new LayarHdr(renderer); if (!bisaHdr()) { const c = settingEl.querySelector('[data-e=hdr]'); c.disabled = true; EFEK.hdr[1] = 'Layar atau browser ini belum mendukung.'; }
saat(q => { layarHdr.atur(!!q.hdr).then(() => { WARNA.uHdr.value = layarHdr.on ? .9 : 0; }); }); // terang hingga ±4 kali putih biasa
saat(q => { // ganti kualitas saat bermain: hanya yang berubah yang disusun ulang
  maxRatio = Math.min(devicePixelRatio, q.ratio); ratio = Math.min(maxRatio, Math.max(q.min, 1.25)); lowered = -1; puncakRatio = 9; laggy = 0; settle = performance.now() + 4000; cahaya.on = q.cahaya; cahaya.uniforms.kuatAO.value = +q.ao; WARNA.uRona.value = q.warna ? .9 : 0; WARNA.uTepi.value = q.tepi ? .022 : 0; WARNA.uSilau.value = q.silau ? .16 : 0; cahaya.gi = q.gi; cahaya.kabut = q.kabut; ALAM.value.z = q.mikro ? .85 : 0; GARIS.value = +q.garis; RELIEF.value = +q.relief; outputPass.uniforms.uTajam.value = q.aa ? .8 : .35; /* gambar yang ditumpuk lebih lembut */
  if (sceneRT.samples !== q.msaa) { sceneRT.samples = q.msaa; sceneRT.dispose(); } if (sun.shadow.mapSize.x !== q.bayang) { sun.shadow.mapSize.set(q.bayang, q.bayang); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  renderer.setPixelRatio(Math.max(maxRatio, Math.min(devicePixelRatio, 1))); composer.setPixelRatio(luar()); resize();
});

// udara dan permukaan: basah, awan, lampu malam, pantulan sekitar, warna. Dipanggil tiap frame sebelum digambar
const warnaRuang = new THREE.Color(), terangAwan = { matahari: new THREE.Color(), langit: new THREE.Color(), tanah: new THREE.Color(), arah: new THREE.Vector3() }, tambahSorot = (calon, x, z) => { calon.push(...LAMPU_DEPAN); if (mapId === 'city') { toko?.lampu(calon, x, z); life?.etle.lampu(calon); } }, titikProbe = new THREE.Vector3(), bahanKu = { dari: null, isi: [] }; let basah = 0;
const fokusLalu = new THREE.Vector3(); const kamKaca = new THREE.Vector3(); let lajuFokus = 0, giliranKaca = false; // m/dtk: melaju kencang, pantulan bodi cukup gedung dan jalannya
const aturAlam = (dt, focus, luarRuang, inCity, siang) => {
  lajuFokus += (Math.min(400, fokusLalu.distanceTo(focus) / Math.max(dt, .004)) - lajuFokus) * Math.min(1, dt * 4); fokusLalu.copy(focus);
  const hujan = luarRuang ? weather.intensity : 0, mendung = SETEL.cuaca === 'awan' ? .74 : SETEL.cuaca === 'cerah' ? .2 : .36, A = ALAM.value; basah = Math.max(0, Math.min(1, basah + dt * (hujan > .05 ? hujan / 14 : SETEL.cuaca === 'auto' && luarRuang && siang < .45 ? (.88 - basah) / 14 : -1 / 70))); // basah dalam 14 detik, kering dalam sekitar satu menit; malam di cuaca biasa jalan masih basah sisa hujan sore (pilih Cerah untuk jalan kering)
  sun.intensity *= 1 - .6 * hujan; silau.u.ambang.value = 2.2 + 4 * siang; A.x = luarRuang ? basah : 0; A.y = hujan; A.w = +waterPass.kilap; KOTA.uWaktuK.value = time % 600;
  dinginkan(dt); aturLampu([city?.lampuDekat, tambahSorot].filter(f => f && luarRuang), focus.x, focus.z, 1 - THREE.MathUtils.smoothstep(siang, .32, .55), luarRuang ? Q.lampuN : 0);
  terangAwan.matahari.copy(sun.color).multiplyScalar(sun.intensity / Math.PI); terangAwan.langit.copy(ambient.color).multiplyScalar(ambient.intensity / Math.PI); terangAwan.tanah.copy(ambient.groundColor).multiplyScalar(ambient.intensity / Math.PI); terangAwan.arah.copy(sun.position).sub(sun.target.position).normalize();
  awan.update(renderer, dt, camera.position, terangAwan, THREE.MathUtils.lerp(mendung, .92, hujan), luarRuang ? Q.awanN : 0, luarRuang && Q.bawan ? .8 * siang : 0);
  ukur.tandai('Pantulan'); if (Q.probe && luarRuang) { titikProbe.set(focus.x, focus.y + 1.6, focus.z); probe.update(dt, titikProbe, siang + SUN_DIR.y * .5 + hujan * .2, [jaeger?.active ? jaeger.root : null], mapId === 'city' ? () => { const a = city.batasi(focus.x, focus.z, 200), b = landmarks.batasi(focus.x, focus.z, 260), c = lajuFokus > 14 && life.group.visible; if (c) life.group.visible = false; return () => { a(); b(); if (c) life.group.visible = true; }; } : undefined, lajuFokus > 14 ? 3.5 : 2); } const u = waterPass.uniforms; u.tProbe.value = probe.kubus; u.uProbe.value = Q.probe && luarRuang && probe.kubus ? probe.kuat : 0; u.langit.value = scene.environmentIntensity; u.tProbeL.value = probe.kubus && probe.lalu; u.uCampur.value = probe.campur; { const C = Q.cermin && u.uAlam.value.w > .5 && basah + +!!jaeger?.active > 0 && focus.y - heightAt(focus.x, focus.z) < 12; u.uCermin.value.set(C ? heightAt(focus.x, focus.z) + .035 : 0, +C); if (C) { cermin.update(renderer, scene, camera, UP3, u.uCermin.value.x, Math.ceil(sceneRT.width / 2), Math.ceil(sceneRT.height / 2)); u.tCermin.value = cermin.rt.texture; u.vpCermin.value.copy(cermin.vp); } }
  { const ada = Q.ngaca && luarRuang && mapId === 'city' && city; if (ada && --jedaKaca < 0) { jedaKaca = 8; camera.getWorldDirection(P); kacaBaru = city.kacaDekat(camera.position, P); } else if (!ada) kacaDepan = kacaBaru = null; const sama = kacaDepan && kacaBaru && kacaDepan.ax === kacaBaru.ax && kacaDepan.az === kacaBaru.az && kacaDepan.ex === kacaBaru.ex && kacaDepan.ez === kacaBaru.ez; nyalaKaca = Math.max(0, Math.min(1, nyalaKaca + (sama ? dt : -dt) * 3)); if (!sama && !nyalaKaca) kacaDepan = kacaBaru; if (sama) kacaDepan.D = kacaBaru.D; /* ganti dinding cermin: yang lama memudar dulu, jadi pantulan gedung tidak melompat saat menengok */ if (kacaDepan) kacaDepan.kuat = city.kuatKaca(kacaDepan, camera.position) * nyalaKaca;
    // digambar tiap frame selama kamera berpindah dekat dinding (di sana selang satu frame terlihat patah-patah); selebihnya selang satu frame, dan tiap empat frame di atas 45 m, karena gambarnya menempel ke dinding lewat matriksnya. shortcut: 65 m di sekitar kamera saja, yang lebih jauh dari peta tinggi kota di facade.js
    if (!(kacaDepan?.kuat > .01)) NGACA.uMir.value.w = 0; else if (shadeTurn && (kacaDepan.D < 45 || (giliranKaca = !giliranKaca)) || kacaDepan.D < 20 && lajuFokus < 14 && kamKaca.distanceTo(camera.position) > .02 || !NGACA.uMir.value.w) { kamKaca.copy(camera.position); const pulih = city.batasi(camera.position.x, camera.position.z, 65 - Math.max(0, Math.min(25, kacaDepan.D - 15))); ngaca(cerminKaca, renderer, scene, camera, kacaDepan, Math.ceil(sceneRT.width / 2), Math.ceil(sceneRT.height / 2), 110, [sky, rumput?.mesh]); pulih(); } }
  { const j = jaeger?.active ? jaeger : null; if (bahanKu.dari !== j) { bahanKu.isi.forEach(m => { m.envMap = null; }); bahanKu.dari = j; bahanKu.isi = []; j?.root?.traverse(o => { for (const m of [].concat(o.material ?? [])) if (m.isMeshStandardMaterial && !m.envMap && !bahanKu.isi.includes(m)) bahanKu.isi.push(m); }); } const e = u.uProbe.value > .5 ? probe.env?.texture ?? null : null; for (const m of bahanKu.isi) { m.envMap = e; m.envMapIntensity = scene.environmentIntensity; } } // zirah dan baju karakter memantulkan gedung di sekitarnya
  { const c = cahaya.uniforms, pagi = 1 - THREE.MathUtils.smoothstep(Math.abs(SUN_DIR.y - .06), .05, .4); c.rapat.value.set(luarRuang ? .00045 + .0009 * pagi + .0016 * hujan : 0, luarRuang && c.tPetaKabut.value ? .012 * Math.max(pagi, .35 * (1 - siang), .5 * hujan) : 0, luarRuang ? .0006 + .0008 * pagi + .002 * hujan : 0); c.lantai.value = luarRuang ? focus.y - 2 : 0; c.waktu.value = time % 3600; c.langitK.value.copy(ambient.color).multiplyScalar(ambient.intensity * .3); }
  if (luarRuang && inCity && ruang) ruang(camera.position, terangAwan.arah, warnaRuang.copy(sun.color).multiplyScalar(sun.intensity * siang)); else RUANG.uRuangH.value.w = RUANG.uRuangA.value.z = 0; if (!Q.sinar) RUANG.uRuangA.value.z = 0; cahaya.on = Q.cahaya || RUANG.uRuangA.value.z > 0;
  aturPanini(camera, Q.lengkung); aturNada(SUN_DIR.y, inCity ? siang : 1); suhu(SETEL.suhu, WARNA.uPutih.value); WARNA.uTerang.value = SETEL.terang / 100; WARNA.uKontras.value = SETEL.kontras / 100; WARNA.uJenuh.value = SETEL.jenuh / 100; };

const want = new THREE.Vector3(), look = new THREE.Vector3(), sunScreen = new THREE.Vector3(), camDir = new THREE.Vector3();
const muzzle = new THREE.Vector3(), P = new THREE.Vector3(), W = new THREE.Vector3(), rnd = THREE.MathUtils.randFloat;
const last = wheels.map(() => null);
const lean = { x: 0, z: 0 }, tumble = { t: 0, length: 1, turns: 0 }, push = { x: 0, z: 0 };
// terpental ledakan: truk dan drone jadi benda fisika yang berguling, Gipsy jadi ragdoll
const solid = (x, z) => Math.max(dasarDi(x, z) + quake.offset(x, z), waterAt(x, z) - 1.2);
const wreck = makeTumbler({ size: [1.25, 1.35, 3.6], lift: 1.5, groundAt: solid }), droneWreck = makeTumbler({ size: [1, 0.14, 0.45], lift: 0.1, groundAt: solid, bounce: 0.4 });
const waves = [], wreckQ = new THREE.Quaternion(), wreckE = new THREE.Euler(0, 0, 0, 'YXZ'), jagSubject = { get position() { return jaeger?.focus; } };
const headOff = new THREE.Vector3(), eyeAt = new THREE.Vector3(); let headWho = null;
let jagReach = 30, zoomK = 1, aimShift = 0; // aimShift = sudut kamera yang ditahan selama membidik
// dorongan menjauhi ledakan + naik + putaran menjungkir, makin dekat makin kuat (k 0..1)
const hurlBody = (body, object, at, velocity, x, z, k, lift) => {
  const dx = at.x - x, dz = at.z - z, r = Math.hypot(dx, dz) || 1, nx = dx / r, nz = dz / r, spin = (1.6 + 2.6 * k) * rnd(0.7, 1.3);
  body.hurl(object.position, object.quaternion, velocity, [nx * (9 + 26 * k), lift * (0.6 + 0.4 * k), nz * (9 + 26 * k)], [nz * spin + rnd(-1, 1), rnd(-1.5, 1.5), -nx * spin + rnd(-1, 1)]);
};
const hurlAll = (x, z, reached, power = 1, safe = false) => { // reached(titik) = jarak kalau gelombang baru saja melewatinya, selain itu 0
  let r = reached(car);
  if (r && r < 480) { const k = (1 - r / 480) * power; hurlBody(wreck, truck, car, [Math.sin(car.heading) * car.speed, Math.max(0, car.vy || 0), Math.cos(car.heading) * car.speed], x, z, k, 19); car.speed = 0; audio?.thud(16); }
  r = reached(d);
  if (r && r < 480) hurlBody(droneWreck, drone, d, [d.vx, d.vy, d.vz], x, z, (1 - r / 480) * power, 17);
  r = !safe && jaeger && jaeger.mode !== 'hidden' ? reached(jaeger) : 0;
  if (r && r < 480) jaeger.hurl(x, z, (1 - r / 480) * power);
};
const sway = { pitch: 0, pitchV: 0, roll: 0, rollV: 0 };
// ---- multiplayer P2P (net.js) ----
const versus = makeVersus(chargeEl, () => mash()), nameOf = id => charOf(id)?.name ?? '', MAPS = { desert: 'Gurun', city: 'Jakarta' };
let net = null, roomCode = '', roomHost = false, roomPass = '', roomState = '', ticket = 0; // ticket: nomor percobaan masuk; kabar dari percobaan lama diabaikan
const meNow = () => { const j = selectEl.hidden && modeEl.hidden && jaeger?.active ? jaeger : null, base = { id: null, map: selectEl.hidden ? mapId : mapChoice, host: roomHost, hp: vital.hp, downs: vital.downs }; return j ? { ...base, id: j.id, x: j.x, y: j.y, z: j.z, heading: j.heading, mode: j.mode, keys: packKeys(j.skill?.busy ? {} : j.input), energy: j.energy, tx: j.target.x, ty: j.target.y, tz: j.target.z, lock: !!j.prey, dash: !!j.rush, strain: !!j.strain, ride: j.ride?.S ?? 0, ready: coarse || !!(net && rivalNow() && net.foe(rivalNow().peer)?.model), form: formOf(j.skill), clash: j.skill?.active?.clash?.() ?? null } : base; };
// model lawan: karakter dan skill yang sama, tanpa kerusakan dan tanpa lampu (jumlah lampu tetap). HP: cukup penanda, demi memori
const rivals = {};
const spawnRival = async id => {
  if (coarse || rivals[id]?.busy) return null;
  const slot = rivals[id] ??= {}; slot.busy = true;
  try {
    if (!slot.model) { const before = sceneLights(); slot.model = await loadJaeger(HUMANOIDS[id].url, { scene, heightAt: (x, z) => dasarDi(x, z), waterAt, onAir: cebur, weapons, dust, boosters: !!HUMANOIDS[id].boosters, takeoff: HUMANOIDS[id].takeoff, moves: HUMANOIDS[id].moves, size: HUMANOIDS[id].size, build: HUMANOIDS[id].build, gaitStyle: HUMANOIDS[id].gait, toe: HUMANOIDS[id].toe, splay: HUMANOIDS[id].splay, ambientDust: () => mapId !== 'city', onCue: () => {} }); slot.model.id = id; slot.model.equip(await makeSkills(slot.model, id, rivalWorld)); for (const l of sceneLights()) if (!before.has(l)) l.removeFromParent(); }
    return slot.model;
  } catch (e) { console.warn('model lawan tidak dimuat:', e); slot.busy = false; return null; }
};
const rivalAct = (m, { i, what, arg }) => { // jurus lawan diputar di modelnya
  if (i < 0) { if (what === 'melee') m.melee(); else if (what === 'kill') m.skill.kill(); else if (what === 'recall') m.hammer?.recall(); else m.fire(P.copy(m.target).clone(), { foe: true }); return; }
  const s = m.skill?.list[i]; if (s?.key.code !== 'Dash' && s?.key.code !== 'Clash') s?.[what]?.(arg);
};
const hurt = (h, peer) => { // pemain ini kena serangan lawan
  if (!jaeger?.active || !selectEl.hidden || locked()) return;
  if (bout && !h.clash) return; // selama adu jurus hanya hasilnya yang melukai
  const busy = jaeger.skill?.active, casting = !!busy && !['Dash', 'Clash'].includes(busy.key.code), how = vital.take(h, peer, casting || h.clash); if (!how) return;
  if (how !== 'light') busy?.cancel?.(); // jurus atau charge yang sedang jalan batal
  versus.hurt(); audio?.thud(how === 'light' ? 6 : 16); shock = Math.max(shock, calm ? 0.1 : how === 'light' ? 0.6 : 2);
  if (how === 'light') jaeger.jolt(); else jaeger.hurl(h.x, h.z, how === 'ko' ? 0.8 : jaeger.ride ? 0.25 : THREE.MathUtils.clamp(h.dmg / 500, 0.2, 0.6));
  if (how === 'ko') versus.ko();
  net?.push(); drawVersus();
};
const foeChanged = (now, was) => {
  if (now.hp < was.hp) versus.hit();
  if (now.downs > was.downs) { versus.ko(); vital.won(); }
  drawVersus();
};
function newRound() { // sesudah K.O.: kembali ke tempat masing-masing dengan darah dan mana penuh
  for (const n of nukes) n.stop(); // langit merah rudal nuklir tidak terbawa ke ronde baru
  jaeger.kill(); net?.act([-1, 'kill']); const [x, z, a] = seatNow(); jaeger.enter(x, z, a);
  view.yaw = 0; follow = jaeger.heading; first = true; drawVersus();
}
const freeRival = m => { m.kill(); for (const slot of Object.values(rivals)) if (slot.model === m) slot.busy = false; };
const withHost = () => !!net?.list().some(f => f.host); // sudah bertemu pemilik room
function drawRoom() {
  roomEl.hidden = !multi; if (!multi) { document.getElementById('deploy').disabled = false; for (const b of selectEl.querySelectorAll('.maps button')) b.disabled = false; return; }
  const foes = net?.list() ?? [], f = foes[0], lead = roomHost ? null : foes.find(f => f.host);
  if (lead?.map && !selectEl.hidden) mapChoice = lead.map; // peta ditentukan pemilik ruangan
  if (!roomHost && withHost()) setLobby(false);
  const ready = roomHost || withHost(); if (!deploying) document.getElementById('deploy').disabled = !ready; // tamu belum tahu petanya sebelum bertemu pemilik room
  syncMapButtons(); for (const b of selectEl.querySelectorAll('.maps button')) b.disabled = !roomHost;
  roomEl.querySelector('b').textContent = (roomPass ? '🔒 ' : '') + roomCode; roomEl.classList.toggle('on', !!f && (roomHost || withHost()));
  roomEl.querySelector('span').textContent = roomState || (f && (roomHost || withHost()) ? `Terhubung dengan ${foes.length} pemain · ${f.id ? nameOf(f.id) + ' sudah masuk' : 'lawan sedang memilih karakter'}` : roomHost ? `Menunggu lawan… bagikan kode atau tautannya${roomPass ? ', dan password: ' + roomPass : ''}` : 'Mencari pemilik room… kalau lama, room-nya mungkin sudah ditutup');
}
const drawVersus = () => {
  if (!multi) return;
  const me = jaeger?.active ? jaeger.id : chosen, f = (net?.list() ?? []).find(f => f.id) ?? net?.list()[0];
  versus.me(me, nameOf(me), vital.hp / 1000); versus.score(f?.id ? [f.downs, vital.downs] : null); versus.foe(f && (f.id ?? ''), f ? f.id ? nameOf(f.id) + (f.map !== mapId ? ` · di peta ${MAPS[f.map]}` : '') : 'Memilih karakter…' : '', (f?.hp ?? 1000) / 1000, (f?.energy ?? 1000) / 1000);
};
// tamu yang sudah bermain ikut pindah kalau pemilik room mulai di peta lain: beda peta = tidak saling terlihat, hitungan tidak pernah jalan
const followHost = () => { const h = !roomHost && !deploying && selectEl.hidden && jaeger?.active && net?.list().find(f => f.host && f.id); if (h && h.map !== mapId) { openSelect(); deploy(); } };
setInterval(() => { drawVersus(); followHost(); }, 250);
const starter = makeStart(), locked = () => multi && starter.phase !== 'play';
let waited = 0, fightUntil = 0;
const rivalNow = () => (net?.list() ?? []).find(f => f.id && f.map === mapId);
const stepStart = dt => {
  if (!multi || !jaeger?.active) { starter.reset(); waited = 0; versus.count(''); return; }
  const f = rivalNow(); waited = f ? waited + dt : 0;
  const cue = starter.update(dt, !!f && (waited > 45 || (f.ready && (coarse || !!net.foe(f.peer)?.model)))); // 45 dtk: model lawan gagal dimuat pun pertandingan tetap jalan
  if (cue === '3') { newRound(); vital.hp = 1000; }
  if (cue) { versus.count(cue === 'fight' ? 'FIGHT!' : cue); if (cue === 'fight') { fightUntil = time + 1; audio?.play('voFight', { volume: 2 }); audio?.play('bassDrop', { volume: 1.2 }); } else audio?.play('vo' + cue, { volume: 2 }); }
  else if (starter.phase === 'wait') versus.count(f ? 'Lawan sedang bersiap…' : 'Menunggu lawan…', true);
  else if (starter.phase === 'play' && time > fightUntil) versus.count('');
};
const eyeSpace = new THREE.Vector3();
const pointFoe = () => {
  const f = multi && jaeger?.active ? rivalNow() : null, foe = f && net.foe(f.peer);
  if (!foe) return versus.arrow(null);
  eyeSpace.copy(foe.at).setY(foe.at.y + tallOf(f.id) / 2); const far = Math.round(Math.hypot(foe.at.x - jaeger.x, foe.at.z - jaeger.z));
  eyeSpace.applyMatrix4(camera.matrixWorldInverse);
  const at = edgeArrow(eyeSpace.x, eyeSpace.y, eyeSpace.z, Math.tan(camera.fov * Math.PI / 360), camera.aspect, innerWidth, innerHeight);
  versus.arrow(at && [...at, `${nameOf(f.id)} ${far} m`]);
};
function startRoom(code, host, pass) {
  leaveRoom(); const mine = ticket; roomCode = code; roomHost = host; roomPass = pass; roomState = 'Menghubungkan…'; setLobby(true); /* pemilik: supaya room-nya terlihat; tamu: memeriksa apakah room-nya ada dan dikunci, sampai bertemu pemiliknya */
  if (!host) setTimeout(() => { if (ticket === mine && !withHost() && rooms.some(r => r.code === code && r.locked)) denied(code, pass); }, 20000);
  sessionStorage.setItem('room', JSON.stringify({ code, host, pass })); /* muat ulang halaman: tetap di room yang sama */ versus.show(true);
  { const u = new URL(location.href); u.searchParams.set('room', code); history.replaceState(null, '', u); }
  joinRoom({ scene, room: code, password: pass, onDenied: () => { if (!host && ticket === mine && !withHost() /* sesama tamu yang salah password bisa saling bertemu: itu bukan room-nya */) denied(code, pass); }, tall: tallOf, act: rivalAct, onHit: hurt, onFoe: foeChanged, onClash: boutNews, ids: Object.keys(HUMANOIDS), maps: Object.keys(MAPS), names: Object.fromEntries(Object.keys(HUMANOIDS).map(id => [id, nameOf(id)])), local: meNow, spawn: spawnRival, free: freeRival, onChange: () => { drawRoom(); drawVersus(); } })
    .then(n => { if (ticket !== mine) { n.leave(); return; } net = n; roomState = ''; drawRoom(); })
    .catch(e => { console.warn('multiplayer gagal:', e); if (ticket === mine) { roomState = 'Gagal terhubung. Periksa internet, lalu kembali dan coba lagi.'; drawRoom(); } });
}
function leaveRoom() {
  endBout(); vital.reset(); ticket++; net?.leave(); net = null; roomCode = roomPass = roomState = ''; roomHost = false; setLobby(false); versus.show(false);
  const u = new URL(location.href); if (u.searchParams.has('room')) { u.searchParams.delete('room'); history.replaceState(null, '', u); }
}
let frameLast = 0;
const zeusCam = new THREE.Vector3(), zeusLook = new THREE.Vector3();
renderer.info.autoReset = false;
// petak jarak terdekat digambar dulu, di dalamnya menurut bahan (inti/hemat.js), lalu jalan (renderOrder 1), tanah (2), langit (10): piksel yang tertutup gedung tidak diwarnai percuma
renderer.setOpaqueSort(urutPadat(camera)); const hematkan = hematSeragam(renderer);
window.stats = () => ({ ...renderer.info.render, ratio });
const front = AXLES[0], rear = (AXLES[1] + AXLES[2]) / 2;
const badanDi = { x: 1e9, z: 1e9 }; let sempit = 1, congak = 0, plafon = 0, diAula_ = false, mepet = false, orbit = SKY_START, moonBack = 1, follow = 0, first = true, travelled = 0, time = 0, due = { drift: 0, motes: 0 };
if (DAY_RATE !== Math.PI * 2 / 360) window.__sky = { view, camera, moon, star, moonDisc, get follow() { return follow; }, hit: () => skyBody().hit() }; // hanya saat ?daySpeed= dipakai: untuk mencoba
renderer.setAnimationLoop(frameAt => { // cap waktu frame layar, bukan jam saat fungsi terpanggil: jarak antarframe rata, gerak tidak tersendat
  if ((!selectEl.hidden || !modeEl.hidden) && !load.isConnected) return; // menu terbuka: dunia di belakangnya tidak dihitung dan tidak digambar sama sekali
  const elapsed = frameLast ? Math.max(0, frameAt - frameLast) / 1000 : 0; frameLast = frameAt;
  dustBudget = 140; hematkan();
  slow = Math.max(0, slow - elapsed); // gerak lambat sesaat saat petir Zeus menghantam
  const pace = (slow > 0 ? 0.25 : 1) * SLOWMO, dt = Math.min(elapsed, 0.05) * pace;
  time += dt;
  ukur.tandai('Kota dan orang'); if (mapId === 'city') { { const f = jaeger?.active ? jaeger : piloting ? d : car, D = Math.hypot(f.x - badanDi.x, f.z - badanDi.z); if (D > 60) badan?.siap(f.x, f.z); badanDi.x = f.x; badanDi.z = f.z; badan?.update(f.x, f.z); } if (bawah?.aktif) { life.macet.set((6 + orbit * 12 / Math.PI) % 24); bawah.update(dt, camera.position, camera.getWorldDirection(soundDir), jaeger); } else { rusak.update(dt, camera.position.x, camera.position.z); city.update(dt, time, camera); if (naik?.aktif && (multi || !jaeger?.active)) lepasNaik(); naik?.update(dt, input); if (naik && document.body.classList.contains('naik') !== naik.aktif) document.body.classList.toggle('naik', naik.aktif); life.update(dt, camera, actorsNow(), (6 + orbit * 12 / Math.PI) % 24); { const t = life.etle.pemain(car.x, car.z, dt, !jaeger?.active && !piloting && !wreck.active); if (t) peta?.kabar(...t); } landmarks.update(dt, camera); weather.update(dt, camera, city.heightAt, SETEL.cuaca); toko?.update(dt, camera.position); hias?.update(dt, camera.position, camera.getWorldDirection(arahHias)), pagar?.update(dt, camera.position, arahHias), bawah?.gerbang?.update(camera.position); rumput?.update(camera.position); } tabrakKereta(dt); if (selectEl.hidden) urusKereta(dt); peta?.update(dt, selectEl.hidden && modeEl.hidden && !intro?.active); }
  ukur.tandai('Logika lain'); tanda.update(dt, camera, mapId === 'city' && life?.rail && jaeger?.active && !jaeger.ride && !naik?.aktif && !pindahan && selectEl.hidden && modeEl.hidden ? jaeger : null, daftarTanda);
  if (mapId === 'city') citySound.update(dt, audio, camera.position, camera.getWorldDirection(soundDir), SKY.day.value, nukes.some(n => n.active) || Object.values(disasters).some(d => d.age !== null) ? 0 : 1, bawah?.aktif ? bawah : null); else citySound?.stop();
  const jag = !!jaeger?.active;
  // adegan hujan petir (sampai Zeus selesai melempar) dan Abhaya Mudra: pemain hanya menonton
  const watching = (storm.age !== null && storm.age < ZEUS.gone + 2) || abhaya.age !== null;
  const ctl = watching || wreck.active || piloting || jaeger?.active || planet.broken ? {} : peta?.auto && keJalan ? kemudiKeJalan(dt) : input; // tanah sudah pecah: tidak bisa menyetir
  const before = car.speed, lalu = { x: car.x, z: car.z, heading: car.heading };
  if (wreck.active) car.speed = push.x = push.z = 0;
  if (autoV && (autoV.gone || autoV.state || wreck.active || jaeger?.active || piloting || !life.traffic.veh.includes(autoV))) peta.setAuto(false);
  if (autoV) Object.assign(car, { x: autoV.x, z: autoV.z, heading: autoV.yaw, speed: autoV.v }); else step(car, ctl, dt);
  car.x = THREE.MathUtils.clamp(car.x + push.x * dt, -LIMIT, LIMIT); // terdorong gelombang kejut
  car.z = THREE.MathUtils.clamp(car.z + push.z * dt, -LIMIT, LIMIT);
  if (mapId === 'city' && !wreck.active && !autoV) { // gedung menahan truk (juga saat melayang rendah); badannya diselesaikan sekaligus di inti/dorong.js supaya tidak bergetar atau terlempar
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading), bergerak = Math.hypot(car.x - lalu.x, car.z - lalu.z) > 1e-4;
    const kontak = (q, i) => { const atas = car.y > heightAt(q.x, q.z) + .8; badan?.dorong(q, 1.3, car.y, 2.4, .4); city.resolve(q, 1.35, car.airborne || atas ? car.y + 1.5 : undefined, atas && !car.airborne); if (!car.airborne && bergerak && !ctl.up && !ctl.down && !ctl.boost && Math.abs(car.speed) < 2) life.traffic.solid(q, 1.25, car.y); /* meluncur pelan: tertahan badan mobil; digas: mobilnya yang terdorong (hitBy). Truk yang diam tidak digeser lalu lintas */ };
    if (Math.abs(car.speed) > 2 && !car.airborne && life.hitBy(car.x + fx * 3.6, car.z + fz * 3.6, 1.6, fx * car.speed, fz * car.speed)) { car.speed *= 0.85; audio?.thud?.(2); } // menabrak mobil dan orang
    let g = geser(lalu, car, kontak, dt); const v = Math.abs(car.speed);
    if (g.kena && g.maju < .6 && v > 6) { const k = Math.sign(car.speed) * 3.6; if (v > 12) { city.damage(car.x, car.z, 8, .35); shock = Math.max(shock, .5); audio?.thud?.(4); } else audio?.thud?.(2); hempas(car.x + fx * k, car.z + fz * k, { tumbang: v > 12 ? 5 : 2.6, retak: 0 }); const h = geser(lalu, car, kontak, dt); if (h.maju > g.maju + .2) { g = h; car.speed *= .75; } } // tiang, pohon kecil, dan pagar tumbang dilindas; truk hanya melambat
    if (g.kena) { car.speed *= sisaLaju(g, dt); car.x = g.x; car.z = g.z; car.heading = g.heading; } // laju yang tersisa = gerak yang benar-benar terjadi
    if (trukMacet(car, (ctl.up || ctl.down) && !car.airborne, dt)) { const p = keLajur(car); if (p) { Object.assign(car, p, { speed: 0 }); injak.length = 0; } }
  }
  push.x *= Math.exp(-0.9 * dt); push.z *= Math.exp(-0.9 * dt);
  const boost = !!ctl.boost, thrust = boost && !!ctl.brake;
  const speed = Math.abs(car.speed), turn = (ctl.left ? 1 : 0) - (ctl.right ? 1 : 0);

  const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
  const h = (forward, side) => { const x = car.x + fx * forward + fz * side, z = car.z + fz * forward - fx * side; return (autoV ? heightAt(x, z) + autoV.deck : pijakBenda(x, z, car.y, .4)) + quake.offset(x, z); };
  // ban memanjat kanstin sepanjang jari-jarinya, bukan melompat dalam satu frame
  const roda = [h(front, 0), h(rear, 0), h(0, TRACK), h(0, -TRACK)].map((y, i) => { const d = y - (injak[i] ?? y), m = (Math.abs(car.speed) * .42 + .25) * dt; injak[i] = !(Math.abs(d) <= 1) || car.airborne || wreck.active ? y : injak[i] + THREE.MathUtils.clamp(d, -Math.max(m, Math.abs(d) - .16), Math.max(m, Math.abs(d) - .16)); if (i < 2 && Math.abs(d) > .1 && Math.abs(d) < .45 && !car.airborne && Math.abs(car.speed) > 1.5 && time - gelotak > .6) { gelotak = time; const v = Math.min(1, Math.abs(car.speed) / 14); sway.pitchV += (i ? 1 : -1) * Math.sign(d) * (.06 + .22 * v); audio?.thud(1 + 3 * v); } return injak[i]; });
  const [f, b, l, r] = roda;
  // banjir: truk mengapung dan berayun begitu airnya cukup dalam
  const ground = Math.max(b - rear * (f - b) / (front - rear), waterAt(car.x, car.z) - 1.15 + Math.sin(time * 2.1) * 0.12);
  const basah = ground < waterAt(car.x, car.z); if (basah && !car.airborne && car.y - ground > .7) { car.airborne = true; car.vy = 0; } // terjun dari tepi kali: jatuh, bukan melompat ke bawah dalam satu frame
  const impact = wreck.active ? 0 : fly(car, ctl, ground, dt); if (basah && impact > 1) tercebur(car.x, waterAt(car.x, car.z), car.z, 12000, impact, fx * car.speed, fz * car.speed);
  if (car.airborne && !wreck.active) { const w = waterAt(car.x, car.z); cebur.lewat(car, car.x, w, car.z, car.y - w, fx * car.speed, fz * car.speed, 4, dt); } // truk terbang rendah juga membelah air
  truck.position.set(car.x, car.y, car.z);
  if (wreck.active) { // terguling: posisi dan putaran sepenuhnya dari fisika, lalu tegak lagi mengikuti kontur tanah
    const slope = () => wreckQ.setFromEuler(wreckE.set(THREE.MathUtils.clamp(Math.atan2(b - f, front - rear), -0.6, 0.6), wreck.heading, THREE.MathUtils.clamp(Math.atan2(l - r, TRACK * 2), -0.6, 0.6)));
    wreck.update(dt, slope);
    truck.position.copy(wreck.position); truck.quaternion.copy(wreck.quaternion);
    Object.assign(car, { x: truck.position.x, y: truck.position.y, z: truck.position.z, heading: wreck.heading, vy: 0, airborne: wreck.active });
    follow += (car.heading - follow) - Math.atan2(Math.sin(car.heading - follow), Math.cos(car.heading - follow)); // kamera tidak ikut berputar penuh
    if (wreck.hit > 4) {
      audio?.thud(wreck.hit * 1.4); shock = Math.max(shock, calm ? 0.05 : wreck.hit * 0.05); sway.pitchV += rnd(-1, 1) * wreck.hit * 0.05; sway.rollV += rnd(-1, 1) * wreck.hit * 0.05;
      for (let n = 0; n < wreck.hit * 3; n++) { const a = Math.random() * 6.28, power = rnd(2, 3 + wreck.hit * 0.5); dust.emit(P.set(car.x + Math.cos(a) * rnd(0.5, 2.5), ground + 0.2, car.z + Math.sin(a) * rnd(0.5, 2.5)), W.set(Math.cos(a) * power, rnd(0.5, 3), Math.sin(a) * power), rnd(1.5, 3), rnd(0.8, 2), 0.45, ground); }
    }
  } else if (car.airborne) { // di udara: kemiringan mengikuti naik/turun, bukan kontur tanah
    const ease = 1 - Math.exp(-3 * dt); if (!Number.isFinite(lean.x + lean.z)) lean.x = lean.z = 0;
    lean.x += (-car.vy * 0.018 - lean.x) * ease;
    lean.z += (-turn * 0.18 - lean.z) * ease;
    tumble.t = Math.min(tumble.length, tumble.t + dt);
    const spin = tumble.turns * Math.PI * 2 * THREE.MathUtils.smoothstep(tumble.t, 0, tumble.length);
    truck.rotation.set(lean.x, car.heading, lean.z + spin);
    truck.position.y += 1.3 * (1 - Math.cos(spin)); // berguling pada titik beratnya, bukan pada ban
  } else {
    const redam = 1 - Math.exp(-10 * dt); if (!Number.isFinite(b + f + l + r)) lean.x = lean.z = 0; else { if (!Number.isFinite(lean.x + lean.z)) lean.x = lean.z = 0; /* selagi kota dimuat tinggi tanahnya sempat belum ada: jangan ikut tersimpan */ lean.x += (THREE.MathUtils.clamp(Math.atan2(b - f, front - rear), -0.6, 0.6) - lean.x) * redam; lean.z += (THREE.MathUtils.clamp(Math.atan2(l - r, TRACK * 2), -0.6, 0.6) - lean.z) * redam; } // suspensi meredam; jangan sampai berdiri di dalam retakan
    tumble.turns = 0;
    truck.rotation.set(lean.x, car.heading, lean.z);
  }
  if (impact > 2) { // mendarat: suspensi tertekan, debu meledak, bunyi gedebuk
    sway.pitchV += impact * 0.06;
    audio?.thud(impact);
    for (let n = 0; n < 120; n++) {
      const a = Math.random() * 6.28, power = rnd(3, 4 + impact * 0.6);
      P.set(car.x + Math.cos(a) * rnd(0.5, 2.5), ground + 0.2, car.z + Math.sin(a) * rnd(0.5, 2.5));
      dust.emit(P, W.set(Math.cos(a) * power, rnd(0.5, 3), Math.sin(a) * power), rnd(1.5, 3), rnd(0.8, 1.6), 0.45, ground);
    }
  }
  flames.forEach((m, i) => {
    m.visible = i < 2 ? boost : thrust;
    m.scale.set(1, rnd(0.7, 1.25), 1);
  });

  // suspensi: bodi mendongak saat gas, miring saat belok
  const accel = THREE.MathUtils.clamp((car.speed - before) / Math.max(dt, 1e-4), -14, 32); // benturan tidak menyentak suspensi berkali lipat
  sway.pitchV += (-40 * (sway.pitch + accel * 0.004) - 7 * sway.pitchV) * dt;
  sway.rollV += (-35 * (sway.roll - turn * car.speed * 0.0032) - 6 * sway.rollV) * dt;
  sway.pitch += sway.pitchV * dt;
  sway.roll += sway.rollV * dt;
  body.rotation.set(sway.pitch, 0, sway.roll);
  body.position.y = Math.sin(time * 17) * 0.004 * (1 + speed * 0.25);
  truck.updateMatrixWorld();

  // planet hancur: truk ikut terbang bersama bongkahan di bawahnya (fungsi waktu, jadi bisa kembali)
  const flying = planet.lift(car.x, car.z, W);
  truck.scale.setScalar(planet.shrink());
  if (flying) { truck.position.add(W); truck.rotation.x += flying * 0.22; truck.rotation.z += flying * 0.3; truck.updateMatrixWorld(); }

  travelled += speed * dt;
  const stamp = travelled > 0.5;
  wheels.forEach((w, i) => {
    if (w.front) w.pivot.rotation.y += (turn * 0.45 - w.pivot.rotation.y) * Math.min(1, 8 * dt);
    w.spin.rotation.x += car.speed * dt / WHEEL_R;
    if (car.airborne || planet.broken) { last[i] = null; return; }
    w.pivot.getWorldPosition(P);
    const ground = dasarDi(P.x, P.z) + quake.offset(P.x, P.z);
    P.y = ground + 0.1;
    if (w.z === AXLES[2]) { if (stamp) { if (last[i]) tracks.add(last[i], P); last[i] = P.clone(); } }
    if (speed < 1.5) return;
    const back = -Math.sign(car.speed), out = w.side * rnd(0.2, 1.8);
    const rate = speed * dt * (w.z === AXLES[2] ? 3.2 : 1);
    const level = waterAt(P.x, P.z);
    if (ground < level) { // di dalam air: cipratan, bukan debu
      P.y = level;
      for (let n = Math.floor(rate * 2 + Math.random()); n > 0; n--)
        splash.emit(P, W.set(fx * back * speed * rnd(0.05, 0.25) + fz * out * 1.5, rnd(2, 5.5), fz * back * speed * rnd(0.05, 0.25) - fx * out * 1.5), rnd(0.5, 1), rnd(0.15, 0.55), 0.7, level);
      return;
    }
    for (let n = Math.floor(rate + Math.random()); n > 0 && mapId !== 'city'; n--) // aspal: ban truk tidak mengepulkan debu
      dust.emit(P, W.set(fx * back * speed * rnd(0.1, 0.35) + fz * out, rnd(0.4, 2.2), fz * back * speed * rnd(0.1, 0.35) - fx * out), rnd(1.8, 3.6), rnd(0.5, 0.9), rnd(0.22, 0.45), ground);
    for (let n = Math.floor(rate * 1.5 + Math.random()); n > 0; n--)
      spray.emit(P, W.set(fx * back * speed * rnd(0.15, 0.45) + fz * out, rnd(1, 4), fz * back * speed * rnd(0.15, 0.45) - fx * out), rnd(0.35, 0.8), rnd(0.03, 0.09), 0.9, ground);
  });
  if (stamp) travelled = 0;

  // debu gurun tertiup angin di sekitar truk
  due.drift += mapId === 'city' ? 0 : dt * 45; // kota: pagi bersih, tanpa debu gurun tertiup angin
  for (; due.drift >= 1; due.drift--) {
    P.set(car.x + rnd(-55, 45), 0, car.z + rnd(-50, 50));
    const ground = heightAt(P.x, P.z);
    P.y = ground + rnd(0.4, 1.6);
    drift.emit(P, W.set(rnd(3, 7), rnd(0, 0.3), rnd(0.5, 2.5)), rnd(3, 5.5), rnd(3, 7), rnd(0.1, 0.22), ground);
  }
  due.motes += mapId === 'city' ? 0 : dt * 220;
  for (; due.motes >= 1; due.motes--) {
    P.set(camera.position.x + rnd(-22, 22), 0, camera.position.z + rnd(-22, 22));
    const ground = heightAt(P.x, P.z);
    P.y = ground + rnd(0.2, 6);
    motes.emit(P, W.set(rnd(3, 8), rnd(-0.4, 0.4), rnd(0.5, 3)), rnd(2, 4), rnd(0.02, 0.06), 0.8, ground - 1);
  }
  oasis.water.material.uniforms.time.value = time * 0.45;
  oasis.water.position.y = WATER_Y - 60 * quake.state.open; // danau tersedot ke jurang

  const ground2 = pijakBenda(d.x, d.z, d.y, .3);
  // yang sedang dipakai diperbarui paling akhir: skill karakter lain yang diam tidak boleh menimpa efek layarnya
  intro?.update(dt, time);
  for (const f of Object.values(fighters)) if (f !== jaeger) f.update(dt, {}, time);
  input.face = follow + view.yaw; // arah pandang kamera: karakter yang maju menghadap ke sini
  jaeger?.update(dt, jaeger.active && !watching && vital.phase !== 'out' && !locked() ? terkurung() ? inputDalam() : peta?.auto && jag ? kemudiOtomatis(dt) : input : {}, time);
  naik?.akhir(); if (mapId === 'city') debuJalan?.update(dt, naik?.mengemudi ? naik.v : null, camera.position, weather?.intensity ?? 0);
  if (multi && jag && vital.update(dt, jaeger.mode === 'rag' || jaeger.mode === 'getup')) { newRound(); starter.reset(); } // ronde baru: hitungan lagi
  stepDrone(d, piloting && !watching && !droneWreck.active ? peta?.auto ? kemudiOtomatis(dt) : input : {}, dt, Math.max(ground2, waterAt(d.x, d.z)), car);
  if (mapId === 'city' && !d.landed) { const q = { x: d.x, z: d.z }; const a = badan?.dorong(q, .7, d.y - .3, .8, 0), b = city.resolve(q, 1.6, d.y); if (a || b) { d.x = q.x; d.z = q.z; d.vx *= 0.25; d.vz *= 0.25; } } // drone menabrak gedung, bisa lewat di atas atap
  drone.position.set(d.x, d.y, d.z);
  drone.rotation.set(d.pitch, d.heading, d.roll);
  if (droneWreck.active) {
    droneWreck.update(dt, heading => wreckQ.setFromEuler(wreckE.set(0, heading, 0)));
    drone.position.copy(droneWreck.position); drone.quaternion.copy(droneWreck.quaternion);
    Object.assign(d, { x: drone.position.x, y: drone.position.y + (droneWreck.active ? 0 : DRONE.skid), z: drone.position.z, vx: 0, vy: 0, vz: 0, heading: droneWreck.heading, landed: !droneWreck.active, rth: false });
    if (droneWreck.hit > 4) { audio?.thud(droneWreck.hit * 0.5); for (let n = 0; n < 16; n++) dust.emit(P.set(d.x, d.y, d.z), W.set(rnd(-4, 4), rnd(0.5, 3), rnd(-4, 4)), rnd(0.8, 1.8), rnd(0.3, 0.8), 0.35, ground2); }
  }
  planet.lift(d.x, d.z, W); drone.position.add(W); drone.scale.setScalar(planet.shrink());
  if (!d.landed && !droneWreck.active) drone.position.y += Math.sin(time * 9) * 0.015; // getaran melayang
  const effort = Math.min(1, 0.45 + Math.hypot(d.vx, d.vz) / DRONE.sport * 0.5 + Math.max(0, d.vy) / DRONE.climb * 0.35);
  const rpm = !piloting ? 0 : d.landed ? 0.15 : effort; // drone yang tidak dipakai tidak ada di dunia: diam walau terlempar ledakan atau pulang sendiri
  spinSpeed += (rpm * 75 - spinSpeed) * Math.min(1, 4 * dt);
  rotors.forEach((r, i) => { r.rotation.y += spinSpeed * dt * (i ? -1 : 1); }); // berlawanan arah: saling meniadakan torsi
  // hembusan rotor mengaduk pasir saat terbang rendah
  const above = d.y - ground2;
  if (piloting && !d.landed && above < 4) for (let n = Math.floor(dt * 90 * (1 - above / 4) + Math.random()); n > 0; n--) {
    const a = Math.random() * 6.28, power = rnd(3, 7);
    P.set(d.x + Math.cos(a) * rnd(0.4, 1.4), ground2 + 0.1, d.z + Math.sin(a) * rnd(0.4, 1.4));
    W.set(Math.cos(a) * power, rnd(0.3, 1.5), Math.sin(a) * power);
    const lake = waterAt(d.x, d.z);
    if (ground2 < lake) { P.y = lake; splash.emit(P, W, rnd(0.4, 0.8), rnd(0.1, 0.3), 0.6, lake); }
    else dust.emit(P, W, rnd(0.8, 1.8), rnd(0.3, 0.7), 0.3, ground2);
  }
  for (const s of systems) s.update(time); cebur.update(time);

  view.yaw += ((input.camRight ? 1 : 0) - (input.camLeft ? 1 : 0)) * 1.8 * dt;
  const focus = jag ? jaeger.focus : piloting ? drone.position : truck.position;
  jagReach += ((jag ? (naik?.jarak || bodyReach()) + 10 * jaeger.boost + 14 * jaeger.punch - 5 * jaeger.charge + (jaeger.mode === 'rag' ? 8 : 0) : 30) - jagReach) * (1 - Math.exp(-2.6 * dt));
  zoomK += (Math.max(view.zoom, nearest()) - zoomK) * (1 - Math.exp(-10 * dt));
  const face = jag ? 1 - THREE.MathUtils.smoothstep(zoomK, nearest() * 1.1, 0.5) : 0; // makin dekat, yang ditatap bergeser dari badan ke wajah
  if (jag) { jaeger.rig.headBone.getWorldPosition(W).sub(focus); W.y += (HUMANOIDS[jaeger.id].face ?? 0) * jaeger.hip * jaeger.scale * 1.65; headOff.lerp(W, headWho === jaeger && !first ? 1 - Math.exp(-10 * dt) : 1); headWho = jaeger; } // selisihnya yang dihaluskan: kamera tidak tertinggal saat berlari
  eyeAt.copy(focus).addScaledVector(headOff, face);
  let lookY = eyeAt.y + (jag ? 1 : piloting ? 0.3 : 2.2) * Math.min(1, zoomK) * (1 - face), reach = (jag ? jagReach : piloting ? 5.5 : 14.4) * zoomK;
  const followed = follow;
  follow += ((jag ? jaeger.heading : piloting ? d.heading : car.heading) - follow) * (1 - Math.exp(-3.5 * dt));
  // membidik: badan Gipsy menoleh ke sasaran tapi kamera diam (kalau ikut menoleh, sasarannya bergeser terus dan Gipsy berputar tanpa henti).
  // Selisihnya baru dikembalikan pelan-pelan saat Gipsy berjalan atau terbang lagi.
  if (jag && jaeger.faced) { view.yaw += followed - jaeger.heading + ((input.left ? 1 : 0) - (input.right ? 1 : 0)) * 1.6 * (jaeger.ride?.turn ?? 1) * dt; follow = jaeger.heading; aimShift = 0; } // maju: badan yang berbalik ke arah kamera, kameranya diam; A/D memutar kamera
  else if (jag && (jaeger.mode === 'stand' || jaeger.mode === 'fly') && (jaeger.aim > 0.02 || (jaeger.skill?.busy && !jaeger.rush))) { view.yaw -= follow - followed; aimShift += follow - followed; } // kamera diam, badan yang menoleh ke kursor
  else if (!jag) aimShift = 0;
  else if (Math.hypot(jaeger.vx, jaeger.vz) > 3) { const back = aimShift * (1 - Math.exp(-1.4 * dt)); view.yaw += back; aimShift -= back; }
  // hanya karakter yang dipilih yang ada di dunia
  truck.visible = !piloting && !jag && !mepet; drone.visible = piloting && !fpv; for (const f of Object.values(fighters)) f.root.visible = f.active && !(jag && (mepet || naik?.sembunyi) && f === jaeger);
  let shake = 0;
  if (piloting && fpv) { // kamera gimbal di hidung drone: tetap rata, miringkan dengan mouse
    const a = d.heading + view.yaw, tilt = 0.12 - view.pitch;
    camera.position.set(d.x + Math.sin(d.heading) * 0.6, d.y + 0.2, d.z + Math.cos(d.heading) * 0.6);
    camera.fov = 75;
    camera.lookAt(look.set(camera.position.x + Math.sin(a) * Math.cos(tilt), camera.position.y + Math.sin(tilt), camera.position.z + Math.cos(a) * Math.cos(tilt)));
  } else {
    const angle = follow + view.yaw, pc = Math.max(view.pitch + (jag && jaeger.ride ? jaeger.ride.pitch ?? 0 : 0), 0.02), flat = reach * Math.cos(pc);
    want.set(eyeAt.x - Math.sin(angle) * flat, lookY + reach * Math.sin(pc), eyeAt.z - Math.cos(angle) * flat);
        want.y = Math.max(want.y, tanahDi(want.x, want.z, lookY - 1.8) + quake.offset(want.x, want.z) + 1.2 - 0.85 * face, waterAt(want.x, want.z) + 1); // jangan tembus bukit atau air
    const KRn = jag && mapId === 'city' && !bawah?.aktif && life?.rail?.naik ? life.rail : null; const diAula = diAula_ = !KRn && jag && mapId === 'city' && !bawah?.aktif && jaeger.mode === 'stand' && life?.rail?.aula(jaeger.x, jaeger.z, jaeger.y + 1.5); if (KRn || diAula || (jag && bawah?.aktif)) { // di dalam ruangan: menatap dari balik bahu, ditarik mendekat sampai tidak menembus dinding
      const bebas = KRn ? (x, y, z) => ruangGerbong(KRn, x, y, z) : diAula ? (x, y, z) => life.rail.aula(x, z, y) !== false : bawah.lega, bahu = KRn || bawah?.KR.naik ? .32 : .45, naikY = Math.min(1.1, reach * .16) * (pc + .12); lookY = Math.min(lookY, jaeger.y + 1.5); eyeAt.x -= Math.cos(angle) * bahu; eyeAt.z += Math.sin(angle) * bahu; want.set(eyeAt.x - Math.sin(angle) * Math.min(flat, 5), lookY + naikY * 2, eyeAt.z - Math.cos(angle) * Math.min(flat, 5));
      let k = 0; while (k < 1 && bebas(eyeAt.x + (want.x - eyeAt.x) * (k + .04), lookY + (want.y - lookY) * (k + .04), eyeAt.z + (want.z - eyeAt.z) * (k + .04))) k += .04; sempit = first ? k : Math.min(k, sempit + dt * .8); want.lerpVectors(P.set(eyeAt.x, lookY, eyeAt.z), want, Math.max(.05, sempit)); camera.position.y = want.y; mepet = false; }
    else if (mapId === 'city' && !abhaya.age) { // kamera mentok di dinding, jembatan, dan kereta: tidak pernah menampilkan bagian dalam benda yang kosong
      const sx = Math.cos(angle) * .5, sz = -Math.sin(angle) * .5, bebas = () => { const L = Math.hypot(want.x - eyeAt.x, want.y - lookY, want.z - eyeAt.z) || 1; let k = 1; for (const s of [0, 1, -1]) { const x = want.x + sx * s, z = want.z + sz * s; k = Math.min(k, city.sinar(eyeAt.x, lookY, eyeAt.z, x, want.y, z), badan?.sinar(eyeAt.x, lookY, eyeAt.z, x, want.y, z) ?? 1, hias?.sinar(eyeAt.x, lookY, eyeAt.z, x, want.y, z) ?? 1); } return k < 1 ? Math.max(0, k - .6 / L) : 1; };
      { const rendah = jag && jaeger.mode === 'stand' && ((badan?.sinar(eyeAt.x, jaeger.y + 1.6, eyeAt.z, eyeAt.x, lookY + 2.4, eyeAt.z) ?? 1) < 1 || hias?.diBawah(eyeAt.x, jaeger.y + 1.9, eyeAt.z)); plafon += ((rendah ? 1 : 0) - plafon) * Math.min(1, dt * 5); if (plafon < .01) plafon = 0; if (jag) lookY += (Math.min(lookY, jaeger.y + 1.55) - lookY) * plafon; if (rendah) congak = Math.max(0, congak - dt * 4); } // di bawah plafon rendah (tangga, lantai tiket): kamera turun dan mendekat, bukan naik menembus lantai di atasnya
      const jauh = THREE.MathUtils.lerp(reach, Math.min(reach, 4.2), plafon), naikkan = a => { const p = THREE.MathUtils.lerp(Math.min(.72, pc + a) /* lebih curam dari ini kamera masuk ke kanopi pintu dan pohon */, Math.min(pc, .16), plafon), r = jauh * Math.cos(p); want.set(eyeAt.x - Math.sin(angle) * r, lookY + jauh * Math.sin(p), eyeAt.z - Math.cos(angle) * r); }, sesak = Math.min(reach * .8, jag || piloting ? 3 : 8); // membelakangi dinding: kamera naik ke atas kepala, bukan menempel di punggung
      if (congak > 0 || plafon) naikkan(congak); let k = bebas(); if (plafon < .5 && k * reach < sesak && pc + congak < .72) { congak += dt * 2.5; naikkan(congak); k = bebas(); } else if (congak > 0) { naikkan(Math.max(0, congak - .2)); if (bebas() * reach > sesak) congak = Math.max(0, congak - dt * 1.2); naikkan(congak); k = bebas(); }
      const L = Math.hypot(want.x - eyeAt.x, want.y - lookY, want.z - eyeAt.z) || 1; if (life?.rail) while (k > .1 && life.rail.sentuh({ x: eyeAt.x + (want.x - eyeAt.x) * k, z: eyeAt.z + (want.z - eyeAt.z) * k }, .4, lookY + (want.y - lookY) * k)) k -= .06;
      sempit = first ? k : k < sempit ? k : Math.min(k, sempit + dt * (.35 + sempit * 1.4)); const kini = Math.max(sempit, Math.min(1, .55 / L)); if (sempit < .999) { want.lerpVectors(P.set(eyeAt.x, lookY, eyeAt.z), want, kini); camera.position.y = want.y; } mepet = kini * L < (jag ? 6 * (HUMANOIDS[jaeger.id].size ?? 1) : piloting ? 0 : 4); // terlalu dekat: badannya disembunyikan supaya lensa tidak menembusnya
    } else { sempit = 1; mepet = false; }
    camera.near = sempit < .97 ? .08 : .3; // di tempat sempit bidang dekat dikecilkan: sudut layar tidak menembus tembok di samping kepala
    camera.position.set(want.x, first ? want.y : THREE.MathUtils.lerp(camera.position.y, want.y, 1 - Math.exp(-8 * dt)), want.z);
    camera.fov += (jag ? 62 - 24 * face + jaeger.power * 8 + jaeger.boost * 22 + jaeger.punch * 38 - jaeger.charge * 8 - camera.fov : piloting ? 55 - camera.fov : 52 + speed * 0.4 + (boost ? 8 : 0) - camera.fov) * Math.min(1, 6 * dt);
    shake = jag ? jaeger.boost * 0.1 + jaeger.punch * 0.9 + (jaeger.mode === 'brace' ? jaeger.power * 0.12 : 0) : piloting ? 0 : speed * 0.0012 + (boost ? 0.06 : 0);
    camera.lookAt(look.set(eyeAt.x + (jag ? 0 : rnd(-shake, shake)), lookY + rnd(-shake, shake) * (1 - 0.9 * face), eyeAt.z));
    if (jag && jaeger.ride) camera.rotateX((jaeger.ride.tilt ?? 0) * (1 - face)); // menunggangi Kurama: pandangan diangkat dari kamera yang tinggi
    { const dongak = view.pitch + (jag && (diAula_ || terkurung()) ? .14 : 0); if (dongak < 0) camera.rotateX(-dongak * 1.4); } // mendongak: kamera diputar ke atas, truk turun di layar
    if (jag && jaeger.mode === 'fly') camera.rotateZ(-jaeger.bank * 0.32); // cakrawala ikut miring saat menikung
  }
  first = false;
  // adegan Zeus: kamera pindah ke belakang truk dan mendongak ke wajahnya, apa pun arah truk
  if (storm.cinema > 0.001) {
    zeusCam.set(focus.x - zeus.root.position.x, 0, focus.z - zeus.root.position.z).normalize().multiplyScalar(22 * zeus.k).add(focus);
    zeusCam.y = Math.max(focus.y + 6 * zeus.k, heightAt(zeusCam.x, zeusCam.z) + 3, waterAt(zeusCam.x, zeusCam.z) + 3);
    camera.position.lerp(zeusCam, storm.cinema);
    camera.getWorldDirection(W).multiplyScalar(30).add(camera.position);
    zeusLook.set(zeus.root.position.x, zeus.focusY, zeus.root.position.z);
    camera.lookAt(W.lerp(zeusLook.lerp(zeus.head, storm.closeUp), storm.cinema));
    camera.fov += (THREE.MathUtils.lerp(74, 27, storm.closeUp) - camera.fov) * storm.cinema;
  }
  // adegan gempa: kamera naik di belakang truk dan menatap ke dalam jurang
  if (quake.power > 0.001 && !(piloting && fpv)) {
    const q = quake.state, u = (focus.x - q.x) * q.dx + (focus.z - q.z) * q.dz;
    zeusLook.set(q.x + q.dx * u, focus.y - 9, q.z + q.dz * u); // titik retakan terdekat
    zeusCam.set(focus.x - zeusLook.x, 0, focus.z - zeusLook.z).normalize().multiplyScalar(20).add(focus);
    zeusCam.y = Math.max(focus.y, heightAt(zeusCam.x, zeusCam.z) + quake.offset(zeusCam.x, zeusCam.z)) + 17;
    camera.getWorldDirection(W).multiplyScalar(30).add(camera.position);
    camera.position.lerp(zeusCam, quake.power);
    camera.lookAt(W.lerp(zeusLook, quake.power));
    camera.fov += (70 - camera.fov) * quake.power;
  }
  if (!(piloting && fpv)) planet.frame(camera, jag ? jagSubject : truck, calm); // adegan planet mengambil alih kamera
  if (!(piloting && fpv)) abhaya.frame(camera, jag ? jagSubject : truck);       // dan adegan Abhaya Mudra
  if (jag) { W.copy(camera.position); jaeger.skill?.frame(camera, dt); intro?.frame(); const moved = W.distanceTo(camera.position) > 1; jaeger.director?.frame(dt); film(moved); clashScene.frame(); } else film(false);                                       // skill karakter (Kamehameha) paling akhir
  // awan setinggi ini tidak muat: sudut pandang melebar dan menengadah, arah kiri-kanan tetap milik pemain
  wide += ((nuke.active && nuke.age < 16 ? 1 : 0) - wide) * (1 - Math.exp(-1.2 * dt));
  nova += ((star.age !== null && star.age < 12 ? 1 : 0) - nova) * (1 - Math.exp(-1.5 * dt));
  vast += ((tornado.power > 0.3 ? 1 : 0) - vast) * (1 - Math.exp(-1.2 * dt));
  camera.fov += (84 - camera.fov) * Math.max(wide, nova, vast * 0.8);
  if (!(piloting && fpv)) camera.rotateX(Math.max(0.42 * wide, 0.2 * nova, 0.24 * vast) * (1 - abhaya.cinema)); // adegan Abhaya punya bingkai sendiri
  shock *= Math.exp(-(nuke.active ? 0.6 : 4) * dt);
  if (!calm && nuke.active) shock = Math.max(shock, 0.28 * Math.max(0, 1 - nuke.age / 14)); // tanah terus bergetar
  const jolt = Math.min(shock, 2.5) * 0.4 * (1 - 0.9 * face); // sedekat wajah, guncangan penuh membuat layar kacau
  if (!jag) camera.position.x += rnd(-jolt, jolt); // Gipsy: hanya naik-turun, layar tidak bergoyang ke samping saat menembak
  camera.position.y += rnd(-jolt, jolt);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  // bidik dari kamera lewat kursor, tembak dari kendaraan ke titik itu
  ray.setFromCamera(pointer, camera);
  const goal = aimPoint(ray.ray.origin.clone(), ray.ray.direction, solidHeight, weapons.barrels, aimRange()), prey = jag && multi ? lockOn(jaeger.skill?.busy, ray.ray.direction) : null;
  if (jag) jaeger.prey = !!prey; if (prey) Object.assign(goal, { x: prey.x, y: prey.y, z: prey.z });
  const sky_ = skyBody(), atSun = !prey && sky_.ready && ray.ray.direction.dot(sky_.dir) > 0.998 && camera.position.distanceTo(goal) > (mapId === 'city' ? 100 : aimRange() - 10);
  aim.classList.toggle('hot', atSun || !!prey || weapons.barrels.some(b => !b.dead && Math.hypot(b.x - goal.x, b.y - goal.y, b.z - goal.z) < 0.5));
  if (jag) { if (atSun) jaeger.target.copy(jaeger.focus).addScaledVector(sky_.dir, 1000); else jaeger.target.set(goal.x, goal.y, goal.z); } // bidikan selalu mengikuti kursor: jurus yang baru ditekan langsung punya sasaran yang benar
  if (jag) { // Gipsy mengangkat lengan dan membidik dulu; pelurunya keluar dari kepalan kanannya sendiri (jaeger.js)
    if (atSun) P.copy(jaeger.focus).addScaledVector(sky_.dir, 1000); else P.set(goal.x, goal.y, goal.z).addScaledVector(ray.ray.direction, Math.min(8, camera.position.distanceTo(goal) * 0.004)) /* sedikit menembus titik bidik: sasaran jauh di tepi atap tetap kena walau muncung lebih rendah dari kamera */;
    if (vital.phase === 'out') firing = nukeRequested = false;
    const tap = jaeger.skill?.list?.[0]?.tap; // Iron Man: klik kiri = repulsor cepat dari telapak (bukan roket)
    if (locked()) firing = false;
    if (firing && tap) { if (!jaeger.skill.busy || jaeger.skill.active === jaeger.skill.list[0]) tap(); }
    else if (firing && !jaeger.hammer) { const punched = jaeger.melee(); if (!punched) jaeger.fire(P, { toSun: atSun }); if (multi && net) { net.push(); net.act([-1, punched ? 'melee' : 'fire']); } } // karakter berkombo (Goku, Naruto) memukul, Thor melempar palu (Shift + klik): keduanya tidak menembak
    if (nukeRequested || input.nuke) jaeger.fire(P, { nuke: true, toSun: atSun });
    firing = nukeRequested = false;
  } else if (firing || nukeRequested || input.nuke) {
    if (piloting) muzzle.set(d.x, d.y - 0.1, d.z); else body.localToWorld(muzzle.set(0, 3.1, 2));
    if (atSun) P.copy(muzzle).addScaledVector(sky_.dir, 1000); else P.set(goal.x, goal.y, goal.z).addScaledVector(ray.ray.direction, Math.min(8, camera.position.distanceTo(goal) * 0.004)) /* sedikit menembus titik bidik: sasaran jauh di tepi atap tetap kena walau muncung lebih rendah dari kamera */;
    if (firing) weapons.shoot(muzzle, P, { toSun: atSun });
    if (nukeRequested || input.nuke) weapons.shoot(muzzle, P, { nuke: true, toSun: atSun });
    firing = nukeRequested = false;
  }
  for (const n of nukes) { // apa yang baru saja dilewati gelombang kejut pada frame ini
    if (!n.active) continue;
    n.update(Math.min(elapsed, 0.5)); // waktu nyata, seperti matahari
    const { x, z } = n.origin;
    const reached = p => { const r = Math.hypot(p.x - x, p.z - z); return r > n.previous && r <= n.radius ? r : 0; };
    let r = reached(camera.position);
    if (r) { audio?.nuke(); shock = calm ? 0.2 : Math.max(1.2, 4.5 - r / 90); }
    if (!n.quiet) hurlAll(x, z, reached, 1, n.safe); // truk, drone, dan Gipsy terlempar saat gelombang sampai
    for (const barrel of weapons.barrels) if (!barrel.dead && !barrel.fuse && reached(barrel)) barrel.fuse = 0.05;
  }
  for (let i = waves.length - 1; i >= 0; i--) { // gelombang tepukan Abhaya
    const w = waves[i];
    w.previous = w.radius; w.radius += 420 * dt * FX.k;
    hurlAll(w.x, w.z, p => { const r = Math.hypot(p.x - w.x, p.z - w.z) || 0.1; return r > w.previous && r <= w.radius ? r : 0; }, w.power);
    if (w.radius > 600 * FX.k) waves.splice(i, 1);
  }
  nukePass.enabled = nukes.some(n => n.active);
  blast.intensity = nuke.glow;
  blast.position.set(nuke.origin.x, nuke.glowY, nuke.origin.z);

  const subject = jag ? jaeger : piloting ? d : car;
  SOROT.value.set(subject.x, (subject.y ?? heightAt(subject.x, subject.z)) + (jag ? jaeger.hip * jaeger.scale * 1.2 || 1 : 1), subject.z, mapId === 'city' ? 1 : 0);
  tornado.update(dt, time, subject);
  quake.update(dt, time, subject);
  planet.update(dt, time, subject);
  if (mapId === 'city') { // bencana besar merobohkan kota
    cityTick -= dt;
    if (cityTick <= 0) {
      cityTick = 0.2;
      if (tornado.age !== null && tornado.power > 0.2) { city.damage(tornado.x, tornado.z, 260 * tornado.k, 1.5 * tornado.power, { away: false }); hempas(tornado.x, tornado.z, { tumbang: 170 * tornado.k, retak: 45 * tornado.k, gelap: .5, putar: .22 }); }
      const qs = quake.state;
      if (qs.amp > 0.1) { hempas(qs.x - qs.dx * qs.reach * qs.k, qs.z - qs.dz * qs.reach * qs.k, { x2: qs.x + qs.dx * qs.reach * qs.k, z2: qs.z + qs.dz * qs.reach * qs.k, retak: 26 + 50 * qs.k, tumbang: 90 * qs.k * qs.amp, gelap: .8 }); hempas(subject.x, subject.z, { retak: 150 * qs.k * qs.amp, tumbang: 0, gelap: .55 }); city.damageLine(qs.x - qs.dx * qs.reach * qs.k, qs.z - qs.dz * qs.reach * qs.k, qs.x + qs.dx * qs.reach * qs.k, qs.z + qs.dz * qs.reach * qs.k, 110 * qs.k, 1.3 * qs.amp + 1.6 * qs.open); city.damage(subject.x, subject.z, 600 * qs.k, 0.4 * qs.amp, { away: false }); }
    }
    if (planet.broken && !citySplit) { citySplit = true; city.collapseAll(); }
  }
  storm.update(dt, time, subject, camera);
  abhaya.update(dt, time, camera);
  for (const button of document.querySelectorAll('#disasters button[aria-pressed]')) { button.setAttribute('aria-pressed', disasters[button.dataset.d].age !== null); button.classList.toggle('busy', !!disasters[button.dataset.d].pending); }
  const pull = tornado.pullAt(car.x, car.z);
  if (pull && !wreck.active) { // tornado menghisap: diseret memutar, lalu diangkat dan diputar
    push.x += (pull.inX * 30 + pull.sideX * 45) * pull.k * dt;
    push.z += (pull.inZ * 30 + pull.sideZ * 45) * pull.k * dt;
    if (pull.d < 42) {
      if (!car.airborne) { car.airborne = true; car.y = truck.position.y; car.vy = 5; tumble.turns = 0; }
      car.vy = Math.min(14, car.vy + 40 * pull.k * dt);
      car.heading += 3.2 * pull.k * dt;
    }
  }
  const tug = tornado.pullAt(d.x, d.z);
  if (tug && !droneWreck.active) {
    d.vx += (tug.inX * 40 + tug.sideX * 60) * tug.k * dt; d.vz += (tug.inZ * 40 + tug.sideZ * 60) * tug.k * dt;
    d.vy += 18 * tug.k * dt; d.landed = false; d.y += 0.05;
  }
  if (jaeger?.active && jaeger.mode !== 'hidden' && jaeger.mode !== 'rag') { // karakter (dan tunggangannya) juga kena bencana, seperti truk dan drone
    const pj = tornado.pullAt(jaeger.x, jaeger.z);
    if (pj && pj.d < 46 && Math.random() < dt * 3) jaeger.hurl(jaeger.x - (pj.inX + pj.sideX) * 10, jaeger.z - (pj.inZ + pj.sideZ) * 10, Math.min(1, 0.45 + pj.k)); // tersedot memutar dan terangkat
    if (quake.chaos > 0.5 && Math.random() < dt * 0.35) jaeger.hurl(jaeger.x + rnd(-8, 8), jaeger.z + rnd(-8, 8), 0.35); // tanah menyentak
  }
  if (quake.power) {
    shock = Math.max(shock, calm ? 0.1 : 2.6 * quake.shake);
    if (!car.airborne && Math.random() < dt * 4 * quake.shake) { sway.pitchV += rnd(-3, 3); sway.rollV += rnd(-2.5, 2.5); }
    if (!car.airborne && quake.chaos > 0.5 && Math.random() < dt * 0.6) { car.airborne = true; car.y = truck.position.y; car.vy = rnd(3, 7); } // tanah menyentak truk ke udara
  }
  if (tornado.power) shock = Math.max(shock, calm ? 0 : tornado.power * Math.max(0, 1 - Math.hypot(tornado.x - car.x, tornado.z - car.z) / (140 * tornado.k)));
  if (planet.power && !planet.rewind && planet.T < PLANET.hit) shock = Math.max(shock, calm ? 0 : 1.8 * (planet.T / PLANET.hit) ** 3);
  planetFlash *= Math.exp(-2.8 * dt);
  zeusFlash *= Math.exp(-6 * elapsed);
  const gusts = Math.max(tornado.power * Math.max(0.25, 1 - Math.hypot(tornado.x - camera.position.x, tornado.z - camera.position.z) / (260 * tornado.k)), storm.power * 0.45);
  audio?.ambience(gusts, storm.power, Math.max(quake.shake * 1.3, planet.rewind || planet.T > PLANET.hit ? 0 : planet.T / PLANET.hit));

  // seluruh pencahayaan mengikuti matahari
  star.update(Math.min(elapsed, 0.5), time, camera); moon.update(Math.min(elapsed, 0.5), time, camera); moonBack = moon.age === null ? Math.min(1, moonBack + elapsed / 2) : 0; // bulan yang baru menyatu muncul pelan-pelan, tidak meletup
  moonDisc.update(camera, moon.age === null && star.age === null ? moonBack * (1 - SKY.day.value) * THREE.MathUtils.smoothstep(MOON_DIR.y, -0.02, 0.06) : 0); // waktu nyata: gelapnya tetap 10 detik walau fps rendah
  if (moon.charge) shock = Math.max(shock, calm ? 0 : moon.charge * 0.5);
  if (star.charge) shock = Math.max(shock, calm ? 0 : star.charge * 0.7); // tanah bergemuruh sebelum meledak
  if (stormLeft > 0) { // hujan pecahan matahari ke arah pemain, plus dinding pasir yang disapu gelombang
    const player = piloting ? d : car, fresh = stormLeft === 6;
    stormLeft -= dt;
    for (stormDue += dt * 7; stormDue >= 1; stormDue--) {
      const a = Math.random() * 6.28, r = rnd(25, 190);
      P.set(player.x + Math.cos(a) * r, 0, player.z + Math.sin(a) * r);
      P.y = heightAt(P.x, P.z);
      weapons.meteor(W.copy(P).addScaledVector(SUN_DIR, rnd(220, 320)).setY(P.y + rnd(90, 170)), P);
    }
    if (fresh) for (let n = 0; n < 240; n++) {
      const along = rnd(-110, 110), ahead = rnd(60, 90), sx = SUN_DIR.x, sz = SUN_DIR.z;
      P.set(player.x + sx * ahead - sz * along, 0, player.z + sz * ahead + sx * along);
      const ground = heightAt(P.x, P.z);
      P.y = ground + rnd(1, 9);
      drift.emit(P, W.set(-sx * rnd(38, 48), rnd(0, 1.5), -sz * rnd(38, 48)), rnd(3, 4.5), rnd(7, 16), 0.5, ground);
    }
  }
  if (multi) orbit = jamLangit((Date.now() / 1000 * DAY_RATE) % (Math.PI * 2)); // shortcut: dari jam perangkat, bisa beda kalau jamnya salah; kirim jam pemilik room kalau perlu
  else if (WAKTU[SETEL.waktu].jam && !intro?.active) { const J = WAKTU[SETEL.waktu].jam, d = Math.atan2(Math.sin(J - orbit), Math.cos(J - orbit)); if (orbitWas !== null && Math.abs(d) > .02) orbit += Math.sign(d) * Math.min(Math.abs(d), dt * 1.2); else { orbit = J; orbitWas = null; } } // jam ditahan lewat Setting; sesudah adegan pembuka langitnya bergeser cepat kembali ke jam itu
  else if (star.age === null && moon.age === null) orbit += dt * DAY_RATE * lajuLangit(orbit); // matahari dan bulan beredar pelan (satu hari penuh 6 menit, senja dan fajar masing-masing ±80 detik); berhenti selama salah satunya meledak
  if (star.age === null) { skyArc(orbit, SUN_DIR); skyArc(orbit + Math.PI + 0.3, MOON_DIR); SKY.day.value = Math.max(0.03, THREE.MathUtils.smoothstep(SUN_DIR.y, -0.3, 0.32)); oasis.water.material.uniforms.sunDirection.value.copy(SUN_DIR); } // terang mengikuti tinggi matahari
  const day = SKY.day.value, inCity = mapId === 'city', lightDir = bawah?.aktif ? ATAS : inCity && SUN_DIR.y < -0.06 ? MOON_DIR : SUN_DIR; // kota malam hari: cahaya dan bayangan dari bulan
  cityLight(SUN_DIR.y, LIT);
  sun.intensity = (inCity ? LIT[3] * (lightDir === MOON_DIR ? THREE.MathUtils.smoothstep(MOON_DIR.y, 0, 0.2) * moonBack : star.age === null ? 1 : day) : 3.4 * day) * (1 + star.flare * 1.5);
  ambient.intensity = inCity ? LIT[10] : 0.9 + 0.5 * (1 - day); // malam: cahaya bulan kebiruan supaya masih bisa menyetir
  scene.environmentIntensity = inCity ? LIT[11] : 0.12 + 0.78 * day;
  const nukeDoom = nuke.active ? doomLevel(nuke.age) : 0;
  const doom = Math.max(nukeDoom, planet.power * 0.75 * Math.min(1, planet.T / PLANET.hit) * (1 - planet.space), quake.chaos * 0.8);
  const gloom = Math.max(storm.power, tornado.power * 0.75, quake.power * 0.35);
  SKY.storm.value = gloom;
  const heaven = abhaya.stage?.sky ?? 0;
  SKY.doom.value = doom;
  SKY.time.value = time;
  BLAST.blastK.value = FX.k;
  if (nuke.active) {
    BLAST.blastOrigin.value.copy(nuke.origin);
    BLAST.blastAge.value = nuke.age;
    BLAST.ruin.value = ruinLevel(nuke.age);
    BLAST.char.value = 1;
  } else { // gempa dan planet hancur juga merobohkan palem, tanpa menghanguskan tanah
    const wreck = quake.chaos > 0 ? quake : null; // palem baru roboh saat chaos
    BLAST.ruin.value = wreck ? quake.chaos : 0;
    BLAST.ruinBefore.value = 0;
    BLAST.char.value = 0;
    if (wreck) { BLAST.blastOrigin.value.set(quake.state.x, 0, quake.state.z); BLAST.blastAge.value = quake.age - QUAKE_TIME.chaos + 2; }
  }
  apocalypse.update(dt, time, nukeDoom, nuke, camera, piloting ? d : car);
  sun.intensity *= 1 - 0.7 * doom;
  if (inCity) { sun.color.setRGB(LIT[0], LIT[1], LIT[2]); ambient.color.setRGB(LIT[4], LIT[5], LIT[6]); ambient.groundColor.setRGB(LIT[7], LIT[8], LIT[9]); } else { sun.color.setHex(0xffa45c); ambient.color.setHex(0x9a7be0); ambient.groundColor.setHex(0x8a4326); }
  sun.color.lerp(RED, doom * 0.8); ambient.color.lerp(RED, doom * 0.75);
  scene.environmentIntensity *= 1 - 0.6 * doom;
  sun.intensity *= 1 - 0.88 * gloom;
  sun.color.lerp(STEEL, gloom);
  ambient.color.lerp(STEEL, gloom * 0.8);
  ambient.intensity += SKY.bolt.value * 5;
  scene.environmentIntensity *= 1 - 0.65 * gloom;
  oasis.water.material.uniforms.sunColor.value.multiplyScalar(1 - gloom);
  bloom.strength = 0.2 + 0.4 * Math.max(doom, storm.power * 0.8, heaven * 0.7); { const t = inCity ? SKY.day.value * (1 - Math.max(doom, gloom)) : 0; bloom.threshold = 1.05 + (inCity ? 1.05 : .95) * t; sunPass.uniforms.ambang.value = 1.15 + 1.1 * t; } // siang di kota langit dan dinding terang melewati ambang lama: seluruh gambar jadi berselubung putih
  scene.fog.color.setRGB(day + (mapId === 'city' ? 2 : 0), doom, gloom); // dibaca shader kabut sebagai (siang, kiamat, badai); +2 = pagi cerah (peta kota)
  oasis.water.material.uniforms.sunColor.value.copy(sunGlint).multiplyScalar(day);
  flash.style.opacity = Math.min(0.95, Math.max(...nukes.map(n => n.flash * (n.bright ? 1 : 0.12)), Math.max(star.flash, moon.flash * 0.6) * 0.9, planetFlash * 0.85, zeusFlash * 0.9)) * (calm ? 0.25 : 1);
  weapons.update(dt, time);
  tenseMusic();
  if (restoring > 0) { restoring -= dt; const k = restoring > 0 ? Math.exp(-4 * dt) : 0; for (const s of SCARS) { s.depth *= k; s.heat *= k; } syncScars(); }
  sky.position.copy(camera.position);
  if (mapId === 'city') citySky();
  else scene.environment = duskEnv;

  // peta bayangan digeser per teksel saja: kalau ikut bergeser sepersekian teksel tiap frame, tepi bayangan berkedip-kedip
  const span = Math.max((jag && (jaeger.ride?.shadow ?? jaeger.skill?.active?.shadow)) || 35, mapId === 'city' ? Q.rentang : 0); // kota: gedung harus ikut membayangi
  if (span !== shadowSpan) { shadowSpan = span; Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, far: mapId === 'city' ? span * 7 : 130 + span * 3 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = mapId === 'city' ? 0.2 : 0.03; }
  const SHADOW_TEXEL = 2 * span / Q.bayang, sunAway = mapId === 'city' ? span * 4 : 80 + (span - 35) * 1.6;
  shadowDir.copy(lightDir).multiplyScalar(80).add(P.set(0, 16, 0)).normalize(); shadowRight.set(0, 1, 0).cross(shadowDir).normalize(); shadowUp.copy(shadowDir).cross(shadowRight).normalize(); // matahari bergerak: bidang peta bayangan ikut
  const along = (P.copy(focus).dot(shadowRight) / SHADOW_TEXEL), up_ = focus.dot(shadowUp) / SHADOW_TEXEL;
  sun.target.position.copy(focus).addScaledVector(shadowRight, (Math.round(along) - along) * SHADOW_TEXEL).addScaledVector(shadowUp, (Math.round(up_) - up_) * SHADOW_TEXEL);
  sun.position.copy(sun.target.position).addScaledVector(lightDir, sunAway);
  sun.position.y += 0.2 * sunAway; // sedikit lebih tinggi dari matahari di langit supaya bayangan tidak kepanjangan

  renderer.toneMappingExposure = mapId === 'city' ? 1.05 + .43 * SKY.day.value * (1 - .4 * rendah()) : 1; // malam tetap gelap
  if (mapId === 'city' && city && !bawah?.aktif) { KOTA.tKota.value = city.bayangan.tekstur; KOTA.uKota.value.w = 1; city.bayangan.update(renderer, focus.x, focus.z, P.subVectors(sun.position, sun.target.position).normalize()); const t = Math.min(1, sun.intensity / 4) * SKY.day.value; KOTA.uKotaB.value.set(2.1 - 1.68 * t, 1.55 - 1.17 * t, 1.05 - .73 * t); } else KOTA.uKota.value.w = 0; // malam: dekat gedung justru lebih terang daripada tempat terbuka (cahaya jendela dan toko)
  sunScreen.copy(camera.position).addScaledVector(SUN_DIR, 100).project(camera);
  const u = sunPass.uniforms;
  u.sun.value.set(sunScreen.x * 0.5 + 0.5, sunScreen.y * 0.5 + 0.5);
  const off = Math.max(Math.abs(sunScreen.x), Math.abs(sunScreen.y));
  u.visible.value = camera.getWorldDirection(camDir).dot(SUN_DIR) > 0 ? THREE.MathUtils.clamp(2.2 - off * 1.2, 0, 1) * day : 0;

  audio?.update(car.speed, !!(ctl.up || ctl.down), boost, !!car.airborne, !car.airborne && dasarDi(car.x, car.z) < waterAt(car.x, car.z));
  audio?.drone(rpm, camera.position.distanceTo(drone.position));
  // mana: turun tiap skill keluar, naik selama charge; barnya bergerak halus
  chargeEl.classList.toggle('on', jag);
  { const p = jag && jaeger.skill?.active?.percent?.(); percentEl.hidden = !p; if (p) percentEl.textContent = p + '%'; }
  if (jag && !multi) jaeger.energy = FULL; // Free Play: jurus sepuasnya
  if (jag) { manaShown += (jaeger.energy - manaShown) * (1 - Math.exp(-7 * elapsed)); if (Math.abs(jaeger.energy - manaShown) < 1) manaShown = jaeger.energy; chargeEl.querySelector('i').style.width = manaShown / 10 + '%'; }
  drawSkills();
  document.body.classList.toggle('busy', !!(jag && jaeger.skill?.busy)); // tombol skill meredup selama skill berjalan
  const sp = screenPass.uniforms; // efek layar dari skill
  sp.chroma.value = screenState.chroma; sp.vignette.value = screenState.vignette; sp.lines.value = calm ? 0 : screenState.lines; sp.dim.value = screenState.dim ?? 0; sp.film.value = screenState.film ?? 0; sp.ember.value = screenState.ember ?? 0;
  sp.center.value.copy(screenState.center); sp.wave.value.copy(screenState.wave); sp.time.value = time; sp.aspect.value = camera.aspect;
  screenPass.enabled = screenState.chroma + screenState.vignette + screenState.lines + (screenState.dim ?? 0) + (screenState.film ?? 0) + (screenState.ember ?? 0) + screenState.wave.w > 0.002;
  renderer.info.reset();
  // langit sudah jadi galaksi: tanpa kabut dan tanpa sinar matahari
  scene.fog.density = 0.0038 * (1 - planet.space) * (1 - 0.65 * heaven); if (inCity) scene.fog.density = packFog(scene.fog.density, orbit);
  SKY.air.value.set(scene.fog.color.r, scene.fog.color.g, scene.fog.color.b); SKY.pack.value = scene.fog.density;
  if (bawah?.aktif) { // stasiun bawah tanah: cahaya lampu langit-langit, tanpa langit dan kabut
    sun.intensity = 1.5; sun.color.setRGB(1, .97, .93); ambient.intensity = 1.5; ambient.color.setRGB(.95, .97, 1); ambient.groundColor.setRGB(.42, .42, .44); scene.environment = bawah.lingkungan(pmrem, renderer); scene.environmentIntensity = .7; scene.fog.density = 0; SKY.day.value = .05; }
  sunPass.enabled = planet.space < 0.3 && !bawah?.aktif;
  if ((waterTick -= dt) <= 0 || nukePass.enabled) { waterTick = 0.2; waterPass.atur(inCity && !bawah?.aktif && Q.air && !nukePass.enabled && city.waterVisible(camera), inCity && !bawah?.aktif && Q.pantul && !nukePass.enabled); } // HP: pantulan langit saja
  { const naik = jag && (life?.rail?.naik || bawah?.KR.naik), v = jag ? Math.hypot(jaeger.vx, jaeger.vy ?? 0, jaeger.vz) : 0, D = camera.position.distanceTo(focus), jurus = jag && jaeger.skill?.active; // lensa: 35 mm bukaan lebar saat berjalan, hampir tajam semua saat ngebut supaya kota tetap jelas, bukaan sinema saat jurus
    ikut.x = focus.x; ikut.y = focus.y; ikut.z = focus.z; ikut.r = naik ? 14 : jag ? jaeger.hip * jaeger.scale * 1.3 : piloting ? 1.2 : 5; ikut.lantai = naik ? -1e9 : (jag ? jaeger.y : heightAt(focus.x, focus.z)) + .05; ikut.dt = elapsed;
    ikut.bukaan = SETEL.bukaan / 100 * (jurus && jurus.key.code !== 'Dash' ? .016 : 0 /* latar kabur hanya untuk jurus: saat jalan dan berkendara semuanya tajam */) * (1 - THREE.MathUtils.smoothstep(D, 30, 90)); SARING.value = cahaya.uniforms.ke.value = Q.aa ? (SARING.value + .618) % 1 : 0; outputPass.uniforms.uWaktu.value = Q.aa ? (outputPass.uniforms.uWaktu.value + 5.588) % 64 : 0; }
  aturAlam(elapsed, focus, inCity && !bawah?.aktif, inCity, day);
  document.body.classList.toggle('space', planet.space > 0.5);
  document.body.classList.toggle('rewind', planet.rewind);
  net?.update(dt, time); stepBout(dt); stepStart(Math.min(elapsed, 0.25)); pointFoe();
  renderer.shadowMap.autoUpdate = mapId !== 'city' || (shadeTurn = !shadeTurn); // kota: peta bayangan digambar selang satu frame
  ukur.tandai('Awal gambar'); composer.render(); layarHdr.salin(); ukur.tutup();

  frames++;
  const now = performance.now();
  gambarFps++; if (now - sejakFps > 700) { if (settingEl.open) { const n = Math.round(gambarFps * 1000 / (now - sejakFps)); fpsEl.textContent = `${n < 24 ? 'patah-patah' : n < 40 ? 'cukup' : n < 55 ? 'lancar' : 'sangat lancar'} (${n} gambar per detik)`; } gambarFps = 0; sejakFps = now; }
  if (now < settle || now - lastFrame > 250) { frames = 0; since = now; } // sendatan sesaat (memuat, menyusun shader) bukan ukuran laju
  lastFrame = now;
  if (now - since > 1500) {
    const rate = frames * 1000 / (now - since), want = nextRatio(rate, ratio, Math.min(maxRatio, puncakRatio), Q.min); laggy = want < ratio ? laggy + 1 : 0; Q.ringan = THREE.MathUtils.clamp(Q.ringan + (rate < 42 ? -.08 : rate > 54 ? .04 : 0), .65, 1); /* jarak benda kota menyesuaikan kekuatan komputer */ const next = laggy === 1 ? ratio : want; // turun hanya kalau lambat dua kali berturut-turut
    if (nukePass.enabled) nukePass.scale = THREE.MathUtils.clamp(nukePass.scale * (rate < 45 ? 0.88 : rate > 57 ? 1.06 : 1), 0.32, 0.55);
    // tiap ganti resolusi semua render target dibuat ulang (bisa terlihat sebagai kedip gelap): setelah pernah turun, jangan naik lagi
    if (next < ratio) { lowered = now; puncakRatio = ratio * .96; } // resolusi ini terbukti terlalu berat: jangan dicoba lagi, naik turun terus justru tersendat
    if (next !== ratio && (next < ratio || ((lowered < 0 || now - lowered > 30000) && !jaeger?.skill?.busy))) { /* menaikkan resolusi menahan frame ±0,4 detik: jangan di tengah jurus */ ratio = next; composer.setPixelRatio(luar()); }
    frames = 0; since = now;
  }
});
