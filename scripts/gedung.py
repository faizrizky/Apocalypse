# Alat bentuk gedung di atas denah OSM: lantai berjendela, atap perisai, serambi, kanopi, huruf timbul. Dipakai blender-negara.py dan blender-umum.py.
# Koordinat rakitan: x = timur, y = utara, z = tinggi, meter dari pusat denah gedung utama. Bahan _d = rincian yang hanya digambar dari dekat.
import gzip, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rakit import Rakit, ekspor
import bpy
TAU = math.tau; C = json.load(gzip.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/city/city.json.gz'))); B = C['b']
S_, U_, T_, Ba = (0, -1), (0, 1), (1, 0), (-1, 0) # selatan, utara, timur, barat
def cincin(i): return [(B['c'][k] / 4, -B['c'][k + 1] / 4) for k in range(B['o'][i], B['o'][i + 1], 2)]
luas = lambda P: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) / 2
def rapikan(P): # berlawanan jarum jam, tanpa titik rangkap atau segaris
    P = P if luas(P) > 0 else P[::-1]; Q = [p for k, p in enumerate(P) if math.dist(p, P[k - 1]) > .4]; n = len(Q)
    return [q for k, q in enumerate(Q) if abs((q[0] - Q[k - 1][0]) * (Q[(k + 1) % n][1] - q[1]) - (q[1] - Q[k - 1][1]) * (Q[(k + 1) % n][0] - q[0])) > .02 * math.dist(q, Q[k - 1]) * math.dist(q, Q[(k + 1) % n])]
def geser(P, o): # denah melebar o meter, sudutnya tetap lancip
    H = []; n = len(P)
    for k in range(n):
        a, b, c = P[k - 1], P[k], P[(k + 1) % n]; u = math.dist(a, b); v = math.dist(b, c); n1 = ((b[1] - a[1]) / u, -(b[0] - a[0]) / u); n2 = ((c[1] - b[1]) / v, -(c[0] - b[0]) / v); d = max(.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); H.append((b[0] + (n1[0] + n2[0]) * o / d, b[1] + (n1[1] + n2[1]) * o / d))
    return H
def di_dalam(P, x, y): # titik di dalam denah
    c = False
    for a, b in zip(P, P[1:] + P[:1]):
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c
def polos(P): # rusuknya tidak saling memotong
    n = len(P); s = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    return luas(P) > .5 and not any(s(P[i], P[i + 1 - n], P[j]) * s(P[i], P[i + 1 - n], P[j + 1 - n]) < -1e-6 and s(P[j], P[j + 1 - n], P[i]) * s(P[j], P[j + 1 - n], P[i + 1 - n]) < -1e-6 for i in range(n) for j in range(i + 2, n) if (j + 1) % n != i)
def kerangka(P, henti=1e9): # atap perisai di atas denah apa pun: tiap rusuk naik ke dalam sampai habis; [muka (titik, jarak dari tepi)], jarak terjauh, sisa denah yang datar
    E = [((b[1] - a[1]) / math.dist(a, b), -(b[0] - a[0]) / math.dist(a, b), a) for a, b in zip(P, P[1:] + P[:1])]; E = [(x, y, x * a[0] + y * a[1]) for x, y, a in E]; o = 0; F = []
    def titik(o): # titik k = pertemuan rusuk k-1 dan k
        V = []
        for k in range(len(E)): a, b = E[k - 1], E[k]; D = a[0] * b[1] - a[1] * b[0]; V.append((((a[2] - o) * b[1] - (b[2] - o) * a[1]) / D, (a[0] * (b[2] - o) - b[0] * (a[2] - o)) / D))
        return V
    pjg = lambda V, k: (V[(k + 1) % len(V)][0] - V[k][0]) * -E[k][1] + (V[(k + 1) % len(V)][1] - V[k][1]) * E[k][0]
    while len(E) > 2 and o < henti - 1e-3:
        A, B = titik(o), titik(o + 1); t = min([pjg(A, k) / (pjg(A, k) - pjg(B, k)) for k in range(len(E)) if pjg(A, k) - pjg(B, k) > 1e-6] or [1e9]); u = min(o + max(t, 0), henti); W = titik(u); macet = u - o > .02 and not polos(titik(u - .01))
        if macet: # dua sisi bertemu di tengah: berhenti tepat sebelumnya, sisanya datar
            a, b = o, u
            for _ in range(24): c = (a + b) / 2; a, b = (c, b) if polos(titik(c)) else (a, c)
            u = a; W = titik(u)
        for k in range(len(E)): F.append([(*A[k], o), (*A[(k + 1) % len(E)], o), (*W[(k + 1) % len(E)], u), (*W[k], u)])
        o = u
        if macet or u >= henti - 1e-3: return F, o, W
        E = [e for k, e in enumerate(E) if pjg(W, k) > 2e-3]; k = 0
        while len(E) > 2 and k < len(E): # rusuk bertetangga yang kini sejajar: lengan sempit sudah habis
            a, b = E[k - 1], E[k]
            if abs(a[0] * b[1] - a[1] * b[0]) < 1e-3: E.pop(k if k and a[0] * b[0] + a[1] * b[1] < 0 else k - 1); k = 0
            else: k += 1
    return F, o, []
