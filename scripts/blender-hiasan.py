# Hiasan dinding dan halaman gedung Jakarta: jendela berteralis, pintu, AC, balkon, toren, kanopi seng, pagar, pot, warung, lis, pipa, parabola. Satu tekstur, bayangan celahnya dipanggang.
# Blender -b --factory-startup -P scripts/blender-hiasan.py -- <folder keluar>    dinding di z = 0, z+ keluar; modul ke-i berpusat di x = 24 i (dipisah lagi di hias.js)
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blender-stasiun.py')).read().split('# ---------------- interior gerbong')[0])
putih, krem, besi, baja = mat('putih', (.74, .73, .7), .5, kotor=.12), mat('krem', (.6, .56, .48), .8, kotor=.3), mat('besi', (.05, .052, .055), .5, .4, kotor=.2), mat('baja', (.45, .46, .47), .4, .6, kotor=.25)
kayu, kayu2, seng, karat = mat('kayu', (.2, .085, .035), .5, kotor=.35), mat('kayu2', (.32, .19, .1), .7, kotor=.4), mat('seng', (.42, .44, .45), .45, .5, kotor=.4), mat('karat', (.24, .1, .045), .8, .2, kotor=.5)
oranye, hitam, beton, tanah = mat('oranye', (.72, .19, .03), .45, kotor=.18), mat('hitam', (.02, .02, .022), .5), mat('beton', (.44, .43, .41), .9, kotor=.35), mat('tanah', (.33, .12, .06), .8, kotor=.35)
daun, daun2, biru, merah, kuning, kaca = mat('daun', (.05, .16, .025), .6, kotor=.45), mat('daun2', (.12, .24, .04), .6, kotor=.45), mat('biru', (.03, .16, .42), .5, kotor=.2), mat('merah', (.55, .04, .03), .5, kotor=.2), mat('kuning', (.72, .5, .06), .5, kotor=.2), mat('kaca', (.16, .2, .2), .15, kotor=.1)
X = lambda i: 24 * i
def bingkai(x, w, h, y, t=.07, d=.1, m=putih):
    for s in (-1, 1): box(x + s * (w / 2 + t / 2 - .01), y + h / 2, d / 2 - .01, t, h + 2 * t, d, m, skip='k')
    box(x, y + h + t / 2 - .01, d / 2 - .01, w, t, d, m, skip='k'); box(x, y - t / 2 + .01, d / 2 - .01, w, t, d, m, skip='k')
# 0 jendela dengan ambang dan tritis beton (lubang 1 x 1 m, diskala di game)
x = X(0); bingkai(x, 1, 1, 0); box(x, -.09, .09, 1.3, .06, .2, krem, skip='k'); box(x, 1.2, .21, 1.42, .075, .44, krem, skip='k'); box(x, 1.15, .4, 1.42, .05, .03, krem, skip='kt')
# 1 jendela berteralis besi
x = X(1); bingkai(x, 1, 1, 0); box(x, -.09, .07, 1.24, .05, .16, krem, skip='k')
for k in range(8): box(x - .44 + k * .126, .5, .1, .014, 1.02, .014, besi, skip='tb')
for y in (.06, .36, .66, .95): box(x, y, .112, 1.04, .02, .012, besi, skip='lr')
# 2 pintu rumah dua daun, lubang angin, undakan, tritis, lampu
x = X(2); box(x, 1.17, .02, 1.62, 2.34, .06, kayu, skip='k'); bingkai(x, 1.6, 2.34, .02, .1, .14, kayu)
for s in (-1, 1):
    for y, h in ((.5, .62), (1.32, .8)): box(x + s * .4, y, .06, .56, h, .035, kayu2, skip='k'); box(x + s * .4, y, .085, .4, h - .16, .03, kayu, skip='k')
    box(x + s * .09, 1.05, .09, .03, .2, .05, kuning); [box(x + s * .4, 1.86 + j * .07, .07, .6, .03, .05, kayu2, skip='k') for j in range(5)]
