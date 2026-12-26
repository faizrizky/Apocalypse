# Kendaraan lalu lintas dari model CC BY (lihat CREDITS.md), dengan alur studio: kulit rapat tanpa lubang (voksel + isi banjir + shrinkwrap), roda terpisah,
# lalu warna, normal, dan lampu dipanggang dari model asli yang rapat ke peta 1024 px.
# pakai: Blender -b --factory-startup -P scripts/blender-kendaraan.py -- <folder glb> <folder hasil> <nama> [nama...]
# hasil: <nama>.npz (geometri per LOD) dan <nama>.png (RGB warna, A 0 kaca / 128 biasa / 255 cat), <nama>_n.png (RG normal, B lampu depan, A 255 - lampu belakang)
import bpy, bmesh, sys, math, re, json, time, os
import numpy as np
from mathutils import Vector, Matrix, kdtree
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, NAMES = A[0], A[1], A[2:]
GLASS = r'glass|kaca|vidro|window|Translucent|Color_A10|Material_326|_vd$|^Vitre$|vidrofarol'
# file, panjang, arah depan (derajat), cat (regex bahan | warna | 'semua' = seluruh badan berkilap warna asli), as roda [(letak 0 belakang..1 depan, jari-jari)], buang (regex), lampu depan, lampu belakang
# lampu: regex bahan, atau daftar kotak (|x| min, max, z min, max); motor = roda di tengah
V = {
  'march': dict(f='66aa00a8', L=3.75, a=180, cat='^material$', buang='ground_occlu', roda=[(.163, .31), (.794, .31)], depan='^Lights$|^LightGlass$|light_chev', belakang='LightGlassRed|light_rear'),
  'pikap': dict(f='0203f5e1', L=3.5, a=180, cat='semua', roda=[(.245, .28), (.89, .28)], depan=[(.42, .72, .72, .94)], belakang=[(.45, .74, .48, .60)]),
  'hrv': dict(f='387f00b5', L=4.35, a=-90, cat='Matte__FF808', roda=[(.189, .344), (.797, .344)], depan='vehiclelight1|vidrofarol', belakang=r'Color_D07$|Color_D06'),
  'fortuner': dict(f='3d9701bc', L=4.8, a=-90, cat=(0.98, 0.97, 0.89), roda=[(.213, .383), (.784, .383)], depan=[(.53, .82, .98, 1.12)], belakang=[(.40, .86, 1.12, 1.29)]),
  'sedan': dict(f='119c5e10', L=4.87, a=90, cat='mat_body', roda=[(.235, .324), (.828, .324)], depan='mat_lights', belakang='mat_lights'),
  'carry': dict(f='5c0007c0', L=3.3, a=225, cat='S_Boya', buang='Zemin', roda=[(.202, .30), (.785, .30)], depan='^Lights', belakang='^Stop', miring=1),
  'ambulans': dict(f='1061168f', buang='^BASE', L=5.6, a=0, cat='semua', roda=[(.22, .35), (.876, .35)], depan='^Lamps', belakang='^Lamps'),
  'pemadam': dict(f='firetruc', L=8.6, a=225, cat='semua', buang='decals', utuh=1, v=.03, roda=[(.27, .53), (.757, .53)], depan=[(.75, 1.2, 1.15, 1.75)], belakang=[(.8, 1.25, .8, 1.6)], miring=1),
  'boks': dict(f='663a0953', L=6.5, a=0, cat='bodycolor', roda=[(.238, .39), (.794, .39)], depan='headlights', belakang='headlights'),
  'metro': dict(f='14fe03d7', L=9.6, a=0, cat='semua', roda=[(.30, .45), (.766, .45)], depan=[(.46, .80, .58, .76)], belakang=[(.60, .76, .84, 1.10)], v=.035),
  'bajaj': dict(f='bajaj', L=2.6, a=-90, cat='S_cat', kaca='^Glass', roda=[(.215, .212), (.904, .212)], depan='^Lampu_depan', belakang='^Lampu_belakang', tiga=1, v=.012), # scripts/blender-bajaj.py
  'skuter': dict(f='2205f4e6', L=1.85, a=-90, cat='cyan', kaca='^$', roda=[(.16, .224), (.882, .224)], depan=[(0, .085, .80, .98)], belakang=[(0, .06, .5, .64)], motor=1),
  'motor': dict(f='36d04d99', L=2.0, a=90, cat=None, roda=[(.176, .305), (.853, .305)], depan=[(0, .16, .74, .92)], belakang=[(0, .1, .76, .95)], motor=1),
  # buatan sendiri (scripts/blender-ev.py + mobil_bentuk.py): kaca, lampu, dan celahnya dilukis di pack-kendaraan.py; lampu = letak (x, z, maju) depan dan belakang
  'j5': dict(f='ev_j5', L=4.38, a=-90, cat='S_cat', roda=[(1 - 3.49 / 4.38, .356), (1 - .87 / 4.38, .356)], depan=[], belakang=[], lampu=([.70, .95, 2.05], [.68, 1.0, -2.1])),
  'atto1': dict(f='ev_atto1', L=3.925, a=-90, cat='S_cat', roda=[(1 - 3.23 / 3.925, .302), (1 - .73 / 3.925, .302)], depan=[], belakang=[], lampu=([.62, .80, 1.75], [.65, .98, -1.85])),
  'airev': dict(f='ev_airev', L=2.974, a=-90, cat='S_cat', roda=[(1 - 2.48 / 2.974, .262), (1 - .47 / 2.974, .262)], depan=[], belakang=[], lampu=([.60, .72, 1.42], [.61, .73, -1.46])),
  'ioniq5': dict(f='ev_ioniq5', px=4096, ss=2, nl=(8000, 4000, 1500), L=4.635, a=-90, cat='S_cat', roda=[(1 - 3.845 / 4.635, .378), (1 - .845 / 4.635, .378)], depan='^lampu', belakang='^merah', lampu=([.70, .785, 2.15], [.64, .89, -2.25])),
  'garuda': dict(f='ev_garuda', L=5.05, a=-90, cat='S_cat', roda=[(1 - 4.05 / 5.05, .405), (1 - .92 / 5.05, .405)], depan=[], belakang=[], lampu=([.77, .93, 2.45], [.79, 1.02, -2.45])),
  'alphard': dict(f='ev_alphard', L=4.975, a=-90, cat='S_cat', roda=[(1 - 3.95 / 4.975, .345), (1 - .95 / 4.975, .345)], depan=[], belakang=[], lampu=([.76, .87, 2.3], [.68, 1.08, -2.38])),
  # pengawal (blender-iring.py): motor besar, dan kuda yang tanpa roda
  'moge': dict(f='ev_moge', L=2.49, a=-90, motor=True, cat='S_cat', utuh=True, roda=[(1 - 1.98 / 2.49, .325), (1 - .34 / 2.49, .318)], depan='lensa', belakang='merah', xr=.098, jd=.46, nr=3000, tipis='kaca'),
  'kuda': dict(f='ev_kuda', L=2.47, a=-90, motor=True, cat=None, utuh=True, tengah=.222, roda=[], depan='-', belakang='-'),
  'bluebird': dict(f='ev_bluebird', L=4.395, a=-90, cat='S_cat', roda=[(1 - 3.58 / 4.395, .312), (1 - .83 / 4.395, .312)], depan=[], belakang=[], lampu=([.62, .84, 2.0], [.68, 1.0, -2.1])),
  # mobil terbanyak di jalan Jakarta, taksi Green SM, dan bus 12 m: juga buatan sendiri
  'kijang': dict(f='ev_kijang', L=4.735, a=-90, cat='S_cat', roda=[(1 - 3.68 / 4.735, .332), (1 - .93 / 4.735, .332)], depan=[], belakang=[], lampu=([.68, .895, 2.2], [.82, 1.1, -2.3])),
  'avanza': dict(f='ev_avanza', L=4.395, a=-90, cat='S_cat', roda=[(1 - 3.57 / 4.395, .316), (1 - .82 / 4.395, .316)], depan=[], belakang=[], lampu=([.56, .87, 2.05], [.80, 1.07, -2.1])),
  'kompak': dict(f='ev_kompak', L=3.81, a=-90, cat='S_cat', roda=[(1 - 3.205 / 3.81, .292), (1 - .80 / 3.81, .292)], depan=[], belakang=[], lampu=([.605, .795, 1.8], [.78, .92, -1.82])),
  'taksi': dict(f='ev_taksi', L=4.30, a=-90, cat='S_cat', roda=[(1 - 3.46 / 4.30, .345), (1 - .85 / 4.30, .345)], depan=[], belakang=[], lampu=([.70, .765, 2.05], [.78, 1.01, -2.05])),
  'bus': dict(f='ev_bus', L=12.0, a=-90, cat='S_cat', roda=[(1 - 8.60 / 12, .50), (1 - 2.60 / 12, .50)], depan=[], belakang=[], v=.045, lampu=([.85, .94, 5.95], [1.10, 1.45, -5.98])),
  'polisi': dict(f='ev_polisi', L=4.735, a=-90, cat='S_cat', roda=[(1 - 3.68 / 4.735, .332), (1 - .93 / 4.735, .332)], depan=[], belakang=[], lampu=([.68, .895, 2.2], [.82, 1.1, -2.3])),
  'gandeng': dict(f='ev_gandeng', L=18.0, a=-90, cat='S_cat', roda=[(1 - 14.6 / 18, .50), (1 - 8.3 / 18, .50), (1 - 2.6 / 18, .50)], depan=[], belakang=[], v=.05, lampu=([.85, .94, 8.95], [1.10, 1.45, -8.98])),
}
PAINTC = ('yellow', 'blue', 'green', 'cyan')
def bsdf(m): return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.node_tree else None
def tri(me):
    me.calc_loop_triangles(); n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); t = np.empty(len(me.loop_triangles) * 3, np.int64); me.loop_triangles.foreach_get('vertices', t); return co.reshape(-1, 3), t.reshape(-1, 3)

