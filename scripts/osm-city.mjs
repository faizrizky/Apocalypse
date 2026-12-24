// Membangun seluruh peta kota dari OpenStreetMap (ODbL) dan tinggi gedung Google Open Buildings 2.5D (CC BY 4.0). Menggantikan build-city.mjs dan extend-city.mjs.
// Pakai: node scripts/osm-city.mjs <city-lama.json.gz> <city-baru.json.gz> <tinggi.bin> <osm1.json> [osm2.json ...]
// Dari berkas lama hanya elevasi (dem), daftar jenis, dan bingkai peta yang dipakai. Satuan koordinat: 2 x meter nyata x U dari titik asal, x ke timur, z ke selatan.
import fs from 'fs'; import zlib from 'zlib';
const [inFile, outFile, demFile, ...osmFiles] = process.argv.slice(2);
const old = JSON.parse(zlib.gunzipSync(fs.readFileSync(inFile)));
const LON0 = 106.82752125, LAT0 = -6.1836195, MX = 110672.318, MY = 110574, U = old.u;
const pr = g => [2 * (g.lon - LON0) * MX, 2 * (LAT0 - g.lat) * MY], q = v => Math.round(v * U);
const SLAB = [old.slab[0], Math.min(old.slab[1], -12050), old.slab[2], old.slab[3]], [X0, Z0, X1, Z1] = SLAB, inside = ([x, z]) => x >= X0 && x <= X1 && z >= Z0 && z <= Z1;
const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const num = v => { const f = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(f) ? f : 0; };
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % p.length]; s += a * d - c * b; } return s / 2; };
const centre = p => [p.reduce((a, c) => a + c[0], 0) / p.length, p.reduce((a, c) => a + c[1], 0) / p.length];
const closed = p => p.length > 3 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.5;
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const dp = (pts, eps) => { if (pts.length <= 4) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let w = 0, at = -1; const [ax, az] = pts[a], [bx, bz] = pts[b], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1e-9; for (let i = a + 1; i < b; i++) { const e = l < .5 ? Math.hypot(pts[i][0] - ax, pts[i][1] - az) : Math.abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / l; /* cincin tertutup: ujungnya berimpit */ if (e > w) { w = e; at = i; } } if (w > eps) { keep[at] = 1; st.push([a, at], [at, b]); } }
  return pts.filter((_, i) => keep[i]); };
const joinRing = ways => { const segs = ways.map(w => w.slice()); let ring = segs.shift(), guard = 0;
  while (segs.length && guard++ < 300 && !closed(ring)) { const e = ring.at(-1); let f = -1, rev = false; for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (Math.hypot(s[0][0] - e[0], s[0][1] - e[1]) < .1) { f = i; break; } if (Math.hypot(s.at(-1)[0] - e[0], s.at(-1)[1] - e[1]) < .1) { f = i; rev = true; break; } } if (f < 0) break; const s = segs.splice(f, 1)[0]; ring = ring.concat((rev ? s.reverse() : s).slice(1)); }
  return closed(ring) ? ring : null; };
const runs = pts => { const out = []; let cur = []; for (const p of pts) { if (inside(p)) cur.push(p); else { if (cur.length > 1) out.push(cur); cur = []; } } if (cur.length > 1) out.push(cur); return out; };

// ---- tinggi terukur (raster 2 m, UTM 48S) ----
const raw = fs.readFileSync(demFile), nl = raw.indexOf(10), HD = JSON.parse(raw.subarray(0, nl)), HR = raw.subarray(nl + 1);
const utm = (lat, lon) => { const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), ep = e2 / (1 - e2), r = Math.PI / 180, p = lat * r, s = Math.sin(p), c = Math.cos(p), t = Math.tan(p), N = a / Math.sqrt(1 - e2 * s * s), T = t * t, C = ep * c * c, A = c * (lon - 105) * r;
  const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32) * Math.sin(2 * p) + (15 * e2 ** 2 / 256) * Math.sin(4 * p)); return [500000 + .9996 * N * (A + (1 - T + C) * A ** 3 / 6), 1e7 + .9996 * (M + N * t * A * A / 2)]; };
