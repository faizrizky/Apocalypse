// Akhir gambar: proyeksi Panini, aberasi kromatik, silau lensa, suhu warna, nada warna per waktu, kontras dan saturasi. Dipasang ke OutputPass di main.js.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Suhu warna: titik putih mengikuti lokus cahaya siang CIE (seri D), lalu warna disesuaikan seperti mata lewat ruang kerucut Bradford
const siangXy = K => { const a = 1e3 / K, x = K <= 7000 ? ((-4.607 * a + 2.9678) * a + .09911) * a + .244063 : ((-2.0064 * a + 1.9018) * a + .24748) * a + .23704; return [x, -3 * x * x + 2.87 * x - .275]; };
const RGB_XYZ = new THREE.Matrix3().set(.4124564, .3575761, .1804375, .2126729, .7151522, .072175, .0193339, .119192, .9503041), KERUCUT = new THREE.Matrix3().set(.8951, .2664, -.1614, -.7502, 1.7135, .0367, .0389, -.0685, 1.0296), KE = KERUCUT.clone().multiply(RGB_XYZ), DARI = KE.clone().invert();
export const suhu = (K, ke = new THREE.Matrix3()) => { const L = k => { const [x, y] = siangXy(k); return new THREE.Vector3(x / y, 1, (1 - x - y) / y).applyMatrix3(KERUCUT); }, a = L(K), b = L(6500); return ke.copy(DARI).multiply(new THREE.Matrix3().set(a.x / b.x, 0, 0, 0, a.y / b.y, 0, 0, 0, a.z / b.z)).multiply(KE); };

// Proyeksi Panini (rumus majunya di https://arxiv.org/pdf/1704.07528): u = (d + 1) sin f / (d + cos f), v = (d + 1) tan t / (d + cos f).
// Di sini kebalikannya: dari titik di layar ke titik di gambar perspektif biasa. Skalanya dipilih supaya keempat sudutnya tepat menutup layar.
export const panini = (x, y, d, tx, ty) => { const f0 = Math.atan(tx), e = (d + 1) * Math.sin(f0) / (d + Math.cos(f0)), u = x * e, v = y * e * ty / tx, f = Math.atan2(u, d + 1) + Math.asin(u * d / Math.hypot(d + 1, u)), t = v * (d + Math.cos(f)) / (d + 1); return [Math.tan(f) / tx, t / Math.cos(f) / ty]; };
const U = v => ({ value: v });
export const WARNA = { uRona: U(0), uWaktu: U(0), uTepi: U(0), uPanini: U(new THREE.Vector4()), tSilau: U(null), uSilau: U(0), uPutih: U(new THREE.Matrix3()), uTerang: U(1), uHdr: U(0), uKontras: U(1), uJenuh: U(1), uGelapW: U(new THREE.Vector3(1, 1, 1)), uTengahW: U(new THREE.Vector3(1, 1, 1)), uTerangW: U(new THREE.Vector3(1, 1, 1)), uPekat: U(1.2) }; // uPanini: d, tan mendatar, tan tegak, lebar tepi
export const aturPanini = (camera, on) => { const p = WARNA.uPanini.value, ty = Math.tan(camera.fov * Math.PI / 360), tx = ty * camera.aspect, d = on ? .85 * THREE.MathUtils.smoothstep(camera.fov, 40, 80) : 0, f = Math.atan(tx); p.set(d, tx, ty, (d + 1) * Math.sin(f) / (d + Math.cos(f))); };
export const WARNA_GLSL = `uniform float uRona, uWaktu, uTepi, uSilau, uTerang, uKontras, uJenuh, uHdr; uniform vec4 uPanini; uniform sampler2D tSilau; uniform mat3 uPutih; uniform vec3 uGelapW, uTengahW, uTerangW; uniform float uPekat;
  vec2 lengkung(vec2 uv) { if (uPanini.x <= 0.) return uv; float d = uPanini.x; vec2 p = (uv * 2. - 1.) * uPanini.w * vec2(1., uPanini.z / uPanini.y); float f = atan(p.x, d + 1.) + asin(p.x * d / length(vec2(d + 1., p.x))), c = cos(f); return vec2(tan(f) / uPanini.y, p.y * (d + c) / (d + 1.) / c / uPanini.z) * .5 + .5; }
  vec3 rona(vec3 c, vec2 u) { float l = dot(c, vec3(.2126, .7152, .0722)); if (uRona > 0.) { float pj = max(c.r, max(c.g, c.b)), pk = pj > 1e-4 ? (pj - min(c.r, min(c.g, c.b))) / pj : 0.; vec3 d = max(vec3(0.), mix(vec3(l), c, 1. + (uPekat - 1.) * (1.35 - .8 * pk))); /* yang kusam lebih dikuatkan daripada yang sudah pekat, jadi warna kulit dan lampu tidak berlebihan */ d = mix(d, d * d * (3. - 2. * d), .52); float g = 1. - smoothstep(0., .4, l), t = smoothstep(.4, 1., l); d *= mix(mix(uTengahW, uGelapW, g), uTerangW, t); /* bayangan, tengah, dan terang diwarnai sendiri-sendiri menurut waktu */
      d += vec3(-.004, 0., .01) * g; d += (fract(52.9829189 * fract(dot(gl_FragCoord.xy + uWaktu, vec2(.06711056, .00583715)))) - .5) * .03 * (1. - smoothstep(.05, .4, l)); /* butiran film hanya di gelap, seperti sensor yang kekurangan cahaya */ vec2 v = u - .5; c = mix(c, d * (1. - .48 * dot(v, v)), uRona); }
    c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, uJenuh); return clamp((c - .42) * uKontras + .42, 0., 1.); }`;
