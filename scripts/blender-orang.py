# Orang Jakarta: tubuh, kulit, baju, dan rambut MakeHuman (CC0) dirakit, lengan diturunkan, bobot ayunan untuk shader, versi dekat dan jauh; jilbab dibuat di sini.
# Blender -b --factory-startup -P scripts/blender-orang.py -- <folder data MakeHuman> <folder aset> <keluaran.glb>   lalu scripts/pack-orang.py untuk atlasnya
import bpy, bmesh, sys, math, json, os, re, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from orang_bagian import CELANA
MH, AS, OUT = sys.argv[sys.argv.index('--') + 1:][:3]
SEL = dict(kulit=(0, 0, 1024, 1024), baju=(1024, 0, 768, 768), baju1=(1024, 0, 512, 512), baju2=(1536, 0, 512, 512), rambut=(1024, 768, 512, 256), sepatu=(1536, 768, 256, 256), mata=(1792, 768, 128, 128), alis=(1920, 768, 128, 128), bulu=(1792, 896, 128, 128), kain=(1920, 896, 128, 128))
ORANG = {
 'pria1': dict(target={'asian-male-young': 1}, tinggi=1.69, baju=[('clothes/male_casualsuit06', 'baju')], rambut='short01', sepatu='shoes05', alis='eyebrow001'),
 'pria2': dict(target={'asian-male-old': .35, 'asian-male-young': .65, 'universal-male-young-averagemuscle-maxweight': .4}, tinggi=1.66, baju=[('clothes/male_casualsuit03', 'baju')], rambut='short02', sepatu='shoes01', alis='eyebrow006'),
 'pria3': dict(target={'asian-male-young': 1, 'universal-male-young-minmuscle-averageweight': .5}, tinggi=1.71, baju=[('clothes/male_casualsuit05', 'baju')], rambut='short04', sepatu='shoes04', alis='eyebrow009'),
 'wanita1': dict(target={'asian-female-young': 1}, tinggi=1.58, baju=[('clothes/female_elegantsuit01', 'baju')], rambut='long01', sepatu='shoes03', alis='eyebrow002'),
 'wanita2': dict(target={'asian-female-young': 1, 'universal-female-young-averagemuscle-maxweight': .25}, tinggi=1.55, baju=[('clothes/female_casualsuit01', 'baju')], rambut='ponytail01', sepatu='shoes06', alis='eyebrow011'),
 'wanita3': dict(target={'asian-female-young': 1}, tinggi=1.56, baju=[('clothes/toigo_fisherman_sweater', 'baju1'), ('clothes/toigo_wool_pants', 'baju2')], rambut=None, sepatu='shoes03', alis='eyebrow002', jilbab=True),
 'polisi': dict(target={'asian-male-young': 1, 'universal-male-young-averagemuscle-maxweight': .2}, tinggi=1.72, baju=[('clothes/male_casualsuit01', 'baju')], rambut='short01', sepatu='shoes03', alis='eyebrow006', dekat=True)}

def obj(path):
    V, T, F, G, g = [], [], [], [], ''
    for l in open(path):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': T.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f': q = [[int(k) if k else 0 for k in (x + '//').split('/')[:2]] for x in p[1:]]; F.append(([k[0] - 1 for k in q], [k[1] - 1 for k in q])); G.append(g)
    return np.array(V), np.array(T), F, G
BV, BT, BF, BG = obj(MH + '/base.obj'); NV = len(BV); JO = {}
for (v, _), g in zip(BF, BG):
    if g.startswith('joint-'): JO.setdefault(g[6:], set()).update(v)
w = json.load(open(MH + '/default_weights.mhw'))['weights']; W = {k: np.zeros(NV) for k in ('tungkai', 'betis', 'lengan', 'bawah', 'kepala')}
KEL = {'tungkai': r'upperleg|lowerleg|foot|toe', 'betis': r'lowerleg|foot|toe', 'lengan': r'upperarm|lowerarm|wrist|metacarpal|finger', 'bawah': r'lowerarm|wrist|metacarpal|finger', 'kepala': r'head|neck0[23]|jaw|oris|eye|special|orbic|levator|ocul|risor|tongue'}
for b, l in w.items():
    a = np.array(l, float).reshape(-1, 2)
    for k, r in KEL.items():
        if re.match(r, b): np.add.at(W[k], a[:, 0].astype(int), a[:, 1])
