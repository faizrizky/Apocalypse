// Langit, pasir, oasis, jejak ban, dan debu.
import * as THREE from 'three';
import { bertekstur } from './foto.js';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { Water } from 'three/addons/objects/Water.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SUN_DIR, SKY, BLAST, QUAKE, AIR_GLSL } from './atmosphere.js';
import { LANGIT_AWAN } from './awan.js';
import { SHOCK_SPEED, CHASM } from './drive.js';

// sama dengan quakeOffset() di drive.js; hasil: (tinggi tambahan, seberapa dalam jurang 0..1)
export const QUAKE_GLSL = `
uniform vec3 quakeWave; uniform vec4 quakeFault; uniform float quakeReach, quakeK;
float qsoft(float a, float b, float x){ return smoothstep(a, b, x); }
vec2 quakeRaw(vec2 p){
  if (quakeWave.y <= 0. && quakeWave.z <= 0.) return vec2(0.);
  float t = quakeWave.x, open = quakeWave.z;
  float wave = quakeWave.y * (sin(p.x * .11 + t * 9.) * cos(p.y * .09 - t * 7.) * .7 + sin((p.x + p.y) * .05 - t * 5.) * 1.1);
  vec2 rel = p - quakeFault.xy;
  float u = dot(rel, quakeFault.zw);
  float v = rel.y * quakeFault.z - rel.x * quakeFault.w - (sin(u * .045) * 14. + sin(u * .13) * 5. + sin(u * .37) * sin(u * .083) * 4.);
  float tip = 1. - qsoft(quakeReach - 40., quakeReach, abs(u)), halfw = 1. + ${CHASM.half.toFixed(1)} * open * tip;
  float pit = tip * (1. - qsoft(halfw * .55, halfw + 4., abs(v)));
  float lift = ${CHASM.lift.toFixed(1)} * open * tip * qsoft(-halfw * .5, halfw, v) * (1. - qsoft(halfw + 10., halfw + 90., v));
  float fork = u - abs(v) * .9;
  float branch = (1. - qsoft(0., .5 + 3. * open, abs(mod(fork, 55.) - 27.5))) * (1. - qsoft(30., 75., abs(v)));
  float side = 18. * tip * max(max(.7 * (1. - qsoft(0., 1. + 5. * open, abs(v - 52.))), .8 * (1. - qsoft(0., 1. + 5. * open, abs(v + 72.)))), branch * qsoft(0., 12., v));
  return vec2(wave + lift * (1. - pit) - open * max(${CHASM.depth.toFixed(1)} * pit, side), open * max(pit, side / ${CHASM.depth.toFixed(1)}));
}
vec2 quake(vec2 p){ // skala bencana: lihat quakeOffset di drive.js
  if (quakeK == 1.) return quakeRaw(p);
  vec2 o = quakeFault.xy; return quakeRaw(o + (p - o) / quakeK) * vec2(quakeK, 1.);
}`;

const noise = new ImprovedNoise();
const { lerp, smoothstep, randFloat: rand } = THREE.MathUtils;
export const OASIS = { x: 22, z: 55 };
export const WATER_Y = -1.1;

