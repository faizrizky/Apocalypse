# Pintu masuk 3D: portal mal dan lobi gedung (kanopi, pintu putar, pintu geser, gerbang detektor, layar iklan, pot), serta muka dan teras minimarket.
# Rujukan: kanopi lebar Plaza Indonesia dan The Grand Outlet (Wikimedia Commons). Blender -b --factory-startup -P scripts/blender-pintu.py -- <folder berisi petak.json dari pintu-tex.py>
# x sepanjang muka gedung, y atas, z+ ke luar, z = 0 muka tembok, meter. Keluaran: portal, portal_kaca, portal_putar, portal_layar, muka, teras, teras_layar
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blender-spbu.py')).read().split('\nW, D, H, Y0')[0].replace('/ 2048', '/ 1024'))
batu, batu2, panel = M('batu', (.56, .5, .42), .34, tile=(1.2, .6, .62), kotor=.16), M('batu2', (.2, .19, .185), .28, tile=(.9, .9, .6), kotor=.2), M('panel', (.42, .42, .43), .34, .35, tile=(1.6, .75, .4), kotor=.1)
lis, kayu, granit, tikar = M('lis', (.5, .44, .34), .26, .85, kotor=.1), M('kayu', (.36, .2, .1), .5, tile=(8, .16, .3), kotor=.28), M('granit', (.36, .355, .35), .3, tile=(.6, .6, .7), kotor=.2), M('tikar', (.03, .03, .032), .95, kotor=.4)
kusen, daun, tanah, keramik = M('kusen', (.11, .11, .115), .35, .7, kotor=.12), M('daun', (.05, .13, .025), .6, kotor=.45), M('tanah', (.05, .035, .025), .95), M('keramik', (.55, .54, .51), .4, tile=(.4, .4, .6), kotor=.25)
def tutup2(nama, px, spp, **k): tutup(nama, px, spp, **k); JADI[-1].hide_render = True
def rumpun(x, y, z, r, n): # semak: daun lancip menghadap ke luar bola
    for i in range(n):
        a = R.uniform(0, math.tau); h = R.uniform(-.25, 1); c = math.sqrt(max(0, 1 - h * h)); q = r * R.uniform(.72, 1.05); N = (c * math.cos(a), h, c * math.sin(a)); P = (x + N[0] * q, y + N[1] * q * .85, z + N[2] * q); L = R.uniform(.1, .19); b = R.uniform(0, math.tau)
        u = (-math.sin(a), 0, math.cos(a)); v = (N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]); d = [u[k] * math.cos(b) + v[k] * math.sin(b) for k in range(3)]; e = [N[1] * d[2] - N[2] * d[1], N[2] * d[0] - N[0] * d[2], N[0] * d[1] - N[1] * d[0]]
        T = lambda s, t, o: tuple(P[k] + d[k] * L * s + e[k] * L * t + N[k] * L * o for k in range(3)); baru([T(-1, 0, 0), T(0, -.42, .16), T(1.1, 0, .1), T(0, .42, .16)], [(0, 1, 2, 3)], daun)
def layar(n, x, y, z, w, h): depan(n, x, y, z, w, h)
def simpan_papan(nama): # gambar tajam: satu mesh, uv ke atlas
    V, F, U = [], [], []
    for P, uv in PAPAN: F.append(tuple(range(len(V), len(V) + 4))); V += P; U += uv
    PAPAN.clear(); o = baru(V, F, mat('papan', (1, 1, 1)), nama=nama); l = o.data.uv_layers.new(name='UVMap'); [setattr(l.data[i], 'uv', U[i]) for i in range(len(U))]; o.hide_render = True
