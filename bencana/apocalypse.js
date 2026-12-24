// Akibat ledakan di seluruh peta: kebakaran, hujan abu dan bara, dan meteor puing yang berjatuhan.
import * as THREE from 'three';
import { makeParticles } from '../inti/fx.js';
import { shockRadius, FX } from '../inti/drive.js';
import { WATER_Y } from '../inti/world.js';

const rnd = THREE.MathUtils.randFloat;

export function makeApocalypse({ scene, heightAt, weapons }) {
  const blaze = makeParticles({ max: 900, color: 0xffffff, drag: 0.8, grow: 0.6, gravity: 3, swirl: 0.8, fire: true });
  const embers = makeParticles({ max: 600, color: 0xffffff, drag: 0.05, swirl: 2.5, fire: true });
  const ash = makeParticles({ max: 800, color: 0x4a3c38, drag: 0.05, swirl: 1.2 });
  scene.add(blaze.mesh, embers.mesh, ash.mesh);

  const P = new THREE.Vector3(), V = new THREE.Vector3(), from = new THREE.Vector3();
  let fires = [], due = { ash: 0, ember: 0, meteor: 0 };

  return {
    ignite(origin) { // titik api tersebar, lebih rapat di dekat pusat
      fires = Array.from({ length: 46 }, () => {
        const a = Math.random() * 6.28, r = (25 + 190 * Math.random() ** 1.3) * FX.k;
        const x = origin.x + Math.cos(a) * r, z = origin.z + Math.sin(a) * r;
        return { x, z, y: heightAt(x, z), starts: r / shockRadius(1) + rnd(0.1, 1.5), size: rnd(1.5, 4.5) * Math.max(1, FX.k * 0.4) };
      }).filter(f => f.y > WATER_Y);
      due.meteor = -2; // jeda sebelum puing pertama jatuh
    },
    update(dt, time, doom, nuke, camera, player) {
      if (nuke.active && doom > 0.05) {
        for (const f of fires) {
          if (nuke.age < f.starts || Math.random() > dt * 14 * doom) continue;
          P.set(f.x + rnd(-1, 1) * f.size * 0.5, f.y + 0.3, f.z + rnd(-1, 1) * f.size * 0.5);
          blaze.emit(P, V.set(rnd(0, 1.5), rnd(2, 5), rnd(-0.5, 1)), rnd(0.7, 1.4), f.size * rnd(0.6, 1.2), 0.7 * doom, f.y - 0.5);
        }
        due.ash += dt * 190 * doom;
        for (; due.ash >= 1; due.ash--) {
          P.set(camera.position.x + rnd(-30, 30), camera.position.y + rnd(0, 14), camera.position.z + rnd(-30, 30));
          ash.emit(P, V.set(rnd(0.5, 3), rnd(-3, -1.2), rnd(-1, 1)), rnd(2.5, 4), rnd(0.05, 0.16), 0.9, P.y - 60);
        }
        due.ember += dt * 120 * doom;
        for (; due.ember >= 1; due.ember--) {
          P.set(camera.position.x + rnd(-35, 35), camera.position.y + rnd(-3, 8), camera.position.z + rnd(-35, 35));
          embers.emit(P, V.set(rnd(1, 6), rnd(0.2, 2.5), rnd(-2, 2)), rnd(2, 4.5), rnd(0.05, 0.14), 1, P.y - 60);
        }
        if (nuke.age < 24) due.meteor += dt * 2.2;
        for (; due.meteor >= 1; due.meteor--) { // puing jatuh di sekitar pemain, tidak tepat di atasnya
          const a = Math.random() * 6.28, r = rnd(22, 130);
          P.set(player.x + Math.cos(a) * r, 0, player.z + Math.sin(a) * r);
          P.y = heightAt(P.x, P.z);
          weapons.meteor(from.set(P.x + rnd(-70, 70), P.y + 150, P.z + rnd(-70, 70)), P);
        }
      }
      blaze.update(time); embers.update(time); ash.update(time);
    }
  };
}
