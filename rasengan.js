// Dua jurus Naruto, urutannya mengikuti video referensi (Senpou: Oodama Rasengan, dan Rasenshuriken pertama melawan Kakuzu):
//   segel tangan -> "Kage Bunshin no Jutsu!", dua bunshin muncul dari kepulan asap -> bunshin memutar chakra di atas telapak Naruto
//   -> bola diangkat di atas kepala -> dilempar ke bidikan -> ledakan
//   Ctrl+1 Odama Rasengan: bola biru raksasa; di sasaran menjadi kubah berpusar, lalu mengempis ke satu titik dan meninggalkan cincin-cincin tipis
//   Ctrl+2 Odama Rasenshuriken: bola diberi bilah angin jadi piringan; kilat putih berinti biru, kubah putih dikelilingi gulungan debu, ribuan jarum angin, sinar silang, asap menjalar keluar
import * as THREE from 'three';
import { pose, blend, C, ANKLE } from './rig.js';
import { base, makeDirector, towardSun } from './thor.js';
import { makeDouble } from './bunshin.js';
import { makeBiju } from './biju.js';
import { makeFeed, farAim, fillOf, percent, standOff } from './bijuudama.js';
import { makeChou } from './chou.js';
import { makeTarengan } from './tarengan.js';
import { makeSummon, RAISE } from './summon.js';
import { makeGaze } from './eyes.js';
import { makeBall, makeShuriken, makeDome, makePuffs } from './chakra.js';
import { SCARS, syncScars } from './world.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const UP = new THREE.Vector3(0, 1, 0), STAND = pose(), PACE = 0.76; // PACE: tempo segel, mengisi, dan ancang-ancang (lemparannya tetap cepat)

// detik tiap babak. done = badan kembali berdiri (dihitung dari saat lepas), hold = kamera tinggal di ledakan
const ODAMA = { key: 'Digit1', name: 'ODAMA RASENGAN', poof: 1.25, form: 1.75, full: 3.5, lift: 3.6, up: 4.2, wind: 5.0, go: 5.3, done: 1.3, hold: 3.4, palm: 0.12, size: 1.05, fly: 1.6, blast: 8, stop: 3.5,
  ride: { up: 5.4, stop: 5.75, wind: 6.4, go: 6.75, size: 5.4, fly: 8, blast: 26 },
  // Biju Mode (Narutopedia: lengan chakra menggantikan bunshin): satu tangan ke atas, bola langsung terbentuk di telapak; ujung kesembilan ekor Kurama mendekat dan menyalurkan chakranya
  solo: { form: 0.7, lift: 0.7, up: 3, full: 3.4, stop: 3.5, wind: 4.1, go: 4.45, size: 6.2, fly: 9, blast: 30 } }; // ride: di atas Kurama. Naruto membentuk bolanya, Kurama menuangkan chakranya sampai sebesar kepalanya, lalu mengayun cakar bersama lemparan
const SHURIKEN = { key: 'Digit2', name: 'ODAMA RASENSHURIKEN', poof: 1.25, form: 1.65, full: 2.6, blades: 2.9, lift: 2.7, up: 3.5, wind: 4.6, go: 4.95, done: 1.3, hold: 5, palm: 0.1, size: 0.27, fly: 0.34, disc: 2, speed: 3, blast: 11, stop: 3.6, ride: { lift: 3.4, up: 5.4, stop: 5.75, wind: 6.7, go: 7.05, size: 1.7, fly: 2.4, disc: 9, speed: 14, blast: 30 },
  // Biju Mode tanpa Kurama: sama, satu tangan ke atas tanpa segel dan bunshin
  solo: { form: 0.6, lift: 0.75, up: 2.3, full: 2.4, stop: 2.7, wind: 3.75, go: 4.1, size: 0.36, fly: 0.45, disc: 2.2, speed: 3.6, blast: 14 } }; // speed: jari-jari piringan saat terbang

