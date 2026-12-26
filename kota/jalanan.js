// JPO dan halte tepi jalan dari model rakitan (scripts/blender-kota.py). JPO disusun dari ruas 2 m yang mengikuti kelandaian; dari jauh diganti bentuk ringkasnya.
import * as THREE from 'three';
import { bahanRakit } from './stasiun.js';
import { groundShader } from '../inti/world.js';
import { bayangAmbruk } from './rusak.js';
import { TINGGI } from './jpo.js';

export const MODEL_JALAN = ['jpo_karat', 'jpo_putih', 'jpo_lama', 'jpo_karat_jauh', 'jpo_putih_jauh', 'jpo_lama_jauh', 'jpo_tiang', 'jpo_bordes', 'jpo_pagar', 'jpo_anak', 'halte', 'halte_rambu', 'halte_bendera', 'etle_tiang', 'etle_lengan', 'etle_kamera', 'etle_simpang', 'etle_papan', 'rambu_tiang', 'rambu_bulat', 'rambu_wajik', 'rambu_kotak', 'rambu_pelat', 'rambu_ganjil'];
// jalur yang bersambung memakai gaya yang sama: satu akar per rangkaian (union-find lewat kunci simpul)
export const rangkaian = L => { const P = new Map(), akar = k => { while (P.has(k) && P.get(k) !== k) k = P.get(k); return k; }; for (const l of L) for (const b of l) P.set(akar(l[0]), akar(b)); return L.map(([a]) => akar(a)); };

