# Interior kereta (MRT, KRL, LRT), peron MRT bawah tanah, ujung peron dengan eskalator, dan terowongan. Cahaya lampunya dipanggang Cycles ke tekstur.
# Blender -b --factory-startup -P scripts/blender-stasiun.py -- <folder keluar> [nama ...]    sumbu masukan: x kanan, y atas, z maju (meter)
import bpy, sys, math, random, time
import numpy as np
OUT, *ONLY = sys.argv[sys.argv.index('--') + 1:]; R = random.Random(3); JADI = []
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'
try: p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; S.cycles.device = 'GPU'
except Exception as e: print('tanpa GPU:', e)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; BG = W.node_tree.nodes['Background']
MAT = {}
def mat(n, col, rough=.55, metal=0, emit=0, tile=None, kotor=.18): # tile = (lebar, tinggi, gelap nat); kotor = seberapa kuat noda dan variasi
    if n in MAT: return MAT[n]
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
    d = bpy.data.meshes.new('m'); d.from_pydata([(x, -z, y) for x, y, z in v], [], f); d.materials.append(m) if m else None; a = d.attributes.new('_GESER', 'FLOAT_VECTOR', 'POINT'); [setattr(q, 'vector', g) for q in a.data]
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

# ---------------- peron bawah tanah: modul 20 m, x = 0 tengah peron, y = 0 lantai peron ----------------
PX, TX, OX, RY = 5.2, 6.9, 9.4, -1.05 # tepi peron, sumbu rel, dinding luar, kepala rel
def bahan(): return dict(lantai=mat('granit', (.46, .455, .44), .4, tile=(.6, .6, .55), kotor=.22), panel=mat('panel', (.72, .73, .74), .4, tile=(1.25, 1.1, .5), kotor=.1), plafon=mat('plafonmrt', (.62, .63, .64), .5, tile=(1.2, .3, .45), kotor=.08), baja=mat('baja', (.66, .67, .68), .28, .85, kotor=.08), biru=mat('birumrt', (.015, .06, .3), .35), gelap=mat('gelap', (.05, .05, .052), .7), beton=mat('beton', (.3, .295, .285), .85, tile=(1.8, 2.4, .7), kotor=.4), led=mat('ledmrt', (1, .98, .95), emit=9), kuning=mat('kuningm', (.78, .52, .02), .6, tile=(.3, .3, .7)), rel=mat('rel', (.42, .36, .32), .35, .6, kotor=.3), putih=mat('putih', (.8, .81, .82), .35, kotor=.06))
def jalur(z0, z1, B, iklan=True): # sepur, dinding luar, dan langit-langit di kedua sisi peron
    L, m = z1 - z0, (z0 + z1) / 2
    for g in (-1, 1):
        q = lambda P, mm: quad(P if g > 0 else P[::-1], mm); q([(PX * g, RY - .25, z0), (PX * g, RY - .25, z1), (OX * g, RY - .25, z1), (OX * g, RY - .25, z0)], B['beton']); q([(PX * g, RY - .25, z1), (PX * g, RY - .25, z0), (PX * g, 0, z0), (PX * g, 0, z1)], B['beton'])
        q([(OX * g, RY - .25, z0), (OX * g, RY - .25, z1), (OX * g, .1, z1), (OX * g, .1, z0)], B['beton']); q([(OX * g, .1, z0), (OX * g, .1, z1), (OX * g, 3.3, z1), (OX * g, 3.3, z0)], B['panel']); q([(OX * g, 3.3, z0), (OX * g, 3.3, z1), (OX * g, 4.3, z1), (OX * g, 4.3, z0)], B['gelap']); q([(OX * g, 4.3, z0), (OX * g, 4.3, z1), (PX * g, 4.3, z1), (PX * g, 4.3, z0)], B['gelap']); q([(PX * g, 4.3, z0), (PX * g, 4.3, z1), (PX * g, 3.3, z1), (PX * g, 3.3, z0)], B['gelap'])
        box(OX * g - g * .02, 2.75, m, .03, .3, L, B['biru'], skip='fk')
        for s in (-1, 1): box((TX + s * .56) * g, RY - .08, m, .07, .16, L, B['rel'], skip='fk')
        for z in np.arange(z0 + .35, z1, .7): box(TX * g, RY - .2, z, 2.3, .09, .24, B['beton'], skip='b')
        box(TX * g, 4.0, m, .1, .08, L, B['rel'], skip='fk'); [cyl((g * (OX - .1), 3.45 + .1 * i, z0), (g * (OX - .1), 3.45 + .1 * i, z1), .03, B['gelap'], 6) for i in range(3)]
        for z in np.arange(z0 + 2.5, z1, 5): box((OX - .35) * g, 3.95, z, .12, .08, 1.3, B['led']); lampu((OX - .35) * g, 3.88, z, .12, 1.3, 9)
        if iklan:
            for z in np.arange(z0 + 5, z1, 10): i = R.randrange(6); c = [(.85, .3, .1), (.1, .4, .85), (.9, .75, .2), (.2, .65, .35), (.85, .85, .9), (.7, .15, .4)][i]; box((OX - .04) * g, 1.45, z, .06, 1.7, 3.6, B['baja']); box((OX - .08) * g, 1.45, z, .02, 1.5, 3.4, mat(f'papaniklan{i}', c, emit=1.1)); [box((OX - .1) * g, 1.45 + a, z + b, .01, h, w, mat(f'isi{(i + j) % 5}', [(1, 1, 1), (.05, .08, .2), (.95, .8, .2), (.9, .2, .15), (.3, .6, .9)][(i + j) % 5], emit=1)) for j, (a, b, h, w) in enumerate([(.3, -.7, .5, 1.6), (-.25, -.6, .12, 1.3), (-.45, -.8, .08, .9), (-.05, 1.0, 1.1, .9)])]