const measured = (x, z) => { const [e, n] = utm(LAT0 - z / 2 / MY, LON0 + x / 2 / MX), i = Math.floor((e - HD.E0) / HD.PX), j = Math.floor((HD.N1 - n) / HD.PX); return i >= 0 && j >= 0 && i < HD.W && j < HD.H ? HR[j * HD.W + i] * HD.unit : 0; };
const scan = p => { const xs = p.map(v => v[0]), zs = p.map(v => v[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), st = Math.max(3, Math.sqrt((b - a) * (d - c) / 160)), v = []; for (let x = a + st / 2; x < b; x += st) for (let z = c + st / 2; z < d; z += st) if (inPoly(p, x, z)) v.push(measured(x, z)); if (!v.length) v.push(measured(...centre(p))); v.sort((m, n) => m - n); return v[Math.floor(v.length * .7)]; };

const TYPES = old.types.slice(), tid = t => { let i = TYPES.indexOf(t ?? ''); if (i < 0) i = TYPES.push(t) - 1; return i; };
const AMEN = new Set(['school', 'hospital', 'university', 'police', 'fire_station', 'townhall', 'kindergarten', 'college', 'clinic', 'museum', 'marketplace', 'post_office', 'bank', 'courthouse', 'embassy']);
const btype = t => { const v = t.building ?? t['building:part']; if (t.amenity === 'place_of_worship') return t.religion === 'muslim' ? 'mosque' : t.religion === 'christian' ? 'church' : 'place_of_worship'; if (AMEN.has(t.amenity)) return t.amenity; if (t.office === 'government') return 'government_office'; if (t.office === 'diplomatic') return 'embassy'; if (t.tourism === 'hotel') return 'hotel'; if (t.tourism === 'museum') return 'museum'; if (!v || v === 'yes' || v === 'construction') return t.office ? 'office' : t.shop ? 'retail' : ''; return v; };
const ROAD = { motorway: 0, motorway_link: 0, trunk: 1, trunk_link: 1, primary: 2, primary_link: 2, secondary: 3, secondary_link: 3, tertiary: 4, tertiary_link: 4, residential: 5, unclassified: 5, road: 5, living_street: 6, service: 6, busway: 8, pedestrian: 7, footway: 7, path: 7, steps: 7, cycleway: 7 };
const RW = [11, 10.5, 9, 7.5, 6.5, 5, 3.2, 2, 3.8]; // lebar bawaan (m) bila OSM tidak menulis lebar maupun lajur
const LUMAP = { residential: 1, commercial: 2, retail: 2, industrial: 3, garages: 3, construction: 8, brownfield: 8, greenfield: 8, railway: 6, military: 6, religious: 9, education: 9, institutional: 9, civic_admin: 9, government: 9, cemetery: 7 };
const GREEN = new Set(['grass', 'meadow', 'recreation_ground', 'village_green', 'forest', 'flowerbed', 'orchard', 'cemetery', 'greenery', 'greenfield']);

const L = () => ({ c: [], o: [0] }), B = { h: [], t: [], ...L(), lv: [], col: [], src: [] }, R = { k: [], w: [], y: [], ...L(), ln: [], ow: [], n: [] }, W = { w: [], ...L() }, RAIL = L(), A = { t: [], ...L() }, LU = { t: [], ...L() }, XW = L(), BAR = { k: [], h: [], ...L() }, T = [], sig = [], stop = [], fount = [], lamp = [], names = [], street = ['']; let art = old.art;
const push = (o, pts) => { for (const [x, z] of pts) o.c.push(q(x), q(z)); o.o.push(o.c.length); };
const seen = new Set(), bld = [], parts = [], parks = [], woods = [], rows = [], crossNodes = [];
for (const file of osmFiles) for (const e of JSON.parse(fs.readFileSync(file)).elements) {
  if (seen.has(e.type + e.id)) continue; seen.add(e.type + e.id); const t = e.tags ?? {};
  if (e.type === 'node') { const p = pr(e); if (!inside(p)) continue; const [x, z] = p.map(q);
    if (t.natural === 'tree') T.push([p[0], p[1], /palm|arecaceae|roystonea|cocos/i.test((t.species ?? '') + (t.genus ?? '') + (t['leaf_type'] ?? '')) ? 3 : 1]); else if (t.highway === 'traffic_signals') sig.push(x, z); else if (t.highway === 'bus_stop') stop.push(x, z); else if (t.highway === 'street_lamp') lamp.push(x, z); else if (t.highway === 'crossing') { if (!/unmarked|no/.test(t.crossing ?? '')) crossNodes.push(p); } else if (t.amenity === 'fountain') fount.push(x, z); continue; }
  let pts = e.type === 'way' && e.geometry ? e.geometry.filter(Boolean).map(pr) : null;
  if (e.type === 'relation') { const outer = (e.members ?? []).filter(m => m.role === 'outer' && m.geometry).map(m => m.geometry.filter(Boolean).map(pr)).filter(p => p.length > 1); if (!outer.length) continue; if (!t.building && !t['building:part']) { const r = joinRing(outer); if (r) pts = r; else continue; } else { const whole = outer.filter(closed); const r = whole.length ? null : joinRing(outer); for (const p of r ? [r] : whole) (t.building ? bld : parts).push({ id: e.id, t, p }); continue; } }
  if (!pts || pts.length < 2) continue;
  if ((t.building && t.building !== 'no') || t.leisure === 'stadium') { bld.push({ id: e.id, t, p: pts }); continue; }
  if (t['building:part'] && t['building:part'] !== 'no') { parts.push({ id: e.id, t, p: pts }); continue; }
  if (t.highway) {
    if (t.footway === 'crossing') { for (const r of runs(pts)) push(XW, dp(r, .5)); continue; }
    const k = ROAD[t.highway]; if (k === undefined || t.area === 'yes' || t.tunnel === 'yes' || t.indoor === 'yes' || num(t.layer) < 0) continue;
    const ln = Math.min(8, num(t.lanes)); let w = num(t.width) || (ln ? Math.max(RW[k] * .6, ln * 3.2) : RW[k]); w = Math.round(Math.min(36, Math.max(1.2, w)) * 4) / 4;
    let nm = 0; if (t.name && k <= 6) { nm = street.indexOf(t.name); if (nm < 0) nm = street.push(t.name) - 1; }
    for (const r of runs(pts)) { const pl = dp(r, k < 7 ? .5 : 1); R.k.push(k); R.w.push(w); R.y.push(t.bridge && t.bridge !== 'no' ? Math.max(1, num(t.layer)) : 0); R.ln.push(ln); R.ow.push(t.oneway === 'yes' || t.junction === 'roundabout' || k === 0 ? 1 : 0); R.n.push(nm); push(R, pl); }
    continue;
  }
  if (t.waterway && /river|canal|stream|drain|ditch/.test(t.waterway) && t.tunnel !== 'yes' && t.tunnel !== 'culvert') { for (const r of runs(pts)) { W.w.push(num(t.width) || { river: 16, canal: 12, stream: 4, drain: 3, ditch: 2 }[t.waterway]); push(W, dp(r, 1.5)); } continue; }
  if (t.railway && /^(rail|light_rail|tram)$/.test(t.railway) && t.tunnel !== 'yes') { for (const r of runs(pts)) push(RAIL, dp(r, 1.5)); continue; }
  if (t.barrier && /fence|wall|hedge/.test(t.barrier)) { for (const r of runs(pts)) { BAR.k.push({ fence: 0, wall: 1, retaining_wall: 2, hedge: 3 }[t.barrier] ?? 1); BAR.h.push(num(t.height)); push(BAR, dp(r, .6)); } continue; }
  if (t.natural === 'tree_row') { rows.push(pts); continue; }
  if (!closed(pts)) continue; let p = dp(pts, 1.2).slice(0, -1); if (p.length < 3 || !inside(centre(p))) continue; if (area(p) < 0) p.reverse();
  let at = -1; if (t.natural === 'water' || /reservoir|basin/.test(t.landuse ?? '') || t.waterway === 'riverbank' || t.leisure === 'swimming_pool' || t.amenity === 'fountain') at = 2; else if (/park|garden|playground/.test(t.leisure ?? '') || GREEN.has(t.landuse) || t.natural === 'wood') at = 0; else if (/pitch|track/.test(t.leisure ?? '')) at = 1; else if (t.amenity === 'parking') at = 3;
  if (at >= 0) { A.t.push(at); push(A, p); if (at === 0 && Math.abs(area(p)) > 300) (t.natural === 'wood' || t.landuse === 'forest' ? woods : parks).push(p); }
  if (t.landuse && LUMAP[t.landuse] !== undefined) { LU.t.push(LUMAP[t.landuse]); push(LU, p); }
}

// ---- gedung ---- urutan sumber tinggi: tag height, jumlah lantai, ukuran satelit, lalu perkiraan jenis
const clean = p => { p = dp(p, .6); if (closed(p)) p = p.slice(0, -1); if (p.length < 3) return null; if (area(p) < 0) p.reverse(); return Math.abs(area(p)) < 24 ? null : p; }; // < 6 m2 dibuang
const stat = [0, 0, 0, 0], tall = t => { const h = num(t.height); if (h > 1) return [h, 0]; const l = num(t['building:levels']); return l ? [l * (l > 12 ? 3.8 : 3.4) + (l > 3 ? 2 : .6), 1] : null; };
const add = ({ id, t, p }, max = 1e9) => {
  const ty = btype(t); let [h, s] = tall(t) ?? [0, 2];
  if (!h) { h = scan(p); if (h < 2.6) { h = { mosque: 11, church: 12, hotel: 24, office: 18, apartments: 24, retail: 9, commercial: 10, school: 9, hospital: 14, roof: 4.5, warehouse: 8 }[ty] ?? (Math.abs(area(p)) / 4 > 500 ? 8 : 3.4 + 3.2 * Math.floor(hash(id % 99991) * 2.4)); s = 3; } }
  const A = Math.abs(area(p)) / 4; // tinggi yang tidak masuk akal: proyek yang belum berdiri, salah ketik jumlah lantai pada denah kecil, dan gubuk yang ukuran satelitnya tercampur menara di sebelahnya
  if (t.building === 'construction' && t.construction && !/^\d{4}/.test(t.start_date ?? '')) h = Math.min(h, Math.max(9, scan(p)));
  else if (!num(t.height) && s === 1 && h / Math.sqrt(A) > 9 && scan(p) * 1.8 < h) h = Math.max(9, scan(p)); else if (s === 2 && A < 260) h = Math.min(h, Math.max(4, 2.2 * Math.sqrt(A)));
  if (ty === 'roof') h = Math.min(h, 6);
  h = Math.round(Math.min(400, max, Math.max(2.6, h)) * 2) / 2; stat[s]++;
  const i = B.h.length, c = /^#[0-9a-f]{6}$/i.test(t['building:colour'] ?? '') ? parseInt(t['building:colour'].slice(1), 16) + 1 : 0;
  B.h.push(h); B.t.push(tid(ty)); B.lv.push(num(t['building:levels'])); B.col.push(c); push(B, p); const name = t.name ?? t['name:en']; if (name) names.push([i, name]); return i;
};
const PG = new Map(), cell = (x, z) => Math.floor(x / 200) * 1e5 + Math.floor(z / 200); let split = 0;
for (const b of parts) { b.q = clean(b.p); if (!b.q || !inside(centre(b.q))) continue; b.c = centre(b.q); const k = cell(...b.c); (PG.get(k) ?? PG.set(k, []).get(k)).push(b); }
for (const b of bld) {
  const p = clean(b.p); if (!p || !inside(centre(p)) || b.t.location === 'underground') continue;
  const xs = p.map(v => v[0]), zs = p.map(v => v[1]), mine = [];
  if (parts.length) for (let x = Math.floor(Math.min(...xs) / 200); x <= Math.floor(Math.max(...xs) / 200); x++) for (let z = Math.floor(Math.min(...zs) / 200); z <= Math.floor(Math.max(...zs) / 200); z++) for (const s of PG.get(x * 1e5 + z) ?? []) if (!s.used && inPoly(p, ...s.c) && tall(s.t)) mine.push(s);
  if (!mine.length) { add({ ...b, p }); continue; }
  split++; const hs = mine.map(s => tall(s.t)[0]), whole = mine.reduce((a, s) => a + Math.abs(area(s.q)), 0) / Math.abs(area(p)), own = tall(b.t)?.[0]; // gedung berbagian: denah induk menjadi podium, tiap bagian berdiri sendiri
  add({ ...b, p }, whole > .25 ? Math.min(...hs, own ?? 1e9, Math.max(6, scan(p) || 12)) : 1e9); const top = num(b.t.height), puncak = top && top >= .85 * [...hs].sort((m, n) => n - m)[0] ? top : 1e9; for (const s of mine) { s.used = 1; add({ ...s, p: s.q, t: { ...s.t, 'building:colour': s.t['building:colour'] ?? b.t['building:colour'], building: b.t.building } }, puncak); }
}

// ---- zebra cross dari titik penyeberangan yang tidak punya garis sendiri ----
const seg = new Map(), SK = 60, put = (i, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / SK); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / (n || 1), z = a[1] + (b[1] - a[1]) * k / (n || 1), key = Math.floor(x / SK) * 1e5 + Math.floor(z / SK), l = seg.get(key) ?? seg.set(key, new Map()).get(key); l.set(i + ',' + a + b, [i, a, b]); } };
for (let i = 0; i < R.k.length; i++) for (let k = R.o[i]; k + 3 < R.o[i + 1]; k += 2) put(i, [R.c[k] / U, R.c[k + 1] / U], [R.c[k + 2] / U, R.c[k + 3] / U]);
const nearRoad = (x, z, maxK, r = 1) => { let best = null, bd = 1e9; const cx = Math.floor(x / SK), cz = Math.floor(z / SK); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const [id, a, b] of (seg.get((cx + i) * 1e5 + cz + j) ?? new Map()).values()) { if (R.k[id] > maxK && R.k[id] !== 8) continue; const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) - R.w[id]; if (d < bd) { bd = d; best = { id, d, dx, dz }; } } return best; };
const marks = []; for (let i = 0; i < XW.o.length - 1; i++) { const c = XW.c.slice(XW.o[i], XW.o[i + 1]); for (let k = 0; k < c.length; k += 2) marks.push([c[k] / U, c[k + 1] / U]); }
let zebra = 0; for (const [x, z] of crossNodes) { if (marks.some(m => Math.hypot(m[0] - x, m[1] - z) < 24)) continue; const r = nearRoad(x, z, 4); if (!r || r.d > 0) continue; const l = Math.hypot(r.dx, r.dz) || 1, w = R.w[r.id]; push(XW, [[x - r.dz / l * w, z + r.dx / l * w], [x + r.dz / l * w, z - r.dx / l * w]]); zebra++; }

