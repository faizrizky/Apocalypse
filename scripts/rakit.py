# Alat bersama untuk bangunan buatan sendiri: merakit bidang per bahan, memanggang AO ke warna titik, lalu mengekspor GLB. Meter, z ke atas. Dipakai blender-monumen.py dan blender-stasiun-luar.py.
import bpy, bmesh, math, numpy as np
from mathutils import Vector
TAU = math.tau

def tulis(R, teks, o, sx, n, tinggi, tebal, m, lebar=None, fon='Georgia Bold'): # huruf timbul, tengah bawahnya di o; tinggi = huruf besar
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = teks; cu.font = bpy.data.fonts.load(f'/System/Library/Fonts/Supplemental/{fon}.ttf'); cu.resolution_u = 2; cu.extrude = 1; q = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(q); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(q)
    V = np.array([v.co for v in me.vertices]); k = tinggi / np.ptp(V[:, 1]); V[:, 0] -= (V[:, 0].min() + V[:, 0].max()) / 2; V[:, 1] -= V[:, 1].min(); V[:, 0] *= lebar / np.ptp(V[:, 0]) / k if lebar else 1; o, sx, n = map(np.asarray, (o, sx, n)); W = o + V[:, :1] * k * sx + V[:, 1:2] * k * np.array((0, 0, 1)) + (V[:, 2:3] + 1) / 2 * tebal * n; R.tambah(W, [tuple(p.vertices) for p in me.polygons], m)

