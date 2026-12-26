# Pohon dekat kamera: model pindai Poly Haven (CC0) jutaan segitiga -> batang ringkas + kartu rumpun daun yang dipotret dari model yang sama.
# Blender -b --factory-startup -P scripts/blender-pohon.py -- <folder model> <folder keluaran>
import bpy, json, math, sys, numpy as np
from mathutils import Vector, Matrix
SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:2]; rng = np.random.default_rng(4)
CFG = {'street': dict(src='tree_small_02', vox=.36, kayu=2600, ranting=(90, 2400), tepi=.33), 'wide': dict(src='jacaranda_tree', vox=1.45, kayu=4200, ranting=(46, 2200), tepi=.3)}

def baca(n):
    d = json.load(open(f'{SRC}/{n}/{n}.gltf')); f = open(f'{SRC}/{n}/' + d['buffers'][0]['uri'], 'rb').read(); T = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}; W = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
    def acc(i): a = d['accessors'][i]; v = d['bufferViews'][a['bufferView']]; w = W[a['type']]; return np.frombuffer(f, T[a['componentType']], a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
    out = {}
    for p in d['meshes'][0]['primitives']: k = d['materials'][p['material']]['name'].split('_')[-1]; P = acc(p['attributes']['POSITION']).astype(np.float64); out[k] = (np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1), acc(p['attributes']['TEXCOORD_0']) * [1, -1] + [0, 1], acc(p['indices']).reshape(-1, 3).astype(np.int64))
    return out
def pulau(P, F): # nomor pulau tiap segitiga (titik dilebur menurut letak)
    _, u = np.unique(np.round(P * 5000).astype(np.int64), axis=0, return_inverse=True); u = u.reshape(-1); G = u[F]; L = np.arange(u.max() + 1)
    while True:
        m = L[G].min(1); N = L.copy(); np.minimum.at(N, G.ravel(), np.repeat(m, 3)); N = N[N]
        if (N == L).all(): return L[G[:, 0]]
        L = N
def jaring(nama, P, U, F, N=None):
    pakai, inv = np.unique(F, return_inverse=True); me = bpy.data.meshes.new(nama); me.vertices.add(len(pakai)); me.vertices.foreach_set('co', P[pakai].ravel()); n = len(F); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', inv.ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(n) * 3)
    uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', U[F.ravel()].astype(np.float32).ravel()); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(n, bool)); o = bpy.data.objects.new(nama, me); bpy.context.scene.collection.objects.link(o)
    if N is not None: me.normals_split_custom_set_from_vertices(N[pakai].tolist())
    return o
def sederhana(o, target, lebur=1e-4):
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=lebur); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=lebur); print('  sisi terbuka', sum(e.is_boundary for e in bm.edges), 'dari', len(bm.edges), 'segitiga', len(bm.faces)); bm.to_mesh(o.data); bm.free()
    for _ in range(4): # sekali jalan sering berhenti sebelum target
        if len(o.data.polygons) <= target * 1.1: break
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target / len(o.data.polygons); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    me = o.data; me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); return o
def buang_serpihan(o, asli, tol): # segitiga yang membentang jauh dari ranting aslinya
    import bmesh; from mathutils.bvhtree import BVHTree; me = asli.data; bvh = BVHTree.FromPolygons([v.co[:] for v in me.vertices], [p.vertices[:] for p in me.polygons]); bm = bmesh.new(); bm.from_mesh(o.data)
    def jauh(f): c = f.calc_center_median(); return max((bvh.find_nearest(q)[3] or 9) for q in (c, *[(e.verts[0].co + e.verts[1].co) / 2 for e in f.edges])) > tol
    x = [f for f in bm.faces if jauh(f)]; print('  serpihan', len(x), 'dari', len(bm.faces)); bmesh.ops.delete(bm, geom=x, context='FACES'); bm.to_mesh(o.data); bm.free(); bpy.data.objects.remove(asli)
