// Mengubah ekstrak peta Jakarta Pusat (data OpenStreetMap, ODbL; ekstrak: github.com/alexandephilia/JakSim, MIT) menjadi file ringkas untuk game.
// Pakai: [WIN=x0,z0,x1,z1] node scripts/build-city.mjs <jakpus.json.gz> <jakarta-dem.json> [keluaran=assets/city/city.json.gz]
// WIN = jendela permainan dalam meter data (bawaan: seluruh irisan DEM); elevasi tetap diambil dari irisan penuh.
// Hanya geometri yang diambil (denah gedung, tinggi, jalan, sungai, taman, pohon, elevasi); penyajian ada di city.js.
import fs from 'fs'; import zlib from 'zlib';
const [src, demFile, out = 'assets/city/city.json.gz'] = process.argv.slice(2);
const all = JSON.parse(zlib.gunzipSync(fs.readFileSync(src))), dem = JSON.parse(fs.readFileSync(demFile));
const WIN = process.env.WIN ? process.env.WIN.split(',').map(Number) : dem.slab, [X0, Z0, X1, Z1] = WIN, inside = (x, z) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1;
const U = 2; // satuan koordinat keluaran: 0,5 m (bilangan bulat, ±8900 muat dalam JSON dengan ringkas)
const q = v => Math.round(v * U);

// Douglas-Peucker pada cincin tertutup
const dp = (pts, eps) => {
  if (pts.length <= 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let worst = 0, at = -1;
    const [ax, az] = pts[a], [bx, bz] = pts[b], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / len; if (d > worst) { worst = d; at = i; } }
    if (worst > eps && at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
};
const ring = flat => { const p = []; for (let i = 0; i + 1 < flat.length; i += 2) p.push([flat[i], flat[i + 1]]); if (p.length > 1 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1]) p.pop(); return p; };
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; s += x1 * z2 - x2 * z1; } return s / 2; };
const centre = p => [p.reduce((a, c) => a + c[0], 0) / p.length, p.reduce((a, c) => a + c[1], 0) / p.length];