// parit bekas sinar (Kamehameha): segmen di tanah dengan penampang huruf U. Ikut heightAt, jadi truk dan Gipsy benar-benar masuk ke dalamnya.
export const SCARS = Array.from({ length: 8 }, () => ({ ax: 0, az: 0, bx: 0, bz: 0, width: 1, depth: 0, heat: 0 }));
export const SCAR = { scarA: { value: SCARS.map(() => new THREE.Vector4()) }, scarB: { value: SCARS.map(() => new THREE.Vector4()) } };
export function scarDepth(x, z) {
  let deepest = 0;
  for (const s of SCARS) {
    if (s.depth <= 0) continue;
    const abx = s.bx - s.ax, abz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * abx + (z - s.az) * abz) / Math.max(abx * abx + abz * abz, 1e-3)));
    const dx = x - s.ax - abx * t, dz = z - s.az - abz * t, k = 1 - (dx * dx + dz * dz) / (s.width * s.width);
    if (k > 0) deepest = Math.max(deepest, s.depth * Math.sqrt(k));
  }
  return deepest;
}
export const syncScars = () => SCARS.forEach((s, i) => { SCAR.scarA.value[i].set(s.ax, s.az, s.bx, s.bz); SCAR.scarB.value[i].set(s.width, s.depth, s.heat, 0); });
export const SCAR_GLSL = `
uniform vec4 scarA[8], scarB[8];
float scarDepth(vec2 p, out float heat){
  float deepest = 0.; heat = 0.;
  for (int i = 0; i < 8; i++) {
    vec4 a = scarA[i], b = scarB[i];
    if (b.y <= 0.) continue;
    vec2 ab = a.zw - a.xy; float t = clamp(dot(p - a.xy, ab) / max(dot(ab, ab), 1e-3), 0., 1.);
    vec2 d = p - a.xy - ab * t; float k = 1. - dot(d, d) / (b.x * b.x);
    if (k > 0.) { deepest = max(deepest, b.y * sqrt(k)); heat = max(heat, b.z * smoothstep(0., .7, k)); }
  }
  return deepest;
}`;

// peta aktif: 'desert' (bawaan) atau 'city' (city.js memasang fungsi tinggi tanahnya di MAP.ground)
export const MAP = { id: 'desert', ground: null, bawah: false, lubang: () => 0 /* kawah kota (rusak.js) */ }; // bawah: pemain di stasiun bawah tanah, kawah di permukaan tidak berlaku
export function heightAt(x, z) {
  if (MAP.ground) return MAP.ground(x, z) - (MAP.bawah ? 0 : Math.max(scarDepth(x, z), MAP.lubang(x, z)));
  const dunes = noise.noise(x / 90, z / 60, 0.5) * 12 + noise.noise(x / 28, z / 24, 3.5) * 2.5 + noise.noise(x / 7, z / 4, 7.5) * 0.25;
  const d = Math.hypot(x - OASIS.x, z - OASIS.z);
  const basin = -2.5 + Math.min(d / 18, 1.3) ** 2 * 2;
  return lerp(basin, dunes, smoothstep(d, 18, 45)) - scarDepth(x, z);
}

