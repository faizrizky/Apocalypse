# Denah dua bangunan integrasi antarmoda, dipakai blender-integrasi.py.
# CSW (Cakra Selaras Wahana): dari gambar arsitek Studio Lawang (denah lantai dasar, lantai 1, tampak selatan) dan foto udara: x ke timur, y ke utara, meter, titik 0 = pusat cincin.
# JPM Dukuh Atas: tapaknya dari denah OSM "Jembatan Penyebrangan Multiguna Dukuh Atas", titik 0 = dunia (1475, 2130).
# <python dengan shapely> scripts/integrasi-denah.py <jalan-csw.json> <jalan-jpm.json> <lain-jpm.json> <keluaran.json> [gambar.png]   (jalan: [kelas, lebar, [[x, y]…]] di sekitar titik 0; lain: rel dan bidang air)
import json, sys, math
from shapely.geometry import Point, Polygon, LineString, MultiPoint, box
from shapely.ops import unary_union
JALAN, JALAN2, LAIN2, OUT = sys.argv[1:5]; RI, RO, SK = 29.6, 33.9, 1.7 # kaca dalam dan luar cincin; sumbu koridor 13
bulat = lambda x, y, r: Point(x, y).buffer(r, 32)
cincin = bulat(0, 0, RO).difference(bulat(0, 0, RI))
lobus = Polygon([(-57.5, SK + 4.6), (-49, 10.6), (-41.9, 13.9), (-35.7, 16), (-29.5, 16), (-28, -18.6), (-32.9, -13.9), (-38.3, -11.4), (-41.9, -10.2), (-50, -7.3), (-57.5, SK - 4.6)]).union(bulat(-57.5, SK, 4.6))
kapsul = LineString([(21.2, SK), (47.4, SK)]).buffer(4.2, 32)
tangkai = Polygon([(-7.4, -31), (7.4, -31), (6.6, -40), (4.4, -59.6), (-4.4, -59.6), (-6.6, -40)]).union(bulat(0, -59.6, 4.4))
blok = Polygon([(-35.6, 20.6), (-34, 22.4), (-18.6, 37.4), (-13.2, 32), (-24.6, 17.5), (-31, 15)]) # penghubung MRT-BRT, miring 45 derajat
U_ = 136.4; lorong = box(-19.9, 26, -15.8, U_) # ke jembatan masuk MRT ASEAN sisi barat (stasiun.js), yang dinding selatannya dibuka
U1 = unary_union([cincin, lobus, kapsul, tangkai, blok, lorong])
halus = lambda P, r: P.buffer(r, 16).buffer(-r, 16) # sudut cekung dibulatkan
luar = halus(Polygon(U1.exterior), 5.5).union(lorong); dalam = Polygon(max(U1.interiors, key=lambda r: Polygon(r).area)); dalam = dalam.buffer(-1.2, 12).buffer(1.2, 12)
U1 = luar.difference(dalam); menaraB = unary_union([bulat(-42.2, SK, 13.4), bulat(-57, SK, 4.2)]).convex_hull.intersection(lobus.union(box(-34, -13, -27, 16))).buffer(-2, 12).buffer(2, 12); menaraT = kapsul; blok2 = blok.intersection(box(-60, 0, 0, 34.6)).buffer(-.6).buffer(.6)
def titik(r, langkah=1.7): # cincin titik berjarak kurang lebih sama, berlawanan jarum jam
    r = r.simplify(.02); n = max(8, round(r.length / langkah)); P = [r.interpolate(i / n, normalized=True) for i in range(n)]; P = [(round(p.x, 3), round(p.y, 3)) for p in P]
    A = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)); return P if A > 0 else P[::-1]
def titikTegas(P, langkah=1.7): # sudut asli dipertahankan
    c = [q for q in P.exterior.simplify(.02).segmentize(langkah).coords][:-1]; A = sum(c[i][0] * c[(i + 1) % len(c)][1] - c[(i + 1) % len(c)][0] * c[i][1] for i in range(len(c))); c = c if A > 0 else c[::-1]; return [(round(x, 3), round(y, 3)) for x, y in c]
