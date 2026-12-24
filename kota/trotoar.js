// Trotoar, median, dan isian aspal persimpangan: poligon dari scripts/trotoar.py, dibangun per petak saat pemain mendekat. Permukaannya lebih tinggi dari jalan.
import * as THREE from 'three';
import { potongTanah, kenaLubang } from './gerbang.js';

export const TINGGI = .15, PETAK = 150; // m
const JENIS = { paving: 0, rumput: 1, isian: 2, beton: 3, pemandu: 4 }, SEL = .25, N = PETAK / SEL;

// berkas -> Map 'tx,tz' -> [{ j, cincin: [{ x, z, e }], x0, z0, x1, z1 }]; koordinat dalam petak (m)
export function baca(b) {
  let i = 0; const vi = () => { let v = 0, s = 0, c; do { c = b[i++]; v |= (c & 127) << s; s += 7; } while (c > 127); return v >>> 0; }, zz = v => (v >>> 1) ^ -(v & 1), petak = new Map();
  for (let n = vi(); n--;) { const tx = vi(), tz = vi(), l = []; petak.set(tx + ',' + tz, l);
    for (let m = vi(); m--;) { const p = { j: b[i++], cincin: [], x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }; l.push(p);
      for (let r = vi(); r--;) { const c = vi(), x = new Float32Array(c), z = new Float32Array(c), e = new Uint8Array(c); let X = 0, Z = 0; for (let k = 0; k < c; k++) { const a = vi(); e[k] = a & 3; X += zz(a >>> 2); Z += zz(vi()); x[k] = X * .05; z[k] = Z * .05; p.x0 = Math.min(p.x0, x[k]); p.x1 = Math.max(p.x1, x[k]); p.z0 = Math.min(p.z0, z[k]); p.z1 = Math.max(p.z1, z[k]); } p.cincin.push({ x, z, e }); } } }
  return petak;
}
const naik = p => p.j !== JENIS.isian && p.j !== JENIS.pemandu;
export const diDalam = (p, x, z) => { if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) return false; let d = false; for (const c of p.cincin) for (let k = 0, q = c.x.length - 1; k < c.x.length; q = k++) if (c.z[k] > z !== c.z[q] > z && x < (c.x[q] - c.x[k]) * (z - c.z[k]) / (c.z[q] - c.z[k]) + c.x[k]) d = !d; return d; };
// peta bit 25 cm untuk pertanyaan tinggi yang datang ribuan kali per detik
const peta = l => { const B = new Uint8Array(N * N / 8), X = []; for (const p of l) { if (!naik(p)) continue; for (let j = Math.max(0, Math.floor(p.z0 / SEL)); j < Math.min(N, Math.ceil(p.z1 / SEL)); j++) { const z = (j + .5) * SEL; X.length = 0; for (const c of p.cincin) for (let k = 0, q = c.x.length - 1; k < c.x.length; q = k++) if (c.z[k] > z !== c.z[q] > z) X.push((c.x[q] - c.x[k]) * (z - c.z[k]) / (c.z[q] - c.z[k]) + c.x[k]); X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let i = Math.max(0, Math.round(X[k] / SEL)); i < Math.min(N, Math.round(X[k + 1] / SEL)); i++) { const o = j * N + i; B[o >> 3] |= 1 << (o & 7); } } } return B; };

