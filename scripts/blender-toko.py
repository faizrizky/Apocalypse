# Muka toko fotorealistik: tiap jenis dibangun utuh (rak, barang, kulkas, meja kasir, lampu) lalu dirender Cycles dari depan. Bidang kaca di y = 0 tepat memenuhi gambar 8 x 4 m.
# Blender -b --factory-startup -P scripts/blender-toko.py -- <folder keluar> [jenis ...]
import bpy, sys, math, random
OUT, *ONLY = sys.argv[sys.argv.index('--') + 1:]; R = random.Random(7)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 72; s.cycles.use_denoising = True; s.cycles.max_bounces = 7
    s.render.resolution_x, s.render.resolution_y = 1024, 512; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = -.45
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .72, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; D = 11; o.location = (0, -D, 1.6); o.rotation_euler = (math.pi / 2, 0, 0); c.sensor_width = 36; c.lens = 36 * D / 8; c.shift_y = (2 - 1.6) / 8
MAT = {}
def mat(name, col, rough=.6, metal=0, emit=0, noise=0, glass=False):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    if glass: b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.12; b.inputs['Roughness'].default_value = .01
    if noise: # kekasaran dan warna tidak seragam (kotoran, bekas usapan)
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 4; t.inputs['Detail'].default_value = 9; r = n.new('ShaderNodeMapRange'); r.inputs[3].default_value = max(0, rough - noise); r.inputs[4].default_value = min(1, rough + noise); m.node_tree.links.new(t.outputs[0], r.inputs[0]); m.node_tree.links.new(r.outputs[0], b.inputs['Roughness'])
        x = n.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = .35; x.inputs[1].default_value = (*col, 1); m.node_tree.links.new(t.outputs[1], x.inputs[2]); m.node_tree.links.new(x.outputs[0], b.inputs['Base Color'])
    return m
def baru(verts, faces, x, y, z, m, bevel, halus=False): # langsung lewat data: bpy.ops melambat kuadratik saat objek ribuan
    d = bpy.data.meshes.new('m'); d.from_pydata(verts, [], faces); d.materials.append(m); o = bpy.data.objects.new('o', d); o.location = (x, y, z); bpy.context.scene.collection.objects.link(o)
    if halus: [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in d.polygons]
    if bevel: v = o.modifiers.new('b', 'BEVEL'); v.width = bevel; v.segments = 2
    return o
def box(x, y, z, w, d, h, m, bevel=.006): # titik tengah alas
    a, b, c = w / 2, d / 2, h / 2; return baru([(i * a, j * b, k * c) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], x, y, z + c, m, min(bevel, min(w, d, h) * .3))
def cyl(x, y, z, r, h, m, n=20):
    v = [(r * math.cos(i * math.tau / n), r * math.sin(i * math.tau / n), k * h / 2) for k in (-1, 1) for i in range(n)]; return baru(v, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))], x, y, z + h / 2, m, 0, True)
def lamp(x, y, z, w, d, e, col=(1, .97, .92)): l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = d; l.energy = e; l.color = col; o = bpy.data.objects.new('l', l); o.location = (x, y, z); bpy.context.scene.collection.objects.link(o)
PAL = [(.75, .05, .04), (.9, .55, .03), (.04, .22, .6), (.05, .4, .12), (.85, .8, .72), (.5, .08, .35), (.02, .45, .55), (.9, .25, .05), (.25, .12, .05), (.8, .75, .1), (.9, .9, .9), (.1, .1, .12)]
def barang(x0, x1, y, z, tall, dep=.22): # sederet kemasan; tiap jenis berulang beberapa kali seperti rak sungguhan
    x = x0
    while x < x1 - .05:
        i = R.randrange(len(PAL)); w = R.uniform(.05, .13); h = tall * R.uniform(.55, .92); k = R.randint(2, 6); can = R.random() < .3
        for _ in range(k):
            if x + w > x1: return
            m = mat(f'brg{i}', PAL[i], .35); (cyl(x + w / 2, y, z, w * .42, h, m, 14) if can else box(x + w / 2, y, z, w * .94, dep, h, m, .004))
            if not can and R.random() < .8: j = (i * 5 + 3) % len(PAL); box(x + w / 2, y - dep / 2 - .002, z + h * .3, w * .7, .003, h * .32, mat(f'brg{j}', PAL[j], .35), 0)
            x += w * 1.02
        x += .015
