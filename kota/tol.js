// Jalan tol: gerbang masuk dengan gardu, palang, dan atap (scripts/blender-kota.py, tol_*), portal papan hijau, dan lukisan papannya. Tol dalam kota memungut di pintu masuk saja, jadi pintu keluar tidak bergerbang.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bahanRakit } from './stasiun.js';
import { bayangAmbruk } from './rusak.js';

export const MODEL_TOL = ['tol_gardu', 'tol_lengan', 'tol_atap', 'tol_ujung', 'tol_gantri'];
export const LAJUR = 4.6; // jarak antarlajur di gerbang: lajur 3,4 m + pulau 1,2 m
const s01 = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// nama gerbang menurut letak pintu masuknya (x, z dunia) dan tujuan yang ditulis di papan LED
const NAMA = [['TANJUNG DUREN', -2216, -1082, ['SLIPI', 'SEMANGGI', 'CAWANG']], ['TOMANG', -1738, -409, ['KEBON JERUK', 'TANGERANG', 'MERAK']], ['TOMANG 2', -1798, -532, ['KEBON JERUK', 'TANGERANG', 'MERAK']], ['JELAMBAR 2', -2068, -3223, ['TOMANG', 'SLIPI', 'CAWANG']], ['JELAMBAR 1', -2372, -2678, ['ANGKE', 'PLUIT', 'BANDARA']],
  ['JEMBATAN TIGA 2', -2154, -5711, ['PLUIT', 'ANGKE', 'BANDARA']], ['JEMBATAN TIGA 1', -2129, -5814, ['ANCOL', 'KEMAYORAN', 'TJ. PRIOK']], ['PEJOMPONGAN', -1114, 2318, ['SEMANGGI', 'KUNINGAN', 'CAWANG']], ['SENAYAN', -238, 3485, ['SLIPI', 'TOMANG', 'PLUIT']], ['SLIPI 2', -1608, 1015, ['SEMANGGI', 'KUNINGAN', 'CAWANG']],
  ['SEMANGGI 2', 795, 4909, ['KUNINGAN', 'TEBET', 'CAWANG']], ['KUNINGAN 2', 1288, 5538, ['SEMANGGI', 'SLIPI', 'TOMANG']], ['KUNINGAN 1', 2268, 6109, ['TEBET', 'CAWANG', 'BOGOR']], ['ANCOL BARAT', 1706, -5914, ['GEDONG PANJANG', 'PLUIT', 'BANDARA']], ['GEDONG PANJANG 2', -700, -5827, ['PLUIT', 'ANGKE', 'BANDARA']], ['GEDONG PANJANG 1', -698, -5904, ['ANCOL', 'KEMAYORAN', 'TJ. PRIOK']]];
const KOTA_TOL = [['Pluit', -2350, -5700], ['Angke', -2350, -4300], ['Jelambar', -2350, -2700], ['Grogol', -2250, -1500], ['Tomang', -1850, -500], ['Slipi', -1603, 1500], ['Senayan', -900, 2650], ['Semanggi', 280, 4050], ['Kuningan', 1500, 5640], ['Cawang', 3600, 7000], ['Gedong Panjang', -700, -5860], ['Ancol', 1000, -5850], ['Tj. Priok', 5200, -5900], ['Bandara', -5200, -5600], ['Merak', -5200, -1900]];

