// Jalur dan stasiun KRL, LRT Jabodebek, dan MRT Jakarta dari OpenStreetMap (ODbL) -> assets/city/kereta.json.gz
// Pakai: node scripts/osm-kereta.mjs <osm-kereta.json> <city.json.gz> <keluaran.json.gz>
// Satuan: meter nyata dari titik asal peta (timur, selatan, tinggi di atas tanah), dibulatkan 0,1 m.
import fs from 'fs'; import zlib from 'zlib';
const [osm, cityFile, out] = process.argv.slice(2), E = JSON.parse(fs.readFileSync(osm)).elements, slab = JSON.parse(zlib.gunzipSync(fs.readFileSync(cityFile))).slab.map(v => v / 2);
const pr = g => [(g.lon - 106.82752125) * 110672.318, (-6.1836195 - g.lat) * 110574], inside = ([x, z]) => x > slab[0] && x < slab[2] && z > slab[1] && z < slab[3];
const HIGH = { krl: 9, lrt: 14, mrt: 13 }, SLOPE = { krl: .025, lrt: .05, mrt: .035 }, STEP = 8;
const ways = [], bawah = [];
for (const e of E) {
  const t = e.tags ?? {}; if (e.type !== 'way' || !e.geometry || !/^(rail|light_rail|subway)$/.test(t.railway)) continue;
  const sys = t.railway === 'rail' ? 'krl' : t.railway === 'subway' ? 'mrt' : /Jabodebek/.test(t.name ?? '') || !t.name ? 'lrt' : null; if (!sys) continue;
  if (sys === 'mrt' && t.tunnel) { if (!t.service) bawah.push(e.geometry.filter(Boolean).map(pr)); continue; } // bawah tanah: sumbunya saja, dibangun bawah.js
  const l = parseFloat(t.layer) || 0, up = !t.bridge ? 0 : sys !== 'krl' ? HIGH[sys] : l >= 2 || /Bogor/.test(t.name ?? '') ? HIGH.krl : 0;
  ways.push({ sys, main: !t.service, up, p: e.geometry.filter(Boolean).map(pr) });
}
// sambung ruas yang bertemu di ujung, pilih lanjutan yang paling lurus
const ends = new Map(), key = p => p.map(v => v.toFixed(1)).join(); ways.forEach((w, i) => { for (const e of [0, 1]) { const k = key(e ? w.p.at(-1) : w.p[0]); (ends.get(k) ?? ends.set(k, []).get(k)).push([i, e]); } });
const dir = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l]; }, used = new Set(), chains = [];
const grow = c => { for (;;) { const a = c.at(-1), d = dir(c.at(-2), a); let best = null, bs = .9; for (const [i, e] of ends.get(key(a)) ?? []) { if (used.has(i) || ways[i].sys !== c.sys || ways[i].main !== c.main) continue; const q = e ? ways[i].p.slice().reverse() : ways[i].p, u = dir(q[0], q[1]), s = u[0] * d[0] + u[1] * d[1]; if (s > bs) { bs = s; best = [i, q]; } } if (!best) return; used.add(best[0]); for (const p of best[1].slice(1)) { c.push(p); c.h.push(ways[best[0]].up); } } };
ways.map((w, i) => [w, i]).sort((a, b) => b[0].p.length - a[0].p.length).forEach(([w, i]) => { if (used.has(i)) return; used.add(i); const c = w.p.slice(); c.sys = w.sys; c.main = w.main; c.h = c.map(() => w.up); grow(c); c.reverse(); c.h.reverse(); grow(c); chains.push(c); });

