# Poles bangunan terkenal: rusuk panjang dibagi, bayangan sudut (AO) dipanggang ke warna titik, jendela yang tertutup dinding diberi daun jendela.
# Blender -b --factory-startup -P scripts/blender-poles.py -- <folder glb asal> <folder keluaran> <nama> [nama...]
import bpy, bmesh, sys, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SRC, OUT, *NAMA = sys.argv[sys.argv.index('--') + 1:]
JENDELA = { 'fatahillah': (1.1, 1.6, 1.6, 2.1, (.035, .085, .055), 1), 'museumbi': (1.7, 2.1, 3.4, 4.0, (.03, .035, .04), 0) } # lebar min-maks, tinggi min-maks, warna, berkisi
RUSUK = dict(gbk=11, dpr=6, akuatik=9, thepeak=14, istana=4).get
for nama in NAMA:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{SRC}/{nama}.glb'); O = [o for o in bpy.data.objects if o.type == 'MESH']; sc = bpy.context.scene
    for o in O: m = o.matrix_world.copy(); o.data = o.data.copy(); o.parent = None; o.data.transform(m); o.matrix_world.identity()
    if nama in JENDELA:
        a, b, c, d, warna, kisi = JENDELA[nama]; bm = bmesh.new(); milik = bm.faces.layers.int.new('milik'); bening = []
        for o in O: n0, k0 = len(bm.faces), len(bening); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); [f.__setitem__(milik, k0 + p.material_index) for f, p in zip(bm.faces[n0:], o.data.polygons)]; bening += [any(k in m.name for k in ('Glass', 'material_20', 'Color_009')) for m in o.data.materials]
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.004); bm.faces.ensure_lookup_table(); T = BVHTree.FromBMesh(bm); lihat, V, F, pusat, calon = set(), [], [], [], []
        for f0 in bm.faces:
            if f0 in lihat: continue
            st, isl = [f0], []; lihat.add(f0)
            while st:
                g = st.pop(); isl.append(g)
                for e in g.edges:
                    for h in e.link_faces:
                        if h not in lihat: lihat.add(h); st.append(h)
            P = np.array([v.co for g in isl for v in g.verts]); s = np.ptp(P, 0); q = 0 if s[0] < s[1] else 1; w = s[1 - q]; tengah = (P.max(0) + P.min(0)) / 2
            if not (a < w < b and c < s[2] < d and s[q] < .9): continue
            calon.append(1); n = Vector((1, 0, 0)) if q == 0 else Vector((0, 1, 0)); u = Vector((0, 1, 0)) if q == 0 else Vector((1, 0, 0))
            for t in (-1, 1):
                kena = [T.ray_cast(Vector(tengah) + u * dx * w + Vector((0, 0, dz * s[2])) + n * t * 1.2, -n * t, 1.6) for dx, dz in ((0, .02), (.18, .2), (-.18, -.2))]
                if any(k[0] is None or bening[bm.faces[k[2]][milik]] for k in kena) or max(abs((k[0] - kena[0][0]).dot(n)) for k in kena) > .4: continue
                o_ = Vector(tengah); o_[q] = max((k[0] for k in kena), key=lambda p: p.dot(n) * t)[q]
                if any((o_ - p).length < .6 for p in pusat): continue
                pusat.append(o_); W, H = w * .46, s[2] * .47
                def kotak(x0, x1, z0, z1, y0, y1, k): i = len(V); V.extend([tuple(o_ + u * x + n * t * y + Vector((0, 0, z))) for y in (y0, y1) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]); F.extend([(tuple(i + j for j in g), k) for g in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))])
                kotak(-W - .09, W + .09, -H - .09, H + .09, -.02, .03, 'kusen'); kotak(-W - .16, W + .16, -H - .2, -H - .08, -.02, .12, 'kusen')
                for x0, x1 in ((-W, -.012), (.012, W)):
                    kotak(x0, x1, -H, H, .02, .055, 'daun')
                    for k in range(7 if kisi else 0): z = -H + .12 + k * (2 * H - .24) / 7; i = len(V); V.extend([tuple(o_ + u * x + n * t * y + Vector((0, 0, zz))) for x, y, zz in ((x0 + .07, .085, z), (x1 - .07, .085, z), (x1 - .07, .056, z + (2 * H - .24) / 7), (x0 + .07, .056, z + (2 * H - .24) / 7))]); F.append(((i, i + 1, i + 2, i + 3), 'daun'))
                    if not kisi: [kotak(x0, x1, z - .03, z + .03, .05, .07, 'kusen') for z in (-H * .34, H * .34)]
        print('JENDELA', nama, len(pusat), len(calon)); bm.free()
        for k, w_ in (('daun', warna), ('kusen', (.75, .73, .68))):
            G = [f for f, j in F if j == k]; 
            if not G: continue
            me = bpy.data.meshes.new(k); me.from_pydata(V, [], G); m = bpy.data.materials.new(('Kayu_' if kisi or k == 'kusen' else 'Glass_') + k); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*w_, 1); m.use_backface_culling = False; me.materials.append(m); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(k, me); sc.collection.objects.link(o); O.append(o)
    PJ = RUSUK(nama, 3)
    for o in O:
        me = o.data; bm = bmesh.new(); bm.from_mesh(me)
        for _ in range(7):
            E = [e for e in bm.edges if e.calc_length() > PJ]
            if not E or len(bm.faces) > 60000: break
            bmesh.ops.subdivide_edges(bm, edges=E, cuts=1)
        bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
        for c in list(me.color_attributes): me.color_attributes.remove(c)
        me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = me.color_attributes['Color']
        if not me.materials: me.materials.append(bpy.data.materials.new('polos'))
    bpy.ops.mesh.primitive_plane_add(size=900, location=(0, 0, -.02)); alas = bpy.context.object; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 12; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = dict(gbk=14, dpr=10, akuatik=10, thepeak=12).get(nama, 5)
    for o in O:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; me = o.data; A = [] # model bersisi dua dan arah mukanya campur: panggang kedua sisi, pakai yang lebih terang
        for sisi in (0, 1):
            if sisi: me.flip_normals()
            bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
            if sisi: me.flip_normals()
            C = np.empty(len(me.loops) * 4, np.float32); me.color_attributes['Color'].data.foreach_get('color', C); A.append(C[::4].copy())
        a = np.maximum(np.maximum(*A), .16); me.color_attributes['Color'].data.foreach_set('color', np.stack([a, a, a, np.ones_like(a)], 1).reshape(-1))
    bpy.data.objects.remove(alas); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O]
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{nama}.glb', export_format='GLB', use_selection=True, export_image_format='WEBP', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_yup=True, export_normals=False); print('POLES', nama, sum(len(o.data.polygons) for o in O), flush=True)
