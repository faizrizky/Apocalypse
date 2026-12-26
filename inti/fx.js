// Partikel debu/air (dianimasikan di GPU) dan pass sinar matahari.
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FOG_GLSL, SUN_DIR, SKY } from './atmosphere.js';

function puffTexture() {
  const S = 128, noise = new ImprovedNoise(), data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.hypot(x - S / 2, y - S / 2) / (S / 2);
    // beberapa oktaf noise supaya gumpalannya bergelombang, bukan bulatan halus
    const n = noise.noise(x / 26, y / 26, 0.3) * 0.8 + noise.noise(x / 11, y / 11, 4.2) * 0.5 + noise.noise(x / 5, y / 5, 8.7) * 0.25;
    const a = THREE.MathUtils.clamp((1 - r) * 1.2 + n * 0.9, 0, 1) * THREE.MathUtils.smoothstep(1 - r, 0, 0.4);
    data.set([255, 255, 255, a * 255], (y * S + x) * 4);
  }
  const tex = new THREE.DataTexture(data, S, S);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
export const puff = puffTexture();

export function makeParticles({ max, color, gravity = 0, drag = 1, grow = 0, swirl = 0, fire = false }) {
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  geo.instanceCount = max;
  const attr = size => new THREE.InstancedBufferAttribute(new Float32Array(max * size), size).setUsage(THREE.DynamicDrawUsage);
  const a = { start: attr(3), vel: attr(3), info: attr(4), misc: attr(3) }; // info: lahir, umur, ukuran, alpha · misc: tanah, acak, -
  for (const k in a) geo.setAttribute(k, a[k]);

  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending,
    defines: fire ? { FIRE: '' } : {},
    uniforms: {
      time: { value: 0 }, map: { value: puff }, color: { value: new THREE.Color(color) }, sunDir: { value: SUN_DIR }, day: SKY.day, doom: SKY.doom, storm: SKY.storm, air: SKY.air, pack: SKY.pack,
      gravity: { value: gravity }, drag: { value: drag }, grow: { value: grow }, swirl: { value: swirl }
    },
    vertexShader: `
      attribute vec3 start, vel, misc; attribute vec4 info;
      uniform float time, gravity, drag, grow, swirl; uniform vec3 sunDir;
      varying vec2 vUv, vLight; varying float vAlpha, vHeight, vSun, vAge; varying vec3 vRel;
      void main(){
        float t = time - info.x, k = t / info.y;
        if (info.y <= 0. || k < 0. || k > 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
        vec3 c = start + vel * (1. - exp(-drag * t)) / drag;
        c.y += .5 * gravity * t * t;
        // turbulensi: gumpalan bergolak makin kuat seiring umur
        c += swirl * k * vec3(sin(t * 2.3 + misc.y * 5.), sin(t * 1.7 + misc.y * 9.) * .5, cos(t * 1.9 + misc.y * 7.));
        float size = info.z * (1. + grow * sqrt(k)), r = misc.y + t * (misc.y - 3.14) * .12;
        mat2 rot = mat2(cos(r), sin(r), -sin(r), cos(r));
        vec2 q = rot * position.xy * size;
        vec4 mv = viewMatrix * vec4(c, 1.); mv.xy += q;
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 world = c + right * q.x + up * q.y;
        vHeight = world.y - misc.x;
        vRel = world - cameraPosition;
        vSun = pow(max(dot(normalize(c - cameraPosition), sunDir), 0.), 4.);
        // arah matahari di ruang UV sprite, untuk sisi terang dan sisi gelap
        vec2 s = (viewMatrix * vec4(sunDir, 0.)).xy + vec2(0., .6);
        vLight = normalize(s) * rot * .09;
        vAlpha = info.w * smoothstep(0., .06, k) * pow(1. - k, 1.6) * smoothstep(1.5, 7., -mv.z);
        vUv = uv;
        vAge = k;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 color, air; uniform float day, doom, storm, pack;
      varying vec2 vUv, vLight; varying float vAlpha, vHeight, vSun, vAge; varying vec3 vRel;
      ${FOG_GLSL}
      void main(){
        float d = texture2D(map, vUv).a;
        // memudar mendekati tanah supaya sprite tidak terpotong tajam
        float alpha = d * vAlpha * smoothstep(-.1, .9, vHeight);
        if (alpha < .004) discard;
        #ifdef FIRE
          // putih-kuning -> jingga -> merah gelap; nilai > 1 supaya ditangkap bloom
          vec3 hot = mix(vec3(6., 4.2, 1.8), vec3(3.2, .9, .1), smoothstep(0., .35, vAge));
          gl_FragColor = vec4(mix(hot, vec3(.5, .05, .01), smoothstep(.35, 1., vAge)) * color, alpha);
          return;
        #endif
        float shade = clamp((d - texture2D(map, vUv + vLight).a) * 1.6 + .5, 0., 1.);
        vec3 c = color * mix(vec3(.38, .30, .36), vec3(1.25, 1.1, .95), shade);
        c += vec3(1., .5, .18) * vSun * (1. - d * .6) * .55 * day;   // tepi tipis menyala saat melawan matahari
        gl_FragColor = vec4(applyAtmosphere(c * mix(.1, 1., day), vRel, pack, air), alpha);
      }`
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.layers.set(1); // tidak ikut dipantulkan air

  let n = 0, dirty = false, end = 3; // end: saat partikel terakhir padam; sesudahnya mesh tidak digambar
  const emit = (p, v, life, size, alpha, ground) => {
    end = Math.max(end, material.uniforms.time.value + life);
    const i = n++ % max;
    a.start.setXYZ(i, p.x, p.y, p.z);
    a.vel.setXYZ(i, v.x, v.y, v.z);
    a.info.setXYZW(i, material.uniforms.time.value, life, size, alpha);
    a.misc.setXYZ(i, ground, Math.random() * 6.28, 0);
    dirty = true;
  };
  const update = time => {
    material.uniforms.time.value = time; mesh.visible = time < end;
    if (dirty) for (const k in a) a[k].needsUpdate = true;
    dirty = false;
  };
  return { mesh, emit, update };
}

