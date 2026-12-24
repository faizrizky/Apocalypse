# Bajaj biru (BBG) Jakarta, dibuat dari nol; tak ada model bebas yang layak. Pengemudinya dari assets/city/orang/orang.glb.
# pakai: Blender -b --factory-startup -P scripts/blender-bajaj.py -- <orang.glb> <hasil.glb>
import bpy, bmesh, math, sys
import numpy as np
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; MAT = {}
def mat(n, c, a=1): 
    if n not in MAT: m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Alpha'].default_value = a; MAT[n] = m
    return MAT[n]
BIRU = ('S_cat', (.02, .16, .52)); HITAM = ('hitam', (.018, .018, .02)); KANVAS = ('kanvas', (.03, .03, .035)); KACA = ('Glass', (.02, .03, .04)); KRUTE = ('jok', (.05, .045, .045)); ABU = ('besi', (.32, .33, .34)); LANTAI = ('lantai', (.08, .08, .085))
def obj(me, m, bevel=0, solid=0, sub=0):
    me.materials.clear(); me.materials.append(mat(*m)); o = bpy.data.objects.new('b', me); sc.collection.objects.link(o)
    if solid: k = o.modifiers.new('s', 'SOLIDIFY'); k.thickness = solid; k.offset = 0
    if bevel: k = o.modifiers.new('b', 'BEVEL'); k.width = bevel; k.segments = 4; k.limit_method = 'ANGLE'; k.angle_limit = math.radians(35)
    if sub: k = o.modifiers.new('u', 'SUBSURF'); k.levels = k.render_levels = sub
    d = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = d; d.shade_smooth(); return o
def mesh(v, f): me = bpy.data.meshes.new('m'); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return me
def prof(p, x0, x1, m, **k): # penampang samping (y, z) ditarik melebar
    n = len(p); return obj(mesh([(x0, *q) for q in p] + [(x1, *q) for q in p], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]), m, **k)
def loft(rings, m, cap=True, **k): # penampang mendatar berurutan
    n = len(rings[0]); v = [q for r in rings for q in r]; f = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(len(rings) - 1) for i in range(n)]
    if cap: f += [tuple(range(n)), tuple(range(len(v) - n, len(v)))]
    return obj(mesh(v, f), m, **k)
def tube(p, r, m, seg=8):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = seg // 4; s = cu.splines.new('POLY'); s.points.add(len(p) - 1)
    for q, a in zip(s.points, p): q.co = (*a, 1)
    o = bpy.data.objects.new('t', cu); sc.collection.objects.link(o); d = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return obj(d, m)