luarT = titik(luar.exterior); tepi = [] # tepi utara lorong harus lurus: titiknya dipaksa ke sudut
for x, y in luarT: tepi.append((min(-15.8, max(-19.9, x)), U_) if y > U_ - .8 else (x, y))
P1 = Polygon(tepi); D1 = titik(dalam.exterior)[::-1] # lubang: searah jarum jam supaya "luar" selalu di sisi yang sama
U1 = Polygon(tepi, [D1]); assert U1.is_valid
# lubang tangga per lantai: [x0, y0, x1, y1]; tangga: [awal, akhir, z0, z1, lebar]
T = {'tangkai': [(.55, -56.3), (.55, -42.6), 0, 6.3, 2.2], 'barat': [(-30.2, SK), (-42.6, SK), 0, 6.3, 2.8], 'timur': [(47.2, SK), (34.8, SK), 0, 6.3, 2.4], 'blok': [(-20.2, 33.2), (-29.0, 24.4), 0, 6.3, 2.4],
     'b12': [(-43, -3.6), (-49.4, -3.6), 6.3, 9.6, 1.9], 'b23': [(-49.4, -1.4), (-43.4, -1.4), 9.6, 12.7, 1.9], 't12': [(35.6, 4.6), (42, 4.6), 6.3, 9.6, 1.6], 't23': [(42, -1.2), (36, -1.2), 9.6, 12.7, 1.6], 'atas1': [(-45, .95), (-56.4, .95), 12.7, 17.6, 1.7], 'atas2': [(-56.4, 2.95), (-48.6, 2.95), 17.6, 22.35, 1.7]}
def lubang(n, bebas): # bagian tangga yang kepalanya (2,3 m) sudah menembus lantai di atasnya
    a, b, z0, z1, w = T[n]; t = max(0, (bebas - 2.3 - z0) / (z1 - z0)); q = [a[k] + (b[k] - a[k]) * t for k in (0, 1)]; return LineString([q, b]).buffer(w / 2 + .12, cap_style='flat')
L1 = U1.difference(unary_union([lubang(n, 5.7) for n in ('tangkai', 'barat', 'timur', 'blok')])); L2b = menaraB.difference(lubang('b12', 9.2)); L2t = menaraT.difference(lubang('t12', 9.2)); L3b = menaraB.difference(lubang('b23', 12.3)); L3t = menaraT.difference(lubang('t23', 12.3)); atapB = menaraB.difference(unary_union([lubang('atas1', 15.7), LineString([(-57.6, 2.95), (-47, 2.95)]).buffer(1.0, cap_style='flat')]))
atas = unary_union([menaraB, menaraT, blok2]); atap1 = U1.difference(atas); plafon1 = U1.intersection(unary_union([menaraB, menaraT]))
def bidang(P): return [[titikTegas(Polygon(q.exterior)), *[titikTegas(Polygon(h))[::-1] for h in q.interiors]] for q in (P.geoms if hasattr(P, 'geoms') else [P]) if q.area > .5]
jalan = unary_union([LineString(p).buffer(w / 2 + .75) for k, w, p in json.load(open(JALAN)) if len(p) > 1 and k != 7])
# selatan pusat berada di luar tepi peta: lajur Panglima Polim aslinya tetap dikosongkan
jalan = unary_union([jalan, box(-15.5, -80, -5, -13), box(5, -80, 15.5, -13)]); tapak = unary_union([LineString([t[0], t[1]]).buffer(t[4] / 2 + .6) for n, t in T.items() if t[2] == 0] + [box(-66, -1.6, -39, 5)])
kolom = []
def coba(x, y, jarak):
    if U1.buffer(-.1).contains(Point(x, y)) and not jalan.intersects(Point(x, y)) and not tapak.intersects(Point(x, y)) and all(math.hypot(x - a, y - b) > jarak for a, b in kolom): kolom.append((round(x, 2), round(y, 2)))
