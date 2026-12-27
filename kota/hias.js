// Hiasan gedung di dekat kamera (scripts/blender-hiasan.py): kusen, teralis, pintu, AC, balkon, toren, kanopi, pagar, pot, warung. Letaknya mengikuti petak jendela di shader fasad.
import * as THREE from 'three';
import { ST, SEL, BAGIAN, petakDinding, lobi, lantai } from './facade.js';
import { letakPintu } from './pagar.js';
import { Q, saat } from '../inti/kualitas.js';
import { muatGlb } from '../inti/muat.js';
import { lengkapi } from './bahan.js';

const NAMA = ['jendela', 'teralis', 'pintu', 'ac', 'balkon', 'toren', 'kanopi', 'pagar', 'pot', 'warung', 'lis', 'pipa', 'parabola', 'kusen'], M = Object.fromEntries(NAMA.map((n, i) => [n, i])), MUAT = [900, 700, 90, 500, 260, 60, 160, 420, 110, 40, 900, 160, 60, 900];
const JARAK = 88, BERBAYANG = new Set([M.pintu, M.ac, M.balkon, M.toren, M.kanopi, M.pagar, M.pot, M.warung, M.lis, M.jendela]);
const acak = n => { const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
const CAT = [[1, 1, 1], [1, 1, 1], [.42, .24, .14], [.3, .3, .32], [.8, .78, .7]], TERPAL = [[1, 1, 1], [.35, .6, 1.15], [.4, .9, .5], [1.2, .42, .35], [.8, .72, .6]];

// daftar hiasan satu gedung: [modul, x, y, z, yaw, sx, sy, sz, warna]
export function susun(i, { ring, S, h, dasar, muka, celah, tanah, bolehPagar, didalam, warna = [1, 1, 1], toko = [], sisi = () => 0 }) {
  const out = [], cy = lantai(S, h), dx = BAGIAN[S][0], tinggi = BAGIAN[S][1] * SEL[S][1], r1 = acak(i), r2 = acak(i + 7), r3 = acak(i + 13), LB = lobi(S, h), baris = Math.min(14, Math.round(h / cy)), cat = CAT[Math.floor(r2 * (S === ST.flat ? 2 : CAT.length))], y0 = dasar, bebasToko = (x, z, m) => !toko.some(t => Math.hypot(t.x - x, t.z - z) < t.w / 2 + m);
  if (S === ST.shed || S === ST.glass) return out;
  for (const { ax, az, bx, bz, len, n, k0, no } of petakDinding(ring, S)) {
    const ux = (bx - ax) / len, uz = (bz - az) / len, nx = uz, nz = -ux, yaw = Math.atan2(nx, nz), at = (t, o = 0) => [ax + ux * len * t + nx * o, az + uz * len * t + nz * o], depan = no === muka, buta = sisi(no); if (buta > 2) continue; /* rapat ke tetangga: polos */
    if (len > 1.2 && S !== ST.house && S !== ST.flat) for (let b = 1; b * cy < h - .5 && b < 16; b++) if (b * cy > LB) { const [x, z] = at(.5); out.push([M.lis, x, y0 + b * cy, z, yaw, len + .16, S === ST.band ? 1.5 : 1, S === ST.band ? 3 : S === ST.shop ? 1.5 : 1.2, warna]); }
    if (!n) continue; const lebar = len / n, w = dx * lebar, pintu = depan && !LB && S !== ST.flat ? letakPintu(i, n) : -1;
    if (S !== ST.stone && S !== ST.band) for (let b = 0; b < baris; b++) { const y = y0 + (b + .5) * cy - tinggi / 2; if (y - y0 < LB) continue;
      for (let c = 0; c < n; c++) { if (!b && c === pintu) continue; const [x, z] = at((c + .5) / n), q = acak(i * 3.1 + b * 17 + c * 5.3 + no * 71); if (buta && S <= ST.shop) { if (q < (buta > 1 ? .24 : .09) && b) out.push([M.ac, x, y + .1, z, yaw, 1, 1, 1, null]); continue; } /* jendela samping dan belakang digambar shader saja */
        if (S === ST.flat && (k0 + c) % 4 === 3) { out.push([M.balkon, x, y0 + b * cy + .1, z, yaw, lebar * .9 / 3.1, 1, 1, warna]); continue; }
        if (!b && !LB && !bebasToko(x, z, 0)) continue;
        out.push([S === ST.flat ? M.kusen : b < 2 && r1 < .45 ? M.teralis : M.jendela, x, y, z, yaw, w, tinggi, S === ST.flat ? .7 : 1, cat]);
        if (q < [.16, .42, 0, .2, 0, 0, .5][S] && (b || S !== ST.shop)) { const [X, Z] = at(Math.min(.97, Math.max(.03, (c + (n > 1 ? 1 : .12)) / n))); if (c < n - 1 || n === 1) out.push([M.ac, X, y + .1, Z, yaw, 1, 1, 1, null]); } } }
    if (pintu >= 0 && h > 2.6) { const [x, z] = at((pintu + .5) / n); if (bebasToko(x, z, 1)) { out.push([M.pintu, x, Math.max(tanah(x + nx, z + nz), y0) + .12, z, yaw, 1, 1, 1, null]); if (r1 > .35) { const [X, Z] = at((pintu + .5) / n + 1.9 / len, .1); out.push([M.pot, X, tanah(X, Z), Z, yaw, 1, 1, 1, null]); } } }
    if (depan && S === ST.shop && r2 < .6 && len > 3.4) { const m = Math.floor(len / 3.2), c = TERPAL[Math.floor(r3 * TERPAL.length)]; for (let k = 0; k < m; k++) { const [x, z] = at((k + .5) / m); if (bebasToko(x, z, 1.6)) out.push([M.kanopi, x, y0 + LB - 1.55, z, yaw, len / m / 3.1, 1, 1, c]); } }
    if (depan && S === ST.house && r2 < .4 && celah > 1.9 && pintu >= 0) { const [x, z] = at((pintu + .5) / n); if (bebasToko(x, z, 1.6)) out.push([M.kanopi, x, y0 + 2.75, z, yaw, 1.1, 1, 1, TERPAL[Math.floor(r3 * 5)]]); }
    if (len > 4 && acak(i + no * 3) < .35 && S !== ST.band && S !== ST.stone) { const [x, z] = at(.012 + .12 / len); out.push([M.pipa, x, y0, z, yaw, 1, h, 1, cat]); }
    if (depan && S <= ST.shop && celah > 3.4 && acak(i + 41) < .1 && len > 4) { const [x, z] = at(.2, celah - 2.9); if (bebasToko(x, z, 2) && bolehPagar(x, z)) out.push([M.warung, x, tanah(x, z), z, yaw, 1, 1, 1, null]); }
  }
  if (S === ST.shop || S === ST.flat || S === ST.civic) { let x = 0, z = 0; for (let k = 0; k < ring.length; k += 2) { x += ring[k]; z += ring[k + 1]; } x /= ring.length / 2; z /= ring.length / 2; const atap = y0 + .3 + h - (h >= 9 ? 1.1 : 0); if (h < 40) for (const [m, a, d] of [[M.toren, r1 * 6.3, 1.6], [M.parabola, r1 * 6.3 + 2.4, 2.6]]) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (acak(i + m * 9) < .6 && didalam(X, Z)) out.push([m, X, atap, Z, r3 * 6.3, 1, 1, 1, null]); } }
  return out;
}

