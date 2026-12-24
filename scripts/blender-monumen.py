# Monumen Jakarta dibuat sendiri menurut ukuran asli dan foto: Monas, Istiqlal, Katedral, Selamat Datang, Arjuna Wijaya (Patung Kuda), dan tugu kecil. Meter, z ke atas, muka ke -y. AO dipanggang ke warna titik.
# Blender -b --factory-startup -P scripts/blender-monumen.py -- <orang.glb> <kuda.glb> <folder keluaran> <nama>   (satu proses per monumen supaya bisa bersamaan)
import bpy, bmesh, math, sys, json, struct, numpy as np
from mathutils import Vector, Matrix
ORANG, KUDA, OUT, NAMA = sys.argv[sys.argv.index('--') + 1:][:4]; TAU = math.tau; rng = np.random.default_rng(2)
class Rakit:
    def __init__(s): s.b = {}
    def tambah(s, V, F, m, halus=False): B = s.b.setdefault((m, halus), [[], []]); o = len(B[0]); B[0] += [tuple(map(float, v)) for v in V]; B[1] += [tuple(i + o for i in f) for f in F]
    def loft(s, R, m, atas=True, bawah=False, halus=False): # tumpukan cincin titik
        n = len(R[0]); V = [p for r in R for p in r]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(R) - 1) for j in range(n)]
        if atas: F.append(tuple((len(R) - 1) * n + j for j in range(n)))
        if bawah: F.append(tuple(reversed(range(n))))
        s.tambah(V, F, m, halus)
    def kotak(s, x, y, z, w, d, h, m, rz=0): c, q = math.cos(rz), math.sin(rz); P = [(x + a * w / 2 * c - b * d / 2 * q, y + a * w / 2 * q + b * d / 2 * c) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; s.loft([[(*p, z) for p in P], [(*p, z + h) for p in P]], m, bawah=True)
    def putar(s, prof, m, n=32, x=0, y=0, halus=True, atas=True): s.loft([[(x + r * math.cos(j / n * TAU), y + r * math.sin(j / n * TAU), z) for j in range(n)] for r, z in prof], m, atas, False, halus)
    def balok(s, p, q, r, m, n=4): # batang lurus
        p, q = Vector(p), Vector(q); d = (q - p).normalized(); u = d.cross(Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((1, 0, 0))).normalized(); v = d.cross(u); s.loft([[tuple(c + u * math.cos(a) * r + v * math.sin(a) * r) for a in [(j + .5) / n * TAU for j in range(n)]] for c in (p, q)], m, True, True)
    def tempel(s, P, o, sx, n, t0, t1, m, lubang=None): # poligon 2D (u, z) menempel di dinding: o asal, sx arah mendatar, n arah keluar
        o, sx, n = Vector(o), Vector(sx), Vector(n); A = lambda q, t: tuple(o + sx * q[0] + Vector((0, 0, q[1])) + n * t); k = len(P)
        if lubang: V = [A(p, t1) for p in P] + [A(p, t1) for p in lubang] + [A(p, t0) for p in P] + [A(p, t0) for p in lubang]; F = [(j, (j + 1) % k, k + (j + 1) % k, k + j) for j in range(k)] + [(j, 2 * k + j, 2 * k + (j + 1) % k, (j + 1) % k) for j in range(k)] + [(k + j, k + (j + 1) % k, 3 * k + (j + 1) % k, 3 * k + j) for j in range(k)]
        else: V = [A(p, t1) for p in P] + [A(p, t0) for p in P]; F = [tuple(range(k))] + [(j, k + j, k + (j + 1) % k, (j + 1) % k) for j in range(k)]
        s.tambah(V, F, m)
def persegi(h, z, c=.16, sisi=1): # bujur sangkar bersudut tumpul, setengah lebar h
    k = h * (1 - c); P = [(-k, -h), (k, -h), (h, -k), (h, k), (k, h), (-k, h), (-h, k), (-h, -k)]; return [(x, y, z) for x, y in P]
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

def selamat():
    R = Rakit(); R.putar([(6.4, 0), (6.4, .5), (5.2, .5), (5.2, 1), (4, 1), (4, 1.5)], 'granit', 48, halus=False)
    E = lambda a, b, z, n=28: [(a * math.copysign(abs(math.cos(t)) ** .55, math.cos(t)), b * math.copysign(abs(math.sin(t)) ** .55, math.sin(t)), z) for t in np.linspace(0, TAU, n, False)]
    R.loft([E(a, b, z) for a, b, z in ((2.9, 2.1, 1.5), (2.5, 1.75, 4), (2.15, 1.5, 8), (1.95, 1.35, 13), (1.95, 1.35, 17), (2.15, 1.5, 19.5), (2.6, 1.8, 21.2), (3.2, 2.15, 22.3), (3.3, 2.25, 22.6), (3.3, 2.25, 23.1))], 'granit_gelap', halus=True)
    for x, nm, gy in ((-1.15, 'pria1', {'kanan': (150, 0), 'kiri': (14, 0)}), (1.15, 'wanita1', {'kiri': (150, 0), 'kanan': (6, 55)})): V, F = patung(nm, gy); pasang(R, V, F, 'perunggu', 3.0, (x, 0, 23.1)) # tinggi sosok 5 m, 7 m sampai ujung tangan
    for k in range(9): a = k / 9 * TAU; R.putar([(.02, 27.1 + .05 * (k % 3)), (.13, 27.25 + .05 * (k % 3)), (.02, 27.42 + .05 * (k % 3))], 'perunggu', 7, .55 + .16 * math.cos(a), -1.35 + .16 * math.sin(a)) # buket
    return R

def kuda():
    R = Rakit(); bpy.ops.import_scene.gltf(filepath=KUDA); A = [o for o in bpy.data.objects if o.type == 'ARMATURE']; pose = []; O = [o for o in bpy.data.objects if o.type == 'MESH' and len(o.data.polygons) > 300]
    f0, f1 = map(int, bpy.data.actions[0].frame_range) if bpy.data.actions else (1, 1); print('KUDA', [(o.name, len(o.data.polygons)) for o in O], [(a.name, tuple(a.frame_range)) for a in bpy.data.actions])
    for q in range(4):
        bpy.context.scene.frame_set(int(f0 + (f1 - f0) * (.08 + .22 * q))); dg = bpy.context.evaluated_depsgraph_get(); V, F = [], []
        for o in O: e = o.evaluated_get(dg); me = e.to_mesh(); k = len(V); V += [tuple(e.matrix_world @ v.co) for v in me.vertices]; F += [tuple(i + k for i in p.vertices) for p in me.polygons]; e.to_mesh_clear()
        me = bpy.data.meshes.new('k'); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4 * np.ptp(np.array(V), 0).max()); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('k', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 2600 / max(1, sum(len(p.vertices) - 2 for p in me.polygons))); dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); P = np.array([v.co for v in m2.vertices]); s = np.ptp(P, 0); L = 0 if s[0] > s[1] else 1
        c = (P.max(0) + P.min(0)) / 2; P = P - [c[0], c[1], P[:, 2].min()]; P = P if L else np.stack([-P[:, 1], P[:, 0], P[:, 2]], 1); atas = P[P[:, 2] > np.percentile(P[:, 2], 97)]; P = P if atas[:, 1].mean() < 0 else P * [-1, -1, 1]; P /= P[:, 2].max(); pose.append((P, [tuple(p.vertices) for p in m2.polygons])) # kepala ke -y, tinggi 1
        bpy.data.objects.remove(o)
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

