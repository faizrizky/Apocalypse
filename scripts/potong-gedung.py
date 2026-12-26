# Gedung yang denahnya menjorok ke badan jalan atau rel dipotong di tepinya: denah OSM dan garis tengah jalan sering meleset beberapa meter, jadi tembok berdiri di aspal dan kereta menembus rumah.
# Jembatan gedung dan atap (bridge, roof) dibiarkan: digantung di kota/city.js; stasiun dibiarkan: diratakan di sana dan diganti model. Gedung yang terbelah menjadi dua: potongan terbesar memakai nomor lama, sisanya nomor baru di akhir, jadi nomor gedung di berkas lain tetap berlaku.
# python -I scripts/potong-gedung.py assets/city/city.json.gz assets/city/kereta.json.gz   (perlu: numpy, shapely; aman dijalankan ulang) lalu node scripts/sisi.mjs
import gzip, json, sys, os, numpy as np, shapely
from shapely import LineString, Polygon, STRtree, unary_union
F, REL = sys.argv[1:3]; d = json.load(gzip.open(F)); k = json.load(gzip.open(REL)); S = d['u'] * 2; b, r = d['b'], d['r']; N = len(b['h']); nama = {i for i, _ in d['names']}; dirF = os.path.dirname(F)
def milik(f): B = gzip.open(os.path.join(dirF, f)).read(); return {i: g['n'] for g in json.loads(B[4:4 + int.from_bytes(B[:4], 'little')])['g'] for i in [g['i'], *g['l']]}
model = {**milik('negara.bin.gz'), **milik('umum.bin.gz')} # punya model sendiri, bentuknya tidak ikut denah
JENIS = [d['types'][t] for t in b['t']]; R = [np.array(b['c'][b['o'][i]:b['o'][i + 1]], float).reshape(-1, 2) / S for i in range(N)]
G = np.array([(lambda g: g if g.is_valid else g.buffer(0))(Polygon(p)) if len(p) > 2 else Polygon() for p in R], dtype=object); A = shapely.area(G)
# jalan parkir dan servis yang di aslinya ada di dalam gedung: dilipat jadi satu titik (nomor ruasnya dipakai berkas lain), supaya tidak tergambar menembus tembok
TM = STRtree([G[i].buffer(-1) for i in model]); IM = list(model); lipat = 0
for i in range(len(r['k'])):
    o0, o1 = r['o'][i], r['o'][i + 1]; p = np.array(r['c'][o0:o1], float).reshape(-1, 2) / S
    if r['k'][i] not in (4, 5, 6) or r['y'][i] or len(p) < 2 or not np.ptp(p, 0).any(): continue
    L = LineString(p)
    if any(L.intersection(G[IM[j]]).length > .8 * L.length for j in TM.query(L, predicate='intersects')): r['c'][o0:o1] = r['c'][o0:o0 + 2] * len(p); lipat += 1
print('jalan dalam gedung dilipat', lipat)
K = [] # koridor yang harus bebas
for i in range(len(r['k'])):
    c = r['k'][i]; p = np.array(r['c'][r['o'][i]:r['o'][i + 1]], float).reshape(-1, 2) / S
    if c == 7 or r['y'][i] or len(p) < 2 or not np.ptp(p, 0).any(): continue
    K.append(LineString(p).buffer(max(r['w'][i], 1.2) / 2 + (.3 if c <= 5 or c == 8 else -.1), cap_style='flat', join_style='mitre', mitre_limit=2))
for c in k['chains']:
    p = np.array(c['p'], float).reshape(-1, 3); run = []
    for q in [*p, None]:
        if q is not None and -.5 < q[2] < .8: run.append(q[:2]); continue
        if len(run) > 1: K.append(LineString(run).buffer(2.7, cap_style='flat'))
        run = []
LAY = STRtree([LineString(np.array(r['c'][r['o'][i]:r['o'][i + 1]], float).reshape(-1, 2) / S).buffer(r['w'][i] / 2) for i in range(len(r['k'])) if r['y'][i] > 0 and r['k'][i] <= 5 and r['o'][i + 1] - r['o'][i] > 3])
for i in range(N): # sisa atap peron lama yang ditembus jalan layang
    if JENIS[i] == 'train_station' and b['h'][i] > 6 and i not in nama and len(LAY.query(G[i], predicate='intersects')): b['h'][i] = .3
T = STRtree(K); q = T.query(G, predicate='intersects'); per = {}
for i, j in zip(*q): per.setdefault(int(i), []).append(int(j))
def bagian(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon']
def rapi(p): p = p.buffer(-.4, join_style='mitre').buffer(.4, join_style='mitre'); return [s.simplify(.12) for s in bagian(p) if s.area > 9]
sisa = []; potong = rata = belah = 0; luas = 0.
for i, L in per.items():
    if b['h'][i] <= .3 or JENIS[i] in ('bridge', 'roof', 'train_station', 'transportation') or A[i] < 1: continue
    X = unary_union([K[j] for j in L]); masuk = shapely.area(shapely.intersection(G[i], X))
    if masuk < 1.2: continue
    if i in model:
        if masuk > 25: sisa.append((round(masuk), i, model[i]))
        continue
    s = sorted((p for g in bagian(shapely.difference(G[i], X)) for p in rapi(g)), key=lambda p: -p.area)
    if not s or sum(p.area for p in s) < .22 * A[i]:
        if i not in nama: b['h'][i] = .3; rata += 1
        elif s: R[i] = np.array(s[0].exterior.coords)[:-1]; potong += 1
        continue
    R[i] = np.array(s[0].exterior.coords)[:-1]; potong += 1; luas += masuk
    for p in s[1:]:
        if p.area < 14: continue
        R.append(np.array(p.exterior.coords)[:-1]); belah += 1
        for f in ('h', 't', 'lv', 'col'): b[f].append(b[f][i])
c, o = [], [0]
for p in R: c += [int(v) for v in np.rint(p * S).ravel()]; o.append(len(c))
b['c'], b['o'] = c, o; open(F, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode(), 9)); print('dipotong', potong, 'diratakan', rata, 'potongan baru', belah, 'luas m2', round(luas), 'dari', N)
print('bermodel sendiri dan masih menjorok:', len(sisa), sorted(sisa, reverse=True)[:40])