def rak(x, y, w, h=1.75, n=5): # gondola menghadap depan
    m = mat('rak', (.78, .79, .8), .4, .2); box(x, y + .2, 0, w, .04, h, m); 
    for i in range(n): z = .12 + i * (h - .15) / n; box(x, y, z - .03, w, .42, .03, m); box(x, y - .212, z - .045, w, .006, .05, mat('harga', (.95, .85, .2), .5), 0); barang(x - w / 2 + .03, x + w / 2 - .03, y - .05, z, (h - .15) / n - .05)
def ruang(depth, floor, wall, ceil=(.85, .86, .86), H=3.05, lit=4, warm=(1, .97, .92), strip=True):
    box(0, depth / 2, -.05, 8, depth, .05, mat('lantai', floor, .18, noise=.12), 0); box(0, depth, 0, 8, .1, H, mat('dinding', wall, .8, noise=.1), 0); [box(s * 4, depth / 2, 0, .1, depth, H, mat('dinding', wall, .8), 0) for s in (-1, 1)]; box(0, depth / 2, H, 8, depth, .05, mat('plafon', ceil, .9), 0)
    for i in range(1, 9): box(-4 + i * .9, depth / 2, .0005, .006, depth, .001, mat('nat', (.25, .25, .25), .8), 0)
    if strip:
        for i in range(3):
            for j in range(max(1, int(depth / 1.6))): x, y = -2.6 + i * 2.6, .9 + j * 1.6; box(x, y, H - .035, 1.5, .18, .03, mat('tl', warm, .4, emit=9), 0); lamp(x, y, H - .06, 1.5, .18, 16 * lit, warm)
def muka(frame, pintu=(-.05, 1.7), kaki=.12, band=(.9, .9, .9), tiang=(-4, -2.4, 2.35, 4), H=3.05): # kusen, kaca, pintu ganda, pita papan nama
    f = mat('kusen', frame, .35, .7, noise=.1); box(0, .0, H, 8, .22, .95, mat('pita', band, .45, noise=.1), .02)
    for x in tiang: box(max(-3.96, min(3.96, x)), .02, 0, .08, .1, H, f)
    px, pw = pintu; [box(px + s * pw / 2, .02, 0, .07, .1, H, f) for s in (-1, 1)]; box(px, .02, 2.25, pw, .09, .07, f); box(0, .02, H - .08, 8, .1, .08, f); box(px, .02, 0, .03, .06, 2.25, f)
    [box(px + s * .09, -.05, .75, .028, .04, .8, mat('gagang', (.75, .75, .76), .2, 1)) for s in (-1, 1)]
    for a, b in ((-4, px - pw / 2), (px + pw / 2, 4)): box((a + b) / 2, .02, 0, b - a, .1, kaki, f)
    g = box(0, .02, 0, 8, .012, H, mat('kaca', (.95, .98, .97), .01, glass=True), 0); g.visible_shadow = False
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = .5; sun.angle = .5; o = bpy.data.objects.new('s', sun); o.rotation_euler = (math.radians(38), 0, math.radians(20)); bpy.context.scene.collection.objects.link(o)
def poster(x, z, w, h, seed): # poster promo di kaca: bidang warna, bentuk produk, dan pita harga; tanpa logo
    q = random.Random(seed); a, b, c = q.sample(PAL[:10], 3); box(x, -.004, z, w, .004, h, mat(f'p{seed}a', a, .45), 0); box(x, -.008, z + h * .06, w * .92, .003, h * .24, mat(f'p{seed}b', b, .45), 0); cyl(x - w * .15, -.01, z + h * .4, w * .17, .004, mat(f'p{seed}c', c, .45)).rotation_euler = (math.pi / 2, 0, 0); box(x + w * .18, -.01, z + h * .4, w * .24, .003, h * .4, mat(f'p{seed}c', c, .45), 0)
    for i in range(3): box(x, -.012, z + h * (.1 + .055 * i), w * (.75 - .14 * i), .002, h * .022, mat('teks', (.95, .95, .95), .5), 0)