export function makeTrotoar({ petak, X0, Z0, ground, group, bahan, tampil, lubang = [] }) {
  const daftar = [...petak].map(([k, l]) => { const [tx, tz] = k.split(',').map(Number), t = { l, ox: X0 + tx * PETAK, oz: Z0 + tz * PETAK, bit: null, m: null }; petak.set(k, t); return t; });
  const tinggi = (x, z) => { const u = (x - X0) / PETAK, v = (z - Z0) / PETAK, i = Math.floor(u), j = Math.floor(v), t = petak.get(i + ',' + j); if (!t) return 0; const a = x - t.ox, b = z - t.oz; if (t.bit) { const o = Math.min(N - 1, Math.floor(b / SEL)) * N + Math.min(N - 1, Math.floor(a / SEL)); return t.bit[o >> 3] >> (o & 7) & 1 ? TINGGI : 0; } for (const p of t.l) if (naik(p) && diDalam(p, a, b)) return TINGGI; return 0; };
  const mesh = (b, mat) => { if (!b.I.length) return null; let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b.N), 3, true)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(b.R, 4)); g.setAttribute('aLane', new THREE.Float32BufferAttribute(b.L, 2)); g.setIndex(b.I); g.computeBoundingSphere(); const R = kenaLubang(g, lubang); if (R.length) g = potongTanah(g, R); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); return m; };
  const bangun = t => {
    const T = { P: [], N: [], R: [], L: [], I: [] }, A = { P: [], N: [], R: [], L: [], I: [] }, taruh = (b, x, y, z, nx, ny, nz, r, l) => { b.P.push(t.ox + x, y, t.oz + z); b.N.push(nx * 127, ny * 127, nz * 127); b.R.push(...r); b.L.push(...l); return b.P.length / 3 - 1; }, G = (x, z) => ground(t.ox + x, t.oz + z);
    for (const p of t.l) {
      const isi = p.j === JENIS.isian, b = isi ? A : T, dy = isi ? .012 : p.j === JENIS.pemandu ? TINGGI + .004 : TINGGI, awal = b.P.length / 3, r = isi ? [0, 0, 1, 0] : [0, p.j, 0, 0], l = isi ? [1, p.cincin[0].e[0] ? 4 : 5] : [0, 0];
      const C = p.cincin.map(c => { const V = [], n = c.x.length; for (let k = 0; k < n; k++) { const q = (k + 1) % n, L = Math.hypot(c.x[q] - c.x[k], c.z[q] - c.z[k]), s = Math.max(1, Math.ceil(L / 4)); for (let u = 0; u < s; u++) { const v = new THREE.Vector2(c.x[k] + (c.x[q] - c.x[k]) * u / s, c.z[k] + (c.z[q] - c.z[k]) * u / s); v.e = c.e[k]; V.push(v); } } return V; });
      for (const V of C) for (const v of V) taruh(b, v.x, G(v.x, v.y) + dy, v.y, 0, 1, 0, r, l);
      const rata = C.flat(); for (const [a, c, d] of THREE.ShapeUtils.triangulateShape(C[0], C.slice(1))) { const s = (rata[c].x - rata[a].x) * (rata[d].y - rata[a].y) - (rata[c].y - rata[a].y) * (rata[d].x - rata[a].x); s > 0 ? b.I.push(awal + a, awal + d, awal + c) : b.I.push(awal + a, awal + c, awal + d); }
      if (isi || p.j === JENIS.pemandu) continue;
      C.forEach((V, h) => { // kanstin: sisi tegak sedikit miring, lalu bibir atas selebar 16 cm
        const n = V.length, arah = Math.sign(THREE.ShapeUtils.area(V)) * (h ? -1 : 1), nx = [], nz = []; let along = 0; if (!V.some(v => v.e)) return;
        for (let k = 0; k < n; k++) { const q = V[(k + 1) % n], L = Math.hypot(q.x - V[k].x, q.y - V[k].y) || 1; nx.push(-(q.y - V[k].y) / L * arah); nz.push((q.x - V[k].x) / L * arah); } // ke arah dalam
        let lalu = -1; for (let k = 0; k <= n; k++) { const i = k % n, j = (i + n - 1) % n, v = V[i], ea = V[j].e, eb = V[i].e; if (k) along += Math.hypot(v.x - V[j].x, v.y - V[j].y); if (!ea && !eb) { lalu = -1; continue; }
          const pakai = !ea ? [nx[i], nz[i]] : !eb ? [nx[j], nz[j]] : (() => { const d = Math.max(.25, 1 + nx[i] * nx[j] + nz[i] * nz[j]); return [(nx[i] + nx[j]) / d, (nz[i] + nz[j]) / d]; })(), [mx, mz] = pakai, ml = Math.hypot(mx, mz) || 1, y = G(v.x, v.y), e = Math.max(ea, eb), jn = e === 3 ? 6 : 5, w = e > 1 ? .16 : .02, R = [along, jn, 0, 0];
          const a = taruh(T, v.x, y - .06, v.y, -mx / ml, .15, -mz / ml, R, [0, 0]); taruh(T, v.x + mx * .02, y + TINGGI, v.y + mz * .02, -mx / ml * .8, .6, -mz / ml * .8, R, [1, 0]); taruh(T, v.x + mx * .02, y + TINGGI + .006, v.y + mz * .02, 0, 1, 0, R, [1, 1]); taruh(T, v.x + mx * w, y + TINGGI + .006, v.y + mz * w, 0, 1, 0, R, [1, 1]);
          if (lalu >= 0 && ea) for (const s of [0, 2]) arah > 0 !== !!h ? T.I.push(lalu + s, lalu + s + 1, a + s, a + s, lalu + s + 1, a + s + 1) : T.I.push(lalu + s, a + s, lalu + s + 1, a + s, a + s + 1, lalu + s + 1); lalu = a; }
      });
    }
    return [mesh(T, bahan.trotoar), mesh(A, bahan.jalan)].filter(Boolean);
  };
  const buang = t => { for (const m of t.m) { group.remove(m); m.geometry.dispose(); } t.m = t.bit = null; };
  // satu petak per panggilan supaya tidak tersendat; `semua` saat memuat atau berpindah jauh
  const update = (cx, cz, jarak, seen, semua) => { let dekat = null, D = 1e9; for (const t of daftar) { const d = Math.hypot(t.ox + PETAK / 2 - cx, t.oz + PETAK / 2 - cz); if (d > jarak + 320) { if (t.m) buang(t); continue; } if (!t.m && d < jarak + 106) { if (semua) { t.bit = peta(t.l); t.m = bangun(t); } else if (d < D) { D = d; dekat = t; } } if (t.m) for (const m of t.m) { const s = m.geometry.boundingSphere; if (m.visible = !seen || seen(s, jarak)) tampil(m, s, cx, cz); } } if (dekat) { dekat.bit = peta(dekat.l); dekat.m = bangun(dekat); } return !!dekat; };
  const rumput = (x, z) => { const i = Math.floor((x - X0) / PETAK), j = Math.floor((z - Z0) / PETAK), t = petak.get(i + ',' + j); if (t) for (const p of t.l) if (naik(p) && diDalam(p, x - t.ox, z - t.oz)) return p.j === JENIS.rumput ? 1 : -1; return 0; }; // 1 median berumput, -1 trotoar atau beton, 0 bukan keduanya
  const pemandu = (x, z) => { const t = petak.get(Math.floor((x - X0) / PETAK) + ',' + Math.floor((z - Z0) / PETAK)); return !!t && t.l.some(p => p.j === JENIS.pemandu && diDalam(p, x - t.ox, z - t.oz)); };
  return { tinggi, rumput, pemandu, update, contoh: () => daftar.find(t => t.m?.length === 2)?.m ?? [] };
}
