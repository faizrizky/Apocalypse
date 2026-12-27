# Trotoar, median, dan isian aspal di sudut persimpangan sebagai poligon, dihitung dari jalan OSM di city.json.gz.
# python -I scripts/trotoar.py assets/city/city.json.gz assets/city/kereta.json.gz assets/city/trotoar.bin.gz   (perlu: numpy, shapely)
import sys, json, gzip, math, struct, multiprocessing as mp, numpy as np, shapely
from shapely import LineString, Polygon, Point, box, STRtree, unary_union
from collections import defaultdict
KOTA, KERETA, KELUAR = sys.argv[1:4]; PETAK = 150; KUANTUM = .05; G = .002 # m; G: kisi pembulatan supaya operasi poligonnya tidak gagal
TROTOAR = [0, 1.5, 4, 3, 1.9, 0, 0, 0, 0]; KANSTIN = .28 # lebar trotoar per kelas jalan (m); sama dengan WALK di roads.js
d = json.load(gzip.open(KOTA)); r = d['r']; U = d['u'] * 2; X0, Z0, X1, Z1 = [v / 2 for v in d['slab']]; C = np.array(r['c'], float).reshape(-1, 2) / U
ujung = defaultdict(int); simpul = defaultdict(list)
for i in range(len(r['k'])):
    a, b = r['o'][i] // 2, r['o'][i + 1] // 2
    if r['y'][i]:
        for k in (a, b - 1): ujung[tuple(C[k])] += 1
def datar(i, L): # sama dengan lift() di roads.js: jembatan pendek yang berdiri sendiri dianggap jalan biasa
    if not r['y'][i]: return True
    a, b = r['o'][i] // 2, r['o'][i + 1] // 2 - 1; return L.length < 60 and ujung[tuple(C[a])] < 2 and ujung[tuple(C[b])] < 2
