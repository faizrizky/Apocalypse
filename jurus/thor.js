// Thor: palu yang bisa diputar, dilempar, dan dipanggil, plus dua skill dari video referensi "The Avengers needed help with Doom".
//   Ctrl+1 lempar palu (video 21,4-29,6): palu diputar memegang talinya -> badan menyerong, langkah kiri, lempar -> kamera ikut di belakang
//          palu -> kena sasaran, berbalik -> tangan kanan terangkat terbuka, palu kembali ke tangan -> ayunan meredam sampai berlutut
//   Ctrl+2 petir: palu diputar sebentar -> dilempar lurus ke atas -> Thor melompat menyusul, menangkapnya di puncak -> petir masuk ke palu
//          -> menukik dan memukul tanah -> listrik menjalar di tanah
import { SOON } from '../daring/pvp.js';
import * as THREE from 'three';
import { pose, blend, clip, C, ANKLE } from '../tokoh/rig.js';
import { makeParticles } from '../inti/fx.js';
import { jagged, ribbon, makeBoltMesh } from '../inti/lightning.js';
import { SCARS, syncScars } from '../inti/world.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const UP = new THREE.Vector3(0, 1, 0);

// ---- palu ----
// di ruang gagangnya: gagang sepanjang +y (kepala di y 0,22..0,44), balok kepala memanjang di z, tali sampai y -0,44
export const GRIP = -0.1, STRAP = -0.4, HEAD = 0.33, FACE = 0.44;
const TRAIL = 26;
const GOLD = new THREE.Color(0.93, 0.47, 0.05); // warna petir mode All Father, relatif terhadap kanal biru petir biasa

export function makeHammer(bone, scene) {
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), P0 = new THREE.Vector3();
  const pos = new Float32Array(TRAIL * 2 * 3), col = new Float32Array(TRAIL * 2 * 3), index = [];
  for (let i = 0; i < TRAIL - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(index);
  const trail = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  trail.frustumCulled = false; trail.visible = false; trail.layers.set(1); scene.add(trail);
  const past = []; // jejak sapuan: [titik dalam, titik luar, umur]
  const self = { bone, away: false, charge: 0, /* 0..1 tenaga All Father di palu: aura dan listriknya digambar mjolnir.js */ theta: 0, speed: 0, grip: GRIP, dir: new THREE.Vector3(0, 1, 0), head: new THREE.Vector3(), scale: 1, gold: 0 };
  // satu sumber warna untuk semua petir Thor: biru biasa, atau kuning selama All Father (gold 0..1)
  const g0 = new THREE.Color(); self.paint = (color, r, g, b) => color.setRGB(r, g, b).lerp(g0.copy(GOLD).multiplyScalar(b), self.gold);
  // klip diam memiringkan gagang dan kepala terhadap tulang induknya: kerangka palu diambil dari tulang gagang, sisi kepala dari kedua ujung balok
  const part = key => { let found = null; bone.traverse(o => { if (!found && o.name.startsWith(key)) found = o; }); return found; };
  const handle = part('Weapon_Hammer'), faceA = part('Hammer2'), faceB = part('Hammer3'), O = new THREE.Matrix4(), W = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3();
  self.marks = [faceA, faceB, handle];
  const frame = () => { // kerangka palu (y = gagang ke kepala, z = panjang balok) di ruang `bone`
    W.copy(bone.matrixWorld).invert();
    A.setFromMatrixPosition(faceA.matrixWorld).applyMatrix4(W); B.setFromMatrixPosition(faceB.matrixWorld).applyMatrix4(W);
    O.multiplyMatrices(W, handle.matrixWorld); O.extractBasis(X, Y, Z); Y.normalize();
    Z.copy(B).sub(A).addScaledVector(Y, -Y.dot(Z.copy(B).sub(A))).normalize(); X.crossVectors(Y, Z);
    A.setFromMatrixPosition(O); return O.makeBasis(X, Y, Z).setPosition(A);
  };
  // ease(): panggil saat sumber arah palu berganti (selesai diputar, baru tertangkap), supaya arahnya tidak meloncat
  const last = { q: new THREE.Quaternion(), grip: null }, Q1 = new THREE.Quaternion(); let spun = false, whirling = false, soft = 0, softAge = 9, softLen = 0.2;
  self.ease = (length = 0.2) => { softAge = 0; softLen = length; soft = 1; };
  self.tick = dt => { softAge += dt; soft = 1 - smoothstep(softAge, 0, softLen); }; // sekali per frame, sebelum place
  // letakkan palu: titik genggam (y = grip di ruang palu) di `at`, gagang->kepala searah dir, balok kepala searah side; k = pembauran dari posisi bawaan di tangan
  self.place = (at, dir, side, grip = GRIP, k = 1) => {
    bone.parent.updateWorldMatrix(true, false); bone.updateMatrixWorld(true);
    self.scale = S.setFromMatrixScale(bone.matrixWorld).x; frame();
    W.copy(bone.matrixWorld).multiply(O).decompose(P0, Q0, S);
    if (spun && !whirling) { spun = false; self.ease(); }
    Y.copy(dir).normalize(); Z.copy(side).addScaledVector(Y, -side.dot(Y)).normalize(); X.crossVectors(Y, Z);
    Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); P.copy(at).addScaledVector(Y, -grip * S.x);
    if (soft > 0 && last.grip !== null) { Q1.setFromRotationMatrix(M.makeBasis(X, Y, Z)); Q.slerpQuaternions(last.q, Q1, 1 - soft); P.copy(at).addScaledVector(Y.set(0, 1, 0).applyQuaternion(Q), -grip * S.x); } // sumber arah baru saja berganti: berputar dari arah terakhir, engselnya tetap di tangan
    last.q.copy(Q); last.grip = grip;
    if (k < 1) { P.lerpVectors(P0, P, k); Q.copy(Q0.slerp(Q, k)); }
    bone.matrix.compose(P, Q, S).multiply(O.invert()).premultiply(M.copy(bone.parent.matrixWorld).invert()).decompose(bone.position, bone.quaternion, bone.scale);
    bone.updateMatrixWorld(true);
    self.dir.copy(Y.set(0, 1, 0).applyQuaternion(Q)); self.head.copy(P).addScaledVector(self.dir, HEAD * S.x);
  };
  // putar di bidang depan badan (video 21,5-23,4: bawah -> sisi kanan -> atas -> melintas depan dada), tangan memegang tali
  self.whirl = (dt, speed, heading, palm, k = 1) => {
    const F = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)), L = new THREE.Vector3(F.z, 0, -F.x), steps = 5;
    if (speed > 2) self.sfx?.use('spin', 0.35 + 0.6 * Math.min(1, speed / 19)); // makin cepat makin keras
    self.speed = speed; self.grip = approach(self.grip, STRAP, 7, dt);
    for (let i = 1; i <= steps; i++) {
      self.theta += speed * dt / steps;
      const s = Math.sin(self.theta), c = Math.cos(self.theta);
      V.copy(UP).multiplyScalar(c).addScaledVector(L, s).addScaledVector(F, 0.16 * s); // sisi dalam sedikit condong ke depan supaya tidak menembus badan
      P0.copy(UP).multiplyScalar(-s).addScaledVector(L, c);
      if (i === steps) { whirling = true; self.place(palm, V, P0, self.grip, k); whirling = false; spun = true; }
      else if (speed > 5) mark(V.normalize(), palm);
    }
    if (speed > 5) mark(self.dir, palm);
  };
  const mark = (dir, at) => push(at.clone().addScaledVector(dir, (0.16 - self.grip) * self.scale), at.clone().addScaledVector(dir, (FACE - self.grip) * self.scale));
  const push = (a, b) => { past.unshift([a, b, 0]); if (past.length > TRAIL) past.pop(); };
  self.streak = (width = 0.14) => push(self.head.clone().addScaledVector(UP, -width * self.scale), self.head.clone().addScaledVector(UP, width * self.scale));
  self.trail = (dt, color = [0.1, 0.125, 0.16], life = 0.12) => {
    for (const p of past) p[2] += dt;
    while (past.length && past.at(-1)[2] > life) past.pop();
    trail.visible = past.length > 2;
    if (!trail.visible) return;
    const c3 = self.paint(new THREE.Color(), ...color).toArray();
    for (let i = 0; i < TRAIL; i++) {
      const p = past[Math.min(i, past.length - 1)], f = i < past.length ? (1 - p[2] / life) ** 1.5 : 0;
      p[0].toArray(pos, i * 6); p[1].toArray(pos, i * 6 + 3);
      for (let k = 0; k < 3; k++) { col[i * 6 + k] = c3[k] * f * 0.35; col[i * 6 + 3 + k] = c3[k] * f; }
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  };
  self.locate = () => self.head.setFromMatrixPosition(faceA.matrixWorld).add(B.setFromMatrixPosition(faceB.matrixWorld)).multiplyScalar(0.5); // kepala palu saat dipegang biasa (tanpa place)
  self.cut = () => { past.length = 0; };
  // listrik selama palu diputar: busur mengikuti sapuan kepala palu, kilatan di kepala, gagang, dan sesekali menyambar tanah. camera/heightAt/audio diisi skill
  const arcs = makeBoltMesh(scene, [4, 7, 14]); let arcDue = 0;
  self.zap = (dt, k) => {
    if (!(k > 0.02) || !self.camera) { arcs.visible = false; return; }
    if ((arcDue -= dt) > 0) return;
    arcDue = 0.04; const out = [], r = self.scale, cam = self.camera, sweep = past.filter((_, i) => i % 5 === 0).map(p => p[1]);
    crackle(out, self.head, r * 0.5, 2 + Math.round(4 * k), r * 0.008, cam);
    for (let i = 0; i < sweep.length - 1; i++) for (let n = 0; n < 2; n++) ribbon(jagged(sweep[i], sweep[i + 1], r * 0.16, 3), r * 0.012 * k, cam, out);
    ribbon(jagged(self.head.clone(), self.head.clone().addScaledVector(self.dir, (self.grip - HEAD) * r), r * 0.1, 4), r * 0.006, cam, out);
    if (Math.random() < 0.45 * k) { const g = self.head.clone().add(V.set(rnd(-1, 1), 0, rnd(-1, 1)).multiplyScalar(r * 1.3)); g.y = self.heightAt(g.x, g.z); if (self.head.y - g.y < 5 * r) ribbon(jagged(self.head.clone(), g, r * 0.3, 5), r * 0.01, cam, out); }
    self.paint(arcs.material.color, 4, 7, 14); arcs.set(out);
  };
  self.clear = () => { arcs.visible = false; past.length = 0; trail.visible = false; self.grip = GRIP; };
  return self;
}

