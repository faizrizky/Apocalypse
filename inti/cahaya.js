// Cahaya layar untuk kualitas High dan Very High, dihitung di setengah resolusi dari kedalaman adegan:
// bayangan sudut (AO dua ukuran), bayangan kontak ke arah matahari, dan berkas matahari yang ditelusuri di peta bayangan (Very High).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DALAM = 'uniform sampler2D tDepth; uniform vec2 nf; float lin(vec2 u) { float d = texture2D(tDepth, u).x; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }';
export class CahayaPass extends Pass {
  constructor(camera, sun) { super(); this.camera = camera; this.sun = sun; this.on = 0; const rt = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = rt(); this.b = rt(); this.target = rt(); this.a.texture.minFilter = this.a.texture.magFilter = THREE.NearestFilter;
    const U = this.uniforms = { tDepth: { value: null }, tWarna: { value: null }, tAO: { value: null }, tBayang: { value: null }, nf: { value: new THREE.Vector2() }, tn: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() }, arah: { value: new THREE.Vector2() }, L: { value: new THREE.Vector3() }, cam: { value: new THREE.Vector3() }, vInv: { value: new THREE.Matrix4() }, uM: { value: new THREE.Matrix4() }, siang: { value: 0 }, sinar: { value: new THREE.Color() }, rentang: { value: 80 } };
    const bahan = (fragmentShader, defines = {}) => new THREE.ShaderMaterial({ uniforms: U, defines, depthTest: false, depthWrite: false, vertexShader: VERT, fragmentShader });
    this.hitung = [1, 2].map(n => bahan(`#include <packing>
      varying vec2 vUv; ${DALAM} uniform sampler2D tBayang; uniform vec2 tn, px; uniform vec3 L, cam; uniform mat4 vInv, uM; uniform float siang, rentang;
      vec3 pos(vec2 u) { float z = lin(u); return vec3((u * 2. - 1.) * tn * z, -z); }
      float acak(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      void main() {
        vec3 P = pos(vUv); float z = -P.z, n = acak(gl_FragCoord.xy), ao = 1., kontak = 0., berkas = 0.;
        if (z < 420.) {
          vec3 r = pos(vUv + vec2(px.x, 0.)) - P, l = P - pos(vUv - vec2(px.x, 0.)), t = pos(vUv + vec2(0., px.y)) - P, b = P - pos(vUv - vec2(0., px.y)); vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
          float jum = 0., th = n * 6.2831853; for (int i = 0; i < CUPLIK; i++) { bool besar = i % 2 == 0; float R = besar ? 2.6 : .55, k = (float(i) + n) / float(CUPLIK), rad = min(R / (z * tn.y) * .5, .16) * k; th += 2.399963; vec2 u = vUv + vec2(cos(th) * tn.y / tn.x, sin(th)) * max(rad, px.y * 2.);
            vec3 v = pos(u) - P; float vv = dot(v, v), f = max(R * R - vv, 0.) / (R * R); jum += f * f * max(dot(v, N) - .012 * z * .1 - .02, 0.) / (vv + .02) * (besar ? 1.5 : .55); }
          ao = mix(1., clamp(1. - jum * 2.6 / float(CUPLIK) * 1.6, .12, 1.), exp(-z / 190.));
          if (siang > .05 && z < 70.) { float D = .5 + z * .018; for (int i = 0; i < 9; i++) { vec3 q = P + N * (.012 + z * .0006) + L * D * (float(i) + n) / 9.; vec2 u = q.xy / -q.z / tn * .5 + .5; if (any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) break; float d = -q.z - lin(u); if (d > .015 + z * .0012 && d < .22 + z * .012) { kontak = 1. - smoothstep(45., 70., z); break; } } }
        }
        #ifdef BERKAS
        if (siang > .02) { vec3 rd = normalize(vec3((vUv * 2. - 1.) * tn, -1.)); float jauh = min(z / -rd.z, rentang * 1.25), c = dot(rd, L), g = .72, hg = (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .08 + .025, s = jauh / 18.; vec3 w = (vInv * vec4(rd, 0.)).xyz;
          for (int i = 0; i < 18; i++) { float t = (float(i) + n) * s; vec4 q = uM * vec4(cam + w * t, 1.); if (all(greaterThan(q.xyz, vec3(0.))) && all(lessThan(q.xyz, vec3(1.)))) berkas += step(q.z - .0015, unpackRGBAToDepth(texture2D(tBayang, q.xy))) * exp(-t * .008); } berkas *= hg * s * .021; }
        #endif
        gl_FragColor = vec4(ao, kontak, berkas, z);
      }`, { CUPLIK: n === 1 ? 10 : 18, ...(n === 2 && { BERKAS: 1 }) }));
    this.halus = bahan('varying vec2 vUv; uniform sampler2D tAO; uniform vec2 arah; void main() { vec4 c = texture2D(tAO, vUv); vec3 s = c.rgb * .2; float w = .2; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec4 q = texture2D(tAO, vUv + arah * float(i)); float k = exp(-float(i * i) * .13) * .2 * max(0., 1. - abs(q.a - c.a) / (.03 * c.a + .05)); s += q.rgb * k; w += k; } gl_FragColor = vec4(s / w, c.a); }');
    this.campur = bahan(`varying vec2 vUv; ${DALAM} uniform sampler2D tWarna, tAO; uniform vec2 px; uniform vec3 sinar; uniform float siang;
      void main() { vec4 c = texture2D(tWarna, vUv); float z = lin(vUv), w = 0.; vec3 a = vec3(0.); vec2 h = px * 2., f = floor(vUv / h - .5); for (int i = 0; i < 4; i++) { vec4 q = texture2D(tAO, (f + vec2(i & 1, i >> 1) + .5) * h); float k = 1. / (.002 + abs(q.a - z) / z); a += q.rgb * k; w += k; } a /= w;
        float l = dot(c.rgb, vec3(.3, .59, .11)), ao = mix(a.r, 1., smoothstep(1.2, 3., l)); vec3 dasar = c.rgb * mix(vec3(ao), vec3(1.) - (1. - ao) * (1. - c.rgb * .55), .6); // sudut warna terang tidak jadi abu-abu
        gl_FragColor = vec4(dasar * (1. - .38 * a.g * siang) + sinar * a.b, c.a); }`);
    this.quad = new FullScreenQuad(); }
  setSize(w, h) { this.target.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.a.setSize(a, b); this.b.setSize(a, b); this.uniforms.px.value.set(1 / w, 1 / h); }
  gambar(R, m, ke) { this.quad.material = m; R.setRenderTarget(ke); this.quad.render(R); }
  // siang 0..1: kuat cahaya matahari
  draw(R, from, depth, siang) { const c = this.camera, u = this.uniforms, s = this.sun.shadow; u.tDepth.value = depth; u.tWarna.value = from.texture; u.nf.value.set(c.near, c.far); u.tn.value.set(1 / c.projectionMatrix.elements[0], 1 / c.projectionMatrix.elements[5]); u.cam.value.setFromMatrixPosition(c.matrixWorld); u.vInv.value.copy(c.matrixWorld); u.L.value.copy(this.sun.position).sub(this.sun.target.position).transformDirection(c.matrixWorldInverse); u.siang.value = siang; { const p = this.sun.position, y = (p.y - this.sun.target.position.y) / (p.distanceTo(this.sun.target.position) || 1), t = Math.min(1, Math.max(0, (y - .08) / .5)); u.sinar.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * (.5 - .4 * t * (2 - t))); } // udara siang terik jernih; berkas terasa saat matahari rendah u.uM.value.copy(s.matrix); u.tBayang.value = s.map?.texture ?? null; u.rentang.value = s.camera.right;
    this.gambar(R, this.hitung[this.on > 1 && s.map ? 1 : 0], this.a); u.tAO.value = this.a.texture; u.arah.value.set(1 / this.a.width, 0); this.gambar(R, this.halus, this.b); u.tAO.value = this.b.texture; u.arah.value.set(0, 1 / this.a.height); this.gambar(R, this.halus, this.a); u.tAO.value = this.a.texture; this.gambar(R, this.campur, this.target); return this.target; }
}
// rona akhir (sesudah tone mapping): kontras lembut, warna lebih hidup, terang hangat dan gelap sejuk, tepi layar sedikit redup
export const RONA = `uniform float uRona; vec3 rona(vec3 c, vec2 u) { float l = dot(c, vec3(.2126, .7152, .0722)); vec3 d = mix(vec3(l), c, 1.13); d = mix(d, d * d * (3. - 2. * d), .3); d += vec3(.014, .005, -.012) * smoothstep(.35, 1., l) + vec3(-.007, .0, .013) * (1. - smoothstep(.0, .4, l)); vec2 v = u - .5; return max(mix(c, d * (1. - .3 * dot(v, v)), uRona), 0.); }`;