jml = np.zeros(NV)
for l in w.values(): a = np.array(l, float).reshape(-1, 2); np.add.at(jml, a[:, 0].astype(int), a[:, 1])
for k in W: W[k] /= np.maximum(jml, 1e-6) # titik bantu pakaian di data asli berbobot tidak sampai 1
def target(n): a = np.loadtxt(f'{MH}/{n}.target', comments='#', ndmin=2); D = np.zeros((NV, 3)); D[a[:, 0].astype(int)] = a[:, 1:4]; return D
def cloth(path, B): # .mhclo: tiap titik = barisentrik tiga titik tubuh + geseran berskala
    f = [x for x in os.listdir(path) if x.endswith('.mhclo')][0]; sc = np.ones(3); R, W3, D, hapus, mode, of = [], [], [], [], '', None
    for l in open(f'{path}/{f}', errors='replace'):
        p = l.split()
        if not p or p[0] == '#': continue
        if p[0] == 'obj_file': of = p[1]
        elif p[0] in ('x_scale', 'y_scale', 'z_scale'): k = 'xyz'.index(p[0][0]); sc[k] = abs(B[int(p[1])][k] - B[int(p[2])][k]) / float(p[3])
        elif p[0] == 'verts': mode = 'v'
        elif p[0] == 'delete_verts': mode = 'd'
        elif mode == 'v' and re.match(r'^\d+$', p[0]):
            if len(p) == 1: R.append([int(p[0])] * 3); W3.append([1, 0, 0]); D.append([0, 0, 0])
            else: R.append([int(x) for x in p[:3]]); W3.append([float(x) for x in p[3:6]]); D.append([float(x) for x in p[6:9]] if len(p) > 6 else [0, 0, 0])
        elif mode == 'd':
            t = ' '.join(p).replace(' - ', '-').split()
            for x in t: a = [int(y) for y in x.split('-')]; hapus += range(a[0], a[-1] + 1)
    R, W3, D = np.array(R), np.array(W3), np.array(D); V = (B[R] * W3[:, :, None]).sum(1) + D * sc; _, T, F, _ = obj(f'{path}/{of}'); return V, T, F, (R, W3), hapus
