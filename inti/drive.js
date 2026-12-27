// Fisika arcade tanpa library, dipisah supaya bisa dites di Node.
export const DESERT_LIMIT = 1400; export let LIMIT = DESERT_LIMIT; // setengah lebar area main; peta lain (kota) memakai batas sendiri lewat setLimit (impor ES adalah ikatan hidup, jadi semua modul ikut berubah)
export const setLimit = v => { LIMIT = v; };

export const TOP = 23, BOOST_TOP = 45, CEILING = 40; // m/s, m/s, m
// skala efek bencana dan batas terbang: 1 di gurun, 3 di kota (bencana lebih besar, langit lebih tinggi)
export const FX = { k: 1 };

// ketinggian truk: naik selama Shift+Spasi, jatuh dengan gravitasi. Mengembalikan kecepatan benturan saat mendarat.
export function fly(car, input, ground, dt) {
  const thrust = input.boost && input.brake;
  if (!car.airborne && !thrust) { car.y = ground; car.vy = 0; return 0; }
  if (!car.airborne) { car.airborne = true; car.y = ground; car.vy = 6; }
  const lift = FX.k > 1 ? 1.3 : 1; // kota: tanjakan lebih cepat supaya puncak Monas terjangkau
  car.vy += (thrust ? 14 * lift : -18) * dt;
  if (thrust) car.vy = Math.min(car.vy, 14 * lift);
  car.y += car.vy * dt;
  const top = CEILING * (FX.k > 1 ? 5 : 1);
  if (car.y > ground + top) { car.y = ground + top; car.vy = Math.min(car.vy, 0); }
  if (car.y > ground || car.vy > 0) return 0;
  const impact = -car.vy;
  car.airborne = false; car.y = ground; car.vy = 0;
  return impact;
}

// benda tercebur: separuh energi geraknya membuka rongga setengah bola di air. Energi potensial rongga berjari-jari R = pi rho g R^4 / 4, jadi R = (4 (E/2) / (pi rho g))^(1/4)
// (neraca energi Engel untuk tumbukan cairan). m kg, v m/dtk -> R rongga, tinggi mahkota dan semburan tengah (m), laju tetes, laju riak (gelombang gravitasi, panjang 2R)
export function hitungCebur(m, v) {
  const g = 9.81, E = .5 * m * v * v, R = (2 * E / (Math.PI * 1000 * g)) ** .25, mahkota = Math.min(1.3 * R, v * v / (2 * g) * 1.5);
  return { E, R, mahkota, semburan: v > 3 ? 1.6 * R : 0, laju: Math.sqrt(2 * g * mahkota), riak: Math.sqrt(g * R / Math.PI), waktu: Math.sqrt(2 * R / g) };
}
// terbang rendah di atas air: udara yang didorong badan membelah permukaannya. h = tinggi di atas air (m), v laju mendatar, besar = tinggi badan (m) -> setengah lebar alurnya (m); 0 = terlalu tinggi atau terlalu pelan
export function lebarBelah(h, v, besar) {
  const capai = Math.min(14, 1.3 * besar + .08 * v), dekat = Math.max(0, 1 - Math.max(0, h) / capai), a = Math.max(0, Math.min(1, (v - 5) / 20));
  return Math.min(4.5, dekat * a * a * (3 - 2 * a) * (.5 * besar + .02 * v));
}
export const massaBadan = tinggi => 12.9 * tinggi ** 3; // 75 kg pada 1,8 m; raksasa sebanding pangkat tiga tingginya

export function step(car, input, dt) {
  const gas = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  car.speed += (gas * 9 + (input.boost ? 30 : 0)) * dt;
  const braking = input.brake && !input.boost; // Shift+Spasi = terbang, bukan rem
  car.speed *= Math.exp(-(braking ? 2.5 : car.airborne ? 0.05 : 0.35) * dt); // gesekan pasir
  // setelah NOS dilepas kecepatan turun bertahap ke batas normal, tidak mendadak
  const top = input.boost ? BOOST_TOP : Math.max(TOP, Math.min(BOOST_TOP, car.speed) - 12 * dt);
  car.speed = Math.max(-7, Math.min(top, car.speed));

  const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  // belok sebanding kecepatan: diam tidak bisa muter, mundur arahnya terbalik
  car.heading += turn * 0.8 * dt * Math.max(-1, Math.min(1, car.speed / 8));

  car.x += Math.sin(car.heading) * car.speed * dt;
  car.z += Math.cos(car.heading) * car.speed * dt;
  car.x = Math.max(-LIMIT, Math.min(LIMIT, car.x));
  car.z = Math.max(-LIMIT, Math.min(LIMIT, car.z));
}