export function makeSky() {
  return new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: SKY,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position.z = gl_Position.w * .999999; }' /* di bidang terjauh dan digambar terakhir: piksel di balik gedung tidak dihitung */,
    fragmentShader: `uniform vec3 sunDir; uniform float day, sunSize, ring, ember, doom, time, storm, bolt, heaven, morning; varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
      ${LANGIT_AWAN}
      float cloudF(vec2 p){ float a = 0., w = .5; p += .7 * vec2(n(p * 1.3 + 4.), n(p * 1.3 + 17.)); for (int i = 0; i < 5; i++) { a += w * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; w *= .5; } return a; }
      ${AIR_GLSL}
      void main(){
        vec3 v = normalize(d); float y = max(v.y, 0.), tembus = 1.;
        vec3 c = mix(vec3(1.,.36,.12), vec3(.30,.07,.22), smoothstep(0.,.18,y));
        c = mix(c, vec3(.015,.012,.08), smoothstep(.15,.7,y));
        vec2 p = v.xz / (y + .12) * vec2(1.2, 3.);
        float cloud = smoothstep(.5,.85, n(p)*.6 + n(p*2.7)*.28 + n(p*7.)*.12) * smoothstep(.02,.1,y) * (1.-smoothstep(.2,.5,y));
        float s = max(dot(v, sunDir), 0.);
        c = mix(c, mix(vec3(.45,.1,.2), vec3(1.,.5,.2), s*s), cloud * .8);
        c += vec3(1.,.45,.15) * pow(s, 12.) * .5;
        vec3 cell = v * 150., id = floor(cell);
        float star = step(.996, h(id.xy + id.z * 37.)) * smoothstep(.35, 0., length(fract(cell) - .5)) * smoothstep(.02, .2, v.y);
        vec3 night = mix(vec3(.022,.026,.06), vec3(.004,.005,.018), smoothstep(0., .5, y)) + vec3(.8,.9,1.1) * star;
        c = mix(night, c, day);
        if (morning > 0.) {  // kota: langit Jakarta menurut jam (AIR_GLSL), awan cumulus lebar dan selubung tipis yang disinari matahari
          vec3 sk = jakartaAir(v, sunDir); float e = sunDir.y, az = dot(normalize(v.xz + 1e-5), normalize(sunDir.xz + 1e-5)) * .5 + .5, a4 = az * az * az * az, noon = smoothstep(.07, .5, e), low = smoothstep(-.09, .09, e), lit0 = smoothstep(-.3, -.08, e);
          sk += vec3(.8, .9, 1.1) * star * .6 * (1. - lit0);
          vec2 q = v.xz / (y + .2) * .95 + vec2(time * .006, time * .002), dl = sunDir.xz * .16 + 1e-4; float f = cloudF(q), f2 = cloudF(q + dl), veil = cloudF(q * vec2(.35, .8) + 31.);
          float cover = smoothstep(.5, .66, f) * smoothstep(.0, .1, y), thin = smoothstep(.46, .85, veil) * smoothstep(.02, .2, y), l = clamp(.6 + (f - f2) * 6., 0., 1.) * (1. - .5 * smoothstep(.58, .78, f));
          vec3 hi = mix(mix(vec3(.62, .42, .44), vec3(1.4, .66, .24), a4), vec3(1.16, 1.12, 1.06), noon), dk = mix(vec3(.23, .215, .33), vec3(.44, .54, .7), noon);
          hi = mix(mix(vec3(.11, .1, .15), vec3(.7, .2, .08), a4), hi, low); dk = mix(vec3(.05, .05, .085), dk, low); hi = mix(vec3(.075, .07, .088), hi, lit0); dk = mix(vec3(.022, .026, .045), dk, lit0);
          sk = mix(sk, mix(sk, hi, .7), thin * .32); sk = mix(sk, mix(dk, hi, l) + hi * pow(s, 12.) * .35 * low, (awanK.y > .5 ? 0. : cover) * .92);
          if (awanK.y > .5) { vec4 a3 = awan3(v); sk = sk * a3.a + a3.rgb; tembus = mix(1., a3.a, morning); }
          c = mix(c, sk, morning);
        }
        if (doom > 0.) {  // langit kiamat: awan jelaga bergulung dengan celah merah menyala
          vec2 q = v.xz / (y + .18) * 1.3 + vec2(time * .05, time * .02);
          float churn = n(q + n(q * 1.7 + time * .08) * 1.4) * .6 + n(q * 3.1) * .28 + n(q * 7.3) * .12;
          vec3 hell = mix(vec3(.62,.085,.02), vec3(.05,.008,.012), smoothstep(0., .5, y));
          hell *= .45 + churn * 1.2;
          hell += vec3(1.5,.22,.03) * smoothstep(.12, 0., abs(churn - .5)) * .35 * smoothstep(0., .12, y);
          c = mix(c, hell, doom * .94);
        }
        if (storm > 0.) {  // awan badai tebal yang berarak, menyala saat ada petir
          vec2 q = v.xz / (y + .14) * 1.1 + vec2(time * .09, time * .035);
          float cloud = n(q + n(q * 2.1 - time * .12) * 1.6) * .55 + n(q * 3.7) * .3 + n(q * 8.3 + time * .2) * .15;
          vec3 sky = mix(vec3(.012, .016, .028), vec3(.11, .14, .19), smoothstep(.3, .75, cloud));
          sky = mix(vec3(.035, .048, .07), sky, smoothstep(0., .14, y));
          sky += vec3(.5, .62, 1.) * bolt * (.25 + 1.6 * smoothstep(.5, .85, cloud));
          c = mix(c, sky, storm * .97);
        }
        if (heaven > 0.) {  // langit surgawi: biru lembut, awan putih bergulung, cahaya keemasan di arah matahari
          vec2 q = v.xz / (y + .22) * 1.05 + vec2(time * .012, time * .005);
          float cl = n(q + n(q * 2.3) * 1.2) * .55 + n(q * 3.7) * .3 + n(q * 8.1) * .15;
          vec3 sky = mix(vec3(.5, .6, .8), vec3(.1, .2, .48), smoothstep(0., .55, y));
          sky = mix(sky, vec3(1., .82, .55), pow(s, 3.) * .9);
          sky = mix(sky, mix(vec3(.55, .6, .72), vec3(1., .95, .85), pow(s, 1.5) + .25), smoothstep(.45, .8, cl) * .85 * smoothstep(0., .12, y));
          c = mix(c, sky * (.9 + .5 * smoothstep(.5, .9, cl) * pow(s, 2.)), heaven);
        }
        float ang = s > 0. ? length(cross(v, sunDir)) : 2.;              // jarak sudut dari matahari
        if (sunSize > .01) c += tembus * (1. - storm) * mix(vec3(1.,.8,.5), mix(vec3(1., .3, .08), vec3(1., .92, .76), smoothstep(.03, .4, sunDir.y)) * smoothstep(-.06, 0., sunDir.y), morning) * (1. - smoothstep(.037, .049, ang / sunSize * mix(1., 2.2, morning))) * mix(vec3(4.), vec3(1.6,.35,.1), doom);
        c += vec3(.5,.07,.03) * ember * exp(-ang * 7.) * (.35 + n(v.xy * 14. + v.z * 9.)); // nebula sisa ledakan
        gl_FragColor = vec4(c, 1.);
      }`
  }));
}