def psd(z0, z1, B, pintu): # pintu tepi peron setinggi penuh
    m, L = (z0 + z1) / 2, z1 - z0
    for g in (-1, 1):
        box(g * PX, 2.85, m, .34, .9, L, B['putih'], skip='fk'); box(g * (PX - .175), 2.5, m, .012, .16, L, B['biru'], skip='fk'); box(g * PX, .05, m, .16, .1, L, B['baja'], skip='fk')
        J = sorted({z0, z1} | {d + s * .98 for d in pintu for s in (-1, 1)})
        for z in J: box(g * PX, 1.2, z, .15, 2.4, .09, B['baja'])
        for d in pintu:
            box(g * (PX - .18), 2.95, d, .02, .34, 1.7, mat('petarute', (.75, .82, .95), emit=.9)); box(g * (PX - .195), 2.95, d, .01, .03, 1.5, B['biru']); [box(g * (PX - .2), 2.95, d - .7 + .117 * i, .012, .07, .05, B['putih']) for i in range(13)]; box(g * (PX - .19), 2.68, d, .03, .05, .5, mat('lampupintu', (1, .55, .1), emit=2))
            box(g * (PX - .3), .003, d, .5, .006, 1.9, mat('garismasuk', (.85, .86, .86), .5))
            for q in (-1, 1): # daun: rangka saja, kacanya terpisah
                G = (g, q, 1.4); f = lambda a, b, y_, y2: box(g * (PX - .05), (y_ + y2) / 2, d + q * (a + b) / 2, .045, y2 - y_, b - a, B['baja'], G); f(0, .06, .1, 2.38); f(.88, .94, .1, 2.38); f(.06, .88, .1, .22); f(.06, .88, 2.28, 2.38); f(.06, .88, 1.02, 1.07)
                quad([(g * (PX - .05), .22, d + q * .06), (g * (PX - .05), .22, d + q * .88), (g * (PX - .05), 2.28, d + q * .88), (g * (PX - .05), 2.28, d + q * .06)], None, G, nama='kc_peron')
        K = [(a, b) for a, b in zip(J, J[1:]) if not any(a < d < b for d in pintu)]
        for a, b in K: quad([(g * PX, .1, a), (g * PX, .1, b), (g * PX, 2.4, b), (g * PX, 2.4, a)], None, nama='kc_peron' if pintu else 'kc_ujung'); box(g * PX, 1.05, (a + b) / 2, .05, .05, b - a, B['baja'], skip='fk')
