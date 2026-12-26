# Monumen Jakarta dibuat sendiri menurut ukuran asli dan foto: Monas, Istiqlal, Katedral, Selamat Datang, Arjuna Wijaya (Patung Kuda), dan tugu kecil. Meter, z ke atas, muka ke -y. AO dipanggang ke warna titik.
# Blender -b --factory-startup -P scripts/blender-monumen.py -- <orang.glb> <kuda.glb> <folder keluaran> <nama>   (satu proses per monumen supaya bisa bersamaan)
import bpy, bmesh, math, os, sys, json, struct, numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rakit import Rakit, persegi, ekspor, tulis
ORANG, KUDA, OUT, NAMA = sys.argv[sys.argv.index('--') + 1:][:4]; TAU = math.tau; rng = np.random.default_rng(2)
def lancip(w, h, n=7, x=0, z=0): # jendela gotik: tegak lalu dua busur bertemu
    r = w; t = h - w * .866; P = [(x + w / 2, z), *[(x - w / 2 + r * math.cos(a), z + t + r * math.sin(a)) for a in np.linspace(0, math.pi / 3, n)], *[(x + w / 2 - r * math.cos(a), z + t + r * math.sin(a)) for a in np.linspace(math.pi / 3, 0, n)][1:], (x - w / 2, z)]; return P
def jendela(R, o, sx, n, w, h, z=0, x=0, b=.28, kaca='kaca', bingkai='batu_muda', t=.22): R.tempel(lancip(w + 2 * b, h + 1.9 * b, 7, x, z - b * .5), o, sx, n, 0, t, bingkai, lancip(w, h, 7, x, z)); R.tempel(lancip(w, h, 7, x, z), o, sx, n, 0, .04, kaca)
def baca(nama): # titik, uv, segitiga, bobot ayunan, dan sendi langsung dari GLB (pengimpor Blender membuang atribut sendiri)
    f = open(ORANG, 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; d = json.loads(f[20:20 + n]); B = f[28 + n:]; nd = [x for x in d['nodes'] if x.get('name') == nama][0]; p = d['meshes'][nd['mesh']]['primitives'][0]
    def acc(i): a = d['accessors'][i]; v = d['bufferViews'][a['bufferView']]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; return np.frombuffer(B, {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']], a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
    A = p['attributes']; P = acc(A['POSITION']).astype(float); return np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1), acc(A['TEXCOORD_0']), acc(p['indices']).reshape(-1, 3), acc(A['_AYUN']).astype(float), nd['extras']['sendi']
def patung(nama, gaya): # sosok dari assets/city/orang, lengan dan kaki diputar menurut bobot yang tersimpan; gaya: {'kiri': (samping, depan), 'kanan': ..}
    P, uv, T, w, sd = baca(nama); Q = P.copy()
    for k, g in (('kiri', 1), ('kanan', -1)):
        if k not in gaya: continue
        a, b = map(math.radians, gaya[k]); m = np.clip(w[:, 2] * g, 0, 1)[:, None]; o_ = np.array([sd[5] * g, sd[6] * -1, sd[2]]); r = Q - o_; r = np.stack([r[:, 0] * math.cos(a * g) - r[:, 2] * math.sin(a * g), r[:, 1], r[:, 0] * math.sin(a * g) + r[:, 2] * math.cos(a * g)], 1) if a else r; r = np.stack([r[:, 0], r[:, 1] * math.cos(b) + r[:, 2] * math.sin(b), -r[:, 1] * math.sin(b) + r[:, 2] * math.cos(b)], 1); Q = Q + (o_ + r - Q) * m
    u = uv[T[:, 0]]; return Q, [tuple(map(int, t)) for t in T[~((u[:, 0] > .874) & (u[:, 1] > .75) & (u[:, 0] < .938) & (u[:, 1] > .875)) & ~((u[:, 0] > .9375) & (u[:, 1] > .75) & (u[:, 1] < .875))]] # tanpa bulu mata dan alis
def pasang(R, V, F, m, s=1, pos=(0, 0, 0), rz=0): c, q = math.cos(rz), math.sin(rz); V = np.asarray(V) * s; R.tambah(np.stack([V[:, 0] * c - V[:, 1] * q + pos[0], V[:, 0] * q + V[:, 1] * c + pos[1], V[:, 2] + pos[2]], 1), F, m, True)

def monas():
    R = Rakit(); R.loft([persegi(47, 0, .02), persegi(47, .5, .02)], 'granit'); R.loft([persegi(43.5, .5, .02), persegi(41.6, 4.6, .02), persegi(41.6, 5.0, .02)], 'marmer') # museum setengah tanam, 80 x 80 m
    for g in range(4): # tangga lebar di tiap sisi dan pagar pelataran bawah
        a = g * math.pi / 2; c, s = math.cos(a), math.sin(a); T = lambda x, y: (x * c - y * s, x * s + y * c)
        for k in range(10): x, y = T(0, -45.6 + k * .42); R.kotak(x, y, 0.5, 11 if g % 2 == 0 else .42 + (9 - k) * 0 + .02, .44 if g % 2 == 0 else 11, .45 * (k + 1), 'marmer')
        for t in (-1, 1): x, y = T(t * 23.8, -41.2); R.kotak(x, y, 5, 35.6 if g % 2 == 0 else .35, .35 if g % 2 == 0 else 35.6, .95, 'marmer')
    R.loft([persegi(h, z, c) for h, z, c in ((11.6, 5, .07), (10.9, 6, .07), (10.6, 8, .07), (10.9, 9.6, .07), (11.9, 11.2, .07), (13.7, 12.8, .065), (16.2, 14.2, .06), (19.2, 15.4, .055), (21.6, 16.2, .05), (22.4, 16.6, .05), (22.5, 17.0, .05), (22.5, 18.2, .05), (22.1, 18.2, .05), (22.1, 17.2, .05))], 'marmer') # leher dan cawan 45 x 45 m
    for g in range(4): # pintu ruang kemerdekaan
        a = g * math.pi / 2; n = (math.sin(a), -math.cos(a), 0); sx = (math.cos(a), math.sin(a), 0); o = (n[0] * 10.75, n[1] * 10.75, 5); R.tempel([(-2, 0), (2, 0), (2, 3.2), (-2, 3.2)], o, sx, n, -.4, .35, 'marmer', [(-1.5, 0), (1.5, 0), (1.5, 2.8), (-1.5, 2.8)]); R.tempel([(-1.5, 0), (1.5, 0), (1.5, 2.8), (-1.5, 2.8)], o, sx, n, -.4, .08, 'perunggu')
        for k in np.arange(-21, 21.1, 1.5): R.balok((n[0] * 21.9 + sx[0] * k, n[1] * 21.9 + sx[1] * k, 18.2), (n[0] * 21.9 + sx[0] * k, n[1] * 21.9 + sx[1] * k, 19.1), .035, 'baja')
        for z in (18.6, 19.1): R.balok((n[0] * 21.9 - sx[0] * 21.9, n[1] * 21.9 - sx[1] * 21.9, z), (n[0] * 21.9 + sx[0] * 21.9, n[1] * 21.9 + sx[1] * 21.9, z), .04, 'baja')
    Z = [(6.6, 17.2), (5.7, 18.4), (5.05, 20), (4.6, 22.5), (4.25, 26), (3.95, 31), (3.7, 38), (3.48, 47), (3.3, 57), (3.14, 67), (3.0, 77), (2.88, 87), (2.78, 96), (2.74, 103), (2.8, 107), (3.0, 109.5), (3.4, 111.5), (4.0, 113), (4.8, 114.1), (5.5, 114.8), (5.55, 116.1), (5.3, 116.1), (5.3, 115.3)]; R.loft([persegi(h, z, .2 if z < 110 else .12) for h, z in Z], 'marmer')
    for g in range(4): # alur tegak di tengah tiap sisi tugu, pagar puncak
        a = g * math.pi / 2; n = np.array([math.sin(a), -math.cos(a), 0]); sx = np.array([math.cos(a), math.sin(a), 0]); L = [z for z in Z if 19 < z[1] < 108]
        for t in (-1, 1): R.tambah([tuple(n * (h + e) + sx * (t * h * .3 + d) + [0, 0, z]) for h, z in L for d, e in ((-.09, -.02), (-.09, .1), (.09, .1), (.09, -.02))], [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for i in range(len(L) - 1) for j in range(3)], 'marmer')
        for k in np.arange(-5.2, 5.3, .65): R.balok(tuple(n * 5.4 + sx * k + [0, 0, 116.1]), tuple(n * 5.4 + sx * k + [0, 0, 118.3]), .03, 'baja')
        for z in (116.9, 118.3): R.balok(tuple(n * 5.4 - sx * 5.4 + [0, 0, z]), tuple(n * 5.4 + sx * 5.4 + [0, 0, z]), .035, 'baja')
    R.loft([persegi(h, z, .2) for h, z in ((2.6, 115.3), (2.6, 118.2), (3.3, 118.6), (3.3, 118.9))], 'marmer'); R.putar([(2.2, 118.9), (2.5, 119.2), (3.05, 119.8), (3.1, 120.1), (2.4, 120.1)], 'perunggu', 40)
    # lidah api berlapis emas, tinggi 14 m dan garis tengah 6 m
    n, m = 72, 44; V = []
    for i in range(m):
        t = i / (m - 1); r = 3.05 * (1 - t) ** .62 * (.62 + .9 * t * math.exp(-3.4 * t) * 2.2)
        for j in range(n): a = j / n * TAU; p = a + 1.7 * t; f = 1 + .17 * math.sin(5 * p) * (1 - .5 * t) + .11 * math.sin(9 * p + 6 * t) + .07 * math.sin(3 * p - 11 * t); V.append((math.cos(a) * r * f + .5 * math.sin(t * 5) * t, math.sin(a) * r * f + .4 * math.sin(t * 4 + 1) * t, 119.6 + 12.4 * t + .55 * math.sin(5 * p) * t * (1 - t) * 3))
    R.tambah(V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)], 'emas', True); return R

