// Dua wujud Kurama:
//   makeGolden : Kurama Biju (chakra emas), ditunggangi saat Naruto dalam Biju Mode. Modelnya tanpa animasi: gerakannya meniru makeBeast, ekornya digerakkan di sini.
//   makeBeast  : Kurama normal ("Kurama" oleh Witsanu Superball, CC-BY-4.0, sketchfab.com/3d-models/4740ec530150447382648c06ab3bb4b9) untuk jurus summon; memakai klip bawaannya
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const { smoothstep, lerp } = THREE.MathUtils, X = new THREE.Vector3(1, 0, 0);
export const loadKurama = onBytes => Promise.all(['kurama', 'kurama-biju'].map(n => new GLTFLoader().loadAsync(`./assets/${n}.glb`, e => onBytes?.(n, e))));

// Ekor ke-i menjangkau bola: lengkung dari pangkal ke satu titik di permukaan bola, ujungnya mengarah ke bola. Panjang lengkungnya disamakan dengan panjang ekor
// (kelebihannya menggelembung ke luar), hasilnya arah tiap ruas. Ujung-ujungnya hanya mendekat dan menyalurkan chakra, tidak mengaduk seperti tangan bunshin.
const C0 = new THREE.Vector3(), C1 = new THREE.Vector3(), C2 = new THREE.Vector3(), C3 = new THREE.Vector3(), OUT = new THREE.Vector3(), PT = new THREE.Vector3(), LAST = new THREE.Vector3();
const bend = (t, out) => { const s = 1 - t; return out.set(0, 0, 0).addScaledVector(C0, s * s * s).addScaledVector(C1, 3 * s * s * t).addScaledVector(C2, 3 * s * t * t).addScaledVector(C3, t * t * t); };
function tailCurve(i, from, ball, radius, length, dirs, time) {
  const side = i < 4 ? -1 : 1, a = side * (i === 4 ? 2.35 : 0.72 + 0.42 * (Math.abs(i - 4) - 1)) /* sudut dari puncak bola: semuanya lewat kiri dan kanan, jalur tengah kosong untuk kamera di belakang */, gap = 1.22 + 0.07 * Math.sin(time * 2.2 + i * 1.9); OUT.set(Math.sin(a) * 1.15, Math.cos(a), -0.3).normalize(); C0.copy(from); C3.copy(ball).addScaledVector(OUT, radius * gap);
  let lo = 0, hi = length; for (let n = 0; n < 11; n++) { const b = (lo + hi) / 2; C1.copy(from).add(PT.set(side * (1.1 + 0.2 * Math.abs(Math.sin(a))), 0.25 + 0.45 * Math.cos(a), -0.3).normalize().multiplyScalar(b)); C2.copy(C3).addScaledVector(OUT, b * 0.8); let l = 0; LAST.copy(from); for (let j = 1; j <= 12; j++) { bend(j / 12, PT); l += PT.distanceTo(LAST); LAST.copy(PT); } if (l < length) lo = b; else hi = b; }
  LAST.copy(from); dirs.forEach((d, j) => { bend((j + 1) / dirs.length, PT); d.copy(PT).sub(LAST).normalize(); LAST.copy(PT); }); return dirs;
}

// titik ekstrem kulit yang terutama digerakkan satu tulang, dalam ruang tulang itu (ruang mesh: +y atas, +z depan)
const extreme = (skin, bone, score) => {
  const at = skin.geometry.attributes, k = skin.skeleton.bones.indexOf(bone), A = new THREE.Vector3(), out = new THREE.Vector3(); let best = -1e9;
  for (let i = 0; i < at.position.count; i++) { let top = 0; for (let j = 1; j < 4; j++) if (at.skinWeight.getComponent(i, j) > at.skinWeight.getComponent(i, top)) top = j; if (at.skinIndex.getComponent(i, top) !== k) continue; A.fromBufferAttribute(at.position, i); const v = score(A); if (v > best) { best = v; out.copy(A); } }
  return out.applyMatrix4(skin.bindMatrix).applyMatrix4(skin.skeleton.boneInverses[k]);
};

