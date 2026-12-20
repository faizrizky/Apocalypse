// Kemegahan mode All Father, di luar badan Thor: lingkaran rune di tanah, batu terangkat, pilar ke langit, gelombang kejut bertingkat,
// petir merambat di tanah, dan badai sambaran yang terus mengikuti selama mode kuning. Dipanggil dari allfather.js.
import * as THREE from 'three';
import { makeBoltMesh, jagged, ribbon } from './lightning.js';
import { AURA_VERT, AURA_FRAG } from './ssb.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep, clamp } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

const RUNES = `uniform float time, power; varying vec2 p;
  float h(float n){ return fract(sin(n * 91.7) * 43758.5); }
  float line(float x, float w){ return 1. - smoothstep(0., w, abs(x)); }
  float glyphs(float r, float a, float at, float n, float spin){ // deretan aksara rune: coretan acak di dalam pita melingkar
    float u = (a / 6.2831853 + spin) * n, id = floor(u), x = fract(u) - .5, y = (r - at) / .045;
    if (abs(y) > 1. || abs(x) > .36) return 0.;
    float g = line(x - (h(id) - .5) * .4, .07) + line(x + y * (h(id + 1.) - .5) * .6, .07) + line(y - (h(id + 2.) - .5) * 1.4 - x * (h(id + 3.) - .5) * 2., .2);
    return min(g, 1.);
  }
  void main(){
    float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard;
    float v = line(r - .97, .012) + line(r - .84, .008) + line(r - .56, .008) + line(r - .3, .006);
    v += glyphs(r, a, .905, 44., time * .025) + glyphs(r, a, .43, 20., -time * .06);
    float star = abs(fract((a / 6.2831853 - time * .035) * 8.) - .5); // bintang delapan penjuru
    v += line(r - (.56 + .28 * star * 2.), .012) * .8;
    float glow = exp(-pow((r - .9) * 7., 2.)) * .18 + exp(-r * 5.) * .2;
    gl_FragColor = vec4(vec3(2.6, 1.45, .28) * (v * .8 + glow) * power, 1.);
  }`;