def istiqlal():
    R = Rakit(); W, D = 100, 84; R.kotak(0, 0, 0, 150, 116, 2.4, 'granit')
    for k in range(6): R.kotak(0, -58.4 - k * .4, 0, 60, .4, 2.4 - k * .4, 'granit')
    R.kotak(0, 6, 2.4, W - 7, D - 7, 27, 'kerawang'); R.kotak(0, 6, 29.4, W + 3, D + 3, 1.5, 'marmer'); R.kotak(0, 6, 30.9, W + .6, D + .6, .9, 'marmer'); R.kotak(0, 6, 31.8, W - 1, D - 1, .15, 'granit')
    for z in np.arange(7.6, 28, 5.35): R.kotak(0, 6, z, W, D, .75, 'marmer'); R.kotak(0, 6, z + .75, W - 1.2, D - 1.2, .95, 'marmer') # lantai serambi dan dada berlubang
    for s in (-1, 1):
        for x in np.arange(-W / 2 + .8, W / 2, 4.1): R.kotak(x, 6 + s * (D / 2 - .55), 2.4, 1.0, 1.5, 27, 'marmer')
        for y in np.arange(-D / 2 + .8, D / 2, 4.1): R.kotak(s * (W / 2 - .55), 6 + y, 2.4, 1.5, 1.0, 27, 'marmer')
        for t in (-1, 1): R.kotak(s * (W / 2 + 1.4), 6 + t * (D / 2 + 1.4), 0, 8.5, 8.5, 36, 'marmer'); R.kotak(s * (W / 2 + 1.4), 6 + t * (D / 2 + 1.4), 36, 9.3, 9.3, .8, 'marmer')
    R.putar([(24.6, 31.9), (24.6, 33), (23.4, 33.2), (23.4, 37), (24, 37.2), (24, 38), (22.8, 38.1)], 'marmer', 72, 0, 6, False) # kubah besar garis tengah 45 m, baja tahan karat
    for j in range(36): a = j / 36 * TAU; R.kotak(23.5 * math.cos(a), 6 + 23.5 * math.sin(a), 33.4, .3, 2.1, 3.1, 'kaca', a)
    R.putar([(22.5 * math.cos(e), 38 + 22.5 * math.sin(e)) for e in np.linspace(0, math.pi / 2 - .02, 22)], 'baja_kubah', 72, 0, 6); R.putar([(.9, 60.3), (.55, 61.5), (.3, 63), (.22, 74)], 'baja', 14, 0, 6)
    b = [(math.cos(a) * 1.5, 76 + math.sin(a) * 1.5) for a in np.linspace(-.9, math.pi + .9, 22)]; d = [(math.cos(a) * 1.15, 76.45 + math.sin(a) * 1.15) for a in np.linspace(-.75, math.pi + .75, 22)]; R.tempel([(-x, 152 - z) for x, z in b] + [(-x, 152 - z) for x, z in d[::-1]], (0, 6.1, 0), (1, 0, 0), (0, -1, 0), 0, .22, 'emas') # bulan sabit
    # gedung pendahuluan dengan kubah kecil 8 m, serambi bertiang di sisi muka
    R.kotak(58, 6, 2.4, 14, 34, 17, 'kerawang'); R.kotak(58, 6, 19.4, 18, 38, 1.3, 'marmer'); R.putar([(4.6, 20.7), (4.6, 22), (4, 22.1)], 'marmer', 36, 58, 6, False); R.putar([(4 * math.cos(e), 22 + 4 * math.sin(e)) for e in np.linspace(0, 1.55, 10)], 'baja_kubah', 36, 58, 6)
    for y in np.arange(-12.4, 25, 4.1):
        for x in (50.8, 66.2): R.kotak(x, y, 2.4, 1.4, 1, 17, 'marmer')
    R.kotak(0, -49, 9.4, 134, 14, 1.2, 'marmer')
    for x in np.arange(-66, 66.1, 6): [R.kotak(x, y, 2.4, 1.1, 1.1, 7, 'marmer') for y in (-55, -43)]
    x, y = 62, -44; R.kotak(x, y, 0, 11, 11, 8, 'marmer'); P = [(2.9, 8), (2.7, 10)] # menara marmer 66,66 m dan puncak baja 30 m
    for z in (22, 34, 46, 56, 64.5): P += [(2.7, z - .8), (3.9, z), (3.9, z + 1.1), (3.7, z + 1.1), (3.7, z + .2), (2.7, z + .2)]
    R.putar(P + [(2.7, 66.6), (2.2, 66.7)], 'marmer', 32, x, y, False)
    for i in range(24): # celah tegak menara
        a = i / 24 * TAU
        for z0, z1 in ((11, 20.5), (23.5, 32.5), (35.5, 44.5), (47.5, 54.5), (57.5, 63)): R.kotak(x + 2.7 * math.cos(a), y + 2.7 * math.sin(a), z0, .12, .26, z1 - z0, 'kaca', a)
    r = lambda z: 1.9 * (1 - (z - 66.6) / 31) ; zz = np.linspace(66.6, 94, 15)
    for i, z in enumerate(zz):
        C = [(x + r(z) * math.cos(j / 6 * TAU), y + r(z) * math.sin(j / 6 * TAU), z) for j in range(6)]
        for j in range(6):
            R.balok(C[j], C[(j + 1) % 6], .05, 'baja', 3)
            if i < 14: z2 = zz[i + 1]; q = lambda k: (x + r(z2) * math.cos(k / 6 * TAU), y + r(z2) * math.sin(k / 6 * TAU), z2); R.balok(C[j], q(j), .08, 'baja', 4); R.balok(C[j], q(j + 1), .04, 'baja', 3)
    R.balok((x, y, 94), (x, y, 96.6), .12, 'emas', 8); return R

def menara_besi(R, x, y, Z, n=8, m='besi_putih'): # puncak rangka besi: (jari-jari, z) dengan silang di tiap petak
    for i, (r, z) in enumerate(Z):
        C = [(x + r * math.cos((j + .5) / n * TAU), y + r * math.sin((j + .5) / n * TAU), z) for j in range(n)]
        for j in range(n):
            R.balok(C[j], C[(j + 1) % n], .055, m, 3)
            if i + 1 < len(Z): r2, z2 = Z[i + 1]; q = lambda k: (x + r2 * math.cos((k + .5) / n * TAU), y + r2 * math.sin((k + .5) / n * TAU), z2); R.balok(C[j], q(j), .085, m, 4); R.balok(C[j], q(j + 1), .045, m, 3); R.balok(C[(j + 1) % n], q(j), .045, m, 3)
    z = Z[-1][1]; R.balok((x, y, z), (x, y, z + 3.6), .07, m); R.balok((x - .75, y, z + 2.5), (x + .75, y, z + 2.5), .06, m); R.putar([(.05, z + .2), (.42, z + .7), (.05, z + 1.2)], m, 10, x, y)
