# Menambah gedung yang belum ada di peta: denah dari Overture Maps (OpenStreetMap, Google Open Buildings, Microsoft ML; ODbL) dan tinggi terukur Google Open Buildings 2.5D. Ditaruh di akhir daftar, jadi nomor gedung di berkas lain tetap berlaku.
# python -I scripts/gedung-satelit.py assets/city/city.json.gz assets/city/kereta.json.gz <gedung.csv: sumber,g (GeoJSON)> <tinggi.bin> [coba]   lalu node scripts/sisi.mjs   (perlu: numpy, shapely, pyproj tidak perlu). Aman diulang: yang sudah ada dilewati.
import csv, gzip, json, math, sys, collections, numpy as np
from shapely import Polygon, STRtree, LineString, unary_union
F, REL, CSV, DEM = sys.argv[1:5]; csv.field_size_limit(1 << 30); d = json.load(gzip.open(F)); U = 2 * d['u']; b, R = d['b'], d['r']; B = [v / 2 for v in d['slab']]
titik = lambda o, i, s=1: (np.array(o['c'][o['o'][i]:o['o'][i + 1]], float).reshape(-1, 2) / U)
NO = [i for i in range(len(b['h'])) if b['o'][i + 1] - b['o'][i] > 5]; P = [Polygon(titik(b, i)).buffer(0) for i in NO]; T = STRtree(P)
J = STRtree(JL := [LineString(p).buffer(max(R['w'][i], 1.2) / 2 + .3, cap_style='flat') for i in range(len(R['k'])) for p in [titik(R, i)] if len(p) > 1 and np.ptp(p, 0).any() and R['y'][i] >= 0])
AIR = [LineString(p).buffer(d['w']['w'][i] / 2) for i in range(len(d['w']['w'])) for p in [titik(d['w'], i)] if len(p) > 1] + [Polygon(p).buffer(0) for i in range(len(d['a']['t'])) if d['a']['t'][i] == 2 for p in [titik(d['a'], i)] if len(p) > 2]; AT = STRtree(AIR)
import os; from shapely.affinity import rotate, translate; from shapely.geometry import box as kotak
LP = STRtree([translate(rotate(kotak(-l[3], -l[4], l[3], l[4]), s_ * math.degrees(l[2]), origin=(0, 0)), l[0] - (1717.75 if f == 'umum' else 0), l[1] + (104.75 if f == "umum" else 0)).buffer(2) for f in ('lahan', 'umum') for l in json.load(gzip.open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[2])), f + '.json.gz')))['lap'] for s_ in (1, -1)]) # lapangan olahraga (dua arah putar: aman untuk kedua tanda)
RG = [LineString(np.array(c['p'], float).reshape(-1, 3)[:, :2]).buffer(3.2) for c in json.load(gzip.open(REL))['chains'] if len(c['p']) > 5]; RT = STRtree(RG); JK = [R['k'][i] for i in range(len(R['k'])) for p in [titik(R, i)] if len(p) > 1 and np.ptp(p, 0).any() and R['y'][i] >= 0]
tolakan = []; tolak = lambda p, r, k: tolakan.append((p.area, k, r['sumber'], r['nama'], round(p.centroid.x + 1717.75), round(p.centroid.y - 104.75)))
raw = open(DEM, 'rb').read(); nl = raw.index(b'\n'); H = json.loads(raw[:nl]); Z = np.frombuffer(raw[nl + 1:], np.uint8)[:H['W'] * H['H']].reshape(H['H'], H['W'])
def utm(x, z): # meter peta -> UTM 48S
    lon, lat = 106.82752125 + x / 110672.318, -6.1836195 - z / 110574; a, f = 6378137, 1 / 298.257223563; e2 = f * (2 - f); ep = e2 / (1 - e2); r = math.pi / 180; p = lat * r; s, c, t = np.sin(p), np.cos(p), np.tan(p); N = a / np.sqrt(1 - e2 * s * s); C = ep * c * c; A = c * (lon - 105) * r
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32) * np.sin(2 * p) + (15 * e2 ** 2 / 256) * np.sin(4 * p)); return 500000 + .9996 * N * (A + (1 - t * t + C) * A ** 3 / 6), 1e7 + .9996 * (M + N * t * A * A / 2)
def ukur(g):
    x0, y0, x1, y1 = g.bounds; n = max(2, int(max(x1 - x0, y1 - y0) / 2.5)); X, Y = np.meshgrid(np.linspace(x0, x1, n + 2)[1:-1], np.linspace(y0, y1, n + 2)[1:-1]); import shapely; m = shapely.contains_xy(g, X, Y); X, Y = (X[m], Y[m]) if m.any() else (np.array([g.centroid.x]), np.array([g.centroid.y]))
    e, q = utm(X, Y); i, j = ((e - H['E0']) / H['PX']).astype(int), ((H['N1'] - q) / H['PX']).astype(int); ok = (i >= 0) & (j >= 0) & (i < H['W']) & (j < H['H']); return float(np.percentile(Z[j[ok], i[ok]] * H['unit'], 70)) if ok.any() else 0
