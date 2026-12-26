// Rangka bersama untuk semua karakter humanoid (dipakai Gipsy dan karakter berikutnya). Pose = daftar angka (kanal); tiap kanal mengejar sasarannya lewat pegas sendiri (second-order dynamics),
// jadi pinggul bergerak dulu, tulang punggung menyusul, tangan paling akhir. Kaki memakai IK dua tulang supaya menapak.
// Kerangka model: +y kepala, +z depan, +x kiri. Satuan model (Gipsy: tinggi ±67).
// Karakter baru cukup memberi nama tulangnya lewat `bones` di makeRig (pola nama, cocok sebagian), lihat VALVE di bawah.
import * as THREE from 'three';
import { PROFILES, detectProfile } from './bones.js';

export const HIP = 41, ANKLE = 5.6;
const { clamp, smoothstep } = THREE.MathUtils;

// hx/hy/hz geser pinggul · bp/by/br badan (menunduk/menoleh/miring) · sp/sy/sr punggung · np/ny leher+kepala · air 0 = kaki ikut tanah, 1 = ikut badan
const BODY = ['hx', 'hy', 'hz', 'bp', 'by', 'br', 'sp', 'sy', 'sr', 'np', 'ny', 'air'];
// cu/cf bahu naik/maju · u* lengan atas · f* lengan bawah (x + = menjauhi badan) · curl kepalan · hp telapak menekuk keluar
// a* pergelangan kaki · tp ujung kaki turun · ty ujung kaki membuka · kn lutut membuka
const LIMB = ['cu', 'cf', 'ux', 'uy', 'uz', 'fx', 'fy', 'fz', 'curl', 'hp', 'ax', 'ay', 'az', 'tp', 'ty', 'kn'];
const NAMES = [...BODY, ...LIMB.map(k => k + 'R'), ...LIMB.map(k => k + 'L')];
export const C = Object.fromEntries(NAMES.map((k, i) => [k, i]));

