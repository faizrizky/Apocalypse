// Gipsy Danger: jalan, lari, membidik dua tangan, lepas landas dan terbang ala Iron Man, terpental jadi ragdoll lalu bangkit.
// Model sudah punya rangka Valve Biped (95 tulang). Geraknya dibuat di sini dari pose kunci (dicocokkan ke video referensi) dan siklus
// langkah; rig.js menghaluskannya dengan pegas per sendi + IK, ragdoll.js mengurus fisika saat terpental.
// "Gipsy Danger/Pacific Rim" oleh Elite Big Speakerman (CC-BY-4.0): https://sketchfab.com/3d-models/gipsy-dangerpacific-rim-efcc74441fe148ac9f2c5e56b2ed7455
import { gambarBertahap, keTarget } from '../inti/panas.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeCloth, tandaiKain } from './cloth.js';
import { makeFlame, makeParticles, makePita, makeThruster } from '../inti/fx.js';
import { SKY } from '../inti/atmosphere.js';
import { clone as cloneModel } from 'three/addons/utils/SkeletonUtils.js';
import { detectProfile } from './bones.js';
import { makeRig, shortest, makeSprings, pose, blend, clip, C, HIP, ANKLE, ARMOR } from './rig.js';
import { makeBody } from './ragdoll.js';
import { makeHammer, SPIN, spinWobble, GRIP } from '../jurus/thor.js';
import { LIMIT, FX, massaBadan } from '../inti/drive.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const GIPSY = 0.2;                   // skala Gipsy: tinggi ±13,5 m
const BRACE = 3.1, GETUP = 3.3, WINDUP = 0.65;      // detik: mengumpulkan tenaga sebelum melesat, bangkit setelah terpental
const UP = new THREE.Vector3(0, 1, 0), Z_AXIS = new THREE.Vector3(0, 0, 1);
const hash01 = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const turnTo = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---- pose kunci (satuan model, lihat rig.js) ----
const STAND = pose();
// lepas landas, video 32-37 dtk: berdiri tegap -> satu kaki mundur -> merendah seperti pelari di garis start, siku melebar, gemetar -> melesat
const POWER = pose({ hy: -2, sp: -0.06, np: 0.05, cu: 0.1, u: [0.46, -0.88, -0.12], f: [0.2, -0.96, 0.12], curl: 0.15, hp: 0.3, a: [7, ANKLE, 1] });
const LUNGE = pose({ hy: -7, hz: 0, bp: 0.3, sp: 0.38, np: -0.4, cu: 0.3, u: [0.7, -0.67, 0.2], f: [0.16, -0.82, 0.54], curl: 0.1, hp: 0.5, R: { a: [7, ANKLE, 9], kn: 0.25 }, L: { a: [7.5, 9.6, -16], tp: 0.75, kn: 0.2 } });
const DEEP = pose({ hy: -10.5, hz: 1, bp: 0.44, sp: 0.55, np: -0.62, cu: 0.55, u: [0.84, -0.5, 0.18], f: [0.16, -0.7, 0.68], curl: 0.05, hp: 0.7, R: { a: [7.4, ANKLE, 11], kn: 0.3 }, L: { a: [8, 11, -20], tp: 0.9, kn: 0.25 } });
const COIL = pose({ hy: -14, hz: 0, bp: 0.6, sp: 0.62, np: -0.7, cu: 0.6, u: [0.76, -0.62, 0.02], f: [0.28, -0.82, 0.46], curl: 0.05, hp: 0.8, R: { a: [7.4, ANKLE, 11], kn: 0.3 }, L: { a: [8, 11.6, -20], tp: 0.95, kn: 0.25 } });
const BRACE_KEYS = [[0, STAND], [0.5, POWER], [1.35, LUNGE], [2.65, DEEP], [BRACE, COIL]];
// melesat: kaki menendang lurus, lengan menyapu ke belakang, satu lutut tertinggal menekuk lalu menyusul lurus
const KICK = pose({ air: 1, bp: 0.8, sp: -0.05, np: -0.5, cu: 0.2, u: [0.62, -0.62, -0.5], f: [0.45, -0.72, -0.55], curl: 0.1, hp: 0.6, R: { a: [5, 7, -5], tp: 1.1 }, L: { a: [5.5, 5.6, -4], tp: 1.2 } });
const SOAR = pose({ air: 1, bp: 1.15, sp: -0.24, np: -0.7, u: [0.8, -0.5, -0.36], f: [0.66, -0.7, -0.28], curl: 0.1, hp: 0.4, R: { a: [4.5, 19, -11], tp: 1.1, kn: 0.15 }, L: { a: [3.4, 6, -3], tp: 1.2 } });
// terbang: melayang (telapak menahan ke bawah), melaju (lengan terentang menyapu, video 37-39), turbo (anak panah, video 40-47)
const HOVER = pose({ air: 1, bp: 0.06, sp: 0.1, np: 0.05, cu: 0.12, u: [0.56, -0.8, 0.12], f: [0.42, -0.8, 0.42], curl: 0.08, hp: 0.95, R: { a: [5.8, 8, 1], tp: 0.6, kn: 0.15 }, L: { a: [5.4, 12, -5], tp: 0.9, kn: 0.15 } });
const CRUISE = pose({ air: 1, sp: -0.26, np: -0.78, cu: 0.1, u: [0.88, -0.4, -0.24], f: [0.74, -0.64, -0.2], curl: 0.08, hp: 0.45, R: { a: [4, 5.2, -2.5], tp: 1.15 }, L: { a: [3.6, 6.4, -4], tp: 1.2 } });
const DART = pose({ air: 1, sp: -0.16, np: -0.92, cu: -0.1, cf: -0.2, u: [0.36, -0.9, -0.24], f: [0.24, -0.95, -0.2], curl: 0.1, hp: 0.15, a: [2.9, 4.6, -1.5], tp: 1.25 });
// mengeden di udara sebelum turbo: badan meringkuk, lutut ditarik, siku melebar, tangan mengepal
const CHARGE = pose({ air: 1, hy: -2, bp: 0.72, sp: 0.6, np: -0.75, cu: 0.6, u: [0.86, -0.46, -0.1], f: [0.06, -0.62, 0.78], curl: 1.35, hp: 0, R: { a: [6, 21, 5], tp: 0.7, kn: 0.35 }, L: { a: [6, 17, -7], tp: 1.1, kn: 0.3 } });
const FLARE = pose({ air: 0.9, bp: -0.16, sp: 0.2, np: 0.35, cu: 0.15, u: [0.8, -0.5, 0.2], f: [0.6, -0.6, 0.5], curl: 0.05, hp: 0.9, R: { a: [6.5, 11, 8], tp: 0.1, kn: 0.2 }, L: { a: [6.5, 9, 2], tp: 0.5, kn: 0.2 } });
// mendarat satu lutut, tinju ke tanah
const SLAM = pose({ hy: -23, hz: -2, bp: 0.5, sp: 0.62, np: -0.25, R: { a: [8, ANKLE, 11], kn: 0.35, u: [0.2, -0.75, 0.62], f: [-0.05, -0.95, 0.3], curl: 1.3 }, L: { a: [8, 8.5, -13], tp: 1, kn: 0.2, u: [0.78, -0.3, -0.55], f: [0.6, -0.1, -0.8], curl: 0.2 } });
const RISE = pose({ hy: -9, bp: 0.22, sp: 0.36, np: -0.2, R: { a: [7, ANKLE, 6], u: [0.35, -0.9, 0.2], f: [0.1, -0.85, 0.5], curl: 1 }, L: { a: [7, ANKLE, -6], tp: 0.2, u: [0.4, -0.9, -0.1] } });
// berenang: mengapung tegak (tangan menyapu di samping, kaki mengayuh), dan telungkup dengan gaya bebas. Ayunannya ditambahkan di kayuh()
const APUNG = pose({ air: 1, bp: 0.16, sp: 0.06, np: -0.12, cu: 0.25, u: [0.82, -0.5, 0.28], f: [0.55, -0.25, 0.8], curl: 0.05, hp: 0.5, a: [8, 11, 2], tp: 0.7, kn: 0.45 });
const RENANG = pose({ air: 1, bp: 1.32, sp: -0.12, np: -0.8, cu: 0.3, curl: 0.05, a: [3.6, 5.6, -2], tp: 1.2, kn: 0.05 });
const TOUCH_KEYS = [[0, SLAM], [0.75, SLAM], [1.35, RISE], [2, STAND]];
// Iron Man, video 58,3-59,3 dtk: lutut dan tinju kanan di lantai, kaki kiri menapak di depan, lengan kiri terentang ke samping atas, wajah ke depan; lalu berdiri sambil lengannya turun
export const HERO_SLAM = pose({ hx: 1, hy: -24, hz: -2, bp: 0.5, sp: 0.4, br: 0.2, sr: 0.22, np: -0.3, ny: 0.08, R: { a: [20, 12, -11], tp: 1.15, kn: 0.75, cu: -0.1, cf: 0.1, u: [0.37, -0.52, 0.77], f: [0.31, -0.54, 0.79], curl: 1.4 }, L: { a: [15.5, ANKLE, 10], kn: 0.75, ty: 0.45, cu: 0.35, u: [0.75, -0.34, -0.57], f: [0.93, -0.18, -0.33], curl: 0.1 } });
// di puncak pendaratan: tinju kanan menapak persis di pasir dengan punggung tangan ke depan, telapak kiri terbuka lurus, lutut kanan ke tanah dengan ujung sepatu menumpu
const SLAM_REACH = { k: 0, R: new THREE.Vector3(), pole: [0.2, -0.3, -1], knee: { R: [1, -0.9, 0.5] }, palm: { R: { f: new THREE.Vector3(0, -1, 0.1), n: new THREE.Vector3(0.4, 0, -0.9) }, L: { f: new THREE.Vector3(0.85, 0.5, -0.1), n: new THREE.Vector3(0.3, -0.6, -0.7) } } };
const HERO_RISE = pose({ hy: -15, hz: -1, bp: 0.45, sp: 0.45, br: 0.1, sr: 0.12, np: -0.3, ny: 0.05, R: { a: [13, 8.5, -13], tp: 0.7, kn: 0.4, cu: -0.15, u: [0.27, -0.5, 0.82], f: [0.07, -0.49, 0.87], curl: 1.2 }, L: { a: [13, ANKLE, 8], kn: 0.45, ty: 0.35, cu: 0.1, u: [0.81, -0.49, 0.33], f: [0.31, -0.4, 0.86], curl: 0.8 } });
const HERO_UP = pose({ hy: -6, hz: 1, bp: 0.22, sp: 0.28, br: 0.02, np: -0.25, R: { a: [8.5, 6.5, -7], tp: 0.25, kn: 0.25, u: [0.37, -0.79, 0.49], f: [-0.03, -0.69, 0.72], curl: 1 }, L: { a: [8.5, ANKLE, 5], kn: 0.25, ty: 0.25, u: [0.38, -0.82, 0.42], f: [0.03, -0.69, 0.72], curl: 0.9 } });
const HERO_KEYS = [[0, HERO_SLAM], [0.85, HERO_SLAM], [1.2, HERO_RISE], [1.5, HERO_UP], [2, ARMOR]];
// kuda-kuda menembak: kaki kiri di depan, badan menyerong, bahu naik, bungkuk sedikit; lengan diatur bidikan
const GUN = pose({ hy: -8.5, hz: 1, bp: 0.2, by: -0.3, sp: 0.22, sy: -0.38, np: -0.16, ny: 0.62, cu: 0.42, curl: 0.2, R: { a: [10, ANKLE, -13], ty: 0.75, kn: 0.35, curl: 1.3, cf: 0.3 }, L: { a: [7, ANKLE, 13], ty: 0.1, kn: 0.2, curl: 0.95, cf: 0.85 } });
const GUN_AIR = pose({ air: 1, by: -0.2, sy: -0.4, ny: 0.55, cu: 0.35, curl: 0.2, R: { curl: 1.3, cf: 0.3 }, L: { curl: 0.95, cf: 0.85 } });
// bangkit dari telungkup dan dari telentang
const PUSHUP = pose({ hy: -28, bp: 1.12, sp: -0.1, np: -0.5, cu: 0.3, u: [0.5, -0.25, 0.83], f: [0.02, -0.08, 1], curl: 0, hp: 0.9, R: { a: [6, 8, -22], tp: 1 }, L: { a: [6, 8, -27], tp: 1.1 } });
const KNEEL = pose({ hy: -20, bp: 0.72, sp: 0.4, np: -0.35, R: { a: [8, ANKLE, 11], kn: 0.3, u: [0.35, -0.6, 0.7], f: [0, -0.8, 0.6], curl: 0.9 }, L: { a: [7, 8.5, -15], tp: 1, u: [0.5, -0.82, 0.3], f: [0.1, -0.9, 0.4] } });
const SITUP = pose({ hy: -33, bp: -0.5, sp: 0.55, np: 0.35, cu: 0.3, u: [0.5, -0.7, -0.55], f: [0.35, -0.8, -0.5], curl: 0, hp: 0.9, R: { a: [8, ANKLE, 17], kn: 0.3 }, L: { a: [8, ANKLE, 23], kn: 0.3 } });
const SQUAT = pose({ hy: -23, hz: 2, bp: 0.6, sp: 0.45, np: -0.3, R: { a: [8, ANKLE, 7], kn: 0.4, u: [0.4, -0.55, 0.72], f: [0.05, -0.75, 0.65] }, L: { a: [8, ANKLE, 3], kn: 0.4, u: [0.5, -0.6, 0.5], f: [0.1, -0.6, 0.8] } });
// Thor (takeoff 'hammer'): memutar palu di samping badan, mengangkat lengan lurus ke atas, lalu tertarik palunya ke langit
// lepas landas palu: melangkah maju -> palu diayun dari belakang bawah -> lewat depan -> ke langit, lutut kanan ikut terangkat dan kaki kiri menolak di ujung jari
const STEP = pose({ hy: -4, hz: -1, bp: 0.08, by: -0.22, sp: 0.06, sy: -0.25, np: -0.15, ny: 0.35, R: { u: [0.66, -0.6, -0.1], f: [0.55, -0.7, -0.1], curl: 1.35, a: [8, ANKLE, -8], kn: 0.2, ty: 0.4 }, L: { u: [0.42, -0.45, 0.78], f: [0.15, 0.05, 0.98], curl: 0.3, a: [7, 11, 9], tp: 0, kn: 0.12 } });
const DRAW = pose({ hy: -6, hz: 2, bp: 0.22, by: -0.32, sp: 0.16, sy: -0.42, np: -0.4, ny: 0.6, R: { cu: 0.1, u: [0.46, -0.5, -0.74], f: [0.3, -0.52, -0.8], curl: 1.35, a: [7.5, 8.5, -14], tp: 0.6, kn: 0.15, ty: 0.3 }, L: { cf: 0.3, u: [0.3, -0.02, 0.95], f: [0.05, 0.32, 0.95], curl: 0.2, a: [7, ANKLE, 12], kn: 0.15 } });
const SWEEP = pose({ hy: -4.5, hz: 7, bp: 0.14, by: 0.08, sp: 0.02, sy: 0.12, np: -0.45, R: { cf: 0.4, u: [0.2, -0.3, 0.93], f: [0.06, 0.1, 0.99], curl: 1.35, a: [6.5, 13, -8], tp: 0.9, kn: 0.12 }, L: { u: [0.55, -0.75, -0.3], f: [0.4, -0.7, -0.55], curl: 0.8, a: [7, ANKLE, 11], kn: 0.12 } });
const RISE_UP = pose({ hy: 1.5, hz: 9, bp: -0.04, sp: -0.2, sr: 0.08, np: -0.55, R: { cu: 0.6, u: [0.16, 0.96, 0.2], f: [0.04, 0.99, 0.1], curl: 1.35, a: [5.5, 21, 14], tp: 0.6, kn: 0.12 }, L: { u: [0.5, -0.8, -0.36], f: [0.4, -0.86, -0.25], curl: 1, a: [6, 10.5, 9], tp: 0.9, kn: 0.08 } });
const HAMMER_KEYS = [[0, STAND], [0.35, SPIN], [2.12, SPIN], [2.34, STEP], [2.56, DRAW], [2.66, DRAW], [2.84, SWEEP], [BRACE - 0.06, RISE_UP], [BRACE, RISE_UP]];
const YANK = pose({ air: 1, bp: -0.05, sp: -0.15, np: -0.35, R: { u: [0.1, 0.98, 0.1], f: [0.06, 0.99, 0.08], curl: 1.3, cu: 0.6, a: [5.5, 15, 8], tp: 0.7, kn: 0.12 }, L: { u: [0.45, -0.85, -0.1], f: [0.3, -0.9, -0.2], curl: 0.6, a: [5.5, 6.5, -6], tp: 1, kn: 0.1 } });
const ARM_UP = { uxR: 0.12, uyR: 0.98, uzR: 0.15, fxR: 0.08, fyR: 0.99, fzR: 0.12, curlR: 1.3, cuR: 0.5 }; // terbang: palu di depan, lengan lurus searah badan
// lari ala video Shikamaru: dari diam merunduk rendah dulu (badan hampir mendatar, satu lutut di depan, kaki belakang terulur, tangan ditarik ke belakang), lalu menolak
const DASH = 0.46, RUNSET = pose({ hy: -15, hz: 3, bp: 0.8, sp: 0.3, np: -0.85, cu: 0.25, u: [0.35, -0.45, -0.82], f: [0.25, -0.35, -0.9], curl: 0.9, R: { a: [7, ANKLE, 14], kn: 0.3 }, L: { a: [7.5, 9, -24], tp: 0.95, kn: 0.2 } });
const DAZED = pose({ hy: -5, bp: 0.2, sp: 0.42, np: 0.4, u: [0.34, -0.93, 0.1], f: [0.1, -0.95, 0.3], R: { a: [8, ANKLE, 4] }, L: { a: [7.5, ANKLE, -4] } });

