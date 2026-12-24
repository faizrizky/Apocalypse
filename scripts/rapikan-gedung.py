# Gedung bertindih di city.json.gz: yang tertelan gedung lain diratakan, yang dindingnya berimpit dimundurkan 0,5 m, atap sama tinggi diturunkan sedikit. Tanpa ini dindingnya berkedip.
# python -I scripts/rapikan-gedung.py assets/city/city.json.gz   (perlu: numpy, shapely; aman dijalankan ulang)
import sys, json, gzip, numpy as np, shapely
from shapely import Polygon, STRtree
F = sys.argv[1]; d = json.load(gzip.open(F)); S = d['u'] * 2; b = d['b']; N = len(b['h']); R = [np.array(b['c'][b['o'][i]:b['o'][i + 1]], float).reshape(-1, 2) / S for i in range(N)]; h = b['h']; nama = {i for i, _ in d['names']}
G = np.array([(lambda g: g if g.is_valid else g.buffer(0))(Polygon(p)) if len(p) > 2 else Polygon() for p in R], dtype=object); A = shapely.area(G)
q = STRtree(G).query(G, predicate='intersects'); m = q[0] < q[1]; i, j = q[0][m], q[1][m]; I = shapely.area(shapely.intersection(G[i], G[j])); k = I > .5
def tepi(p): a = .5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]); e = np.roll(p, -1, 0) - p; l = np.hypot(*e.T); return e / np.maximum(l, 1e-9)[:, None] * np.sign(a), l
def impit(x, y): # ada dinding searah yang sebidang dan menindih lebih dari 1 m
    p, r = R[x], R[y]; u, l = tepi(p); v, w = tepi(r)
    for a in np.flatnonzero(l > 1):
        for c in np.flatnonzero((w > 1) & (v[:, 0] * u[a, 0] + v[:, 1] * u[a, 1] > .9998)):
            if abs((r[c] - p[a]) @ np.array([-u[a, 1], u[a, 0]])) > .12: continue
            s, t = sorted([p[a] @ u[a], p[(a + 1) % len(p)] @ u[a]]), sorted([r[c] @ u[a], r[(c + 1) % len(r)] @ u[a]])
            if min(s[1], t[1]) - max(s[0], t[0]) > 1: return True
    return False
rata = mundur = turun = 0; P = [(x, y) if A[x] < A[y] else (y, x) for x, y in zip(i[k], j[k])]; hilang = set()
for (kecil, besar), a in zip(P, I[k]):
    if h[kecil] <= .3 or h[besar] <= .3: continue
    if a > .9 * A[kecil] and h[kecil] <= h[besar] + .1 and not (kecil in nama and besar not in nama and h[besar] < 4): h[kecil] = .3; rata += 1; hilang.add(kecil)
    elif abs(h[kecil] - h[besar]) < .15: h[kecil] = round(max(1, h[kecil] - .4), 2); turun += 1
for putaran in range(5): # menara bertingkat (Wisma 46) butuh beberapa putaran: tiap tingkat mundur setengah meter dari tingkat di bawahnya
    kena = {kecil if h[kecil] >= h[besar] or A[kecil] < .5 * A[besar] else besar for kecil, besar in P if h[kecil] > .3 and h[besar] > .3 and impit(kecil, besar)}
    if not kena: break
    for n in kena:
        g = Polygon(R[n]).buffer(0).buffer(-.5, join_style='mitre'); g = max(g.geoms, key=lambda s: s.area) if g.geom_type == 'MultiPolygon' else g
        if not g.is_empty and g.area > .5 * A[n]: R[n] = np.rint(np.array(g.exterior.coords)[:-1] * S) / S; mundur += 1
c, o = [], [0]
for p in R: c += [int(v) for v in np.rint(p * S).ravel()]; o.append(len(c))
b['c'], b['o'] = c, o; open(F, 'wb').write(gzip.compress(json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode(), 9)); print('diratakan', rata, 'dimundurkan', mundur, 'diturunkan', turun, 'dari', N)