// Pita uap: garis yang tertinggal di udara di belakang titik yang melesat (ujung sayap, tangan). Satu mesh untuk semua jalur; titiknya diletakkan menurut jarak, titik kepala selalu menempel di sumbernya.
export function makePita({ jalur = 2, titik = 200, jarak = 2.5, umur = 2.4, lebar = [.1, .55] } = {}) {
  const N = jalur * titik * 2, pos = new Float32Array(N * 3), arah = new Float32Array(N * 3), isi = new Float32Array(N * 3), idx = []; // isi: sisi, lahir, tebal
  for (let j = 0; j < jalur; j++) for (let i = 0; i < titik - 1; i++) { const a = (j * titik + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry(), attr = a => new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', attr(pos)); geo.setAttribute('arah', attr(arah)); geo.setAttribute('isi', attr(isi)); geo.setIndex(idx);
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time: { value: 0 }, map: { value: puff }, sunDir: { value: SUN_DIR }, day: SKY.day, air: SKY.air, pack: SKY.pack }, vertexShader: `
      attribute vec3 arah, isi; uniform float time; varying float vSisi, vTebal, vJauh; varying vec3 vRel;
      void main() { float k = clamp((time - isi.y) / ${umur.toFixed(2)}, 0., 1.); vec3 c = position + vec3(sin(isi.y * 3.1), cos(isi.y * 2.3), sin(isi.y * 4.7)) * .5 * k * k; // arus udara membengkokkan yang sudah tua
        vec3 v = c - cameraPosition, s = cross(arah, v); float d = length(v), w = mix(${lebar[0].toFixed(2)}, ${lebar[1].toFixed(2)}, sqrt(k)), t = max(w, d * .0011); c += s / max(length(s), 1e-4) * isi.x * t; // paling tipis kira-kira satu piksel
        vSisi = isi.x; vJauh = isi.y * 9.; vTebal = isi.z * smoothstep(0., .03, k) * pow(1. - k, 1.4) * w / t * smoothstep(.5, 3., d); vRel = c - cameraPosition; gl_Position = projectionMatrix * viewMatrix * vec4(c, 1.); }`, fragmentShader: `
      uniform sampler2D map; uniform vec3 sunDir, air; uniform float day, pack; varying float vSisi, vTebal, vJauh; varying vec3 vRel; ${FOG_GLSL}
      void main() { float a = vTebal * (1. - vSisi * vSisi) * (.7 + .6 * texture2D(map, vec2(fract(vJauh * .13), .5 + vSisi * .2)).a); if (a < .004) discard; float s = pow(max(dot(normalize(vRel), sunDir), 0.), 4.);
        gl_FragColor = vec4(applyAtmosphere((vec3(.93, .95, 1.) + vec3(1., .5, .18) * s * .5) * mix(.12, 1., day), vRel, pack, air), min(a, .9)); }` });
  const mesh = new THREE.Mesh(geo, material); mesh.frustumCulled = false; mesh.layers.set(1); mesh.visible = false; isi.fill(-99);
  const J = Array.from({ length: jalur }, () => ({ p: [], akhir: -99 })), D = new THREE.Vector3();
  // tiap frame untuk tiap jalur: tempat sumbernya dan tebalnya sekarang (0 = tidak meninggalkan uap)
  return { mesh, tarik(j, P, tebal, time) { const q = J[j].p; let e = q.at(-1); if (e && P.distanceTo(e) > 60) { q.length = 0; e = null; } /* pindah tempat: jangan ditarik garis */ if (tebal > .01) J[j].akhir = time; else if (!q.length) return;
      const b = q.at(-2); if (!e || !b || e.distanceTo(b) >= jarak) { const n = P.clone(); q.push(n); e = n; if (q.length > titik) q.shift(); } e.copy(P); e.t = time; e.k = tebal;
      for (let i = 0; i < titik; i++) { const p = q[Math.min(i, q.length - 1)], a = q[Math.max(0, Math.min(i, q.length - 1) - 1)], c = q[Math.min(i + 1, q.length - 1)], o = (j * titik + i) * 2; D.subVectors(c, a).normalize(); for (const s of [0, 1]) { const k = (o + s) * 3; p.toArray(pos, k); D.toArray(arah, k); isi[k] = s ? 1 : -1; isi[k + 1] = p.t; isi[k + 2] = p.k; } } },
    update(time) { material.uniforms.time.value = time; mesh.visible = J.some(j => time - j.akhir < umur); if (mesh.visible) for (const k in geo.attributes) geo.attributes[k].needsUpdate = true; else for (const j of J) j.p.length = 0; } };
}

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

