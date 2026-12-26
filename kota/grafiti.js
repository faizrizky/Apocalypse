// Grafiti, mural, dan coretan di dinding kosong, tembok pembatas, dinding underpass, dan pilar. Gambarnya dari scripts/grafiti-tex.py, dinding gedungnya dari scripts/sisi.mjs.
import * as THREE from 'three';
import { amblaskan } from './rusak.js';

const acak = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const MURAL = [4, 5, 6], KARYA = [0, 1, 2, 3, 7]; // petak 0-3: huruf gelembung, 4-6: mural, 7: coretan bertumpuk; 8-15: coretan cepat
// peluang menurut tempat: [dindingnya dicoret, mural penuh, karya besar]; di Street View rumah jarang kena, kolong dan pagar proyek sering
const PELUANG = { rumah: [.34, .03, .4], tembok: [.45, .03, .35], underpass: [1, .45, .55] };
// tempat: [{ ax, az, bx, bz, nx, nz, y0, y1, benih, R?, jenis = 'rumah' }] -> [{ x, y, z, yaw, w, h, petak, R }]; y0 = tanah di depan dinding, y1 = puncak dinding
export function susunGrafiti(tempat) {
  const out = []; for (const d of tempat) { const len = Math.hypot(d.bx - d.ax, d.bz - d.az), H = d.y1 - d.y0, q = k => acak(d.benih, k), yaw = Math.atan2(d.nx, d.nz), [kena, penuh, karya] = PELUANG[d.jenis ?? 'rumah']; if (H < 1.1 || len < 1.2 || !d.R && q(9) > kena) continue;
    const taruh = (f, w, petak, bawah) => out.push({ x: d.ax + (d.bx - d.ax) * f + d.nx * .02, z: d.az + (d.bz - d.az) * f + d.nz * .02, y: d.y0 + bawah + w / 4, yaw, w, h: w / 2, petak, R: d.R });
    if (d.R) { if (H > 3.2) taruh(.5, Math.min(d.R * 2, 2.2), 8 + Math.floor(q(1) * 8), .7 + q(2) * .5); continue; } // pilar: coretan melingkar
    const maks = Math.min(len - .5, (H - .5) * 2, 12); if (maks >= 7.4 && q(3) < penuh) { taruh(.5, maks, MURAL[Math.floor(q(4) * 3)], .25); continue; } // satu dinding penuh
    let u = .3 + (d.jenis === 'underpass' ? 0 : q(10) * Math.max(0, Math.min(len - 3, len * .6))); /* bergerombol, tidak rata sepanjang dinding */ for (let k = 11; u < len - 1.5; k += 4) { const besar = q(k) < karya, w = Math.min(besar ? 3 + q(k + 1) * 3.2 : 1.4 + q(k + 1) * 1.6, (H - .35) * 2, len - u - .2); if (w < 1.1) break; taruh((u + w / 2) / len, w, besar ? KARYA[Math.floor(q(k + 2) * 5)] : 8 + Math.floor(q(k + 2) * 8), besar ? .2 : Math.min(H - w / 2 - .05, .5 + q(k + 3) * .9)); u += w + .3 + q(k + 3) * (d.jenis === 'underpass' ? 9 : 3.5); } }
  return out; }

export const muatGrafiti = async dasar => { const [mural, tex] = await Promise.all([fetch(dasar + 'grafiti.json').then(r => r.ok ? r.json() : Promise.reject(new Error('grafiti.json ' + r.status))), new THREE.TextureLoader().loadAsync(dasar + 'tex/grafiti.webp')]); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return { mural, tex }; };

export function makeGrafiti({ tex, tempat, tileOf }) {
  const L = susunGrafiti(tempat), T = new Map(), out = []; for (const g of L) { const k = tileOf(g.x, g.z); (T.get(k) ?? T.set(k, []).get(k)).push(g); }
  const mat = amblaskan(new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .72, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 14, .25); mat.name = 'grafiti';
  for (const l of T.values()) { const P = [], N = [], U = [], I = []; for (const g of l) { const n = g.R ? 8 : 1, o = P.length / 3, [u0, v0, du, dv] = g.petak < 8 ? [g.petak % 2 / 2, 1 - ((g.petak >> 1) + 1) * .2, .5, .2] : [(g.petak - 8) % 4 / 4, .1 - ((g.petak - 8) >> 2) * .1, .25, .1];
      const luar = g.R * 1.04 + .02; for (let k = 0; k <= n; k++) for (const v of [0, 1]) { // pilar melebar 4% ke bawah
        const u = (k / n - .5) * g.w, a = g.yaw + (g.R ? u / g.R : 0), s = Math.sin(a), c = Math.cos(a); if (g.R) P.push(g.x - Math.sin(g.yaw) * g.R + s * luar, g.y + (v - .5) * g.h, g.z - Math.cos(g.yaw) * g.R + c * luar); else P.push(g.x + c * u, g.y + (v - .5) * g.h, g.z - s * u); N.push(s, 0, c); U.push(u0 + (.004 + k / n * .992) * du, v0 + (.004 + v * .992) * dv); if (k && v) { const q = o + k * 2; I.push(q - 2, q, q + 1, q - 2, q + 1, q - 1); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.renderOrder = 2; m.userData.jarak = 330; out.push(m); }
  return { out, jumlah: L.length, daftar: L };
}
