# Gedung yang di peta jauh lebih pendek daripada ukuran satelit (jumlah lantai di OSM sering salah atau sudah lama) dinaikkan ke tinggi terukurnya; menara yang sudah melewati batas ukur satelit (99 m) diberi tinggi dari daftar bernama.
# python3 scripts/tinggi-satelit.py <city.json.gz> <raster dari city-heights.mjs> [--tulis]    (perlu numpy, shapely)    Ubah hanya kalau seluruh denahnya memang tinggi, supaya rumah di sebelah menara tidak ikut naik.
import sys, json, gzip, math
import numpy as np
F, RAS = sys.argv[1:3]; TULIS = '--tulis' in sys.argv; d = json.load(gzip.open(F)); U = 2 * d['u']; b = d['b']; o, c = b['o'], b['c']
f = open(RAS, 'rb'); H = json.loads(f.readline()); W, T = H['W'], H['H']; R = np.frombuffer(f.read(), np.uint8).reshape(T, W) / 2
LON, LAT, MX, MZ = 106.82752125, -6.1836195, 110672.318, 110574
def utm(lat, lon):
    a = 6378137; f = 1 / 298.257223563; e2 = f * (2 - f); ep = e2 / (1 - e2); r = math.pi / 180; p = lat * r; l = (lon - 105) * r; s, k = math.sin(p), math.cos(p); t = math.tan(p); N = a / math.sqrt(1 - e2 * s * s); A = k * l; C = ep * k * k; t2 = t * t
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * math.sin(4 * p) - 35 * e2 ** 3 / 3072 * math.sin(6 * p))
    return 500000 + .9996 * N * (A + (1 - t2 + C) * A ** 3 / 6), 1e7 + .9996 * (M + N * t * (A * A / 2 + (5 - t2 + 9 * C + 4 * C * C) * A ** 4 / 24))
P0, PX, PZ = utm(LAT, LON), utm(LAT, LON - .03), utm(LAT - .05, LON); ux = [(P0[i] - PX[i]) / (.03 * MX) for i in (0, 1)]; uz = [(PZ[i] - P0[i]) / (.05 * MZ) for i in (0, 1)]
def ukur(i, geser=(0, 0)): # sebaran tinggi satelit di dalam denah gedung i: persen 25, 50, 75; luas (m2)
    q = np.array(c[o[i]:o[i + 1]], float).reshape(-1, 2) / U + geser; x, z = q[:, 0], q[:, 1]; X = (P0[0] + x * ux[0] + z * uz[0] - H['E0']) / 2; Y = (H['N1'] - P0[1] - x * ux[1] - z * uz[1]) / 2
    x0, x1, y0, y1 = max(0, int(X.min())), min(W, int(X.max()) + 1), max(0, int(Y.min())), min(T, int(Y.max()) + 1)
    if x1 <= x0 or y1 <= y0: return None
    gx, gy = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); m = np.zeros(gx.shape, bool); n = len(X)
    for a in range(n): e = a - 1; dy = Y[e] - Y[a]; dy = dy if dy else 1e-9; m ^= ((Y[a] > gy) != (Y[e] > gy)) & (gx < (X[e] - X[a]) * (gy - Y[a]) / dy + X[a])
    v = R[y0:y1, x0:x1][m]; return (*np.percentile(v, (25, 50, 75)), m.sum() * 4) if len(v) > 20 else None