// Kurama Biju tidak punya klip sendiri: gerakannya meniru Kurama normal (beast) yang disembunyikan. Tiap ruas badan dan kaki diarahkan sama dengan ruas pasangannya,
// lalu badan digeser dan dianggukkan supaya telapak depan dan belakang napak setinggi milik beast. still 0..1: baurkan ke pose merangkak tegak (gim, saat Chou Biju Rasenshuriken).
const TAILS = 9, LINKS = 6;
export function makeGolden(gltf, beast, wrap = m => m) {
  const model = gltf.scene, group = new THREE.Group(), bones = {}, V = () => new THREE.Vector3(), A = V(), B = V(), D = V(), E = V(), G = V(), Q = new THREE.Quaternion(), W = new THREE.Quaternion(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), PI = new THREE.Quaternion(); group.add(model); group.updateMatrixWorld(true);
  model.traverse(o => { if (!o.isMesh) bones[o.name] = o; /* termasuk tulang tanpa kulit (gigi), yang oleh pemuat glTF bukan Bone */ if (o.isMesh) { o.frustumCulled = false; o.castShadow = !/fur/.test(o.name); o.material.emissive.setRGB(1.7, 0.5, 0.045); o.material = wrap(o.material); } });
  const at = (n, out) => bones[n].getWorldPosition(out), setWorld = (b, q) => { b.quaternion.copy(b.parent.getWorldQuaternion(PI).invert().multiply(q)); b.updateMatrixWorld(true); };
  // putar satu tulang supaya ruasnya (menuju tulang anak) mengarah ke d di dunia
  const aimAt = (name, child, d) => { const b = bones[name]; at(name, A); at(child, B); Q.setFromUnitVectors(B.sub(A).normalize(), d); setWorld(b, b.getWorldQuaternion(W).premultiply(Q)); }, aim = (name, child, x, y, z) => aimAt(name, child, D.set(x, y, z).normalize());
  const basis = (m, dir, left) => { G.copy(left).addScaledVector(dir, -left.dot(dir)).normalize(); return m.makeBasis(dir, G, E.crossVectors(dir, G)); };
  const LIMBS = ['L', 'R'].flatMap(s => ['CLAVICLE_', 'SHOULDER_', 'ELBOW_', 'WRIST_', 'THIGH_', 'CLANK_', 'TOE1_', 'TOE2_'].map(n => n + s)), MOVED = ['WAIST', 'SPINE1', 'SPINE2', 'SPINE3', 'NECK', 'HEAD', ...LIMBS];
  const rest = MOVED.map(n => bones[n].quaternion.clone()), restW = Object.fromEntries(MOVED.map(n => [n, bones[n].getWorldQuaternion(new THREE.Quaternion())])), LEFT = X.clone(), SPINE = new THREE.Vector3(0, 1, 0), SNOUT = at('MOUTH_up_middle', V()).sub(at('HEAD', A)).normalize();
  const reach = (...n) => n.slice(1).reduce((k, x, i) => k + at(n[i], A).distanceTo(at(x, B)), 0), arm = reach('SHOULDER_L', 'ELBOW_L', 'WRIST_L'), leg = reach('THIGH_L', 'CLANK_L', 'TOE1_L', 'TOE2_L');
  const crown = bones.HEAD.worldToLocal(at('OPTION_00_L', V()).add(at('OPTION_00_R', A)).multiplyScalar(0.5).add(D.set(0, 1.5, 2))); // dahi di antara pangkal kedua telinga, di atas bulunya

  // ---- pose tetap: duduk bertumpu kedua tangan, dada tegak (gim, detik 6,5) ----
  aim('WAIST', 'SPINE1', 0, 0.5, 0.86); aim('SPINE1', 'SPINE2', 0, 0.42, 0.9); aim('SPINE2', 'SPINE3', 0, 0.5, 0.86); aim('SPINE3', 'NECK', 0, 0.72, 0.69); aim('NECK', 'HEAD', 0, 0.8, 0.6); setWorld(bones.HEAD, restW.HEAD);
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    aim('CLAVICLE_' + s, 'SHOULDER_' + s, k * 0.95, -0.1, 0.3); aim('SHOULDER_' + s, 'ELBOW_' + s, k * 0.3, -0.94, 0.1); aim('ELBOW_' + s, 'WRIST_' + s, k * 0.02, -0.98, 0.2); aim('WRIST_' + s, 'F_MIDDLE1_' + s, k * 0.12, -0.35, 0.93);
    aim('THIGH_' + s, 'CLANK_' + s, k * 0.75, 0.12, 0.65); aim('CLANK_' + s, 'TOE1_' + s, k * 0.25, -0.5, -0.84); aim('TOE1_' + s, 'TOE2_' + s, k * 0.05, -0.9, 0.42);
  }
  const SOLE = 2.4, PALM = 2.2, handFlat = Object.fromEntries(['L', 'R'].map(s => [s, bones['WRIST_' + s].getWorldQuaternion(new THREE.Quaternion())])), soleFlat = Object.fromEntries(['L', 'R'].map(s => [s, restW['TOE2_' + s]]));
  const still = MOVED.map(n => bones[n].quaternion.clone()), stillY = Math.min(at('TOE2_L', A).y - SOLE, at('WRIST_L', B).y - PALM), stillWaist = at('WAIST', V()).setY(at('WAIST', A).y - stillY);

  // ---- ekor ----
  const tails = Array.from({ length: TAILS }, (_, i) => Array.from({ length: LINKS }, (_, j) => bones['TAIL_' + String(1 + i * LINKS + j).padStart(2, '0')]));
  const root = bones.TAIL_00, rootQ = new THREE.Quaternion(), rootP = V(), unit = root.getWorldScale(V()).x, groupQ = new THREE.Quaternion();
  const links = tails.map(t => t.map((b, j) => ({ q: b.quaternion.clone(), out: (t[j + 1] ?? t[j]).position.clone() }))), tips = tails.map(V), qw = new THREE.Quaternion(), P = V(), N = new THREE.Quaternion();
  const spans = links.map(t => t.reduce((s, r) => s + r.out.length() * unit, 0)), dirs = Array.from({ length: LINKS }, V), ball = V(); let pouring = 0;
  // ekor menirukan ekor beast (klipnya yang luwes): tiap ekor emas mengikuti ekor beast terdekat, arah tiap ruas diambil dari tiga ruas beast
  const bb = beast.bones, mime = Array.from({ length: TAILS }, () => [V(), V(), V()]), pair = [], BT = Array.from({ length: 4 }, V);
  const follow = () => {
    if (pair.length !== TAILS) { // pasangan dicari sekali: ekor diurutkan dari kiri ke kanan di tiap badan, lalu dipasangkan menurut urutan
      const side = (t, g) => g.worldToLocal(t.getWorldPosition(A)).x, order = xs => xs.map((x, i) => i).sort((a, b) => xs[a] - xs[b]);
      const gs = order(tails.map(t => side(t[0], group))), bs = order(Array.from({ length: TAILS }, (_, m) => side(beast.bones['Tail' + (m + 1) + '1'], beast.group)));
      gs.forEach((g, r) => { pair[g] = bs[r]; });
    }
    group.getWorldQuaternion(groupQ).invert();
    for (let i = 0; i < TAILS; i++) {
      const b = [1, 2, 3].map(j => beast.bones['Tail' + (pair[i] + 1) + j]); for (let k = 0; k < 3; k++) b[k].getWorldPosition(BT[k]); BT[3].copy(BT[2]).multiplyScalar(2).sub(BT[1]);
      for (let k = 0; k < 3; k++) mime[i][k].subVectors(BT[k + 1], BT[k]).normalize().applyQuaternion(groupQ);
    }
  };
  const fan = (time, grow, pour) => { // grow 0: menjulur ke belakang (berlari), 1: mengipas di atas badan
    follow(); group.getWorldQuaternion(groupQ).invert(); root.getWorldQuaternion(rootQ).premultiply(groupQ); group.worldToLocal(root.getWorldPosition(rootP));
    tails.forEach((t, i) => {
      if (pouring > 0.001) tailCurve(i, A.copy(t[0].position).multiplyScalar(unit).applyQuaternion(rootQ).add(rootP), ball, pour.r / group.scale.x, spans[i], dirs, time);
      const s = (i - 4) / 4, a = s * 1.42; qw.copy(rootQ); P.copy(t[0].position).multiplyScalar(unit).applyQuaternion(rootQ).add(rootP);
      t.forEach((b, j) => {
        const u = j / (LINKS - 1), r = links[i][j], sway = 0.1 * u * Math.sin(time * 1.5 - u * 2.6 + i * 1.7), up = smoothstep(u, 0, 0.45), over = smoothstep(u, 0.5, 1);
        D.set(Math.sin(a) * (0.55 + 0.75 * up) + sway, lerp(0.35, 1.05, up) * Math.cos(a) + 0.18 * (1 - over) - 0.25 * over * Math.cos(a), lerp(-0.95, 0.1, up) + 0.85 * over + 0.6 * sway); // keluar ke belakang, naik mengipas, ujungnya melengkung ke depan
        // dikendarai: terbelah ke kiri dan kanan, yang tengah menjuntai ke tanah, supaya punggung dan kepalanya tidak tertutup dari kamera di belakang
        const az = i === 4 ? 0 : Math.sign(s) * (lerp(1.15, 0.8, trail) + 0.5 * Math.abs(s)) * (1 - 0.25 * u), wave = 0.16 * u * Math.sin(time * 2.1 - u * 3 + i * 1.3);
        B.set(Math.sin(az) + wave, i === 4 ? lerp(-1.4, 0.1, smoothstep(u, 0.1, 0.5)) : lerp(-0.25, -0.6, smoothstep(u, 0, 0.3)) - 0.4 * trail + 0.95 * smoothstep(u, 0.4, 1) + wave, -Math.cos(az)); { const f = u * 2, k0 = Math.min(1, Math.floor(f)), m = mime[i]; B.lerpVectors(m[k0], m[k0 + 1], f - k0).normalize(); } D.lerp(B, 1 - grow).normalize(); if (pouring > 0.001) D.lerp(dirs[j], smoothstep(pouring * 1.6 - 0.6 * (1 - u), 0, 1)).normalize();
        N.copy(qw).multiply(r.q); A.copy(r.out).applyQuaternion(N).normalize(); Q.setFromUnitVectors(A, D); N.premultiply(Q);
        b.quaternion.copy(qw).invert().multiply(N); qw.copy(N); P.addScaledVector(A.copy(r.out).applyQuaternion(N), unit * (j === LINKS - 1 ? 1.1 : 1));
      });
      tips[i].copy(P);
    });
  };

  const on = (n, out) => bb[n].getWorldPosition(out), dir = (a, b, out) => on(b, out).sub(on(a, B)).normalize(), pelvis = V(), hips = V(), chest = V(), shoulders = V(), snout = V(), ears = V(), d = V(), l = V(), jawQ = bones.CHIN.quaternion.clone();
  const point = (name, d, left, from = SPINE) => setWorld(bones[name], Q.setFromRotationMatrix(basis(M, d, left).multiply(basis(M2, from, LEFT).transpose())).multiply(restW[name]));
  let grow = 0.6, trail = 0, clock = 0;
  const self = {
    group, bones, tips, size: 1, // size: skala group terhadap skala beast, dari panjang kaki keduanya
    get stepped() { return beast.stepped; }, attack: i => beast.attack(i),
    update(dt, o = {}) {
      const { open = 0, move = 0 } = o, k = o.still ?? 0; clock += dt; beast.group.position.copy(group.position); beast.group.quaternion.copy(group.quaternion); beast.update(dt, { ...o, strain: 0 }); group.scale.setScalar(beast.group.scale.x * self.size); model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); group.updateMatrixWorld(true);
      if (k < 1) {
        MOVED.forEach((n, i) => bones[n].quaternion.copy(rest[i])); bones.WAIST.updateMatrixWorld(true);
        dir('Hip', 'Spine2', pelvis); on('L_UpLeg', hips).sub(on('R_UpLeg', B)).normalize(); dir('Spine1', 'Neck', chest); on('L_Arm', shoulders).sub(on('R_Arm', B)).normalize(); beast.face(snout); on('L_Ear', ears).sub(on('R_Ear', B)).normalize();
        ['WAIST', 'SPINE1', 'SPINE2', 'SPINE3'].forEach((n, i) => point(n, d.lerpVectors(pelvis, chest, i / 3).normalize(), l.lerpVectors(hips, shoulders, i / 3).normalize()));
        point('NECK', dir('Neck', 'Head', d).lerp(chest, 0.3).normalize(), l.addVectors(shoulders, ears).normalize()); point('HEAD', snout, ears, SNOUT);
        for (const s of ['L', 'R']) {
          aimAt('CLAVICLE_' + s, 'SHOULDER_' + s, d.copy(shoulders).multiplyScalar(s === 'L' ? 1 : -1).addScaledVector(chest, 0.25).normalize());
          for (const [n, c, p, q] of [['SHOULDER_', 'ELBOW_', '_Arm', '_ForeArm'], ['ELBOW_', 'WRIST_', '_ForeArm', '_Hand'], ['THIGH_', 'CLANK_', '_UpLeg', '_Leg'], ['CLANK_', 'TOE1_', '_Leg', '_Foot'], ['TOE1_', 'TOE2_', '_Foot', '_Toe']]) aimAt(n + s, c + s, dir(s + p, s + q, d));
          // telapak rata dengan tanah selama menapak, ikut lengan bawah atau tungkai saat terangkat
          group.getWorldQuaternion(groupQ); const lift = beast.lift(s);
          for (const [n, flat, up] of [['WRIST_' + s, handFlat[s], lift.hand], ['TOE2_' + s, soleFlat[s], lift.foot]]) { const b = bones[n]; W.copy(b.getWorldQuaternion(W)); N.copy(groupQ).multiply(flat); N.slerp(W, 0.75 * smoothstep(up, 0.02, 0.14)); setWorld(b, N); }
        }
      }
      if (k > 0) MOVED.forEach((n, i) => bones[n].quaternion.slerp(still[i], k));
      group.updateMatrixWorld(true);
      // tinggi telapak depan dan belakang disamakan dengan beast lewat angguk badan dan geseran
      const U = group.scale.x, S = beast.group.scale.x, low = (a, b, off) => { group.worldToLocal(at(a, A)); group.worldToLocal(at(b, B)); return A.y < B.y ? [A.y - off, A.z] : [B.y - off, B.z]; }, L = beast.lift('L'), R = beast.lift('R');
      const goal = (x, y) => Math.max(0, Math.min(x, y)) * S / U * (1 - k); for (let i = 0; i < 4; i++) { const [fy, fz] = low('WRIST_L', 'WRIST_R', PALM), [by, bz] = low('TOE2_L', 'TOE2_R', SOLE); model.rotation.x += THREE.MathUtils.clamp(((fy - goal(L.hand, R.hand)) - (by - goal(L.foot, R.foot))) / Math.max(12, fz - bz), -0.3, 0.3); model.updateMatrixWorld(true); }
      const [by] = low('TOE2_L', 'TOE2_R', SOLE), [fy] = low('WRIST_L', 'WRIST_R', PALM); group.worldToLocal(at('WAIST', A)); group.worldToLocal(on('Hip', B)); // pinggul di tempat pinggul beast
      model.position.set(lerp(B.x, 0, k) - A.x, -Math.min(by - goal(L.foot, R.foot), fy - goal(L.hand, R.hand)), /* yang terendah tepat di tanah: tidak melayang dan tidak tenggelam, apa pun jurusnya */ lerp(B.z, stillWaist.z - 14, k) - A.z);
      bones.CHIN.quaternion.copy(jawQ).multiply(Q.setFromAxisAngle(X, 0.55 * open)); group.updateMatrixWorld(true);
      const want = Math.max(0.05, o.fan ?? 0, o.raise > 0.8 ? 0.4 : 0); trail += (smoothstep(Math.abs(move), 24, 80) - trail) * (1 - Math.exp(-2 * dt)); grow += (want - grow) * (1 - Math.exp(-2.2 * dt)); pouring += ((o.pour?.k ?? 0) - pouring) * (1 - Math.exp(-3.2 * dt)); if (o.pour) group.worldToLocal(ball.copy(o.pour.at)); fan(clock, grow, o.pour); group.updateMatrixWorld(true);
    },
    seat(out) { return out.copy(crown).applyMatrix4(bones.HEAD.matrixWorld); }, tail: (i, out) => group.localToWorld(out.copy(tips[i])),
    muzzle(p, dir) { at('TOOTH_up1_middle', A); at('TOOTH_down1_middle', B); p.addVectors(A, B).multiplyScalar(0.5); return dir.copy(p).sub(at('MOUTH', A)).normalize(); } // titik tengah dan arah mulut yang terbuka
  };
  self.size = (beast.reach.arm / arm + beast.reach.leg / leg) / 2; return self;
}