J = [] # (garis, kelas, lebar, satu arah, nomor jalan di city.json.gz)
for i in range(len(r['k'])):
    k = r['k'][i]; p = C[r['o'][i] // 2:r['o'][i + 1] // 2]
    if k == 7 or len(p) < 2: continue
    L = LineString(p)
    if L.length < .5 or not datar(i, L): continue
    J.append((L, k, max(r['w'][i], 1.2), r['ow'][i], i)); a, b = tuple(p[0]), tuple(p[-1]); n = len(J) - 1
    for j, q in enumerate(map(tuple, p)): simpul[q] += [n] if q in (a, b) else [n, n]
JT = STRtree([j[0] for j in J]); SP = [(Point(q), max(J[n][2] for n in l), min(J[n][1] for n in l)) for q, l in simpul.items() if len(l) >= 3]; ST = STRtree([s[0] for s in SP])
SB = [(Point(q), min(J[n][2] / 2 for n in l), min(J[n][2] / 2 + KANSTIN + TROTOAR[J[n][1]] for n in l) if all(TROTOAR[J[n][1]] for n in l) else 0) for q, l in simpul.items() if len(l) == 2]; BT = STRtree([s[0] for s in SB]) # sambungan dua ruas: ujung datarnya ditutup cakram supaya tidak bercelah di tikungan
TP = [] # ruas yang lebarnya berbeda di sambungan: aspal ruas yang sempit melebar berangsur sampai selebar tetangganya
for q, l in simpul.items():
    if len(l) != 2 or l[0] == l[1] or abs(J[l[0]][2] - J[l[1]][2]) < .5: continue
    a, c = sorted(l, key=lambda n: J[n][2]); g = J[a][0]; P = min(14, g.length * .8); balik = math.dist(g.coords[0], q) > .01; kiri, kanan = [], []
    for f in (0, .25, .5, .75, 1):
        s = g.length - P * f if balik else P * f; m, e, h = g.interpolate(s), g.interpolate(max(0, s - .5)), g.interpolate(min(g.length, s + .5)); t = math.hypot(h.x - e.x, h.y - e.y) or 1; w = J[a][2] / 2 + (J[c][2] - J[a][2]) / 2 * (1 - f * f * (3 - 2 * f)); nx, nz = -(h.y - e.y) / t * w, (h.x - e.x) / t * w; kiri.append((m.x + nx, m.y + nz)); kanan.append((m.x - nx, m.y - nz))
    p = Polygon(kiri + kanan[::-1]); TP += [p if p.is_valid else p.buffer(0)]
TT = STRtree(TP)
b = d['b']; BC = np.array(b['c'], float).reshape(-1, 2) / U; GD = [Polygon(BC[b['o'][i] // 2:b['o'][i + 1] // 2]) if b['o'][i + 1] - b['o'][i] >= 6 else Point(0, 0) for i in range(len(b['h']))]; GD = [g if g.is_valid else g.buffer(0) for g in GD]; GT = STRtree(GD)
kr = json.load(gzip.open(KERETA)); REL = []
for c in kr['chains']:
    p = np.array(c['p'], float).reshape(-1, 3); g = [tuple(q[:2]) for q in p if q[2] < .8]
    if len(g) > 1: REL.append(LineString(g).buffer(3, cap_style='flat'))
RT = STRtree(REL) if REL else None
def bagian(g, kecil): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > kecil]
def pulau(nama): # pulau bundaran di sekeliling tugu, tanpa kolamnya: pelataran batu, bukan trotoar
    q = next((a for a in d['art'] if a[2] and nama in a[2]), None)
    if not q: return Polygon(), Polygon()
    p = Point(q[0] / U, q[1] / U); A = d['a']; AC = np.array(A['c'], float).reshape(-1, 2) / U; g = p.buffer(75, quad_segs=32).difference(unary_union([J[n][0].buffer(J[n][2] / 2, quad_segs=6) for n in JT.query(p.buffer(90)) if J[n][1] < 8]).buffer(1.5).buffer(-1.5)); g = next((b for b in (g.geoms if hasattr(g, 'geoms') else [g]) if b.contains(p)), Polygon())
    kolam = unary_union([bundar(Polygon(AC[A['o'][i] // 2:A['o'][i + 1] // 2]).buffer(0)) for i in range(len(A['t'])) if A['t'][i] == 2 and A['o'][i + 1] - A['o'][i] >= 6 and Polygon(AC[A['o'][i] // 2:A['o'][i + 1] // 2]).buffer(0).intersects(p)]); q = np.array(g.exterior.coords)[:-1]
    for _ in range(3): n = np.roll(q, -1, 0); q = np.stack([q * .75 + n * .25, q * .25 + n * .75], 1).reshape(-1, 2) # tepi luarnya lengkung halus; sisanya diisi aspal
    bus = unary_union([J[n][0].buffer(J[n][2] / 2 + KANSTIN, quad_segs=6) for n in JT.query(p.buffer(90)) if J[n][1] == 8]) # jalur TransJakarta menyerempet pelataran: pelatarannya yang mengalah
    return g, max(bagian(Polygon(q).intersection(kolam.centroid.buffer(math.sqrt(kolam.area / math.pi) + 12.5, quad_segs=24)).difference(kolam).difference(bus), 1), key=lambda b: b.area) # lebar pelataran 12,5 m menurut foto udara
def bundar(g): # kolam yang hampir lingkaran di OSM memang lingkaran (aturan yang sama di city.js)
    return Point(g.centroid).buffer(math.sqrt(g.area / math.pi), quad_segs=24) if g.area > 300 and 4 * math.pi * g.area / g.length ** 2 > .965 else g
UTUH, PULAU = pulau('Selamat Datang')
def lawan(n): # jalan kembar: ada jalan searah lain yang berlawanan di sisi kanan, jadi sisi kanannya median
    L, k, w, ow, _ = J[n]
    if not ow or k > 4: return False
    m = L.interpolate(.5, True); q = L.interpolate(min(L.length, L.project(m) + 1)); q0 = L.interpolate(max(0, L.project(m) - 1)); dx, dz = q.x - q0.x, q.y - q0.y; l = math.hypot(dx, dz) or 1; dx, dz = dx / l, dz / l
    T = LineString([(m.x, m.y), (m.x - dz * (w / 2 + 34), m.y + dx * (w / 2 + 34))]) # kanan arah jalan (z ke selatan)
    for o in JT.query(T):
        if o == n: continue
        M, k2, w2, ow2, _ = J[o]
        if k2 == 8: continue
        t = M.intersection(T)
        if t.is_empty or not ow2 or k2 > 4: continue
        s = M.project(t if t.geom_type == 'Point' else t.centroid); a, c = M.interpolate(max(0, s - 1)), M.interpolate(min(M.length, s + 1))
        if (c.x - a.x) * dx + (c.y - a.y) * dz < -.6 * M.length ** 0: return True
    return False
def pol(g): # hanya bidangnya dan selalu sah: titik dan garis sisa operasi dibuang
    if not g.is_valid: g = shapely.make_valid(g)
    if g.geom_type in ('Polygon', 'MultiPolygon'): return g
    return unary_union([q for p in getattr(g, 'geoms', []) for q in (p.geoms if hasattr(p, 'geoms') else [p]) if q.geom_type == 'Polygon'])
def kurang(a, b): return pol(shapely.difference(pol(a), pol(b), grid_size=G))
def iris(a, b): return pol(shapely.intersection(pol(a), pol(b), grid_size=G))
def gabung(a, b): return pol(shapely.union(pol(a), pol(b), grid_size=G))
def buka(g, e): return g.buffer(-e, join_style='mitre').buffer(e, join_style='mitre') # buang serpihan yang lebih tipis dari 2e
def per_jalan(L, urut): # trotoar dibelah menurut jalan induknya; ubinnya digambar searah jalan itu (trotoar.js)
    if urut is None: return [(p, -1) for p in L]
    H = []
    for p in L:
        sisa, B, tepi = p, [], p.boundary; milik = [(tepi.intersection(J[n][0].buffer(J[n][2] / 2 + .4, cap_style='flat')).length, n) for n in urut if J[n][0].dwithin(p, J[n][2] / 2 + .4)]
        for l, n in sorted(milik, key=lambda a: (-a[0], a[1])): # yang paling panjang menempel di kanstin didahulukan
            if sisa.is_empty or l < 1: continue
            s = pol(J[n][0].buffer(J[n][2] / 2 + KANSTIN + TROTOAR[J[n][1]] + .1, cap_style='flat')); a = iris(sisa, s)
            if a.is_empty: continue
            B += [[q, n] for q in bagian(a, 0)]; sisa = kurang(sisa, s)
        B += [[q, -1] for q in bagian(sisa, 0)]; besar = [b for b in B if b[0].area >= 1.5 and b[1] >= 0]
        for q, n in B: # serpihan ikut tetangga dengan sambungan terpanjang
            if besar and not (q.area >= 1.5 and n >= 0): t = max(besar, key=lambda b: b[0].buffer(.02).intersection(q).area); m = gabung(t[0].buffer(G, join_style='mitre'), q); t[0] = m if m.geom_type == 'Polygon' else t[0]; H += [] if m.geom_type == 'Polygon' else [(q, t[1])]
        H += [(b[0], b[1]) for b in besar] if besar else [(p, min(urut, key=lambda n: J[n][0].distance(p)))]
    return [(p, J[n][4]) for p, n in H if not p.is_empty]
def petak(t):
    tx, tz = t; K = box(X0 + tx * PETAK, Z0 + tz * PETAK, X0 + (tx + 1) * PETAK, Z0 + (tz + 1) * PETAK); B = K.buffer(28); ids = JT.query(B)
    if not len(ids): return None
    P = [(n, J[n][0].buffer(J[n][2] / 2, cap_style='flat', quad_segs=5)) for n in ids if J[n][0].intersects(B)]
    if not P: return None
    jalan = unary_union([pol(p) for _, p in P] + [SP[s][0].buffer(SP[s][1] / 2 * .98, quad_segs=5) for s in ST.query(B)] + [SB[s][0].buffer(SB[s][1], quad_segs=5) for s in BT.query(B)]); isi = jalan.buffer(.6, join_style='mitre').buffer(-.6, join_style='mitre')
    for s in ST.query(B): # sudut membulat di persimpangan
        q, w, k = SP[s]; e = 6 if k <= 3 else 4.5 if k == 4 else 2.6; near = q.buffer(w / 2 + e * 1.6 + 3); isi = gabung(isi, iris(iris(jalan, near.buffer(12)).buffer(e, quad_segs=6).buffer(-e, quad_segs=6), near))
    for s in TT.query(B): isi = gabung(isi, TP[s])
    if UTUH.intersects(B): isi = kurang(gabung(isi, iris(Polygon(UTUH.exterior), B)), Polygon(PULAU.exterior))
    penuh = isi; hasil = []; halang = [GD[i].buffer(.12, join_style='mitre') for i in GT.query(B) if GD[i].area > 1] + ([REL[i] for i in RT.query(B)] if RT else []); halang = unary_union([pol(h) for h in [penuh] + halang])
    med = unary_union([pol(J[n][0].buffer(J[n][2] / 2 + 4.2, single_sided=True)) for n, _ in P if lawan(n)]) if any(J[n][3] for n, _ in P) else Polygon() # z ke selatan, jadi kanan jalan = kiri menurut shapely
    med = kurang(med, halang) if not med.is_empty else med
    jl = [J[n][0].buffer(J[n][2] / 2 + KANSTIN + TROTOAR[J[n][1]], cap_style='flat', quad_segs=5) for n, _ in P if TROTOAR[J[n][1]]] + [SB[s][0].buffer(SB[s][2], quad_segs=5) for s in BT.query(B) if SB[s][2]]; jl = kurang(unary_union([pol(p) for p in jl]), halang) if jl else Polygon()
    jl = kurang(jl, med.buffer(.01)) if not med.is_empty else jl
    plaza = iris(PULAU, B) if PULAU.intersects(B) else Polygon()
    if not plaza.is_empty: jl = kurang(jl, plaza.buffer(.6)); med = kurang(med, plaza.buffer(.6)) if not med.is_empty else med
    jl = pol(buka(jl, .3).buffer(-.7).buffer(.7, quad_segs=4)) if not jl.is_empty else jl # ujung strip dan sudutnya membulat, bukan terpotong tumpul
    utama = unary_union([pol(p) for n, p in P if J[n][1] <= 3]); utama = utama.buffer(.9) if not utama.is_empty else utama; tepi = penuh.buffer(.22, join_style='mitre')
    lebar = [pol(p) for n, p in P if J[n][1] in (2, 3)]; pandu = Polygon() # ubin pemandu tunanetra: jalur 32 cm, 1,6 m dari kanstin, hanya di trotoar lebar
    if lebar and not jl.is_empty: L = unary_union(lebar); t = penuh.buffer(KANSTIN + 1.6); pandu = buka(iris(kurang(iris(t.buffer(.32), L.buffer(5)), t), jl.buffer(-.35)), .13)
    besar = unary_union([pol(p) for n, p in P if J[n][1] <= 4])
    dalam = jl.buffer(-.03); urut = sorted((n for n, _ in P if TROTOAR[J[n][1]]), key=lambda n: (J[n][1], -J[n][2], n))
    for g, jenis in ((pandu, 4), (jl, 0), (med, 1), (plaza, 5), (kurang(isi, jalan), 2)):
        g = g.simplify(.05) if jenis == 4 else buka(g, .3 if jenis in (0, 1, 5) else .02).simplify(.05) if not g.is_empty else g; 
        if jenis == 2: g = unary_union([p.buffer(.06, join_style='mitre') for p in bagian(g, .3)]) # sedikit menindih jalan supaya sambungannya rapat
        for p, induk in per_jalan([p for p in bagian(iris(g, K), (.5 if jenis == 4 else 1.5 if jenis in (0, 1, 5) else .08))], urut if jenis in (0, 4) else None):
            j = jenis if jenis != 1 or p.buffer(-.8).area > 1 else 3; cincin = []; dekat = j == 2 and p.intersects(besar)
            for ring in [p.exterior, *p.interiors]:
                q = np.array(ring.coords)[:-1]
                if len(q) < 3: continue
                f = []
                for a, c in zip(q, np.roll(q, -1, 0)):
                    m = (a + c) / 2; m_ = Point(m); e = min(m[0] - K.bounds[0], K.bounds[2] - m[0], m[1] - K.bounds[1], K.bounds[3] - m[1]); lurus = min(abs(a[0] - c[0]), abs(a[1] - c[1])) < 1e-6
                    f.append(int(dekat) if j == 2 else 0 if (e < 1e-6 and lurus) or j == 4 or (j == 0 and dalam.contains(m_)) else (3 if utama.contains(m_) else 2) if tepi.contains(m_) else 1)
                cincin.append((q, f))
            if cincin: hasil.append((j, cincin, induk))
    return (tx, tz, hasil) if hasil else None
def vi(o, v):
    while v > 127: o.append(v & 127 | 128); v >>= 7
    o.append(v)
zz = lambda v: v * 2 if v >= 0 else -v * 2 - 1
def sandi(tx, tz, H): # satu petak -> byte
    o = bytearray(); vi(o, tx); vi(o, tz); vi(o, len(H)); ox, oz = X0 + tx * PETAK, Z0 + tz * PETAK
    for j, cc, induk in H:
        o.append(j); vi(o, len(cc)); j in (0, 4) and vi(o, induk + 1)
        for q, f in cc:
            vi(o, len(q)); px = pz = 0
            for (x, z), e in zip(q, f): a, c = round((x - ox) / KUANTUM), round((z - oz) / KUANTUM); vi(o, zz(a - px) << 2 | e); vi(o, zz(c - pz)); px, pz = a, c
    return bytes(o)
def buka_sandi(b): # berkas lama -> {(tx, tz): byte}, untuk mengganti beberapa petak saja
    i = 0; P = {}
    def v():
        nonlocal i; r = s = 0
        while True:
            c = b[i]; i += 1; r |= (c & 127) << s; s += 7
            if c < 128: return r
    for _ in range(v()):
        a = i; t = (v(), v())
        for _ in range(v()):
            j = b[i]; i += 1; n = v(); j in (0, 4) and v()
            for _ in range(n):
                for _ in range(v() * 2): v()
        P[t] = b[a:i]
    return P
if __name__ == '__main__': # argumen keempat "tx,tz;tx,tz": hanya petak itu yang dihitung ulang, sisanya diambil dari berkas keluaran yang ada
    NX, NZ = math.ceil((X1 - X0) / PETAK), math.ceil((Z1 - Z0) / PETAK); T = [(x, z) for z in range(NZ) for x in range(NX)]; P = {}
    if len(sys.argv) > 4: T = [tuple(map(int, t.split(','))) for t in sys.argv[4].split(';')]; P = buka_sandi(gzip.decompress(open(KELUAR, 'rb').read()))
    if len(T) > 400: mp.set_start_method('fork'); R = mp.Pool(6).imap(petak, T, 16)
    else: R = map(petak, T)
    for t, h in zip(T, R):
        baru = sandi(*h) if h else None; print('petak', t, 'sama' if P.get(t) == baru else 'berubah') if len(sys.argv) > 4 else None; P.pop(t, None) if baru is None else P.__setitem__(t, baru)
    o = bytearray(); vi(o, len(P)); [o.extend(P[t]) for t in sorted(P, key=lambda t: (t[1], t[0]))]; g = gzip.compress(bytes(o), 9); open(KELUAR, 'wb').write(g); print('petak', len(P), 'KB', len(g) // 1024)
