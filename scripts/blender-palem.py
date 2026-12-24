# Palem raja (Roystonea) buatan sendiri: batang bergelang, pelepah pembungkus hijau, 20 pelepah melengkung; juga potret 6 arah x 2 ketinggian untuk versi jauh. Tinggi model 1.
# python3 scripts/pack-pohon.py palem <kerja>; Blender -b --factory-startup -P scripts/blender-palem.py -- <kerja>
import bpy, math, sys, numpy as np
from mathutils import Vector, Matrix
K = sys.argv[sys.argv.index('--') + 1]; rng = np.random.default_rng(5); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def jaring(nama, V, UV, F, N=None):
    me = bpy.data.meshes.new(nama); me.from_pydata([tuple(v) for v in V], [], F); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.array([UV[i] for f in F for i in f], np.float32).ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); o = bpy.data.objects.new(nama, me); sc.collection.objects.link(o)
    if N is not None: me.normals_split_custom_set_from_vertices([tuple(n) for n in N])
    return o
# batang: membengkak sedikit di tengah, lalu pelepah pembungkus
T = [(0, .021), (.012, .0175), (.05, .0150), (.2, .0148), (.36, .0158), (.52, .0145), (.655, .0118), (.66, .0138), (.70, .0142), (.75, .0118), (.79, .0085), (.815, .004)]; NS = 14; V, UV, F = [], [], []
for i, (z, r) in enumerate(T):
    for j in range(NS + 1): a = j / NS * 2 * math.pi; V.append((math.cos(a) * r, math.sin(a) * r, z)); UV.append((j / NS, z / .66 * .84 if z <= .655 else .845 + (z - .655) / .16 * .15))
F = [(i * (NS + 1) + j, i * (NS + 1) + j + 1, (i + 1) * (NS + 1) + j + 1, (i + 1) * (NS + 1) + j) for i in range(len(T) - 1) for j in range(NS)]; kayu = jaring('palm_kayu', V, UV, F)
V, UV, F, N = [], [], [], []; NP, SG = 21, 9
for p in range(NP):
    u = p / (NP - 1); az = p * 2.39996 + rng.normal(0, .12); naik = math.radians(84 - 92 * u ** .8 + rng.normal(0, 4)); L = (.21 + .085 * math.sin(math.pi * min(1, .25 + u * .8))) * (.95 + .1 * rng.random()); lengkung = math.radians(62 + 38 * u) * (.9 + .2 * rng.random()); pos = np.array([0, 0, .795 - .05 * u]); h = np.array([math.cos(az), math.sin(az), 0]); sisi = np.array([-math.sin(az), math.cos(az), 0]); w0 = .062; b = len(V); puntir = rng.normal(0, .25)
    for s in range(SG + 1):
        t = s / SG; e = naik - lengkung * t ** 1.35; dr = h * math.cos(e) + np.array([0, 0, 1]) * math.sin(e); up = np.cross(sisi, dr) * -1; up = up if up[2] > 0 or abs(e) > 1.5 else -up; q = puntir * t; sd = sisi * math.cos(q) + up * math.sin(q); un = up * math.cos(q) - sisi * math.sin(q)
        for k, x in enumerate((-1, -.5, 0, .5, 1)): j = -.010 * abs(x) + (-.020 - .018 * t) * max(0, abs(x) - .5) * 2 + .012 * (1 - abs(x)) * 0; V.append(pos + sd * x * w0 * (1 - .12 * (abs(x) == 1)) + un * j); UV.append((.5 + x * .497, .004 + t * .99)); n = un * .8 + (V[-1] - np.array([0, 0, .74])) / .3 * .5 + np.array([0, 0, .35]); N.append(n / np.linalg.norm(n))
        pos = pos + dr * L / SG
    F += [(b + s * 5 + k, b + s * 5 + k + 1, b + (s + 1) * 5 + k + 1, b + (s + 1) * 5 + k) for s in range(SG) for k in range(4)]
daun = jaring('palm_daun', V, UV, F, N); H = max(v[2] for v in V); print('PALEM tinggi', H, 'segitiga', len(F) * 2)
for o in (kayu, daun): o.data.transform(Matrix.Scale(1 / H, 4))
for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=K + '/palem.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True)
bpy.ops.object.select_all(action='DESELECT'); daun.select_set(True); bpy.context.view_layer.objects.active = daun; bpy.ops.mesh.customdata_custom_splitnormals_clear() # normal bulat hanya untuk permainan
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = sc.render.resolution_y = 512; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.transparent_max_bounces = 24
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.25
for o, f, al in ((kayu, 'palem_kayu.png', False), (daun, 'palem_daun.png', True)):
    m = bpy.data.materials.new(f); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{K}/{f}'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); e = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(t.outputs[0], d.inputs[0]); s = d.outputs[0]
    if al: tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(t.outputs[1], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(s, mx.inputs[2]); s = mx.outputs[0]
    nt.links.new(s, e.inputs[0]); o.data.materials.append(m)
cam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.02; sc.collection.objects.link(cam); sc.camera = cam # sama dengan KIND.palm.side di trees.js
for r, el in enumerate((.06, .87)):
    for c in range(6): a = c * math.pi / 3; d = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el))); cam.matrix_world = Matrix.Translation(Vector((0, 0, .4805 * 1.02)) + d * 4) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); sc.render.filepath = f'{K}/palem_{r}_{c}.png'; bpy.ops.render.render(write_still=True)