// ---- pose memutar palu: lengan kanan terentang ke samping setinggi bahu, lutut sedikit menekuk, tangan kiri siaga di depan ----
export const SPIN = pose({ hy: -5.5, hz: 1, bp: 0.1, by: 0.1, sp: 0.08, sr: 0.06, np: -0.06, R: { cu: 0.18, u: [0.8, -0.34, 0.5], f: [0.72, 0.28, 0.63], curl: 1.35, a: [9, ANKLE, -5], kn: 0.25, ty: 0.35 }, L: { u: [0.52, -0.82, 0.2], f: [0.3, -0.2, 0.93], curl: 0.45, a: [8, ANKLE, 7], kn: 0.2 } });
// tangan ikut membuat lingkaran kecil berlawanan dengan kepala palu, bahu dan pinggul ikut terayun
export const spinWobble = (out, theta, k) => {
  const s = Math.sin(theta) * k, c = Math.cos(theta) * k;
  out[C.fyR] -= 0.16 * c; out[C.fxR] += 0.14 * s; out[C.uyR] -= 0.06 * c; out[C.cuR] += 0.06 * c;
  out[C.hy] -= 0.5 * c; out[C.sr] -= 0.035 * s; out[C.sy] += 0.04 * s; out[C.hx] += 0.5 * s;
};
const STAND = pose();
const flying = { air: 1 };

// ---- skill 1: lempar Mjolnir ----
const THROW = { spin: 0.3, wind: 1.95, release: 2.35, hit: 3.85, call: 5.4, catch: 6.75, down: 7.35, done: 8.8 };
export const WINDUP = pose({ hy: -4, hz: -3, bp: -0.04, by: -0.5, sp: 0, sy: -0.5, sr: -0.1, ny: 0.8, R: { cu: 0.2, u: [0.62, 0.12, -0.78], f: [0.35, 0.5, -0.8], curl: 1.35, a: [8, ANKLE, -9], kn: 0.3, ty: 0.7 }, L: { u: [0.4, -0.12, 0.9], f: [0.1, 0.02, 1], curl: 0.1, a: [6, 17, 8], tp: 0.1, kn: 0.15 } });
export const RELEASE = pose({ hy: -9.5, hz: 5, bp: 0.3, by: 0.32, sp: 0.2, sy: 0.5, np: -0.3, ny: -0.5, R: { cu: 0.15, cf: 0.4, u: [0.22, 0.12, 0.97], f: [0.05, 0.02, 1], curl: 0.1, a: [7.5, 8.4, -17], tp: 0.75, kn: 0.2 }, L: { u: [0.7, -0.55, -0.45], f: [0.55, -0.6, -0.55], curl: 0.8, a: [7, ANKLE, 15], kn: 0.25 } });
export const FOLLOW = pose({ hy: -10.5, hz: 6, bp: 0.42, by: 0.4, sp: 0.35, sy: 0.6, np: -0.45, ny: -0.6, R: { cf: 0.4, u: [-0.1, -0.5, 0.86], f: [-0.6, -0.62, 0.5], curl: 0.3, a: [7.5, 8.8, -16], tp: 0.8, kn: 0.2 }, L: { u: [0.75, -0.4, -0.52], f: [0.6, -0.4, -0.7], curl: 0.8, a: [7, ANKLE, 15], kn: 0.25 } });
const CALL = pose({ hy: -4, bp: 0.02, by: -0.12, sp: 0.02, sy: -0.12, np: -0.12, ny: 0.2, R: { cu: 0.25, u: [0.72, -0.02, 0.62], f: [0.2, 0.93, 0.32], curl: -0.05, a: [9, ANKLE, -6], kn: 0.25, ty: 0.4 }, L: { u: [0.5, -0.85, 0.05], f: [0.4, -0.85, 0.3], curl: 0.3, a: [8.5, ANKLE, 7], kn: 0.2 } });
const CATCH = pose({ hy: -3, hz: -3, bp: -0.14, by: -0.1, sp: -0.1, sy: -0.15, np: 0, ny: 0.15, R: { cu: 0.45, u: [0.36, 0.88, 0.1], f: [0.1, 0.98, -0.05], curl: 1.35, a: [8.5, ANKLE, -9], kn: 0.25, ty: 0.4 }, L: { u: [0.7, -0.68, 0.1], f: [0.6, -0.7, 0.35], curl: 0.6, a: [8, 12, 9], tp: 0, kn: 0.15 } });
const SINK = pose({ hy: -9, hz: 2, bp: 0.16, sp: 0.16, sy: -0.1, np: -0.1, R: { cu: 0.2, u: [0.68, -0.55, 0.28], f: [0.2, 0.55, 0.8], curl: 1.35, a: [7, 7.5, -13], tp: 0.5, kn: 0.15 }, L: { u: [0.86, -0.36, -0.2], f: [0.8, -0.42, 0.1], curl: 0.3, a: [7.5, ANKLE, 13], kn: 0.2 } });
// berlutut: lutut kanan di tanah di bawah pinggul, jari kaki belakang menapak; kaki kiri rata di depan dengan betis tegak
const KNEEL = pose({ hy: -15.8, hz: 0, bp: 0.22, sp: 0.3, sy: -0.12, np: 0, R: { cu: 0.1, u: [0.6, -0.74, 0.3], f: [0.18, 0.28, 0.94], curl: 1.35, a: [6, 10, -12], tp: 1.05, kn: 0.08 }, L: { u: [0.85, -0.42, -0.25], f: [0.82, -0.5, -0.1], curl: 0.25, a: [8, ANKLE, 15], kn: 0.18 } });

// ---- skill 2: petir ----
const BOLT = { windup: 0.8, toss: 1.0, leap: 1.36, catch: 2.2, strike: 2.3, wind: 2.72, dive: 2.9, slam: 3.4, calm: 4.9, done: 6.2 };
const HEIGHT = 7; // tinggi lompatan dalam tinggi badan
const TOSS_DIP = pose({ hy: -8, hz: 0, bp: 0.25, by: -0.1, sp: 0.28, np: -0.45, R: { u: [0.5, -0.82, 0.12], f: [0.3, -0.9, 0.3], curl: 1.35, a: [9, ANKLE, -4], kn: 0.25, ty: 0.3 }, L: { u: [0.6, -0.72, 0.3], f: [0.3, -0.35, 0.88], curl: 0.6, a: [8, ANKLE, 6], kn: 0.2 } });
const TOSS_UP = pose({ hy: 0.5, bp: -0.06, sp: -0.18, sr: 0.08, np: -0.6, R: { cu: 0.65, u: [0.16, 0.98, 0.1], f: [0.04, 1, 0.06], curl: 0, a: [8, 8, -4], tp: 0.4, kn: 0.15, ty: 0.25 }, L: { u: [0.66, -0.74, -0.1], f: [0.55, -0.75, 0.3], curl: 0.5, a: [7.5, ANKLE, 5], kn: 0.1 } });
const PUSH = pose({ hy: 2, hz: 1, bp: 0.08, sp: -0.12, np: -0.5, R: { cu: 0.4, u: [0.34, 0.6, 0.72], f: [0.14, 0.85, 0.5], curl: 0.1, a: [6, 10.5, -3], tp: 0.9, kn: 0.1 }, L: { cu: 0.2, u: [0.45, 0.1, 0.88], f: [0.2, 0.6, 0.76], curl: 0.5, a: [6, 10.5, -1], tp: 0.9, kn: 0.1 } });
const SQUAT = pose({ hy: -12, hz: -1, bp: 0.45, sp: 0.36, np: -0.95, R: { u: [0.5, -0.42, -0.75], f: [0.3, -0.3, -0.9], curl: 0.6, a: [7, ANKLE, 3], kn: 0.3 }, L: { u: [0.5, -0.42, -0.75], f: [0.3, -0.3, -0.9], curl: 0.8, a: [7, ANKLE, -1], kn: 0.3 } });
const LEAP = pose({ ...flying, bp: 0.12, sp: -0.16, np: -0.35, R: { cu: 0.4, u: [0.3, 0.75, 0.58], f: [0.12, 0.9, 0.42], curl: 0.1, a: [4.5, 5.6, -5], tp: 1.15 }, L: { u: [0.62, -0.66, -0.42], f: [0.5, -0.7, -0.3], curl: 0.8, a: [5.5, 20, 5], tp: 0.6, kn: 0.2 } });
const REACH = pose({ ...flying, bp: 0, sp: -0.16, sr: 0.08, np: -0.5, R: { cu: 0.6, u: [0.16, 0.98, 0.08], f: [0.04, 1, 0.04], curl: -0.1, a: [4.5, 5.8, -2], tp: 1 }, L: { u: [0.86, -0.38, 0.1], f: [0.8, -0.3, 0.35], curl: 0.2, a: [5, 10, -5], tp: 0.95, kn: 0.12 } });
const GRAB = pose({ ...flying, bp: -0.04, sp: -0.12, sr: 0.12, np: -0.45, R: { cu: 0.65, u: [0.14, 0.98, 0.1], f: [0.02, 1, 0.05], curl: 1.35, a: [5, 7, -4], tp: 1, kn: 0.1 }, L: { u: [0.82, -0.2, -0.3], f: [0.75, 0.15, 0.2], curl: 0.4, a: [5.5, 18, 3], tp: 0.8, kn: 0.2 } });
const ARCH = pose({ ...flying, hy: 0, bp: -0.16, sp: -0.4, np: -0.55, R: { cu: 0.6, u: [0.18, 0.96, -0.05], f: [-0.06, 0.99, -0.1], curl: 1.35, a: [7, 6.4, -4], tp: 1.05, kn: 0.2 }, L: { cu: 0.55, u: [0.24, 0.94, 0.05], f: [-0.5, 0.84, -0.05], curl: 1.3, a: [7, 8, -6], tp: 1.05, kn: 0.2 } });
const COCK = pose({ ...flying, bp: -0.1, sp: -0.5, np: -0.3, R: { cu: 0.5, u: [0.24, 0.86, -0.45], f: [-0.05, 0.4, -0.92], curl: 1.35, a: [6, 19, -13], tp: 1.1, kn: 0.25 }, L: { cu: 0.5, u: [0.28, 0.86, -0.4], f: [-0.45, 0.4, -0.8], curl: 1.3, a: [6, 22, -10], tp: 1.1, kn: 0.25 } });
const DIVE = pose({ ...flying, bp: 0.62, sp: 0.35, np: -0.5, R: { cf: 0.4, u: [0.1, 0.35, 0.93], f: [-0.04, -0.12, 0.99], curl: 1.35, a: [6, 14, -8], tp: 0.9, kn: 0.25 }, L: { cf: 0.4, u: [0.14, 0.3, 0.94], f: [-0.5, -0.1, 0.86], curl: 1.3, a: [6.5, 18, 6], tp: 0.5, kn: 0.25 } });
const SLAM = pose({ hy: -14.8, hz: 0, bp: 0.5, sp: 0.5, np: -0.15, R: { cf: 0.2, u: [0.24, -0.62, 0.75], f: [-0.05, -0.62, 0.78], curl: 1.35, a: [6, 10, -12], tp: 1.05, kn: 0.08 }, L: { u: [0.66, -0.7, 0.25], f: [0.3, -0.72, 0.62], curl: 0.9, a: [8, ANKLE, 15], kn: 0.18 } });
const RISING = pose({ hy: -9, bp: 0.2, sp: 0.28, np: -0.1, R: { u: [0.4, -0.9, 0.15], f: [0.15, -0.86, 0.48], curl: 1.35, a: [7, ANKLE, -7], tp: 0.25 }, L: { u: [0.38, -0.92, 0.05], f: [0.15, -0.9, 0.4], curl: 1, a: [7.5, ANKLE, 6] } });
const AIR_LEGS = pose({ air: 1, R: { a: [5.5, 7, 0], tp: 0.8, kn: 0.15 }, L: { a: [6, 10, -4], tp: 0.9, kn: 0.15 } }), LEGS = ['ax', 'ay', 'az', 'tp', 'ty', 'kn'].flatMap(k => [C[k + 'R'], C[k + 'L']]);

