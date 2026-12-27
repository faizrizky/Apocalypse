# Lebar tiap ruas jalan dari jumlah lajur OSM. Tag width di OSM sering tebakan (Sudirman empat lajur ditulis 5 m), jadi hanya dipercaya kalau masuk akal untuk jumlah lajurnya.
# Lebar per lajur dicocokkan dengan foto satelit (hanya dilihat): Gunung Sahari 3 lajur 10 m, Asia Afrika 3 lajur 10 m, Kuningan Persada 2 lajur 7 m.
# python -I scripts/lebar-jalan.py assets/city/city.json.gz <osm.json dari Overpass, way highway dengan geom> [coba]   lalu scripts/jembatan.mjs dan scripts/trotoar.py. Aman dijalankan berulang.
import gzip, json, math, re, sys, collections
LAJUR = [3.55, 3.4, 3.3, 3.25, 3.1, 3, 3, 0, 3.6]; BAHU = [1.4, .6, .4, .3, .3, 0, 0, 0, .2] # m per lajur dan tepi aspal, menurut kelas jalan city.json
# diukur di foto satelit (hanya dilihat): lebih lebar dari lajur yang tercatat. [awalan nama atau None, x, z, radius (dunia), lebar]
UKUR = [(None, 1560, 4935, 190, 12), ('Sudirman Central Business District', 0, 0, 1e9, 8.8), ('Jalan Denpasar Raya', 0, 0, 1e9, 8), ('Jalan Kuningan Barat Raya', 0, 0, 1e9, 8)] # Lingkar Mega Kuningan (puteran Ritz-Carlton); SCBD
KELAS = dict(motorway=0, trunk=1, primary=2, secondary=3, tertiary=4, residential=5, unclassified=5, living_street=6, service=6, busway=8)
def angka(v): m = re.match(r'[\d.]+', str(v or '').replace(',', '.')); return float(m[0]) if m else 0
def lebar(k, lajur, tag, umum=0, link=False): # umum: jumlah lajur yang paling lazim di jalan bernama sama
    if k in (5, 6): return 0 # gang dan jalan lingkungan: lajurnya hanya nominal dan lebarnya tidak punya pembanding, jadi dibiarkan
    if not lajur: return tag if 3 <= tag <= 16 else 0
    dasar = lajur * LAJUR[k] + BAHU[k]
    if lajur == 1: dasar = 4.6 if link or not tag else min(max(tag, 4), LAJUR[k] * max(umum, 1.6) + BAHU[k]) # satu lajur bertag lebar = jalan yang garis lajurnya tidak dicatat
    if lajur == 2 and k >= 3: return tag if 3.6 <= tag / 2 <= 4.6 else 7.6 # jalan dua lajur kelas menengah: 7 sampai 9 m dari kanstin ke kanstin (Tanah Abang II, Agus Salim, Denpasar Raya, Kuningan Barat)
    return tag if tag and lajur > 1 and 2.9 <= tag / lajur <= 4 else dasar