// karakter selain Gipsy (rangka bukan Valve): disamakan ke ukuran Gipsy (pinggul 41, kaki di y = 0, hadap +z),
// supaya seluruh pose, ragdoll, efek, dan skill dipakai ulang apa adanya
function normalise(gltf) {
  const bones = []; gltf.traverse(o => { if (o.isBone) bones.push(o); });
  const names = detectProfile(bones.map(b => b.name));
  if (names.hip) return gltf;
  const model = new THREE.Group(); model.add(gltf); model.updateMatrixWorld(true);
  const at = key => shortest(bones, key).getWorldPosition(new THREE.Vector3());
  if (at(names.upperArm('R')).x > at(names.upperArm('L')).x) { gltf.rotation.y += Math.PI; model.updateMatrixWorld(true); }
  const floor = new THREE.Box3().setFromObject(gltf).min.y, k = HIP / ((at(names.thigh('R')).y + at(names.thigh('L')).y) / 2 - floor);
  gltf.position.y -= floor;
  model.scale.setScalar(k);
  return model;
}

// klip dari karakter lain ke rangka apa pun (Mixamo, Unreal, Biped, Valve): tiap tulang utama diputar di ruang badan sebesar selisih
// sumber terhadap pose istirahatnya, ditempel ke pose istirahat sasaran, lalu dijadikan rotasi lokal. Pinggul ikut naik-turun sebanding tinggi pinggul.
function retarget(src, names, rig) {
  const from = normalise(src.scene), srig = makeRig(from), mixer = new THREE.AnimationMixer(from);
  const pelvis = r => { let p = r.R.thigh.parent; while (!r.data.has(p)) p = p.parent; return p; };
  const spread = (t, s) => t.map((b, i) => [b, s[Math.round(i * (s.length - 1) / Math.max(1, t.length - 1))]]);
  const pairs = [[pelvis(rig), pelvis(srig)], ...spread(rig.spine, srig.spine), ...spread(rig.neck, srig.neck),
    ...['R', 'L'].flatMap(s => ['clav', 'up', 'fore', 'wrist', 'thigh', 'calf', 'ankle'].map(k => [rig[s][k], srig[s][k]]))];
  const [hipT, hipS] = pairs[0], ratio = rig.hip / srig.hip, inv = new Map(pairs.map(([, b]) => [b, srig.data.get(b).w.clone().invert()]));
  const Q = new THREE.Quaternion(), W = new THREE.Quaternion(), P = new THREE.Vector3();
  const out = src.animations.filter(a => names.some(n => a.name.startsWith(n))).map(clip => {
    const act = mixer.clipAction(clip).play(), times = [], rot = pairs.map(() => []), pos = [];
    for (let t = 0; t <= clip.duration + 1e-4; t += 1 / 30) {
      mixer.setTime(Math.min(t, clip.duration)); from.updateMatrixWorld(true); times.push(t);
      pairs.forEach(([b, f], i) => {
        W.copy(f.getWorldQuaternion(Q)).multiply(inv.get(f)).multiply(rig.data.get(b).w); // rotasi badan sasaran
        b.quaternion.copy(b.parent.getWorldQuaternion(Q).invert().multiply(W)); b.updateMatrixWorld();
        rot[i].push(...b.quaternion.toArray());
      });
      P.copy(hipS.getWorldPosition(P)).sub(srig.data.get(hipS).at).multiplyScalar(ratio); P.x = P.z = 0; P.add(rig.data.get(hipT).at); // hanya naik-turun: klip Goku punya lompatan mendatar pinggul di satu keyframe
      hipT.parent.updateWorldMatrix(true, false); pos.push(...hipT.parent.worldToLocal(P).toArray());
    }
    act.stop();
    return new THREE.AnimationClip('rt:' + clip.name, clip.duration, [...pairs.map(([b], i) => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, rot[i])), new THREE.VectorKeyframeTrack(hipT.name + '.position', times, pos)]);
  });
  for (const b of rig.bones) b.quaternion.copy(rig.data.get(b).q); // kembalikan pose istirahat
  return out;
}