const STAND = {
  hx: 0, hy: -0.15, hz: 0, bp: 0, by: 0, br: 0, sp: 0.02, // lutut hampir lurus: turun 1 satuan saja sudah terlihat jongkok
  sy: 0, sr: 0, np: 0, ny: 0, air: 0,
  cu: 0, cf: 0, u: [0.3, -0.95, -0.06], f: [0.12, -0.96, 0.26], curl: 0.5, hp: 0, a: [6, ANKLE, 1.1], tp: 0, ty: 0.14, kn: 0.1
};
// pose({ ...kedua sisi, R: { hanya kanan }, L: { hanya kiri } })
export function pose(spec = {}) {
  const out = new Float32Array(NAMES.length);
  for (const k of BODY) out[C[k]] = spec[k] ?? STAND[k];
  for (const side of ['R', 'L']) {
    const s = { ...STAND, ...spec, ...spec[side] };
    for (const k of ['cu', 'cf', 'curl', 'hp', 'tp', 'ty', 'kn']) out[C[k + side]] = s[k];
    for (const k of ['u', 'f', 'a']) ['x', 'y', 'z'].forEach((c, i) => { out[C[k + c + side]] = s[k][i]; });
  }
  return out;
}
export const blend = (out, a, b, w) => { for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * w; return out; };
// berdiri khas Iron Man: dada dibusungkan, bahu turun, lengan tergantung di sisi paha dengan siku sedikit menekuk, jari setengah mengepal
export const ARMOR = pose({ cu: -0.15, cf: 0.04, sp: -0.05, np: 0.03, u: [0.12, -0.98, -0.12], f: [-0.06, -0.95, 0.3], curl: 0.95, hp: -0.1, a: [5.4, ANKLE, 0.6], ty: 0.2 });
// rangkaian pose kunci [[detik, pose], ...], dihaluskan dengan kurva Catmull-Rom (tidak berhenti di tiap kunci)
export function clip(keys, t, out) {
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const [t1, b] = keys[i], [t2, c] = keys[Math.min(i + 1, keys.length - 1)], [t0, a] = keys[Math.max(i - 1, 0)], [t3, d] = keys[Math.min(i + 2, keys.length - 1)];
  const span = t2 - t1 || 1, u = clamp((t - t1) / span, 0, 1), u2 = u * u, u3 = u2 * u;
  for (let k = 0; k < out.length; k++) {
    const m1 = i === 0 ? 0 : (c[k] - a[k]) / (t2 - t0) * span, m2 = i + 2 >= keys.length ? 0 : (d[k] - b[k]) / (t3 - t1) * span;
    out[k] = (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m2;
  }
  return out;
}

// frekuensi (Hz) dan redaman tiap kelompok: makin ke ujung makin lambat dan sedikit memantul
const FEEL = [[/^h[xyz]$/, 2.6, 0.85], [/^b[pyr]$/, 1.7, 0.85], [/^s[pyr]$/, 1.9, 0.7], [/^n[py]$/, 2.4, 0.75], [/^air$/, 3, 1], [/^c[uf]/, 2.2, 0.75], [/^u[xyz]/, 2, 0.68], [/^f[xyz]/, 1.75, 0.6], [/^(curl|hp)/, 2.6, 0.8], [/^a[xyz]/, 6, 1], [/^(tp|ty|kn)/, 4.5, 0.9]];
export function makeSprings() {
  const n = NAMES.length, x = pose(), v = new Float32Array(n), last = pose();
  const feel = NAMES.map(k => FEEL.find(([r]) => r.test(k))), feet = NAMES.map(k => /^(a[xyz]|tp)/.test(k));
  const s = { x, v, cut: true };
  // follow = seberapa kecepatan sasaran ikut diteruskan (1 = siklus jalan tidak tertinggal); stiff = pengali frekuensi
  s.step = (target, dt, { stiff = 1, loose = 0 } = {}) => {
    const steps = Math.max(1, Math.ceil(dt / 0.006 * Math.max(1, stiff / 1.5))) /* pegas kaku butuh langkah lebih rapat: tanpa ini nilainya bolak-balik tiap frame (lutut berkedip) */, h = dt / steps;
    for (let i = 0; i < n; i++) {
      const foot = feet[i];
      const f = foot ? feel[i][1] + (1.7 - feel[i][1]) * loose : feel[i][1] * stiff, z = foot ? feel[i][2] + (0.6 - feel[i][2]) * loose : feel[i][2];
      const w = f * Math.PI * 2, tv = s.cut || dt <= 0 ? 0 : (target[i] - last[i]) / dt * (foot ? 1 - loose : 0.6);
      for (let k = 0; k < steps; k++) { v[i] += (w * w * (target[i] - x[i]) + 2 * z * w * (tv - v[i])) * h; x[i] += v[i] * h; }
      last[i] = target[i];
    }
    s.cut = false; // setelah ganti gerakan, lompatan sasaran tidak dianggap kecepatan
  };
  s.kick = o => { for (const k in o) v[C[k]] += o[k]; }; // hentakan: tolakan senjata, benturan
  return s;
}

// profil nama tulang ada di bones.js (Valve Biped untuk Gipsy, Mixamo, dan profil lain yang ditambahkan nanti)
export const VALVE = PROFILES.valve;

// names kosong = profil dideteksi otomatis dari nama tulang model.
// Semua kanal posisi (hx/hy/hz, ax/ay/az) ditulis dalam ukuran Gipsy (pinggul setinggi HIP) lalu diskalakan ke tinggi pinggul
// karakter ini, jadi pose dan skill yang dibuat untuk Gipsy langsung pas di karakter yang lebih kecil atau besar.
// nama terpendek yang memuat kunci: 'LeftArm' memilih LeftArm_09, bukan LeftArmBend1 atau LeftArm_09_scaleCompensation
export const shortest = (bones, key) => bones.filter(b => b.name.includes(key)).sort((a, b) => a.name.length - b.name.length)[0];

const THUMB = [[1.1, 0.25], [0.3, 0.4], [0.2, 0.5]]; // lipatan tiap ruas ibu jari [ke telapak, menyilang jari] saat mengepal penuh

// tangan mencakar (reach.claw): pangkal jari terbuka, ruas tengah dan ujung menekuk; SPLAY = jari merenggang
// kepalan rapat (reach.fist): tekukan tiap ruas jari, lalu ibu jari [ke telapak, menyilang, memutar]
export const FIST = { bend: [2.1, 1.9, 1.1], thumb: [[0.9, 0.2, 0.6], [1, 0, 0.2], [1, 0, 0]] };
const CLAW = [0.02, 0.72, 0.6], SPLAY = { Index: -0.26, Middle: -0.06, Ring: 0.14, Pinky: 0.36 }, joint = b => /(Index|Middle|Ring|Pinky)(\d)/.exec(b.name) ?? [];

export function makeRig(model, names) {
  model.updateMatrixWorld(true);
  let skinned; model.traverse(o => { if (o.isSkinnedMesh && (!skinned || o.skeleton.bones.length > skinned.skeleton.bones.length)) skinned = o; }); // rangka utama = yang tulangnya paling banyak
  const bones = skinned.skeleton.bones;
  names ??= detectProfile(bones.map(b => b.name));
  const find = key => { const b = shortest(bones, key); if (!b) throw new Error('tulang tidak ditemukan: ' + key); return b; };
  const at = b => b.getWorldPosition(new THREE.Vector3());
  const data = new Map(bones.map(b => {
    const P = b.parent.getWorldQuaternion(new THREE.Quaternion());
    return [b, { q: b.quaternion.clone(), P, Pi: P.clone().invert(), w: b.getWorldQuaternion(new THREE.Quaternion()), at: at(b) }];
  }));
  const spine = names.spine.map(find), neck = names.neck.map(find);
  const hipY = names.hip ?? (data.get(find(names.thigh('R'))).at.y + data.get(find(names.thigh('L'))).at.y) / 2, u = hipY / HIP;
  const side = s => {
    const clav = find(names.clavicle(s)), up = find(names.upperArm(s)), fore = find(names.forearm(s)), wrist = find(names.hand(s)), thigh = find(names.thigh(s)), calf = find(names.calf(s)), ankle = find(names.ankle(s)), sole = find(names.sole(s));
    const fingers = [], palms = [...fore.children].filter(b => b.isBone);
    let thumb = null; const thumbs = names.fold ? bones.filter(b => names.fold.test(b.name) && fore.getObjectById(b.id)).sort((a, b) => a.name < b.name ? -1 : 1) : []; // ruas ibu jari yang dilipat saat mengepal
    fore.traverse(b => { if (b.isBone && names.finger.test(b.name) && !names.notFinger?.test(b.name)) fingers.push(b); if (!thumb && b.isBone && names.thumb?.test(b.name)) thumb = b; });
    // arah telapak saat istirahat: jari (pergelangan -> rata-rata jari) dan normal telapak (sisi dalam), dari posisi ibu jari
    let palmF = null, palmN = null;
    if (thumb && fingers.length) {
      palmF = fingers.reduce((v, b) => v.add(data.get(b).at), new THREE.Vector3()).divideScalar(fingers.length).sub(data.get(wrist).at).normalize();
      const t = data.get(thumb).at.clone().sub(data.get(wrist).at); t.addScaledVector(palmF, -t.dot(palmF)).normalize();
      palmN = t.cross(palmF).multiplyScalar(s === 'R' ? 1 : -1).normalize();
    }
    // sumbu tekuk jari = deretan buku jari (kelingking -> telunjuk), bukan dari ibu jari: normal telapak di atas bisa miring puluhan derajat
    const knuckle = f => fingers.find(b => joint(b)[1] === f && joint(b)[2] === '1'), first = knuckle('Index'), last = knuckle('Pinky'), flex = palmN && first && last ? data.get(first).at.clone().sub(data.get(last).at) : null;
    if (flex) { flex.addScaledVector(palmF, -flex.dot(palmF)).normalize(); if (flex.dot(palmF.clone().cross(palmN)) < 0) flex.negate(); }
    const a = data.get(up).at, b = data.get(fore).at, c = data.get(wrist).at, h = data.get(thigh).at, k = data.get(calf).at, f = data.get(ankle).at;
    return {
      palmF, palmN, flex, sign: s === 'R' ? -1 : 1, lift: names.hip ? 0 : f.y - ANKLE * u, clav, up, fore, wrist, palms, fingers, thumbs, thigh, calf, ankle, sole,
      uDir: b.clone().sub(a).normalize(), fDir: c.clone().sub(b).normalize(), uLen: a.distanceTo(b), fLen: b.distanceTo(c),
      tDir: k.clone().sub(h).normalize(), cDir: f.clone().sub(k).normalize(), tLen: h.distanceTo(k), cLen: k.distanceTo(f), hip: h.clone().sub(new THREE.Vector3(0, hipY, 0))
    };
  };
  const R = side('R'), L = side('L');

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), v6 = new THREE.Vector3();
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), q4 = new THREE.Quaternion(), qS = new THREE.Quaternion();
  const e = new THREE.Euler(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);
  // putar tulang sebesar Q di sumbu model (relatif terhadap induknya yang sudah berputar)
  const turn = (bone, Q) => { const d = data.get(bone); bone.quaternion.copy(d.Pi).multiply(Q).multiply(d.P).multiply(d.q); };
  const basis = (out, dir, axis) => { v5.copy(axis).addScaledVector(dir, -axis.dot(dir)).normalize(); v6.crossVectors(dir, v5); return out.makeBasis(dir, v5, v6); };
  // rotasi yang membawa (arah istirahat, engsel istirahat) ke (arah, engsel): sendi menekuk di bidang yang benar, tidak terpuntir
  const orient = (out, from, fromAxis, to, toAxis) => out.setFromRotationMatrix(basis(m2, to, toAxis).multiply(basis(m1, from, fromAxis).transpose()));
  const ELBOW = new THREE.Vector3(-1, 0, 0), KNEE = new THREE.Vector3(1, 0, 0);
  const d1 = new THREE.Vector3(), d2 = new THREE.Vector3(), axis = new THREE.Vector3(), hinge = new THREE.Vector3();
  const armDirs = (A, a, b) => { // a, b: arah lengan atas/bawah di kerangka dada; qS = putaran bahu
    q1.copy(qS).invert(); d1.copy(a).applyQuaternion(q1).normalize(); d2.copy(b).applyQuaternion(q1).normalize();
    const bend = axis.crossVectors(d1, d2).length();
    q2.setFromUnitVectors(A.uDir, d1);
    if (bend > 0.04) {
      // sumbu tekuk boleh searah atau berlawanan dengan engsel siku: ambil yang searah (puntiran paling kecil) dan redam puntirannya saat hampir tegak lurus,
      // kalau tidak lengan terpuntir balik 180° dalam satu frame ketika arah tekuk melewati titik itu
      axis.normalize(); const c = axis.dot(hinge.copy(A.elbow ?? ELBOW).applyQuaternion(q2));
      if (c < 0) axis.negate();
      orient(q3, A.uDir, A.elbow ?? ELBOW, d1, axis); q2.slerp(q3, smoothstep(bend, 0.04, 0.35) * 0.8 * Math.abs(c));
    }
    turn(A.up, q2);
    q3.setFromUnitVectors(A.fDir, d2.applyQuaternion(q2.invert()));
    turn(A.fore, q3);
  };
  // IK dua tulang: arah ruas pertama dan kedua dari titik asal ke sasaran, siku/lutut condong ke `pole`
  const twoBone = (from, target, l1, l2, pole, out1, out2) => {
    v1.copy(target).sub(from);
    const dist = clamp(v1.length(), Math.abs(l1 - l2) + 0.5, (l1 + l2) * 0.998), dir = v1.normalize();
    const cos = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1), sin = Math.sqrt(1 - cos * cos);
    v2.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    out1.copy(dir).multiplyScalar(cos).addScaledVector(v2, sin);
    out2.copy(dir).multiplyScalar(dist).addScaledVector(out1, -l1).normalize();
  };

  // model yang pose bind-nya jongkok dan bungkuk (Naruto): pose dibuat untuk badan tegak, jadi pinggul dinaikkan setinggi kakinya, langkah dilebarkan sebanding, dan punggungnya ditegakkan
  const rig = { upright: { k: 1, fwd: 0, stoop: 0 }, chestBone: spine.at(-1), headBone: neck.at(-1), spine, neck, R, L, bones, data, hip: hipY, unit: u, profile: names.name, chest: new THREE.Quaternion(), leanQ: new THREE.Quaternion(), offset: new THREE.Quaternion() };
  // body: putaran yang menghadapkan pinggul bind ke depan (+z). Naruto: pose bind kuda-kuda bertarung, pinggul dan bahu serong 37°; tanpa ini setiap pose prosedural
  // dimainkan pada badan yang serong, sementara kaki dan lengan diarahkan lurus: paha dan lengan terpuntir. Identitas untuk model lain.
  const body = new THREE.Quaternion(), bodyInv = new THREE.Quaternion(), bodyQ = new THREE.Quaternion(), conj = q => q.premultiply(bodyInv).multiply(body); // sumbu badan -> sumbu model bind
  // tangan model seperti itu sudah setengah mengepal: sumbu tekuk dan sisa tekukannya diukur dari ruas jarinya, supaya telapaknya bisa benar-benar terbuka
  rig.seal = 0; // 0..1 jari segel: telunjuk dan jari tengah lurus, sisanya mengepal
  const face = new THREE.Quaternion(); // koreksi serong kepala pose bind (Naruto: kepala tertinggal 37° saat badannya diluruskan)
  // miring dan serong kepala dibuang, tunduk dan dongaknya tetap: apa pun yang dilakukan badan (memutar untuk melempar, condong), wajah menghadap ke arah jurusnya
  let gaze = null; const hF = new THREE.Vector3(), hL = new THREE.Vector3(), hU = new THREE.Vector3(), hQ = new THREE.Quaternion(), hR = new THREE.Quaternion(), hW = new THREE.Quaternion(), hP = new THREE.Quaternion(), hM = new THREE.Matrix4(), hN = new THREE.Matrix4();
  const leveled = new Map(); // koreksi terakhir per pemanggil (root) dan ruas leher: diikuti bertahap, tidak melompat saat sasarannya melompat (ganti klip/jurus)
  // putaran dari tulang kepala ke kerangka wajah (+z hidung, +y ubun-ubun): untuk benda yang dipakai di kepala (helm di kota/naik.js)
  rig.wajah = () => { if (!gaze) return data.get(neck.at(-1)).w.clone().invert(); const z = gaze.fwd.clone().normalize(), x = gaze.left.clone().addScaledVector(z, -gaze.left.dot(z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)); };
  rig.level = (root, k = 1) => {
    if (!gaze || k < 0.001) return; root.getWorldQuaternion(hR);
    const last = leveled.get(root) ?? leveled.set(root, neck.map(() => new THREE.Quaternion())).get(root);
    neck.forEach((b, i) => { // leher ikut setengahnya, kepala menuntaskan
      const head = neck.at(-1); head.getWorldQuaternion(hW); hF.copy(gaze.fwd).applyQuaternion(hW).normalize(); hL.copy(gaze.left).applyQuaternion(hW).normalize(); hM.makeBasis(hL, hU.crossVectors(hF, hL), hF);
      const p = Math.asin(clamp(hF.applyQuaternion(hQ.copy(hR).invert()).y, -0.8, 0.8)); hF.set(0, Math.sin(p), Math.cos(p)); hL.set(1, 0, 0); hN.makeBasis(hL, hU.crossVectors(hF, hL), hF);
      hQ.setFromRotationMatrix(hN).premultiply(hR).multiply(hP.setFromRotationMatrix(hM).invert()); hP.identity().slerp(hQ, k * (i === neck.length - 1 ? 1 : 0.5) * (1 - smoothstep(2 * Math.acos(Math.min(1, Math.abs(hQ.w))), 2, 3))); // koreksi mendekati 180°: arah putaran terpendek berbalik tiba-tiba, jadi diredam sampai nol
      last[i].slerp(hP, 0.35); b.getWorldQuaternion(hW).premultiply(last[i]); b.quaternion.copy(b.parent.getWorldQuaternion(hQ).invert().multiply(hW)); b.updateMatrixWorld(true);
    });
  };
  rig.setUpright = u => {
    const at0 = b => data.get(b).at, hl = at0(L.thigh).clone().sub(at0(R.thigh));
    body.setFromAxisAngle(Y, Math.atan2(hl.z, hl.x)); bodyInv.copy(body).invert();
    const lean0 = at0(neck.at(-1)).clone().sub(at0(R.thigh).clone().add(at0(L.thigh)).multiplyScalar(0.5)).applyQuaternion(body); // bungkuk dan miring bawaan, diukur di kerangka badan
    const eyes = ['eyeup_L', 'eyeup_R'].map(n => bones.find(b => b.name.startsWith(n))); rig.faceYaw = 0;
    if (eyes[0] && eyes[1]) { const e = at0(eyes[0]).clone().sub(at0(eyes[1])).applyQuaternion(body); rig.faceYaw = Math.atan2(-e.z, e.x); face.setFromAxisAngle(Y, -rig.faceYaw / neck.length); const inv = data.get(neck.at(-1)).w.clone().invert(); const l = at0(eyes[0]).clone().sub(at0(eyes[1])).normalize(); gaze = { left: l.clone().applyQuaternion(inv), fwd: l.clone().setY(0).normalize().cross(Y).normalize().applyQuaternion(inv) }; }
    rig.upright = { ...u, stoop: Math.atan2(lean0.z, lean0.y), roll: Math.atan2(lean0.x, lean0.y) };
    for (const A of [R, L]) { // sumbu engsel lutut dan siku sesungguhnya (pose bind menekuk), bukan sumbu x model
      const kn = A.tDir.clone().cross(A.cDir), el = A.uDir.clone().cross(A.fDir);
      A.knee = kn.length() > 0.2 ? kn.normalize() : KNEE.clone().applyQuaternion(bodyInv); A.elbow = el.length() > 0.2 ? el.normalize() : ELBOW.clone().applyQuaternion(bodyInv);
    }
    for (const A of [R, L]) {
      const at = b => data.get(b).at, roots = A.fingers.filter(b => !A.fingers.some(p => p !== b && p.getObjectById(b.id))), wrist = at(A.wrist); if (!roots.length) continue;
      const hand = roots.reduce((v, b) => v.add(at(b)), new THREE.Vector3()).divideScalar(roots.length).sub(wrist).normalize(), curlAxis = new THREE.Vector3(); let rest = 0;
      for (const r of roots) { const chain = A.fingers.filter(b => r.getObjectById(b.id)), tip = at(chain.at(-1)).clone().sub(at(chain.at(-2))).normalize(); curlAxis.add(hand.clone().cross(tip)); rest += hand.angleTo(tip) / 3 / roots.length; }
      curlAxis.normalize();
      // tekukan bawaan tiap ruas sendiri-sendiri (pangkal jari hampir lurus, ruas tengah paling menekuk): dirata-rata, jari "lurus" malah bengkok 45° di tengah
      const bend = new Map();
      for (const r of roots) {
        const chain = A.fingers.filter(b => r.getObjectById(b.id)); let ref = at(chain[0]).clone().sub(wrist).normalize();
        chain.forEach((b, i) => { const next = chain[i + 1]; if (!next) { bend.set(b, bend.get(chain[i - 1]) ?? rest); return; } const seg = at(next).clone().sub(at(b)).normalize(); bend.set(b, Math.atan2(ref.clone().cross(seg).dot(curlAxis), ref.dot(seg))); ref = seg; });
      }
      A.curl = { axis: curlAxis, rest, bend };
      // pose bind kuda-kuda bertarung: telapak kaki serong (Naruto: kanan 56°, kiri 30° ke kanan). Tanpa koreksi kakinya selalu menyamping
      const toe = at(A.sole).clone().sub(at(A.ankle)); A.footYaw = -Math.atan2(toe.x, toe.z);
      if (A.palmN) { A.palmF = hand; A.palmN = hand.clone().cross(curlAxis).multiplyScalar(-1).normalize(); } // telapak = sisi tempat jari menekuk
    }
  };
  const ua = new THREE.Vector3(), fa = new THREE.Vector3(), foot = new THREE.Vector3(), local = new THREE.Vector3(), hip = new THREE.Vector3(), t = new THREE.Vector3(), c = new THREE.Vector3(), pole = new THREE.Vector3(), ik1 = new THREE.Vector3(), ik2 = new THREE.Vector3();
  // jangkauan lengan dan tinggi bahu saat berdiri (satuan model): skill memakai ini supaya pose tangannya pas di karakter mana pun
  rig.armLength = R.uLen + R.fLen;
  // titik tengah telapak (dunia): antara pergelangan dan pangkal jari, untuk efek yang harus pas di tangan
  rig.palmDir = (A, out) => { // arah hadap telapak di dunia, condong ke arah lengan bawah (semburan pendorong Iron Man)
    A.wrist.getWorldPosition(v5).sub(A.fore.getWorldPosition(v6)).normalize(); if (!A.palmN) return out.copy(v5);
    return out.copy(A.palmN).applyQuaternion(A.wrist.getWorldQuaternion(q1).multiply(q3.copy(data.get(A.wrist).w).invert())).multiplyScalar(0.8).addScaledVector(v5, 0.6).normalize();
  };
  rig.palm = (A, out) => { A.wrist.getWorldPosition(out); if (!A.fingers.length) return out; v5.set(0, 0, 0); for (const f of A.fingers) v5.add(f.getWorldPosition(v6)); return out.lerp(v5.divideScalar(A.fingers.length), 0.42); };
  rig.shoulder = data.get(R.up).at.clone();
  // x = kanal pose · lean = grup di pinggul · drop(side, x, z) = tinggi tanah di bawah telapak (satuan model) · aim = { k, dir } bidikan dua tangan (kerangka root)
  // reach = { k, R, L, pole } : pergelangan kanan/kiri menuju titik di kerangka root (satuan model, kaki di y = 0, depan +z)
  rig.apply = (x, lean, { drop, aim, reach } = {}) => {
    const g = k => x[C[k]], { k: LK, fwd, stoop, roll = 0 } = rig.upright, lift = (LK - 1) * (HIP - ANKLE) * u, air = clamp(g('air'), 0, 1);
    for (const b of bones) b.quaternion.copy(data.get(b).q);
    rig.leanQ.copy(rig.offset).multiply(q1.setFromEuler(e.set(g('bp'), g('by'), g('br'), 'ZXY')));
    bodyQ.copy(rig.leanQ).multiply(body); lean.quaternion.copy(bodyQ); // ZXY: miring berputar di sumbu terbang, juga saat badan sudah mendatar
    const low = drop ? Math.min(0, drop(R.sign, g('axR') * R.sign * u, g('azR') * u), drop(L.sign, g('axL') * u, g('azL') * u)) * (1 - air) : 0;
    lean.position.set(g('hx') * u, hipY + lift + g('hy') * u * LK + low, g('hz') * u + fwd * (1 - air));

    // punggung melengkung dibagi rata ke semua ruas tulang punggung, kepala dibagi ke ruas leher
    conj(q4.setFromEuler(e.set((g('sp') - stoop) / spine.length, g('sy') / spine.length, (g('sr') + roll) / spine.length, 'YXZ')));
    rig.chest.copy(bodyQ);
    for (const b of spine) { turn(b, q4); rig.chest.multiply(q4); }
    conj(q4.setFromEuler(e.set((g('np') + stoop * 0.15) / neck.length, g('ny') / neck.length, 0, 'YXZ'))).multiply(face);
    for (const b of neck) turn(b, q4);

    if (gaze) { lean.parent.updateMatrixWorld(true); rig.level(lean.parent, 1 - air); }
    const aimK = aim?.k ?? 0;
    for (const [A, s] of [[R, 'R'], [L, 'L']]) {
      conj(qS.setFromEuler(e.set(0, -A.sign * g('cf' + s), A.sign * g('cu' + s), 'YXZ')));
      turn(A.clav, qS);
      ua.set(g('ux' + s) * A.sign, g('uy' + s), g('uz' + s)).normalize();
      fa.set(g('fx' + s) * A.sign, g('fy' + s), g('fz' + s)).normalize();
      if (rig.splay) { const k = A.sign * rig.splay * smoothstep(-ua.y, 0.6, 0.95); ua.x += k; fa.x += k; ua.normalize(); fa.normalize(); } // lengan yang tergantung direnggangkan: pinggul dan paha model ini lebih lebar dari acuan posenya
      if (stoop || roll) for (const w of [ua, fa]) w.applyAxisAngle(KNEE, stoop).applyAxisAngle(FWD, -roll).applyQuaternion(bodyInv); // arah lengan tetap terhadap badan, bukan terhadap punggung yang ditegakkan
      if (aimK > 0.001) {
        q4.copy(rig.chest).invert();
        if (s === 'R') { // lengan kanan lurus ke sasaran, siku sedikit menekuk
          t.copy(aim.dir).applyQuaternion(q4);
          ua.lerp(v3.copy(t).addScaledVector(Y, -0.2).normalize(), aimK).normalize(); fa.lerp(v3.copy(t).addScaledVector(Y, 0.05).normalize(), aimK).normalize();
        } else { // tangan kiri menggenggam tengah lengan bawah kanan dari bawah
          lean.parent.updateMatrixWorld(true);
          const inv = lean.parent.getWorldQuaternion(q1).premultiply(q2.identity()).invert(), scale = lean.parent.scale.x;
          const toChest = (b, out) => b.getWorldPosition(out).sub(hip).applyQuaternion(inv).divideScalar(scale).applyQuaternion(q4);
          L.up.getWorldPosition(hip);
          toChest(R.fore, t); toChest(R.wrist, c);
          t.lerp(c, 0.62); t.y -= 2.4; t.addScaledVector(v3.copy(t).normalize(), -3.2); // pergelangan berhenti sebelum lengan kanan, jari yang menggenggam
          twoBone(v4.set(0, 0, 0), t, L.uLen, L.fLen, pole.set(0.5, -1, -0.1), ik1, ik2);
          ua.lerp(ik1, aimK).normalize(); fa.lerp(ik2, aimK).normalize();
        }
      }
      if (reach?.k > 0.001 && reach[s]) { // IK tangan ke titik yang diberikan skill
        lean.parent.updateMatrixWorld(true);
        const inv = lean.parent.getWorldQuaternion(q1).invert(), scale = lean.parent.scale.x;
        A.up.getWorldPosition(hip);
        t.copy(reach[s]); lean.parent.localToWorld(t);
        t.sub(hip).applyQuaternion(inv).divideScalar(scale).applyQuaternion(q4.copy(rig.chest).invert());
        pole.set(A.sign * (reach.pole?.[0] ?? 0.6), reach.pole?.[1] ?? -1, reach.pole?.[2] ?? -0.2).applyQuaternion(q4);
        twoBone(v4.set(0, 0, 0), t, A.uLen, A.fLen, pole, ik1, ik2);
        const k = (reach['k' + s] ?? reach.k) * (reach.arm ?? 1); ua.lerp(ik1, k).normalize(); fa.lerp(ik2, k).normalize();
      }
      armDirs(A, ua, fa);
      q4.setFromEuler(e.set(0, 0, A.sign * g('hp' + s)));
      for (const b of A.palms) turn(b, q4);
      // reach.palm[s] = { f, n }: arah jari dan arah hadap telapak (kerangka root). Hanya karakter yang punya tulang ibu jari.
      const want = reach?.k > 0.001 && reach.palm?.[s];
      if ((want || A.curl) && A.palmF) {
        A.up.updateMatrixWorld(true);
        const Wc = A.wrist.getWorldQuaternion(q1), d = q2.copy(Wc).multiply(q3.copy(data.get(A.wrist).w).invert()), rootQ = lean.parent.getWorldQuaternion(qS);
        v1.copy(A.palmF).applyQuaternion(d); v2.copy(A.palmN).applyQuaternion(d);
        let k = reach?.['p' + s] ?? reach?.k ?? 0;
        if (A.curl) { // model berpose bind jongkok (Naruto): puntiran pergelangan bawaannya asimetris (telapak kiri menghadap ke belakang). Sikap netral:
          // jari melanjutkan lengan bawah, telapak menghadap garis tengah badan; sikap dari skill dibaurkan di atasnya
          A.fore.getWorldPosition(v5); A.wrist.getWorldPosition(v3); v3.sub(v5).normalize();
          v4.set(-A.sign, 0, 0).applyQuaternion(bodyInv).applyQuaternion(rig.chest).applyQuaternion(rootQ); if (Math.abs(v4.dot(v3)) > 0.9) v4.set(0, -1, 0).applyQuaternion(rootQ); // lengan terentang ke samping: telapak ke bawah
          if (want) { v5.copy(want.f).applyQuaternion(rootQ).normalize(); v3.lerp(v5, k).normalize(); v6.copy(want.n).applyQuaternion(rootQ).normalize(); v4.lerp(v6, k); }
          k = 1;
        } else { v3.copy(want.f).applyQuaternion(rootQ).normalize(); v4.copy(want.n).applyQuaternion(rootQ).normalize(); }
        orient(q4, v1, v2, v3, v4);
        q4.multiply(Wc); q3.copy(Wc).slerp(q4, k);
        if (reach?.roll) { // puntiran tangan dibagi ke lengan bawah, seperti lengan sungguhan: kalau semuanya di pergelangan, pergelangannya terlihat terjepit
          A.fore.getWorldPosition(v5); v5.subVectors(A.wrist.getWorldPosition(v3), v5).normalize(); q4.copy(q3).multiply(q2.copy(Wc).invert()); if (q4.w < 0) q4.set(-q4.x, -q4.y, -q4.z, -q4.w);
          q4.setFromAxisAngle(v5, reach.roll * 2 * Math.atan2(v5.x * q4.x + v5.y * q4.y + v5.z * q4.z, q4.w)).multiply(A.fore.getWorldQuaternion(q2));
          A.fore.quaternion.copy(A.fore.parent.getWorldQuaternion(q2).invert().multiply(q4));
        }
        A.wrist.quaternion.copy(A.fore.getWorldQuaternion(q4).invert().multiply(q3));
      }
      if (A.curl) for (const b of A.fingers) { const c = g('curl' + s) + ((/Index|Middle/.test(b.name) ? 0 : 1.4) - g('curl' + s)) * rig.seal; turn(b, q4.setFromAxisAngle(A.curl.axis, c - A.curl.bend.get(b))); }
      else {
        const claw = reach?.claw ?? 0, fist = smoothstep(g('curl' + s), 0.7, 1.3), tight = A.flex ? (reach?.fist ?? rig.fist ?? 0) * fist * (1 - claw) : 0;
        for (const b of A.fingers) { const [, f, n] = claw > 0.001 ? joint(b) : [], c = g('curl' + s); turn(b, q4.setFromEuler(e.set(0, f && n === '1' ? A.sign * SPLAY[f] * claw : 0, -A.sign * (f ? c + (CLAW[n - 1] - c) * claw : c)))); if (tight > 0.001 && joint(b)[2]) turn(b, q4.slerp(q3.setFromAxisAngle(A.flex, FIST.bend[joint(b)[2] - 1] * g('curl' + s) / 1.4), tight)); }
        A.thumbs.forEach((b, i) => { const [x, y, z] = FIST.thumb[i], k = fist * (1 - claw), m = (i, to) => (THUMB[i[0]][i[1]] + (to - THUMB[i[0]][i[1]]) * tight) * k; turn(b, q4.setFromEuler(e.set(m([i, 0], x), m([i, 1], y) * A.sign, z * A.sign * tight * k, 'YXZ'))); });
      }

      // kaki: sasaran pergelangan di kerangka tanah, di udara ikut kerangka badan
      foot.set(g('ax' + s) * A.sign * u, g('ay' + s) * u + A.lift, g('az' + s) * u * LK);
      local.copy(foot); local.y = (local.y - hipY) * LK; local.applyQuaternion(rig.leanQ).add(lean.position);
      if (rig.toe) foot.y -= Math.max(0, Math.sin(g('tp' + s))) * rig.toe * u * (1 - air); // telapak lebih pendek dari acuan posenya: tumit turun supaya ujung kaki yang menjinjit tetap menyentuh tanah
      if (drop && air < 1) foot.y += drop(A.sign, foot.x, foot.z);
      foot.lerp(local, air);
      hip.copy(A.hip).applyQuaternion(bodyQ).add(lean.position);
      const kn = g('kn' + s), ty = g('ty' + s);
      pole.set(A.sign * kn, 0.05, 1).applyQuaternion(q1.setFromEuler(e.set(0, g('by'), 0)));
      pole.lerp(v3.set(A.sign * kn, 0, 1).applyQuaternion(rig.leanQ), Math.max(air, 0.35)).normalize();
      if (reach?.knee?.[s] && reach.k > 0.001) pole.lerp(v3.set(A.sign * reach.knee[s][0], reach.knee[s][1], reach.knee[s][2]), reach.k).normalize(); // berlutut: lutut ke tanah, bukan ke depan
      if (rig.soft) { const d = v3.copy(foot).sub(hip).length(), len = A.tLen + A.cLen, a = len * 0.96, m = len * 0.995; if (d > a) foot.copy(hip).addScaledVector(v3, (a + (m - a) * (1 - Math.exp((a - d) / (m - a)))) / d); } // kaki yang hampir lurus melambat dulu, lututnya tidak mengunci mendadak
      twoBone(hip, foot, A.tLen, A.cLen, pole, ik1, ik2);
      const hinge = axis.crossVectors(ik1, ik2); // lutut menekuk ke belakang: sumbu +x
      if (hinge.length() < 0.02) hinge.crossVectors(Y, pole); else hinge.normalize();
      q1.copy(bodyQ).invert();
      ik1.applyQuaternion(q1); ik2.applyQuaternion(q1); hinge.applyQuaternion(q1).normalize();
      orient(q2, A.tDir, A.knee ?? KNEE, ik1, hinge); turn(A.thigh, q2);
      orient(q3, A.cDir, A.knee ?? KNEE, ik2, hinge); q4.copy(q2).invert().multiply(q3); turn(A.calf, q4);
      // telapak: rata dengan tanah (atau ikut badan di udara)
      q1.setFromEuler(e.set(g('tp' + s), A.sign * ty + (A.footYaw ?? 0), 0, 'YXZ'));
      q2.copy(rig.leanQ).multiply(q1); q1.slerp(q2, air);
      q2.copy(bodyQ).multiply(q3).multiply(data.get(A.ankle).P).invert();
      A.ankle.quaternion.copy(q2).multiply(q1).multiply(data.get(A.ankle).w);
    }
  };
  return rig;
}