for a in range(0, 360, 2): coba(31.75 * math.cos(math.radians(a)), 31.75 * math.sin(math.radians(a)), 8.6)
for x, y in [(-34, 14.6), (-58, 5.6), (-50, 5.6), (-42, 5.6), (-34, -12.6), (19.6, 5.1), (19.6, -.4), (31.5, 5.1), (31.5, -.6), (49.6, 4), (49.6, -.4), (-3.3, -58), (3.3, -58), (-3.6, -50), (3.6, -50), (-4, -43), (4, -43), (-29.4, 30), (-23.5, 21.5), (-33, 21.5), (-17, 34), *[(-19.45, y) for y in range(42, 134, 11)]]: coba(x, y, 3)
csw = {'luar': tepi, 'dalam': D1, 'menaraB': titik(menaraB.exterior), 'menaraT': titik(menaraT.exterior), 'blok2': titikTegas(blok2), 'L1': bidang(L1), 'alas': bidang(L1), 'L2b': bidang(L2b), 'L2t': bidang(L2t), 'L3b': bidang(L3b), 'L3t': bidang(L3t), 'atap1': bidang(atap1), 'plafon1': bidang(plafon1.difference(unary_union([lubang('b12', 9.2), lubang('t12', 9.2)]))), 'atapB': bidang(atapB), 'atapT': bidang(menaraT), 'atapBlok': bidang(blok2), 'tangga': dict(T), 'kolom': kolom}
print('CSW luas L1', round(U1.area), 'titik', len(tepi), len(D1), 'kolom', len(kolom))

# ---- JPM Dukuh Atas ----
LT = 8.44 # lantai: rata dengan lantai tiket LRT
tapakOSM = Polygon([(-39.5, -78.8), (-23.3, -5.8), (-21.8, -1.8), (-17.3, 5.5), (12.5, 43.5), (15, 47.5), (15.8, 49.8), (23.5, 83.8), (21.3, 86.3), (3.5, 90.3), (2.3, 90.8), (1.3, 91.8), (.5, 94), (1, 102.5), (31.3, 95.3), (33.3, 103.8), (15.5, 107.8), (17.3, 115), (47.8, 107.8), (44.8, 95), (42, 89), (28.3, 75), (27, 72.3), (21, 43.8), (21.3, 35.3), (20.5, 31.8), (-7.8, -4.5), (-10, -8.3), (-27, -86), (-35.8, -86), (-38, -84.3), (-39.8, -81)])
atapJ = halus(tapakOSM, 3).buffer(-1.4, 12).buffer(1.4, 12); cabang = LineString([(-29, -80), (-19.6, -92.5), (-14.6, -102.4), (-2.6, -105.05)]).buffer(2.6, 12, cap_style='flat')
d_ = (.209, .978); G = lambda t, o: (-31.5 + d_[0] * t + d_[1] * o, -78 + d_[1] * t - d_[0] * o) # t: meter ke utara di sumbu bagian selatan, o: ke timur
teras = LineString([G(24, 3.0), G(64, 3.0)]).buffer(2.6, 12, cap_style='flat').buffer(-.8).buffer(.8)
T2 = {'utara': [(1.6, 114.9), (15.6, 111.7), -.5, LT, 2.6], 'selatan': [(-14.2, 101.4), (-.2, 98.2), -.5, LT, 2.6], 'bawah': [G(2.5, -2.6), G(16.8, -2.6), -.1, LT, 2.6], 'teras': [G(16.6, 3.0), G(24.2, 3.0), LT, LT + 3.7, 2.0]}
bordes = [LineString([t[1], (t[1][0] + (t[1][0] - t[0][0]) * .28, t[1][1] + (t[1][1] - t[0][1]) * .28)]).buffer(1.45, cap_style='flat') for t in (T2['utara'], T2['selatan'])] # lantai antara puncak tangga dan geladak
geladak = halus(unary_union([atapJ.buffer(-1.1), cabang, *bordes]), 2)
T.update(T2); lub = lubang('bawah', LT - .9); L = geladak.difference(lub)
J2, R2 = json.load(open(JALAN2)), json.load(open(LAIN2)); larang = unary_union([LineString(p).buffer(w / 2 + .8) for k, w, p in J2 if len(p) > 1 and k != 7] + [LineString(p).buffer(3) for _, _, p in R2['rel'] if len(p) > 1] + [Polygon(p).buffer(.8) for _, t, p in R2['bidang'] if t == 2 and len(p) > 3] + [LineString([t[0], t[1]]).buffer(t[4] / 2 + .7) for t in T2.values()])
kolomJ = []; dalamJ = atapJ.buffer(-1.6)
for t in range(-6, 200, 1): # tiang beton di bawah geladak: berpasangan di bagian lebar
    for o in (-3.6, 3.6, 0):
        p = Point(*G(t, o))
        if dalamJ.contains(p) and not larang.intersects(p) and all(math.hypot(p.x - a, p.y - b) > (6.5 if abs(p.y - b) < 3 else 14) for a, b in kolomJ): kolomJ.append((round(p.x, 2), round(p.y, 2)))
