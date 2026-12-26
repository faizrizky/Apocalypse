# Taman Medan Merdeka (Monas) dari denah OSM: tiap bidang rumput, hutan kota, jalan setapak, dan pelataran batu persis seperti aslinya.
# python -I scripts/taman.py <misc.json dari Overpass> assets/city/city.json.gz assets/city/taman.bin.gz assets/city/taman.json.gz   (perlu: numpy, shapely)
# Bentuk berkasnya sama dengan trotoar.bin.gz (dibaca baca() di kota/trotoar.js). Jenis: 1 rumput berkanstin, 6 batu kubus, 7 konblok, 8 pelat batu, 9 lantai hutan, 10 lapangan, 11 tanah proyek.
import sys, json, gzip, math, struct, random, numpy as np, shapely
from shapely import Polygon, LineString, Point, box, STRtree, unary_union
from collections import defaultdict
MISC, KOTA, KELUAR, TITIK = sys.argv[1:5]; PETAK, KUANTUM, SEL = 150, .05, 15; TAMAN = 628537709; TROTOAR = [0, 1.5, 4, 3, 1.9, 0, 0, 0, 0]
LON0, LAT0, MX, MY = 106.82752125, -6.1836195, 110672.318, 110574 # sama dengan osm-city.mjs
d = json.load(gzip.open(KOTA)); r = d['r']; U = d['u'] * 2; X0, Z0, X1, Z1 = [v / 2 for v in d['slab']]; C = np.array(r['c'], float).reshape(-1, 2) / U
el = json.load(open(MISC)); el = el['elements'] if isinstance(el, dict) else el; pr = lambda p: ((p['lon'] - LON0) * MX, (LAT0 - p['lat']) * MY)
def pol(g): g = g if g.is_valid else shapely.make_valid(g); return g if g.geom_type in ('Polygon', 'MultiPolygon') else unary_union([q for q in getattr(g, 'geoms', []) if q.geom_type in ('Polygon', 'MultiPolygon')])
kurang = lambda a, b: pol(shapely.difference(a, b, grid_size=.002)); iris = lambda a, b: pol(shapely.intersection(a, b, grid_size=.002)); bagian = lambda g, m: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > m]
buka = lambda g, e: g.buffer(-e, join_style='mitre').buffer(e, join_style='mitre')
M = pol(Polygon([pr(p) for p in next(e for e in el if e['id'] == TAMAN)['geometry']])); K = M.buffer(5)
B = defaultdict(list); pohon = []; baris = []; pagar_tanaman = []
for e in el:
    t = e.get('tags', {}); g = e.get('geometry')
    if e['type'] == 'node' and t.get('natural') == 'tree': p = pr(e); pohon += [(p, t)] if K.contains(Point(p)) else []; continue
    if e['type'] != 'way' or not g or not K.intersects(Point(pr(g[0]))): continue
    q = [pr(p) for p in g]
    if t.get('natural') == 'tree_row': baris.append(LineString(q)); continue
    if t.get('barrier') == 'hedge': pagar_tanaman.append(q); continue
    if g[0] != g[-1] or len(q) < 4: continue
    j = 'hutan' if t.get('landuse') == 'forest' or t.get('natural') == 'wood' else 'air' if t.get('natural') == 'water' or t.get('amenity') == 'fountain' else 'rumput' if t.get('landuse') in ('grass', 'greenery') or t.get('leisure') == 'garden' else 'lapangan' if t.get('leisure') == 'pitch' else 'parkir' if t.get('amenity') == 'parking' else 'proyek' if t.get('landuse') == 'construction' else None
    if j: B[j].append(pol(Polygon(q)))