def disc(c, r, d, m, ax='Y', seg=28): bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d, matrix=Matrix.Translation(c) @ Matrix.Rotation(math.pi / 2, 4, 'X' if ax == 'Y' else 'Y')); me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); return obj(me, m, bevel=min(d, r) * .25)
def box(c, s, m, bevel=.01, rx=0): bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(c) @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((*s, 1))); me = bpy.data.meshes.new('k'); bm.to_mesh(me); bm.free(); return obj(me, m, bevel=bevel)
rr = lambda w, y0, y1, z, r=.10, n=5: [(sx * (w - r) + r * math.cos(a), (y1 if sy > 0 else y0) - sy * r + r * math.sin(a), z) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + 90 * i / n) for i in range(n + 1)]]
W = .62
# bak belakang: ruang mesin dan bangku penumpang
loft([rr(W - .06, .30, 1.20, .30), rr(W, .28, 1.27, .42), rr(W, .28, 1.30, .72), rr(W - .015, .28, 1.27, .92, .08), rr(W - .05, .30, 1.22, .955, .07)], BIRU)
for s in (-1, 1): box((s * (W + .004), .86, .62), (.012, .46, .20), HITAM, .004); [box((s * (W + .012), .68 + i * .06, .62), (.012, .035, .15), ABU, .003) for i in range(7)] # kisi mesin
box((0, 1.315, .60), (.62, .02, .24), HITAM, .006); [box((0, 1.33, .52 + i * .035), (.58, .012, .014), ABU, .002) for i in range(5)]
# lantai dan ambang pintu
box((0, -.22, .315), (1.08, 1.06, .05), LANTAI); [box((s * .55, -.12, .34), (.06, .86, .11), BIRU, .02) for s in (-1, 1)]
# moncong: menyempit ke depan
loft([rr(.55, -.72, -.60, .30, .05), rr(.55, -.88, -.60, .50, .07), rr(.53, -.98, -.60, .72, .09), rr(.50, -1.0, -.60, .90, .10), rr(.47, -.96, -.58, 1.0, .08)], BIRU)
loft([rr(.20, -1.10, -.90, .52, .07), rr(.19, -1.13, -.90, .66, .08), rr(.16, -1.12, -.90, .84, .08), rr(.11, -1.06, -.90, .95, .06)], BIRU) # hidung lampu
disc((0, -1.135, .735), .105, .06, ABU); disc((0, -1.17, .735), .088, .02, ('Lampu_depan', (.82, .85, .88)))
for s in (-1, 1): disc((s * .33, -1.0, .80), .045, .05, ('sein', (.85, .28, .02))); box((s * .36, -.965, .50), (.24, .03, .10), HITAM, .01)
# spatbor dan garpu roda depan
R = .205; a = np.linspace(math.radians(25), math.radians(165), 12); prof([(-.93 - (R + .055) * math.cos(t), R + (R + .055) * math.sin(t)) for t in a] + [(-.93 - (R + .035) * math.cos(t), R + (R + .035) * math.sin(t)) for t in a[::-1]], -.085, .085, BIRU, bevel=.006)
for s in (-1, 1): tube([(s * .075, -.93, R), (s * .075, -.90, .55)], .016, ABU)
# kaca depan miring dan bingkainya
g0, g1 = (-.945, 1.0), (-.70, 1.56); obj(mesh([(-.45, *g0), (.45, *g0), (.43, *g1), (-.43, *g1)], [(0, 1, 2, 3)]), KACA, solid=.012); tube([(-.47, *g0), (.47, *g0), (.45, *g1), (-.45, *g1), (-.47, *g0)], .022, HITAM); tube([(-.05, -.965, 1.03), (.20, -.86, 1.28)], .008, HITAM)
# atap kanvas melengkung dan rangkanya
X = np.linspace(-1, 1, 13); ys = [(-.80, 1.56), (-.55, 1.625), (0, 1.66), (.6, 1.66), (1.08, 1.63), (1.22, 1.56)]; v = [(x * (W + .005), y, z - .075 * abs(x) ** 3.2) for y, z in ys for x in X]; n = 13; obj(mesh(v, [(a_ * n + i, a_ * n + i + 1, (a_ + 1) * n + i + 1, (a_ + 1) * n + i) for a_ in range(len(ys) - 1) for i in range(n - 1)]), KANVAS, solid=.03, bevel=.006)
for s in (-1, 1):
    tube([(s * .46, -.945, 1.0), (s * .45, -.70, 1.54), (s * .60, -.45, 1.575), (s * .605, 1.10, 1.565), (s * .60, 1.20, 1.50), (s * .59, 1.22, .94)], .018, HITAM); tube([(s * .60, .30, .94), (s * .605, .28, 1.57)], .018, HITAM)
    obj(mesh([(s * .605, .74, .95), (s * .605, 1.215, .95), (s * .61, 1.20, 1.53), (s * .61, .62, 1.56), (s * .61, .62, 1.30)], [(0, 1, 2, 3, 4)]), KANVAS, solid=.014)
    tube([(s * .50, -.80, 1.12), (s * .64, -.80, 1.17)], .009, HITAM); box((s * .67, -.80, 1.21), (.10, .025, .15), HITAM, .012); box((s * .52, 1.292, .74), (.10, .03, .17), ('Lampu_belakang', (.5, .015, .015)), .008); box((s * .52, 1.30, .655), (.09, .02, .035), ('sein', (.85, .28, .02)), .004)