const res = [];
for (const c of chains) {
  const cum = [0]; for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); const L = cum.at(-1), n = Math.max(1, Math.round(L / STEP)); if (L < 12) continue;
  let P = [], k = 0; for (let i = 0; i <= n; i++) { const s = L * i / n; while (k < cum.length - 2 && cum[k + 1] < s) k++; const t = (s - cum[k]) / (cum[k + 1] - cum[k] || 1); P.push([c[k][0] + (c[k + 1][0] - c[k][0]) * t, c[k][1] + (c[k + 1][1] - c[k][1]) * t, c.h[k] && c.h[k + 1] ? Math.max(c.h[k], c.h[k + 1]) : 0]); }
  for (let r = 0; r < 3; r++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4, p[2]] : p); // patahan titik OSM dihaluskan
  const st = L / n * SLOPE[c.sys]; for (let i = 1; i < P.length; i++) P[i][2] = Math.max(P[i][2], P[i - 1][2] - st); for (let i = P.length - 2; i >= 0; i--) P[i][2] = Math.max(P[i][2], P[i + 1][2] - st);
  for (let r = 0; r < 12; r++) { const h = P.map(p => p[2]); for (let i = 1; i < P.length - 1; i++) P[i][2] = (h[i - 1] + 2 * h[i] + h[i + 1]) / 4; }
  let cur = []; const flush = () => { if (cur.length > 2) res.push({ s: c.sys, m: +c.main, p: cur.flat().map(v => Math.round(v * 10) / 10) }); cur = []; }; for (const p of P) inside(p) ? cur.push(p) : flush(); flush();
}
const tag = e => e.tags ?? {}, stations = [], gate = [], cross = [];
// arah mulut pintu MRT bawah tanah, derajat dari utara, menurut tangga dan jalan setapak di titik pintunya (OSM) dan Street View Mei 2025. Pintu tanpa arah tidak dibangun: stasiunnya layang
const MULUT = { 10121357647: 191, 10121357645: 13, 10121357644: 9, 5909160193: 192, 5909160192: 9, 11871166078: 180, 11871166079: 90, 13456511728: 180, 13724394468: 180, 13456511730: 0, 11871166077: 0, 10121357652: 205, 9676624767: 18, 10121357650: 205, 10121357648: 194, 10121357657: 230, 10121357653: 48, 10121357656: 230, 10121357663: 239, 10121357658: 236, 10121357662: 237, 10121357661: 50, 10121357638: 231, 10121357641: 53, 4908434444: 232, 10121357642: 52 };
for (const e of E) { if (e.type !== 'node') continue; const p = pr(e), t = tag(e); if (!inside(p)) continue; const at = p.map(v => Math.round(v * 10) / 10);
  if (/station|halt/.test(t.railway) && t.name && !/Gudang/.test(t.name)) stations.push({ n: t.name, s: t.station === 'subway' ? 'mrt' : t.station === 'light_rail' ? 'lrt' : 'krl', p: at });
  else if (t.railway === 'subway_entrance') gate.push(e.id in MULUT ? [...at, MULUT[e.id]] : at); else if (t.railway === 'level_crossing') cross.push(at); }
// sumbu terowongan MRT: tengah-tengah dua rel, dari Bundaran HI ke selatan, tiap 8 m
const rel = []; for (const w of bawah.sort((a, b) => b.length - a.length)) { const r = rel.find(r => [[r[0], w.at(-1)], [r.at(-1), w[0]], [r[0], w[0]], [r.at(-1), w.at(-1)]].some(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 2)); if (!r) { rel.push(w.slice()); continue; } const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); if (d(r.at(-1), w[0]) < 2) r.push(...w.slice(1)); else if (d(r.at(-1), w.at(-1)) < 2) r.push(...w.slice(0, -1).reverse()); else if (d(r[0], w.at(-1)) < 2) r.unshift(...w.slice(0, -1)); else r.unshift(...w.slice(1).reverse()); }
for (const r of rel) if (r[0][1] > r.at(-1)[1]) r.reverse(); // utara dulu
const rapat = r => { const o = []; for (let i = 0; i + 1 < r.length; i++) { const l = Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]), n = Math.max(1, Math.round(l / 8)); for (let k = 0; k < n; k++) o.push([r[i][0] + (r[i + 1][0] - r[i][0]) * k / n, r[i][1] + (r[i + 1][1] - r[i][1]) * k / n]); } o.push(r.at(-1)); return o; }, [ra, rb] = rel.sort((a, b) => b.length - a.length).map(rapat);
const sumbu = ra.map(p => { let b = null, bd = 1e9; for (const q of rb) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = q; } } return bd < 60 ? [(p[0] + b[0]) / 2, (p[1] + b[1]) / 2] : p; }).filter(inside);
if (res.length < 20 || stations.length < 15) throw new Error('data kereta tidak lengkap');
fs.writeFileSync(out, zlib.gzipSync(JSON.stringify({ src: 'OpenStreetMap contributors (ODbL)', chains: res, stations, gate, cross, bawah: sumbu.flat().map(v => Math.round(v * 10) / 10) }), { level: 9 }));
for (const s of ['krl', 'lrt', 'mrt']) { const l = res.filter(r => r.s === s && r.m), len = l.map(r => { let a = 0; for (let i = 3; i < r.p.length; i += 3) a += Math.hypot(r.p[i] - r.p[i - 3], r.p[i + 1] - r.p[i - 2]); return Math.round(a); }).sort((a, b) => b - a); console.log(s, 'utama', l.length, len.slice(0, 12).join(' '), '| langsir', res.filter(r => r.s === s && !r.m).length); }
console.log(stations.map(s => `${s.s}:${s.n}`).join(', '), '| pintu MRT', gate.length, '| perlintasan', cross.length, '|', fs.statSync(out).size);
