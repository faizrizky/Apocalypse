// Ledakan Genkidama 1000% (Super Saiyan Blue dan Ultra Instinct), ditumpuk di atas ledakan biasa (makeNova di bijuudama.js):
//   dinding gelombang kejut menyapu gurun, cincin awan bertingkat di langit, ledakan susulan di sekeliling kubah, bongkahan tanah terlempar, petir raksasa
// semua ukuran kelipatan R (jari-jari ledakan), detik dihitung sejak hantaman
import * as THREE from 'three';
import { put, tint, NOISE, FACE, FLAT, BALL, RING, CORE } from './bijuudama.js';
import { crackle } from './thor.js';
import { makeBoltMesh } from '../inti/lightning.js';

const rnd = THREE.MathUtils.randFloat, { smoothstep } = THREE.MathUtils, UP = new THREE.Vector3(0, 1, 0), ROCKS = 240;
const FRONT = `uniform float time, k; uniform vec3 tint; varying vec3 o, n, v; ${NOISE} ${FACE}
  void main(){ float a = atan(o.x, o.z), y = o.y + .5, w = fbm(vec2(a * 14., y * 2.5 - time * 1.6)), s = fbm(vec2(a * 40., y * 5. - time * 3.));
    float top = smoothstep(.25 + .75 * w, .0, y); gl_FragColor = vec4(mix(tint * .55, vec3(1.1, 1.2, 1.35), smoothstep(.45, .8, s) * (1. - y)) * (.4 + s), top * k * .7); }`;
export function makeDoom(world) {
  const { scene, camera } = world, v = () => new THREE.Vector3(), P = v(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = v(), sphere = new THREE.SphereGeometry(1, 40, 28), flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const front = put(scene, new THREE.CylinderGeometry(1, 0.97, 1, 96, 1, true), BALL, FRONT, { tint: tint([0.35, 0.6, 1.3]) }, { order: 4 });
  const halos = [0, 1, 2, 3].map(i => put(scene, flat, FLAT, RING, { tint: tint(i % 2 ? [0.9, 1, 1.2] : [0.3, 0.55, 1.3]) }, { order: 3, add: true }));
  const pops = Array.from({ length: 9 }, (_, i) => put(scene, sphere, BALL, CORE, { tint: tint(i % 3 ? [0.1, 0.3, 1.3] : [0.5, 0.7, 1.3]), own: { value: 1 }, fade: { value: -1 } }, { order: 3, side: THREE.FrontSide }));
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 1, emissive: 0x123a90, emissiveIntensity: 0.5, flatShading: true, fog: false }), ROCKS); rocks.frustumCulled = false; rocks.visible = false; scene.add(rocks);
  const bits = Array.from({ length: ROCKS }, () => ({ v: v(), axis: v(), size: 1, spin: 1 })), bolt = makeBoltMesh(scene, [3, 5, 9]), at = v(); let R = 0, age = 99, due = 0, hit = false;
  const hide = () => { for (const m of [front, ...halos, ...pops, rocks, bolt]) m.visible = false; age = 99; };
  return {
    hide,
    start(point, size) {
      at.copy(point); R = size; age = 0; due = 0; hit = false;
      pops.forEach((m, i) => { const a = i * 2.4 + rnd(0, 1), up = rnd(0.05, 1.1), d = rnd(0.85, 1.35); m.at = v().set(Math.cos(a) * d, up, Math.sin(a) * d).multiplyScalar(R).add(at); m.from = 0.7 + i * 0.36 + rnd(0, 0.2); m.R = R * rnd(0.16, 0.36); });
      for (const b of bits) { const a = rnd(0, 6.283), s = rnd(0.25, 0.95) * R; b.v.set(Math.cos(a) * s, rnd(0.45, 1.25) * R, Math.sin(a) * s); b.axis.randomDirection(); b.size = R * 0.034 * Math.random() ** 2.5 + R * 0.004; b.spin = rnd(1, 5); }
      const a = world.audio(); a?.play('nuclear', { volume: 2.6, rate: 0.55, wet: 0.7 }); a?.play('bassDrop', { volume: 3.2, rate: 0.5, wet: 0.5 }); a?.play('rumble', { volume: 2.4, rate: 0.4, length: 7, wet: 0.6 }); for (const s of [0.9, 1.5, 2.2, 3, 3.9]) a?.play('massive', { volume: 1.9, rate: rnd(0.45, 0.75), delay: s, wet: 0.7 });
    },
    update(dt, time) {
      if (age > 8) return; const t = age += dt, out = 1 - smoothstep(t, 5, 7.4); if (t > 7.5) { hide(); return; }
      const r = R * (0.3 + 1.15 * t); if (front.show(P.copy(at).setY(at.y + R * 0.1), 1, time, smoothstep(t, 0.15, 0.5) * (1 - smoothstep(t, 3, 4.6)))) front.scale.set(r, R * 0.34, r);
      const near = Math.hypot(camera.position.x - at.x, camera.position.z - at.z); if (!hit && r > near) { hit = true; world.flash(0.45); world.shake(18); world.audio()?.whoosh(3); } // gelombangnya sampai ke kamera
      halos.forEach((m, i) => { const q = t - 0.5 - i * 0.4; m.show(P.copy(at).setY(at.y + R * (0.7 + 0.65 * i)), R * (0.5 + (3.4 - 0.5 * i) * (1 - Math.exp(-Math.max(0, q) * 0.8))), time, 0.55 * smoothstep(q, 0, 0.4) * (1 - smoothstep(q, 2.8, 4.8))); });
      for (const m of pops) { const q = t - m.from; m.material.uniforms.fade.value = -0.3 + 1.5 * smoothstep(q, 0.7, 1.9); m.show(m.at, m.R * (1 - Math.exp(-Math.max(0, q) * 5)) * (1 + 0.15 * q), time, q > 0 && q < 1.95 ? 1 : 0); }
      rocks.visible = true; bits.forEach((b, i) => { P.copy(at).addScaledVector(b.v, t); P.y -= 0.22 * R * t * t; rocks.setMatrixAt(i, M.compose(P, Q.setFromAxisAngle(b.axis, b.spin * t), S.setScalar(b.size * out))); }); rocks.instanceMatrix.needsUpdate = true;
      if ((due -= dt) <= 0) { due = 0.07; const list = []; if (t > 0.35 && t < 5) { crackle(list, at, R * (1.05 + 0.1 * t), 7, R * 0.012, camera); crackle(list, P.copy(at).addScaledVector(UP, R * 1.6), R * 0.9, 4, R * 0.009, camera); } bolt.set(list); bolt.visible = list.length > 0; }
      if (t < 5) world.shake(7 * (1 - t / 5.5));
    }
  };
}