// normal map riak pasir yang bisa diulang tanpa sambungan
function rippleMap(repeat) {
  const S = 256, TAU = Math.PI * 2;
  const height = (x, y) => {
    const u = x / S, v = y / S;
    const phase = TAU * (7 * u + v) + Math.sin(TAU * 2 * v) * 1.6 + Math.sin(TAU * 3 * u) * 0.5;
    return (Math.sin(phase) + 0.35 * Math.sin(2 * phase)) * 2.2;
  };
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = new THREE.Vector3(height(x - 1, y) - height(x + 1, y), height(x, y - 1) - height(x, y + 1), 2.5).normalize();
    data.set([n.x * 127 + 128 + rand(-12, 12), n.y * 127 + 128 + rand(-12, 12), n.z * 127 + 128, 255], (y * S + x) * 4);
  }
  const tex = new THREE.DataTexture(data, S, S);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// shader tanah bersama (tanah gurun, tanah kota, jalan): gempa, parit kamehameha, ledakan nuklir, dan retakan menempel di sini
export const groundShader = shader => {
  Object.assign(shader.uniforms, BLAST, QUAKE, SCAR);
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
    varying vec3 vGround; varying float vDeep, vDrop, vScarHeat; ${QUAKE_GLSL} ${SCAR_GLSL}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vGround = position;
    vec2 q = quake(position.xz);
    transformed.y += q.x;
    vDeep = q.y; vDrop = max(-q.x, 0.);
    float scar = scarDepth(position.xz, vScarHeat); // parit kamehameha: dindingnya memakai warna batuan jurang
    transformed.y -= scar; vDrop = max(vDrop, scar * 1.6);
    // tonjolan dan ceruk batu di dinding jurang (hanya tampilan)
    transformed.xz += vec2(-quakeFault.w, quakeFault.z) * sin(vDrop * .33 + (position.x + position.z) * .19) * 3.5 * smoothstep(4., 16., vDrop) * (1. - smoothstep(44., 56., vDrop));`)
    // kabut ketinggian jangan menumpuk di dalam jurang, nanti dindingnya pucat
    .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\n vFogRel.y += vDrop;\n#endif');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vGround; varying float vDeep, vDrop, vScarHeat; uniform vec3 quakeWave, blastOrigin; uniform vec4 quakeFault; uniform float quakeReach, quakeCrack, quakeChaos; uniform float blastAge, ruin, char, wet, blastK;
    float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5); }
    float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(gh(i),gh(i+vec2(1,0)),f.x), mix(gh(i+vec2(0,1)),gh(i+1.),f.x), f.y); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    float gd = distance(vGround.xz, blastOrigin.xz), front = blastAge * ${SHOCK_SPEED.toFixed(1)} * blastK;
    float charred = char * ruin * (1. - smoothstep(front - 25. * blastK, front, gd)) * (1. - smoothstep(130. * blastK, 330. * blastK, gd + gn(vGround.xz * .06 / blastK) * 70. * blastK));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.13, .085, .075), charred);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.42, .45, .55), wet);
    if (vDrop > 1.5) { // dinding jurang: lapisan batuan
      float y = vGround.y - vDrop, band = gn(vec2(y * .45, 3.)) * .7 + gn(vec2(y * 1.7, vGround.x * .08)) * .3;
      vec3 rock = mix(vec3(.018, .01, .008), vec3(.13, .055, .028), band) * (1. - .7 * smoothstep(8., 40., vDrop));
      diffuseColor.rgb = mix(diffuseColor.rgb, rock, smoothstep(1.5, 6., vDrop));
    }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    if (vDrop > 1.5) normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= mix(1., .32, wet);')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    if (quakeCrack > 0.) { // retakan utama yang memanjang, dengan cabang-cabang rambut
      vec2 rel = vGround.xz - quakeFault.xy;
      float u = dot(rel, quakeFault.zw);
      float v = rel.y * quakeFault.z - rel.x * quakeFault.w - (sin(u * .045) * 14. + sin(u * .13) * 5. + sin(u * .37) * sin(u * .083) * 4.);
      float jag = (gn(vec2(u * .9, 1.)) - .5) * 1.6 + (gn(vec2(u * 3.1, 5.)) - .5) * .6;
      float tip = 1. - smoothstep(quakeReach - 30., quakeReach, abs(u));
      float width = (.45 + 1.3 * gn(vec2(u * .12, 9.))) * (1. + 2.5 * quakeWave.z) * tip;
      float main_ = (1. - smoothstep(width * .6, width + .12, abs(v + jag))) * step(.01, tip);
      float limb = abs(gn(vGround.xz * .23 + 4.) - .5);
      float hair = (1. - smoothstep(0., .022, limb)) * (1. - smoothstep(2., 6. + 30. * quakeWave.z + 40. * quakeChaos, abs(v))) * tip;
      float line = max(main_, hair * .8) * quakeCrack;
      diffuseColor.rgb *= 1. - .93 * line;
      float pulse = .6 + .4 * sin(quakeWave.x * 4. - abs(u) * .15);
      totalEmissiveRadiance += vec3(3.2, .55, .03) * line * pulse * (.3 + .9 * quakeWave.z + quakeChaos);
    }
    if (quakeWave.z > 0.) {
      vec2 qp = vGround.xz * .11 + vec2(gn(vGround.xz * .35), gn(vGround.xz * .35 + 7.)) * .9;
      float web = 1. - smoothstep(0., .025 + .02 * quakeWave.z, abs(gn(qp) - .5));
      web *= smoothstep(.3, .65, gn(vGround.xz * .045 + 3.));
      diffuseColor.rgb *= 1. - .85 * min(1., web * 1.6) * quakeWave.z;
      totalEmissiveRadiance += vec3(4.5, .8, .05) * web * quakeWave.z * (.7 + .3 * sin(quakeWave.x * 5. + vGround.x));
    }
    if (vScarHeat > .01) { // parit kamehameha: pasir meleleh jadi kaca, pijar biru-putih lalu jingga saat mendingin
      float glass = gn(vGround.xz * .7) * .6 + gn(vGround.xz * 2.3) * .4;
      totalEmissiveRadiance += mix(vec3(2.2, .7, .12), vec3(1.4, 2.4, 3.4), smoothstep(.6, 1., vScarHeat)) * vScarHeat * (.35 + .65 * glass) * 1.4;
    }
    if (vDeep > .02) { // urat magma di dinding, sungai lava di dasar
      float molten = gn(vGround.xz * .22 + vec2(quakeWave.x * .5, 0.)) * .65 + gn(vGround.xz * .9 - quakeWave.x * .8) * .35;
      float seam = 1. - smoothstep(0., .045, abs(gn(vec2((vGround.x + vGround.z) * .16, (vGround.y - vDrop) * .3)) - .5));
      totalEmissiveRadiance += vec3(5., 1., .04) * seam * smoothstep(10., 40., vDrop) * .45 * (.7 + .3 * sin(quakeWave.x * 4. + vGround.x));
      totalEmissiveRadiance += vec3(1.6, .16, 0.) * smoothstep(.55, 1., vDeep) * .12;
      totalEmissiveRadiance += mix(vec3(.5, .02, 0.), vec3(7., 1.8, .08), smoothstep(.45, .75, molten)) * smoothstep(44., 55., vDrop);
    }
    if (charred > .01) {
      // dua lapis noise: retakan tipis bercabang yang hanya menyala di petak-petak tertentu
      vec2 gp = vGround.xz * .5 + vec2(gn(vGround.xz * 1.3), gn(vGround.xz * 1.3 + 9.)) * .8;
      float crack = 1. - smoothstep(0., .03, abs(gn(gp) - .5));
      crack = max(crack, .7 * (1. - smoothstep(0., .022, abs(gn(gp * 2.7 + 4.) - .5))));
      crack *= smoothstep(.35, .75, gn(vGround.xz * .07));
      float hot = charred * exp(-blastAge / 16.);
      totalEmissiveRadiance += vec3(4., .7, .06) * crack * hot * (1. - smoothstep(30., 190., gd));
      totalEmissiveRadiance += vec3(3., .5, .06) * hot * exp(-blastAge / 5.) * (1. - smoothstep(0., 70. * blastK, gd));
    }`);
};