export function makeHias({ city, net, group, toko = [] }) {
  const B = city.net.B, kotak = new Map(), milik = new Map(); for (const t of toko) (milik.get(t.b) ?? milik.set(t.b, []).get(t.b)).push(t);
  const p3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), o = { x: 0, z: 0, dx: 0, dz: 1 }, halang = [];
  const buat = i => { // sekali per gedung, disimpan sebagai matriks siap salin
    if (city.gantung.has(i)) return { m: [], cx: city.centre(i)[0], cz: city.centre(i)[1] };
    const ring = city.net.ring(i), S = city.gaya(i), [gx, gz] = city.centre(i), L = petakDinding(ring, S), adaMuka = L.some(d => d.len > 2.5 && !city.sisi(i, d.no)), r = net.dekat(gx, gz, r => r.k <= 6 && !r.up, 0); let muka = -1, celah = 0; if (r) { net.sample(net.roads[r.id], r.s, o); let best = 1e9; for (const d of L) { const x = (d.ax + d.bx) / 2, z = (d.az + d.bz) / 2, nx = (d.bz - d.az) / d.len, nz = -(d.bx - d.ax) / d.len, D = Math.hypot(o.x - x, o.z - z); if (d.len > 2.5 && !(adaMuka && city.sisi(i, d.no)) && (o.x - x) * nx + (o.z - z) * nz > 0 && D < best) { best = D; muka = d.no; celah = (o.x - x) * nx + (o.z - z) * nz - net.roads[r.id].w / 2; } } }
    const bolehPagar = (x, z) => { if (city.buildingAt(x, z) >= 0 || city.heightAt(x, z) - city.tanah(x, z) > .05) return false; const d = net.dekat(x, z, r => r.k <= 8 && !r.up, 0); return !d || d.d > net.roads[d.id].w / 2 + .5; };
    const l = susun(i, { ring, S, h: B.h[i], dasar: city.dasar(i) - .3, muka, celah, tanah: city.heightAt, bolehPagar, didalam: (x, z) => city.buildingAt(x, z) === i, toko: milik.get(i), sisi: no => city.sisi(i, no), warna: city.warna(i).map((c, k) => Math.min(1.35, .35 + .75 * c / [.6, .56, .48][k])) });
    const g = { m: [], cx: gx, cz: gz }; for (const [m, x, y, z, yaw, sx, sy, sz, c] of l) { m4.compose(p3.set(x, y, z), q4.setFromAxisAngle(UP, yaw), s3.set(sx, sy, sz)); g.m.push({ m, x, y, z, e: Float32Array.from(m4.elements), c }); if (m === M.warung) halang.push(city.addObstacle(x, z, 1.5)); }
    return g; };
  let mesh = null, acc = 9, lx = 1e9, lz = 0, ly = 0, lf = 0; const uR = { value: JARAK }, dekat = [];
  const siap = Promise.all([muatGlb('./assets/city/bangunan/hiasan.glb'), new THREE.TextureLoader().loadAsync('./assets/city/bangunan/hiasan.webp')]).then(([glb, t]) => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let g = null; glb.scene.traverse(q => { if (q.isMesh) g = q.geometry; });
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: .68, metalness: .05, side: THREE.DoubleSide }); mat.onBeforeCompile = sh => { sh.uniforms.uR = uR; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uR; void main() { if (smoothstep(uR * .72, uR, length(vViewPosition)) > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;'); }; lengkapi(mat, './assets/city/bangunan/hiasan_n.webp').catch(e => console.warn('peta rinci hiasan tidak dimuat:', e));
    const P = g.attributes.position, I = g.index.array, pisah = NAMA.map(() => []); for (let k = 0; k < I.length; k += 3) pisah[Math.round(P.getX(I[k]) / 24)].push(I[k], I[k + 1], I[k + 2]);
    pisah[M.kusen] = pisah[M.jendela].filter((v, k, a) => P.getY(a[k - k % 3]) < 1.1); // jendela apartemen: tanpa tritis
    mesh = pisah.map((idx, m) => { const peta = new Map(), a = { position: [], normal: [], uv: [] }, baru = idx.map(v => { let n = peta.get(v); if (n === undefined) { peta.set(v, n = peta.size); a.position.push(P.getX(v) - Math.round(P.getX(v) / 24) * 24, P.getY(v), P.getZ(v)); a.normal.push(g.attributes.normal.getX(v), g.attributes.normal.getY(v), g.attributes.normal.getZ(v)); a.uv.push(g.attributes.uv.getX(v), g.attributes.uv.getY(v)); } return n; }), G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(a.position, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(a.normal, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2)); G.setIndex(baru);
      const K = new THREE.InstancedMesh(G, mat, MUAT[m]); K.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MUAT[m] * 3).fill(1), 3); K.count = 0; K.frustumCulled = false; K.castShadow = BERBAYANG.has(m); K.receiveShadow = true; K.name = 'hias-' + NAMA[m]; group.add(K); return K; }); acc = 9; lx = 1e9; }).catch(e => console.warn('Hiasan gedung tidak dimuat:', e));
  const update = (dt, cam, fwd) => { if (!mesh || (acc += dt) < .12) return; const f = Math.atan2(fwd.x, fwd.z), putar = Math.abs(Math.atan2(Math.sin(f - lf), Math.cos(f - lf))), atas = Math.max(0, cam.y - city.tanah(cam.x, cam.z)), naik = Math.min(1, Math.max(0, (atas - 14) / 76)), R = JARAK * Q.detail * (1 + .7 * naik), maju = naik * Math.min(150, atas / Math.max(.25, -fwd.y)), px = cam.x + fwd.x * maju, pz = cam.z + fwd.z * maju; uR.value = R + Math.hypot(maju, atas * naik); if (Math.hypot(cam.x - lx, cam.z - lz) + Math.abs(cam.y - ly) < 3 && putar < .14 && acc < 1.5) return; acc = 0; lx = cam.x; lz = cam.z; ly = cam.y; lf = f;
    dekat.length = 0; const dilihat = new Set(); city.sekitar(px, pz, R, i => { if (dilihat.has(i) || B.h[i] < 2.4 || city.rusak(i) > .02) return; dilihat.add(i); const [x, z] = city.centre(i), d = Math.hypot(x - px, z - pz); if (d < R + 60) dekat.push([d, i]); }); dekat.sort((a, b) => a[0] - b[0]);
    for (const m of mesh) m.count = 0; let bangun = 0; for (const [, i] of dekat) { let g = kotak.get(i); if (!g) { if (bangun++ > 14) { acc = 9; continue; } kotak.set(i, g = buat(i)); }
      for (const t of g.m) { const dx = t.x - cam.x, dz = t.z - cam.z, D = dx * dx + dz * dz + (t.y - cam.y) ** 2; if ((naik ? (t.x - px) ** 2 + (t.z - pz) ** 2 : D) > R * R || (D > 300 && dx * fwd.x + dz * fwd.z < -6)) continue; const K = mesh[t.m]; if (K.count >= MUAT[t.m]) continue; K.instanceMatrix.array.set(t.e, K.count * 16); K.instanceColor.array.set(t.c ?? CAT[0], K.count * 3); K.count++; } }
    if (kotak.size > 900) for (const [i, g] of kotak) if (Math.hypot(g.cx - cam.x, g.cz - cam.z) > 400) kotak.delete(i);
    for (const K of mesh) { K.visible = K.count > 0; K.instanceMatrix.clearUpdateRanges(); K.instanceMatrix.addUpdateRange(0, K.count * 16); K.instanceMatrix.needsUpdate = true; K.instanceColor.clearUpdateRanges(); K.instanceColor.addUpdateRange(0, K.count * 3); K.instanceColor.needsUpdate = true; } };
  saat(() => { acc = 9; lx = 1e9; });
  // penghalang kamera: jarak (0..1) ke kotak warung, kanopi, balkon, toren, atau pagar pertama di ruas a -> b
  const sinar = (ax, ay, az, bx, by, bz) => { let t0 = 1; if (!mesh) return t0; const cx = (ax + bx) / 2, cy = (ay + by) / 2, cz = (az + bz) / 2, R = Math.hypot(bx - ax, by - ay, bz - az) / 2 + 3.2;
    for (const j of [M.warung, M.kanopi, M.balkon, M.toren, M.pagar, M.pintu, M.jendela, M.kusen, M.teralis, M.ac, M.lis]) { const K = mesh[j], E = K.instanceMatrix.array, B = K.geometry.boundingBox ?? (K.geometry.computeBoundingBox(), K.geometry.boundingBox); for (let i = 0; i < K.count; i++) { const o = i * 16, px = E[o + 12], py = E[o + 13], pz = E[o + 14]; if (Math.abs(px - cx) > R || Math.abs(pz - cz) > R || Math.abs(py - cy) > R + 2) continue;
      let n = 0, f = 1; for (let c = 0; c < 3; c++) { const ux = E[o + c * 4], uy = E[o + c * 4 + 1], uz = E[o + c * 4 + 2], l2 = ux * ux + uy * uy + uz * uz, p = ((ax - px) * ux + (ay - py) * uy + (az - pz) * uz) / l2, d = ((bx - ax) * ux + (by - ay) * uy + (bz - az) * uz) / l2, lo = [B.min.x, B.min.y, B.min.z][c], hi = [B.max.x, B.max.y, B.max.z][c]; if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) f = -1; continue; } const u = (lo - p) / d, w = (hi - p) / d; n = Math.max(n, Math.min(u, w)); f = Math.min(f, Math.max(u, w)); } if (n > .02 && n <= f && n < t0) t0 = n; } }
    return t0; };
  // ada kanopi atau balkon rendah tepat di atas titik ini: kamera harus turun, bukan naik ke atasnya
  const diBawah = (x, y, z) => { if (!mesh) return false; for (const j of [M.kanopi, M.balkon, M.pintu, M.jendela]) { const K = mesh[j], E = K.instanceMatrix.array, B = K.geometry.boundingBox; if (B) for (let i = 0; i < K.count; i++) { const o = i * 16, dx = x - E[o + 12], dz = z - E[o + 14], dy = E[o + 13] - y; if (dy + B.max.y * E[o + 5] < 0 || dy + B.min.y > 2 || dx * dx + dz * dz > 5) continue; const l2 = E[o] ** 2 + E[o + 2] ** 2, u = (dx * E[o] + dz * E[o + 2]) / l2, w = dx * E[o + 8] + dz * E[o + 10]; if (u > B.min.x && u < B.max.x && w > B.min.z - .2 && w < B.max.z + .2) return true; } } return false; };
  return { update, siap, sinar, diBawah, get mesh() { return mesh; }, get gedung() { return kotak.size; } };
}