export function makeOdinFx(host, world) {
  const { scene, camera, heightAt, dust } = world, hammer = host.hammer, h = host.hip * host.scale * 1.65;
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide };
  const put = m => { m.visible = false; m.frustumCulled = false; m.layers.set(1); scene.add(m); return m; };

  // lingkaran rune: bidang berkisi yang mengikuti kontur pasir
  const circle = put(new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 40, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...add, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10,
    uniforms: { time: { value: 0 }, power: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p = vec2(position.x, -position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: RUNES })));
  const base = circle.geometry.attributes.position.array.slice(); let laid = { x: 1e9, z: 0, r: 0 };
  const lay = (x, z, r) => {
    if (Math.hypot(x - laid.x, z - laid.z) < 0.15 * h && Math.abs(r - laid.r) < 0.04 * r) { circle.scale.setScalar(r / laid.r); return; }
    laid = { x, z, r }; const p = circle.geometry.attributes.position, y = heightAt(x, z);
    for (let i = 0; i < p.count; i++) { const u = base[i * 3] * r, w = base[i * 3 + 2] * r; p.setXYZ(i, u, heightAt(x + u, z + w) - y + 0.08 * h, w); }
    p.needsUpdate = true; circle.position.set(x, y, z); circle.scale.setScalar(1);
  };

  const pillar = put(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 1, 64, 40, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ ...add, vertexShader: AURA_VERT,
    fragmentShader: AURA_FRAG.slice(0, AURA_FRAG.lastIndexOf('}')) + 'gl_FragColor.rgb = gl_FragColor.bgr * vec3(1., 1.05, .3); }',
    uniforms: { time: { value: 0 }, power: { value: 0 }, flare: { value: 3 }, white: { value: 0.5 }, tint: { value: new THREE.Color(0.05, 0.7, 2.3) } } })));

  const ringGeo = new THREE.RingGeometry(0.9, 1, 128).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 5 }, () => put(new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ ...add, color: new THREE.Color(5, 2.8, 0.5) }))));
  const waves = []; // { x, y, z, age, size }
  const wave = (size, delay = 0) => waves.push({ x: host.x, y: heightAt(host.x, host.z), z: host.z, age: -delay, size });

  const ROCKS = 70, rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.95, flatShading: true, emissive: 0x2a1800 }), ROCKS);
  rocks.visible = false; rocks.frustumCulled = false; rocks.castShadow = true; scene.add(rocks);
  const stones = Array.from({ length: ROCKS }, () => ({ a: rnd(0, 6.28), d: rnd(1.6, 7), y: rnd(0.15, 2.4), s: rnd(0.025, 0.1), spin: rnd(-3, 3), p: new THREE.Vector3(), v: new THREE.Vector3(), flung: 0 }));
  const dummy = new THREE.Object3D();

  const veins = makeBoltMesh(scene, [6, 3.6, 0.5]);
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
      for (const s of stones) { s.flung = 1; s.v.set(s.p.x - host.x, 0, s.p.z - host.z).normalize().multiplyScalar(rnd(12, 34)).setY(rnd(8, 26)); }
    },
    // on = adegan skill berjalan, t = detiknya, gold = mode kuning menetap, charge = 0..1 tenaga mengumpul
    update(dt, time, { on, t, gold, charge, rage }) {
      presence = approach(presence, on || gold ? 1 : 0, 2.5, dt); glory = approach(glory, gold ? 1 : 0, gold ? 5 : 2, dt); boom += dt;
      if (gold && host.mode !== mode && (host.mode === 'launch' || host.mode === 'touch')) { shock(0.8); storm(9, 4, 12, 0.05, 0.07, 1.1); world.shake(3); world.flash(0.12); }
      mode = host.mode;
      const ground = heightAt(host.x, host.z), airborne = host.y - ground > 2 * h;

      const lit = Math.max(on ? smoothstep(charge, 0, 0.8) : 0, glory);
      circle.visible = lit > 0.01 && !airborne;
      if (circle.visible) {
        const flare = Math.exp(-boom * 1.3);
        lay(host.x, host.z, h * (1.2 + 2 * lit + 5 * flare * glory));
        circle.material.uniforms.time.value = time * (1 + 3 * flare); circle.material.uniforms.power.value = lit * (1.6 + 0.25 * Math.sin(time * 3) + 1.2 * flare);
      }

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
            s.v.y -= 30 * dt; s.p.addScaledVector(s.v, dt); s.flung -= dt * 0.45;
          } else {
            const a = s.a + time * (gold ? 0.35 : 0.12) * (i % 2 ? 1 : -0.6), d = s.d * h;
            const x = host.x + Math.cos(a) * d, z = host.z + Math.sin(a) * d;
            s.p.set(x, heightAt(x, z) + h * (s.y * rise + 0.12 * Math.sin(time * 2 + i)), z);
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
      } else veins.visible = false;

      // langit ikut mengamuk selama mode kuning; lebih tenang saat skill lain sedang dipakai
      if (gold && !on && (stormDue -= dt) <= 0) {
        stormDue = rnd(0.35, 0.9) * (rage ? 2 : 1); const a = rnd(0, 6.28), d = h * rnd(6, 24);
        host.strikes.add({ x: host.x + Math.cos(a) * d, z: host.z + Math.sin(a) * d, power: rnd(0.8, 1.4), mute: Math.random() > 0.12, loud: true, satellite: true });
        if (Math.random() < 0.25) host.strikes.add({ to: hammer.head, power: 1, life: 0.35, mute: true });
      }
    },
    kill() { presence = glory = 0; boom = 9; waves.length = 0; for (const m of [circle, pillar, ...rings, rocks, veins]) m.visible = false; }
  };
}