class Rakit:
    def __init__(s): s.b = {}; s.searah = set(); s.papan = [] # papan: (4 titik, 4 uv) dari atlas rambu
    def tambah(s, V, F, m, halus=False): B = s.b.setdefault((m, halus), [[], []]); o = len(B[0]); B[0] += [tuple(map(float, v)) for v in V]; B[1] += [tuple(i + o for i in f) for f in F]
    def loft(s, R, m, atas=True, bawah=False, halus=False): # tumpukan cincin titik
        n = len(R[0]); V = [p for r in R for p in r]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(R) - 1) for j in range(n)]
        if atas: F.append(tuple((len(R) - 1) * n + j for j in range(n)))
        if bawah: F.append(tuple(reversed(range(n))))
        s.tambah(V, F, m, halus)
    def kotak(s, x, y, z, w, d, h, m, rz=0): c, q = math.cos(rz), math.sin(rz); P = [(x + a * w / 2 * c - b * d / 2 * q, y + a * w / 2 * q + b * d / 2 * c) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; s.loft([[(*p, z) for p in P], [(*p, z + h) for p in P]], m, bawah=True)
    def putar(s, prof, m, n=32, x=0, y=0, halus=True, atas=True): s.loft([[(x + r * math.cos(j / n * TAU), y + r * math.sin(j / n * TAU), z) for j in range(n)] for r, z in prof], m, atas, False, halus)
    def balok(s, p, q, r, m, n=4): # batang lurus
        p, q = Vector(p), Vector(q); d = (q - p).normalized(); u = d.cross(Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((1, 0, 0))).normalized(); v = d.cross(u); s.loft([[tuple(c + u * math.cos(a) * r + v * math.sin(a) * r) for a in [(j + .5) / n * TAU for j in range(n)]] for c in (p, q)], m, True, True)
    def tempel(s, P, o, sx, n, t0, t1, m, lubang=None): # poligon 2D (u, z) menempel di dinding: o asal, sx arah mendatar, n arah keluar
        o, sx, n = Vector(o), Vector(sx), Vector(n); A = lambda q, t: tuple(o + sx * q[0] + Vector((0, 0, q[1])) + n * t); k = len(P)
        if lubang: V = [A(p, t1) for p in P] + [A(p, t1) for p in lubang] + [A(p, t0) for p in P] + [A(p, t0) for p in lubang]; F = [(j, (j + 1) % k, k + (j + 1) % k, k + j) for j in range(k)] + [(j, 2 * k + j, 2 * k + (j + 1) % k, (j + 1) % k) for j in range(k)] + [(k + j, k + (j + 1) % k, 3 * k + (j + 1) % k, 3 * k + j) for j in range(k)]
        else: V = [A(p, t1) for p in P] + [A(p, t0) for p in P]; F = [tuple(range(k))] + [(j, k + j, k + (j + 1) % k, (j + 1) % k) for j in range(k)]
        s.tambah(V, F, m)
def persegi(h, z, c=.16, sisi=1): # bujur sangkar bersudut tumpul, setengah lebar h
    k = h * (1 - c); P = [(-k, -h), (k, -h), (h, -k), (h, k), (k, h), (-k, h), (-h, k), (-h, -k)]; return [(x, y, z) for x, y in P]
def ekspor(R, NAMA, OUT, PJ=2.5, jarak=4, belah=('marmer', 'granit', 'batu', 'granit_gelap', 'atap_hijau'), tanah=True, dalam=None, ulang=0): # PJ: rusuk terpanjang bahan di daftar belah, supaya AO terekam; tanah: alas ikut menggelapkan kaki bangunan; dalam: {bahan: rusuk} bangunan berisi, warna titik = (AO, cahaya lampu ruangan / 2, langit yang terlihat); ulang: jarak salinan tetangga di sumbu y, supaya cahaya petak menyambung
    dalam_ = dalam or {}
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    jadi = []; K = 3.0 # rusuk terpanjang supaya AO terekam; ukuran ubin tekstur (m)
    for (m, halus), (V, F) in R.b.items():
        me = bpy.data.meshes.new(m); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        for _ in range(6):
            E = [e for e in bm.edges if e.calc_length() > dalam_.get(m, PJ) and (m in belah or m in dalam_)]
            if not E: break
            bmesh.ops.subdivide_edges(bm, edges=E, cuts=1, use_grid_fill=True)
        if (m, halus) not in R.searah: bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]) # searah: kulit terbuka yang arah mukanya sudah ditentukan pembuatnya
        bmesh.ops.triangulate(bm, faces=bm.faces[:]); uv = bm.loops.layers.uv.new('UVMap')
        for f in bm.faces:
            n = f.normal; a = max(range(3), key=lambda i: abs(n[i])); f.smooth = halus
            for l in f.loops: c = l.vert.co; l[uv].uv = ((c.x, c.y) if a == 2 else (c.y, c.z) if a == 0 else (c.x, c.z)); l[uv].uv = l[uv].uv / K
        bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(f'{NAMA}__{m}' + ('_h' if halus else ''), me); bpy.context.scene.collection.objects.link(o); me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = me.color_attributes['Color']; me.materials.append(bpy.data.materials.new('m')); jadi.append(o)
    if R.papan: # rambu: satu mesh, uv langsung ke atlas
        me = bpy.data.meshes.new('rambu'); me.from_pydata([p for P, _ in R.papan for p in P], [], [tuple(range(i * 4, i * 4 + 4)) for i in range(len(R.papan))]); uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', [c for _, U in R.papan for q in U for c in q]); rambu = bpy.data.objects.new(f'{NAMA}__rambu_d', me); bpy.context.scene.collection.objects.link(rambu); me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); me.color_attributes['Color'].data.foreach_set('color', [1.0] * (16 * len(R.papan))); me.color_attributes.active_color = me.color_attributes['Color']; me.materials.append(bpy.data.materials.new('m'))
    else: rambu = None
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -.01 if tanah else -99)); alas = bpy.context.object
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = jarak; sc.render.bake.target = 'VERTEX_COLORS'
    if dalam is not None:
        sc.cycles.max_bounces = 4; sc.cycles.sample_clamp_indirect = 3; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0; jenis = lambda o: o.name.split('__')[1]
        for o in jadi:
            m = o.data.materials[0]; m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.62, .6, .57, 1); b.inputs['Roughness'].default_value = 1
            if jenis(o).startswith(('lampu_putih', 'lampu_hangat', 'maya_lampu')): b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = 14
        if ulang: kopi = [o.copy() for o in jadi for _ in (0, 1)]; [(setattr(c.location, 'y', (-1) ** i * ulang), sc.collection.objects.link(c)) for i, c in enumerate(kopi)]
    kacanya = [o for o in sc.objects if o.type == 'MESH' and '__kaca' in o.name]; bagian = []; QQ = []
    for o in jadi: # AO direkam di salinan yang tiap mukanya disusutkan 12% dan diangkat 3 cm: titik sudut asli sering terkubur di sambungan antar-bagian dan hasilnya hitam
        me = o.data; n = len(me.loops); lv = np.empty(n, np.int64); me.loops.foreach_get('vertex_index', lv); lf = np.repeat(np.arange(len(me.polygons)), 3); P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); N = np.empty(len(me.polygons) * 3); me.polygons.foreach_get('normal', N); N = N.reshape(-1, 3)
        Q = P[lv]; T = Q.reshape(-1, 3, 3).mean(1)[lf]; QQ.append(Q * .88 + T * .12 + N[lf] * .03); bagian.append((o, lv, lf, N))
    # semua salinan dipanggang sekaligus dalam satu mesh (jauh lebih cepat daripada per bahan); salinan itu sendiri tidak menghalangi sinar
    QQ = np.concatenate(QQ); n = len(QQ); m2 = bpy.data.meshes.new('ao'); m2.from_pydata(QQ.tolist(), [], np.arange(n).reshape(-1, 3).tolist()); m2.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); m2.color_attributes.active_color = m2.color_attributes['Color']; ab = bpy.data.materials.new('abu'); ab.use_nodes = True; ab.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.62, .6, .57, 1); ab.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; m2.materials.append(ab)
    o2 = bpy.data.objects.new('ao', m2); sc.collection.objects.link(o2); o2.visible_diffuse = o2.visible_glossy = o2.visible_transmission = o2.visible_shadow = False; bpy.ops.object.select_all(action='DESELECT'); o2.select_set(True); bpy.context.view_layer.objects.active = o2
    def panggang(spp, **k): sc.cycles.samples = spp; bpy.ops.object.bake(target='VERTEX_COLORS', **k); C = np.empty(n * 4, np.float32); m2.color_attributes['Color'].data.foreach_get('color', C); return C[::4].astype(float)
    A = panggang(24, type='AO')
    if dalam is not None: # langit yang terlihat (kaca dianggap bening) dan cahaya lampu; pantulannya ikut
        [setattr(q, 'hide_render', True) for q in kacanya]; w.light_settings.distance = 0; LG = panggang(24, type='AO'); LM = panggang(96, type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    bpy.data.objects.remove(o2); i0 = 0
    for o, lv, lf, N in bagian:
        i1 = i0 + len(lv); a = A[i0:i1]
        kunci = lv if o.name.endswith('_h') else np.unique(np.column_stack([lv, (N[lf] * 20).round().astype(int)]), axis=0, return_inverse=True)[1].ravel(); ok = a > .06; j = np.bincount(kunci, ok); r = np.bincount(kunci, a * ok) / np.maximum(1, j); a = r[kunci]; ok = j[kunci] > 0 # sudut yang sama pada bidang yang sama: satu nilai
        jt = np.bincount(lf, ok); a = np.where(ok, a, np.where(jt[lf] > 0, np.bincount(lf, a * ok)[lf] / np.maximum(1, jt[lf]) * .9, .8)) # sudut yang tertutup benda lain mengikuti sudut terang di segitiganya
        if o.name.split('__')[1].startswith(('baja', 'besi', 'emas', 'kaca', 'lampu', 'layar')): a = np.maximum(a, .85)
        C = np.repeat(a, 4).astype(np.float32)
        if dalam is not None: rata = lambda x: (np.bincount(kunci, x * (jj := (x > .004))) / np.maximum(1, np.bincount(kunci, jj)))[kunci]; C[1::4] = np.clip(rata(LM[i0:i1]) / 2, 0, 1); C[2::4] = np.clip(rata(LG[i0:i1]), 0, 1)
        if '__plafon' in o.name: C[::4], C[1::4] = C[::4].mean(), C[1::4].mean() # lampu menempel di plafon: per titik hasilnya belang segitiga
        C[3::4] = 1; o.data.color_attributes['Color'].data.foreach_set('color', C); i0 = i1
    [bpy.data.objects.remove(c) for c in (kopi if dalam is not None and ulang else [])]; bpy.data.objects.remove(alas); maya = [o for o in jadi if '__maya' in o.name]; jadi = [o for o in jadi if o not in maya]; [bpy.data.objects.remove(o) for o in maya]; jadi += [rambu] if rambu else []; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in jadi]
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{NAMA}.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_yup=True)
    P = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in jadi]); print('MONUMEN', NAMA, 'segitiga', sum(len(o.data.polygons) for o in jadi), 'ukuran', P.min(0).round(1), P.max(0).round(1), flush=True)
