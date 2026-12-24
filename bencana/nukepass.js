// Awan ledakan volumetrik: sinar ditelusuri menembus bentuk jamur + noise 3D, dengan bayangan sendiri dan api dari suhu.
// Dihitung di setengah resolusi, dibatasi kedalaman scene (bukit dan truk tetap menghalangi), plus distorsi gelombang kejut.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { noise3D } from '../inti/noise3d.js';
import { SUN_DIR, SKY } from '../inti/atmosphere.js';
import { SURGE_RADIUS, NUKE_LIFE } from '../inti/drive.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const CLOUD = `
precision highp sampler3D;
uniform sampler3D noise; uniform sampler2D tDepth;
uniform mat4 projInverse, camWorld; uniform vec3 origin, sunDir;
uniform float age, day, steps, S;
varying vec2 vUv;
const float SURGE = ${SURGE_RADIUS.toFixed(1)}, LIFE = ${NUKE_LIFE.toFixed(1)};
float H, R, T, Sr, Ts, Cr, surgeFade, ringFade;

float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }

// jarak ke bentuk dasar (tanpa noise): x=tudung, y=batang, z=gelombang tanah, w=cincin uap
vec4 parts(vec3 p){
  float r = length(p.xz);
  vec2 c = vec2(r - R, (p.y - H) * 1.3);
  float cap = smin(length(c) - T, (length(vec3(p.x, (p.y - H - T * .35) * 1.6, p.z)) - (R + T * .15)), T * .6);
  float s = clamp(p.y / H, 0., 1.);
  float waist = (9. + 30. * pow(1. - s, 4.) + 13. * pow(s, 5.)) * (.45 + .55 * min(age / 5., 1.));
  float stem = max(r - waist, max(-p.y - 6., p.y - H));
  float surge = length(vec2(r - Sr, (p.y - Ts * .35) * 1.9)) - Ts;
  float ring = length(vec2(r - Cr, (p.y - H * .56) * 3.4)) - 6.;
  return vec4(cap, stem, surge, ringFade > 0. ? ring : 1e4);
}

// jarak aman yang bisa dilompati: tiap bagian dikurangi tonjolan noise terjauhnya
float gap(vec4 d){ vec4 m = d - vec4(T * .82, 15., Ts * 1.3, 6.); return min(min(m.x, m.y), min(m.z, m.w)); }

// kerapatan di satu titik; heat = suhu (0..1), white = uap putih
float density(vec3 p, vec4 d, bool detail, out float heat, out float white){
  heat = 0.; white = 0.;
  float best = min(min(d.x, d.y), min(d.z, d.w));
  if (gap(d) > 0.) return 0.;
  vec3 q; float amp, soft = 7., scale;
  float r = max(length(p.xz), .001); vec3 dir = vec3(p.x / r, 0., p.z / r);
  if (best == d.x) {          // tudung menggulung: noise ikut diputar pada penampang cincin
    float spin = age * (1.15 * exp(-age / 12.) + .1);
    vec2 c = vec2(r - R, p.y - H), m = vec2(cos(spin), sin(spin));
    c = vec2(c.x * m.x - c.y * m.y, c.x * m.y + c.y * m.x);
    q = dir * (R + c.x) + vec3(0., c.y, 0.); amp = T * .95; scale = 34. + T * 1.3;
  } else if (best == d.y) {   // batang: noise naik ke atas
    q = p - vec3(0., age * 16., 0.); amp = 17.; scale = 46.;
  } else if (best == d.z) {   // dinding debu: noise terdorong keluar
    q = p - dir * age * 22. * exp(-age / 9.); amp = Ts * 1.5; scale = 44. + Ts * 1.6; soft = 8.;
  } else { q = p; amp = 6.; scale = 40.; soft = 7.; white = 1.; }
  vec2 n = texture(noise, q / scale).rg;
  float shape = n.r * .72 + n.g * .28;
  if (detail) shape += (texture(noise, q / (scale * .34)).r - .5) * .3;
  float dens = smoothstep(0., 1., (-best + (shape - .55) * amp * 1.9) / (soft * 1.5)); // tepi lembut, tidak bergerigi
  if (best == d.x) {
    float core = clamp(1. - length(vec2(r - R, (p.y - H) * 1.3)) / T, 0., 1.), under = clamp((H - p.y) / T, 0., 1.);
    float h = 1.3 * exp(-age / 3.5) + exp(-age / 15.) * (core * 1.1 + under * .7);
    // celah membara di antara gumpalan jelaga
    heat = clamp(h * (1.25 - smoothstep(.3, .72, shape) * 1.25) + exp(-age / 3.) * .5, 0., 1.);
  } else if (best == d.y) {
    heat = clamp(exp(-age / 9.) * (.35 + .9 * clamp(p.y / H, 0., 1.)) * (1.15 - shape * 1.2), 0., 1.);
  } else if (best == d.z) {
    dens *= surgeFade * .75;
    heat = clamp(exp(-age / 2.) * (1.2 - r / SURGE * 2.) * (1.3 - shape), 0., 1.);
  } else dens *= ringFade * .3;
  return dens;
}