def katedral():
    R = Rakit(); R.kotak(0, 2, 0, 46, 72, .9, 'granit'); b, g = 'batu', 'batu_muda'
    for k in range(5): R.kotak(0, -34.4 - k * .4, 0, 12, .42, .9 - k * .18, 'granit')
    def atap(x0, x1, y0, y1, z, zt, sb, m='atap_hijau', e=.5): # pelana; sb: bubungan searah 'y' atau 'x'
        if sb == 'y': c = (x0 + x1) / 2; V = [(x0 - e, y0, z), (x1 + e, y0, z), (c, y0, zt), (x0 - e, y1, z), (x1 + e, y1, z), (c, y1, zt)]
        else: c = (y0 + y1) / 2; V = [(x0, y1 + e, z), (x0, y0 - e, z), (x0, c, zt), (x1, y1 + e, z), (x1, y0 - e, z), (x1, c, zt)]
        R.tambah(V, [(1, 4, 5, 2), (3, 0, 2, 5), (0, 3, 4, 1)], m); R.tambah(V, [(0, 1, 2), (4, 3, 5)], b)
    R.kotak(0, 1, .9, 11.6, 56, 17.6, b); atap(-5.8, 5.8, -27, 29, 18.5, 26, 'y') # badan tengah
    for s in (-1, 1):
        R.kotak(s * 8.2, 0, .9, 5, 52, 9, b); R.tambah([(s * 10.9, -26, 9.9), (s * 10.9, 26, 9.9), (s * 5.7, 26, 13.4), (s * 5.7, -26, 13.4)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], 'atap_hijau')
        for y in np.arange(-22, 24, 5.2):
            if 6 < y < 20: continue
            jendela(R, (s * 10.7, y + 2.6, 3.2), (0, s, 0), (s, 0, 0), 1.5, 4.8); jendela(R, (s * 5.8, y + 2.6, 13.9), (0, s, 0), (s, 0, 0), 1.3, 3.4); R.kotak(s * 11.3, y, .9, 1.5, .95, 7.4, b); R.loft([[(s * 11.3 + a * .75, y + c * .48, z) if t else (s * 10.8, y + c * .48, z) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z, t in ((8.3, 1), (10, 0))], g)
            R.balok((s * 10.9, y, 10.2), (s * 5.9, y, 15.8), .3, b)
        R.kotak(s * 13.4, 13, .9, 15.4, 11, 17.2, b); atap(*sorted((s * 5, s * 21.1)), 7.5, 18.5, 18.1, 25, 'x'); jendela(R, (s * 21.1, 13, 6), (0, s, 0), (s, 0, 0), 3.6, 9, b=.45); [R.kotak(s * 21.3, 13 + t * 5.4, .9, 1.4, 1.4, 19.5, b) for t in (-1, 1)]; [R.putar([(.75, 20.4), (.85, 20.7), (.05, 24.6)], g, 8, s * 21.3, 13 + t * 5.4, False) for t in (-1, 1)]
        [jendela(R, (s * x, 13 - t * 5.5, 4), (t, 0, 0), (0, -t, 0), 1.6, 7) for x in (11.4, 16.6) for t in (-1, 1)]
    A = [(5.8 * math.cos(a), 29 + 6.5 * math.sin(a)) for a in np.linspace(0, math.pi, 6)]; R.loft([[(*p, z) for p in A] for z in (.9, 17.2)], b); R.tambah([(*p, 17.2) for p in A] + [(0, 29, 24.5)], [(i, i + 1, 6) for i in range(5)], 'atap_hijau')
    for i in range(5): p, q = Vector((*A[i], 0)), Vector((*A[i + 1], 0)); d = (q - p).normalized(); jendela(R, ((p + q) / 2 + Vector((0, 0, 6))), -d, Vector((d.y, -d.x, 0)), 1.3, 7)
    for s in (-1, 1): # dua menara muka
        x, y = s * 8.4, -28.5; R.kotak(x, y, .9, 7.6, 7.6, 26.6, b)
        for z in (9.6, 17.4, 26.4): R.kotak(x, y, z, 8.2, 8.2, .45, g)
        for n, sx in (((0, -1, 0), (1, 0, 0)), ((s, 0, 0), (0, s, 0)), ((-s, 0, 0), (0, -s, 0)), ((0, 1, 0), (-1, 0, 0))):
            o = Vector((x, y, 0)) + Vector(n) * 3.8; jendela(R, o, sx, n, 1.5, 5, 3.6); [jendela(R, o, sx, n, 1.05, 6.6, 18.6, t) for t in (-1, 1)]; jendela(R, o, sx, n, 1.1, 4.4, 11.4)
            C = [(1.05 * math.cos(a), 24.6 + 1.05 * math.sin(a)) for a in np.linspace(0, TAU, 24, False)]; R.tempel([(p * 1.18, 24.6 + (q - 24.6) * 1.18) for p, q in C], o, sx, n, 0, .3, g); R.tempel(C, o, sx, n, .3, .34, 'putih'); [R.tempel([(-.05, 24.6), (.05, 24.6), (.05 + d, 24.6 + e), (-.05 + d, 24.6 + e)], o, sx, n, .34, .38, 'besi_hitam') for d, e in ((0, .8), (.5, .25))]
            for k in np.arange(-3.4, 3.5, .8): R.kotak(*(o + Vector(sx) * k)[:2], 26.85, .3, .3, 1.1, g)
            R.balok(tuple(o - Vector(sx) * 3.8 + Vector((0, 0, 28))), tuple(o + Vector(sx) * 3.8 + Vector((0, 0, 28))), .2, g)
        for a in (-1, 1):
            for c in (-1, 1): X, Y = x + a * 3.9, y + c * 3.9; R.putar([(1.35, .9), (1.35, 9), (1.2, 9.3), (1.2, 24.5), (1.45, 24.9), (1.45, 25.6), (1.1, 25.8), (1.1, 30.6), (1.4, 31), (1.4, 31.6), (1.0, 31.7), (.08, 38.2)], b, 8, X, Y, False); [R.kotak(X + 1.1 * math.cos(q), Y + 1.1 * math.sin(q), 27, .1, .3, 2.7, 'kaca', q) for q in [(k + .5) / 8 * TAU for k in range(8)]]
        menara_besi(R, x, y, [(3.0 - .105 * k, 27.6 + 1.55 * k) for k in range(10)] + [(2.0, 43.1), (1.75, 43.9)] + [(1.7 - .13 * k, 45.3 + 1.35 * k) for k in range(10)] + [(.9, 58), (.25, 59.4)]); R.putar([(2.0, 42.9), (2.7, 43.0), (2.7, 43.15), (2.0, 43.2)], 'besi_putih', 24, x, y, False)
        for k in range(16): a = k / 16 * TAU; R.balok((x + 2.65 * math.cos(a), y + 2.65 * math.sin(a), 43.1), (x + 2.65 * math.cos(a), y + 2.65 * math.sin(a), 44.1), .03, 'besi_putih', 3)
    menara_besi(R, 0, 13, [(2.3 - .2 * k, 24.5 + 1.75 * k) for k in range(11)] + [(.15, 43.6)], 8); R.kotak(0, 13, 21, 5, 5, 4, 'besi_putih')
    y = -29.6; R.kotak(0, y + 2, .9, 9.2, 4, 19, b); R.tambah([(-4.6, y, 19.9), (4.6, y, 19.9), (0, y, 27), (-4.6, y + 4, 19.9), (4.6, y + 4, 19.9), (0, y + 4, 27)], [(0, 1, 2), (4, 3, 5), (1, 4, 5, 2), (3, 0, 2, 5)], b); o, sx, n = (0, y, 0), (1, 0, 0), (0, -1, 0)
    L = lambda r, k=40: [(r * math.cos(a), 15.6 + r * math.sin(a)) for a in np.linspace(0, TAU, k, False)]; R.tempel(L(3.5), o, sx, n, 0, .45, g, L(2.95)); R.tempel(L(2.95), o, sx, n, 0, .05, 'kaca'); R.tempel(L(.75), o, sx, n, .05, .3, g, L(.5)) # jendela mawar
    for k in range(12): a = k / 12 * TAU; R.balok((.6 * math.cos(a), y - .15, 15.6 + .6 * math.sin(a)), (2.95 * math.cos(a), y - .15, 15.6 + 2.95 * math.sin(a)), .07, g); C = [(2.2 * math.cos(a + .26) + .5 * math.cos(q), 15.6 + 2.2 * math.sin(a + .26) + .5 * math.sin(q)) for q in np.linspace(0, TAU, 12, False)]; R.tempel([((p - 2.2 * math.cos(a + .26)) * 1.22 + 2.2 * math.cos(a + .26), (q - 15.6 - 2.2 * math.sin(a + .26)) * 1.22 + 15.6 + 2.2 * math.sin(a + .26)) for p, q in C], o, sx, n, .05, .24, g, C)
    for i, (w, h) in enumerate(((5.6, 8.2), (4.9, 7.4), (4.2, 6.7), (3.6, 6.1))): R.tempel(lancip(w, h, 10, 0, .9), o, sx, n, .1, 2.2 - i * .5, g if i % 2 == 0 else b, lancip(w - .7, h - .7, 10, 0, .9)) # ambang pintu berlapis
    R.tempel(lancip(2.9, 5.4, 10, 0, .9), o, sx, n, 0, .2, 'kayu'); R.kotak(0, y - .3, .9, .35, .35, 4, g); G = [(-4, 7.6), (4, 7.6), (0, 12.6)]; R.tempel([(-4.2, .9), (-2.9, .9), (-2.9, 7), (0, 11.4), (2.9, 7), (2.9, .9), (4.2, .9), (4.2, 7.2), (0, 13), (-4.2, 7.2)], o, sx, n, 0, 1.7, b)
    [jendela(R, o, sx, n, .8, 2.3, 9.2, t) for t in (-3.6, 3.6)]; return R

def selamat(): # gerbang dua kaki beton cokelat dengan balok atas, patung di atasnya, lampu sorot berlengan di sudut (foto Antara, Wikimedia); berdiri langsung di kolam
    R = Rakit(); m = 'beton_tua'; R.loft([[(x * a, y * b, z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z, a, b in ((-.6, 3.1, 2.3), (.55, 3.1, 2.3), (.7, 2.95, 2.15))], m)
    K = lambda x, w, d, z, c=.07: [(x + u * (w / 2 - c * (abs(v) > .99)), v * (d / 2 - c * (abs(u) > .99)), z) for u, v in ((-.999, -.98), (-.9, -1), (.9, -1), (1, -.98), (1, .98), (.9, 1), (-.9, 1), (-1, .98))]
    for s in (-1, 1): R.loft([K(s * (1.62 + .06 * (1 - t)), 1.1 + .12 * (1 - t) ** 2, 2.62 + .22 * (1 - t) ** 2, .7 + 20.9 * t) for t in np.linspace(0, 1, 9)], m); R.kotak(s * 1.04, 0, .9, .05, .34, 20.4, 'besi_hitam') # talang kabel di sisi dalam
    for z in np.arange(1.4, 21, .42): R.balok((1.0, -.17, z), (1.0, .17, z), .018, 'besi_hitam', 4) # anak tangga perawatan
    R.loft([K(0, 4.34, 2.62, 21.5), K(0, 4.34, 2.62, 22.75), K(0, 4.5, 2.8, 22.8), K(0, 4.5, 2.8, 23.05)], m, bawah=True); R.kotak(0, 0, 23.05, 3.1, 1.75, .22, m)
    for sx in (-1, 1): # sosok 5 m, 7 m sampai ujung tangan; laki-laki dan perempuan melambai dengan tangan kanan, perempuan memegang buket di tangan kiri
        V, F = patung(*(('pria1', {'kanan': (152, 0), 'kiri': (24, 0)}) if sx < 0 else ('wanita1', {'kanan': (150, 0), 'kiri': (72, 14)}))); pasang(R, V, F, 'perunggu_hijau', 3.0, (sx * .82, .1 * sx, 23.25))
        if sx > 0: T = V[np.argsort(-V[:, 0])[:40]].mean(0) * 3; hx, hy, hz = T[0] + .82, T[1] + .1, T[2] + 23.25
    for k in range(26): a, e = k * 2.39996, math.acos(1 - 1.7 * (k + .5) / 26); c = (hx + .12 + .36 * math.sin(e) * math.cos(a), hy + .36 * math.sin(e) * math.sin(a), hz + .28 + .34 * math.cos(e)); R.putar([(.02, c[2] - .1), (.12, c[2] - .03), (.13, c[2] + .05), (.03, c[2] + .1)], 'perunggu_hijau', 6, c[0], c[1])
    R.loft([[(hx + .06 + r * math.cos(t), hy + r * math.sin(t), z) for t in np.linspace(0, TAU, 8, False)] for r, z in ((.05, hz - .45), (.1, hz - .1), (.26, hz + .2))], 'perunggu_hijau')
    for sx in (-1, 1): # lengan lampu sorot
        for sy in (-1, 1):
            p, q = (sx * 2.2, sy * 1.35, 22.9), (sx * 3.35, sy * 1.95, 23.1); R.balok(p, q, .045, 'besi_hitam', 6); n = Vector((-sx * .55, -sy * .3, .78)).normalized()
            for t in (.62, 1.0):
                o = Vector(p).lerp(Vector(q), t) + Vector((0, 0, .28)); u = n.cross(Vector((0, 0, 1))).normalized(); w = u.cross(n); C = lambda k, d: [tuple(o + u * a * k + w * b * k + n * d) for a, b in ((-.27, -.2), (.27, -.2), (.27, .2), (-.27, .2))]
                R.loft([C(.7, -.16), C(1, .0), C(1, .08)], 'besi_hitam', bawah=True); R.loft([C(.88, .081), C(.88, .095)], 'lampu_putih'); R.balok(tuple(o - Vector((0, 0, .28))), tuple(o - n * .1), .03, 'besi_hitam', 5)
    return R

def pose_kuda(): # empat sikap kuda dari animasinya: kepala ke -y, tinggi 1
    bpy.ops.import_scene.gltf(filepath=KUDA); A = [o for o in bpy.data.objects if o.type == 'ARMATURE']; pose = []; O = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons) > 300]
    f0, f1 = map(int, bpy.data.actions[0].frame_range) if bpy.data.actions else (1, 1); print('KUDA', [(o.name, len(o.data.polygons)) for o in O], [(a.name, tuple(a.frame_range)) for a in bpy.data.actions])
    for q in range(4):
        bpy.context.scene.frame_set(int(f0 + (f1 - f0) * (.08 + .22 * q))); dg = bpy.context.evaluated_depsgraph_get(); V, F = [], []
        for o in O: e = o.evaluated_get(dg); me = e.to_mesh(); k = len(V); V += [tuple(e.matrix_world @ v.co) for v in me.vertices]; F += [tuple(i + k for i in p.vertices) for p in me.polygons]; e.to_mesh_clear()
        me = bpy.data.meshes.new('k'); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4 * np.ptp(np.array(V), 0).max()); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('k', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 2600 / max(1, sum(len(p.vertices) - 2 for p in me.polygons))); dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); P = np.array([v.co for v in m2.vertices]); s = np.ptp(P, 0); L = 0 if s[0] > s[1] else 1
        c = (P.max(0) + P.min(0)) / 2; P = P - [c[0], c[1], P[:, 2].min()]; P = P if L else np.stack([-P[:, 1], P[:, 0], P[:, 2]], 1); atas = P[P[:, 2] > np.percentile(P[:, 2], 97)]; P = P if atas[:, 1].mean() < 0 else P * [-1, -1, 1]; P /= P[:, 2].max(); pose.append((P, [tuple(p.vertices) for p in m2.polygons])) # kepala ke -y, tinggi 1
        bpy.data.objects.remove(o)
    return pose