def minimarket():
    ruang(6, (.72, .72, .7), (.86, .87, .88)); muka((.55, .56, .58))
    for i, x in enumerate((-2.95, -1.2, 1.35)): rak(x, 1.9 + .15 * (i % 2), 1.45); rak(x, 3.6, 1.5, 1.9, 6)
    for i in range(6): x = -3.4 + i * 1.36; box(x, 5.7, 0, 1.3, .55, 2.15, mat('kulkas', (.12, .13, .14), .3, .6)); [ (box(x, 5.4, .2 + k * .36, 1.18, .02, .02, mat('rak', (.78, .79, .8), .4, .2), 0), barang(x - .57, x + .57, 5.42, .22 + k * .36, .3, .04)) for k in range(5) ]; lamp(x, 5.3, 2.1, 1.1, .1, 9, (.85, .93, 1))
    box(3.0, 1.5, 0, 1.5, .6, .95, mat('kasir', (.82, .82, .8), .35, noise=.1), .02); box(2.7, 1.45, .95, .36, .3, .3, mat('mesin', (.05, .05, .06), .3), .02); box(3.4, 1.35, .95, .5, .3, .25, mat('brg1', PAL[1], .35)); box(3.3, 2.5, .9, 1.3, .3, 1.5, mat('rak', (.78, .79, .8), .4, .2)); [barang(2.7, 3.9, 2.3, .95 + k * .36, .3, .1) for k in range(4)]
    [poster(x, z, w, h, s) for x, z, w, h, s in ((-3.55, 1.35, .62, .9, 3), (-2.85, 1.35, .62, .9, 11), (-3.55, .3, .62, .9, 5), (1.35, 1.5, .55, .8, 21), (3.3, .22, .9, .62, 8))]
def kafe():
    ruang(6, (.3, .2, .12), (.42, .33, .24), (.1, .09, .08), lit=.35, warm=(1, .8, .55), strip=False); muka((.05, .05, .05), (1.2, 1.7), .3, (.07, .07, .07), (-4, -1.6, 4))
    k = mat('kayu', (.36, .2, .1), .45, noise=.15); box(-.6, 4.4, 0, 5, .7, 1.1, k, .02); box(-.6, 4.4, 1.1, 5.1, .8, .05, mat('batu', (.75, .74, .72), .15, noise=.08)); box(-1.8, 4.4, 1.15, .7, .45, .45, mat('mesin', (.6, .6, .62), .2, 1), .04)
    for z in (1.7, 2.1): box(-.6, 5.8, z, 5, .28, .04, k); barang(-3, 1.8, 5.75, z + .04, .3, .1)
    for i in range(3): box(-2 + i * 1.6, 5.88, 2.45, 1.4, .03, .5, mat('menu', (.02, .02, .02), .6)); [box(-2 + i * 1.6, 5.86, 2.52 + j * .08, 1 - .2 * (j % 2), .01, .02, mat('teksm', (.9, .85, .7), .5, emit=.6), 0) for j in range(5)]
    for x, y in ((-3, 1.2), (-1.3, 1.7), (-2.9, 2.9), (3, 1.4), (2.7, 3)):
        cyl(x, y, .72, .36, .035, k, 40); cyl(x, y, 0, .03, .72, mat('besi', (.03, .03, .03), .4, .8)); cyl(x + .08, y, .755, .04, .09, mat('cangkir', (.9, .9, .88), .2))
        for s in (-1, 1): box(x + s * .62, y, .42, .42, .42, .05, k, .02); box(x + s * .8, y, .47, .04, .4, .45, k, .02); [box(x + s * .62 + a * .18, y + b * .18, 0, .03, .03, .42, mat('besi', (.03, .03, .03), .4, .8), 0) for a in (-1, 1) for b in (-1, 1)]
    for x, y in ((-3, 1.2), (-1.3, 1.7), (.1, 4.2), (-1.6, 4.2), (1.7, 4.2), (3, 1.4), (-2.9, 2.9)): cyl(x, y, 2.05, .13, .16, mat('kap', (.02, .02, .02), .4, .6)); cyl(x, y, 2.02, .1, .03, mat('bohlam', (1, .7, .35), .4, emit=22)); cyl(x, y, 2.2, .006, .85, mat('besi', (.03, .03, .03), .4, .8), 6); lamp(x, y, 1.98, .25, .25, 34, (1, .75, .48))