vec3 blackbody(float t){
  vec3 c = mix(vec3(.25, .012, .0), vec3(2.6, .34, .02), smoothstep(.0, .4, t));
  c = mix(c, vec3(7., 2.3, .25), smoothstep(.4, .7, t));
  return mix(c, vec3(13., 9., 4.5), smoothstep(.72, 1., t));
}

void main(){
  H = 14. + 176. * (1. - exp(-age / 8.));
  R = 12. + 60. * (1. - exp(-age / 9.));
  T = 12. + 28. * (1. - exp(-age / 8.));
  Sr = SURGE * (1. - exp(-age / 2.8)); Ts = 9. + 17. * (1. - exp(-age / 3.));
  surgeFade = 1. - smoothstep(9., 24., age);
  float k = clamp((age - 1.6) / 6., 0., 1.); Cr = 30. + 110. * k; ringFade = sin(k * 3.14159);

  vec4 view = projInverse * vec4(vUv * 2. - 1., 1., 1.);
  vec3 rd = normalize(mat3(camWorld) * (view.xyz / view.w)), ro = (camWorld[3].xyz - origin) / S;
  float depth = texture2D(tDepth, vUv).x, limit = 2000.;
  if (depth < 1.) { vec4 v = projInverse * vec4(vUv * 2. - 1., depth * 2. - 1., 1.); limit = length(v.xyz / v.w) / S; }

  // potong sinar dengan silinder pembungkus
  float outer = max(surgeFade > 0. ? Sr + Ts * 2. : 0., R + T * 2.2), top = H + T * 2.2, bottom = -16.;
  float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz) - outer * outer, disc = b * b - a * c;
  if (disc <= 0.) { gl_FragColor = vec4(0.); return; }
  float t0 = max((-b - sqrt(disc)) / a, 0.), t1 = min((-b + sqrt(disc)) / a, limit);
  float ta = (bottom - ro.y) / rd.y, tb = (top - ro.y) / rd.y;
  t0 = max(t0, min(ta, tb)); t1 = min(t1, max(ta, tb));
  if (t1 <= t0) { gl_FragColor = vec4(0.); return; }

  float base = max(3.2, T * .17);
  float t = t0 + base * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .0058))));
  vec4 sum = vec4(0.);
  float cosSun = max(dot(rd, sunDir), 0.), light = 1.;
  for (float i = 0.; i < steps; i += 1.) {
    if (t > t1 || sum.a > .94) break;
    vec3 p = ro + rd * t;
    vec4 d = parts(p);
    float skip = gap(d);
    // ruang kosong dilompati; makin jauh dari kamera langkah makin lebar
    float stepSize = base * (1. + t * .0016);
    if (skip > 0.) { t += max(skip * .6, stepSize); continue; }
    float heat, white, h2, w2;
    float dens = density(p, d, sum.a < .6 && t < 600., heat, white); // detail hanya di permukaan yang terlihat
    if (dens > .01) {
      if (sum.a < .75) { vec3 s = p + sunDir * 13.; light = exp(-density(s, parts(s), false, h2, w2) * 3.4); }
      float up = clamp((p.y - H) / T * .5 + .5, 0., 1.);
      vec3 albedo = white > .5 ? vec3(.9, .8, .72) : mix(vec3(.24, .12, .07), vec3(.085, .055, .055), clamp(p.y / H, 0., 1.));
      vec3 lit = albedo * (vec3(2.3, 1.15, .6) * light * (1. + 1.5 * pow(cosSun, 6.)) + mix(vec3(.22, .09, .07), vec3(.3, .2, .34), up)) * mix(.12, 1., day);
      // pantulan api dari dalam ke asap di sekitarnya
      lit += vec3(1.4, .3, .04) * exp(-age / 11.) * (1. - up) * albedo * 1.8;
      vec3 col = lit + blackbody(heat) * smoothstep(.02, .22, heat);
      float alpha = 1. - exp(-dens * stepSize * .16);
      sum.rgb += col * alpha * (1. - sum.a);
      sum.a += alpha * (1. - sum.a);
    }
    t += stepSize;
  }
  float fade = 1. - smoothstep(LIFE * .7, LIFE, age);
  gl_FragColor = sum * fade;
}`;

export class NukePass extends Pass {
  constructor(camera, nukes) {
    super();
    this.camera = camera;
    this.nukes = nukes;
    this.quad = new FullScreenQuad();
    this.size = new THREE.Vector2();
    this.scale = 0.45; // terhadap ukuran layar; diatur dari fps di index.html
    this.small = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.cloud = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: CLOUD, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        noise: { value: noise3D }, tDepth: { value: null }, projInverse: { value: camera.projectionMatrixInverse }, camWorld: { value: camera.matrixWorld },
        origin: { value: new THREE.Vector3() }, S: { value: 1 }, sunDir: { value: SUN_DIR }, age: { value: 0 }, day: SKY.day, steps: { value: 64 }
      }
    });
    this.mix = new THREE.ShaderMaterial({
      vertexShader: VERT, depthTest: false, depthWrite: false,
      uniforms: { tDiffuse: { value: null }, tCloud: { value: this.small.texture }, projInverse: { value: camera.projectionMatrixInverse }, camWorld: { value: camera.matrixWorld }, shocks: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, texel: { value: new THREE.Vector2() } },
      fragmentShader: `
        uniform sampler2D tDiffuse, tCloud; uniform mat4 projInverse, camWorld; uniform vec4 shocks[4]; uniform vec2 texel; varying vec2 vUv;
        void main(){
          vec4 view = projInverse * vec4(vUv * 2. - 1., 1., 1.);
          vec3 rd = normalize(mat3(camWorld) * (view.xyz / view.w)), ro = camWorld[3].xyz;
          vec2 bend = vec2(0.); float glint = 0.;
          for (int i = 0; i < 4; i++) {       // udara termampatkan membelokkan cahaya di tepi bola kejut
            float radius = shocks[i].w;
            if (radius <= 0.) continue;
            vec3 to = shocks[i].xyz - ro;
            float along = dot(to, rd), miss = length(to - rd * max(along, 0.));
            float edge = exp(-pow((miss - radius) / (6. + radius * .05), 2.)) * exp(-radius / 420.) * step(0., along);
            vec2 centre = vUv - .5;
            bend += normalize(centre + .0001) * edge * .045;
            glint += edge;
          }
          vec3 col = texture2D(tDiffuse, vUv - bend).rgb;
          col.r = mix(col.r, texture2D(tDiffuse, vUv - bend * 1.25).r, min(glint, 1.));
          col += vec3(1., .7, .45) * glint * .25;
          // saringan 9 titik: menghilangkan kotak-kotak dan bintik tanpa menambah langkah ray march
          vec2 at = vUv - bend, o = texel * .9;
          vec4 cloud = texture2D(tCloud, at) * .25
            + (texture2D(tCloud, at + vec2(o.x, 0.)) + texture2D(tCloud, at - vec2(o.x, 0.)) + texture2D(tCloud, at + vec2(0., o.y)) + texture2D(tCloud, at - vec2(0., o.y))) * .125
            + (texture2D(tCloud, at + o) + texture2D(tCloud, at - o) + texture2D(tCloud, at + vec2(o.x, -o.y)) + texture2D(tCloud, at + vec2(-o.x, o.y))) * .0625;
          gl_FragColor = vec4(col * (1. - cloud.a) + cloud.rgb, 1.);
        }`
    });
  }

  setSize() {}

  render(renderer, writeBuffer, readBuffer) {
    renderer.getSize(this.size);
    const w = Math.ceil(this.size.x * this.scale), h = Math.ceil(this.size.y * this.scale);
    if (this.small.width !== w || this.small.height !== h) this.small.setSize(w, h);
    this.mix.uniforms.texel.value.set(1 / w, 1 / h);
    const active = this.nukes.filter(n => n.active);
    const eye = this.camera.position;
    active.sort((a, b) => b.origin.distanceToSquared(eye) - a.origin.distanceToSquared(eye)); // jauh dulu
    // autoClear bawaan akan menghapus awan sebelumnya (dengan alpha 1 = layar hitam): bersihkan sekali saja, transparan
    const autoClear = renderer.autoClear, alpha = renderer.getClearAlpha();
    renderer.autoClear = false;
    renderer.setRenderTarget(this.small);
    renderer.setClearAlpha(0);
    renderer.clear();
    renderer.setClearAlpha(alpha);
    const u = this.cloud.uniforms;
    u.tDepth.value = readBuffer.depthTexture;
    u.steps.value = active.length > 2 ? 30 : active.length > 1 ? 40 : 52;
    this.quad.material = this.cloud;
    for (const n of active) {
      u.origin.value.copy(n.origin);
      u.age.value = n.age; u.S.value = n.k;
      this.quad.render(renderer);
    }
    renderer.autoClear = autoClear;
    const m = this.mix.uniforms;
    m.shocks.value.forEach((s, i) => {
      const n = active[i];
      n ? s.set(n.origin.x, n.origin.y, n.origin.z, n.radius < 900 * n.k ? n.radius / n.k : 0) : s.set(0, 0, 0, 0);
    });
    m.tDiffuse.value = readBuffer.texture;
    this.quad.material = this.mix;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
}