class Kotak: # kotak terkecil searah rusuk terpanjang; a = maju ke arah d (0 belakang, 1 depan), b = melintang ke kanan orang yang keluar gedung
    def __init__(s, P, d):
        a, b = max(zip(P, P[1:] + P[:1]), key=lambda q: math.dist(*q)); L = math.dist(a, b); e = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); s.e = max([e, (-e[0], -e[1]), (-e[1], e[0]), (e[1], -e[0])], key=lambda q: q[0] * d[0] + q[1] * d[1]); s.f = (s.e[1], -s.e[0]); A = [p[0] * s.e[0] + p[1] * s.e[1] for p in P]; F = [p[0] * s.f[0] + p[1] * s.f[1] for p in P]; s.a0, s.a1, s.b0, s.b1 = min(A), max(A), min(F), max(F); s.A = s.a1 - s.a0; s.B = s.b1 - s.b0
    def t(s, a, b): a = s.a0 + a * s.A; b = s.b0 + b * s.B; return a * s.e[0] + b * s.f[0], a * s.e[1] + b * s.f[1]
    def pot(s, a0=0, a1=1, b0=0, b1=1): return rapikan([s.t(a0, b0), s.t(a1, b0), s.t(a1, b1), s.t(a0, b1)])
def muat(P, d, k=.42): # persegi terbesar searah gedung yang seluruhnya di dalam denah, sisinya paling panjang k x kotak denah
    K = Kotak(P, d); D = geser(P, -1.6); best = None
    for A in [i / 24 * k * K.A for i in range(4, 25)]:
        for B_ in (A * .5, A * .75, A, A * 1.4, A * 2):
            if B_ > k * K.B or best and A * B_ <= best[0]: continue
            for i in range(1, 16):
                for j in range(1, 16):
                    a, b, u, v = i / 16, j / 16, A / 2 / K.A, B_ / 2 / K.B
                    if a - u > 0 and a + u < 1 and b - v > 0 and b + v < 1 and all(di_dalam(D, *K.t(a + p * u, b + q * v)) for p in (-1, -.5, 0, .5, 1) for q in (-1, -.5, 0, .5, 1)):
                        n = abs(a - .5) + abs(b - .5)
                        if not best or A * B_ > best[0] + .01 or n < best[1]: best = (A * B_, n, (a - u, a + u, b - v, b + v))
    return best and Kotak(K.pot(*best[2]), d)