// gaya JPO yang sudah dilihat di Street View: [x, z, radius, gaya]; yang lain diacak tetap. Rasuna Said dan Cideng Timur baja merah-cokelat, Gambir dan Polda putih-kelabu, Bendungan Hilir beratap
const GAYA_JPO = [[2110, 3300, 900, 'karat'], [2290, 4550, 650, 'karat'], [2080, -650, 220, 'putih'], [2037, -1101, 160, 'putih'], [-187, 4038, 170, 'putih'], [376, 3596, 200, 'lama']];
export const gayaJpo = (x, z, r) => GAYA_JPO.find(g => Math.hypot(g[0] - x, g[1] - z) < g[2])?.[3] ?? (r < .42 ? 'karat' : r < .66 ? 'putih' : 'lama');
export function makeJalanan({ M, K, jpo, bordes = [], stops, injak, ground, tileOf, align }) {
  const out = [], m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(K, K, K), UP = THREE.Object3D.DEFAULT_UP;
  const pasang = (bagian, mat, { jarak, dari, rinci = 150 } = {}) => { for (const { geo, bahan, rinci: d } of bagian) { const m = new THREE.InstancedMesh(geo, bahanRakit(bahan, true), mat.length); mat.forEach((t, i) => m.setMatrixAt(i, t)); m.receiveShadow = true; if (!d && !dari) { m.castShadow = true; m.customDepthMaterial = bayangAmbruk; } m.userData.jarak = d ? Math.min(rinci, jarak ?? 1e9) : jarak; m.userData.dari = dari; m.computeBoundingSphere(); out.push(m); } };
  const DEKAT = 170, G = rangkaian(jpo.map(j => j.ujung)), anak = [];
  jpo.forEach(({ d, y, up, h2, tiang, runs }, i) => {
    const r = Math.abs(Math.sin(G[i] * 1e-4) * 43758.5) % 1, D0 = jpo[G.indexOf(G[i])].d, q0 = D0[D0.length >> 1], gaya = gayaJpo(q0[0], q0[1], r), L = [], w = h2 / 1.5;
    let k = 0; const di = a => { while (k < d.length - 2 && d[k + 1][2] < a) k++; while (k > 0 && d[k][2] > a) k--; const p = d[k], q = d[k + 1], t = Math.min(1, Math.max(0, (a - p[2]) / ((q[2] - p[2]) || 1))), x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; return [x, y(x, z, a), z]; };
    for (const [a, b] of runs) { const n = Math.max(1, Math.round((b - a) / (2 * K))); for (let j = 0; j < n; j++) { const A = di(a + (b - a) * j / n), B = di(a + (b - a) * (j + 1) / n), ex = (B[0] - A[0]) / 2, ey = (B[1] - A[1]) / 2, ez = (B[2] - A[2]) / 2, l = Math.hypot(ex, ez) || 1; // digeser tegak (bukan diputar) supaya tiang pagarnya tetap tegak di tanjakan
      L.push(new THREE.Matrix4().set(ez / l * w, 0, ex, (A[0] + B[0]) / 2, 0, K, ey, (A[1] + B[1]) / 2, -ex / l * w, 0, ez, (A[2] + B[2]) / 2, 0, 0, 0, 1)); } }
    for (let a = .15; a < d.at(-1)[2]; a += .3 * K) if (Math.abs(up(a + .15) - up(a - .15)) > .06) { const [x, h, z] = di(a), q = di(a + .1), p = di(a - .1), v = Math.sign(up(a - .15) - up(a + .15)); /* anak tangga di bagian yang curam, bibirnya menghadap ke bawah */ anak.push(new THREE.Matrix4().compose(p3.set(x, h, z), q4.setFromAxisAngle(UP, Math.atan2((q[0] - p[0]) * v, (q[2] - p[2]) * v)), s3.set(w * K, K, K).clone())); }
    if (L.length) { pasang(M['jpo_' + gaya], L, { jarak: DEKAT }); pasang(M[`jpo_${gaya}_jauh`], L, { dari: DEKAT }); }
    if (tiang.length) pasang(M.jpo_tiang, tiang.map(([x, z, g, H, yaw]) => new THREE.Matrix4().compose(p3.set(x, g, z), q4.setFromAxisAngle(UP, yaw), new THREE.Vector3(h2 / 1.5, H / 5.1, K))));
  });
  // simpang JPO: bordes persegi, pagar hanya di sisi yang tidak dilewati orang
  s3.set(K, K, K); const mB = (b, k) => new THREE.Matrix4().compose(p3.set(b.x, b.y, b.z), q4.setFromAxisAngle(UP, Math.atan2(b.ax, b.az) - k * Math.PI / 2), s3), perPetak = (n, L, o) => { const T = new Map(); for (const m of L) { const k = tileOf(m.elements[12], m.elements[14]); (T.get(k) ?? T.set(k, []).get(k)).push(m); } for (const l of T.values()) pasang(M[n], l, o); };
  perPetak('jpo_bordes', bordes.map(b => mB(b, 0))); perPetak('jpo_pagar', bordes.flatMap(b => b.tutup.map(k => mB(b, k))), { jarak: DEKAT }); perPetak('jpo_anak', anak, { jarak: DEKAT }); perPetak('jpo_tiang', bordes.filter(b => b.tiang).map(b => mB(b, 0).scale(new THREE.Vector3(1, b.tiang / 5.1, 1)).setPosition(b.x, b.y - TINGGI * K, b.z)));
  const byT = new Map(); for (const s of stops) { const k = tileOf(s[0], s[1]); (byT.get(k) ?? byT.set(k, []).get(k)).push(s); }
  // lajur henti merah bertulisan BUS STOP di aspal depan halte
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 256; cv.height = 1024; g.fillStyle = '#a8443a'; g.fillRect(0, 0, 256, 1024); g.fillStyle = '#e9e4da'; for (const x of [6, 240]) g.fillRect(x, 0, 10, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, y] of [['BUS', 300], ['STOP', 740]]) { g.save(); g.translate(128, y); g.scale(1, 2.7); g.font = '800 92px Arial, sans-serif'; g.fillText(t, 0, 0, 204); g.restore(); }
  let b = 11; const rnd = () => (b = b * 16807 % 2147483647) / 2147483647; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.globalAlpha = .1 + rnd() * .5; g.fillRect(rnd() * 256, rnd() * 1024, 1 + rnd() * 5, 1 + rnd() * 16); } for (const x of [66, 190]) { const q = g.createLinearGradient(x - 26, 0, x + 26, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.5, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(x - 26, 0, 52, 1024); } // cat aus di jejak roda
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const cat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -20 }); cat.onBeforeCompile = groundShader;
  for (const l of byT.values()) {
    for (const n of ['halte', 'halte_rambu', 'halte_bendera']) { const L = l.filter(s => (s.model ?? 'halte') === n); if (L.length) pasang(M[n], L.map(([x, z, yaw]) => new THREE.Matrix4().compose(p3.set(x, injak(x, z), z), q4.setFromAxisAngle(UP, n === 'halte' ? yaw : yaw - Math.PI / 2), s3)), n === 'halte' ? { rinci: 120 } : { rinci: 60, jarak: 260 }); } /* rambu menghadap kendaraan yang datang dari kanan */
    const P = [], U = [], I = []; for (const [x, z, yaw, tepi, w] of l.filter(s => (s.model ?? 'halte') === 'halte')) { const c = Math.cos(yaw), s = Math.sin(yaw), T = (a, o) => [x + a * c + o * s, z - a * s + o * c]; if (!(w >= 6) || [-6, 6].some(a => Math.abs((align(...T(a * K, 0))[3] ?? 99) - tepi) > .4)) continue; /* hanya di jalan lebar yang lurus */ const o0 = P.length / 3; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 2; j++) { const [X, Z] = T((i - 6) * K, tepi + (.2 + j * 1.35) * K); P.push(X, ground(X, Z) + .04, Z); U.push(j / 2, i / 12); if (i && j) { const q = o0 + i * 3 + j; I.push(q - 4, q - 3, q - 1, q - 3, q, q - 1); } } }
    if (I.length) { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); const N = G.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); G.computeBoundingSphere(); const m = new THREE.Mesh(G, cat); m.receiveShadow = true; m.renderOrder = 2; m.userData.jarak = 220; out.push(m); }
  }
  return out;
}
