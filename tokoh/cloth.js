// Jubah, kain pinggang, dan rambut yang berayun (model yang punya tulangnya: Cloak*, Cloth*, Hair*; lihat scripts/mff-glb.py).
// Tiap untai = rantai titik (verlet) yang digantung di tulang pertamanya, ditahan panjangnya, didorong keluar dari kaki dan badan, lalu tulangnya diputar mengikuti titik itu.
import * as THREE from 'three';

const KIND = { // stiff: tarikan ke bentuk asal (per detik, di pangkal dan di ujung) · drag: sisa laju per 1/60 detik · wind: seberapa jauh angin membelokkannya · out: sisi luar badan [kiri, depan]
  Cloak: { stiff: [16, 7], drag: 0.93, wind: 1.1, out: [0, -1], up: true, wide: true }, Cloth: { stiff: [16, 10], drag: 0.86, wind: 0.35, out: [0, 1], up: true }, Hair: { stiff: [34, 16], drag: 0.86, wind: 0.45, out: [0, -1] }
};

// Garis cahaya di tepi badan, dan kain atau rambut yang tembus cahaya (inti/permukaan.js): aKain = seberapa besar titik itu ikut tulang jubah, kain, atau rambut
const TIPIS = { Cloak: 1, Cloth: .8, Hair: .5 };
export function tandaiKain(model) {
  model.traverse(o => { if (!o.isMesh) return; let ada = false;
    if (o.isSkinnedMesh) { const w = o.skeleton.bones.map(b => TIPIS[/^(Cloak|Cloth|Hair)[A-Z]\d_/.exec(b.name)?.[1]] ?? 0), I = o.geometry.attributes.skinIndex, S = o.geometry.attributes.skinWeight;
      if (w.some(v => v) && !o.geometry.attributes.aKain) { const a = new Float32Array(I.count); for (let i = 0; i < I.count; i++) for (let k = 0; k < 4; k++) a[i] += w[I.getComponent(i, k)] * S.getComponent(i, k); o.geometry.setAttribute('aKain', new THREE.BufferAttribute(a, 1)); } ada = !!o.geometry.attributes.aKain; }
    for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) { m.defines ??= {}; m.defines.GARIS_K = 1; if (ada) m.defines.KAIN_K = 1; m.needsUpdate = true; } });
}

