"""Pahat patung: tubuh MakeHuman (CC0) dengan tulang penuh (lengan, siku, jari, lutut), pakaian yang lipatannya jadi bentuk sungguhan, kain jatuh, dan kuda berangka. Dipakai blender-monumen.py.
Meter, z ke atas, muka ke -y; kanan sosok = -x. Arah anggota badan ditulis sebagai vektor dunia, jadi pose mudah dicocokkan dengan foto."""
import bpy, bmesh, math, os, json, re, numpy as np
MH = os.environ.get('MH_DATA', '/private/tmp/claude-502/s/687375169641/scratchpad/mh'); AS = os.environ.get('MH_ASET', '/private/tmp/claude-502/s/687375169641/scratchpad/mhx'); TAU = math.tau
sat = lambda v: np.asarray(v, float) / (np.linalg.norm(v) or 1); hal = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))
def putar(s, a): s = sat(s); c, q = math.cos(a), math.sin(a); K = np.array([[0, -s[2], s[1]], [s[2], 0, -s[0]], [-s[1], s[0], 0]]); return np.eye(3) + q * K + (1 - c) * K @ K
def ke(a, b, t=1.0): # putaran terpendek dari arah a ke arah b, sebagian t
    a, b = sat(a), sat(b); s = np.cross(a, b); d = float(np.clip(a @ b, -1, 1)); return putar(s if np.linalg.norm(s) > 1e-6 else (0, 0, 1), math.acos(d) * t)
def euler(x=0, y=0, z=0): x, y, z = map(math.radians, (x, y, z)); return putar((0, 0, 1), z) @ putar((0, 1, 0), y) @ putar((1, 0, 0), x)
def derau(P, f, seed=0): # derau mulus 3D dari jumlah gelombang acak
    r = np.random.default_rng(seed); D = r.normal(size=(9, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; return sum(np.sin(P @ d * f * k + p) / k for d, k, p in zip(D, r.uniform(.6, 1.9, 9), r.uniform(0, TAU, 9))) / 4
def baca_obj(path):
    V, T, F, G, g = [], [], [], [], ''
    for l in open(path):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': T.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f': q = [[int(k) if k else 0 for k in (x + '//').split('/')[:2]] for x in p[1:]]; F.append(([k[0] - 1 for k in q], [k[1] - 1 for k in q])); G.append(g)
    return np.array(V), np.array(T), F, G
def muluskan(V, F, uv=None, tingkat=1): # Catmull-Clark; mengembalikan titik, muka, uv rata-rata tiap titik
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); 
    if uv is not None: L = me.uv_layers.new(name='u'); L.data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = tingkat; m2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    P = np.empty(len(m2.vertices) * 3); m2.vertices.foreach_get('co', P); n = len(m2.loops); lv = np.empty(n, np.int64); m2.loops.foreach_get('vertex_index', lv); U = None
    if uv is not None: u = np.empty(n * 2); m2.uv_layers[0].data.foreach_get('uv', u); U = (lv, u.reshape(-1, 2))
    return P.reshape(-1, 3), [tuple(p.vertices) for p in m2.polygons], U
def normal(V, F): # normal titik
    N = np.zeros_like(V)
    for k in {len(f) for f in F}: Q = np.array([f for f in F if len(f) == k]); n = np.cross(V[Q[:, 1]] - V[Q[:, 0]], V[Q[:, 2]] - V[Q[:, 0]]) + (np.cross(V[Q[:, 2]] - V[Q[:, 0]], V[Q[:, 3]] - V[Q[:, 0]]) if k > 3 else 0); [np.add.at(N, Q[:, i], n) for i in range(k)]
    return N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
def susut(V, F, n): # sederhanakan sampai ±n segitiga
    F = [t for f in F for t in ([f] if len(f) == 3 else [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)])]; p = sorted({i for f in F for i in f}); k = {i: j for j, i in enumerate(p)}; V = np.asarray(V)[p]; F = [tuple(k[i] for i in f) for f in F]
    me = bpy.data.meshes.new('d'); me.from_pydata([tuple(v) for v in V], [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=2e-5); bm.to_mesh(me); bm.free()
    if len(me.polygons) <= n: return np.array([v.co for v in me.vertices]), [tuple(p.vertices) for p in me.polygons]
    o = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n / len(me.polygons); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); r = np.array([v.co for v in m2.vertices]), [tuple(p.vertices) for p in m2.polygons]; bpy.data.objects.remove(o); return r