if __name__ == '__main__':
    import numpy as np, shapely; from shapely import LineString, Polygon, Point, STRtree
    F, OSM = sys.argv[1:3]; d = json.load(gzip.open(F)); r = d['r']; U = 2 * d['u']; nama = d['street']; W = []; G = []; per = collections.defaultdict(collections.Counter)
    for w in json.load(open(OSM))['elements']:
        t = w['tags']; h = t.get('highway', ''); k = KELAS.get(h.replace('_link', '')); p = [((g['lon'] - 106.82752125) * 110672.318, (-6.1836195 - g['lat']) * 110574) for g in w.get('geometry', []) if g]
        if k is None or len(p) < 2: continue
        W.append((k, t, h.endswith('_link'))); G.append(LineString(p)); per[t.get('name')][angka(t.get('lanes'))] += G[-1].length if k <= 4 and t.get('name') else 0
    T = STRtree(G); N = len(r['k']); L = [None] * N; baru = list(r['w'])
    for i in range(N):
        k = r['k'][i]; p = np.array(r['c'][r['o'][i]:r['o'][i + 1]], float).reshape(-1, 2) / U
        if k == 7 or len(p) < 2 or np.abs(np.diff(p, axis=0)).sum() < .5: continue
        L[i] = g = LineString(p); Q = [g.interpolate(f, True) for f in (.25, .5, .75)]; b = None
        for q in T.query(g.buffer(4)):
            kk, t, link = W[q]; e = sum(G[q].distance(m) for m in Q) + 3 * (kk != k) + 1.5 * ((t.get('name') or '') != (nama[r['n'][i]] or '')) + 2 * ((angka(t.get('layer')) > 0) != (r['y'][i] > 0))
            if b is None or e < b[0]: b = (e, t, link)
        if b and b[0] < 6: v = lebar(k, angka(b[1].get('lanes')), angka(b[1].get('width')), max(per[b[1].get('name')], key=per[b[1].get('name')].get) if b[1].get('name') and per[b[1]['name']] else 0, b[2]); baru[i] = v or baru[i]
        if k in (3, 4, 5) and not r['y'][i]:
            for n_, x, z, R_, v in UKUR:
                if (nama[r['n'][i]].startswith(n_) if n_ else not r['n'][i] and k == 3) and math.hypot(Q[1].x + 1717.75 - x, Q[1].y - 104.75 - z) < R_: baru[i] = v
    # jalan kembar yang berdampingan tidak boleh saling menindih, dan aspal tidak boleh masuk gedung
    I = [i for i in range(N) if L[i] is not None and r['k'][i] in (0, 1, 2, 3, 4, 8)]; JT = STRtree([L[i] for i in I]); B = d['b']; BC = np.array(B['c'], float).reshape(-1, 2) / U; GD = [Polygon(BC[B['o'][i] // 2:B['o'][i + 1] // 2]) for i in range(len(B['h'])) if B['o'][i + 1] - B['o'][i] >= 6]; GT = STRtree(GD)
    arah = lambda g, s: (lambda a, b: ((b.x - a.x) / (math.hypot(b.x - a.x, b.y - a.y) or 1), (b.y - a.y) / (math.hypot(b.x - a.x, b.y - a.y) or 1)))(g.interpolate(max(0, s - 1)), g.interpolate(min(g.length, s + 1))); jepit = 0; hasil = list(baru)
    for i in I:
        g = L[i]; k = r['k'][i]; n = max(1, int(g.length // 12)); batas = []; gd = []
        for j in range(n):
            s = (j + .5) * g.length / n; m = g.interpolate(s); dx, dz = arah(g, s); c = 99
            for q in JT.query(m.buffer(24)):
                o = I[q]
                if o == i or (r['y'][o] > 0) != (r['y'][i] > 0): continue
                t = L[o].project(m); e = L[o].interpolate(t); D = m.distance(e); ex, ez = arah(L[o], t)
                if D < 2.2 or t < .5 or t > L[o].length - .5 or abs(dx * ex + dz * ez) < .96: continue # menyatu atau bersilangan
                c = min(c, 2 * (D - (1.3 if r['y'][i] else .3)) * baru[i] / (baru[i] + baru[o]))
            batas.append(c)
            if not r['y'][i]:
                q = GT.query(m.buffer(12)); gd.append(min((GD[u].distance(m) for u in q), default=99) * 2 - .8)
        lama = baru[i]; c = float(np.percentile(batas, 25)); minim = max(2.75 * (r['ln'][i] or 1), 3) if k != 8 else 3.4
        v = min(lama, max(c, minim))
        if gd: v = min(v, max(float(np.percentile(gd, 8 if k == 4 else 25)), (2.2 if k == 4 else 2.75) * max(r['ln'][i], 1), 3)) # jalan lingkungan yang diapit rumah memang lebih sempit dari ukuran lajur
        jepit += v < lama - .1; hasil[i] = v
    ubah = [i for i in range(N) if abs(round(hasil[i] * 4) / 4 - r['w'][i]) > .2]; km = collections.Counter(); 
    for i in ubah: km[r['k'][i]] += L[i].length / 1000
    if 'rinci' in sys.argv: C_ = collections.Counter(); [C_.update({(r['k'][i], r['w'][i], round(hasil[i] * 4) / 4): round(L[i].length)}) for i in ubah if r['k'][i] > 4]; print(C_.most_common(16))
    print('berubah', len(ubah), 'ruas', {k: round(v, 1) for k, v in sorted(km.items())}, 'km; dijepit', jepit)
    for n_ in ('Jalan Jenderal Sudirman', 'Jalan Hajjah R. Rasuna Said', 'Jalan Gunung Sahari Raya', 'Jalan Pattimura', 'Jalan Gajah Mada', 'Jalan Profesor Doktor Satrio', 'Jalan Tentara Pelajar', 'Jalan Imam Bonjol', 'Tol Dalam Kota Jakarta'):
        c = collections.Counter(); a = collections.Counter()
        for i in I:
            if nama[r['n'][i]] == n_: c[f"{r['ln'][i]}x{round(hasil[i] * 4) / 4}"] += L[i].length; a[f"{r['ln'][i]}x{r['w'][i]}"] += L[i].length
        print(n_, '|', ' '.join(f'{k}:{v:.0f}' for k, v in a.most_common(5)), '=>', ' '.join(f'{k}:{v:.0f}' for k, v in c.most_common(5)))
    if 'coba' not in sys.argv: r['w'] = [round(v * 4) / 4 for v in hasil]; r['w'] = [int(v) if v == int(v) else v for v in r['w']]; open(F, 'wb').write(gzip.compress(json.dumps(d, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
