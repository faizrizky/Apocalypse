# Pintu masuk stasiun MRT bawah tanah, menurut foto pintu Senayan, Istora, dan Bundaran HI: undakan, dinding granit gelap, tiang putih miring, atap logam melengkung ke belakang, tangga dan eskalator yang benar-benar turun, lorong terang di bawah.
# Blender -b --factory-startup -P scripts/blender-gerbang.py -- <folder keluar>    z+ = mulut, y = 0 tanah. Ukuran lubang dan kemiringan tangga dipakai juga oleh bawah.js (LUBANG)
# DATAR=1: atap datar, tiang miring sepanjang sisi, ujung panel putih, alas putih rendah (Dukuh Atas sampai Senayan; Street View Mei 2025) -> gerbang_datar. Tanpa itu: atap lengkung dan tiang tegak Bundaran HI
import os; DATAR = bool(os.environ.get('DATAR')); BW = .5 if DATAR else .95
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blender-stasiun.py')).read().split('# ---------------- interior gerbong')[0])
HW, ZT, ZB, Y0, N = 1.5, 2.6, -4.2, .48, 24; TR = (ZT - ZB) / N; YB = -3.48; RS = (Y0 - YB) / N; ZE = -10.5; YP = -.72
granit, coping, putih, baja = mat('granit', (.05, .052, .056), .35, tile=(.9, .48, .55), kotor=.3), mat('coping', (.2, .205, .21), .4, kotor=.2), mat('putih', (.78, .79, .79), .35, kotor=.1), mat('baja', (.55, .56, .57), .3, .85, kotor=.12)
atap, ubin, anak, tepi = mat('atap', (.4, .41, .42), .35, .7, tile=(60, 1.1, .6), kotor=.22), mat('ubin', (.34, .345, .35), .45, tile=(.6, .6, .7), kotor=.2), mat('anak', (.23, .235, .24), .5, kotor=.3), mat('tepi', (.62, .6, .55), .6, kotor=.25)
kuning, hitam, perfo, dinding = mat('kuning', (.7, .47, .03), .6, kotor=.25), mat('hitam', (.015, .015, .017), .45), mat('perfo', (.3, .31, .32), .6, tile=(.09, .09, .35), kotor=.05), mat('dinding', (.72, .73, .73), .3, tile=(1.2, .6, .72), kotor=.12)
led, merah, biru, langit2 = mat('led', (1, .98, .95), emit=5), mat('merah', (.62, .06, .03), .4, kotor=.1), mat('biru', (.012, .03, .16), .4, kotor=.05), mat('plafon2', (.75, .76, .76), .6, tile=(.6, .6, .8), kotor=.06)
def hadap(V, F, ref, luar=True): # balik bidang yang tidak menghadap menjauhi (luar) atau ke arah titik ref; tanpa ini panggangannya diambil dari sisi dalam yang gelap
    H = []
    for f in F:
        P = [np.array(V[i], float) for i in f]; c = sum(P) / len(P); n = sum((np.cross(P[i] - c, P[(i + 1) % len(P)] - c) for i in range(len(P))), np.zeros(3)); p = np.array(ref(c) if callable(ref) else ref, float); H.append(tuple(f) if (np.dot(n, c - p) > 0) == luar else tuple(f)[::-1])
    return H
def quadh(P, m, ref): V = [tuple(p) for p in P]; return baru(V, hadap(V, [tuple(range(len(V)))], ref, False), m)
def miring(z0, y0, z1, y1, x0, x1, t, m): # balok miring di bidang yz, tebal t ke atas
    d = math.hypot(z1 - z0, y1 - y0); nz, ny = -(y1 - y0) / d * t, (z1 - z0) / d * t; nz, ny = (nz, ny) if ny > 0 else (-nz, -ny)
    P = [(z0, y0), (z1, y1), (z1 + nz, y1 + ny), (z0 + nz, y0 + ny)]; V = [(x, y, z) for x in (x0, x1) for z, y in P]; baru(V, hadap(V, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], np.mean(V, 0)), m)
