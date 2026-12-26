# Isi lahan kosong seluruh kota: taman, rumput, semak, hutan kecil, makam, parkir, proyek, lapangan, dan tempat bermain, menurut OSM dan citra satelit yang dilihat petak demi petak (scripts/lahan-satelit.json).
# python -I scripts/lahan.py <lahan dari Overpass.json> scripts/lahan-satelit.json assets/city/ [pratinjau.png]   (perlu: numpy, shapely); keluar: lahan.bin.gz (bidang, dibaca baca() di kota/trotoar.js) dan lahan.json.gz (baris parkir, lapangan, proyek)
# Jenis: 7 konblok, 8 pelat batu, 11 tanah proyek, 12 rumput terawat, 13 semak, 14 aspal parkir, 15 makam, 16 lantai hutan, 17 lintasan tartan, 18 karet tempat bermain.
import sys, json, gzip, math, random, time, multiprocessing as mp, numpy as np, shapely
from shapely import Polygon, LineString, Point, box, STRtree, unary_union
from shapely.affinity import rotate, translate
from shapely.ops import polylabel
from collections import defaultdict, Counter
Q2, SAT, KOTA = sys.argv[1:4]; PETAK, KUANTUM, SEL = 150, .05, 15; TAMAN = 628537709; TROTOAR = [0, 1.5, 4, 3, 1.9, 0, 0, 0, 0]
KONBLOK, PELAT, PROYEK, RUMPUT, SEMAK, ASPAL, MAKAM, HUTAN, TARTAN, KARET = 7, 8, 11, 12, 13, 14, 15, 16, 17, 18
BLOK, TEPI = 800, 30 # m; kota dihitung per blok supaya bisa bersamaan, tepinya dilebihkan lalu dipotong
mulai = time.time(); tanda = lambda n: print(f'{time.time() - mulai:5.1f} dtk', n, file=sys.stderr, flush=True)
LON0, LAT0, MX, MY = 106.82752125, -6.1836195, 110672.318, 110574 # sama dengan osm-city.mjs
baca = lambda f: json.load(gzip.open(KOTA + f)); d = baca('city.json.gz'); U = d['u'] * 2; X0, Z0, X1, Z1 = [v / 2 for v in d['slab']]; random.seed(5)
pr = lambda p: ((p['lon'] - LON0) * MX, (LAT0 - p['lat']) * MY); titik = lambda A: np.array(A['c'], float).reshape(-1, 2) / U; iris_ = lambda A, C, i: C[A['o'][i] // 2:A['o'][i + 1] // 2]
def pol(g): g = g if g.is_valid else shapely.make_valid(g); return g if g.geom_type in ('Polygon', 'MultiPolygon') else unary_union([q for q in getattr(g, 'geoms', []) if q.geom_type in ('Polygon', 'MultiPolygon')])
kurang = lambda a, b: pol(shapely.difference(a, b, grid_size=.002)); iris = lambda a, b: pol(shapely.intersection(a, b, grid_size=.002)); bagian = lambda g, m: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > m]
buka = lambda g, e: g.buffer(-e, join_style='mitre').buffer(e, join_style='mitre')
# ---- yang sudah terisi: gedung, jalan dan trotoarnya, rel, air, taman Monas, dan bangunan bermodel sendiri
isi = []; b = d['b']; C = titik(b); pusat_g = []
for i in range(len(b['h'])):
    q = iris_(b, C, i)
    if len(q) > 2: isi.append(pol(Polygon(q))); pusat_g.append(q.mean(0))
luas_g = shapely.area(np.array(isi)); isi = list(shapely.buffer(np.array(isi), .3, join_style='mitre'))
r = d['r']; C = titik(r); jalan = []
for i in range(len(r['k'])):
    q = iris_(r, C, i); k = r['k'][i]
    if len(q) > 1 and r['y'][i] == 0: jalan.append(LineString(q).buffer(max(r['w'][i], 1.2) / 2 + (.28 + TROTOAR[k] + .1 if TROTOAR[k] else .3), cap_style='flat', quad_segs=3))
isi += jalan; TJ = STRtree(jalan)
for A, w in ((d['l'], lambda i: 3.4), (d['w'], lambda i: d['w']['w'][i] / 2 + 3)):
    C = titik(A)
    for i in range(len(A['o']) - 1):
        q = iris_(A, C, i)
        if len(q) > 1: isi.append(LineString(q).buffer(w(i), quad_segs=3))