def bahan(gambar, potong=False, relief=None): # potong: latar hitam teksturnya tembus pandang; relief = (peta normal, sumbu kanan, sumbu atas): menggambar arah permukaan terhadap kartunya
    m = bpy.data.materials.new('b'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = lambda t: nt.nodes.new('ShaderNode' + t); K = nt.links.new; t = N('TexImage'); t.image = bpy.data.images.load(gambar, check_existing=True); e = N('OutputMaterial'); d = N('BsdfDiffuse' if not relief else 'Emission'); K(d.outputs[0], e.inputs[0])
    if not relief: K(t.outputs[0], d.inputs[0])
    else:
        n = N('TexImage'); n.image = bpy.data.images.load(relief[0], check_existing=True); n.image.colorspace_settings.name = 'Non-Color'; nm = N('NormalMap'); K(n.outputs[0], nm.inputs[1]); g = N('NewGeometry'); c = N('CombineColor'); c.inputs[2].default_value = 1
        for k in (0, 1): v = N('VectorMath'); v.operation = 'DOT_PRODUCT'; K(nm.outputs[0], v.inputs[0]); v.inputs[1].default_value = relief[1 + k]; b = N('Math'); b.operation = 'MULTIPLY_ADD'; K(g.outputs['Backfacing'], b.inputs[0]); b.inputs[1].default_value = -1; b.inputs[2].default_value = .5; q = N('Math'); q.operation = 'MULTIPLY_ADD'; K(v.outputs['Value'], q.inputs[0]); K(b.outputs[0], q.inputs[1]); q.inputs[2].default_value = .5; K(q.outputs[0], c.inputs[k]) # sisi belakang dibalik
        K(c.outputs[0], d.inputs[0])
    if potong: s = N('SeparateColor'); K(t.outputs[0], s.inputs[0]); r = N('MapRange'); r.inputs[1].default_value = .02; r.inputs[2].default_value = .055; K(s.outputs[1], r.inputs[0]); x = N('MixShader'); K(r.outputs[0], x.inputs[0]); K(N('BsdfTransparent').outputs[0], x.inputs[1]); K(d.outputs[0], x.inputs[2]); K(x.outputs[0], e.inputs[0])
    return m

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.device = 'CPU'; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = sc.render.resolution_y = 1536; sc.cycles.transparent_max_bounces = 24; sc.render.image_settings.color_mode = 'RGBA'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.25
cam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam; jadi = []
for kind, c in CFG.items():
    D = baca(c['src']); tex = f"{SRC}/{c['src']}/textures/{c['src']}_"; tP, tU, tF = D['trunk']; lP, lU, lF = D['leaves']; bP, bU, bF = D['branches']; tinggi = max(lP[:, 2].max(), tP[:, 2].max()); dasar = tP[:, 2].min()
    # batang + cabang utama
    batang = sederhana(jaring('t', tP, tU, tF), c['kayu']); L = pulau(bP, bF); n = np.bincount(L); ids = np.nonzero(n)[0]; C = bP[bF].mean(1); lo = np.full((len(n), 3), 1e9); hi = np.full((len(n), 3), -1e9); np.minimum.at(lo, L, C); np.maximum.at(hi, L, C); besar = np.linalg.norm(hi - lo, axis=1); besar[n == 0] = 0; pilih = np.argsort(-besar)[:c['ranting'][0]]; keep = np.isin(L, pilih)
    ranting = sederhana(jaring('r', bP, (bU % 1) * .11 + [.44, .44], bF[keep]), c['ranting'][1], .06 if kind == 'wide' else 1e-4); buang_serpihan(ranting, jaring('asli', bP, bU, bF[keep]), .0035 * tinggi); print(kind, 'pulau ranting', len(ids), 'batang', len(batang.data.polygons), 'ranting', len(ranting.data.polygons))
    # rumpun daun: satu kartu per sel yang cukup rimbun
    fc = lP[lF].mean(1); key = np.floor(fc / c['vox']).astype(np.int64); uk, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1); mid = np.stack([np.bincount(inv, fc[:, k]) for k in range(3)], 1) / cnt[:, None]; ok = cnt > np.median(cnt) * .3; mid, cnt = mid[ok], cnt[ok]; pusat = np.array([*np.average(mid, 0, cnt)[:2], mid[:, 2].min() + .35 * np.ptp(mid[:, 2])]); arah = mid - pusat; arah /= np.linalg.norm(arah, axis=1)[:, None]
    S = c['vox'] * 1.9; rim = np.argsort(-cnt * (np.linalg.norm((mid - pusat) / np.ptp(mid, 0), axis=1) > c['tepi']))[:60]; ambil = [rim[0]]
    for i in rim: # empat contoh yang saling berjauhan
        if len(ambil) < 4 and all(np.linalg.norm(mid[i] - mid[j]) > c['vox'] * 3 for j in ambil): ambil.append(i)
    daun, kulit = bahan(tex + 'leaves_diff_1k.jpg', True), bahan(tex + ('branch' if kind == 'street' else 'branches') + '_diff_1k.jpg')
    for q, i in enumerate(ambil):
        p, a = mid[i], arah[i]; sel = np.nonzero((np.abs(fc - p) < S * .62).all(1))[0]; I = pulau(lP, lF[sel]); _, I = np.unique(I, return_inverse=True); I = I.reshape(-1); m = np.stack([np.bincount(I, fc[sel][:, k]) for k in range(3)], 1) / np.bincount(I)[:, None]; r = m - p; r -= (r @ a)[:, None] * a; dalam = np.linalg.norm(r, axis=1) < S * (.36 + .1 * rng.random(len(m))); F = lF[sel[dalam[I]]]
        o = jaring('contoh', lP, lU, F); o.data.materials.append(daun); B = np.linalg.norm(bP[bF].mean(1) - p, axis=1) < S * .4; o2 = jaring('contoh2', bP, bU, bF[B]) if B.any() else None
        if o2: o2.data.materials.append(kulit)
        for x in (batang, ranting): x.hide_render = True
        cam.data.ortho_scale = S; cam.matrix_world = Matrix.Translation(Vector(p + a * S * 3)) @ Vector(a).to_track_quat('Z', 'Y').to_matrix().to_4x4(); sc.render.filepath = f'{OUT}/daun_{kind}_{q}.png'; bpy.ops.render.render(write_still=True)
        R = cam.matrix_world.to_3x3(); X, Y = R.col[0][:], R.col[1][:]; o.data.materials[0] = bahan(tex + 'leaves_diff_1k.jpg', True, (tex + 'leaves_nor_gl_1k.jpg', X, Y)); kb = 'branch' if kind == 'street' else 'branches'
        if o2: o2.data.materials[0] = bahan(tex + kb + '_diff_1k.jpg', False, (tex + kb + '_nor_gl_1k.jpg', X, Y))
        sc.view_settings.view_transform = 'Raw'; sc.render.filepath = f'{OUT}/relief_{kind}_{q}.png'; bpy.ops.render.render(write_still=True); sc.view_settings.view_transform = 'Standard'
        for x in (o, o2):
            if x: bpy.data.objects.remove(x)
        print(kind, 'contoh', q, len(F))
    V, UV, NN, FF = [], [], [], []
    for k, (p, a) in enumerate(zip(mid, arah)):
        for t in range(2 if rng.random() < .75 else 1):
            nrm = a * (.8 if t == 0 else .15) + rng.normal(size=3) * .5; nrm /= np.linalg.norm(nrm); up = np.array([0, 0, 1.]) + rng.normal(size=3) * .5; r = np.cross(up, nrm); r /= np.linalg.norm(r); u = np.cross(nrm, r); s = S * .5 * (.88 + .35 * rng.random()); g = rng.integers(4); fx = rng.random() < .5; b = len(V)
            for (x, y) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                v = p + (r * x + u * y) * s; V.append(v); sx = -x if fx else x; UV.append(((g % 2 + .5 + sx * .485) / 2, (g // 2 + .5 + y * .485) / 2)); h = (v - pusat) / np.ptp(mid, 0); h = h / np.linalg.norm(h) * .8 + np.array([0, 0, .35]); NN.append(h / np.linalg.norm(h))
            FF += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    V, UV, NN, FF = map(np.array, (V, UV, NN, FF)); kartu = jaring(kind + '_daun', V, UV, FF, NN); H = tinggi - dasar
    bpy.ops.object.select_all(action='DESELECT'); batang.select_set(True); ranting.select_set(True); bpy.context.view_layer.objects.active = batang; bpy.ops.object.join(); batang.name = kind + '_kayu'
    for o in (batang, kartu): o.data.transform(Matrix.Scale(1 / H, 4) @ Matrix.Translation((0, 0, -dasar))); o.hide_render = False; jadi.append(o)
    print(kind, 'kartu', len(FF), 'kayu', len(batang.data.polygons), 'tinggi asli %.1f' % H)
bpy.ops.object.select_all(action='DESELECT')
for o in jadi: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/pohon.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True)
