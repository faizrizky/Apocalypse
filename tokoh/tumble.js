// Truk/drone terpental: kotak kaku yang dilempar, memantul, dan berguling di pasir (ragdoll.js), lalu menegakkan diri lagi.
import * as THREE from 'three';
import { makeBox } from './ragdoll.js';
import { LIMIT } from '../inti/drive.js';

const { smoothstep } = THREE.MathUtils;

// size = setengah ukuran kotak, lift = tinggi pusat kotak di atas titik asal model
export function makeTumbler({ size, lift, groundAt, gravity = 15, bounce = 0.3, friction = 0.35 }) {
  const box = makeBox(...size, { gravity, bounce, friction, limit: () => LIMIT });
  const self = { active: false, position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), heading: 0, hit: 0 };
  const V = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), fromP = new THREE.Vector3(), fromQ = new THREE.Quaternion();
  let age = 0, righting = -1;

  self.hurl = (position, quaternion, velocity, push, spin) => {
    if (!self.active || righting >= 0) box.reset(box.corners.map(c => V.set(c[0], c[1] + lift, c[2]).applyQuaternion(quaternion).add(position).toArray()), velocity);
    self.active = true; age = 0; righting = -1;
    box.impulse(push, spin);
  };
  // upright(heading) -> kuaternion tegak sesuai kontur tanah
  self.update = (dt, upright) => {
    age += dt; self.hit = 0;
    if (righting < 0) {
      box.step(Math.min(dt, 0.034), groundAt);
      self.hit = box.hit;
      Z.fromArray(box.axis(2)); Y.fromArray(box.axis(1)); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X);
      self.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
      self.position.fromArray(box.centre()).sub(V.set(0, lift, 0).applyQuaternion(self.quaternion));
      if (Math.hypot(Z.x, Z.z) > 0.2) self.heading = Math.atan2(Z.x, Z.z);
      if ((box.calm > 0.5 && age > 1) || (age > 7 && box.grounded)) { righting = 0; fromP.copy(self.position); fromQ.copy(self.quaternion); }
      return;
    }
    const target = upright(self.heading), far = fromQ.angleTo(target) / Math.PI; // makin terbalik, makin tinggi lompatan menegakkan diri
    righting = Math.min(1, righting + dt / (0.45 + 0.9 * far));
    const k = smoothstep(righting, 0, 1);
    self.quaternion.slerpQuaternions(fromQ, target, k);
    self.position.set(fromP.x, THREE.MathUtils.lerp(fromP.y, groundAt(fromP.x, fromP.z), k) + Math.sin(Math.PI * k) * far * size[0] * 1.6, fromP.z);
    if (righting >= 1) { self.active = false; self.hit = 4; }
  };
  return self;
}