// resolusi adaptif: turunkan saat fps rendah, naikkan lagi saat longgar
export function nextRatio(fps, ratio, max, min = 0.75) {
  if (fps < 40) return Math.max(min, ratio * 0.85);
  if (fps < 54) return Math.max(min, ratio * 0.92); // 45-53 fps: sebagian frame terlewat, terasa patah-patah
  if (fps > 57) return Math.max(ratio, Math.min(max, ratio * 1.1)); // lancar tidak pernah menurunkan, walau batas yang dipelajari lebih rendah
  return ratio;
}

// putaran mesin dari kecepatan, dengan 4 gigi: naik lalu turun saat pindah gigi
export function engineRpm(speed) {
  const tops = [5, 10, 16, 23], v = Math.abs(speed);
  const i = tops.findIndex(t => v <= t), gear = i < 0 ? 3 : i;
  const low = gear ? tops[gear - 1] : 0;
  return (gear ? 1200 : 700) + Math.min(1, (v - low) / (tops[gear] - low)) * (gear ? 900 : 1400);
}

// ---- drone: mengikuti cara kerja drone kamera sungguhan ----
export const DRONE = { max: 14, sport: 28, climb: 6, ceiling: 120, skid: 0.18, lowBattery: 20 };
export const makeDroneState = () => ({ x: 0, y: 0, z: 0, heading: 0, vx: 0, vy: 0, vz: 0, pitch: 0, roll: 0, battery: 100, rth: false, landed: true });

// home = posisi truk. Tanpa input drone menahan posisi (position & altitude hold).
export function stepDrone(d, input, dt, ground, home) {
  const floor = ground + DRONE.skid, dx = home.x - d.x, dz = home.z - d.z, dist = Math.hypot(dx, dz);
  let fwd = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  let side = (input.strafeRight ? 1 : 0) - (input.strafeLeft ? 1 : 0);
  let yaw = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  let lift = (input.brake ? 1 : 0) - (input.descend ? 1 : 0);
  const top = input.boost ? DRONE.sport : DRONE.max;

  if (fwd || side || yaw || lift) d.rth = d.rth && d.battery <= DRONE.lowBattery; // stik membatalkan RTH
  if (d.battery <= DRONE.lowBattery && !d.landed && dist > 5) d.rth = true;       // baterai lemah: pulang otomatis
  if (d.rth) {
    side = 0;
    if (dist > 4) { // naik ke ketinggian aman, hadapkan hidung ke rumah, terbang
      const error = Math.atan2(Math.sin(Math.atan2(dx, dz) - d.heading), Math.cos(Math.atan2(dx, dz) - d.heading));
      yaw = Math.max(-1, Math.min(1, error * 2));
      lift = d.y < floor + 15 ? 1 : 0;
      fwd = Math.abs(error) < 0.5 ? Math.min(1, dist / 20) : 0;
    } else { fwd = 0; yaw = 0; lift = -0.6; }
  }
  if (d.battery <= 0) { fwd = side = yaw = 0; lift = -0.6; }

  d.heading += yaw * 1.9 * dt;
  const s = Math.sin(d.heading), c = Math.cos(d.heading), ease = 1 - Math.exp(-2.5 * dt);
  d.vx += ((s * fwd - c * side) * top - d.vx) * ease;
  d.vz += ((c * fwd + s * side) * top - d.vz) * ease;
  d.vy += (lift * DRONE.climb * (FX.k > 1 ? 1.5 : 1) - d.vy) * (1 - Math.exp(-4 * dt));
  if (d.landed && lift <= 0) { d.vx = d.vy = d.vz = 0; }
  d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
  d.x = Math.max(-LIMIT, Math.min(LIMIT, d.x));
  d.z = Math.max(-LIMIT, Math.min(LIMIT, d.z));
  d.y = Math.min(d.y, floor + DRONE.ceiling * (FX.k > 1 ? 3 : 1));
  d.landed = d.y <= floor + 0.01 && d.vy <= 0;
  if (d.y <= floor) { d.y = floor; d.vy = Math.max(0, d.vy); }
  if (d.landed) d.rth = false;

  // quadcopter/multirotor bergerak dengan memiringkan badan ke arah tujuan
  d.pitch = (d.vx * s + d.vz * c) / DRONE.sport * 0.6;
  d.roll = (-d.vx * c + d.vz * s) / DRONE.sport * 0.6;

  const charging = d.landed && Math.hypot(home.x - d.x, home.z - d.z) < 8;
  const drain = d.landed ? 0 : input.boost ? 0.8 : 0.4; // persen per detik
  d.battery = Math.max(0, Math.min(100, d.battery + (charging ? 8 : -drain) * dt));
}