// nada per waktu [gelap, tengah, terang]: siang terang hangat dan bayangan biru seperti film berwarna, matahari rendah keemasan dengan bayangan keunguan (acuan: reel DhXUFgOOPyW), malam sejuk dengan lampu tetap hangat
const NADA = { siang: [[.86, .96, 1.17], [1.01, 1, .98], [1.07, 1.012, .915]], senja: [[1.02, .9, 1.2], [1.07, .985, .95], [1.12, 1, .83]], malam: [[.9, .97, 1.13], [.97, 1, 1.045], [1.06, 1.005, .93]] };
export const aturNada = (tinggi, siang) => { const s = 1 - siang, k = siang * (1 - THREE.MathUtils.smoothstep(tinggi, .08, .45)); WARNA.uPekat.value = 1.5 * (siang - k) + 1.55 * k + 1.4 * s; [WARNA.uGelapW, WARNA.uTengahW, WARNA.uTerangW].forEach((u, i) => u.value.fromArray(NADA.siang[i].map((v, j) => v * (siang - k) + NADA.senja[i][j] * k + NADA.malam[i][j] * s))); };

// Silau lensa di layar (John Chapman, "Screen Space Lens Flare"): bagian terang hasil bloom dibalik terhadap pusat layar menjadi deretan bayangan, lingkaran cahaya, dan garis mendatar
export class Silau {
  constructor() { this.a = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }); this.u = { t: U(null), rasio: U(1), ambang: U(1) };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform float rasio, ambang;
      vec3 q(vec2 u) { vec2 e = min(u, 1. - u); vec3 c = texture2D(t, u).rgb; float l = max(c.r, max(c.g, c.b)); return c * max(l - ambang, 0.) / max(l, 1e-3) * smoothstep(0., .06, min(e.x, e.y)); }
      vec3 pisah(vec2 u, vec2 g) { return vec3(q(u - g).r, q(u).g, q(u + g).b); } /* tiap warna dibiaskan sedikit berbeda */
      void main() { vec2 b = 1. - vUv, k = (.5 - b) * .34; vec3 s = vec3(0.);
        for (int i = 0; i < 7; i++) { vec2 u = b + k * float(i) * (i > 4 ? 1.35 : 1.); float w = 1. - smoothstep(0., .72, distance(u, vec2(.5))); vec3 warna = .6 + .4 * cos(vec3(0., 2.1, 4.2) + float(i) * 1.7); s += pisah(u, normalize(k + 1e-5) * .006 * float(i)) * w * w * warna * (i == 0 ? .3 : .16); }
        vec2 h = normalize((.5 - b) * vec2(rasio, 1.) + 1e-5) / vec2(rasio, 1.) * .42; float cincin = length((b - .5) * vec2(rasio, 1.)); s += pisah(b + h, h * .05) * pow(1. - min(1., abs(cincin - .42) / .3), 5.) * .2;
        float tw = 0.; vec3 g = vec3(0.); for (int i = -10; i <= 10; i++) { float w = exp(-abs(float(i)) * .26); g += q(vUv + vec2(float(i) * .011, 0.)) * w; tw += w; } s += g / tw * vec3(.55, .75, 1.) * .34; gl_FragColor = vec4(min(s, vec3(8.)), 1.); }` })); }
  draw(R, sumber, w, h) { this.a.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); this.u.t.value = sumber; this.u.rasio.value = w / h; const lama = R.getRenderTarget(); R.setRenderTarget(this.a); this.quad.render(R); R.setRenderTarget(lama); WARNA.tSilau.value = this.a.texture; }
}
