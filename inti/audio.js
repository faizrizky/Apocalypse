// Suara disintesis dengan Web Audio, dilapis rekaman CC0 dari opengameart.org (assets/sfx).
import { engineRpm, TOP } from './drive.js';

const BASE_RPM = 1000;
const LOUD_VOICE = 1.7; // teriakan jurus
const MASTER = 1.5; // 3x lebih keras dari sebelumnya (0,5)
const LAZY = ['kotaBan', 'kotaStrobo', 'kotaKuda', 'kotaPolisi', 'kotaMesinMobil', 'kotaGasMobil', 'kotaMesinBus', 'kotaGasBus', 'kotaMesinMotor', 'kotaGasMotor', 'kotaBrong', 'kotaBrongLangsam', 'kotaRemBus', 'kotaJes', 'kotaRamai', 'kotaMotorKrl', 'kotaMotorMrt', 'kotaBerangkatMrt', 'kotaBerangkatLrt', 'kotaRelLuar', 'kotaRelDalam', 'kotaRem', 'kotaOrang', 'kotaDarurat', 'kotaUmumkan', 'kotaPanik', 'kotaJerit1', 'kotaJerit2', 'kotaJerit3', 'kotaApi', 'kotaSelang', 'kotaKabin', 'kotaSirenePolisi', 'kotaSireneAmbulans', 'kotaSirenePemadam', 'kotaKlaksonKereta', 'kotaKrl', 'kotaMrt', 'kotaPalang', 'kotaHeli', 'kotaStasiun', 'kotaPintu', 'kotaJalan', 'kotaBurung', 'kotaAir', 'kotaKlakson1', 'kotaKlakson2', 'kotaKlakson3', 'kotaMobil', 'kotaMobil2', 'kotaMotor', 'entrance', 'unibeam', 'unibeamHold', 'repulsorShot', 'ironStep', 'kiBurst', 'kiLoop', 'puffKurama', 'tarengan', 'bijuuRasen', 'damaTembak', 'damaLedak', 'damaIsi', 'damaSinar', 'damaBumi', 'bijuBakar', 'bijuNyala', 'bijuJubah', 'kyuubiPendek', 'chouBijuu', 'bijuudamaTeriak', 'kuramaAuman', 'segel', 'jutsu', 'asap', 'kuchiyose', 'jubah', 'langkah', 'mampat', 'gemuruh', 'rasenganKlasik', 'rasenganHantam', 'rasenganMinato', 'fuuton', 'kyuubi', 'rasengan', 'rasenshuriken', 'shurikenBlast', 'kagebunshin', 'oodama', 'odin', 'mjolnir', 'hum', 'allfather', 'peal', 'bigThunder', 'clap', 'theme', 'tenseNuke', 'tenseTornado', 'tenseQuake', 'tensePlanet', 'tenseStorm', 'kameVoice', 'kamePower', 'ultra', 'ssbVoice', 'dbs', 'powerup']; // 5,8 MB: jangan dimuat di HP kalau Abhaya Mudra tidak dipakai
const SAMPLES = { kotaBan: 'kota/ban.m4a', kotaStrobo: 'kota/strobo.m4a', kotaJepret: 'kota/jepret.m4a', kotaKuda: 'kota/kuda.m4a', kotaPolisi: 'kota/polisi.m4a', kotaMesinMobil: 'kota/mesinMobil.m4a', kotaGasMobil: 'kota/gasMobil.m4a', kotaMesinBus: 'kota/mesinBus.m4a', kotaGasBus: 'kota/gasBus.m4a', kotaMesinMotor: 'kota/mesinMotor.m4a', kotaGasMotor: 'kota/gasMotor.m4a', kotaBrong: 'kota/brong.m4a', kotaBrongLangsam: 'kota/brongLangsam.m4a', kotaRemBus: 'kota/remBus.m4a', kotaJes: 'kota/jes.m4a', kotaRamai: 'kota/ramai.m4a', kotaMotorKrl: 'kota/motorKrl.m4a', kotaMotorMrt: 'kota/motorMrt.m4a', kotaBerangkatMrt: 'kota/berangkatMrt.m4a', kotaBerangkatLrt: 'kota/berangkatLrt.m4a', kotaRelLuar: 'kota/relLuar.m4a', kotaRelDalam: 'kota/relDalam.m4a', kotaRem: 'kota/rem.m4a', kotaOrang: 'kota/orang.m4a', kotaDarurat: 'kota/darurat.m4a', kotaUmumkan: 'kota/umumkan.m4a', kotaPanik: 'kota/panik.m4a', kotaJerit1: 'kota/jerit1.m4a', kotaJerit2: 'kota/jerit2.m4a', kotaJerit3: 'kota/jerit3.m4a', kotaApi: 'kota/api.m4a', kotaSelang: 'kota/selang.m4a', kotaKabin: 'kota/kabin.m4a', kotaSirenePolisi: 'kota/sirenePolisi.m4a', kotaSireneAmbulans: 'kota/sireneAmbulans.m4a', kotaSirenePemadam: 'kota/sirenePemadam.m4a', kotaKlaksonKereta: 'kota/klaksonKereta.m4a', kotaJalan: 'kota/jalan.m4a', kotaBurung: 'kota/burung.m4a', kotaAir: 'kota/air.m4a', kotaKlakson1: 'kota/klakson1.m4a', kotaKlakson2: 'kota/klakson2.m4a', kotaKlakson3: 'kota/klakson3.m4a', kotaMobil: 'kota/mobil.m4a', kotaMobil2: 'kota/mobil2.m4a', kotaMotor: 'kota/motor.m4a', kotaKrl: 'kota/krl.m4a', kotaMrt: 'kota/mrt.m4a', kotaPalang: 'kota/palang.m4a', kotaHeli: 'kota/heli.m4a', kotaStasiun: 'kota/stasiun.m4a', kotaPintu: 'kota/pintu.m4a', entrance: 'ironman-entrance.m4a', repulsorShot: 'ironman-repulsor.m4a', unibeam: 'ironman-unibeam.m4a', unibeamHold: 'ironman-unibeam-hold.m4a', ironStep: 'ironman-walk.m4a', vo1: 'vo-1.m4a', vo2: 'vo-2.m4a', vo3: 'vo-3.m4a', voFight: 'vo-fight.m4a', /* aba-aba: Kenney Voiceover Pack Fighter, CC0 */ kiBurst: 'ki-burst.m4a', kiLoop: 'ki-loop.m4a', tenseNuke: 'tense-nuke.m4a', tenseTornado: 'tense-tornado.m4a', tenseQuake: 'tense-quake.m4a', tensePlanet: 'tense-planet.m4a', tenseStorm: 'tense-storm.m4a', puffKurama: 'naruto/puff-kurama.mp3', tarengan: 'naruto/rasen-tarengan.mp3', bijuuRasen: 'naruto/bijuu-rasenshuriken.mp3', damaTembak: 'naruto/bijuudama-tembak.mp3', damaLedak: 'naruto/bijuudama-ledak.mp3', damaIsi: 'naruto/dama-isi.mp3', damaSinar: 'naruto/dama-sinar.mp3', damaBumi: 'naruto/dama-bumi.mp3', bijuBakar: 'naruto/biju-terbakar.mp3', bijuNyala: 'naruto/biju-menyala.mp3', bijuJubah: 'naruto/biju-jubah.mp3', kyuubiPendek: 'naruto/kyuubi-pendek.mp3', chouBijuu: 'naruto/chou-bijuu.mp3', bijuudamaTeriak: 'naruto/bijuudama-teriak.mp3', kuramaAuman: 'naruto/kurama-auman.mp3', segel: 'naruto/segel.mp3', jutsu: 'naruto/jutsu-aktif.mp3', asap: 'naruto/asap.mp3', kuchiyose: 'naruto/kuchiyose.mp3', jubah: 'naruto/jubah-chakra.mp3', langkah: 'naruto/langkah.mp3', mampat: 'naruto/mampat.mp3', gemuruh: 'naruto/gemuruh.mp3', rasenganKlasik: 'rasengan/klasik.mp3', rasenganHantam: 'rasengan/shippuden-panjang.mp3', rasenganMinato: 'rasengan/minato.mp3', fuuton: 'naruto/fuuton-teriak.mp3', kyuubi: 'naruto/kyuubi-panjang.mp3', rasengan: 'rasengan.mp3', rasenshuriken: 'rasenshuriken.mp3', shurikenBlast: 'rasenshuriken-blast.mp3', kagebunshin: 'kagebunshin.mp3', oodama: 'oodama-voice.mp3', mjolnir: 'mjolnir.mp3', hum: 'mjolnir-hum.flac', allfather: 'allfather-theme.mp3', odin: 'allfather-voice.mp3', peal: 'thunder-peal.mp3', bigThunder: 'thunder-big.mp3', clap: 'thunder-clap.mp3', rain: 'rain-thunder.ogg', shake: 'shake.flac', rumble: 'rumble.wav', blast: 'explosion.wav', roar: 'roar.wav', laugh: 'laugh.ogg', charge: 'charge.wav', crackle: 'crackle.wav', bassDrop: 'bass-drop.mp3', nuclear: 'nuclear-explosion.mp3', massive: 'massive-explosion.mp3', missile: 'missile-launch.mp3', theme: 'abhaya-theme.mp3', rocket: 'rocket-launch.mp3', kameVoice: 'kame-voice.m4a', kamePower: 'kame-power.mp3', ultra: 'ultra-instinct.m4a', sunSong: 'sun-song.m4a', ssbVoice: 'ssb-voice.m4a', dbs: 'dbs-theme.m4a', powerup: 'powerup.flac' };