// ---- pohon ---- yang dipetakan OSM, baris pohon, taman dan hutan kota, lalu peneduh di tepi jalan (perkiraan: OSM jarang memetakan pohon satu per satu)
const BG = new Map(); for (let i = 0; i < B.h.length; i++) { const p = []; for (let k = B.o[i]; k < B.o[i + 1]; k += 2) p.push([B.c[k] / U, B.c[k + 1] / U]); const xs = p.map(v => v[0]), zs = p.map(v => v[1]); for (let x = Math.floor(Math.min(...xs) / 60); x <= Math.floor(Math.max(...xs) / 60); x++) for (let z = Math.floor(Math.min(...zs) / 60); z <= Math.floor(Math.max(...zs) / 60); z++) { const k = x * 1e5 + z; (BG.get(k) ?? BG.set(k, []).get(k)).push(p); } }
const free = (x, z, m = 2) => { for (const [a, b] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) for (const p of BG.get(Math.floor((x + a) / 60) * 1e5 + Math.floor((z + b) / 60)) ?? []) if (inPoly(p, x + a, z + b)) return false; const r = nearRoad(x, z, 6); return !r || r.d > 1.2; };
for (const r of rows) for (let k = 0; k + 1 < r.length; k++) { const [a, b] = [r[k], r[k + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 16)); for (let j = 0; j < n; j++) T.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, 1]); }
const fill = (list, S, keep, cap) => { for (const p of list) { const xs = p.map(a => a[0]), zs = p.map(a => a[1]); let n = 0; for (let x = Math.min(...xs); x < Math.max(...xs) && n < cap; x += S) for (let z = Math.min(...zs); z < Math.max(...zs) && n < cap; z += S) { const a = x + (hash(x * 3.1 + z) - .5) * S * .8, b = z + (hash(z * 2.7 + x) - .5) * S * .8; if (hash(a + b * 7) < keep && inside([a, b]) && inPoly(p, a, b) && free(a, b)) { T.push([a, b, Math.floor(hash(a * 5 + b) * 3)]); n++; } } } };
fill(parks, 30, .7, 900); fill(woods, 18, .85, 1400);
let kerb = 0; for (let i = 0; i < R.k.length; i++) { const k0 = R.k[i]; if (k0 < 1 || k0 > 5 || R.y[i]) continue; let along = hash(i) * 20; const S = k0 <= 3 ? 24 : 34, keep = k0 <= 3 ? .72 : .4; // jarak 12 m nyata di jalan besar
  for (let k = R.o[i]; k + 3 < R.o[i + 1]; k += 2) { const ax = R.c[k] / U, az = R.c[k + 1] / U, dx = R.c[k + 2] / U - ax, dz = R.c[k + 3] / U - az, l = Math.hypot(dx, dz); if (!l) continue; for (; along < l; along += S) for (const s of [-1, 1]) { const o = R.w[i] + 3.4, x = ax + dx / l * along - dz / l * o * s, z = az + dz / l * along + dx / l * o * s; if (hash(x * 1.7 + z * 3.3) < keep && free(x, z, 3)) { T.push([x, z, k0 <= 3 ? 1 + (hash(x + z) > .6) : Math.floor(hash(x - z) * 2)]); kerb++; } } along -= l; } }

