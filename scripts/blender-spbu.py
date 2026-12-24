# SPBU menurut foto SPBU 34-12806, 34-13601, dan Jakarta (Wikimedia Commons): kanopi merah miring ke luar berlis putih, tiang ubin putih bergaris merah, pompa, papan produk, totem harga, kantor.
# Blender -b --factory-startup -P scripts/blender-spbu.py -- <folder keluar berisi papan.png dan petak.json dari spbu-tex.py>    x sepanjang jalan, z+ menghadap jalan, meter
# Keluaran: spbu (bangunan), spbu_lantai (pelat beton), spbu_kantor, spbu_papan (gambar tajam, tidak dipanggang); tekstur <nama>.png dan <nama>_n.png (RG normal, B kasar)
import os, json, bmesh
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blender-stasiun.py')).read().split('# ---------------- interior gerbong')[0])
PETAK = json.load(open(OUT + '/petak.json')); PAPAN = []
def relief(m, dari=1.6, kuat=.25): # tonjolan halus dari pola yang sama dengan warnanya, supaya nat dan noda terbaca di normal map
    N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; k = b.inputs['Base Color'].links
    if not k: return m
    src = k[0].from_node.inputs[1].links[0].from_socket; g = N.new('ShaderNodeBump'); g.inputs['Strength'].default_value = kuat; g.inputs['Distance'].default_value = .02 * dari; L.new(src, g.inputs['Height']); L.new(g.outputs[0], b.inputs['Normal'])
    r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .7; r.inputs[2].default_value = 1.08; r0 = b.inputs['Roughness'].default_value; r.inputs[3].default_value = min(1, r0 + .22); r.inputs[4].default_value = max(.05, r0 - .06); L.new(src, r.inputs[0]); L.new(r.outputs[0], b.inputs['Roughness']); return m
M = lambda *a, **k: relief(mat(*a, **k))
putih, merah, beton, kerb = M('putih', (.8, .8, .78), .32, kotor=.1), M('merah', (.56, .012, .018), .28, kotor=.1), M('beton', (.4, .39, .37), .85, tile=(3.2, 3.2, .55), kotor=.4), M('kerb', (.44, .43, .41), .8, kotor=.35)
ubin, plafon, seng = M('ubin', (.82, .82, .8), .22, tile=(.25, .4, .7), kotor=.09), M('plafon', (.74, .75, .75), .5, tile=(6, .3, .72), kotor=.06), M('seng', (.42, .43, .44), .5, .5, tile=(30, .42, .55), kotor=.3)
baja, gelap, karet, kuning = M('baja', (.6, .61, .62), .3, .8, kotor=.12), mat('gelap', (.035, .037, .042), .45), mat('karet', (.012, .012, .013), .6), M('kuning', (.78, .5, .02), .45, kotor=.2)
kaca, led, hijau, biru = mat('kaca', (.03, .04, .045), .06), mat('led', (1, .985, .96), emit=6), M('hijau', (.16, .42, .05), .35), M('biru', (.01, .1, .36), .35)
abu, tembok, gelas = M('abu', (.5, .5, .49), .6, kotor=.25), M('tembok', (.72, .71, .66), .8, kotor=.22), mat('gelas', (.1, .13, .14), .08)
def lunak(x, y, z, w, h, d, m, r=.04, seg=2, skip='', tegak=False): # balok bersudut bulat; tegak = hanya rusuk tegak
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); [setattr(v, 'co', (v.co.x * w, v.co.y * d, v.co.z * h)) for v in b.verts]
    E = [e for e in b.edges if not tegak or abs(e.verts[0].co.z - e.verts[1].co.z) > h * .5]; bmesh.ops.bevel(b, geom=E, offset=min(r, w * .45, h * .45, d * .45), segments=seg, profile=.5, affect='EDGES'); b.normal_update()
    V = [(v.co.x + x, v.co.z + y, -v.co.y + z) for v in b.verts]; F = [tuple(v.index for v in f.verts) for f in b.faces if not (('b' in skip and f.normal.z < -.9) or ('t' in skip and f.normal.z > .9))]; b.free()
    o = baru(V, F, m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def pipa(P, r, m, n=8): # pipa melalui titik-titik
    for a, b in zip(P, P[1:]): cyl(a, b, r, m, n)
def lengkung(a, b, turun, n=7): # selang menggantung
    return [tuple(a[k] + (b[k] - a[k]) * i / n - (turun * 4 * (i / n) * (1 - i / n) if k == 1 else 0) for k in range(3)) for i in range(n + 1)]
def cincin(P0, P1, m): # sabuk antara dua keliling sejajar
    n = len(P0); baru([q for i in range(n) for q in (P0[i], P0[(i + 1) % n], P1[(i + 1) % n], P1[i])], [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(n)], m) # sisi terpisah: cincin utuh memboroskan petak tekstur
def papan(n, P): # P: empat titik berlawanan jarum jam dilihat dari depan, mulai kiri bawah
    x, y, w, h = PETAK[n]; u0, u1, v0, v1 = x / 2048, (x + w) / 2048, 1 - (y + h) / 2048, 1 - y / 2048; PAPAN.append((P, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]))
