// Helai rumput 3D di sekitar kamera: satu gambar untuk ribuan rumpun, digeser per petak saat kamera berpindah. Warnanya mengikuti tanah, merunduk kena angin dan kaki pemain, hilang di kawah.
import * as THREE from 'three';
import { RUSAK, RUSAK_GLSL } from './rusak.js';
import { SOROT } from './trees.js';
import { Q, saat } from '../inti/kualitas.js';

const PETAK = 6, SEL = .5, MAKS = 8000;
const acak = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const rumpun = () => { // 15 helai pendek tersebar di satu petak setengah meter
  const P = [], T = [], I = []; for (let b = 0; b < 15; b++) { const a = b * 2.4 + acak(b, 1, 0), h = .55 + .45 * acak(b, 2, 0), l = .2 + .45 * acak(b, 3, 0), w = .05 + .03 * acak(b, 4, 0), r = 1.9 * Math.sqrt((b + .5) / 15), ox = Math.cos(b * 2.4) * r, oz = Math.sin(b * 2.4) * r, c = Math.cos(a), s = Math.sin(a), n = P.length / 3; for (const [t, k] of [[0, 1], [.6, .7], [1, 0]]) for (const q of k ? [-1, 1] : [0]) { const o = l * t * t; P.push(ox + c * o - s * q * w * k, h * (t - .22 * t * t * l), oz + s * o + c * q * w * k); T.push(t); } I.push(n, n + 1, n + 3, n, n + 3, n + 2, n + 2, n + 3, n + 4); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); return g; };

// letak(x, z): tinggi tanah berumput, atau NaN bila bukan rumput; liar(x, z): ilalang setinggi lutut
export function makeRumput({ letak, liar = () => false, group, uTime, tanah }) {
  const geo = rumpun(), aP = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aP', aP); geo.instanceCount = 0;
  const uJ = { value: 20 }, mat = new THREE.MeshStandardMaterial({ roughness: .78, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, RUSAK, tanah, { uTime, uJ, uSorot: SOROT });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${RUSAK_GLSL}\nattribute vec4 aP; attribute float aT; uniform float uTime, uJ; uniform vec4 uSorot; uniform sampler2D tAtlas, tLand; uniform vec2 uLandO, uLandS; varying vec3 vRumput;`)
      .replace('#include <begin_vertex>', `float rn = fract(aP.w * 7.31), a = aP.w * 6.2831853, tg = step(1., aP.w), hS = mix(.075 + .1 * rn * rn * rn, .26 + .5 * rn * rn, tg), S = hS * (1. - smoothstep(uJ * .62, uJ, distance(aP.xyz, cameraPosition))); vec4 rq = rusakAt(aP.xz); S *= 1. - smoothstep(.02, .2, rq.g + rusakD(rq) * 4.);
        vec3 transformed = vec3(position.x * cos(a) - position.z * sin(a), position.y, position.x * sin(a) + position.z * cos(a)) * vec3(max(S, .001) * mix(.13, .3, tg) / hS, S, max(S, .001) * mix(.13, .3, tg) / hS); float ay = aT * aT * S;
        transformed.xz += ay * (.32 * vec2(sin(uTime * 1.7 + aP.x * .35 + aP.z * .22), sin(uTime * 1.3 + aP.z * .4)) + .12 * sin(uTime * 4.1 + aP.xz * 2.3));
        vec2 kd = aP.xz - uSorot.xz; float kl = length(kd), inj = uSorot.w * (1. - smoothstep(.25, .95, kl)) * step(abs(aP.y - uSorot.y), 2.6); transformed.xz += kd / max(kl, .05) * inj * aT * S * .9; transformed.y *= 1. - .75 * inj; transformed += aP.xyz;
        vec3 A = mix(textureLod(tAtlas, vec2(.5, .125), 6.).rgb, textureLod(tAtlas, vec2(.5, .375), 6.).rgb, .45), G = mix(textureLod(tLand, (aP.xz - uLandO) / uLandS, 0.).rgb, A * 1.15, .8); vRumput = G * mix(.8, 1.55, aT) * mix(vec3(1.), vec3(1.16, 1.02, .7), rn * aT) * mix(vec3(1.), vec3(1.2, 1.1, .72), tg * aT);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRumput;').replace('#include <color_fragment>', 'diffuseColor.rgb = vRumput;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; m.name = 'rumput'; group.add(m);
  const simpan = new Map(); let px = 1e9, pz = 1e9, kurang = false;
  const petak = (i, j) => { const l = []; for (let a = 0; a < PETAK / SEL; a++) for (let b = 0; b < PETAK / SEL; b++) { const u = i * PETAK / SEL + a, v = j * PETAK / SEL + b, x = (u + acak(u, v, 1)) * SEL, z = (v + acak(u, v, 2)) * SEL, y = letak(x, z); if (y === y) l.push(x, y - .02, z, acak(u, v, 3) + (liar(x, z) && acak(u, v, 4) < .8 ? 1 : 0)); } return new Float32Array(l); };
  const update = cam => { const R = uJ.value = Q.rumput; if (!R || cam.y > 400) { m.visible = false; return; } if (!kurang && Math.hypot(cam.x - px, cam.z - pz) < 2) return; px = cam.x; pz = cam.z; kurang = false;
    let n = 0, bangun = 0; for (let i = Math.floor((px - R) / PETAK); i <= Math.floor((px + R) / PETAK); i++) for (let j = Math.floor((pz - R) / PETAK); j <= Math.floor((pz + R) / PETAK); j++) { if (Math.hypot((i + .5) * PETAK - px, (j + .5) * PETAK - pz) > R + PETAK * .75) continue; const k = i + ',' + j; let p = simpan.get(k); if (!p) { if (bangun++ > 5) { kurang = true; continue; } simpan.set(k, p = petak(i, j)); } if (n + p.length > MAKS * 4) continue; aP.array.set(p, n); n += p.length; }
    if (simpan.size > 1200) for (const k of simpan.keys()) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i * PETAK - px, j * PETAK - pz) > 90) simpan.delete(k); }
    geo.instanceCount = n / 4; m.visible = n > 0; aP.clearUpdateRanges(); aP.addUpdateRange(0, n); aP.needsUpdate = true; };
  saat(() => { px = 1e9; });
  return { update, mesh: m };
}