def kuda():
    R = Rakit(); pose = pose_kuda()
    R.loft([persegi(1, 0, .02), persegi(1, .8, .02)], 'granit'); V = R.b.pop(('granit', False)); sk = lambda x, y, z0, z1, m: R.kotak(0, 0, z0, x, y, z1 - z0, m)
    sk(11, 27, 0, .7, 'granit'); sk(9.6, 25.6, .7, 1.3, 'granit'); R.loft([[(x * a, y * b, z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z, a, b in ((1.3, 3.8, 11.6), (3.4, 3.2, 10.8), (3.9, 3.5, 11.1), (4.3, 3.5, 11.1))], 'granit_gelap')
    for i in range(8): # delapan kuda menarik kereta, makin ke muka makin melompat
        b = i // 2; P, F = pose[(i * 3 + b) % 4]; y = -8.6 + b * 3.3; pasang(R, P, F, 'perunggu', 2.75, ((i % 2 * 2 - 1) * (1.05 + .12 * (b % 2)), y, 4.3 + .5 * (3 - b) * .3), rng.normal(0, .05))
        R.balok(((i % 2 * 2 - 1) * .55, y + 1.2, 6.1), ((i % 2) * .7 - .35, 6.2, 6.0), .045, 'perunggu', 5)
    R.loft([[(x, y, z) for x, y in ((-1.15 * a, 5.2 - c), (1.15 * a, 5.2 - c), (1.25 * a, 9.2 + c), (-1.25 * a, 9.2 + c))] for z, a, c in ((5.1, .8, -.3), (5.5, 1, 0), (6.6, 1.12, .25), (6.75, 1.12, .25))], 'perunggu') # kereta
    for s in (-1, 1):
        for a in np.linspace(0, TAU, 14, False): R.balok((s * 1.5, 7.4, 5.5), (s * 1.5, 7.4 + 1.15 * math.cos(a), 5.5 + 1.15 * math.sin(a)), .05, 'perunggu')
        for k in range(28): a, c = k / 28 * TAU, (k + 1) / 28 * TAU; R.balok((s * 1.5, 7.4 + 1.2 * math.cos(a), 5.5 + 1.2 * math.sin(a)), (s * 1.5, 7.4 + 1.2 * math.cos(c), 5.5 + 1.2 * math.sin(c)), .1, 'perunggu', 5)
        R.balok((s * 1.1, 9.2, 6.5), (s * 1.1, 9.6, 9.6), .09, 'perunggu', 6)
    R.loft([[(0, 9.3 - .0, 9.2)] * 0 or [(math.cos(t) * r, 9.0 + math.sin(t) * r * .8, z) for t in np.linspace(0, TAU, 14, False)] for r, z in ((1.7, 9.6), (1.5, 9.9), (.7, 10.5), (.1, 11.6))], 'perunggu', bawah=True)
    V, F = patung('pria1', {'kiri': (12, 78), 'kanan': (6, 60)}); pasang(R, V, F, 'perunggu', 1.75, (-.35, 5.9, 6.0)); V, F = patung('pria2', {'kiri': (70, 40), 'kanan': (20, 95)}); pasang(R, V, F, 'perunggu', 1.85, (.35, 7.8, 6.7)) # Kresna memegang kendali, Arjuna memanah
    B = [(1.9 + .55 * math.cos(a) - .35, 6.4, 9.2 + 1.5 * math.sin(a)) for a in np.linspace(-1.35, 1.35, 12)]; [R.balok(B[i], B[i + 1], .05, 'perunggu', 5) for i in range(11)]; R.balok(B[0], B[-1], .015, 'perunggu', 3); return R

def alas(R, a, b, h, m='granit', t=.86): # alas patung: blok batu berlapis, menyempit ke atas, di atas undakan
    R.kotak(0, 0, -.3, a * 2.5, b * 2.3, .5, m); R.kotak(0, 0, .2, a * 2.1, b * 1.95, .22, m); L = lambda k, z: [(x * a / 2 * k, y * b / 2 * k, z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; n = max(3, round(h / .55))
    for i in range(n): z0, z1 = .42 + (h - .42) * i / n, .42 + (h - .42) * (i + 1) / n; k0, k1 = 1.12 - (1.12 - t) * i / n, 1.12 - (1.12 - t) * (i + 1) / n; R.loft([L(k0, z0), L(k1, z1 - .03), L(k1 - .015, z1)], m)
def rapat(V, F): p = sorted({i for f in F for i in f}); n = {k: i for i, k in enumerate(p)}; return np.asarray(V)[p], [tuple(n[i] for i in f) for f in F] # buang titik yang tidak terpakai
def ringkas(V, F, k): # sosok di alas tinggi tidak perlu serapat orang di jalan
    me = bpy.data.meshes.new('r'); me.from_pydata([tuple(v) for v in V], [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('r', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k
    m2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); r = np.array([v.co for v in m2.vertices]), [tuple(p.vertices) for p in m2.polygons]; bpy.data.objects.remove(o); return r
def miring(V, a, o=(0, 0, 0)): V = np.asarray(V) - o; c, q = math.cos(a), math.sin(a); return np.stack([V[:, 0], V[:, 1] * c - V[:, 2] * q, V[:, 1] * q + V[:, 2] * c], 1) + o # angguk pada sumbu x
def tabung(R, P, r, m, n=12): # tabung halus melalui titik-titik dengan jari-jari sendiri, ujungnya membulat
    P = [Vector(p) for p in P]; C = []
    for i, p in enumerate(P): d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = d.cross(Vector((1, 0, 0))).normalized(); v = d.cross(u); C.append([tuple(p + u * math.cos(a) * r[i] + v * math.sin(a) * r[i]) for a in np.linspace(0, TAU, n, False)])
    R.loft(C, m, True, True, True)
def diponegoro(): # kuda mengangkat kaki depan, penunggang bersorban dan berjubah, tangan kanan ke depan; alas batu abu-abu (foto Shutterstock, Alamy: hanya dilihat)
    R = Rakit(); H = 4.3; alas(R, 2.9, 5.2, H); m = 'perunggu'; P, F = pose_kuda()[1]; P = P * 4.6; kb = np.array([0, P[P[:, 2] < .5][:, 1].max(), .1]); P = miring(P, -math.radians(34), kb); P[:, 2] -= P[:, 2].min(); P[:, 1] -= .7; R.tambah(P + [0, 0, H], F, m, True)
    y0 = .05; pg = P[(abs(P[:, 0]) < .3) & (abs(P[:, 1] - y0) < .3)]; z0 = pg[:, 2].max() + H - .12; V, G = patung('pria1', {'kanan': (18, 72), 'kiri': (24, 30)}); k = 2.45; V = V * k; pinggul = .83 * k; ada = V[:, 2] > pinggul; V, G = rapat(miring(V - [0, 0, pinggul], -math.radians(10)), [t for t in G if all(ada[i] for i in t)]); R.tambah(V + [0, y0, z0], G, m, True); kp = V[V[:, 2] > V[:, 2].max() - .3].mean(0) + [0, y0, z0]
    for s in (-1, 1): tabung(R, [(s * .1, y0 + .05, z0 + .1), (s * .4, y0 - .25, z0 + .02), (s * .72, y0 - .8, z0 - .3), (s * .8, y0 - .85, z0 - .5), (s * .8, y0 - .6, z0 - 1.1), (s * .8, y0 - .45, z0 - 1.6), (s * .8, y0 - .5, z0 - 1.74)], (.24, .29, .25, .22, .19, .13, .1), m); tabung(R, [(s * .8, y0 - .38, z0 - 1.72), (s * .8, y0 - .62, z0 - 1.74), (s * .8, y0 - .92, z0 - 1.74), (s * .8, y0 - 1.02, z0 - 1.72)], (.09, .13, .1, .04), m, 10)
    R.putar([(.2, kp[2] - .2), (.33, kp[2] - .15), (.37, kp[2] - .04), (.33, kp[2] + .07), (.17, kp[2] + .15), (.03, kp[2] + .17)], m, 18, kp[0], kp[1] + .03) # sorban
    J = [[(x * w + .15 * math.sin(k * 1.7 + x * 5), y0 + .34 + k * .5 + .12 * math.cos(x * 7 + k), z0 + 1.55 - k * .5 + .15 * math.sin(k * 1.3 + x * 4)) for x in np.linspace(-1, 1, 9)] for k, w in enumerate((.5, .74, .95, 1.1, 1.2, 1.05))]; Q = lambda o, b: [(o + i * 9 + j, o + i * 9 + j + 1, o + i * 9 + j + 10, o + i * 9 + j + 9)[::b] for i in range(5) for j in range(8)]; R.tambah([p for r in J for p in r] + [(x, y + .05, z - .04) for r in J for x, y, z in r], Q(0, 1) + Q(54, -1), m, True); return R # jubah berkibar
def ikada(): # lima pemuda, satu mengibarkan bendera; alas batu berjenjang 4 m
    R = Rakit(); H = 4.0; alas(R, 3.6, 3.6, H, 'batu_muda', .8); m = 'perunggu'
    for x, y, rz, n, g, s, z in ((0, .1, 0, 'pria1', {'kanan': (160, 10), 'kiri': (150, 14)}, 1.95, .5), (-.75, -.45, .35, 'pria2', {'kanan': (150, 0), 'kiri': (30, 20)}, 1.85, 0), (.8, -.4, -.4, 'pria1', {'kiri': (140, 10), 'kanan': (20, 40)}, 1.85, 0), (-.7, .7, 2.6, 'pria1', {'kiri': (120, 0), 'kanan': (60, 20)}, 1.8, 0), (.75, .75, -2.5, 'pria2', {'kanan': (155, 0), 'kiri': (35, 0)}, 1.8, 0)):
        V, F = ringkas(*rapat(*patung(n, g)), .4); pasang(R, miring(V, math.radians(7)), F, m, s, (x, y, H + z), rz)
    R.loft([[(r * math.cos(t), r * math.sin(t) + .1, z) for t in np.linspace(0, TAU, 9, False)] for r, z in ((1.0, H), (.75, H + .35), (.45, H + .52))], m); R.balok((.15, -.1, H + 2.2), (-.3, -.35, H + 6.2), .05, m, 7)
    B = [[(-.3 + .11 * (1 - k / 4) * 0 + u * 1.7, -.35 + .22 * math.sin(u * 5 + k * .5), H + 6.1 - k * .3 - u * .25) for u in np.linspace(0, 1, 9)] for k in range(5)]; R.tambah([p for r in B for p in r] + [(x, y + .03, z) for r in B for x, y, z in r], [(i * 9 + j, i * 9 + j + 1, i * 9 + j + 10, i * 9 + j + 9) for i in range(4) for j in range(8)] + [(45 + i * 9 + j + 9, 45 + i * 9 + j + 10, 45 + i * 9 + j + 1, 45 + i * 9 + j) for i in range(4) for j in range(8)], m, True); return R
def chairil(): # patung dada di alas batu ramping
    R = Rakit(); alas(R, 1.3, 1.3, 2.3, 'granit_gelap', .92); V, F = patung('pria2', {}); V = V * 3.1; b = V[:, 2].max() * .77; ada = V[:, 2] > b; ada &= abs(V[:, 0]) < .78; F = [t for t in F if all(ada[i] for i in t)]; R.tambah(*rapat(V - [0, 0, b - 2.42], F), 'perunggu', True); R.loft([[(w * math.cos(t), d * math.sin(t), z) for t in np.linspace(0, TAU, 16, False)] for w, d, z in ((.3, .26, 2.28), (.34, .28, 2.36), (.56, .3, 2.48))], 'perunggu'); return R
def kartini(): # tiga sosok perempuan di alas bundar
    R = Rakit(); R.putar([(3.0, -.3), (3.0, .3), (2.5, .3), (2.5, .6), (1.9, .6), (1.85, 1.9), (1.95, 2.0), (1.95, 2.1)], 'granit', 40, halus=False)
    for x, y, rz, g in ((0, -.6, 0, {'kanan': (20, 50), 'kiri': (16, 30)}), (-.85, .35, -.5, {'kanan': (70, 10), 'kiri': (20, 0)}), (.85, .35, .5, {'kiri': (75, 10), 'kanan': (20, 0)})): V, F = ringkas(*rapat(*patung('wanita1', g)), .4); pasang(R, V, F, 'perunggu', 1.7, (x, y, 2.1), rz)
    return R

def jam():
    R = Rakit(); R.putar([(2.6, 0), (2.6, .35), (2.2, .35), (2.2, .7), (1.5, .7), (1.5, 1.6), (1.25, 1.8)], 'granit', 8, halus=False); R.loft([[(r * (1 + (.06 if j % 2 else -.02)) * math.cos(j / 32 * TAU), r * (1 + (.06 if j % 2 else -.02)) * math.sin(j / 32 * TAU), z) for j in range(32)] for r, z in ((.95, 1.8), (.8, 2.4), (.62, 9.2), (.6, 9.8))], 'marmer')
    R.loft([persegi(h, z, .1) for h, z in ((.7, 9.8), (1.5, 10.6), (1.6, 10.9), (1.6, 13.5), (1.85, 13.7), (1.85, 14))], 'granit_gelap'); R.loft([persegi(h, z, .1) for h, z in ((1.7, 14), (1.3, 14.6), (.5, 15.3), (.1, 16.4))], 'perunggu')
    for g in range(4):
        a = g * math.pi / 2; n = (math.sin(a), -math.cos(a), 0); sx = (math.cos(a), math.sin(a), 0); o = (n[0] * 1.6, n[1] * 1.6, 0); C = lambda r: [(r * math.cos(t), 12.2 + r * math.sin(t)) for t in np.linspace(0, TAU, 32, False)]; R.tempel(C(1.2), o, sx, n, 0, .12, 'emas', C(1.08)); R.tempel(C(1.08), o, sx, n, 0, .05, 'putih')
        for k in range(12): t = k / 12 * TAU; u, w = math.cos(t), math.sin(t); R.tempel([(u * .82 - w * .03, 12.2 + w * .82 + u * .03), (u * 1 - w * .03, 12.2 + w + u * .03), (u * 1 + w * .03, 12.2 + w - u * .03), (u * .82 + w * .03, 12.2 + w * .82 - u * .03)], o, sx, n, .05, .07, 'besi_hitam')
        for t, l in ((2.4, .55), (.9, .85)): u, w = math.cos(t), math.sin(t); R.tempel([(-w * .04, 12.2 + u * .04), (u * l - w * .02, 12.2 + w * l + u * .02), (u * l + w * .02, 12.2 + w * l - u * .02), (w * .04, 12.2 - u * .04)], o, sx, n, .07, .1, 'besi_hitam')
    return R
def m66():
    R = Rakit(); R.putar([(8.4, 0), (8.4, .3), (7.7, .3), (7.7, .6), (7, .6), (7, .9)], 'granit', 48, halus=False)
    for i in range(3): a = i / 3 * TAU + .5; c, s = math.cos(a), math.sin(a); H = 14 + i * 2; R.loft([[(c * (3 - k) + (u * c - v * s), s * (3 - k) + (u * s + v * c), z) for u, v in ((-w, -.45), (w, -.45), (w, .45), (-w, .45))] for z, w, k in ((.9, 1.5, 0), (H * .6, 1.05, .9), (H - 1.2, .7, 1.5), (H, .2, 1.8))], 'marmer')
    R.putar([(1.4, .9), (1.4, 1.6), (.9, 1.8), (.5, 4), (.75, 5.6), (.1, 7.4)], 'perunggu', 20); return R
def sepeda():
    R = Rakit(); R.putar([(2.7, 0), (2.7, .4), (2.2, .4), (2.2, .8), (1.2, .8)], 'granit', 40, halus=False); R.balok((0, 0, .8), (0, 0, 7.8), .28, 'baja', 16)
    for r, t in ((3.0, .16), (2.78, .06)): [R.balok((0, r * math.cos(k / 48 * TAU), 10.6 + r * math.sin(k / 48 * TAU)), (0, r * math.cos((k + 1) / 48 * TAU), 10.6 + r * math.sin((k + 1) / 48 * TAU)), t, 'besi_hitam' if r > 2.9 else 'baja', 8) for k in range(48)]
    for k in range(32): a = k / 32 * TAU; d = .5 if k % 2 else -.5; R.balok(((.22 if k % 4 < 2 else -.22), .28 * math.cos(a + d), 10.6 + .28 * math.sin(a + d)), (0, 2.8 * math.cos(a), 10.6 + 2.8 * math.sin(a)), .014, 'baja', 3)
    R.balok((-.35, 0, 10.6), (.35, 0, 10.6), .3, 'baja', 16); [R.balok((s * .32, 0, 10.6), (s * .32, 0, 7.6), .09, 'baja', 8) for s in (-1, 1)]; return R

def kotaintan(): # Jembatan Kota Intan, jembatan jungkit kayu Belanda di Kali Besar: dua gerbang kayu di atas pilar putih, balok timbang, rantai, dan pagar kayu (foto detikcom, Antara, Alamy, dan Street View, hanya dilihat). x = memanjang
    R = Rakit(); K = 'kayu_intan'; L = 15; zd = lambda x: .1 + .42 * (1 - (x / L) ** 2) # lantai sedikit melengkung
    for s in (-1, 1): # pilar tembok putih dengan haluan bulat, dan pangkal di tepi kali
        X = s * 5.2; P = lambda b, h: [(X + (.78 + b) * math.cos(t), (3.0 if math.sin(t) > 0 else -3.0) + (.78 + b) * 1.25 * math.sin(t), h) for t in [k / 24 * TAU + .001 for k in range(24)]]
        R.loft([P(.2, -2.64), P(.16, -2.3), P(.02, -2.15), P(0, -1.5), P(0, -.8), P(0, 0)], 'kapur_air', False, False, True); R.loft([P(0, 0), P(0, .02)], 'kapur', True, False, True)
        for e in (-1, 1): R.putar([(.8, 0), (.76, .12), (.55, .36), (.22, .52), (0, .56)], 'kapur', 20, X, e * 3.05)
        for e in (-1, 1): # tiang kapur di pintu masuk
            R.kotak(s * 14.7, e * 2.62, -.3, .62, .62, 1.55, 'kapur'); R.kotak(s * 14.7, e * 2.62, 1.25, .78, .78, .1, 'kapur'); R.loft([[(s * 14.7 + a * h, e * 2.62 + b * h, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for h, z in ((.33, 1.35), (.2, 1.52), (.05, 1.72))], 'kapur')
        R.kotak(s * 13.6, 0, -4.4, 1.5, 5.6, 4.34, 'kapur')
    N = 60; X = np.linspace(-L, L, N + 1) # papan lantai melintang, satu per satu dengan celah
    for a, b in zip(X[:-1], X[1:]): j = rng.uniform(-.006, .006); g = .012; R.loft([[(a + g, -2.2 + j * 6, zd(a) + j - .07), (b - g, -2.2 + j * 6, zd(b) + j - .07), (b - g, 2.2 + j * 6, zd(b) + j - .07), (a + g, 2.2 + j * 6, zd(a) + j - .07)], [(a + g, -2.2 + j * 6, zd(a) + j), (b - g, -2.2 + j * 6, zd(b) + j), (b - g, 2.2 + j * 6, zd(b) + j), (a + g, 2.2 + j * 6, zd(a) + j)]], 'dek_intan', True, True)
    S = np.linspace(-L, L, 13)
    for y, w, h in ((-2.12, .2, .52), (-.75, .16, .4), (.75, .16, .4), (2.12, .2, .52)): R.loft([[(x, y - w / 2, zd(x) - .075 - h), (x, y + w / 2, zd(x) - .075 - h), (x, y + w / 2, zd(x) - .075), (x, y - w / 2, zd(x) - .075)] for x in S], K, True, True) # gelagar
    for x in np.linspace(-12, 12, 9): R.kotak(x, 0, zd(x) - .5, .16, 4.5, .16, K)
    T = [x for x in np.linspace(-14.2, 14.2, 19) if abs(abs(x) - 5.2) > .5] # pagar: tiang, dua batang, dan sokong miring ke luar
    for e in (-1, 1):
        y = e * 2.12
        for x in T: R.kotak(x, y, zd(x) - .1, .13, .13, 1.12, K); R.kotak(x, e * 2.55, zd(x) - .3, .11, 1.0, .11, K); R.balok((x, e * 2.98, zd(x) - .22), (x, y + e * .05, zd(x) + .72), .05, K)
        for z, r, t in ((1.0, .1, .075), (.52, .045, .06)):
            for a, b in ((-14.7, -5.45), (-4.95, 4.95), (5.45, 14.7)): Q = np.linspace(a, b, 7); R.loft([[(x, y - r, zd(x) + z), (x, y + r, zd(x) + z), (x, y + r, zd(x) + z + t), (x, y - r, zd(x) + z + t)] for x in Q], K, True, True)
    for s in (-1, 1): # gerbang: dua tiang berpelipit, lengkung, ambang, sokong, dan balok timbang
        X = s * 5.2; z0 = zd(X); H = 5.15
        for e in (-1, 1):
            y = e * 1.86; R.loft([[(X + a * h, y + b * h, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for h, z in ((.34, z0 - .5), (.34, z0 + .5), (.3, z0 + .56), (.3, z0 + .62), (.25, z0 + .7), (.22, z0 + H - 1.0), (.26, z0 + H - .97), (.26, z0 + H - .88), (.31, z0 + H - .82), (.31, z0 + H - .7), (.24, z0 + H - .66), (.24, z0 + H))], K)
            R.balok((X + s * .1, y, z0 + H - 1.1), (X + s * 3.3, e * 2.05, zd(X + s * 3.3) - .05), .11, K); R.balok((X - s * .1, y, z0 + H - 1.1), (X - s * 2.6, e * 2.05, zd(X - s * 2.6) + .02), .1, K); R.balok((X, y + e * .1, z0 + 2.6), (X, e * 3.1, z0 - .1), .07, K)
            B = [(e * 1.64, z0 + H - 2.0)] + [(e * 1.64 * math.cos(t), z0 + H - 2.0 + 1.42 * math.sin(t)) for t in np.linspace(.12, math.pi / 2, 9)] + [(0, z0 + H - .2), (e * 1.64, z0 + H - .2)]; R.loft([[(X + d, y_, z_) for y_, z_ in B] for d in (-.09, .09)], K, True, True) # isian lengkung
        R.kotak(X, 0, z0 + H - .2, .44, 4.5, .3, K); R.kotak(X, 0, z0 + H + .1, .56, 4.7, .07, K)
        for e in (-1, 1):
            y = e * 1.42; Z = z0 + H + .2; ujung = [(-s * 5.1, .11, .02), (-s * 2.6, .15, .02), (0, .2, 0), (s * 2.0, .19, 0), (s * 3.6, .17, 0)]
            R.loft([[(X + dx, y - .12, Z - .02), (X + dx, y + .12, Z - .02), (X + dx, y + .12, Z + 2 * h), (X + dx, y - .12, Z + 2 * h)] for dx, h, _ in ujung], K, True, True); R.kotak(X, y, z0 + H + .16, .5, .36, .1, K)
            R.balok((X, y, Z + 1.05), (X - s * 4.7, y, Z + .24), .016, 'besi_intan', 6); R.balok((X, y, Z + 1.05), (X + s * 3.3, y, Z + .36), .016, 'besi_intan', 6); R.balok((X, y, Z + .3), (X, y, Z + 1.1), .06, K)
            A, C = np.array((X - s * 4.95, y, Z - .02)), np.array((X - s * 4.7, e * 2.0, zd(X - s * 4.7) + .1)); n = 34 # rantai: mata rantai bergantian arah
            for k in range(n): p = A + (C - A) * (k + .5) / n; d = (C - A) / n * .74; u = np.array((0, .028, 0)) if k % 2 else np.array((.028, 0, 0)); [R.balok(tuple(p - d + u * g), tuple(p + d + u * g), .009, 'besi_intan', 4) for g in (-1, 1)]
            C = np.array((X + s * 3.35, y, zd(X + s * 3.35) + .9)); A = np.array((X + s * 3.35, y, Z)); R.balok(tuple(A), tuple(C), .012, 'besi_intan', 5)
        R.kotak(X - s * 5.0, 0, z0 + H + .2, .2, 3.3, .2, K); R.kotak(X - s * 2.6, 0, z0 + H + .24, .16, 2.9, .16, K); [R.balok((X - s * a, -1.42, z0 + H + .32), (X - s * b, 1.42, z0 + H + .32), .05, K) for a, b in ((2.6, 5.0), (5.0, 2.6))]
        for k in range(8): R.kotak(X + s * (1.75 + k * .235), 0, z0 + H + .56, .2, 3.25, .09, K) # papan pemberat di sisi darat
        R.kotak(X + s * 3.5, 0, z0 + H + .2, .24, 3.3, .3, K)
    return R
def gapurajaksa(): # gapura Jalan Jaksa: dua menara rangka putih berkepala merah di alas tembok, lengkung rangka setengah lingkaran, spanduk (Street View Mei 2025, hanya dilihat). Rentang 8 m di x, muka ke -y
    R = Rakit(); W = 'besi_putih'; M = 'cat_merah'; h = .5
    for s in (-1, 1):
        X = s * 4.0; R.kotak(X, 0, 0, 1.36, 1.36, .12, 'granit'); R.kotak(X, 0, .12, 1.24, 1.24, 1.2, 'putih'); R.kotak(X, 0, 1.32, 1.3, 1.3, .07, 'granit')
        K = [(X - h, -h), (X + h, -h), (X + h, h), (X - h, h)]
        for x, y in K: R.balok((x, y, 1.39), (x, y, 3.95), .06, W, 8); R.balok((x, y, 3.95), (x, y, 5.7), .062, M, 8)
        for (a, b), (c, d) in zip(K, K[1:] + K[:1]):
            for z, m in ((1.75, W), (2.45, W), (3.95, M), (4.8, M), (5.68, M)): R.balok((a, b, z), (c, d, z), .038, m, 6)
            for z0, z1, m in ((1.75, 2.45, W), (3.95, 4.8, M), (4.8, 5.68, M)): R.balok((a, b, z0), (c, d, z1), .028, m, 6); R.balok((c, d, z0), (a, b, z1), .028, m, 6)
        R.balok((X, -h, 5.68), (X, h, 5.68), .03, M, 6); R.balok((X, 0, 5.68), (X, 0, 5.85), .03, W, 6); R.loft([[(X + r * math.cos(t), r * math.sin(t), z) for t in np.linspace(0, math.tau, 13)[:-1]] for r, z in ((.02, 5.83), (.13, 5.9), (.17, 6.02), (.13, 6.14), (.02, 6.2))], W, True)
    n = 22; L = lambda r, y: [(r * math.cos(math.pi * i / n), y, 4.75 + (r - .45) * .74 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for y in (-.22, .22):
        A, B = L(3.5, y), L(2.98, y); [R.balok(p, q, .048, W, 7) for T in (A, B) for p, q in zip(T, T[1:])]; [R.balok(A[i], B[i], .02, W, 5) for i in range(1, n)]; [R.balok(*((A[i], B[i + 1]) if i % 2 else (B[i], A[i + 1])), .02, W, 5) for i in range(n)]; R.balok((-3.6, y, 4.62), (3.6, y, 4.62), .05, W, 8)
    A, B = L(3.5, -.22), L(3.5, .22); [R.balok(p, q, .02, W, 5) for p, q in list(zip(A, B))[1:-1]]; [R.balok((x, -.22, 4.62), (x, .22, 4.62), .025, W, 5) for x in (-3, -1.5, 0, 1.5, 3)]
    R.kotak(0, -.3, 4.5, 5.0, .03, .72, 'putih'); R.kotak(-2.25, -.302, 4.5, .5, .034, .72, M); R.kotak(2.25, -.302, 4.5, .5, .034, .72, M)
    for d, sx in ((-1, (1, 0, 0)), (1, (-1, 0, 0))): tulis(R, 'WILAYAH KELURAHAN KEBON SIRIH', (0, -.3 + d * .02, 4.6), sx, (0, d, 0), .2, .012, 'biru_gelap', lebar=3.7, fon='Arial Bold'); tulis(R, 'Selamat Datang', (0, -.3 + d * .02, 4.92), sx, (0, d, 0), .17, .012, M, lebar=2.0)
    return R
def passerbaroe(): # gapura Passer Baroe di Jalan Gereja Ayam: dua menara rangka pipa krem di alas merah, bubungan rangka, kaca segitiga, papan merah (Street View April 2025, hanya dilihat). Rentang 8 m di x, muka ke -y
    R = Rakit(); B = 'besi_krem'; E = 6.6; P = 10.3
    for s in (-1, 1):
        X = s * 4.0; R.loft([[(X + a * h, b * h, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for h, z in ((.62, 0), (.62, .95), (.54, 1.02), (.54, 1.1))], 'cat_merah'); R.kotak(X, 0, 1.1, .8, .8, .08, 'granit')
        for a in (-1, 1):
            for b in (-1, 1):
                x, y = X + a * .24, b * .24; R.balok((x, y, 1.1), (x, y, 5.3), .05, B, 8); T = [(x, y, 5.3)] + [(X + a * (.24 + 1.7 * (t ** 1.5)), y + b * .2 * t, 5.3 + 1.25 * t) for t in np.linspace(.2, 1, 6)]; [R.balok(p, q, .042, B, 6) for p, q in zip(T, T[1:])] # cabang melengkung seperti pohon
        for k in range(6): z = 1.5 + k * .76; [R.balok((X + p[0] * .24, p[1] * .24, z), (X + q[0] * .24, q[1] * .24, z), .022, B, 4) for p, q in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1)))]
        for b in (-1, 1): # sayap ke luar dan kaki kuda-kuda
            y = b * .44; R.balok((X, y, E), (s * 6.5, y, E), .045, B, 8); R.balok((X, y, E), (0, y, E), .045, B, 8); R.balok((s * 6.5, y, E), (X + s * .5, y, E + .62), .04, B, 8); R.balok((X + s * .5, y, E + .62), (s * 2.35, y, E + 1.55), .045, B, 8); R.balok((s * 2.35, y, E + 1.55), (0, y, P), .05, B, 8); R.balok((s * 4.4, y, E), (s * 2.1, y, E + 1.05), .035, B, 8); R.balok((s * 2.1, y, E + 1.05), (0, y, P - .62), .035, B, 8)
            for a, c in (((5.4, E), (4.5, E + .62)), ((4.0, E), (4.5, E + .62)), ((4.0, E), (3.4, E + 1.05)), ((3.2, E), (3.4, E + 1.05)), ((3.2, E), (2.35, E + 1.55)), ((2.1, E + 1.05), (2.35, E + 1.55)), ((1.4, E + 1.72), (1.55, E + 2.27)), ((1.4, E + 1.72), (.78, P - .75)), ((.7, P - 1.29), (.78, P - .75))): R.balok((s * a[0], y, a[1]), (s * c[0], y, c[1]), .026, B, 4)
        for x, z in ((6.5, E), (4.5, E + .62), (2.35, E + 1.55), (4.0, E), (5.4, E)): R.balok((s * x, -.44, z), (s * x, .44, z), .03, B, 6)
    [R.balok((0, -.44, z), (0, .44, z), .03, B, 6) for z in (P, P - .62)]; R.putar([(.1, P - .1), (.14, P + .1), (.05, P + .22), (.12, P + .4), (.12, P + .75), (.04, P + .9), (.03, P + 1.5), (0, P + 1.6)], 'besi_hitam', 12)
    G = [(-2.15, E + .1), (2.15, E + .1), (0, E + 2.75)]; R.loft([[(x, y, z) for x, z in G] for y in (-.06, .06)], 'kaca_langit', True, True)
    for p, q in zip(G, G[1:] + G[:1]): R.balok((p[0], 0, p[1]), (q[0], 0, q[1]), .075, 'putih')
    for b in (-1, 1): # pohon palem dan pita BATAVIA di kedua muka
        o, sx, n = (0, b * .06, 0), (-b, 0, 0), (0, b, 0)
        for k in range(9): a = math.radians(18 + k * 18); r = .74 + .3 * math.sin(a); c, w = math.cos(a), math.sin(a); R.tempel([(c * .12, E + 1.0 + w * .12), (c * r * .6 - w * .1, E + 1.0 + w * r * .6 + c * .1), (c * r, E + 1.0 + w * r), (c * r * .6 + w * .1, E + 1.0 + w * r * .6 - c * .1)], o, sx, n, 0, .03, 'biru_gelap')
        R.tempel([(-.07, E + .55), (.07, E + .55), (.05, E + 1.05), (-.05, E + 1.05)], o, sx, n, 0, .03, 'biru_gelap'); R.tempel([(-.95, E + .3), (.95, E + .3), (.95, E + .62), (-.95, E + .62)], o, sx, n, .03, .06, 'putih'); tulis(R, 'BATAVIA', (0, b * .12, E + .37), sx, n, .18, .02, 'biru_gelap')
    R.kotak(0, 0, E - 1.05, 5.4, .3, .98, 'merah_papan'); R.kotak(0, 0, E - 1.09, 5.5, .36, .05, 'putih'); R.kotak(0, 0, E - .08, 5.5, .36, .05, 'putih'); R.kotak(0, 0, E - 1.42, .82, .26, .33, 'merah_papan')
    for b in (-1, 1): tulis(R, 'PASSER BAROE', (0, b * .15, E - .84), (-b, 0, 0), (0, b, 0), .6, .05, 'putih', 4.9); tulis(R, '1820', (0, b * .13, E - 1.36), (-b, 0, 0), (0, b, 0), .2, .03, 'kuning')
    return R

R = dict(kotaintan=kotaintan, passerbaroe=passerbaroe, gapurajaksa=gapurajaksa, diponegoro=diponegoro, ikada=ikada, chairil=chairil, kartini=kartini, monas=monas, istiqlal=istiqlal, katedral=katedral, selamat=selamat, kuda=kuda, jam=jam, m66=m66, sepeda=sepeda)[NAMA]()
ekspor(R, NAMA, OUT, dict(monas=4, istiqlal=8, katedral=2.6).get(NAMA, 2.5), 9 if NAMA in ('monas', 'istiqlal') else 4)
