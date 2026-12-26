// Peta tinggi kota untuk cahaya: bayangan gedung di luar jangkauan peta bayangan, langit yang tertutup gedung di jalan sempit, dan siluet gedung di pantulan kaca.
// Hasilnya satu tekstur jendela di sekitar pemain: r = tinggi bayangan (di bawahnya tertutup dari matahari), g = bagian langit yang terlihat dari tanah, b = tinggi rata-rata penghalang, a = tinggi gedung. Dibaca chunk cahaya di inti/atmosphere.js.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { KOTA } from '../inti/atmosphere.js';

// isi denah gedung ke kisi tinggi: titik tengah teksel di dalam poligon -> isi(indeks)
export const isiDenah = (r, X0, Z0, px, w, h, isi) => {
  const n = r.length / 2; let a = Infinity, b = -Infinity; for (let k = 1; k < r.length; k += 2) { a = Math.min(a, r[k]); b = Math.max(b, r[k]); }
  for (let j = Math.max(0, Math.ceil((a - Z0) / px - .5)); j < h && (j + .5) * px + Z0 <= b; j++) { const z = (j + .5) * px + Z0, x = [];
    for (let k = 0; k < n; k++) { const m = (k + 1) % n, z0 = r[k * 2 + 1], z1 = r[m * 2 + 1]; if (z0 <= z === z1 <= z) continue; x.push(r[k * 2] + (r[m * 2] - r[k * 2]) * (z - z0) / (z1 - z0)); }
    x.sort((p, q) => p - q); for (let k = 0; k + 1 < x.length; k += 2) for (let i = Math.max(0, Math.ceil((x[k] - X0) / px - .5)); i < w && (i + .5) * px + X0 <= x[k + 1]; i++) isi(j * w + i); } };