// bagian yang sama untuk kedua skill: masuk-keluar pose, arah badan, suara, layar, kilatan listrik
export function base(host, world, key, done) {
  const { scene, camera } = world, hammer = host.hammer;
  const self = { key, busy: false, reach: null, phase: 'idle', rise: 0, stiff: 1, t: 0, enter: 0, done };
  const start = pose(), tmp = pose();
  self.F = new THREE.Vector3(); self.L = new THREE.Vector3(); self.palm = new THREE.Vector3(); self.feet = new THREE.Vector3();
  self.h = host.hip * host.scale * 1.65; // tinggi badan (m)
  self.air = false;
  self.begin = () => {
    if (hammer?.away) { hammer.recall(); return false; } // palu masih di luar: dipanggil dulu
    if (self.phase !== 'idle' || !host.active || host.skill?.busy || (host.mode !== 'stand' && host.mode !== 'fly')) return false;
    voices = []; world.audio()?.dim(0.4); self.phase = 'on'; self.t = 0; self.busy = true; self.air = host.mode === 'fly'; self.fresh = true; hammer?.clear();
    return true;
  };
  self.press = () => self.start(); self.release = () => {}; self.space = () => {};
  if (hammer) { hammer.camera = camera; hammer.heightAt = world.heightAt; }
  let voices = [];
  self.sound = (name, o) => { const v = world.audio()?.play(name, o); if (v) voices.push(v); };
  // tiga rekaman guntur: peal = gemuruh bergulung (alas), clap = sambaran tajam, bigThunder = ledakan panjang. offset melewati hening di awal rekaman
  self.peal = (length, volume = 1.5) => self.sound('peal', { offset: 0.35, length, volume });
  self.clap = (volume = 0.7, rate = 1, length) => { host.strikes.hush(); self.sound('clap', { offset: 0.5, volume, rate, length }); };
  self.boom = (volume = 0.9, length = 7) => { host.strikes.hush(); self.sound('bigThunder', { offset: 0.08, volume, length }); };
  self.whoosh = v => world.audio()?.whoosh(v);
  self.puff = (n, speed) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = rnd(0.2, 1) * speed; world.dust.emit(new THREE.Vector3(self.feet.x, self.feet.y + 0.1, self.feet.z), new THREE.Vector3(Math.cos(a) * s, rnd(0.2, 1.4), Math.sin(a) * s), rnd(0.6, 1.4), rnd(0.3, 0.9), 0.35, self.feet.y); } };
  self.finish = () => {
    if (self.phase === 'idle') return;
    world.audio()?.dim(1); self.phase = 'idle'; self.rise = 0; self.reach = null; self.stiff = 1; host.flare.k = 0; hammer?.clear();
    Object.assign(world.screen, { chroma: 0, vignette: 0, lines: 0, dim: 0 }); world.screen.wave.w = 0;
  };
  self.cancel = () => { if (self.phase === 'idle') return; voices.forEach(v => v.stop(0.7)); self.finish(); self.stopped?.(); };
  self.kill = () => { self.cancel(); self.enter = 0; self.busy = false; };
  // pose: kunci-kunci waktu; keluar dibaurkan ke pose berdiri/terbang
  self.drive = (want, keys, dt, air) => {
    const on = self.phase === 'on';
    if (self.fresh) { start.set(want); self.fresh = false; }
    self.enter = approach(self.enter, on ? 1 : 0, on ? 14 : 5, dt);
    self.busy = on || self.enter > 0.08;
    if (self.enter < 0.001) return null;
    clip([[0, start], ...keys], on ? self.t : self.done, tmp);
    if (air) { for (const i of LEGS) tmp[i] = AIR_LEGS[i]; tmp[C.air] = 1; tmp[C.hy] *= 0.2; }
    return tmp;
  };
  self.resume = () => { self.t = 0; start.set(tmp); }; // jurus diulang tanpa jeda: gerakannya melanjutkan pose terakhir, bukan dari pose berdiri
  self.frameOf = () => {
    self.F.set(Math.sin(host.heading), 0, Math.cos(host.heading)); self.L.set(self.F.z, 0, -self.F.x);
    host.root.getWorldPosition(self.feet); host.rig.palm(host.rig.R, self.palm);
    if (self.phase === 'on' && (!host.active || host.mode === 'rag' || host.mode === 'hidden')) self.cancel();
  };
  // kamera: id = nama potongan gambar; perpindahan antar-id dihaluskan host.director
  self.shot = (pos, look, fov, id) => { host.director.shot(key.code + id, look); pos.y = Math.max(pos.y, world.heightAt(pos.x, pos.z) + 0.25); camera.position.copy(pos); camera.lookAt(look); camera.fov = fov; };
  self.scene = scene;
  return self;
}

// kilat-kilat kecil di sekitar satu titik
export const crackle = (out, at, radius, count, width, camera) => {
  for (let i = 0; i < count; i++) {
    const a = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), b = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
    ribbon(jagged(a.multiplyScalar(radius * rnd(0.1, 0.4)).add(at), b.multiplyScalar(radius * rnd(0.6, 1.3)).add(at), radius * 0.35, 4), width, camera, out);
  }
};

// perpindahan kamera skill: mengitari badan (sudut, jarak, tinggi) dari gambar terakhir ke gambar baru, jadi tidak meloncat dan tidak menembus Thor
export function makeDirector(host, world) {
  const { camera } = world, look = new THREE.Vector3(), last = new THREE.Vector3(), lastLook = new THREE.Vector3(), off = new THREE.Vector3(), offLook = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion();
  const polar = (p, out) => { const x = p.x - host.focus.x, z = p.z - host.focus.z; return out.set(Math.atan2(x, z), Math.hypot(x, z), p.y - host.focus.y); };
  let id = null, was = null, age = 9, length = 1, fov = 60, offFov = 0;
  return {
    get id() { return was; }, // gambar yang sedang tampil, null = kamera permainan
    shot(name, at) { id = name; look.copy(at); },
    frame(dt) { // setelah kamera permainan dan kamera skill dipasang
      if (id === null) look.copy(camera.getWorldDirection(V)).multiplyScalar(camera.position.distanceTo(host.focus)).add(camera.position);
      if (id !== was) {
        length = /!$/.test(id ?? '') || /!$/.test(was ?? '') ? 1e-3 : was === null ? 0.8 : id === null ? 1 : /back$/.test(id) ? 1.1 : 0.4; age = 0; was = id; // id berakhiran ! = potong langsung (gambar jauh dari badan: tanpa ayunan memutar)
        polar(last, off).sub(polar(camera.position, V)); off.x = Math.atan2(Math.sin(off.x), Math.cos(off.x)); offLook.copy(lastLook).sub(look); offFov = id === null ? 0 : fov - camera.fov; // kembali ke permainan: fov-nya sudah mengejar sendiri
      } else age += dt;
      if (age < length) {
        const u = age / length, k = 1 - u * u * u * (u * (6 * u - 15) + 10); Q.copy(camera.quaternion);
        polar(camera.position, V).addScaledVector(off, k);
        camera.position.set(host.focus.x + Math.sin(V.x) * V.y, host.focus.y + V.z, host.focus.z + Math.cos(V.x) * V.y);
        camera.position.y = Math.max(camera.position.y, world.heightAt(camera.position.x, camera.position.z) + 0.25);
        camera.lookAt(V.copy(look).addScaledVector(offLook, k)); camera.quaternion.slerp(Q, 1 - k); camera.fov += offFov * k;
      }
      last.copy(camera.position); lastLook.copy(look); if (age < length) lastLook.copy(V); fov = camera.fov; id = null;
    }
  };
}