class Rangka: # tulang: kepala sendi, induk, bobot; G = putaran dunia tiap tulang (yang tidak disebut mengikuti induknya)
    def __init__(s, sendi, induk): s.h, s.p = sendi, induk; s.urut = []; [s._u(b) for b in induk]
    def _u(s, b):
        if b in s.urut: return
        if s.p[b]: s._u(s.p[b])
        s.urut.append(b)
    def pose(s, G):
        R, X = {}, {}
        for b in s.urut: q = s.p[b]; R[b] = np.asarray(G[b]) if b in G else (R[q] if q else np.eye(3)); X[b] = X[q] + R[q] @ (s.h[b] - s.h[q]) if q else s.h[b].copy()
        s.R, s.X = R, X; return s
    def kulit(s, V, W): # W: {tulang: bobot tiap titik}
        O, J = np.zeros_like(V), np.zeros(len(V))
        for b, w in W.items():
            i = np.nonzero(w > 1e-5)[0]
            if len(i): O[i] += w[i, None] * ((V[i] - s.h[b]) @ s.R[b].T + s.X[b]); J[i] += w[i]
        return O / np.maximum(J, 1e-6)[:, None]
_tinggi = {}
def relief(path): # peta normal -> tinggi (piksel) dengan Frankot-Chellappa
    if path in _tinggi: return _tinggi[path]
    im = bpy.data.images.load(path); w, h = im.size; k = max(1, max(w, h) // 1024); A = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(A); A = A.reshape(h, w, 4)[::k, ::k, :3]; n = A * 2 - 1; hampa = A.sum(2) < .05; z = np.maximum(n[..., 2], .25); p, q = -n[..., 0] / z, -n[..., 1] / z; p[hampa] = q[hampa] = 0; fx, fy = np.meshgrid(np.fft.fftfreq(p.shape[1]) * TAU, np.fft.fftfreq(p.shape[0]) * TAU); D = fx ** 2 + fy ** 2; D[0, 0] = 1
    H = np.real(np.fft.ifft2((-1j * fx * np.fft.fft2(p) - 1j * fy * np.fft.fft2(q)) / D * (D > (TAU / 180) ** 2))); _tinggi[path] = H; return H
class Orang:
    BV = None
    def __init__(s, bentuk={'asian-male-young': 1}, tinggi=1.7):
        c = Orang
        if c.BV is None:
            c.BV, c.BT, c.BF, c.BG = baca_obj(MH + '/base.obj'); sk = json.load(open(MH + '/default.mhskel')); c.JV = sk['joints']; c.induk = {b: v['parent'] for b, v in sk['bones'].items()}; c.jh = {b: v['head'] for b, v in sk['bones'].items()}; c.jt = {b: v['tail'] for b, v in sk['bones'].items()}; c.W = {}
            for b, l in json.load(open(MH + '/default_weights.mhw'))['weights'].items(): a = np.array(l, float).reshape(-1, 2); w = np.zeros(len(c.BV)); np.add.at(w, a[:, 0].astype(int), a[:, 1]); c.W[b] = w
        B = c.BV.copy()
        bentuk = dict(bentuk); otot = bentuk.pop('otot', 0)
        for t, k in bentuk.items(): a = np.loadtxt(f'{MH}/{t}.target', comments='#', ndmin=2); B[a[:, 0].astype(int)] += a[:, 1:4] * k
        badan = sorted({v for (f, _), g in zip(c.BF, c.BG) if g == 'body' for v in f}); lo, hi = B[badan][:, 1].min(), B[badan][:, 1].max(); s.asli = B; s.sk = tinggi / (hi - lo); s.lo = lo; s.B = s.dunia(B); s.t = tinggi
        s.r = Rangka({b: s.B[c.JV[j]].mean(0) for b, j in c.jh.items()}, c.induk); s.ujung = {b: s.B[c.JV[j]].mean(0) for b, j in c.jt.items()}; s.bagian = []; s.hapus = set()
        if otot: s.B = s.otot(otot)
        s.pose({})
    def otot(s, k): # pahatan otot di tubuh tegak: gumpalan lonjong (pusat, sumbu panjang, panjang, lebar, tinggi, arah hadap)
        h, u, V = s.r.h, s.ujung, s.B; N = normal(V, [f for (f, _), g in zip(Orang.BF, Orang.BG) if g == 'body']); e = s.t / 1.7; D = np.zeros(len(V)); M, BL, A, S = (0, -1, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0)
        def gumpal(p, sb, pj, lb, tg, arah): sb = sat(sb); q = V - p; a = q @ sb; r = np.sqrt(np.maximum((q * q).sum(1) - a * a, 0)); w = np.exp(-((a / (pj * e)) ** 2 + (r / (lb * e)) ** 2) ** 1.5) * np.clip(N @ sat(arah) * 1.4 + .15, 0, 1); D[:] = np.maximum(D, w * tg * e) if tg > 0 else D + w * tg * e
        for sd, x in (('L', 1), ('R', -1)):
            T = lambda px, py, pz: np.array([x * px * e, py * e, pz * e]); at = lambda a, b, t: (lambda P, Q: P + (Q - P) * t)(h[f'{a}.{sd}'], h[f'{b}.{sd}']); la, lb_ = 'upperarm01', 'lowerarm01'; Lg = h[f'{lb_}.{sd}'] - h[f'{la}.{sd}']; Lb = h[f'wrist.{sd}'] - h[f'{lb_}.{sd}']; dp = np.array(M, float); lu = sat(np.cross(Lg, M)) * (1 if np.cross(Lg, M)[2] > 0 else -1); pg = h['spine03']; py = pg[1]
            gumpal(T(.088, 0, 1.275) + [0, py - .1 * e, 0], (x, 0, -.18), .1, .058, .03, (x * .25, -1, .1)) # dada
            [gumpal(T(.034, 0, z) + [0, py - .1 * e, 0], A, .027, .03, .013, M) for z in (1.165, 1.105, 1.045)]; gumpal(T(.036, 0, .965) + [0, py - .1 * e, 0], A, .05, .034, .01, M) # perut
            [gumpal(T(.125 + i * .004, 0, 1.17 - i * .04) + [0, py - .05 * e, 0], (x * .3, 1, .5), .035, .016, .012, (x, -.5, 0)) for i in range(3)]; gumpal(T(.13, 0, 1.0) + [0, py - .02 * e, 0], A, .06, .05, .014, (x, -.4, 0)) # rusuk, pinggang
            gumpal(T(.15, 0, 1.2) + [0, py + .05 * e, 0], (x * -.35, 0, 1), .13, .07, .03, (x, .8, 0)); gumpal(T(.07, 0, 1.43) + [0, py + .03 * e, 0], (x, 0, -.35), .08, .05, .026, (0, .6, 1)); gumpal(T(.045, 0, 1.12) + [0, py + .09 * e, 0], A, .16, .03, .016, BL) # punggung
            gumpal(at(la, lb_, .12) + lu * .02 * e, Lg, .075, .075, .032, lu + dp * .3); gumpal(at(la, lb_, .56) + dp * .03 * e, Lg, .075, .045, .026, dp + lu * .2); gumpal(at(la, lb_, .5) - dp * .03 * e, Lg, .09, .045, .024, -dp); gumpal(at(lb_, 'wrist', .24) + lu * .02 * e, Lb, .075, .045, .02, lu + dp * .4); gumpal(at(lb_, 'wrist', .28) - lu * .02 * e, Lb, .08, .04, .014, -lu) # lengan
            K = 'upperleg01', 'lowerleg01', 'foot'; Lp = h[f'{K[1]}.{sd}'] - h[f'{K[0]}.{sd}']; Lt = h[f'{K[2]}.{sd}'] - h[f'{K[1]}.{sd}']; X = np.array([x, 0, 0.]); m, b = np.array(M, float), np.array(BL, float)
            gumpal(at(K[0], K[1], .5) + (X * .035 + m * .05) * e, Lp, .14, .05, .028, m + X * .6); gumpal(at(K[0], K[1], .48) + m * .06 * e, Lp, .15, .035, .022, m); gumpal(at(K[0], K[1], .8) + (-X * .035 + m * .05) * e, Lp, .055, .034, .022, m - X * .7); gumpal(at(K[0], K[1], .55) + b * .05 * e, Lp, .14, .055, .024, b); gumpal(at(K[0], K[1], .02) + (b * .08 + X * .01) * e, A, .09, .08, .026, b); gumpal(at(K[0], K[1], 1.0) + m * .05 * e, Lp, .03, .034, .012, m) # paha, lutut
            gumpal(at(K[1], K[2], .27) + (b * .04 + X * .02) * e, Lt, .085, .04, .028, b + X * .3); gumpal(at(K[1], K[2], .33) + (b * .04 - X * .02) * e, Lt, .085, .038, .026, b - X * .4); gumpal(at(K[1], K[2], .35) + (m * .03 + X * .015) * e, Lt, .12, .026, .012, m + X * .6) # betis
        n = 13380; B = V.copy(); B[:n] += N[:n] * (D * k)[:n, None]; return B
    def dunia(s, V): V = (np.asarray(V) - [0, s.lo, 0]) * s.sk; return np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)
    def pose(s, g):
        """badan=(angguk, miring, putar) derajat; kepala sama, relatif ke badan; panggul=(x,y,z); kanan/kiri=(lengan atas, lengan bawah[, telapak, putar telapak°]); jari_kanan/jari_kiri 0..1 kepal; kaki_kanan/kaki_kiri=(paha, betis[, putar kaki°, jinjit°])"""
        G, h, u = {}, s.r.h, s.ujung; P = euler(*g.get('panggul', (0, 0, 0))); G['root'] = P; T = euler(*g.get('badan', (0, 0, 0)))
        for i, b in enumerate(('spine05', 'spine04', 'spine03', 'spine02', 'spine01')): x, y, z = (k * (i + 1) / 5 for k in g.get('badan', (0, 0, 0))); G[b] = euler(x, y, z) @ P
        D = G['spine01']
        for i, b in enumerate(('neck01', 'neck02', 'neck03', 'head')): x, y, z = (k * (i + 1) / 4 for k in g.get('kepala', (0, 0, 0))); G[b] = euler(x, y, z) @ D
        for nm, sd in (('kanan', 'R'), ('kiri', 'L')):
            if nm in g:
                a, b, *l = g[nm]; r1 = h[f'lowerarm01.{sd}'] - h[f'upperarm01.{sd}']; r2 = h[f'wrist.{sd}'] - h[f'lowerarm01.{sd}']; r3 = u[f'finger3-1.{sd}'] - h[f'wrist.{sd}']; c = l[0] if l and l[0] is not None else b; tw = math.radians(l[1]) if len(l) > 1 else 0
                naik = max(0, sat(a)[2] + .35); G[f'clavicle.{sd}'] = ke(D @ r1, a, .1 + .12 * naik) @ D; G[f'shoulder01.{sd}'] = ke(D @ r1, a, .45) @ D; G[f'upperarm01.{sd}'] = ke(D @ r1, a, .85) @ D; U = G[f'upperarm02.{sd}'] = ke(D @ r1, a) @ D
                L = ke(U @ r2, b) @ U; G[f'lowerarm01.{sd}'] = L; G[f'lowerarm02.{sd}'] = putar(b, tw * .5) @ L; H = putar(b, tw) @ L; H = ke(H @ r3, c) @ H; G[f'wrist.{sd}'] = H
                k = g.get(f'jari_{nm}', .12); lat = H @ sat(h[f'finger5-1.{sd}'] - h[f'finger2-1.{sd}']); f = sat(H @ r3); n = np.cross(f, lat); n = n if n @ (H @ (u[f'finger1-3.{sd}'] - h[f'finger3-1.{sd}'])) > 0 else -n; ax = np.cross(f, n)
                for j in range(2, 6): a_ = 0; [None for q in (1, 2, 3) if (a_ := a_ + math.radians((78, 92, 60)[q - 1]) * k) is None or G.__setitem__(f'finger{j}-{q}.{sd}', putar(ax, a_) @ H)]
                th = sat(H @ (u[f'finger1-3.{sd}'] - h[f'finger1-1.{sd}'])); tuju = sat(th + (n * .9 + lat * .9) * k); [G.__setitem__(f'finger1-{q}.{sd}', ke(th, tuju, q / 3 * 1.2) @ H) for q in (1, 2, 3)]
            if f'kaki_{nm}' in g:
                a, b, *l = g[f'kaki_{nm}']; r1 = h[f'lowerleg01.{sd}'] - h[f'upperleg01.{sd}']; r2 = h[f'foot.{sd}'] - h[f'lowerleg01.{sd}']; yaw = l[0] if l else 0; jj = l[1] if len(l) > 1 else 0
                Y = euler(0, 0, yaw) @ P; G[f'upperleg01.{sd}'] = ke(Y @ r1, a, .8) @ Y; U = G[f'upperleg02.{sd}'] = ke(Y @ r1, a) @ Y; L = ke(U @ r2, b) @ U; G[f'lowerleg01.{sd}'] = L; G[f'lowerleg02.{sd}'] = L; F = l[2] if len(l) > 2 else euler(jj, 0, yaw); G[f'foot.{sd}'] = F
        G.update(g.get('G', {})); s.r.pose(G)
        if g.get('rata') and '_s' not in g: # kedua telapak sama tinggi: kaki yang menggantung diluruskan, kalau belum cukup kaki yang lain lebih ditekuk
            Z = lambda q: (s.pose(q), {n: s.r.X[f'foot.{d}'][2] for n, d in (('kanan', 'R'), ('kiri', 'L'))})[1]; sk = lambda n, k: {**g, '_s': 1, f'kaki_{n}': (np.array(g[f'kaki_{n}'][0]) * [k, k, 1], np.array(g[f'kaki_{n}'][1]) * [k, k, 1], *g[f'kaki_{n}'][2:])}
            z = Z({**g, '_s': 1}); atas, bawah = ('kanan', 'kiri') if z['kanan'] > z['kiri'] else ('kiri', 'kanan'); a, b, n = (0, 1, atas) if Z(sk(atas, 0))[atas] < z[bawah] else (1, 4, bawah); t = z[bawah] if n == atas else z[atas]
            for _ in range(14): m = (a + b) / 2; a, b = (m, b) if Z(sk(n, m))[n] < t else (a, m)
            return s.pose(sk(n, (a + b) / 2))
        s.P = s.r.kulit(s.B, Orang.W); return s
    def inti(s, atas=9, bawah=-9): # titik badan dan kaki tanpa lengan: acuan kain
        if 'lengan' not in Orang.__dict__: Orang.lengan = sum(w for b, w in Orang.W.items() if re.match(r'upperarm|lowerarm|wrist|metacarpal|finger', b))[:13380]
        q = s.P[:13380][Orang.lengan < .3]; return q[(q[:, 2] < atas) & (q[:, 2] > bawah)]
    def titik(s, b): return s.r.X[b]
    def turun(s): # telapak terendah ke z 0; titik bantu MakeHuman yang tidak punya muka tidak dihitung
        z = min(p[0][sorted({i for f in p[1] for i in f}), 2].min() for p in s.bagian if len(p) < 4); s.bagian = [(V - [0, 0, z], F, n) for V, F, n, *_ in s.bagian]; s.dz = z; return s
    def pakai(s, path, n=9000, lipat=1.6, geser=0, tingkat=1, kusut=0, saring=None, hapus=True): # pakaian .mhclo: dipasang di tubuh tegak lalu ikut tulang; lipatan peta normal jadi bentuk
        d = f'{AS}/{path}'; f = [x for x in os.listdir(d) if x.endswith('.mhclo')][0]; B, sc, R, K, D, mode, of = s.asli, np.ones(3), [], [], [], '', None
        for l in open(f'{d}/{f}', errors='replace'):
            p = l.split()
            if not p or p[0] == '#': continue
            if p[0] == 'obj_file': of = p[1]
            elif p[0] in ('x_scale', 'y_scale', 'z_scale'): k = 'xyz'.index(p[0][0]); sc[k] = abs(B[int(p[1])][k] - B[int(p[2])][k]) / float(p[3])
            elif p[0] == 'verts': mode = 'v'
            elif p[0] == 'delete_verts': mode = 'd'
            elif mode == 'v' and re.match(r'^\d+$', p[0]):
                if len(p) == 1: R.append([int(p[0])] * 3); K.append([1, 0, 0]); D.append([0, 0, 0])
                else: R.append([int(x) for x in p[:3]]); K.append([float(x) for x in p[3:6]]); D.append([float(x) for x in p[6:9]] if len(p) > 6 else [0, 0, 0])
            elif mode == 'd' and hapus:
                for x in ' '.join(p).replace(' - ', '-').split(): a = [int(y) for y in x.split('-')]; s.hapus.update(range(a[0], a[-1] + 1))
        R, K, D = np.array(R), np.array(K), np.array(D); V = s.dunia((B[R] * K[:, :, None]).sum(1) + D * sc); _, T, F, _ = baca_obj(f'{d}/{of}'); F = [f for f in F if len(set(f[0])) > 2]
        if saring: F = [f for f in F if saring(V[f[0]].mean(0), T[f[1]].mean(0))]
        W = {b: (w[R] * K).sum(1) for b, w in Orang.W.items()}; V = s.r.kulit(V, W); nm = [x for x in os.listdir(d) if re.search(r'norm', x, re.I) and x.endswith('.png')]; P, Q, U = muluskan(V, [f for f, _ in F], [T[i] for _, t in F for i in t], tingkat)
        N = normal(P, Q); H = np.zeros(len(P))
        if nm and lipat: # skala piksel -> meter dari luas muka
            A = relief(f'{d}/{nm[0]}'); lv, uv = U; m = [q for q in Q if len(q) == 4][:4000]; a3 = np.linalg.norm(np.cross(P[[q[1] for q in m]] - P[[q[0] for q in m]], P[[q[3] for q in m]] - P[[q[0] for q in m]]), axis=1).sum(); o = np.cumsum([0] + [len(q) for q in Q]); i = [k for k, q in enumerate(Q) if len(q) == 4][:4000]; e1 = uv[o[i] + 1] - uv[o[i]]; e2 = uv[o[i] + 3] - uv[o[i]]; a2 = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum(); skala = math.sqrt(a3 / max(a2, 1e-9)) / A.shape[0]
            x = np.clip((uv[:, 0] % 1) * A.shape[1], 0, A.shape[1] - 1).astype(int); y = np.clip((uv[:, 1] % 1) * A.shape[0], 0, A.shape[0] - 1).astype(int); H = np.bincount(lv, A[y, x], len(P)) / np.maximum(1, np.bincount(lv, minlength=len(P))) * skala * lipat; H = np.clip(H, -.03 * s.t, .03 * s.t)
        if kusut: g = derau(P * [1, 1, .55] + derau(P, 9, 5)[:, None] * .05, 34 / s.t * 1.7, 3); H = H + kusut * (.5 - np.abs(g)) * .012 * s.t # lipatan tajam menyilang untuk pakaian tanpa peta normal
        s.bagian.append((P + N * (H + geser)[:, None], Q, n)); return s
    def kulit(s, n=12000, rambut=None, tutup=None): # tubuh yang tidak tertutup baju; rambut(kepala: titik 0..1) -> tebal pahatan
        mulut = lambda t: (lambda u, v: (u > .74 and v > .85) or (u < .16 and .35 < v < .47) or (.24 < u < .45 and .62 < v < .83))(*(Orang.BT[t].mean(0) * [1, -1] + [0, 1]))
        F = [f for f, g in zip(Orang.BF, Orang.BG) if g == 'body' and not (s.B[f[0]][:, 2].mean() > .84 * s.t and mulut(f[1])) and not all(v in s.hapus for v in f[0]) and not (tutup and tutup(s.B[f[0]].mean(0)))]; P = s.P.copy(); N = normal(P, [f for f, g in zip([x[0] for x in Orang.BF], Orang.BG) if g == 'body'])
        if rambut: k = s.titik('head'); t = s.B[:, 2].max(); q = s.B; T = rambut((q[:, 0] / (.075 * s.t / 1.7), -q[:, 1] / (.1 * s.t / 1.7), (q[:, 2] - t) / (.22 * s.t / 1.7) + 1)); P = P + N * (T * s.t / 1.7)[:, None]
        s.bagian.append((P, [f for f, _ in F], n)); V, U, Q, _ = baca_obj(f'{AS}/eyes/low-poly/low-poly.obj') if os.path.exists(f'{AS}/eyes/low-poly/low-poly.obj') else (None,) * 4
        if V is not None: s.pakai('eyes/low-poly', 600, 0, 0, 1, hapus=False)
        return s
    def lengan_panjang(s, n=5000, tebal=.012): # lengan baju sampai pergelangan, dipahat dari lengan sendiri
        w = sum(Orang.W[f'{b}.{d}'] for b in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02') for d in 'LR'); F = [f for (f, _), g in zip(Orang.BF, Orang.BG) if g == 'body' and w[f].mean() > .5]; P, Q, _ = muluskan(s.P, F, None, 1); N = normal(P, Q); g = derau(P * [1.3, 1.3, .8], 30 / s.t, 6); s.bagian.append((P + N * (tebal + .016 * (.4 - np.abs(g)))[:, None], Q, n)); return s
    def tambah(s, V, F, n=4000): s.bagian.append((np.asarray(V, float), F, n, 'benda')); return s # tidak ikut menentukan telapak
    def jadi(s): return [susut(V, F, n) for V, F, n, *_ in s.bagian]

def cincin(L, tutup=(True, True)): # tumpukan cincin titik sama banyak -> jaring tertutup
    n = len(L[0]); V = [p for r in L for p in r]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(L) - 1) for j in range(n)]
    if tutup[0]: F.append(tuple(range(n))[::-1])
    if tutup[1]: F.append(tuple((len(L) - 1) * n + j for j in range(n)))
    return np.array(V, float), F