// ---- pose ----
const LEGS = { R: { a: [8, ANKLE, -6], kn: 0.2, ty: 0.3 }, L: { a: [8, ANKLE, 7], kn: 0.2, ty: 0.15 } }, WIDE = { R: { a: [13.5, ANKLE, -3], kn: 0.5, ty: 0.5 }, L: { a: [13.5, ANKLE, 5], kn: 0.5, ty: 0.4 } };
// segel Kage Bunshin (gambar referensi 1): badan condong ke depan, bahu terangkat, siku melebar setinggi dada; tangan kanan tegak di depan mulut, tangan kiri mendatar menyilangnya
const SEAL = pose({ hy: -4, hz: 0.5, bp: 0.16, sp: 0.12, np: -0.16, R: { cu: 0.16, u: [0.82, -0.4, 0.4], f: [-0.7, 0.15, 0.7], curl: 0.2, ...LEGS.R }, L: { cu: 0.16, u: [0.86, -0.28, 0.42], f: [-0.85, 0.05, 0.5], curl: 0.2, ...LEGS.L } });
// pergelangan [depan, kiri, atas] dalam tinggi badan (video Oodama Rasengan detik 2,5): kanan tegak di bawah dagu, kiri mendatar menyilang di depannya; siku melebar hampir setinggi tangan
const SEAL_AT = { R: [0.25, -0.015, 0.7], L: [0.275, 0.085, 0.765], pole: [1, -0.12, -0.25] };
// mengisi (gambar 2, video Kakuzu detik 9): merunduk, lengan terulur ke depan, telapak kanan menadah, tangan kiri berputar di atas bola
const HOLD = pose({ hy: -9.5, bp: 0.2, sp: 0.24, sy: 0.08, np: 0.28, R: { u: [0.25, -0.75, 0.6], f: [-0.05, -0.15, 1], curl: 0.15, ...WIDE.R }, L: { u: [0.3, -0.7, 0.6], f: [-0.5, -0.3, 0.8], curl: 0.5, ...WIDE.L } });
// bola penuh (gambar 3, video Kakuzu): lengan kanan lurus ke atas, kuda-kuda sangat lebar dengan lutut membuka, badan tegak, tangan kiri mengepal di samping pinggang, siku ke belakang
const LIFT = pose({ hy: -14, bp: 0, sp: -0.06, sr: 0.06, np: -0.12, R: { cu: 0.55, u: [0.32, 0.92, 0.16], f: [0.1, 0.99, 0.06], curl: 0.45, a: [17, ANKLE, -2], kn: 0.75, ty: 0.7 }, L: { cu: 0.1, u: [0.62, -0.72, -0.3], f: [0.3, 0.15, 0.94], curl: 1.35, a: [17, ANKLE, 3], kn: 0.75, ty: 0.6 } });
const COCK = pose({ hy: -8, hz: -3, bp: -0.05, by: -0.45, sp: -0.12, sy: -0.45, sr: -0.08, ny: 0.75, R: { cu: 0.4, u: [0.45, 0.72, -0.52], f: [0.18, 0.92, -0.35], curl: 0.05, a: [9, ANKLE, -9], kn: 0.3, ty: 0.6 }, L: { u: [0.35, -0.1, 0.93], f: [0.1, 0.1, 1], curl: 0.2, a: [8, 13, 8], tp: 0.1, kn: 0.15 } });
const HURL = pose({ hy: -11, hz: 6, bp: 0.4, by: 0.35, sp: 0.28, sy: 0.5, np: -0.35, ny: -0.5, R: { cu: 0.1, cf: 0.45, u: [0.15, 0.1, 0.98], f: [0.02, -0.05, 1], curl: 0.05, a: [8, 9, -17], tp: 0.75, kn: 0.2, ty: -0.6 }, L: { u: [0.7, -0.5, -0.5], f: [0.55, -0.55, -0.6], curl: 1.1, a: [8, ANKLE, 15], kn: 0.3 } });
const HELP = pose({ hy: -7, hz: 1, bp: 0.32, sp: 0.3, np: 0.1, R: { u: [0.25, -0.5, 0.83], f: [-0.1, 0, 1], curl: 0.25, a: [9, ANKLE, -8], kn: 0.3, ty: 0.4 }, L: { u: [0.25, -0.5, 0.83], f: [-0.1, 0, 1], curl: 0.25, a: [9, ANKLE, 8], kn: 0.3, ty: 0.2 } });
const GUARD = pose({ hy: -9.5, bp: 0.12, sp: 0.16, np: -0.02, R: { u: [0.5, -0.6, 0.6], f: [-0.75, 0.2, 0.62], curl: 1.2, ...WIDE.R }, L: { u: [0.72, -0.66, -0.15], f: [0.3, -0.85, 0.4], curl: 1.3, ...WIDE.L } });

// perlengkapan yang dipakai kedua jurus: bunshin, kepulan asap, sutradara kamera
function makeStage(host, world) {
  host.director ??= makeDirector(host, world);
  for (let i = 0; i < 3; i++) world.scene.add(new THREE.PointLight(0, 0)); // jumlah lampu tiap karakter harus sama, lihat thor.js
  return { doubles: [makeDouble(host, world.scene), makeDouble(host, world.scene)], poof: makePuffs(world.scene, 150, 0xffffff, 0.45), dust: makePuffs(world.scene, 800, 0xdcae72, 0.42), dome: makeDome(world.scene, world.camera), h: (host.hip + (host.rig.upright.k - 1) * 35.4) * host.scale * 1.65 };
}

export function makeNarutoSkills(host, world, biju, kurama) { const stage = makeStage(host, world); return [...[ODAMA, SHURIKEN].map(T => makeJutsu(host, world, stage, T)), ...(biju && kurama ? [makeBiju(host, world, biju, stage.doubles), makeTarengan(host, world, stage), makeChou(host, world, stage), ...makeSummon(host, world, stage, kurama)] : [])]; } // Biju terakhir: menyalin pose bunshin setelah mereka digerakkan