export function makeCloth(rig, root) {
  const chains = new Map();
  for (const b of rig.bones) { const m = /^((Cloak|Cloth|Hair)([A-Z]))(\d)_/.exec(b.name); if (m) (chains.get(m[1]) ?? chains.set(m[1], { ...KIND[m[2]], hair: m[2] === 'Hair', bones: [], side: m[3] }).get(m[1])).bones.push(b); }
  if (!chains.size) return null;
  const at = b => rig.data.get(b).at, v = () => new THREE.Vector3(), Q = new THREE.Quaternion(), W = new THREE.Quaternion(), I = new THREE.Quaternion(), A = v(), B = v(), D = v(), N = v(), O = v(), X = v(), yaw = new THREE.Quaternion();
  const unit = rig.hip / 1.1; // satu meter badan (pinggul 1,1 m) dalam satuan model
  for (const c of chains.values()) {
    c.bones.sort((a, b) => a.name < b.name ? -1 : 1);
    if (c.up && !c.wide && c.side !== 'F') c.out = [c.side === 'L' ? 1 : -1, 0]; // kain di samping pinggang keluarnya ke samping
    c.seg = c.bones.map((b, i) => { const next = c.bones[i + 1], prev = c.bones[i - 1], d = next ? at(next).clone().sub(at(b)) : at(b).clone().sub(at(prev)); return { b, len: d.length(), dir: d.clone().normalize(), local: d.clone().normalize().applyQuaternion(rig.data.get(b).w.clone().invert()), p: v(), old: v() }; });
  }
  // badan yang tidak boleh ditembus: paha, betis, batang badan [dari, ke, jari-jari dalam meter]
  const solid = [...['R', 'L'].flatMap(s => [[rig[s].thigh, rig[s].calf, 0.105], [rig[s].calf, rig[s].ankle, 0.09]]), [rig.R.thigh.parent, rig.chestBone, 0.14]].map(([a, b, r]) => ({ a, b, r, from: v(), to: v() }));
  const body = new THREE.Quaternion(), hang = new THREE.Quaternion(), chestRest = rig.data.get(rig.chestBone).w.clone().invert();
  let fresh = true, hWas = 1 / 90, clock = 0; const was = v(), gust = v(), move = v();
  return {
    update(dt) {
      if (!root.visible || dt <= 0) { fresh ||= !root.visible; return; }
      const S = root.scale.x, m = unit * S; root.getWorldQuaternion(yaw); rig.chestBone.getWorldQuaternion(body).multiply(chestRest); // body: arah dada, ikut rebah saat terbang
      hang.copy(yaw).slerp(body, THREE.MathUtils.smoothstep(1 - D.set(0, 1, 0).applyQuaternion(body).y, 0.3, 0.75)); // condong saat lari: kain tetap menggantung; rebah saat terbang: kain sejajar badan
      for (const s of solid) { s.a.getWorldPosition(s.from); s.b.getWorldPosition(s.to); }
      // kain dihitung ikut badan, supaya kencangnya terbang tidak mengacaukannya; lajunya terasa sebagai angin yang membelokkan arah gantungnya
      move.copy(root.position).sub(was); was.copy(root.position); if (move.length() > 60 * m) fresh = true; if (fresh) { move.set(0, 0, 0); gust.set(0, 0, 0); }
      gust.lerp(D.copy(move).divideScalar(-dt * 9 * m).clampLength(0, 1), 1 - Math.exp(-6 * dt)); clock += dt * (4 + 9 * gust.length());
      const n = fresh ? 1 : Math.min(5, Math.ceil(dt * 90)), h = Math.min(dt, 0.05) / n;
      for (const c of chains.values()) {
        c.bones[0].getWorldPosition(A); (c.head ??= A.clone()).add(move); D.copy(A).sub(c.head); const jerk = D.length(); D.multiplyScalar(jerk > 0.05 * m ? 1 - 0.05 * m / jerk : 0).add(move); // hentakan pose lebih dari 5 cm per frame dibawa serta, tidak mencambuk kain
        const start = c.head.add(D).sub(move).clone(), far = c.seg.length - 1; // pangkalnya bergerak lurus dari frame lalu, supaya langkah kecilnya halus
        for (const s of c.seg) { s.p.add(D); s.old.add(D); }
        X.set(1, 0, 0).applyQuaternion(body); O.set(c.out[0], 0, c.out[1]).applyQuaternion(body);
        for (let k = 1; k <= n; k++) {
          B.copy(start).lerp(A, k / n);
          c.seg.forEach((s, i) => {
            const from = i ? c.seg[i - 1].p : B, deep = far ? i / far : 0;
            if (c.up) D.copy(s.dir).applyQuaternion(hang); else D.copy(s.local).applyQuaternion(s.b.getWorldQuaternion(W)); // kain: bentuk asalnya terhadap arah tegak, jadi tetap menggantung saat badan membungkuk; rambut: ikut kepala
            const w = c.wind * (0.4 + 0.6 * deep); D.addScaledVector(gust, w).addScaledVector(O, Math.sin(clock - i * 1.1) * w * (0.03 + 0.13 * gust.length())).normalize(); // sedikit berkibar
            N.copy(D).multiplyScalar(s.len * S).add(from);
            if (fresh) { s.p.copy(N); s.old.copy(N); return; }
            D.copy(s.p).sub(s.old).multiplyScalar(c.drag ** (h * 60) * Math.min(2, h / hWas)); s.old.copy(s.p); s.p.add(D);
            s.p.lerp(N, 1 - Math.exp(-THREE.MathUtils.lerp(c.stiff[0], c.stiff[1], deep) * h));
            if (!c.hair) for (const half of c.wide ? [1, 0.5] : [1]) for (const b of solid) { // ujung lalu tengah ruasnya: didorong keluar dari kapsul, selalu ke sisi luar kain itu
              N.copy(from).lerp(s.p, half).sub(b.from); D.copy(b.to).sub(b.from); D.multiplyScalar(THREE.MathUtils.clamp(N.dot(D) / D.lengthSq(), 0, 1)); N.sub(D); // N: dari sumbu kapsul ke kain
              if (c.wide) N.addScaledVector(X, -N.dot(X)); // jubah selebar badan: jarak ke samping tidak dihitung
              const d = N.length(), r = (b.r + (c.wide ? 0.06 : 0)) * m; if (d >= r) continue;
              D.copy(N).multiplyScalar(1 / (d || 1)); const out = D.dot(O); if (out < 0.3) D.addScaledVector(O, 0.7 - out).normalize();
              s.p.addScaledVector(D.multiplyScalar(r).sub(N), 1 / half); s.old.copy(s.p); // berhenti di permukaan, tidak memantul
            }
            if (s.p.y < root.position.y + 0.03 * m) s.p.y = root.position.y + 0.03 * m;
            s.p.sub(from).setLength(s.len * S).add(from);
          });
          hWas = h;
        }
        c.head.copy(A);
        c.seg.forEach((s, i) => { // putar tulang dari arahnya sekarang ke arah titiknya
          D.copy(s.p).sub(i ? c.seg[i - 1].p : A).normalize(); const turn = s.show ? s.show.angleTo(D) : 0; if (turn > 20 * dt && !fresh) D.lerp(s.show, 1 - 20 * dt / turn).normalize(); (s.show ??= v()).copy(D); // paling cepat 20 rad/detik: mendarat dan lepas landas tidak menyentakkan ujungnya
          s.b.updateWorldMatrix(false, false); s.b.getWorldQuaternion(W); N.copy(s.local).applyQuaternion(W);
          W.premultiply(Q.setFromUnitVectors(N, D)); s.b.parent.getWorldQuaternion(I).invert(); s.b.quaternion.copy(I.multiply(W)); s.b.updateWorldMatrix(false, false);
        });
        c.bones[0].updateMatrixWorld(true);
      }
      fresh = false;
    }
  };
}
