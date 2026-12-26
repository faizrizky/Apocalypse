// Sepeda kota: dibuat dari pipa dan torus di sini (ukuran sepeda dewasa roda 26 inci), dalam bentuk yang sama dengan isi mobil.bin.gz supaya lalu lintas dan pengendaranya langsung mengenalinya.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const R = .335, SUMBU = .53, ENGKOL = [0, .285, -.05], LENGAN = .17; // jari-jari roda, jarak sumbu dari tengah, poros engkol, panjang lengan engkol
// kolom atlas: [r, g, b, kode] kode 255 = cat, 128 = biasa
const WARNA = [[255, 255, 255, 255], [18, 18, 20, 128], [176, 180, 186, 128], [34, 30, 28, 128], [176, 16, 14, 128], [66, 68, 72, 128], [228, 226, 214, 128], [120, 74, 40, 128]], [CAT, KARET, KROM, JOK, MERAH, BAJA, PUTIH, KULIT] = WARNA.map((_, i) => i);
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

const cat = (g, c, poros) => { // warna lewat uv, poros putar lewat aPv (w: 1 roda, 3 engkol)
  g = g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]); const n = g.attributes.position.count, u = new Float32Array(n * 2), w = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { u[i * 2] = (c + .5) / WARNA.length; u[i * 2 + 1] = .5; if (poros) w.set(poros, i * 4); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('aPv', new THREE.BufferAttribute(w, 4)); return g; };
const pipa = (a, b, r, c, seg, poros, r2 = r) => { A.set(...a); B.set(...b); const d = B.clone().sub(A), l = d.length(); return cat(new THREE.CylinderGeometry(r2, r, l, seg, 1).translate(0, l / 2, 0).applyQuaternion(Q.setFromUnitVectors(UP, d.normalize())).translate(...a), c, poros); };
const cincin = (r, t, z, y, c, seg, poros, busur = 6.2832, putar = 0) => cat(new THREE.TorusGeometry(r, t, Math.max(4, seg >> 2), seg * 2, busur).rotateZ(putar).rotateY(-Math.PI / 2).translate(0, y, z), c, poros);

const bentuk = lod => { // lod 0 lengkap, 1 tanpa jari-jari, 2 garis besar
  const s = [14, 7, 4][lod], P = [], bb = ENGKOL, jok = [0, .80, -.205], kepala = [0, .885, .315], garpu = [0, .745, .365], C3 = [...ENGKOL, 3];
  for (const z of [-SUMBU, SUMBU]) { const p = [0, R, z, 1]; P.push(cincin(R - .02, .02, z, R, KARET, [22, 12, 7][lod], p), cincin(R - .046, .011, z, R, KROM, [22, 10, 6][lod], p), pipa([-.045, R, z], [.045, R, z], .019, KROM, s, p));
    if (!lod) for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832, b = a + (i % 2 ? .32 : -.32), x = i % 4 < 2 ? .026 : -.026; P.push(pipa([x, R + Math.sin(a) * .018, z + Math.cos(a) * .018], [0, R + Math.sin(b) * (R - .05), z + Math.cos(b) * (R - .05)], .0013, KROM, 3, p)); }
    if (lod < 2) P.push(cincin(R + .018, .014, z, R, z < 0 ? CAT : CAT, 12, null, z < 0 ? 2.5 : 1.75, z < 0 ? -.05 : .55)); } // sepatbor
  P.push(pipa(bb, jok, .016, CAT, s), pipa(jok, kepala, .0145, CAT, s), pipa(bb, garpu, .019, CAT, s), pipa(garpu, [0, .915, .305], .021, CAT, s), pipa([0, .915, .305], [0, 1.0, .295], .012, KROM, s));
  for (const x of [-1, 1]) P.push(pipa([x * .02, bb[1], bb[2]], [x * .058, R, -SUMBU], .009, CAT, s), pipa([x * .016, .775, -.2], [x * .058, R, -SUMBU], .0075, CAT, s), pipa([x * .042, .735, .37], [x * .052, R, SUMBU], .0125, CAT, s, null, .009),
    pipa([x * .02, 1.0, .295], [x * .16, 1.045, .30], .011, KROM, s), pipa([x * .16, 1.045, .30], [x * .30, 1.05, .235], .011, KROM, s), pipa([x * .2, 1.049, .281], [x * .305, 1.05, .233], .0165, KULIT, s)); // setang melengkung ke belakang
  P.push(pipa(jok, [0, .885, -.232], .0125, KROM, s), cat(new THREE.SphereGeometry(1, [16, 8, 5][lod], [10, 6, 4][lod]).scale(.078, .034, .125).translate(0, .915, -.275), KULIT), cat(new THREE.SphereGeometry(1, [12, 6, 4][lod], [8, 5, 3][lod]).scale(.03, .024, .1).translate(0, .915, -.165), KULIT)); // sadel
  for (const [x, a] of [[-1, 0], [1, Math.PI]]) { const y = bb[1] - Math.cos(a) * LENGAN, X = x * .075; P.push(pipa([X, bb[1], bb[2]], [X + x * .012, y, bb[2]], .0095, KROM, s, C3), pipa([X, y, bb[2]], [X + x * .115, y, bb[2]], .008, BAJA, s, C3), cat(new THREE.BoxGeometry(.085, .022, .075).translate(X + x * .07, y, bb[2]), KARET, C3)); }
  if (lod < 2) { P.push(cat(new THREE.CylinderGeometry(.088, .088, .005, 26).rotateZ(Math.PI / 2).translate(-.052, bb[1], bb[2]), BAJA, C3), pipa([-.052, bb[1] + .087, bb[2]], [-.052, R + .034, -SUMBU], .0045, KARET, 5), pipa([-.052, bb[1] - .087, bb[2]], [-.052, R - .034, -SUMBU], .0045, KARET, 5), pipa([-.075, bb[1], bb[2]], [.075, bb[1], bb[2]], .02, BAJA, s));
    for (const x of [-.055, 0, .055]) P.push(pipa([x, .70, -.29], [x, .70, -.70], .006, BAJA, 5)); for (const x of [-1, 1]) P.push(pipa([x * .055, .70, -.62], [x * .06, R, -SUMBU], .006, BAJA, 5)); // boncengan
    P.push(cat(new THREE.CylinderGeometry(.036, .03, .05, 14).rotateX(Math.PI / 2).translate(0, .885, .375), KROM), cat(new THREE.CylinderGeometry(.032, .032, .008, 14).rotateX(Math.PI / 2).translate(0, .885, .402), PUTIH), cat(new THREE.CylinderGeometry(.024, .024, .014, 12).rotateX(Math.PI / 2).translate(0, .665, -.712), MERAH), pipa([.05, bb[1] - .01, -.16], [.13, .30, -.40], .008, BAJA, 5)); } // lampu, mata kucing, standar terlipat
  return mergeGeometries(P.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aPv'].includes(k)) g.deleteAttribute(k); return g; }));
};

export function buatSepeda() {
  const n = WARNA.length, tex = (f, srgb) => { const t = new THREE.DataTexture(new Uint8Array(WARNA.flatMap(f)), n, 1); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { L: 1.75, W: .62, H: 1.08, motor: true, hd: null, tl: null, roda: [[0, R, -SUMBU, 0], [0, R, SUMBU, 0]], lod: [0, 1, 2].map(bentuk), map: tex(c => c, true), data: tex(() => [128, 128, 0, 255]) }; // data: normal rata, bukan lampu
}