const TITIK = 2, LANGKAH = 9; // m per teksel jendela, penggandaan jarak (2^9 teksel = 1 km)
export const makeBayangan = ({ W, H, X0, Z0, N, rings, tinggi, dasar, tanah, lewati, kecil }) => {
  const PX = kecil ? 3.6 : 2.4; // m per teksel peta kota; di HP lebih kasar, hemat 35 MB
  const w = Math.ceil(W / PX), h = Math.ceil(H / PX), T = new Float32Array(w * h), semi = THREE.DataUtils.toHalfFloat, S = kecil ? 768 : 1536, LUAS = S * TITIK;
  const tepi = q => q < w || q >= w * (h - 1) || q % w === 0 || q % w === w - 1; // teksel terluar tetap tanah: di luar peta teksturnya melar, gedung di tepi akan menjadi pita bayangan sampai cakrawala
  const isi = (i, k) => { const t = dasar(i) + tinggi(i) * k; if (k < 1) { const penuh = dasar(i) + tinggi(i) + .1; isiDenah(rings[i], X0, Z0, PX, w, h, q => { if (T[q] <= penuh) T[q] = t; }); } else isiDenah(rings[i], X0, Z0, PX, w, h, q => { if (t > T[q] && !tepi(q)) T[q] = t; }); };
  const susun = () => { const g = 25, a = Math.ceil(w / g) + 1, b = Math.ceil(h / g) + 1, G = new Float32Array(a * b); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) G[j * a + i] = tanah(X0 + i * g * PX, Z0 + j * g * PX);
    for (let j = 0; j < h; j++) { const v = j / g, J = Math.floor(v), fv = v - J; for (let i = 0; i < w; i++) { const u = i / g, I = Math.floor(u), fu = u - I, q = J * a + I; T[j * w + i] = (G[q] * (1 - fu) + G[q + 1] * fu) * (1 - fv) + (G[q + a] * (1 - fu) + G[q + a + 1] * fu) * fv; } }
    for (let i = 0; i < N; i++) if (!lewati(i)) isi(i, 1); };
  susun(); const data = new Uint16Array(w * h), salin = () => { for (let i = 0; i < data.length; i++) data[i] = semi(T[i]); }; salin();
  const kota = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.HalfFloatType); kota.minFilter = THREE.LinearMipmapLinearFilter; kota.magFilter = THREE.LinearFilter; kota.generateMipmaps = true; kota.anisotropy = 4; kota.unpackAlignment = 1; kota.needsUpdate = true;
  const rt = (n, format) => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const A = rt(S, THREE.RedFormat), B = rt(S, THREE.RedFormat), langit = rt(S / 2, THREE.RGBAFormat), hasil = rt(S, THREE.RGBAFormat), U = { tKota: { value: kota }, tS: { value: null }, tL: { value: langit.texture }, asal: { value: new THREE.Vector2() }, luas: { value: LUAS }, peta: { value: new THREE.Vector4(X0, Z0, 1 / (w * PX), 1 / (h * PX)) }, geser: { value: new THREE.Vector2() }, turun: { value: 0 } };
  const bahan = isi_ => new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D tKota, tS, tL; uniform vec2 asal, geser; uniform float luas, turun; uniform vec4 peta; float T(vec2 w) { return textureLod(tKota, (w - peta.xy) * peta.zw, 0.).r; } void main() { vec2 w = asal + vUv * luas; ${isi_} }` });
  const M = { salin: bahan('gl_FragColor = vec4(T(w));'), ganda: bahan('gl_FragColor = vec4(max(texture2D(tS, vUv).r, texture2D(tS, vUv + geser).r - turun));'), akhir: bahan('vec4 l = texture2D(tL, vUv); gl_FragColor = vec4(texture2D(tS, vUv + geser).r - turun, l.r, l.g, T(w));'),
    langit: bahan('float y = T(w), a = 0., t = 0., n = 0.; for (int i = 0; i < 12; i++) { float s = float(i) * .5236 + .2, m = 0.; vec2 d = vec2(cos(s), sin(s)); for (int k = 0; k < 7; k++) { float r = 3. * pow(1.72, float(k)), q = T(w + d * r) - y; m = max(m, q / r); t += max(q, 0.) / r; n += 1. / r; } a += 1. / (1. + m * m); } gl_FragColor = vec4(a / 12., t / n, 0., 1.);') };
  const quad = new FullScreenQuad(), gambar = (R, m, ke) => { const lama = R.getRenderTarget(); quad.material = m; R.setRenderTarget(ke); quad.render(R); R.setRenderTarget(lama); };
  let tahap = 0, ax = Infinity, az = Infinity, kotor = true; const arah = new THREE.Vector3(), lalu = new THREE.Vector3(), antre = [];
  const tambal = R => { for (let n = 0; n < 4 && antre.length; n++) { // gedung yang runtuh: hanya petaknya yang dikirim ulang ke GPU
      const r = rings[antre.pop()]; let a = w, b = h, c = 0, d = 0; for (let k = 0; k < r.length; k += 2) { const i = Math.floor((r[k] - X0) / PX), j = Math.floor((r[k + 1] - Z0) / PX); a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); d = Math.max(d, j); }
      a = Math.max(0, a); b = Math.max(0, b); c = Math.min(w - 1, c); d = Math.min(h - 1, d); if (c < a || d < b) continue; const p = c - a + 1, q = d - b + 1, D = new Uint16Array(p * q); for (let j = 0; j < q; j++) for (let i = 0; i < p; i++) D[j * p + i] = data[(j + b) * w + i + a] = semi(T[(j + b) * w + i + a]);
      const t = new THREE.DataTexture(D, p, q, THREE.RedFormat, THREE.HalfFloatType); R.copyTextureToTexture(t, kota, null, new THREE.Vector2(a, b)); t.dispose(); } kotor = true; };
  // satu tahap kecil tiap frame; jendela lama tetap dipakai sampai yang baru selesai
  const update = (R, x, z, sun, sekaligus) => {
    if (antre.length) tambal(R);
    if (tahap === 0) { const jauh = Math.hypot(x - ax, z - az), pindah = jauh > LUAS * .07; if (jauh > LUAS * .3) sekaligus = true; /* baru datang atau berpindah tempat: jangan tunggu bertahap */ if (!pindah && !kotor && lalu.dot(sun) > .999992) return; if (pindah) { ax = Math.round(x / TITIK) * TITIK; az = Math.round(z / TITIK) * TITIK; } U.asal.value.set(ax - LUAS / 2, az - LUAS / 2); arah.copy(sun).normalize(); lalu.copy(arah); if (pindah || kotor) gambar(R, M.langit, langit); kotor = false; gambar(R, M.salin, A); tahap = 1; if (!sekaligus) return; }
    const d = Math.hypot(arah.x, arah.z) || 1, naik = Math.max(.03, arah.y) / d;
    do { const t = tahap > LANGKAH ? 1 : 2 ** (tahap - 1); U.geser.value.set(arah.x / d, arah.z / d).multiplyScalar(t / S); U.turun.value = naik * t * TITIK; U.tS.value = tahap % 2 ? A.texture : B.texture;
      if (tahap > LANGKAH) { gambar(R, M.akhir, hasil); KOTA.uKota.value.set(U.asal.value.x, U.asal.value.y, 1 / LUAS, 1); tahap = 0; } else { gambar(R, M.ganda, tahap % 2 ? B : A); tahap++; } } while (sekaligus && tahap);
  };
  return { tekstur: hasil.texture, kota, peta: U.peta.value, update, runtuh: i => { isi(i, .08); antre.push(i); }, ulang: () => { antre.length = 0; susun(); salin(); kota.needsUpdate = true; kotor = true; } };
};