// V8 diesel: 8 ledakan per 2 putaran, tiap silinder sedikit beda supaya "bergelombang"
export function engineSamples(rate) {
  const cycle = 120 / BASE_RPM, cycles = 8, out = new Float32Array(Math.round(rate * cycle * cycles));
  const cylinder = [1, 0.62, 0.85, 0.55, 0.95, 0.7, 0.78, 0.6];
  for (let n = 0; n < cycles * 8; n++) {
    const start = Math.round((n + (Math.random() - 0.5) * 0.12) * cycle / 8 * rate);
    const amp = cylinder[n % 8] * (0.85 + Math.random() * 0.3), tone = 52 + (n % 8) * 3;
    for (let i = 0; i < rate * 0.09; i++) {
      const t = i / rate;
      const thump = Math.sin(2 * Math.PI * tone * t) * Math.exp(-t * 45);          // dentuman knalpot
      const clatter = (Math.random() * 2 - 1) * Math.exp(-t * 420) * 0.55;          // ketukan diesel
      const body = Math.sin(2 * Math.PI * 240 * t) * Math.exp(-t * 110) * 0.3;      // getar blok mesin
      out[(start + i + out.length) % out.length] += amp * (thump + clatter + body);  // melingkar: loop tanpa klik
    }
  }
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return out.map(v => v / peak * 0.95);
}