def bank():
    ruang(5, (.62, .63, .64), (.8, .82, .84), lit=4.6, warm=(.95, .98, 1)); muka((.7, .71, .73), (0, 2), .1, (.85, .86, .88), (-4, 4)); p = mat('panel', (.05, .16, .34), .3)
    for i in range(4): x = -3.1 + i * .95; box(x, 4.4, 0, .82, .7, 2, p, .03); box(x, 4.03, .75, .6, .05, .95, mat('atm', (.72, .74, .76), .3, .4), .02); box(x - .05, 4.0, 1.25, .34, .02, .27, mat('layar', (.35, .7, 1), .2, emit=2.2), 0); box(x - .05, 3.98, 1.0, .22, .05, .12, mat('tuts', (.12, .12, .13), .4)); box(x, 4.03, 1.76, .7, .03, .18, mat('lampuatm', (.9, .95, 1), .4, emit=2.5), 0)
    box(2.6, 3.6, 0, 2.3, .6, 1.1, mat('meja', (.55, .4, .26), .3, noise=.1), .02); box(2.6, 4.85, 1.5, 2.2, .04, 1, p, .01)
    for i in range(4): x = .9 + i * .62; box(x, 1.9, .42, .52, .5, .06, mat('kursi', (.08, .2, .42), .5), .02); box(x, 2.14, .48, .52, .05, .42, mat('kursi', (.08, .2, .42), .5), .02); box(x, 1.95, 0, .05, .4, .42, mat('krom', (.8, .8, .82), .15, 1))
    cyl(-3.5, .9, 0, .2, .45, mat('pot', (.8, .8, .78), .4)); [box(-3.5 + math.cos(a) * .16, .9 + math.sin(a) * .16, .45, .05, .05, R.uniform(.5, .95), mat('daun', (.05, .22, .05), .5), .02) for a in [i * .7 for i in range(9)]]; poster(-2.9, 1.0, .7, 1.1, 14); poster(3.2, 1.0, .7, 1.1, 32)
def toko():
    ruang(5, (.55, .5, .44), (.8, .77, .7), lit=3); muka((.35, .36, .38), (0, 1.7), .35, (.8, .8, .78))
    for x in (-3, -1.6, 1.6, 3): rak(x, 4.4, 1.3, 2.2, 6)
    for x in (-2.6, 2.6): box(x, 2, 0, 1.8, .8, .85, mat('meja', (.55, .4, .26), .3, noise=.1), .02); barang(x - .85, x + .85, 1.85, .87, .28, .3); barang(x - .85, x + .85, 2.2, .87, .42, .2)
    for x in (-3.4, -2.6, 2.6, 3.4): q = R.randrange(9); cyl(x, .55, .35, .13, .55, mat(f'baju{q}', PAL[q], .85), 24).scale = (1.25, .8, 1); cyl(x, .55, .9, .19, .5, mat(f'baju{(q * 3) % 9}', PAL[(q * 3) % 9], .85), 24).scale = (1.05, .7, 1); cyl(x, .55, 1.42, .045, .1, mat('maneken', (.85, .82, .78), .35)); bpy.ops.mesh.primitive_uv_sphere_add(radius=.1, location=(x, .55, 1.62), segments=24, ring_count=16); bpy.context.object.scale = (.82, .95, 1.2); bpy.context.object.data.materials.append(mat('maneken', (.85, .82, .78), .35)); bpy.ops.object.shade_smooth()
    poster(.45, 1.0, .5, .7, 41)