const d = { v: 2, u: U, slab: SLAB, src: 'OpenStreetMap contributors (ODbL) via Overpass API; tinggi gedung: Google Open Buildings 2.5D Temporal (CC BY 4.0)', types: TYPES, dem: old.dem, b: { h: B.h, t: B.t, o: B.o, c: B.c, lv: B.lv, col: B.col }, names, r: R, street, w: W, l: RAIL, a: A, lu: LU, xw: XW, bar: BAR, trees: T.flatMap(([x, z, s]) => [q(x), q(z), s]), sig, stop, lamp, fount, art };
if (B.h.length < 50000 || R.k.length < 10000) throw new Error(`data tidak lengkap: ${B.h.length} gedung, ${R.k.length} jalan`);
const json = JSON.stringify(d); fs.writeFileSync(outFile, zlib.gzipSync(json, { level: 9 }));
console.log(`gedung ${B.h.length} (berbagian ${split}); sumber tinggi: tag ${stat[0]}, lantai ${stat[1]}, satelit ${stat[2]}, perkiraan ${stat[3]}; >=80 m: ${B.h.filter(h => h >= 80).length}`);
console.log(`jalan ${R.k.length} (berlajur ${R.ln.filter(Boolean).length}), nama jalan ${street.length - 1}, zebra ${XW.o.length - 1} (dari titik ${zebra}), pohon ${T.length} (tepi jalan ${kerb}), JSON ${(json.length / 1e6).toFixed(1)} MB -> ${(fs.statSync(outFile).size / 1e6).toFixed(2)} MB`);
