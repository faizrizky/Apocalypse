# Badan mobil buatan sendiri dari fungsi jarak (bentuk dan ukuran di mobil_bentuk.py) -> GLB, lalu diproses blender-kendaraan.py seperti model lain.
# pakai: Blender -b --factory-startup -P scripts/blender-ev.py -- <folder hasil> nama...
import bpy, bmesh, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mobil_bentuk import MOBIL, jarak, halus
import openvdb
A = sys.argv[sys.argv.index('--') + 1:]; OUT, NAMA = A[0], A[1:]; H_ = .0095
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def smax(a, b, r): a, b = a + r, b + r; return np.minimum(np.maximum(a, b), 0) + np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) - r
def smin(a, b, k): t = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - t) + a * t - k * t * (1 - t)
def kapsul(p, a, b, r): a, b = np.array(a, np.float32), np.array(b, np.float32); d = b - a; t = np.clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / (d @ d), 0, 1); return np.sqrt(sum((p[i] - a[i] - t * d[i]) ** 2 for i in range(3))) - r
def balok(p, c, s, r): q = [np.abs(p[i] - c[i]) - s[i] + r for i in range(3)]; return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def mat(n, c): m = bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*c, 1); return m
def benda(v, f, m): me = bpy.data.meshes.new('b'); me.from_pydata([tuple(q) for q in v], [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.append(m); me.shade_smooth(); o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o); return o

def badan(c):
    H_, bis = c.get('h', .0095), 'spion_b' in c; mk = .44 if bis else .08; L, W0, R = c['L'], c['W'] / 2, c['r']; nx, ns, nz = int((W0 + (.40 if bis else .24)) / H_), int((L + mk + .08) / H_), int((c['H'] + .34) / H_); x = ((np.arange(nx) + .5) * H_).astype(np.float32); s = (np.arange(ns) * H_ - mk).astype(np.float32); z = (np.arange(nz) * H_ + .06).astype(np.float32)
    P = np.vstack([halus(c['profil'], 6), [c['profil'][0]]])[:-1]; g = .01; gs, gz = np.arange(-.5, L + .5, g), np.arange(-.1, c['H'] + .4, g); D = jarak(P, *np.meshgrid(gs, gz, indexing='ij')) # penampang garis tengah
    def ambil(a, b): i, j = np.clip((a + .5) / g, 0, D.shape[0] - 1.01), np.clip((b + .1) / g, 0, D.shape[1] - 1.01); i0, j0 = i.astype(int), j.astype(int); u, v = i - i0, j - j0; return (D[i0, j0] * (1 - u) + D[i0 + 1, j0] * u) * (1 - v) + (D[i0, j0 + 1] * (1 - u) + D[i0 + 1, j0 + 1] * u) * v
    S, Z = np.meshgrid(s, z, indexing='ij'); lz, lw = zip(*c['lebar']); zz = np.linspace(0, max(2.1, c['H'] + .2), 400); w = np.interp(zz, lz, lw); k = np.hanning(25); k /= k.sum(); w = np.convolve(np.pad(w, 12, mode='edge'), k, 'valid'); LW = np.interp(Z, zz, w) # setengah lebar menurut tinggi, dihaluskan
    LW = LW - .055 * np.clip(1 - S / .55, 0, 1) ** 2 - .05 * np.clip(1 - (L - S) / .5, 0, 1) ** 2
    for G, amp, atas, bawah in c['garis']: G = halus(G, 10); d = jarak(G, S, Z, False); at = Z > np.interp(S, G[:, 0], G[:, 1]); LW = LW + amp * np.exp(-(d / np.where(at, atas, bawah)) ** 2) * ss(G[0, 0] - .1, G[0, 0] + .2, S) * ss(G[-1, 0] + .1, G[-1, 0] - .2, S)
    for a in c['roda']: d = np.hypot(S - a, Z - R); LW = LW + .014 * ss(R + .19, R + .075, d)
    F = np.empty((nx, ns, nz), np.float32); bf, br = c['busur']; Ra = R * 1.13
    for i, X in enumerate(x):
        u = min(X / W0, 1.1); q = u ** 2.6; dep, bel = ss(L * .5, L * .12, S), ss(L * .5, L * .88, S); zk = ss(.55, 1.1, Z); rr = .05 + .05 * ss(1.0, 1.45, Z)
        f = smax(ambil(S - bf * q * dep + br * q * bel, Z + c['atap'] * u * u * zk), X - LW, rr)
        for a in c['roda']: f = np.maximum(f, -np.maximum(np.hypot(S - a, Z - R) - Ra, W0 * .5 + .03 - X))
        p = (np.float32(X), S, Z); ms, mz = c['spion']; mw = np.interp(mz, zz, w); m = smin(balok(p, (mw + .12, ms + .02, mz + .055), (.10, .055, .07), .05), kapsul(p, (mw - .03, ms - .01, mz - .005), (mw + .10, ms + .01, mz + .02), .018), .03) if not bis else np.minimum(balok(p, (W0 + .17, -.20, 2.12), (.125, .075, .25), .06), np.minimum(kapsul(p, (W0 - .20, .36, 2.94), (W0 + .12, -.10, 2.78), .040), kapsul(p, (W0 + .12, -.10, 2.78), (W0 + .17, -.20, 2.30), .036))); f = np.minimum(f, m) # spion bus menggantung di depan sudut atas
        if c.get('rel'): s0, s1, xr = c['rel']; zr = lambda q_: np.interp(q_, P[8 * 6:16 * 6, 0], P[8 * 6:16 * 6, 1]); zt = zr(np.clip(S, s0, s1)) - .028; e = np.minimum((S - s0) / .16, (s1 - S) / .16); f = np.minimum(f, np.maximum(np.hypot(np.maximum(np.abs(X - xr) - .012, 0), Z - zt - .016 * ss(0, 1, e)) - .016, np.maximum(s0 - S, S - s1)))
        if c.get('mahkota'): ms, mz = c['mahkota']; f = np.minimum(f, balok(p, (0, ms, mz + .05), (.205, .075, .06), .045)); f = np.minimum(f, np.maximum(np.hypot(X, Z - mz - .19) - .088, np.abs(S - ms) - .022))
        if c.get('papan'): ms, mz = c['papan']; f = np.minimum(f, balok(p, (0, ms, mz + .085), (.20, .055, .062), .035)) # papan TAXI di atap
        if c.get('lampu_atap'): ms, mz = c['lampu_atap']; f = np.minimum(f, balok(p, (0, ms, mz + .075), (.62, .13, .055), .045)); f = np.minimum(f, balok(p, (.42, ms, mz + .01), (.05, .06, .05), .02)) # rotator
        if c.get('ac'): s0, s1 = c['ac']; f = np.minimum(f, balok(p, (0, (s0 + s1) / 2, 3.27), (.88, (s1 - s0) / 2, .14), .09)) # kotak AC di atap bus
        if c.get('sirip', 1): f = smin(f, kapsul(p, (0, c.get('sirip', L * .86), np.interp(L * .86, P[60:110, 0], P[60:110, 1])), (0, c.get('sirip', L * .86) + .07, np.interp(L * .86, P[60:110, 0], P[60:110, 1]) + .045), .012), .02)
        F[i] = f
    F = np.concatenate([F[::-1], F]); gr = openvdb.FloatGrid(1.); gr.copyFromArray(np.clip(F, -.05, .05)); V, Q = gr.convertToQuads(0.); V = V * H_ + np.array([-(nx - .5) * H_, s[0] - L / 2, z[0]]); return benda(V.tolist(), Q[:, ::-1].tolist(), mat('S_cat', (.85, .85, .85)))

def putar_kecil(c, sd, y0, R, W, q, r): t = np.linspace(0, 2 * np.pi, 13)[:-1]; b, h = y0 + r * math.cos(q), R + r * math.sin(q); benda([(sd * (W - .085), b + .032 * math.cos(k), h + .032 * math.sin(k)) for k in t], [tuple(range(12))], mat('dalam', (.012, .012, .013))) # lubang pelek bus
def roda(c, a, sd): # ban, pelek, cakram rem; muka luar menghadap sd
    R, y0 = c['r'], a - c['L'] / 2; lb, W = c.get('lb') or (.20 if R > .28 else .15), c['W'] / 2 - .035; rp = R * {'kincir': .64, 'dop': .66}.get(c['pelek'], .72); t = np.linspace(0, 2 * np.pi, 73)[:-1]
    def putar(prof, m, seg=72): n = len(prof); v = [(sd * (W - d), y0 + r * math.cos(q), R + r * math.sin(q)) for q in t for d, r in prof]; benda(v, [(i * n + j, i * n + j + 1, (i + 1) % seg * n + j + 1, (i + 1) % seg * n + j) for i in range(seg) for j in range(n - 1)], m)
    def bilah(sudut, w0, w1, r0, r1, m, d=(.03, .012), miring=0, tb=.02): # jari-jari: pelat trapesium dari tengah ke tepi
        for q in sudut:
            e, f = np.array([math.cos(q), math.sin(q)]), np.array([-math.sin(q), math.cos(q)]); g = lambda r, o_: e * r + f * (o_ + miring * (r - r0)); p = [(*g(r0, -w0), d[0]), (*g(r0, w0), d[0]), (*g(r1, w1), d[1]), (*g(r1, -w1), d[1])]; v = [(sd * (W - k), y0 + b, R + h) for b, h, k in p] + [(sd * (W - k - tb), y0 + b, R + h) for b, h, k in p]; benda(v, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m).data.shade_flat()
    ban, gelap, perak, hitam, abu = mat('ban', (.016, .016, .017)), mat('dalam', (.012, .012, .013)), mat('pelek', (.55, .56, .58)), mat('pelek_hitam', (.035, .036, .04)), mat('rem', (.20, .19, .18))
    putar([(lb, .3 * R), (lb, .93 * R), (lb - .02, R), (.022, R), (.004, .95 * R), (.0, .86 * R), (.006, rp + .012), (.02, rp)], ban); putar([(.08, .02), (.08, rp)], gelap); putar([(.062, .03), (.062, rp * .62)], abu)
    p = c['pelek']; utama = hitam if p in ('lima', 'piksel') else perak; putar([(.02, rp + .002), (.010, rp - .004), (.018, rp - .022), (.07, rp - .03)], utama); S5 = 2 * np.pi * np.arange(5) / 5 + np.pi / 2
    if p == 'turbin': [bilah(S5 + e, .026, .030, .03, rp - .01, perak, miring=.22 * k) for e, k in ((-.17, 1), (.17, -1))]; bilah(S5, .02, .045, .05, rp - .02, hitam, (.045, .035))
    if p == 'lima': bilah(S5, .030, .052, .03, rp - .01, hitam); bilah(S5, .010, .016, .06, rp - .02, mat('sisip', (.09, .092, .10)), (.024, .006))
    if p == 'kincir': bilah(2 * np.pi * np.arange(4) / 4 + .5, .020, .085, .02, rp - .008, perak); bilah(2 * np.pi * np.arange(4) / 4 + .5 + np.pi / 4, .02, .03, .02, rp - .01, hitam, (.045, .035))
    if p == 'piksel': [bilah(S5 + e, .013, .024, .05, rp - .010, mat('pelek_abu', (.40, .41, .43)), (.030, .010), .30 * k) for e, k in ((-.10, -1), (.10, 1))]; bilah(S5 + np.pi / 5, .020, .055, .05, rp - .02, hitam, (.045, .028)); putar([(.030, .02), (.022, .055), (.034, .065)], hitam)
    if p == 'jari': bilah(2 * np.pi * np.arange(16) / 16, .007, .015, .05, rp - .008, perak, (.028, .010), .10, .03); putar([(.028, .01), (.022, .05), (.034, .062)], perak)
    if p == 'dop': bilah(2 * np.pi * np.arange(8) / 8, .020, .030, .03, rp - .008, perak, (.022, .010)); putar([(.05, .03), (.05, rp)], hitam)
    if p == 'bis': putar([(.10, .11), (.115, .13), (.125, rp * .62), (.06, rp - .035), (.035, rp - .006), (.02, rp)], mat('pelek_baja', (.42, .43, .45))); [putar_kecil(c, sd, y0, R, W, q, rp * .74) for q in 2 * np.pi * np.arange(8) / 8]; putar([(.02, .001), (.02, .07), (.035, .095), (.11, .115)], abu); return # pelek baja berlubang, naf menonjol
    putar([(.012, .001), (.010, .026), (.02, .034), (.06, .036)], hitam if p == 'lima' else perak)
for n in NAMA:
    bpy.ops.wm.read_factory_settings(use_empty=True); c = MOBIL[n]; o = badan(c); [roda(c, a, sd) for a in c['roda'] for sd in (-1, 1)]; bpy.ops.export_scene.gltf(filepath=f'{OUT}/ev_{n}.glb', export_format='GLB'); print('EV', n, len(o.data.polygons), [round(v, 3) for v in o.dimensions], flush=True)