export function makeGround() {
  const CHUNKS = 8, SIZE = 600 / CHUNKS, SEG = 64; // gurun: 3000 x 3000 m (batas main: DESERT_LIMIT di drive.js)
  const dry = new THREE.Color(0xd98d4e), pale = new THREE.Color(0xf0b473), wet = new THREE.Color(0x5a3b24), c = new THREE.Color();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, normalMap: rippleMap(70), normalScale: new THREE.Vector2(0.45, 0.45) });
  mat.onBeforeCompile = groundShader; bertekstur(mat, 'tanah', .8);
  const group = new THREE.Group(), n = new THREE.Vector3();
  // dipecah jadi petak supaya yang di luar layar tidak ikut digambar; tengah (600 m) rapat, sampai 3000 m ke luar petaknya lebih besar dan kasar
  const tile = (x0, z0, size, seg) => {
    const geo = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(x0 + size / 2, 0, z0 + size / 2);
    const pos = geo.attributes.position, uv = geo.attributes.uv, nor = geo.attributes.normal, colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = heightAt(x, z);
      pos.setY(i, y);
      uv.setXY(i, x / 600, -z / 600);
      // normal dihitung dari fungsi tinggi supaya sambungan antar petak tidak terlihat
      n.set(heightAt(x - 0.7, z) - heightAt(x + 0.7, z), 1.4, heightAt(x, z - 0.7) - heightAt(x, z + 0.7)).normalize();
      nor.setXYZ(i, n.x, n.y, n.z);
      c.copy(dry).lerp(pale, smoothstep(y, -2, 6) + noise.noise(x / 15, z / 15, 1.5) * 0.3);
      c.lerp(wet, 1 - smoothstep(Math.hypot(x - OASIS.x, z - OASIS.z), 15, 26));
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  for (let cx = 0; cx < CHUNKS; cx++) for (let cz = 0; cz < CHUNKS; cz++) tile(cx * SIZE - 300, cz * SIZE - 300, SIZE, SEG);
  for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) if (i < -1 || i > 0 || j < -1 || j > 0) tile(i * 300, j * 300, 300, 48);
  return group;
}