TENGAH = lambda c: (0, (Y0 + 1.4 if c[2] > ZT else YP - 1.2 + max(0, min(1, (c[2] - ZB) / (ZT - ZB))) * 3.4), c[2] + (.8 if c[2] < ZT + .2 else 0)) # titik di tengah ruang, sedikit ke arah mulut
# undakan depan dan lantai atas
for k in range(3): z = 4.6 - .3 * k; box(0, .08 + .16 * k, (z + 3.7) / 2, 3.3, .16, z - 3.7, ubin, skip='bk'); box(0, .16 * (k + 1) + .003, z - .03, 3.3, .008, .05, kuning, skip='b')
quadh([(-HW, Y0, 3.7), (HW, Y0, 3.7), (HW, Y0, ZT), (-HW, Y0, ZT)], ubin, TENGAH); box(.6, Y0 + .006, 3.35, 1.7, .012, .3, kuning, skip='b'); [cyl((-.2 + i * .1, Y0 + .012, 3.26 + j * .09), (-.2 + i * .1, Y0 + .018, 3.26 + j * .09), .022, kuning, 6, True) for i in range(17) for j in range(3)]
box(-.93, Y0 + .008, 3.1, .92, .016, .9, baja, skip='b'); box(.6, Y0 + .008, 2.9, 1.5, .014, .5, hitam, skip='b')
# tangga (kanan) dan eskalator (kiri)
for k in range(N):
    y, z = Y0 - RS * (k + 1), ZT - TR * k; quadh([(-.28, y, z), (HW, y, z), (HW, y, z - TR), (-.28, y, z - TR)], anak, TENGAH); quadh([(-.28, y + RS, z), (HW, y + RS, z), (HW, y, z), (-.28, y, z)], anak, TENGAH); box(.61, y + .004, z - TR + .03, 1.78, .008, .04, tepi, skip='b')
n = 20; tr = (ZT - ZB) / n; rs_ = (Y0 - YB) / n
for k in range(n):
    y, z = Y0 - rs_ * (k + 1), ZT - tr * k; quadh([(-1.32, y, z), (-.55, y, z), (-.55, y, z - tr), (-1.32, y, z - tr)], baja, TENGAH); quadh([(-1.32, y + rs_, z), (-.55, y + rs_, z), (-.55, y, z), (-1.32, y, z)], hitam, TENGAH)
    [box(-1.28 + j * .098, y + .003, z - tr / 2, .02, .006, tr, hitam, skip='b') for j in range(8)]; box(-.935, y + .005, z - tr + .02, .77, .006, .03, kuning, skip='b')
for x in (-1.41, -.44): # pagar eskalator: sisi baja, kaca, pegangan karet
    miring(ZT + .5, Y0, ZT, Y0, x - .07, x + .07, .3, baja); miring(ZT, Y0 - .05, ZB, YB - .05, x - .07, x + .07, .36, baja); miring(ZB, YB, ZB - .5, YB, x - .07, x + .07, .3, baja)
    for a, b in (((ZT + .55, Y0 + .92), (ZT, Y0 + .92)), ((ZT, Y0 + .92), (ZB, YB + .92)), ((ZB, YB + .92), (ZB - .55, YB + .92))): cyl((x, a[1], a[0]), (x, b[1], b[0]), .036, hitam, 8)
    for (z, y), s in (((ZT + .55, Y0), 1), ((ZB - .55, YB), -1)): [cyl((x, y + .61 + .31 * math.cos(a), z + s * .31 * math.sin(a)), (x, y + .61 + .31 * math.cos(b), z + s * .31 * math.sin(b)), .036, hitam, 8) for a, b in ((i * math.pi / 6, (i + 1) * math.pi / 6) for i in range(6))]
