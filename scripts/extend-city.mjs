// Menambah peta kota dengan data OpenStreetMap (ODbL) dari Overpass API: petak utara (Monas utara, Istiqlal, Katedral, Lapangan Banteng) dan Senayan (GBK, DPR/MPR).
// Pakai: node scripts/extend-city.mjs <city-lama.json.gz> <city-baru.json.gz> <osm1.json> [osm2.json ...]
// Satuan koordinat sama dengan irisan lama: 2 x meter nyata dari titik asal JakSim (106,82752125 BT; 6,1836195 LS), x ke timur, z ke selatan.
// Hanya fitur di luar irisan lama yang ditambahkan. Penyajian ada di city.js.
import fs from 'fs'; import zlib from 'zlib';
const [inFile, outFile, ...osmFiles] = process.argv.slice(2);
const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(inFile)));
const LON0 = 106.82752125, LAT0 = -6.1836195, MX = 110672.318, MY = 110574, U = d.u;
const pr = g => [2 * (g.lon - LON0) * MX, 2 * (LAT0 - g.lat) * MY], q = v => Math.round(v * U);
const [ox0, oz0, ox1, oz1] = d.slab, inOld = (x, z) => x >= ox0 && x <= ox1 && z >= oz0 && z <= oz1;
// kotak yang diminta ke Overpass (S, W, N, E); jendela peta baru = gabungan irisan lama dan kotak-kotak ini
const BOXES = [[-6.1740, 106.8074, -6.1560, 106.8340], [-6.2400, 106.7900, -6.2060, 106.8100]];
const corners = BOXES.flatMap(([S, Wl, N, E]) => [pr({ lat: S, lon: Wl }), pr({ lat: N, lon: E })]);
const RECT = [Math.floor(Math.min(ox0, ...corners.map(c => c[0]))), Math.floor(Math.min(oz0, ...corners.map(c => c[1]))), Math.ceil(Math.max(ox1, ...corners.map(c => c[0]))), Math.ceil(Math.max(oz1, ...corners.map(c => c[1])))];
const inNew = (x, z) => x >= RECT[0] && x <= RECT[2] && z >= RECT[1] && z <= RECT[3];
// potong garis ke jendela baru: potongan yang berada di dalam saja
const runs = pts => { const out = []; let cur = []; for (const p of pts) { if (inNew(p[0], p[1])) cur.push(p); else { if (cur.length > 1) out.push(cur); cur = []; } } if (cur.length > 1) out.push(cur); return out; };
const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
const dp = (pts, eps) => { if (pts.length <= 4) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let w = 0, at = -1; const [ax, az] = pts[a], [bx, bz] = pts[b], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1e-9; for (let i = a + 1; i < b; i++) { const e = Math.abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / l; if (e > w) { w = e; at = i; } } if (w > eps && at > 0) { keep[at] = 1; st.push([a, at], [at, b]); } }
  return pts.filter((_, i) => keep[i]); };
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; s += x1 * z2 - x2 * z1; } return s / 2; };
const centre = p => [p.reduce((a, c) => a + c[0], 0) / p.length, p.reduce((a, c) => a + c[1], 0) / p.length];
const closed = p => p.length > 3 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.5;
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
// gabungkan potongan garis (anggota relasi) menjadi satu cincin tertutup
const joinRing = ways => { const segs = ways.map(w => w.slice()); let ring = segs.shift(); let guard = 0;
  while (segs.length && guard++ < 200 && !closed(ring)) { const e = ring.at(-1); let found = -1, rev = false; for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (Math.hypot(s[0][0] - e[0], s[0][1] - e[1]) < 0.5) { found = i; break; } if (Math.hypot(s.at(-1)[0] - e[0], s.at(-1)[1] - e[1]) < 0.5) { found = i; rev = true; break; } } if (found < 0) return null; let s = segs.splice(found, 1)[0]; if (rev) s = s.reverse(); ring = ring.concat(s.slice(1)); }
  return closed(ring) ? ring : null; };