// ---- sambaran petir besar dari langit, dipakai skill 1 dan 2 ----
// add({ x, z, power, delay, life, loud }) menyambar tanah atau atap; add({ to }) menyambar titik yang bergerak (palu)
function makeStrikes(host, world) {
  const { camera, dust, weapons } = world, hammer = host.hammer, h = host.hip * host.scale * 1.65;
  const bolts = makeBoltMesh(world.scene, [0, 0, 0]), sparks = makeParticles({ max: 1200, color: 0xcfe4ff, drag: 0.7, gravity: -9, fire: true });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 128).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  ring.visible = false; ring.frustumCulled = false; ring.layers.set(1); world.scene.add(ring, sparks.mesh);
  const P = new THREE.Vector3(), V = new THREE.Vector3(); let list = [], due = 0, ringAge = 9, clapAge = 9;
  const self = {};
  const push = s => list.push({ power: 1, life: 0.42, ...s, age: -(s.delay ?? 0), lit: false, lean: new THREE.Vector3(rnd(-7, 7) * h, 0, rnd(-7, 7) * h) });
  self.add = s => {
    if (hammer.gold < 0.5 || s.satellite || s.to) return push(s);
    // mode All Father: tiap sambaran serangan jauh lebih besar dan ditemani dua sambaran susulan
    push({ ...s, power: (s.power ?? 1) * 1.6, life: (s.life ?? 0.42) * 1.3 });
    for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, d = h * rnd(2, 6); push({ x: s.x + Math.cos(a) * d, z: s.z + Math.sin(a) * d, above: s.above, power: rnd(0.7, 1.2), delay: (s.delay ?? 0) + rnd(0.05, 0.3), mute: true, satellite: true, faint: s.faint }); }
  };
  const land = s => { // saat menyentuh tanah
    s.lit = true; const p = s.power;
    world.flash(Math.min(0.14, 0.07 * p) * (s.faint ? 0.15 : 1)); /* faint: sambaran beruntun, kilat layarnya tidak boleh menumpuk jadi kabut putih */ world.shake(0.9 * p);
    if (s.loud && clapAge > 0.6) { clapAge = 0; world.audio()?.play('clap', { offset: 0.5, volume: 0.26 * Math.min(p, 1.3), rate: rnd(0.85, 1.25), length: 2.6, wet: 0.2 }); } // sambaran susulan lebih pelan dan berjarak, supaya tidak bertumpuk jadi bising
    else if (!s.mute) world.audio()?.play('blast', { volume: 0.18 * p, rate: rnd(0.7, 1.3), wet: 0.4 });
    if (s.to) return;
    s.y ??= world.solid(s.x, s.z); // y diisi sendiri = sasaran di udara: meledak di sana, tanpa debu dan akar di tanah
    if (p >= 2) { ringAge = 0; ring.position.set(s.x, s.y + 0.2 * h, s.z); }
    if (s.air) return;
    for (let i = 0; i < 16 * p; i++) { const a = Math.random() * 6.28, v = rnd(3, 13) * p; dust.emit(P.set(s.x, s.y + 0.2, s.z), V.set(Math.cos(a) * v, rnd(1, 7), Math.sin(a) * v), rnd(0.6, 1.6), rnd(0.8, 2.4) * p, 0.4, s.y); }
    for (let i = 0; i < 26 * p; i++) { const a = Math.random() * 6.28, v = rnd(2, 12); sparks.emit(P.set(s.x, s.y + 0.2, s.z), V.set(Math.cos(a) * v, rnd(4, 17), Math.sin(a) * v), rnd(0.4, 1.3), rnd(0.06, 0.18), 1, s.y); }
    for (const b of weapons.barrels ?? []) if (!b.dead && !b.fuse && Math.hypot(b.x - s.x, b.z - s.z) < 6 * p) b.fuse = rnd(0.02, 0.2);
    if (p >= 1) world.blast?.(s.x, s.z, 60 * p, 0.8, s.y);
  };
  const draw = (out, s) => {
    const k = Math.sqrt(Math.max(0, 1 - s.age / s.life)) * rnd(0.55, 1), p = s.power * (s.to ? 0.5 : 1), end = s.to ? s.to.clone() : new THREE.Vector3(s.x, s.y, s.z), top = end.clone().add(s.lean); top.y = Math.max(end.y, s.above ?? -1e9) + 26 * h;
    const main = jagged(top, end, 3.2 * h, 6); ribbon(main, h * 0.085 * Math.min(p, 1.7) * k, camera, out);
    if (p > 0.9) ribbon(jagged(top.clone().addScaledVector(s.lean, 0.4), end.clone(), 4.5 * h, 6), h * 0.04 * p * k, camera, out);
    for (const i of [20, 30, 40, 48, 56]) if (Math.random() < 0.65) ribbon(jagged(main[i], main[i].clone().add(V.set(rnd(-1, 1), rnd(-0.8, -0.1), rnd(-1, 1)).multiplyScalar(5 * h)), 0.9 * h, 4), h * 0.022 * p * k, camera, out);
    if (s.to || s.air) return;
    for (let i = 0, n = Math.round(5 * p); i < n; i++) { // akar petir merambat di tanah dari titik sambaran
      let a = i / n * 6.28 + rnd(-0.4, 0.4), x = s.x, z = s.z; const step = h * rnd(0.35, 0.75) * Math.sqrt(p), pts = [end.clone()];
      for (let j = 0; j < 6; j++) { a += rnd(-0.6, 0.6); x += Math.cos(a) * step; z += Math.sin(a) * step; pts.push(new THREE.Vector3(x, world.heightAt(x, z) + 0.08 * h, z)); }
      ribbon(pts.flatMap((q, j) => j < 6 ? jagged(q, pts[j + 1], step * 0.2, 2).slice(0, -1) : [q]), h * 0.012 * Math.min(p, 1.3) * k, camera, out);
    }
  };
  self.update = (dt, time) => {
    hammer.paint(sparks.mesh.material.uniforms.color.value, 0.62, 0.78, 1); sparks.update(time); ringAge += dt; clapAge += dt;
    for (const s of list) { s.age += dt; if (!s.lit && s.age >= 0) land(s); }
    list = list.filter(s => s.age < s.life);
    ring.visible = ringAge < 1.1;
    if (ring.visible) { const r = ringAge / 1.1; ring.scale.setScalar(h * (0.5 + 17 * (1 - (1 - r) ** 3))); ring.material.opacity = (1 - r) ** 2; hammer.paint(ring.material.color, 1.6, 2.6, 5); }
    if (!list.some(s => s.lit)) { bolts.visible = false; return; }
    if ((due -= dt) > 0) return;
    due = list.some(s => s.to) ? 0 : 0.035; /* ujungnya di palu yang bergerak: gambar ulang tiap frame */ const out = []; for (const s of list) if (s.lit) draw(out, s);
    hammer.paint(bolts.material.color, 5, 8, 14); bolts.set(out);
  };
  self.hush = () => { clapAge = 0; }; // dentum utama baru berbunyi: sambaran susulan menunggu
  self.calm = () => { list = list.filter(s => s.lit); }; // skill dibatalkan: yang belum menyambar dibuang
  self.kill = () => { list = []; ringAge = 9; bolts.visible = ring.visible = false; sparks.update(1e9); };
  return self;
}

// ---- suara palu: satu rekaman Mjolnir berisi banyak gerakan. hit = [detik mulai, panjang, puncak setelah mulai]; loop = bagian yang diulang selama gerakannya berlangsung ----
const HITS = { grab: [0.95, 1.35, 0.4], toss: [4.25, 1.9, 0.25], arrive: [7.1, 2, 1.6], strike: [22.05, 3.2, 0.1], call: [31.1, 1.45, 1.1], smash: [32.95, 4, 0.1], ring: [46.1, 6, 0.1], zap: [40, 0.5, 0.1] };
const LOOPS = { spin: ['mjolnir', 9.85, 12.8], fly: ['mjolnir', 17.65, 21.05], idle: ['hum', 0, 2.4] };
const GAIN = { hit: 1.7, spin: 2.4, fly: 2.2, idle: 1 }; // palu harus menonjol di atas guntur dan ledakan
export function makeHammerSound(host, world) {
  const on = {}; let want = {};
  return {
    use(name, level) { want[name] = level; }, // dipanggil tiap frame selama gerakannya berlangsung; berhenti dipanggil = padam halus
    hit: (name, volume = 1) => world.audio()?.play('mjolnir', { offset: HITS[name][0], length: HITS[name][1], volume: volume * GAIN.hit }),
    lead: name => HITS[name][2], // putar sekian detik sebelum momennya supaya puncaknya jatuh tepat
    update() {
      for (const [name, [file, from, to]] of Object.entries(LOOPS)) {
        const v = (want[name] ?? 0) * GAIN[name], l = on[name];
        if (l?.ended) { on[name] = null; continue; }
        if (v && !l) { on[name] = world.audio()?.play(file, { offset: from, loop: true, loopStart: from, loopEnd: to, volume: 0.001 }); on[name]?.level(v); } // mulai dari senyap supaya masuknya halus
        else if (v) l.level(v); else if (l) { l.stop(0.5); on[name] = null; }
      }
      want = {};
    },
    kill() { for (const name in on) { on[name]?.stop(0.4); on[name] = null; } want = {}; }
  };
}

