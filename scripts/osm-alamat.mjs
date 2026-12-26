// Daftar alamat untuk kotak cari di peta: semua tempat bernama, semua bangunan bernomor, dan semua jalan bernama dari OpenStreetMap (ODbL).
// node scripts/osm-alamat.mjs <city.json.gz> <poi.json.gz> <alamat.json.gz> <osm1.json> [osm2.json ...]
import fs from 'fs'; import zlib from 'zlib';
const [cityF, poiF, out, ...osm] = process.argv.slice(2), baca = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f))), C = baca(cityF), KW = baca(poiF).kawasan.filter(k => !k[0]);
const LON0 = 106.82752125, LAT0 = -6.1836195, MX = 110672.318, MY = 110574, U = 4, X = lon => (lon - LON0) * MX, Z = lat => (LAT0 - lat) * MY; // meter nyata, sama dengan osm-poi.mjs
const [x0, z0, x1, z1] = C.slab.map(v => v / 2), dalam = (x, z) => x > x0 + 8 && x < x1 - 8 && z > z0 + 8 && z < z1 - 8;
const di = (p, x, z) => { let h = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) h = !h; return h; };
const kel = (x, z) => KW.findIndex(k => di(k[4], x, z));
// jenis: urutannya dipakai kota/peta.js (JENIS)
const jenis = t => { const a = t.amenity ?? '', b = t.building ?? '', o = t.office ?? '', n = t.name ?? '';
  if (/^(embassy)$/.test(b) || t.diplomatic || o === 'diplomatic' || a === 'embassy') return 1;
  if (/^(police|fire_station|post_office)$/.test(a) || /^(police|fire_station)$/.test(b)) return 2;
  if (o === 'government' || t.government || /^(government|government_office|village_office|subdistrict_office|public)$/.test(b) || /^(townhall|courthouse)$/.test(a) || /^(government|civic_admin|military)$/.test(t.landuse ?? '') || /^(Kementerian|Direktorat Jenderal|Badan |Dinas |Kejaksaan|Pengadilan|Mahkamah|Kantor (Lurah|Camat|Kelurahan|Kecamatan|Wali))/.test(n)) return 0;
  if (a === 'place_of_worship' || /^(mosque|church|temple|cathedral|chapel)$/.test(b)) return 3;
  if (/^(hospital|clinic|pharmacy|doctors|dentist)$/.test(a) || t.healthcare || /^(hospital|clinic)$/.test(b)) return 4;
  if (/^(school|kindergarten|university|college|library|language_school)$/.test(a) || /^(school|university|college|kindergarten)$/.test(b)) return 5;
  if (/^(hotel|guest_house|hostel|motel|apartment)$/.test(t.tourism ?? '') || b === 'hotel') return 6;
  if (a === 'bank' || a === 'atm' || t.shop === 'pawnbroker') return 7;
  if (/^(restaurant|cafe|fast_food|food_court|bar|pub)$/.test(a) || /^(bakery|pastry|coffee)$/.test(t.shop ?? '')) return 8;
  if (t.shop || a === 'marketplace' || b === 'marketplace' || b === 'retail') return 9;
  if (t.leisure || /^(cemetery|recreation_ground)$/.test(t.landuse ?? '') || t.tourism || t.historic || a === 'theatre' || a === 'cinema') return 10;
  if (/^(apartments|residential|house)$/.test(b) || t.landuse === 'residential') return 11;
  return 12; };