def pegangan(x, sisi=0): # pipa baja dua baris mengikuti tangga
    for h in (.62, .92):
        cyl((x, Y0 + h, ZT + .35), (x, Y0 + h, ZT), .02, baja, 7); cyl((x, Y0 + h, ZT), (x, YB + h, ZB), .02, baja, 7); cyl((x, YB + h, ZB), (x, YB + h, ZB - .35), .02, baja, 7)
    for i in range(7):
        t = i / 6; z, y = ZT + (ZB - ZT) * t, Y0 + (YB - Y0) * t; (cyl((x, y - .1, z), (x, y + .92, z), .02, baja, 7) if not sisi else cyl((x, y + .8, z), (x + sisi, y + .8, z), .012, baja, 5))
pegangan(.61); pegangan(HW - .09, .1); pegangan(-.25, -.12)
for x in (-1.56, 1.56): # pegangan undakan depan
    for h in (.55, .9): cyl((x, h + .02, 4.75), (x, Y0 + h, 3.75), .021, baja, 7); cyl((x, Y0 + h, 3.75), (x, Y0 + h, 3.3), .021, baja, 7)
    for z, y in ((4.72, 0), (4.2, .16), (3.72, Y0)): cyl((x, y, z), (x, y + .92, z), .021, baja, 7)
# dinding sumur dan lorong
for g in (-1, 1): x = g * HW; quadh([(x, Y0, 3.7), (x, max(BW, Y0 + .02), 3.7), (x, max(BW, Y0 + .02), ZB - .3), (x, Y0, ZB - .3)], dinding, TENGAH); quadh([(x, Y0, ZT + .1), (x, YB, ZT + .1), (x, YB, ZE), (x, YP, ZE), (x, YP, ZB), (x, Y0, ZB)], dinding, TENGAH)
quadh([(-HW, YP, ZB), (HW, YP, ZB), (HW, BW, ZB), (-HW, BW, ZB)], dinding, TENGAH); quadh([(-HW, YB, ZB), (HW, YB, ZB), (HW, YB, ZE), (-HW, YB, ZE)], ubin, TENGAH); quadh([(-HW, YP, ZB), (HW, YP, ZB), (HW, YP, ZE), (-HW, YP, ZE)], langit2, TENGAH); quadh([(-HW, YB, ZE), (HW, YB, ZE), (HW, YP, ZE), (-HW, YP, ZE)], dinding, TENGAH)
quadh([(-1.4, Y0 - .5, ZT + .05), (HW, Y0 - .5, ZT + .05), (HW, YB, ZT + .05), (-1.4, YB, ZT + .05)], hitam, TENGAH)
for x in (-.75, .75): box(x, YP - .02, (ZB + ZE) / 2, .16, .04, 5.6, led)
for g in (-1, 1): # panel iklan bercahaya di lorong dan sumur
    for z, c in ((-6.0, merah), (-8.6, biru)): box(g * (HW - .03), YB + 1.45, z, .05, 1.25, 2.1, c); box(g * (HW - .07), YB + 1.45, z, .02, .16, 1.5, mat('teks', (.9, .9, .9), .4)); box(g * (HW - .07), YB + 1.12, z + .3, .02, .08, .9, mat('teks', (.9, .9, .9), .4))