def peron():
    B = bahan(); z0, z1 = -10, 10; quad([(-PX, 0, z0), (-PX, 0, z1), (PX, 0, z1), (PX, 0, z0)], B['lantai']); jalur(z0, z1, B); psd(z0, z1, B, [-7.1, -2.37, 2.37, 7.1])
    for g in (-1, 1): box(g * 4.45, .004, 0, .3, .008, 20, B['kuning'], skip='fkb')
    box(0, .004, 0, .3, .008, 20, B['kuning'], skip='fkb')
    # langit-langit: panel logam, alur utilitas gelap di tengah, empat garis lampu
    for g in (-1, 1): P = [(g * .5, 3.3, z0), (g * PX, 3.3, z0), (g * PX, 3.3, z1), (g * .5, 3.3, z1)]; quad(P if g > 0 else P[::-1], B['plafon']); quad([(g * .5, 3.3, z0), (g * .5, 3.3, z1), (g * .5, 3.75, z1), (g * .5, 3.75, z0)][::g], B['gelap'])
    quad([(-.5, 3.75, z0), (.5, 3.75, z0), (.5, 3.75, z1), (-.5, 3.75, z1)], B['gelap']); [cyl((x, 3.6, z0), (x, 3.6, z1), .05, B['baja'], 8) for x in (-.25, .1)]
    for x in (-3.6, -1.7, 1.7, 3.6):
        for z in np.arange(-8.75, 10, 2.5): box(x, 3.29, z, .13, .03, 2.3, B['led'])
        lampu(x, 3.25, 0, .13, 19.5, 95)
    for g in (-1, 1):
        for z in (-5, 5): # kolom berlapis panel dengan pita biru dan papan iklan menyala
            cyl((g * 2.65, 0, z), (g * 2.65, 3.3, z), .46, B['putih'], 28); cyl((g * 2.65, 0, z), (g * 2.65, .16, z), .48, B['baja'], 28); cyl((g * 2.65, 2.62, z), (g * 2.65, 2.8, z), .467, B['biru'], 28); cyl((g * 2.65, 1.62, z), (g * 2.65, 1.63, z), .466, B['gelap'], 28)
        for z in (-8.6, 8.6): cyl((g * .9, 3.3, z), (g * .9, 3.2, z), .09, B['gelap'], 14, True) # CCTV
    for z in (-7.4, 7.4): # bangku baja dua sisi
        box(0, .44, z, 1.0, .05, 1.9, B['baja']); box(0, .75, z, .06, .4, 1.9, B['baja']); [box(0, .21, z + s * .75, .8, .42, .07, B['gelap']) for s in (-1, 1)]; [box(s * .27, .56, z + t * .32, .42, .2, .025, B['gelap']) for s in (-1, 1) for t in (-2, -1, 0, 1, 2)]
    for g in (-1, 1): box(g * .34, .42, 3.4, .34, .84, .34, B['baja']); box(g * .34, .845, 3.4, .2, .01, .2, B['gelap']); box(g * .34, .5, 3.4 - .175, .2, .16, .01, [B['biru'], mat('hijau', (.03, .3, .08), .4)][g > 0]) # tempat sampah
    box(0, 1.05, -3.3, .9, 2.1, .16, B['gelap']); [box(0, 1.2, -3.3 + s * .085, .8, 1.5, .01, mat('petakota', (.8, .84, .88), emit=.8)) for s in (-1, 1)]; [box(-.3 + .1 * i, .75 + .13 * ((i * 5) % 7), -3.3 + s * .093, .05, .26, .006, mat(f'isi{i % 5}', (1, 1, 1), emit=1)) for i in range(7) for s in (-1, 1)] # papan peta
    panggang('peron', 4096, 72, ulang=20, terang=.9)