class Sisi: # muka gedung menghadap d: a sepanjang muka (0 di tengah, + ke kanan bila dilihat dari depan), o = keluar
    def __init__(s, R, P, d):
        E = [(p, q) for p, q in zip(P, P[1:] + P[:1])]; m = max(math.dist(*q) for q in E); h = lambda q: ((q[1][1] - q[0][1]) * d[0] - (q[1][0] - q[0][0]) * d[1]) / math.dist(*q); E = [q for q in E if h(q) > .7 and math.dist(*q) > .16 * m] or [max(E, key=lambda q: h(q) * math.dist(*q))]
        p, q = max(E, key=lambda q: (q[0][0] + q[1][0]) / 2 * d[0] + (q[0][1] + q[1][1]) / 2 * d[1] + math.dist(*q) * .45); s.R = R; s.L = math.dist(p, q); s.e = ((q[0] - p[0]) / s.L, (q[1] - p[1]) / s.L); s.n = (s.e[1], -s.e[0]); s.p = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
    def t(s, a, o): return s.p[0] + s.e[0] * a + s.n[0] * o, s.p[1] + s.e[1] * a + s.n[1] * o
    def b(s, a0, a1, o0, o1, z0, z1, m): P = [s.t(a0, o1), s.t(a1, o1), s.t(a1, o0), s.t(a0, o0)]; P = P if luas(P) > 0 else P[::-1]; s.R.loft([[(*c, z0) for c in P], [(*c, z1) for c in P]], m, bawah=True)
    def kolom(s, a, o, z0, z1, r, m='putih', bulat=True):
        x, y = s.t(a, o)
        if bulat: s.R.putar([(r * 1.25, z0), (r * 1.25, z0 + .3), (r, z0 + .5), (r * .88, z1 - .55), (r * 1.2, z1 - .3), (r * 1.2, z1)], m, 14, x, y)
        else: s.b(a - r, a + r, o - r, o + r, z0, z1, m)
    def poligon(s, Q, o0, o1, m): s.R.tempel(Q, (*s.t(0, 0), 0), (*s.e, 0), (*s.n, 0), o0, o1, m) # (a, z)
    def teks(s, isi, z, t, m, o=.05, a=0, fon='Arial Bold', lebar=None): # huruf timbul setinggi t
        f = FON.get(fon) or FON.setdefault(fon, bpy.data.fonts.load(f'/System/Library/Fonts/Supplemental/{fon}.ttf')); cu = bpy.data.curves.new('t', 'FONT'); cu.body = isi; cu.font = f; cu.resolution_u = 2; cu.extrude = .06; ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob)
        x0, x1 = min(v.co.x for v in me.vertices), max(v.co.x for v in me.vertices); k = t / .716; k = min(k, lebar / (x1 - x0)) if lebar else k; V = [(*s.t(a + (v.co.x - (x0 + x1) / 2) * k, o + .08 + v.co.z), z + v.co.y * k) for v in me.vertices]; s.R.rinci(lambda: s.R.tambah(V, [tuple(p.vertices) for p in me.polygons if p.normal.z > -.5], m))
    def lambang(s, a, z, r, o=.1, m='emas', alas=None): # lambang bulat bersayap yang disederhanakan
        L = lambda q, n=20: [(a + q * math.cos(k / n * TAU), z + q * math.sin(k / n * TAU)) for k in range(n)]
        if alas: s.poligon(L(r * 1.25), 0, o, alas)
        s.R.rinci(lambda: (s.poligon([(a, z - r), (a + r * .42, z - r * .35), (a + r * .42, z + r * .3), (a - r * .42, z + r * .3), (a - r * .42, z - r * .35)], o, o + .18, m), [s.poligon([(a + q * r * .45, z - r * .3), (a + q * r * (.95), z + r * .15), (a + q * r, z + r * .85), (a + q * r * .45, z + r * .4)][::q], o, o + .12, m) for q in (1, -1)], s.poligon([(a - r * .16, z + r * .3), (a + r * .16, z + r * .3), (a + r * .2, z + r * .85), (a - r * .1, z + r * .95)], o, o + .2, m)))