# dicek satu per satu pada citra udara: podium dan bangunan rendah yang ukurannya tercampur menara di atas atau di sebelahnya; petak yang ternyata bayangan, kolam, atau proyek
PODIUM = {80, 81, 91, 125, 241, 1422, 2010, 4267, 8070, 8071, 9896, 11053, 14273, 14913, 62101, 93758, 93804, 93854, 94004, 94028, 94114, 94260, 94878, 152123}
BUKAN = [(-1308, 3589), (-1254, 4294), (-3853, -619), (-3931, -1744), (-4121, -1226), (-3268, 1951), (-1596, 3759), (661, 4470), (-1842, 4606), (-1498, 4622), (-3153, 4755), (-1286, 4825), (-3366, 4868), (-501, 5158), (-294, 5806), (-2744, 6092), (-4128, -1965), (64, -2), (-3028, 4425), (-3146, 219), (-204, 420), (424, -845), (-1475, -99), (-629, 953), (-1029, 3030), (-645, 4976), (-675, 5558)]
if __name__ == '__main__':
    ubah = []
    for i in range(len(b['h'])):
        h = b['h'][i]; 
        if h < 3 or o[i + 1] - o[i] < 6 or i in PODIUM: continue
        q = np.array(c[o[i]:o[i + 1]]).reshape(-1, 2) / U
        if np.ptp(q[:, 0]) * np.ptp(q[:, 1]) < 250: continue
        s = ukur(i)
        if not s or s[3] < 250 or s[1] < 25 or s[1] < 1.3 * h: continue
        rata = s[0] >= .75 * s[1]
        if not rata and (s[3] < 500 or s[0] < .45 * s[1] or s[0] < 1.1 * h): continue # menara di atas podium: pakai nilai tengahnya
        ubah.append((i, h, float(round(s[2 if rata else 1] * 2) / 2), s[3], q[:, 0].mean(), q[:, 1].mean()))
    print('gedung yang jauh terlalu pendek:', len(ubah)); print('>=60 m:', sum(u[2] >= 60 for u in ubah))
    for u in sorted(ubah, key=lambda u: u[1] - u[2])[:12]: print(u[0], u[1], '->', u[2], int(u[3]), 'm2 di', round(u[4]), round(u[5]))
    for i, _, h, *_ in ubah: b['h'][i] = h; b['lv'][i] = max(1, round((h - 2) / 3.8))
    # ---- menara yang denahnya tidak ada sendiri (di OSM hanya podiumnya, atau belum digambar): denahnya diambil dari petak satelit yang tinggi ----
    from shapely import Polygon, STRtree, LineString, box, unary_union
    B = [Polygon(np.array(c[o[i]:o[i + 1]], float).reshape(-1, 2) / U).buffer(0) if o[i + 1] - o[i] > 5 else Polygon() for i in range(len(b['h']))]; BT = STRtree(B); r = d['r']; w = d['w']; garis = lambda q, i: np.array(q['c'][q['o'][i]:q['o'][i + 1]], float).reshape(-1, 2) / U
    L = [LineString(p).buffer(max(r['w'][i], 1.2) / 2 + 1) for i in range(len(r['k'])) if r['y'][i] >= 0 and r['k'][i] < 6 for p in [garis(r, i)] if len(p) > 1 and np.ptp(p, 0).any()] + [LineString(p).buffer(w['w'][i] / 2 + 1) for i in range(len(w['w'])) for p in [garis(w, i)] if len(p) > 1]; LT = STRtree(L)
    det = ux[0] * uz[1] - ux[1] * uz[0]; peta = lambda X, Y: (((X := H['E0'] + X * 2 - P0[0]) * uz[1] - (Y := H['N1'] - Y * 2 - P0[1]) * uz[0]) / det, (ux[0] * Y - ux[1] * X) / det + 4) # +4 m: selisih letak satelit dan OSM, diukur pada 337 menara
    lihat = R < 35; baru = []; slab = [v / 2 for v in d['slab']]; KHUSUS = ('mosque', 'church', 'place_of_worship', 'monument', 'train_station', 'construction', 'stadium')
    for y, x in zip(*np.nonzero(~lihat)):
        if lihat[y, x]: continue
        lihat[y, x] = True; S = [(y, x)]; I = []
        while S:
            p = S.pop(); I.append(p)
            for q in ((p[0] - 1, p[1]), (p[0] + 1, p[1]), (p[0], p[1] - 1), (p[0], p[1] + 1)):
                if 0 <= q[0] < T and 0 <= q[1] < W and not lihat[q]: lihat[q] = True; S.append(q)
        if len(I) < 100: continue
        I = np.array(I); v = R[I[:, 0], I[:, 1]]; I = I[v >= .62 * np.percentile(v, 90)]; X, Y = peta(I[:, 1] + .5, I[:, 0] + .5); hr = R[I[:, 0], I[:, 1]]
        dekat = [int(j) for j in BT.query(box(X.min(), Y.min(), X.max(), Y.max()).buffer(12)) if b['h'][j] >= .6 * np.percentile(hr, 75)]; ada = unary_union([B[j].buffer(5) for j in dekat]) if dekat else Polygon()
        g = unary_union([box(a - 1, e - 1, a + 1, e + 1) for a, e in zip(X, Y)]).buffer(.3).buffer(-2.5).difference(ada).buffer(-4).buffer(4, join_style='mitre') # tepi yang kabur dipangkas, sisipan di antara menara yang sudah ada dibuang
        for t in getattr(g, 'geoms', [g]):
            if t.area < 260: continue
            k = t.minimum_rotated_rectangle; sisi = [math.dist(k.exterior.coords[e], k.exterior.coords[e + 1]) for e in (0, 1)]
            if t.area < .74 * k.area or min(sisi) < 13 or max(sisi) > 5 * min(sisi) or any(math.dist(q, k.centroid.coords[0]) < 14 for q in BUKAN): continue # serpihan di sela menara
            t = k; X2 = [L[j] for j in LT.query(t, predicate='intersects')]; u = t.difference(unary_union(X2)) if X2 else t; u = max(getattr(u, 'geoms', [u]), key=lambda g: g.area)
            if u.geom_type != 'Polygon' or u.area < 260 or u.area < .6 * t.area or not (slab[0] + 8 < u.centroid.x < slab[2] - 8 and slab[1] + 8 < u.centroid.y < slab[3] - 8): continue
            K = [int(j) for j in BT.query(u, predicate='intersects')]
            if any(b['h'][j] < 3 and B[j].intersection(u).area > .1 * u.area or d['types'][b['t'][j]] in KHUSUS and B[j].intersection(u).area > .15 * u.area for j in K): continue # punya model sendiri, atau proyek yang belum berdiri
            m = np.array([u.contains(box(a - .1, e - .1, a + .1, e + .1)) for a, e in zip(X, Y)]); h = float(np.percentile(hr[m], 60)) if m.sum() > 30 else 0
            if h < 35: continue
            alas = max(K, key=lambda j: B[j].intersection(u).area, default=None); baru.append((u, round(h * 2) / 2, alas if alas is not None and B[alas].intersection(u).area > .3 * u.area else None))
    print('menara dari satelit:', len(baru), 'di atas podium', sum(a is not None for *_, a in baru)); [print(f'  {h} m {u.area:.0f} m2 di {u.centroid.x:.0f} {u.centroid.y:.0f}', a, a is not None and b['h'][a]) for u, h, a in sorted(baru, key=lambda q: -q[1] * q[0].area)]
    if TULIS:
        for u, h, a in baru: c += [int(q) for q in np.rint(np.array(u.simplify(.3).exterior.coords)[:-1] * U).ravel()]; o.append(len(c)); b['h'].append(h); b['t'].append(b['t'][a] if a is not None else 0); b['lv'].append(max(1, round((h - 2) / 3.8))); b['col'].append(b['col'][a] if a is not None else 0)
        gzip.GzipFile(F, 'wb', 9, mtime=0).write(json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode()); print('ditulis', len(b['h']))
