// Super dash (Shift + maju + Spasi, atau tombol Super Dash di HP): melesat lurus ke lawan; tanpa lawan (free play) lurus ke depan.
// Kamera: tertinggal di tempat semula sesaat, menyambar ke samping karakter seperti saat melempar Rasenshuriken, lalu kembali ke kamera permainan.
import * as THREE from 'three';
import { pay } from './skill.js';

const { smoothstep, lerp } = THREE.MathUtils;
const DASH = { speed: 330, free: 0.85, max: 2.4 }; // m/dtk · lama tanpa lawan · batas waktu mengejar lawan
const CAM = { lag: 0.34, whip: 0.2, stay: 0.4, back: 0.55 }; // detik: tertinggal · menyambar · menyamping paling singkat · kembali

export function makeSuperDash(host, world) {
  const self = { key: { code: 'Dash' }, busy: false, reach: null, phase: 'idle', stiff: 1.6 }, h = host.hip * host.scale * 1.65;
  let t = 0, end = -1, live = false, was = false, grounded = false, side = 1;
  const dir = new THREE.Vector3(), V = new THREE.Vector3(), from = new THREE.Vector3(), eye = new THREE.Vector3(), out = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
  const can = () => host.active && (host.mode === 'stand' || host.mode === 'fly') && !host.ride && !host.skill?.busy;

  self.press = () => {
    if (!can()) return;
    grounded = host.mode === 'stand'; t = 0; end = -1; live = self.busy = true; self.phase = 'on';
    dir.set(Math.sin(host.heading), 0, Math.cos(host.heading)); aim();
    from.copy(world.camera.position); side = V.copy(from).sub(host.focus).dot(out.crossVectors(UP, dir)) < 0 ? -1 : 1;
    host.rush = V.copy(dir).multiplyScalar(60).clone(); host.soar();
  };
  self.release = self.space = () => {};
  self.pose = () => {};
  // arah ke lawan (dikejar terus); mengembalikan sisa jaraknya, atau null bila tidak ada lawan
  function aim() { const foe = world.foe?.(host); if (!foe) return null; V.set(foe.x - host.x, foe.y - host.y, foe.z - host.z); const d = V.length(); if (d > 0.5) dir.copy(V).divideScalar(d); return d; }
  const finish = keep => {
    self.busy = false; self.phase = 'idle'; end = t; host.vx *= keep; host.vy *= keep; host.vz *= keep; host.rush = null; if (grounded || !host.canFly) host.settle();
    world.screen.lines = world.screen.chroma = 0;
  };
  self.kill = () => { if (self.busy) world.screen.lines = world.screen.chroma = 0; host.rush = null; live = was = self.busy = false; self.phase = 'idle'; };

  self.update = dt => {
    const i = host.input, combo = !!(host.active && i?.up && i.boost && i.brake);
    if (combo && !was && can() && !pay(host, self)) world.poor?.();
    was = combo;
    if (!self.busy) return;
    if (host.mode !== 'fly') { self.kill(); return; } // terpental ledakan di tengah jalan
    t += dt;
    const left = aim(), gap = 1.3 * h;
    if (left === null ? t > DASH.free : left < gap || t > DASH.max) { finish(left === null ? 0.1 : 0); return; } // di depan lawan: berhenti penuh
    const v = lerp(60, DASH.speed, smoothstep(t, 0, 0.16));
    host.rush.copy(dir).multiplyScalar(left === null ? v : Math.min(v, (left - gap * 0.8) / Math.max(dt, 1 / 120))); // langkah terakhir pas di depan lawan, tidak menembusnya
    if (left === null && grounded) host.rush.y = (world.solid(host.x, host.z) + 0.15 * h - host.y) * 8; // dari tanah tanpa lawan: menyusuri permukaan
    world.screen.lines = 0.3 * smoothstep(t, 0, 0.15); world.screen.chroma = 0.3; world.screen.center.set(0.5, 0.5);
  };

  self.frame = (camera, dt) => {
    if (!live) return;
    if (!self.busy) t += dt;
    const ready = CAM.lag + CAM.whip + CAM.stay, leave = end < 0 ? Infinity : Math.max(ready, end + 0.15), k = 1 - smoothstep(t, leave, leave + CAM.back);
    if (t > leave + CAM.back) { live = false; return; }
    const whip = smoothstep(t, CAM.lag, CAM.lag + CAM.whip);
    out.crossVectors(UP, V.set(Math.sin(host.heading), 0, Math.cos(host.heading)));
    eye.copy(host.focus).addScaledVector(out, side * 2.7 * h).addScaledVector(V, 1.1 * h); eye.y += 0.25 * h;
    eye.lerpVectors(from, eye, whip); eye.y = Math.max(eye.y, world.solid(eye.x, eye.z) + 0.25 * h);
    const w = smoothstep(t, 0, 0.08) * k;
    camera.position.lerp(eye, w); Q.setFromRotationMatrix(M.lookAt(camera.position, host.focus, UP)); camera.quaternion.slerp(Q, Math.min(1, w * 4)); // selama kembali tetap menatap karakter camera.fov = lerp(camera.fov, lerp(58, 50, whip), w);
  };
  return self;
}
