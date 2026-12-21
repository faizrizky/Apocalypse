// Mata Naruto (wujud biasa): iris menatap kamera selama kamera di depannya, selain itu menatap bidikan, dengan lirikan kecil dan kedipan. Selama jurus: lurus ke depan, sedikit ke atas.
// Irisnya gambar di atas kain putih, jadi cukup menggeser tekstur; kedipan memakai tulang kelopak atas modelnya.
import * as THREE from 'three';

const { clamp, smoothstep } = THREE.MathUtils, rnd = THREE.MathUtils.randFloat;
export function makeGaze(host, camera) {
  const { rig } = host, find = n => rig.bones.find(b => b.name.startsWith(n) && !/Compensation/.test(b.name)), maps = new Set(), v = () => new THREE.Vector3();
  host.root.traverse(o => { if (o.isMesh && /_EyeL/.test(o.material.name) && o.material.map) { o.material.map = o.material.map.clone(); o.material.map.wrapS = o.material.map.wrapT = THREE.ClampToEdgeWrapping; o.material.map.needsUpdate = true; maps.add(o.material.map); } });
  const L = find('eyeup_L'), R = find('eyeup_R'); if (!maps.size || !L || !R) return { update() {} };
  // arah wajah di ruang tulang kepala, dari garis kedua mata pada pose bind
  const at = b => rig.data.get(b).at, inv = rig.data.get(rig.headBone).w.clone().invert(), left = at(L).clone().sub(at(R)).setY(0).normalize(), fwd = left.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3(0, 1, 0); for (const a of [left, fwd, up]) a.applyQuaternion(inv);
  const lids = ['Left', 'Right'].flatMap(s => [1, 2, 3, 4, 5].map(i => [find(`EyeUp${s}${i}_`), find(`EyeDown${s}${i}_`)])).filter(([a, b]) => a && b).map(([bone, low]) => {
    const pInv = rig.data.get(bone).Pi, down = at(low).clone().sub(at(bone)); down.x = down.z = 0; const scale = bone.parent.getWorldScale(v()).x / host.root.scale.x; return { bone, drop: down.multiplyScalar(0.92 / scale).applyQuaternion(pInv), base: bone.position.clone() }; });
  const Q = new THREE.Quaternion(), P = v(), D = v(), A = v(), look = { x: 0, y: 0 }, dart = { x: 0, y: 0, t: 0 }; let blink = 9, next = 2;
  return {
    update(dt) {
      if (host.gold) return; rig.headBone.getWorldQuaternion(Q); L.getWorldPosition(P).add(R.getWorldPosition(A)).multiplyScalar(0.5); const f = A.copy(fwd).applyQuaternion(Q);
      D.copy(camera.position).sub(P).normalize(); if (D.dot(f) < 0.5) { D.copy(host.target).sub(P).normalize(); if (!(D.dot(f) > 0.3)) D.copy(f); }
      if ((dart.t -= dt) < 0) { const far = Math.random() < 0.3; Object.assign(dart, { x: rnd(-1, 1) * (far ? 0.11 : 0.02), y: rnd(-1, 1) * (far ? 0.05 : 0.012), t: far ? rnd(0.3, 0.8) : rnd(0.8, 2.6) }); }
      const busy = !!host.skill?.busy, x = busy ? 0 : clamp(D.dot(A.copy(left).applyQuaternion(Q)) * 0.7, -0.22, 0.22) + dart.x, y = busy ? 0.055 : clamp(D.dot(A.copy(up).applyQuaternion(Q)) * 0.45, -0.13, 0.13) + dart.y, k = 1 - Math.exp(-22 * dt);
      look.x += (x - look.x) * k; look.y += (y - look.y) * k; for (const m of maps) m.offset.set(-look.x, -look.y);
      blink += dt; if (blink > next) { blink = 0; next = Math.random() < 0.15 ? 0.32 : rnd(2, 5.5); } const shut = smoothstep(blink, 0, 0.06) * (1 - smoothstep(blink, 0.09, 0.2));
      for (const l of lids) { l.bone.position.copy(l.base).addScaledVector(l.drop, shut); l.bone.updateMatrixWorld(true); }
    }
  };
}