# ================ portal 16 x 7 m ================
lunak(0, -.12, 2.2, 14.2, .36, 4.5, granit, .03, 1, skip='b'); lunak(0, .063, 2.6, 4.4, .02, 1.7, tikar, .01, 1, skip='b')
for s in (-1, 1): # pilar batu dengan celah gelap dan bingkai layar
    x = s * 7.35; lunak(x, 3.35, .5, 1.3, 7.3, 1.0, batu, .05, 2, skip='bk'); lunak(x, .2, .52, 1.36, .5, 1.06, batu2, .03, 1, skip='bk'); lunak(x - s * .74, 3.35, .3, .16, 7.1, .6, kusen, .01, 1, skip='bk'); lunak(x, 2.75, 1.02, 1.08, 2.76, .1, gelap, .03, 2); layar(f'layar{0 if s < 0 else 1}', x, 2.75, 1.076, .96, 2.62)
lunak(0, 6.05, .42, 13.5, 1.8, .84, panel, .05, 2, skip='k'); lunak(0, 7.05, .5, 16.2, .16, 1.12, lis, .04, 2, skip='k'); lunak(0, 5.1, .46, 13.5, .1, .92, lis, .03, 1, skip='k')
lunak(0, 6.12, .86, 5.3, 1.6, .12, gelap, .03, 2); layar('layar2', 0, 6.12, .925, 5.1, 1.49)
# kanopi: pelat meruncing, plafon bilah kayu, lis logam, batang gantung, dua tiang
P = [(.8, 4.2), (4.15, 4.12), (4.32, 4.2), (4.36, 4.62), (4.3, 5.0), (4.1, 5.04), (.8, 5.02)]; X = 6.6 # penampang z, y
for (z0, y0), (z1, y1), m in zip(P, P[1:] + P[:1], (kayu, lis, panel, panel, lis, seng, panel)): baru([(-X, y0, z0), (X, y0, z0), (X, y1, z1), (-X, y1, z1)], [(0, 1, 2, 3)], m)
[baru([(s * X, y, z) for z, y in P], [tuple(range(7))], panel) for s in (-1, 1)]
for x in (-5.2, -2.6, 0, 2.6, 5.2):
    for z in (1.6, 3.1): cyl((x, 4.13, z), (x, 4.2, z), .13, abu, 14); baru([(x + .11 * math.cos(i / 14 * math.tau), 4.135, z + .11 * math.sin(i / 14 * math.tau)) for i in range(14)], [tuple(range(14))], led)
for x in (-5.4, -1.8, 1.8, 5.4): pipa([(x, 6.75, .8), (x, 5.02, 3.6)], .035, baja, 8); lunak(x, 6.78, .86, .16, .24, .1, baja, .02, 1); lunak(x, 5.06, 3.62, .16, .1, .2, baja, .02, 1)
for x in (-5.9, 5.9): cyl((x, .05, 3.5), (x, 4.16, 3.5), .2, lis, 20); cyl((x, .05, 3.5), (x, .42, 3.5), .235, baja, 20, True); cyl((x, 4.0, 3.5), (x, 4.17, 3.5), .26, baja, 20)
# dinding kaca: tiang, palang, pintu geser
for x in (-6.55, -5.2, -3.75, -1.62, 1.62, 3.75, 5.2, 6.55): lunak(x, 2.62, .1, .09, 5.0, .2, kusen, .012, 1, skip='bk')
for y, h in ((.12, .2), (2.72, .14), (4.1, .12)):
    for s in (-1, 1): lunak(s * 4.1, y if y > 1 else .1, .1, 4.9, h, .17, kusen, .012, 1, skip='k')