for c in baca('kereta.json.gz')['chains']: q = np.array(c['p'], float).reshape(-1, 3); len(q) > 1 and (q[:, 2] <= 1).any() and isi.append(LineString(q[:, :2]).buffer(2.6, quad_segs=3))
a = d['a']; C = titik(a); area = [(a['t'][i], pol(Polygon(iris_(a, C, i)))) for i in range(len(a['t'])) if a['o'][i + 1] - a['o'][i] >= 6]; isi += [g.buffer(.4) for t, g in area if t == 2]
E = [e for e in json.load(open(Q2))['elements']]; petak = lambda e: [pol(Polygon([pr(p) for p in g])) for g in ([e['geometry']] if e['type'] == 'way' else [m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer']) if g and len(g) > 3]
for p in baca('taman.json.gz')['batas']: isi.append(Polygon(p).buffer(.5))
# denah tempat bermodel sendiri (CLEAR di kota/tempat.js), dititipkan pemanggil: [x, z, setengah lebar, setengah panjang, putaran]
for x, z, w, l, rot in json.loads(sys.stdin.read() or '[]'): isi.append(translate(rotate(box(-w, -l, w, l), -math.degrees(rot), origin=(0, 0)), x, z))
KOTAK = box(X0 + 3, Z0 + 3, X1 - 3, Z1 - 3); isi = [g for g in isi if not g.is_empty]; TI = STRtree(isi)
def bebas_di(g): return pol(shapely.difference(shapely.intersection(g, KOTAK), unary_union([isi[i] for i in TI.query(g)]))) # tanah yang belum terisi di dalam g
tanda('isi kota terbaca')
# ---- jenis menurut OSM, yang di atas menang
def jenis(t):
    l, a, n, u = t.get('leisure'), t.get('amenity'), t.get('natural'), t.get('landuse')
    if l == 'pitch': return 'main'
    if l == 'playground': return KARET
    if u == 'cemetery' or a == 'grave_yard': return MAKAM
    if u == 'construction': return PROYEK
    if a == 'parking' and t.get('parking') not in ('multi-storey', 'underground'): return ASPAL
    if l in ('park', 'garden', 'golf_course') or u in ('grass', 'recreation_ground', 'orchard', 'plant_nursery', 'farmland'): return RUMPUT
    if n == 'wood' or u == 'forest': return HUTAN
    if n in ('scrub', 'heath', 'grassland') or u in ('greenfield', 'meadow', 'railway'): return SEMAK
    if u == 'brownfield': return PROYEK if t.get('name') is None else ASPAL
    if a in ('marketplace', 'bus_station', 'food_court') or l in ('sports_centre', 'stadium') or u in ('military', 'religious', 'retail') or t.get('place') == 'square': return KONBLOK
URUT = [KARET, MAKAM, PROYEK, ASPAL, HUTAN, SEMAK, RUMPUT, KONBLOK]; J = defaultdict(list); main = []
for e in E:
    j = jenis(e['tags'])
    if j == 'main': main += [(g, e['tags']) for g in petak(e)]
    elif j: J[j] += petak(e)
for t, g in area: J[{0: RUMPUT, 1: RUMPUT, 3: ASPAL}.get(t, 0)].append(g); 
J.pop(0, None)
# ---- lapangan: ukuran garis resmi [setengah panjang, setengah lebar], jarak ke garis tepi, bila muat beberapa dibuat berjajar
VOLI, FUTSAL, BASKET, TENIS, BOLA, BULU = range(6); UKUR = {VOLI: (9, 4.5, 2), FUTSAL: (12.5, 7.5, 1), BASKET: (14, 7.5, 1.2), TENIS: (11.885, 5.485, 3), BULU: (6.7, 3.05, 1)}
def cabang(t, L):
    s = t.get('sport', ''); return TENIS if s.startswith('tennis') else BASKET if s.startswith('basketball') else FUTSAL if 'futsal' in s else BULU if 'badminton' in s else VOLI if 'volley' in s else BOLA if s in ('soccer', 'field_hockey', 'rugby_union') else 'baseball' if s == 'baseball' else 'panah' if s in ('archery', 'swimming') else BOLA if L > 45 else BASKET if L > 24 else FUTSAL
lap = []; milik = []
for g, t in main:
    m = g.minimum_rotated_rectangle
    if m.geom_type != 'Polygon' or g.area < 60 or bebas_di(g).area < .72 * g.area: continue # di dalam gedung olahraga atau tertimpa jalan
    q = list(m.exterior.coords); e1, e2 = [(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) for i in (0, 1)]; l1, l2 = math.hypot(*e1), math.hypot(*e2); (u, L), (v, W) = ((e1, l1), (e2, l2)) if l1 >= l2 else ((e2, l2), (e1, l1)); c = m.centroid; ux, uz = u[0] / L, u[1] / L; j = cabang(t, L)
    if j == 'panah': continue
    if j == 'baseball': # lapangan rumput; berlian tanahnya di sudut yang paling siku
        s = list(g.simplify(1).exterior.coords)[:-1]; n = len(s); sudut = [abs(np.dot(np.subtract(s[i - 1], s[i]), np.subtract(s[(i + 1) % n], s[i])) / (math.dist(s[i - 1], s[i]) * math.dist(s[(i + 1) % n], s[i]) + 1e-6)) - .001 * min(math.dist(s[i - 1], s[i]), math.dist(s[(i + 1) % n], s[i])) for i in range(n)]; i = int(np.argmin(sudut)); a1 = np.subtract(s[i - 1], s[i]); a1 = a1 / np.linalg.norm(a1); a2 = np.subtract(s[(i + 1) % n], s[i]); a2 = a2 / np.linalg.norm(a2); o_ = np.array(s[i]) + (a1 + a2) * 5
        berlian = iris(pol(Polygon([o_ - (a1 + a2) * 3, o_ + a1 * 30 - a2 * 3, o_ + (a1 + a2) * 21, o_ + a2 * 30 - a1 * 3]).buffer(2)), g); dalam = Polygon([o_ + (a1 + a2) * 3, o_ + a1 * 24 + a2 * 3, o_ + (a1 + a2) * 21, o_ + a2 * 24 + a1 * 3]); J['tanah'].append(kurang(berlian, dalam)); J['main_rumput'].append(g); continue
    if j == BOLA:
        oval = g.area < .9 * L * W and L > 110; hl, hw = (min(52.5, L / 2 - 26), min(34, W / 2 - 11)) if oval else (min(56, max(8, L / 2 - 1.6)), min(37, max(5, W / 2 - 1.6))); lap.append([c.x, c.y, math.atan2(uz, ux), hl, hw, 'bola', BOLA, 1.4, 1.4])
        if oval: R = translate(rotate(box(-hl - 4, -hw - 3, hl + 4, hw + 3), math.degrees(math.atan2(uz, ux)), origin=(0, 0)), c.x, c.y).buffer(1); J[TARTAN].append(kurang(g, R)); g = iris(g, R) # lintasan lari mengelilingi lapangan
        J['main_rumput'].append(g); continue
    a_, b_, k = UKUR[j]
    if 2 * a_ + 1 > max(L, 1) and 2 * a_ > W: f = min(1, (L - .6) / (2 * a_), (W - .6) / (2 * b_)); a_, b_ = a_ * f, b_ * f; k = .3
    datar_ = [(math.floor((L + .6) / (2 * a_ + k)), math.floor((W + .6) / (2 * b_ + k)), 0), (math.floor((L + .6) / (2 * b_ + k)), math.floor((W + .6) / (2 * a_ + k)), 1)]; n1, n2, tegak = max(datar_, key=lambda t: min(t[0], 8) * min(t[1], 8)); n1, n2 = max(1, min(n1, 8)), max(1, min(n2, 8)); f = 1
    if n1 * n2 == 1: tegak = 0; f = min(1, (L - .4) / (2 * a_), (W - .4) / (2 * b_))
    la, lb = L / n1, W / n2
    for x in range(n1):
        for y in range(n2): s, w = (x + .5) * la - L / 2, (y + .5) * lb - W / 2; lap.append([c.x + ux * s - uz * w, c.y + uz * s + ux * w, math.atan2(uz, ux) + (math.pi / 2 if tegak else 0), a_ * f, b_ * f, t.get('sport', '')[:9], j, max(.2, (lb if tegak else la) / 2 - a_ * f), max(.2, (la if tegak else lb) / 2 - b_ * f)])
    milik.append(m.buffer(.8, join_style='mitre'))
main_u = unary_union(milik) if milik else Polygon(); rumput_main = unary_union(J.pop('main_rumput', []) or [Polygon()]); tanah_main = unary_union(J.pop('tanah', []) or [Polygon()])
# ---- susun per blok: tiap bidang mengambil yang masih bebas
kolam = [g.buffer(2.6, join_style='mitre') for e in E if e['tags'].get('leisure') == 'swimming_pool' for g in petak(e)] # pelataran kolam renang
ANTRE = [(PROYEK, [tanah_main], 6), (RUMPUT, [rumput_main], 6), (TARTAN, J[TARTAN], 6), (PELAT, kolam, 6)] + [(j, J[j], 12 if j == KARET else 40) for j in URUT]; ANTRE = [(j, l, STRtree(l), m) for j, l, m in ANTRE if l]
def ambil(sisa, lantai, j, G, m):
    if not G: return sisa
    g = iris(sisa, unary_union(G)); g = unary_union(bagian(buka(g, .7), m) or [Polygon()]); lantai[j] = unary_union([lantai[j], g]) if j in lantai else g; return kurang(sisa, g)
def blok1(k):
    B = box(*k); L = B.buffer(TEPI, join_style='mitre'); sisa = kurang(bebas_di(L), main_u); lantai = {}
    for j, l, t, m in ANTRE: sisa = ambil(sisa, lantai, j, [l[i] for i in t.query(L)], m)
    return sisa, lantai, bagian(iris(pol(sisa.buffer(-7.4)), B), .5)
def blok2(t):
    (x0, z0, x1, z1), sisa, lantai, G = t; B = box(x0, z0, x1, z1)
    for j, l in G: sisa = ambil(sisa, lantai, j, l, 30)
    return {j: iris(g, B) for j, g in lantai.items()}
kolam_api = mp.get_context('fork').Pool(8); BLK = [(x, z, min(x + BLOK, X1), min(z + BLOK, Z1)) for x in np.arange(X0, X1, BLOK) for z in np.arange(Z0, Z1, BLOK)]
H1 = kolam_api.map(blok1, BLK, 1); tanda('blok tahap 1')
# ---- citra satelit: petak tanpa keterangan yang jaraknya lebih dari 8 m dari apa pun
SK = {'h': HUTAN, 's': SEMAK, 'r': RUMPUT, 'p': PROYEK, 'k': ASPAL, 'l': SEMAK, 'm': MAKAM}; sat = json.load(open(SAT))['petak']; TS = STRtree([Point(p[:2]) for p in sat]); inti = bagian(unary_union([p.buffer(.05, join_style='mitre') for h in H1 for p in h[2]]), 60); G = defaultdict(list); T_g = STRtree([Point(p) for p in pusat_g]); kena = set(); rel = unary_union([LineString(iris_(d['l'], titik(d['l']), i)) for i in range(len(d['l']['o']) - 1) if d['l']['o'][i + 1] - d['l']['o'][i] >= 4]); shapely.prepare(rel); air_ = unary_union([g for t, g in area if t == 2]); shapely.prepare(air_)
for p in inti:
    k = [int(i) for i in TS.query(p.buffer(6))]; kena.update(k)
    if k: s = max(k, key=lambda i: (p.buffer(1.5).contains(Point(sat[i][:2])), sat[i][2])); j = SK[sat[s][3]]
    else: # petak kecil: menurut tetangganya
        c = p.centroid; n = T_g.query(c.buffer(70)); m = np.mean([luas_g[i] for i in n]) if len(n) else 0; j = SEMAK if rel.distance(c) < 16 or air_.distance(c) < 14 else ASPAL if m > 420 else SEMAK if random.random() < .45 else KONBLOK
    G[j].append(p.buffer(8.6, join_style='mitre', mitre_limit=1.5))
G = [(j, G[j], STRtree(G[j])) for j in (PROYEK, MAKAM, HUTAN, SEMAK, RUMPUT, ASPAL, KONBLOK) if G[j]]; tugas = []
for k, (sisa, lt, _) in zip(BLK, H1): L = box(*k).buffer(TEPI); tugas.append((k, sisa, lt, [(j, [l[i] for i in t.query(L)]) for j, l, t in G]))
H2 = kolam_api.map(blok2, tugas, 1); lantai = {j: pol(unary_union([h[j].buffer(.01, join_style='mitre') for h in H2 if j in h and not h[j].is_empty] or [Polygon()])) for j in {j for h in H2 for j in h}}; proyek = kurang(lantai[PROYEK], tanah_main); lantai.setdefault(KARET, Polygon()); tanda('blok tahap 2')
aspal = lantai.get(ASPAL, Polygon()); kecil = [p for p in bagian(aspal, 1) if p.area < 700]; lantai[ASPAL] = unary_union([p for p in bagian(aspal, 1) if p.area >= 700]); lantai[KONBLOK] = unary_union([lantai.get(KONBLOK, Polygon()), *kecil]) # halaman kecil: konblok
# ---- baris parkir: petak 2,5 x 5 m mengikuti sisi terpanjang, dua baris berhadapan dengan jalan 6 m
def parkirkan(p):
    D = p.buffer(-.45); m = p.minimum_rotated_rectangle
    if D.is_empty or m.geom_type != 'Polygon': return []
    shapely.prepare(D); s = list(p.simplify(1.5).exterior.coords); i = max(range(len(s) - 1), key=lambda i: math.dist(s[i], s[i + 1])); th = math.atan2(s[i + 1][1] - s[i][1], s[i + 1][0] - s[i][0]); ux, uz = math.cos(th), math.sin(th); q = [((x - s[i][0]) * ux + (z - s[i][1]) * uz, (z - s[i][1]) * ux - (x - s[i][0]) * uz) for x, z in s]; u0, u1, v0, v1 = min(a for a, _ in q), max(a for a, _ in q), min(b for _, b in q), max(b for _, b in q); terbaik = None
    for g in np.arange(0, 16, 4): # geser pola sampai paling banyak yang muat
        B = []; n = 0
        for k in range(math.floor((v0 - g) / 16) - 1, math.ceil((v1 - g) / 16) + 1):
            for t, hadap in ((g + k * 16, -1), (g + k * 16 + 11, 1)):
                if t + 5 < v0 or t > v1: continue
                K = [u for u in np.arange(u0 + .4, u1 - 2.5, 2.5)]; X = [[(s[i][0] + a * ux - c * uz, s[i][1] + a * uz + c * ux) for a, c in ((u, t), (u + 2.5, t), (u + 2.5, t + 5), (u, t + 5), (u, t))] for u in K]; ok = D.contains(shapely.polygons(X)).tolist() if K else []; j = 0
                while j < len(ok):
                    if not ok[j]: j += 1; continue
                    e = j
                    while e < len(ok) and ok[e] and e - j < 9: e += 1
                    if e - j >= 2: n += e - j; u = K[j] + (e - j) * 1.25; B.append([round(s[i][0] + u * ux - (t + 2.5) * uz, 2), round(s[i][1] + u * uz + (t + 2.5) * ux, 2), round(th + (math.pi if hadap < 0 else 0), 3), e - j])
                    j = e + 1 # satu petak dikosongkan untuk pohon peneduh
        if terbaik is None or n > terbaik[0]: terbaik = (n, B)
    return terbaik[1] if terbaik else []
kolam_api.close(); kolam_api = mp.get_context('fork').Pool(8)
baris = [b + [k] for k in (ASPAL, KONBLOK) for l in kolam_api.map(parkirkan, bagian(lantai[k], 170), 8) for b in l if k == ASPAL or random.random() < .35] # di halaman konblok hanya sebagian, tanpa garis cat; tanda('baris parkir')
plaza = unary_union([g for e in E if e['tags'].get('place') == 'square' for g in petak(e)]); baris = [b for b in baris if not plaza.contains(Point(b[0], b[1]))] # alun-alun (Taman Fatahillah) hanya untuk pejalan kaki
# ---- proyek: pagar seng keliling, alat berat, krane, kontainer kantor, tumpukan bahan
pagar = []; alat = []
for p in bagian(proyek, 260):
    D = p.buffer(-1.1)
    for q in bagian(D, 200): # terbuka 7 m di sisi yang paling dekat jalan: jalan masuk truk
        R = q.exterior.simplify(.35); c = jalan[TJ.nearest(q)]; m = R.project(shapely.shortest_line(R, c).interpolate(0)); L = R.length; t = sorted({round((m + 3.5 + u) % L, 2) for u in np.arange(0, L - 7, 4)} | {round((m - 3.5) % L, 2)} | {round(R.project(Point(v)), 2) for v in R.coords[:-1] if min(abs(R.project(Point(v)) - m), L - abs(R.project(Point(v)) - m)) > 3.5}, key=lambda u: (u - m - 3.4) % L); K_ = [R.interpolate(u) for u in t]; g = LineString(K_).simplify(.05); pagar.append([[round(x, 2), round(z, 2)] for x, z in g.coords])
    D = p.buffer(-5); shapely.prepare(D); a_, b_, c_, e_ = p.bounds; daftar = [('krane', 7, int(p.area > 2600) + int(p.area > 14000)), ('ekskavator', 6, max(1, int(p.area / 3800))), ('kontainer', 5, 1 + int(p.area > 2500)), ('bahan', 4, max(2, int(p.area / 900)))]; ada = []
    for n, jr, byk in daftar:
        for _ in range(min(byk, 14)):
            for _ in range(60):
                x, z = random.uniform(a_, c_), random.uniform(b_, e_)
                if D.contains(Point(x, z)) and p.buffer(-jr).contains(Point(x, z)) and all(math.hypot(x - u, z - v) > jr + w for u, v, w in ada): ada.append((x, z, jr)); alat.append([round(x, 1), round(z, 1), n, round(random.uniform(0, 6.283), 2)]); break
# ---- perabot taman: lampu, bangku, dan tong sampah di sepanjang tepi taman; lampu sorot di sudut lapangan besar
perabot = []; TB = STRtree(BS := bagian(lantai[RUMPUT], 1))
for e in E:
    if e['tags'].get('leisure') != 'park' and 'RPTRA' not in e['tags'].get('name', ''): continue
    for g in petak(e):
        for p in bagian(pol(g.buffer(-2.2)), 120):
            R = p.exterior; n = 0
            for u in np.arange(5, R.length - 3, 11.5):
                k, l = R.interpolate(u), R.interpolate(u + .5); n += 1; w = ('lampu', 'bangku', 'sampah')[n % 3 if n % 3 < 2 or n % 6 == 2 else 1]
                if any(BS[i].contains(k) for i in TB.query(k)) and all(math.hypot(k.x - q[0], k.y - q[1]) > 7 for q in perabot[-60:]): dx, dz = l.y - k.y, k.x - l.x; s_ = 1 if not p.contains(Point(k.x + dx, k.y + dz)) else -1; perabot.append([round(k.x, 2), round(k.y, 2), w, round(math.atan2(dx * s_, dz * s_), 2)])
for l in lap:
    if l[6] == BOLA and l[3] > 26:
        c, s_ = math.cos(l[2]), math.sin(l[2])
        for u in (-1, 1):
            for v in (-1, 1): x, z = l[0] + c * u * (l[3] * .72) - s_ * v * (l[4] + 4), l[1] + s_ * u * (l[3] * .72) + c * v * (l[4] + 4); bebas_di(Point(x, z).buffer(.8)).area > 1.9 and perabot.append([round(x, 2), round(z, 2), 'sorot', round(math.atan2(l[0] - x, l[1] - z), 2)])
bermain = [[round(p.representative_point().x, 1), round(p.representative_point().y, 1), round(random.uniform(0, 6.28), 2)] for p in bagian(lantai[KARET], 60)]; karet = []
for e in E: # RPTRA dan taman interaktif: alas karet dan alat bermain di titik paling lapang
    if 'RPTRA' not in e['tags'].get('name', '') and 'nteraktif' not in e['tags'].get('name', ''): continue
    for g in petak(e):
        for p in sorted(bagian(iris(lantai[RUMPUT], g), 150), key=lambda p: -p.area)[:1]:
            o_ = polylabel(p, .5); jr = p.exterior.distance(o_)
            if jr > 5: karet.append(o_.buffer(min(6.5, jr - .5), quad_segs=6)); bermain.append([round(o_.x, 1), round(o_.y, 1), round(random.uniform(0, 6.28), 2)])
karet = unary_union(karet or [Polygon()]); lantai[RUMPUT] = pol(lantai[RUMPUT].difference(karet)); lantai[KARET] = unary_union([lantai[KARET], karet])
# ---- tulis bidang per petak 150 m, dipotong kisi tanah 15 m supaya permukaannya mengikuti lereng
o = bytearray(); zz = lambda v: v * 2 if v >= 0 else -v * 2 - 1
def vi(v):
    while v > 127: o.append(v & 127 | 128); v >>= 7
    o.append(v)
def iris_kisi(t):
    j, p0 = t; out = []; p0 = p0.simplify(.12); shapely.prepare(p0); a_, b_, c_, e_ = p0.bounds
    for i in range(math.floor((a_ - X0) / SEL), math.ceil((c_ - X0) / SEL)):
        for n in range(math.floor((b_ - Z0) / SEL), math.ceil((e_ - Z0) / SEL)):
            K_ = box(X0 + i * SEL, Z0 + n * SEL, X0 + (i + 1) * SEL, Z0 + (n + 1) * SEL)
            if not p0.intersects(K_): continue
            for p in ([K_] if p0.contains(K_) else bagian(iris(pol(p0), K_), .3)): cc = [np.array(R.coords)[:-1] for R in [p.exterior, *p.interiors]]; out.append((i * SEL // PETAK, n * SEL // PETAK, j, [q for q in cc if len(q) > 2]))
    return out
T = defaultdict(list); luas = {j: round(g.area / 1e4, 1) for j, g in sorted(lantai.items())}; kolam_api.close(); kolam_api = mp.get_context('fork').Pool(8)
for l in kolam_api.map(iris_kisi, [(j, p) for j, g in sorted(lantai.items()) for p in bagian(g, 3)], 16):
    for tx, tz, j, cc in l: T[(tx, tz)].append((j, cc))
kolam_api.close(); tanda('kisi')
vi(len(T))
for (tx, tz), H in sorted(T.items()):
    vi(tx); vi(tz); vi(len(H)); ox, oz = X0 + tx * PETAK, Z0 + tz * PETAK
    for j, cc in H:
        o.append(j); vi(len(cc))
        for q in cc:
            vi(len(q)); px = pz = 0
            for x, z in q: s, t = round((x - ox) / KUANTUM), round((z - oz) / KUANTUM); vi(zz(s - px) << 2); vi(zz(t - pz)); px, pz = s, t
isi_b = gzip.compress(bytes(o), 9); open(KOTA + 'lahan.bin.gz', 'wb').write(isi_b)
hasil = {'baris': baris, 'lap': [[round(v, 3) if isinstance(v, float) else v for v in l] for l in lap], 'proyek': pagar, 'perabot': perabot + alat + [[x, z, 'main', r_] for x, z, r_ in bermain]}; s = gzip.compress(json.dumps(hasil, separators=(',', ':')).encode(), 9); open(KOTA + 'lahan.json.gz', 'wb').write(s)
print('luas ha', luas, 'bidang', sum(len(h) for h in T.values()), 'KB', len(isi_b) // 1024, '+', len(s) // 1024, 'satelit terpakai', len(kena), 'dari', len(sat), 'petak kecil', len(inti), 'mobil muat', sum(b[3] for b in baris), 'baris', len(baris), 'lapangan', Counter(l[6] for l in lap), 'proyek', len(pagar), Counter(a[2] for a in alat), 'bermain', len(bermain), 'perabot', Counter(q[2] for q in perabot))
if len(sys.argv) > 4:
    from PIL import Image, ImageDraw; s = .5; im = Image.new('RGB', (int((X1 - X0) * s), int((Z1 - Z0) * s)), (60, 60, 64)); D = ImageDraw.Draw(im); w = {7: (185, 160, 135), 8: (205, 200, 190), 11: (200, 170, 110), 12: (120, 180, 80), 13: (140, 150, 60), 14: (110, 110, 118), 15: (160, 220, 160), 16: (40, 90, 40), 17: (200, 70, 50), 18: (230, 120, 60)}
    for (tx, tz), H in T.items():
        for j, cc in H: D.polygon([((x - X0) * s, (z - Z0) * s) for x, z in cc[0]], fill=w[j])
    for x, z, t, n, _ in baris: c, e = math.cos(t) * n * 1.25, math.sin(t) * n * 1.25; D.line([((x - c - X0) * s, (z - e - Z0) * s), ((x + c - X0) * s, (z + e - Z0) * s)], fill=(255, 255, 255))
    for l in lap: D.ellipse([(l[0] - X0) * s - 4, (l[1] - Z0) * s - 4, (l[0] - X0) * s + 4, (l[1] - Z0) * s + 4], fill=(40, 120, 255))
    im.save(sys.argv[4])