// Kurama normal, bisa ditunggangi. Klip bawaannya: stand (diam), run (dipakai juga untuk jalan, diputar pelan), attack01 dan skill03 (serangan), skill02 (ekor tegak menegang).
// Rahang dan leher digerakkan di atas klip. seat: ubun-ubun (tempat Naruto berdiri), muzzle: titik dan arah mulut yang terbuka, diukur dari kulit modelnya.
export function makeBeast(gltf) {
  const V = () => new THREE.Vector3(), group = new THREE.Group(), model = gltf.scene, mixer = new THREE.AnimationMixer(model), act = n => { const a = mixer.clipAction(gltf.animations.find(c => c.name.endsWith('|' + n))); a.play(); a.setEffectiveWeight(0); return a; };
  const idle = act('stand'), tense = act('skill02'), run = act('run'), hits = [act('attack01'), act('skill03')], Q = new THREE.Quaternion(), bones = {}, A = V(), B = V(); let skin, hit = null, hitK = 0, turn = 0, moveK = 0;
  model.position.y = -0.18; group.add(model); tense.paused = true; for (const h of hits) { h.setLoop(THREE.LoopOnce); h.clampWhenFinished = true; h.paused = true; } // telapaknya di y = 0,18 pada berkas asli
  model.traverse(o => { if (o.isBone) bones[o.name.replace(/_0\d+$/, '')] = o; if (o.isSkinnedMesh) { skin = o; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; const m = o.material; o.material = new THREE.MeshStandardMaterial({ map: m.map, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: m.map, emissiveIntensity: 0.22 }); } });
  const upper = extreme(skin, bones.Head, p => p.z - Math.abs(p.x)), lower = extreme(skin, bones.Mouth, p => p.z - Math.abs(p.x)), crown = extreme(skin, bones.Head, p => p.y - 2 * Math.abs(p.x));
  // untuk Kurama Biju yang meniru gerakan ini: panjang tungkai dan tinggi telapak dari tanah (satuan model), diukur di klip diam
  group.updateMatrixWorld(true); const far = (...n) => n.slice(1).reduce((k, x, i) => k + bones[n[i]].getWorldPosition(A).distanceTo(bones[x].getWorldPosition(B)), 0), limbs = { arm: far('L_Arm', 'L_ForeArm', 'L_Hand'), leg: far('L_UpLeg', 'L_Leg', 'L_Foot', 'L_Toe') };
  const height = n => (bones[n].getWorldPosition(A).y - group.position.y) / group.scale.x; idle.setEffectiveWeight(1); mixer.update(0); group.updateMatrixWorld(true); const flat = { hand: Math.min(height('L_Hand'), height('R_Hand')), foot: Math.min(height('L_Toe'), height('R_Toe')) };
  const tails = Array.from({ length: 9 }, (_, i) => [1, 2, 3].map(j => bones['Tail' + (i + 1) + j])), spans = tails.map(t => t[0].getWorldPosition(A).distanceTo(t[1].getWorldPosition(B)) + 2 * t[1].getWorldPosition(A).distanceTo(t[2].getWorldPosition(B))), dirs = [V(), V(), V()], ball = V(), GQ = new THREE.Quaternion(), W = new THREE.Quaternion(), D = V(); let pouring = 0;
  const pourTails = (pour, time) => { // seperti Kurama Biju, untuk ekor tiga ruas
    group.worldToLocal(ball.copy(pour.at)); group.getWorldQuaternion(GQ);
    tails.forEach((t, i) => { tailCurve(i, group.worldToLocal(t[0].getWorldPosition(A)), ball, pour.r / group.scale.x, spans[i], dirs, time); t.forEach((b, j) => { b.getWorldPosition(A); if (j < 2) t[j + 1].getWorldPosition(B).sub(A).normalize(); else B.copy(t[2].position).normalize().transformDirection(b.matrixWorld); Q.setFromUnitVectors(B, D.copy(dirs[j]).applyQuaternion(GQ)); b.getWorldQuaternion(W); Q.multiply(W); W.slerp(Q, pouring); b.quaternion.copy(b.parent.getWorldQuaternion(Q).invert().multiply(W)); b.updateMatrixWorld(true); }); });
  };
  const self = {
    reach: limbs, lift: s => ({ hand: Math.max(0, height(s + '_Hand') - flat.hand), foot: Math.max(0, height(s + '_Toe') - flat.foot) }), face: out => out.copy(upper).applyMatrix4(bones.Head.matrixWorld).sub(bones.Head.getWorldPosition(A)).normalize(),
    group, bones, stepped: 0, // stepped: hitungan pijakan (dua per putaran klip lari)
    attack(i) { hit = hits[i % hits.length]; hit.reset(); hit.paused = false; hit.setEffectiveTimeScale(0.85); hit.play(); return hit.getClip().duration / 0.85; },
    // move: m/s, stride: m per putaran klip pada kecepatan asli, turning: berputar di tempat
    update(dt, { strain = 0, open = 0, raise = 0, move = 0, stride = 80, turning = 0, pour = null } = {}) {
      turn += (Math.min(1, Math.abs(turning)) - turn) * (1 - Math.exp(-3 * dt)); const v = Math.abs(move), walk = Math.max(smoothstep(v, 0.5, 12), 0.45 * turn); moveK += (walk - moveK) * (1 - Math.exp(-4 * dt));
      if (hit && hit.time >= hit.getClip().duration - 0.25) hit = null; hitK += ((hit ? 1 : 0) - hitK) * (1 - Math.exp(-6 * dt)); const free = (1 - hitK) * (1 - strain);
      idle.setEffectiveWeight(free * (1 - moveK)); run.setEffectiveWeight(free * moveK); tense.setEffectiveWeight(strain * (1 - hitK)); for (const h of hits) h.setEffectiveWeight(h === hit || (!hit && h.getEffectiveWeight() > 0.01) ? hitK : 0);
      idle.setEffectiveTimeScale(0.5); const D = run.getClip().duration, rate = Math.max(v / stride * D, 0.17 * turn), before = Math.floor(run.time / D * 2); run.setEffectiveTimeScale(Math.max(rate, 0.12) * (move < 0 ? -1 : 1)); tense.time = 1.95 + 0.16 * Math.sin((self.clock = (self.clock ?? 0) + dt) * 1.2);
      model.position.y = -0.18; mixer.update(dt); if (moveK > 0.35 && Math.floor(run.time / D * 2) !== before) self.stepped++;
      bones.Spine2.quaternion.multiply(Q.setFromAxisAngle(X, -0.16 * raise)); bones.Neck.quaternion.multiply(Q.setFromAxisAngle(X, -0.62 * raise)); bones.Head.quaternion.multiply(Q.setFromAxisAngle(X, -0.42 * raise)); if (open > 0.01 || !hit) bones.Mouth.quaternion.setFromAxisAngle(X, 0.08 + 1.05 * open); group.updateMatrixWorld(true);
      // telapak dan kaki terendah selalu tepat di tanah, apa pun klip dan jurusnya (strain, serangan, kepala terangkat); saat berlari dibiarkan memantul
      { // nod badan dulu supaya tapak depan dan belakang setinggi, lalu turunkan sampai yang terendah menyentuh tanah
        const fit = 1 - moveK, local = n => group.worldToLocal(bones[n].getWorldPosition(A)), low = (a, b, off) => { const p = local(a), q = local(b); return p.y < q.y ? [p.y - off, p.z] : [q.y - off, q.z]; };
        model.rotation.x = 0; group.updateMatrixWorld(true);
        for (let i = 0; i < 3 && fit > 0.01; i++) { const [fy, fz] = low('L_Hand', 'R_Hand', flat.hand), [by, bz] = low('L_Toe', 'R_Toe', flat.foot); model.rotation.x += THREE.MathUtils.clamp((fy - by) / Math.max(12, fz - bz), -0.35, 0.35) * fit; model.updateMatrixWorld(true); }
        model.position.y -= Math.min(low('L_Hand', 'R_Hand', flat.hand)[0], low('L_Toe', 'R_Toe', flat.foot)[0]) * fit; group.updateMatrixWorld(true);
      }
    },
    seat(out) { return out.copy(crown).applyMatrix4(bones.Head.matrixWorld); }, tail: (i, out) => { const [, b, c] = tails[i], l = b.getWorldPosition(A).distanceTo(c.getWorldPosition(out)); return out.addScaledVector(B.copy(c.position).normalize().transformDirection(c.matrixWorld), 0.9 * l); }, // ujungnya: seruas lagi dari tulang terakhir
    muzzle(at, dir) { A.copy(upper).applyMatrix4(bones.Head.matrixWorld); B.copy(lower).applyMatrix4(bones.Mouth.matrixWorld); at.addVectors(A, B).multiplyScalar(0.5); return dir.copy(at).sub(bones.Mouth.getWorldPosition(A)).normalize(); }
  };
  return self;
}
