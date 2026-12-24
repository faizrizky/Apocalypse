// Satu ledakan nuklir: kilat, bola api, kubah gelombang kejut, dan bongkahan membara yang terlempar.
// Awan jamurnya digambar oleh nukepass.js dari origin + age.
import * as THREE from 'three';
import { shockRadius, NUKE_LIFE, FX } from '../inti/drive.js';

const rnd = THREE.MathUtils.randFloat;
const DEBRIS = 140;

export function makeNuke({ scene, heightAt }) {
  const additive = color => new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const fireball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), additive(new THREE.Color(10, 6, 3)));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 20, 0, Math.PI * 2, 0, Math.PI / 2), additive(new THREE.Color(1.3, 0.8, 0.5)));
  const debris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.2, 0.15), fog: false }), DEBRIS);
  debris.frustumCulled = false;
  for (const m of [fireball, shell, debris]) { m.visible = false; m.layers.set(1); scene.add(m); }

  const origin = new THREE.Vector3(), dummy = new THREE.Object3D();
  const chunks = Array.from({ length: DEBRIS }, () => ({ v: new THREE.Vector3(), size: 0, spin: 0 }));
  const state = { k: 1, active: false, age: 0, radius: 0, previous: 0, origin, flash: 0, glow: 0, glowY: 0 };

  state.detonate = (x, z) => {
    state.k = FX.k; // skala terkunci saat meledak (kota 10x)
    origin.set(x, heightAt(x, z), z);
    for (const c of chunks) {
      const a = Math.random() * 6.28, out = rnd(15, 85);
      c.v.set(Math.cos(a) * out, rnd(35, 110), Math.sin(a) * out);
      c.size = 0.4 + Math.random() ** 3 * 3.2;
      c.spin = rnd(-6, 6);
    }
    Object.assign(state, { active: true, age: 0, radius: 0, previous: 0 });
  };

  state.stop = () => {
    state.active = fireball.visible = shell.visible = debris.visible = false;
    state.glow = state.flash = 0;
  };

  state.update = dt => {
    if (!state.active) return;
    const age = state.age += dt;
    state.previous = state.radius;
    const k = state.k;
    state.radius = age * 130 * k;

    fireball.visible = age < 2.5;
    fireball.position.set(origin.x, origin.y + 14 * k, origin.z);
    fireball.scale.setScalar((8 + 40 * (1 - Math.exp(-age * 3)) + rnd(-0.8, 0.8)) * k);
    fireball.material.opacity = Math.max(0, 1 - age / 2.5) ** 1.5;

    shell.visible = state.radius < 700 * k;
    shell.position.copy(origin);
    shell.scale.setScalar(Math.max(0.1, state.radius));
    shell.material.opacity = 0.16 * Math.max(0, 1 - state.radius / (700 * k));

    debris.visible = age < 9;
    if (debris.visible) {
      chunks.forEach((c, i) => {
        dummy.position.set(origin.x + c.v.x * age * k, origin.y + (c.v.y * age - 11 * age * age) * k, origin.z + c.v.z * age * k);
        dummy.rotation.set(age * c.spin, age * c.spin * 0.7, 0);
        dummy.scale.setScalar(dummy.position.y < origin.y - 8 * k ? 0 : c.size * k * Math.max(0, 1 - age / 9));
        dummy.updateMatrix();
        debris.setMatrixAt(i, dummy.matrix);
      });
      debris.instanceMatrix.needsUpdate = true;
    }

    state.glowY = origin.y + (30 + Math.min(age, 12) * 9) * k;
    state.glow = (9000 * Math.exp(-age / 2.6) + 900 * Math.max(0, 1 - age / 28)) * k * k;
    state.flash = age < 0.5 ? 1 : Math.max(0, 1 - (age - 0.5) / 3.2) ** 2; // satu kilat, meredup pelan

    if (age >= NUKE_LIFE) state.stop();
  };
  return state;
}