const TYPES = {}; const typeId = t => (TYPES[t ?? ''] ??= Object.keys(TYPES).length);
// gedung: h tinggi (m), t jenis, c = koordinat [x,z,...] satuan 0,5 m, o = awal tiap cincin di c
const B = { h: [], t: [], o: [0], c: [], lv: [] }, names = [], domes = [];
for (const e of all) {
  if (e.k !== 'b') continue;
  let p = ring(e.r[0]); if (p.length < 3) continue;
  const [cx, cz] = centre(p); if (!inside(cx, cz)) continue;
  p = dp(p, 0.7); if (p.length < 3) continue;
  if (area(p) < 0) p.reverse(); // berlawanan jarum jam
  if (Math.abs(area(p)) < 6) continue; // gubuk kecil tidak perlu
  const i = B.h.length;
  B.h.push(Math.round((e.h || 3.5) * 2) / 2); B.t.push(typeId(e.t)); B.lv.push(e.lv ?? 0);
  for (const [x, z] of p) B.c.push(q(x), q(z));
  B.o.push(B.c.length);
  if (e.n && (e.h >= 90 || e.dome || e.mon || /Monumen|Masjid Istiqlal|Katedral|Stasiun|Stadion|Plaza|Mall|Tower|Hotel|DPR|MPR/i.test(e.n))) names.push([i, e.n]);
  if (e.dome) domes.push([i, q(e.dome[0]), q(e.dome[1]), Math.round(e.dome[2] * 2) / 2]);
}
const clip = flat => { let any = false; for (let i = 0; i < flat.length; i += 2) if (inside(flat[i], flat[i + 1])) { any = true; break; } return any; };
const polyline = (flat, eps = 1.2) => { const p = ring(flat); return dp(p, eps).flatMap(([x, z]) => [q(x), q(z)]); };
const ROAD = { motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4, residential: 5, service: 6, living_street: 6, footway: 7, pedestrian: 7, path: 7, cycleway: 7, steps: 7 };
const R = { k: [], w: [], y: [], o: [0], c: [] };
for (const e of all) {
  if (e.k !== 'r' || !clip(e.p)) continue;
  const pl = polyline(e.p, 1); if (pl.length < 4) continue;
  R.k.push(ROAD[e.c] ?? 5); R.w.push(Math.round(e.w * 2) / 2); R.y.push(e.y ?? 0); for (const v of pl) R.c.push(v); R.o.push(R.c.length);
}
const W = { w: [], o: [0], c: [] }; // sungai/kanal
for (const e of all) if (e.k === 'w' && clip(e.p)) { const pl = polyline(e.p, 2); W.w.push(e.w); for (const v of pl) W.c.push(v); W.o.push(W.c.length); }
const L = { o: [0], c: [] }; // rel
for (const e of all) if (e.k === 'l' && clip(e.p)) { const pl = polyline(e.p, 2); for (const v of pl) L.c.push(v); L.o.push(L.c.length); }
const AREA = { pk: 0, gr: 0, pa: 0, fo: 0, gd: 0, sc: 1, wa: 2, pi: 3, rg: 0, pv: 3, pf: 0, pl: 3 }; // 0 hijau, 1 lapangan, 2 air, 3 lainnya (plaza)
const A = { t: [], o: [0], c: [] };
for (const e of all) {
  if (e.k !== 'a') continue; const p = ring(e.r[0]); if (p.length < 3) continue; const [cx, cz] = centre(p); if (!inside(cx, cz)) continue;
  const s = dp(p, 1.5); if (s.length < 3) continue; if (area(s) < 0) s.reverse();
  A.t.push(AREA[e.t] ?? 3); for (const [x, z] of s) A.c.push(q(x), q(z)); A.o.push(A.c.length);
}
const T = []; const tr = all.find(e => e.k === 'trees');
for (let i = 0; i + 3 < tr.d.length; i += 4) if (inside(tr.d[i], tr.d[i + 1])) T.push(q(tr.d[i]), q(tr.d[i + 1]), tr.d[i + 2]);
// lapisan tambahan: tata guna lahan, zebra cross, halte, air mancur, pagar/tembok, lampu lalu lintas
const LU = { o: [0], t: [], c: [] };
for (const e of all.find(e => e.k === 'lu')?.d ?? []) { const p = ring(e.r); if (p.length < 3) continue; const [cx, cz] = centre(p); if (!inside(cx, cz)) continue; const sp = dp(p, 2); if (sp.length < 3) continue; LU.t.push(e.t); for (const [x, z] of sp) LU.c.push(q(x), q(z)); LU.o.push(LU.c.length); }
const XW = { o: [0], c: [] };
for (const pl of all.find(e => e.k === 'xw')?.d ?? []) { const f = pl.flat(); if (!clip(f)) continue; for (const v of polyline(f, 0.5)) XW.c.push(v); XW.o.push(XW.c.length); }
const STOP = (all.find(e => e.k === 'stop')?.d ?? []).filter(a => inside(a[0], a[1])).map(a => [q(a[0]), q(a[1])]).flat();
const FOUNT = (all.find(e => e.k === 'fount')?.n ?? []).filter(a => inside(a[0], a[1])).map(a => [q(a[0]), q(a[1])]).flat();
const BAR = { k: [], h: [], o: [0], c: [] }; const BK = { fence: 0, wall: 1, retaining_wall: 2, hedge: 3 };
for (const b of all.find(e => e.k === 'bar')?.d ?? []) { if (!clip(b.p)) continue; BAR.k.push(BK[b.k] ?? 0); BAR.h.push(b.h ?? 0); for (const v of polyline(b.p, 0.6)) BAR.c.push(v); BAR.o.push(BAR.c.length); }
const SIG = []; { const sg = all.find(e => e.k === 'sig')?.d ?? []; for (let i = 0; i + 1 < sg.length; i += 2) if (inside(sg[i], sg[i + 1])) SIG.push(q(sg[i]), q(sg[i + 1])); }
const art = all.find(e => e.k === 'art')?.d.filter(a => inside(a[0], a[1])).map(a => [q(a[0]), q(a[1]), a[2]]) ?? [];
const data = { v: 1, u: U, slab: WIN, src: 'OpenStreetMap contributors, ODbL (ekstrak Overpass); geometri dari github.com/alexandephilia/JakSim (MIT)', types: Object.keys(TYPES), dem: { slab: dem.slab, w: dem.w, h: dem.h, elevDm: dem.elevDm, minASL: dem.minASL, monasASL: dem.monasASL }, b: B, names, domes, r: R, w: W, l: L, a: A, trees: T, art, lu: LU, xw: XW, stop: STOP, fount: FOUNT, bar: BAR, sig: SIG };
const json = JSON.stringify(data); fs.writeFileSync(out, zlib.gzipSync(json, { level: 9 }));
console.log(`lahan ${LU.t.length}, zebra ${XW.o.length - 1}, halte ${STOP.length / 2}, air mancur ${FOUNT.length / 2}, pagar ${BAR.k.length}, lampu ${SIG.length / 2}; gedung ${B.h.length}, jalan ${R.k.length}, sungai ${W.w.length}, rel ${L.o.length - 1}, area ${A.t.length}, pohon ${T.length / 3}; JSON ${(json.length / 1e6).toFixed(2)} MB -> ${(fs.statSync(out).size / 1e6).toFixed(2)} MB gz`);