const TYPES = d.types, tid = t => { let i = TYPES.indexOf(t ?? ''); if (i < 0) { TYPES.push(t); i = TYPES.length - 1; } return i; };
const AMEN = new Set(['school', 'hospital', 'university', 'police', 'fire_station', 'townhall', 'kindergarten', 'college', 'clinic', 'museum', 'marketplace', 'post_office', 'bank', 'courthouse']);
const btype = t => { let v = t.building; if (!v || v === 'yes') v = ''; if (t.amenity === 'place_of_worship') return t.religion === 'muslim' ? 'mosque' : t.religion === 'christian' ? 'church' : 'place_of_worship'; if (AMEN.has(t.amenity)) return t.amenity; if (t.tourism === 'hotel') return 'hotel'; if (t.shop === 'mall') return 'mall'; if (t.leisure === 'stadium') return 'sports_centre'; if (t.railway === 'station' || t.public_transport === 'station') return 'train_station'; if (t.office === 'government' || t.amenity === 'public_building') return 'government_office'; if (t.office) return 'office'; return v; };
const defH = (ty, ar) => ({ house: 5, residential: 6, detached: 5, mosque: 14, church: 14, place_of_worship: 12, warehouse: 8, industrial: 9, garage: 3.5, garages: 3.5, shed: 3, roof: 4, hotel: 30, office: 30, commercial: 22, retail: 14, apartments: 28, mall: 20, hospital: 22, school: 11, university: 16, government_office: 18, train_station: 12, sports_centre: 30 }[ty] ?? (ar > 3000 ? 16 : ar > 600 ? 10 : 6));
const ROAD = { motorway: 0, motorway_link: 0, trunk: 1, trunk_link: 1, primary: 2, primary_link: 2, secondary: 3, secondary_link: 3, tertiary: 4, tertiary_link: 4, residential: 5, unclassified: 5, road: 5, service: 6, living_street: 6, track: 6, busway: 3, footway: 7, pedestrian: 7, path: 7, cycleway: 7, steps: 7 };
const RW = [12, 11, 9, 8, 6.5, 5, 3.5, 2];
const LUMAP = { residential: 1, commercial: 2, retail: 2, industrial: 3, garages: 3, construction: 8, brownfield: 8, greenfield: 8, railway: 6, military: 6, religious: 9, education: 9, institutional: 9, cemetery: 7, orchard: 7, farmland: 7, allotments: 7, grass: 4, meadow: 4, recreation_ground: 4, village_green: 4, flowerbed: 4, forest: 5, basin: 3 };
const GREEN = new Set(['grass', 'meadow', 'recreation_ground', 'village_green', 'forest', 'flowerbed', 'orchard', 'cemetery']);
const NAMES = /Istiqlal|Katedral|Cathedral|Gelora|Stadion|Nusantara|DPR|MPR|Senayan|Plaza|Mall|Monumen|Stasiun|Hotel|Tower|Menara|Masjid|Gereja|Istana|Museum|Bank Indonesia|Kementerian|Banteng|Balai/i;

