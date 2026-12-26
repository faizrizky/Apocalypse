# Dua bangunan integrasi antarmoda. x ke timur, y ke utara, z tinggi, meter. Denah dari scripts/integrasi-denah.py.
# csw: Cakra Selaras Wahana (jembatan cincin, menara barat dan timur tiga lantai, tangkai selatan, lorong ke MRT ASEAN), ketinggian dari tampak selatan Studio Lawang.
# jpm: Jembatan Penyeberangan Multiguna Dukuh Atas (LRT - KRL Sudirman), bentuk dari foto udara dan foto geladaknya.
# Blender -b --factory-startup -P scripts/blender-integrasi.py -- <folder keluaran> <csw|jpm>
# Bahan berakhiran @r hanya digambar dari dekat (perabot, tangga, rusuk).
import json, math, os, sys
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rakit import Rakit, ekspor, tulis
OUT, NAMA = sys.argv[sys.argv.index('--') + 1:][:2]; D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'integrasi-denah.json')))[NAMA]; R = Rakit(); SK = 1.7
def normal(P): # arah keluar tiap titik; panjangnya dibuat supaya sisi yang digeser tetap sejajar
    N = []
    for i, p in enumerate(P):
        a, b = P[i - 1], P[(i + 1) % len(P)]; u, v = Vector((p[0] - a[0], p[1] - a[1])).normalized(), Vector((b[0] - p[0], b[1] - p[1])).normalized(); n1, n2 = Vector((u.y, -u.x)), Vector((v.y, -v.x)); n = (n1 + n2); n = n / max(.5, 1 + n1.dot(n2)); N.append(n)
    return N
def pita(P, prof, m): # penampang tertutup disapu sepanjang garis tertutup
    N = normal(P); R.loft([[(p[0] + n.x * o, p[1] + n.y * o, z) for p, n in zip(P, N)] for o, z in prof + prof[:1]], m, False, False)
def datar(L, z, m, atas=True): # poligon berlubang, satu muka
    R.searah.add((m, False))
    for cincin in L:
        V = [Vector((x, y, 0)) for r in cincin for x, y in r]; F = []
        for t in tessellate_polygon([[Vector((x, y, 0)) for x, y in r] for r in cincin]):
            a, b, c = (V[i] for i in t); k = (b - a).cross(c - a).z
            if abs(k) > 4e-3: F.append(tuple(t) if (k > 0) == atas else tuple(t)[::-1])
        R.tambah([(v.x, v.y, z) for v in V], F, m)