box(0, YB + 1.4, ZE + .04, 2.2, 1.4, .05, biru); box(0, YB + 1.55, ZE + .08, 1.5, .2, .02, mat('teks', (.9, .9, .9), .4)); box(0, YB + 1.2, ZE + .08, .9, .1, .02, kuning); box(.6, YB + .006, ZB - 1.2, .3, .012, 2.2, kuning, skip='b')
box(HW - .02, Y0 - 1.2, .2, .04, .5, 1.6, merah); box(-HW + .02, Y0 - 1.2, .2, .04, .5, 1.6, merah)
# alas luar granit, puncak batu
alas, bibir = (putih, putih) if DATAR else (granit, coping)
for g in (-1, 1): box(g * 1.62, BW / 2 - .025, -.5, .24, BW - .05, 8.4, alas, skip='bt' + ('r' if g < 0 else 'l')); box(g * 1.62, BW - .025, -.5, .3, .05, 8.46, bibir); box(g * 1.72, .24, 4.15, .12, .48, .9, granit, skip='b')
box(0, BW / 2 - .025, -4.6, 3.48, BW - .05, .24, alas, skip='bt'); box(0, BW - .025, -4.6, 3.54, .05, .3, bibir)
# atap: penampang melengkung turun di belakang, tepi membulat
K = [(5.0, 3.58), (3.6, 3.6), (1.6, 3.55), (0, 3.42), (-1.5, 3.16), (-2.8, 2.72), (-3.8, 2.12), (-4.5, 1.4), (-4.72, .97)]
if DATAR: K = [(5.3, 3.72), (3.6, 3.66), (1.2, 3.57), (-1.2, 3.48), (-3.5, 3.4)]
def kurva(m):
    P = [K[0]] + K + [K[-1]]; out = []
    for i in range(1, len(P) - 2):
        for j in range(m): t = j / m; out.append(tuple(.5 * (2 * P[i][q] + (P[i + 1][q] - P[i - 1][q]) * t + (2 * P[i - 1][q] - 5 * P[i][q] + 4 * P[i + 1][q] - P[i + 2][q]) * t * t + (3 * P[i][q] - P[i - 1][q] - 3 * P[i + 1][q] + P[i + 2][q]) * t ** 3) for q in (0, 1)))
    return out + [K[-1]]
C = kurva(3); NR = []
for i, (z, y) in enumerate(C): a, b = C[max(0, i - 1)], C[min(len(C) - 1, i + 1)]; d = math.hypot(b[0] - a[0], b[1] - a[1]); NR.append(((b[1] - a[1]) / d, -(b[0] - a[0]) / d))
SEK = [(-1.62, 0), (-1.96, .03), (-2.06, .09), (-1.96, .17), (-1.0, .235), (0, .25), (1.0, .235), (1.96, .17), (2.06, .09), (1.96, .03), (1.62, 0)]
if DATAR: SEK = [(-1.62, 0), (-1.95, 0), (-1.96, .02), (-1.96, .24), (-1.94, .26), (1.94, .26), (1.96, .24), (1.96, .02), (1.95, 0), (1.62, 0)]
V = [(x, y + ny * h, z + nz * h) for (z, y), (nz, ny) in zip(C, NR) for x, h in SEK]; m = len(SEK)
AS = lambda c: (c[0] * .5, 1.2, max(-2.5, min(3, c[2]))); baru(V, hadap(V, [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(len(C) - 1) for j in range(m - 1)], AS), atap, halus=True); baru(V[:m], hadap(V[:m], [tuple(range(m))], (0, 3, 0)), putih); DATAR and baru(V[-m:], hadap(V[-m:], [tuple(range(m))], (0, 3, 0)), putih)
VP = [(x, y - .012, z) for z, y in C for x in (-1.62, 1.62)]; baru(VP, hadap(VP, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(C) - 1)], AS, False), perfo)
for x in (-1.62, -.8, 0, .8, 1.62): VB = [(x + s * .03, y + h, z) for z, y in C for s, h in ((-1, -.005), (-1, -.05), (1, -.05), (1, -.005))]; baru(VB, hadap(VB, [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for i in range(len(C) - 1) for j in range(3)], lambda c, x=x: (x, c[1] + (.3 if c[2] > -2 else .15), c[2] - (0 if c[2] > -2 else .25))), putih)
yr = lambda z: next((a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]) for a, b in zip(C, C[1:]) if b[0] <= z <= a[0]), K[-1][1])
for z in np.arange(-3.4, 4.9, .9): box(0, yr(z) - .03, z, 3.2, .05, .05, putih, skip='t')
for z in (2.6, .8, -1.0): [box(x, yr(z) - .06, z, .5, .03, .5, led) for x in (-.4, .4)]
# tiang miring di kedua sisi, dan tiang besar di mulut
S0 = [((-3.6 if DATAR else -4.0) + i * .96) for i in range(8)]; LEAN = .5 if DATAR else 0 # Bundaran HI: tiangnya tegak
def atas(z): # titik temu tiang miring dengan atap
    y = BW
    while y < yr(z + (y - BW) * LEAN) - .02: y += .02
    return z + (y - BW) * LEAN, y