// mata menyala sewarna petirnya: bola mata memancar, ditambah pendar kecil di depan tiap mata
export function makeEyes(host, scene) {
  const ball = []; host.root.traverse(o => { if (o.isSkinnedMesh && !o.userData.aura && /eyes/i.test(o.material.name)) ball.push(o); });
  const head = host.rig.headBone, v = new THREE.Vector3(), tint = { value: new THREE.Color() }, k = { value: 0 };
  host.root.updateMatrixWorld(true);
  const sides = [-1, 1].map(() => ({ at: new THREE.Vector3(), n: 0 })), src = ball.find(o => /eyes_01/i.test(o.material.name)) ?? ball[0];
  src.skeleton.update(); const pos = src.geometry.attributes.position, center = host.root.getWorldPosition(new THREE.Vector3()).x;
  for (let i = 0; i < pos.count; i++) { src.getVertexPosition(i, v).applyMatrix4(src.matrixWorld); const s = sides[v.x > center ? 1 : 0]; s.at.add(v); s.n++; }
  const material = new THREE.ShaderMaterial({ uniforms: { tint, k }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 tint; uniform float k; varying vec2 p; void main(){ float r = length(p), a = exp(-r * r * 26.) * 1.6 + exp(-abs(p.y) * 26.) * exp(-abs(p.x) * 4.5) * .7; gl_FragColor = vec4(tint * a * k * (1. - smoothstep(.7, 1., r)), 1.); }' });
  for (const s of sides) { s.at.divideScalar(s.n); head.worldToLocal(s.at); s.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); s.m.visible = false; s.m.frustumCulled = false; s.m.layers.set(1); scene.add(s.m); }
  const h = host.hip * host.scale * 1.65, self = { want: 0 };
  // listrik yang keluar dari mata: melompat ke depan, lalu melengkung melewati pelipis ke belakang (jadi terlihat juga dari belakang). Arah disimpan di ruang kepala
  const toHead = d => d.transformDirection(head.matrixWorld.clone().invert()), fwd = toHead(new THREE.Vector3(0, 0, 1)), up = toHead(new THREE.Vector3(0, 1, 0)), F = new THREE.Vector3(), U = new THREE.Vector3(), O = new THREE.Vector3();
  sides.forEach((s, i) => { s.out = toHead(new THREE.Vector3(i ? 1 : -1, 0, 0)); s.on = 0; s.wait = 0; });
  const arcs = makeBoltMesh(scene, [0, 0, 0]); let due = 0, tick = 1, ticking = false;
  const bolt = (out, s, k, camera) => {
    const at = (f, o, u) => s.m.position.clone().addScaledVector(F, f * h).addScaledVector(O, o * h).addScaledVector(U, u * h), long = rnd(0.7, 1.2) * (0.75 + 0.6 * k);
    const path = new THREE.QuadraticBezierCurve3(at(0, 0, 0), at(0.07, 0.07 * long, rnd(0, 0.06)), at(rnd(-0.14, 0.03) * long, 0.16 * long, rnd(-0.02, 0.14) * long)).getPoints(5);
    ribbon(path.flatMap((p, i) => i < 5 ? jagged(p, path[i + 1], 0.022 * h, 2).slice(0, -1) : [p]), h * (0.0035 + 0.003 * k), camera, out);
  };
  self.update = (dt, camera, time) => {
    k.value = approach(k.value, host.active ? self.want : 0, 5, dt); self.want = 0; // tiap skill mengisi want lagi di frame berikutnya
    host.hammer.paint(tint.value, 0.35, 1.3, 5); const on = k.value > 0.02, idle = host.active && !host.skill?.busy && !host.hammer.away && host.mode !== 'rag';
    for (const o of ball) { o.material.emissive?.copy(tint.value); o.material.emissiveIntensity = k.value * 0.8; }
    for (const s of sides) {
      s.m.visible = on; if (!on) continue;
      head.localToWorld(s.m.position.copy(s.at)); v.copy(camera.position).sub(s.m.position).normalize(); s.m.position.addScaledVector(v, 0.02 * h); s.m.quaternion.copy(camera.quaternion);
      s.m.scale.setScalar(h * 0.034 * (1 + 0.15 * Math.sin(time * 31) + 0.1 * Math.random()));
      s.on -= dt; if (s.on < -s.wait) { s.on = rnd(0.12, 0.3); s.wait = rnd(0, 0.06); }
    }
    if ((tick -= dt) < -0.2) tick = rnd(0.3, 0.9); // saat diam hanya palunya yang memercik sesekali
    if (idle && host.mode === 'stand' && tick < 0 && !ticking && Math.random() < 0.5) host.hammer.sfx.hit('zap', 0.12); ticking = tick < 0; // sebagian percikan ikut terdengar
    const spark = idle && tick < 0; if (!on && !spark) { arcs.visible = false; return; }
    if ((due -= dt) > 0) return;
    due = 0.045; const out = []; F.copy(fwd).transformDirection(head.matrixWorld); U.copy(up).transformDirection(head.matrixWorld);
    if (on) for (const s of sides) if (s.on > 0) { O.copy(s.out).transformDirection(head.matrixWorld); for (let i = Math.ceil(3 * k.value); i > 0; i--) bolt(out, s, k.value, camera); }
    if (spark) crackle(out, host.hammer.locate(), h * 0.1, 1, h * 0.004, camera);
    if (out.length) { host.hammer.paint(arcs.material.color, 4, 7, 14); arcs.set(out); } else arcs.visible = false;
  };
  self.kill = () => { k.value = 0; arcs.visible = false; for (const s of sides) s.m.visible = false; for (const o of ball) o.material.emissiveIntensity = 0; };
  return self;
}

// bidikan (arah dari badan) tepat ke matahari yang masih utuh
export const towardSun = (world, dir) => world.sun.ready() && dir.dot(world.sun.dir) > 0.997 * dir.length(); // matahari di siang hari, bulan di malam hari (index.html, skyBody)

export function makeHammerThrow(host, world) {
  const { camera, heightAt, weapons } = world, hammer = host.hammer;
  const self = base(host, world, { code: 'Digit1', ctrl: true }, THROW.done), { h } = self;
  const arcs = makeBoltMesh(self.scene, [4, 7, 14]);
  const P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), target = new THREE.Vector3(), dir = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3(), side = new THREE.Vector3(), from = new THREE.Vector3(), vel = new THREE.Vector3(), seen = new THREE.Vector3();
  host.director = makeDirector(host, world); const strikes = host.strikes = makeStrikes(host, world); let sunward = false, curve = null, mid = 0.5, hit = false, arcDue = 0, spark = 0, stormDue = 0;
  self.start = () => {
    if (!self.begin()) return;
    hit = false; curve = null; spark = 0;
    self.sound('crackle', { volume: 1.6, rate: 1.2, loop: true, length: THROW.release }); self.peal(THROW.hit + 0.4);
  };
  self.stopped = () => { arcs.visible = false; strikes.calm(); };
  const kill = self.kill; self.kill = () => { kill(); strikes.kill(); };
  // sasaran = titik kursor saat tombol ditekan (sebelum kamera berpindah), dibatasi jaraknya
  self.clash = () => self.phase === 'on' && self.t > THROW.release - SOON && self.t < THROW.hit ? 'mjolnir' : null;
  const takeAim = () => {
    target.copy(host.target).sub(host.focus);
    if (target.lengthSq() < 1) target.copy(self.F).multiplyScalar(60);
    sunward = towardSun(world, target); target.setLength(clamp(target.length(), host.prey ? 0 : 26, 190 * world.reach())).add(host.focus);
    target.y = Math.max(target.y, heightAt(target.x, target.z) + h * 0.35);
  };
  const launch = () => { // lintasan: melengkung keluar, berputar di belakang sasaran, pulang lewat sisi lain
    from.copy(self.palm); dir.copy(target).sub(from);
    for (let i = 1, n = Math.ceil(dir.length() / 2); i <= n; i++) { P.copy(from).addScaledVector(dir, i / n); if (i > 2 && world.solid(P.x, P.z) > P.y) { sunward = false; target.copy(P); break; } } // gedung di jalur kena lebih dulu, palu tidak menembusnya
    dir.copy(target).sub(from); const d = dir.length(); dir.normalize(); side.crossVectors(dir, UP).normalize();
    const loop = Math.min(d * 0.1, 9), p = (k, s, u) => from.clone().addScaledVector(dir, d * k).addScaledVector(side, s).addScaledVector(UP, u);
    const points = [from.clone(), p(0.3, d * 0.05, d * 0.03), p(0.7, d * 0.04, d * 0.02), target.clone(), p(1, -loop * 0.6, loop * 0.5).addScaledVector(dir, loop), p(0.94, -loop * 1.5, loop * 0.8), p(0.5, -d * 0.07, d * 0.06), p(0.12, -d * 0.015, h * 0.75), from.clone()];
    for (const q of points.slice(1, -2)) q.y = Math.max(q.y, heightAt(q.x, q.z) + h * 0.5);
    curve = new THREE.CatmullRomCurve3(points, false, 'centripetal'); curve.arcLengthDivisions = 300;
    let best = 1e9; for (let i = 0; i <= 300; i++) { const e = curve.getPointAt(i / 300, P).distanceTo(target); if (e < best) { best = e; mid = i / 300; } }
    vel.copy(dir); seen.copy(dir);
  };
  const strike = () => {
    hit = true; spark = 1; if (sunward) world.sun.hit();
    weapons.explode(P.copy(target), 3); world.blast?.(target.x, target.z, 170, 1, target.y);
    const air = target.y - world.solid(target.x, target.z) > 4 * h, above = target.y; strikes.add({ x: target.x, z: target.z, ...(air ? { y: target.y, air } : {}), power: 2.4, life: 0.75, mute: true }); // sambaran raksasa di sasaran, disusul hujan petir di sekelilingnya
    for (let i = 0; i < 12; i++) { const a = i * 2.4 + rnd(-0.4, 0.4), d = h * rnd(3.5, 13); strikes.add({ x: target.x + Math.cos(a) * d, z: target.z + Math.sin(a) * d, above, power: rnd(0.7, 1.35), delay: 0.07 + i * 0.1, loud: i % 4 === 1 }); }
    hammer.sfx.hit('strike', 0.9); self.clap(0.55); self.peal(THROW.catch - THROW.hit + 0.5, 1.2); self.sound('crackle', { volume: 1.6, rate: 1, loop: true, length: 1.8 });
    world.beam?.(from.x, from.z, target.x, target.z, 5, 0.6, from.y, target.y);
    world.flash(0.4); world.shake(6);
  };

  self.pose = (want, dt, time) => {
    const out = self.drive(want, [[0.35, SPIN], [THROW.wind - 0.15, SPIN], [THROW.release - 0.13, WINDUP], [THROW.release + 0.04, RELEASE], [THROW.release + 0.3, FOLLOW], [THROW.release + 0.8, FOLLOW], [THROW.call + 0.2, CALL], [THROW.catch - 0.06, CALL], [THROW.catch + 0.1, CATCH], [THROW.down - 0.2, SINK], [THROW.down + 0.1, KNEEL], [THROW.down + 0.45, KNEEL], [THROW.down + 0.95, RISING], [THROW.done, STAND]], dt, self.air);
    if (!out) return;
    const t = self.t, on = self.phase === 'on';
    if (on && t < THROW.wind) spinWobble(out, hammer.theta, smoothstep(t, 0.2, 0.8));
    self.stiff = on ? t > THROW.wind - 0.1 && t < THROW.release + 0.35 ? 4.2 : t > THROW.catch - 0.2 && t < THROW.down + 0.3 ? 2.6 : 1.5 : 1;
    if (on && t > THROW.release + 1 && t < THROW.catch) { out[C.sp] += 0.015 * Math.sin(time * 2.2); out[C.fyR] += 0.03 * Math.sin(time * 3); }
    blend(want, want, out, self.enter);
  };
  self.update = (dt, time) => {
    self.frameOf(); strikes.update(dt, time);
    if (self.phase !== 'on') { if (self.enter > 0.001 || arcs.visible) { arcs.visible = false; hammer.trail(dt); } return; }
    const before = self.t, t = self.t += dt, passed = x => before < x && t >= x;
    if (before < 0.1) takeAim();
    if (t < THROW.release) { // badan menghadap sasaran
      const a = Math.atan2(target.x - host.x, target.z - host.z) - host.heading;
      host.heading += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-6 * dt));
    }
    if (t > THROW.release + 0.2 && t < THROW.catch - 1) hammer.sfx.use('fly', 0.9);
    if (passed(THROW.catch - hammer.sfx.lead('arrive'))) hammer.sfx.hit('arrive', 0.8); // dengung mendekat, berdenting tepat saat tertangkap
    host.eyes.want = smoothstep(t, 0.2, 0.9) * (1 - smoothstep(t, THROW.down + 0.6, THROW.done));
    for (const x of [1.15, 1.75]) if (passed(x)) strikes.add({ to: hammer.head, power: 1, life: 0.35, loud: true }); // langit mengisi palu selagi diputar
    const ready = smoothstep(t, 0.15, 0.5);
    if (t < THROW.release) {
      const w = t < THROW.wind ? lerp(6, 19, smoothstep(t, THROW.spin, 1.5)) : 15; // makin cepat: ±3 putaran per detik
      hammer.whirl(dt, w * ready, host.heading, self.palm, ready);
    } else if (t < THROW.catch) {
      if (!curve) { launch(); hammer.cut(); self.whoosh(0.8); hammer.sfx.hit('toss', 1.3); host.kick({ hz: 30, sp: 3 }); world.shake(0.5); }
      const u = t < THROW.hit ? mid * Math.pow((t - THROW.release) / (THROW.hit - THROW.release), 0.92) : lerp(mid, 1, 1 - Math.pow(1 - (t - THROW.hit) / (THROW.catch - THROW.hit), 1.5)) /* melambat saat mendekat */;
      curve.getPointAt(clamp(u, 0, 1), P); curve.getTangentAt(clamp(u, 0, 1), vel);
      const home = smoothstep(t, THROW.catch - 0.3, THROW.catch); P.lerp(self.palm, home); // titik akhir = tangan yang sesungguhnya
      P.y = Math.max(P.y, heightAt(P.x, P.z) + h * 0.2);
      if (!hit && t >= THROW.hit) strike();
      if ((stormDue -= dt) <= 0 && t > THROW.release + 0.2 && (t < THROW.hit - 0.1 || t > THROW.hit + 1.2) && P.distanceTo(self.feet) > (hit ? 16 : 3) * h) { // petir menyambar di kiri-kanan jalur palu
        stormDue = hit ? 0.3 : 0.17; const s = h * rnd(3, 7) * (Math.random() < 0.5 ? -1 : 1), a = h * rnd(9, 17); strikes.add({ x: P.x + vel.x * a + vel.z * s, z: P.z + vel.z * a - vel.x * s, above: P.y, power: rnd(0.6, 1), loud: Math.random() < 0.3 });
      }
      // keluar: kepala palu di depan, gagang di belakang; pulang: gagang lebih dulu, siap digenggam
      V.copy(vel); const flip = smoothstep(t, THROW.catch - 0.4, THROW.catch - 0.05);
      if (flip > 0) V.lerp(N.copy(UP).addScaledVector(vel, -0.35), flip).normalize();
      N.crossVectors(UP, V); if (N.lengthSq() < 0.01) N.copy(self.L);
      const roll = 25.13 * smoothstep(t, THROW.hit, THROW.catch - 0.9); if (roll) N.applyAxisAngle(V, roll);
      hammer.place(P, V, N, GRIP); hammer.streak(0.05);
      for (const b of weapons.barrels ?? []) if (!b.dead && !b.fuse && Math.hypot(b.x - P.x, b.y - P.y, b.z - P.z) < 3.5) b.fuse = 0.02;
    } else { // di tangan: tegak searah lengan bawah, lalu kembali ke genggaman bawaan model
      if (passed(THROW.catch)) { host.kick({ hz: -70, sp: -3.5, hy: -25, by: -2 }); world.shake(3); spark = 0.8; self.clap(0.5, 1.12, 4);
        strikes.add({ to: hammer.head, power: 1.5, life: 0.6, mute: true }); for (let i = 0; i < 5; i++) { const a = host.heading + Math.PI + (i - 2) * 0.55, d = h * rnd(5, 10); strikes.add({ x: self.feet.x + Math.sin(a) * d, z: self.feet.z + Math.cos(a) * d, power: rnd(0.7, 1.1), delay: 0.12 + i * 0.11, loud: i === 2 }); } self.sound('crackle', { volume: 4, rate: 1.3, loop: true, length: 0.9 }); }
      if (passed(THROW.down + 0.05)) { world.shake(1.2); self.puff(40, 5); self.sound('shake', { volume: 1, rate: 0.9, length: 1.2 }); }
      hammer.grip = GRIP; V.copy(UP).addScaledVector(self.F, 0.12 + 0.2 * smoothstep(t, THROW.down, THROW.down + 0.45)).addScaledVector(self.L, -0.1);
      hammer.place(self.palm, V, self.L, GRIP, 1 - smoothstep(t, THROW.down + 0.55, THROW.down + 1.15));
    }
    const whirl = t < THROW.release ? smoothstep(t, 0.35, 1.2) : 0; hammer.zap(dt, whirl);
    hammer.trail(dt, whirl ? [0.12, 0.2, 0.38] : undefined, t > THROW.release && t < THROW.catch ? 0.22 : 0.12);
    spark = approach(spark, 0, 2.5, dt);
    host.flare.k = 14 * Math.max(spark, 0.5 * whirl * rnd(0.6, 1)) * (h / 2); host.flare.at.copy(hammer.head);
    if ((arcDue -= dt) <= 0) {
      arcDue = 0.05; const out = [];
      if (spark > 0.06) crackle(out, hammer.head, h * (0.25 + 1.2 * spark * (t < THROW.catch ? 2 : 0.5)), 5, (t < THROW.catch ? 0.003 : 0.008) * h, camera);
      else if (t > THROW.release && t < THROW.catch) crackle(out, hammer.head, h * 0.16, 1, 0.0018 * h, camera);
      hammer.paint(arcs.material.color, 4, 7, 14); if (out.length) arcs.set(out); else arcs.visible = false;
    }
    const pov = t > 2.62 && t < THROW.catch - 0.6;
    world.screen.lines = pov ? 0.3 : 0; world.screen.vignette = 0.25; world.screen.center.set(0.5, 0.5);
    if (t >= THROW.done) { self.finish(); arcs.visible = false; }
  };

  self.frame = (cam, dt) => {
    const t = self.t;
    if (self.phase !== 'on' || t < 0.12) return;
    const { F, L, feet } = self;
    if (t < 2.62) { // dari depan setinggi pinggang (video 21-23), lalu mengitari sisi kirinya sampai di belakang tepat saat palu lepas ke sasaran (video 23,7)
      const s = smoothstep(t, 1.3, THROW.release), a = lerp(-0.16, 2.78, s), d = h * lerp(2.2 - 0.16 * t, 1.82, s);
      eye.copy(feet).addScaledVector(F, Math.cos(a) * d).addScaledVector(L, Math.sin(a) * d).setY(feet.y + h * lerp(0.5, 0.75, s));
      self.shot(eye, look.copy(feet).addScaledVector(L, -h * 0.12 * (1 - s)).addScaledVector(F, h * 3 * smoothstep(s, 0.6, 1)).setY(feet.y + h * lerp(0.6, 0.75, s)), lerp(50, 58, s), 'spin');
    } else if (t > THROW.hit + 0.02 && t < THROW.hit + 1.15) { // mundur melihat seluruh badai petir di sasaran, lalu kembali menempel ke palu
      const k = t - THROW.hit; eye.copy(target).addScaledVector(dir, -h * (12 + 2 * k)).addScaledVector(side, h * 4); eye.y = Math.max(target.y + h * 2.6, world.solid(eye.x, eye.z) + h);
      seen.copy(vel); self.shot(eye, look.copy(target).addScaledVector(UP, h * 3.2), 66, 'hit');
    } else if (t < THROW.catch - 0.06) { // kamera menempel di belakang palu (video 24-26,7), terus sampai tepat di depan Thor
      const near = smoothstep(t, THROW.catch - 1.9, THROW.catch - 0.7);
      seen.lerp(vel, 1 - Math.exp(-9 * dt)).normalize();
      eye.copy(hammer.head).addScaledVector(seen, -h * 0.5).addScaledVector(UP, h * (0.17 + 0.1 * near));
      look.copy(hammer.head).addScaledVector(seen, h * 4).addScaledVector(UP, h * 0.35);
      self.shot(eye, look.lerp(P.copy(feet).setY(feet.y + h * 0.72), near), 66 - 8 * near, t < THROW.hit + 0.1 ? 'out' : 'back');
    } else { // palu pulang ke tangan (video 28,4-29,5)
      const k = t - THROW.catch;
      eye.copy(feet).addScaledVector(F, h * (2.05 + 0.08 * k)).addScaledVector(L, h * 0.45).setY(feet.y + h * 0.42);
      self.shot(eye, look.copy(feet).setY(feet.y + h * lerp(0.72, 0.5, smoothstep(k, 0.1, 0.7))), 54, 'catch');
    }
  };
  return self;
}