def kain(P, z0, z1, longgar=.02, lebar=.0, lipat=.03, gel=11, seed=1, n=160, m=46, buka=None, tebal=.012, pusat=None, tepi=lambda a: 0, angin=(0, 0)):
    """kain jatuh dari z0 (atas) ke z1: tiap ketinggian selubung cembung tubuh P + longgar, tidak pernah menyempit ke bawah, lipatannya makin dalam ke bawah. buka=(tengah, setengah lebar) derajat untuk jas/jubah terbuka; angin=(x, y) geser ujung bawah"""
    r = np.random.default_rng(seed); A = np.linspace(0, TAU, n, False); d = np.stack([np.cos(A), np.sin(A)], 1); q = P[(P[:, 2] < z0 + .03) & (P[:, 2] > z0 - .06)]; c = np.asarray(pusat if pusat is not None else [(q[:, 0].max() + q[:, 0].min()) / 2, (q[:, 1].max() + q[:, 1].min()) / 2]); Z = np.linspace(z0, z1, m); S = []
    for z in Z: k = P[abs(P[:, 2] - z) < abs(z0 - z1) / m * 2.2]; S.append((k[:, :2] - c) @ d.T if len(k) else None); S[-1] = S[-1].max(0) if S[-1] is not None else S[-2]
    S = np.array(S); S = np.maximum.accumulate(S, 0); sup = S.copy(); K = np.exp(-.5 * (np.arange(-9, 10) / 3.5) ** 2); K /= K.sum(); S = np.stack([np.convolve(np.concatenate([x[-9:], x, x[:9]]), K, 'valid') for x in S]); S[3:-3] = sum(S[3 + j:len(S) - 3 + j] for j in range(-3, 4)) / 7
    fase = np.cumsum(r.uniform(.5, 1.5, n)); fase = fase / fase[-1] * TAU; gl = lambda t: (1 - np.abs(np.sin((fase * gel / 2) + .5 * np.sin(fase * 3 + r_ + t * .8) + t * .35))) ** 1.6; r_ = r.uniform(0, 6); L = []
    kurang = np.maximum(sup - S, 0); [kurang.__setitem__(slice(None), np.maximum(kurang, np.pad(kurang, ((1, 1), (1, 1)), mode='edge')[a:a + len(S), b:b + n] * .93)) for _ in range(5) for a, b in ((0, 1), (2, 1), (1, 0), (1, 2))]; S = S + kurang
    for i, z in enumerate(Z): t = i / (m - 1); R = S[i] + longgar + lebar * t ** 1.3 + lipat * hal(t * 1.6) * (gl(t) - .35) * (1 + .3 * np.sin(fase * 2 + 1)); zz = z + np.array([tepi(a) for a in A]) * t; L.append(np.stack([c[0] + d[:, 0] * R + angin[0] * t ** 2, c[1] + d[:, 1] * R + angin[1] * t ** 2, zz], 1))
    L = np.array(L); pakai = np.ones(n, bool)
    if buka: a = (np.degrees(A) - buka[0] + 180) % 360 - 180; pakai = abs(a) > buka[1]
    j = np.nonzero(pakai)[0]; j = np.roll(j, -(np.nonzero(np.diff(j) > 1)[0][0] + 1)) if buka and (np.diff(j) > 1).any() else j; L = L[:, j]; nj = len(j); V = L.reshape(-1, 3); tutup = not buka; F = [(a * nj + b, (a + 1) * nj + b, (a + 1) * nj + (b + 1) % nj, a * nj + (b + 1) % nj) for a in range(m - 1) for b in range(nj if tutup else nj - 1)]
    N = normal(V, F); N = N if (N[:, :2] * (V[:, :2] - c)).sum() > 0 else -N; W = V - N * tebal; o = len(V); G = [f if (np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]) @ N[f[0]]) > 0 else f[::-1] for f in F]; E = [((m - 1) * nj + b, (m - 1) * nj + (b + 1) % nj) for b in range(nj if tutup else nj - 1)] + ([] if tutup else [(a * nj, (a + 1) * nj) for a in range(m - 1)] + [(a * nj + nj - 1, (a + 1) * nj + nj - 1) for a in range(m - 1)]); return np.concatenate([V, W]), G + [tuple(i + o for i in f[::-1]) for f in G] + [(a, b, b + o, a + o) for a, b in E]