// sinar tembus dihitung di seperempat resolusi (jauh lebih ringan), lalu dijumlahkan ke gambar
export class SunPass extends Pass {
  constructor() {
    super();
    this.uniforms = { tDiffuse: { value: null }, tRays: { value: null }, sun: { value: new THREE.Vector2() }, visible: { value: 0 }, aspect: { value: 1 }, ambang: { value: 1.15 } };
    this.small = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.rays = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERT,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform vec2 sun; uniform float aspect, ambang; varying vec2 vUv;
        void main(){
          vec2 delta = (sun - vUv) / 40.;
          // acak titik awal tiap piksel supaya tidak bergaris-garis
          vec2 p = vUv + delta * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
          float sum = 0., w = 1.;
          for (int i = 0; i < 40; i++) {
            p += delta;
            float lum = dot(texture2D(tDiffuse, p).rgb, vec3(.3, .6, .1));
            float near = exp(-length((p - sun) * vec2(aspect, 1.)) * 3.);
            sum += clamp(lum - ambang, 0., 3.) * near * w;
            w *= .965;
          }
          gl_FragColor = vec4(vec3(sum / 40.), 1.);
        }`
    });
    this.mix = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERT,
      fragmentShader: `
        uniform sampler2D tDiffuse, tRays; uniform vec2 sun; uniform float visible, aspect, ambang; varying vec2 vUv;
        float disc(vec2 c, float r){ return smoothstep(r, r * .6, length((vUv - c) * vec2(aspect, 1.))); }
        void main(){
          vec3 col = texture2D(tDiffuse, vUv).rgb;
          // lampu ledakan sangat terang bisa melewati batas half-float (Inf/NaN): bloom lalu menyebarkannya jadi kotak/kilat hitam. Dijinakkan di sini sebelum bloom
          col = any(notEqual(col, col)) ? vec3(0.) : min(col, vec3(4000.));
          if (visible > 0.) {
            col += vec3(1., .62, .28) * texture2D(tRays, vUv).r * .6 * visible;
            float open = clamp(dot(texture2D(tDiffuse, clamp(sun, 0., 1.)).rgb, vec3(.3,.6,.1)) - ambang, 0., 1.) * visible;
            vec2 axis = vec2(.5) - sun;
            col += vec3(1., .5, .2) * disc(sun + axis * .7, .05) * .08 * open;
            col += vec3(.3, .7, 1.) * disc(sun + axis * 1.4, .09) * .05 * open;
            col += vec3(1., .3, .5) * disc(sun + axis * 1.9, .03) * .12 * open;
            col += vec3(1., .65, .35) * exp(-abs(vUv.y - sun.y) * 180.) * exp(-abs(vUv.x - sun.x) * 4.) * .3 * open;
          }
          gl_FragColor = vec4(col, 1.);
        }`
    });
    this.quad = new FullScreenQuad();
  }
  setSize(w, h) { this.small.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    if (this.uniforms.visible.value > 0) {
      this.quad.material = this.rays;
      renderer.setRenderTarget(this.small);
      this.quad.render(renderer);
    }
    this.uniforms.tRays.value = this.small.texture;
    this.quad.material = this.mix;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
}

// semburan api NOS: kerucut aditif, bloom yang membuatnya menyala
export function makeFlame(length = 2.2) {
  const geo = new THREE.ConeGeometry(0.22, length, 16, 1, true).translate(0, length / 2, 0);
  const colors = [], pos = geo.attributes.position, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / length; // pangkal biru terang, ujung jingga lalu hilang
    c.setRGB(0.5, 1.2, 4).lerp(new THREE.Color(2.5, 0.6, 0.1), Math.min(1, t * 1.6)).multiplyScalar(1 - t);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  mesh.visible = false;
  return mesh;
}

// pendorong zirah (Iron Man 2): bola cahaya putih-emas di sol atau telapak, dengan ekor kabur yang menipis. Dua bidang yang selalu menghadap kamera: ekor sepanjang dir, lalu bolanya.
export function makeThruster() {
  const geo = new THREE.BufferGeometry(), quad = [-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1];
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1].flatMap(kind => Array.from({ length: 6 }, (_, i) => [quad[i * 2], quad[i * 2 + 1], kind]).flat()), 3));
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { dir: { value: new THREE.Vector3(0, -1, 0) }, len: { value: 1 }, wide: { value: 1 }, ball: { value: 1 }, k: { value: 1 }, time: { value: 0 } },
    vertexShader: `uniform vec3 dir; uniform float len, wide, ball; varying vec3 q;
      void main(){ q = position; vec4 c = viewMatrix * vec4(modelMatrix[3].xyz, 1.); vec3 a = mat3(viewMatrix) * dir, toCam = normalize(-c.xyz);
        if (position.z < .5) { vec3 s = cross(a, toCam); s /= max(length(s), .15); c.xyz += a * position.y * len + s * position.x * wide; }
        else c.xyz += vec3(position.x, position.y * 2. - 1., 0.) * ball + toCam * ball * .22; // sedikit ke depan: silaunya meluber di atas zirah
        gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform float k, time; varying vec3 q; float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
      void main(){ vec3 hot = vec3(1., .93, .78), gold = vec3(1., .56, .16), col;
        if (q.z < .5) { float t = clamp(q.y, 0., 1.) /* interpolasi bisa lewat 1 sedikit: pow() jadi NaN dan bloom menyebarkannya jadi kotak putih */, w = mix(.3, .8, smoothstep(0., .35, t)), d = q.x / w, n = .65 + .7 * vn(vec2(q.x * 2.5, t * 5. - time * 14.));
          col = hot * 3.2 * exp(-d * d * 14.) * pow(1. - t, 5.) + gold * 1.1 * exp(-d * d * 4.) * pow(1. - t, 2.2) * n * smoothstep(1., .75, abs(q.x)); }
        else { float r = length(vec2(q.x, q.y * 2. - 1.)); if (r > 1.) discard; float e = 1. - r;
          col = hot * 7. * smoothstep(.27, .12, r) + mix(gold, hot, .25) * 1.6 * exp(-r * r * 14.) + gold * .3 * e * e; }
        gl_FragColor = vec4(col * k, 1.); }`
  }));
  mesh.frustumCulled = false; mesh.visible = false; return mesh;
}

// efek layar ala anime untuk skill: tepi pelangi (chromatic aberration) dari titik pusat, pinggiran gelap kebiruan, garis kecepatan.
// Nilai 0 = mati; pass dilewati seluruhnya kalau semuanya 0.
export class ScreenPass extends Pass {
  constructor() {
    super();
    this.uniforms = { tDiffuse: { value: null }, chroma: { value: 0 }, vignette: { value: 0 }, lines: { value: 0 }, dim: { value: 0 }, film: { value: 0 }, ember: { value: 0 }, time: { value: 0 }, aspect: { value: 1 }, center: { value: new THREE.Vector2(0.5, 0.5) }, wave: { value: new THREE.Vector4(0.5, 0.5, 0, 0) } };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: VERT,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float chroma, vignette, lines, dim, film, ember, time, aspect; uniform vec2 center; uniform vec4 wave; varying vec2 vUv;
        float h(float x){ return fract(sin(x * 91.7) * 43758.5); }
        void main(){
          // gelombang kejut: cincin yang membiaskan layar seperti udara panas di ledakan nuklir (wave = pusat xy, jari-jari, kekuatan)
          vec2 w = (vUv - wave.xy) * vec2(aspect, 1.); float wr = length(w), ring = exp(-pow((wr - wave.z) / .035, 2.)) * wave.w;
          vec2 uv = vUv - normalize(w + 1e-5) / vec2(aspect, 1.) * ring * .035;
          vec2 d = uv - center, off = d * chroma * .018;
          vec3 col = vec3(texture2D(tDiffuse, uv + off).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - off).b) + vec3(.5, .75, 1.) * ring * .25;
          vec2 q = (vUv - .5) * vec2(aspect, 1.);
          col *= mix(vec3(1.), vec3(.08, .14, .32), vignette * smoothstep(.35, 1.05, length(q)));
          // dunia meredup kebiruan (transformasi): yang terang (aura) tetap menyala, yang gelap jadi biru tua
          float l = dot(col, vec3(.3, .55, .15));
          col = mix(col, mix(vec3(.02, .04, .14) + col * vec3(.25, .45, 1.1), col, smoothstep(.9, 2.2, l)), dim);
          // dunia meredup merah gelap (Biju Mode): hanya api yang tetap menyala
          col = mix(col, mix(vec3(.012, .001, .001) + col * vec3(.4, .15, .13), col, smoothstep(.45, 1.1, col.r - col.b)), ember);
          // gradasi film: bayangan biru kehijauan, sorotan hangat, kontras dinaikkan, butiran halus
          float g = dot(col, vec3(.3, .55, .15)); vec3 graded = pow(max(col, 0.), vec3(1.14)) * mix(vec3(.72, .95, 1.22), vec3(1.16, 1., .84), smoothstep(.01, .3, g)) + (h(dot(vUv, vec2(127.1, 311.7)) + fract(time) * 7.) - .5) * .012;
          col = mix(col, max(graded, 0.), film);
          // garis kecepatan: jari-jari dari pusat yang mengalir keluar terus (tidak berganti tiba-tiba, jadi tidak berkedip)
          float r = length(d * vec2(aspect, 1.)), a = atan(d.y, d.x);
          float id = floor(a * 70.), on = step(.82, h(id)), thin = 1. - smoothstep(0., .35, abs(fract(a * 70.) - .5) * 2.);
          float streak = smoothstep(.55, 1., fract(r * 1.6 - time * (1.4 + h(id + 3.)) + h(id + 9.)));
          col += vec3(.75, .92, 1.2) * on * thin * streak * smoothstep(.25, .8, r) * lines * .7;
          gl_FragColor = vec4(col, 1.);
        }`
    }));
  }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
}