// normal map gelombang air: jumlahan sinus berfrekuensi bulat, jadi bisa diulang tanpa sambungan
export function waveNormals() {
  const S = 256, TAU = Math.PI * 2;
  const waves = Array.from({ length: 24 }, (_, i) => {
    const fx = Math.round(rand(-1, 1) * (3 + i)), fy = Math.round(rand(-1, 1) * (3 + i)) || 1;
    return { fx, fy, phase: rand(0, TAU), amp: 1 / Math.hypot(fx, fy) };
  });
  const data = new Uint8Array(S * S * 4), n = new THREE.Vector3();
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let dx = 0, dy = 0;
    for (const w of waves) {
      const d = Math.cos(TAU * (w.fx * x + w.fy * y) / S + w.phase) * w.amp;
      dx += d * w.fx; dy += d * w.fy;
    }
    n.set(-dx * 0.09, -dy * 0.09, 1).normalize();
    data.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, 255], (y * S + x) * 4);
  }
  const tex = new THREE.DataTexture(data, S, S);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function makeWater() {
  const water = new Water(new THREE.CircleGeometry(20, 64), {
    textureWidth: 512, textureHeight: 512, waterNormals: waveNormals(),
    sunDirection: SUN_DIR.clone(), sunColor: 0xffa860, waterColor: 0x04343a, distortionScale: 1.6, fog: true
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(OASIS.x, WATER_Y, OASIS.z);
  const mat = water.material;
  mat.transparent = true;
  mat.uniforms.size.value = 6;
  // dangkal di tepi: lebih bening, kehijauan, dan berbuih tipis
  const line = 'gl_FragColor = vec4( outgoingLight, alpha );';
  if (!mat.fragmentShader.includes(line)) throw new Error('shader Water berubah');
  mat.fragmentShader = mat.fragmentShader.replace(line, `
    float r = length(worldPosition.xz - vec2(${OASIS.x}., ${OASIS.z}.)) + surfaceNormal.x * .8;
    float deep = 1. - smoothstep(8., 18.5, r);
    vec3 col = mix(mix(vec3(.10, .20, .12), outgoingLight, .55), outgoingLight, deep);
    float foam = smoothstep(16.6, 17.4, r) * (1. - smoothstep(17.4, 18.4, r)) * smoothstep(.0, .25, surfaceNormal.z + .1);
    col += vec3(.55, .45, .35) * foam;
    gl_FragColor = vec4(col, mix(.45, .97, deep) * (1. - smoothstep(17.8, 19.2, r)) + foam * .3);`);
  return water;
}

// rebahkan tiap palem dari pangkalnya saat gelombang kejut lewat, lalu hangus
function topple(material) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, BLAST, QUAKE);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      ${QUAKE_GLSL}
      attribute vec3 root; uniform vec3 blastOrigin; uniform float blastAge, ruin, ruinBefore, blastK; varying float vRuin;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 away = root.xz - blastOrigin.xz; float far = length(away); away /= max(far, .01);
      float since = max(blastAge - far / (${SHOCK_SPEED.toFixed(1)} * blastK), 0.);
      vRuin = max(ruinBefore, 1. - exp(-since * 2.2)) * ruin;
      float tilt = vRuin * (1.22 - .12 * sin(since * 9.) * exp(-since)), s0 = sin(tilt), c0 = cos(tilt);
      vec3 arm = transformed - root; float along = dot(arm.xz, away);
      transformed.xz += away * (along * c0 + arm.y * s0 - along);
      transformed.y = root.y + .3 + vRuin * .9 + arm.y * c0 - along * s0 * .35;
      transformed.y += quake(root.xz).x;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRuin;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1., .1, vRuin);');
  };
  return material;
}