def halte(ujung): # halte TransJakarta: petak 6 m yang diulang sepanjang denah, dan ujung 2,4 m dengan gerbang tap dan tangga landai. x = memanjang
    R = Rakit(); L = 2.4 if ujung else 6.0; x0 = -L / 2; W = 2.7; k = 0 if not ujung else 1
    R.kotak(0, 0, 0, L, 2 * W + .1, .92, 'beton'); R.kotak(0, 0, .92, L, 2 * W + .3, .1, 'granit'); D = lambda y: 4.95 - .075 * y * y
    ys = np.linspace(-4, 4, 15); T = [(y, D(y)) for y in ys] + [(y, D(y) - .14) for y in ys[::-1]]; R.loft([[(x, y, z) for y, z in T] for x in (x0, L / 2 + .35 * k)], 'putih', True, True) # atap lengkung
    R.tambah([(x, y, D(y) + .012) for x in (x0, L / 2 + .35 * k) for y in ys], [(i, i + 15, i + 16, i + 1) for i in range(14)], 'atap_halte')
    for x in np.arange(x0 + .3, L / 2, .6): [R.balok((x, ys[i], D(ys[i]) + .03), (x, ys[i + 1], D(ys[i + 1]) + .03), .022, 'putih') for i in range(0, 14)]
    for s in (-1, 1):
        R.balok((x0, s * 4.02, D(4) - .08), (L / 2 + .35 * k, s * 4.02, D(4) - .08), .1, 'cat_biru', 8); R.kotak(0, s * 1.15, 4.62, L * .8, .16, .05, 'lampu_putih')
        R.balok((x0, s * W, 1), (x0, s * W, D(W) - .1), .085, 'putih', 10); R.balok((x0, s * W, 3.6), (x0, s * 3.8, D(3.8) - .12), .05, 'putih', 8); R.balok((x0, s * W, 3.95), (x0, s * .2, D(.2) - .12), .04, 'putih', 6)
        R.kotak(0, s * W, 3.3, L, .12, .62, 'cat_biru'); R.kotak(0, s * W, 3.26, L, .16, .05, 'baja'); R.kotak(0, s * W, 1.02, L, .1, .12, 'baja'); R.kotak(0, s * (W + .0), 4.0 - .06, L, .08, .06, 'baja')
        if not ujung: # pintu geser kaca di tengah petak, kaca tetap di kiri-kanannya, garis kuning peron
            for x in (-2.0, 2.0): R.kotak(x, s * W, 1.14, 1.9, .03, 2.12, 'kaca_bening')
            for x in (-1.05, 1.05, -2.0, 2.0): R.kotak(x, s * W, 1.14, .07, .11, 2.12, 'baja')
            for x in (-.5, .5): R.kotak(x, s * (W - .07), 1.06, .98, .03, 2.2, 'kaca_bening'); [R.kotak(x + t * .47, s * (W - .07), 1.06, .05, .05, 2.2, 'besi_hitam') for t in (-1, 1)]
            R.kotak(0, s * (W + .02), 1.02, 2.1, .3, .015, 'kuning'); R.kotak(-2.0, s * (W + .02), 2.0, 1.86, .035, .14, 'cat_biru'); R.kotak(2.0, s * (W + .02), 2.0, 1.86, .035, .14, 'cat_biru')
        else: R.kotak(0, s * W, 1.14, L - .1, .03, 2.12, 'kaca_bening'); R.balok((L / 2, s * W, 1), (L / 2, s * W, D(W) - .1), .085, 'putih', 10)
    if not ujung: # bangku sandar dan papan petunjuk
        for x in (-1.2, 1.2): R.balok((x, 0, 1.02), (x, 0, 1.8), .035, 'baja', 8)
        R.balok((-1.7, 0, 1.8), (1.7, 0, 1.8), .06, 'cat_biru', 10); R.kotak(0, 0, 3.35, 1.5, .1, .42, 'besi_hitam'); [R.balok((x, 0, 3.77), (x, 0, 4.7), .018, 'baja') for x in (-.6, .6)]; [R.kotak(0, s * .056, 3.4, 1.4, .012, .32, 'layar') for s in (-1, 1)]
    else: # gerbang tap, tangga, dan pagar
        for y in (-1.6, -.55, .5, 1.55): R.kotak(.3, y, 1.02, 1.15, .22, .98, 'baja'); R.kotak(.55, y, 2.0, .3, .2, .1, 'layar')
        for y in (-1.6, -.55, .5, 1.55): R.kotak(.3, y + .13, 1.35, .45, .03, .5, 'kaca_bening') # sayap kaca terbuka
        for i in range(5): R.kotak(L / 2 + .16 + i * .32, 0, 0, .32, 4.2, .92 - (i + 1) * .155, 'granit')
        for y in (-2.1, 2.1): R.balok((L / 2, y, 1.95), (L / 2 + 1.7, y, 1.0), .03, 'baja', 8); R.balok((L / 2 + 1.7, y, 0), (L / 2 + 1.7, y, 1.0), .03, 'baja', 8); R.balok((L / 2, y, 1), (L / 2, y, 1.95), .03, 'baja', 8)
    return R
