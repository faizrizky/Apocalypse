# Interior kereta (MRT, KRL, LRT), peron MRT bawah tanah, ujung peron dengan eskalator, dan terowongan. Cahaya lampunya dipanggang Cycles ke tekstur.
# Blender -b --factory-startup -P scripts/blender-stasiun.py -- <folder keluar> [nama ...]    sumbu masukan: x kanan, y atas, z maju (meter)
import bpy, sys, math, random, time
import numpy as np
OUT, *ONLY = sys.argv[sys.argv.index('--') + 1:]; R = random.Random(3); JADI = []
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'
try: p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; S.cycles.device = 'GPU'
except Exception as e: print('tanpa GPU:', e)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; BG = W.node_tree.nodes['Background']
MAT, SIFAT = {}, {}
def mat(n, col, rough=.55, metal=0, emit=0, tile=None, kotor=.18, sifat=(0, 0, 0)): # tile = (lebar, tinggi, gelap nat); kotor = seberapa kuat noda dan variasi
    if n in MAT: return MAT[n]
    SIFAT[n] = sifat
    m = MAT[n] = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Base Color'].default_value = (*col, 1)
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit; return m
    g = N.new('ShaderNodeNewGeometry'); t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.3; t.inputs['Detail'].default_value = 12; t.inputs['Roughness'].default_value = .65; L.new(g.outputs['Position'], t.inputs['Vector'])
    r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .32; r.inputs[2].default_value = .68; r.inputs[3].default_value = 1 - kotor; r.inputs[4].default_value = 1 + kotor * .4; L.new(t.outputs[0], r.inputs[0]); out = r.outputs[0]
    if tile:
        a, c, dk = tile; sx = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], sx.inputs[0]); nx = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], nx.inputs[0])
        def M(op, *v):
            o = N.new('ShaderNodeMath'); o.operation = op
            for i, x in enumerate(v): (setattr(o.inputs[i], 'default_value', x) if isinstance(x, (int, float)) else L.new(x, o.inputs[i]))
            return o.outputs[0]
        datar = M('GREATER_THAN', M('ABSOLUTE', nx.outputs[2]), .7); samping = M('GREATER_THAN', M('ABSOLUTE', nx.outputs[0]), .7) # bidang datar: xy; dinding: (memanjang, tinggi)
        u = M('ADD', M('MULTIPLY', sx.outputs[1], M('MAXIMUM', datar, samping)), M('MULTIPLY', sx.outputs[0], M('SUBTRACT', 1, M('MAXIMUM', datar, samping)))); v = M('ADD', M('MULTIPLY', sx.outputs[0], datar), M('MULTIPLY', sx.outputs[2], M('SUBTRACT', 1, datar)))
        fu, fv = M('DIVIDE', u, a), M('DIVIDE', v, c); garis = lambda f, s: M('LESS_THAN', M('MULTIPLY', M('ABSOLUTE', M('SUBTRACT', M('FRACT', M('ADD', f, 500)), .5)), 1), .5 - .009 / s)
        nat = M('MULTIPLY', garis(fu, a), garis(fv, c)); wn = N.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '2D'; cb = N.new('ShaderNodeCombineXYZ'); L.new(M('FLOOR', M('ADD', fu, 500)), cb.inputs[0]); L.new(M('FLOOR', M('ADD', fv, 500)), cb.inputs[1]); L.new(cb.outputs[0], wn.inputs[0])
        out = M('MULTIPLY', M('MULTIPLY', out, M('ADD', M('MULTIPLY', nat, 1 - dk), dk)), M('ADD', .93, M('MULTIPLY', wn.outputs[0], .12)))
    x = N.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; x.inputs[0].default_value = col; L.new(out, x.inputs[1]); L.new(x.outputs[0], b.inputs['Base Color']); return m
OB = []
def baru(v, f, m, g=(0, 0, 0), halus=False, nama=None):
    d = bpy.data.meshes.new('m'); d.from_pydata([(x, -z, y) for x, y, z in v], [], f); d.materials.append(m) if m else None; a = d.attributes.new('_GESER', 'FLOAT_VECTOR', 'POINT'); [setattr(q, 'vector', g) for q in a.data]; a = d.attributes.new('_SIFAT', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', list(SIFAT[m.name] if m else (0, 0, 0)) * len(v))
    if halus: [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in d.polygons]
    o = bpy.data.objects.new(nama or 'o', d); S.collection.objects.link(o); (OB if nama is None else JADI).append(o); return o
def box(x, y, z, w, h, d, m, g=(0, 0, 0), skip=''): # pusat; skip: sisi yang dibuang (b bawah, t atas, l kiri, r kanan, f depan z+, k belakang z-)
    a, b, c = w / 2, h / 2, d / 2; V = [(x + i * a, y + j * b, z + k * c) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]; F = {'l': (0, 1, 3, 2), 'r': (4, 6, 7, 5), 'b': (0, 4, 5, 1), 't': (2, 3, 7, 6), 'k': (0, 2, 6, 4), 'f': (1, 5, 7, 3)}
    return baru(V, [F[k] for k in F if k not in skip], m, g)
def quad(P, m, g=(0, 0, 0), nama=None): return baru(P, [tuple(range(len(P)))], m, g, nama=nama)
def cyl(a, b, r, m, n=10, tutup=False): # silinder dari a ke b
    import mathutils as mu; A, B = mu.Vector(a), mu.Vector(b); d = (B - A).normalized(); u = d.cross(mu.Vector((0, 1, 0)) if abs(d.y) < .9 else mu.Vector((1, 0, 0))).normalized(); w = d.cross(u); V = [tuple(c + u * r * math.cos(i / n * math.tau) + w * r * math.sin(i / n * math.tau)) for c in (A, B) for i in range(n)]
    F = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]; return baru(V, F + ([tuple(range(n))[::-1], tuple(range(n, 2 * n))] if tutup else []), m, halus=True)
