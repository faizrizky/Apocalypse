// Roket, ledakan berlapis (kilat, bola api, asap, percikan, gelombang kejut, bekas gosong), dan drum sasaran.
import * as THREE from 'three';
import { bertekstur } from './foto.js';
import { makeParticles } from './fx.js';
import { stepShot } from './drive.js';
import { SCARS, syncScars, MAP } from './world.js';

const rnd = THREE.MathUtils.randFloat;

// launchSound: dipanggil tiap peluncuran, mengembalikan { stop(fade) } yang dihentikan halus saat peluru mengenai sesuatu
export function makeWeapons({ scene, heightAt, dust, onExplode, onNuke, onSun, onHit = () => {}, targets = () => [], launchSound, reach = () => 1 }) {
  const fire = makeParticles({ max: 1200, color: 0xffffff, drag: 3, grow: 2.2, gravity: 2.5, swirl: 0.5, fire: true });
  const smoke = makeParticles({ max: 1200, color: 0x3a2a24, drag: 1.6, grow: 3, gravity: 1.2, swirl: 1.2 });
  const sparks = makeParticles({ max: 900, color: 0xffffff, drag: 0.7, gravity: -14, fire: true });
  scene.add(fire.mesh, smoke.mesh, sparks.mesh);

  // lampu selalu ada di scene (menambah/menghapus lampu memicu kompilasi ulang shader)
  const light = new THREE.PointLight(0xff8a30, 0, 60, 1.6);
  scene.add(light);

  const pool = (count, make) => {
    const items = Array.from({ length: count }, () => { const m = make(); m.visible = false; m.layers.set(1); scene.add(m); return m; });
    let n = 0;
    return { items, next: () => items[n++ % count] };
  };
  const additive = color => new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const flashes = pool(6, () => new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), additive(new THREE.Color(5, 3, 1.2))));
  const rings = pool(6, () => new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), additive(new THREE.Color(1.6, 1.1, 0.7))));
  const scorches = pool(24, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 16, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x120804, alphaMap: scorchMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }));
    m.frustumCulled = false;
    return m;
  });
  const rockets = pool(90, () => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.7, 4, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(10, 5, 1.5), fog: false }));
    m.userData = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0 };
    return m;
  });

  // drum bahan bakar sebagai sasaran; meledak berantai dan muncul lagi
  const barrelGeo = new THREE.CylinderGeometry(0.6, 0.6, 1.6, 16);
  const barrelMat = bertekstur(new THREE.MeshStandardMaterial({ color: 0xb3261a, metalness: 0.6, roughness: 0.45 }), 'cat');
  const barrels = [[-8, 28], [-9.3, 29], [-7.6, 29.6], [-22, 10], [-23.2, 10.6], [-14, -22], [12, -30], [13.3, -29.4], [-35, 45], [30, 8], [31, 9.2], [2, 92]].map(([x, z]) => {
    const mesh = new THREE.Mesh(barrelGeo, barrelMat);
    mesh.position.set(x, heightAt(x, z) + 0.75, z);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return { mesh, x, y: mesh.position.y, z, r: 1, dead: 0, fuse: 0 };
  });

  const P = new THREE.Vector3(), V = new THREE.Vector3();
  const burst = (system, at, count, speed, life, size, alpha, ground, up = 0) => {
    for (let i = 0; i < count; i++) {
      V.randomDirection().multiplyScalar(rnd(0.3, 1) * speed);
      V.y = Math.abs(V.y) + up;
      system.emit(at, V, rnd(...life), rnd(...size), alpha, ground);
    }
  };

  function explode(at, power = 1) {
    const ground = heightAt(at.x, at.z);
    const flash = flashes.next();
    flash.position.copy(at); flash.userData.age = 0; flash.userData.power = power;
    burst(fire, at, 45 * power, 14, [0.45, 1], [0.9, 2.2], 0.95, ground - 1, 2);
    burst(smoke, at, 30 * power, 9, [2.2, 4.5], [1.4, 3], 0.6, ground - 0.5, 3);
    burst(sparks, at, 90 * power, 30, [0.5, 1.6], [0.08, 0.22], 1, ground, 8);
    light.position.copy(at).y += 2;
    light.intensity = 900 * power;
    if (at.y - ground < 2.5) { // kena tanah: cincin pasir, debu, bekas gosong
      const ring = rings.next();
      ring.position.set(at.x, ground + 0.4, at.z); ring.userData.age = 0;
      for (let i = 0; i < 50 * power; i++) {
        const a = Math.random() * 6.28, s = rnd(8, 18);
        dust.emit(P.set(at.x, ground + 0.4, at.z), V.set(Math.cos(a) * s, rnd(0.5, 4), Math.sin(a) * s), rnd(1.5, 3), rnd(1, 2), 0.45, ground);
      }
      if (MAP.id !== 'city') { /* di kota jelaga dan kawahnya digambar rusak.js */ const mark = scorches.next(), size = 7 * power, pos = mark.geometry.attributes.position, uv = mark.geometry.attributes.uv;
      for (let i = 0; i < pos.count; i++) { // tempelkan bekas ke kontur pasir
        const x = at.x + (uv.getX(i) - 0.5) * size, z = at.z - (uv.getY(i) - 0.5) * size;
        pos.setXYZ(i, x, heightAt(x, z) + 0.06, z);
      }
      pos.needsUpdate = true;
      mark.userData.age = 0; mark.visible = true; }
      crater(at.x, at.z, 3.2 * power, 0.5 * power);
    }
    for (const b of barrels) if (!b.dead && !b.fuse && Math.hypot(b.x - at.x, b.y - at.y, b.z - at.z) < 7 * power) b.fuse = rnd(0.08, 0.25);
    onExplode(at, power);
  }

  // kawah sebesar ledakannya (semua karakter memakai explode). Slot parit terbatas (8): yang diganti slot kosong atau kawah terkecil, jadi kawah jurus besar tidak terhapus oleh ledakan kecil
  function crater(x, z, width, depth) {
    const free = SCARS.find(s => s.depth <= 0), small = free ?? SCARS.reduce((a, b) => a.width * a.depth < b.width * b.depth ? a : b);
    if (!free && small.width * small.depth >= width * depth) return;
    Object.assign(small, { ax: x, az: z, bx: x, bz: z + 0.01, width, depth, heat: 0.4 }); syncScars();
  }

  const cooldown = { rocket: 0, nuke: 0 };
  // toSun: target berada di arah matahari, jadi roket "sampai" setelah terbang beberapa saat
  function shoot(from, target, { nuke = false, toSun = false, size = 1, foe = false } = {}) {
    const kind = nuke ? 'nuke' : 'rocket';
    if (cooldown[kind] > 0) return false;
    cooldown[kind] = nuke ? 0.22 : 0.3;
    const rocket = rockets.next(), u = rocket.userData;
    u.pos.copy(from);
    u.vel.copy(target).sub(from).normalize().multiplyScalar((nuke ? 120 : 110) * (toSun ? 1 : reach()));
    Object.assign(u, { life: toSun ? 1.8 : 4 * Math.sqrt(reach()), nuke, toSun, foe, meteor: false, sound: launchSound?.() });
    rocket.scale.setScalar((nuke ? 3 : 1) * size);
    rocket.position.copy(from);
    rocket.lookAt(target);
    rocket.visible = true;
    burst(fire, from, nuke ? 25 : 8, nuke ? 8 : 5, [0.1, 0.35], [0.4, 0.9], 0.8, from.y - 5);
    return true;
  }
  function meteor(from, target) { // puing menyala yang jatuh dari langit
    const rocket = rockets.next(), u = rocket.userData;
    u.pos.copy(from);
    u.vel.copy(target).sub(from).normalize().multiplyScalar(rnd(60, 90));
    Object.assign(u, { life: 6, nuke: false, toSun: false, meteor: true, sound: null });
    rocket.scale.setScalar(rnd(4, 9));
    rocket.position.copy(from);
    rocket.lookAt(target);
    rocket.visible = true;
  }

  function update(dt, time) {
    cooldown.rocket -= dt; cooldown.nuke -= dt;
    for (const rocket of rockets.items) {
      if (!rocket.visible) continue;
      const u = rocket.userData;
      u.life -= dt;
      const hit = stepShot(u.pos, u.vel, dt, heightAt, u.foe || u.meteor ? barrels : [...barrels, ...targets()]);
      if (hit && !u.foe && !u.meteor) onHit(hit);
      rocket.position.copy(u.pos);
      smoke.emit(u.pos, V.set(rnd(-0.5, 0.5), rnd(0, 0.8), rnd(-0.5, 0.5)), rnd(0.6, 1.1) * (u.nuke ? 2 : 1), rnd(0.35, 0.6) * (u.nuke ? 2.5 : 1), 0.35, u.pos.y - 5);
      if (u.meteor) fire.emit(u.pos, V.set(rnd(-1, 1), rnd(0, 2), rnd(-1, 1)), rnd(0.4, 0.8), rnd(1.2, 2.4), 0.8, u.pos.y - 9);
      if (hit) u.nuke ? onNuke(hit) : explode(new THREE.Vector3(hit.x, hit.y, hit.z), u.meteor ? 1.6 : 1);
      else if (u.toSun && u.life <= 0) onSun();
      else if (u.nuke && u.life <= 0) onNuke({ x: u.pos.x, y: heightAt(u.pos.x, u.pos.z), z: u.pos.z }); // dibidik ke langit atau terlalu jauh: meledak di tanah di bawahnya, bukan hilang
      if (hit || u.life <= 0) { rocket.visible = false; u.sound?.stop(0.45); u.sound = null; }
    }
    for (const b of barrels) {
      if (b.fuse > 0 && (b.fuse -= dt) <= 0) {
        b.fuse = 0; b.dead = 10; b.mesh.visible = false;
        explode(new THREE.Vector3(b.x, b.y, b.z), 1.3);
      } else if (b.dead > 0 && (b.dead -= dt) <= 0) { b.dead = 0; b.mesh.visible = true; }
    }
    for (const f of flashes.items) {
      const age = f.userData.age += dt;
      f.visible = age < 0.14;
      f.scale.setScalar((0.4 + age * 16) * (f.userData.power ?? 1));
      f.material.opacity = Math.max(0, 1 - age / 0.14);
    }
    for (const r of rings.items) {
      const age = r.userData.age += dt;
      r.visible = age < 0.5;
      r.scale.setScalar(1 + age * 30);
      r.material.opacity = Math.max(0, 1 - age / 0.5) * 0.25;
    }
    for (const s of scorches.items) if (s.visible) {
      const age = s.userData.age += dt;
      s.material.opacity = Math.min(0.8, (30 - age) / 10);
      s.visible = age < 30;
    }
    light.intensity *= Math.exp(-9 * dt);
    fire.update(time); smoke.update(time); sparks.update(time);
  }

  // kembali ke menu: peluru yang masih terbang dan desingnya ikut hilang
  const clear = () => { for (const r of rockets.items) { r.visible = false; r.userData.sound?.stop(0.2); r.userData.sound = null; } };

  // pindahkan semua drum ke titik baru (ganti peta); titik yang kurang diulang dari awal daftar
  const DESERT_BARRELS = barrels.map(b => [b.x, b.z]);
  const placeBarrels = (points = DESERT_BARRELS) => barrels.forEach((b, i) => {
    if (!points.length) return; const [x, z] = points[i % points.length]; b.x = x; b.z = z; b.y = heightAt(x, z) + 0.75; b.dead = 0; b.fuse = 0;
    b.mesh.position.set(x, b.y, z); b.mesh.visible = true;
  });
  return { shoot, meteor, explode, update, clear, barrels, placeBarrels };
}

const scorchMap = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 90; i++) { // bercak acak supaya tepinya tidak bulat sempurna
    const a = Math.random() * 6.28, d = Math.random() ** 1.5 * 40, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 6 + Math.random() * 16;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,0.4)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return new THREE.CanvasTexture(c);
})();