def depan(n, x, y, z, w, h, s=1): papan(n, [(x - s * w / 2, y - h / 2, z), (x + s * w / 2, y - h / 2, z), (x + s * w / 2, y + h / 2, z), (x - s * w / 2, y + h / 2, z)]) # menghadap z+ (s = 1) atau z-
def samping(n, x, y, z, w, h, s=1): papan(n, [(x, y - h / 2, z + s * w / 2), (x, y - h / 2, z - s * w / 2), (x, y + h / 2, z - s * w / 2), (x, y + h / 2, z + s * w / 2)]) # menghadap x+ (s = 1) atau x-
def tutup(nama, px, spp, data=True, **k): # normal berbobot, panggang warna, lalu normal dan kasar
    global OB
    with bpy.context.temp_override(active_object=OB[0], object=OB[0], selected_objects=OB, selected_editable_objects=OB): bpy.ops.object.join()
    o = OB[0]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; OB = [o]; o.data.set_sharp_from_angle(angle=.9)
    w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; bpy.ops.object.modifier_apply(modifier='w'); panggang(nama, px, spp, **k); o = JADI[-1]
    if data:
        q = px // 2; o.hide_render = False; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; S.cycles.samples = 12; hasil = []
        for t in ('NORMAL', 'ROUGHNESS'):
            im = bpy.data.images.new(nama + t, q, q, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
            for m in o.data.materials: m.node_tree.nodes.active.image = im
            bpy.ops.object.bake(type=t); a = np.empty(q * q * 4, np.float32); im.pixels.foreach_get(a); hasil.append(a.reshape(q, q, 4).copy())
        g = hasil[0].copy(); g[..., 2] = hasil[1][..., 0]; g[..., 3] = 1; s = bpy.data.images.new(nama + '_n', q, q, alpha=False); s.colorspace_settings.name = 'Non-Color'; s.pixels.foreach_set(np.clip(g, 0, 1).ravel()); s.filepath_raw = f'{OUT}/{nama}_n.png'; s.file_format = 'PNG'; s.save(); o.hide_render = True
    for m in o.data.materials: [m.node_tree.nodes.remove(n) for n in list(m.node_tree.nodes) if n.type == 'TEX_IMAGE']

W, D, H, Y0 = 18.4, 11.4, 5.15, .06 # kanopi; Y0 = muka pelat lantai
# ---------------- kanopi ----------------
def keliling(e, y): w, d = W / 2 + e, D / 2 + e; return [(-w, y, d), (w, y, d), (w, y, -d), (-w, y, -d)]
cincin(keliling(0, H), keliling(.1, H + .26), putih); cincin(keliling(.1, H + .26), keliling(.12, H + .26), gelap); cincin(keliling(.12, H + .27), keliling(.62, H + 1.2), merah); cincin(keliling(.62, H + 1.2), keliling(.62, H + 1.27), baja); cincin(keliling(.62, H + 1.27), keliling(.5, H + 1.27), baja); cincin(keliling(.5, H + 1.27), keliling(.3, H + .8), abu)
w, d = W / 2, D / 2; baru([(-w, H, -d), (w, H, -d), (w, H, d), (-w, H, d)], [(0, 1, 2, 3)], plafon); w += .3; d += .3; baru([(-w, H + .8, d), (w, H + .8, d), (w, H + .8, -d), (-w, H + .8, -d)], [(0, 1, 2, 3)], seng)
for x in (-6.9, -2.3, 2.3, 6.9):
    for z in (-4.35, 0, 4.35): lunak(x, H - .025, z, .98, .07, .98, abu, .02, 1, skip='t'); baru([(x - .4, H - .062, z - .4), (x + .4, H - .062, z - .4), (x + .4, H - .062, z + .4), (x - .4, H - .062, z + .4)], [(0, 1, 2, 3)], led)
for x in (-5, 5): cyl((x, H + .8, -4.6), (x, H + 1.0, -4.6), .09, abu, 10, True)
for s in (1, -1): # huruf kanopi mengikuti kemiringan lis
    for x in ((-5.2, 5.2) if s > 0 else (0,)):
        P = []
        for a, t in ((-1, .16), (1, .16), (1, .86), (-1, .86)): e = .12 + .5 * t + .02; P.append((x + s * a * 2.35, H + .27 + .93 * t, s * (D / 2 + e)))
        papan('kanopi', P)
# ---------------- pulau, tiang, pompa ----------------
def pulau(z0, no):
    n = 8; R0 = .62; X = 6.6; K = [(X + R0 * math.sin(i * math.pi / n), z0 + R0 * math.cos(i * math.pi / n)) for i in range(n + 1)] + [(-X - R0 * math.sin(i * math.pi / n), z0 - R0 * math.cos(i * math.pi / n)) for i in range(n + 1)]
    bawah, atas_, dalam = [(x, Y0 - .02, z) for x, z in K], [(x, Y0 + .15, z) for x, z in K], [(x * .994, Y0 + .18, z0 + (z - z0) * .93) for x, z in K]; cincin(bawah, atas_, kuning); cincin(atas_, dalam, kuning); baru(dalam, [tuple(range(len(dalam)))], kerb); T = Y0 + .18
    for x in (-4.75, 4.75): # tiang ubin bergaris merah
        lunak(x, (H + T) / 2, z0, .52, H - T, .52, ubin, .05, 2, skip='bt', tegak=True); lunak(x, T + .16, z0, .58, .32, .58, gelap, .05, 2, skip='b')
        for y in (1.35, 2.15, 2.95, 4.75): lunak(x, y, z0, .535, .045, .535, merah, .05, 2)
        lunak(x, 3.86, z0, .3, .98, 2.2, merah, .05, 2); [samping(f'produk{no + (0 if x < 0 else 1)}', x + s * .156, 3.86, z0, 2.06, .92, s) for s in (-1, 1)]; lunak(x, 4.38, z0, .34, .07, 2.24, baja, .02, 1)
    for i, x in enumerate((-2.35, 2.35)): # pompa
        lunak(x, T + .06, z0, 1.12, .12, .66, gelap, .02, 1, skip='b'); lunak(x, T + .95, z0, 1.0, 1.72, .5, putih, .06, 3, skip='b'); lunak(x, T + 1.97, z0, 1.1, .3, .58, merah, .08, 3); lunak(x, T + 1.80, z0, .94, .06, .46, gelap, .02, 1)
        for s in (-1, 1): depan(f'pompa{(i + no // 2) % 2}', x, T + .97, z0 + s * .256, .9, 1.6, s)
        for s in (-1, 1): # rak nosel di dua ujung, selang menggantung dari lengan atas
            lunak(x + s * .56, T + .98, z0, .14, .62, .46, gelap, .03, 2)
            for j, c in enumerate((merah, hijau, biru)):
                z = z0 + (j - 1) * .14; lunak(x + s * .655, T + 1.06, z, .1, .2, .07, c, .025, 2); cyl((x + s * .69, T + 1.0, z), (x + s * .74, T + .82, z), .016, baja, 6); cyl((x + s * .64, T + 1.16, z), (x + s * .67, T + .96, z), .024, karet, 6)
                pipa(lengkung((x + s * .5, T + 1.74, z * 1.0), (x + s * .66, T + .98, z), .62 + .06 * j), .017, karet, 6)
        cyl((x, T + 2.1, z0), (x, H, z0), .045, baja, 8)
    for s in (-1, 1): # palang pelindung lengkung kuning, APAR, tempat sampah
        x = s * 6.75; P = [(x, T, z0 - .34)] + [(x, T + .72 + .2 * math.sin(a), z0 - .34 * math.cos(a)) for a in (i * math.pi / 8 for i in range(9))] + [(x, T, z0 + .34)]; pipa(P, .05, kuning, 10)
        cyl((s * 5.55, T, z0 + .12), (s * 5.55, T + .52, z0 + .12), .085, merah, 12, True); cyl((s * 5.55, T + .52, z0 + .12), (s * 5.55, T + .64, z0 + .12), .03, karet, 8, True); lunak(s * 5.9, T + .32, z0 - .1, .36, .64, .36, hijau if s > 0 else kuning, .06, 2, skip='b'); lunak(s * 5.9, T + .67, z0 - .1, .4, .08, .4, gelap, .03, 2)
    lunak(0, T + .5, z0, .62, 1.0, .42, merah, .05, 2, skip='b'); lunak(0, T + 1.03, z0, .7, .06, .5, baja, .02, 1); lunak(0, T + 1.12, z0, .22, .12, .16, gelap, .02, 1) # meja kasir petugas
pulau(-2.4, 0); pulau(2.4, 2)
# antrean motor: palang pipa di jalur depan
for x0 in (-13.2, -10.6): pipa([(x0, Y0, 5.85), (x0, 1.0, 5.85), (x0 + 2.2, 1.0, 5.85), (x0 + 2.2, Y0, 5.85)], .032, baja, 8); pipa([(x0, .55, 5.85), (x0 + 2.2, .55, 5.85)], .024, baja, 8)
lunak(-9.5, 1.15, 5.85, 1.1, .3, .05, merah, .015, 1); [depan('antre', -9.5, 1.15, 5.85 + s * .03, 1.06, .26, s) for s in (-1, 1)]; pipa([(-9.5, Y0, 5.85), (-9.5, 1.0, 5.85)], .03, baja, 8)
# totem harga
X, Z = -11.4, 7.3; lunak(X, .25, Z, 2.0, .5, .9, kerb, .06, 2, skip='b'); lunak(X, 3.45, Z, 1.66, 6.4, .46, merah, .16, 4, skip='b', tegak=True); lunak(X, 6.75, Z, 1.68, .3, .48, putih, .14, 4); [depan('totem', X, 3.62, Z + s * .235, 1.5, 6.2, s) for s in (-1, 1)]
for x, n in ((-13.4, 'masuk'), (12.4, 'keluar')): pipa([(x, Y0, 6.6), (x, 1.7, 6.6)], .035, baja, 8); lunak(x, 1.95, 6.6, .92, .36, .05, abu, .015, 1); [depan(n, x, 1.95, 6.6 + s * .028, .88, .32, s) for s in (-1, 1)]
def lampu_kanopi(): [lampu(x, H - .1, z, .8, .8, 38) for x in (-6.9, -2.3, 2.3, 6.9) for z in (-4.35, 0, 4.35)]
lantai0 = quad([(-15, Y0 - .001, 8), (15, Y0 - .001, 8), (15, Y0 - .001, -8), (-15, Y0 - .001, -8)], beton); OB.remove(lantai0) # penadah pantulan, tidak ikut digabung
lampu_kanopi(); tutup('spbu', 2048, 128, terang=.98, langit=(.93, .96, 1, .95)); bangunan = JADI[-1]; bangunan.hide_render = False; bpy.data.objects.remove(lantai0)
# ---------------- pelat lantai beton: tepi landai, panah, garis, noda oli ----------------
A, B0, B1, L = 14.4, -7.6, 7.9, .45; P0, P1 = [(-A, Y0, B1), (A, Y0, B1), (A, Y0, B0), (-A, Y0, B0)], [(-A - L, -.12, B1 + L), (A + L, -.12, B1 + L), (A + L, -.12, B0 - L), (-A - L, -.12, B0 - L)]; cincin(P1, P0, beton)
nx, nz = 30, 16; V = [(-A + 2 * A * i / nx, Y0, B1 + (B0 - B1) * j / nz) for j in range(nz + 1) for i in range(nx + 1)]; baru(V, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)], beton)
cat = M('cat', (.78, .78, .74), .7, kotor=.5); oli = M('oli', (.13, .125, .12), .5, kotor=.6); y = Y0 + .004
def datar(P, m): baru([(x, y, z) for x, z in P], [tuple(range(len(P)))], m)
for z0 in (0, -4.7, 4.3):
    for x in (-11.4, 9.6): datar([(x - 1, z0 + .1), (x + .35, z0 + .1), (x + .35, z0 + .34), (x + 1.15, z0), (x + .35, z0 - .34), (x + .35, z0 - .1), (x - 1, z0 - .1)], cat) # panah