def lampu(x, y, z, w, d, e, col=(1, .97, .93), bawah=True):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = d; l.energy = e; l.color = col; o = bpy.data.objects.new('l', l); o.location = (x, -z, y); S.collection.objects.link(o); o.visible_camera = False; return o
def panggang(nama, px, spp, ulang=0, terang=1.0, langit=(.6, .72, .9, .0)): # gabung, uv, panggang, simpan; ulang = jarak salinan tetangga di sumbu z supaya cahaya menyambung
    global OB; t0 = time.time(); BG.inputs[0].default_value = (*langit[:3], 1); BG.inputs[1].default_value = langit[3]
    with bpy.context.temp_override(active_object=OB[0], object=OB[0], selected_objects=OB, selected_editable_objects=OB): bpy.ops.object.join()
    o = OB[0]; OB = []; o.name = nama; JADI.append(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=[]); bm.to_mesh(o.data); bm.free()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.1, island_margin=.0012, area_weight=0, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    kopi = [];  L = [l for l in S.objects if l.type == 'LIGHT']
    if ulang:
        for s in (-1, 1):
            for q in [o] + L: c = q.copy(); c.location.y += s * ulang; S.collection.objects.link(c); kopi.append(c)
    im = bpy.data.images.new(nama, px, px, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
    for m in o.data.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; m.use_backface_culling = False
    S.cycles.samples = spp; S.cycles.max_bounces = 6; S.cycles.sample_clamp_indirect = 4; S.cycles.use_adaptive_sampling = False; S.render.bake.margin = max(4, px // 512); S.render.bake.use_clear = True; S.render.bake.view_from = 'ABOVE_SURFACE'
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='COMBINED')
    a = np.empty(px * px * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(px, px, 4)[..., :3] * terang; b = a / (1 + np.maximum(0, a - .6) * .7); b = np.clip(b, 0, 1); b = np.where(b <= .0031308, b * 12.92, 1.055 * np.power(np.maximum(b, 1e-6), 1 / 2.4) - .055) # bahu halus supaya lampu tidak menggosongkan sekitarnya
    s = bpy.data.images.new(nama + '_s', px, px, alpha=False); s.colorspace_settings.name = 'Non-Color'; s.pixels.foreach_set(np.concatenate([b, np.ones((px, px, 1), np.float32)], 2).astype(np.float32).ravel()); s.filepath_raw = f'{OUT}/{nama}.png'; s.file_format = 'PNG'; s.save()
    for c in kopi: bpy.data.objects.remove(c)
    for l in L: bpy.data.objects.remove(l)
    bpy.data.images.remove(im); o.hide_render = True; print('PANGGANG', nama, len(o.data.polygons), 'sisi', round(time.time() - t0), 'dtk, rata2', a.mean(), flush=True)

# ---------------- interior gerbong ----------------
SPEC = {
  'krl': dict(L=19.6, W=2.8, y0=1.02, top=3.12, doors=[-7.3, -2.43, 2.43, 7.3], dw=1.3, dy=2.95, win=[(-9.0, .9), (-5.55, 1.0), (-4.2, 1.0), (-.68, 1.0), (.68, 1.0), (4.2, 1.0), (5.55, 1.0), (9.0, .9)], wy=(1.95, 2.85), dwin=(1.95, 2.82), kursi=(.34, .035, .055), lantai=(.42, .39, .34), dinding=(.74, .73, .68), empuk=True),
  'mrt': dict(L=19.6, W=2.95, y0=1.0, top=3.16, doors=[-7.1, -2.37, 2.37, 7.1], dw=1.4, dy=3.0, win=[(-9.1, .55), (-4.74, 1.9), (0, 1.9), (4.74, 1.9), (9.1, .55)], wy=(1.75, 2.85), dwin=(1.65, 2.82), kursi=(.02, .13, .42), lantai=(.36, .38, .41), dinding=(.76, .78, .8), empuk=False),
  'lrt': dict(L=16.6, W=2.65, y0=.98, top=3.08, doors=[-6.0, -2.0, 2.0, 6.0], dw=1.35, dy=2.98, win=[(-7.55, .8), (-4, 1.5), (0, 1.5), (4, 1.5), (7.55, .8)], wy=(1.8, 2.85), dwin=(1.62, 2.85), kursi=(.42, .03, .04), lantai=(.33, .34, .36), dinding=(.78, .78, .77), empuk=False),
}
def gerbong(k, ujung):
    s = SPEC[k]; E = s['L'] / 2; hw = s['W'] / 2 - .1; y0, H, dy = s['y0'], s['top'], s['dy'] - .03; z0, z1 = -E - .2, (E - 2.3 if ujung else E + .2); n = f'{k}_{"ujung" if ujung else "tengah"}'
    D = [d for d in s['doors'] if d + .7 < z1]; WN = [(z, w) for z, w in s['win'] if z + w / 2 < z1 - .1]; nm = lambda t: k + t
    dd, lt, ku, st, hi = mat(nm('dinding'), s['dinding'], .5, tile=(2.4, 9, .7), kotor=.1), mat(nm('lantai'), s['lantai'], .5, kotor=.3), mat(nm('kursi'), s['kursi'], .75 if s['empuk'] else .35, kotor=.12), mat('baja', (.66, .67, .68), .28, .85, kotor=.08), mat('hitam', (.03, .03, .032), .6)
    plaf, led = mat(nm('plafon'), (.8, .81, .81), .6, tile=(1.6, .6, .75), kotor=.06), mat('led', (1, .98, .95), emit=5.5)
    ny = lambda y: y; quad([(-hw, y0, z0), (-hw, y0, z1), (hw, y0, z1), (hw, y0, z0)], lt)
    for d in D: [box(g * (hw - .12), y0 + .004, d, .3, .008, s['dw'], mat('kuning', (.72, .5, .03), .6)) for g in (-1, 1)]
    # dinding samping: kisi berlubang untuk pintu dan jendela
    LB = [(d - s['dw'] / 2, d + s['dw'] / 2, y0, dy) for d in D] + [(z - w / 2, z + w / 2, *s['wy']) for z, w in WN]; Z = sorted({z0, z1} | {v for l in LB for v in l[:2]}); Y = sorted({y0, H - .02, dy} | {v for l in LB for v in l[2:]})
    for g in (-1, 1):
        for a, b in zip(Z, Z[1:]):
            for c, d in zip(Y, Y[1:]):
                zm, ym = (a + b) / 2, (c + d) / 2
                if any(l[0] < zm < l[1] and l[2] < ym < l[3] for l in LB): continue
                P = [(g * hw, c, a), (g * hw, c, b), (g * hw, d, b), (g * hw, d, a)]; quad(P if g > 0 else P[::-1], dd)
        for l in LB: # kusen
            for P in ([(hw, l[2], l[0]), (hw + .09, l[2], l[0]), (hw + .09, l[3], l[0]), (hw, l[3], l[0])], [(hw, l[2], l[1]), (hw, l[3], l[1]), (hw + .09, l[3], l[1]), (hw + .09, l[2], l[1])], [(hw, l[3], l[0]), (hw + .09, l[3], l[0]), (hw + .09, l[3], l[1]), (hw, l[3], l[1])], [(hw, l[2], l[0]), (hw, l[2], l[1]), (hw + .09, l[2], l[1]), (hw + .09, l[2], l[0])]): quad([(g * x, y, z) for x, y, z in (P if g > 0 else P[::-1])], st)
        for z in D: # daun pintu, bergeser lewat _GESER = (sisi, arah, 1)
            hl = s['dw'] / 2; x = g * (hw + .045)
            for q in (-1, 1):
                G = (g, q, 1); f = lambda a, b, c, d: quad([(x, c, z + q * a), (x, c, z + q * b), (x, d, z + q * b), (x, d, z + q * a)][::(1 if g * q > 0 else -1)], st, G); w0, w1 = s['dwin']; f(0, hl, y0, w0); f(0, hl, w1, dy); f(0, .09, w0, w1); f(hl - .1, hl, w0, w1); box(x - g * .012, (y0 + dy) / 2, z + q * .012, .02, dy - y0, .024, hi, G)
                quad([(x + g * .012, w0, z + q * .09), (x + g * .012, w0, z + q * (hl - .1)), (x + g * .012, w1, z + q * (hl - .1)), (x + g * .012, w1, z + q * .09)], None, G, nama=f'kc_{n}')
        for z, w in WN: quad([(g * (hw + .06), s['wy'][0], z - w / 2), (g * (hw + .06), s['wy'][0], z + w / 2), (g * (hw + .06), s['wy'][1], z + w / 2), (g * (hw + .06), s['wy'][1], z - w / 2)], None, nama=f'kc_{n}')
        # panel iklan miring di atas jendela dan lampu memanjang
        P = [(g * hw, H - .3, z0), (g * hw, H - .3, z1), (g * (hw - .3), H, z1), (g * (hw - .3), H, z0)]; quad(P if g > 0 else P[::-1], dd); z = z0 + .7
        while z < z1 - 1.2: q = mat(f'iklan{R.randrange(7)}', [(.75, .12, .1), (.05, .25, .6), (.95, .6, .08), (.1, .45, .25), (.85, .85, .82), (.45, .1, .4), (.1, .5, .6)][R.randrange(7)], .4, kotor=.05); c = lambda t, u: (g * (hw - .003 - .3 * t), H - .3 + .3 * t - .004, u); P = [c(.12, z), c(.12, z + .95), c(.88, z + .95), c(.88, z)]; quad(P if g > 0 else P[::-1], q); z += 1.1
    quad([(-hw + .3, H, z0), (hw - .3, H, z0), (hw - .3, H, z1), (-hw + .3, H, z1)], plaf)
    for g in (-1, 1):
        z = z0 + .4
        while z < z1 - 1.3: box(g * .52, H - .012, z + .62, .16, .02, 1.24, led); z += 1.34
        lampu(g * .52, H - .05, (z0 + z1) / 2, .16, z1 - z0 - .8, 30 * (z1 - z0) / 20)
    for z in np.arange(z0 + 1.2, z1 - .8, 2.7): box(0, H - .02, z, .42, .03, 1.5, mat('kisi', (.45, .46, .47), .5, .3, tile=(.06, 9, .35))) # kisi AC
    # bangku memanjang antarpintu, sekat, tiang, dan gantungan tangan
    T = [z0 + .25] + [v for d in D for v in (d - s['dw'] / 2 - .06, d + s['dw'] / 2 + .06)] + [z1 - .12]
    for a, b in zip(T[::2], T[1::2]):
        L = b - a
        for g in (-1, 1):
            if L > .9:
                w = L - .1; m = (a + b) / 2; box(g * (hw - .24), y0 + .4, m, .46, .07, w, ku); box(g * (hw - .06), y0 + .72, m, .07, .5, w, ku); box(g * (hw - .12), y0 + .19, m, .2, .34, w, mat('kolong', (.5, .51, .52), .5)); n_ = max(1, round(w / .45))
                for i in range(n_ + 1): z = m - w / 2 + w * i / n_; (box(g * (hw - .24), y0 + .44, z, .46, .025, .02, ku if s['empuk'] else hi)); box(g * (hw - .1), y0 + .72, z, .03, .5, .015, ku if s['empuk'] else hi)
                cyl((g * (hw - .42), y0 + 1.86, a), (g * (hw - .42), y0 + 1.86, b), .016, st); z = a + .3
                while z < b - .15: cyl((g * (hw - .42), y0 + 1.86, z), (g * (hw - .42), y0 + 1.62, z), .011, mat('tali', (.75, .74, .7), .7)); [cyl((g * (hw - .42), y0 + 1.55 + .07 * math.sin(i * math.pi / 3), z + .07 * math.cos(i * math.pi / 3)), (g * (hw - .42), y0 + 1.55 + .07 * math.sin((i + 1) * math.pi / 3), z + .07 * math.cos((i + 1) * math.pi / 3)), .01, mat('ring', (.8, .78, .3) if k == 'krl' else (.82, .83, .84), .4), 6) for i in range(6)]; z += .38
            for z, ada in ((a, a > z0 + .5), (b, b < z1 - .3)):
                if not ada: continue
                cyl((g * (hw - .46), y0, z), (g * (hw - .46), H, z), .018, st); box(g * (hw - .23), y0 + .62, z, .44, .8, .02, mat('sekat', (.7, .72, .74), .3))
    for d in D: cyl((0, y0, d), (0, H, d), .018, st)
    # dinding ujung dan lorong sambungan
    for z, sg in ((z0 + .2, 1), (z1 - (0 if ujung else .2), -1)):
        kab = ujung and sg < 0; a, t = .47, y0 + 1.98; P = lambda x0, x1, y_, y2, m: quad([(x0, y_, z), (x1, y_, z), (x1, y2, z), (x0, y2, z)][::sg], m); P(-hw, -a, y0, H, dd); P(a, hw, y0, H, dd); P(-a, a, t, H, dd)
        if kab: P(-a, a, y0, t, mat('pintukabin', (.55, .57, .6), .4)); box(0, y0 + 1.5, z - .012, .5, .6, .02, mat('kacakabin', (.02, .025, .03), .1)); box(.33, y0 + 1.0, z - .02, .04, .12, .04, st); box(-hw * .66, y0 + 1.75, z - .02, .5, .36, .03, mat('layar', (.1, .35, .75), emit=1.6))
        else:
            zz = z - sg * .2
            for g in (-1, 1): quad([(g * a, y0, z), (g * a, y0, zz), (g * a, t, zz), (g * a, t, z)][::(1 if g * sg > 0 else -1)], hi); box(g * (a + .03), (y0 + t) / 2, z + sg * .01, .05, t - y0, .03, st)
            quad([(-a, t, z), (a, t, z), (a, t, zz), (-a, t, zz)], hi); box(0, y0 + .006, (z + zz) / 2, .94, .012, .2, st)
    panggang(n, 1024, 160, terang=.95, langit=(.6, .72, .9, .55))

# ---------------- peron MRT bawah tanah: modul 20 m, x = 0 tengah peron, y = 0 lantai peron. Acuan: foto Stasiun Bundaran HI, Istora, Senayan (Wikimedia Commons, daftar di CREDITS.md) ----------------
PX, TX, OX, RY = 5.2, 6.9, 9.4, -1.05 # tepi peron, sumbu rel, dinding luar, kepala rel
Y1, ZA, M30 = 5.6, 4.0, math.tan(math.radians(30)); ZB, UJ, HW = ZA + Y1 / M30, 34, 9.2 # lantai aula tiket, kaki dan puncak eskalator, panjang ruang ujung, setengah lebar aula; sama dengan kota/bawah.js
def bahan(): return dict( # sifat = (pantulan muka, kekasaran, jenis) untuk pantulan ruangan di bawah.js; jenis: 1 lantai ubin 60 cm, 2 baja sikat, 3 panel aluminium bersambungan 1,2 m, 5 kaca dan cat mengilap, 9 lampu
    lantai=mat('ubin', (.50, .465, .405), .4, kotor=.10, sifat=(.05, .22, 1)), granit=mat('granitgelap', (.155, .158, .165), .4, kotor=.16, sifat=(.05, .26, 1)), taktil=mat('taktil', (.27, .275, .285), .5, tile=(.06, .06, .55), kotor=.1), kuning=mat('kuningm', (.80, .52, .03), .5, kotor=.12, sifat=(.05, .3, 5)), hijau=mat('hijaulantai', (.03, .40, .20), .5, kotor=.1, sifat=(.05, .3, 5)), birul=mat('birulantai', (.02, .24, .48), .5, kotor=.1, sifat=(.05, .3, 5)),
    alu=mat('alu', (.44, .45, .465), .5, kotor=.05, sifat=(.20, .45, 3)), alug=mat('alugelap', (.13, .134, .142), .5, kotor=.06, sifat=(.16, .4, 3)), baja=mat('baja', (.30, .30, .295), .5, kotor=.05, sifat=(.46, .44, 2)), navy=mat('navy', (.008, .016, .055), .4, kotor=.03, sifat=(.06, .07, 5)), kilap=mat('kilap', (.76, .77, .785), .5, kotor=.03, sifat=(.05, .1, 5)),
    bilah=mat('bilah', (.74, .75, .76), .6, kotor=.04), putih=mat('putih', (.78, .79, .80), .5, kotor=.05), plafon=mat('plafonmrt', (.66, .67, .68), .6, tile=(1.2, .6, .6), kotor=.05), gelap=mat('gelap', (.035, .036, .04), .8), abu=mat('plenum', (.20, .205, .21), .9), hitam=mat('hitam', (.012, .012, .014), .4, kotor=.03, sifat=(.05, .1, 5)),
    beton=mat('beton', (.15, .147, .14), .9, tile=(1.8, 2.4, .7), kotor=.45), rel=mat('rel', (.36, .31, .28), .35, kotor=.3), led=mat('ledmrt', (1, .985, .955), emit=6, sifat=(0, 0, 9)), cove=mat('ledcove', (1, .985, .955), emit=3, sifat=(0, 0, 9)), merah=mat('merahm', (.55, .02, .025), .4, kotor=.05, sifat=(.05, .2, 5)))
def bidang(P, m, ke): # bidang datar yang mukanya menghadap titik ke
    a, b, c = (np.array(p, float) for p in P[:3]); return quad(P if np.dot(np.cross(b - a, c - a), np.array(ke, float) - np.mean(np.array(P, float), 0)) > 0 else P[::-1], m)
def ubin(x0, x1, z0, z1, m, y=0): return quad([(x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0)], m)
def dinding(p, q, y0, y1, B, ke, pita=True): # dinding inti: panel aluminium satin, pita gelap di tengah, plin hitam (foto Bundaran HI)
    for a, b, m in ((0, .12, 'gelap'), (.12, 1.0, 'alu'), (1.0, 2.15, 'alug'), (2.15, y1 - y0, 'alu')) if pita else ((0, .12, 'gelap'), (.12, y1 - y0, 'alu')): bidang([(p[0], y0 + a, p[1]), (q[0], y0 + a, q[1]), (q[0], y0 + b, q[1]), (p[0], y0 + b, p[1])], B[m], ke)
def tiang(x, z, y0, y1, r, B): # kolom bundar berselubung baja
    cyl((x, y0, z), (x, y1, z), r, B['baja'], 36); cyl((x, y0, z), (x, y0 + .12, z), r + .012, B['gelap'], 36); [cyl((x, y0 + h, z), (x, y0 + h + .012, z), r + .003, B['gelap'], 36) for h in np.arange(1.2, y1 - y0 - .3, 1.2)]
def jalur(z0, z1, B): # sepur dan dinding luar yang remang di balik pintu kaca
    L, m = z1 - z0, (z0 + z1) / 2
    for g in (-1, 1):
        ke = (g * TX, 1.5, m); q = lambda P, mm: bidang(P, mm, ke); X = lambda a: g * a
        q([(X(PX), RY - .25, z0), (X(PX), RY - .25, z1), (X(OX), RY - .25, z1), (X(OX), RY - .25, z0)], B['beton']); q([(X(PX), RY - .25, z0), (X(PX), RY - .25, z1), (X(PX), 0, z1), (X(PX), 0, z0)], B['beton']); q([(X(OX), RY - .25, z0), (X(OX), RY - .25, z1), (X(OX), 4.3, z1), (X(OX), 4.3, z0)], B['beton']); q([(X(OX), 4.3, z0), (X(OX), 4.3, z1), (X(PX), 4.3, z1), (X(PX), 4.3, z0)], B['gelap']); q([(X(PX), 4.3, z0), (X(PX), 4.3, z1), (X(PX), 3.3, z1), (X(PX), 3.3, z0)], B['gelap'])
        for s in (-1, 1): box((TX + s * .56) * g, RY - .08, m, .07, .16, L, B['rel'], skip='fk')
        for z in np.arange(z0 + .35, z1, .7): box(TX * g, RY - .2, z, 2.3, .09, .24, B['beton'], skip='b')
        box(TX * g, 4.0, m, .1, .08, L, B['rel'], skip='fk'); [cyl((g * (OX - .1), 3.1 + .12 * i, z0), (g * (OX - .1), 3.1 + .12 * i, z1), .035, B['gelap'], 6) for i in range(4)]
        for z in np.arange(z0 + 5, z1, 10): box((OX - .3) * g, 3.95, z, .12, .08, 1.2, B['led']); lampu((OX - .35) * g, 3.88, z, .12, 1.2, 5)
def psd(z0, z1, B, pintu): # pintu tepi peron setinggi penuh: kaca hitam di antara tiang baja, balok kepala, pita papan biru tua, panel putih mengilap
    m, L = (z0 + z1) / 2, z1 - z0
    for g in (-1, 1):
        box(g * (PX + .02), 2.42, m, .40, .13, L, B['baja'], skip='fk'); box(g * (PX - .02), 2.76, m, .32, .55, L, B['navy'], skip='fkt'); box(g * (PX + .01), 3.17, m, .30, .27, L, B['kilap'], skip='fkt'); box(g * (PX - .165), 3.035, m, .02, .012, L, B['gelap'], skip='fk')
        box(g * (PX - .05), .012, m, .34, .024, L, B['baja'], skip='fkb'); [box(g * (PX - .19 + .045 * i), .026, m, .016, .006, L, B['gelap'], skip='fkb') for i in range(3)]; box(g * (PX + .02), .07, m, .12, .1, L, B['baja'], skip='fk')
        J = sorted({z0, z1} | {d + s * 1.02 for d in pintu for s in (-1, 1)})
        for z in J: box(g * (PX - .02), 1.2, z, .2, 2.36, .15, B['baja'])
        for d in pintu:
            box(g * (PX - .205), 2.42, d, .02, .05, .32, mat('lampupintu', (1, .55, .1), emit=2, sifat=(0, 0, 9)))
            for q in (-1, 1): # daun: bingkai tipis, kacanya terpisah
                G = (g, q, 1.4); f = lambda a, b, y_, y2, mm='baja': box(g * (PX - .05), (y_ + y2) / 2, d + q * (a + b) / 2, .045, y2 - y_, b - a, B[mm], G); f(0, .035, .1, 2.36); f(.9, .945, .1, 2.36); f(.035, .9, .1, .2); f(.035, .9, 2.3, 2.36)
                box(g * (PX - .076), 1.42, d + q * .12, .006, .42, .09, B['putih'], G); box(g * (PX - .08), 1.32, d + q * .12, .004, .16, .06, B['kuning'], G)
                quad([(g * (PX - .05), .2, d + q * .035), (g * (PX - .05), .2, d + q * .9), (g * (PX - .05), 2.3, d + q * .9), (g * (PX - .05), 2.3, d + q * .035)], None, G, nama='kc_peron')
        for a, b in [(a, b) for a, b in zip(J, J[1:]) if not any(a < d < b for d in pintu)]: quad([(g * PX, .1, a), (g * PX, .1, b), (g * PX, 2.36, b), (g * PX, 2.36, a)], None, nama='kc_peron' if pintu else 'kc_ujung'); n = max(1, round((b - a) / 1.4)); [box(g * PX, 1.2, a + (b - a) * i / n, .05, 2.3, .03, B['gelap']) for i in range(1, n)]
def lantai(z0, z1, B, pintu=()): # ubin krem di tengah, granit gelap di tepi, lajur pemandu baja abu, kurung antre kuning, segitiga hijau arah turun, kotak biru prioritas
    ubin(-4.0, 4.0, z0, z1, B['lantai']); m = (z0 + z1) / 2
    for g in (-1, 1):
        U = lambda x0, x1, a, b, mm, y=.006: ubin(min(g * x0, g * x1), max(g * x0, g * x1), min(a, b), max(a, b), B[mm], y)
        U(4.0, PX, z0, z1, 'granit', 0); U(3.3, 3.6, z0, z1, 'taktil', .004)
        for i, d in enumerate(pintu):
            U(3.0, 3.9, d - .45, d + .45, 'taktil', .005)
            for s in (-1, 1):
                for a, b, x0, x1, w in ((.66, 1.92, 4.78, 2.35, .17), (.98, 1.60, 4.05, 2.35, .15)): U(x0 - w, x0, d + s * a, d + s * b, 'kuning', .007); U(x1, x0, d + s * a, d + s * (a + .07), 'kuning', .008); U(x1, x0, d + s * (b - .07), d + s * b, 'kuning', .008)
                for x in (3.35, 2.75): P = [(g * (x + .28), .009, d + s * 1.29), (g * x, .009, d + s * 1.14), (g * x, .009, d + s * 1.44)]; bidang(P, B['kuning'], (0, 9, 0))
                P = [(g * 4.62, .009, d + s * 1.29), (g * 4.32, .009, d + s * 1.1), (g * 4.32, .009, d + s * 1.48)]; bidang(P, B['kuning'], (0, 9, 0))
            bidang([(g * 4.7, .008, d - .42), (g * 4.7, .008, d + .42), (g * 3.75, .008, d)], B['hijau'], (0, 9, 0))
            if i in (0, 3): U(2.35, 3.0, d - .45, d + .45, 'birul', .007); [U(2.45, 2.62, d - .32 + .2 * k, d - .2 + .2 * k, 'putih', .009) for k in range(4)]; [U(2.68, 2.9, d - .3 + .2 * k, d - .22 + .2 * k, 'putih', .009) for k in range(4)]
def plafon(z0, z1, B): # bilah aluminium memanjang dan lampu menerus di atas pintu, sirip putih melintang di tengah
    L, m = z1 - z0, (z0 + z1) / 2
    for g in (-1, 1):
        bidang([(g * 3.3, 3.5, z0), (g * PX, 3.5, z0), (g * PX, 3.5, z1), (g * 3.3, 3.5, z1)], B['gelap'], (0, 0, m)); bidang([(g * 3.3, 3.32, z0), (g * 3.3, 3.32, z1), (g * 3.3, 3.95, z1), (g * 3.3, 3.95, z0)], B['putih'], (0, 3.5, m))
        for x in np.arange(3.72, 5.05, .165):
            if abs(x - 4.38) > .09: box(g * x, 3.33, m, .128, .05, L, B['bilah'], skip='fkt')
        box(g * 3.6, 3.33, m, .06, .06, L, B['bilah'], skip='fkt'); box(g * 3.44, 3.40, m, .24, .03, L, B['cove'], skip='fkt'); box(g * 3.31, 3.36, m, .03, .1, L, B['bilah'], skip='fk')
        for z in np.arange(z0 + .625, z1, 1.25): box(g * 4.38, 3.325, z, .11, .03, 1.18, B['led'])
        lampu(g * 4.38, 3.28, m, .1, L - .1, 40); lampu(g * 3.44, 3.36, m, .2, L - .1, 48)
    quad([(-3.3, 3.95, z0), (3.3, 3.95, z0), (3.3, 3.95, z1), (-3.3, 3.95, z1)], B['abu']); [box(x, 3.8, m, .7, .2, L, B['putih'], skip='fkt') for x in (-1.5, 1.7)]; [cyl((x, 3.78, z0), (x, 3.78, z1), .04, B['merah'] if x == .4 else B['alu'], 8) for x in (-.5, 0, .4)]
    for z in np.arange(z0 + .2, z1, .4): box(0, 3.52, z, 6.58, .2, .035, B['bilah'], skip='tlr')
    for z in np.arange(z0 + 1.2, z1, 2.4):
        for x in (-1.75, 1.75): box(x, 3.5, z, 1.5, .03, .1, B['led']); lampu(x, 3.4, z, 1.5, .1, 9)
def bangku(z, B): # bangku baja dua sisi: dudukan melengkung per orang, sandaran bersama
    for s in (-1, 1):
        for i in range(4):
            c = z - .72 + .48 * i; P = [(.07, .82), (.10, .60), (.16, .47), (.30, .43), (.48, .45), (.53, .43)]
            for a, b in zip(P, P[1:]): V = [(s * a[0], a[1], c - .21), (s * a[0], a[1], c + .21), (s * b[0], b[1], c + .21), (s * b[0], b[1], c - .21)]; bidang(V, B['baja'], (s * .4, 1.5, c)); bidang([(x, y - .015, w) for x, y, w in V], B['baja'], (s * .1, -.5, c))
    box(0, .36, z, .12, .06, 1.9, B['baja']); [(box(0, .17, z + s * .7, .08, .34, .08, B['baja']), box(0, .015, z + s * .7, .7, .03, .09, B['baja'])) for s in (-1, 1)]; [box(s * .3, .6, z + t * .96, .4, .03, .04, B['baja']) for s in (-1, 1) for t in (-1, 0, 1)]
PINTU_PERON = [-7.1, -2.37, 2.37, 7.1]
def peron():
    B = bahan(); z0, z1 = -10, 10; lantai(z0, z1, B, PINTU_PERON); jalur(z0, z1, B); psd(z0, z1, B, PINTU_PERON); plafon(z0, z1, B)
    for g in (-1, 1):
        for z in (-5, 5): tiang(g * 1.7, z, 0, 3.6, .5, B)
        box(g * 2.21, 1.35, -5, .05, .5, .3, B['merah']); box(g * 2.24, 1.2, -5, .02, .1, .1, B['putih']) # tombol berhenti darurat di kolom
        box(g * 1.7, .25, 5.52, .16, .5, .1, B['merah']); [cyl((g * x, 3.4, z), (g * x, 3.28, z), .1, B['gelap'], 14, True) for x, z in ((2.4, -8.6), (.9, 8.6))] # APAR, CCTV
    for z in (-7.4, 7.4): bangku(z, B)
    for i, x in enumerate((-.38, 0, .38)): cyl((x, .02, 3.4), (x, .82, 3.4), .17, B['baja'], 20, True); cyl((x, .74, 3.4), (x, .8, 3.4), .173, (B['hijau'], B['kuning'], B['birul'])[i], 20); cyl((x, .822, 3.4), (x, .826, 3.4), .1, B['gelap'], 16, True) # tempat sampah terpilah
    box(0, 1.05, -3.3, .96, 2.1, .14, B['baja']); box(0, 1.98, -3.3, .98, .26, .16, B['navy']); [box(0, 1.08, -3.3 + s * .075, .84, 1.5, .012, B['hitam']) for s in (-1, 1)] # papan peta; gambarnya dari bawah.js
    panggang('peron', 3072, 160, ulang=20, terang=.92)
def inti(): # modul dengan inti bangunan di tengah peron: ruang teknik dan lift, berujung kolom bundar
    B = bahan(); z0, z1, X, E = -10, 10, 1.7, 8.0; lantai(z0, z1, B, PINTU_PERON); jalur(z0, z1, B); psd(z0, z1, B, PINTU_PERON); plafon(z0, z1, B)
    for g in (-1, 1):
        dinding((g * X, -E), (g * X, E), 0, 3.95, B, (g * 9, 1.5, 0)); [tiang(g * 1.2, s * E, 0, 3.9, .5, B) for s in (-1, 1)]
        for z in (-5.6, 5.6): box(g * (X + .012), 1.06, z, .03, 2.12, .96, B['alug']); [box(g * (X + .02), y, z + a, .05, h, w, B['baja']) for y, a, h, w in ((1.06, -.5, 2.16, .05), (1.06, .5, 2.16, .05), (2.14, 0, .05, 1.05))]; box(g * (X + .06), 1.02, z + .36, .07, .03, .14, B['baja']); box(g * (X + .03), .16, z, .02, .28, .9, B['baja']) # pintu teknik
        box(g * (X + .05), 1.15, 0, .12, 1.3, .8, B['merah']); box(g * (X + .115), 1.4, 0, .01, .5, .5, B['hitam']); box(g * (X + .12), .75, .28, .02, .12, .05, B['baja']) # kotak hidran
        for z in (-2.7, 2.7): box(g * (X + .03), 1.55, z, .08, 1.5, 2.5, B['baja']) # bingkai papan iklan
    for s in (-1, 1): bidang([(-.75, 0, s * E), (.75, 0, s * E), (.75, 3.95, s * E), (-.75, 3.95, s * E)], B['alu'], (0, 1.5, s * 12)); box(0, 1.1, s * (E + .01), 1.36, 2.2, .04, B['baja']); [box(q * .3, 1.06, s * (E + .035), .58, 2.08, .02, B['kilap'] if s < 0 else B['baja']) for q in (-1, 1)]; box(0, 1.06, s * (E + .05), .015, 2.08, .01, B['gelap']); [box(q * .3, 1.35, s * (E + .05), .22, 1.0, .01, B['hitam']) for q in (-1, 1)]; box(0, 2.42, s * (E + .03), 1.3, .3, .06, B['navy']) # lift di kedua ujung
    panggang('inti', 3072, 160, ulang=20, terang=.92)
def gerbang(x, z0, z1, y, B): # kabinet gerbang tiket baja berujung bulat
    w = .13; box(x, y + .5, (z0 + z1) / 2, w * 2, .84, z1 - z0, B['baja'], skip='fk'); [cyl((x, y + .08, z), (x, y + .92, z), w, B['baja'], 18, True) for z in (z0, z1)]; box(x, y + .05, (z0 + z1) / 2, w * 1.7, .1, z1 - z0, B['gelap'], skip='b'); box(x, y + .935, (z0 + z1) / 2, w * 1.9, .03, z1 - z0 + .1, B['hitam'], skip='b')
    for z, s in ((z0, 1), (z1, -1)): box(x, y + .958, z + s * .12, .17, .02, .2, B['navy']); box(x, y + .972, z + s * .12, .1, .006, .1, mat('hijaunyala', (.1, 1, .45), emit=1.6, sifat=(0, 0, 9))); box(x, y + .72, z - s * (w + .004), .05, .12, .008, mat('hijaunyala', (.1, 1, .45), emit=1.6, sifat=(0, 0, 9)))
    for s in (-1, 1): box(x + s * (w + .004), y + .75, (z0 + z1) / 2, .008, .03, 1.2, mat('hijaunyala', (.1, 1, .45), emit=1.6, sifat=(0, 0, 9))); quad([(x + s * w, y + .3, (z0 + z1) / 2 - .02), (x + s * (w + .1), y + .4, (z0 + z1) / 2 - .02), (x + s * (w + .1), y + .85, (z0 + z1) / 2 - .02), (x + s * w, y + .9, (z0 + z1) / 2 - .02)], None, nama='kc_ujung')
def pagarkaca(p, q, y, B, tinggi=1.1):
    n = max(1, round(math.dist(p, q) / 1.3)); T = lambda t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
    for i in range(n + 1): a = T(i / n); cyl((a[0], y, a[1]), (a[0], y + tinggi, a[1]), .025, B['baja'], 8)
    for h, r in ((tinggi, .028), (.12, .018)): cyl((p[0], y + h, p[1]), (q[0], y + h, q[1]), r, B['baja'], 8)
    quad([(p[0], y + .16, p[1]), (q[0], y + .16, q[1]), (q[0], y + tinggi - .07, q[1]), (p[0], y + tinggi - .07, p[1])], None, nama='kc_ujung')
def ujung(): # ujung peron: eskalator dalam lorong miring, lalu aula tiket berkubah seperti foto concourse Bundaran HI
    B = bahan(); Z = UJ; YK, YA = 8.4, 8.2; C, zt = (0, 7, 24), 24; jalur(0, Z, B); psd(0, 2, B, []); lantai(0, 2, B); ubin(-PX, PX, 2, za2 := ZA + .6, B['lantai']); plafon(0, ZA - .6, B)
    YS = lambda z: 3.3 + (8.3 - 3.3) * max(0, z - ZA) / (ZB - ZA)
    for g in (-1, 1): # lorong eskalator
        ke = (0, 4, 8); [bidang([(g * PX, a, z) if k == 0 else (g * PX, min(b, YS(z)), z) for z, k in ((za_, 0), (zb_, 0), (zb_, 1), (za_, 1))], B[mm], ke) for za_, zb_, a, b, mm in ((2, ZA - .6, 0, .12, 'gelap'), (2, ZA - .6, .12, 1.0, 'alu'), (2, ZA - .6, 1.0, 2.15, 'alug'), (2, ZA - .6, 2.15, 9, 'alu'))]; bidang([(g * PX, 0, ZA - .6), (g * PX, 0, ZB), (g * PX, 8.3, ZB), (g * PX, 3.3, ZA), (g * PX, 3.3, ZA - .6)], B['alu'], ke)
        bidang([(g * (PX + .2), 0, 2), (g * (PX + .2), 0, Z), (g * (PX + .2), 4.3, Z), (g * (PX + .2), 4.3, 2)], B['beton'], (g * 7, 1, 10)); bidang([(g * PX, 0, 2), (g * (PX + .2), 0, 2), (g * (PX + .2), 3.3, 2), (g * PX, 3.3, 2)], B['baja'], (g * PX, 1, 0)) # sisi rel
        for z in np.arange(ZA + .3, ZB - .3, 1.25): # lampu miring di kedua sisi
            a, b = z, z + 1.17; x0, x1 = g * 4.3, g * 4.45; bidang([(x0, YS(a) - .02, a), (x1, YS(a) - .02, a), (x1, YS(b) - .02, b), (x0, YS(b) - .02, b)], B['led'], (0, 0, 9))
        for z in np.arange(ZA + 1, ZB, 2): lampu(g * 3.6, YS(z) - .15, z, 1.2, 1.4, 30)
        lampu(g * 2.6, 3.24, 1.7, 2.2, 3, 22)
        bidang([(g * 3.28, 0, za2), (g * PX, 0, za2), (g * PX, 1.1, za2), (g * 3.28, 1.1, za2)], B['alu'], (0, .5, 0)); bidang([(g * 3.28, 0, ZA), (g * 3.28, 0, ZB), (g * 3.28, Y1, ZB)], B['baja'], (0, 0, 10)); bidang([(g * 3.28, 1.1, za2), (g * PX, 1.1, za2), (g * PX, Y1, ZB), (g * 3.28, Y1, ZB)], B['alu'], (0, 9, 0))
    bidang([(-PX, 3.3, ZA - .6), (PX, 3.3, ZA - .6), (PX, 3.3, ZA), (-PX, 3.3, ZA)], B['putih'], (0, 0, 4)); bidang([(-PX, 3.3, ZA), (PX, 3.3, ZA), (PX, 8.3, ZB), (-PX, 8.3, ZB)], B['plafon'], (0, 0, 10))
    miring = lambda x0, x1, dy, m: quad([(x0, dy, ZA), (x0, Y1 + dy, ZB), (x1, Y1 + dy, ZB), (x1, dy, ZA)], m)
    for x in (-2.7, -1.45, 1.45, 2.7): quad([(x - .56, -.2, ZA), (x - .56, Y1 - .2, ZB), (x + .56, Y1 - .2, ZB), (x + .56, -.2, ZA)], B['gelap']); [ubin(x - .56, x + .56, a, b, B['baja'], y + .004) for a, b, y in ((ZA - .75, ZA, 0), (ZB, ZB + .75, Y1))] # palung dan pelat injak; anak tangganya bergerak, dibuat bawah.js
    for i in range(34): h = Y1 * (i + 1) / 34; z = ZA + (ZB - ZA) * i / 34; bidang([(-.85, h - Y1 / 34, z), (.85, h - Y1 / 34, z), (.85, h, z), (-.85, h, z)], B['alu'], (0, h, z - 5)); ubin(-.85, .85, z, z + (ZB - ZA) / 34, B['lantai'], h); ubin(-.85, .85, z, z + .045, B['kuning'], h + .003)
    for x in (-3.28, -2.07, -.9, .9, 2.07, 3.28): # pagar eskalator: sisi baja, kaca, pegangan hitam berujung bulat
        P = lambda a, b: [(x, a, ZA - .9), (x, a, ZA), (x, Y1 + a, ZB), (x, Y1 + a, ZB + .9), (x, Y1 + b, ZB + .9), (x, Y1 + b, ZB), (x, b, ZA), (x, b, ZA - .9)]
        for s in (-1, 1): Q = [(X + s * .05, y, z) for X, y, z in P(-.1, .3)]; n = 4; [bidang([Q[i], Q[i + 1], Q[7 - i - 1], Q[7 - i]], B['baja'], (x + s * 9, 3, 9)) for i in range(3)]
        T = [(x, .3 + .34 - .34 * math.cos(t), ZA - .9 - .34 * math.sin(t)) for t in np.linspace(0, math.pi, 9)] + [(x, .98, ZA), (x, Y1 + .98, ZB), (x, Y1 + .98, ZB + .9)] + [(x, Y1 + .64 + .34 * math.cos(t), ZB + .9 + .34 * math.sin(t)) for t in np.linspace(0, math.pi, 9)[1:]]; [cyl(a, b, .04, B['hitam'], 8) for a, b in zip(T, T[1:])]; quad(P(.3, .95), None, nama='kc_ujung')
        for a, b in zip(P(.31, .31)[:4], P(.31, .31)[1:4]): cyl(a, b, .055, B['baja'], 8)
    # ---- aula tiket ----
    ubin(-HW, HW, ZB, Z, B['lantai'], Y1); [ubin(x0, x1, z0, z1, B['granit'], Y1 + .005) for x0, x1, z0, z1 in ((-8.4, -2.4, 16.2, 16.8), (1.2, 7.8, 17.4, 18.0), (-3.6, 3.0, 19.8, 20.4), (-9.2, -4.2, 21.0, 21.6), (4.2, 9.2, 21.0, 21.6), (-7.2, -.6, 26.4, 27.0), (1.8, 6.6, 28.2, 28.8), (-4.8, 1.8, 30.6, 31.2), (-9.2, -5.4, 32.4, 33.0))]
    ubin(-.15, .15, ZB + .9, Z, B['taktil'], Y1 + .006); ubin(-4.4, 4.4, 21.6, 21.9, B['taktil'], Y1 + .006); ubin(-4.4, 4.4, 25.5, 25.8, B['taktil'], Y1 + .006)
    R0 = (PX ** 2 + 1.2 ** 2) / 2.4; yv = lambda x: YK + 1.2 - R0 + math.sqrt(R0 ** 2 - x * x); XS = np.linspace(-PX, PX, 41)
    for a, b in zip(XS, XS[1:]):
        for z0, z1 in zip(np.arange(ZB, Z, 3.4), [*np.arange(ZB + 3.4, Z, 3.4), Z]): bidang([(a, yv(a), z0), (b, yv(b), z0), (b, yv(b), z1), (a, yv(a), z1)], B['putih'], C)
        bidang([(a, 8.3, ZB), (b, 8.3, ZB), (b, yv(b), ZB), (a, yv(a), ZB)], B['putih'], C); bidang([(a, YA, Z), (b, YA, Z), (b, yv(b), Z), (a, yv(a), Z)], B['putih'], C)
    for z in (16.5, 20.5, 24.5, 28.5, 32.4): # lampu lengkung melintang
        T = np.linspace(-3.5, 3.5, 15); [bidang([(a, yv(a) - .03, z - .08), (b, yv(b) - .03, z - .08), (b, yv(b) - .03, z + .08), (a, yv(a) - .03, z + .08)], B['led'], C) for a, b in zip(T, T[1:])]; [bidang([(a, yv(a) - .015, z + s * .08), (b, yv(b) - .015, z + s * .08), (b, yv(b) - .015, z + s * .12), (a, yv(a) - .015, z + s * .12)], B['gelap'], C) for a, b in zip(T, T[1:]) for s in (-1, 1)]; [lampu(x, yv(x) - .12, z, 2.2, .16, 36) for x in (-2.3, 0, 2.3)]
    for g in (-1, 1):
        X = lambda a: g * a; ubinatas = [(X(PX), YA, ZB), (X(HW), YA, ZB), (X(HW), YA, Z), (X(PX), YA, Z)]; bidang(ubinatas, B['plafon'], C); bidang([(X(PX), YA, ZB), (X(PX), YA, Z), (X(PX), YK, Z), (X(PX), YK, ZB)], B['putih'], (0, 8, 24)); box(X(PX), YA - .01, (ZB + Z) / 2, .24, .1, Z - ZB, B['bilah'], skip='fk')
        for z in (18, 28): tiang(X(PX), z, Y1, YA, .6, B)
        for z in np.arange(ZB + 1.4, Z, 2.4): box(X(7.2), YA - .015, z, 1.5, .03, .11, B['led']); lampu(X(7.2), YA - .08, z, 1.5, .2, 17)
        for z in np.arange(ZB + 2.6, Z, 4.8): box(X(6.1), YA - .01, z, .56, .02, .56, B['bilah']); [box(X(6.1), YA - .02, z - .2 + .1 * i, .5, .015, .03, B['gelap']) for i in range(5)]
        dinding((X(PX), ZB), (X(HW), ZB), Y1, YA, B, C); dinding((X(HW), ZB), (X(HW), Z), Y1, YA, B, C, False); dinding((X(3), Z), (X(HW), Z), Y1, YA, B, C)
        pagarkaca((X(3.3), ZB + .95), (X(PX - .6), ZB + .95), Y1, B); pagarkaca((X(4.2), zt), (X(HW), zt), Y1, B)
        # tangga keluar ke jalan
        P = [(X(3), Y1, Z), (X(3), Y1 + 2.6, Z + 4.5), (X(3), YA + 2.6, Z + 4.5), (X(3), YA, Z)]; bidang(P, B['alu'], (0, 8, Z + 2)); [cyl((X(a), Y1 + .9, Z - .1), (X(a), Y1 + 3.5, Z + 4.5), .03, B['baja'], 8) for a in (2.9, .1)]
    bidang([(-3, YA, Z), (3, YA, Z), (3, YA + 2.6, Z + 4.5), (-3, YA + 2.6, Z + 4.5)], B['plafon'], (0, 0, Z)); box(0, 8.1, Z + 4.52, 6, 5.4, .04, mat('langitkeluar', (.86, .94, 1), emit=2.6, sifat=(0, 0, 9))); lampu(0, 9.0, Z + 2.4, 3, 3, 90, (.9, .96, 1))
    for i in range(16): h = Y1 + 2.6 * (i + 1) / 16; z = Z + 4.5 * i / 16; bidang([(-3, h - 2.6 / 16, z), (3, h - 2.6 / 16, z), (3, h, z), (-3, h, z)], B['alu'], (0, h, 0)); ubin(-3, 3, z, z + 4.5 / 16, B['lantai'], h); ubin(-3, 3, z, z + .04, B['kuning'], h + .003)
    for x in (-4.05, -3.15, -2.25, -1.35, -.45, .45, 1.35, 2.25, 3.15, 4.05): gerbang(x, zt - .85, zt + .85, Y1, B)
    # dinding iklan biru tua berlampu, mesin tiket, loket kaca, dan toko
    box(-HW + .06, Y1 + 1.35, 18, .1, 2.2, 6.6, B['navy']); [box(-HW + .1, Y1 + a, 18, .06, .05, 6.7, B['baja']) for a in (.24, 2.47)]; [cyl((-HW + .9, Y1, z), (-HW + .9, Y1 + .95, z), .02, B['baja'], 6) for z in np.arange(15, 21.4, 1.2)]; cyl((-HW + .9, Y1 + .95, 15), (-HW + .9, Y1 + .95, 21), .025, B['baja'], 8)
    layar = mat('layartiket', (.55, .78, 1), emit=.9, sifat=(0, 0, 9))
    for z in (27.2, 28.5, 29.8, 31.1): x = -HW + .42; box(x, Y1 + .95, z, .8, 1.9, .95, B['putih']); box(x, Y1 + 1.98, z, .84, .24, 1.0, B['navy']); box(x + .405, Y1 + 1.35, z - .06, .02, .42, .56, B['hitam']); box(x + .418, Y1 + 1.35, z - .06, .005, .36, .5, layar); box(x + .41, Y1 + .8, z, .03, .16, .5, B['baja']); box(x + .41, Y1 + 1.2, z + .34, .03, .34, .14, B['hitam']); box(x + .41, Y1 + .45, z, .02, .18, .6, B['gelap'])
    def rak(z0, z1, x, warna): # rak barang
        for h in (.35, .8, 1.25, 1.7): box(x, Y1 + h, (z0 + z1) / 2, .5, .03, z1 - z0, B['putih']); [box(x - .1, Y1 + h + .02 + t / 2, z, .22, t, .1, mat(f'barang{k}', warna[k], .5)) for z in np.arange(z0 + .08, z1, .13) for k, t in [(R.randrange(len(warna)), R.uniform(.16, .32))]]
    W = [(.62, .05, .04), (.8, .5, .04), (.05, .28, .1), (.04, .14, .45), (.75, .72, .66), (.42, .16, .04), (.75, .75, .1)]
    for z0, z1, isi in ((14.6, 21.4, 'toko'), (26.2, 32.2, 'loket')): # ruang berkaca di sisi kanan
        x0 = 6.9; m = (z0 + z1) / 2; box(x0 + .05, Y1 + 2.35, m, .16, .5, z1 - z0, B['navy']); [box(x0 + .02, Y1 + 1.05, z, .1, 2.1, .08, B['baja']) for z in (z0, z0 + 1.7, m, z1 - 1.7, z1)]; box(x0 + .02, Y1 + .06, m, .12, .12, z1 - z0, B['baja']); quad([(x0, Y1 + .12, z0), (x0, Y1 + .12, z1), (x0, Y1 + 2.1, z1), (x0, Y1 + 2.1, z0)], None, nama='kc_ujung')
        for z, s in ((z0, -1), (z1, 1)): box((x0 + HW) / 2, Y1 + 1.3, z, HW - x0, 2.6, .1, B['putih'])
        box((x0 + HW) / 2, Y1 + 2.6, m, HW - x0, .06, z1 - z0, B['putih']); [box(x0 + 1.1, Y1 + 2.55, z, .16, .03, 1.2, B['led']) for z in (z0 + 1.2, m, z1 - 1.2)]; lampu(x0 + 1.1, Y1 + 2.5, m, .8, z1 - z0 - 1, 60)
        if isi == 'toko': rak(z0 + .3, z1 - .3, HW - .32, W); rak(z0 + 1.9, z1 - .4, x0 + 1.05, W); box(x0 + .75, Y1 + .5, z0 + .9, .6, 1.0, 1.2, mat('kayu', (.36, .2, .1), .5)); box(x0 + .75, Y1 + 1.15, z0 + .9, .3, .3, .35, B['hitam'])
        else: box(x0 + .35, Y1 + .52, m, .6, 1.04, z1 - z0 - .3, B['alu']); box(x0 + .35, Y1 + 1.06, m, .7, .04, z1 - z0 - .3, B['hitam']); [(box(x0 + .5, Y1 + 1.32, z, .04, .32, .5, B['hitam']), box(x0 + 1.25, Y1 + .55, z, .45, .08, .45, B['gelap']), box(x0 + 1.5, Y1 + .95, z, .06, .7, .42, B['gelap'])) for z in (z0 + 1.2, m, z1 - 1.2)]; box(HW - .2, Y1 + 1, m, .3, 2.0, z1 - z0 - .4, B['alu'])
    N = 40; rr, cy = 2.95, RY + 1.75 # muka terowongan: dinding ujung berlubang bundar
    for g in (-1, 1):
        def tepi(t): c, s = math.cos(t), math.sin(t); k = min(3.4 / abs(c) if abs(c) > 1e-6 else 9, 3.6 / abs(s) if abs(s) > 1e-6 else 9); return (g * TX + c * k, min(4.6, cy + s * k), Z)
        for i in range(N): a, b = math.tau * i / N, math.tau * (i + 1) / N; c = lambda t: (g * TX + rr * math.cos(t), cy + rr * math.sin(t), Z); bidang([c(b), tepi(b), tepi(a), c(a)], B['beton'], (g * TX, 1, 0))
    panggang('ujung', 4096, 128, terang=.92)
def terowongan(): # modul 10 m, y = 0 di kepala rel, x = 0 sumbu rel
    B = bahan(); N, rr, cy = 30, 2.95, 1.75
    for j in range(7):
        z0, z1 = -5 + j * 10 / 7, -5 + (j + 1) * 10 / 7; o = j * .11
        for i in range(N): a, b = math.tau * i / N, math.tau * (i + 1) / N; c = lambda t, z, q=0: ((rr - q) * math.cos(t), cy + (rr - q) * math.sin(t), z); quad([c(a, z0 + .025), c(a, z1 - .025), c(b, z1 - .025), c(b, z0 + .025)], mat('segmen', (.33, .325, .31), .85, kotor=.45)); quad([c(a, z0 - .025, -.04), c(a, z0 + .025, -.04), c(b, z0 + .025, -.04), c(b, z0 - .025, -.04)], B['gelap'])
    quad([(-2.2, -.2, -5), (-2.2, -.2, 5), (2.2, -.2, 5), (2.2, -.2, -5)], B['beton']); [box(s * .56, -.08, 0, .07, .16, 10, B['rel'], skip='fk') for s in (-1, 1)]; [box(0, -.17, z, 2.3, .07, .24, B['beton'], skip='b') for z in np.arange(-4.65, 5, .7)]
    box(-2.35, .45, 0, .7, 1.25, 10, B['beton'], skip='fkb'); cyl((-2.55, 2.05, -5), (-2.55, 2.05, 5), .025, B['baja'], 6); [cyl((-2.55, 1.05, z), (-2.55, 2.05, z), .02, B['baja'], 6) for z in (-3.75, -1.25, 1.25, 3.75)]
    [cyl((2.68 - .02 * i, 1.2 + .16 * i, -5), (2.68 - .02 * i, 1.2 + .16 * i, 5), .04, B['gelap'], 7) for i in range(6)]; [box(2.72, 1.6, z, .06, 1.1, .06, B['baja']) for z in (-2.5, 2.5)]; box(0, 4.56, 0, .1, .1, 10, B['rel'], skip='fk')
    box(-2.45, 2.9, 0, .1, .12, 1.2, B['led']); o = lampu(-2.38, 2.88, 0, .12, 1.2, 26); o.rotation_euler = (0, math.radians(-50), 0)
    panggang('terowongan', 1024, 200, ulang=10, terang=1.0)

KERJA = {**{f'{k}_{u}': (lambda k=k, u=u: gerbong(k, u == 'ujung')) for k in SPEC for u in ('tengah', 'ujung')}, 'peron': peron, 'inti': inti, 'ujung': ujung, 'terowongan': terowongan}
for n in ONLY or KERJA: KERJA[n]()
for o in JADI: # kaca: gabung per benda
    o.hide_render = False
KC = {}
for o in JADI: KC.setdefault(o.name.split('.')[0], []).append(o)
bpy.ops.object.select_all(action='DESELECT')
for n, l in KC.items():
    if len(l) > 1:
        with bpy.context.temp_override(active_object=l[0], object=l[0], selected_objects=l, selected_editable_objects=l): bpy.ops.object.join()
    l[0].name = n; l[0].select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/stasiun{"_" + ONLY[0] if ONLY else ""}.glb', export_format='GLB', export_materials='NONE', export_yup=True, use_selection=True, export_attributes=True, export_normals=True)
print('SELESAI', {n: len(l[0].data.polygons) for n, l in KC.items()}, flush=True)