box(x, -.02, .5, 2.3, .16, 1.0, beton, skip='bk'); box(x, -.1, .85, 2.6, .14, 1.1, beton, skip='bk'); box(x, 2.72, .52, 2.5, .1, 1.05, krem, skip='k'); box(x, 2.6, 1.0, 2.5, .16, .06, krem); box(x, 2.6, .5, .22, .09, .22, mat('lampu', (1, .93, .8), emit=1.1))
# 3 AC luar
x = X(3); box(x, .3, .3, .82, .56, .28, putih); cyl((x - .12, .3, .44), (x - .12, .3, .455), .23, hitam, 18, True)
for r in (.23, .16, .09): [box(x - .12 + r * math.cos(a), .3 + r * math.sin(a), .462, .012, r * .56, .01, putih) for a in ()]
for k in range(-4, 5): h = 2 * math.sqrt(max(0, .228 ** 2 - (k * .05) ** 2)); box(x - .12 + k * .05, .3, .464, .01, h, .01, putih, skip='kbt')
for k in range(5): box(x + .28, .14 + k * .08, .442, .18, .02, .01, hitam, skip='k')
for s in (-1, 1): box(x + s * .3, .0, .24, .04, .04, .5, karat); box(x + s * .3, -.17, .02, .04, .34, .03, karat); cyl((x + s * .3, -.32, .03), (x + s * .3, -.02, .4), .014, karat, 5)
cyl((x + .36, .16, .2), (x + .5, -.1, .05), .022, hitam, 6); cyl((x + .5, -.1, .05), (x + .5, -1.2, .04), .022, hitam, 6)
# 4 balkon 3 m
x = X(4); box(x, -.09, .56, 3.1, .18, 1.14, krem, skip='k'); box(x, .98, 1.08, 3.1, .05, .06, besi); box(x, .1, 1.08, 3.1, .035, .035, besi)
for k in range(21): box(x - 1.5 + k * .15, .54, 1.08, .018, .88, .018, besi, skip='tb')
for s in (-1, 1): box(x + s * 1.53, .98, .55, .05, .05, 1.06, besi); [box(x + s * 1.53, .54, .1 + k * .16, .018, .88, .018, besi, skip='tb') for k in range(6)]
# 5 toren di menara besi
x = X(5)
for a in (-1, 1):
    for b in (-1, 1): box(x + a * .5, .8, b * .5, .07, 1.6, .07, karat)
for y in (.5, 1.1): [box(x, y, b * .5, 1, .04, .04, karat) for b in (-1, 1)]; [box(x + a * .5, y, 0, .04, .04, 1, karat) for a in (-1, 1)]
box(x, 1.64, 0, 1.25, .08, 1.25, kayu2)
for y0, y1, r0, r1 in ((1.68, 1.76, .5, .56), (1.76, 2.1, .56, .56), (2.1, 2.14, .56, .53), (2.14, 2.5, .53, .56), (2.5, 2.54, .56, .53), (2.54, 2.86, .53, .55), (2.86, 3.08, .55, .28), (3.08, 3.12, .28, .27), (3.12, 3.2, .27, .24)):
    n = 20; baru([(x + r * math.cos(i / n * math.tau), y, r * math.sin(i / n * math.tau)) for y, r in ((y0, r0), (y1, r1)) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], oranye, halus=True)
baru([(x + .24 * math.cos(i / 20 * math.tau), 3.2, .24 * math.sin(i / 20 * math.tau)) for i in range(20)], [tuple(range(20))], oranye); cyl((x + .55, 1.85, 0), (x + .8, 1.85, 0), .03, putih, 6); cyl((x + .8, 1.85, 0), (x + .8, .0, 0), .03, putih, 6)
# 6 kanopi seng 3 x 1,6 m
x = X(6); n = 30; V = []
for z, y in ((.0, .42), (1.6, .0)): V += [(x - 1.55 + 3.1 * i / n, y + (.022 if i % 2 else -.022), z) for i in range(n + 1)]
baru(V, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], seng); baru([(a, b - .008, c) for a, b, c in V], [(n + 1 + i, n + 2 + i, i + 1, i) for i in range(n)], karat)
for s in (-1, 0, 1): cyl((x + s * 1.4, .36, .0), (x + s * 1.4, -.05, 1.56), .022, besi, 6); cyl((x + s * 1.4, -.35, .02), (x + s * 1.4, .1, 1.0), .018, besi, 6)
box(x, -.07, 1.57, 3.1, .05, .05, besi); box(x, .33, .04, 3.1, .05, .05, besi)
# 7 pagar 3 m: tembok rendah, jeruji, satu pilar
x = X(7); box(x, .25, 0, 3, .5, .16, krem, skip='b'); box(x, .52, 0, 3, .05, .22, beton); box(x - 1.5, .9, 0, .3, 1.8, .3, krem, skip='b'); box(x - 1.5, 1.83, 0, .4, .07, .4, beton)
for y in (.68, 1.5): box(x, y, 0, 2.9, .04, .03, besi)
for k in range(17): px = x - 1.28 + k * .165; box(px, 1.08, 0, .02, 1.08, .02, besi, skip='b'); baru([(px - .025, 1.62, 0), (px, 1.72, 0), (px + .025, 1.62, 0), (px, 1.62, .012)], [(0, 1, 2), (0, 3, 1), (3, 2, 1)], kuning)
# 8 pot tanaman
def rimbun(x, z, y, h, k, seed):
    q = random.Random(seed)
    for i in range(k):
        a, l, m = q.random() * 6.28, h * q.uniform(.6, 1.05), q.uniform(.25, .9); w = h * .085; ca, sa = math.cos(a), math.sin(a); P = [(m * h * .55 * t ** 1.4, l * (1.15 * t - .45 * m * t * t)) for t in (0, .35, .7, 1)]; W_ = (w * .5, w, w * .8, 0)
        v = [(x + ca * r - sa * s * u, y + e, z + sa * r + ca * s * u) for (r, e), u in zip(P, W_) for s in (-1, 1)]; baru(v, [(j * 2, j * 2 + 1, j * 2 + 3, j * 2 + 2) for j in range(3)], daun if q.random() < .6 else daun2)