const rapi = s => s.replace(/\s+/g, ' ').trim(), jln = s => rapi(s).replace(/^(Jalan|Jln\.?|Jl\.?)\s+/i, 'Jl. ');
// ---- jalan bernama: satu baris per nama per kelurahan, titiknya di tengah potongan terpanjang ----
const R = C.r, J = new Map(), G = 60, rg = new Map(), kunci = (a, b) => Math.floor(a / G) * 65536 + Math.floor(b / G);
for (let i = 0; i < R.k.length; i++) { const nm = C.street[R.n[i]]; if (!nm) continue; let L = 0; const p = []; for (let k = R.o[i]; k < R.o[i + 1]; k += 2) p.push([R.c[k] / U, R.c[k + 1] / U]);
  for (let k = 1; k < p.length; k++) { const [a, b] = p[k - 1], [c, d] = p[k], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.ceil(l / 25)); L += l; for (let q = 0; q <= n; q++) { const x = a + (c - a) * q / n, z = b + (d - b) * q / n, g = kunci(x, z); (rg.get(g) ?? rg.set(g, []).get(g)).push([x, z, nm]); } }
  let s = L / 2, m = p[0]; for (let k = 1; k < p.length; k++) { const l = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); if (s <= l) { m = [p[k - 1][0] + (p[k][0] - p[k - 1][0]) * s / (l || 1), p[k - 1][1] + (p[k][1] - p[k - 1][1]) * s / (l || 1)]; break; } s -= l; }
  if (!dalam(...m)) continue; const w = kel(...m), key = nm + '|' + w, old = J.get(key); if (!old || old.L < L) J.set(key, { L, m, nm, w }); }
const dekatJalan = (x, z) => { let b = null, bd = 80; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) for (const [px, pz, n] of rg.get(kunci(x + a * G, z + c * G)) ?? []) { const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; b = n; } } return b; };
// ---- tempat ----
const A = [], ada = new Map(), id = new Set();
for (const f of osm) for (const e of JSON.parse(fs.readFileSync(f)).elements) { const t = e.tags; if (!t || id.has(e.type + e.id) || t.highway && !t.name || t.admin_level || t.boundary || /^(place)$/.test(t.type ?? '')) continue; const no = t['addr:housenumber'], jl = t['addr:street']; if (!t.name && !(no && jl)) continue; if (t.place || t.highway || t.railway === 'stop') continue; id.add(e.type + e.id);
  let x, z; if (e.lat) { x = X(e.lon); z = Z(e.lat); } else if (e.geometry) { const g = e.geometry.filter(Boolean); let s = 0, a = 0, b = 0; const p = g.map(q => [X(q.lon), Z(q.lat)]), [ox, oz] = p[0]; for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], w = (ax - ox) * (bz - oz) - (bx - ox) * (az - oz); s += w; a += (ax + bx - 2 * ox) * w; b += (az + bz - 2 * oz) * w; } x = s ? ox + a / 3 / s : ox; z = s ? oz + b / 3 / s : oz; } else { const c = e.center ?? (e.bounds && { lon: (e.bounds.minlon + e.bounds.maxlon) / 2, lat: (e.bounds.minlat + e.bounds.maxlat) / 2 }); if (!c) continue; x = X(c.lon); z = Z(c.lat); }
  if (!dalam(x, z)) continue; const al = jl ? jln(jl) + (no ? ' No. ' + rapi(no).replace(/^No\.?\s*/i, '') : '') : '', n = rapi(t.name ?? al), key = n.toLowerCase(), l = ada.get(key) ?? ada.set(key, []).get(key); if (l.some(q => Math.hypot(q[0] - x, q[1] - z) < 60)) continue; l.push([x, z]);
  const lain = [t.alt_name, t.short_name, t.official_name, t.old_name, t['name:en'], t.operator, t.brand].filter(v => v && !n.toLowerCase().includes(v.toLowerCase())).join(' ').slice(0, 90); A.push([n, jenis(t), Math.round(x), Math.round(z), kel(x, z), t.name ? al || (dekatJalan(x, z) ? 'dekat ' + jln(dekatJalan(x, z)) : '') : '', rapi(lain)]); }
const nT = A.length; for (const { m, nm, w } of J.values()) A.push([jln(nm), 13, Math.round(m[0]), Math.round(m[1]), w, '', '']);
fs.writeFileSync(out, zlib.gzipSync(JSON.stringify({ src: 'OpenStreetMap contributors (ODbL)', bingkai: [x0, z0, x1, z1], kel: KW.map(k => k[1].replace(/^Kelurahan /, '')), A }), { level: 9 }));
const h = {}; for (const a of A) h[a[1]] = (h[a[1]] ?? 0) + 1; console.log({ tempat: nT, jalan: A.length - nT, bernomor: A.filter(a => / No\. /.test(a[5] || a[0])).length, tanpaKelurahan: A.filter(a => a[4] < 0).length, jenis: h, kb: fs.statSync(out).size >> 10 });