for x in range(0, 48, 2):
    for y in range(86, 116, 2):
        p = Point(x, y)
        if dalamJ.contains(p) and not larang.intersects(p) and all(math.hypot(x - a, y - b) > 10 for a, b in kolomJ): kolomJ.append((x, y))
tiangJ = [q for q in titik(atapJ.buffer(-1.75).exterior, 7.0) if not lub.buffer(.5).contains(Point(q)) and not any(LineString([t[0], t[1]]).buffer(t[4] / 2 + .4).contains(Point(q)) for t in T2.values())]
ujung = [[(1, 102.5), (.5, 94)], [(15.5, 107.8), (17.3, 115)]] # mulut tangga: tanpa pagar
jpm = {'atap': titik(atapJ.exterior), 'geladak': titik(geladak.exterior), 'L': bidang(L), 'atapB': bidang(atapJ), 'teras': titik(teras.exterior), 'terasB': bidang(teras), 'lubang': titikTegas(lub), 'tangga': T2, 'kolom': kolomJ, 'tiang': tiangJ, 'LT': LT, 'sumbu': [G(0, 0), G(70, 0)]}
print('JPM luas', round(geladak.area), 'titik', len(jpm['atap']), 'kolom', len(kolomJ), 'tiang', len(tiangJ)); json.dump({'csw': csw, 'jpm': jpm}, open(OUT, 'w'))
if len(sys.argv) > 5:
    from PIL import Image, ImageDraw
    k = 9; im = Image.new('RGB', (1260, 1080), 'white'); d = ImageDraw.Draw(im); q = lambda c: [(630 + x * k + 60, 380 - y * k) for x, y in c]
    for g in (jalan.geoms if hasattr(jalan, 'geoms') else [jalan]): d.polygon(q(g.exterior.coords), fill='#ddd'); [d.polygon(q(h.coords), fill='white') for h in g.interiors]
    for P, w in ((L1, '#e8b27a'), (menaraB, None), (menaraT, None), (blok2, None)):
        for g in (P.geoms if hasattr(P, 'geoms') else [P]): d.polygon(q(g.exterior.coords), fill=w, outline='black'); [d.polygon(q(h.coords), fill='white', outline='black') for h in g.interiors]
    for t in T.values(): d.line(q([t[0], t[1]]), fill='blue', width=round(t[4] * k * .4))
    [d.ellipse([690 + x * k - 4, 380 - y * k - 4, 690 + x * k + 4, 380 - y * k + 4], fill='red') for x, y in kolom]; im.save(sys.argv[5])

    k = 6; im = Image.new('RGB', (760, 1420), 'white'); d = ImageDraw.Draw(im); q = lambda c: [(330 + x * k, 720 - y * k) for x, y in c]
    for g in (larang.geoms if hasattr(larang, 'geoms') else [larang]): d.polygon(q(g.exterior.coords), fill='#dde'); [d.polygon(q(h.coords), fill='white') for h in g.interiors]
    d.polygon(q(atapJ.exterior.coords), outline='black'); [d.polygon(q(r[0]), fill='#e8b27a', outline='brown') for r in bidang(L)]; [d.polygon(q(r), fill='white') for g in bidang(L) for r in g[1:]]; d.polygon(q(teras.exterior.coords), outline='green')
    for t in T2.values(): d.line(q([t[0], t[1]]), fill='blue', width=8)
    for l, c, r in ((kolomJ, 'red', 6), (tiangJ, 'black', 3)): [d.ellipse([330 + x * k - r, 720 - y * k - r, 330 + x * k + r, 720 - y * k + r], fill=c) for x, y in l]
    im.save(sys.argv[5].replace('.png', '-jpm.png'))
