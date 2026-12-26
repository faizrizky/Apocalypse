# Lantai halaman tiap bangunan: ruang kosong di sekitar gedung (setelah jalan, trotoar, air, dan lahan) dibagi ke gedung terdekat, bahannya menurut golongan gedungnya.
# python -I scripts/halaman.py scripts/kelas-gedung.txt.gz assets/city/ [pratinjau.png]   (perlu: numpy, shapely; stdin: CLEAR seperti lahan.py); keluar: halaman.bin.gz: daftar petak [tx, tz, panjang isi], lalu isi tiap petak seperti trotoar.bin.gz
# kelas-gedung: satu huruf per gedung, hasil kelas() di kota/pagar.js: r rumah, l lain (ruko), p pasar dan stasiun, k kantor, n negara, s sekolah, i ibadah, g gereja, h sehat, u hunian, t teknis, d kedutaan, - dilewati.
# Jenis bidang: 7 konblok, 8 pelat batu, 12 rumput, 14 aspal, 19 semen plester, 20 keramik teras.
import sys, json, gzip, math, time, multiprocessing as mp, numpy as np, shapely
from shapely import Polygon, LineString, Point, box, STRtree, unary_union
from shapely.affinity import rotate, translate
from collections import defaultdict
KELAS, KOTA = sys.argv[1:3]; PETAK, KUANTUM, SEL, BLOK, TEPI = 150, .05, 30, 300, 20; mulai = time.time(); tanda = lambda n: print(f'{time.time() - mulai:5.1f} dtk', n, file=sys.stderr, flush=True)
d = json.load(gzip.open(KOTA + 'city.json.gz')); U = d['u'] * 2; X0, Z0, X1, Z1 = [v / 2 for v in d['slab']]; kl = gzip.open(KELAS).read().decode()
titik = lambda A: np.array(A['c'], float).reshape(-1, 2) / U; iris_ = lambda A, C, i: C[A['o'][i] // 2:A['o'][i + 1] // 2]; acak = lambda i, k: (math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1
def pol(g): g = g if g.is_valid else shapely.make_valid(g); return g if g.geom_type in ('Polygon', 'MultiPolygon') else unary_union([q for q in getattr(g, 'geoms', []) if q.geom_type in ('Polygon', 'MultiPolygon')])
def aman(f, a, b): # kisi pembulatan kadang membuat lubang tak bertuan: ulangi tanpa pembulatan pada bidang yang dirapikan
    try: return pol(f(a, b, grid_size=.005))
    except shapely.errors.GEOSException: return pol(f(a.buffer(0), b.buffer(0)))
kurang = lambda a, b: aman(shapely.difference, a, b); iris = lambda a, b: aman(shapely.intersection, a, b); bagian = lambda g, m: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > m]
def lebar(g, e): # pelebaran bersudut tajam kadang gagal pada bidang bercabang rumit: sederhanakan 3 cm, lalu sudut tumpul
    for f in (lambda: g.buffer(e, join_style='mitre'), lambda: pol(g.simplify(.03)).buffer(e, join_style='mitre'), lambda: g.buffer(e, quad_segs=2)):
        try: return f()
        except shapely.errors.GEOSException: pass
    raise RuntimeError('pelebaran gagal') # jangan diam-diam mengosongkan satu blok
buka = lambda g, e: lebar(lebar(g, -e), e)
def bidang(f): # berkas petak -> daftar poligon dunia (baca() di trotoar.js)
    b = gzip.open(KOTA + f).read(); i = 0; out = []
    def vi():
        nonlocal i; v = s = 0
        while True:
            c = b[i]; i += 1; v |= (c & 127) << s; s += 7
            if c < 128: return v
    zz = lambda v: (v >> 1) ^ -(v & 1)
    for _ in range(vi()):
        ox, oz = X0 + vi() * PETAK, Z0 + vi() * PETAK
        for _ in range(vi()):
            j = b[i]; i += 1; nr = vi(); R = []
            if j in (0, 4): vi()
            for _ in range(nr):
                x = z = 0; q = []
                for _ in range(vi()): x += zz(vi() >> 2); z += zz(vi()); q.append((ox + x * KUANTUM, oz + z * KUANTUM))
                R.append(q)
            if len(R[0]) > 2: out.append(Polygon(R[0], [r for r in R[1:] if len(r) > 2]))
    return [pol(g) for g in shapely.buffer(np.array(out), .01, join_style='mitre')]
g_ = d['b']; C = titik(g_); ged = []; no = []
for i in range(len(g_['h'])):
    q = iris_(g_, C, i)
    if len(q) > 2: ged.append(pol(Polygon(q))); no.append(i)
ged = np.array(ged); no = np.array(no); TG = STRtree(ged); isi = []; ruas = []; r = d['r']; C = titik(r)
for i in range(len(r['k'])):
    q = iris_(r, C, i)
    if len(q) > 1 and r['y'][i] == 0: isi.append(LineString(q).buffer(max(r['w'][i], 1.2) / 2 + .12, cap_style='flat', quad_segs=3)); r['k'][i] != 8 and ruas.append(LineString(q))