def dinding(L, z0, z1, m): # tepi tegak lubang lantai
    R.searah.add((m, False))
    for cincin in L:
        for r in cincin[1:]:
            for i in range(len(r)): a, b = r[i - 1], r[i]; R.tambah([(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(0, 1, 2, 3)], m); R.tambah([(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(3, 2, 1, 0)], m)
def kacaKeliling(P, z0, z1, buka=lambda x, y: False, rel=True): # kaca, tiang rangka, dan palang tangan di dalamnya
    N = normal(P); n = len(P); R.searah.add(('kaca_bening', False))
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; x, y = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if not buka(x, y):
            R.tambah([(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(0, 1, 2, 3)], 'kaca_bening')
            if rel: R.balok((a[0] - N[i].x * .12, a[1] - N[i].y * .12, z0 + 1.0), (b[0] - N[(i + 1) % n].x * .12, b[1] - N[(i + 1) % n].y * .12, z0 + 1.0), .028, 'baja@r', 5)
        if not (buka(x, y) and buka((a[0] + P[i - 1][0]) / 2, (a[1] + P[i - 1][1]) / 2)): R.kotak(a[0] - N[i].x * .04, a[1] - N[i].y * .04, z0, .07, .1, z1 - z0, 'putih' if i % 3 == 0 else 'putih@r', math.atan2(N[i].y, N[i].x))
def tangga(n, sisi='kaca_bening@r', kolong=True): # anak tangga penuh, ibu tangga, sandaran kaca dan palang tangan
    (ax, ay), (bx, by), z0, z1, w = D['tangga'][n]; a, b = Vector((ax, ay)), Vector((bx, by)); d = (b - a).normalized(); L = (b - a).length; q = Vector((-d.y, d.x)); k = math.ceil((z1 - z0) / .175); s = L / k; rz = math.atan2(d.y, d.x)
    for i in range(k): c = a + d * (s * (i + .5)); z = z0 + (z1 - z0) * (i + 1) / k; R.kotak(c.x, c.y, z - .19, s + .03, w - .12, .19, 'granit', rz); R.kotak(*(a + d * (s * i + .03)), z - .012, .05, w - .16, .014, 'kuning@r', rz)
    T = lambda t, o, h: (*(a + d * (L * t) + q * o), z0 + (z1 - z0) * t + h)
    for t in (-1, 1):
        o = t * w / 2; R.loft([[T(0, o - .06, -.02 if z0 else 0), T(0, o + .06, -.02 if z0 else 0), T(0, o + .06, .22), T(0, o - .06, .22)], [T(1, o - .06, -.42), T(1, o + .06, -.42), T(1, o + .06, .12), T(1, o - .06, .12)]], 'putih', True, True)
        R.searah.add((sisi, False)); P = [T(0, o, .2), T(1, o, .12), T(1, o, 1.0), T(0, o, 1.0)]; R.tambah(P, [(0, 1, 2, 3)], sisi); R.balok(T(0, o, 1.02), T(1, o, 1.02), .032, 'baja@r', 6)
def eskalator(p, q_, z0, z1, w=1.0): # badan miring, anak tangga gelap, sandaran kaca berpegangan karet hitam
    a, b = Vector(p), Vector(q_); d = (b - a).normalized(); L = (b - a).length; n = Vector((-d.y, d.x)); T = lambda t, o, h: (*(a + d * (L * t) + n * o), z0 + (z1 - z0) * max(0, min(1, (t - .06) / .88)) + h)
    ts = [0, .06, .94, 1]; R.loft([[T(t, -w / 2, -.5 if z0 or t > .2 else 0), T(t, w / 2, -.5 if z0 or t > .2 else 0), T(t, w / 2, .06), T(t, -w / 2, .06)] for t in ts], 'baja', True, True); R.loft([[T(t, -w / 2 + .14, .05), T(t, w / 2 - .14, .05), T(t, w / 2 - .14, .085), T(t, -w / 2 + .14, .085)] for t in ts], 'abu_gelap', True, True)
    for o in (-w / 2 + .06, w / 2 - .06): R.loft([[T(t, o - .05, .05), T(t, o + .05, .05), T(t, o + .05, .95), T(t, o - .05, .95)] for t in ts], 'kaca_bening@r', True, True); [R.balok(T(ts[i], o, .98), T(ts[i + 1], o, .98), .05, 'besi_hitam@r', 6) for i in range(3)]
def lift(x, y, z0, z1, lantai, w=2.2): # sumur kaca, rangka baja, kabin, dan pintu di tiap lantai
    for a in (-1, 1): [R.kotak(x + a * w / 2, y + b * w / 2, z0, .16, .16, z1 - z0, 'abu_gelap') for b in (-1, 1)]
    z = z0 + 2.9
    while z < z1 - .1: [R.kotak(x + a * w / 2, y, z, .1, w, .12, 'abu_gelap') for a in (-1, 1)]; [R.kotak(x, y + b * w / 2, z, w, .1, .12, 'abu_gelap') for b in (-1, 1)]; z += 3.1
    [R.kotak(x + a * w / 2, y, z0, .02, w - .16, z1 - z0, 'kaca_bening') for a in (-1, 1)]; [R.kotak(x, y + b * w / 2, z0, w - .16, .02, z1 - z0, 'kaca_bening') for b in (-1, 1)]
    k = lantai[1]; R.kotak(x, y, k + .02, w - .4, w - .4, 2.35, 'baja'); R.kotak(x, y, z1, w + .3, w + .3, .22, 'putih')
    for l in lantai: [R.kotak(x + a * .46, y - w / 2 - .06, l, .9, .05, 2.15, 'baja') for a in (-1, 1)]; R.kotak(x, y - w / 2 - .06, l + 2.15, 2.1, .1, .25, 'abu_gelap')
def lampu(P, z, tiap=3.2): # lampu garis di langit-langit, mengikuti titik-titik P
    for x, y, r in P: R.kotak(x, y, z - .05, 1.3, .1, .05, 'lampu_putih', r)
def kios(x, y, z, rz, w, warna): # kios makanan kecil: meja, dinding belakang berrak, kanopi berwarna menyala
    c, s = math.cos(rz), math.sin(rz); A = lambda u, v: (x + u * c - v * s, y + u * s + v * c); K = lambda u, v, h, a, b, t, m: R.kotak(*A(u, v), z + h, a, b, t, m, rz)
    K(0, .9, 0, w, .12, 2.5, 'putih'); K(0, -.55, 0, w, .5, 1.0, 'kayu@r'); K(0, -.55, 1.0, w + .06, .6, .05, 'granit_gelap@r'); K(0, .1, 2.35, w + .1, 1.9, .42, warna); K(0, -.86, 2.42, w * .8, .03, .28, 'layar'); [K(0, .72, .9 + i * .45, w - .2, .3, .03, 'kayu@r') for i in range(3)]
    [K(-w / 2 + .4 + i * (w - .8) / 5, .7, .93 + (i % 3) * .45, .28, .2, .3, m) for i, m in enumerate(('kain_merah@r', 'kuning@r', 'kain_krem@r', 'cat_biru@r', 'kain_merah@r', 'kain_krem@r'))]; K(w / 4, -.6, 1.05, .34, .3, .36, 'besi_hitam@r')
def gerbang(x, y, z, rz, n): # gerbang tap, daunnya terbuka
    for i in range(n): u = (i - (n - 1) / 2) * 1.05; X, Y = x - u * math.sin(rz), y + u * math.cos(rz); R.kotak(X, Y, z, 1.2, .2, 1.0, 'baja', rz); R.kotak(X, Y, z + 1.0, .3, .18, .09, 'layar', rz); R.kotak(X - .12 * math.sin(rz), Y + .12 * math.cos(rz), z + .35, .4, .03, .5, 'kaca_bening@r', rz)

def csw():
    # ---- lantai 1: seluruh denah ----
    Z1, Z2, Z3 = 6.3, 9.6, 12.7; utara = lambda x, y: y > 136
    datar(D['L1'], Z1, 'dek_csw'); datar(D['alas'], 5.72, 'putih', False); dinding(D['L1'], 5.72, Z1, 'putih')
    for P in (D['luar'], D['dalam']):
        pita(P, [(-.25, 5.7), (.34, 5.7), (.78, 6.12), (.5, 6.42), (-.06, 6.42), (-.25, 6.25)], 'fascia_csw'); pita(P, [(-.7, 8.95), (-.1, 8.32), (.36, 8.3), (.86, 8.72), (.56, 9.46), (.05, 9.56), (-.7, 9.5)], 'fascia_csw'); kacaKeliling(P, 6.42, 8.4, utara)
    datar(D['atap1'], 9.44, 'atap_sky'); datar(D['atap1'], 9.36, 'atap_sky', False); datar(D['plafon1'], 9.2, 'putih', False)
    for a in range(0, 360, 5): # rusuk atap, lampu, dan ubin pemandu kuning di cincin
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); x, y = 31.75 * c, 31.75 * s
        if (abs(y - SK) < 4.6 and abs(x) > 20) or (x < -14 and y > 12): continue
        R.kotak(x, y, 9.12, 3.9, .12, .24, 'putih@r', math.radians(a))
        if a % 10 == 0: R.kotak(30.5 * c, 30.5 * s, 9.05, .1, 1.3, .06, 'lampu_putih', math.radians(a))
    B = [(32.4 * math.cos(math.radians(a)), 32.4 * math.sin(math.radians(a))) for a in range(-172, 172, 4)]
    for p, q in zip(B, B[1:]): d = Vector(q) - Vector(p); m = (Vector(p) + Vector(q)) / 2; R.kotak(m.x, m.y, Z1, d.length + .02, .3, .012, 'kuning', math.atan2(d.y, d.x))
    for x, y in D['kolom']: R.putar([(.4, 0), (.4, 5.1), (.62, 5.72)], 'abu_gelap', 16, x, y, True, False); R.putar([(.62, 0), (.62, .5), (.45, .62)], 'beton', 16, x, y, False, False)
    for y in (-38, -41.5, -45, -48.5, -52, -55.5): R.kotak(0, y, 9.12, 2 * (7.0 + (y + 38) * .13), .12, .24, 'putih@r'); R.kotak(-2.6, y + 1.6, 9.05, .1, 1.3, .06, 'lampu_putih')
    # ---- menara barat dan timur: lantai 2, lantai 3, atap tebal ----
    for P, L2, L3, atap in ((D['menaraB'], D['L2b'], D['L3b'], D['atapB']), (D['menaraT'], D['L2t'], D['L3t'], D['atapT'])):
        for L, z in ((L2, Z2), (L3, Z3)): datar(L, z, 'dek_csw'); datar(L, z - .4, 'putih', False); dinding(L, z - .4, z, 'putih')
        pita(P, [(-.25, 9.2), (.3, 9.2), (.5, 9.72), (-.05, 9.72), (-.25, 9.55)], 'fascia_csw'); kacaKeliling(P, 9.72, 11.6)
        pita(P, [(-.25, 11.5), (.34, 11.46), (1.0, 11.9), (.66, 12.78), (-.05, 12.82), (-.25, 12.65)], 'fascia_csw'); kacaKeliling(P, 12.82, 15.6)
        pita(P, [(-.4, 15.5), (.4, 15.45), (1.25, 16.0), (.75, 18.05), (.35, 18.1), (.25, 16.3), (-.4, 16.3)], 'fascia_csw'); datar(atap, 16.2, 'atap_halte'); datar(atap, 15.7, 'putih', False); dinding(atap, 15.7, 16.2, 'putih')
    # ---- penghubung MRT: aula dua lantai miring 45 derajat ----
    pita(D['blok2'], [(-.2, 9.3), (.2, 9.3), (.2, 9.62), (-.2, 9.62)], 'putih'); kacaKeliling(D['blok2'], 9.62, 11.6, rel=False); pita(D['blok2'], [(-.4, 11.5), (.36, 11.46), (1.0, 11.9), (.66, 12.7), (.2, 12.75), (-.4, 12.6)], 'fascia_csw'); datar(D['atapBlok'], 12.6, 'atap_halte'); datar(D['atapBlok'], 12.2, 'putih', False)
    for u in range(4): R.kotak(-29 + u * 3.6, 20.6 + u * 3.6, 12.1, 1.6, .14, .06, 'lampu_putih', math.pi / 4)
    # ---- tangga, eskalator, lift ----
    for n in D['tangga']: tangga(n)
    eskalator((-1.35, -56.8), (-1.35, -42), 0, Z1); eskalator((-19.0, 32.0 - .2), (-27.8, 23.0), 0, Z1); eskalator((-43.2, -6.0), (-49.8, -6.0), Z1, Z2)
    R.kotak(-57.6, 1.95, 17.4, 2.2, 4.0, .2, 'granit'); R.kotak(-47.6, 1.95, 22.12, 2.4, 4.0, .22, 'granit') # bordes ke geladak koridor 13
    for y in (-.15, 4.05): R.balok((-58.7, y, 18.6), (-56.6, y, 18.6), .035, 'baja@r'); [R.balok((x, y, 17.6), (x, y, 18.6), .03, 'baja@r') for x in (-58.7, -57.6, -56.6)]
    R.balok((-58.7, -.15, 18.6), (-58.7, 4.05, 18.6), .035, 'baja@r')
    for x1, y, w in ((-51.5, .8, 2.3), (-55.2, 3.1, 2.3)): R.kotak((-58.9 + x1) / 2, y, 20.4, x1 + 58.9, w, .14, 'putih') # atap bordes; di atas tangga yang naik ke halte berhenti lebih awal supaya ruang kepalanya cukup
    [R.kotak(x, y, 16.2, .12, .12, 4.2, 'putih') for x, y in ((-58.8, -.25), (-55.2, -.25), (-51.6, -.25), (-58.8, 4.15), (-55.3, 4.15))]
    lift(23.1, SK, 0, 21.0, (.05, Z1, Z2, Z3)); lift(-33.4, 18.9, 0, 9.1, (.05, Z1), 2.0)
    # ---- pilar koridor 13 yang menembus gedung, dan yang di luar cincin ----
    for x in (-25.6, 26.9, 67): R.loft([[(x + a * w, SK + b * d, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, d, z in ((1.7, 2.1, 0), (1.7, 2.1, .5), (1.4, 1.75, .7), (1.4, 1.75, 17.2), (1.6, 4.2, 19.4), (1.6, 6.6, 20.4), (1.6, 6.9, 21.05))], 'beton_tua')
    # ---- isi lantai: kios, gerbang tap, papan jadwal, bangku ----
    for x, y, z, rz, w, m in ((-52, 6.6, Z1, .28, 3.6, 'kain_merah'), (-47, 8.6, Z1, .3, 3.6, 'cat_biru'), (-38.6, 11.6, Z1, .3, 4, 'jingga_atap'), (-37.4, -8.2, Z1, math.pi + .42, 3.6, 'cat_merah'), (-52, 5.6, Z2, .3, 3.4, 'kuning'), (-38, 11.4, Z2, -.1, 4, 'cat_biru'), (-37, -7.8, Z2, math.pi + .2, 4, 'jingga_atap'), (-37, 11, Z3, -.1, 4, 'cat_merah'), (-38, -7.6, Z3, math.pi + .1, 4, 'cat_biru'), (45.5, 4.5, Z2, 0, 3, 'jingga_atap'), (30.8, 4.6, Z3, 0, 3.4, 'cat_biru')): kios(x, y, z, rz, w, m)
    gerbang(-30.2, 7.4, Z1, .1, 4); gerbang(0, -37.6, Z1, math.pi / 2, 6); gerbang(32.2, SK + 2.9, Z1, 0, 2); gerbang(32.2, SK - 2.9, Z1, 0, 2); gerbang(-23.8, 22.6, Z1, -math.pi / 4, 4)
    for x, y, rz in ((8, 30.9, 1.32), (22.5, 22.2, .78), (16, -27.6, -1.05), (-16.5, -27.2, -2.1), (-22.6, -22.4, -2.35)): c, s = math.cos(rz), math.sin(rz); R.kotak(x + c * .9, y + s * .9, Z1 + .4, .42, 2.0, .06, 'kayu@r', rz); [R.kotak(x + c * .9 - s * t, y + s * .9 + c * t, Z1, .36, .06, .4, 'baja@r', rz) for t in (-.8, .8)]
    for x, y, rz in ((-33.6, -4.6, .1), (0, -34.6, math.pi / 2), (28.6, 10.2, 1.25), (-20.6, 27.4, -.78)): R.kotak(x, y, 8.25, .1, 2.6, .6, 'besi_hitam', rz); R.kotak(x, y, 8.3, .13, 2.45, .5, 'layar', rz); [R.balok((x - math.sin(rz) * t, y + math.cos(rz) * t, 8.85), (x - math.sin(rz) * t, y + math.cos(rz) * t, 9.3), .02, 'baja@r') for t in (-1, 1)]
    for z in (Z2 - .42, Z3 - .42, 15.68):
        for x, y in [(a, b) for a in (-54, -46, -38, -32) for b in (-6, SK + .1, 8.4)] + [(a, b) for a in (20, 30, 39, 47) for b in (SK - 2.4, SK + 2.4)]:
            if (x < -50 and abs(y - SK) > 3): continue
            R.kotak(x, y, z - .05, 1.5, .12, .05, 'lampu_putih')
    # ---- halte kecil Kejaksaan Agung di bawah tangkai selatan ----
    def lonjong(r, y0, y1, n=12): return [(r * math.cos(math.radians(t)), y1 + r * math.sin(math.radians(t))) for t in range(0, 181, 180 // n)] + [(r * math.cos(math.radians(t)), y0 + r * math.sin(math.radians(t))) for t in range(180, 361, 180 // n)]
    H = lonjong(3.4, -76, -62); R.loft([[(x, y, z) for x, y in H] for z in (0, 1.0)], 'granit', True); pita(H, [(-.12, 1.0), (.08, 1.0), (.08, 2.2), (-.12, 2.2)], 'putih'); pita(H, [(-.4, 3.7), (.3, 3.7), (.9, 4.1), (.6, 4.75), (-.4, 4.8)], 'fascia_csw'); datar([[H]], 4.76, 'atap_halte'); datar([[H]], 3.8, 'putih', False); [R.kotak(x, y, 1, .14, .14, 2.8, 'putih') for x in (-2.8, 2.8) for y in (-76, -71.3, -66.7, -62)]; [R.kotak(0, y, 3.72, .12, 2, .06, 'lampu_putih') for y in (-75, -69, -63)]
    R.kotak(0, -52, -.02, 9.4, 58, .2, 'beton') # pulau jalan di bawah tangkai
    for y in range(38, 136, 4): R.kotak(-17.85, y, 9.12, 4.0, .12, .24, 'putih@r'); R.kotak(-17.85, y + 2, 9.05, .1, 1.5, .06, 'lampu_putih') # lorong ke MRT
    R.kotak(-16.7, 86, Z1, .3, 100, .012, 'kuning')
    for V, _ in R.b.values(): # lorong menanjak 1,7 m ke lantai jembatan masuk MRT
        for i, (x, y, z) in enumerate(V):
            if y > 92: t = min(1, (y - 92) / 40); V[i] = (x, y, z + 1.7 * t * t * (3 - 2 * t) * min(1, max(0, z) / 5.7))
    m, n, sx = Vector((-27.8, 28.45)), Vector((-.698, .716)), Vector((-.716, -.698)) # papan nama di atap blok, menghadap barat laut (tepi panjang blok2)
    o = m - n * .7; tulis(R, 'CSW - ASEAN', (*o, 10.05), (*sx, 0), (*n, 0), 1.25, .16, 'cat_biru', fon='Arial Bold'); [R.balok((*(o + sx * u), 9.4), (*(o + sx * u), 10.5), .05, 'baja', 5) for u in (-4, -2, 0, 2, 4)]; R.balok((*(o - sx * 4.8), 10.0), (*(o + sx * 4.8), 10.0), .05, 'baja', 5)

def jpm():
    LT = D['LT']; H = 3.15; halus = lambda t: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, t))); naik = lambda y: 3.5 * halus((y + 74) / 14) * halus((-2 - y) / 14) # atap naik di atas teras tingkat dua
    pita(D['geladak'], [(-.35, LT - 1.15), (.12, LT - 1.15), (.3, LT - .3), (.3, LT + .1), (-.3, LT + .1)], 'aluminium'); datar(D['L'], LT, 'granit_csw'); datar(D['L'], LT - .95, 'abu_gelap', False); dinding(D['L'], LT - .95, LT, 'putih')
    P = D['geladak']; N = normal(P); n = len(P); R.searah.add(('jeruji', False)); T = D['tangga']
    def buka(x, y): # mulut tangga dan sambungan ke ruang karcis LRT
        return math.hypot(x + 2.6, y + 105.05) < 2.4 or any(math.hypot(x - T[k][1][0], y - T[k][1][1]) < 2.0 for k in ('utara', 'selatan'))
    def pagar(A, B, z): # jeruji putih, tiang, dan palang tangan
        R.tambah([(*A, z + .1), (*B, z + .1), (*B, z + 1.12), (*A, z + 1.12)], [(0, 1, 2, 3)], 'jeruji'); R.balok((*A, z + 1.16), (*B, z + 1.16), .035, 'baja', 5); R.balok((*A, z), (*A, z + 1.16), .03, 'besi_putih@r', 4)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]
        if not buka((a[0] + b[0]) / 2, (a[1] + b[1]) / 2): pagar(tuple(Vector(a) - N[i] * .12), tuple(Vector(b) - N[(i + 1) % n] * .12), LT)
    L = D['lubang']; c = Vector(T['bawah'][1]); [pagar(L[i - 1], L[i], LT) for i in range(len(L)) if (Vector(L[i - 1]) + Vector(L[i]) - 2 * c).length > 2.2]
    # atap menerus: pelat tebal bertepi bulat, langit-langit putih
    mulai = {k: len(v[0]) for k, v in R.b.items()}; z = LT + H
    pita(D['atap'], [(-1.0, z), (-.1, z - .04), (.38, z + .16), (.52, z + .45), (.36, z + .74), (-.2, z + .9), (-1.0, z + .92)], 'panel_jpm'); datar(D['atapB'], z + .88, 'panel_jpm'); datar(D['atapB'], z + .03, 'panel_jpm', False)
    for x, y in D['tiang']: R.kotak(x, y, z - .5, .34, .34, .55, 'abu_gelap')
    a, b = Vector(D['sumbu'][0]), Vector(D['sumbu'][1]); d = (b - a).normalized(); q = Vector((d.y, -d.x)); G = lambda t, o: a + d * t + q * o; rz = math.atan2(d.y, d.x)
    for t in range(-4, 74, 5): [R.kotak(*G(t, o), z - .03, 1.6, .14, .06, 'lampu_putih', rz) for o in (-3.4, 3.4)]
    for (x, y), r in [((-6 + i * 5.2, 13.5 + i * 6.6), .9) for i in range(5)] + [((18 + i * 1.5, 52 + i * 6.6), 1.35) for i in range(6)] + [((32.6 - i * 6, 95.6 + i * 1.3), -.22) for i in range(6)] + [((42 - i * 6, 107 + i * 1.3), -.22) for i in range(5)]: R.kotak(x, y, z - .03, 1.6, .14, .06, 'lampu_putih', r)
    for k, (V, _) in R.b.items():
        for i in range(mulai.get(k, 0), len(V)): x, y, h = V[i]; V[i] = (x, y, h + naik(y))
    for x, y in D['tiang']: R.kotak(x, y, LT, .3, .3, H - .4 + naik(y), 'abu_gelap'); R.kotak(x, y, LT, .52, .52, .3, 'abu_gelap')
    for x, y in D['kolom']: R.putar([(.55, -1), (.55, LT - 2.6), (.95, LT - 1.0)], 'beton', 18, x, y, True, False)
    # teras tingkat dua menghadap waduk
    zt = T['teras'][3]; E = D['teras']; M = normal(E); datar(D['terasB'], zt, 'granit_csw'); datar(D['terasB'], zt - .35, 'panel_jpm', False); pita(E, [(-.2, zt - .36), (.12, zt - .36), (.22, zt + .08), (-.2, zt + .08)], 'panel_jpm'); c = Vector(T['teras'][1])
    for i in range(len(E)):
        p, r = E[i], E[(i + 1) % len(E)]
        if ((Vector(p) + Vector(r)) / 2 - c).length > 1.5: pagar(tuple(Vector(p) - M[i] * .1), tuple(Vector(r) - M[(i + 1) % len(E)] * .1), zt)
    for t in (27, 34, 41, 48, 55, 61): [R.kotak(*G(t, o), LT, .3, .3, zt - .35 - LT, 'abu_gelap', rz) for o in (.9, 5.1)]; R.kotak(*G(t, 3), zt - .4, 1.4, .12, .05, 'lampu_putih', rz)
    for k in T: tangga(k, 'jeruji')
    # ubin pemandu, bangku, tempat sampah, papan arah
    jalur = [G(-3, -4.6), G(66, -4.6), Vector((-14.5, 1.5)), Vector((14.5, 39)), Vector((25.6, 88)), Vector((31, 93)), Vector((1.6, 99.6))]
    for a_, b_ in zip(jalur, jalur[1:]): m = (a_ + b_) / 2; e = b_ - a_; R.kotak(m.x, m.y, LT, e.length, .3, .012, 'kuning', math.atan2(e.y, e.x))
    for t in (32, 46, 58): c_ = G(t, -.6); R.kotak(*c_, LT + .4, 2.2, .46, .07, 'kayu@r', rz); [R.kotak(*G(t + o, -.6), LT, .07, .4, .4, 'abu_gelap', rz) for o in (-.8, .8)]; R.kotak(*G(t + 2.2, -.6), LT, .4, .4, .85, 'baja@r', rz)
    for p, r in ((G(1, 0), rz + math.pi / 2), (Vector((2, 27)) + Vector((1, 1)), .9 + math.pi / 2), (Vector((30, 97)), math.pi / 2 - .22)): R.kotak(p.x, p.y, LT + 2.35, 3.2, .1, .5, 'besi_hitam', r); R.kotak(p.x, p.y, LT + 2.4, 3.0, .13, .4, 'layar', r); [R.balok((p.x + math.cos(r) * o, p.y + math.sin(r) * o, LT + 2.85), (p.x + math.cos(r) * o, p.y + math.sin(r) * o, LT + H), .025, 'baja@r') for o in (-1.3, 1.3)]
{'csw': csw, 'jpm': jpm}[NAMA]()
print('segitiga kasar', {m: sum(len(f) - 2 for f in F) for (m, _), (V, F) in sorted(R.b.items(), key=lambda q: -sum(len(f) - 2 for f in q[1][1]))})
ekspor(R, NAMA, OUT, 7, 5, belah=('dek_csw', 'putih', 'atap_halte', 'beton_tua', 'granit_csw', 'panel_jpm'))