def shell(co, t, h, grow=0): # kulit luar rapat dari sup segitiga: titik sampel -> voksel -> banjiri dari luar -> permukaan
    import openvdb
    p = co[t]; e = np.linalg.norm(p - np.roll(p, 1, 1), axis=2).max(1); n = np.clip(np.ceil(e / (h * .7)).astype(int), 1, 600); lo = co.min(0) - h * 5; dim = np.ceil((co.max(0) + h * 5 - lo) / h).astype(int); g = np.zeros(dim, bool)
    for k in np.unique(n):
        a, b = np.meshgrid(np.arange(k + 1), np.arange(k + 1)); w = a + b <= k; a, b = a[w] / k, b[w] / k; q = p[n == k]; step = max(1, 4000000 // len(a))
        for i in range(0, len(q), step): s = q[i:i + step]; x = s[:, 0, None] + (s[:, 1] - s[:, 0])[:, None] * a[None, :, None] + (s[:, 2] - s[:, 0])[:, None] * b[None, :, None]; ix = ((x.reshape(-1, 3) - lo) / h).astype(int); g[ix[:, 0], ix[:, 1], ix[:, 2]] = True
    def gemuk(q, m):
        for _ in range(m):
            d = q.copy()
            for ax in range(3): d |= np.roll(q, 1, ax) | np.roll(q, -1, ax)
            q = d
        return q
    free = ~gemuk(g, grow); out = np.zeros_like(g); out[0] = out[-1] = True; out[:, 0] = out[:, -1] = True; out[:, :, 0] = out[:, :, -1] = True; out &= free; prev = -1
    while out.sum() != prev:
        prev = out.sum()
        for ax in range(3):
            o = np.moveaxis(out, ax, 0); f = np.moveaxis(free, ax, 0)
            for i in range(1, len(o)): o[i] |= o[i - 1] & f[i]
            for i in range(len(o) - 2, -1, -1): o[i] |= o[i + 1] & f[i]
    if grow: out = gemuk(out, grow) & ~g # celah sempit tertutup, permukaan luar kembali ke tempatnya
    s = (~out).astype(np.float32)
    for ax in range(3): s = .66 * s + .17 * (np.roll(s, 1, ax) + np.roll(s, -1, ax))
    isi = float((~out).sum()) * h ** 3; print('isi kulit %.2f m3' % isi, flush=True)
    grid = openvdb.FloatGrid(); grid.copyFromArray(s); P, Q = grid.convertToQuads(.4); me = bpy.data.meshes.new('kulit'); me.from_pydata(((P + .5) * h + lo).tolist(), [], Q[:, ::-1].tolist()); me.update(); o = bpy.data.objects.new('kulit', me); bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return o
def bake_mod(o, *mods):
    for typ, kw in mods:
        m = o.modifiers.new('m', typ)
        for k, v in kw.items(): setattr(m, k, v)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; return o
def ntri(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def deci(o, n): return bake_mod(o, ('DECIMATE', dict(ratio=min(1, n / max(1, ntri(o))), use_collapse_triangulate=True)))

def urai(me): # UV: tiap sisi diproyeksikan ke sumbu terdekatnya; potongan kecil ikut tetangganya, jadi petanya terdiri dari potongan besar
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); F = bm.faces; ly = F.layers.int['bagian']; AX = [Vector(a) for a in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]; [f.normal_update() for f in F]
    lab = [max(range(6), key=lambda k: f.normal.dot(AX[k])) for f in F]; nb = [[z.index for e in f.edges for z in e.link_faces if z is not f] for f in F]; ar = [f.calc_area() for f in F]; tot = {}
    for f in F: tot[f[ly]] = tot.get(f[ly], 0) + ar[f.index]
    for lim in (.002, .006, .015, .03, .03):
        seen = [False] * len(F)
        for i in range(len(F)):
            if seen[i]: continue
            q, g = [i], []; seen[i] = True
            while q: x = q.pop(); g.append(x); q += [z for z in nb[x] if lab[z] == lab[i] and not seen[z] and not seen.__setitem__(z, True)]
            if sum(ar[x] for x in g) > lim * tot[F[i][ly]]: continue
            gs = set(g); w = {}
            for x in g:
                for z in nb[x]:
                    if z not in gs: w[lab[z]] = w.get(lab[z], 0) + 1
            for k in sorted(w, key=w.get, reverse=True):
                if sum(ar[x] for x in g if F[x].normal.dot(AX[k]) < .06) < .02 * sum(ar[x] for x in g): # tak boleh melipat, supaya petanya tidak bertumpuk
                    for x in g: lab[x] = k
                    break
    uv = bm.loops.layers.uv.active or bm.loops.layers.uv.new('UVMap'); PJ = [(1, 2), (1, 2), (0, 2), (0, 2), (0, 1), (0, 1)]; off = {}
    for f in F:
        k = lab[f.index]; a, b = PJ[k]; p = f[ly]; s = (1, .5, .3)[p // 100] * (1.35 if p % 100 else 1) * .05
        for l in f.loops: l[uv].uv = (l.vert.co[a] * s * (1 if k in (0, 3, 4) else -1) + 3 * k + 20 * (p % 100), l.vert.co[b] * s + 5 * (p // 100))
    bm.to_mesh(me); bm.free()

def go(name):
    t0 = time.time(); c = V[name]; L = c['L']; motor = c.get('motor')
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f"{SRC}/{c['f']}.glb"); sc = bpy.context.scene
    for o in list(sc.objects):
        if o.type == 'MESH': m = o.matrix_world.copy(); o.data = o.data.copy(); o.parent = None; o.data.transform(m); o.matrix_world = Matrix(); o.modifiers.clear()
    ms = [o for o in sc.objects if o.type == 'MESH' and len(o.data.polygons)]
    for o in list(sc.objects):
        if o not in ms: bpy.data.objects.remove(o)
    for o in ms:
        if len(o.data.uv_layers): o.data.uv_layers[0].name = 'UVMap'
        for at in [a for a in o.data.attributes if a.data_type in ('FLOAT_COLOR', 'BYTE_COLOR')]: o.data.attributes.remove(at)
    if len(ms) > 1:
        with bpy.context.temp_override(active_object=ms[0], selected_objects=ms, selected_editable_objects=ms, object=ms[0]): bpy.ops.object.join()
    hi = ms[0]; me = hi.data; me.transform(Matrix.Rotation(math.radians(-90 - c['a']), 4, 'Z')); names = [m.name if m else '' for m in me.materials]
    if c.get('buang'): bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if re.search(c['buang'], names[f.material_index])], context='FACES'); bm.to_mesh(me); bm.free()
    get = lambda: (lambda a: (me.vertices.foreach_get('co', a), a.reshape(-1, 3))[1])(np.empty(len(me.vertices) * 3))
    if c.get('miring'): co = get(); deg = np.arange(-30, 30.1, .5); r = np.radians(deg); w = [np.ptp(np.percentile(co[:, 0] * math.cos(x) - co[:, 1] * math.sin(x), [1, 99])) for x in r]; me.transform(Matrix.Rotation(r[int(np.argmin(w))], 4, 'Z'))
    sendiri = c.get('utuh') or 'lampu' in c # buatan sendiri: tidak ada serpihan, dan persentil meleset karena badannya jauh lebih rapat daripada ban
    if not sendiri: co = get(); lo, up = np.percentile(co, .15, 0), np.percentile(co, 99.85, 0); pad = (up - lo) * .05; bm = bmesh.new(); bm.from_mesh(me); a_, b_ = lo - pad, up + pad; bmesh.ops.delete(bm, geom=[f for f in bm.faces if any(x < l or x > h for x, l, h in zip(f.calc_center_median(), a_, b_))], context='FACES'); bm.to_mesh(me); bm.free()
    co = get(); lo, up = np.percentile(co, .02, 0), np.percentile(co, 99.98, 0); s = L / (up[1] - lo[1])
    if sendiri: m_ = c.get('tengah', 0); lo, up, s = np.array([-co[:, 0].max(), -L / 2 - m_, co[:, 2].min()]), np.array([co[:, 0].max(), L / 2 - m_, co[:, 2].max()]), 1. # ukurannya sudah benar
    me.transform(Matrix.Scale(s, 4) @ Matrix.Translation(Vector((-(lo[0] + up[0]) / 2, -(lo[1] + up[1]) / 2, -lo[2])))); W, H = (up[0] - lo[0]) * s, (up[2] - lo[2]) * s; co = get()
    # as roda: haluskan letaknya dari titik yang menyentuh tanah
    axl = []
    for f, r in c['roda']:
        y = L / 2 - f * L; w = (np.abs(co[:, 1] - y) < r * .8) & (co[:, 2] < .03); y = float((co[w, 1].min() + co[w, 1].max()) / 2) if w.sum() > 6 else y; axl.append((y, r))
    sisi_ = [(0,) if motor or (c.get('tiga') and i) else (-1, 1) for i in range(len(axl))] # bajaj: roda depan tunggal
    # kode bahan: warna, kaca, cat, lampu
    info = []
    for m in me.materials:
        nm = m.name if m else ''; b = bsdf(m); g = bool(re.search(c.get('kaca', GLASS), nm, re.I)) or (b is not None and not b.inputs['Base Color'].is_linked and b.inputs['Alpha'].default_value < .85)
        base = tuple(b.inputs['Base Color'].default_value[:3]) if b else (.5, .5, .5); cat = c['cat']; paint = bool(cat) and not g and (re.search(cat, nm) is not None if isinstance(cat, str) and cat not in PAINTC + ('semua',) else max(abs(x - y) for x, y in zip(base, cat)) < .02 and not b.inputs['Base Color'].is_linked if isinstance(cat, tuple) else False)
        dp, bl = isinstance(c['depan'], str) and bool(re.search(c['depan'], nm)), isinstance(c['belakang'], str) and bool(re.search(c['belakang'], nm)); g = g and not (dp or bl); info.append((g, paint, dp, bl))
        if not m: continue
        nt = m.node_tree; e = nt.nodes.new('ShaderNodeEmission'); e.name = 'E'; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); nt.links.new(e.outputs[0], out.inputs[0]); m['src'] = ''
        if c.get('polos') and re.search(c['polos'], nm): e.inputs[0].default_value = (.9, .9, .9, 1)
        elif g: e.inputs[0].default_value = (.012, .016, .021, 1)
        elif b and b.inputs['Base Color'].is_linked: nt.links.new(b.inputs['Base Color'].links[0].from_socket, e.inputs[0])
        else: e.inputs[0].default_value = (*base, 1)
    # sisi ganda yang berimpit persis (model SketchUp: luar cat, dalam hitam): sisakan yang paling luar maknanya, cat lalu kaca lalu lainnya
    n = len(me.polygons); fc = np.empty(n * 3); me.polygons.foreach_get('center', fc); fa = np.empty(n); me.polygons.foreach_get('area', fa); mi = np.empty(n, np.int32); me.polygons.foreach_get('material_index', mi); key = np.round(np.column_stack([fc.reshape(-1, 3) / .0015, np.sqrt(fa) / .003])).astype(np.int64)
    pr = np.array([3 if p else 2 if (g or dp or bl) else 1 for g, p, dp, bl in info] + [0])[np.minimum(mi, len(info))]; od = np.lexsort((-pr, key[:, 3], key[:, 2], key[:, 1], key[:, 0])); same = (key[od[1:]] == key[od[:-1]]).all(1); dup = set(od[1:][same].tolist())
    if dup: bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in dup], context='FACES_ONLY'); bm.to_mesh(me); bm.free()
    # pisahkan segitiga roda dari badan
    if not motor and 'lampu' not in c: # model gim jarang punya spatbor dalam dan lantai: ditutup supaya kulitnya rapat dan kolong roda gelap
        bm = bmesh.new(); bm.from_mesh(me); k0 = len(me.materials); xi = .5 * W / 2 - .03; me.materials.append(bpy.data.materials.new('kolong')); mk = me.materials[-1]; mk.use_nodes = True; mk.node_tree.nodes.clear(); e = mk.node_tree.nodes.new('ShaderNodeEmission'); e.name = 'E'; e.inputs[0].default_value = (.012, .012, .013, 1); ou = mk.node_tree.nodes.new('ShaderNodeOutputMaterial'); mk.node_tree.links.new(e.outputs[0], ou.inputs[0]); info.append((False, False, False, False)); face = lambda *v: setattr(bm.faces.new([bm.verts.new(p) for p in v]), 'material_index', k0)
        zf = .75 * min(r for _, r in axl); q = get(); q = q[(q[:, 2] > .28 * H) & (q[:, 2] < .42 * H)]; bw = float(np.percentile(np.abs(q[:, 0]), 97)); y0_, y1_ = min(y for y, _ in axl) - .25, max(y for y, _ in axl) + .25
        if name not in ('boks', 'pikap', 'bajaj'): b_ = bw - .16; face((-b_, y0_, zf), (b_, y0_, zf), (b_, y1_, zf), (-b_, y1_, zf)); face((-b_, y0_, zf), (b_, y0_, zf), (b_, y0_ - .3, zf + .28), (-b_, y0_ - .3, zf + .28)); face((-b_, y1_, zf), (b_, y1_, zf), (b_, y1_ + .3, zf + .28), (-b_, y1_ + .3, zf + .28))
        for y, r in axl:
            R = r * 1.11; a0 = math.asin(max(-1, min(1, (zf - r) / R))); an = np.linspace(a0, math.pi - a0, 15)
            for sd in (-1, 1) if name != 'bajaj' else ():
                ring = [(y + R * math.cos(a), r + R * math.sin(a)) for a in an]
                for (y0, z0), (y1, z1) in zip(ring, ring[1:]): face((sd * xi, y0, z0), (sd * (bw - .05), y0, z0), (sd * (bw - .05), y1, z1), (sd * xi, y1, z1)); face((sd * xi, y0, z0), (sd * xi, y1, z1), (sd * xi, y, r))
        bm.to_mesh(me); bm.free()
    co, t = tri(me); ct = co[t].mean(1); wheel = np.zeros(len(t), int); xin = .5 * W / 2
    for i, (y, r) in enumerate(axl):
        d = np.hypot(ct[:, 1] - y, ct[:, 2] - r) < r * 1.025; w = d & (np.abs(ct[:, 0]) < c.get('xr', .066 if motor else .062) if len(sisi_[i]) == 1 else ct[:, 0] < -xin); wheel[w] = i + 1
        if len(sisi_[i]) == 2: wheel[d & (ct[:, 0] > xin)] = -1
    if not motor: mt_ = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', mt_); bd = mt_ == (k0 if 'lampu' not in c else next(i for i, m in enumerate(me.materials) if m.name.startswith('S_cat'))); print('badan dikira roda', int((bd & (wheel != 0)).sum()), flush=True); wheel[bd] = 0 # badan buatan sendiri satu benda rapat: tidak boleh bolong
    vox = c.get('v') or (.0085 if motor else .02); parts = []
    vox = c.get('v') or (.0085 if motor else .02); low = []
    def beres(o, n, lv, k): # rapatkan ke model asli, ringankan, buang serpihan
        bake_mod(o, ('SHRINKWRAP', dict(target=hi, wrap_method='NEAREST_SURFACEPOINT')), ('SMOOTH', dict(factor=.35, iterations=2)), ('SHRINKWRAP', dict(target=hi, wrap_method='NEAREST_SURFACEPOINT')))
        bm = bmesh.new(); bm.from_mesh(o.data); isl = []; seen = set()
        for f in bm.faces:
            if f in seen: continue
            q, grp = [f], []; seen.add(f)
            while q: x = q.pop(); grp.append(x); q += [z for ed in x.edges for z in ed.link_faces if z not in seen and not seen.add(z)]
            isl.append((sum(f.calc_area() for f in grp), grp))
        big = max(a for a, _ in isl); bmesh.ops.delete(bm, geom=[f for a, g_ in isl if a < big * (.0012, .004, .02)[lv] for f in g_], context='FACES'); bm.to_mesh(o.data); bm.free(); deci(o, n); tag(o, lv, k)
    def tag(o, lv, k): at = o.data.attributes.new('bagian', 'INT', 'FACE'); at.data.foreach_set('value', np.full(len(o.data.polygons), lv * 100 + k, np.int32)); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians((42, 55, 65)[lv])); low.append(o)
    g0 = 1 if motor else 2; tipis = np.zeros(len(t), bool)
    if c.get('tipis'): # lembaran tipis (kaca depan motor): diringankan sendiri dari bentuk aslinya, tidak lewat voksel yang merobeknya
        mt_ = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('material_index', mt_); tipis = np.isin(mt_, [i for i, nm in enumerate(names) if re.search(c['tipis'], nm)]) & (wheel == 0)
        for lv, n in enumerate((700, 200, 60)): u, ix = np.unique(t[tipis], return_inverse=True); m_ = bpy.data.meshes.new('tipis'); m_.from_pydata(co[u].tolist(), [], ix.reshape(-1, 3).tolist()); m_.update(); bm = bmesh.new(); bm.from_mesh(m_); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m_); bm.free(); o = bpy.data.objects.new('tipis', m_); sc.collection.objects.link(o); deci(o, n); o.data.materials.clear(); o.data.uv_layers.new(name='UVMap') if not o.data.uv_layers else None; tag(o, lv, 0)
    for lv, (q, n) in enumerate(zip((1, 1.7, 3), c.get('nl', (6200 if motor else 8000, 1500, 420)))):
        if lv and not motor: u = low[0].copy(); u.data = low[0].data.copy(); sc.collection.objects.link(u); deci(u, n); u.data.attributes.remove(u.data.attributes['bagian']); tag(u, lv, 0)
        else: beres(shell(co, t[(wheel == 0) & ~tipis], vox * q, (g0, 2, 2)[lv]), n, lv, 0)
    for i, (y, r) in enumerate(axl):
        w = co[t[wheel == i + 1]].reshape(-1, 3); x0, x1 = np.percentile(w[:, 0], 1), np.percentile(w[:, 0], 99)
        if motor: beres(shell(co, t[wheel == i + 1], .007, 0), c.get('nr', 900), 0, i + 1); rr = (w[:, 2].max() - w[:, 2].min()) / 2; prof = [(x0, 0), (x0, rr), (x1, rr), (x1, 0)]; zc = (w[:, 2].max() + w[:, 2].min()) / 2
        else: # roda mobil = benda putar: penampang diambil dari model asli, jari-jari pelek datang dari peta normal dan warna
            q = np.concatenate([(co[t[wheel == i + 1]] * np.array(b)[None, :, None]).sum(1) for b in ((1, 0, 0), (0, 1, 0), (0, 0, 1), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (.34, .33, .33))]); rr = max(.9 * r, min(1.03 * r, np.percentile(q[:, 2], 99.7) / 2)); zc = rr; d = np.hypot(q[:, 1] - y, q[:, 2] - zc); q, d = q[d < rr * 1.01], d[d < rr * 1.01]; q0, q1 = np.percentile(q[d > rr * .8, 0], 2), np.percentile(q[d > rr * .8, 0], 98); prof = []
            for a, b in ((0, .16), (.16, .34), (.34, .52), (.52, .66), (.66, .80), (.80, .93)): m_ = (d >= a * rr) & (d < b * rr); prof.append((float(np.clip(np.percentile(q[m_, 0], 12), q0 - .02, q0 + .09)) if m_.sum() > 5 else q0 + .03, rr * (a + b) / 2 if a else 0))
            prof += [(q0 + .012, rr * .965), (q0 + .035, rr), (q1 - .03, rr), (q1, rr * .94), (q1, 0)]
        for lv, seg in ((0, 30), (1, 18), (2, 9)):
            if motor and lv == 0: continue
            p_ = prof if lv == 0 or motor else [prof[0], prof[3], prof[5], prof[7], prof[8], prof[10]]; vs, fs = [], []
            for k in range(seg): a = 2 * math.pi * k / seg; vs += [(px, y + pr * math.cos(a), zc + pr * math.sin(a)) for px, pr in p_]
            for k in range(seg):
                for h in range(len(p_) - 1): a, b, c_, d_ = k * len(p_) + h, k * len(p_) + h + 1, (k + 1) % seg * len(p_) + h + 1, (k + 1) % seg * len(p_) + h; fs.append((a, d_, c_, b))
            m_ = bpy.data.meshes.new('r'); m_.from_pydata(vs, [], fs); m_.update(); bm = bmesh.new(); bm.from_mesh(m_); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m_); bm.free(); o = bpy.data.objects.new('r', m_); sc.collection.objects.link(o); o.data.uv_layers.new(name='UVMap'); tag(o, lv, i + 1)
    with bpy.context.temp_override(active_object=low[0], selected_objects=low, selected_editable_objects=low, object=low[0]): bpy.ops.object.join()
    lo_ = low[0]; lm = lo_.data; lm.materials.clear()
    urai(lm); [o.select_set(False) for o in sc.objects]; bpy.context.view_layer.objects.active = lo_; lo_.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.002, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    print(name, 'kulit', round(time.time() - t0), 'd', 'W%.2f H%.2f' % (W, H), 'as', [round(y, 2) for y, _ in axl], 'segitiga', ntri(lo_), flush=True)
    # panggang
    PX = c.get('px', 1024); sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Raw'
    m = bpy.data.materials.new('low'); m.use_nodes = True; lm.materials.append(m); nd = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = nd; hi.select_set(True)
    def bake(typ, samples, ray, sel=True, **kw):
        im = bpy.data.images.new('b', PX, PX, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; nd.image = im; sc.cycles.samples = samples; hi.select_set(sel)
        bpy.ops.object.bake(type=typ, use_selected_to_active=sel, cage_extrusion=ray * .5, max_ray_distance=ray, margin=6 * c.get('ss', 1), margin_type='EXTEND', use_clear=True, **kw); a = np.empty(PX * PX * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(PX, PX, 4)
    R1 = .03 if motor else .06 if L < 8 else .1; rgb = bake('EMIT', 8, R1)[..., :3]
    ao = bake('AO', 40, R1)[..., 0]; nrm = bake('NORMAL', 4, R1, normal_space='TANGENT')[..., :3] * 2 - 1; pos = bake('POSITION', 1, .01, False)[..., :3]; ons = bake('NORMAL', 1, .01, False, normal_space='OBJECT')[..., :3] * 2 - 1
    for mt, (g, p, dp, bl) in zip(me.materials, info):
        if not mt or not mt.node_tree: continue
        e = mt.node_tree.nodes['E']; [mt.node_tree.links.remove(l) for l in list(e.inputs[0].links)]; e.inputs[0].default_value = (.1 if g else .9 if p else .5, float(dp), float(bl), 1)
    k = bake('EMIT', 4, R1)[..., :3]; miss = k[..., 0] < .05
    if miss.any() and miss.mean() < .9: # sinar yang meleset: ambil dari tetangga
        ok = ~miss
        for _ in range(48):
            for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)):
                nb = np.roll(ok, sh, ax) & ~ok
                for a in (rgb, k, nrm): a[nb] = np.roll(a, sh, ax)[nb]
                ao[nb] = np.roll(ao, sh, ax)[nb]; ok |= nb
    # LOD jauh lebih kasar: posisi dan arah permukaannya bergeser melewati batas kaca yang dicat pack-kendaraan.py (kaca depan bergerigi), jadi semuanya diambil dari titik terdekat pada LOD 0
    nt = m.node_tree; at_, tb, em = nt.nodes.new('ShaderNodeAttribute'), nt.nodes.new('ShaderNodeMath'), nt.nodes.new('ShaderNodeEmission'); at_.attribute_name = 'bagian'; tb.inputs[1].default_value = 1; nt.links.new(at_.outputs['Fac'], tb.inputs[0]); nt.links.new(tb.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0]); nt.nodes.active = nd
    bag = np.rint(bake('EMIT', 1, .01, False)[..., 0]).astype(int).ravel() - 1; ruang6 = (pos + ons * .06).reshape(-1, 3); dari, ke = np.flatnonzero(bag == 0), np.flatnonzero((bag == 100) | (bag == 200)); print('titik LOD', len(dari), len(ke), flush=True)
    if len(dari) and len(ke):
        kd = kdtree.KDTree(len(dari)); [kd.insert(q, i) for i, q in enumerate(ruang6[dari].tolist())]; kd.balance(); src = dari[[kd.find(q)[1] for q in ruang6[ke].tolist()]]
        for a in (rgb, k, ao, pos, ons): a[ke // PX, ke % PX] = a[src // PX, src % PX]
    flip = nrm[..., 2] < 0; nrm[flip] *= -1; nrm[k[..., 0] < .28] = (0, 0, 1); code = np.where(k[..., 0] < .28, 0., np.where(k[..., 0] > .72, 1., .5)); x, y, z = np.abs(pos[..., 0]), pos[..., 1], pos[..., 2]; rgb = np.clip(rgb, 0, 1); srgb = np.where(rgb < .0031308, rgb * 12.92, 1.055 * np.maximum(rgb, 1e-6) ** (1 / 2.4) - .055)
    mx, mn = srgb.max(-1), srgb.min(-1); sat = (mx - mn) / np.maximum(mx, .05); r_, g_, b_ = srgb[..., 0], srgb[..., 1], srgb[..., 2]; cat = c['cat']; roda = np.zeros_like(x, bool)
    for (y0, r), sd in zip(axl, sisi_): roda |= (np.hypot(y - y0, z - r) < r * 1.03) & ((x < .08) if len(sd) == 1 else (x > xin))
    ss = lambda a, b, v: (lambda t_: t_ * t_ * (3 - 2 * t_))(np.clip((v - a) / (b - a), 0, 1)); soft = None
    if cat in PAINTC: # cat dikenali dari rona; batasnya halus supaya tidak bergerigi
        soft = {'yellow': ss(.25, .45, r_) * ss(.75, .55, b_ / np.maximum(r_, .02)) * ss(.55, .7, g_ / np.maximum(r_, .02)), 'blue': np.maximum(ss(.25, .4, b_) * ss(.85, .7, r_ / np.maximum(b_, .02)), ss(.5, .62, r_) * ss(.45, .55, g_) * ss(.72, .58, b_ / np.maximum(r_, .02))), 'green': ss(.35, .5, g_) * ss(.9, .8, b_ / np.maximum(g_, .02)), 'cyan': ss(.12, .22, b_) * ss(.93, .8, r_ / np.maximum(b_, .02))}[cat] * (code > .25) * ~roda; code = np.where(soft > .02, .5 + .5 * soft, code)
    sisi = np.abs(ons[..., 0]) > .6; aw = (code > .25) & ~roda
    if name == 'pikap': w = aw & (z > 1.05) & (y < -.55) & (mx < .72) & (x < .72); code[w] = 0; srgb[w] = (.1, .12, .14) # kacanya hanya gambar
    if cat == 'semua': code[aw & (mx > .30) & (code > .25)] = 1
    elif cat: # cat putih netral; instans yang memberi warna. Celah pintu tetap gelap
        w = code > .75; tone = mx / max(np.percentile(mx[w], 70) if w.any() else 1, .05); f = np.clip((code - .5) * 2, 0, 1)[..., None]; srgb = srgb * (1 - f) + (np.clip(np.where(tone > .8, 1, tone / .8), .3, 1) * .93)[..., None] * f
    # lampu
    def lamp(q, i, front):
        side = (y < -L / 2 + (c.get('jd', .32) if motor else c.get('jd', .75) if L < 8 else .5)) if front else (y > L / 2 - (.35 if motor else .5)); side &= (np.abs(ons[..., 1]) > .12) | (x > W * .38) if not motor else True
        if isinstance(q, str): return (k[..., 1 if front else 2] > .5) & side & (z > c.get('jz', 0)) & (x < W * .485) & (z < H * (.62 if L < 8 else .75))
        w = np.zeros_like(side)
        for x0, x1, z0, z1 in q: w |= (x >= x0) & (x <= x1) & (z >= z0) & (z <= z1)
        return w & side & ((code < .9) | (cat in ('semua',) + PAINTC))
    hd, tl = lamp(c['depan'], 1, True), lamp(c['belakang'], 2, False)
    if name in ('sedan',): tl &= (r_ > g_ * 1.25)
    code[hd | tl] = .5; srgb[tl & (mx < .3)] = (.45, .03, .03); w = hd & (mx < .45); srgb[w] = srgb[w] * .5 + np.array([.42, .44, .46]) # lensa lampu depan bening, bukan hitam
    ao = np.clip(ao, 0, 1); ao = (ao * 2 + np.roll(ao, 1, 0) + np.roll(ao, -1, 0) + np.roll(ao, 1, 1) + np.roll(ao, -1, 1)) / 6
    # AO menggelapkan celah
    srgb *= np.clip(.32 + .68 * np.clip(ao, 0, 1) ** .75, 0, 1)[..., None]
    ss_ = c.get('ss', 1); kecil = lambda a: a.reshape(PX // ss_, ss_, PX // ss_, ss_, -1).mean((1, 3)) # dipanggang lebih besar lalu dirata-rata: tepi warna tidak bertangga
    np.savez_compressed(f'{OUT}/{name}_peta.npz', pos=pos[::ss_, ::ss_].astype(np.float16), ons=ons[::ss_, ::ss_].astype(np.float16), code=kecil(code)[..., 0].astype(np.float16))
    def save(a, fn): a = kecil(a); im = bpy.data.images.new('s', PX // ss_, PX // ss_, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).reshape(-1)); im.filepath_raw = fn; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
    save(np.dstack([srgb, code]), f'{OUT}/{name}.png'); nx = np.clip(nrm[..., :2], -.75, .75); save(np.dstack([nx * .5 + .5, hd.astype(np.float32), 1 - tl.astype(np.float32)]), f'{OUT}/{name}_n.png')
    mean = lambda w: [round(float(v), 3) for v in (x[w].mean(), z[w].mean(), -y[w].mean())] if w.any() else None
    # LOD dan ekspor; roda kanan = roda kiri diputar 180 derajat
    lods = []; meta = dict(L=round(L, 3), W=round(W, 3), H=round(H, 3), motor=bool(motor), hd=c['lampu'][0] if 'lampu' in c else mean(hd), tl=c['lampu'][1] if 'lampu' in c else mean(tl), roda=[])
    for y0, r in axl:
        for side in sisi_[axl.index((y0, r))]: w = wheel == axl.index((y0, r)) + 1; cx = 0 if side == 0 else float(co[t[w]].reshape(-1, 3)[:, 0].mean()) * -side; meta['roda'].append([round(cx, 3), round(r, 3), round(-y0, 3), int(y0 == min(a[0] for a in axl) and not motor)])
    for lv in range(3):
        P, N, U, I = [], [], [], []
        for part in range(len(axl) + 1):
            o = lo_.copy(); o.data = lm.copy(); sc.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); ly = bm.faces.layers.int['bagian']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[ly] != lv * 100 + part], context='FACES'); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
            d = o.data; n = len(d.loops); vi = np.empty(n, int); d.loops.foreach_get('vertex_index', vi); v = np.empty(len(d.vertices) * 3); d.vertices.foreach_get('co', v); v = v.reshape(-1, 3)[vi]; nn = np.empty(n * 3); d.corner_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3); uu = np.empty(n * 2); d.uv_layers[0].data.foreach_get('uv', uu); uu = uu.reshape(-1, 2); bpy.data.objects.remove(o)
            flat = lambda q: np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)
            if part == 0: P.append(flat(v)); N.append(flat(nn)); U.append(uu); I.append(np.zeros(n)); continue
            y0, r = axl[part - 1]; base = 1 + sum(len(q) for q in sisi_[:part - 1]); P.append(flat(v)); N.append(flat(nn)); U.append(uu); I.append(np.full(n, base))
            if len(sisi_[part - 1]) == 2: q = v.copy(); q[:, 0] *= -1; q[:, 1] = 2 * y0 - q[:, 1]; m2 = nn * np.array([-1, -1, 1]); P.append(flat(q)); N.append(flat(m2)); U.append(uu); I.append(np.full(n, base + 1))
        lods.append([np.concatenate(a) for a in (P, N, U, I)])
    np.savez_compressed(f'{OUT}/{name}.npz', meta=json.dumps(meta), **{f'{a}{i}': l[j].astype(np.float32) for i, l in enumerate(lods) for j, a in enumerate('pnui')}); print('JADI', name, round(time.time() - t0), 'd LOD', [len(l[0]) // 3 for l in lods], 'lampu', meta['hd'], meta['tl'], 'meleset %.3f' % miss.mean(), flush=True)
for q in NAMES:
    try: go(q)
    except Exception: import traceback; print('GAGAL', q, traceback.format_exc()[-900:], flush=True)
