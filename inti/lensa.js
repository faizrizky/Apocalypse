// Efek lensa kamera, dikerjakan sebelum bloom dan tone mapping (masih HDR). Tiap efek dinyalakan sendiri lewat Q (kualitas.js, Setting):
// - aa: anti-aliasing temporal. Kamera digeser kurang dari sepiksel tiap frame, hasilnya ditumpuk dengan frame lalu yang diikutkan gerak kamera,
//   sekaligus dirakit ke resolusi yang lebih tinggi daripada adegannya (seperti TSR atau DLSS);
//   warna lalu dijepit ke sebaran 3x3 tetangganya (variance clipping) supaya benda bergerak tidak berbayang.
// - fokus: depth of field. Lebar kabur mengikuti lensa tipis: sebanding |jarak - fokus| / jarak, dikumpulkan 40 cuplikan melingkar di setengah resolusi.
// - gerak: blur gerak kamera dari kedalaman, setengah bukaan rana.
// - mata: terang menyesuaikan pelan seperti mata (masuk stasiun, keluar ke matahari).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DALAM = 'uniform sampler2D tDepth; uniform vec2 nf; float lin(vec2 u) { float d = texture2D(tDepth, u).x; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }';
// letak titik ini di layar pada frame lalu; benda yang diikuti kamera (karakter, truk, gerbong) dibawa geraknya sendiri. Semua relatif terhadap kamera supaya teliti di ujung kota
const LALU = `uniform mat4 vpInv, vpLalu; uniform vec4 benda; uniform vec3 geser; uniform float lantai;
  vec2 lalu(vec2 u, float d) { vec4 q = vpInv * vec4(vec3(u, d) * 2. - 1., 1.); vec3 P = q.xyz / q.w; if (distance(P, benda.xyz) < benda.w && P.y > lantai) P -= geser; vec4 h = vpLalu * vec4(P, 1.); return h.xy / h.w * .5 + .5; }`;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, GESER = Array.from({ length: 16 }, (_, i) => [halton(i + 1, 2) - .5, halton(i + 1, 3) - .5]);
const BATAS_KABUR = 9; // jari-jari kabur terbesar, piksel setengah resolusi pada layar setinggi 860