export function makeAudio(light = false) {
  const ctx = new AudioContext(light ? { sampleRate: 24000 } : {}); // HP: rekaman yang sudah didekode ikut laju ini, jadi memorinya separuh
  const master = ctx.createGain();
  master.gain.value = MASTER;
  // pembatas puncak, bukan pemampat berat: kompresor bawaan (ambang -24 dB, rasio 12) membuat semua suara kecil
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6; limiter.knee.value = 6; limiter.ratio.value = 4; limiter.attack.value = 0.003; limiter.release.value = 0.25;
  // penahan puncak terakhir: suara keras boleh dinaikkan tanpa pecah
  const wall = ctx.createDynamicsCompressor();
  wall.threshold.value = -3; wall.knee.value = 0; wall.ratio.value = 20; wall.attack.value = 0.001; wall.release.value = 0.12;
  const trim = ctx.createGain(); trim.gain.value = 0.9; // kompresor bawaan menaikkan sendiri keluarannya sedikit
  const out = ctx.createGain(), kenop = ctx.createGain(); out.connect(kenop).connect(ctx.destination); // kenop: volume dari menu Setting
   // semua suara (termasuk teriakan) lewat sini; 0 selama menu terbuka
  master.connect(limiter).connect(wall).connect(trim).connect(out);

  const gain = (value, to = master) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const filter = (type, frequency, q, to) => {
    const f = ctx.createBiquadFilter();
    Object.assign(f, { type });
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(to);
    return f;
  };
  const osc = (type, frequency, to) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = frequency;
    o.connect(to);
    o.start();
    return o;
  };

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const hiss = to => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    s.connect(to);
    s.start(0, Math.random() * 2);
  };

  // mesin: loop denyut -> distorsi lembut -> penguat bass -> lowpass
  const engineOut = gain(0.6);
  const engineFilter = filter('lowpass', 900, 0.7, engineOut);
  const bass = filter('lowshelf', 120, 1, engineFilter);
  bass.gain.value = 9;
  const drive = ctx.createWaveShaper();
  drive.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * 2.2));
  drive.connect(bass);
  const wave = engineSamples(ctx.sampleRate);
  const loop = ctx.createBuffer(1, wave.length, ctx.sampleRate);
  loop.copyToChannel(wave, 0);
  const engine = ctx.createBufferSource();
  engine.buffer = loop;
  engine.loop = true;
  engine.connect(drive);
  engine.start();
  const rumble = gain(0.2);
  const sub = osc('sine', 40, rumble);

  const turbo = gain(0);
  const whistle = osc('sine', 1800, turbo);
  const nos = gain(0);
  hiss(filter('bandpass', 2600, 0.6, nos));
  const roar = gain(0);
  hiss(filter('lowpass', 260, 1, roar));

  const sand = gain(0);
  hiss(filter('bandpass', 900, 0.7, sand));
  const wind = gain(0.04);
  const windFilter = filter('bandpass', 400, 0.8, wind);
  hiss(windFilter);
  osc('sine', 0.13, gain(180, windFilter.frequency)); // hembusan naik-turun
  const water = gain(0);
  hiss(filter('highpass', 1800, 0.5, water));

  // drone: dua rotor 6 bilah sedikit tidak selaras (berdengung), plus lengking motor dan desau udara
  const droneOut = gain(0);
  const droneTone = filter('peaking', 2200, 1, droneOut);
  droneTone.gain.value = 9;
  const buzz = gain(0.22, droneTone), whine = gain(0.05, droneTone), wash = gain(0.35, droneTone);
  const blades = [osc('sawtooth', 210, buzz), osc('sawtooth', 217, buzz), osc('square', 420, gain(0.25, buzz))];
  const motors = [osc('triangle', 2500, whine), osc('triangle', 2570, whine)];
  hiss(filter('bandpass', 1300, 0.5, wash));
  const truckBus = [engineOut, rumble, turbo, nos, roar, sand, water];
  const gale = gain(0);
  hiss(filter('lowpass', 520, 1.2, gale));
  const howlGain = gain(0), howl = filter('bandpass', 400, 7, howlGain);
  hiss(howl);
  const drops = gain(0);
  hiss(filter('highpass', 2400, 0.4, drops));
  const quakeBed = gain(0);
  hiss(filter('lowpass', 110, 2, quakeBed));
  const quakeTone = gain(0), deep = osc('sawtooth', 32, filter('lowpass', 90, 1, quakeTone));
  const set = (param, value) => param.setTargetAtTime(value, ctx.currentTime, 0.08);

  // gema raksasa: impuls buatan (noise yang meredup 4 detik)
  const hall = ctx.createConvolver(), impulse = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = impulse.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  hall.buffer = impulse;
  hall.connect(gain(0.35));

  const buffers = {}, reversed = {}, loading = {};
  const load = name => fetch(`./assets/sfx/${SAMPLES[name]}`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(data => ctx.decodeAudioData(data)).then(buffer => { buffers[name] = buffer; })
    .catch(e => console.warn('suara gagal dimuat', SAMPLES[name], e));
  for (const name of Object.keys(SAMPLES)) if (!LAZY.includes(name)) load(name); // musik panjang dimuat hanya saat dibutuhkan
  const backwards = name => reversed[name] ??= (() => {
    const from = buffers[name], to = ctx.createBuffer(from.numberOfChannels, from.length, from.sampleRate);
    for (let c = 0; c < from.numberOfChannels; c++) to.getChannelData(c).set(from.getChannelData(c).slice().reverse());
    return to;
  })();
  // potongan rekaman yang ujung dan pangkalnya sudah dilebur (crossfade x detik): diulang terus tanpa sentakan
  const seams = {}, seamless = (name, a, b, x) => seams[name + a + b] ??= (() => {
    const from = buffers[name], sr = from.sampleRate, i0 = Math.floor(a * sr), f = Math.floor(x * sr), n = Math.min(Math.floor(b * sr), from.length) - i0 - f, to = ctx.createBuffer(from.numberOfChannels, n, sr);
    for (let c = 0; c < from.numberOfChannels; c++) { const src = from.getChannelData(c), out = to.getChannelData(c); for (let i = 0; i < n; i++) { const k = i < f ? i / f * Math.PI / 2 : 0; out[i] = i < f ? src[i0 + i] * Math.sin(k) + src[i0 + n + i] * Math.cos(k) : src[i0 + i]; } }
    return to;
  })();
  // suara mengisi jurus: dua atau tiga lapis dengan panjang berbeda, jadi ulangannya tidak terdengar berpola. [rekaman, dari, sampai, lebur, laju, volume, nada tetap]
  const HOLDS = {
    rasengan: [['rasengan', 2.3, 4.62, 0.9, 1, 1], ['rasengan', 2.3, 4.62, 0.9, 0.71, 0.45], ['rasenganKlasik', 0.12, 2.36, 0.7, 1, 0.9]],
    odamaKurama: [['rasenganKlasik', 0.12, 2.36, 0.7, 0.78, 1.3], ['rasengan', 2.3, 4.62, 0.9, 0.6, 0.8], ['powerup', 2.6, 8.1, 1.4, 0.6, 0.35]],
    rasenshuriken: [['shurikenBlast', 1.05, 4.75, 1.2, 1, 1.9, true], ['rasenshuriken', 5.4, 9.3, 1.3, 1, 0.3]], // "nging" bilahnya: nada tetap 3,3 kHz (sama di rekaman ini dan di video Kakuzu), gemuruh angin hanya alas
    chou: [['shurikenBlast', 1.05, 4.75, 1.2, 1, 1.5, true], ['shurikenBlast', 1.05, 4.75, 1.2, 0.75, 0.7, true], ['rasengan', 2.3, 4.62, 0.9, 0.6, 0.5]],
    jubah: [['bijuJubah', 0.05, 1.6, 0.6, 1, 0.8], ['bijuJubah', 0.05, 1.6, 0.6, 0.77, 0.5]], // nyala jubah chakra selama Biju Mode
    tarengan: [['rasenganKlasik', 0.12, 2.36, 0.7, 1, 1], ['rasengan', 2.3, 4.62, 0.9, 0.84, 0.8], ['rasengan', 2.3, 4.62, 0.9, 1.19, 0.5], ['powerup', 2.6, 8.1, 1.4, 0.7, 0.35]],
    clash: [['kiLoop', 0.6, 14.2, 2.5, 1, 1.5], ['kiLoop', 3, 12.5, 2, 0.72, 1.1], ['powerup', 2.6, 8.1, 1.4, 0.7, 0.6], ['rumble', 1, 18, 3, 0.7, 0.9]], // adu jurus
    dama: [['damaLedak', 3.3, 7.3, 1.2, 1, 0.7], ['rasengan', 2.3, 4.62, 0.9, 0.42, 1.1], ['powerup', 2.6, 8.1, 1.4, 0.55, 0.5], ['rasenshuriken', 5.4, 9.3, 1.3, 0.5, 0.6]]
  };
  const hold = (kind, { volume = 1, fade = 0.8 } = {}) => {
    const out = ctx.createGain(), t = ctx.currentTime, layers = HOLDS[kind].filter(([n]) => buffers[n]).map(([n, a, b, x, rate, v, fixed]) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = seamless(n, a, b, x); s.loop = true; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(out); s.start(t, Math.random() * s.buffer.duration * 0.5); playing.add(s); return { s, rate, fixed }; });
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(volume, t + fade); out.connect(front); let over = false;
    const handle = {
      level(k) { if (over) return; for (const { s, rate, fixed } of layers) if (!fixed) s.playbackRate.setTargetAtTime(rate * (1 + 0.16 * k), ctx.currentTime, 0.4); if (ctx.currentTime > t + fade) out.gain.setTargetAtTime(volume * (1 + 0.35 * k), ctx.currentTime, 0.3); }, // k 0..1: makin penuh makin tinggi dan keras
      stop(f = 0.4) { if (over) return; over = true; handles.delete(handle); const now = ctx.currentTime; out.gain.cancelScheduledValues(now); out.gain.setTargetAtTime(0, now, f / 3); for (const { s } of layers) { try { s.stop(now + f * 1.6); } catch { /* sudah berhenti */ } s.onended = () => { playing.delete(s); s.disconnect(); }; } setTimeout(() => out.disconnect(), f * 1600 + 300); }
    };
    handles.add(handle); return handle;
  };
  const playing = new Set(), handles = new Set();
  // suara kamehameha 2,2x lebih keras, dan selama skill aktif suara lain (ledakan, dll.) diredam supaya kamehameha selalu paling dominan
  const VOICE = new Set(['kagebunshin', 'oodama', 'fuuton', 'kuchiyose', 'chouBijuu', 'bijuuRasen', 'bijuudamaTeriak', 'tarengan', 'kuramaAuman', 'kyuubi', 'kyuubiPendek']), ROAR = new Set(['kuramaAuman', 'kyuubi', 'kyuubiPendek']); // teriakan Naruto dan auman Kurama: paling depan, efek lain mengecil selama ia berteriak
  const duckFront = gain(1), duckOthers = gain(1), front = gain(1, duckFront); let duckEnd = 0; // teriakan mengecilkan efek lewat duck*, terpisah dari dim(): dulu keduanya berebut satu gain, jadi efek bisa tertinggal pelan
  // teriakan punya jalur keluar sendiri dengan pembatas sendiri: kalau lewat master, ledakan yang riuh ikut menekannya
  const speech = ctx.createGain(), guard = ctx.createDynamicsCompressor(); speech.gain.value = LOUD_VOICE; Object.entries({ threshold: -3, knee: 2, ratio: 14, attack: 0.002, release: 0.12 }).forEach(([k, v]) => { guard[k].value = v; }); speech.connect(guard).connect(out);
  const THUNDER = new Set(['entrance', 'unibeam', 'unibeamHold', 'repulsorShot', 'puffKurama', 'tarengan', 'bijuuRasen', 'damaTembak', 'damaLedak', 'damaIsi', 'damaSinar', 'damaBumi', 'bijuBakar', 'bijuNyala', 'bijuJubah', 'kyuubiPendek', 'chouBijuu', 'bijuudamaTeriak', 'kuramaAuman', 'segel', 'jutsu', 'asap', 'kuchiyose', 'jubah', 'langkah', 'mampat', 'gemuruh', 'rasenganKlasik', 'rasenganHantam', 'rasenganMinato', 'fuuton', 'kyuubi', 'peal', 'bigThunder', 'clap', 'mjolnir', 'hum', 'allfather', 'odin', 'rasengan', 'rasenshuriken', 'shurikenBlast', 'kagebunshin', 'oodama']); // guntur, palu, dan lagu Thor: ikut jalur depan, tanpa dikeraskan
  const KAME = new Set(['kiBurst', 'kiLoop', 'tenseNuke', 'tenseTornado', 'tenseQuake', 'tensePlanet', 'tenseStorm', 'kameVoice', 'kamePower', 'ultra', 'ssbVoice', 'dbs', 'powerup', ...THUNDER]);
  let booms = [], loud = [], gemuruhAt = -9; const LOUD = 7; // jumlah volume yang masih berbunyi (disaring dari suara sunyi dan loop latar)
  const others = gain(1, duckOthers); // semua suara selain kamehameha/musik; dim() meredamnya, termasuk yang sedang berbunyi
  const belah = gain(0, others); hiss(filter('highpass', 1300, .5, belah)); hiss(filter('bandpass', 420, .6, belah)); hiss(filter('lowpass', 130, .8, gain(3.2, belah))); // air yang terbelah orang terbang rendah
  // putar rekaman; rate < 1 = lebih berat dan lambat, wet = porsi gema
  const play = (name, { volume = 1, rate = 1, delay = 0, wet = 0, length, loop = false, reverse = false, offset = 0, loopStart, loopEnd, until, pan = 0 } = {}) => {
    if (!buffers[name]) return;
    const k = name === 'theme' ? 3.2 : name === 'kameVoice' ? 3.6 : name === 'kamePower' ? 1.2 : THUNDER.has(name) ? 1 : KAME.has(name) ? 2.4 : 1; // chant dan "HA" paling depan
    volume *= k * (VOICE.has(name) ? 1.5 : 1) * (ROAR.has(name) ? 1.9 : 1); if (VOICE.has(name)) { wet = Math.max(wet, 0.3); /* gema menyambung ujung teriakan yang rekamannya pendek */ const t0 = ctx.currentTime + delay; duckEnd = Math.max(duckEnd, t0 + (length ?? (buffers[name].duration - offset) / rate) - 0.2); for (const bus of [duckFront, duckOthers]) { bus.gain.cancelScheduledValues(t0); bus.gain.setTargetAtTime(ROAR.has(name) ? 0.65 : 0.4, t0, 0.09); bus.gain.setTargetAtTime(1, duckEnd, 0.35); } }
    let share = null; if (!(KAME.has(name) || name === 'theme' || name === 'sunSong')) { // anggaran kekerasan: banyak dentuman serentak (tepukan Abhaya, runtuhan) membuat limiter menekan SEMUA suara sampai terdengar mati
      const t0 = ctx.currentTime + delay, dur = Math.min(length ?? (buffers[name].duration / Math.max(rate, 0.1)), 6);
      loud = loud.filter(l => l.end > ctx.currentTime); let load = 0; for (const l of loud) if (l.start <= t0 + 0.3) load += l.v;
      if (load > LOUD * 2.5 && !loop) return; // sudah terlalu riuh: dentuman tambahan tidak terdengar dan hanya memberati limiter (ratusan gedung runtuh sekaligus)
      if (load + volume > LOUD) volume *= Math.max(0.12, LOUD / (load + volume));
      loud.push(share = { start: t0, end: t0 + dur, v: volume * (name === 'rumble' || name === 'shake' ? 0.5 : 1) });
    }
    const stereo = pan ? ctx.createStereoPanner() : null; if (stereo) { stereo.pan.value = pan; stereo.connect(others); }
    const source = ctx.createBufferSource(), g = gain(volume, stereo ? stereo : VOICE.has(name) ? speech : KAME.has(name) || name === 'theme' || name === 'sunSong' ? front : others), start = ctx.currentTime + delay;
    source.buffer = reverse ? backwards(name) : buffers[name];
    source.playbackRate.value = rate;
    source.loop = loop;
    if (loop && loopEnd) { source.loopStart = loopStart ?? 0; source.loopEnd = loopEnd; } // ulang hanya bagian tengah yang stabil
    if (loop) source.connect(g); else { // ujung rekaman dilebur: banyak potongan berhenti (atau mulai, kalau offset) di tengah bunyi keras dan terdengar terpotong
      const edge = gain(offset ? 0 : 1, g), life = ((until ?? source.buffer.duration) - offset) / rate, tail = VOICE.has(name) && !ROAR.has(name) || until ? 0.1 : Math.min(0.45, life * 0.2);
      if (offset) { edge.gain.setValueAtTime(0, start); edge.gain.linearRampToValueAtTime(1, start + 0.008); }
      edge.gain.setValueAtTime(1, start + life - tail); edge.gain.linearRampToValueAtTime(0, start + life); source.connect(edge);
    }
    const send = ctx.createGain();
    send.gain.value = wet;
    g.connect(send).connect(hall);
    if (until) source.start(start, offset, until - offset); else source.start(start, offset); // until: berhenti tepat di detik ini dalam rekaman
    if (length) { g.gain.setValueAtTime(volume, start + length * 0.7); g.gain.linearRampToValueAtTime(0, start + length); source.stop(start + length); }
    playing.add(source);
    source.onended = () => { playing.delete(source); handles.delete(handle); handle.ended = true; g.disconnect(); send.disconnect(); stereo?.disconnect(); };
    // stop(fade): suara mengecil halus lalu berhenti, tidak terpotong tiba-tiba
    const handle = { get at() { return ctx.currentTime - start; }, stop(fade = 0.4) {
      const t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + fade); if (share) share.end = Math.min(share.end, t + fade); // jatah kerasnya dikembalikan
      try { source.stop(t + fade + 0.02); } catch { /* sudah selesai */ }
    }, level(v) { g.gain.setTargetAtTime(v * k, ctx.currentTime, 0.12); }, rate(v) { source.playbackRate.setTargetAtTime(v, ctx.currentTime, 0.2); }, geser(p) { stereo?.pan.setTargetAtTime(p, ctx.currentTime, 0.12); } }; // geser: arah kiri kanan, hanya kalau dimulai dengan pan
    handles.add(handle);
    return handle;
  };
  // bencana dibatalkan: semua musik dan efek suara yang sedang berjalan mengecil halus, lalu berhenti
  const fadeOut = (fade = 2.5) => { for (const h of [...handles]) h.stop(fade); others.gain.setTargetAtTime(1, ctx.currentTime, 0.8); };
  return {
    play, hold, fadeOut,
    dim: v => { others.gain.setTargetAtTime(v, ctx.currentTime, 0.2); },
    preload: name => buffers[name] ? Promise.resolve() : (loading[name] ??= load(name)), // satu unduhan saja walau dipanggil berulang
    stopAll() { for (const source of playing) source.stop(); },
    forget: name => { delete buffers[name]; delete loading[name]; }, // lagu panjang yang sudah selesai: hasil dekodenya (±60 MB) dilepas
    update(speed, gas, boost, airborne, inWater) {
      const rpm = engineRpm(speed) + (boost ? 600 : 0), v = Math.abs(speed), load = gas || boost;
      set(engine.playbackRate, rpm / BASE_RPM);
      set(sub.frequency, rpm / 15);
      set(engineFilter.frequency, 450 + rpm * 0.35 + (load ? 900 : 0));
      set(engineOut.gain, load ? 0.75 : 0.45);
      set(rumble.gain, load ? 0.28 : 0.16);
      set(whistle.frequency, 900 + rpm * 1.3);
      set(turbo.gain, load ? Math.min(v / TOP, 1) * 0.018 : 0);
      set(nos.gain, boost ? 0.3 : 0);
      set(roar.gain, boost ? (airborne ? 0.9 : 0.6) : 0);
      set(sand.gain, inWater || airborne ? 0 : Math.min(v / TOP, 1) * 0.3);
      set(water.gain, inWater ? Math.min(v / 10, 1) * 0.35 : 0);
      set(wind.gain, 0.04 + v * 0.004);
    },
    // power 0..1 = putaran rotor; distance = jarak ke kamera
    drone(power, distance) {
      const volume = power > 0 ? Math.min(0.9, (0.35 + power * 0.55) * 8 / (8 + distance * 0.6)) : 0;
      set(droneOut.gain, volume);
      const base = 150 + power * 190;
      [1, 1.032, 2.01].forEach((ratio, i) => set(blades[i].frequency, base * ratio));
      motors.forEach((m, i) => set(m.frequency, base * (11.8 + i * 0.35)));
    },
    // truk tidak dipakai: mesinnya diam (karakter lain tidak ada di dunia)
    still(on) { out.gain.value = on ? 0 : 1; if (on && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); }, // menu sunyi total: cuaca, angin, dan jurus lawan di multiplayer ikut diam
    duck(on) { truckBus.forEach(g => g.disconnect()); if (!on) truckBus.forEach(g => g.connect(master)); },
    // ledakan: dentum sub turun nada + letupan noise yang meredup; makin jauh makin teredam
    boom(distance) {
      const near = 25 / (25 + distance), now = ctx.currentTime;
      booms = booms.filter(t => now - t < 1.6); if (booms.length >= 5 || (booms.length && now - booms.at(-1) < 0.09)) return; booms.push(now); // ledakan gedung dibatasi: maksimal 5 dalam 1,6 detik, tiap ≥0,09 detik
      // rekaman ledakan besar; makin jauh makin pelan dan sedikit lebih berat. Sintesis di bawah hanya cadangan sebelum file termuat
      if (buffers.massive) return play('massive', { volume: 0.35 + 3.2 * near, rate: 0.92 + Math.random() * 0.16 - 0.15 * (1 - near), wet: 0.3 * (1 - near) });
      const g = gain(0), low = filter('lowpass', 300 + 2500 * near, 0.7, g);
      g.gain.setValueAtTime(1.6 * near + 0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.connect(low);
      source.start(now);
      source.stop(now + 1.8);
      const sub = ctx.createOscillator();
      sub.frequency.setValueAtTime(90, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 0.9);
      sub.connect(g);
      sub.start(now);
      sub.stop(now + 1.8);
      source.onended = () => g.disconnect();
    },
    launch() {
      if (buffers.missile) return play('missile', { volume: 1.6, rate: 0.97 + Math.random() * 0.06 }); // rekaman peluncuran; sintesis di bawah cadangan
      const now = ctx.currentTime, g = gain(0), band = filter('bandpass', 1400, 1.2, g);
      g.gain.setValueAtTime(0.5, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      band.frequency.exponentialRampToValueAtTime(300, now + 0.35);
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.connect(band);
      source.start(now);
      source.stop(now + 0.35);
      source.onended = () => g.disconnect();
    },
    // desir benda berat menyapu udara (putaran dan lemparan palu Thor)
    whoosh(volume = 1) {
      const now = ctx.currentTime, g = gain(0, others), band = filter('bandpass', 260, 1.1, g), source = ctx.createBufferSource();
      g.gain.setValueAtTime(0.001, now); g.gain.exponentialRampToValueAtTime(1.5 * volume, now + 0.09); g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      band.frequency.exponentialRampToValueAtTime(950, now + 0.1); band.frequency.exponentialRampToValueAtTime(220, now + 0.3);
      source.buffer = noise; source.connect(band); source.start(now, Math.random()); source.stop(now + 0.3);
      source.onended = () => g.disconnect();
    },
    // unibeam Iron Man: potongan utuh dari film (scripts/unibeam-sfx.py), mengisi 1,33 dtk, meledak, meluruh; from = mulai dari detik ini
    unibeam: (volume = 1, rate = 1, from = 0) => play('unibeam', { volume, rate, offset: from, wet: 0.18 }) ?? null,
    unibeamHold(volume = 1) { const h = play('unibeamHold', { volume: 0.001, loop: true, loopStart: 0.2, loopEnd: 2.16, wet: 0.18 }); h?.level(volume); return h ?? null; }, // nada puncaknya selama tombol ditahan
    // repulsor Iron Man, disintesis: 'charge' = dengung naik melengking, 'fire' = sentakan energi
    repulsor(kind = 'fire', length = 1.2, volume = 1) {
      // rekaman dari pemilik game: 3 tembakan pendek (petak 1,2 dtk), satu tembakan penuh, dengung bersiap. Sintesis di bawah untuk cadangan sebelum berkasnya termuat
      const cut = { tap: () => { const i = 1.2 * Math.floor(Math.random() * 3); return [i, i + 1]; }, full: () => [3.6, 5.4], ready: () => [5.6, 6.05] }[kind]?.();
      if (cut && play('repulsorShot', { volume, offset: cut[0], until: cut[1], rate: 0.96 + Math.random() * 0.08, wet: 0.12 })) return;
      if (cut) { if (kind === 'ready') return; kind = 'fire'; }
      const now = ctx.currentTime;
      const tone = (type, from, to, dur, peak, start = 0, to_ = null) => {
        const o = ctx.createOscillator(), g = gain(0, others), low = filter('lowpass', 7000, 0.8, g);
        o.type = type; o.frequency.setValueAtTime(from, now + start); o.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + start + dur);
        g.gain.setValueAtTime(0.001, now + start); g.gain.exponentialRampToValueAtTime(peak * volume, now + start + Math.min(0.06, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        o.connect(low); o.start(now + start); o.stop(now + start + dur + 0.05); o.onended = () => g.disconnect(); return o;
      };
      const hiss = (freq, q, dur, peak, start = 0) => {
        const g = gain(0, others), band = filter('bandpass', freq, q, g), src = ctx.createBufferSource();
        g.gain.setValueAtTime(0.001, now + start); g.gain.exponentialRampToValueAtTime(peak * volume, now + start + 0.02); g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        src.buffer = noise; src.connect(band); src.start(now + start, Math.random()); src.stop(now + start + dur + 0.05); src.onended = () => g.disconnect();
      };
      if (kind === 'charge') { tone('sawtooth', 260, 2600, length, 0.22); tone('sine', 520, 5200, length, 0.28); tone('triangle', 130, 1300, length, 0.3); hiss(5000, 2, length, 0.25); }
      else if (kind === 'fire') { tone('sawtooth', 1800, 140, 0.5, 0.5); tone('sine', 3200, 220, 0.35, 0.4); tone('sine', 90, 35, 0.8, 1.4); hiss(1800, 0.7, 0.35, 1.4); hiss(300, 0.8, 0.7, 1.2, 0.03); }
    },
    // suara asisten (JARVIS): ucapan sintesis bawaan browser, pria Inggris, rendah dan tenang; senyap saat suara dimatikan
    jarvis(text) {
      if (master.gain.value === 0 || out.gain.value === 0 || typeof speechSynthesis === 'undefined') return;
      const u = new SpeechSynthesisUtterance(text), voices = speechSynthesis.getVoices(); u.lang = 'en-GB'; u.rate = 0.95; u.pitch = 0.8; u.volume = 0.9;
      u.voice = voices.find(v => /en-GB/i.test(v.lang) && /daniel|male|arthur|oliver/i.test(v.name)) ?? voices.find(v => /en-GB/i.test(v.lang)) ?? null;
      speechSynthesis.speak(u);
    },
    // gemuruh panjang: dentum sangat rendah, noise bergulung, lalu gema susulan
    nuke() {
      const now = ctx.currentTime;
      const layer = (start, peak, length, from, to) => {
        const g = gain(0), low = filter('lowpass', from, 0.7, g);
        g.gain.setValueAtTime(0.001, now + start);
        g.gain.exponentialRampToValueAtTime(peak, now + start + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + start + length);
        low.frequency.setValueAtTime(from, now + start);
        low.frequency.exponentialRampToValueAtTime(to, now + start + length);
        const source = ctx.createBufferSource();
        source.buffer = noise;
        source.loop = true;
        source.connect(low);
        source.start(now + start);
        source.stop(now + start + length);
        source.onended = () => g.disconnect();
      };
      layer(0, 3.5, 4, 6000, 150);     // hantaman
      layer(0.1, 3, 24, 240, 45);      // gemuruh panjang
      layer(1.5, 1.6, 12, 700, 70);    // gema susulan
      layer(5, 1.2, 18, 380, 50);
      layer(2.5, 0.5, 26, 900, 250);   // badai api
      const g = gain(0), sub = ctx.createOscillator();
      g.gain.setValueAtTime(3, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 14);
      sub.frequency.setValueAtTime(80, now);
      sub.frequency.exponentialRampToValueAtTime(22, now + 9);
      sub.connect(g);
      sub.start(now);
      sub.stop(now + 14);
      sub.onended = () => g.disconnect();
    },
    // matahari menyusun diri: dengung naik perlahan lalu dilepas saat menyala
    rebirth(length) {
      const now = ctx.currentTime, g = gain(0), low = filter('lowpass', 200, 3, g);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.5, now + length * 0.9);
      g.gain.exponentialRampToValueAtTime(0.001, now + length + 1.5);
      low.frequency.exponentialRampToValueAtTime(3000, now + length * 0.9);
      const voices = [55, 82.5, 110.6].map(hz => {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(hz / 2, now);
        o.frequency.exponentialRampToValueAtTime(hz * 2, now + length * 0.9);
        o.connect(low);
        o.start(now);
        o.stop(now + length + 1.5);
        return o;
      });
      voices[0].onended = () => g.disconnect();
    },
    // suasana bencana, 0..1: angin badai, derasnya hujan, gemuruh tanah
    ambience(windiness, rain, rumbling) {
      set(gale.gain, windiness * 0.9);
      set(howl.frequency, 260 + windiness * 420 + Math.random() * 90);
      set(howlGain.gain, windiness * 0.5);
      set(drops.gain, rain * 0.3);
      set(quakeBed.gain, rumbling * 1.3);
      set(quakeTone.gain, rumbling * 0.7);
      set(deep.frequency, 27 + Math.random() * 14);
    },
    // guntur: rekaman guntur Thor (sambaran tajam kalau dekat, lalu gemuruh bergulung), tertunda sesuai jarak; sintesis di bawahnya cadangan sebelum rekaman termuat
    thunder(distance) {
      const start = ctx.currentTime + Math.min(2.5, distance / 160), near = 40 / (40 + distance), siap = ['clap', 'bigThunder', 'peal'].filter(n => !buffers[n]).map(n => loading[n] ??= load(n)).length === 0;
      if (siap) { const delay = start - ctx.currentTime, rate = 0.88 + Math.random() * 0.22; if (near > 0.22) play('clap', { offset: 0.5, delay, volume: 0.25 + 0.75 * near, rate, wet: 0.2 });
        if (start - gemuruhAt > 1.1) { gemuruhAt = start; const besar = Math.random() < 0.55; play(besar ? 'bigThunder' : 'peal', { offset: besar ? 0.08 : 0.35, delay: delay + 0.06, volume: (0.3 + 0.7 * near) * (besar ? 0.85 : 2.2), rate: rate * (0.8 + 0.2 * near), wet: 0.3 * (1 - near) }); } return; }
      const layer = (offset, peak, length, type, from, to) => {
        const g = gain(0), band = filter(type, from, 0.8, g);
        g.gain.setValueAtTime(0.001, start + offset);
        g.gain.exponentialRampToValueAtTime(peak, start + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, start + offset + length);
        band.frequency.setValueAtTime(from, start + offset);
        band.frequency.exponentialRampToValueAtTime(to, start + offset + length);
        const source = ctx.createBufferSource();
        source.buffer = noise;
        source.loop = true;
        source.connect(band);
        source.start(start + offset);
        source.stop(start + offset + length);
        source.onended = () => g.disconnect();
      };
      layer(0, 0.2 + 2.2 * near, 0.35, 'highpass', 1800, 900);
      layer(0.05, 0.6 + 2 * near, 2.5, 'lowpass', 900, 80);
      layer(0.4, 0.5 + near, 4.5, 'lowpass', 200, 45);
    },
    // benda tercebur: dentum rongga yang menutup lalu desis tetes; R = jari-jari rongga (m), makin besar makin rendah dan panjang
    cebur(R, jarak = 0) {
      const now = ctx.currentTime, k = Math.min(1.6, .35 + R * .45) / (1 + jarak / (14 + 20 * R)); if (k < .02) return; const T = .35 + .5 * Math.sqrt(R);
      for (const [jenis, f0, f1, tunda, lama, kuat] of [['lowpass', 900 / (1 + R), 120 / (1 + .4 * R), 0, T, 1.5], ['bandpass', 1500, 700, .03, T * 1.6, .5], ['highpass', 2600, 4200, .12, T * 2.4, .16]]) {
        const g = gain(0, others), f = filter(jenis, f0, .8, g), s = ctx.createBufferSource(), t = now + tunda; g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(kuat * k, t + .025); g.gain.exponentialRampToValueAtTime(.001, t + lama); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + lama);
        s.buffer = noise; s.loop = true; s.connect(f); s.start(t, Math.random()); s.stop(t + lama + .05); s.onended = () => g.disconnect(); }
    },
    belah(k) { const g = belah.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.75 * k, t, .08); g.setTargetAtTime(0, t + .12, .25); }, // tidak dipanggil lagi: reda sendiri
    thud(strength) {
      const g = gain(0), low = filter('lowpass', 180, 1, g);
      g.gain.setValueAtTime(Math.min(1.5, strength / 10), ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.connect(low);
      source.start();
      source.stop(ctx.currentTime + 0.5);
      source.onended = () => g.disconnect();
    },
    volume(v) { kenop.gain.setTargetAtTime(v, ctx.currentTime, 0.03); },
    toggle() {
      const muted = master.gain.value > 0;
      master.gain.value = muted ? 0 : MASTER; speech.gain.value = muted ? 0 : LOUD_VOICE;
      return muted;
    },
    resume: () => ctx.resume(),
    state: () => ctx.state
  };
}