for g in (-1, 1):
    x = g * 1.62
    for z in S0: z1, y1 = atas(z); V = [(x + a * .035, y, zz + b * .075) for zz, y in ((z, BW - .01), (z1, y1 + .03)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; baru(V, hadap(V, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], np.mean(V, 0)), putih)
    z1, y1 = atas(3.45); V = [(x + g * .05 + a * .11, y, zz + b * w) for zz, y, w in ((3.45, 0, .2), (z1, y1 + .03, .3)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; baru(V, hadap(V, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], np.mean(V, 0)), putih)
    for f in () if DATAR else (.38, .72): P = [(z + (yr(z) - .95) * f * LEAN * 1.0, .95 + (yr(z) - .95) * f) for z in np.arange(-4.0, 3.5, .5)]; [cyl((x, a[1], a[0]), (x, b[1], b[0]), .018, baja, 5) for a, b in zip(P, P[1:])]
if DATAR: # ujung belakang: panel putih yang miring searah tiang
    B, A_ = -4.72, S0[0]; (bz, by), (az, ay) = atas(B), atas(A_)
    for g in (-1, 1):
        for x, l in ((g * 1.68, True), (g * 1.58, False)): P = [(x, BW, B), (x, BW, A_), (x, ay, az), (x, by, bz)]; baru(P, hadap(P, [(0, 1, 2, 3)], (0, 2, -3.6), l), putih)
    for d, l in ((0, True), (.1, False)): P = [(-1.68, BW, B + d), (1.68, BW, B + d), (1.68, by, bz + d), (-1.68, by, bz + d)]; baru(P, hadap(P, [(0, 1, 2, 3)], (0, 2, -1), l), putih)
    box(1.7, 1.75, -3.55, .03, .22, .32, merah)
box(0, 2.62, 4.02, 3.24, .2, .26, baja); box(0, 2.93, 4.05, 3.3, .42, .16, biru); box(0, 3.33, 4.05, 3.24, .4, .1, putih) # rumah pintu gulung, papan nama (tulisannya di game), bidang atas
box(-1.35, 1.75, 2.0, .06, 1.1, .8, biru); box(1.35, 1.9, 1.3, .05, .7, .5, hitam)
# totem
box(2.35, 1.1, 4.3, .12, 2.2, .56, biru); box(2.35, .05, 4.3, .34, .1, .74, granit, skip='b'); box(2.35, 2.22, 4.3, .14, .05, .58, baja)
# cahaya: lampu lorong, plafon; langit putih menggantikan matahari (hasilnya warna kali AO untuk bagian luar)
for x in (-.75, .75): lampu(x, YP - .06, (ZB + ZE) / 2, .16, 5.6, 75)
lampu(0, 2.9, 1.0, 2.2, 5, 60); lampu(.3, Y0 + .9, -1.4, 1.6, 3.0, 60)
NAMA = 'gerbang_datar' if DATAR else 'gerbang'; panggang(NAMA, 2048, 96, terang=1.0, langit=(1, 1, 1, .72))
# kaca di antara tiang
g_ = []; F = []
for g in (-1, 1):
    x = g * 1.62; q = S0 + [3.3]
    for a, b in zip(q, q[1:]): za, ya = atas(a); zb_, yb = atas(b); k = len(g_); g_ += [(x, BW, a), (x, BW, b), (x, yb, zb_), (x, ya, za)]; F.append((k, k + 1, k + 2, k + 3))
baru(g_, F, None, nama=NAMA + '_kaca')
bpy.ops.object.select_all(action='DESELECT')
for o in JADI: o.hide_render = False; o.select_set(True); a = o.data.attributes.get('_GESER'); a and o.data.attributes.remove(a); bpy.context.view_layer.objects.active = o
bpy.ops.export_scene.gltf(filepath=f'{OUT}/{NAMA}.glb', export_format='GLB', export_materials='NONE', export_yup=True, use_selection=True, export_normals=True); print('SELESAI gerbang', [(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons)) for o in JADI])
