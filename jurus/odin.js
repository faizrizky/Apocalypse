// Kemegahan mode All Father, di luar badan Thor: lingkaran rune di tanah, batu terangkat, pilar ke langit, gelombang kejut bertingkat,
// petir merambat di tanah, dan badai sambaran yang terus mengikuti selama mode kuning. Dipanggil dari allfather.js.
import * as THREE from 'three';
import { makeBoltMesh, jagged, ribbon } from '../inti/lightning.js';
import { AURA_VERT, AURA_FRAG } from './ssb.js';
import { makeGroundAura, carry } from './aura.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, clamp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

export function makeOdinFx(host, world) {
  const { scene, camera, heightAt, dust } = world, hammer = host.hammer, h = host.hip * host.scale * 1.65;
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide };
  const put = m => { m.visible = false; m.frustumCulled = false; m.layers.set(1); scene.add(m); return m; };

  const circle = makeGroundAura(host, world, { tint: [2.6, 1.45, 0.28], runes: true });

  const pillar = put(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 1, 64, 40, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ ...add, vertexShader: AURA_VERT,
    fragmentShader: AURA_FRAG.slice(0, AURA_FRAG.lastIndexOf('}')) + 'gl_FragColor.rgb = gl_FragColor.bgr * vec3(1., 1.05, .3); }',
    uniforms: { time: { value: 0 }, power: { value: 0 }, flare: { value: 3 }, white: { value: 0.5 }, tint: { value: new THREE.Color(0.05, 0.7, 2.3) } } })));

  const ringGeo = new THREE.RingGeometry(0.9, 1, 128).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 5 }, () => put(new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ ...add, color: new THREE.Color(5, 2.8, 0.5) }))));
  const waves = []; // { x, y, z, age, size }
  const wave = (size, delay = 0) => waves.push({ x: host.x, y: heightAt(host.x, host.z), z: host.z, age: -delay, size });

  const ROCKS = 70, rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.95, flatShading: true, emissive: 0x2a1800 }), ROCKS);
  rocks.visible = false; rocks.frustumCulled = false; rocks.castShadow = true; scene.add(rocks);
  const stones = Array.from({ length: ROCKS }, () => ({ a: rnd(0, 6.28), d: rnd(1.6, 7), y: rnd(0.15, 2.4), s: rnd(0.025, 0.1), spin: rnd(-3, 3), p: new THREE.Vector3(), v: new THREE.Vector3(), land: new THREE.Vector3(), flung: 0, home: 1 }));
  const dummy = new THREE.Object3D();

  const veins = makeBoltMesh(scene, [6, 3.6, 0.5]), follow = carry(veins, host);
  const P = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Vector3();
  let presence = 0, glory = 0, veinDue = 0, stormDue = 0, boom = 9, mode = 'stand';

  const storm = (n, near, far, from, gap, power) => { // sambaran melingkar, makin lama makin jauh; sisi kamera (depan Thor) dikosongkan supaya layar tidak tertutup
    for (let i = 0; i < n; i++) { const a = host.heading + 1 + (i * 0.618 % 1) * 4.3, d = h * (near + (far - near) * i / n); host.strikes.add({ x: host.x + Math.sin(a) * d, z: host.z + Math.cos(a) * d, power: rnd(0.8, 1.3) * power, delay: from + i * gap, loud: i % 7 === 3, mute: i % 7 !== 3 }); }
  };
  const shock = (k = 1) => {
    boom = 0; for (let i = 0; i < 3; i++) wave(h * (14 + 14 * i) * k, i * 0.16);
    const y = heightAt(host.x, host.z);
    for (let i = 0; i < 120 * k; i++) { const a = Math.random() * 6.28, s = rnd(14, 40) * k; dust.emit(P.set(host.x, y + 0.3, host.z), V.set(Math.cos(a) * s, rnd(0.4, 5), Math.sin(a) * s), rnd(1, 2.4), rnd(1.2, 3.5), 0.4, y); }
  };
  // akar petir merambat di tanah dari kaki Thor
  const vein = (out, reach, width) => {
    let a = rnd(0, 6.28), x = host.x, z = host.z; const step = reach / 8, pts = [new THREE.Vector3(x, heightAt(x, z) + 0.07 * h, z)];
    for (let i = 0; i < 8; i++) { a += rnd(-0.6, 0.6); x += Math.cos(a) * step; z += Math.sin(a) * step; pts.push(new THREE.Vector3(x, heightAt(x, z) + 0.07 * h + (Math.random() < 0.2 ? rnd(0, 0.5) * h : 0), z)); }
    ribbon(pts.flatMap((p, i) => i < 8 ? jagged(p, pts[i + 1], step * 0.2, 2).slice(0, -1) : [p]), width, camera, out);
  };

  return {
    burst() {
      shock(1.3); storm(30, 14, 48, 0.3, 0.06, 1.15);
      host.strikes.add({ to: hammer.head, power: 1, life: 0.5, delay: 0.5, mute: true });
      for (const s of stones) { s.flung = 1; s.home = 0; s.v.set(s.p.x - host.x, 0, s.p.z - host.z).normalize().multiplyScalar(rnd(12, 34)).setY(rnd(8, 26)); }
    },
    // on = adegan skill berjalan, t = detiknya, gold = mode kuning menetap, charge = 0..1 tenaga mengumpul
    update(dt, time, { on, t, gold, charge, rage }) {
      presence = approach(presence, on || gold ? 1 : 0, 2.5, dt); glory = approach(glory, gold ? 1 : 0, gold ? 5 : 2, dt); boom += dt;
      if (gold && host.mode !== mode && (host.mode === 'launch' || host.mode === 'touch')) { shock(0.8); storm(9, 4, 12, 0.05, 0.07, 1.1); world.shake(3); world.flash(0.12); }
      mode = host.mode;
      const ground = heightAt(host.x, host.z), airborne = host.y - ground > 2 * h;

      const lit = Math.max(on ? smoothstep(charge, 0, 0.8) : 0, glory);
      const flare = Math.exp(-boom * 1.3) * glory;
      circle.update(dt, lit * (1.15 + 0.2 * Math.sin(time * 3) + 1.2 * flare), h * (1.2 + 2 * lit + 5 * flare), 1 + 3 * flare);

      const column = gold ? Math.exp(-boom * 0.9) : 0, standing = glory * 0.3;
      pillar.visible = column + standing > 0.01;
      if (pillar.visible) {
        const wide = h * (0.7 + 1.5 * column);
        pillar.position.set(host.x, host.y - 0.4 * h, host.z); pillar.scale.set(wide, h * (9 + 50 * column), wide);
        pillar.material.uniforms.time.value = time * 1.3; pillar.material.uniforms.power.value = 0.055 * standing / 0.3 + 0.11 * column;
      }

      for (let i = waves.length - 1; i >= 0; i--) if ((waves[i].age += dt) > 1.4) waves.splice(i, 1);
      rings.forEach((r, i) => {
        const w = waves[waves.length - 1 - i]; r.visible = !!w && w.age > 0; if (!r.visible) return;
        const k = w.age / 1.4; r.position.set(w.x, w.y + 0.2 * h, w.z); r.scale.setScalar(1 + w.size * (1 - (1 - k) ** 3)); r.material.opacity = (1 - k) ** 2 * 0.8;
      });
      // cincin udara yang membiaskan layar saat ledakan
      if (boom < 1) { C.copy(host.focus).project(camera); world.screen.wave.set(C.x * 0.5 + 0.5, C.y * 0.5 + 0.5, boom * 1.3, (1 - boom) ** 1.5); }
      else if (boom < 1.2) world.screen.wave.w = 0;

      rocks.visible = presence > 0.02;
      if (rocks.visible) {
        const rise = on && !gold ? smoothstep(charge, 0, 1) : 1;
        stones.forEach((s, i) => {
          if (s.flung > 0) { // terlempar oleh ledakan, lalu kembali melayang
            s.v.y -= 30 * dt; s.p.addScaledVector(s.v, dt); s.p.y = Math.max(s.p.y, heightAt(s.p.x, s.p.z) + 0.05 * h); if ((s.flung -= dt * 0.45) <= 0) s.land.copy(s.p);
          } else {
            const a = s.a + time * (gold ? 0.35 : 0.12) * (i % 2 ? 1 : -0.6), d = s.d * h;
            const x = host.x + Math.cos(a) * d, z = host.z + Math.sin(a) * d;
            s.p.set(x, heightAt(x, z) + h * (s.y * rise + 0.12 * Math.sin(time * 2 + i)), z);
            if (s.home < 1) { s.home = Math.min(1, s.home + dt / 1.4); s.p.lerpVectors(s.land, V.copy(s.p), smoothstep(s.home, 0, 1)); } // terangkat lagi dari tempat jatuhnya
          }
          dummy.position.copy(s.p); dummy.rotation.set(time * s.spin, time * s.spin * 0.7, i);
          dummy.scale.setScalar(h * s.s * presence * (on || i < 36 ? 1 : 0)); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
        });
        rocks.instanceMatrix.needsUpdate = true;
      }

      const power = Math.max(charge * 0.6, glory);
      if (power > 0.05 && !airborne) {
        if ((veinDue -= dt) <= 0) {
          veinDue = 0.06; const out = [], flare = Math.exp(-boom * 0.8);
          for (let i = 0; i < 4 + Math.round(7 * flare); i++) vein(out, h * (rnd(1.5, 3.5) + 16 * flare * Math.random()), h * (0.008 + 0.007 * flare));
          hammer.paint(veins.material.color, 5, 8, 14); veins.set(out);
        }
        follow();
      } else veins.visible = false;

      // langit ikut mengamuk selama mode kuning; lebih tenang saat skill lain sedang dipakai
      if (gold && !on && (stormDue -= dt) <= 0) {
        stormDue = rnd(0.35, 0.9) * (rage ? 2 : 1); const a = rnd(0, 6.28), d = h * rnd(6, 24);
        host.strikes.add({ x: host.x + Math.cos(a) * d, z: host.z + Math.sin(a) * d, power: rnd(0.8, 1.4), mute: Math.random() > 0.12, loud: true, satellite: true });
        if (Math.random() < 0.25) host.strikes.add({ to: hammer.head, power: 1, life: 0.35, mute: true });
      }
    },
    kill() { presence = glory = 0; boom = 9; waves.length = 0; circle.kill(); for (const m of [pillar, ...rings, rocks, veins]) m.visible = false; }
  };
}