const B = d.b, R = d.r, W = d.w, L = d.l, A = d.a, LU = d.lu, XW = d.xw, BAR = d.bar, T = d.trees;
let nb = 0, nr = 0, bbox = [Infinity, Infinity, -Infinity, -Infinity];
const grow = p => { for (const [x, z] of p) { bbox[0] = Math.min(bbox[0], x); bbox[1] = Math.min(bbox[1], z); bbox[2] = Math.max(bbox[2], x); bbox[3] = Math.max(bbox[3], z); } };
const polyline = (pts, eps) => dp(pts, eps).flatMap(([x, z]) => [q(x), q(z)]);
const allIn = p => p.every(([x, z]) => inOld(x, z));
const parks = [];
const seen = new Set();
for (const file of osmFiles) {
  const els = JSON.parse(fs.readFileSync(file)).elements;
  for (const e of els) {
    const key = e.type + e.id; if (seen.has(key)) continue; seen.add(key); const t = e.tags ?? {};
    if (e.type === 'node') {
      const [x, z] = pr(e); if (inOld(x, z) || !inNew(x, z)) continue;
      if (t.natural === 'tree') T.push(q(x), q(z), Math.floor(hash(e.id) * 3));
      else if (t.highway === 'traffic_signals') d.sig.push(q(x), q(z));
      else if (t.highway === 'bus_stop') d.stop.push(q(x), q(z));
      else if (t.amenity === 'fountain') d.fount.push(q(x), q(z));
      else if (t.tourism === 'artwork' || t.historic) d.art.push([q(x), q(z), t.name ?? t.historic]);
      continue;
    }
    let pts = null;
    if (e.type === 'way' && e.geometry) pts = e.geometry.map(pr);
    else if (e.type === 'relation' && t.building) { const outer = (e.members ?? []).filter(m => m.role === 'outer' && m.geometry).map(m => m.geometry.map(pr)); if (outer.length) pts = outer.length === 1 ? outer[0] : joinRing(outer); }
    if (!pts || pts.length < 2) continue;
    if ((t.building || t.leisure === 'stadium') && !t['building:part']) { // gedung (stadion juga)
      if (!closed(pts)) continue; let p = pts.slice(0, -1); const [cx, cz] = centre(p); if (inOld(cx, cz) || !inNew(cx, cz)) continue;
      p = dp(p, 0.7); if (p.length < 3) continue; if (area(p) < 0) p.reverse(); const ar = Math.abs(area(p)); if (ar < 6) continue; grow(p);
      const ty = btype(t), arReal = ar / 4; let h = parseFloat(t.height); const lv = parseFloat(t['building:levels']);
      if (!isFinite(h)) h = isFinite(lv) ? lv * 3.4 + 1 : defH(ty, arReal); h = Math.round(Math.min(400, Math.max(2.5, h)) * 2) / 2;
      const i = B.h.length; B.h.push(h); B.t.push(tid(ty)); B.lv.push(isFinite(lv) ? lv : 0); for (const [x, z] of p) B.c.push(q(x), q(z)); B.o.push(B.c.length); nb++;
      if (t.name && NAMES.test(t.name)) d.names.push([i, t.name]);
      continue;
    }
    if (t['building:part']) continue;
    if (t.highway) {
      if (t.footway === 'crossing' || t.highway === 'crossing') { if (allIn(pts)) continue; for (const r of runs(pts)) { for (const v of polyline(r, 0.5)) XW.c.push(v); XW.o.push(XW.c.length); } continue; }
      const k = ROAD[t.highway]; if (k === undefined || t.area === 'yes' || allIn(pts)) continue; grow(pts);
      let w = parseFloat(t.width); if (!isFinite(w)) { const ln = parseFloat(t.lanes); w = isFinite(ln) ? Math.max(RW[k], ln * 3.2) : RW[k]; } w = Math.round(Math.min(40, Math.max(1.5, w)) * 2) / 2;
      for (const r of runs(pts)) { const pl = polyline(r, 1); if (pl.length < 4) continue; R.k.push(k); R.w.push(w); R.y.push(t.bridge && t.bridge !== 'no' ? 6.5 : 0); for (const v of pl) R.c.push(v); R.o.push(R.c.length); nr++; }
      continue;
    }
    if (t.waterway && /river|canal|stream|drain|ditch/.test(t.waterway)) { if (allIn(pts)) continue; for (const r of runs(pts)) { const pl = polyline(r, 2); W.w.push({ river: 20, canal: 12, stream: 4, drain: 3, ditch: 2 }[t.waterway] ?? 4); for (const v of pl) W.c.push(v); W.o.push(W.c.length); } continue; }
    if (t.railway && /^(rail|light_rail|tram)$/.test(t.railway) && t.tunnel !== 'yes') { if (allIn(pts)) continue; for (const r of runs(pts)) { for (const v of polyline(r, 2)) L.c.push(v); L.o.push(L.c.length); } continue; }
    if (t.barrier && /fence|wall|retaining_wall|hedge/.test(t.barrier)) { if (allIn(pts)) continue; for (const r of runs(pts)) { BAR.k.push({ fence: 0, wall: 1, retaining_wall: 2, hedge: 3 }[t.barrier]); BAR.h.push(parseFloat(t.height) || 0); for (const v of polyline(r, 0.6)) BAR.c.push(v); BAR.o.push(BAR.c.length); } continue; }
    if (!closed(pts)) continue; let p = pts.slice(0, -1); const [cx, cz] = centre(p); if (inOld(cx, cz) || !inNew(cx, cz)) continue; p = dp(p, 1.5); if (p.length < 3) continue; if (area(p) < 0) p.reverse();
    let at = -1;
    if (t.natural === 'water' || t.landuse === 'reservoir' || t.landuse === 'basin' || t.waterway === 'riverbank') at = 2;
    else if (/park|garden|playground/.test(t.leisure ?? '') || GREEN.has(t.landuse)) at = 0;
    else if (/pitch|stadium|sports_centre|track/.test(t.leisure ?? '')) at = 1;
    if (at >= 0) { A.t.push(at); for (const [x, z] of p) A.c.push(q(x), q(z)); A.o.push(A.c.length); if (at === 0 && Math.abs(area(p)) > 400) parks.push(p); }
    if (t.landuse && LUMAP[t.landuse] !== undefined) { LU.t.push(LUMAP[t.landuse]); for (const [x, z] of p) LU.c.push(q(x), q(z)); LU.o.push(LU.c.length); }
  }
}
// pohon di taman dan hutan kota (OSM jarang memetakan pohon satu per satu)
let nt = 0; const cap = 30000;
for (const p of parks) { const [cx0, cz0] = [Math.min(...p.map(a => a[0])), Math.min(...p.map(a => a[1]))], [cx1, cz1] = [Math.max(...p.map(a => a[0])), Math.max(...p.map(a => a[1]))], S = 34; let n = 0;
  for (let x = cx0; x < cx1 && nt < cap && n < 700; x += S) for (let z = cz0; z < cz1 && nt < cap && n < 700; z += S) { const jx = x + (hash(x * 3.1 + z) - 0.5) * S * 0.8, jz = z + (hash(z * 2.7 + x) - 0.5) * S * 0.8; if (hash(jx + jz * 7) < 0.8 && inPoly(p, jx, jz)) { T.push(q(jx), q(jz), Math.floor(hash(jx * 5 + jz) * 3)); nt++; n++; } } }
d.slab = RECT; d.src += '; ditambah OpenStreetMap contributors (ODbL) via Overpass API untuk petak utara dan Senayan'; d.ext = { added: { buildings: nb, roads: nr, trees: nt }, bboxLatLon: osmFiles.length };
const json = JSON.stringify(d); fs.writeFileSync(outFile, zlib.gzipSync(json, { level: 9 }));
console.log(`gedung +${nb} (jumlah ${B.h.length}), jalan +${nr} (${R.k.length}), pohon taman +${nt} (total ${T.length / 3}), slab ${JSON.stringify(d.slab)}, JSON ${(json.length / 1e6).toFixed(1)} MB -> ${(fs.statSync(outFile).size / 1e6).toFixed(2)} MB gz`);
