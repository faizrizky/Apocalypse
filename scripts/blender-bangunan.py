# Bangunan dan perlengkapan jalan dari model CC BY (lihat CREDITS.md): digabung per bahan, diringankan, tekstur dikecilkan, jadi satu GLB per benda.
# pakai: Blender -b --factory-startup -P scripts/blender-bangunan.py -- <folder glb> <folder hasil> <nama> [nama...]
import bpy, bmesh, sys, math, re
import numpy as np
from mathutils import Matrix, Vector
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, NAMES = A[0], A[1], A[2:]
# file, ukuran nyata (m) sepanjang sumbu ('x','y','z'), putar (derajat, supaya muka menghadap -Y), segitiga, tekstur (px), buang bahan
V = {
 'halte': ('7277dc7b', ('x', 62), 0, 7000, 256, ''),
 'thepeak': ('99f42491', ('z', 218), 0, 8000, 1024, ''),
  'gbk': ('90ae9f43', ('x', 330), 0, 26000, 512, ''), 'akuatik': ('8a4205bd', ('y', 185), 0, 18000, 256, ''), 'istana': ('0af236c5', ('y', 78), 0, 42000, 256, ''),
  'dpr': ('51ebd65d', ('x', 150), 0, 16000, 512, ''), 'fatahillah': ('85e1f061', ('x', 104), 0, 48000, 256, ''), 'museumbi': ('f5316f33', ('y', 108), 0, 16000, 512, ''),
}
for name in NAMES:
    f, (ax, size), rot, tris, px, drop = V[name]
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{SRC}/{f}.glb'); sc = bpy.context.scene; ms = [o for o in sc.objects if o.type == 'MESH' and len(o.data.polygons)]
    for o in ms:
        m = o.matrix_world.copy(); o.data = o.data.copy(); o.parent = None; o.data.transform(m); o.matrix_world = Matrix(); o.modifiers.clear()
        if m.determinant() < 0: o.data.flip_normals()
        if len(o.data.uv_layers): o.data.uv_layers[0].name = 'UVMap'
    for o in list(sc.objects):
        if o not in ms: bpy.data.objects.remove(o)
    with bpy.context.temp_override(active_object=ms[0], selected_objects=ms, selected_editable_objects=ms, object=ms[0]): bpy.ops.object.join()
    ob = ms[0]; me = ob.data; me.transform(Matrix.Rotation(math.radians(rot), 4, 'Z')); co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); lo, hi = co.min(0), co.max(0); s = size / (hi - lo)['xyz'.index(ax)]
    base = co[:, 2] < lo[2] + (hi[2] - lo[2]) * .02; c = (lo + hi) / 2
    if name in ('lampumerah', 'tianglampu'): c = co[base].mean(0) # titik tumpu di kaki tiang
    me.transform(Matrix.Scale(s, 4) @ Matrix.Translation(Vector((-c[0], -c[1], -lo[2]))))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002); bmesh.ops.triangulate(bm, faces=bm.faces); n0 = len(bm.faces)
    # bidang besar (atap, dinding) dilindungi; yang diringankan ornamen kecil yang padat, dan serpihan di bawah 30 cm dibuang
    seen, junk, halus = set(), [], set()
    for f0 in bm.faces if n0 > tris else []:
        if f0 in seen: continue
        isl, st = [], [f0]; seen.add(f0)
        while st:
            f1 = st.pop(); isl.append(f1)
            for e1 in f1.edges:
                for f2 in e1.link_faces:
                    if f2 not in seen: seen.add(f2); st.append(f2)
        vs = {v for f1 in isl for v in f1.verts}; D = math.dist([min(v.co[i] for v in vs) for i in range(3)], [max(v.co[i] for v in vs) for i in range(3)])
        if D < (.3 if size > 20 else .05): junk += isl
        elif len(isl) / D > 25: halus |= vs
    dl = bm.verts.layers.deform.verify(); [v[dl].__setitem__(0, 1.0 if v in halus else .02) for v in bm.verts]; ob.vertex_groups.new(name='halus')
    bmesh.ops.delete(bm, geom=junk, context='FACES'); n0 = len(bm.faces); bm.to_mesh(me); bm.free()
    if n0 > tris: # bidang datar disatukan dulu supaya sudut dan atap tidak rusak saat diringankan
        md = ob.modifiers.new('p', 'DECIMATE'); md.decimate_type = 'DISSOLVE'; md.angle_limit = .03; md.delimit = {'MATERIAL', 'UV'}; md = ob.modifiers.new('t', 'TRIANGULATE'); n1 = sum(len(p.vertices) - 2 for p in ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons); print('datar', name, n0, n1)
    if n0 > tris and n1 > tris: md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = tris / n1; md.vertex_group = 'halus'; md.use_collapse_triangulate = True
    # bahan bernama sama digabung, tekstur dikecilkan
    baru = {} # sebagian gambar asal gagal disimpan Blender: disalin dulu ke gambar baru
    for m in bpy.data.materials:
        for n in m.node_tree.nodes if m.node_tree else []:
            if n.type == 'TEX_IMAGE' and n.image and n.image.size[0]:
                a = n.image
                if a.name not in baru: b = baru[a.name] = bpy.data.images.new('b_' + a.name, *a.size, alpha=a.channels == 4); px_ = np.array(a.pixels[:], np.float32).reshape(-1, a.channels); q_ = np.ones((len(px_), 4), np.float32); q_[:, :min(4, a.channels)] = px_[:, :4] if a.channels > 2 else px_[:, :1]; b.pixels = q_.reshape(-1).tolist(); b.pack()
                n.image = baru[a.name]
    for im in bpy.data.images:
        if im.size[0] > px or im.size[1] > px: k = px / max(im.size); im.scale(max(4, int(im.size[0] * k)), max(4, int(im.size[1] * k)))
    for m in bpy.data.materials:
        m.use_backface_culling = False
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None
        if b:
            for i in ('Metallic', 'Roughness', 'Normal'): [m.node_tree.links.remove(l) for l in list(b.inputs[i].links)]
            glass = re.search('glass|kaca', m.name, re.I) or b.inputs['Alpha'].default_value < .8; b.inputs['Metallic'].default_value = .5 if glass else 0; b.inputs['Roughness'].default_value = .12 if glass else .8
            c = b.inputs['Base Color']; c.default_value = [min(v, .72) for v in c.default_value[:3]] + [1]
            if glass and not b.inputs['Base Color'].is_linked: b.inputs['Base Color'].default_value = (.08, .12, .15, 1); b.inputs['Alpha'].default_value = 1
    ob.name = name; ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', use_selection=True, export_apply=True, export_image_format='WEBP', export_image_quality=78, export_tangents=False, export_normals=False, export_animations=False)
    import os; print('JADI', name, [round(float(v), 1) for v in (hi - lo) * s], n0, '->', min(tris, n0), len(me.materials), 'bahan', round(os.path.getsize(f'{OUT}/{name}.glb') / 1e3), 'KB', flush=True)
