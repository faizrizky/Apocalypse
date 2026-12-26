// JPO sampai ke tanah: ruas OSM yang menyeberangi jalan besar ditinggikan, cabang pendeknya setinggi itu juga, lalu jalur pejalan kaki yang menyambung di ujungnya menjadi tangga.
import { nk } from './layang.js';
export const TINGGI = 5.4, PANJANG = 10.6, BORDES = 1.55; // tinggi lantai JPO, panjang mendatar tangganya, dan setengah sisi bordes di simpang (m)

// tinggi di jarak a: rata selebar bordes di kepala tangga, lalu turun lurus
export const turunTangga = (len, a, atas = BORDES) => TINGGI * Math.min(1, Math.max(0, (len - a) / (len - atas)));

// data OSM yang tidak bisa dibangun apa adanya, dibetulkan di tempat sebelum jalan dibuat: JPO yang digambar bolak-balik berimpit (kaki pendeknya dilipat ke titik baliknya), dan JPO Palmerah yang menyerempet dinding stasiunnya
const GESER = [[-3360.75, 2697, -.6, 1.3], [-3347.5, 2704, -.6, 1.3]]; // [x, z, geser x, geser z] dalam meter data
export function betulkanJpo(RK, m) { let n = 0;
  for (let i = 0; i < RK.k.length; i++) { if (RK.k[i] !== 7 || !(RK.y[i] > 0)) continue; const a = RK.o[i], b = RK.o[i + 1], P = j => [RK.c[j] / m, RK.c[j + 1] / m], isi = (j, x, z) => { RK.c[j] = Math.round(x * m); RK.c[j + 1] = Math.round(z * m); n++; };
    for (let j = a; j < b; j += 2) for (const [x, z, dx, dz] of GESER) if (Math.hypot(P(j)[0] - x, P(j)[1] - z) < .5) isi(j, x + dx, z + dz);
    if (b - a !== 8) continue; const [p, q, r, s] = [0, 2, 4, 6].map(k => P(a + k)), l1 = Math.hypot(q[0] - p[0], q[1] - p[1]), l2 = Math.hypot(s[0] - r[0], s[1] - r[1]); if (Math.hypot(r[0] - q[0], r[1] - q[1]) > 3 || l1 < 15 || l2 < l1 || ((q[0] - p[0]) * (s[0] - r[0]) + (q[1] - p[1]) * (s[1] - r[1])) / l1 / l2 > -.95) continue;
    const ux = (r[0] - s[0]) / l2, uz = (r[1] - s[1]) / l2; isi(a, r[0] + ux * 1.2, r[1] + uz * 1.2); isi(a + 2, r[0] + ux * .6, r[1] + uz * .6); }
  return n; }