lunak(0, 3.9, .1, 3.2, .1, .17, kusen, .012, 1, skip='k')
for s in (-1, 1):
    lunak(s * 2.69, 2.58, .24, 2.2, .2, .2, abu, .03, 2) # rumah motor pintu geser
    for x in (1.74, 2.63, 2.75, 3.62): lunak(s * x, 1.28, .2, .055, 2.4, .05, baja, .01, 1)
    for y in (.12, 2.42): [lunak(s * x, y, .2, .84, .09, .05, baja, .01, 1) for x in (2.18, 3.18)]
    # gerbang detektor dan meja periksa di depan pintu geser
    x = s * 2.69; [lunak(x + q * .43, 1.13, 1.75, .1, 2.14, .52, abu, .04, 2) for q in (-1, 1)]; lunak(x, 2.24, 1.75, .98, .22, .54, gelap, .04, 2); [lunak(x + q * .43, 1.25, 2.015, .05, 1.5, .02, mat('neon', (.1, .5, .9), emit=1.4), .008, 1) for q in (-1, 1)]
    lunak(s * 4.35, .82, 1.75, 1.5, .06, .62, kayu, .02, 1); lunak(s * 4.35, .43, 1.75, 1.4, .74, .5, batu2, .02, 1, skip='b'); lunak(s * 4.6, .93, 1.75, .44, .16, .34, gelap, .03, 2)
    # pot semak
    X0, Z0 = s * 6.75, 2.6; lunak(X0, .4, Z0, 1.05, .72, 2.3, batu2, .07, 2, skip='b'); quad([(X0 - .46, .765, Z0 + 1.08), (X0 + .46, .765, Z0 + 1.08), (X0 + .46, .765, Z0 - 1.08), (X0 - .46, .765, Z0 - 1.08)], tanah); [rumpun(X0 + R.uniform(-.06, .06), .95 + R.uniform(0, .15), Z0 + q, .46, 62) for q in (-.75, 0, .75)]
for x in (-4.6, -3.1, -1.55, 0, 1.55, 3.1, 4.6): cyl((x, .05, 4.2), (x, .92, 4.2), .065, baja, 14, True)
# pintu putar: teromol setengah di luar tembok
C, r = .95, 1.36; cyl((0, 2.5, C), (0, 3.05, C), r + .07, lis, 36, True); cyl((0, 2.44, C), (0, 2.5, C), r + .03, abu, 36, True); lunak(0, 3.4, .1, 3.15, .9, .16, kusen, .012, 1, skip='k')
busur = [math.radians(a) for a in (-62, -31, 0, 31, 62)]
for s in (0, 1):
    for a in busur: x, z = r * math.cos(a) * (1 if s else -1), C + r * math.sin(a); cyl((x, .05, z), (x, 2.5, z), .026, kusen, 8)
    for a, b in zip(busur, busur[1:]):
        for y in (.1, 1.02): k = 1 if s else -1; pipa([(k * r * math.cos(a), y, C + r * math.sin(a)), (k * r * math.cos(b), y, C + r * math.sin(b))], .024, kusen, 6)
def siang(): [lampu(x, 4.08, z, .3, .3, 26, (1, .93, .82)) for x in (-5.2, -2.6, 0, 2.6, 5.2) for z in (1.6, 3.1)]
alas = quad([(-14, -.02, 14), (14, -.02, 14), (14, -.02, 0), (-14, -.02, 0)], beton); OB.remove(alas); tembok0 = quad([(-14, -.02, -.02), (14, -.02, -.02), (14, 12, -.02), (-14, 12, -.02)], tembok); OB.remove(tembok0)
siang(); tutup2('portal', 2048, 128, terang=.98, langit=(.93, .96, 1, .95)); simpan_papan('portal_layar')
# daun pintu putar, tanpa panggang (bahan logam biasa)
for i in range(3):
    a = i * math.tau / 3; e = lambda q, y: (q * math.cos(a), y, q * math.sin(a)); pipa([e(.05, .1), e(r - .06, .1), e(r - .06, 2.4), e(.05, 2.4)], .026, kusen, 6); pipa([e(.3, 1.05), e(r - .25, 1.05)], .02, baja, 6)