R = dict(halte=lambda: halte(False), halteujung=lambda: halte(True), monas=monas, istiqlal=istiqlal, katedral=katedral, selamat=selamat, kuda=kuda, jam=jam, m66=m66, sepeda=sepeda)[NAMA]()
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
PJ = dict(monas=4, istiqlal=8, katedral=2.6).get(NAMA, 2.5); jadi = []; K = 3.0 # rusuk terpanjang supaya AO terekam; ukuran ubin tekstur (m)
for (m, halus), (V, F) in R.b.items():
    me = bpy.data.meshes.new(m); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    for _ in range(6):
        E = [e for e in bm.edges if e.calc_length() > PJ and m in ('marmer', 'granit', 'batu', 'granit_gelap', 'atap_hijau')]
        if not E: break
        bmesh.ops.subdivide_edges(bm, edges=E, cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        n = f.normal; a = max(range(3), key=lambda i: abs(n[i])); f.smooth = halus
        for l in f.loops: c = l.vert.co; l[uv].uv = ((c.x, c.y) if a == 2 else (c.y, c.z) if a == 0 else (c.x, c.z)); l[uv].uv = l[uv].uv / K
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(f'{NAMA}__{m}' + ('_h' if halus else ''), me); bpy.context.scene.collection.objects.link(o); me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = me.color_attributes['Color']; me.materials.append(bpy.data.materials.new('m')); jadi.append(o)
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -.01)); alas = bpy.context.object
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 9 if NAMA in ('monas', 'istiqlal') else 4; sc.render.bake.target = 'VERTEX_COLORS'
for o in jadi:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); me = o.data; n = len(me.vertices) # titik yang terkubur di benda lain gelap total: ambil nilai tetangganya
    lv = np.empty(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', lv); C = np.empty(len(lv) * 4, np.float32); ca = me.color_attributes['Color'].data; ca.foreach_get('color', C); a = np.bincount(lv, C[::4], n) / np.maximum(1, np.bincount(lv, minlength=n)); E = np.empty(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); ok = a > .1; mati = ~ok
    if o.name.split('__')[1].startswith(('baja', 'besi', 'emas', 'kaca', 'lampu', 'layar')): a[:] = np.maximum(a, .85); mati[:] = True; ok[:] = True # batang tipis: ujungnya selalu terkubur di sambungan
    for _ in range(12):
        s = np.bincount(E[:, 0], a[E[:, 1]] * ok[E[:, 1]], n) + np.bincount(E[:, 1], a[E[:, 0]] * ok[E[:, 0]], n); k = np.bincount(E[:, 0], ok[E[:, 1]], n) + np.bincount(E[:, 1], ok[E[:, 0]], n); isi = ~ok & (k > 0); a[isi] = s[isi] / k[isi] * .92; ok |= isi
    C = np.where(np.repeat(mati[lv], 4), np.repeat(a[lv], 4), C); C[3::4] = 1; ca.foreach_set('color', C)
bpy.data.objects.remove(alas); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in jadi]
bpy.ops.export_scene.gltf(filepath=f'{OUT}/{NAMA}.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_yup=True)
P = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in jadi]); print('MONUMEN', NAMA, 'segitiga', sum(len(o.data.polygons) for o in jadi), 'ukuran', P.min(0).round(1), P.max(0).round(1), flush=True)