// m: satuan data per meter. tetap(i): ruas yang modelnya dibuat di tempat lain. bebas(x, z): di luar aspal, halte, dan gedung (satuan meter data). layang: simpul yang menempel ke jembatan mobil -> tingginya
export function susunJpo(RK, m, { tetap = () => false, bebas = () => true, layang } = {}) {
  const besar = new Set(), kb = (x, z) => Math.floor(x / 20) * 65536 + Math.floor(z / 20), R = new Map(), simpul = new Map();
  const ruas = i => { const p = []; for (let j = RK.o[i], a = 0; j < RK.o[i + 1]; j += 2) { const x = RK.c[j] / m, z = RK.c[j + 1] / m; if (p.length) a += Math.hypot(x - p.at(-1)[0], z - p.at(-1)[1]); p.push([x, z, a, nk(RK.c[j], RK.c[j + 1])]); } return p; };
  const susur = (p, s, f) => p.some((q, k) => { if (!k) return f(q[0], q[1], 0); const o = p[k - 1], n = Math.max(1, Math.ceil((q[2] - o[2]) / s)); for (let t = 1; t <= n; t++) if (f(o[0] + (q[0] - o[0]) * t / n, o[1] + (q[1] - o[1]) * t / n, o[2] + (q[2] - o[2]) * t / n)) return true; return false; });
  for (let i = 0; i < RK.k.length; i++) { if (RK.k[i] <= 4 || RK.k[i] === 8) susur(ruas(i), 12, (x, z) => { besar.add(kb(x, z)); }); else if (RK.k[i] === 7 && !RK.tutup?.has(i)) { const p = ruas(i); R.set(i, p); p.forEach((q, k) => (simpul.get(q[3]) ?? simpul.set(q[3], []).get(q[3])).push([i, k])); } }
  const tinggi = new Set(), pendek = new Set(), diam = new Set(); for (const [i, p] of R) if (RK.y[i] > 0) (tetap(i) ? diam : p.at(-1)[2] >= 26 && susur(p, 8, (x, z) => besar.has(kb(x, z))) ? tinggi : pendek).add(i);
  const atasnya = n => simpul.get(n).flatMap(([j, k]) => RK.y[j] > 0 ? [-1, 1].map(s => [R.get(j)[k], R.get(j)[k + s]]).filter(e => e[1]).map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }) : []); // arah semua ruas layang di simpul
  // satu tangga dari simpul lewat rusuk (ruas i, titik k ke arah s): mengikuti jalur di tanah yang paling lurus sampai cukup panjang
  const turun = (i, k, s) => { let p = R.get(i); const P0 = p[k][3], P = [[p[k][0], p[k][1], 0]], lewat = new Set([P0]);
    while (P.at(-1)[2] < PANJANG) { const a = p[k], b = p[k + s]; if (!b || lewat.has(b[3])) { let baik = null; const o = P.at(-2), l = o && Math.hypot(a[0] - o[0], a[1] - o[1]); if (!o) return null; for (const [j, q] of simpul.get(a[3])) for (const t of [1, -1]) { const c = R.get(j)[q + t]; if (!c || RK.y[j] > 0 || lewat.has(c[3])) continue; const n = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, g = ((c[0] - a[0]) * (a[0] - o[0]) + (c[1] - a[1]) * (a[1] - o[1])) / n / l; if (!baik || g > baik[0]) baik = [g, j, q, t]; } if (!baik || baik[0] < -.2) break; [, i, k, s] = baik; p = R.get(i); continue; }
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), sisa = PANJANG - P.at(-1)[2], t = Math.min(1, sisa / (l || 1)); P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, P.at(-1)[2] + l * t]); lewat.add(b[3]); k += s; }
    // dipasang lurus dari bordes ke arah ruas terpanjangnya: tikungan rapat di data membuat pagar tangganya saling memotong
    if (P.at(-1)[2] < 7.6) return null; const [x, z] = P[0], sisi = P.slice(1).map((q, j) => [q[2] - P[j][2], q[0] - P[j][0], q[1] - P[j][1]]).filter(e => e[0] > 1.5).sort((p, q) => q[0] - p[0]);
    const A = atasnya(P0), arah = sisi.flatMap(([l, dx, dz]) => { const u = [dx / l, dz / l], kena = A.find(([ax, az]) => ax * u[0] + az * u[1] > .6); if (!kena) return [u]; const s = Math.sign(kena[0] * u[1] - kena[1] * u[0]) || 1; return [[-kena[1] * s, kena[0] * s]]; }); // terlalu rapat dengan lengan JPO: diputar tegak lurus lengan itu
    for (const [ux, uz] of arah) { const S = [[x, z, 0], [x + ux * PANJANG, z + uz * PANJANG, PANJANG]]; if (!A.some(([ax, az]) => ax * ux + az * uz > .6) && !susur(S, 1, (x, z, a) => a > BORDES && a < PANJANG * .85 && !bebas(x, z))) return S; } return null; };
  const belok = (a, b, c) => ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]) || 1);
  const tangga = [], dicoba = new Map(), turunDari = n => { if (dicoba.has(n)) return dicoba.get(n); const L = []; for (const [i, k] of simpul.get(n)) if (!(RK.y[i] > 0)) for (const s of [1, -1]) if (R.get(i)[k + s]) { const P = turun(i, k, s); if (P && !L.some(q => (q[1][0] - q[0][0]) * (P[1][0] - P[0][0]) + (q[1][1] - q[0][1]) * (P[1][1] - P[0][1]) > .9 * q[1][2] * P[1][2])) L.push(P); } dicoba.set(n, L); return L; };
  // JPO yang berbelok tepat sebelum ujungnya: ekornya terlalu pendek untuk landai, jadi dari ujung itu dipasang tangga lurus
  const ekor = (p, awal) => { const q = awal ? p : [...p].reverse(), n = q.length; if (n < 3) return false; const k = q.findIndex((e, k) => k && k < n - 1 && belok(q[k - 1], e, q[k + 1]) < .85); if (k < 0) return false; const a = q[0], b = q[1], l = Math.hypot(a[0] - b[0], a[1] - b[1]), d = Math.abs(q[k][2] - a[2]); if (d > 8) return false;
    const S = [[a[0], a[1], 0], [a[0] + (a[0] - b[0]) / l * PANJANG, a[1] + (a[1] - b[1]) / l * PANJANG, PANJANG]]; if (susur(S, 1, (x, z, t) => t > BORDES && t < PANJANG * .85 && !bebas(x, z))) return false; tangga.push({ P: S, n: a[3] }); return true; };
  // tiap ujung JPO: lewat cabang pendeknya harus ada jalan turun atau JPO lain; kalau tidak ada, JPO-nya sendiri yang turun di ujung itu
  const datar = new Set(), ujung = new Map(), naik = new Set(); for (const i of tinggi) { const p = R.get(i), H = [p[0][3], p.at(-1)[3]].map(n => { if (layang?.get(n) !== undefined) return layang.get(n); const Q = [n], lihat = new Set(Q), C = new Set(); let ada = false; while (Q.length) { const q = Q.pop(); if (turunDari(q).length) ada = true; for (const [j] of simpul.get(q)) { if (j !== i && (tinggi.has(j) || diam.has(j))) ada = true; if (pendek.has(j)) { C.add(j); for (const v of R.get(j)) if (!lihat.has(v[3])) { lihat.add(v[3]); Q.push(v[3]); } } } } if (!ada && !ekor(p, n === p[0][3])) return undefined; for (const j of C) datar.add(j); for (const v of lihat) naik.add(v); return TINGGI; }); ujung.set(i, H); p.slice(1, -1).forEach(q => naik.add(q[3])); }
  for (const n of naik) for (const P of turunDari(n)) tangga.push({ P, n });
  // simpang di atas: arah semua lengannya, supaya pagar dibuka hanya di tempat orang lewat
  const lengan = new Map(), tambah = (n, a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; (lengan.get(n) ?? lengan.set(n, { x: a[0], z: a[1], L: [] }).get(n)).L.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l, w]); };
  for (const i of [...tinggi, ...datar]) R.get(i).forEach((q, k, p) => { if (naik.has(q[3])) for (const s of [-1, 1]) if (p[k + s]) tambah(q[3], q, p[k + s], 1.5); }); for (const { P, n } of tangga) tambah(n, P[0], P[1], 1.1);
  const bordes = new Map(); for (const [n, s] of lengan) { if (s.L.length < 2 || (s.L.length === 2 && s.L[0][0] * s.L[1][0] + s.L[0][1] * s.L[1][1] < -.85)) continue; const [ax, az] = s.L[0], buka = new Set(); for (const [x, z] of s.L) { const u = x * ax + z * az, v = -x * az + z * ax; if (Math.abs(u) > .42) buka.add(u > 0 ? 0 : 2); if (Math.abs(v) > .42) buka.add(v > 0 ? 1 : 3); } bordes.set(n, { x: s.x, z: s.z, ax, az, tutup: [0, 1, 2, 3].filter(k => !buka.has(k)) }); }
  // sisi bordes yang ternyata dilewati jalur dari simpul lain (dua simpang berdekatan) tetap terbuka
  const lewat = new Map(), kl = (x, z) => Math.floor(x / 4) * 65536 + Math.floor(z / 4), catat = (x, z) => { const k = kl(x, z); (lewat.get(k) ?? lewat.set(k, []).get(k)).push(x, z); }; for (const i of [...tinggi, ...datar]) susur(R.get(i), .5, catat); for (const { P } of tangga) susur(P, .5, (x, z, a) => { if (a < 3) catat(x, z); });
  const adaJalur = (x, z) => [-1, 0, 1].some(a => [-1, 0, 1].some(b => { const l = lewat.get(kl(x + a * 4, z + b * 4)) ?? []; for (let j = 0; j < l.length; j += 2) if (Math.hypot(l[j] - x, l[j + 1] - z) < .8) return true; return false; }));
  for (const b of bordes.values()) b.tutup = b.tutup.filter(k => { const [u, v] = [[1, 0], [0, 1], [-1, 0], [0, -1]][k]; return !adaJalur(b.x + (b.ax * u - b.az * v) * BORDES, b.z + (b.az * u + b.ax * v) * BORDES); });
  // tangga dari titik yang menempel di bordes (potongan ruas sependek 0,3 m di data): dimulai dari tengah bordesnya
  for (const t of tangga) if (!bordes.has(t.n)) for (const [n, b] of bordes) { const dx = b.x - t.P[0][0], dz = b.z - t.P[0][1]; if (Math.hypot(dx, dz) < BORDES) { t.P = t.P.map(([x, z, a]) => [x + dx, z + dz, a]); t.n = n; break; } }
  return { tinggi, datar, ujung, tangga, bordes, ruas: i => R.get(i) };
}
