# Benda jalan dari model pindaian Poly Haven (CC0): bagiannya dirakit, diringankan, diskalakan ke ukuran model lama, lalu disimpan sebagai assets/city/kota/<nama>.glb.gz bertekstur webp.
# blender -b --factory-startup -P scripts/blender-foto.py -- <folder berisi <model>/<model>.gltf> assets/city/kota [nama ...]
import bpy, sys, os, gzip, tempfile, math
from mathutils import Matrix, Vector
A = sys.argv[sys.argv.index('--') + 1:]; SUMBER, KELUAR, PILIH = A[0], A[1], A[2:]
# nama: (model, bagian yang dipakai atau None = semua, segitiga sasaran, ukuran jadi (lebar x, tinggi, dalam z) dalam m, piksel warna, piksel normal dan ARM)
DAFTAR = {
    'tm_pot': ('planter_pot_clay', None, 900, (.88, .74, .88), 1024, 512),
    'jl_bangku': ('modular_street_seating', ['legs_single', 'crossbar', 'back_support_r', 'back_support_l', 'arm_rest_01', 'seat', 'seat_back'], 2600, (1.75, None, None), 512, 512),
    'jl_separator': ('concrete_road_barrier', None, 420, (1.96, .46, .44), 1024, 512),
    'jl_kabinet': ('utility_box_02', None, 1500, (1.02, 1.24, .48), 1024, 512),
    'jl_kabinet2': ('utility_box_01', None, 1200, (.62, 1.34, .5), 1024, 512),
    'jl_hidran': ('fire_hydrant', ['fire_hydrant', 'fire_hydrant_cap_01', 'fire_hydrant_cap_02', 'fire_hydrant_cap_03'], 2400, (None, .86, None), 512, 512),
    'jl_kantong': ('trashbag', None, 900, (None, .58, None), 512, 512),
    'jl_kursi': ('plastic_monobloc_chair_01', None, 1300, (None, .84, None), 512, 512),
    'jl_krat': ('plastic_crate_02', None, 1500, (.5, .27, .38), 512, 512),
}
for nama, (model, bagian, segitiga, ukuran, pw, pn) in DAFTAR.items():
    if PILIH and nama not in PILIH: continue
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(SUMBER, model, model + '.gltf'))
    O = [o for o in bpy.data.objects if o.type == 'MESH']; pakai = [o for o in O if bagian is None or o.name in bagian]; assert pakai and (bagian is None or len(pakai) == len(bagian)), (nama, [o.name for o in O])
    for o in pakai: M = o.matrix_world.copy(); o.parent = None; o.data = o.data.copy(); o.data.transform(M); o.matrix_world = Matrix()
    for o in [o for o in bpy.data.objects if o not in pakai]: bpy.data.objects.remove(o)
    if nama == 'jl_bangku': # kitnya dijajarkan terpisah: ujung kiri dirapatkan ke papan dan dicerminkan jadi ujung kanan
        tengah = -1.16; geser = {'legs_single': .21, 'arm_rest_01': .21, 'back_support_r': .08, 'back_support_l': -.08}
        for o in list(pakai):
            if o.name in geser: o.data.transform(Matrix.Translation((geser[o.name], 0, 0)))
            if geser.get(o.name) == .21: c = o.copy(); c.data = o.data.copy(); c.data.transform(Matrix.Translation((2 * tengah, 0, 0)) @ Matrix.Diagonal((-1, 1, 1, 1))); c.data.flip_normals(); bpy.context.collection.objects.link(c); pakai.append(c)
    P = [v.co for o in pakai for v in o.data.vertices]; lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]) # Blender: z ke atas, muka ke -y
    L, D, T = hi - lo; s = [ukuran[0] / L if ukuran[0] else None, ukuran[2] / D if ukuran[2] else None, ukuran[1] / T if ukuran[1] else None]; satu = s[2] or (1 if nama == 'jl_bangku' else s[0]); s = [v or satu for v in s]
    F = Matrix.Diagonal((*s, 1)) @ Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)); kel = {}
    for o in pakai: o.data.transform(F); kel.setdefault(o.data.materials[0].name, []).append(o)
    total = sum(len(p.vertices) - 2 for o in pakai for p in o.data.polygons); jadi = []
    for i, (mt, l) in enumerate(kel.items()):
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active = l[0]
        if len(l) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0002); bpy.ops.object.mode_set(mode='OBJECT')
        if total > segitiga: d = o.modifiers.new('ringan', 'DECIMATE'); d.ratio = segitiga / total; d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='ringan')
        o.name = f'{nama}__foto{i}'; jadi.append(o)
    for im in bpy.data.images:
        if not im.size[0]: continue
        n = pw if 'diff' in im.name else pn
        if im.size[0] > n: im.scale(n, n)
    if nama == 'jl_separator': # modelnya memanjang di x, sedangkan tepi.js memasangnya memanjang di z (searah jalan)
        for o in jadi: o.data.transform(Matrix.Rotation(math.pi / 2, 4, 'Z'))
    f = os.path.join(tempfile.gettempdir(), nama + '.glb'); bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_image_format='WEBP', export_image_quality=80, export_tangents=False, export_animations=False, export_yup=True)
    b = open(f, 'rb').read(); g = gzip.compress(b, 9); open(os.path.join(KELUAR, nama + '.glb.gz'), 'wb').write(g); os.remove(f)
    print('JADI', nama, 'segitiga', sum(len(p.vertices) - 2 for o in jadi for p in o.data.polygons), 'dari', total, 'bahan', len(jadi), 'KB', len(g) // 1024)