FON = {}
class G(Rakit):
    d = ''
    def __init__(s, i): super().__init__(); P = cincin(i); s.c = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)); s.tinggi = 0
    def tambah(s, V, F, m, halus=False):
        if not V: return
        s.tinggi = max(s.tinggi, *(v[2] for v in V)); super().tambah(V, F, m + s.d, halus)
    def rinci(s, f): s.d = '_d'; f(); s.d = ''
    def ring(s, i): return rapikan([(x - s.c[0], y - s.c[1]) for x, y in cincin(i)])
    def pelat(s, P, z0, z1, m, o=0): Q = geser(P, o) if o else P; s.loft([[(*p, z0) for p in Q], [(*p, z1) for p in Q]], m, bawah=True)
    def blok(s, P, z0, z1, n, kaca='kaca', band=('putih', 1.1, .15), tiang=None, t=.45, para=1.1, atap='beton', dasar=None): # lantai demi lantai: kaca di dalam, pita lantai, tiang atau sirip tegak
        h = (z1 - z0) / n; s.loft([[(*p, z) for p in geser(P, -t)] for z in (z0, z1)], kaca, False); m, hb, ob = band
        for k in range(n + 1): a = z0 + k * h - hb * .55; (s.pelat(P, max(z0, a), a + hb, m, ob) if k < n or para < .3 else s.loft([[(*p, z) for p in geser(P, o)] for z, o in ((a, -t), (a, ob), (z1 + para, ob), (z1 + para, -.35), (z1 + .25, -.35))], m, False))
        if dasar: s.pelat(P, z0, z0 + dasar[1], dasar[0], ob + .04)
        s.pelat(P, z1 + .02, z1 + .3, atap, -.3)
        if tiang:
            mt, jarak, w, op = tiang[:4]; naik = tiang[4] if len(tiang) > 4 else para
            for p, q in zip(P, P[1:] + P[:1]):
                L = math.dist(p, q)
                if L < (tiang[5] if len(tiang) > 5 else 1.6): continue
                j = max(1, round((L - w) / jarak)); e = ((q[0] - p[0]) / L, (q[1] - p[1]) / L); f = (e[1], -e[0])
                for k in range(j + 1): a = w / 2 + (L - w) * k / j; R = [(p[0] + e[0] * (a + x) + f[0] * y, p[1] + e[1] * (a + x) + f[1] * y) for x, y in ((-w / 2, op), (-w / 2, -t), (w / 2, -t), (w / 2, op))]; R = R if luas(R) > 0 else R[::-1]; s.loft([[(*c, z0) for c in R], [(*c, z1 + naik) for c in R]], mt)
    def limasan(s, P, z, tinggi, over=1.4, m='genteng', d=S_, datar=0): # atap perisai mengikuti denah, dengan teritis dan lisplang; datar = bagian yang dipotong di puncak
        Q = rapikan(geser(P, over)); g = kerangka(Q)[1]; F, g, D = kerangka(Q, g * (1 - datar)) if datar else kerangka(Q); h = lambda p: (p[0], p[1], z + tinggi * p[2] / g)
        assert all(min(q[k] for q in Q) - .1 <= p[k] <= max(q[k] for q in Q) + .1 for f in F for p in f for k in (0, 1)), 'kerangka atap keluar denah' # sudut sangat lancip; pemanggil memakai atap datar
        assert datar or abs(sum(abs(luas([p[:2] for p in f])) for f in F) - luas(Q)) < .02 * luas(Q), 'kerangka atap saling menimpa'
        s.searah.add((m, False)) # tiap muka atap lepas sendiri: arahnya dari kerangka, jangan ditebak ulang saat ekspor
        for f in F: V = [h(p) for k, p in enumerate(f) if math.dist(p, f[k - 1]) > 1e-3]; len(V) > 2 and s.tambah(V if luas([v[:2] for v in V]) > 0 else V[::-1], [tuple(range(len(V)))], m)
        if D: s.tambah([(*p, z + tinggi) for p in D], [tuple(range(len(D)))], m)
        s.loft([[(*p, z - .45) for p in Q], [(*p, z) for p in Q]], 'lisplang', False, True)
    def serambi(s, S, lebar, dalam, z, n, r, m='putih', bulat=True, tebal=1.6, ped=0, a=0, tangga=3, atap=None): # barisan kolom di depan muka S, balok di atasnya, segitiga muka bila ped > 0
        S.b(a - lebar / 2 - .6, a + lebar / 2 + .6, -.3, dalam + .6, 0, .16 * tangga + .02, 'granit'); [S.b(a - lebar / 2 - .6, a + lebar / 2 + .6, dalam + .55, dalam + .6 + .34 * (tangga - k), 0, .16 * k + .01, 'granit') for k in range(tangga)]
        [S.kolom(a - lebar / 2 + r + (lebar - 2 * r) * k / max(1, n - 1), dalam - r, .16 * tangga, z, r, m, bulat) for k in range(n)]; S.b(a - lebar / 2 - .35, a + lebar / 2 + .35, -.2, dalam + .35, z, z + tebal, m); S.b(a - lebar / 2 - .8, a + lebar / 2 + .8, -.2, dalam + .8, z + tebal, z + tebal + .35, m)
        if ped: S.poligon([(a - lebar / 2 - .7, z + tebal + .35), (a + lebar / 2 + .7, z + tebal + .35), (a, z + tebal + .35 + ped)], -.2, dalam + .6, m)
        s.rinci(lambda: [S.b(a - lebar / 2 + lebar * (k + .5) / 5 - .5, a - lebar / 2 + lebar * (k + .5) / 5 + .5, dalam / 2 - .15, dalam / 2 + .15, z - .1, z, 'lampu_hangat') for k in range(5)])
    def kanopi(s, S, lebar, dalam, z, m='putih', a=0, tebal=.5, tiang=True): S.b(a - lebar / 2, a + lebar / 2, -.2, dalam, z, z + tebal, m); tiang and [S.kolom(a + q * (lebar / 2 - .8), dalam - .8, 0, z, .3, m) for q in (-1, 1)]; s.rinci(lambda: [S.b(a - lebar / 2 + lebar * (k + .5) / 4 - .3, a - lebar / 2 + lebar * (k + .5) / 4 + .3, dalam * .5, dalam * .5 + .3, z - .08, z, 'lampu_putih') for k in range(4)]); s.pintu(S, min(lebar * .6, 7), a)
    def pintu(s, S, w=5, a=0, h=3): S.b(a - w / 2 - .25, a + w / 2 + .25, -.5, .22, 0, h + .3, 'abu_tua'); S.b(a - w / 2, a + w / 2, -.4, .27, .05, h, 'kaca'); s.rinci(lambda: [S.b(a - w / 2 + w * k / 4 - .04, a - w / 2 + w * k / 4 + .04, .25, .33, .05, h, 'baja') for k in range(5)])
    def mesin(s, P, z, d=S_, antena=0, m='panel_abu', h=4): # rumah lift, tangki air, menara pendingin
        K = muat(P, d)
        if not K: return
        s.pelat(K.pot(.06, .94, .06, .66), z, z + h, m); s.pelat(K.pot(.03, .97, .03, .69), z + h, z + h + .3, 'putih'); s.rinci(lambda: (s.pelat(K.pot(.1, .6, .76, .96), z, z + 2.2, 'kisi'), [s.putar([(1, z), (1, z + 2.1), (.6, z + 2.4), (0, z + 2.45)], 'baja', 12, *K.t(q, .86)) for q in (.72, .9)]))
        if antena: x, y = K.t(.5, .36); s.putar([(.45, z + h), (.3, z + h + antena * .6), (.1, z + h + antena)], 'baja', 8, x, y); s.putar([(0, z + h + antena), (.22, z + h + antena + .1), (.22, z + h + antena + .35), (0, z + h + antena + .45)], 'lampu_merah', 8, x, y)