def ujung():
    B = bahan(); Z = 18; jalur(0, Z, B, False); psd(0, 2, B, []); m30 = math.tan(math.radians(30)); y1, za = 5.6, 4.0; zb = za + y1 / m30
    quad([(-PX, 0, 0), (-PX, 0, za + .6), (PX, 0, za + .6), (PX, 0, 0)], B['lantai']); box(0, .004, 1.6, .3, .008, 3.2, B['kuning'], skip='fkb')
    for g in (-1, 1): # dinding samping peron setelah pintu tepi, dan dinding ruang eskalator
        P = [(g * PX, 0, 2), (g * PX, 0, Z), (g * PX, 9, Z), (g * PX, 9, 2)]; quad(P if g > 0 else P[::-1], B['panel']); box(g * (PX - .02), 2.5, (2 + Z) / 2, .03, .16, Z - 2, B['biru'], skip='fk'); P = [(g * .5, 3.3, 0), (g * PX, 3.3, 0), (g * PX, 3.3, za - .6), (g * .5, 3.3, za - .6)]; quad(P if g > 0 else P[::-1], B['plafon']); [box(g * x, 3.29, 1.7, .13, .03, 3.2, B['led']) for x in (1.7, 3.6)]
        lampu(g * 2.6, 3.24, 1.7, 2.2, 3, 55)
    quad([(-.5, 3.3, 0), (.5, 3.3, 0), (.5, 3.3, za - .6), (-.5, 3.3, za - .6)], B['gelap']); quad([(-PX, 3.3, za - .6), (PX, 3.3, za - .6), (PX, 9, za - .6), (-PX, 9, za - .6)], B['panel']); quad([(-PX, 9, za - .6), (PX, 9, za - .6), (PX, 9, Z), (-PX, 9, Z)], B['plafon'])
    quad([(-PX, y1, zb), (-PX, y1, Z), (PX, y1, Z), (PX, y1, zb)], B['lantai']); quad([(-PX, y1, Z), (PX, y1, Z), (PX, 9, Z), (-PX, 9, Z)][::-1], B['panel']); box(0, 7.2, Z - .05, 6, 2.6, .06, mat('terangkeluar', (.95, .97, 1), emit=2.2))
    for x in (-3, 0, 3): box(x, 8.98, (za + Z) / 2, .14, .03, 12, B['led']); lampu(x, 8.9, (za + Z) / 2, .14, 12, 150)
    miring = lambda x0, x1, dy, m: quad([(x0, dy, za), (x0, y1 + dy, zb), (x1, y1 + dy, zb), (x1, dy, za)], m) # eskalator di kiri dan kanan, tangga biasa di tengah
    for x in (-2.7, -1.45, 1.45, 2.7): quad([(x - .56, -.2, za), (x - .56, y1 - .2, zb), (x + .56, y1 - .2, zb), (x + .56, -.2, za)], B['gelap']) # palung eskalator; anak tangganya bergerak, dibuat bawah.js
    for i in range(34): h = y1 * (i + 1) / 34; z = za + (zb - za) * i / 34; quad([(-.85, h - y1 / 34, z), (.85, h - y1 / 34, z), (.85, h, z), (-.85, h, z)][::-1], B['putih']); quad([(-.85, h, z), (-.85, h, z + (zb - za) / 34), (.85, h, z + (zb - za) / 34), (.85, h, z)], B['lantai'])
    for x in (-3.28, -2.07, -.9, .9, 2.07, 3.28): # pagar kaca eskalator: sisi baja, pegangan hitam
        P = lambda a, b: [(x, a, za - .7), (x, a, za), (x, y1 + a, zb), (x, y1 + a, zb + .7), (x, y1 + b, zb + .7), (x, y1 + b, zb), (x, b, za), (x, b, za - .7)]; quad(P(-.1, .28), B['baja']); quad(P(-.1, .28)[::-1], B['baja']); cyl((x, .98, za - .7), (x, .98, za), .035, B['gelap'], 8); cyl((x, .98, za), (x, y1 + .98, zb), .035, B['gelap'], 8); cyl((x, y1 + .98, zb), (x, y1 + .98, zb + .7), .035, B['gelap'], 8); quad(P(.28, .95), None, nama='kc_ujung')
    for g in (-1, 1): quad([(g * 3.28, 0, za + .6), (g * PX, 0, za + .6), (g * PX, 1.1, za + .6), (g * 3.28, 1.1, za + .6)][::-g], B['panel']); quad([(g * 3.28, 0, za), (g * 3.28, 0, zb), (g * 3.28, y1, zb)][::g], B['panel']); quad([(g * 3.28, 1.1, za + .6), (g * PX, 1.1, za + .6), (g * PX, y1, zb), (g * 3.28, y1, zb)][::-g], B['panel'])
    # muka terowongan: dinding ujung berlubang bundar
    N = 40; rr, cy = 2.95, RY + 1.75
    for g in (-1, 1):
        def tepi(t): c, s = math.cos(t), math.sin(t); k = min(3.4 / abs(c) if abs(c) > 1e-6 else 9, 3.6 / abs(s) if abs(s) > 1e-6 else 9); return (g * TX + c * k, cy + s * k, Z)
        for i in range(N): a, b = math.tau * i / N, math.tau * (i + 1) / N; c = lambda t: (g * TX + rr * math.cos(t), cy + rr * math.sin(t), Z); quad([c(b), tepi(b), tepi(a), c(a)], B['beton'])
    panggang('ujung', 2048, 128, terang=.9)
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

KERJA = {**{f'{k}_{u}': (lambda k=k, u=u: gerbong(k, u == 'ujung')) for k in SPEC for u in ('tengah', 'ujung')}, 'peron': peron, 'ujung': ujung, 'terowongan': terowongan}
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