// boosters = false: terbang tanpa api, suara roket, dan bola api lepas landas
// takeoff = 'hammer': cara terbang Thor (putar palu dulu), 'none': tidak bisa terbang, selain itu kuda-kuda roket ala Gipsy
// moves (opsional): awal nama klip bawaan model untuk idle/walk/run, combo = urutan klip pukulan per klik,
// skills = { <kind skill>: [{ clip, hold, fire, up }] } klip yang menggantikan badan selama skill itu (hold = detik ditahan saat mengisi, fire = detik pose menembak, up = varian bidikan ke atas)
// tebal jejak uap 0..1 dari laju (m/dtk) dan laju belok (rad/dtk): mulai tampak saat turbo, atau saat berbelok dengan percepatan samping di atas 3 g
export const tebalUap = (v, belok) => Math.min(1, smoothstep(v, 60, 170) * .55 + smoothstep(v * Math.abs(belok), 30, 120));
export async function loadJaeger(url, { scene, heightAt, waterAt, weapons, dust, onCue, boosters = true, takeoff = 'jet', moves = {}, size = 1, build = 1, gaitStyle, toe = 0, splay = 0, collide = null, ambientDust = () => true, onAir = null, onBytes }) {
  const S = GIPSY * size * build /* build: model disamakan menurut pinggul, padahal panjang kaki dan badannya berbeda; pengali ini menyamakan tinggi sebenarnya */, pace = Math.sqrt(size); // size: tinggi relatif Gipsy (manusia ±0,14 = 1,9 m); langkah tidak ikut mengecil sebanyak badan supaya tetap enak dikendalikan
  const gltf = await new GLTFLoader().loadAsync(url, e => onBytes?.('model', e)), model = normalise(gltf.scene);
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } });
  const pristine = moves.doubles ? cloneModel(model) : null; // salinan pose istirahat untuk bunshin, dibuat sebelum rangkanya digerakkan
  if (gaitStyle === 'armor') model.traverse(o => { if (o.isBone && /(Left|Right)Arm$/.test(o.name)) o.position.multiplyScalar(0.87); }); // pangkal lengan dirapatkan: bahu modelnya jauh lebih lebar daripada zirah di filmnya
  const REST = gaitStyle === 'armor' ? ARMOR : STAND;
  const rig = makeRig(model), springs = makeSprings(), { R, L } = rig; rig.toe = toe; rig.splay = splay; if (gaitStyle === 'armor') Object.assign(rig, { soft: true, fist: 1 });
  // klip bawaan model (Thor): diam/jalan/lari dipakai saat berdiri bebas; membidik, skill, terbang, terpental tetap pose prosedural
  for (const b of [moves.borrow ?? []].flat()) gltf.animations.push(...retarget(await new GLTFLoader().loadAsync(b.url), b.clips, rig)); // borrow: satu atau beberapa sumber klip
  const clipNamed = key => !key ? null : typeof key === 'string' ? gltf.animations.find(a => a.name.startsWith(key)) : gltf.animations.find(a => key?.test(a.name));
  const loco = [moves.idle ?? /idle/i, moves.walk ?? /walk/i, moves.run ?? /run/i].map(clipNamed);
  loco[2] ??= loco[1]; // tanpa klip lari: klip jalan dipercepat
  const mixer = loco[0] || moves.skills ? new THREE.AnimationMixer(model) : null; // tanpa klip diam pun bisa: hanya untuk skill
  // root motion: klip jalan/lari yang pinggulnya ikut maju akan meloncat balik tiap kali berulang (kedip). Pergeserannya dibuang, ujung = awal
  const roots = new Set(); for (let o = R.thigh.parent; o && o !== model; o = o.parent) roots.add(o.name);
  for (const c of new Set(loco)) if (c) for (const tr of c.tracks) if (tr.name.endsWith('.position') && roots.has(tr.name.slice(0, -9))) {
    const v = tr.values, n = tr.times.length, T = tr.times[n - 1] - tr.times[0] || 1;
    for (let k = 0; k < 3; k++) { const d = v[(n - 1) * 3 + k] - v[k]; for (let i = 0; i < n; i++) v[i * 3 + k] -= d * (tr.times[i] - tr.times[0]) / T; }
  }
  // klip yang akhirnya tidak bertemu awalnya (lari Naruto: lutut kanan beda 59 derajat) melompat tiap putaran: ditambah satu kunci penutup kembali ke pose awal
  const GAP = 0.075, Qa = new THREE.Quaternion(), Qb = new THREE.Quaternion();
  for (const c of new Set(loco)) if (c && c.tracks.some(tr => /Leg.*\.quaternion$/.test(tr.name) && Qa.fromArray(tr.values).angleTo(Qb.fromArray(tr.values, tr.values.length - 4)) > 0.2)) {
    for (const tr of c.tracks) { const n = tr.getValueSize(); tr.times = Float32Array.from([...tr.times, c.duration + GAP]); tr.values = Float32Array.from([...tr.values, ...tr.values.slice(0, n)]); }
    c.resetDuration();
  }
  const acts = mixer ? loco.map(c => c && mixer.clipAction(c).play()) : [];
  if (acts[0] && moves.idleAt !== undefined) { acts[0].time = moves.idleAt; acts[0].timeScale = 0; } // idleAt: pose diam diambil dari satu detik klip (Goku: berdiri tegak di awal klip 'ready')
  const oneShot = c => { const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; return a; };
  const combo = mixer ? (moves.combo ?? []).map(clipNamed).filter(Boolean).map(c => { const a = oneShot(c); a.timeScale = moves.comboSpeed ?? 1; return a; }) : []; // comboSpeed: klip pukulan dipercepat
  const special = mixer ? Object.fromEntries(Object.entries(moves.skills ?? {}).map(([kind, list]) => [kind, list.map(m => ({ ...m, act: oneShot(clipNamed(m.clip)) }))])) : {};
  // bobot klip diatur sendiri (bukan fadeIn/fadeOut three.js) supaya jumlahnya selalu penuh: kalau sempat kurang, model kembali ke pose bind sekejap (kedip)
  let spOn = false, strike = null, strikeK = 0, fading = null, fadingK = 0, comboI = 0, queued = false, lastStrike = -9, sp = null, spK = 0;
  const held = rig.bones.map(b => b.quaternion.clone()), restPos = rig.bones.map(b => b.position.clone());
  // analisa klip sekali saat dimuat (model masih di ruangnya sendiri: depan +z, kiri +x):
  //  · arah hadap badan tiap klip jalan/diam (dari garis bahu): kuda-kuda menyamping diluruskan supaya karakter menghadap arah jalan
  //  · kamehameha: saat tangan ditarik ke pinggang (isi) dan saat terdorong paling jauh ke depan (HA), plus arah dorongannya
  const probe = mixer && new THREE.AnimationMixer(model), Wr = new THREE.Vector3(), Wl = new THREE.Vector3(), Ch = new THREE.Vector3();
  const Sr = new THREE.Vector3(), Sl = new THREE.Vector3();
  const poseAt = (clip, t) => { const a = probe.clipAction(clip); a.play(); probe.setTime(t); model.updateMatrixWorld(true); R.wrist.getWorldPosition(Wr); L.wrist.getWorldPosition(Wl); rig.chestBone.getWorldPosition(Ch); R.up.getWorldPosition(Sr); L.up.getWorldPosition(Sl); };
  const facing = clip => { let x = 0, z = 0; for (let i = 0; i < 8; i++) { poseAt(clip, clip === loco[0] && moves.idleAt !== undefined ? moves.idleAt : clip.duration * i / 8); R.thigh.getWorldPosition(Wr); L.thigh.getWorldPosition(Wl); /* garis pinggul: bahu ikut memutar saat melangkah */ x -= Wl.z - Wr.z; z += Wl.x - Wr.x; } probe.stopAllAction(); return Math.atan2(x, z); };
  const yawOf = new Map(); if (probe) for (const c of new Set(loco)) if (c) yawOf.set(c, facing(c));
  if (loco[0] && moves.idleYaw !== undefined) yawOf.set(loco[0], moves.idleYaw); // idleYaw: arah kuda-kuda diam ditentukan sendiri (0 = apa adanya, menyamping seperti petarung)
  if (probe) for (const list of Object.values(special)) for (const m of list) {
    if (m.fixed) continue; // detik isi/HA ditentukan sendiri (kamehameha udara: sama persis seperti Gipsy)
    const c = m.act.getClip(), n = 90, f = []; let fire = -1, best = -1;
    for (let i = 0; i <= n; i++) {
      const t = c.duration * i / n; poseAt(c, t);
      const face = new THREE.Vector3(-(Sl.z - Sr.z), 0, Sl.x - Sr.x).normalize(), mid = Wr.clone().add(Wl).multiplyScalar(0.5).sub(Ch); // depan badan saat itu (tegak lurus garis bahu)
      f.push({ t, reach: mid.dot(face) / rig.armLength, apart: Wr.distanceTo(Wl) / rig.armLength, mid, face });
    }
    f.forEach((p, i) => { if (i > n * 0.2 && p.apart < 0.5 && p.reach > best) { best = p.reach; fire = i; } }); // HA: kedua tangan rapat, terdorong paling jauh ke depan badan
    if (fire > 0) {
      let hold = -1, low = 1e9; for (let i = Math.floor(n * 0.1); i < fire; i++) if (f[i].apart < 0.6 && f[i].reach < low) { low = f[i].reach; hold = i; } // isi: tangan paling jauh di belakang (ditarik ke pinggang)
      Object.assign(m, { fire: f[fire].t, yaw: Math.atan2(f[fire].face.x, f[fire].face.z) }, hold >= 0 ? { hold: f[hold].t } : {}); // dada saat HA dihadapkan ke kursor; lengan diluruskan IK
    }
    probe.stopAllAction();
  }
  if (probe) for (const [i, b] of rig.bones.entries()) { b.quaternion.copy(rig.data.get(b).q); b.position.copy(restPos[i]); }
  if (mixer) { // pegangan senjata diambil dari klip diam: tanpa ini palu jatuh ke posisi bind-nya selama pose prosedural
    acts.forEach((a, i) => a?.setEffectiveWeight(i ? 0 : 1)); mixer.update(0);
    rig.bones.find(b => /^weapon_r_/.test(b.name))?.traverse(b => { const i = rig.bones.indexOf(b); if (i >= 0) { rig.data.get(b).q.copy(b.quaternion); restPos[i].copy(b.position); } });
  }
  // pose kunci dibuat untuk kaki Gipsy: karakter yang tungkainya lebih pendek (Thor) turun dan melangkah sebanding, supaya lututnya tidak terlipat habis
  const legK = clamp(1 - R.lift / rig.unit / (HIP - ANKLE), 0.6, 1), fit = keys => legK > 0.97 ? keys : keys.map(([t, p]) => { const q = p.slice(); for (const k of ['hy', 'azR', 'azL']) q[C[k]] *= legK; return [t, q]; });
  const touchKeys = fit(gaitStyle === 'armor' ? HERO_KEYS : TOUCH_KEYS), PRONE = fit([[0.75, PUSHUP], [1.6, KNEEL], [2.3, RISE], [2.8, DAZED]]), SUPINE = fit([[0.8, SITUP], [1.65, SQUAT], [2.3, RISE], [2.8, DAZED]]);
  let animK = 0, yawK = 0, haK = 0; const haGoal = [0, 0, 0];
  // IK dua ruas di ruang dunia: lengan atas lalu lengan bawah diputar dari arahnya sekarang ke arah sasaran (siku condong ke pole)
  const IK = { a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d1: new THREE.Vector3(), d2: new THREE.Vector3(), q: new THREE.Quaternion(), p: new THREE.Quaternion(), w: new THREE.Quaternion() };
  const turnWorld = (bone, from, to, k) => { // putar tulang (di dunia) supaya arah 'from' menjadi 'to', sebesar k
    IK.q.setFromUnitVectors(from, to); IK.q.slerp(IK.w.identity(), 1 - k);
    bone.getWorldQuaternion(IK.w); IK.w.premultiply(IK.q);
    bone.parent.getWorldQuaternion(IK.p).invert(); bone.quaternion.copy(IK.p.multiply(IK.w)); bone.updateMatrixWorld(true);
  };
  const armTo = (Aside, shoulder, goal, pole, k) => {
    Aside.fore.getWorldPosition(IK.b); Aside.wrist.getWorldPosition(IK.c);
    const l1 = shoulder.distanceTo(IK.b), l2 = IK.b.distanceTo(IK.c);
    IK.a.copy(goal).sub(shoulder); const dist = clamp(IK.a.length(), Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.995), dir = IK.a.normalize();
    const cos = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
    IK.d2.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    IK.d1.copy(dir).multiplyScalar(cos).addScaledVector(IK.d2, Math.sqrt(1 - cos * cos)); // arah lengan atas
    turnWorld(Aside.up, IK.b.sub(shoulder).normalize(), IK.d1, k);
    Aside.fore.getWorldPosition(IK.b); Aside.wrist.getWorldPosition(IK.c);
    IK.d2.copy(goal).sub(IK.b).normalize(); turnWorld(Aside.fore, IK.c.sub(IK.b).normalize(), IK.d2, k);
  };
  let plant = 0, armK = 0;
  const contacts = [R.ankle, R.sole, L.ankle, L.sole].map(b => [b, rig.data.get(b).at.y]); // tumit dan ujung kaki: yang menapak ada di tinggi istirahatnya
  const hammerBone = takeoff === 'hammer' ? rig.bones.find(b => /^Weapon_Align/.test(b.name)) : null /* Weapon_Root miring terhadap gagang */, hammer = hammerBone ? makeHammer(hammerBone, scene) : null, hammerI = rig.bones.indexOf(hammerBone);
  let holdK = 0;

  // ---- susunan: root (di tanah, menghadap heading) > lean (pinggul, miring badan) > model ----
  const root = new THREE.Group(), lean = new THREE.Group();
  root.scale.setScalar(S);
  lean.position.y = HIP;
  model.position.y = -HIP;
  lean.add(model); root.add(lean);
  root.visible = false;
  scene.add(root);
  root.updateMatrixWorld(true); model.traverse(o => { if (o.isSkinnedMesh) o.skeleton.update(); });
  const floorGap = loco[0] ? new THREE.Box3().setFromObject(model, true).min.y / S : 0; // tinggi titik terendah badan dari tanah pada pose diam (sol sepatu setebal ini di bawah tulang kaki)
  // rangka Thor di filenya melayang: klip menutupinya, tapi pose prosedural (skill, kuda-kuda, bidikan) ikut melayang. Celahnya diukur di pose berdiri prosedural
  const cloth = makeCloth(rig, root); tandaiKain(model);
  const poseGap = mixer ? (rig.apply(STAND, lean), Math.max(0, new THREE.Box3().setFromObject(model, true).min.y / S)) : 0;


  // ---- api, asap, cahaya ----
  const hot = new THREE.Color(3.6, 2.6, 1.6), cool = new THREE.Color(2.2, 0.7, 0.1);
  const nozzles = [['hand', R.fore, R.wrist], ['hand', L.fore, L.wrist], ['foot', R.calf, R.sole], ['foot', L.calf, L.sole]].map(([kind, from, to]) => { // api putih-panas di pangkal, jingga di ujung (bukan biru seperti api NOS truk)
    if (gaitStyle === 'armor') { const flame = makeThruster(); scene.add(flame); return { kind, from, to, flame, limb: from === R.fore || from === R.calf ? R : L, power: 0, dir: new THREE.Vector3(0, -1, 0) }; }
    const flame = makeFlame(2.2), pos = flame.geometry.attributes.position, col = flame.geometry.attributes.color, c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const t = pos.getY(i) / 2.2; c.copy(hot).lerp(cool, Math.min(1, t * 1.8)).multiplyScalar(1 - t * t); col.setXYZ(i, c.r, c.g, c.b); }
    scene.add(flame); return { kind, from, to, flame, power: 0, dir: new THREE.Vector3(0, -1, 0) };
  });
  const sparks = makeParticles({ max: 3200, color: 0xffa458, drag: 0.5, gravity: -5, fire: true });
  const smoke = makeParticles({ max: 2200, color: 0x6b5a4a, drag: 0.9, gravity: 1.6, grow: 6, swirl: 0.7 });
  scene.add(sparks.mesh, smoke.mesh);
  const light = new THREE.PointLight(0xff9a40, 0, 220, 1); let flareK = 0;
  scene.add(light);
  const additive = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const fireball = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), additive(new THREE.Color(9, 5, 1.6)));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96).rotateX(-Math.PI / 2), additive(new THREE.Color(5, 3, 1.3)));
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.8, 1, 24, 1, true), additive(new THREE.Color(3.4, 2.2, 0.9)));
  for (const m of [fireball, ring, column]) { m.visible = false; m.layers.set(1); m.frustumCulled = false; scene.add(m); }

  // ---- keadaan ----
  // host skill (lihat skill.js): rig, ukuran, hentakan pegas, slot skill
  const self = { big: size >= 1, hammer, poseGap, copy: () => cloneModel(pristine), raise: { k: 0, dir: new THREE.Vector3(0, 1, 0) }, /* lengan kanan diulurkan di atas pose apa pun (memanggil palu sambil berjalan) */ flare: { k: 0, at: new THREE.Vector3() }, /* cahaya yang dipinjam skill: lampu karakter ini, supaya jumlah lampu di scene tetap */ rig, hip: HIP, scale: S, skill: null, kick: o => springs.kick(o), root, active: false, mode: 'hidden', heading: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, power: 0, boost: 0, charge: 0, punch: 0, aim: 0, bank: 0, focus: new THREE.Vector3(), target: new THREE.Vector3() };
  let yawRate = 0, edgeT = 0, phase = 0, walkV = 0, boostK = 0, windup = 0, boom = -9, thrustLoop = null, recoil = 0, aimHold = 0, aimAge = 0, speedWas = 0, surge = 0, boostWas = false;
  const queue = [], done = new Set(), steps = [0, 0], want = pose(), tmp = pose(), from = pose(), aimDir = new THREE.Vector3(0, 0, 1);
  const P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4();
  // kendali tangan dari skill: bobot tiap tangan dibatasi lajunya, titik terakhir diingat. Skill yang selesai (atau dibatalkan) melepas tangannya bertahap, tidak dalam satu frame
  const hold = { k: 0, R: null, L: null, palm: {}, claw: 0 }, spot = { R: new THREE.Vector3(), L: new THREE.Vector3() }, facing2 = { R: { f: new THREE.Vector3(), n: new THREE.Vector3() }, L: { f: new THREE.Vector3(), n: new THREE.Vector3() } };
  const holdReach = (src, dt) => {
    const slew = (k, to) => clamp(to, k - dt * 6, k + dt * (2.5 + 28 * k)); hold.k = 0;
    for (const s of ['R', 'L']) {
      const at = src?.[s], turn = src?.palm?.[s];
      if (at) spot[s].copy(at); if (turn) { facing2[s].f.copy(turn.f); facing2[s].n.copy(turn.n); }
      const k = hold['k' + s] = slew(hold['k' + s] ?? 0, at ? src.k * (src.arm ?? 1) : 0), p = hold['p' + s] = slew(hold['p' + s] ?? 0, turn ? src.k : 0);
      hold[s] = k > 0.001 ? spot[s] : null; hold.palm[s] = p > 0.001 ? facing2[s] : null; hold.k = Math.max(hold.k, k, p);
    }
    if (src) { hold.pole = src.pole; hold.roll = src.roll; }
    hold.claw = slew(hold.claw, src?.claw ?? 0); hold.fist = src?.fist; hold.k = Math.max(hold.k, hold.claw);
    return hold.k > 0.001 ? hold : null;
  };
  const slamReach = () => {
    if (gaitStyle !== 'armor' || self.mode !== 'touch') return null;
    const k = smoothstep(self.t, 0, 0.14) * (1 - smoothstep(self.t, 0.8, 1.2)), x = -16.5, z = 13, c = Math.cos(self.heading), s = Math.sin(self.heading); if (k <= 0) return null;
    SLAM_REACH.k = k; SLAM_REACH.R.set(x, 4.9 + (floorAt(self.x + (c * x + s * z) * S, self.z + (c * z - s * x) * S) - self.y) / S, z).multiplyScalar(rig.unit); return SLAM_REACH;
  };
  // adegan boleh memegang sesuatu (setir, gagang pintu, helm): R dan L titik dunia, kR dan kL bobotnya (kota/naik.js)
  const SCENE_REACH = { k: 0, kR: 0, kL: 0, R: new THREE.Vector3(), L: new THREE.Vector3(), pole: null }, sceneReach = r => { root.updateMatrixWorld(true); for (const s of ['R', 'L']) { lean.parent.worldToLocal(SCENE_REACH[s].copy(r[s])); SCENE_REACH['k' + s] = r['k' + s]; } SCENE_REACH.k = Math.max(r.kR, r.kL); SCENE_REACH.pole = r.pole; return SCENE_REACH; };
  const floorAt = (x, z) => Math.max(heightAt(x, z), waterAt(x, z));
  // ---- di air: dangkal = berjalan di dasarnya, lebih dalam dari dada = mengapung dan berenang ----
  const TB = 13.4 * size, massa = massaBadan(TB), dalamnya = (x, z) => waterAt(x, z) - heightAt(x, z);
  let renangK = 0, telungkup = 0, fase = 0, jatuhV = 0, kayuhan = 0, kepalaH = 0.8 * TB /* tinggi pangkal kepala di atas root, diukur dari tulangnya: bentuk badan tiap model berbeda */, basahY = null;
  const cebur = (w, v, m = massa) => onAir?.jatuh(self.x, w, self.z, m, v, self.vx, self.vz);
  const diAir = dt => { rig.headBone.getWorldPosition(P); if (renangK > 0.3) kepalaH = approach(kepalaH, clamp(P.y - self.y, 0.4 * TB, TB), 6, dt); else kepalaH = 0.8 * TB;
    // tinggi badan selagi berdiri di atau di atas air: jatuh bebas, tercebur, lalu diangkat gaya apung sampai mengambang
    const w = waterAt(self.x, self.z), dasar = heightAt(self.x, self.z), dalam = w - dasar > 0.72 * TB, G = 9.8 * Math.max(1, Math.sqrt(size * 3)), apung = w - kepalaH + lerp(0.01, 0.035, telungkup) * TB, tuju = dalam ? apung : dasar;
    const was = self.y;
    if (self.y > w) jatuhV -= G * dt; else if (dalam) jatuhV += ((tuju - self.y) * 14 / Math.sqrt(Math.max(1, TB / 2)) - jatuhV * 3.2) * dt; else jatuhV = jatuhV * Math.exp(-4 * dt) - G * 0.5 * dt; // di bawah muka air: pegas apung teredam
    self.y += jatuhV * dt; if (was > w && self.y <= w) { cebur(w, -jatuhV); jatuhV *= 0.55; } if (!dalam && self.y < dasar) { self.y = dasar; jatuhV = 0; } if (dalam && self.y < dasar) { self.y = dasar; jatuhV = Math.max(0, jatuhV); }
    renangK = approach(renangK, dalam && self.y < w - 0.2 * TB ? 1 : 0, 7, dt);
  };
  const kayuh = (out, dt, laju) => { // siklus berenang: lengan bergantian berputar di bahu, kaki mengepak tiga kali per putaran, badan ikut berguling
    const k = clamp(laju / (1.6 * Math.sqrt(TB)), 0, 1); telungkup = approach(telungkup, laju > 0.15 * Math.sqrt(TB) ? 1 : 0, 3, dt); fase += dt * lerp(2.6, 4.2 + 2.4 * k, telungkup) / TB ** 0.25;
    const s = Math.sin(fase), a = tmpA; a.set(APUNG); blend(a, a, RENANG, telungkup);
    for (const [n, o] of [['R', 0], ['L', Math.PI]]) { const p = fase + o, sa = Math.sin(p), ca = Math.cos(p), tarik = Math.max(0, sa), pulih = Math.max(0, -sa), q = p - 0.95 * pulih + 0.5 * tarik, t = telungkup;
      a[C['ux' + n]] = lerp(0.82 + 0.1 * s, 0.2 + 0.42 * pulih, t); a[C['uy' + n]] = lerp(-0.45 - 0.08 * s, ca, t); a[C['uz' + n]] = lerp(0.3 + 0.16 * Math.cos(fase), sa, t);
      a[C['fx' + n]] = lerp(0.35 + 0.5 * s, 0.05 + 0.3 * pulih - 0.2 * tarik, t); a[C['fy' + n]] = lerp(-0.2, Math.cos(q), t); a[C['fz' + n]] = lerp(0.85, Math.sin(q), t);
      const h = Math.sin(fase * 3 + o), e = fase * 1.5 + o; a[C['ax' + n]] += lerp(3 * Math.max(0, Math.cos(e)), 0, t); a[C['ay' + n]] += lerp(4 * Math.max(0, Math.sin(e)), 1.2 * Math.max(0, h), t); a[C['az' + n]] += lerp(3.5 * Math.cos(e), 6.5 * h, t); }
    a[C.sr] = -0.3 * s * telungkup; a[C.br] = -0.22 * s * telungkup; a[C.ny] = 0.35 * Math.max(0, s) * telungkup; blend(out, out, a, renangK);
    if (renangK > 0.6 && Math.floor(fase / Math.PI) !== kayuhan) { kayuhan = Math.floor(fase / Math.PI); const r = 0.7 * telungkup * TB * 0.5, w = waterAt(self.x, self.z), e = (kayuhan % 2 ? 1 : -1) * 0.13 * TB, c = Math.cos(self.heading), d = Math.sin(self.heading); onAir?.kayuh(self.x + d * r + c * e, w, self.z + c * r - d * e, (0.09 + 0.05 * telungkup) * TB); }
  };
  const tmpA = pose();
  let dropK = 1, standK = 1, runK = 0, setK = 0;
  // pembauran dua tahap: mulai dan berhentinya sama-sama halus. approach() biasa langsung melaju penuh sejak frame pertama, terlihat sebagai sentakan
  const soft = {}, ease = (key, k, to, rate, dt) => { soft[key] = approach(soft[key] ?? k, to, rate * 2, dt); return approach(k, soft[key], rate * 2, dt); };
  const entry = pose(), entryV = pose(); // pose dan laju tiap sendi saat ganti gerakan: sasaran baru dibaurkan dari sini, supaya sendinya tidak tersentak
  const to = mode => { entry.set(springs.x); entryV.set(springs.v); self.mode = mode; self.t = 0; done.clear(); springs.cut = true; };
  const once = (key, when) => when && !done.has(key) && done.add(key);
  const airborne = () => self.mode === 'launch' || self.mode === 'fly' || self.mode === 'land';

  self.enter = (x, z, heading) => {
    self.active = true; root.visible = true;
    if (self.mode !== 'hidden') return; // sudah ada di gurun (mungkin sedang tergeletak): tinggal ambil kendali
    Object.assign(self, { x, z, heading, y: floorAt(x, z), vx: 0, vy: 0, vz: 0 });
    self.focus.set(x, self.y + 9.8 * size, z); // kamera langsung menatap karakter, tidak menyusul dari tempat lama
    springs.x.set(REST); springs.v.fill(0);
    to('stand');
  };
  // kembali ke menu karakter: karakter dimatikan apa pun keadaannya (terbang, terpental, memakai skill), lalu muncul baru saat dipilih lagi
  self.kill = () => {
    self.skill?.kill?.(); walkV = 0; windK = 0; wind.visible = false;
    self.active = false; root.visible = false; to('hidden'); Object.assign(self, { vx: 0, vy: 0, vz: 0, aim: 0, charge: 0, power: 0, boost: 0 });
    for (const n of nozzles) { n.power = 0; n.flame.visible = false; }
    for (const m of [fireball, ring, column]) m.visible = false;
    light.intensity = 0; thrustLoop?.stop?.(0.3); thrustLoop = null; queue.length = 0;
    rig.offset.identity();
  };
  self.leave = () => { if (self.mode === 'stand' && !self.skill?.busy) { self.ride?.quit(); self.active = false; } };
  self.perform = act => { self.act = act; phase = act.phase ?? phase; to('scene'); }; // adegan (intro.js) memegang tempat, arah, dan pose badan
  self.slam = (x, z, heading) => { Object.assign(self, { x, z, heading, y: floorAt(x, z), vx: 0, vy: 0, vz: 0, act: null }); walkV = 0; if (gaitStyle === 'armor') { blend(springs.x, springs.x, HERO_SLAM, 0.9); springs.v.fill(0); } /* sudah merunduk saat dentumannya terdengar; sebelum to(), yang membaur dari pose terakhir */ to('touch'); onCue('land'); springs.kick({ hy: -90, sp: 4 }); }; // superhero landing
  self.ground = () => { to('stand'); self.y = floorAt(self.x, self.z); self.vx = self.vy = self.vz = 0; walkV = 0; }; // skill mendaratkan karakter yang sedang terbang
  self.canFly = takeoff !== 'none';
  self.soar = quiet => { if (self.mode !== 'fly') { to('fly'); self.y += 0.4; } if (quiet) return; /* baru ngeden, belum melesat */ onCue('dash'); springs.kick({ sp: -5, bp: 2.5, uzR: -9, uzL: -9 }); for (let i = 0; i < 70; i++) vapor.emit(P.copy(self.focus), V.set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).multiplyScalar(60 * size), rnd(0.3, 0.7), rnd(2, 5) * size, 0.2, -1e3); }; // super dash: langsung melesat, juga dari tanah
  self.settle = () => { const up = self.y - floorAt(self.x, self.z); if (up < 14 * size) self.ground(); else if (up < 60 * size || !self.canFly) to('land'); }; // sesudah super dash
  self.sync = mode => { if (mode !== self.mode) to(mode); }; // lawan di multiplayer: gerakannya dikirim pemain lain
  self.equip = skill => { self.skill = skill; return self; };
  // klik untuk karakter yang punya combo: pukulan/tendangan berikutnya (klik saat masih memukul = antre satu); false = tidak punya combo, tembak biasa
  self.melee = () => {
    if (self.ride) { if (!self.skill?.busy) self.ride.attack(); return true; }
    if (!combo.length) return false;
    if ((self.mode === 'stand' || self.mode === 'fly') && !self.skill?.busy) { if (strike) queued = true; else nextStrike(); }
    return true;
  };
  const letGo = () => { fading?.stop(); fading = strike; soft.fading = fadingK = strikeK; strike = null; soft.strike = strikeK = 0; };
  const nextStrike = () => {
    if (self.t - lastStrike > 1.2 || self.t < lastStrike) comboI = 0; // jeda lama: combo mulai dari awal
    if (strike) letGo();
    strike = combo[comboI++ % combo.length]; strikeK = 0;
    if (strike === fading) fading = null;
    strike.reset().setEffectiveWeight(0).play();
    onCue('swing');
  };
  Object.defineProperty(self, 'renang', { get: () => renangK });
  self.takeoff = () => { if (renangK > 0.4) { if (takeoff !== 'none' && !hammer?.away) { const w = waterAt(self.x, self.z); to('launch'); self.vy = 16; renangK = 0; cebur(w, 7); onCue('launch'); } return; } /* dari air: langsung melesat keluar */ if (hammer?.away) { hammer.recall(); return; } if (self.mode === 'stand' && takeoff !== 'none') { to('brace'); onCue('prep'); } }; // 'none': karakter tanpa terbang (Naruto)

  // ---- menembak: angkat lengan dan bidik dulu, baru peluru keluar dari kepalan kanan ----
  self.canFire = () => self.mode === 'stand' || self.mode === 'fly';
  self.fire = (goal, options) => { if (!self.canFire() || queue.length > 2) return; self.target.copy(goal); queue.push(options); aimHold = 1.7; };
  const shootNow = () => {
    R.wrist.getWorldPosition(P); R.fore.getWorldPosition(V);
    D.copy(P).sub(V).normalize();
    P.addScaledVector(D, 1.5);
    const shot = queue[0];
    if (!weapons.shoot(P.clone(), self.target.clone(), { ...shot, size: 2.2 })) return; // masih mengisi: coba lagi frame berikutnya
    queue.shift();
    recoil = shot.nuke ? 1.6 : 1;
    springs.kick({ hz: -46 * recoil, sp: -2.6 * recoil, hy: -18 * recoil, bp: -0.9 * recoil, np: 1.6 * recoil });
    for (let i = 0; i < 46; i++) sparks.emit(P, V.copy(D).multiplyScalar(rnd(6, 46)).add(N.set(rnd(-7, 7), rnd(-7, 7), rnd(-7, 7))), rnd(0.12, 0.45), rnd(0.5, 1.8), 1, -1e3);
    for (let i = 0; i < 16; i++) smoke.emit(P, V.copy(D).multiplyScalar(rnd(2, 14)).add(N.set(rnd(-3, 3), rnd(-1, 4), rnd(-3, 3))), rnd(0.8, 1.8), rnd(0.8, 1.8), 0.4, -1e3);
    flashAt.copy(P); muzzle = 1;
    onCue('shot', shot.nuke);
  };
  const flashAt = new THREE.Vector3();
  let muzzle = 0;

  // ---- efek ----
  const thruster = (dt, n, ground) => { // zirah: tanpa kepulan asap dan bunga api, cukup cahaya; pasir tersibak kalau dekat tanah
    const foot = n.kind === 'foot', u = n.flame.material.uniforms, k = n.power * (0.92 + Math.random() * 0.16);
    if (foot) { n.to.getWorldPosition(P); n.dir.copy(P).sub(n.from.getWorldPosition(V)).normalize(); n.flame.position.copy(P); }
    else { rig.palm(n.limb, P); rig.palmDir(n.limb, n.dir); n.flame.position.copy(P).addScaledVector(n.dir, 1.6 * S); } // keluar dari telapak, bukan searah lengan
    u.dir.value.copy(n.dir); u.time.value += dt; u.k.value = Math.min(1.25, 0.35 + k * 0.8);
    u.ball.value = (foot ? 13 : 7.5) * S * (0.6 + 0.4 * k) * (1 + 0.35 * boostK); u.wide.value = (foot ? 5.2 : 3) * S * (1 + 0.3 * boostK); u.len.value = (foot ? 34 : 9) * S * k * (1 + 1.8 * boostK);
    const above = P.y - ground;
    if (foot && n.dir.y < -0.4 && above < 3) for (let i = Math.floor(dt * 60 * n.power * (1 - above / 3) + Math.random()); i > 0; i--) { const a = Math.random() * 6.28, sp = rnd(2, 7); dust.emit(N.set(P.x, ground + 0.05, P.z), V.set(Math.cos(a) * sp, rnd(0.2, 1.2), Math.sin(a) * sp), rnd(0.5, 1.1), rnd(0.2, 0.6), 0.25, ground); }
  };
  const jet = (dt, n, ground) => { // api + percikan + asap dari satu nosel, searah lengan bawah / betisnya
    n.flame.visible = n.power > 0.02;
    if (!n.flame.visible) return;
    if (gaitStyle === 'armor') return thruster(dt, n, ground);
    const foot = n.kind === 'foot', len = (foot ? 13 : 7) * size * n.power * (0.88 + Math.random() * 0.24) * (1 + 2.4 * boostK), wide = (foot ? 3 : 2) * size * (0.45 + n.power * 0.5) * (1 + 0.7 * boostK);
    n.to.getWorldPosition(P);
    n.dir.copy(P).sub(n.from.getWorldPosition(V)).normalize();
    n.flame.position.copy(P);
    n.flame.quaternion.setFromUnitVectors(UP, n.dir);
    n.flame.scale.set(wide, len / 2.2, wide);
    n.flame.material.color.setRGB(lerp(1, 0.3, boostK), lerp(1, 1.1, boostK), lerp(1, 4.5, boostK)); // turbo: api membiru seperti di video
    for (let i = Math.floor(dt * (foot ? 120 : 50) * n.power * (1 + 3 * boostK) + Math.random()); i > 0; i--) {
      V.copy(n.dir).multiplyScalar(rnd(14, 40) * n.power).add(N.set(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)));
      sparks.emit(P, V, rnd(0.2, 0.7), rnd(0.5, 1.5) * (0.6 + n.power) * (self.act ? 0.3 : 1) /* adegan: kameranya dekat di belakang kaki */, 0.8, -1e3);
    }
    if (!foot) return;
    for (let i = Math.floor(dt * 40 * n.power + Math.random()); i > 0; i--) {
      V.copy(n.dir).multiplyScalar(rnd(8, 20) * n.power).add(N.set(rnd(-2, 2), rnd(-1, 2), rnd(-2, 2)));
      smoke.emit(N.copy(P).addScaledVector(n.dir, 4), V, rnd(1.2, 2.6), rnd(1.2, 2.6), 0.28, -1e3);
    }
    const above = P.y - ground; // jet yang menghantam tanah: pasir menyembur ke samping
    if (n.dir.y < -0.4 && above < 30) for (let i = Math.floor(dt * (self.mode === 'brace' ? 22 : 130) * n.power * (1 - above / 30) + Math.random()); i > 0; i--) {
      const a = Math.random() * 6.28, sp = rnd(10, 38) * n.power;
      dust.emit(N.set(P.x + Math.cos(a) * rnd(0, 3), ground + 0.2, P.z + Math.sin(a) * rnd(0, 3)), V.set(Math.cos(a) * sp, rnd(1, 9), Math.sin(a) * sp), rnd(1.5, 3.2), rnd(2, 6), 0.4, ground);
    }
  };
  const dk = Math.min(1, size * 1.2); // debu mengecil bersama badan (Gipsy = 1): partikel lebih sedikit, kecil, dan pelan
  const puffs = (x, z, count, speed, size) => { if (!ambientDust()) return; const g = floorAt(x, z), life = dk < 1 ? 0.45 : 1; speed *= dk; size *= dk * (dk < 1 ? 0.6 : 1); count = Math.ceil(count * dk * (dk < 1 ? 0.5 : 1)); for (let i = 0; i < count; i++) { const a = Math.random() * 6.28, sp = rnd(0.3, 1) * speed; dust.emit(P.set(x, g + 0.3, z), V.set(Math.cos(a) * sp, rnd(0.5, speed * 0.25), Math.sin(a) * sp), rnd(1.4, 3.4) * life, rnd(0.4, 1) * size, 0.42 * (dk < 1 ? 0.6 : 1), g); } }; // badan kecil: debu sedikit, kecil, cepat hilang (langkahnya juga lebih sering)
  const blastAt = new THREE.Vector3();
  const blast = (age, ground) => { // ledakan lepas landas
    for (let i = 0; i < 260; i++) {
      const a = Math.random() * 6.28, sp = rnd(25, 85);
      V.set(Math.cos(a) * sp, rnd(2, 14), Math.sin(a) * sp);
      dust.emit(P.set(self.x + Math.cos(a) * 2, ground + 0.3, self.z + Math.sin(a) * 2), V, rnd(2.5, 5.5), rnd(6, 16), 0.5, ground);
      if (i % 2) { V.set(rnd(-8, 8), rnd(20, 70), rnd(-8, 8)); dust.emit(P, V, rnd(3, 6), rnd(8, 20), 0.45, ground); }
      if (i % 3 === 0) { V.set(Math.cos(a) * sp * 0.7, rnd(10, 55), Math.sin(a) * sp * 0.7); sparks.emit(P, V, rnd(0.8, 2), rnd(0.6, 1.6), 0.9, ground - 3); }
    }
    for (let i = 0; i < 3; i++) weapons.explode(P.set(self.x + rnd(-6, 6), ground, self.z + rnd(-6, 6)), rnd(1.6, 2.4));
    boom = age; blastAt.set(self.x, ground, self.z);
  };

  // turbo: cincin kejut + udara yang retak seperti kaca lalu pecahannya berhamburan, tertinggal di udara di belakang Gipsy
  const crackMaterial = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, seed: { value: 0 } },
    vertexShader: 'varying vec2 p; varying float far; void main(){ p = position.xy; vec4 mv = modelViewMatrix * vec4(position, 1.); far = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `
      uniform float k, seed; varying vec2 p; varying float far;
      vec2 h2(vec2 q){ q = vec2(dot(q, vec2(127.1, 311.7)), dot(q, vec2(269.5, 183.3))) + seed; return fract(sin(q) * 43758.5453); }
      void main(){
        float r = length(p); if (r > 1.) discard;
        // retakan: sel voronoi di koordinat polar, makin ke tengah makin rapat; jarak ke tepi sel = garis retak
        vec2 q = vec2(atan(p.y, p.x) * 5.093 + sin(r * 9. + seed) * .35, r * 6.), c = floor(q), f = fract(q), near, id; float d = 9., edge = 9.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), w = c + g; w.x = mod(w.x + 16., 32.); vec2 o = g + .1 + .8 * h2(w) - f; float m = dot(o, o); if (m < d) { d = m; near = o; id = w; } }
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = vec2(x, y), w = c + g; w.x = mod(w.x + 16., 32.); vec2 o = g + .1 + .8 * h2(w) - f; if (dot(o - near, o - near) > 1e-4) edge = min(edge, dot(.5 * (o + near), normalize(o - near))); }
        float front = smoothstep(-.04, .14, k) * 1.1, lit = 1. - smoothstep(front - .12, front, r);          // retak merambat dari tengah
        float gone = step(h2(id + 3.).x * .55 + .16, k);                                            // keping lepas satu per satu
        float line = 1. - smoothstep(0., .03 + .05 * h2(id + 7.).x, edge), glint = pow(h2(id).y, 3.) * .3;
        float rim = exp(-pow((r - front) * 14., 2.));
        float a = ((line * 2.2 + glint) * (1. - gone) + rim * .5) * lit * (1. - smoothstep(.55, 1., k)) * (1. - smoothstep(.85, 1., r)) * smoothstep(2., 9., far); // memudar saat kamera menembusnya
        gl_FragColor = vec4(vec3(1.1, 2., 3.4) * a, min(a, 1.));
      }`
  });
  const coneGeo = new THREE.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0).rotateX(Math.PI / 2); // ujung di depan, alas di belakang
  const bursts = [0, 1].map(() => {
    const rings = [0, 1, 2, 3].map(i => new THREE.Mesh(new THREE.TorusGeometry(1, 0.012 + 0.006 * i, 8, 96), additive(new THREE.Color(1.2 + i * 0.3, 3, 7))));
    const crack = new THREE.Mesh(new THREE.CircleGeometry(1, 64), crackMaterial());
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), additive(new THREE.Color(0.5, 1.1, 2.4)));
    const cone = new THREE.Mesh(coneGeo, additive(new THREE.Color(1, 2, 4)));
    const shards = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 3), additive(new THREE.Color(0.9, 1.7, 2.8)), 160), group = new THREE.Group();
    group.add(...rings, crack, dome, cone, shards);
    for (const m of group.children) { m.layers.set(1); m.frustumCulled = false; }
    group.visible = false; scene.add(group);
    return { group, rings, crack, dome, cone, shards, bits: [], t0: -9 };
  });
  const vapor = makeParticles({ max: 900, color: 0xe6eef6, drag: 2.2, grow: 3.5, gravity: 0.5, swirl: 0.6 });
  scene.add(vapor.mesh);
  let burstN = 0, shockLight = -9;
  // jejak uap dari kedua tangan: udara lembap mengembun saat melesat, paling tebal saat berbelok tajam (reel DhZDkxzRTNp)
  const jejak = makePita(), ujung = nozzles.filter(n => n.kind === 'hand').map(n => n.to); scene.add(jejak.mesh);
  const jejakUap = time => { const k = self.mode === 'fly' && self.active ? tebalUap(Math.hypot(self.vx, self.vy, self.vz), yawRate) : 0; ujung.forEach((u, i) => jejak.tarik(i, u.getWorldPosition(P), k * .8, time)); jejak.update(time); };
  const boostRing = time => {
    const b = bursts[burstN++ % 2];
    V.set(self.vx, self.vy, self.vz).normalize();
    b.group.quaternion.setFromUnitVectors(Z_AXIS, V);
    pelvisBone.getWorldPosition(b.group.position).addScaledVector(V, -2);
    b.t0 = time; b.crack.material.uniforms.seed.value = Math.random() * 9; shockLight = time; self.punch = 1;
    b.bits = Array.from({ length: 160 }, () => { const a = Math.random() * 6.28, r = 2 + Math.sqrt(Math.random()) * 52; return { x: Math.cos(a) * r, y: Math.sin(a) * r, out: rnd(18, 90), back: rnd(-70, 20), size: rnd(0.6, 4.2), spin: rnd(-11, 11), turn: rnd(0, 6), late: 0.05 + r * 0.006 }; });
    for (let i = 0; i < 320; i++) { // kerah uap: kabut putih terlempar melebar, ditarik ke belakang membentuk kerucut
      const a = Math.random() * 6.28, sp = rnd(30, 95);
      N.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(b.group.quaternion);
      vapor.emit(P.copy(b.group.position).addScaledVector(N, rnd(2, 6)), A.copy(N).multiplyScalar(sp).addScaledVector(V, rnd(-70, -10)), rnd(0.5, 1.3), rnd(2, 5), 0.16, -1e3);
    }
    const g = floorAt(self.x, self.z), low = self.y - g;
    if (low < 80) for (let i = 0; i < 260; i++) { // dekat tanah: gelombang kejut menyapu pasir ke segala arah
      const a = Math.random() * 6.28, sp = rnd(40, 130) * (1 - low / 100);
      dust.emit(N.set(self.x + Math.cos(a) * 3, g + 0.4, self.z + Math.sin(a) * 3), A.set(Math.cos(a) * sp, rnd(2, 22), Math.sin(a) * sp), rnd(2, 5), rnd(8, 22), 0.5, g);
    }
    for (let i = 0; i < 140; i++) sparks.emit(P.copy(b.group.position), A.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(30, 130)), rnd(0.3, 0.9), rnd(0.6, 1.8), 1, -1e3);
  };
  const bitM = new THREE.Object3D();
  const updateBursts = time => {
    for (const b of bursts) {
      const t = time - b.t0, k = t / 1.5;
      b.group.visible = k >= 0 && k < 1;
      if (!b.group.visible) continue;
      b.rings.forEach((r, i) => { // empat cincin susul-menyusul, makin lambat makin besar
        const u = clamp((t - i * 0.07) / (1.0 + i * 0.12), 0, 1), e = 1 - (1 - u) ** 3;
        r.visible = u > 0 && u < 1; r.scale.setScalar(3 + (62 + i * 26) * e); r.material.opacity = (1 - u) ** (1.4 + i * 0.3) * (1 - i * 0.12);
      });
      const d = clamp(t / 0.7, 0, 1);
      b.dome.visible = d < 1; b.dome.scale.setScalar(2 + 70 * (1 - (1 - d) ** 2.4)); b.dome.material.opacity = 0.14 * (1 - d) ** 2;
      const c = clamp(t / 1.1, 0, 1);
      b.cone.visible = c < 1; b.cone.scale.set(8 + 26 * c, 8 + 26 * c, 20 + 150 * (1 - (1 - c) ** 2)); b.cone.material.opacity = 0.34 * (1 - c) ** 1.6; // kerucut ledakan sonik
      b.crack.scale.setScalar(58 + 62 * (1 - (1 - Math.min(1, t / 0.9)) ** 3)); b.crack.material.uniforms.k.value = k; // selebar cincin terluar
      b.bits.forEach((q, i) => {
        const u = Math.max(0, t - q.late), go = (1 - Math.exp(-2.2 * u)) / 2.2, r = Math.hypot(q.x, q.y);
        bitM.position.set(q.x * (1 + q.out * go / r), q.y * (1 + q.out * go / r), q.back * go);
        bitM.rotation.set(q.spin * u, q.turn + q.spin * 0.7 * u, q.turn);
        bitM.scale.set(q.size, q.size * 0.55, 1).multiplyScalar(u > 0 ? Math.max(0, 1 - k) : 0);
        bitM.updateMatrix(); b.shards.setMatrixAt(i, bitM.matrix);
      });
      b.shards.instanceMatrix.needsUpdate = true;
    }
    vapor.update(time);
  };

  // ---- siklus langkah: telapak yang menapak bergerak mundur persis secepat badan maju, jadi tidak meluncur di pasir ----
  // gaya langkah: bawaan (Gipsy, Thor), 'hero' (Goku, Naruto), atau 'armor' (Iron Man)
  const G = gaitStyle === 'armor' ? { walk: 0.41 } // langkahnya sendiri: armorGait
    : gaitStyle === 'hero' // langkah Gipsy untuk badan manusia atletis: telapak selebar pinggul (bukan kaki robot), goyang dan lengan lebih rapat, langkah lebih ringan
    ? { feet: [4.2, 3], sway: 1, roll: 0.03, hipYaw: 0.11, chest: -0.2, head: 0.11, armOut: 0.2, swing: [0.52, 0.75], elbow: [0.35, 1.35], hand: [0.06, -0.1], lift: 9, lean: 0.22, cycle: [1.02, 0.62], walk: 0.62, run: [7, 15], duty: 0.3, most: [14.5, 17] /* langkah terpanjang yang masih dijangkau kaki tanpa menurunkan pinggul */ } // walk: jalan lebih pelan, supaya jangkauan langkah sebanding Gipsy (tidak mengangkang)
    : { feet: [5.6, 4], sway: 1.5, roll: 0.045, hipYaw: 0.13, chest: -0.3, head: 0.17, armOut: 0.26, swing: [0.38, 0.72], elbow: [0.3, 1.35], hand: [0.1, -0.12], lift: 8.5, lean: 0.2, cycle: [1.02, 0.62] };
  // model yang pose bind-nya jongkok (Naruto): kaki lebih panjang daripada tinggi pinggulnya, jadi pinggul dinaikkan ke tinggi berdiri dan digeser ke atas telapak
  const extra = (R.tLen + R.cLen) / rig.unit - 33.4, squat = extra > 8;
  const top = rig.data.get(rig.headBone).at, stoop = squat ? Math.atan2(top.z - (R.hip.z + L.hip.z) / 2, top.y - rig.hip * rig.unit) : 0; // bungkuk bawaan pose bind
  if (squat) rig.setUpright({ k: 1 + (extra + 1.2) / (HIP - ANKLE), fwd: -(R.hip.z + L.hip.z) / 2, stoop });
  const gait = (out, dt) => {
    const v = Math.abs(walkV), run = smoothstep(v, (G.run?.[0] ?? 11) * pace, (G.run?.[1] ?? 20) * pace), /* ambang lari ikut kecepatan karakter: manusia berlari ±9 m/s, Gipsy 24 m/s */ turning = v < 1.5 ? Math.min(1, Math.abs(yawRate) / 0.9) : 0;
    let T = lerp(G.cycle[0], G.cycle[1], run) * size ** 0.25; /* badan kecil melangkah lebih cepat dan lebih pendek (Gipsy: size 1, tidak berubah) */ const duty = lerp(0.62, G.duty ?? 0.38, run); let half = turning ? 0 : v / S * T * duty / 2;
    const most = G.most ? lerp(G.most[0], G.most[1], run) : Infinity; if (half > most) { T *= most / half; half = most; } // lebih cepat dari itu: temponya yang naik, pinggul tidak anjlok di antara jalan dan lari
    phase += dt / (turning ? 0.95 : T) * (walkV < 0 ? -1 : 1) * (turning || 1);
    const osc = (f, o) => Math.cos(Math.PI * 2 * (f * phase - o));
    out.set(REST);
    const set = (k, x) => { out[C[k]] = x; };
    let reach = 0; // pinggul hanya turun secukupnya supaya kaki yang menapak sampai ke tanah (lutut lurus di tengah pijakan)
    [['R', 0], ['L', 0.5]].forEach(([s, o], i) => {
      const n = Math.floor(phase + o), ph = phase + o - n;
      let z = half * (1 - 2 * ph / duty), y = ANKLE, tp = 0;
      if (ph < duty) { const roll = smoothstep(ph / duty, 0.62, 1); y += roll * lerp(2.2, 3.4, run); tp = roll * 0.6 - 0.3 * (1 - smoothstep(ph / duty, 0, 0.16)) * (1 - run * 0.6); }
      else {
        const u = (ph - duty) / (1 - duty), e = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI) * 0.75;
        z = -half + 2 * half * e;
        // tumit terangkat di belakang lalu telapak melintas rendah ke depan, bukan lutut diangkat tinggi
        y += Math.sin(Math.PI * Math.pow(u, lerp(0.75, 0.6, run))) * lerp(turning ? 2.5 : 3, G.lift, run) + lerp(2.2, 3.4, run) * (1 - u) ** 3;
        tp = lerp(lerp(0.65, 1.05, run), -0.28, smoothstep(u, 0.15, 0.85));
      }
      if (ph < duty) reach = Math.min(reach, y + Math.sqrt(Math.max(0, 33.4 ** 2 - (z + 1) ** 2)) - 39);
      set('ax' + s, lerp(G.feet[0], G.feet[1], run)); set('ay' + s, y); set('az' + s, z + 1); set('tp' + s, tp); set('ty' + s, 0.1);
      // lengan berayun berlawanan dengan kaki di sisi yang sama; siku menekuk lebih dalam saat lari
      const swing = -Math.cos(2 * Math.PI * (ph - 0.06)) * lerp(G.swing[0], G.swing[1], run) * (turning ? 0.3 : 1) - 0.05, elbow = lerp(G.elbow[0], G.elbow[1], run) + 0.25 * Math.max(0, swing);
      set('ux' + s, G.armOut); set('uy' + s, -Math.cos(swing)); set('uz' + s, Math.sin(swing));
      set('fx' + s, lerp(G.hand[0], G.hand[1], run)); set('fy' + s, -Math.cos(swing + elbow)); set('fz' + s, Math.sin(swing + elbow)); set('curl' + s, lerp(0.6, 1.3, run));
      if (n !== steps[i] && v > 1.5) { const foot = i ? L.sole : R.sole; foot.getWorldPosition(A); puffs(A.x, A.z, 12 + 26 * run, 8 + 14 * run, 4 + 4 * run); if (size >= 1) { onCue('step', run, A); springs.kick({ hy: -3 - 5 * run }); } } /* hentakan, gemuruh, dan getar layar hanya untuk raksasa (Gipsy); badan kecil cuma debu tipis */
      if (n !== steps[i] && size < 1 && (v > 0.3 || turning > 0.25)) onCue('stride', run); // langkah badan kecil: hanya bunyi (Iron Man)
      steps[i] = n;
    });
    const mid = osc(2, duty), lead = osc(1, 0);
    set('hy', lerp(reach - 0.2, Math.min(reach, -0.9 - 0.8 * mid), run)); set('hz', 0); set('hx', -G.sway * osc(1, duty / 2) * (1 - run * 0.5));
    set('by', G.hipYaw * lead * (turning ? 0.3 : 1)); set('sy', G.chest * lead * (turning ? 0.3 : 1)); set('ny', G.head * lead * (turning ? 0.3 : 1)); set('br', G.roll * osc(1, duty / 2));
    set('bp', lerp(0.03, G.lean, run) * Math.sign(walkV || 1)); set('sp', lerp(0.04, 0.14, run)); set('np', lerp(-0.03, -0.24, run));
    return clamp(Math.max(v / (4 * pace), turning), 0, 1); // pace: badan kecil berjalan lebih pelan, pose jalannya tetap harus penuh
  };

  // Iron Man (video pkUkgr8rL6w): langkah dibatasi sepanjang jangkauan kakinya dan temponya yang mengikuti kecepatan, jadi pinggul tidak pernah anjlok di antara jalan dan lari
  const armorGait = (out, dt) => {
    const v = Math.abs(walkV), run = smoothstep(v, 1.9, 4.2), turning = v < 0.4 ? Math.min(1, Math.abs(yawRate) / 0.9) : 0, amp = clamp(v / 1.3, 0, 1) ** 0.6;
    const duty = lerp(0.6, 0.32, run) - 0.11 * smoothstep(v, 4.2, 8.5), front = lerp(14, 11.5, run) * amp, back = lerp(19.5, 20.5, run) * amp, toe = lerp(5, 6, run) * amp;
    phase += dt * Math.max(v * duty / Math.max(0.05, (front + back) * S) * (walkV < 0 ? -1 : 1), turning);
    out.set(REST);
    const set = (k, x) => { out[C[k]] = x; }, osc = (f, o) => Math.cos(Math.PI * 2 * (f * phase - o));
    [['R', 0], ['L', 0.5]].forEach(([s, o], i) => {
      const n = Math.floor(phase + o), ph = phase + o - n; let z, y, tp;
      if (ph < duty) { // menapak: tumit dulu, telapak rata, lalu tumit terangkat sampai ujung jari menolak
        const p = ph / duty, roll = smoothstep(p, 0.55, 1), heel = (1 - smoothstep(p, 0, 0.22)) * amp;
        z = lerp(front, -back, p); y = roll * toe + 0.6 * heel; tp = roll * 0.75 * amp - 0.3 * heel * (1 - 0.7 * run);
      } else { // mengayun: kecepatan di kedua ujungnya sama dengan saat menapak, jadi telapaknya tidak menyentak
        const u = (ph - duty) / (1 - duty), u2 = u * u, u3 = u2 * u, m = -(front + back) / duty * (1 - duty) * lerp(0.7, 0.45, run);
        z = (2 * u3 - 3 * u2 + 1) * -back + (3 * u2 - 2 * u3) * front + (u3 - 2 * u2 + u) * m + (u3 - u2) * m;
        y = toe * (1 - u) ** 2 * (1 + 2 * u) + 0.6 * amp * u2 + (lerp(1.6, 10, run) * amp + 2.4 * turning) * Math.sin(Math.PI * u ** 0.8) ** 2;
        tp = lerp(0.75, -0.3 * (1 - 0.7 * run), smoothstep(u, 0.1, 0.9)) * amp + 0.3 * run * Math.sin(Math.PI * u);
      }
      set('ax' + s, lerp(3.9, 3, run)); set('ay' + s, ANKLE + y); set('az' + s, z); set('tp' + s, tp); set('ty' + s, 0.1); set('kn' + s, 0.12);
      // lengan: jalan = hampir lurus, ayunan kecil dari bahu, siku menekuk sedikit saat ke depan; lari = siku menekuk dan terbuka
      const c = Math.cos(Math.PI * 2 * (ph - 0.04)), fwd = (1 - c) / 2, swing = -c * lerp(0.3, 0.8, run) * lerp(amp, 1, run) - 0.02, bend = lerp(0.18 + 0.17 * fwd, 1.35 + 0.25 * fwd, run), wide = lerp(0.19, 0.55, run);
      set('ux' + s, wide); set('uy' + s, -Math.cos(swing)); set('uz' + s, Math.sin(swing)); set('fx' + s, lerp(0.07, 0.22 - 0.4 * fwd, run)); set('fy' + s, -Math.cos(swing + bend)); set('fz' + s, Math.sin(swing + bend)); set('curl' + s, lerp(0.95, 1.2, run));
      if (n !== steps[i] && v > 1) { (i ? L.sole : R.sole).getWorldPosition(A); puffs(A.x, A.z, 12 + 26 * run, 8 + 14 * run, 4 + 4 * run); }
      if (n !== steps[i] && (v > 0.3 || turning > 0.25)) onCue('stride', run);
      steps[i] = n;
    });
    const lead = osc(1, 0) * amp, over = osc(1, duty / 2) * amp; // over: berat di kaki kanan (+) atau kiri (-)
    set('hy', lerp(-(1.75 + 1.35 * osc(2, duty - 0.5)) * amp, -3 - 1.5 * osc(2, duty), run)); // jalan: tertinggi saat satu kaki menapak; lari: tertinggi saat melayang
    set('hx', -lerp(1.6, 0.7, run) * over); set('hz', 0); set('by', lerp(0.11, 0.15, run) * lead); set('sy', -lerp(0.21, 0.36, run) * lead); set('ny', lerp(0.1, 0.2, run) * lead);
    set('br', 0.03 * over); set('sr', -0.045 * over); set('bp', lerp(0.03, 0.24, run) * Math.sign(walkV || 1)); set('sp', lerp(0, 0.12, run)); set('np', lerp(0, -0.26, run));
    return Math.max(smoothstep(v, 0.05, 0.7), turning);
  };
  const stride = gaitStyle === 'armor' ? armorGait : gait;

  // ---- ragdoll ----
  let pelvisBone = R.thigh.parent; while (!rig.data.has(pelvisBone)) pelvisBone = pelvisBone.parent; // lewati simpul perantara (…_scaleCompensation)
  const rest = b => rig.data.get(b).at.toArray(), { chestBone, headBone } = rig;
  const JOINTS = [pelvisBone, R.thigh, L.thigh, chestBone, R.up, L.up, headBone, R.fore, R.wrist, L.fore, L.wrist, R.calf, R.ankle, L.calf, L.ankle];
  const restPoints = [...JOINTS.map(rest), [0, 50, -7], [0, 50, 7]].map(p => p.map(x => x * S));
  const tri = (list, k) => list.flatMap((a, i) => list.slice(i + 1).map(b => [a, b, k]));
  const doll = makeBody({
    points: restPoints, limit: () => LIMIT, gravity: 15, bounce: 0.22, friction: 0.5,
    radius: [5, 4, 4, 5.5, 4.5, 4.5, 4, 2.6, 2.6, 2.6, 2.6, 3.2, 4.6, 3.2, 4.6, 2, 2].map(r => r * S),
    links: [...tri([0, 1, 2], 1), ...tri([3, 4, 5, 6], 1), ...[0, 1, 2].flatMap(a => [3, 4, 5].map(b => [a, b, 0.35])), ...[0, 1, 2, 3, 4, 5].flatMap(a => [[a, 15, 0.5], [a, 16, 0.5]]), [15, 16, 1], [4, 7], [7, 8], [5, 9], [9, 10], [1, 11], [11, 12], [2, 13], [13, 14]],
    mins: [[4, 8, 7], [5, 10, 7], [1, 12, 15], [2, 14, 15], [11, 13, 7], [12, 14, 8], [8, 16, 9], [10, 16, 9], [8, 15, 9], [10, 15, 9], [7, 3, 12], [9, 3, 12], [11, 3, 18], [13, 3, 18], [8, 0, 10], [10, 0, 10], [8, 6, 9], [10, 6, 9]].map(([a, b, d]) => [a, b, d * S]),
    maxs: [[11, 13, 19], [12, 14, 25], [7, 9, 46]].map(([a, b, d]) => [a, b, d * S])
  });
  const vec = (out, i) => out.fromArray(doll.p[i]);
  const basisOf = (out, left, up) => { // kuaternion dari arah kiri dan atas badan
    N.crossVectors(left, up).normalize(); up.normalize(); left.crossVectors(up, N);
    return out.setFromRotationMatrix(M.makeBasis(left, up, N));
  };
  const bodyBasis = out => basisOf(out, vec(A, 2).sub(vec(V, 1)), vec(B, 3).sub(vec(V, 0)));
  doll.shape = p => { // lutut hanya menekuk ke belakang dan siku ke depan
    const l = [p[2][0] - p[1][0], p[2][1] - p[1][1], p[2][2] - p[1][2]], u = [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]];
    const f = [l[1] * u[2] - l[2] * u[1], l[2] * u[0] - l[0] * u[2], l[0] * u[1] - l[1] * u[0]], m = Math.hypot(...f) || 1;
    for (const [a, j, b, way] of [[1, 11, 12, 1], [2, 13, 14, 1], [4, 7, 8, -1], [5, 9, 10, -1]]) {
      let d = 0; for (let k = 0; k < 3; k++) d += (p[j][k] - (p[a][k] + p[b][k]) / 2) * f[k] / m * way;
      if (d < 0) for (let k = 0; k < 3; k++) p[j][k] -= f[k] / m * way * d * 0.5;
    }
  };
  // terpental: dipanggil saat gelombang ledakan sampai. power 0..1
  self.hurl = (ox, oz, power) => {
    if (self.mode === 'hidden') return;
    if (self.ride) { if (power < 0.3) { self.jolt(); return; } self.ride.quit(); onCue('unsummon', power); } // tunggangan (Kurama) ikut kena: dihantam keras, Kurama lenyap jadi asap dan penunggangnya terlempar dari kepalanya
    const dx = self.x - ox, dz = self.z - oz, r = Math.hypot(dx, dz) || 1, nx = dx / r, nz = dz / r;
    if (self.mode !== 'rag') {
      root.updateMatrixWorld(true);
      const pts = JOINTS.map(b => b.getWorldPosition(new THREE.Vector3()).toArray());
      const mid = [0, 1, 2].map(k => (pts[0][k] + pts[3][k]) / 2);
      N.set(0, 0, 7 * S).applyQuaternion(Q.copy(root.quaternion).multiply(rig.chest));
      pts.push([mid[0] - N.x, mid[1] - N.y, mid[2] - N.z], [mid[0] + N.x, mid[1] + N.y, mid[2] + N.z]);
      doll.reset(pts, [self.vx, Math.max(0, self.vy), self.vz]);
      to('rag');
    }
    self.t = 0; queue.length = 0; aimHold = 0; walkV = 0;
    // dada dan kepala terdorong lebih dulu daripada kaki: badan terjungkal, ditambah putaran acak
    const spin = (1.1 + 1.9 * power) * rnd(0.8, 1.2);
    doll.impulse([nx * (9 + 22 * power), 9 + 15 * power, nz * (9 + 22 * power)], [nz * spin + rnd(-0.7, 0.7), rnd(-1.6, 1.6), -nx * spin + rnd(-0.7, 0.7)]);
    for (const i of [7, 8, 9, 10, 11, 12, 13, 14]) for (let k = 0; k < 3; k++) doll.v[i][k] += rnd(-7, 7) * power; // anggota badan terlempar liar
    puffs(self.x, self.z, 50, 30, 10);
    onCue('hurl', power);
  };
  self.jolt = () => { if (self.mode !== 'hidden' && self.mode !== 'rag') springs.kick({ hy: -70, sp: 3.2, br: rnd(-1.2, 1.2), np: 2 }); }; // tanah dihantam di kejauhan: lutut tersentak
  const setDir = (key, s, i, j) => { vec(A, j).sub(vec(V, i)).applyQuaternion(Q2).normalize(); springs.x[C[key + 'x' + s]] = A.x * (s === 'R' ? -1 : 1); springs.x[C[key + 'y' + s]] = A.y; springs.x[C[key + 'z' + s]] = A.z; };
  const dollPose = dt => { // posisi titik -> kanal pose, supaya bangkitnya menyambung mulus dari posisi jatuh
    const x = springs.x;
    springs.v.fill(0);
    vec(P, 0);
    self.x = P.x; self.z = P.z; self.y = floorAt(P.x, P.z);
    Q2.setFromAxisAngle(UP, -self.heading);
    bodyBasis(Q); rig.offset.copy(Q2).multiply(Q);
    for (const k of ['hx', 'hz', 'bp', 'by', 'br', 'sr']) x[C[k]] = 0;
    x[C.hy] = (P.y - self.y) / S - HIP; x[C.air] = 1;
    x[C.sp] = approach(x[C.sp], 0.1, 3, dt);
    const inv = Q.clone().invert();
    Q2.copy(inv);
    vec(A, 5).sub(vec(V, 4)).applyQuaternion(Q2); x[C.sy] = clamp(Math.atan2(-A.z, A.x), -0.9, 0.9);
    vec(A, 6).sub(vec(V, 3)).applyQuaternion(Q2); x[C.np] = clamp(Math.atan2(A.z, A.y), -0.7, 0.7); x[C.ny] = 0;
    for (const [s, sh, el, ha, an] of [['R', 4, 7, 8, 12], ['L', 5, 9, 10, 14]]) {
      const sign = s === 'R' ? -1 : 1;
      vec(A, an).sub(vec(V, 0)).applyQuaternion(Q2).divideScalar(S);
      x[C['ax' + s]] = A.x * sign; x[C['ay' + s]] = A.y + HIP; x[C['az' + s]] = A.z;
      for (const [k, v] of [['tp', 0.5], ['ty', 0.15], ['kn', 0.2], ['cu', 0], ['cf', 0], ['curl', 0.45], ['hp', 0.1]]) x[C[k + s]] = approach(x[C[k + s]], v, 5, dt);
    }
    Q2.setFromEuler(new THREE.Euler(x[C.sp], x[C.sy], 0, 'YXZ')).invert().multiply(inv);
    for (const [s, sh, el, ha] of [['R', 4, 7, 8], ['L', 5, 9, 10]]) { setDir('u', s, sh, el); setDir('f', s, el, ha); }
  };
  let getKeys = null;
  const standUp = () => { // pilih arah hadap dan cara bangkit dari posisi tergeletak
    bodyBasis(Q);
    const up = A.set(0, 1, 0).applyQuaternion(Q).clone(), front = B.set(0, 0, 1).applyQuaternion(Q).clone(), prone = front.y < 0;
    const heading = Math.hypot(up.x, up.z) > 0.3 ? Math.atan2(prone ? up.x : -up.x, prone ? up.z : -up.z) : Math.atan2(front.x, front.z);
    springs.x[C.bp] = clamp(Math.acos(clamp(up.y, -1, 1)), 0, 1.5) * (prone ? 1 : -1);
    self.heading = heading;
    Q2.setFromAxisAngle(UP, -heading);
    rig.offset.copy(Q2).multiply(Q).multiply(Q2.setFromAxisAngle(V.set(1, 0, 0), -springs.x[C.bp]));
    from.set(springs.x);
    getKeys = [[0, from], ...(prone ? PRONE : SUPINE), [GETUP, REST]];
    to('getup');
    onCue('getup');
  };

  // ---- langkah per frame ----
  // kecepatan jalan biasa (moves.jog menggantikan bawaan); moves.dash = kecepatan lari saat ditahan Shift
  const jogV = () => moves.jog ?? 9.5 * (G.walk ?? 1);
  // efek angin saat berlari kencang (moves.wind, hanya Naruto), seperti video lari Shikamaru: coretan udara pendek menempel di badan
  // dan memudar di ekornya, debu tertendang dari telapak membentuk jejak, semburan debu saat menolak dari jongkok
  const WN = 36, wpos = new Float32Array(WN * 6), wcol = new Float32Array(WN * 6), wseed = Float32Array.from({ length: WN * 3 }, (_, i) => hash01(i * 7.31 + 1.7));
  for (let i = 0; i < WN; i++) wcol.set([0.85, 0.95, 1, 0, 0, 0], i * 6); // kepala terang, ekor hitam = hilang (aditif)
  const wind = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(wpos, 3)).setAttribute('color', new THREE.BufferAttribute(wcol, 3)), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  wind.frustumCulled = false; wind.visible = false; scene.add(wind); let windK = 0, dashT = 9;
  const H = 14 * size; // tinggi badan (m)
  const kickDust = (n, back, spread, life) => { if (!ambientDust()) return; const fx = Math.sin(self.heading), fz = Math.cos(self.heading), g = floorAt(self.x, self.z); for (let i = 0; i < n; i++) { const side = rnd(-1, 1) * spread; dust.emit(P.set(self.x - fx * H * 0.25 + fz * side * H, g + 0.15, self.z - fz * H * 0.25 - fx * side * H), V.set(-fx * back * rnd(0.4, 1) + fz * side * 6, rnd(0.4, 2.6), -fz * back * rnd(0.4, 1) - fx * side * 6), rnd(0.6, 1.3) * life, H * rnd(0.25, 0.7), 0.45, g); } };
  const windUpdate = (dt, time) => {
    if (!moves.wind) return;
    const sp = Math.abs(walkV), dash = self.mode === 'stand' && !self.ride && sp > (moves.dash ?? 24) * pace * 0.55 ? 1 : 0; windK = approach(windK, dash, dash ? 5 : 8, dt);
    for (let i = Math.floor(dt * 70 * windK + Math.random()); i > 0; i--) kickDust(1, sp * 0.35, 0.18, 1); // jejak debu dari telapak
    wind.visible = windK > 0.03; if (!wind.visible) return; wind.material.opacity = 0.6 * windK;
    const fx = Math.sin(self.heading), fz = Math.cos(self.heading), rx = fz, rz = -fx, L = H * 6;
    for (let i = 0; i < WN; i++) {
      const a = wseed[i * 3] * 6.2832, rad = H * (0.22 + wseed[i * 3 + 1] * 0.55), ph = wseed[i * 3 + 2];
      const s = H * 0.5 - ((time * sp * 1.3 / L + ph) % 1) * L, len = H * (0.5 + wseed[i * 3 + 1] * 1.3) * windK; // s: jarak di depan badan, mengalir ke belakang
      const lx = Math.cos(a) * rad, ly = H * (0.08 + 0.9 * (0.5 + 0.5 * Math.sin(a * 1.7 + ph * 6)));
      const x = self.x + fx * s + rx * lx, z = self.z + fz * s + rz * lx, y = self.y + ly;
      wpos.set([x, y, z, x - fx * len, y, z - fz * len], i * 6);
    }
    wind.geometry.attributes.position.needsUpdate = true;
  };
  self.update = (dt, input, time) => {
    if (self.mode === 'hidden' || dt <= 0) return;
    if (input.boost && !input.up && !input.down) input = { ...input, up: true }; // Shift saja sudah dash ke depan, juga selagi naik (Spasi) atau turun (X)
    if (input.boost && !boostWas && self.canFly && !strike && /^(brace|launch|land)$/.test(self.mode)) self.soar(); // lepas landas atau mendarat dipotong: langsung melesat
    boostWas = !!input.boost;
    self.input = input; self.now = time;
    if (self.skill?.busy) input = self.rush?.lurus ? { up: true, face: input.face, left: input.left, right: input.right } : {}; // super dash lurus masih bisa dibelokkan; skill sedang dipakai: jalan dan lepas landas dikunci
    if (strike && self.mode === 'stand') input = { ...input, up: false, down: false, brake: false }; // memukul: berhenti di tempat
    self.t += dt;
    const t = self.t, noise = (f, o) => Math.sin(time * f + o) * 0.6 + Math.sin(time * f * 1.73 + o * 2.1) * 0.4;
    let hands = 0, feet = 0, loose = 0, stiff = 1;
    const canMove = self.mode === 'stand';
    let yawIn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    // di tepi gurun sambil terbang ke luar: menikung sendiri kembali ke tengah, bukan berhenti menabrak batas
    if (self.mode === 'fly' && Math.max(Math.abs(self.x), Math.abs(self.z)) > LIMIT - (Math.hypot(self.vx, self.vz) > 100 ? 145 : 75) && self.x * self.vx + self.z * self.vz > 0 && Math.hypot(self.vx, self.vz) > 12) edgeT = 1.2;
    if (self.mode !== 'fly') edgeT = 0;
    if ((edgeT -= dt) > 0) { const home = turnTo(Math.atan2(-self.x, -self.z) - self.heading); yawIn = Math.abs(home) > 0.3 ? Math.sign(home) : 0; }
    // maju: badan langsung berbalik ke arah pandang kamera (input.face); A/D saat itu memutar kameranya (index.html)
    const was = self.faced;
    self.faced = typeof input.face === 'number' && !!input.up && (canMove || self.mode === 'fly') && (!self.rush || self.rush.lurus) && !(aimHold > 0) && edgeT <= 0;
    if (was && !self.faced) yawRate = 0; // sisa kemiringan tidak ikut memutar badan sesudah tombol maju dilepas
    if (self.faced) {
      const off = turnTo(input.face - self.heading), turn = off * (1 - Math.exp(-12 * (self.ride?.turn ?? 1) * dt)); self.heading += turn; yawIn = clamp(off * 2, -1, 1); // yawIn: hanya kemiringan badan
      if (!canMove) { const c = Math.cos(turn), s = Math.sin(turn), vx = self.vx; self.vx = vx * c + self.vz * s; self.vz = self.vz * c - vx * s; } // terbang: lajunya ikut berbelok
    }
    yawRate = approach(yawRate, self.mode === 'fly' || self.mode === 'launch' || canMove ? yawIn * (canMove ? 1.5 : 1.8) : 0, 4, dt);

    // bidikan: tahan posisi membidik sebentar setelah tembakan terakhir
    aimHold = Math.max(0, aimHold - dt);
    const aiming = aimHold > 0 && self.canFire();
    aimAge = aiming ? aimAge + dt : 0;
    self.aim = approach(self.aim, aiming ? 1 : 0, aiming ? 9 : 4.5, dt);
    recoil = approach(recoil, 0, 7, dt);
    if (!aiming) queue.length = 0;
    if (self.aim > 0.001) {
      R.up.getWorldPosition(P);
      A.copy(self.target).sub(P).normalize();
      const yaw = turnTo(Math.atan2(A.x, A.z) - self.heading);
      if (self.mode === 'stand' && aiming) self.heading += clamp(yaw, -1, 1) * (1 - Math.exp(-7 * dt));
      const y = clamp(yaw, -1.5, 1.5), tilt = clamp(Math.asin(clamp(A.y, -1, 1)), -0.9, 1.1) + recoil * 0.3;
      aimDir.lerp(V.set(Math.sin(y) * Math.cos(tilt), Math.sin(tilt), Math.cos(y) * Math.cos(tilt)), 1 - Math.exp(-14 * dt)).normalize();
    }

    if (self.mode === 'stand') {
      // aiming sambil diam = kuda-kuda; sambil bergerak lari melambat jadi jalan
      const fwd = (input.up ? 1 : 0) - (input.down ? 0.55 : 0);
      const ride = self.ride; // menunggang (Kurama, summon.js): tombol yang sama menggerakkan tunggangannya, penunggangnya berdiri di kepalanya
      if (ride) walkV = approach(walkV, fwd * (input.boost ? ride.dash : ride.jog), fwd ? 1.5 : 2, dt);
      else walkV = approach(walkV, fwd * (input.boost && !aiming ? (moves.dash ?? 24) : jogV()) * pace * (self.gold ? 1.35 : 1), fwd ? 1.9 : 3.6, dt);
      if (moves.wind && !ride) { // dari diam: merunduk dulu, lalu menolak dengan semburan debu
        if (fwd <= 0 || aiming) dashT = 9; else if (dashT > 8 && Math.abs(walkV) < 1.5) dashT = 0;
        if (dashT < DASH) { dashT += dt; walkV = 0; if (dashT >= DASH) { dashT = 8; walkV = (input.boost ? (moves.dash ?? 24) : jogV()) * pace * 0.85; kickDust(34, 14, 0.3, 1.4); springs.kick({ hz: 25, sp: 2 }); onCue('step', 0.8); } }
      }
      if (!self.faced) self.heading += yawRate * dt * (ride?.turn ?? 1);
      const airnya = ride ? 0 : clamp(dalamnya(self.x, self.z) / (0.72 * TB), 0, 1), lambat = self.y > waterAt(self.x, self.z) ? 1 : renangK > 0.4 ? clamp(1.5 * Math.sqrt(TB) * (input.boost ? 1.9 : 1) / Math.max(Math.abs(walkV), 0.01), 0, 1) : 1 - 0.55 * airnya; // melawan air; perenang 1,1 kali akar tinggi badan
      const lim = LIMIT - (ride?.margin ?? 0); let nx = clamp(self.x + Math.sin(self.heading) * walkV * lambat * dt, -lim, lim), nz = clamp(self.z + Math.cos(self.heading) * walkV * lambat * dt, -lim, lim);
      if (collide && !ride) { const p = { x: nx, z: nz }; if (collide(p, 5 * S)) { const maju = ((p.x - self.x) * Math.sin(self.heading) + (p.z - self.z) * Math.cos(self.heading)) / (walkV * dt || 1); nx = p.x; nz = p.z; walkV *= 0.6 + 0.4 * clamp(maju, 0, 1); } } // melambat hanya sebanyak langkah yang tertahan: menyusuri dinding atau lorong gerbang tetap lancar
      // gedung (peta kota) menahan karakter, menyusuri dindingnya
      const panjat = airnya > 0 && Math.abs(walkV) > 0.2 && heightAt(nx, nz) > self.y + 0.45 * TB; // tepi kali yang tegak: memanjat dulu, baru melangkah
      if (panjat) { self.y += dt * 1.5 * Math.sqrt(TB); jatuhV = 0; renangK = approach(renangK, 0, 5, dt); } else { self.x = nx; self.z = nz; if (!ride && waterAt(nx, nz) !== -Infinity) diAir(dt); else { renangK = approach(renangK, 0, 7, dt); jatuhV = 0; self.y = approach(self.y, heightAt(nx, nz), 14, dt); } }
      self.vx = Math.sin(self.heading) * walkV; self.vz = Math.cos(self.heading) * walkV; self.vy = 0;
      const berenang = Math.abs(walkV * lambat); if (lambat < 1) { self.vx *= lambat; self.vz *= lambat; } const moving = ride || renangK > 0.5 ? 0 : stride(tmp, dt);
      want.set(REST); ride?.stance?.(want);
      want[C.hy] += 0.12 * noise(1.4, 0); want[C.sp] += 0.02 * noise(1.4, 0.6); want[C.hx] += 0.4 * noise(0.5, 2); want[C.ny] += 0.12 * noise(0.37, 1); want[C.cuR] = want[C.cuL] = REST[C.cuR] + 0.03 * noise(1.4, 0.9); // bernapas, berat badan berpindah
      blend(want, want, GUN, self.aim);
      if (moving > 0.01) { const keep = self.aim; blend(want, want, tmp, moving); if (keep > 0.01) for (const k of ['sy', 'ny', 'cuR', 'cuL', 'cfR', 'cfL', 'curlR', 'curlL']) want[C[k]] = lerp(want[C[k]], GUN[C[k]] * (k === 'sy' ? 1.9 : 1), keep); }
      if (renangK > 0.01) kayuh(want, dt, berenang); else telungkup = 0;
      setK = clamp(setK + (dashT < DASH ? dt / (DASH * 0.7) : -dt / 0.24), 0, 1); if (setK > 0) blend(want, want, RUNSET, smoothstep(setK, 0, 1)); // dilepas bertahap saat melesat
      want[C.br] -= yawRate * 0.07 * clamp(Math.abs(walkV) / 12, 0, 1); want[C.sy] += yawRate * 0.14; want[C.ny] += yawRate * 0.22; // kepala dan dada menoleh duluan ke arah belok
      if (gaitStyle) stiff = size ** -0.25; // tempo langkah badan kecil lebih cepat: pegas ikut dipercepat, kalau tidak ayunan lengan teredam dan tertinggal
      if (input.brake && !input.boost /* Shift + Spasi: super dash */ && self.aim < 0.3 && !self.skill?.list.some(s => s.held)) self.takeoff(); // Spasi ditahan = charge (charge.js), diketuk = terbang; stik HP langsung terbang
    } else if (self.mode === 'brace') {
      clip(hammer ? HAMMER_KEYS : BRACE_KEYS, t, want);
      if (hammer) spinWobble(want, hammer.theta, smoothstep(t, 0.3, 0.9) * (1 - smoothstep(t, 2, 2.3)));
      const k = hammer ? 0 : smoothstep(t, 0.9, 2.8); // tenaga menumpuk: gemetar makin kuat, telapak makin menyala
      const shake = k * k;
      want[C.hy] += shake * 0.35 * Math.sin(time * 44); want[C.sr] += shake * 0.018 * Math.sin(time * 37); want[C.np] += shake * 0.03 * Math.sin(time * 51);
      for (const s of ['R', 'L']) { const o = s === 'R' ? 0 : 2; want[C['ux' + s]] += shake * 0.07 * Math.sin(time * 47 + o); want[C['fz' + s]] += shake * 0.09 * Math.sin(time * 39 + o); }
      walkV = approach(walkV, 0, 8, dt); self.vx = self.vz = 0; self.y = approach(self.y, floorAt(self.x, self.z), 14, dt);
      hands = 0.06 + 0.42 * k; feet = 0.5 * smoothstep(t, 2.2, BRACE);
      stiff = hammer ? t > 2.1 ? 3 : 1.6 : 1.15;
      if (once('strain', t > 1.1 && !hammer)) onCue('strain');
      if (k > 0.2 && Math.random() < dt * 30 * k) { const a = Math.random() * 6.28, r = rnd(3, 8), g = floorAt(self.x, self.z); dust.emit(P.set(self.x + Math.cos(a) * r, g + 0.2, self.z + Math.sin(a) * r), V.set(Math.cos(a) * 7, rnd(0.5, 3), Math.sin(a) * 7), rnd(1, 2), rnd(1, 2.6), 0.3, g); }
      if (t >= BRACE) { to('launch'); self.vy = hammer ? 34 : 9; blast(time, floorAt(self.x, self.z)); onCue('launch'); hammer?.sfx?.hit('toss', 1.3); springs.kick({ hy: gaitStyle === 'armor' ? 18 : 60, sp: -5, bp: 1.5 }); }
    } else if (self.mode === 'launch') {
      if (hammer) { clip([[0, YANK], [0.9, YANK], [1.7, CRUISE]], t, want); want[C.bp] = lerp(-0.05, 1.28, smoothstep(t, 0.7, 1.7)); } // tertarik lurus ke atas dulu, baru merebah
      else { clip([[0, KICK], [0.22, KICK], [0.7, SOAR], [1.7, CRUISE]], t, want); want[C.bp] = lerp(lerp(0.7, 1.12, smoothstep(t, 0, 0.5)), 1.28, smoothstep(t, 0.8, 1.8)); }
      hands = feet = 1.3 - 0.3 * smoothstep(t, 0.8, 1.8); loose = smoothstep(t, 0.15, 0.6); stiff = 1.5 - 0.5 * smoothstep(t, 0.2, 0.8);
      const go = approach(Math.hypot(self.vx, self.vz), 46, 1.9, dt);
      self.heading += yawRate * dt;
      self.vx = Math.sin(self.heading) * go; self.vz = Math.cos(self.heading) * go;
      self.vy = approach(self.vy, t < 0.9 ? 27 : 5, t < 0.9 ? 4 : 2, dt);
      if (t > 1.7) to('fly');
    } else if (self.mode === 'fly') {
      const fwd = (input.up ? 1 : 0) - (input.down ? 0.45 : 0), lift = (input.brake ? 1 : 0) - (input.descend ? 1 : 0), press = !!(input.boost && input.up), rush = self.rush /* laju super dash (superdash.js) */, turbo = !!rush || (press && windup >= WINDUP), charging = press && !turbo;
      if (rush) windup = WINDUP; else if (!press) windup = 0; // super dash dilepas selagi Shift ditahan: lanjut dash biasa
      const fk = FX.k > 1 ? 1.2 : 1, top = (turbo ? 175 : 42) * fk, climb = (turbo ? 46 : 22) * fk, tinggi = self.y - floorAt(self.x, self.z); // kota: langit lebih tinggi, jadi sedikit lebih cepat
      if (!self.faced) self.heading += yawRate * dt * (turbo ? 0.75 : 1);
      const s = Math.sin(self.heading), c = Math.cos(self.heading), ease = 1 - Math.exp(-(turbo ? 2.6 : charging ? 2.2 : 1.15) * dt);
      const gas = top * (input.gas ?? 1); self.vx += (s * fwd * gas - self.vx) * ease; self.vz += (c * fwd * gas - self.vz) * ease;
      self.vy = approach(self.vy, lift < 0 ? -Math.min(climb, 8 * size + tinggi * 1.6) : lift * climb, lift < 0 ? 4 : 2, dt); // turun melambat dekat tanah supaya bisa berhenti di ketinggian rendah
      if (rush) { self.vx = rush.x; self.vy = rush.y; self.vz = rush.z; if (Math.hypot(rush.x, rush.z) > 1) self.heading += turnTo(Math.atan2(rush.x, rush.z) - self.heading) * (1 - Math.exp(-14 * dt)); }
      boostK = approach(boostK, turbo ? 1 : 0, rush ? 9 : turbo ? 3.4 : 2, dt);
      self.charge = approach(self.charge, charging ? 1 : 0, charging ? 8 : 16, dt);
      if (charging) {
        if (windup === 0) onCue('charge');
        windup += dt;
        if (windup >= WINDUP) { // lepas: badan terlontar lurus, udara pecah
          self.vx += s * 95 * (input.gas ?? 1); self.vz += c * 95 * (input.gas ?? 1); self.vy += 6;
          onCue('boost'); boostRing(time); springs.kick({ sp: -5, bp: 2.5, uzR: -9, uzL: -9 });
        }
      }
      const flat = self.vx * s + self.vz * c, v = Math.hypot(flat, self.vy), fast = smoothstep(v, 3, 34);
      surge = approach(surge, (flat - speedWas) / dt, 5, dt); speedWas = flat;
      blend(want, HOVER, CRUISE, fast); blend(want, want, DART, boostK);
      // badan mengikuti arah terbang: naik = mendongak, menukik = kepala di bawah; mengerem = badan tegak menahan angin
      const path = Math.acos(clamp(self.vy / Math.max(v, 1), -1, 1));
      want[C.bp] = flat >= 0 ? lerp(0.06, clamp(path * lerp(0.8, 0.93, boostK), 0.25, 2.1), fast) + clamp(surge, -24, 24) * 0.012 * (1 - boostK) : -0.22 * fast;
      const turn = yawRate / 1.8, gust = 0.35 + 0.65 * fast;
      want[C.br] = -turn * lerp(0.28, lerp(0.75, 1.05, boostK), fast) + 0.03 * noise(1.1, 0) * gust;
      want[C.sr] = -turn * 0.24; want[C.sy] = turn * 0.2; want[C.ny] += turn * 0.4;
      want[C.sp] += 0.035 * noise(1.5, 1) * gust; want[C.hy] += 1.2 * noise(1.2, 2) * (1 - fast);
      for (const [n, o] of [['R', -1], ['L', 1]]) { // kaki terlempar ke luar tikungan, lengan dalam merapat, lengan luar melebar; semuanya bergetar kena angin
        const inner = turn * o;
        want[C['ax' + n]] -= inner * 6 * fast; want[C['ay' + n]] += 0.8 * noise(2.3, o) * gust + Math.max(0, inner) * 3; want[C['az' + n]] += 0.9 * noise(1.9, o + 3) * gust;
        want[C['ux' + n]] -= inner * 0.34 * fast; want[C['uy' + n]] += (0.05 * noise(2.1, o + 1) - inner * 0.1) * gust; want[C['uz' + n]] += 0.06 * noise(1.7, o + 2) * gust; want[C['fz' + n]] += 0.08 * noise(2.6, o + 5) * gust;
      }
      if (self.aim > 0.001) for (const k of ['by', 'sy', 'ny', 'cuR', 'cuL', 'cfR', 'cfL', 'curlR', 'curlL']) want[C[k]] = lerp(want[C[k]], GUN_AIR[C[k]], self.aim * (1 - 0.5 * fast));
      if (self.charge > 0.001) {
        blend(want, want, CHARGE, self.charge);
        const shake = self.charge * smoothstep(windup, 0.1, WINDUP);
        want[C.sr] += shake * 0.03 * Math.sin(time * 43); want[C.np] += shake * 0.04 * Math.sin(time * 51);
        for (const [n, o] of [['R', 0], ['L', 2]]) { want[C['ux' + n]] += shake * 0.08 * Math.sin(time * 47 + o); want[C['fy' + n]] += shake * 0.1 * Math.sin(time * 39 + o); want[C['ay' + n]] += shake * 0.8 * Math.sin(time * 45 + o); }
      }
      loose = 1 - 0.7 * self.charge; stiff = 0.85 + 1.1 * self.charge + 0.5 * Math.max(0, 1 - boostK) * (turbo ? 1 : 0);
      hands = feet = clamp(0.4 + v / top * 0.45 + Math.max(0, self.vy) / climb * 0.25 + 0.3 * boostK, 0.35, 1.3);
      hands *= 1 - 0.9 * self.aim;
      hands *= 1 - 0.75 * self.charge; feet *= 1 - 0.6 * self.charge; // api mengecil selama menahan tenaga
      if (input.descend && tinggi < 21 * size) to('land'); // 1,5 kali tinggi badan (3 m untuk manusia): di atas itu masih bisa terbang rendah
    } else if (self.mode === 'land') {
      const h = self.y - floorAt(self.x, self.z);
      const hero = gaitStyle === 'armor', near = hero ? smoothstep(h / Math.min(self.vy, -1), -0.42, -0.06) : 0; // Iron Man: jatuh cepat, sudah merunduk sebelum menyentuh tanah (superhero landing seperti di intro.js)
      blend(want, FLARE, HERO_SLAM, near);
      want[C.hy] += 0.8 * noise(1.6, 1) * (1 - near);
      self.vx = approach(self.vx, 0, 2, dt); self.vz = approach(self.vz, 0, 2, dt);
      self.vy = approach(self.vy, hero ? -Math.min(46, 14 + h * 1.4) : -Math.min(20, 7 + h * 0.8), 4, dt);
      loose = clamp(h / 10, 0, 1) * (1 - near); hands = 0.5 * (1 - near); feet = 0.8 * (1 - 0.7 * near); if (hero) stiff = 1 + 0.6 * near;
    } else if (self.mode === 'scene') {
      const a = self.act; a.pose(want, dt, t); walkV = a.walk; const m = stride(tmp, dt); if (m > 0.01) blend(want, want, tmp, m); a.after?.(want);
      Object.assign(self, { x: a.at.x, y: a.at.y, z: a.at.z, vx: a.vel.x, vy: a.vel.y, vz: a.vel.z, heading: a.heading }); hands = a.hands; feet = a.feet; stiff = a.stiff; loose = a.loose;
    } else if (self.mode === 'touch') {
      clip(touchKeys, t, want);
      stiff = lerp(gaitStyle === 'armor' ? 4 : 2, 1, smoothstep(t, 0.1, 0.5));
      if (t > 2) to('stand');
    } else if (self.mode === 'rag') {
      doll.step(Math.min(dt, 0.034), (x, z) => Math.max(heightAt(x, z), waterAt(x, z) - 0.1 * TB)); // di air: setengah terbenam
      if (t < 1.6 && !doll.grounded) for (const i of [8, 10, 12, 14]) for (let k = 0; k < 3; k++) doll.v[i][k] += Math.sin(time * 9 + i * 2.1 + k * 1.7) * 26 * dt; // meronta di udara
      { const [x, y, z] = doll.centre(), w = waterAt(x, z); if (basahY !== null && basahY > w && y <= w + 0.12 * TB && w > -1e9) { onAir?.jatuh(x, w, z, massa, Math.max(1, -doll.v[0][1], doll.hit), doll.v[0][0], doll.v[0][2]); basahY = null; } else if (y > w + 0.3 * TB) basahY = y; }
      if (doll.hit > 5 && dalamnya(doll.p[0][0], doll.p[0][2]) < 0.1 * TB) { const [x, , z] = doll.centre(); puffs(x, z, Math.min(70, doll.hit * 4), 8 + doll.hit, 4 + doll.hit * 0.4); onCue('thud', clamp(doll.hit / 24, 0, 1)); }
      dollPose(dt);
      [self.vx, self.vy, self.vz] = doll.v[0];
      if ((doll.calm > 0.4 && t > 1) || (t > 7 && doll.grounded) || (doll.grounded && t > 1.6 && dalamnya(self.x, self.z) > 0.72 * TB)) { if (dalamnya(self.x, self.z) > 0.72 * TB) { to('stand'); jatuhV = 0; self.y = waterAt(self.x, self.z) - 41 * S; telungkup = renangK = 1; } else standUp(); } // di air tidak bangkit berdiri, langsung mengapung
    }
    if (self.mode === 'getup') {
      clip(getKeys, self.t, want); if (getKeys.some(([at]) => at > 0 && at < GETUP && self.t >= at && self.t - dt < at)) onCue('stride', 0); // tiap tahap bangkit berbunyi seperti langkahnya (Iron Man)
      rig.offset.slerp(Q.identity(), 1 - Math.exp(-3.2 * dt));
      self.vx = self.vy = self.vz = 0; self.y = approach(self.y, floorAt(self.x, self.z), 8, dt);
      if (self.t > GETUP) to('stand');
    } else if (self.mode !== 'rag') rig.offset.slerp(Q.identity(), 1 - Math.exp(-5 * dt));
    if (self.mode !== 'fly') { boostK = approach(boostK, 0, 3, dt); self.charge = approach(self.charge, 0, 8, dt); windup = 0; }
    self.boost = boostK; self.punch = approach(self.punch, 0, 3.2, dt);
    jejakUap(time);
    if (boostK > 0.2) { // selama turbo: garis kecepatan melesat melewati badan, uap menarik di belakang
      V.set(self.vx, self.vy, self.vz); const sp = V.length() || 1; V.divideScalar(sp);
      for (let i = Math.floor(dt * 320 * boostK + Math.random()); i > 0; i--) { const a = Math.random() * 6.28, r = rnd(3, 16); A.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(Q2.setFromUnitVectors(Z_AXIS, V)); sparks.emit(N.copy(self.focus).addScaledVector(A, r).addScaledVector(V, rnd(-6, 18)), B.copy(V).multiplyScalar(-rnd(120, 260)), rnd(0.25, 0.6), rnd(0.25, 0.6), 0.8, -1e3); }
      for (let i = Math.floor(dt * 70 * boostK + Math.random()); i > 0; i--) vapor.emit(N.copy(self.focus).addScaledVector(V, -3), B.copy(V).multiplyScalar(-rnd(10, 30)).add(A.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6))), rnd(0.6, 1.2), rnd(2, 4), 0.14, -1e3);
    }

    if (airborne()) {
      for (let n = Math.ceil(Math.hypot(self.vx, self.vz) * dt / 3), h = dt / n; n > 0; n--) { // paling jauh 3 m per langkah: melesat pun tidak meloncati tembok
      self.x = clamp(self.x + self.vx * h, -LIMIT, LIMIT); self.z = clamp(self.z + self.vz * h, -LIMIT, LIMIT);
      if (collide) { const p = { x: self.x, z: self.z }; if (collide(p, 5 * S, self.y + 4 * S)) { self.x = p.x; self.z = p.z; self.vx *= 0.3; self.vz *= 0.3; break; } } } // terbang menabrak gedung: tertahan di dinding, bisa lewat di atas atap
      const g = floorAt(self.x, self.z);
      self.y = Math.min(self.y + self.vy * dt, g + 320 * (FX.k > 1 ? 3 : 1));
      if (self.y <= g) {
        self.y = g;
        if (self.mode === 'land' && waterAt(self.x, self.z) > heightAt(self.x, self.z) + 0.12 * TB) { cebur(g, -self.vy); jatuhV = self.vy * 0.5; walkV = 0; to('stand'); } // mendarat di air
        else if (self.mode === 'land') { to('touch'); onCue('land'); puffs(self.x, self.z, 90, 30, 10); springs.kick({ hy: -90, sp: 4 }); walkV = 0; }
        else self.vy = Math.max(self.vy, 6); // terbang rendah menyusuri bukit pasir
      }
    }

    if (onAir?.lewat && self.mode === 'fly' && dt > 0) { const w = waterAt(self.x, self.z); onAir.lewat(self, self.x, w, self.z, self.y - w, self.vx, self.vz, TB, dt); } // terbang rendah: airnya terbelah
    if (hammer) { // tangan terangkat hanya saat lepas landas dan terbang maju; melayang diam: sikap melayang biasa
      armK = approach(armK, self.mode === 'launch' || (self.mode === 'fly' && input.up) ? 1 : 0, 3, dt);
      if (armK > 0.01) for (const k in ARM_UP) want[C[k]] = lerp(want[C[k]], ARM_UP[k], armK * (1 - self.aim) * (1 - self.charge));
    }
    if (self.mode === 'stand' || self.mode === 'fly') self.skill?.pose(want, dt, time); // skill bisa di tanah atau sambil melayang
    if (self.mode !== 'rag' && self.t < 0.2) { const k = smoothstep(self.t, 0, 0.2); for (let i = 0; i < want.length; i++) want[i] = lerp(entry[i] + entryV[i] * Math.min(self.t, 0.08), want[i], k); }
    if (self.mode !== 'rag') springs.step(want, dt, { loose, stiff: stiff * (self.skill?.active?.stiff ?? 1) });
    self.bank = springs.x[C.br];
    const rise = self.mode === 'stand' || self.mode === 'fly' ? self.skill?.active?.rise ?? 0 : 0; // skill mengangkat badan dari tanah (lompatan)
    root.position.set(self.x, self.y + rise, self.z);
    if (self.mode === 'scene') root.quaternion.copy(self.act.quat); else root.rotation.set(0, self.heading, 0);
    if (self.ride) { const { seat } = self.ride; self.ride.step(dt, time, walkV, yawRate); root.position.copy(seat); } // step boleh mengakhiri tunggangan (Naruto mendarat)
    const s = Math.sin(self.heading), c = Math.cos(self.heading);
    dropK = self.ride || self.mode === 'scene' || self.mode === 'rag' ? 0 : approach(dropK, airborne() || rise > 0.05 || renangK > 0.3 || waterAt(self.x, self.z) > -1e9 ? 0 : 1, 16, dt); // memudar, supaya telapak tidak melompat saat lepas landas dan mendarat
    const drop = dropK < 0.01 ? null : (side, x, z) => dropK * clamp((floorAt(self.x + (c * x + s * z) * S, self.z + (c * z - s * x) * S) - self.y) / S, -9, 9); // telapak mengikuti kontur pasir
    rig.apply(springs.x, lean, { drop, aim: self.aim > 0.001 ? { k: self.aim, dir: aimDir } : null, reach: self.mode === 'scene' && self.act.reach ? sceneReach(self.act.reach) : slamReach() ?? holdReach(self.mode === 'stand' || self.mode === 'fly' ? self.skill?.reach : null, dt) });
    if (mixer) { // klip menimpa pose prosedural, dibaurkan masuk-keluar
      // skill dengan klip sendiri (kamehameha): klip ditahan di pose mengisi selama tombol ditahan, lalu lanjut ke pose menembak
      const sk = self.skill?.active, list = sk && special[sk.kind];
      if (list && !sp) { const air = self.mode === 'fly'; sp = list.find(m => !!m.air === air) ?? list[0]; /* terbang: dari pinggang, di tanah: tangan diangkat */ sp.act.reset().setEffectiveWeight(1).play(); sp.act.paused = true; sp.act.time = 0; if (strike) letGo(); }
      if (sp) {
        const on = !!sk && special[sk.kind]?.includes(sp);
        if (on) sp.act.time = sk.phase === 'charge' ? approach(sp.act.time, sp.hold * clamp(sk.progress ?? 0, 0, 1), 7, dt) : Math.min(sp.act.time + dt * Math.max(1, (sp.fire - sp.hold) / 0.35), sp.fire); // mengisi mengikuti suku kata ka-me-ha-me; HA: dorongan cepat lalu ditahan sampai skill selesai
        spK = ease('sp', spK, on ? 1 : 0, on ? 10 : 4, dt);
        spOn = on;
        if (!on && spK < 0.01 && (loco[0] || animK < 0.01)) { sp.act.stop(); sp = null; soft.sp = spK = 0; } // tanpa klip diam: tunggu badan kembali ke pose prosedural dulu
      }
      if (strike && strike.time >= strike.getClip().duration - 0.05) { lastStrike = self.t; letGo(); if (queued) nextStrike(); queued = false; }
      strikeK = ease('strike', strikeK, strike ? 1 : 0, 14, dt); fadingK = ease('fading', fadingK, 0, 7, dt);
      strike?.setEffectiveWeight(strikeK); fading?.setEffectiveWeight(fadingK);
      if (fading && fadingK < 0.01) { fading.stop(); fading = null; }
      const hit = strike || fading || (loco[0] ? sp : sp && spOn) ? 1 : 0, free = !!loco[0] && renangK < 0.2 && !self.ride?.stance && self.mode === 'stand' && !aiming && self.aim < 0.05 && (!self.skill?.busy || !!special[self.skill.active?.kind]) && (loco[1] || Math.abs(walkV) < 0.5 || (!!loco[2] && (moves.runAlways || Math.abs(walkV) > 14 * pace))) && !(dashT < DASH); // tanpa klip jalan: berjalan pakai langkah prosedural, klip lari tetap dipakai // skill berklip sedang memudar: tetap di klip, langsung berbaur ke idle
      animK = ease('anim', animK, (hit && (self.mode === 'stand' || self.mode === 'fly')) || free ? 1 : 0, dashT < DASH ? 20 : 6, dt);
      if (sp) sp.act.setEffectiveWeight(loco[0] ? spK : 1); // tanpa klip diam, sisa bobot akan jatuh ke pose bind: biarkan penuh, pembauran lewat animK
      standK = ease('stand', standK, self.mode === 'stand' ? 1 : 0, 12, dt); runK = approach(runK, Math.abs(walkV) >= 0.5 && !self.ride ? 1 : 0, 10, dt);
      const flat = animK * standK; // penyesuaian khusus berdiri ikut memudar, tidak hilang seketika saat mulai terbang
      let lift = 0;
      if (animK > 0.001) {
        const v = self.ride ? 0 : Math.abs(walkV), walkTop = 9.5 * pace, runTop = 24 * pace, run = acts[1] || !acts[2] ? smoothstep(v, walkTop * 1.15, runTop * 0.85) : smoothstep(runK, 0, 1) /* tanpa klip jalan: bergerak = klip lari, dibaurkan dari dan ke pose diam */, walk = acts[1] ? smoothstep(v, 0.4 * pace, walkTop * 0.45) * (1 - run) : 0, /* ambang ikut kecepatan karakter (manusia lebih lambat dari Gipsy) */ rest = Math.max(0, 1 - Math.max(strikeK + fadingK, sp ? spK : 0));
        const w = new Map(); [1 - walk - run, walk, run].forEach((k, i) => acts[i] && w.set(acts[i], (w.get(acts[i]) ?? 0) + k * rest));
        for (const [a, k] of w) a.setEffectiveWeight(k);
        let ys = 0, ws = 0; for (const [a, k] of w) { const y = yawOf.get(a.getClip()); if (y !== undefined) { ys += y * k; ws += k; } }
        yawK = approach(yawK, (ws > 0.001 ? ys / ws * rest : 0) + (sp ? (sp.yaw ?? 0) * spK : 0), 30, dt); // arah hadap klip diluruskan, berpindah halus
        for (const a of acts.slice(1)) if (a) a.timeScale = Math.sign(walkV || 1) * (moves.runAlways && a === acts[2] ? clamp((moves.cadence ?? 1) * (v / (jogV() * pace)) ** (moves.cadence ? 0.55 : 1), 0.45, 2.6) : clamp(v / (a === acts[2] && acts[2] !== acts[1] ? runTop : walkTop), 0.6, acts[2] === acts[1] ? 1.5 : 1.3));
        rig.bones.forEach((b, i) => held[i].copy(b.quaternion));
        mixer.update(dt);
        // three.js hanya menulis ke tulang kalau hasil berbeda dari frame sebelumnya; rig.apply sudah menimpa tulang tiap frame,
        // jadi klip yang diam (pose HA ditahan, kuda-kuda) tidak ditulis dan badan jatuh ke pose prosedural. Hasil akhir ditulis paksa.
        // shortcut: memakai field privat mixer (_accuIndex, _bindings, susunan buffer [masukan | akumulator 0 | akumulator 1 | ...]); cek lagi kalau three.js diperbarui
        for (let i = 0; i < mixer._nActiveBindings; i++) { const pm = mixer._bindings[i]; pm.binding.setValue(pm.buffer, (mixer._accuIndex + 1) * pm.valueSize); }
        rig.bones.forEach((b, i) => { b.quaternion.copy(held[i].slerp(b.quaternion, animK)); b.position.lerpVectors(restPos[i], b.position, animK); });
        // klip punya tinggi pinggul sendiri: geser badan supaya telapak terendah napak di tanah. Geserannya memudar, tidak hilang dalam satu frame saat ganti gerakan (kedip)
        if (flat > 0.001) { lean.quaternion.slerp(rig.offset, flat); lean.position.lerp(A.set(0, rig.hip, 0), flat); }
        if (self.mode !== 'rag') lean.quaternion.multiply(Q.setFromAxisAngle(UP, -yawK * animK)); // klip sudah punya ayunan pinggul sendiri: goyangan langkah prosedural (dibuat untuk Gipsy) tidak ditumpuk
        if (rig.faceYaw && flat > 0.001) { root.updateMatrixWorld(true); rig.level(root, flat); } // kuda-kuda klip diluruskan ke depan, kepalanya jangan ikut terputar
        if (self.mode === 'stand') {
          if (!strike && !fading) { root.position.set(self.x, self.y, self.z); root.updateMatrixWorld(true); lift = Math.max(...contacts.map(([b, rest]) => self.y + rest * S - b.getWorldPosition(P).y)) / S; if (self.ride) root.position.copy(self.ride.seat); }
          lift = (lift - floorGap) * animK;
        }
      }
      if (self.mode !== 'rag') lift -= poseGap * (1 - animK);
      plant = Number.isFinite(plant) ? approach(plant, Number.isFinite(lift) ? lift : 0, 12, dt) : 0; // pengaman: nilai rusak tidak boleh tersangkut
      lean.position.y += plant;
    }
    // lengan kamehameha dikendalikan IK di atas pose klip (badan dan kaki tetap dari klip), sama di semua karakter:
    // mengisi = kedua telapak rapat di pinggang kanan agak ke belakang; HA = didorong lurus ke depan dada, ke arah kursor. Titiknya berpindah halus.
    const ph = self.skill?.active?.kind === 'kame' ? self.skill.phase : 'idle', firing = ph === 'fire' || ph === 'end';
    haK = approach(haK, sp && (ph === 'charge' || firing) ? 1 : 0, sp && ph !== 'idle' ? 6 : 4, dt);
    const arm = rig.armLength * S;
    const haWant = firing ? [0.95, 0, -0.05] : [-0.15, -0.4, -0.6]; // [depan, kiri, atas] dari dada, dalam panjang lengan
    for (let k = 0; k < 3; k++) haGoal[k] = haK < 0.02 ? haWant[k] : approach(haGoal[k], haWant[k], firing ? 11 : 6, dt);
    if (haK > 0.01) {
      root.updateMatrixWorld(true);
      rig.chestBone.getWorldPosition(Ch);
      const fwd = A.set(Math.sin(self.heading), 0, Math.cos(self.heading)), left = B.set(fwd.z, 0, -fwd.x); // badan sudah diputar menghadap kursor
      const mid = Wr.copy(Ch).addScaledVector(fwd, haGoal[0] * arm).addScaledVector(left, haGoal[1] * arm); mid.y += haGoal[2] * arm;
      for (const [Aside, sgn] of [[R, -1], [L, 1]]) {
        Aside.up.getWorldPosition(Sr);
        const goal = D.copy(mid).addScaledVector(left, sgn * arm * 0.07), pole = N.set(0, -1, 0).addScaledVector(left, sgn * 0.7).addScaledVector(fwd, -0.2).normalize();
        armTo(Aside, Sr, goal, pole, haK);
      }
    }
    if (self.raise.k > 0.01) {
      root.updateMatrixWorld(true); R.up.getWorldPosition(Sr);
      armTo(R, Sr, D.copy(Sr).addScaledVector(self.raise.dir, 0.96 * arm), N.set(-Math.cos(self.heading) * 0.7, -1, Math.sin(self.heading) * 0.7).normalize(), smoothstep(self.raise.k, 0, 1));
    }
    if (hammer) { // palu diputar memegang talinya selama kuda-kuda, lalu mengikuti lengan yang terangkat saat lepas landas dan terbang
      if (animK <= 0.001) hammerBone.position.copy(restPos[hammerI]); // tanpa klip posisi tulangnya tidak ditulis ulang: pembauran harus mulai dari genggaman asli, bukan dari frame lalu
      hammer.tick(dt); root.updateMatrixWorld(true);
      const braced = self.mode === 'brace', whirl = braced && self.t < 2.3;
      holdK = approach(holdK, (braced && !whirl) || self.mode === 'launch' || armK > 0.3 ? 1 : 0, braced ? 14 : 5, dt);
      if (whirl) {
        hammer.whirl(dt, lerp(5, 19, smoothstep(self.t, 0.3, 1.5)) * smoothstep(self.t, 0.1, 0.4), self.heading, rig.palm(R, P), smoothstep(self.t, 0.05, 0.4)); holdK = 1;
        if (self.t > 0.8 && ambientDust() && Math.random() < dt * 40) { const g = floorAt(self.x, self.z), a = Math.random() * 6.28; dust.emit(P.set(self.x + Math.cos(a) * 1.2, g + 0.1, self.z + Math.sin(a) * 1.2), V.set(Math.cos(a) * 4, rnd(0.3, 1.2), Math.sin(a) * 4), rnd(0.6, 1.2), rnd(0.4, 1), 0.25, g); } // angin putaran palu menyapu pasir
      } else if (holdK > 0.01 && !self.skill?.busy && !hammer.away) {
        hammer.grip = approach(hammer.grip, GRIP, 12, dt); R.fore.getWorldPosition(V); rig.palm(R, P); A.copy(P).sub(V).normalize();
        if (braced || self.mode === 'launch') hammer.streak(0.12);
        hammer.place(P, A, B.set(Math.cos(self.heading), 0, -Math.sin(self.heading)), hammer.grip, holdK);
      }
      if (!self.skill?.busy && !hammer.away) { // listrik di palu selama diputar, makin cepat makin ramai
        const k = whirl ? smoothstep(self.t, 0.35, 1.3) : 0; hammer.zap(dt, k); hammer.trail(dt, k > 0 ? [0.12, 0.2, 0.38] : undefined);
        self.flare.k = 7 * k * rnd(0.6, 1); self.flare.at.copy(hammer.head);
      }
    }
    root.updateMatrixWorld(true);
    cloth?.update(dt);
    windUpdate(dt, time);
    self.skill?.update(dt, time); self.mien?.update(dt);
    if (self.staged) { root.position.copy(self.staged.at); root.rotation.y = self.staged.heading; root.updateMatrixWorld(true); } // tampil di adegan jurus lawannya (genkidama.js); tempat sebenarnya tidak berubah

    if (queue.length && self.aim > 0.86 && aimAge > 0.22) { shootNow(); aimHold = Math.max(aimHold, 1.2); }

    // semburan
    const ground = floorAt(self.x, self.z);
    if (self.skill?.busy) { hands = 0; feet = Math.min(feet, 0.55); } // tangan dipakai skill: api tangan padam, kaki tetap menahan melayang
    if (!boosters) hands = feet = 0;
    for (const n of nozzles) { n.power = approach(n.power, n.kind === 'hand' ? hands : n.limb === L ? feet * (self.act?.left ?? 1) : feet, 14, dt); jet(dt, n, ground); }
    self.power = Math.max(nozzles[0].power, nozzles[2].power);
    muzzle = approach(muzzle, 0, 12, dt);
    if (muzzle > 0.05) light.position.copy(flashAt); else light.position.set(self.x, self.y + 4, self.z);
    light.color.set(self.flare.k > 1 ? self.flare.color ?? 0x9cc8ff : gaitStyle === 'armor' ? 0xffcf96 : 0xff9a40);
    light.distance = 220 * Math.max(size, 0.2);
    light.intensity = size ** 1.5 * (1500 * self.power * (self.mode === 'brace' ? 0.35 : 1) + 1500 * muzzle + 5000 * Math.max(0, 1 - (time - boom) / 0.6) + 70000 * Math.max(0, 1 - (time - shockLight) / 0.35)) * (1 + 0.05 * noise(7, 0)); // nyala api berayun halus: diacak tiap frame membuat semua gedung di sekitarnya berkedip saat malam

    flareK = self.flare.k > 1 ? approach(flareK, self.flare.k, 14, dt) : 0; if (self.flare.k > 1) { light.position.copy(self.flare.at); light.intensity = flareK; } // jurus mengacak terangnya tiap frame: dihaluskan di sini untuk semuanya
    else if (gaitStyle === 'armor' && light.intensity < 1.6 * (1 - SKY.day.value)) { light.intensity = 1.6 * (1 - SKY.day.value); light.color.set(0xc4d6ff); light.position.set(self.x - Math.sin(self.heading - 0.6) * 1.8, self.y + 3, self.z - Math.cos(self.heading - 0.6) * 1.8); } // malam: cahaya bulan tipis dari belakang atas, kalau tidak zirah logamnya jadi siluet hitam

    // ledakan lepas landas: bola api, cincin kejut, tiang debu
    const b = time - boom, on = b >= 0 && b < 2.4;
    fireball.visible = boosters && on && b < 1.2; ring.visible = on; column.visible = boosters && on && b < 1.4;
    if (on) {
      fireball.position.copy(blastAt).y += 4; fireball.scale.setScalar(3 + 9 * (1 - Math.exp(-b * 5))); fireball.material.opacity = 0.14 * Math.max(0, 1 - b / 0.8) ** 1.5;
      ring.position.copy(blastAt).y += 0.8; ring.scale.setScalar(Math.max(1, b * 150)); ring.material.opacity = Math.max(0, 1 - b / 2.4) ** 2;
      const w = 4 + b * 12; column.position.copy(blastAt).y += 60; column.scale.set(w, 120, w); column.material.opacity = Math.max(0, 1 - b / 1.4) ** 2 * 0.1;
    }
    if (self.mode === 'fly' || self.mode === 'launch' || (self.mode === 'scene' && self.act.feet > 0.5)) { // suara dorong menyala selama terbang
      if (boosters && !thrustLoop) thrustLoop = onCue('thrust');
    } else if (thrustLoop) { thrustLoop.stop?.(1.2); thrustLoop = null; }
    // kamera menatap titik berat badan, sedikit tertinggal
    if (self.ride) P.copy(self.ride.focus); else if (self.mode === 'scene' && self.act.fokus) P.copy(self.act.fokus);
    else if (self.mode === 'stand') P.set(self.x, self.y + rise + 9.8 * size, self.z); // di tanah kamera tenang, tidak ikut naik-turun langkah atau kuda-kuda
    else { pelvisBone.getWorldPosition(P); chestBone.getWorldPosition(V); P.lerp(V, 0.5); }
    if (self.rush || self.focus.distanceToSquared(P) > 3600) self.focus.copy(P); /* super dash: kamera harus tepat di badan */ else self.focus.lerp(P, 1 - Math.exp(-(self.mode === 'rag' ? 7 : 13) * dt));
    updateBursts(time);
    sparks.update(time); smoke.update(time);
  };
  // pemanasan: unggah tekstur satu per frame dan kompilasi shader tanpa menahan frame, supaya pemakaian pertama tidak lag
  self.warm = async (renderer, scene, camera, kabar) => {
    const frame = () => new Promise(r => requestAnimationFrame(r)), tex = new Set();
    scene.traverse(o => { if (o.material) for (const m of [o.material].flat()) for (const k in m) if (m[k]?.isTexture) tex.add(m[k]); }); // semua tekstur scene (Zeus, patung, karakter): unggah pertama tidak terjadi di tengah permainan
    await Promise.all([...tex].map(t => t.image?.decode?.().catch(() => {}))); // gambar diurai di latar, bukan saat diunggah ke kartu grafis
    let lalu = performance.now(); for (const t of tex) if (renderer.properties.get(t).__version !== t.version) { renderer.initTexture(t); if (performance.now() - lalu > 60) { await frame(); lalu = performance.now(); } } // yang sudah terunggah dilewati
    await frame();
    if (self.mode !== 'hidden') return;
    const parts = [root, ...nozzles.map(n => n.flame), fireball, ring, column, ...bursts.map(b => b.group)], was = parts.map(p => p.visible);
    root.position.y = -3000;
    parts.forEach(p => { p.visible = true; });
    // semua efek skill (aura SSB, sinar kamehameha, dsb.) ikut dikompilasi sekarang: tanpa ini pemakaian pertama tersendat dan layar berkedip hitam.
    // compileAsync mengumpulkan materialnya seketika, jadi visibilitas boleh langsung dikembalikan sebelum frame berikutnya
    const hidden = [], culled = [], show = on => { for (const o of hidden) o.visible = on; for (const o of culled) o.frustumCulled = !on; }; scene.traverse(o => { if (!o.visible) hidden.push(o); if (o.frustumCulled) culled.push(o); if (o.isSkinnedMesh && o.castShadow) o.customDepthMaterial ??= new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); /* bahan bayangan bawaan dipakai bersama dan variannya tergantung urutan gambar: bisa terkompilasi di tengah jurus */ }); show(true); // yang di luar pandangan juga digambar
    const spares = self.spares ?? [], swap = i => { for (const s of spares) s[0].material = s[i]; }; // bahan yang baru dipasang di tengah jurus (api Biju Mode)
    const siap = keTarget(renderer, () => { const L = [renderer.compileAsync(scene, camera)]; if (spares.length) { swap(2); L.push(renderer.compileAsync(scene, camera)); swap(1); } return L; });
    show(false);
    const P = renderer.info.programs, hitung = setInterval(() => kabar?.(.6 * P.filter(p => p.isReady()).length / P.length), 250); await Promise.all(siap); clearInterval(hitung);
    // gambar sungguhan ke target 1x1: shader peta bayangan (mis. Zeus berangka) hanya terkompilasi saat benar-benar digambar
    for (const i of spares.length ? [2, 1] : [1]) { swap(i); await gambarBertahap(renderer, scene, camera, show, k => kabar?.(.6 + .4 * k)); }
    lalu = performance.now(); for (const p of [...renderer.info.programs]) { p.getUniforms(); if (performance.now() - lalu > 40) { await frame(); lalu = performance.now(); } } // shader yang belum sempat digambar diperiksa sekarang: pemeriksaan pertama menahan gambar 30-110 ms
    await frame(); await frame(); // dua frame sungguhan: kompilasi shader bayangan dan unggah geometri terjadi sekarang, bukan saat dipakai
    if (self.mode === 'hidden') parts.forEach((p, i) => { p.visible = was[i]; });
  };
  return self;
}