x = X(8)
for dx, r, h, tg, k in ((-.42, .2, .36, .95, 22), (.1, .26, .3, .6, 18), (.56, .16, .3, 1.15, 16)):
    n = 14; baru([(x + dx + q * math.cos(i / n * math.tau), y, .28 + q * math.sin(i / n * math.tau)) for y, q in ((0, r * .72), (h * .88, r), (h, r * 1.08), (h * .92, r * .9)) for i in range(n)], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)], tanah if dx else beton); baru([(x + dx + r * .9 * math.cos(i / n * math.tau), h * .92, .28 + r * .9 * math.sin(i / n * math.tau)) for i in range(n)], [tuple(range(n))], kayu); rimbun(x + dx, .28, h * .9, tg, k, int(dx * 100))
# 9 warung: tiang kayu, atap seng, etalase, toples, bangku, spanduk
x = X(9); n = 26; V = []
for z, y in ((.0, 2.55), (2.3, 2.12)): V += [(x - 1.6 + 3.2 * i / n, y + (.022 if i % 2 else -.022), z) for i in range(n + 1)]
baru(V, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], karat); baru([(a, b - .01, c) for a, b, c in V], [(n + 1 + i, n + 2 + i, i + 1, i) for i in range(n)], seng)
for s in (-1, 1): box(x + s * 1.45, 1.05, 2.1, .08, 2.1, .08, kayu2); box(x + s * 1.45, 1.22, .1, .08, 2.44, .08, kayu2); box(x + s * 1.45, .6, 1.1, .03, 1.2, 1.9, biru)
box(x, 1.25, .06, 2.9, 2.5, .04, biru); box(x, .45, 1.75, 2.8, .9, .5, kayu2); box(x, .93, 1.75, 2.95, .05, .62, putih); box(x, 1.92, 2.14, 2.9, .42, .02, kuning); box(x, 1.92, 2.152, 1.7, .16, .01, merah)
box(x - .75, 1.16, 1.72, 1.1, .42, .36, kaca); box(x - .75, 1.39, 1.72, 1.16, .04, .42, baja); q = random.Random(4)
for k in range(6): c = [merah, kuning, oranye, daun2, biru, putih][k]; cyl((x + .12 + k * .22, .96, 1.72), (x + .12 + k * .22, 1.17, 1.72), .075, c, 10, True); cyl((x + .12 + k * .22, 1.17, 1.72), (x + .12 + k * .22, 1.21, 1.72), .08, merah, 10, True)
for y in (1.05, 1.5, 1.95): box(x, y, .24, 2.7, .03, .3, kayu2); [box(x - 1.25 + k * .165, y + .13, .24, .13, .2 + .05 * q.random(), .16, q.choice([merah, kuning, biru, putih, daun2, oranye])) for k in range(16)]
for k in range(9): box(x - 1.2 + k * .3, 1.62, 1.98, .16, .24, .02, q.choice([merah, kuning, biru, daun2, oranye]))
box(x, .42, 2.75, 1.8, .05, .3, kayu2); [box(x + s * .75, .2, 2.75, .06, .4, .26, kayu2) for s in (-1, 1)]
# 10 lis dinding 1 m (diskala memanjang)
x = X(10); baru([(x + s * .5, y, z) for s in (-1, 1) for y, z in ((-.12, 0), (-.12, .05), (-.05, .08), (-.03, .12), (.05, .12), (.07, 0))], [(i, i + 1, i + 7, i + 6) for i in range(5)], krem)
# 11 pipa talang 1 m (diskala meninggi)
x = X(11); cyl((x, 0, .08), (x, 1, .08), .05, putih, 8); box(x, .5, .05, .14, .03, .1, karat)
# 12 parabola
x = X(12); cyl((x, 0, 0), (x, 1.2, 0), .035, baja, 7); n = 18; T = lambda r, d, a: (x + r * math.cos(a), 1.35 + r * math.sin(a) * .8 + d * .5, .1 + d - r * math.sin(a) * .5)
baru([T(r, d, i / n * math.tau) for r, d in ((.02, 0), (.3, .05), (.55, .16)) for i in range(n)], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(2) for i in range(n)], baja, halus=True); cyl(T(.02, 0, 0), (x, 1.62, .62), .012, besi, 5); box(x, 1.62, .62, .08, .08, .08, hitam)
panggang('hiasan', 2048, 128, terang=.97, langit=(1, 1, 1, .95))
o = JADI[0]; o.hide_render = False; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); a = o.data.attributes['_GESER']; o.data.attributes.remove(a); bpy.context.view_layer.objects.active = o
bpy.ops.export_scene.gltf(filepath=f'{OUT}/hiasan.glb', export_format='GLB', export_materials='NONE', export_yup=True, use_selection=True, export_normals=True); print('SELESAI hiasan', len(o.data.polygons), sum(len(p.vertices) - 2 for p in o.data.polygons))