// Cari pintu masuk tol: rantai ruas tol 1-2 lajur yang berawal di jalan biasa, lalu titik paling lurus dan lapang untuk gerbangnya.
// line(i): titik dunia; bebas(x, z, daftarRuas): tidak kena gedung atau jalan lain
export function cariGerbang({ RK, line, bebas }) {
  const mulai = new Map(), tiba = new Map(), kunci = k => RK.c[k] * 4194304 + RK.c[k + 1], taruh = (m, k, i) => (m.get(k) ?? m.set(k, []).get(k)).push(i), biasa = new Set();
  for (let i = 0; i < RK.k.length; i++) { const a = RK.o[i], b = RK.o[i + 1] - 2; if (RK.k[i] === 0) { taruh(mulai, kunci(a), i); taruh(tiba, kunci(b), i); } else if (RK.k[i] <= 5) for (let k = a; k <= b; k += 2) biasa.add(kunci(k)); }
  const out = [];
  for (const [k0, L] of mulai) { if (!biasa.has(k0) || tiba.has(k0)) continue;
    for (const i0 of L) { if (!RK.ow[i0] || RK.ln[i0] > 2) continue; const rantai = [i0]; let i = i0;
      for (let n = 0; n < 6; n++) { const u = kunci(RK.o[i + 1] - 2), l = mulai.get(u) ?? []; if (l.length !== 1 || (tiba.get(u) ?? []).length > 1 || RK.ln[l[0]] > 2 || rantai.includes(l[0])) break; rantai.push(i = l[0]); }
      let best = null; for (const i of rantai) { if (RK.y[i]) continue; const p = line(i), cum = [0]; for (let k = 1; k < p.length; k++) cum.push(cum[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); const len = cum.at(-1); if (len < 44) continue;
        const di = s => { let k = 0; while (k < cum.length - 2 && cum[k + 1] < s) k++; const l = cum[k + 1] - cum[k] || 1, t = (s - cum[k]) / l; return [p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t, (p[k + 1][0] - p[k][0]) / l, (p[k + 1][1] - p[k][1]) / l]; };
        for (let s = 18; s <= len - 18; s += 4) { const [x, z, dx, dz] = di(s); let bengkok = 0; for (const u of [-9, 9]) { const q = di(s + u); bengkok = Math.max(bengkok, Math.abs((q[0] - x) * dz - (q[1] - z) * dx)); } if (bengkok > .55) continue;
          const lapang = h => { for (let u = -14; u <= 14; u += 4) for (const v of [-h, h]) if (!bebas(x + dx * u - dz * v, z + dz * u + dx * v, rantai)) return false; return true; }, muat = Math.min(s, len - s) > 30;
          const n = muat && lapang(3 * LAJUR / 2 + 1) ? 3 : muat && lapang(LAJUR + 1) ? 2 : RK.ln[i] < 2 && lapang(LAJUR / 2 + .7) ? 1 : 0; if (!n) continue; const nilai = n * 10 - bengkok * 8 + Math.min(s, len - s) * .05; if (!best || nilai > best.nilai) best = { nilai, i, s, n, x, z, dx, dz, w: RK.w[i] }; } }
      if (!best) continue; const [ax, az] = line(i0)[0]; let nama = null, bd = 420; for (const N of NAMA) { const d = Math.hypot(N[1] - ax, N[2] - az); if (d < bd && !out.some(o => o.nama === N)) { bd = d; nama = N; } } if (!nama) continue; if (out.some(o => Math.hypot(o.x - best.x, o.z - best.z) < 60)) continue;
      out.push({ ...best, nama, half: Math.max(best.w / 2, best.n * LAJUR / 2 + .85), lebar(a) { return best.n < 2 ? best.w / 2 : best.w / 2 + (this.half - best.w / 2) * s01((36 - Math.abs(a - best.s)) / 22); } }); } }
  return out;
}

// dua tujuan di depan menurut arah laju: yang terdekat dan yang paling ujung
export const tujuanTol = (x, z, dx, dz) => { const L = KOTA_TOL.map(([n, a, b]) => { const d = Math.hypot(a - x, b - z); return [n, d, ((a - x) * dx + (b - z) * dz) / d]; }).filter(q => q[1] > 500 && q[2] > .72).sort((a, b) => a[1] - b[1]); return L.length ? [L[0][0], L.length > 1 ? L.at(-1)[0] : null] : null; };

const W = 704, H = 201; // satu papan 8,4 x 2,4 m
function lukis(isi) { // atlas dua kolom: gerbang = papan putih + panah MASUK, papan LED di bawahnya; arah = papan hijau dua tujuan
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), baris = Math.ceil(isi.length / 2); cv.width = W * 2; cv.height = H * baris; g.textBaseline = 'middle';
  const kotak = (x, y, w, h, isi, tepi) => { g.fillStyle = tepi; g.beginPath(); g.roundRect(x, y, w, h, 9); g.fill(); g.fillStyle = isi; g.beginPath(); g.roundRect(x + 5, y + 5, w - 10, h - 10, 6); g.fill(); }, panah = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); for (const [u, v] of [[-.13, .5], [-.13, -.05], [-.4, -.05], [0, -.52], [.4, -.05], [.13, -.05], [.13, .5]]) g.lineTo(u * s, v * s); g.closePath(); g.fill(); g.restore(); };
  isi.forEach((p, i) => { const x = i % 2 * W, y = (i >> 1) * H; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip();
    if (p.gerbang) { g.fillStyle = '#3a3d40'; g.fillRect(x, y, W, H); kotak(x + 4, y + 3, 128, 92, '#0c7a4a', '#f2f3f0'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 27px Arial, sans-serif'; g.fillText('MASUK', x + 68, y + 28); panah(x + 68, y + 64, 46, Math.PI * .75);
      kotak(x + 137, y + 3, W - 141, 92, '#f1f1ea', '#23262a'); g.fillStyle = '#16181b'; g.font = '700 25px Arial, sans-serif'; g.fillText('GERBANG TOL', x + 137 + (W - 141) / 2, y + 26); g.font = '800 52px Arial, sans-serif'; g.fillText(p.nama, x + 137 + (W - 141) / 2, y + 66, W - 170);
      g.fillStyle = '#0a0b0c'; g.fillRect(x, y + 100, W, H - 100); g.font = '700 27px "Courier New", monospace'; p.tujuan.forEach((t, k) => { const Y = y + 119 + k * 31; g.textAlign = 'left'; g.fillStyle = '#ffb21e'; g.fillText(t, x + 40, Y); g.textAlign = 'right'; g.fillText(`±${p.menit[k]} MNT`, x + W - 90, Y); g.fillStyle = ['#2be36b', '#2be36b', '#ff5a36'][(p.menit[k] * 7 + k) % 3]; g.fillRect(x + W - 72, Y - 8, 34, 16); }); g.fillStyle = 'rgba(0,0,0,.42)'; for (let a = 0; a < W; a += 4) g.fillRect(x + a, y + 100, 1.4, H - 100); for (let b = 100; b < H; b += 4) g.fillRect(x, y + b, W, 1.4); }
    else { g.fillStyle = '#e9ebe8'; g.fillRect(x, y, W, H); g.fillStyle = '#0b6b41'; g.beginPath(); g.roundRect(x + 7, y + 7, W - 14, H - 14, 10); g.fill(); g.fillStyle = '#fff'; const [a, b] = p.arah; g.textAlign = 'left'; g.font = '700 62px Arial, sans-serif'; g.fillText(a, x + 118, y + (b ? 62 : H / 2), W - 250); if (b) g.fillText(b, x + 118, y + 141, W - 250); panah(x + 62, y + H / 2, 104, 0); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(x + W - 118, y + 26, 84, 58); g.textAlign = 'center'; g.font = '800 38px Arial, sans-serif'; g.fillText('TOL', x + W - 76, y + 57); }
    g.restore(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [t, (i, x, y) => [(i % 2 + x) / 2, 1 - ((i >> 1) + 1 - y) / baris]];
}

// gerbang: hasil cariGerbang; papan: [{x, y, z, dx, dz, lebar}] tempat portal arah di jalur utama
export function makeTol({ M, gerbang, papan, ground, tileOf, uDay }) {
  const out = [], m4 = new THREE.Matrix4(), UP = THREE.Object3D.DEFAULT_UP, q4 = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), p3 = new THREE.Vector3(), MAYA = new THREE.MeshBasicMaterial({ visible: false });
  const di = (g, u, v, h, sx = 1, putar = 0) => new THREE.Matrix4().compose(p3.set(g.x + g.dx * u - g.dz * v, g.y + h, g.z + g.dz * u + g.dx * v), q4.setFromAxisAngle(UP, Math.atan2(g.dx, g.dz) + putar), new THREE.Vector3(sx, 1, 1)); // u maju, v kanan
  const pasang = (nama, mat, { jarak, rinci = 160 } = {}) => { if (mat.length) for (const { geo, bahan, rinci: d } of M[nama]) { const m = new THREE.InstancedMesh(geo, bahanRakit(bahan, true), mat.length); mat.forEach((t, i) => m.setMatrixAt(i, t)); m.receiveShadow = true; if (!d) { m.castShadow = true; m.customDepthMaterial = bayangAmbruk; } m.userData.jarak = d ? rinci : jarak; m.computeBoundingSphere(); out.push(m); } };
  const isi = [], bidang = [], lengan = []; let urut = 0;
  const muka = (mat, i, y0, y1, led) => bidang.push([mat, i, y0, y1, led]);
  for (const g of gerbang) { g.y = ground(g.x, g.z); const n = g.n, tepi = n * LAJUR / 2, pulau = Array.from({ length: n + 1 }, (_, k) => k * LAJUR - tepi); // v tiap pulau, dari kiri
    pasang('tol_gardu', pulau.map(v => di(g, 0, v, 0)), { rinci: 130 }); pasang('tol_atap', pulau.slice(1).map(v => di(g, 1, v - LAJUR / 2, 0))); pasang('tol_ujung', [di(g, 1, tepi, 0), di(g, 1, -tepi, 0, 1, Math.PI)]);
    g.buka = pulau.slice(1).map((v, j) => { lengan.push({ g, j, p: di(g, 4.735, v - .5, 1.0), k: 0 }); return 0; });
    const u = -Math.min(30, g.s - 4), l = (g.lebar(g.s + u) + .75) / 6; const gp = di(g, u, 0, 0, l); pasang('tol_gantri', [gp], { rinci: 200 }); isi.push({ gerbang: true, nama: g.nama[0], tujuan: g.nama[3], menit: [6 + urut * 5 % 7, 14 + urut * 7 % 11, 27 + urut * 3 % 17] }); muka(gp, urut, .5, 1, 0); muka(gp, urut++, 0, .5, 1);
    // badan padat sederhana: pulau, gardu, mesin, tiang, atap
    const bx = (u0, u1, v0, v1, h0, h1) => new THREE.BoxGeometry(v1 - v0, h1 - h0, u1 - u0).translate(-(v0 + v1) / 2, (h0 + h1) / 2, (u0 + u1) / 2), B = [bx(-4.5, 6.6, -tepi - 1.1, tepi + 1.1, 5.4, 6.5), ...pulau.flatMap(v => [bx(-7, 7, v - .6, v + .6, 0, .24), bx(-6.7, -5.3, v - .45, v + .45, .2, 1.1), bx(1.35, 3.45, v - .5, v + .5, .2, 2.45), bx(-.35, .2, v - .54, v - .08, .2, 1.75), bx(-2.8, -2.4, v, v + .45, .2, 5.4), bx(3.8, 4.95, v - .5, v + .45, .2, 1.15), bx(3.8, 4.2, v, v + .45, .2, 5.4)])];
    const m = new THREE.Mesh(mergeGeometries(B).applyMatrix4(di(g, 0, 0, 0)), MAYA); m.geometry.computeBoundingSphere(); m.userData.padat = true; out.push(m); }
  const petak = new Map(); for (const p of papan) { const g = { ...p }, a = di(g, 0, 0, 0, p.lebar / 12); (petak.get(tileOf(p.x, p.z)) ?? petak.set(tileOf(p.x, p.z), []).get(tileOf(p.x, p.z))).push(a); isi.push({ arah: p.arah }); muka(a, urut++, 0, 1, 0); }
  for (const l of petak.values()) pasang('tol_gantri', l, { rinci: 200 });
  if (isi.length) { const [map, uv] = lukis(isi), mat = new THREE.MeshStandardMaterial({ map, roughness: .38 }); // papan: memantul di malam hari; bagian LED menyala terus
    mat.onBeforeCompile = sh => { sh.uniforms.uDay = uDay; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLed; varying float vLed;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLed = aLed;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDay; varying float vLed;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(.42 * (1. - smoothstep(.15, .5, uDay)), mix(1.1, 2.6, smoothstep(.2, .6, uDay)), vLed);'); };
    const P = [], U = [], N = [], A = [], I = [], v = new THREE.Vector3(), n = new THREE.Vector3(); for (const [m, i, y0, y1, led] of bidang) { const o = P.length / 3; n.set(0, 0, -1).transformDirection(m); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set(4.2 - a * 8.4, 5.8 + 2.4 * (y0 + (y1 - y0) * b), -.175).applyMatrix4(m); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); U.push(...uv(i, a, y0 + (y1 - y0) * b)); A.push(led); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setAttribute('aLed', new THREE.Float32BufferAttribute(A, 1)); G.setIndex(I); G.computeBoundingSphere(); const m = new THREE.Mesh(G, mat); m.receiveShadow = true; out.push(m); }
  // palang: lengan berputar naik saat mobil sudah membayar atau pemain datang
  const L = lengan.length ? M.tol_lengan.map(({ geo, bahan }) => { const m = new THREE.InstancedMesh(geo, bahanRakit(bahan, true), lengan.length); m.castShadow = true; m.customDepthMaterial = bayangAmbruk; out.push(m); return m; }) : [], tulis = () => { lengan.forEach((l, i) => { m4.makeRotationZ(l.k * 1.45).premultiply(l.p); for (const m of L) m.setMatrixAt(i, m4); }); for (const m of L) m.instanceMatrix.needsUpdate = true; };
  tulis(); for (const m of L) m.computeBoundingSphere();
  const update = (dt, cam, act = []) => { let ubah = false; for (const l of lengan) { const g = l.g; if (Math.hypot(g.x - cam.x, g.z - cam.z) > 260) continue;
    for (const a of act) if (!a.v || a.main) { const X = a.x - g.x, Z = a.z - g.z, u = X * g.dx + Z * g.dz, v = Z * g.dx - X * g.dz, j = Math.round((v + g.n * LAJUR / 2) / LAJUR - .5); if (j === l.j && u > -7 && u < 9 && Math.abs((a.y ?? g.y) - g.y) < 3) g.buka[j] = Math.max(g.buka[j], .6); }
    g.buka[l.j] = Math.max(0, g.buka[l.j] - dt); const k = Math.max(0, Math.min(1, l.k + (g.buka[l.j] > 0 ? dt * 1.8 : -dt * 1.2))); if (k !== l.k) { l.k = k; ubah = true; } } if (ubah) tulis(); };
  // lampu di langit-langit atap gerbang ikut menjadi lampu sungguhan di dekat pemain (susunannya sama dengan lampuDekat di roads.js)
  const lampu = (calon, x, z) => { for (const g of gerbang) if (Math.hypot(g.x - x, g.z - z) < 150) for (let j = 0; j < g.n; j++) { const v = (j + .5) * LAJUR - g.n * LAJUR / 2; calon.push([g.x + g.dx - g.dz * v, g.y + 5.2, g.z + g.dz + g.dx * v, g.dx, 0, g.dz, 0, 230, 235, 240, .35, 22]); } };
  return { out, update, gerbang, lampu };
}

// sambungkan gerbang ke lalu lintas: mobil berhenti sebentar di mesin, lalu palangnya naik (dibaca traffic.js)
export function pasangTol(gerbang, net, stops) {
  for (const g of gerbang) { let best = null, bd = 6; net.roads.forEach((r, id) => { if (r.k !== 0 || r.id0 !== g.i) return; for (let k = 0; k + 3 < r.p.length; k += 2) { const ex = r.p[k + 2] - r.p[k], ez = r.p[k + 3] - r.p[k + 1], l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((g.x - r.p[k]) * ex + (g.z - r.p[k + 1]) * ez) / l2)), d = Math.hypot(r.p[k] + ex * t - g.x, r.p[k + 1] + ez * t - g.z); if (d < bd) { bd = d; best = [id, r.cum[k / 2] + Math.sqrt(l2) * t]; } } });
    if (!best) continue; const [id, s] = best; net.roads[id].tol = { s, n: g.n }; (stops.get(id) ?? stops.set(id, []).get(id)).push({ s: s + 1.5, tol: g }); g.id = id; }
}
// letak menyamping (+ = kiri) di sekitar gerbang: mobil menyebar ke lajur gerbang
export const lajurTol = (T, s, asal, seed, lane) => { const k = s01((36 - Math.abs(s - T.s)) / 20); return k ? asal + ((T.n - 1) / 2 - jalurTol(T.n, seed, lane)) * LAJUR * k - asal * k : asal; };
export const jalurTol = (n, seed, lane) => (seed + lane) % n;