cyl((0, .06, 0), (0, 2.48, 0), .05, kusen, 10); tutup2('portal_putar', 128, 8, data=False, terang=1, langit=(1, 1, 1, 1))
def lembar(P): baru(P, [(0, 1, 2, 3)], kaca)
for i in range(3): a = i * math.tau / 3; lembar([(.05 * math.cos(a), .1, .05 * math.sin(a)), ((r - .06) * math.cos(a), .1, (r - .06) * math.sin(a)), ((r - .06) * math.cos(a), 2.4, (r - .06) * math.sin(a)), (.05 * math.cos(a), 2.4, .05 * math.sin(a))])
tutup2('putar_kaca', 64, 4, data=False)
for s in (1, -1):
    for a, b in zip(busur, busur[1:]): lembar([(s * r * math.cos(a), .1, C + r * math.sin(a)), (s * r * math.cos(b), .1, C + r * math.sin(b)), (s * r * math.cos(b), 2.5, C + r * math.sin(b)), (s * r * math.cos(a), 2.5, C + r * math.sin(a))])
tutup2('portal_kaca', 64, 4, data=False)
# ================ muka toko 8 x 4 m: bingkai aluminium, lampu bawah papan, keset ================
alu = M('alu', (.5, .51, .52), .32, .75, kotor=.12); lunak(0, 2.98, .3, 8.1, .1, .62, alu, .02, 1, skip='k')
for x in (-3.96, 3.96): lunak(x, 1.5, .1, .12, 3.0, .24, alu, .015, 1, skip='bk')
lunak(0, 2.88, .08, 7.8, .1, .16, alu, .012, 1, skip='k'); lunak(0, .06, .08, 7.8, .14, .16, alu, .012, 1, skip='bk')
for x in (-3, -1, 1, 3): lunak(x, 2.925, .36, .9, .02, .14, led, .005, 1, skip='t')
alas2 = quad([(-7, -.02, 6), (7, -.02, 6), (7, -.02, 0), (-7, -.02, 0)], beton); OB.remove(alas2); [lampu(x, 2.9, .36, .9, .14, 9) for x in (-3, -1, 1, 3)]; tutup2('muka', 512, 96, terang=.98, langit=(.93, .96, 1, .95))
# ================ teras minimarket: undakan keramik, pintu, lemari es krim, rak gas dan galon, meja kursi, tempat sampah ================
lunak(0, -.02, 1.0, 8.0, .24, 2.0, keramik, .02, 1, skip='bk'); lunak(0, .03, 2.03, 8.0, .13, .08, kuning, .02, 1, skip='b'); lunak(0, .108, .62, 1.7, .014, .8, tikar, .005, 1, skip='b'); papan('selamat', [(-.75, .118, .94), (.75, .118, .94), (.75, .118, .46), (-.75, .118, .46)])
baru([(-.8, .1, 2.0), (-.8, -.13, 2.7), (.8, -.13, 2.7), (.8, .1, 2.0)], [(0, 1, 2, 3)], keramik); [baru([(s * .8, .1, 2.0), (s * .8, -.13, 2.7), (s * .8, -.13, 2.0)], [(0, 1, 2)], keramik) for s in (-1, 1)]
for x in (-.9, 0, .8): lunak(x - .05 if not x else x, 1.35, .12, .07, 2.5, .14, alu, .012, 1, skip='bk')
lunak(-.05, 2.62, .12, 1.8, .08, .14, alu, .012, 1, skip='k')
for x in (-.16, .06): pipa([(x, .85, .2), (x, .85, .26), (x, 1.65, .26), (x, 1.65, .2)], .016, baja, 6)
depan('buka', .42, 1.86, .1, .5, .205); [depan(f'poster{i}', x, 1.7, .1, .72, 1.02) for i, x in enumerate((-3.35, -2.5, 1.35, 3.3))]
x = 2.55; lunak(x, .5, .62, 1.5, .8, .66, putih, .06, 3, skip='b'); lunak(x, .93, .62, 1.54, .07, .7, abu, .03, 2); [lunak(x + q * .37, .975, .62, .7, .02, .58, kaca, .01, 1) for q in (-1, 1)]; depan('es', x, .5, .956, 1.3, .62) # lemari es krim
x = -2.7; [cyl((x + a * .8, .1, .62 + b * .3), (x + a * .8, 1.5, .62 + b * .3), .022, merah, 8) for a in (-1, 1) for b in (-1, 1)] # rak gas 3 kg dan galon
for y in (.13, .8, 1.48): lunak(x, y, .62, 1.66, .04, .66, merah, .01, 1)
for i in range(5): X1 = x - .62 + i * .31; cyl((X1, .16, .7), (X1, .42, .7), .125, hijau, 12); cyl((X1, .42, .7), (X1, .5, .7), .07, hijau, 10, True); cyl((X1, .5, .7), (X1, .56, .7), .1, hijau, 10)
air = mat('air', (.1, .32, .56), .12)
for i in range(4): X1 = x - .58 + i * .39; cyl((X1, .83, .68), (X1, 1.2, .68), .135, air, 14, True); cyl((X1, 1.2, .68), (X1, 1.3, .68), .045, putih, 10, True)
for i in range(9): X1 = x - .8 + i * .2; cyl((X1, .13, .95), (X1, 1.48, .95), .009, merah, 5)
depan('gas', x, 1.64, .93, 1.2, .3); lunak(x, 1.64, .9, 1.24, .34, .04, abu, .01, 1)
for i, c in enumerate((M('hijau2', (.03, .24, .08), .5), M('kuning2', (.6, .42, .03), .5))): lunak(1.32 + i * .3, .42, .4, .27, .62, .3, c, .05, 2, skip='b'); lunak(1.32 + i * .3, .76, .4, .28, .1, .31, gelap, .04, 2)
def kursi(x, z, a): # kursi plastik
    c, s = math.cos(a), math.sin(a); T = lambda p, q: (x + p * c + q * s, z - p * s + q * c)
    for p in (-1, 1):
        for q in (-1, 1): (x0, z0), (x1, z1) = T(p * .19, q * .18), T(p * .15, q * .14); cyl((x0, .1, z0), (x1, .52, z1), .018, biru, 6)
    P = [T(p * .2, q * .19) for p, q in ((-1, 1), (1, 1), (1, -1), (-1, -1))]; baru([(a, .54, b) for a, b in P], [(0, 1, 2, 3)], biru); P = [T(-.2, -.19), T(.2, -.19), T(.18, -.25), T(-.18, -.25)]; baru([(P[0][0], .56, P[0][1]), (P[1][0], .56, P[1][1]), (P[2][0], .96, P[2][1]), (P[3][0], .96, P[3][1])], [(0, 1, 2, 3)], biru); baru([(P[1][0], .56, P[1][1] - .012), (P[0][0], .56, P[0][1] - .012), (P[3][0], .96, P[3][1] - .012), (P[2][0], .96, P[2][1] - .012)], [(0, 1, 2, 3)], biru)