// cahaya di tanah di sekitar titik hantaman
const GLOW = `uniform float k, time; uniform vec3 tint; varying vec2 p;
  float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
  float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
  void main(){ float r = length(p); if (r > 1.) discard;
    float a = exp(-r * 4.5) * (.65 + .7 * n(p * 14. + time * 9.)) * (1. - r); gl_FragColor = vec4(tint * a * k, 1.); }`;

export function makeThunder(host, world) {
  const { camera, heightAt, weapons, dust } = world, hammer = host.hammer;
  const self = base(host, world, { code: 'Digit2', ctrl: true }, BOLT.done), { h } = self;
  self.clash = () => self.phase === 'on' && self.t > BOLT.strike - 0.3 && self.t < BOLT.slam ? 'petir' : null;
  for (let i = 0; i < 3; i++) self.scene.add(new THREE.PointLight(0, 0)); // pengganti 3 lampu Kamehameha dan SSB: jumlah lampu tiap karakter harus sama supaya shader tidak dikompilasi ulang saat ganti karakter
  const sky = makeBoltMesh(self.scene, [6, 8, 13]), small = makeBoltMesh(self.scene, [4, 7, 14]), ground = makeBoltMesh(self.scene, [5, 8, 15]);
  const glowU = { k: { value: 0 }, time: { value: 0 }, tint: { value: new THREE.Color() } };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: glowU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8,
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: GLOW }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 128).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.6, 5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  for (const m of [glow, ring]) { m.visible = false; m.frustumCulled = false; m.layers.set(1); self.scene.add(m); }
  const sparks = makeParticles({ max: 900, color: 0xa8d4ff, drag: 0.7, gravity: -7, fire: true });
  self.scene.add(sparks.mesh);
  const P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), A = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3(), rest = new THREE.Vector3(), hit = new THREE.Vector3(), hand = new THREE.Vector3();
  const forks = Array.from({ length: 5 }, () => new THREE.Vector3());
  const strikes = host.strikes; let stormDue = 0, skyDue = 0, smallDue = 0, groundDue = 0, flashDue = 0, after = 9, scar = null, live = false, top = 0;
  const parts = [sky, small, ground, glow, ring];
  self.reach = null;
  const reach = { k: 0, R: new THREE.Vector3(), pole: [0.8, -0.5, -0.5] };

  self.start = () => {
    if (!self.begin()) return;
    self.sound('crackle', { volume: 1.6, rate: 1.2, loop: true, length: 1 }); self.peal(BOLT.slam + 0.5); after = 9; scar = null; live = true;
    top = h * HEIGHT;
    forks.forEach((f, i) => { const a = i / forks.length * 6.28 + rnd(-0.4, 0.4); f.set(Math.cos(a) * rnd(0.6, 1.2), rnd(1.1, 1.7), Math.sin(a) * rnd(0.6, 1.2)).multiplyScalar(top * 1.6); });
  };
  self.stopped = () => { for (const m of parts) m.visible = false; live = false; strikes.calm(); };

  self.pose = (want, dt, time) => {
    const out = self.drive(want, [[0.22, SPIN], [BOLT.windup - 0.12, SPIN], [BOLT.windup + 0.04, TOSS_DIP], [BOLT.toss - 0.02, TOSS_UP], [BOLT.toss + 0.08, TOSS_UP], [BOLT.leap - 0.12, SQUAT], [BOLT.leap - 0.01, PUSH], [BOLT.leap + 0.14, LEAP], [BOLT.catch - 0.3, REACH], [BOLT.catch - 0.03, GRAB], [BOLT.strike + 0.22, ARCH], [BOLT.wind, COCK], [BOLT.slam - 0.2, COCK], [BOLT.slam - 0.09, DIVE], [BOLT.slam - 0.02, SLAM], [BOLT.calm, SLAM], [BOLT.calm + 0.6, RISING], [BOLT.done, STAND]], dt, false);
    if (!out) return;
    const t = self.t, on = self.phase === 'on';
    if (on && t < BOLT.windup) spinWobble(out, hammer.theta, smoothstep(t, 0.1, 0.35));
    if (on && t > BOLT.strike && t < BOLT.dive) { const k = smoothstep(t, BOLT.strike, BOLT.strike + 0.3); out[C.sr] += 0.03 * k * Math.sin(time * 41); out[C.hy] += 0.7 * k * Math.sin(time * 47); out[C.ayL] += k * Math.sin(time * 39); } // tersengat: seluruh badan bergetar
    if (on && t > BOLT.slam) out[C.sp] += 0.02 * Math.sin(time * 3.2); // napas berat
    self.stiff = !on ? 1 : t < BOLT.windup - 0.1 ? 2 : t < BOLT.slam + 0.3 ? t > BOLT.dive ? 6 : 4 : 1.7; // pegas kaku: gerakan cepat jatuh tepat di waktunya, tidak tertinggal dari efeknya
    blend(want, want, out, self.enter);
    // tangan kanan bertumpu di ujung gagang, kepala palu menempel di tanah (video 11,0)
    reach.k = on ? smoothstep(t, BOLT.slam - 0.07, BOLT.slam + 0.03) * (1 - smoothstep(t, BOLT.calm, BOLT.calm + 0.45)) : 0;
    reach.R.set(-5.5, ((FACE - GRIP) * hammer.scale) / host.scale + 1.6 + host.poseGap, 12.5);
    self.reach = reach.k > 0.001 ? reach : null;
    // naik turun badan (meter di atas titik mulai)
    const floor = self.air ? heightAt(host.x, host.z) - host.y : 0;
    if (!on) return;
    const now = t + dt; // pose dihitung sebelum update memajukan waktu: tanpa ini badan mendarat satu frame setelah efeknya
    if (now < BOLT.leap) self.rise = 0;
    else if (now < BOLT.dive) { const u = clamp((now - BOLT.leap) / (BOLT.catch - BOLT.leap), 0, 1); self.rise = top * (1 - (1 - u) ** 2) + Math.sin(Math.max(0, now - BOLT.catch) * 3) * 0.05 * h; } // balistik: melambat sampai berhenti di puncak, tepat saat menangkap palu
    else if (now < BOLT.slam) self.rise = lerp(top, floor, ((now - BOLT.dive) / (BOLT.slam - BOLT.dive)) ** 2);
    else { if (self.air) { host.ground(); self.air = false; } self.rise = 0; }
  };

  const bang = () => {
    after = 0; hit.copy(hammer.head).setY(heightAt(hammer.head.x, hammer.head.z));
    world.flash(0.22); world.shake(6); self.boom(0.75); hammer.sfx.hit('ring', 0.8); hammer.sfx.hit('smash', 0.6); self.sound('massive', { volume: 0.6, rate: 0.8, wet: 0.3 }); self.sound('crackle', { volume: 1.6, rate: 1.1, loop: true, length: 2.4 }); host.kick({ hy: -14, sp: 3 });
    world.blast?.(hit.x, hit.z, 220, 1.1, hit.y);
    strikes.add({ x: hit.x, z: hit.z, power: 2.6, life: 0.8, mute: true }); // badai: tiga gelombang sambaran melingkar, makin lama makin jauh
    for (const [n, r, from, gap] of [[7, 5, 0.1, 0.045], [10, 9.5, 0.5, 0.06], [9, 16, 1.15, 0.09]]) for (let i = 0; i < n; i++) {
      const a = host.heading + 0.75 + (i + rnd(-0.25, 0.25)) / n * 4.8, d = h * r * rnd(0.85, 1.15); // busur di depan kamera dikosongkan
      strikes.add({ x: hit.x + Math.sin(a) * d, z: hit.z + Math.cos(a) * d, power: rnd(0.8, 1.4), delay: from + i * gap, loud: i % 4 === 2 });
    }
    for (const b of weapons.barrels ?? []) if (!b.dead && !b.fuse && Math.hypot(b.x - hit.x, b.z - hit.z) < 45) b.fuse = rnd(0.05, 0.5);
    scar = SCARS.reduce((a, b) => (b.depth === 0 && a.depth !== 0) || (a.depth !== 0 && b.heat < a.heat) ? b : a);
    Object.assign(scar, { ax: hit.x, az: hit.z, bx: hit.x, bz: hit.z + 0.01, width: h * 1.5, depth: 0, heat: 0.2 });
    for (let i = 0; i < 170; i++) { const a = Math.random() * 6.28, s = rnd(6, 26); dust.emit(P.set(hit.x, hit.y + 0.2, hit.z), V.set(Math.cos(a) * s, rnd(0.5, 5), Math.sin(a) * s), rnd(0.8, 2.2), rnd(0.8, 2.6), 0.4, hit.y); }
    for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, s = rnd(3, 22); sparks.emit(P.set(hit.x, hit.y + 0.3, hit.z), V.set(Math.cos(a) * s, rnd(3, 20), Math.sin(a) * s), rnd(0.5, 1.9), rnd(0.05, 0.17), 1, hit.y); }
  };
  const along = (x, z) => heightAt(x, z) + 0.06 * h;
  // listrik merayap di permukaan tanah: menjauh dari titik hantaman, berbelok-belok dan bercabang
  const crawl = (out, a, reachTo, width, depth) => {
    let x = hit.x, z = hit.z; const step = reachTo / 9, pts = [P.set(x, along(x, z), z).clone()];
    for (let i = 0; i < 9; i++) {
      a += rnd(-0.55, 0.55); x += Math.cos(a) * step * rnd(0.6, 1.3); z += Math.sin(a) * step * rnd(0.6, 1.3);
      pts.push(new THREE.Vector3(x, along(x, z) + (Math.random() < 0.25 ? rnd(0, 0.35) * h : 0), z));
      if (depth && Math.random() < 0.35) { const c = [pts.at(-1)]; let b = a + rnd(0.5, 1.2) * Math.sign(rnd(-1, 1)), u = x, v = z; for (let j = 0; j < 4; j++) { b += rnd(-0.6, 0.6); u += Math.cos(b) * step * 0.7; v += Math.sin(b) * step * 0.7; c.push(new THREE.Vector3(u, along(u, v), v)); } ribbon(c, width * 0.55, camera, out); }
    }
    ribbon(pts.flatMap((p, i) => i < pts.length - 1 ? jagged(p, pts[i + 1], step * 0.16, 2).slice(0, -1) : [p]), width, camera, out);
  };

  self.update = (dt, time) => {
    self.frameOf();
    if (live) sparks.update(time);
    const on = self.phase === 'on';
    if (!on && !live) return;
    const before = self.t, t = self.t = on ? self.t + dt : self.t, passed = x => on && before < x && t >= x, { F, L, feet, palm } = self;
    for (const [m, r, g, b] of [[sky.material.color, 6, 8, 13], [small.material.color, 4, 7, 14], [ground.material.color, 5, 8, 15], [ring.material.color, 1.6, 2.6, 5], [glowU.tint.value, 0.5, 0.8, 1.5]]) hammer.paint(m, r, g, b);
    if (on) host.eyes.want = smoothstep(t, 0.1, 0.8) * (1 - smoothstep(t, BOLT.calm + 0.3, BOLT.done));
    if (on && t > BOLT.strike && t < BOLT.dive && (stormDue -= dt) <= 0) { stormDue = 0.11; const a = host.heading + rnd(1.2, 5.1), d = h * rnd(9, 20); strikes.add({ x: host.x + Math.sin(a) * d, z: host.z + Math.cos(a) * d, power: rnd(0.7, 1.2), loud: Math.random() < 0.3 }); } // langit mengamuk selagi palu terisi
    if (on) {
      if (t < BOLT.windup) { const k = smoothstep(t, 0.05, 0.3); hammer.whirl(dt, lerp(6, 18, smoothstep(t, 0.1, 0.6)) * k, host.heading, palm, k); }
      else if (t < BOLT.toss) { // ditarik ke bawah, lalu diayun ke atas
        hammer.grip = approach(hammer.grip, GRIP, 22, dt); host.rig.R.fore.getWorldPosition(N); V.copy(palm).sub(N).normalize(); hammer.place(palm, V, L, hammer.grip); hammer.streak(0.16);
      } else if (t < BOLT.catch) { // lepas dari tangan: berputar lurus ke atas, melewati puncak sedikit, jatuh ke tangan Thor yang menyusul
        if (passed(BOLT.toss)) { rest.copy(palm); self.whoosh(0.8); hammer.sfx.hit('toss', 1.3); world.shake(0.5); }
        if (passed(BOLT.catch - hammer.sfx.lead('call'))) hammer.sfx.hit('call', 0.9);
        const u = (t - BOLT.toss) / (BOLT.catch - BOLT.toss); P.copy(rest); P.y += top * (1 - (1 - u) ** 2) + 0.45 * h * Math.sin(Math.PI * u);
        P.lerp(palm, smoothstep(u, 0.86, 1)); const a = 6.2832 * 3 * (1 - (1 - u) ** 1.6);
        V.copy(UP).multiplyScalar(Math.cos(a)).addScaledVector(L, -Math.sin(a)); hammer.place(P, V, F, GRIP); hammer.streak(0.12);
      } else if (t < BOLT.slam) { // digenggam: kepala palu meneruskan arah lengan bawah
        if (passed(BOLT.catch)) { host.kick({ hy: 24, sp: -2 }); world.shake(1); self.sound('crackle', { volume: 1.4, rate: 1, loop: true, length: BOLT.slam - BOLT.catch }); }
        if (passed(BOLT.strike)) self.clap(0.65);
        if (passed(BOLT.slam - 0.22)) self.whoosh(1.7);
        host.rig.R.fore.getWorldPosition(N); V.copy(palm).sub(N).normalize();
        const up = t < BOLT.wind - 0.1 ? 1 : 0; V.lerp(UP, 0.75 * up).normalize();
        if (t > BOLT.dive) V.lerp(A.copy(UP).multiplyScalar(-1).addScaledVector(F, 0.5), smoothstep(t, BOLT.slam - 0.14, BOLT.slam - 0.03)).normalize();
        hammer.place(palm, V, L, GRIP); if (t > BOLT.wind) hammer.streak(0.2);
      } else {
        const k = 1 - smoothstep(t, BOLT.calm + 0.1, BOLT.calm + 0.7);
        V.copy(UP).multiplyScalar(-1).addScaledVector(F, 0.03); P.copy(palm);
        if (k > 0.99) P.y = heightAt(P.x, P.z) + (FACE - GRIP) * hammer.scale; // kepala palu persis di permukaan tanah
        hammer.place(P, V, L, GRIP, k);
      }
      if (passed(BOLT.leap)) { self.whoosh(1.2); world.shake(1.4); if (!self.air) { self.puff(70, 9); self.sound('blast', { volume: 1.1, rate: 1.3, wet: 0.3 }); } }
      if (passed(BOLT.slam)) bang();
    }
    const whirl = on && t < BOLT.catch ? t < BOLT.toss ? smoothstep(t, 0.1, 0.5) : 0.7 : 0; hammer.zap(dt, whirl);
    hammer.trail(dt, [0.16, 0.26, 0.5], on && t > BOLT.toss && t < BOLT.catch ? 0.07 : 0.16);

    // petir dari langit masuk ke palu: satu, lalu banyak, lalu satu pilar tebal saat menukik (video 46,6-48)
    const charge = on ? smoothstep(t, BOLT.strike - 0.05, BOLT.strike + 0.2) * (1 - smoothstep(t, BOLT.slam + 0.15, BOLT.slam + 0.5)) : 0;
    after += dt;
    if (charge > 0.02 && (skyDue -= dt) <= 0) {
      skyDue = t > BOLT.dive && t < BOLT.slam ? 0 : rnd(0.035, 0.07); /* menukik: tiap frame, supaya petir tidak tertinggal dari palu */ const out = [], n = t < BOLT.strike + 0.25 ? 1 : t < BOLT.wind ? 2 + Math.floor(3 * charge) : 2;
      for (let i = 0; i < n; i++) {
        P.copy(t > BOLT.wind ? V.set(rnd(-0.06, 0.06), 1.9, rnd(-0.06, 0.06)).multiplyScalar(top * 1.6) : forks[i]).add(hammer.head);
        const pts = jagged(P.clone(), hammer.head.clone(), top * 0.2, 6); ribbon(pts, h * (t > BOLT.wind ? 0.05 : 0.03), camera, out);
        for (const j of [14, 26, 40]) if (Math.random() < 0.6) ribbon(jagged(pts[j], N.copy(pts[j]).add(A.set(rnd(-1, 1), rnd(-0.9, 0.2), rnd(-1, 1)).multiplyScalar(top * 0.4)).clone(), top * 0.07, 4), h * 0.012, camera, out);
      }
      sky.set(out);
    } else if (charge <= 0.02) sky.visible = false;
    if (on && charge > 0.1 && (flashDue -= dt) <= 0) { flashDue = rnd(0.16, 0.34); world.flash(0.12 + 0.1 * charge); world.shake(0.5); }

    // listrik di palu, lengan, dan badan
    const body = on ? Math.max(charge, smoothstep(t, BOLT.catch, BOLT.strike) * 0.3 * (t < BOLT.slam ? 1 : 0), Math.exp(-after * 1.1)) : Math.exp(-after * 1.1);
    if ((smallDue -= dt) <= 0) {
      smallDue = 0.045; const out = [];
      if (body > 0.06) {
        crackle(out, hammer.head, h * (0.2 + 0.4 * body), 2 + Math.round(4 * body), 0.009 * h, camera);
        for (const b of [host.rig.R.up, host.rig.R.calf, host.rig.L.calf, host.rig.L.fore, host.rig.chestBone]) if (Math.random() < body * 0.8) crackle(out, b.getWorldPosition(P), h * 0.2, 1, 0.006 * h, camera);
      }
      if (out.length) small.set(out); else small.visible = false;
    }
    for (let i = Math.floor(dt * 130 * charge + Math.random()); i > 0; i--) sparks.emit(hammer.head, V.set(rnd(-5, 5), rnd(-4, 5), rnd(-5, 5)), rnd(0.3, 0.8), rnd(0.03, 0.09), 1, -1e3);

    // setelah hantaman: listrik menjalar di tanah, busur melompat, cincin kejut, tanah menyala
    const fade = Math.exp(-after * 0.75) * (1 - smoothstep(after, 2.2, 3));
    if (after < 3 && (groundDue -= dt) <= 0) {
      groundDue = rnd(0.04, 0.075); const out = [], grow = 1 - Math.exp(-after * 5);
      for (let i = 0, n = Math.ceil(5 * fade); i < n; i++) crawl(out, Math.random() * 6.28, h * rnd(3, 8.5) * grow, h * 0.013 * (0.45 + 0.7 * fade), true);
      for (let i = 0; i < 2; i++) if (Math.random() < 0.75 * fade) { // busur besar dari palu ke tanah di kejauhan (video 48,9-49,3)
        const a = Math.random() * 6.28, d = h * rnd(3, 7), x = hit.x + Math.cos(a) * d, z = hit.z + Math.sin(a) * d;
        const c = new THREE.QuadraticBezierCurve3(hit.clone().setY(hit.y + 0.3 * h), new THREE.Vector3((hit.x + x) / 2, hit.y + d * 0.75, (hit.z + z) / 2), new THREE.Vector3(x, along(x, z), z)).getPoints(9);
        ribbon(c.flatMap((p, j) => j < 9 ? jagged(p, c[j + 1], d * 0.045, 2).slice(0, -1) : [p]), h * 0.014, camera, out);
      }
      if (out.length) ground.set(out);
    } else if (after >= 3) ground.visible = false;
    const halo = on && t < BOLT.slam ? smoothstep(t, BOLT.leap + 0.2, BOLT.strike) * (0.45 + 0.55 * charge) : 0; // di langit: awan menyala di belakangnya, badannya jadi siluet (video 46-47,5)
    glow.visible = after < 3 || halo > 0.02;
    if (glow.visible) { if (after < 3) { glow.position.copy(hit); glow.position.y += 0.12 * h; glow.quaternion.identity(); glow.scale.setScalar(h * 9); }
      else { V.copy(camera.position).sub(hammer.head).normalize(); glow.quaternion.setFromUnitVectors(UP, V); glow.position.copy(hammer.head).addScaledVector(V, -1.2 * h); glow.scale.setScalar(h * 7); }
      glowU.k.value = after < 3 ? 0.2 * fade * (0.75 + 0.25 * Math.random()) : 0.3 * halo; glowU.time.value = time; }
    const r = after / 0.9; ring.visible = r < 1;
    if (ring.visible) { ring.position.set(hit.x, hit.y + 0.15 * h, hit.z); ring.scale.setScalar(h * (0.5 + 13 * (1 - (1 - r) ** 3))); ring.material.opacity = (1 - r) ** 2; }
    if (scar) { scar.depth = Math.min(h * 0.16, scar.depth + dt * h * 1.6); scar.heat = Math.max(0, scar.heat - dt * 0.05); syncScars(); if (after > 2) scar = null; }

    host.flare.k = h / 2 * Math.max(charge * rnd(60, 110) * smoothstep(self.rise, 0, 4 * h), after < 3 ? 16 * fade * rnd(0.6, 1) : 7 * whirl * rnd(0.6, 1)); host.flare.at.copy(after < 3 ? P.copy(hit).setY(hit.y + h * 0.5) : hammer.head);
    if (on) {
      world.screen.dim = 0.35 * smoothstep(t, BOLT.leap, BOLT.strike) * (1 - smoothstep(t, BOLT.calm - 1.2, BOLT.calm + 0.3)); // langit mendung gelap, petir jadi sumber cahaya
      world.screen.vignette = 0.5 * smoothstep(t, BOLT.leap, BOLT.strike) * (1 - smoothstep(t, BOLT.calm, BOLT.done)); world.screen.chroma = after < 1 ? 0.9 * (1 - after) : 0.15 * charge; world.screen.lines = t > BOLT.dive && t < BOLT.slam ? 0.6 : 0; world.screen.center.set(0.5, 0.5);
      if (t >= BOLT.done) self.finish();
    }
    if (!on && after > 3.2) { live = false; for (const m of parts) m.visible = false; }
  };

  self.frame = () => {
    const t = self.t;
    if (self.phase !== 'on' || t < 0.1) return;
    const { F, L, feet } = self, g = heightAt(host.x, host.z);
    if (t < BOLT.slam - 0.02) { // dari depan: putaran dan lemparan, lalu kamera naik bersamanya sedikit di bawah badan, supaya tangkapan dan ayunannya terbaca
      const up = smoothstep(t, BOLT.leap, BOLT.catch), low = smoothstep(self.rise, 0, 2 * h), glance = smoothstep(t, BOLT.toss, BOLT.toss + 0.25) * (1 - smoothstep(t, BOLT.leap - 0.25, BOLT.leap));
      eye.copy(feet).addScaledVector(F, h * (2.35 + 0.35 * up)).addScaledVector(L, -h * (0.4 + 0.9 * up)).setY(Math.max(g + h * 0.4, feet.y + h * lerp(0.5, -0.1, low)));
      self.shot(eye, look.copy(feet).addScaledVector(L, -h * 0.1).setY(feet.y + h * (0.62 + 0.3 * low + 0.3 * glance)), 52, 'leap');
    } else { // hantaman dari depan, rendah, lalu mendekat (video 48-49)
      const k = t - BOLT.slam, wide = smoothstep(k, 0.05, 0.45) * (1 - smoothstep(k, 1.3, 2.4)); // terdorong mundur supaya badai petirnya terlihat, lalu mendekat lagi
      eye.copy(feet).addScaledVector(F, h * (2.6 + 3.4 * wide)).addScaledVector(L, h * (0.9 - 0.12 * k)).setY(g + h * (0.5 + 0.7 * wide));
      self.shot(eye, look.copy(feet).addScaledVector(F, h * 0.15).setY(g + h * (0.42 + 1.3 * wide)), 58 + 8 * wide, 'slam');
    }
  };
  return self;
}