with mp.get_context('fork').Pool(3) as P_: isi += sum(P_.map(bidang, ('trotoar.bin.gz', 'lahan.bin.gz', 'taman.bin.gz'), 1), [])
for A, w in ((d['l'], lambda i: 3.), (d['w'], lambda i: d['w']['w'][i] / 2 + .6)):
    C = titik(A); isi += [LineString(q).buffer(w(i), quad_segs=3) for i in range(len(A['o']) - 1) if len(q := iris_(A, C, i)) > 1]
for c in json.load(gzip.open(KOTA + 'kereta.json.gz'))['chains']: q = np.array(c['p'], float).reshape(-1, 3); len(q) > 1 and (q[:, 2] <= 1).any() and isi.append(LineString(q[:, :2]).buffer(2.4, quad_segs=3))
a = d['a']; C = titik(a); isi += [pol(Polygon(iris_(a, C, i))).buffer(.3) for i in range(len(a['t'])) if a['t'][i] == 2 and a['o'][i + 1] - a['o'][i] >= 6]; isi += [Polygon(p).buffer(.4) for p in json.load(gzip.open(KOTA + 'taman.json.gz'))['batas']]
for x, z, w, l, rot in json.loads(sys.stdin.read() or '[]'): isi.append(translate(rotate(box(-w, -l, w, l), -math.degrees(rot), origin=(0, 0)), x, z))
isi = np.array([g if g.is_valid else pol(g) for g in isi if not g.is_empty]); TI = STRtree(isi); TJ = STRtree(ruas); KOTAK = box(X0 + 2, Z0 + 2, X1 - 2, Z1 - 2); tanda('kota terbaca')
# jangkauan halaman (m), pilihan bahan, dan peluang jalur hijau di dalam pagar
ATUR = {'r': (5.5, None, 0), 'l': (9, None, 0), 'p': (12, None, 0), 'k': (16, [(.38, 8), (.7, 7), (1, 14)], .25), 'n': (18, [(.55, 7), (1, 14)], .8), 's': (18, [(.45, 19), (1, 7)], .6), 'i': (9, [(.45, 20), (1, 7)], .2), 'g': (10, [(1, 7)], .6), 'h': (14, [(.5, 14), (1, 7)], .5), 'u': (16, [(.65, 7), (.85, 14), (1, 8)], .9), 't': (12, [(.5, 14), (1, 19)], .1), 'd': (14, [(.6, 7), (1, 8)], 1)}
def bahan(i, k, luas):
    q = acak(i, 1)
    if k == 'r': return 12 if luas > 70 and q > .72 else 20 if q < .2 else 7 if q < .48 else 19
    if k in 'lp': return 14 if luas > 160 and q > .7 else 7 if q < .36 else 19
    return next(j for b, j in ATUR[k][1] if q <= b)
def blok(k):
    B = box(*k); L = B.buffer(TEPI, join_style='mitre'); n = TG.query(L); sisa = kurang(iris(L, KOTAK), unary_union(np.concatenate([isi[TI.query(L)], ged[n]]))); sisa = buka(sisa, .32); hasil = defaultdict(list)
    if sisa.is_empty or not len(n): return []
    lt = [(i, kl[no[i]]) for i in n if kl[no[i]] != '-']; urut = sorted(lt, key=lambda t: ('kdnshugitplr'.index(t[1]), t[0])); milik = defaultdict(list)
    for tahap in (1.6, 4, 99): # makin jauh makin belakangan: pembagian mendekati gedung terdekat
        S = bagian(sisa, .4); shapely.prepare(S); TS = STRtree(S); S = list(S); ambil = []
        for i, c in urut:
            R = ATUR[c][0]
            if tahap > 4 and R <= 4: continue
            z = ged[i].buffer(min(tahap, R), join_style='mitre', mitre_limit=1.6)
            for s in TS.query(z):
                if S[s] is None or not S[s].intersects(z): continue
                g = iris(S[s], z)
                if g.area > .15: milik[i].append(g); S[s] = kurang(S[s], g); S[s] = None if S[s].is_empty else S[s]
        sisa = unary_union([s for s in S if s is not None] or [Polygon()])
    # sisa antara halaman dan jalan: bahu keras, bukan tanah kosong; satu bahan per bidang supaya tidak tambal sulam
    for s in bagian(buka(iris(sisa, lebar(unary_union([ged[i].buffer(13, quad_segs=2) for i, _ in lt] or [Polygon()]), .0)), .45), 5):
        c = s.representative_point(); q = acak(math.floor(c.x / 60), math.floor(c.y / 60)); hasil[19 if q < .52 else 7 if q < .84 else 14].append(s)
    for i, c in urut:
        if i not in milik: continue
        g = unary_union([lebar(m, .01) for m in milik[i]])
        if not g.intersects(B): continue
        luas = g.area; j = bahan(int(no[i]), c, luas)
        if luas < (32 if c == 'r' else 14 if c in 'lp' else 4): continue # sela sempit antar rumah: semen polos dari tanah dasar (city.js)
        R, _, hijau = ATUR[c]
        if (hijau and luas > 90 and acak(int(no[i]), 2) < hijau) or (c == 'r' and j == 12): # jalur hijau di dekat pagar, terputus di jalan masuk
            pg = ged[i]; p0 = pg.centroid; t = TJ.nearest(p0); a_, b_ = shapely.shortest_line(pg, ruas[t]).coords; dekat = pg.buffer(1.5 if c == 'r' else max(5.5, R * .5), join_style='mitre'); jalur = LineString([a_, b_]).buffer(1.7 if c == 'r' else 5, cap_style='square'); h = buka(kurang(kurang(g, dekat), jalur), .8); keras = (7 if acak(int(no[i]), 3) < .6 else 19) if c == 'r' else j
            if not h.is_empty: hasil[12].append(h); g = kurang(g, h); j = keras
            elif c == 'r': j = keras
        if not (j == 19 and c == 'r'): hasil[j].append(g)
    return [(j, iris(pol(unary_union([lebar(q, .01) for q in l])), B)) for j, l in hasil.items()]