cyl((3.35, .1, 1.35), (3.35, .78, 1.35), .035, baja, 8); cyl((3.35, .1, 1.35), (3.35, .13, 1.35), .24, baja, 16, True); cyl((3.35, .78, 1.35), (3.35, .81, 1.35), .36, putih, 22, True); kursi(2.82, 1.5, .9); kursi(3.72, 1.62, -.5)
depan0 = quad([(-4, .05, .01), (4, .05, .01), (4, 3, .01), (-4, 3, .01)], mat('dalam', (.5, .5, .5))); OB.remove(depan0); [lampu(x, 2.9, .36, .9, .14, 9) for x in (-3, -1, 1, 3)]; tutup2('teras', 1024, 128, terang=.98, langit=(.93, .96, 1, .95)); simpan_papan('teras_layar')
for o in (alas, tembok0, alas2, depan0): bpy.data.objects.remove(o)
bpy.ops.object.select_all(action='DESELECT')
for o in JADI: o.hide_render = o.hide_viewport = False; o.select_set(True); o.data.attributes.remove(o.data.attributes['_GESER'])
bpy.ops.export_scene.gltf(filepath=f'{OUT}/pintu.glb', export_format='GLB', export_materials='NONE', export_yup=True, use_selection=True, export_normals=True); print('SELESAI pintu', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in JADI})
