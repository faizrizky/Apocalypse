# Pohon di tempat aslinya: tiap puncak tajuk di peta tinggi pohon 1 m Meta/WRI (CC BY 4.0) menjadi satu pohon, ditambah pohon dan deretan pohon yang dipetakan orang di OpenStreetMap (ODbL). Mengganti d['trees'].
# python -I scripts/pohon-asli.py assets/city/city.json.gz <tajuk.npz: a uint8 meter, x, y, p EPSG:3857> <osm.json: natural=tree, tree_row>   Aman diulang. trees = [x, z, jenis: 0 kecil, 1 sedang, 2 besar, 3 palem]
import gzip, json, math, re, sys, numpy as np
from shapely import Polygon, LineString, STRtree, points
F, CHM, OSM = sys.argv[1:4]; d = json.load(gzip.open(F)); U = 2 * d['u']; b, R = d['b'], d['r']; B = [v / 2 for v in d['slab']]; q = np.load(CHM); A, X0, Y0, PX = q['a'].astype(float), float(q['x']), float(q['y']), float(q['p'])
def halus(a): a = np.pad(a, 1, 'edge'); return (a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:] + 2 * a[1:-1, 1:-1]) / 6
H = halus(halus(A)); j, i = np.where(A >= 5); h = H[j, i]; e = np.argsort(-h, kind='stable'); j, i, h = j[e], i[e], A[j[e], i[e]]; pakai = np.zeros(A.shape, bool); T = []
for y, x, t in zip(j, i, h): # puncak tertinggi dulu; tajuk di sekitarnya jadi miliknya
    if pakai[y, x]: continue
    r = max(2, int((2.1 + .42 * t) / PX)); y0, x0 = max(0, y - r), max(0, x - r); pakai[y0:y + r + 1, x0:x + r + 1] = True; luas = (A[y0:y + r + 1, x0:x + r + 1] >= 3).mean()
    if luas > .3: T.append((x, y, t))
T = np.array(T, float); lon = np.degrees((X0 + (T[:, 0] + .5) * PX) / 6378137); lat = np.degrees(2 * np.arctan(np.exp((Y0 - (T[:, 1] + .5) * PX) / 6378137)) - math.pi / 2); x, z = (lon - 106.82752125) * 110672.318, (-6.1836195 - lat) * 110574; t = T[:, 2]; print('puncak tajuk', len(x), 'tinggi tengah', np.median(t))
L = lambda o, i: np.array(o['c'][o['o'][i]:o['o'][i + 1]], float).reshape(-1, 2) / U
GD = STRtree([Polygon(p) for p in (L(b, i) for i in range(len(b['h'])) if b['h'][i] > 1) if len(p) > 2]); JL = [(LineString(p), max(R['w'][i], 1.2) / 2) for i in range(len(R['k'])) for p in [L(R, i)] if len(p) > 1 and np.ptp(p, 0).any() and R['k'][i] != 7 and R['y'][i] >= 0]; JT = STRtree([g.buffer(w) for g, w in JL])
ok = (x > B[0] + 3) & (x < B[2] - 3) & (z > B[1] + 3) & (z < B[3] - 3); x, z, t = x[ok], z[ok], t[ok]; geser = 0
P = points(x, z); kena = JT.query(P, predicate='within') # tajuk menaungi aspal: batangnya di tepi jalan terdekat
for n, k in zip(*kena):
    g, w = JL[k]; s = g.project(P[n]); m = g.interpolate(s); dx, dz = x[n] - m.x, z[n] - m.y; D = math.hypot(dx, dz)
    if D < .3: c = g.interpolate(min(g.length, s + 1)); dx, dz = -(c.y - m.y), c.x - m.x; D = math.hypot(dx, dz) or 1
    if w - D < 5: x[n] = m.x + dx / D * (w + 1.1); z[n] = m.y + dz / D * (w + 1.1); geser += 1
P = points(x, z); buang = np.zeros(len(x), bool); buang[JT.query(P, predicate='within')[0]] = True; buang[GD.query(P, predicate='within')[0]] = True; x, z, t = x[~buang], z[~buang], t[~buang]; print('digeser ke tepi jalan', geser, 'dibuang (di aspal atau gedung)', int(buang.sum()))
kisi = {}; hasil = []
def tambah(a, c, k, jarak):
    g = (int(a // 6), int(c // 6))
    if any(math.hypot(a - u, c - v) < jarak for p in (-1, 0, 1) for q in (-1, 0, 1) for u, v in kisi.get((g[0] + p, g[1] + q), [])): return
    kisi.setdefault(g, []).append((a, c)); hasil.append((a, c, k))
geo = lambda g: ((g['lon'] - 106.82752125) * 110672.318, (-6.1836195 - g['lat']) * 110574)
for e in json.load(open(OSM))['elements']:
    g = e.get('tags', {}); palem = bool(re.search('palm|arecaceae|roystonea|cocos', ' '.join(g.get(k, '') for k in ('species', 'genus', 'leaf_type', 'taxon')), re.I))
    if e['type'] == 'node' and g.get('natural') == 'tree': a, c = geo(e); (B[0] < a < B[2] and B[1] < c < B[3]) and tambah(a, c, 3 if palem else 1, 1.5)
    elif g.get('natural') == 'tree_row':
        l = LineString([geo(p) for p in e['geometry'] if p]); n = max(1, round(l.length / 8)); [tambah(m.x, m.y, 3 if palem else 1, 3) for m in (l.interpolate((s + .5) / n, True) for s in range(n)) if B[0] < m.x < B[2] and B[1] < m.y < B[3]]
asal = len(hasil)
for a, c, k in zip(x, z, t): tambah(a, c, 0 if k < 7 else 1 if k < 12 else 2, 3 if k < 7 else 4.4)
print('dari OSM', asal, 'jumlah', len(hasil), 'sebelumnya', len(d['trees']) // 3, 'per jenis', np.bincount([h[2] for h in hasil])); d['trees'] = [int(round(v)) for a, c, k in hasil for v in (a * U, c * U, k)]
open(F, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0))