obj(mesh([(-.59, 1.235, .95), (.59, 1.235, .95), (.60, 1.22, 1.53), (-.60, 1.22, 1.53)], [(0, 1, 2, 3)]), KANVAS, solid=.014); box((0, 1.245, 1.30), (.72, .012, .24), KACA, .03)
# bangku, dasbor, setang
box((0, .62, .99), (1.10, .48, .12), KRUTE, .04); box((0, .98, 1.22), (1.10, .10, .42), KRUTE, .04, -.15); box((0, -.02, .60), (.62, .30, .12), KRUTE, .04); box((0, .02, .44), (.50, .26, .26), HITAM, .02); box((0, .13, .86), (.56, .05, .36), KRUTE, .03, -.1)
box((0, -.70, .97), (.86, .16, .08), HITAM, .03); tube([(0, -.72, .60), (0, -.52, 1.0)], .025, HITAM); tube([(-.30, -.44, 1.02), (0, -.52, 1.0), (.30, -.44, 1.02)], .016, HITAM); tube([(-.6, .30, 1.12), (.6, .30, 1.12)], .014, ABU)
# bemper depan-belakang
tube([(-.40, -1.02, .40), (-.16, -1.17, .42), (.16, -1.17, .42), (.40, -1.02, .40)], .02, HITAM); tube([(-.55, 1.32, .38), (.55, 1.32, .38)], .022, HITAM)
# roda
def roda(x, y, w=.095):
    p = [(0, -.5), (.06, -.52), (.075, -.30), (.115, -.34), (.13, -.50), (.16, -.52), (.195, -.40), (R, -.25), (R, .25), (.195, .40), (.16, .5), (0, .5)]; vs = [(x + w * b * (1 if x <= 0 else -1), y + r_ * math.cos(t), R + r_ * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 29)[:-1] for r_, b in p]; k = len(p)
    o = obj(mesh(vs, [(i * k + j, i * k + j + 1, (i + 1) % 28 * k + j + 1, (i + 1) % 28 * k + j) for i in range(28) for j in range(k - 1)]), HITAM); o.data.materials.append(mat('pelek', (.42, .43, .45)))
    for q in o.data.polygons:
        c = q.center; q.material_index = int(math.hypot(c.y - y, c.z - R) < .128)
for x, y in ((-.53, .80), (.53, .80), (0, -.93)): roda(x, y)
# pengemudi duduk: engsel panggul, lutut, bahu, siku memakai bobot ayunan model orang
old = set(sc.objects); bpy.ops.import_scene.gltf(filepath=A[0]); new = [o for o in sc.objects if o not in old]; o = next(o for o in new if o.name == 'pria'); me = o.data.copy(); me.transform(o.matrix_world); n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); print([a_.name for a_ in me.attributes], co.min(0), co.max(0))
at = next(a_ for a_ in me.attributes if a_.name.lower() == '_ayun'); sw = np.empty(n * 3); at.data.foreach_get('vector', sw); sw = sw.reshape(-1, 3); y, z = -co[:, 1], co[:, 2] # y = maju
def bend(y, z, h, a): c, s = np.cos(a), np.sin(a); r = z - h; return r * s + y * c, h + r * c - y * s
leg, knee, arm = np.abs(sw[:, 0]), sw[:, 1], np.abs(sw[:, 2])
y, z = bend(y, z, 1.18, -np.clip((1.24 - z) / .10, 0, 1) * (arm > .5) * .4); y, z = bend(y, z, .53, knee * 1.35); y, z = bend(y, z, .92, leg * -1.42); y, z = bend(y, z, 1.47, arm * -.82)
co = np.stack([co[:, 0] * .96, -(y * .96) + .02, z * .96 - .92 * .96 + .74], 1); me.vertices.foreach_set('co', co.reshape(-1)); me.update(); col = me.color_attributes[0]; me.materials.clear()
for m_ in (('kemeja', (.10, .16, .30)), ('kulit', (.24, .13, .075)), ('celana', (.03, .032, .04)), ('rambut', (.012, .01, .009))): me.materials.append(mat(*m_))
al = np.empty(len(col.data) * 4); col.data.foreach_get('color', al); al = al.reshape(-1, 4)[:, 3]; pt = col.domain == 'POINT'
for q in me.polygons: k = np.mean([al[me.loops[l].vertex_index if pt else l] for l in q.loop_indices]); q.material_index = 0 if k > .87 else 1 if k > .62 else 2 if k > .37 else 3
for q in new: bpy.data.objects.remove(q)
for a_ in [a_ for a_ in me.attributes if a_.name in ('Color', '_AYUN')]: me.attributes.remove(a_)
q = bpy.data.objects.new('supir', me); sc.collection.objects.link(q)
bpy.ops.export_scene.gltf(filepath=A[1], export_format='GLB', export_attributes=False); print('BAJAJ', len(sc.objects), sum(len(o.data.polygons) for o in sc.objects))