// ---- tembakan ----
// majukan roket sedikit demi sedikit supaya tidak menembus sasaran; kembalikan titik benturan atau null
export function stepShot(pos, vel, dt, heightAt, targets, res = 0.5) {
  const steps = Math.ceil(Math.hypot(vel.x, vel.y, vel.z) * dt / res) || 1;
  for (let i = 0; i < steps; i++) {
    pos.x += vel.x * dt / steps; pos.y += vel.y * dt / steps; pos.z += vel.z * dt / steps;
    for (const t of targets) if (!t.dead && Math.hypot(t.x - pos.x, t.y - pos.y, t.z - pos.z) < t.r) return { ...t };
    const ground = heightAt(pos.x, pos.z);
    if (pos.y <= ground) return { x: pos.x, y: ground, z: pos.z };
  }
  return null;
}

// titik yang dibidik: telusuri sinar kamera sampai kena sasaran atau tanah
export function aimPoint(origin, dir, heightAt, targets, range = 250) {
  // langkah lebar untuk jarak jauh (murah), lalu titik tumbukan dipersempit dengan pembagian dua: sinar yang nyaris sejajar tanah tidak lagi meleset ratusan meter
  const step = Math.max(0.5, range / 1500), n = Math.ceil(range / step);
  let px = origin.x, py = origin.y, pz = origin.z;
  for (let i = 0; i < n; i++) {
    const nx = px + dir.x * step, ny = py + dir.y * step, nz = pz + dir.z * step;
    for (const t of targets) if (!t.dead && Math.hypot(t.x - nx, t.y - ny, t.z - nz) < t.r) return { ...t };
    if (ny <= heightAt(nx, nz)) {
      let a = 0, b = 1;
      for (let k = 0; k < 14; k++) { const m = (a + b) / 2, x = px + (nx - px) * m, y = py + (ny - py) * m, z = pz + (nz - pz) * m; if (y <= heightAt(x, z)) b = m; else a = m; }
      const x = px + (nx - px) * b, z = pz + (nz - pz) * b; return { x, y: heightAt(x, z), z };
    }
    px = nx; py = ny; pz = nz;
  }
  return { x: px, y: py, z: pz };
}

// ---- ledakan jamur ----
export const NUKE_LIFE = 45, SURGE_RADIUS = 320, SHOCK_SPEED = 130; // detik, m, m/s
export const shockRadius = age => age * SHOCK_SPEED * FX.k;
const ramp = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// seberapa "kiamat" dunia saat ini (0..1): langit merah, abu, api
export const doomLevel = age => ramp(age, 0, 2.5) * (1 - ramp(age, NUKE_LIFE * 0.65, NUKE_LIFE));
// kerusakan (palem roboh, tanah hangus) bertahan, lalu pulih di detik-detik akhir
export const ruinLevel = age => 1 - ramp(age, NUKE_LIFE * 0.82, NUKE_LIFE);