for z0 in (-6.55, 6.35): datar([(-A + .4, z0 + .06), (A - .4, z0 + .06), (A - .4, z0 - .06), (-A + .4, z0 - .06)], mat('garis', (.75, .5, .04), .7))
for x, z, r in [(-2.4, 0, .5), (2.9, .3, .42), (2.6, -4.7, .55), (-2.9, -4.5, .4), (-8.2, .1, .38), (-1.6, 4.2, .33), (2.2, 4.5, .3), (-7.6, -4.6, .36)]: q = [R.uniform(.6, 1) for _ in range(14)]; datar([(x + r * 1.5 * q[i] * math.cos(i / 14 * math.tau), z - r * q[i] * math.sin(i / 14 * math.tau)) for i in range(14)], oli)
lampu_kanopi(); tutup('spbu_lantai', 1024, 128, terang=.98, langit=(.93, .96, 1, .95)); JADI[-1].hide_render = True; bangunan.hide_render = True
# ---------------- kantor 9 x 4,4 m, muka z+ ----------------
w, d, h = 4.5, 2.2, 3.35; baru([(-w, 0, d), (w, 0, d), (w, 0, -d), (-w, 0, -d), (-w, h, d), (w, h, d), (w, h, -d), (-w, h, -d)], [(1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], tembok)
for x0, x1, m in ((-4.5, -4.3, tembok), (.3, .6, tembok), (4.3, 4.5, tembok)): box((x0 + x1) / 2, h / 2, d - .06, x1 - x0, h, .12, m, skip='b')
box(-2.0, .2, d - .06, 4.6, .4, .1, tembok, skip='b'); quad([(-4.3, .4, d - .1), (.3, .4, d - .1), (.3, 2.6, d - .1), (-4.3, 2.6, d - .1)], gelas); [box(x, 1.5, d - .08, .06, 2.2, .07, baja) for x in (-4.27, -2.8, -1.3, .27)]; box(-2, 2.6, d - .08, 4.6, .07, .08, baja); box(-2, .42, d - .08, 4.6, .05, .08, baja)
quad([(.6, 0, d - .1), (4.3, 0, d - .1), (4.3, 2.6, d - .1), (.6, 2.6, d - .1)], tembok); [(box(x, 1.05, d - .08, .86, 2.1, .06, m, skip='b'), box(x, 1.08, d - .11, .96, 2.2, .04, baja, skip='b'), box(x + .32, 1.0, d - .03, .04, .16, .05, baja), box(x, 2.38, d - .07, .8, .22, .05, biru)) for x, m in ((1.3, abu), (2.45, abu), (3.6, hijau))]
quad([(-w, 2.62, d - .02), (w, 2.62, d - .02), (w, h, d - .02), (-w, h, d - .02)], tembok)
for y0, y1, m in ((2.75, 3.3, merah), (3.3, 3.42, kuning), (3.42, 3.55, hijau)): box(0, (y0 + y1) / 2, d + .3, 2 * w + .5, y1 - y0, .5, m); [box(s * (w + .16), (y0 + y1) / 2, 0, .2, y1 - y0, 2 * d + .6, m) for s in (-1, 1)]
lunak(0, 3.58, 0, 2 * w + .6, .06, 2 * d + .9, seng, .02, 1); depan('kantor', 0, 3.02, d + .556, 5.2, .5)
for x in (-3.4, 3.2): lunak(x, 3.95, -.6, .95, .7, .6, abu, .05, 2, skip='b'); cyl((x, 3.95, -.29), (x, 3.95, -.27), .26, gelap, 16, True)
lunak(-5.0, .55, d - .3, .5, 1.1, .5, merah, .08, 3, skip='b'); pipa(lengkung((-5, 1.05, d - .02), (-4.75, .5, d - .02), .3), .02, karet, 6); box(0, .06, d + .9, 2 * w, .12, 1.7, kerb, skip='b') # pompa angin, teras
tutup('spbu_kantor', 1024, 96, terang=.98, langit=(.93, .96, 1, .95))
# ---------------- papan: satu jaring, UV langsung ke atlas ----------------
V, F, U = [], [], []
for P, q in PAPAN[:-1]: F.append(tuple(range(len(V), len(V) + 4))); V += P; U += q
def jaring(n, V, F, U): o = baru(V, F, None, nama=n); uv = o.data.uv_layers.new(name='uv'); [setattr(uv.data[l.index], 'uv', U[l.vertex_index]) for l in o.data.loops]; return o
jaring('spbu_papan', V, F, U); jaring('spbu_kantorpapan', PAPAN[-1][0], [(0, 1, 2, 3)], PAPAN[-1][1])
bpy.ops.object.select_all(action='DESELECT')
for o in JADI: o.hide_render = o.hide_viewport = False; o.select_set(True); o.data.attributes.remove(o.data.attributes['_GESER'])
bpy.ops.export_scene.gltf(filepath=f'{OUT}/spbu.glb', export_format='GLB', export_materials='NONE', export_yup=True, use_selection=True, export_normals=True); print('SELESAI spbu', {o.name: len(o.data.polygons) for o in JADI})