P_, K_, H_ = 'putih', 'krem', 'granit_gelap'
D = {} # nomor gedung utama -> [nama, pembuat, nomor lain yang ikut digantikan]
def gd(i, nama, *lain): return lambda f: D.__setitem__(i, [nama, f, list(lain)])
def menara(i, nama, d, n, z=None, kaca='kaca', band=(P_, 1.2, .15), tiang=None, tulis=None, tm='emas', lain=(), podium=None, antena=0, kanopi=12, dasar=('granit', .9), t=.45, limas=None, tt=1.6): # gedung bertingkat biasa: satu blok menurut denah OSM
    def f(R):
        P = R.ring(i); z1 = z or B['h'][i]; R.blok(P, 0, z1, n, kaca, band, tiang, t, dasar=dasar); S = Sisi(R, P, d); o = max(band[2], tiang[3] if tiang else 0)
        if limas: R.limasan(P, z1 + 1.1, limas, m='genteng_tua', d=d)
        else: R.mesin(P, z1, d, antena)
        if kanopi: R.kanopi(S, min(kanopi, S.L * .7), 5.5, 4.2, band[0])
        if tulis: w = min(S.L * .86, len(tulis) * tt * .82 + 2); S.b(-w / 2, w / 2, 0, o + .3, 5.1, 5.6 + tt * 1.35, band[0]); S.teks(tulis, 5.35 + tt * .1, tt, tm, o + .32, lebar=w - 1); S.lambang(0, z1 - 2.6, 1.7, o + .1, 'emas', None)
    D[i] = [nama, f, list(lain)]