B = {k: unary_union(v) for k, v in B.items()}; jalan = []; dalam = []
for i in range(len(r['k'])):
    k = r['k'][i]; p = C[r['o'][i] // 2:r['o'][i + 1] // 2]
    if len(p) < 2: continue
    L = LineString(p)
    if not K.intersects(L): continue
    if k == 7 and L.intersection(M).length > .7 * L.length: dalam.append(i) # setapak dan jalan silang: sudah menjadi bidang di sini, pitanya tidak digambar lagi
    elif k != 7: jalan.append(L.buffer(max(r['w'][i], 1.2) / 2 + (.28 + TROTOAR[k] + .1 if TROTOAR[k] else .3), cap_style='flat'))
M = kurang(M, unary_union(jalan + [B['parkir']])); O = next(p for p in [Point((106.82717 - LON0) * MX, (LAT0 + 6.17540) * MY)]) # tugu
air = B['air']; proyek = kurang(iris(B['proyek'], M), B['hutan']); hutan = kurang(iris(B['hutan'], M), unary_union([air, proyek])); lap = iris(B['lapangan'], M); rumput = kurang(iris(B['rumput'], M), unary_union([air, proyek, hutan, lap])) # hutan di atas proyek menurut citra satelit masih ada
sisa = kurang(M, unary_union([air, proyek, hutan, rumput, lap])); lebar = iris(sisa, pol(sisa.buffer(-4.2).buffer(4.6))); poros = unary_union([box(O.x - 34, O.y - 420, O.x + 34, O.y - 178), box(O.x - 34, O.y + 178, O.x + 34, O.y + 520), box(O.x - 420, O.y - 36, O.x - 176, O.y + 36), box(O.x + 176, O.y - 36, O.x + 420, O.y + 36), box(O.x - 122, O.y - 34, O.x + 122, O.y + 34), box(O.x - 34, O.y - 122, O.x + 34, O.y + 122), box(O.x - 66, O.y - 66, O.x + 66, O.y + 66)])
pelat = iris(lebar, poros); kubus = kurang(lebar, poros); setapak = kurang(sisa, lebar); lantai = {1: rumput, 6: kubus, 7: setapak, 8: pelat, 9: hutan, 10: lap, 11: proyek}
o = bytearray(); zz = lambda v: v * 2 if v >= 0 else -v * 2 - 1
def vi(v):
    while v > 127: o.append(v & 127 | 128); v >>= 7
    o.append(v)
T = defaultdict(list); a, b, c, e = M.bounds; luas = {}
for j, G in lantai.items():
    luas[j] = round(G.area); G = buka(G, .1).simplify(.05); shapely.prepare(G)
    for i in range(math.floor((a - X0) / SEL), math.ceil((c - X0) / SEL)): # dipotong menurut kisi tanah 15 m supaya permukaannya mengikuti lereng
        for n in range(math.floor((b - Z0) / SEL), math.ceil((e - Z0) / SEL)):
            K_ = box(X0 + i * SEL, Z0 + n * SEL, X0 + (i + 1) * SEL, Z0 + (n + 1) * SEL)
            if not G.intersects(K_): continue
            for p in bagian(iris(G, K_), .05):
                cc = []
                for ring in [p.exterior, *p.interiors]:
                    q = np.array(ring.coords)[:-1]; f = []
                    for u, v in zip(q, np.roll(q, -1, 0)): kisi = any(abs(u[s] - v[s]) < 1e-4 and abs((u[s] - (X0, Z0)[s]) / SEL - round((u[s] - (X0, Z0)[s]) / SEL)) < 1e-4 for s in (0, 1)); f.append(2 if j in (1, 9) and not kisi else 0)
                    if len(q) > 2: cc.append((q, f))
                if cc: T[(i * SEL // PETAK, n * SEL // PETAK)].append((j, cc))
vi(len(T))
for (tx, tz), H in sorted(T.items()):
    vi(tx); vi(tz); vi(len(H)); ox, oz = X0 + tx * PETAK, Z0 + tz * PETAK
    for j, cc in H:
        o.append(j); vi(len(cc))
        for q, f in cc:
            vi(len(q)); px = pz = 0
            for (x, z), k in zip(q, f): s, t = round((x - ox) / KUANTUM), round((z - oz) / KUANTUM); vi(zz(s - px) << 2 | k); vi(zz(t - pz)); px, pz = s, t
open(KELUAR, 'wb').write(gzip.compress(bytes(o), 9))
# ---- pohon dan perabot: [x, z, jenis, ukuran] dalam meter
random.seed(7); P = []; kisi = {}
def boleh(x, z, jr):
    for i in range(int(x // 6) - 1, int(x // 6) + 2):
        for n in range(int(z // 6) - 1, int(z // 6) + 2):
            for u, v in kisi.get((i, n), []):
                if math.hypot(u - x, v - z) < jr: return False
    return True
def tanam(x, z, j, s, jr): 
    if boleh(x, z, jr): kisi.setdefault((x // 6, z // 6), []).append((x, z)); P.append([round(x, 1), round(z, 1), j, round(s, 2)]); return True
    return False
di = lambda g, p: g.contains(Point(p))
def deret(L, jarak, awal=0):
    s = awal
    while s < L.length: yield L.interpolate(s); s += jarak
silang = [LineString([(O.x + sx * 150, O.y + sz * 150), (O.x + sx * 420, O.y + sz * (420 if sx * sz > 0 or sz > 0 else 400))]) for sx in (-1, 1) for sz in (-1, 1)]; dekat = unary_union(silang).buffer(48)
keras = unary_union([kubus, pelat]); tepi = pol(rumput.buffer(-2.6))
for g in bagian(iris(rumput, dekat), 60): # palem raja berderet di median dan tepi jalan silang (Street View Maret 2017)
    m = g.buffer(-2.4)
    if m.is_empty: continue
    q = m.minimum_rotated_rectangle.exterior.coords; s = sorted(((math.dist(q[i], q[i + 1]), i) for i in range(4)), reverse=True); i = s[0][1]
    A = LineString([((q[i][0] + q[(i + 3) % 4][0]) / 2, (q[i][1] + q[(i + 3) % 4][1]) / 2), ((q[i + 1][0] + q[(i + 2) % 4][0]) / 2, (q[i + 1][1] + q[(i + 2) % 4][1]) / 2)]) if s[2][0] < 9 else LineString(m.exterior if m.geom_type == 'Polygon' else max(m.geoms, key=lambda p: p.area).exterior)
    for p in deret(A, 9, 4):
        if di(rumput, p) and p.distance(O) > 130: tanam(p.x, p.y, 'palm', 1.15 + .15 * random.random(), 6)
for x in (-41, 41): # glodokan tiang mengapit kolam utara
    for z in range(-400, -190, 6): di(unary_union([rumput, hutan]), (O.x + x, O.y + z)) and tanam(O.x + x, O.y + z, 'glodokan', .9 + .25 * random.random(), 4)
for p, t in pohon: di(unary_union([rumput, hutan, setapak]).buffer(1), p) and p != O and tanam(*p, random.choice(['street', 'street', 'wide']) if di(hutan.buffer(4), p) else random.choice(['street', 'palm']), 1, 4)
a, b, c, e = hutan.bounds; n = 0; jarang = hutan.buffer(-1.6); shapely.prepare(jarang) # hutan kota: tajuknya rapat, batangnya 6-8 m
while n < 26000: n += 1; x, z = random.uniform(a, c), random.uniform(b, e); di(jarang, (x, z)) and tanam(x, z, random.choices(['street', 'wide', 'palm', 'perdu'], [5, 3, .5, 1.6])[0], random.uniform(.8, 1.15), 5.6)
F = [] # perabot: [x, z, jenis, arah]
def tepian(g, masuk, jarak, jenis, jr, awal=0): # benda berderet di sepanjang tepi bidang yang menghadap pelataran
    for p in bagian(g, 40):
        m = p.buffer(-masuk)
        for q in bagian(m, 1):
            R = q.exterior
            for s in np.arange(awal, R.length, jarak):
                k, l = R.interpolate(s), R.interpolate((s + .5) % R.length); nx, nz = l.y - k.y, k.x - l.x
                w = 1 if keras.distance(Point(k.x + nx, k.y + nz)) < keras.distance(Point(k.x - nx, k.y - nz)) else -1
                if keras.distance(k) < masuk + .6 and all(math.hypot(f[0] - k.x, f[1] - k.y) > jr for f in F if f[2] == jenis) and boleh(k.x, k.y, 1.6): F.append([round(k.x, 2), round(k.y, 2), jenis, round(math.atan2(nx * w, nz * w), 3)])
tepian(rumput, 1.3, 11, 'pot', 9); tepian(rumput, 2.2, 38, 'lampu', 32, 5); tepian(unary_union([rumput, hutan]), 1.5, 46, 'bangku', 26, 17); tepian(rumput, .9, 60, 'sampah', 44, 26)
for g in bagian(rumput, 500): # tiang sorot 18 m di sudut lapangan rumput besar
    q = g.buffer(-3).exterior if g.buffer(-3).geom_type == 'Polygon' else None
    if q is None: continue
    for s in np.arange(0, q.length, 74): k = q.interpolate(s); all(math.hypot(f[0] - k.x, f[1] - k.y) > 60 for f in F if f[2] == 'sorot') and keras.distance(k) < 5 and F.append([round(k.x, 2), round(k.y, 2), 'sorot', round(math.atan2(O.x - k.x, O.y - k.y), 3)])
S = [] # perdu berwarna: gerombol memanjang di tepi rumput dekat tugu dan median
for g in bagian(iris(rumput, unary_union([O.buffer(215), dekat])), 90):
    q = bagian(g.buffer(-3.4), 4)
    for R in [w.exterior for w in q]:
        for s in np.arange(0, R.length, 27):
            for u in np.arange(0, 9, 1.05): k = R.interpolate((s + u) % R.length); boleh(k.x, k.y, 1.5) and P.append([round(k.x, 1), round(k.y, 1), 'bugenvil' if int(s / 27) % 3 == 0 else 'perdu', .62]) # tidak ikut kisi jarak pohon
for q in pagar_tanaman:
    for k in deret(LineString(q), .95): P.append([round(k.x, 1), round(k.y, 1), 'perdu', .7])
hoarding = [[[round(x, 2), round(z, 2)] for x, z in p.exterior.simplify(.3).coords] for p in bagian(proyek.buffer(-1.2), 400)]; batas = [[[round(x, 1), round(z, 1)] for x, z in p.exterior.simplify(.5).coords] for p in bagian(M.buffer(3).buffer(-3), 500)]
json.dump({'tugu': [O.x, O.y], 'pohon': P, 'perabot': F, 'proyek': hoarding, 'batas': batas, 'jalan': dalam, 'lapangan': [[[round(x, 2), round(z, 2)] for x, z in p.minimum_rotated_rectangle.exterior.coords[:4]] for p in bagian(lap, 100)]}, gzip.open(TITIK, 'wt'), separators=(',', ':'))
from collections import Counter
print('luas m2', luas, 'petak', len(T), 'KB', len(gzip.compress(bytes(o), 9)) // 1024, 'pohon', Counter(p[2] for p in P), 'perabot', Counter(f[2] for f in F), 'jalan setapak diganti', len(dalam))
if len(sys.argv) > 5: # pratinjau
    from PIL import Image, ImageDraw; a, b, c, e = M.bounds; s = 1.15; im = Image.new('RGB', (int((c - a) * s), int((e - b) * s)), (120, 120, 120)); D = ImageDraw.Draw(im); q = lambda g: [((x - a) * s, (z - b) * s) for x, z in g]
    for j, w in ((8, (205, 200, 190)), (6, (140, 138, 132)), (7, (185, 160, 135)), (1, (110, 160, 70)), (9, (40, 80, 38)), (10, (80, 130, 90)), (11, (200, 170, 110))):
        for (tx, tz), H in T.items():
            for i, cc in H:
                if i == j: D.polygon(q(cc[0][0]), fill=w); [D.polygon(q(h[0]), fill=(60, 110, 190)) for h in cc[1:]]
    for x, z, j, _ in P: w = {'palm': (190, 255, 120), 'glodokan': (0, 255, 200), 'bugenvil': (230, 60, 150), 'perdu': (60, 200, 60)}.get(j, (20, 50, 20)); x, z = (x - a) * s, (z - b) * s; D.ellipse((x - 1.6, z - 1.6, x + 1.6, z + 1.6), fill=w)
    for x, z, j, _ in F: w = {'pot': (255, 120, 40), 'lampu': (255, 255, 0), 'sorot': (255, 0, 0), 'bangku': (90, 50, 20)}.get(j, (0, 0, 255)); x, z = (x - a) * s, (z - b) * s; D.rectangle((x - 1.5, z - 1.5, x + 1.5, z + 1.5), fill=w)
    im.save(sys.argv[5])