S3 = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
bpy.ops.wm.read_factory_settings(use_empty=True); jadi = []
for nama, c in ORANG.items():
    B = BV + sum(target(t) * k for t, k in c['target'].items()); body = sorted({v for (f, _), g in zip(BF, BG) if g == 'body' for v in f}); lo, hi = B[body][:, 1].min(), B[body][:, 1].max(); s = c['tinggi'] / (hi - lo); J = {k: B[sorted(v)].mean(0) for k, v in JO.items()}
    bagian = []; hapus = set() # (V, T, F, bobot, sel, kelas, target segitiga)
    bob = lambda RW: {k: (v[RW[0]] * RW[1]).sum(1) for k, v in W.items()}
    for path, sel in c['baju']: V, T, F, RW, h = cloth(f'{AS}/{path}', B); hapus |= set(h); bagian.append((V, T, F, bob(RW), sel, 'baju', 2600 if len(c['baju']) == 1 else 1500))
    for path, sel, kls, n in ((f"hair/{c['rambut']}" if c['rambut'] else None, 'rambut', .25, 1100), (f"clothes/{c['sepatu']}", 'sepatu', 0, 420), ('eyes/low-poly', 'mata', 0, 999), (f"eyebrows/{c['alis']}", 'alis', .25, 999), ('eyelashes/eyelashes01', 'bulu', .25, 999)):
        if path: V, T, F, RW, h = cloth(f'{AS}/{path}', B); hapus |= set(h) if sel != 'mata' else set(); bagian.append((V, T, F, bob(RW), sel, kls, n))
    mulut = lambda t: (lambda u, v: (u > .74 and v > .85) or (u < .16 and .35 < v < .47) or (.24 < u < .45 and .62 < v < .83))(*(BT[t].mean(0) * [1, -1] + [0, 1])) # rongga mulut dan bagian yang tak pernah terlihat
    kf = [f for f, g in zip(BF, BG) if g == 'body' and not mulut(f[1]) and not all(v in hapus for v in f[0])]; bagian.append((B, BT, kf, W, 'kulit', .75, 2300))
    # lengan turun: putar di bahu lalu siku
    pose = []
    for V, T, F, w_, sel, kls, n in bagian:
        V = V.copy()
        for sd, g in (('l', 1), ('r', -1)):
            sh, el, wr = J[f'{sd}-shoulder'], J[f'{sd}-elbow'], J[f'{sd}-hand']; rot = lambda P, o, a: o + (P - o) @ np.array([[math.cos(a), math.sin(a), 0], [-math.sin(a), math.cos(a), 0], [0, 0, 1]]); d = el - sh; a1 = -math.pi / 2 + math.radians(9) - math.atan2(d[1], d[0] * g); a1 *= g
            m = w_['lengan'] * (V[:, 0] * g > 0); V = V + (rot(V, sh, a1) - V) * m[:, None]; e2, w2 = rot(el, sh, a1), rot(wr, sh, a1); d = w2 - e2; a2 = (-math.pi / 2 + math.radians(3) - math.atan2(d[1], d[0] * g)) * g; m = w_['bawah'] * (V[:, 0] * g > 0); V = V + (rot(V, e2, a2) - V) * m[:, None]
            # ayunan depan-belakang: di data asli siku sudah menekuk ke depan; lengan atas dibuat hampir tegak, lengan bawah 12 derajat ke depan
            maju = lambda P, o, a: o + (P - o) @ np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); sudut = lambda d: math.atan2(d[2], -d[1]); w3 = rot(w2, e2, a2); b1 = math.radians(-3) - sudut(e2 - sh); M = w_['lengan'] * (V[:, 0] * g > 0); V = V + (maju(V, sh, b1) - V) * M[:, None]; e3, w3 = maju(e2, sh, b1), maju(w3, sh, b1); b2 = math.radians(12) - sudut(w3 - e3); V = V + (maju(V, e3, b2) - V) * m[:, None]
        pose.append(((V - [0, lo, 0]) * s, T, F, w_, sel, kls, n))
    bagian = pose
    def bvh_dari(sels): # permukaan gabungan bagian tertentu
        P, tri = [], []
        for V, T, F, w_, sel, kls, n in bagian:
            if sel in sels: b = len(P); P += V.tolist(); tri += [[b + v for v in f] for f, _ in F]
        return BVHTree.FromPolygons([Vector(p) for p in P], tri)
    def arah(V, F): # normal titik
        N = np.zeros_like(V)
        for f, _ in F: n = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]); np.add.at(N, f, n)
        return N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12)
    pg = (J['l-upper-leg'][1] - lo) * s; ada = {b[4]: k for k, b in enumerate(bagian)}
    if 'baju2' in ada: # baju di luar celana: pinggang celana yang tersembunyi dibuang, ujung baju dilonggarkan
        k = ada['baju1']; V, T, F, w_, *r = bagian[k]; N = arah(V, F); V += N * (.012 * np.clip((pg + .32 - V[:, 1]) / .2, 0, 1))[:, None]; bawah = V[:, 1].min(); k = ada['baju2']; V, T, F, w_, *r = bagian[k]; bagian[k] = (V, T, [f for f in F if min(V[v][1] for v in f[0]) < bawah + .035], w_, *r)
    k = ada['kulit']; V, T, F, w_, *r = bagian[k]; kain = bvh_dari(('baju', 'baju1', 'baju2', 'sepatu')); N = arah(V, F); ttp = {}
    for v in {v for f, _ in F for v in f}: q, n = Vector(V[v]), Vector(N[v]); ttp[v] = kain.ray_cast(q - n * .012, n, .075)[0] is not None
    V = V.copy(); F = [f for f in F if not all(ttp[v] for v in f[0])] # kulit di balik kain dibuang; di tepinya ditarik ke dalam
    if c['rambut']: rb = bvh_dari(('rambut',))
    for v, t in ttp.items():
        if t or (c['rambut'] and V[v][1] > c['tinggi'] - .2 and rb.ray_cast(Vector(V[v] - N[v] * .014), Vector(N[v]), .05)[0]): V[v] -= N[v] * (.009 if t else .013)
    bagian[k] = (V, T, F, w_, *r)
    if c.get('jilbab'): # kain dari ubun-ubun, membingkai wajah, jatuh di bahu dan dada
        bvh = bvh_dari(('kulit', 'baju1')); kep = (J['head'] - [0, lo, 0]) * s; atas = c['tinggi']; pus = Vector((0, atas - .105, kep[2] + .028)); NK, NR = 64, 24; R = np.zeros((NR, NK, 3))
        for i in range(NR):
            for j in range(NK):
                th = j / NK * 2 * math.pi
                if i < 12: # kepala: dari ubun-ubun ke dagu dan tengkuk
                    e = math.radians(90 - i * 12.2); d = Vector((math.sin(th) * math.cos(e), math.sin(e), math.cos(th) * math.cos(e))); hit = bvh.ray_cast(pus + d * .6, -d, .6); r = (hit[0] - pus).length if hit[0] else .1; R[i, j] = pus + d * (max(r, .085) + .011)
                else:
                    u = (i - 11) / (NR - 12); fr = math.cos(th); rad = .075 + u * (.115 + .05 * max(0, fr) + .03 * abs(math.sin(th))); q = Vector((math.sin(th) * rad, 0, math.cos(th) * rad + pus.z - .035 * (1 - max(0, fr)))); hit = bvh.ray_cast(Vector((q.x, atas - .235, q.z)), Vector((0, -1, 0)), .7); y = hit[0].y + .013 if hit[0] else -1; bts = atas - .225 - u * (.17 + .06 * max(0, fr)); R[i, j] = (q.x, max(y, bts) if y > 0 else bts, q.z)
        for _ in range(5):
            Q = R.copy(); Q[1:-1] = (R[1:-1] * 2 + R[:-2] + R[2:] + np.roll(R, 1, 1)[1:-1] + np.roll(R, -1, 1)[1:-1]) / 6; R = Q
        nr = np.cross(np.roll(R, -1, 1) - np.roll(R, 1, 1), np.gradient(R, axis=0)); nr /= np.linalg.norm(nr, axis=2)[:, :, None] + 1e-9; nr *= np.sign((nr * (R - np.array(pus))).sum(2))[:, :, None]; jj = np.arange(NK) / NK * 2 * math.pi; ii = np.arange(NR)
        lip = (np.sin(jj[None] * 9 + ii[:, None] * .55) * .5 + np.sin(jj[None] * 5 - ii[:, None] * .8) * .5) * S3((ii[:, None] - 9) / 8) * .007; R += nr * lip[:, :, None]
        for i in range(NR):
            for j in range(NK): # tidak tembus kulit atau baju
                loc, n_, _, dist = bvh.find_nearest(Vector(R[i, j]))
                if loc and (Vector(R[i, j]) - loc).dot(n_) < .017: R[i, j] = loc + n_ * .017
        muka = np.zeros((NR, NK), bool); el = 90 - ii * 12.2
        for i in range(12):
            for j in range(NK): az = math.degrees((jj[j] + math.pi) % (2 * math.pi) - math.pi); muka[i, j] = (az / 42) ** 2 + ((el[i] + 9) / 49) ** 2 < 1
        for i in range(12): # titik di tepi bukaan digeser tepat ke garis lonjong wajah
            for j in range(NK):
                if not muka[i, j] or all(muka[a, b % NK] for a in (i - 1, i, i + 1) for b in (j - 1, j, j + 1)): continue
                az = math.degrees((jj[j] + math.pi) % (2 * math.pi) - math.pi); e = el[i] + 9; k = 1 / max(.05, math.hypot(az / 42, e / 49)); th, e = math.radians(az * k), math.radians(e * k - 9); d = Vector((math.sin(th) * math.cos(e), math.sin(e), math.cos(th) * math.cos(e))); hit = bvh.ray_cast(pus + d * .6, -d, .6); R[i, j] = pus + d * ((hit[0] - pus).length + .006 if hit[0] else .1)
        F = [([i * NK + j, (i + 1) * NK + j, (i + 1) * NK + (j + 1) % NK, i * NK + (j + 1) % NK], [i * (NK + 1) + j, (i + 1) * (NK + 1) + j, (i + 1) * (NK + 1) + j + 1, i * (NK + 1) + j + 1]) for i in range(NR - 1) for j in range(NK) if not (muka[i, j] and muka[i + 1, j] and muka[i, (j + 1) % NK] and muka[i + 1, (j + 1) % NK])]
        T = np.array([[j / NK, 1 - i / (NR - 1)] for i in range(NR) for j in range(NK + 1)]); z = np.zeros(NR * NK); Vb, _, _, wb, *_ = bagian[ada['baju1']]; ln = np.array([wb['lengan'][np.argmin(((Vb - p) ** 2).sum(1))] * (i // NK >= 12) for i, p in enumerate(R.reshape(-1, 3))]).reshape(NR, NK) # ikut bahu yang berayun
        for _ in range(3): ln = (ln * 2 + np.roll(ln, 1, 1) + np.roll(ln, -1, 1)) / 4
        bagian.append((R.reshape(-1, 3), T, F, {**{k: z for k in W}, 'lengan': ln.ravel()}, 'kain', .87, 9999))
    objs = []; sd_ = []
    for g, sd in ((1, 'l'),): sh, el, wr = (J[f'{sd}-{k}'] for k in ('shoulder', 'elbow', 'hand')); U, Fb = np.linalg.norm(el - sh) * s, np.linalg.norm(wr - el) * s; Y = lambda k: (J[k][1] - lo) * s; sd_ = [Y('l-upper-leg'), Y('l-knee'), Y('l-shoulder'), Y('l-shoulder') - U * math.cos(math.radians(9)), c['tinggi'], abs(sh[0]) * s, sh[2] * s, float(Fb), Y('l-ankle'), J['l-upper-leg'][2] * s, J['l-knee'][2] * s, J['head'][2] * s]
    for V, T, F, w_, sel, kls, n in bagian:
        pakai = sorted({v for f, _ in F for v in f}); idx = {v: k for k, v in enumerate(pakai)}; P = V[pakai]; me = bpy.data.meshes.new('b'); me.from_pydata(np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).tolist(), [], [[idx[v] for v in f] for f, _ in F]); uv = me.uv_layers.new(name='UVMap'); X, Y, L, H = SEL[sel]
        q = np.array([T[t] for _, f in F for t in f]); q = np.clip(q, .003, .997); uv.data.foreach_set('uv', np.stack([(X + q[:, 0] * L) / 2048, 1 - (Y + (1 - q[:, 1]) * H) / 1024], 1).astype(np.float32).ravel()); o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o)
        for k in ('tungkai', 'betis', 'lengan'):
            g = o.vertex_groups.new(name=k)
            for a, v in enumerate(pakai):
                if w_[k][v] > .01: g.add([a], float(min(1, w_[k][v])), 'REPLACE')
        tr = sum(len(p.vertices) - 2 for p in me.polygons)
        if tr > n:
            m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n / tr
            if sel == 'kulit': # muka dan tangan lebih rapat
                g = o.vertex_groups.new(name='jaga'); ym = J['head'][1] * s - lo * s - .02
                for a, v in enumerate(pakai): g.add([a], float(1 if P[a][1] < ym else .25 if P[a][2] > J['head'][2] * s else .8), 'REPLACE')
                m.vertex_group = 'jaga'; m.vertex_group_factor = 1
        bpy.context.view_layer.objects.active = o; dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o.modifiers.clear(); o.data = me2; kl = me2.attributes.new('kelas', 'FLOAT', 'FACE'); hip = (J['l-upper-leg'][1] - lo) * s
        gi = {g.name: g.index for g in o.vertex_groups}; bw = [{g.group: g.weight for g in v.groups} for v in me2.vertices]
        for p in me2.polygons: kl.data[p.index].value = kls if kls != 'baju' else (.5 if CELANA[c['baju'][sel == 'baju2'][0].split('/')[-1]](*[(lambda q: ((q[0] * 2048 - SEL[sel][0]) / SEL[sel][2], ((1 - q[1]) * 1024 - SEL[sel][1]) / SEL[sel][3])[ax])(np.mean([me2.uv_layers[0].data[l].uv for l in p.loop_indices], 0)) for ax in (0, 1)]) else 1)
        objs.append(o)
    for o in bpy.data.objects: o.select_set(o in objs)
    bpy.context.view_layer.objects.active = objs[-1]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = nama; o.data.name = nama
    def selesai(o):
        me = o.data; gi = {g.name: g.index for g in o.vertex_groups}; ay = me.attributes.new('_ayun', 'FLOAT_VECTOR', 'POINT'); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); kl = me.attributes['kelas']
        for v in me.vertices: q = {g.group: g.weight for g in v.groups}; sd = 1 if v.co.x > 0 else -1; ay.data[v.index].vector = (sd * q.get(gi['tungkai'], 0) * float(S3(abs(v.co.x) / .045)) if q.get(gi['betis'], 0) < .3 else sd * q.get(gi['tungkai'], 0), q.get(gi['betis'], 0), sd * q.get(gi['lengan'], 0))
        for p in me.polygons:
            p.use_smooth = True
            for l in p.loop_indices: ca.data[l].color = (1, 1, 1, kl.data[p.index].value)
        me.attributes.remove(me.attributes['kelas']); me.color_attributes.active_color = me.color_attributes['Color']; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    j = o.copy(); j.data = o.data.copy(); j.name = nama + '_jauh'; bpy.context.scene.collection.objects.link(j); m = j.modifiers.new('d', 'DECIMATE'); m.ratio = 900 / sum(len(p.vertices) - 2 for p in j.data.polygons); dg = bpy.context.evaluated_depsgraph_get(); d2 = bpy.data.meshes.new_from_object(j.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); j.modifiers.clear(); j.data = d2
    selesai(o); selesai(j); jadi += [o] if c.get('dekat') else [o, j]; o['sendi'] = j['sendi'] = [round(float(x), 4) for x in sd_]; print('ORANG', nama, 'sendi', list(o['sendi']), 'segitiga', len(o.data.polygons), len(j.data.polygons), flush=True)
for o in bpy.data.objects: o.select_set(o in jadi)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_materials='NONE', export_attributes=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_yup=True, export_extras=True)