NAWAL = len(b["h"]); lantai = {}; s = collections.Counter(); baru = []; jenis = d['types'].index('') if '' in d['types'] else 0
for r in csv.DictReader(open(CSV)):
    g = json.loads(r['g']); q = [((x - 106.82752125) * 110672.318, (-6.1836195 - y) * 110574) for x, y, *_ in (g['coordinates'][0] if g['type'] == 'Polygon' else g['coordinates'][0][0])]; p = Polygon(q).buffer(0); c = p.centroid
    if p.is_empty or p.area < 14 or not (B[0] + 8 < c.x < B[2] - 8 and B[1] + 8 < c.y < B[3] - 8): s['di luar atau terlalu kecil'] += 1; continue
    L = T.query(p, predicate='intersects')
    if sum(P[i].intersection(p).area for i in L) > .25 * p.area:
        s['sudah ada'] += 1; n = float(r['num_floors'] or 0); i = max(L, key=lambda i: P[i].intersection(p).area)
        if n >= 6 and P[i].intersection(p).area > .7 * max(P[i].area, p.area): lantai[NO[i]] = n
        continue
    osm = r['sumber'] == 'OpenStreetMap'
    if len(LP.query(p, predicate='intersects')): s['di lapangan olahraga'] += 1; continue
    if any(AIR[i].intersection(p).area > (.6 if osm else .3) * p.area for i in AT.query(p, predicate='intersects')): s['di air'] += 1; tolak(p, r, 'air'); continue
    X = [RG[i] for i in RT.query(p, predicate='intersects')] + [JL[i] for i in J.query(p, predicate='intersects') if not (osm and JK[i] > 5)] + [P[i].buffer(.3) for i in L]; t = p.difference(unary_union(X)) if X else p; t = max(getattr(t, 'geoms', [t]), key=lambda g: g.area)
    if t.area < max(12, (.3 if osm or p.area > 400 else .45) * p.area): s['di badan jalan atau rel'] += 1; tolak(p, r, 'jalan'); continue
    t = t.buffer(-.4).buffer(.4, join_style='mitre').simplify(.4)
    if t.geom_type != 'Polygon' or t.area < 12: continue
    h = ukur(t)
    if h < 1.5 and r['sumber'] != 'OpenStreetMap': s['tidak terukur berdiri (terpal, parkiran, lahan)'] += 1; continue
    h = max(3, h if h > 2.6 else 3.4); h = min(h, max(4, 2.2 * math.sqrt(t.area))) if t.area < 260 else h; baru.append((t, round(h * 2) / 2)); s['baru ' + r['sumber']] += 1