export class Lensa {
  constructor() { const rt = (w = 1, h = 1) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); this.lama = [rt(), rt()]; this.a = rt(); this.b = rt(); this.pra = rt(); this.kabur = rt(); this.ukur = rt(32, 18); this.pajan = [rt(), rt()]; this.pajan.forEach(t => { t.texture.minFilter = t.texture.magFilter = THREE.NearestFilter; }); this.n = 0; this.isi = 0; this.isiPajan = 0; this.bukaan = 0; this.fokus = 8;
    this.putih = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.putih.needsUpdate = true; this.tPajan = { value: this.putih };
    const V = v => ({ value: v }), U = this.uniforms = { tWarna: V(null), tLalu: V(null), tDepth: V(null), tPra: V(null), nf: V(new THREE.Vector2()), px: V(new THREE.Vector2()), pxM: V(new THREE.Vector2()), goyang: V(new THREE.Vector2()), skala: V(1), vpInv: V(new THREE.Matrix4()), vpLalu: V(new THREE.Matrix4()), benda: V(new THREE.Vector4()), geser: V(new THREE.Vector3()), lantai: V(-1e9), isi: V(0), lensa: V(new THREE.Vector3()), rana: V(.5), kunci: V(.2), laju: V(1) };
    const bahan = fragmentShader => new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: VERT, fragmentShader: 'varying vec2 vUv; uniform sampler2D tWarna; uniform vec2 px; ' + fragmentShader });
    this.mTumpuk = bahan(`uniform sampler2D tDepth, tLalu; uniform float isi, skala; uniform vec2 pxM, goyang; ${LALU}
      vec3 ke(vec3 c) { c = min(c, vec3(256.)); c /= 1. + max(c.r, max(c.g, c.b)); return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); }
      vec3 dari(vec3 y) { vec3 c = max(vec3(y.x + y.y - y.z, y.x + y.z, y.x - y.y - y.z), 0.); return c / max(.004, 1. - max(c.r, max(c.g, c.b))); }
      vec3 halus(vec2 uv) { vec2 p = uv / px, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2, m = (c + w2 / w) * px, lo = (c - 1.) * px, hi = (c + 2.) * px; /* bikubik: bilinear yang diulang tiap frame membuat gambar makin buram */
        float a = w.x * w0.y, b = w0.x * w.y, d = w.x * w.y, e = w3.x * w.y, g = w.x * w3.y; return max((texture2D(tLalu, vec2(m.x, lo.y)).rgb * a + texture2D(tLalu, vec2(lo.x, m.y)).rgb * b + texture2D(tLalu, m).rgb * d + texture2D(tLalu, vec2(hi.x, m.y)).rgb * e + texture2D(tLalu, vec2(m.x, hi.y)).rgb * g) / (a + b + d + e + g), 0.); }
      void main() { /* titik masukan yang digeser goyang: letak aslinya = pusat piksel + goyangan. Yang terdekat ke piksel keluaran paling berbobot */
        vec2 p = vUv / pxM, c0 = floor(p - goyang) + .5, dk = vec2(0.); vec3 c = vec3(0.), m = c, s = c; float w = 0., yakin = 0., d = 2.;
        for (int i = 0; i < 9; i++) { vec2 t = c0 + vec2(i % 3 - 1, i / 3 - 1), u = t * pxM, e = (t + goyang - p) * skala; vec3 q = ke(texture2D(tWarna, u).rgb); float b = exp(-2.29 * dot(e, e)), z = texture2D(tDepth, u).x; c += q * b; w += b; yakin = max(yakin, b); m += q; s += q * q; if (z < d) { d = z; dk = u; } } /* gerak diambil dari tetangga terdekat ke kamera supaya tepi benda ikut utuh */
        m /= 9.; s = sqrt(max(s / 9. - m * m, 0.)) + 1e-4; c = w > 1e-4 ? c / w : m; vec2 g = dk - lalu(dk, d), u = vUv - g;
        if (isi < .5 || any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) { gl_FragColor = vec4(dari(c), 1.); return; }
        vec3 v = ke(halus(u)) - m, k = abs(v) / s; float j = max(k.x, max(k.y, k.z)); vec3 l = m + v / max(j, 1.);
        gl_FragColor = vec4(dari(mix(l, c, (.04 + .12 * yakin) * (1. + clamp(length(g / pxM) / 24., 0., 1.)))), 1.); }`);
    const KABUR = `uniform vec3 lensa; float coc(float z) { return clamp(lensa.y * (z - lensa.x) / z, -lensa.z, lensa.z); } `; // negatif: lebih dekat dari fokus
    this.mPra = bahan(`${DALAM} ${KABUR} void main() { vec3 c = vec3(0.); float w = 0., k = 1e9; for (int i = 0; i < 4; i++) { vec2 u = vUv + (vec2(i & 1, i >> 1) - .5) * px; vec3 q = min(texture2D(tWarna, u).rgb, vec3(64.)); float b = 1. / (1. + max(q.r, max(q.g, q.b))); c += q * b; w += b; k = min(k, coc(lin(u))); } gl_FragColor = vec4(c / w, k); }`);
    this.mKumpul = bahan(`uniform sampler2D tPra; ${KABUR} void main() { vec4 p = texture2D(tPra, vUv); vec3 c = p.rgb; float n = 1., dekat = 0., th = 0.;
        for (int i = 0; i < 40; i++) { th += 2.399963; float r = sqrt((float(i) + .5) / 40.) * lensa.z; vec4 q = texture2D(tPra, vUv + vec2(cos(th), sin(th)) * r * px * 2.); float s = abs(q.a); if (q.a > p.a) s = min(s, abs(p.a) * 2.); /* latar yang kabur tidak menumpahi benda tajam di depannya */
          float m = smoothstep(r - .5, r + .5, s); c += mix(c / n, q.rgb, m); n += 1.; if (q.a < -.5) dekat += m; }
        gl_FragColor = vec4(c / n, clamp(dekat / 20., 0., 1.)); }`);
    this.mFokus = bahan(`uniform sampler2D tPra; ${DALAM} ${KABUR} void main() { vec4 a = texture2D(tWarna, vUv), b = texture2D(tPra, vUv); gl_FragColor = vec4(mix(a.rgb, b.rgb, max(smoothstep(.25, 1.1, abs(coc(lin(vUv)))), b.a)), a.a); }`);
    this.mGerak = bahan(`uniform float rana; ${DALAM} ${LALU} void main() { vec4 c = texture2D(tWarna, vUv); vec2 g = (vUv - lalu(vUv, texture2D(tDepth, vUv).x)) * rana; float l = length(g / px); gl_FragColor = c; if (l < 1.) return; g *= min(1., .035 / px.y / l);
        float z = lin(vUv), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), w = 1.; vec3 s = c.rgb; for (int i = 0; i < 9; i++) { vec2 u = vUv + g * ((float(i) + n) / 9. - .5); if (lin(u) < z * .8) continue; /* yang di depan tidak ikut terseret */ s += min(texture2D(tWarna, u).rgb, vec3(64.)); w += 1.; } gl_FragColor = vec4(s / w, c.a); }`);
    this.mUkur = bahan(`void main() { float s = 0.; for (int i = 0; i < 9; i++) { vec3 c = texture2D(tWarna, vUv + (vec2(i % 3, i / 3) - 1.) / vec2(96., 54.)).rgb; s += log2(clamp(dot(c, vec3(.2126, .7152, .0722)), 1e-3, 32.)); } gl_FragColor = vec4(s / 9.); }`);
    this.mPajan = bahan(`uniform sampler2D tPra, tLalu; uniform float kunci, laju; void main() { float s = 0., w = 0.; for (int i = 0; i < 128; i++) { vec2 u = (vec2(i % 16, i / 16) + .5) / vec2(16., 8.), v = u - .5; float b = exp(-dot(v, v) * 4.); s += texture2D(tPra, u).r * b; w += b; } float L = exp2(s / w); gl_FragColor = vec4(mix(texture2D(tLalu, vec2(.5)).r, clamp(pow(kunci / L, .35), .8, 1.32), laju), L, 0., 1.); }`);
    this.quad = new FullScreenQuad(); this.P = new THREE.Matrix4(); this.V = new THREE.Matrix4(); this.M = new THREE.Matrix4(); this.cam = new THREE.Vector3(); this.camLalu = new THREE.Vector3(); this.bendaLalu = new THREE.Vector3(); this.vpKini = new THREE.Matrix4(); this.vpDulu = new THREE.Matrix4(); }
  // w, h: ukuran keluaran; wm, hm: ukuran adegan yang digambar (lebih kecil, detailnya dirakit dari beberapa frame)
  setSize(w, h, wm = w, hm = h) { w = Math.floor(w); h = Math.floor(h); for (const t of [...this.lama, this.a, this.b]) t.setSize(w, h); for (const t of [this.pra, this.kabur]) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.uniforms.px.value.set(1 / w, 1 / h); this.uniforms.pxM.value.set(1 / wm, 1 / hm); this.uniforms.skala.value = w / wm; this.w = wm; this.wh = hm; this.h = h; this.isi = 0; }
  // sebelum adegan digambar: geser proyeksi kurang dari sepiksel
  goyang(c, on) { this.asli = null; if (!on) return; const e = c.projectionMatrix.elements, [x, y] = GESER[this.n++ % 16]; this.asli = [e[8], e[9]]; e[8] += x * 2 / this.w; e[9] += y * 2 / this.wh; this.uniforms.goyang.value.set(x, y); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
  tegak(c) { if (!this.asli) return; const e = c.projectionMatrix.elements; [e[8], e[9]] = this.asli; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.asli = null; }
  gambar(R, m, ke) { this.quad.material = m; R.setRenderTarget(ke); this.quad.render(R); return ke; }
  // Q: aa, fokus, gerak, mata; ikut: { x, y, z, r, lantai } benda yang diikuti kamera; bukaan: lebar kabur di tak hingga (bagian dari tinggi layar); kunci: terang rata-rata yang dianggap pas
  draw(R, c, dari, depth, dt, Q, ikut, bukaan, kunci) { const u = this.uniforms, t = this.cam.setFromMatrixPosition(c.matrixWorld); if (!Number.isFinite(t.x + ikut.x + ikut.y + ikut.z + bukaan)) { this.putus(); return dari; } /* tokoh belum siap (intro): nilai kosong yang masuk riwayat menempel terus */ u.tDepth.value = depth; u.nf.value.set(c.near, c.far); let hasil = dari;
    this.V.copy(c.matrixWorldInverse).setPosition(0, 0, 0); this.vpKini.multiplyMatrices(c.projectionMatrix, this.V); u.vpInv.value.copy(this.vpKini).invert(); u.vpLalu.value.copy(this.vpDulu).multiply(this.M.makeTranslation(t.x - this.camLalu.x, t.y - this.camLalu.y, t.z - this.camLalu.z));
    u.benda.value.set(ikut.x - t.x, ikut.y - t.y, ikut.z - t.z, ikut.r); u.geser.value.set(ikut.x, ikut.y, ikut.z).sub(this.bendaLalu); u.lantai.value = ikut.lantai - t.y; const lompat = t.distanceToSquared(this.camLalu) > 900; if (u.geser.value.lengthSq() > 900) u.geser.value.set(0, 0, 0);
    if (Q.aa) { const [k, l] = this.lama; this.lama.reverse(); u.isi.value = this.isi && !lompat ? 1 : 0; u.tLalu.value = l.texture; u.tWarna.value = hasil.texture; hasil = this.gambar(R, this.mTumpuk, k); this.isi = 1; } else this.isi = 0;
    const jarak = Math.max(.5, Math.hypot(ikut.x - t.x, ikut.y - t.y, ikut.z - t.z)); this.fokus += (jarak - this.fokus) * (lompat ? 1 : Math.min(1, dt * 6)); this.bukaan += (bukaan - this.bukaan) * Math.min(1, dt * 3);
    if (Q.fokus && this.bukaan > 2e-4) { const batas = BATAS_KABUR * this.h / 860, A = this.bukaan * this.h / 4; u.lensa.value.set(this.fokus, A, Math.min(batas, A * 5 + 1)); u.tWarna.value = hasil.texture; this.gambar(R, this.mPra, this.pra); u.tPra.value = this.pra.texture; this.gambar(R, this.mKumpul, this.kabur); u.tPra.value = this.kabur.texture; hasil = this.gambar(R, this.mFokus, this.a); }
    if (Q.gerak && !lompat && this.pernah) { u.tWarna.value = hasil.texture; hasil = this.gambar(R, this.mGerak, this.b); }
    if (Q.mata) { u.tWarna.value = hasil.texture; this.gambar(R, this.mUkur, this.ukur); const [k, l] = this.pajan; this.pajan.reverse(); u.tPra.value = this.ukur.texture; u.tLalu.value = l.texture; u.kunci.value = kunci; u.laju.value = this.isiPajan && !lompat ? 1 - Math.exp(-dt * 1.4) : 1; this.tPajan.value = this.gambar(R, this.mPajan, k).texture; this.isiPajan = 1; } else { this.tPajan.value = this.putih; this.isiPajan = 0; }
    this.selesai(ikut); return hasil; }
  selesai(ikut) { this.vpDulu.copy(this.vpKini); this.camLalu.copy(this.cam); this.bendaLalu.set(ikut.x, ikut.y, ikut.z); this.pernah = true; }
  // frame tanpa lensa (nuklir): riwayatnya tidak berlaku lagi
  putus() { this.isi = this.isiPajan = 0; this.pernah = false; this.tPajan.value = this.putih; }
}