def potong(V, F, bidang): # potong rata menurut bidang [(titik, arah buang)] lalu tutup lubangnya
    me = bpy.data.meshes.new('p'); me.from_pydata([tuple(v) for v in V], [], F); bm = bmesh.new(); bm.from_mesh(me)
    for co, no in bidang: r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True); e = [x for x in r['geom_cut'] if isinstance(x, bmesh.types.BMEdge) and x.is_boundary]; bmesh.ops.holes_fill(bm, edges=e, sides=0) if e else None
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.verts.index_update(); r = np.array([v.co for v in bm.verts]), [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return r
def pita(P, L, tebal=.02, lipat=0, gel=5): # kain berkibar: P titik tengah (n,3), L vektor setengah lebar (n,3)
    P, L = np.asarray(P, float), np.asarray(L, float); k = max(8, len(P)); t = np.linspace(0, 1, 40); x = np.linspace(0, 1, len(P)); I = lambda A: np.stack([np.interp(t, x, A[:, i]) for i in range(3)], 1); K = np.array([.25, .5, .25])
    P, L = I(P), I(L)
    for _ in range(14): P[1:-1] = P[:-2] * .25 + P[1:-1] * .5 + P[2:] * .25; L[1:-1] = L[:-2] * .25 + L[1:-1] * .5 + L[2:] * .25
    T = np.gradient(P, axis=0); N = np.cross(T, L); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; u = np.linspace(-1, 1, 25); G = P[:, None] + L[:, None] * u[None, :, None] + N[:, None] * (lipat * np.sin(u * gel + t[:, None] * 3)[..., None] * (.3 + t[:, None, None])); V = G.reshape(-1, 3); m = 25; F = [(a * m + b, a * m + b + 1, (a + 1) * m + b + 1, (a + 1) * m + b) for a in range(39) for b in range(m - 1)]
    n = normal(V, F); W = V - n * tebal; o = len(V); E = [(b, b + 1) for b in range(m - 1)] + [(39 * m + b + 1, 39 * m + b) for b in range(m - 1)] + [(a * m, (a + 1) * m)[::-1] for a in range(39)] + [(a * m + m - 1, (a + 1) * m + m - 1) for a in range(39)]; return np.concatenate([V, W]), F + [tuple(i + o for i in f[::-1]) for f in F] + [(b, a, a + o, b + o) for a, b in E]
class Kuda: # kuda berangka (Ayan, Sketchfab, CC-BY; tercatat di CREDITS): kepala ke -y, tinggi pundak 1,6 m
    data = None
    def __init__(s, glb, perlengkapan=True):
        if Kuda.data is None:
            ada = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=glb); O = [o for o in bpy.data.objects if o not in ada]; A = [o for o in O if o.type == 'ARMATURE'][0]; A.data.pose_position = 'REST'; bpy.context.view_layer.update(); M = np.array(A.matrix_world); al = lambda v: np.asarray(v) @ M[:3, :3].T + M[:3, 3]; h = {re.sub(r'_\d+$', '', b.name): al(b.head_local) for b in A.data.bones}; p = {re.sub(r'_\d+$', '', b.name): re.sub(r'_\d+$', '', b.parent.name) if b.parent else None for b in A.data.bones}; B = []; dg = bpy.context.evaluated_depsgraph_get()
            for o in O:
                if o.type != 'MESH' or not o.vertex_groups: continue
                e = o.evaluated_get(dg); me = e.to_mesh(); V = np.array([tuple(e.matrix_world @ v.co) for v in me.vertices]); F = [tuple(q.vertices) for q in me.polygons]; W = {re.sub(r'_\d+$', '', g.name): np.zeros(len(V)) for g in o.vertex_groups}; nm = {g.index: re.sub(r'_\d+$', '', g.name) for g in o.vertex_groups}; [W[nm[g.group]].__setitem__(i, g.weight) for i, v in enumerate(o.data.vertices) for g in v.groups]; B.append((o.name, V, F, W)); e.to_mesh_clear()
            badan = max(B, key=lambda b: len(b[1])); V = badan[1]; k = h['skull'] - h['spine.006']; maju = sat([k[0], k[1], 0]); R = np.array([[maju[1] * -1, maju[0], 0], [-maju[0], -maju[1], 0], [0, 0, 1]]).astype(float); s0 = 1.6 / (h['shoulder.L'][2] - V[:, 2].min()); c = np.array([V[:, 0].mean(), V[:, 1].mean(), V[:, 2].min()]); T = lambda x: (np.asarray(x) - c) @ R.T * s0
            Kuda.data = ({b: T(x) for b, x in h.items()}, p, [(n, T(V), F, W) for n, V, F, W in B], badan[0]); [bpy.data.objects.remove(o) for o in O]; print('KUDA', [(n, len(F)) for n, _, F, _ in Kuda.data[2]], 'kiri x', Kuda.data[0]['shoulder.L'].round(2), 'kepala', Kuda.data[0]['skull'].round(2))
        h, p, s.B, s.nb = Kuda.data; s.r = Rangka(h, p); s.alat = perlengkapan
    def pose(s, badan=0, leher=0, kepala=0, ekor=0, kaki={}, roda=(0, 0, 0)): # badan: derajat mendongak; kaki: {'depan.L': (atas, bawah, tapal), 'belakang.R': ...} vektor arah
        h = s.r.h; G = {}; R = euler(*roda) @ euler(-badan, 0, 0); G['GLTF_created_0_rootJoint'] = R; N = lambda a: euler(-a, 0, 0) @ R
        for i, b in enumerate(('spine.010', 'spine.011', 'spine.012', 'spine.014', 'spine.015')): G[b] = N(leher * (i + 1) / 5)
        G['spine.016'] = N(leher + kepala)
        for i, b in enumerate(('spine.004', 'spine.003', 'spine.002', 'spine.001', 'spine')): G[b] = N(-ekor * (1 - i * .16))
        for k, (a, b, *l) in kaki.items():
            q, sd = k.split('.'); r = [f'upper_arm.{sd}', f'forearm.{sd}', f'hand.{sd}', f'f_toe.{sd}'] if q == 'depan' else [f'thigh.{sd}', f'shin.{sd}', f'foot.{sd}', f'r_toe.{sd}']; X = R
            for i, t in enumerate([a, b, *l][:3]): X = ke(X @ (h[r[i + 1]] - h[r[i]]), t) @ X; G[r[i]] = X
        s.r.pose(G); s.V = [(n, s.r.kulit(V, W), F) for n, V, F, W in s.B if n == s.nb or s.alat]; return s
    def jadi(s, n=9000): j = sum(len(F) for _, _, F in s.V); return [susut(V, F, max(200, int(n * (len(F) / j if nm != s.nb else 1) * (1 if nm == s.nb else .8)))) for nm, V, F in s.V]