print(dict(s)); D = STRtree([t for t, _ in baru]); buang = {int(j) for i, (t, _) in enumerate(baru) for j in D.query(t, predicate='intersects') if j > i and baru[j][0].intersection(t).area > 1} # sumbernya saling menindih
baru = [x for i, x in enumerate(baru) if i not in buang]; print('ditambah', len(baru), 'saling tindih', len(buang), 'tinggi > 15 m', sum(h > 15 for _, h in baru), '> 40 m', sum(h > 40 for _, h in baru), 'luas > 500', sum(t.area > 500 for t, _ in baru))
for t, h in sorted(baru, key=lambda x: -x[1] * math.sqrt(x[0].area))[:14]: print(' ', h, 'm', round(t.area), 'm2 di', round(t.centroid.x + 1717.75), round(t.centroid.y - 104.75))
print('ditolak, terbesar:', *[f'{a:.0f} m2 {k} {q[:6]} {n} ({x},{z})' for a, k, q, n, x, z in sorted(tolakan, reverse=True)[:14]], sep='\n  ')
# tinggi yang jelas salah ketik di OSM (Tower A dan B Sudirman Park: 46 lantai, tertulis 6 m), atau jauh di bawah hasil ukur satelit
naik = []
for k, i in enumerate(NO):
    h = b['h'][i]
    if h < 1 or P[k].area < 150 or d['types'][b['t'][i]] in ('bridge', 'roof', 'train_station', 'transportation', 'construction', 'mosque', 'church', 'place_of_worship', 'monument'): continue
    if any(b['h'][NO[j]] > h + 6 and P[j].intersection(P[k]).area > .08 * P[k].area for j in T.query(P[k], predicate='intersects') if j != k): continue # podium yang menaranya digambar terpisah
    u = None; n = lantai.get(i, b['lv'][i] or 0)
    if n >= 8 and h < 2 * n: u = ukur(P[k]); v = n * 3.8 + 2 if u > n * 1.2 else 0 # lantainya masuk akal menurut satelit
    elif P[k].area > 350 and h < 12: u = ukur(P[k].buffer(-3) if P[k].area > 900 else P[k]) if not P[k].buffer(-3).is_empty else 0; v = u if u > 18 and u > 2.2 * h else 0
    else: continue
    if v: naik.append((v - h, i, h, v, n)); b['h'][i] = round(v * 2) / 2
nm = dict(map(tuple, d['names'])); print('tinggi dibetulkan', len(naik)); [print(f'  {h} -> {v:.0f} m, {n:.0f} lantai {nm.get(i)} ({P[NO.index(i)].centroid.x + 1717.75:.0f},{P[NO.index(i)].centroid.y - 104.75:.0f})') for _, i, h, v, n in sorted(naik, reverse=True)[:22]]
# yang tetap kosong padahal terukur tinggi: tidak ada di sumber mana pun
if 'coba' not in sys.argv:
    for t, h in baru: b['c'] += [int(v) for v in np.rint(np.array(t.exterior.coords)[:-1] * U).ravel()]; b['o'].append(len(b['c'])); b['h'].append(int(h) if h == int(h) else h); b['t'].append(jenis); b['lv'].append(0); b['col'].append(0)
    open(F, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0))
# bangunan kecil yang menempel ke gedung besar yang setinggi atau lebih tinggi: ukuran satelitnya (petak 4 m) tercampur gedung sebelahnya; aslinya kanopi, teras, atau pos (contoh: kanopi Plaza Indonesia terukur 18 m)
if 'coba' not in sys.argv:
    G = [Polygon(np.array(b['c'][b['o'][i]:b['o'][i + 1]]).reshape(-1, 2) / U) for i in range(len(b['h']))]; GT = STRtree(G); atap = d['types'].index('roof'); m = [i for i in range(NAWAL, len(G)) if G[i].area < 260 and b['h'][i] > 7 and any(j != i and G[j].area > 1200 and b['h'][j] >= b['h'][i] for j in GT.query(G[i], predicate='dwithin', distance=9))]
    for i in m: b['h'][i] = 4; b['t'][i] = atap
    open(F, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0)); print('kanopi yang tingginya tercampur', len(m))