def warung(): # rumah makan: etalase kaca berisi piring lauk di depan, meja kursi, dinding keramik
    ruang(5, (.5, .46, .42), (.72, .76, .62), lit=3); f = mat('kusen', (.6, .6, .6), .4, .6); box(0, 0, 3.05, 8, .22, .95, mat('pita', (.82, .8, .74), .5, noise=.1), .02); [box(x, .05, 0, .16, .16, 3.05, mat('tiang', (.75, .72, .64), .7, noise=.1)) for x in (-3.92, 3.92)]
    box(-2, .6, 0, 3.2, .6, .8, mat('meja', (.55, .4, .26), .3, noise=.1), .02); g = box(-2, .6, .8, 3.2, .55, .95, mat('kaca', (.95, .98, .97), .01, glass=True), 0); g.visible_shadow = False
    for z in (.85, 1.2, 1.5):
        if z > .9: box(-2, .6, z - .02, 3.15, .5, .015, mat('alas', (.8, .85, .85), .1), 0)
        for i in range(9): x = -3.4 + i * .35; cyl(x, .6, z, .15, .04, mat('piring', (.9, .9, .88), .15), 28); q = R.choice([(.35, .1, .02), (.6, .2, .03), (.1, .25, .04), (.7, .4, .08), (.25, .08, .02)]); [box(x + R.uniform(-.07, .07), .6 + R.uniform(-.06, .06), z + .04 + .03 * j, .09, .07, .04, mat(f'lauk{q}', q, .3), .015) for j in range(4)]
    for x, y in ((1.2, 1.3), (3, 1.3), (1.2, 3), (3, 3), (-1, 3.2), (-2.8, 3.2)): box(x, y, .72, 1.2, .7, .04, mat('kayu', (.5, .3, .15), .35, noise=.1)); [box(x + a * .52, y + b * .28, 0, .05, .05, .72, f, 0) for a in (-1, 1) for b in (-1, 1)]; [cyl(x + a * .3, y + b * .6, 0, .15, .45, mat(f'krs{(a + b) % 2}', (.7, .05, .05) if a + b else (.05, .2, .55), .4)) for a in (-1, 1) for b in (-1, 1)]; cyl(x, y, .76, .04, .16, mat('brg0', PAL[0], .3))
    box(0, 4.93, 1.7, 5, .03, .9, mat('spanduk', (.75, .1, .05), .6), 0); [box(-2 + i * 1, 4.9, 1.8, .75, .02, .6, mat(f'brg{i + 1}', PAL[i + 1], .5), 0) for i in range(5)]
def mal():
    ruang(8, (.75, .72, .66), (.78, .74, .68), lit=4.6, warm=(1, .94, .82)); muka((.7, .62, .45), (0, 3.6), .08, (.2, .19, .18), (-4, -2.9, 2.9, 4)); e = mat('emas', (.8, .6, .3), .2, 1)
    for s in (-1, 1): box(s * 3, 5.5, 0, 1.6, 2.6, 2.7, mat('kios', (.9, .88, .84), .4)); box(s * 3, 4.18, .3, 1.3, .03, 1.9, mat('etalase', (1, .92, .78), .3, emit=1.6), 0); [cyl(s * 3 + k * .4, 4.05, .3, .11, 1.35, mat(f'baju{(k + 2) * 2 + (s > 0)}', PAL[(k + 2) * 2 + (s > 0)], .8), 20) for k in (-1, 0, 1)]; cyl(s * 1.5, 2.2, 0, .22, 3.05, mat('kolom', (.86, .84, .8), .12, noise=.08), 40); cyl(s * 1.5, 2.2, 0, .26, .14, e, 40)
    bpy.ops.object.select_all(action='DESELECT'); 
    for i in range(16): box(0, 5 + i * .22, i * .19, 1.1, .24, .2, mat('esk', (.25, .26, .28), .3, .9), .01)
    for s in (-1, 1): b = box(s * .62, 6.7, 1.15, .06, 4.2, .85, mat('sisiesk', (.75, .78, .8), .15, .6), .02); b.rotation_euler = (math.atan(.19 / .22), 0, 0)
JENIS = {'minimarket': minimarket, 'kafe': kafe, 'bank': bank, 'toko': toko, 'warung': warung, 'mal': mal}
for n, f in JENIS.items():
    if ONLY and n not in ONLY: continue
    R.seed(7); reset(); f(); bpy.context.scene.render.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); print('jadi', n)