export function makeOasis() {
  const group = new THREE.Group();
  const water = makeWater();
  group.add(water);

  // pelepah: bidang meruncing, bergerigi, dan melengkung turun
  const leafGeo = new THREE.PlaneGeometry(4.2, 1.3, 24, 2).translate(2.1, 0, 0);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const t = lp.getX(i) / 4.2, side = lp.getY(i);
    lp.setXYZ(i, t * 4.2, Math.sin(t * Math.PI * 0.8) * 1.1 - t * t * 1.6 - Math.abs(side) * 0.45,
      side * Math.sin(Math.PI * Math.min(t + 0.08, 1)) * (Math.round(t * 24) % 2 ? 0.55 : 1));
  }
  leafGeo.computeVertexNormals();
  const trunks = [], leaves = [], o = new THREE.Object3D();
  const bake = (list, geo, parent) => { o.updateMatrix(); const g = geo.clone().applyMatrix4(o.matrix.premultiply(parent)), root = new THREE.Vector3().setFromMatrixPosition(parent);
    g.setAttribute('root', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => root.toArray()).flat(), 3));
    list.push(g);
  };
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + rand(-0.1, 0.1), r = rand(19, 29);
    const x = OASIS.x + Math.cos(a) * r, z = OASIS.z + Math.sin(a) * r;
    if (Math.hypot(x, z) < 14) continue; // jangan di titik start
    const h = rand(5, 9), lean = rand(-1.8, 1.8);
    const palm = new THREE.Matrix4().makeTranslation(x, heightAt(x, z) - 0.3, z);
    for (let s = 0; s < 12; s++) {
      const t = s / 12;
      o.position.set(lean * t * t, t * h, 0);
      o.rotation.set(0, 0, -Math.atan(2 * lean * t / h));
      o.scale.setScalar(1);
      bake(trunks, new THREE.CylinderGeometry(0.2 - t * 0.06, 0.3 - t * 0.08, h / 12 * 1.15, 7), palm);
    }
    for (let k = 0; k < 9; k++) {
      o.position.set(lean, h, 0);
      o.rotation.set(0, k / 9 * Math.PI * 2 + rand(-0.2, 0.2), rand(-0.1, 0.45), 'YXZ');
      o.scale.setScalar(rand(0.8, 1.15));
      bake(leaves, leafGeo, palm);
    }
  }
  // semua palem jadi dua mesh saja (dua draw call)
  for (const [list, mat, foto] of [
    [trunks, new THREE.MeshStandardMaterial({ color: 0x6b4527, roughness: 1, flatShading: true }), 'kayu'],
    [leaves, new THREE.MeshStandardMaterial({ color: 0x3f7a2e, side: THREE.DoubleSide, roughness: 0.7 }), 'kain'] // serat helai daun
  ]) {
    const mesh = new THREE.Mesh(mergeGeometries(list), bertekstur(topple(mat), foto));
    mesh.customDepthMaterial = topple(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); // bayangannya ikut roboh
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return { group, water };
}