def iris_kisi(t):
    j, p0 = t; out = []; p0 = p0.simplify(.15); shapely.prepare(p0); a_, b_, c_, e_ = p0.bounds
    for i in range(math.floor((a_ - X0) / SEL), math.ceil((c_ - X0) / SEL)):
        for n in range(math.floor((b_ - Z0) / SEL), math.ceil((e_ - Z0) / SEL)):
            K_ = box(X0 + i * SEL, Z0 + n * SEL, X0 + (i + 1) * SEL, Z0 + (n + 1) * SEL)
            if p0.intersects(K_):
                for p in bagian(iris(pol(p0), K_), .5): cc = [np.array(R.coords)[:-1] for R in [p.exterior, *[h for h in p.interiors if Polygon(h).area > .2]]]; out.append((i * SEL // PETAK, n * SEL // PETAK, j, [q for q in cc if len(q) > 2]))
    return out
def kerja(k): return [(j, x) for j, g in blok(k) for p in bagian(buka(g, .3), 3) for x in iris_kisi((j, p))], k
if __name__ == '__main__':
    BLK = [(x, z, min(x + BLOK, X1), min(z + BLOK, Z1)) for x in np.arange(X0, X1, BLOK) for z in np.arange(Z0, Z1, BLOK)]
    if len(sys.argv) > 4: BLK = BLK[::int(sys.argv[4])]
    T = defaultdict(list); luas = defaultdict(float)
    with mp.get_context('fork').Pool(8) as P:
        for l, k in P.imap_unordered(kerja, BLK, 1):
            for _, (tx, tz, j, cc) in l: T[(tx, tz)].append((j, cc)); luas[j] += Polygon(cc[0]).area / 1e4
    tanda('halaman'); zz = lambda v: v * 2 if v >= 0 else -v * 2 - 1; kepala = bytearray(); isi_ = bytearray()
    def vi(o, v):
        while v > 127: o.append(v & 127 | 128); v >>= 7
        o.append(v)
    vi(kepala, len(T))
    for (tx, tz), H in sorted(T.items()):
        o = bytearray(); vi(o, len(H)); ox, oz = X0 + tx * PETAK, Z0 + tz * PETAK
        for j, cc in sorted(H, key=lambda t: (t[0], *t[1][0][0])):
            o.append(j); vi(o, len(cc))
            for q in cc:
                vi(o, len(q)); px = pz = 0
                for x, z in q: s, t = round((x - ox) / KUANTUM / 2) * 2, round((z - oz) / KUANTUM / 2) * 2; vi(o, zz(s - px) << 2); vi(o, zz(t - pz)); px, pz = s, t
        vi(kepala, tx); vi(kepala, tz); vi(kepala, len(o)); isi_ += o
    o = kepala + isi_
    s = gzip.compress(bytes(o), 9); len(sys.argv) > 4 or open(KOTA + 'halaman.bin.gz', 'wb').write(s); print('luas ha', {j: round(v, 1) for j, v in sorted(luas.items())}, 'bidang', sum(map(len, T.values())), 'KB', len(s) // 1024)
    if len(sys.argv) > 3 and sys.argv[3]:
        from PIL import Image, ImageDraw; s = 1.2; im = Image.new('RGB', (2400, 1500), (40, 40, 44)); D = ImageDraw.Draw(im); w = {7: (185, 130, 105), 8: (215, 212, 200), 12: (110, 175, 75), 14: (100, 100, 112), 19: (165, 165, 160), 20: (235, 200, 160)}; ax, az = X0 + 3600, Z0 + 6600
        for (tx, tz), H in T.items():
            for j, cc in H: D.polygon([((x - ax) * s, (z - az) * s) for x, z in cc[0]], fill=w[j])
        for g in ged[TG.query(box(ax, az, ax + 2000, az + 1250))]: D.polygon([((x - ax) * s, (z - az) * s) for x, z in g.exterior.coords] if g.geom_type == 'Polygon' else [(0, 0), (0, 0)], fill=(90, 40, 40))
        im.save(sys.argv[3])
