// Super dash (Shift + maju + Spasi, atau tombol Super Dash di HP): melesat melengkung seperti pisang ke lawan; tanpa lawan (free play) melengkung ke depan. Auranya dari charge.js.
// Kamera: tertinggal di tempat semula sesaat, menyambar ke samping karakter seperti saat melempar Rasenshuriken, lalu kembali ke kamera permainan.
import * as THREE from 'three';
import { pay } from './skill.js';

const { smoothstep, lerp, clamp } = THREE.MathUtils;
const DASH = { wind: 0.7, speed: 130, free: 1.3, max: 3.6, bend: 0.95, darat: 70 }; // ngeden dulu (dtk) · m/dtk · lama tanpa lawan · batas waktu mengejar lawan · serong di awal (radian) · m/dtk menyusuri jalan (mode otomatis)
const CAM = { lag: 0.34, whip: 0.2, stay: 0.4, back: 0.55 }; // detik: tertinggal · menyambar · menyamping paling singkat · kembali

export function makeSuperDash(host, world) {
  const self = { key: { code: 'Dash' }, busy: false, reach: null, phase: 'idle', stiff: 1.6 }, h = host.hip * host.scale * 1.65;
  let t = 0, wind = 0, end = -1, live = false, was = false, grounded = false, side = 1, span = 0, lewat, jalur = false; // lewat: sasaran hanya titik di jalur (mode otomatis, main.js titikDash): dilewati, bukan direm; nilainya pengali serong. jalur: titiknya terus maju selama Shift ditahan, jadi satu dash tidak putus
  const dir = new THREE.Vector3(), V = new THREE.Vector3(), from = new THREE.Vector3(), eye = new THREE.Vector3(), out = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
  const can = () => host.active && (host.mode === 'stand' || host.mode === 'fly') && !host.ride && !host.skill?.busy;

  self.press = () => {
    if (!can()) return;
    grounded = host.mode === 'stand'; t = span = wind = 0; end = -1; live = self.busy = host.strain = true; self.phase = 'on'; self.darat = grounded;
    dir.set(Math.sin(host.heading), 0, Math.cos(host.heading)); aim(); jalur = lewat !== undefined;
    host.rush = new THREE.Vector3(); host.soar(true); // melayang di tempat, menahan tenaga
  };
  self.release = self.space = () => {};
  self.pose = () => {};
  // arah ke lawan (dikejar terus); mengembalikan sisa jaraknya, atau null bila tidak ada lawan
  function aim() { const foe = world.foe?.(host); lewat = foe?.lewat; if (!foe) return null; V.set(foe.x - host.x, foe.y - host.y, foe.z - host.z); const d = V.length(); if (d > 0.5) dir.copy(V).divideScalar(d); return d; }
  const finish = keep => {
    self.busy = host.strain = false; self.phase = 'idle'; end = t; host.vx *= keep; host.vy *= keep; host.vz *= keep; host.rush = null; if (grounded || !host.canFly) host.settle();
    world.screen.lines = world.screen.chroma = 0;
  };
  self.kill = () => { if (self.busy) world.screen.lines = world.screen.chroma = 0; host.rush = null; live = was = self.busy = host.strain = false; self.phase = 'idle'; };

  self.update = dt => {
    const i = host.input, combo = !!(host.active && i?.up && i.boost && i.brake);
    if (combo && !was && can() && !pay(host, self)) world.poor?.();
    was = combo;
    if (!self.busy) return;
    if (host.mode !== 'fly') { self.kill(); return; } // terpental ledakan di tengah jalan
    if (host.strain) { // ngeden: aura dan suara charge (charge.js) menyala, badan berbalik ke arah lesatan
      aim(); const turn = Math.atan2(dir.x, dir.z) - host.heading; host.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt)); world.shake(0.25);
      if ((wind += dt) < DASH.wind) return;
      host.strain = false; from.copy(world.camera.position); side = V.copy(from).sub(host.focus).dot(out.crossVectors(UP, dir)) < 0 ? -1 : 1; host.soar(); world.shake(2.5);
    }
    t += dt;
    const left = aim(), gap = 1.3 * h;
    if (jalur ? left === null || (left < gap && !host.input?.boost) : left === null ? t > DASH.free : left < gap || t > DASH.max) { finish(jalur ? 0.4 : left === null ? 0.1 : 0); return; } // di depan lawan: berhenti penuh
    span ||= left ?? 1;
    const v = lerp(40, jalur && grounded ? clamp(left * 1.5, 26, DASH.darat) /* melambat di tikungan */ : Math.max(DASH.speed, span / 2.5), smoothstep(t, 0, 0.3)), u = clamp(left === null ? t / DASH.free : 1 - left / span, 0, 1);
    const bend = left === null ? DASH.bend * Math.cos(Math.PI * u) : DASH.bend * (lewat ?? 1) * (1 - u) * smoothstep(span, 6, 40); // serong ke samping lalu menikung masuk, seperti lintasan Rasenshuriken
    host.rush.copy(dir).applyAxisAngle(UP, -side * bend).setY(dir.y + 0.18 * Math.abs(bend)).normalize().multiplyScalar(left === null ? v : Math.min(v, (left - gap * 0.8) / Math.max(dt, 1 / 120))); // langkah terakhir pas di depan lawan, tidak menembusnya
    if ((left === null || lewat !== undefined) && grounded) host.rush.y = (world.solid(host.x, host.z) + 0.15 * h - host.y) * 8; // dari tanah tanpa lawan: menyusuri permukaan
    world.screen.lines = 0.3 * smoothstep(t, 0, 0.15); world.screen.chroma = 0.3; world.screen.center.set(0.5, 0.5);
  };

  self.frame = (camera, dt) => {
    if (!live) return;
    if (!self.busy) t += dt;
    const ready = CAM.lag + CAM.whip + CAM.stay, leave = jalur ? ready : end < 0 ? Infinity : Math.max(ready, end + 0.15), k = 1 - smoothstep(t, leave, leave + CAM.back);
    if (t > leave + CAM.back) { live = false; return; }
    const whip = smoothstep(t, CAM.lag, CAM.lag + CAM.whip);
    out.crossVectors(UP, V.set(Math.sin(host.heading), 0, Math.cos(host.heading)));
    eye.copy(host.focus).addScaledVector(out, side * 2.7 * h).addScaledVector(V, 1.1 * h); eye.y += 0.25 * h;
    eye.lerpVectors(from, eye, whip); eye.y = Math.max(eye.y, world.solid(eye.x, eye.z) + 0.25 * h);
    const w = smoothstep(t, 0, 0.08) * k;
    camera.position.lerp(eye, w); Q.setFromRotationMatrix(M.lookAt(camera.position, host.focus, UP)); camera.quaternion.slerp(Q, Math.min(1, w * 4)); // selama kembali tetap menatap karakter
    camera.fov = lerp(camera.fov, lerp(58, 50, whip), w);
  };
  return self;
}