export function makeRocks() {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + noise.noise(v.x * 2, v.y * 2, v.z * 2) * 0.7);
    p.setXYZ(i, v.x, v.y * 0.65, v.z);
  }
  geo.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(geo, bertekstur(new THREE.MeshStandardMaterial({ color: 0x8a4f36, roughness: 0.95, flatShading: true }), 'batu'), 1400);
  const m = new THREE.Object3D();
  for (let i = 0; i < 1400; i++) {
    let x, z; const span = i < 350 ? 260 : 1450; // 350 batu di sekitar awal, sisanya menyebar ke seluruh gurun
    do { x = rand(-span, span); z = rand(-span, span); } while (Math.hypot(x, z) < 12 || Math.hypot(x - OASIS.x, z - OASIS.z) < 20);
    m.position.set(x, heightAt(x, z), z);
    m.rotation.set(rand(0, 0.4), rand(0, 6.3), rand(0, 0.4));
    m.scale.setScalar(Math.random() ** 3 * 2.2 + 0.25);
    m.updateMatrix();
    rocks.setMatrixAt(i, m.matrix);
  }
  rocks.material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, QUAKE);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${QUAKE_GLSL}`)
      .replace('#include <project_vertex>', `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
      mvPosition.y += quake(instanceMatrix[3].xz).x;
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  rocks.castShadow = rocks.receiveShadow = true;
  rocks.layers.set(1);
  return rocks;
}

// jejak ban: ring buffer berisi potongan pita yang menempel di pasir
export function makeTracks(max = 3000, tinggi = heightAt, color = 0x3a1a0c) {
  const pos = new Float32Array(max * 18);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.layers.set(1);
  let n = 0;
  const add = (a, b, width = 0.42) => {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
    const sx = -dz / len * width / 2, sz = dx / len * width / 2;
    const corner = (p, s) => [p.x + sx * s, tinggi(p.x + sx * s, p.z + sz * s, p.y + .4) + 0.04, p.z + sz * s];
    pos.set([corner(a, -1), corner(a, 1), corner(b, 1), corner(a, -1), corner(b, 1), corner(b, -1)].flat(), (n++ % max) * 18);
    geo.attributes.position.needsUpdate = true;
  };
  return { mesh, add };
}