// ---- matahari hancur lalu bangkit ---- (detik sejak tertembak)
export const SUN_BURST = 3.5, SUN_DARK = 10, SUN_REBUILD = 7;
export function sunPhase(age) {
  const smooth = (a, b) => { const t = Math.max(0, Math.min(1, (age - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pulse = (at, width) => Math.exp(-(((age - at) / width) ** 2));
  const start = SUN_BURST + SUN_DARK, end = start + SUN_REBUILD, burst = age >= SUN_BURST;
  const gather = smooth(start, start + SUN_REBUILD * 0.8), reborn = smooth(start + SUN_REBUILD * 0.45, end);
  const gone = smooth(SUN_BURST, SUN_BURST + 2), since = age - SUN_BURST;
  return {
    burst, rebuilding: age >= start, done: age >= end, gather,
    // membengkak, lalu runtuh ke dalam sesaat sebelum meledak
    size: burst ? reborn * (1 + 0.4 * Math.sin(reborn * Math.PI)) : (1 + 3.6 * smooth(0, 2.6)) * (1 - 0.92 * smooth(2.9, SUN_BURST)),
    charge: burst ? 0 : smooth(0, 3),
    hole: burst ? 1 - smooth(start + SUN_REBUILD * 0.5, start + SUN_REBUILD * 0.75) : 0,
    day: burst ? Math.max(1 - gone, reborn) : 1,
    spread: burst ? 1 - Math.exp(-since / 1.8) : 0,
    heat: burst ? Math.max(Math.exp(-since / 2.5), gather) : 1,
    ember: gone * (1 - reborn),
    flare: pulse(SUN_BURST, 0.7) + 0.3 * pulse(end - 0.8, 0.5)
  };
}

// ---- bencana alam ----
export const DISASTERS = { tornado: 45, quake: 64, planet: 54, storm: 60, abhaya: 82 }; // detik

// ---- tahap gempa ---- getaran kecil -> retakan tipis memanjang -> terbelah pelan -> chaos -> menutup
export const QUAKE_TIME = { crack: 3, split: 16, chaos: 34, calm: 56 };
export function quakeStages(age) {
  const { crack, split, chaos, calm } = QUAKE_TIME, ramp01 = (a, b) => between(age, a, b);
  const close = 1 - ramp01(calm, DISASTERS.quake);
  // membelah tersendat-sendat: tiap hentakan membuka sedikit lebih lebar, makin lama makin besar
  const open = 0.04 * ramp01(split, split + 2) + 0.08 * ramp01(split + 4, split + 5) + 0.16 * ramp01(split + 9, split + 10.2) +
    0.24 * ramp01(split + 14, split + 15.5) + 0.48 * ramp01(chaos, chaos + 4);
  return {
    reach: Math.max(0, age - crack) * 26 + Math.max(0, age - split) * 40, // ujung retakan: merayap, lalu melesat
    crack: ramp01(crack, crack + 2) * close,
    open: open * close,
    chaos: ramp01(chaos - 2, chaos + 8) * close,
    shake: (0.08 * ramp01(0, 3) + 0.22 * ramp01(split, chaos) + 0.7 * ramp01(chaos - 2, chaos + 6)) * close
  };
}

// ---- badai Zeus ---- (detik sejak badai dimulai)
export const ZEUS = { rise: 2, rage: 6, throws: [11, 19, 27, 35, 43], gone: 50 };
const between = (age, a, b) => { const t = Math.max(0, Math.min(1, (age - a) / (b - a))); return t * t * (3 - 2 * t); };
export function zeusState(age) {
  const visible = age !== null && age >= ZEUS.rise && age < ZEUS.gone + 5;
  if (!visible) return { visible, rise: 0, rage: 0, eyes: 0, roar: 0, wind: 0, swing: 0, follow: 0, charge: 0 };
  let wind = 0, swing = 0, follow = 0, charge = 0;
  for (const t of ZEUS.throws) { // ancang-ancang 1,8 dtk, ayunan 0,22 dtk, kembali 1,6 dtk
    if (age < t - 2.2 || age > t + 2.2) continue;
    const back = 1 - between(age, t + 0.5, t + 2.1);
    wind = between(age, t - 2.1, t - 0.6) * back;
    swing = between(age, t - 0.16, t + 0.04) * back;
    follow = between(age, t + 0.04, t + 0.45) * back;
    charge = between(age, t - 1.9, t - 0.2) * (1 - between(age, t, t + 0.12));
  }
  const leave = 1 - between(age, ZEUS.gone, ZEUS.gone + 5);
  return {
    visible, wind, swing, follow, charge,
    rise: between(age, ZEUS.rise, ZEUS.rise + 3.6) * leave,
    rage: between(age, ZEUS.rage, ZEUS.rage + 0.8) * leave,
    eyes: between(age, ZEUS.rage - 0.3, ZEUS.rage + 0.15) * leave,
    roar: between(age, ZEUS.rage, ZEUS.rage + 0.4) * (1 - between(age, ZEUS.rage + 1.8, ZEUS.rage + 2.6))
  };
}
// tinggi air banjir di atas tanah tempat badai dimulai (meter); negatif = belum kelihatan
export const floodDepth = age => -4 + 5.6 * between(age, 8, 34) - 6 * between(age, DISASTERS.storm - 10, DISASTERS.storm);
const soft = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// kekuatan 0..1: datang perlahan, reda di akhir
export const envelope = (age, duration) => soft(age, 0, 3) * (1 - soft(age, duration - 6, duration));

// tinggi tambahan tanah saat gempa. Rumusnya harus sama persis dengan QUAKE_GLSL di world.js.
// q = { time, amp, open, reach, x, z, dx, dz }: gelombang tanah + jurang raksasa di sepanjang (dx, dz)
// yang merambat sejauh reach meter ke dua arah; sisi seberang terangkat, plus retakan cabang.
export const CHASM = { depth: 58, half: 20, lift: 12 };
// q.k = skala bencana: seluruh medan gempa dihitung di ruang yang diperkecil k kali (di sekitar asal retakan), tinggi dikali k lagi
export function quakeOffset(x, z, q) {
  const k = q.k || 1;
  return k === 1 ? quakeRaw(x, z, q) : k * quakeRaw(q.x + (x - q.x) / k, q.z + (z - q.z) / k, q);
}
function quakeRaw(x, z, q) {
  if (!q.amp && !q.open) return 0;
  const wave = q.amp * (Math.sin(x * 0.11 + q.time * 9) * Math.cos(z * 0.09 - q.time * 7) * 0.7 + Math.sin((x + z) * 0.05 - q.time * 5) * 1.1);
  const px = x - q.x, pz = z - q.z, u = px * q.dx + pz * q.dz;
  const v = pz * q.dx - px * q.dz - (Math.sin(u * 0.045) * 14 + Math.sin(u * 0.13) * 5 + Math.sin(u * 0.37) * Math.sin(u * 0.083) * 4);
  const tip = 1 - soft(Math.abs(u), q.reach - 40, q.reach), half = 1 + CHASM.half * q.open * tip;
  const pit = tip * (1 - soft(Math.abs(v), half * 0.55, half + 4));
  const lift = CHASM.lift * q.open * tip * soft(v, -half * 0.5, half) * (1 - soft(v, half + 10, half + 90));
  const crack = at => 1 - soft(Math.abs(v - at), 0, 1 + 5 * q.open);
  const fork = u - Math.abs(v) * 0.9, branch = (1 - soft(Math.abs(fork - Math.floor(fork / 55) * 55 - 27.5), 0, 0.5 + 3 * q.open)) * (1 - soft(Math.abs(v), 30, 75));
  const side = 18 * tip * Math.max(0.7 * crack(52), 0.8 * crack(-72), branch * soft(v, 0, 12));
  return wave + lift * (1 - pit) - q.open * Math.max(CHASM.depth * pit, side);
}

// ---- tabrakan planet ----
// planet mendekat (0..hit) -> menghantam, tanah pecah -> tinggal galaksi (galaxy..rewind) -> waktu mundur (rewind..end)
export const PLANET = { hit: 22, galaxy: 33, rewind: 40, end: DISASTERS.planet };
export function planetTime(age) {
  const { rewind, end } = PLANET;
  return age < rewind ? { T: age, rewind: false } : { T: rewind * (1 - between(age, rewind, end)), rewind: true };
}

// ---- Abhaya Mudra ---- (detik): awan putih -> patung Buddha raksasa muncul -> lebur jadi cahaya -> tanah retak
// dan tangan raksasa terbentuk dari reruntuhan -> hantaman -> tangan tenggelam lagi
export const ABHAYA = { rise: 3, hold: 15, fade: 24, build: 22, built: 34, burst: 39, sink: 72 }; // burst = tepukan pertama, tepat di reff lagu (lagu dimulai dari detik 4, jadi tepukan pertama = detik 43 lagu)
export function abhayaStage(age) {
  const { rise, hold, fade, build, built, burst, sink } = ABHAYA, end = DISASTERS.abhaya;
  return {
    sky: between(age, 0, 5) * (1 - between(age, sink - 4, sink + 8)),               // langit berubah putih-keemasan
    clouds: between(age, 0, 4) * (1 - between(age, build, build + 8)),               // awan tebal tempat patung muncul
    statue: between(age, rise, hold + 2),                                            // naik dari balik awan
    glow: between(age, rise + 3, hold + 3) * (1 - between(age, fade - 2, fade + 2)),
    dissolve: between(age, hold + 3, fade),                                          // lebur jadi butiran cahaya
    build: between(age, build, built),                                               // tangan terbentuk dari serpihan
    burst: age >= burst,
    sink: between(age, sink, end - 2),
    forge: between(age, build + 4, burst + 6) * (1 - between(age, sink, sink + 8))   // retakan menyala di batu
  };
}