function makeJutsu(host, world, stage, BASE) {
  let T = BASE, big = false, solo = false; const RIDE = { ...BASE, ...BASE.ride }, SOLO = { ...(BASE === ODAMA ? RIDE : BASE), ...BASE.solo }, gaze = BASE === ODAMA ? makeGaze(host, world.camera) : null, feed = makeFeed(world); // big: sedang menunggangi Kurama, solo: Biju Mode, tanpa bunshin
  const { camera, heightAt, weapons, dust, scene } = world, { doubles, poof, dome } = stage, { rig } = host, wind = BASE === SHURIKEN;
  const self = base(host, world, { code: T.key, ctrl: true }, T.go + T.done);
  const h = self.h = (host.hip + (rig.upright.k - 1) * 35.4) * host.scale * 1.65; // tinggi berdiri sesungguhnya
  const ball = makeBall(scene, camera), disc = wind ? makeShuriken(scene, camera) : null;
  const v = () => new THREE.Vector3(), P = v(), V = v(), N = v(), at = v(), prev = v(), target = v(), from = v(), dir = v(), side = v(), eye = v(), look = v(), centre = v(), hold = v();
  const spots = [v(), v()], headings = [0, 0], hands = doubles.map(() => ({ k: 0, R: v(), L: v(), pole: [0.7, -0.6, -0.3], palm: { R: { f: v(), n: v() }, L: { f: v(), n: v() } } }));
  const reach = { k: 0, R: v(), L: v(), pole: [0.7, -0.7, -0.4], palm: {} }, seal = { R: { f: new THREE.Vector3(0, 1, 0.1), n: new THREE.Vector3(1, 0, 0) }, L: { f: new THREE.Vector3(-1, 0, 0.05), n: new THREE.Vector3(0, -0.3, -1) } };
  const under = { k: 0, palm: { R: { f: new THREE.Vector3(1, 0.15, -0.15), n: new THREE.Vector3(0, 1, 0) } } }; // bola penuh: hanya arah telapak (lengan dari pose), telapak ke atas, jari ke arah kepala
  let held = false, charge = 0; // tahan tombol: tetap mengisi; charge = detik mengisi tambahan, membesarkan bola dan ledakan
  const power = () => 1 + 1.6 * fillOf(charge), swell = () => 1 + (big ? 0.8 : 1.3) * fillOf(charge); // pengali ledakan dan bola
  const cup = { R: { f: new THREE.Vector3(0, 0.1, 1), n: new THREE.Vector3(0, 1, 0) }, L: { f: new THREE.Vector3(0, -0.1, 1), n: new THREE.Vector3(0, -1, 0) } }; // telapak kanan menadah, kiri menutup dari atas
  let reaimed = false, discR0 = 1, flight = 1, hitAt = 1e9, sunward = false, radius = 0, boom = null, scar = null, loop = null, shown = false, blastDue = 0, puffDue = 0;

  const rootPoint = (out, f, l, u) => host.root.worldToLocal(out.copy(self.feet).addScaledVector(self.F, f * h).addScaledVector(self.L, l * h).addScaledVector(UP, u * h));
  const burstPoof = (x, y, z, n, size = 1) => { for (let i = 0; i < n; i++) { V.randomDirection(); poof.emit(P.set(x + V.x * 0.18 * h, y + h * rnd(0.1, 0.95), z + V.z * 0.18 * h), V.multiplyScalar(h * rnd(0.6, 2.2) * size), rnd(0.5, 1.1), h * rnd(0.04, 0.12) * size, rnd(0, 0.08)); } };
  const hum = kind => { loop?.stop(0.35); loop = kind ? world.audio()?.hold(kind) ?? null : null; }; // suara mengisi: menyambung terus dari bola terbentuk sampai dilempar

  self.press = () => { if (host.ride ? !host.ride.jog || (host.gold && wind) : host.gold && !wind) return; held = true; self.start(); }; /* Biju Mode punya jurusnya sendiri di tombol yang sama (bijuudama.js, chou.js) */ self.release = () => { held = false; };
  self.start = () => {
    if (!self.begin()) return;
    if (boom) endBlast(); big = !!host.ride?.jog; solo = !!host.gold; T = solo ? SOLO : big ? RIDE : BASE; self.done = T.go + T.done;
    hitAt = 1e9; radius = 0; shown = false; centre.set(0, 0, 0); charge = 0;
    if (solo) { if (big) host.ride.hover = 2.2 * h; self.whoosh(1.4); self.sound('jutsu', { volume: 1.6 }); } else { self.sound('segel', { volume: 2.2, offset: 0.38 }); self.sound('kagebunshin', { volume: 1.1, delay: 0.12 }); }
  };
  const vanish = () => { if (!shown) return; shown = false; world.audio()?.play('asap', { volume: 0.9, rate: 1.1 }); for (const d of doubles) if (d.root.visible) { burstPoof(d.root.position.x, d.root.position.y, d.root.position.z, 26, 0.8); d.hide(); } };
  self.stopped = () => { vanish(); ball.hide(); disc?.hide(); feed.hide(); hum(null); if (big && host.ride) { host.ride.calm(); host.ride.hover = 0; } big = solo = false; };
  const kill = self.kill; self.kill = () => { kill(); self.stopped(); endBlast(); poof.kill(); stage.dust.kill(); };
  self.hud = () => `${big ? 'KURAMA: ' : ''}${solo && !big ? 'RASENSHURIKEN' : T.name} · ${!solo && self.t < T.poof ? 'Kage Bunshin no Jutsu!' : self.t < T.stop + 0.1 ? (held && self.t >= T.stop ? `mengisi terus ${percent(charge)}% · lepas: lempar` : big && self.t > T.lift ? 'Kurama menyalurkan chakranya · tahan: terus mengisi' : 'mengumpulkan chakra · tahan: terus mengisi') : self.t < T.go ? 'siap dilempar' : self.t < hitAt ? 'dilempar!' : 'HANTAMAN!'}`;

  self.pose = (want, dt, time) => {
    const keys = solo ? [[0.5, RAISE], [T.wind, RAISE], [T.go - 0.1, COCK], [T.go + 0.05, HURL], [T.go + 0.6, HURL], [T.go + T.done, STAND]] : [[0.4, SEAL], [T.form - 0.35, SEAL], [T.form + 0.1, HOLD], [T.lift, HOLD], [T.up, LIFT], [T.wind, LIFT], [T.go - 0.1, COCK], [T.go + 0.05, HURL], [T.go + 0.6, HURL], [T.go + T.done, STAND]];
    const out = self.drive(want, keys, dt, self.air); if (!out) { self.reach = null; return; }
    const t = self.t, on = self.phase === 'on', strain = on ? smoothstep(t, T.form, T.lift) * (1 - smoothstep(t, T.go, T.go + 0.2)) : 0;
    out[C.hy] += 0.3 * strain * Math.sin(time * 41); out[C.sp] += 0.02 * Math.sin(time * 2.4);
    self.stiff = !on ? 1 : t > T.go - 0.35 && t < T.go + 0.4 ? 3.6 : 1.7;
    blend(want, want, out, self.enter);
    // tangan: segel silang di depan dada, lalu telapak kanan menadah bola dengan tangan kiri menopang lengannya
    const sealK = on && !solo ? smoothstep(t, 0.15, 0.4) * (1 - smoothstep(t, T.form - 0.4, T.form - 0.15)) : 0, holdK = on && !solo ? smoothstep(t, T.form - 0.2, T.form + 0.15) * (1 - smoothstep(t, T.lift, T.lift + 0.2)) : 0;
    const liftK = on ? (solo ? smoothstep(t, 0.2, 0.6) : smoothstep(t, T.lift, T.up)) * (1 - smoothstep(t, T.go - 0.3, T.go - 0.1)) : 0;
    rig.seal = sealK; reach.k = Math.max(sealK, holdK); under.k = liftK; self.reach = reach.k > 0.001 ? reach : liftK > 0.001 ? under : null;
    // segel di depan mulut, siku melebar; mengisi: telapak kanan diam menadah, tangan kiri mengusap berputar di atas bola (bola makin besar, putarannya melebar)
    if (sealK >= holdK) { rootPoint(reach.R, ...SEAL_AT.R); rootPoint(reach.L, ...SEAL_AT.L); reach.palm = seal; reach.pole = SEAL_AT.pole; }
    else {
      rootPoint(reach.R, 0.46, -0.02, 0.5 + 0.008 * Math.sin(time * 9)); reach.palm = cup; reach.pole = [0.7, -0.7, -0.4];
      const swirl = radius * 0.55 + 0.02 * h, a = time * 8;
      host.root.worldToLocal(reach.L.copy(centre).addScaledVector(UP, radius + 0.045 * h + 0.01 * h * Math.sin(a * 2)).addScaledVector(self.F, Math.cos(a) * swirl).addScaledVector(self.L, Math.sin(a) * swirl));
    }
  };

  const place = (i, f, l, look) => { spots[i].copy(self.feet).addScaledVector(self.F, f * h).addScaledVector(self.L, l * h); if (!self.air && !big) spots[i].y = heightAt(spots[i].x, spots[i].z); headings[i] = look; };
  const stepDoubles = (dt, time) => { // bunshin: muncul di sisi Naruto, mengerubungi bola sambil memutar chakra, lalu siaga di kiri-kanannya
    const t = self.t, near = smoothstep(t, T.form - 0.45, T.form - 0.05) * (1 - smoothstep(t, T.lift - 0.05, T.lift + 0.35)), sealing = 1 - smoothstep(t, T.form - 0.4, T.form - 0.1);
    // bola besar melayang tinggi di atas kepala: lengan bunshin hanya setinggi jangkauannya, jadi tangan menyentuh sisi bawah bola, bukan terentang lurus ke atas
    const R = Math.max(radius, 0.06 * h), sphi = clamp((self.feet.y + 1.45 * h - centre.y) / R, -0.92, 0.3), rim = R * Math.sqrt(1 - sphi * sphi);
    doubles.forEach((d, i) => {
      const s = i ? -1 : 1; place(i, lerp(-0.12, 0.52, near), s * lerp(0.82, 0.56, near), 0);
      if (near > 0) { N.copy(centre).addScaledVector(self.L, s * Math.max(0.5 * h, rim * 0.98 + 0.42 * h)).addScaledVector(self.F, 0.1 * h); spots[i].x = lerp(spots[i].x, N.x, near); spots[i].z = lerp(spots[i].z, N.z, near); if (!self.air && !big) spots[i].y = heightAt(spots[i].x, spots[i].z); } // berdiri sejangkauan lengan dari bola, bukan dari Naruto: bola tidak selalu di tengah
      const face = Math.atan2(centre.x - spots[i].x, centre.z - spots[i].z), away = host.heading; headings[i] = near > 0 ? away + Math.atan2(Math.sin(face - away), Math.cos(face - away)) * near : away;
      const r = hands[i], w = d.root, Rl = R / w.scale.x, a = time * (9 + 2 * i) * s;
      w.position.copy(spots[i]); w.rotation.y = headings[i]; w.updateMatrixWorld(true);
      // kedua telapak tetap di sisi bola yang menghadap bunshin ini, berputar berlawanan di permukaannya seperti mengaduk (video: tangan tidak pernah menyeberangi bola)
      const c = w.worldToLocal(N.copy(centre)), out = V.set(-c.x, 0, -c.z).normalize(), tan = P.set(out.z, 0, -out.x);
      if (near > 0.001) { // mengisi (video Kakuzu detik 9): kedua telapak bunshin mengusap bola dari sisinya, berputar berlawanan arah
        r.k = near * 0.95; r.pole = [0.7, -0.6, -0.3];
        for (const [s, ph] of [['R', 0], ['L', Math.PI]]) {
          const sw = s === 'R' ? 1 : -1; // tangan kanan bunshin di sisi kanannya
          const phi = clamp(sphi + 0.12 * Math.sin(a + ph), -0.95, 0.4), ring = Rl * Math.sqrt(1 - phi * phi); // titik di permukaan bola: tinggi dari jangkauan, jarak datar dari bentuk bola
          r[s].copy(c).addScaledVector(out, ring * (0.98 + 0.05 * Math.sin(a * 2 + ph))).addScaledVector(tan, sw * ring * (0.4 + 0.2 * Math.cos(a + ph))).setY(c.y + Rl * phi);
          r.palm[s].n.copy(c).sub(r[s]).normalize(); r.palm[s].f.set(0, 1, 0).addScaledVector(r.palm[s].n, -r.palm[s].n.y).normalize(); // telapak menghadap bola, jari ke atas
        }
      } else { // segel sama persis dengan Naruto: titik tangan di kerangka bunshin sendiri
        r.k = sealing * smoothstep(t, 0, 0.25); r.pole = [0.95, -0.25, -0.1]; const k = h / w.scale.x;
        r.pole = SEAL_AT.pole; r.R.set(SEAL_AT.R[1] * k, SEAL_AT.R[2] * k, SEAL_AT.R[0] * k); r.L.set(SEAL_AT.L[1] * k, SEAL_AT.L[2] * k, SEAL_AT.L[0] * k); r.palm.R.f.copy(seal.R.f); r.palm.R.n.copy(seal.R.n); r.palm.L.f.copy(seal.L.f); r.palm.L.n.copy(seal.L.n);
      }
      const mix = blend(d.want ??= pose(), t < T.form - 0.2 ? SEAL : GUARD, HELP, near);
      d.rig.seal = sealing; d.step(mix, dt, spots[i].x, spots[i].y, spots[i].z, headings[i], { reach: r.k > 0.01 ? r : null });
    });
  };

  // ---- sasaran dan lemparan ----
  const takeAim = () => {
    target.copy(host.target).sub(host.focus); if (target.lengthSq() < 1) target.copy(self.F).multiplyScalar(60);
    sunward = towardSun(world, target); farAim(target, host, big ? T.blast * 1.7 * h : 30, world.range());
    target.y = Math.max(target.y, heightAt(target.x, target.z) + h * 0.3);
  };
  const launch = () => {
    standOff(target, host, T.blast * h * power() * 1.1, world); from.copy(at); dir.copy(target).sub(from);
    for (let i = 3, n = Math.ceil(dir.length() / 2); i <= n; i++) { P.copy(from).addScaledVector(dir, i / n); if (world.solid(P.x, P.z) > P.y) { target.copy(P); sunward = false; break; } } // gedung atau bukit di jalurnya kena lebih dulu
    dir.copy(target).sub(from); flight = clamp(dir.length() / (wind ? 85 : 65), 0.6, 1.6); dir.normalize(); side.crossVectors(dir, UP).normalize(); hitAt = T.go + flight;
    self.whoosh(1.5); host.kick({ hz: 30, sp: 3 }); world.shake(1.6); if (!big) for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28; dust.emit(P.copy(self.feet).setY(self.feet.y + 0.2), V.set(Math.cos(a) * rnd(3, 12), rnd(0.4, 2), Math.sin(a) * rnd(3, 12)), rnd(0.7, 1.6), rnd(0.6, 1.8), 0.35, self.feet.y); }
    hum(null); feed.hide(); if (wind) self.sound('shurikenBlast', { volume: 1.3, offset: 0.6, length: flight + 0.6 }); else self.sound('rasengan', { volume: 1.3, offset: 1.2, length: flight + 0.4 });
    if (big) { host.ride.attack(); world.shake(8); world.audio()?.play('kyuubiPendek', { volume: 1.9, rate: 0.8, wet: 0.5 }); host.ride.yell(1.9); world.audio()?.play('rasenganMinato', { volume: 2.4, offset: 2.4, rate: 0.85, wet: 0.3 }); }
  };

  // ---- ledakan (berjalan sendiri sampai selesai, walau Naruto sudah bebas bergerak) ----
  const detonate = () => {
    ball.hide(); disc?.hide(); if (sunward) world.sun.hit();
    const ground = world.solid(target.x, target.z), low = target.y - ground < 3 * h, R = Math.min(T.blast * h * Math.sqrt(world.reach()) * power() * clamp(Math.hypot(target.x - host.x, target.z - host.z) / 150, 1, 4), Math.max(T.blast * h, Math.hypot(target.x - host.x, target.z - host.z) / 1.1));
    boom = { age: 0, at: new THREE.Vector3(target.x, low ? ground + 0.1 * R : target.y, target.z), ground, low, R }; blastDue = puffDue = 0;
    world.shake(wind ? 8 : 6); world.flash(wind ? 0.3 : 0.2); world.blast?.(target.x, target.z, R * (wind ? 2 : 1.8), 1.2); world.beam?.(from.x, from.z, target.x, target.z, 5, 0.5);
    if (wind) world.audio()?.play('shurikenBlast', { volume: 2, offset: 4.9 }); else { world.audio()?.play('rasengan', { volume: 1.8, offset: 0.55, rate: 0.72 }); world.audio()?.play('rasenganHantam', { volume: 1.3, offset: 4.3, rate: big ? 0.8 : 1, wet: 0.3 }); }
    world.audio()?.play('gemuruh', { volume: big ? 1.1 : 0.7, wet: 0.4, rate: big ? 0.8 : 1 }); world.audio()?.play('massive', { volume: wind ? 1.5 : 1.3, rate: wind ? 0.6 : 0.75, wet: 0.5 }); world.audio()?.play('bassDrop', { volume: 1.6, wet: 0.3 });
    if (low && Math.abs(ground - heightAt(target.x, target.z)) < 1) { scar = SCARS.find(s => s.depth === 0) ?? SCARS.reduce((a, b) => a.heat < b.heat ? a : b); Object.assign(scar, { ax: target.x, az: target.z, bx: target.x, bz: target.z + 0.01, width: R * (wind ? 1.35 : 1.1), depth: 0, heat: 0.05 }); }
    for (const b of weapons.barrels ?? []) if (!b.dead && !b.fuse && Math.hypot(b.x - target.x, b.z - target.z) < R * (wind ? 2.2 : 1.9)) b.fuse = rnd(0.02, 0.5);
  };
  const endBlast = () => { if (!boom) return; boom = null; scar = null; dome.hide(); };
  const puffRing = (r, n, speed, size, life) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, x = boom.at.x + Math.cos(a) * r, z = boom.at.z + Math.sin(a) * r; const y = world.solid(x, z); stage.dust.emit(P.set(x, y + size * rnd(0, 0.6), z), V.set(Math.cos(a) * speed, rnd(0.2, 0.5) * speed, Math.sin(a) * speed), life * rnd(0.7, 1.2), size * rnd(0.35, 1.1)); dust.emit(P, V.multiplyScalar(1.3), life, size * rnd(0.8, 1.6), 0.35, y); } };
  const updateBlast = (dt, time) => {
    if (!boom) return; const b = boom, before = b.age, t = b.age += dt, R = b.R, passed = x => before < x && t >= x;
    if (scar) { scar.depth = Math.min(R * 0.2, scar.depth + dt * R * 0.26); scar.heat = Math.max(0, scar.heat - dt * 0.02); syncScars(); }
    if (wind) {
      // kubah putih mengembang, bertahan berpusar, lalu runtuh; inti biru di dalam piringan menyala sesaat sebelum semuanya putih
      const grow = 1 - Math.exp(-t * 5.5), fall = smoothstep(t, 3.1, 3.6), r = R * grow * (1 + 0.05 * t) * (1 - fall);
      if (t < 0.32) { disc.set(b.at, R * (0.35 + 2.2 * t), time, { dir }); ball.set(b.at, R * 0.14, time, 1, 0.9); } else { disc.hide(); ball.hide(); }
      dome.dome(b.at, r, time, 0.97 * (1 - smoothstep(t, 3.4, 3.6)), [0.1, 0.15, 0.3]);
      dome.glow(b.at, R * 2.4, 0.4 * Math.exp(-t * 1.5) + 0.07 * (1 - fall));
      dome.needles(dt, b.at, R * lerp(1.15, 0.8, fall) * Math.max(0.4, grow), 0.85 * smoothstep(t, 0.5, 1) * (1 - smoothstep(t, 4.6, 5.4)));
      dome.shafts(b.at, R * 2.6, time, 0.9 * smoothstep(t, 1.9, 2.3) * (1 - smoothstep(t, 3.3, 3.7)));
      dome.rings(b.at, R * 2, t, 1.5);
      if (t < 3) { world.shake(2.6 - 0.5 * t); if ((blastDue -= dt) <= 0) { blastDue = 0.35; world.blast?.(b.at.x, b.at.z, R * (1.4 + 0.2 * t), 1); } }
      if (b.low && t < 2.6 && (puffDue -= dt) <= 0) { puffDue = 0.07; puffRing(R * (0.98 + 0.12 * t), 15, h * rnd(1.5, 5), R * 0.1, 2); }
      if (passed(3.35)) { // pusatnya pecah: bintang jarum dan asap menjalar keluar seperti sulur
        world.flash(0.25); world.shake(5); if (b.low) puffRing(R * 0.5, 60, h * 11, R * 0.13, 2.6);
        for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28 + rnd(-0.2, 0.2), up = rnd(0.05, 0.75); for (let i = 0; i < 24; i++) { const s = R * (0.2 + i * 0.1), w = a + 0.35 * Math.sin(i * 0.5 + k); stage.dust.emit(P.set(b.at.x + Math.cos(w) * s, b.at.y + up * s, b.at.z + Math.sin(w) * s), V.set(Math.cos(w), up, Math.sin(w)).multiplyScalar(h * 0.7), 1.6, R * (0.1 - i * 0.003), i * 0.03); } }
      }
      host.flare.k = Math.max(host.flare.k, 0); if (t > 5.6) endBlast();
    } else {
      // bola membesar jadi kubah biru-putih yang menggerus tanah, lalu mengempis cepat ke satu titik, meninggalkan cincin tipis
      const grow = 1 - Math.exp(-t * 7), fall = smoothstep(t, 1.75, 2.25), r = R * (0.2 + 0.8 * grow) * (1 + 0.04 * Math.sin(time * 31)) * (1 - 0.985 * fall);
      dome.dome(b.at, r, time, 0.85 * (1 - smoothstep(t, 0.9, 2.2) * 0.4) * (t < 2.3 ? 1 : 0), [0.04, 0.3, 0.85]); ball.set(b.at, t < 2.34 ? r * 1.03 : 0, time * 0.45, 0.9);
      dome.glow(b.at, R * 2.3, (0.35 * Math.exp(-t * 1.5) + 0.16) * (1 - smoothstep(t, 2, 2.5)) + (t > 2.2 ? Math.exp(-(t - 2.2) * 5) : 0));
      dome.needles(dt, b.at, R * (0.5 + 0.8 * grow), 0.5 * (1 - smoothstep(t, 1.2, 2)) + (t > 2.2 ? 0.8 * Math.exp(-(t - 2.2) * 3) : 0)); dome.shafts(b.at, R, time, 0);
      dome.rings(b.at, R * 1.8, t - 1.7, 1.7);
      if (t < 1.9) { world.shake(3); if ((blastDue -= dt) <= 0) { blastDue = 0.35; world.blast?.(b.at.x, b.at.z, R * 1.8, 1); } }
      if (b.low && t < 1.7 && (puffDue -= dt) <= 0) { puffDue = 0.06; puffRing(R * 1.02, 14, h * rnd(3, 8), R * 0.11, 1.6); }
      if (passed(2.25)) { world.flash(0.22); world.shake(5); if (b.low) puffRing(R * 0.4, 110, h * 13, R * 0.12, 1.9); world.audio()?.play('blast', { volume: 0.9, rate: 0.6, wet: 0.5 }); }
      if (t > 4.4) endBlast();
    }
  };

  self.update = (dt, time) => {
    self.frameOf(); gaze?.update(dt); if (BASE === ODAMA) { poof.update(dt); stage.dust.update(dt, 1.6); }
    updateBlast(dt, time);
    if (self.phase !== 'on') { if (shown) self.stopped(); return; }
    // tombol masih ditahan saat bola sudah penuh di telapak: waktu jurus berhenti di sini, chakra terus terkumpul
    const filling = held && self.t >= T.stop && self.t < T.stop + 0.1;
    if (filling) { charge += dt; loop?.level(fillOf(charge)); }
    const before = self.t, t = self.t += filling ? 0 : dt * (self.t < T.go - 0.1 ? PACE : 1), passed = x => before < x && t >= x, { F, L, feet, palm } = self;
    if (before < 0.15) { takeAim(); reaimed = false; }
    if (!reaimed && t >= T.stop + 0.12) { reaimed = true; takeAim(); } // bidikan terakhir: saat tombol dilepas // sekali di awal: kalau diperbarui terus, badan memutar ke kursor, kamera ikut memutar, kursor bergeser lagi -> kamera berputar-putar
    if (t < T.go) { const a = Math.atan2(target.x - host.x, target.z - host.z) - host.heading; host.heading += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp((big ? -1.8 : -6) * dt)); }
    if (!solo && passed(T.poof)) { shown = true; doubles.forEach((d, i) => { place(i, -0.12, i ? -0.82 : 0.82, host.heading); d.show(SEAL); burstPoof(spots[i].x, spots[i].y, spots[i].z, 72); }); world.shake(0.8); self.sound('asap', { volume: 1.5 }); self.sound('asap', { volume: 0.9, rate: 0.88, delay: 0.07 }); }
    if (passed(T.form)) { self.sound(wind ? 'rasenshuriken' : 'rasengan', { volume: 1.5, length: 2 }); hum(big && !wind ? 'odamaKurama' : solo ? 'rasenshuriken' : 'rasengan'); }
    if (wind && !solo && passed(T.lift - 0.25)) hum('rasenshuriken'); // bilahnya terbentuk: mulai mendenging
    if (!wind && passed(solo ? T.stop + 0.12 : T.up - 0.35)) self.sound('oodama', { volume: 1.3 }); // lepas tahan: baru diteriakkan
    if (wind && passed(T.stop + 0.12)) self.sound('fuuton', { volume: 1.5 });

    // bola: tumbuh di atas telapak, lalu naik dan membesar di atas kepala
    if (big && host.ride) { // Kurama mendongak menuangkan chakra, lalu menghentak ke depan bersama lemparan
      const pour = smoothstep(t, T.lift, T.lift + 0.6) * (1 - smoothstep(t, T.wind, T.go)); Object.assign(host.ride.act, { raise: pour * 0.95 + 0.1, open: 0.75 * pour + smoothstep(t, T.go - 0.1, T.go + 0.05) * (1 - smoothstep(t, T.go + 0.7, T.go + 1.2)), strain: 0 }); if (t < T.go) { const p = host.ride.act.pour, r = Math.max(radius, wind ? discR0 : h, h); p.at.copy(at); p.r = r; p.k = pour; feed.show(host.ride, at, r, time, pour * smoothstep(t, T.lift + 0.5, T.lift + 1.3)); if (pour > 0.05) world.shake(1.5 * pour); } else host.ride.act.pour.k = 0; if (passed(T.lift + 0.1)) world.audio()?.play('kyuubi', { volume: 1.6, rate: 0.9, wet: 0.5 }); /* mulutnya sudah terbuka selama menuangkan chakra */
    }
    const grown = smoothstep(t, T.form, T.full), raised = smoothstep(t, T.lift, T.up + 0.35);
    radius = h * (lerp(0.012, T.palm, grown) * (t > T.form ? 1 : 0) * (1 + (T.stop < T.lift ? 3 : 0.12) * fillOf(charge)) + (T.size * swell() - T.palm) * raised) * (1 + (0.04 + 0.03 * smoothstep(charge, 0, 3)) * Math.sin(time * 23));
    const blade = wind ? smoothstep(t, T.lift, T.lift + 0.5) : 0, discR = wind ? h * (0.4 * blade * (0.8 + 0.2 * Math.sin(time * 29)) + (T.disc - 0.4) * raised * (1 + (swell() - 1) * (big ? 1 : 0.7))) : 0;
    discR0 = discR;
    if (t < T.go) {
      V.set(0, 1, 0).addScaledVector(F, 0.35 * smoothstep(t, T.go - 0.15, T.go)).normalize(); at.copy(palm).addScaledVector(V, radius + 0.035 * h);
      centre.copy(at);
    } else if (t < hitAt) {
      if (passed(T.go)) { launch(); }
      const u = clamp((t - T.go) / flight, 0, 1), e = u * (0.75 + 0.25 * u); at.lerpVectors(from, target, e); at.y += Math.sin(Math.PI * u) * from.distanceTo(target) * (wind ? 0.015 : 0.05); if (wind) at.addScaledVector(side, Math.sin(Math.PI * u) * from.distanceTo(target) * 0.05);
      radius = h * lerp(T.size, T.fly, smoothstep(u, 0, 0.5)) * swell();
      at.y = Math.max(at.y, heightAt(at.x, at.z) + (wind ? 0.3 * h : radius * 0.9));
      for (let i = 0; i < 2; i++) dust.emit(P.copy(at).addScaledVector(side, rnd(-1, 1) * h).setY(heightAt(at.x, at.z) + 0.3), V.copy(side).multiplyScalar(rnd(-9, 9)).setY(rnd(1, 5)), rnd(0.8, 1.8), rnd(1, 2.6), 0.4, heightAt(at.x, at.z)); // debu terseret di bawahnya
      for (const b of weapons.barrels ?? []) if (!b.dead && !b.fuse && Math.hypot(b.x - at.x, b.y - at.y, b.z - at.z) < 4) b.fuse = 0.02;
    }
    if (passed(hitAt)) detonate();
    if (t < hitAt) {
      ball.set(at, radius, time, 1, blade * 0.9); disc?.set(at, t < T.go ? discR : h * (1 + (swell() - 1) * (big ? 1 : 0.7)) * lerp(T.disc, T.speed, smoothstep(t, T.go, T.go + 0.4)), time, { grow: lerp(0.7, 1, raised), dir: t > T.go ? dir : P.copy(camera.position).sub(at).setY(0).normalize(), tilt: t > T.go ? 0.12 : 0.4, face: 0, camera });
      if (wind) { const fill = t < T.go ? smoothstep(t, T.form + 0.2, T.full) * (1 - smoothstep(t, T.lift, T.up)) : 0, more = fillOf(charge); disc.mist(at, Math.max(radius, 0.02 * h) * (3.2 + 4.5 * more) * (1 + 0.05 * Math.sin(time * 17)), time, fill * (0.85 + 0.15 * more)); } // kabut angin putih di telapak, membesar selama ditahan
      const force = Math.max(grown * (0.35 + 0.4 * fillOf(charge)), raised);
      host.flare.k = 5 * h * force * rnd(0.85, 1); host.flare.at.copy(at); world.shake(0.35 * force * (wind ? 1.4 : 1));
      if (t > T.form && t < T.go && !self.air && !big) for (let i = Math.floor(dt * (30 + 170 * force) + Math.random()); i > 0; i--) { // angin memutar pasir di sekeliling kaki
        const a = Math.random() * 6.28, d = h * rnd(0.7, 2.6); N.set(feet.x + Math.cos(a) * d, 0, feet.z + Math.sin(a) * d); N.y = heightAt(N.x, N.z) + 0.15;
        dust.emit(N, V.set(-Math.sin(a) * 9 + Math.cos(a) * 2, rnd(0.3, 2.2), Math.cos(a) * 9 + Math.sin(a) * 2), rnd(0.6, 1.4), rnd(0.5, 1.5), 0.3 * (0.4 + force), N.y);
      }
    } else host.flare.k = 0;
    if (shown) { if (t > T.go + 0.75) vanish(); else stepDoubles(dt, time); }
    const s = world.screen, tense = smoothstep(t, T.form, T.up) * (1 - smoothstep(t, T.go, T.go + 0.4)); s.center.set(0.5, 0.5);
    s.dim = 0.3 * tense; s.vignette = 0.45 * tense; s.lines = t > T.go && t < hitAt ? 0.6 : 0; s.chroma = boom ? 0.6 * Math.exp(-boom.age * 3) : 0;
    if (big && t > T.go + 1.3 && host.ride) { host.ride.calm(); host.ride.hover = 0; }
    if (t >= Math.max(hitAt + (big ? 1.2 : T.hold), T.go + T.done)) { self.finish(); big = solo = false; }
  };

  // ---- kamera ----
  self.frame = () => {
    const t = self.t; if (self.phase !== 'on' || t < 0.08) return; const { F, L, feet } = self;
    const front = (d, a, u, aim, fov, id) => { eye.copy(feet).addScaledVector(F, Math.cos(a) * d * h).addScaledVector(L, Math.sin(a) * d * h).setY(feet.y + u * h); self.shot(eye, look.copy(feet).setY(feet.y + aim * h), fov, id); };
    if (solo) { const k = smoothstep(t, 0.3, 2.6); if (t < T.stop - 0.4) t < 0.75 ? front(2.2, 0.3, 0.7, 0.85, 48, 'raise') : big ? front(lerp(9, 38, k) * stage.wide(), lerp(0.4, 0.06, k), lerp(0, -1, k), 2, 62, 'pour') : front(lerp(2.2, 5, k) * stage.wide(), lerp(0.3, 0.12, k), lerp(0.7, 0.45, k), lerp(0.85, 1.15, k), 54, 'pour'); return; } // tangan terangkat, lalu mundur: ekor-ekor mendekat ke bola
    if (t < T.poof - 0.15) front(1.25 - 0.1 * t, 0.12, 0.78, 0.8, 42, 'seal');
    else if (t < T.form) front(2.6, 0.1, 0.62, 0.52, 48, 'poof');
    else if (t < Math.min(T.form + 1, T.full - 0.1)) { const k = smoothstep(t, T.form, T.form + 1), /* berakhir sebelum bola penuh: selama tombol ditahan waktu jurus berhenti di T.full, kamera harus sudah kembali */ a = lerp(0.15, 0.4, k); eye.copy(feet).addScaledVector(F, Math.cos(a) * h * 1.9).addScaledVector(L, Math.sin(a) * h * 1.9 - 0.25 * h).setY(feet.y + h * 0.85); self.shot(eye, look.copy(centre).lerp(P.copy(feet).setY(feet.y + 0.6 * h), 0.35), lerp(46, 40, k), 'ball'); } // dekat sebentar saat bola mulai terbentuk, lalu kembali ke kamera permainan
    else if (big && t > T.lift && t < T.stop - 0.35) { const k = smoothstep(t, T.lift, T.up); front(lerp(24, 50, k) * stage.wide(), lerp(0.5, 0.06, k), lerp(1, -1, k), lerp(1, 3, k), 60, 'pour'); } // dari depan samping: bola membesar di atas kepala Kurama
  };
  return self;
}
