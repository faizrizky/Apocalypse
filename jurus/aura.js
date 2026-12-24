// Efek badan yang dipakai bersama (All Father Thor, Super Saiyan Blue): aura di tanah dan listrik yang melilit anggota badan.
import * as THREE from 'three';
import { jagged, ribbon } from '../inti/lightning.js';

const rnd = THREE.MathUtils.randFloat;
const { smoothstep } = THREE.MathUtils;
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

const GROUND = `uniform float spin, power; uniform vec3 tint; varying vec2 p;
  float h(float n){ return fract(sin(n * 91.7) * 43758.5); }
  float line(float x, float w){ return 1. - smoothstep(0., w, abs(x)); }
  float glyphs(float r, float a, float at, float n, float turn){ // deretan aksara rune: coretan acak di dalam pita melingkar
    float u = (a / 6.2831853 + turn) * n, id = mod(floor(u), n), x = fract(u) - .5, y = (r - at) / .045;
    if (abs(y) > 1. || abs(x) > .36) return 0.;
    float g = line(x - (h(id) - .5) * .4, .07) + line(x + y * (h(id + 1.) - .5) * .6, .07) + line(y - (h(id + 2.) - .5) * 1.4 - x * (h(id + 3.) - .5) * 2., .2);
    return min(g, 1.);
  }
  void main(){
    float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard;
  #ifdef RUNES
    float v = line(r - .97, .012) + line(r - .84, .008) + line(r - .56, .008) + line(r - .3, .006);
    v += glyphs(r, a, .905, 44., spin * .025) + glyphs(r, a, .43, 20., -spin * .06);
    float star = abs(fract((a / 6.2831853 - spin * .035) * 8.) - .5); // bintang delapan penjuru
    v += line(r - (.56 + .28 * star * 2.), .012) * .8;
    float glow = exp(-pow((r - .9) * 7., 2.)) * .18 + exp(-r * 5.) * .2;
  #else // tanpa rune: riak tenaga yang melebar dari kaki
    float wave = abs(fract(r * 2.2 - spin * .3 + .05 * sin(a * 5. + spin)) - .5) * 2.;
    float soft = pow(1. - r, 1.5), v = pow(1. - wave, 4.) * .22 * soft, glow = exp(-r * 4.) * .2 * soft;
  #endif
    gl_FragColor = vec4(tint * (v * .8 + glow) * power, 1.);
  }`;

// bidang berkisi yang menempel di kontur tanah dan mengikuti host tiap frame. update(dt, power 0..1+, radius m, speed putaran)
export function makeGroundAura(host, { scene, heightAt }, { tint, runes = false }) {
  const uniforms = { spin: { value: 0 }, power: { value: 0 }, tint: { value: new THREE.Color(...tint) } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 28, 28).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms, defines: runes ? { RUNES: '' } : {}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10,
    vertexShader: 'varying vec2 p; void main(){ p = vec2(uv.x * 2. - 1., uv.y * 2. - 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: GROUND }));
  mesh.visible = false; mesh.frustumCulled = false; mesh.layers.set(1); scene.add(mesh);
  const at = mesh.geometry.attributes.position, base = at.array.slice(), h = host.hip * host.scale * 1.65;
  let k = 0, size = 0;
  return {
    mesh,
    update(dt, power, radius, speed = 1) {
      const y = heightAt(host.x, host.z), near = 1 - smoothstep(host.y - y, 0.3 * h, 3 * h); // memudar saat badan menjauh dari tanah
      k = approach(k, power * near, 7, dt); size = k < 0.01 ? radius : approach(size, radius, 9, dt);
      uniforms.spin.value += dt * speed; uniforms.power.value = k;
      mesh.visible = k > 0.01; if (!mesh.visible) return;
      mesh.position.set(host.x, y + 0.04 * h, host.z);
      for (let i = 0; i < at.count; i++) { const u = base[i * 3] * size, w = base[i * 3 + 2] * size; at.setXYZ(i, u, heightAt(host.x + u, host.z + w) - y, w); }
      at.needsUpdate = true;
    },
    kill() { k = 0; mesh.visible = false; }
  };
}

// mesh petir digambar ulang beberapa kali per detik; di antaranya ikut bergeser bersama host supaya tidak tertinggal saat berjalan
export function carry(bolt, host) {
  const from = new THREE.Vector3(), set = bolt.set;
  bolt.set = out => { from.copy(host.root.position); bolt.position.set(0, 0, 0); set(out); };
  return () => bolt.position.copy(host.root.position).sub(from);
}

// ruas badan yang dililit listrik: [tulang awal, tulang akhir, jari-jari dalam tinggi badan]
export const limbsOf = (rig, fat = 1) => [rig.R, rig.L].flatMap(s => [[s.up, s.fore, 0.062], [s.fore, s.wrist, 0.055], [s.thigh, s.calf, 0.085], [s.calf, s.ankle, 0.065]])
  .concat([[rig.spine[0], rig.chestBone, 0.15], [rig.spine[0], rig.chestBone, 0.16], [rig.chestBone, rig.headBone, 0.13]]).map(([a, b, r]) => [a, b, r * fat]);
const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
export function wrap(out, [from, to, r], width, h, camera) { // listrik melilit satu ruas, menempel di permukaannya
  from.getWorldPosition(A); to.getWorldPosition(B); N.copy(B).sub(A).normalize();
  const side = new THREE.Vector3(N.z, 0.3, -N.x).cross(N).normalize(), other = new THREE.Vector3().crossVectors(N, side), a0 = rnd(0, 6.28), turn = rnd(2, 4.5) * (Math.random() < 0.5 ? -1 : 1), pts = [];
  for (let i = 0; i <= 5; i++) { const a = a0 + turn * i / 5, k = r * h * rnd(0.95, 1.25); pts.push(new THREE.Vector3().lerpVectors(A, B, i / 5).addScaledVector(side, Math.cos(a) * k).addScaledVector(other, Math.sin(a) * k)); }
  ribbon(pts.flatMap((p, i) => i < 5 ? jagged(p, pts[i + 1], 0.035 * h, 2).slice(0, -1) : [p]), width, camera, out);
}