def pratinjau(R, berkas, arah=((-.6, -1, .25), (.9, -.6, .2)), px=520): # gambar cepat untuk dibandingkan dengan foto
    sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(sc.objects)]; W = {'perunggu': (.10, .085, .06), 'perunggu_tua': (.055, .055, .048), 'batu_kali': (.3, .28, .24), 'batu': (.4, .36, .3), 'bata_merah': (.4, .14, .12), 'marmer': (.75, .73, .68), 'perunggu_hijau': (.16, .2, .15), 'granit_gelap': (.05, .05, .055), 'granit': (.5, .5, .5)}; P = []
    for (m, hl), (V, F) in R.b.items():
        me = bpy.data.meshes.new(m); me.from_pydata(V, [], F); me.validate(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [hl] * len(me.polygons)); o = bpy.data.objects.new(m, me); sc.collection.objects.link(o); M = bpy.data.materials.new(m); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*W.get(m, (.55, .52, .46)), 1); b.inputs['Roughness'].default_value = .45; b.inputs['Metallic'].default_value = .5 if 'perunggu' in m else 0; me.materials.append(M); P += V
    P = np.array(P); c = (P.max(0) + P.min(0)) / 2; r = np.linalg.norm(np.ptp(P, 0)) / 2; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9; L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); L.data.energy = 4; L.rotation_euler = (math.radians(50), 0, math.radians(-35)); sc.collection.objects.link(L); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60; sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = False; sc.render.resolution_x = px; sc.render.resolution_y = int(px * 1.25); sc.view_settings.view_transform = 'Standard'
    from mathutils import Vector
    for i, a in enumerate(arah): fokus = np.array(a[3:6]) if len(a) > 3 else c; jr = a[6] if len(a) > 6 else r; d = Vector(sat(a[:3])); cam.location = Vector(fokus) + d * jr * 3.9; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_end = 999; sc.render.filepath = f'{berkas}_{i}.png'; bpy.ops.render.render(write_still=True)
