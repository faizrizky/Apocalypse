# Halte BRT Transjakarta: tiap gaya terdiri atas petak yang diulang sepanjang denah dan ujungnya. x = memanjang, y = ke jalur bus, z = tinggi, dalam meter.
# Blender -b --factory-startup -P scripts/blender-halte.py -- <folder keluaran> <gaya> <petak|ujung|turun|buntu|sambung>   (turun: petak 8 m tanpa pintu, atapnya dibuka untuk tangga dari stasiun LRT di atasnya; buntu: ujung tertutup, hanya baru dan layang; sambung: ujung sky yang pagarnya terbuka untuk jembatan Jalan Jatibaru)
# Gaya dibaca dari Street View 73 halte di dalam peta (hanya dilihat; daftarnya di catatan/telusur-jalan.md). Ukuran petak dan ujung juga tertulis di GAYA, kota/halte.js.
import math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rakit import Rakit, ekspor
OUT, NAMA, BAGIAN = sys.argv[sys.argv.index('--') + 1:][:3]

def jala(R, P, arah, m, halus=True): # permukaan dari kisi titik P[i][j]; arah(p) = arah luar di titik tengahnya
    a, b = len(P), len(P[0]); V = [v for r in P for v in r]; F = []
    for i in range(a - 1):
        for j in range(b - 1):
            q = [i * b + j, (i + 1) * b + j, (i + 1) * b + j + 1, i * b + j + 1]; A, B, C, D = (np.array(V[k]) for k in q); n = np.cross(C - A, D - B)
            if np.linalg.norm(n) < 1e-7: continue
            F.append(tuple(q) if n @ np.array(arah((A + B + C + D) / 4)) > 0 else tuple(q[::-1]))
    R.searah.add((m, halus)); R.tambah(V, F, m, halus)
def lantai(R, L, W, kerb=True):
    R.kotak(0, 0, 0, L, 2 * W + .1, .92, 'beton'); R.kotak(0, 0, .92, L, 2 * W + .3, .1, 'granit')
    if kerb:
        n = round(L / .6)
        for s in (-1, 1): [R.kotak(-L / 2 + L / n * (i + .5), s * (W + .14), .02, L / n - .04, .22, .32, 'putih' if i % 2 else 'abu_gelap') for i in range(n)]
def pintu(R, s, W, x=0, bingkai='abu_gelap'): # dua daun kaca geser dan garis kuning peron
    for a in (-.5, .5): R.kotak(x + a, s * (W - .07), 1.06, .98, .03, 2.2, 'kaca_bening'); [R.kotak(x + a + t * .47, s * (W - .07), 1.06, .05, .05, 2.2, bingkai) for t in (-1, 1)]
    for a in (-1.05, 1.05): R.kotak(x + a, s * W, 1.02, .08, .12, 2.3, bingkai)
    R.kotak(x, s * (W + .02), 1.02, 2.1, .3, .015, 'kuning'); R.kotak(x, s * W, 3.26, 2.2, .12, .1, bingkai)
def gerbang(R, x, W, n): # gerbang tap berjajar melintang
    for i in range(n): y = (i - (n - 1) / 2) * (2 * W - .9) / max(1, n - 1); R.kotak(x, y, 1.02, 1.15, .22, .98, 'baja'); R.kotak(x + .25, y, 2.0, .3, .2, .1, 'layar'); R.kotak(x, y + .13, 1.35, .45, .03, .5, 'kaca_bening')
def turun(R, x, W, rel='besi_putih'): # tangga landai di depan gerbang dengan pagar tiga batang
    for i in range(5): R.kotak(x + .16 + i * .32, 0, 0, .32, 2 * W - .5, .92 - (i + 1) * .155, 'granit')
    for y in (.3 - W, W - .3):
        for z in (.35, .65, .95): R.balok((x, y, 1 + z), (x + 1.7, y, .05 + z), .024, rel, 6)
        [R.balok((x + a, y, 1 - a * .56), (x + a, y, 1.97 - a * .56), .03, rel, 8) for a in (0, .85, 1.7)]
def tunggu(R, z=4.5): # bangku sandar dan layar jadwal
    [R.balok((x, 0, 1.02), (x, 0, 1.8), .035, 'baja', 8) for x in (-1.2, 1.2)]; R.balok((-1.7, 0, 1.8), (1.7, 0, 1.8), .06, 'cat_biru', 10)
    R.kotak(0, 0, 2.85, 1.5, .1, .42, 'besi_hitam'); [R.balok((x, 0, 3.27), (x, 0, z), .018, 'baja') for x in (-.6, .6)]; [R.kotak(0, s * .056, 2.9, 1.4, .012, .32, 'layar') for s in (-1, 1)]
def kisi(R, x, w, s, W, z0, z1, m='aluminium', d=.115): # panel berkisi miring dengan punggung gelap
    R.kotak(x, s * (W - .05), z0, w, .02, z1 - z0, 'abu_gelap'); [R.kotak(x + t * (w / 2 - .035), s * W, z0, .07, .1, z1 - z0, m) for t in (-1, 1)]
    for z in np.arange(z0 + .03, z1 - .06, d): y = s * W; P = [(y + s * .05, z), (y - s * .03, z + .075), (y - s * .03, z + .09), (y + s * .05, z + .018)]; R.loft([[(X, a, b) for a, b in P][::s] for X in (x - w / 2 + .06, x + w / 2 - .06)], m, True, True)

turun_ = BAGIAN == 'turun'; RUAS = lambda L: ((-4, -2.85, 0), (-2.85, 1.9, 1.12), (1.9, 4, 0)) if turun_ else ((-L / 2, L / 2, 0),) # ruas atap: x0, x1, setengah lebar lubangnya
def kerawang(R, x, w, y, z0, z1, d=.21): # panel hitam berlubang belah ketupat: dua lapis bilah miring di dalam bingkai
    [R.kotak(x + a * (w / 2 - .03), y, z0, .06, .07, z1 - z0, 'besi_hitam') for a in (-1, 1)]; [R.kotak(x, y, z, w, .07, .05, 'besi_hitam') for z in (z0, z1 - .05)]; h = z1 - z0
    for t in (-1, 1):
        for i in range(1, round((w + h) / d)): c = i * d; a, b = (max(0, c - h), min(h, c)), (min(w, c), max(0, c - w)); R.balok((x + t * (a[0] - w / 2), y + t * .008, z0 + a[1]), (x + t * (b[0] - w / 2), y + t * .008, z0 + b[1]), .028, 'besi_hitam', 4)
def lama(ujung): # kotak aluminium abu berkisi, atap datar berlisplang gelap (Petojo, Roxy, Flyover Kuningan, koridor 9)
    R = Rakit(); L = 3.0 if ujung else 8.0 if turun_ else 6.0; W = 1.95; lantai(R, L, W); x1 = L / 2; H = lambda y: 3.62 + .05 * (2.75 - abs(y))
    for s in (-1, 1):
        for a, b, y0 in RUAS(L):
            R.loft([[(x, s * y, z) for y, z in ((y0, H(y0) + .16), (2.75, H(2.75) + .16), (2.75, H(2.75) - .16), (2.62, H(2.75) - .16), (2.62, H(2.6)), (y0, H(y0)))][::s] for x in (a, b)], 'abu_gelap', True, True)
            R.loft([[(x, s * y, z) for y, z in ((y0 + .02, H(y0) + .175), (2.66, H(2.66) + .175), (2.66, H(2.66) + .162), (y0 + .02, H(y0) + .162))][::s] for x in (a, b)], 'atap_halte', True, True)
        R.kotak(0, s * (1.45 if turun_ else .95), 3.6, L * .8, .14, .05, 'lampu_putih')
        if turun_: [kisi(R, x, 1.96, s, W, 1.04, 3.28) for x in (-3, -1, 1, 3)]; R.kotak(0, s * W, 3.36, L, .08, .24, 'aluminium')
        elif not ujung:
            pintu(R, s, W); kisi(R, 2.05, 1.86, s, W, 1.04, 3.28); kisi(R, -2.42, 1.12, s, W, 1.04, 3.28); R.kotak(-1.47, s * W, 1.04, .74, .08, 1.0, 'aluminium'); R.kotak(-1.47, s * W, 2.04, .74, .03, 1.24, 'kaca_bening')
            R.kotak(0, s * W, 3.36, L, .08, .24, 'aluminium'); R.kotak(-1.47, s * (W + .055), 2.3, .62, .02, .62, 'cat_biru'); R.kotak(-1.47, s * (W + .068), 2.66, .5, .008, .12, 'putih'); R.kotak(-1.47, s * (W + .068), 2.44, .34, .008, .07, 'putih')
        else:
            kisi(R, -.72, 1.5, s, W, 1.04, 3.28); R.kotak(-.72, s * W, 3.36, 1.5, .08, .24, 'aluminium'); [R.balok((a, s * W, 1), (a, s * W, 3.62), .055, 'aluminium', 8) for a in (.1, 1.42)]; [R.balok((.1, s * W, z), (1.42, s * W, z), .025, 'besi_putih', 6) for z in (1.35, 1.65, 1.95)]
    if ujung: gerbang(R, -.1, W, 4); turun(R, x1, W)
    elif not turun_: tunggu(R, 3.62)
    return R
def baru(ujung): # putih memanjang, atap datar tebal, dinding rendah tertutup dan bagian atas terbuka berkaca (Kota, Glodok, Halimun, Karet)
    R = Rakit(); L = 3.0 if ujung else 8.0 if turun_ else 6.0; W = 2.5; lantai(R, L, W); x1 = L / 2
    for a, b, y0 in RUAS(L): [(R.kotak((a + b) / 2, s * (y0 + 3.6) / 2, 4.0, b - a, 3.6 - y0, .12, 'putih'), R.kotak((a + b) / 2, s * (y0 + 3.5) / 2, 4.44, b - a, 3.5 - y0, .05, 'atap_halte'), y0 and R.kotak((a + b) / 2, s * (y0 + .04), 4.0, b - a, .08, .49, 'putih')) for s in (-1, 1)]
    for s in (-1, 1):
        R.kotak(0, s * 3.6, 3.92, L, .12, .62, 'putih'); R.kotak(0, s * 3.667, 3.96, L, .014, .07, 'cat_biru'); R.kotak(0, s * 1.25, 3.95, L * .86, .1, .05, 'lampu_putih')
        if turun_: # tanpa pintu: dinding rendah putih dan panel berlubang hitam di atasnya
            for x in (-3, -1, 1, 3): R.kotak(x, s * W, 1.02, 1.84, .14, .98, 'putih'); kerawang(R, x, 1.84, s * W, 2.05, 3.4); R.kotak(x, s * (W + .076), 1.08, 1.84, .012, .1, 'cat_biru')
            for x in (-2, 0, 2): R.kotak(x, s * W, 1.02, .16, .18, 2.98, 'putih')
        elif not ujung:
            pintu(R, s, W)
            for x in (-2.05, 2.05): R.kotak(x, s * W, 1.02, 1.84, .14, .98, 'putih'); R.kotak(x, s * W, 2.0, 1.84, .18, .05, 'baja'); R.kotak(x, s * W, 2.05, 1.84, .02, 1.3, 'kaca_bening'); R.kotak(x, s * W, 3.35, 1.84, .06, .06, 'abu_gelap'); R.kotak(x, s * (W + .076), 1.08, 1.84, .012, .1, 'cat_biru')
            for x in (-1.12, 1.12): R.kotak(x, s * (W - .16), 1.02, .22, .22, 2.98, 'putih')
        else: # dinding penutup putih berlambang bundar biru
            R.kotak(-.4, s * W, 1.02, 2.2, .16, 2.98, 'putih'); R.balok((-.4, s * (W + .08), 2.75), (-.4, s * (W + .1), 2.75), .52, 'cat_biru', 28)
            for a, b in ((.2, .1), (-.02, -.16)): R.kotak(-.4 + a * .3, s * (W + .104), 2.75 + b, .6, .01, .1, 'putih')
            R.kotak(1.2, s * (W - .1), 1.02, .26, .26, 2.98, 'putih')
    if BAGIAN == 'buntu': # muka barat halte Juanda (Street View Agustus 2024): dinding putih penuh, dua jendela gelap serong, tanpa pintu
        R.kotak(x1 - .1, 0, 1.02, .2, 2 * W + .1, 2.98, 'putih'); R.kotak(x1 + .03, 0, 1.02, .06, 2 * W + .1, .14, 'cat_biru')
        for y in (-1.15, 1.15): R.loft([[(x, y + a + t, z) for a, t, z in ((-.75, -.3, 1.7), (.75, -.3, 1.7), (.75, .3, 3.5), (-.75, .3, 3.5))] for x in (x1, x1 + .02)], 'kaca', True, True)
    elif ujung: gerbang(R, -.1, W, 5); turun(R, x1, W, 'baja')
    elif not turun_: tunggu(R, 4.0)
    return R
def dua(ujung, L, U, W, B, zd, buka, sisik, atas): # dua lantai: badan melebar ke geladak yang menjorok. buka = (lebar, tinggi, jarak) bukaan lengkung; atas = bahan panel lantai atas
    R = Rakit(); lb, tb, jr = buka; pj = U if ujung else L; pangkat = 2.4
    y_ = lambda z: W + (B - W) * max(0, (z - 1.0) / (zd - 1.0)) ** pangkat
    tinggi = lambda d: 1.0 + tb * math.sqrt(max(0, 1 - (2 * d / lb) ** 2)) # atap bukaan pada jarak d dari tengahnya
    if not ujung:
        lantai(R, L, W); n = 48; X = [-L / 2 + L * i / n for i in range(n + 1)]; tengah = [(-L / 2 + jr * (k + .5)) for k in range(round(L / jr))]
        for s in (-1, 1):
            z0 = [tinggi(min(abs(x - c) for c in tengah)) for x in X]
            for d, m, a in ((0, sisik, s), (-.16, 'beton_putih', -s)): jala(R, [[(x, s * (y_(z) + d), z) for z in [zb + (zd - zb) * j / 9 for j in range(10)]] for x, zb in zip(X, z0)], lambda p, a=a: (0, a, -.4 * abs(a)), m)
            jala(R, [[(x, s * (y_(zb) + d), zb) for d in (0, -.16)] for x, zb in zip(X, z0)], lambda p: (0, 0, -1), 'beton_putih') # tebal bibir bukaan
            R.balok((-L / 2, s * B, zd + .16), (L / 2, s * B, zd + .16), .3, 'aluminium' if sisik == 'sisik_halte' else 'putih', 12)
            for c in tengah: R.kotak(c, s * (W - .02), 1.02, lb * .9, .1, 1.0, 'granit'); R.kotak(c, s * (W - .02), 2.02, lb * .9, .02, .75, 'kaca_bening'); R.kotak(c, s * W, 1.02, 2.1, .34, .015, 'kuning')
            [R.balok((x, s * (B - .35), zd + .3), (x, s * (B - .35), zd + 1.42), .025, 'baja', 6) for x in np.arange(-L / 2 + .75, L / 2, 1.5)]; R.balok((-L / 2, s * (B - .35), zd + 1.42), (L / 2, s * (B - .35), zd + 1.42), .035, 'baja', 8); R.kotak(0, s * (B - .35), zd + .4, L, .02, .95, 'kaca_bening')
            k = round(L / 2); g = L / k
            for i in range(k): R.kotak(-L / 2 + g * (i + .5), s * 2.9, zd + .32, g, .1 if i % 2 else .22, 3.1, 'kaca' if i % 2 else atas); R.kotak(-L / 2 + g * i, s * 2.96, zd + .32, .09, .16, 3.1, 'putih')
        R.kotak(0, 0, zd, L, 2 * B - .1, .32, 'putih'); R.kotak(0, 0, zd + .32, L, 2 * B - .3, .02, 'granit'); R.kotak(0, 0, zd + 3.42, L, 7.4, .34, 'putih'); R.kotak(0, 0, zd + 3.76, L, 7.0, .04, 'atap_halte')
        R.kotak(0, 0, 4.12, L, 2 * W - .2, .06, 'putih'); [R.kotak(0, s * 1.2, 4.07, L * .9, .12, .05, 'lampu_putih') for s in (-1, 1)]; tunggu(R, 4.12)
        for x in ((-L / 4, L / 4) if L > 9 else (0,)): R.balok((x + 1.9, 0, 1), (x + 1.9, 0, 4.15), .19, 'putih', 14)
    else: # haluan setengah elips; pintu masuk di hidungnya
        x0 = -U / 2; sudut = [math.pi * (i / 40 - .5) for i in range(41)]; R.loft([[(x0 + U * .52 * math.cos(a), (W + .05) * math.sin(a), z) for a in sudut] for z in (0, 1.02)], 'granit', True, True)
        T = lambda a, z, d=0: (x0 + (U * .42 + (U - U * .42) * max(0, (z - 1) / (zd - 1)) ** pangkat + d) * math.cos(a), (y_(z) + d) * math.sin(a), z)
        z0 = [tinggi(abs(a) / 1.05 * lb / 2) if abs(a) < 1.05 else 1.0 for a in sudut]
        for d, m, t in ((0, sisik, 1), (-.16, 'beton_putih', -1)): jala(R, [[T(a, zb + (zd - zb) * j / 9, d) for j in range(10)] for a, zb in zip(sudut, z0)], lambda p, t=t: (t * (p[0] - x0 + .2), t * p[1], -.5 * t), m)
        jala(R, [[T(a, zb, d) for d in (0, -.16)] for a, zb in zip(sudut, z0)], lambda p: (0, 0, -1), 'beton_putih')
        E = lambda a, k=1, z=0: (x0 + U * k * math.cos(a), B * k * math.sin(a), z); R.loft([[E(a, .985, z) for a in sudut] for z in (zd, zd + .32)], 'putih', True, True); R.loft([[E(a, .97, z) for a in sudut] for z in (zd + .321, zd + .34)], 'granit', True, False)
        for a, b in zip(sudut, sudut[1:]): R.balok(E(a, 1, zd + .16), E(b, 1, zd + .16), .3, 'aluminium' if sisik == 'sisik_halte' else 'putih', 10); R.balok(E(a, .93, zd + 1.42), E(b, .93, zd + 1.42), .035, 'baja', 6)
        jala(R, [[E(a, .93, z) for z in (zd + .36, zd + 1.38)] for a in sudut], lambda p: (p[0] - x0 + .1, p[1], 0), 'kaca_bening'); [R.balok(E(a, .93, zd + .3), E(a, .93, zd + 1.42), .025, 'baja', 6) for a in sudut[2::4]]
        A = lambda a, k, z: (x0 + U * .5 * k * math.cos(a), 2.9 * k * math.sin(a), z); jala(R, [[A(a, 1, z) for z in (zd + .32, zd + 3.42)] for a in sudut], lambda p: (p[0] - x0 + .1, p[1], 0), 'kaca'); [R.balok(A(a, 1.01, zd + .32), A(a, 1.01, zd + 3.42), .05, 'putih', 6) for a in sudut[::5]]
        R.loft([[(x0 + U * .72 * math.cos(a), 3.7 * math.sin(a), z) for a in sudut] for z in (zd + 3.42, zd + 3.76)], 'putih', True, True); R.loft([[(x0 + U * .68 * math.cos(a), 3.5 * math.sin(a), z) for a in sudut] for z in (zd + 3.761, zd + 3.8)], 'atap_halte', True, False)
        R.kotak(x0 + U * .2, 0, 4.12, U * .4, 2 * W - .4, .06, 'putih'); gerbang(R, x0 + U * .22, W, 5); turun(R, x0 + U * .5, W * .72, 'baja')
    return R
def layang(ujung): # halte layang koridor 13 (foto Rawa Barat dan CSW): atap jingga melayang, kisi putih mendatar, tiang gelap miring di ujung. x = memanjang
    R = Rakit(); L = 2.4 if ujung else 6.0; x0 = -L / 2; W = 2.35; k = 1 if ujung else 0; x1 = L / 2 + 1.5 * k
    R.kotak(0, 0, 0, L, 2 * W + .1, .92, 'beton'); R.kotak(0, 0, .92, L, 2 * W + .3, .1, 'granit'); H = lambda y: 4.35 + .1 * abs(y) # atap kupu-kupu landai, tepi lebih tinggi
    for s in (-1, 1):
        R.loft([[(x, s * y, z) for y, z in ((0, H(0) + .22), (3.55, H(3.55) + .22), (3.55, H(3.55) - .3), (3.38, H(3.55) - .3), (3.38, H(3.3)), (0, H(0)))][::s] for x in (x0, x1)], 'jingga_atap', True, True) # lisplang jingga tebal
        R.loft([[(x, s * y, z) for y, z in ((.02, H(0) + .235), (3.4, H(3.4) + .235), (3.4, H(3.4) + .222), (.02, H(0) + .222))][::s] for x in (x0, x1)], 'atap_halte', True, True)
        R.kotak(0, s * 1.15, 4.28, L * .8, .16, .05, 'lampu_putih'); R.kotak(0, s * W, 1.02, L, .1, .12, 'abu_gelap'); R.kotak(0, s * W, 3.28, L, .12, .16, 'abu_gelap')
        for z in np.arange(3.5, 4.4, .13): R.kotak(0, s * W, z, L, .05, .075, 'putih') # kisi atas
        for x in ((-3, 3) if not ujung else (x0,)): R.kotak(x, s * W, 1.02, .16, .2, 3.5, 'abu_gelap')
        for i in range(int(L / .6)): R.kotak(x0 + .3 + i * .6, s * (W + .14), .02, .56, .22, .34, 'putih' if i % 2 else 'abu_gelap') # kerb hitam-putih di kaki
        if not ujung:
            for x in (-2.02, 2.02): R.kotak(x, s * W, 2.05, 1.86, .03, 1.2, 'kaca_bening'); [R.kotak(x, s * W, z, 1.86, .05, .07, 'putih') for z in np.arange(1.2, 2.0, .12)]; R.kotak(x, s * W, 1.98, 1.86, .09, .07, 'abu_gelap')
            for x in (-1.05, 1.05): R.kotak(x, s * W, 1.02, .08, .12, 2.3, 'abu_gelap')
            for x in (-.5, .5): R.kotak(x, s * (W - .07), 1.06, .98, .03, 2.2, 'kaca_bening'); [R.kotak(x + t * .47, s * (W - .07), 1.06, .05, .05, 2.2, 'besi_hitam') for t in (-1, 1)]
            R.kotak(0, s * (W + .02), 1.02, 2.1, .3, .015, 'kuning')
        else:
            for z in np.arange(1.2, 3.25, .12): R.kotak(-.25, s * W, z, L - .6, .05, .07, 'putih')
            R.balok((L / 2 - .1, s * W, .9), (L / 2 + 1.2, s * (W + .55), H(W + .55)), .11, 'abu_gelap', 10); R.balok((L / 2 + .5, s * W, .9), (L / 2 + .1, s * (W - .2), H(W)), .07, 'abu_gelap', 8) # tiang miring
    if not ujung:
        for x in (-1.2, 1.2): R.balok((x, 0, 1.02), (x, 0, 1.8), .035, 'baja', 8)
        R.balok((-1.7, 0, 1.8), (1.7, 0, 1.8), .06, 'jingga_atap', 10); R.kotak(0, 0, 3.05, 1.5, .1, .42, 'besi_hitam'); [R.balok((x, 0, 3.47), (x, 0, 4.4), .018, 'baja') for x in (-.6, .6)]; [R.kotak(0, s * .056, 3.1, 1.4, .012, .32, 'layar') for s in (-1, 1)]
    elif BAGIAN == 'buntu': # ujung tanpa tangga: dinding kisi penuh
        for z in np.arange(1.2, 3.25, .12): R.kotak(L / 2 - .1, 0, z, .05, 2 * W, .07, 'putih')
        for y in (-W, -W / 3, W / 3, W): R.kotak(L / 2 - .1, y, 1.02, .1, .1, 2.3, 'abu_gelap')
    else:
        for y in (-1.45, -.6, .6, 1.45): R.kotak(-.1, y, 1.02, 1.15, .22, .98, 'baja'); R.kotak(.15, y, 2.0, .3, .2, .1, 'layar'); R.kotak(-.1, y + .13, 1.35, .45, .03, .5, 'kaca_bening')
        for i in range(5): R.kotak(L / 2 + .16 + i * .32, 0, 0, .32, 3.6, .92 - (i + 1) * .155, 'granit')
        for y in (-1.8, 1.8):
            for z in (.35, .65, .95): R.balok((L / 2, y, 1 + z), (L / 2 + 1.7, y, .05 + z), .022, 'baja', 6)
            [R.balok((L / 2 + a, y, 1 - a * .56), (L / 2 + a, y, 1.95 - a * .56), .03, 'baja', 8) for a in (0, .85, 1.7)]
    if ujung:
        for x in (x1 - .9, x1 - .1): R.balok((x, -2.2, H(2.2) + .2), (x, -2.2, H(2.2) + 1.3), .035, 'abu_gelap', 6); R.balok((x, 2.2, H(2.2) + .2), (x, 2.2, H(2.2) + 1.3), .035, 'abu_gelap', 6) # rangka huruf nama
        R.balok((x1 - .1, -2.2, H(2.2) + .5), (x1 - .1, 2.2, H(2.2) + .5), .03, 'abu_gelap', 6)
    return R
# ---- Skybridge Tanah Abang (Street View Jalan Jatibaru Raya dan foto udara 2018): tiga baris tiang baja biru muda di atas dua lajur, geladak bertripleks, kios, dan atap putih melengkung.
# y > 0 = sisi rel (barat). Letak tiang mengikuti dua lajur jalan yang ada di peta: 8,0 / 1,2 / -6,3
TIANG = (8.0, 1.2, -6.3); GEL = 5.2; LT = 5.86; BUKA = (4.4, 7.45) # alas gelagar, muka lantai (= DEK_SKY, kota/jpo.js), celah pagar untuk jembatan Jalan Jatibaru
def busurAtap(n=9): return [(8.15 - 16.0 * k / n, 8.75 + 1.25 * math.sin(math.pi * k / n)) for k in range(n + 1)] # (y, z) punggung atap
def rangka(R, x, tangan=(-1, 1)): # satu portal melintang: tiang, balok, sokong siku, dan rusuk atap
    for y in TIANG:
        w = .42 if y == TIANG[0] else .3; R.kotak(x, y, 0, w + .34, w + .34, .5, 'beton'); [R.kotak(x + a * w * .42, y, .5, .05, w, GEL - .5, 'biru_muda') for a in (-1, 1)]; R.kotak(x, y, .5, w * .8, .05, GEL - .5, 'biru_muda') # profil H
        for a in tangan: R.balok((x + a * .06, y, GEL - .85), (x + a * .8, y, GEL + .04), .055, 'biru_muda', 4)
        for a in (-1, 1):
            if abs(y + a * .8) < 8.2: R.balok((x, y + a * .06, GEL - .85), (x, y + a * .8, GEL + .04), .055, 'biru_muda', 4)
    R.kotak(x, .85, GEL + .06, .22, 14.4, .4, 'biru_muda'); P = busurAtap()
    for y in (8.0, -7.7): R.kotak(x, y, LT, .16, .16, 3.0, 'biru_muda')
    for (a, b), (c, d) in zip(P, P[1:]): R.balok((x, a, b - .12), (x, c, d - .12), .07, 'biru_muda', 4)
def pagarSky(R, x0, x1, y, z=LT): # sandaran putih berjeruji di tepi geladak
    L = x1 - x0; R.kotak((x0 + x1) / 2, y, z, L, .1, .22, 'putih'); R.kotak((x0 + x1) / 2, y, z + 1.12, L, .09, .07, 'biru_muda'); n = round(L / .2); [R.kotak(x0 + L * (i + .5) / n, y, z + .22, .035, .035, .9, 'putih') for i in range(n)]
KAIN = ('kain_merah', 'kain_biru', 'kain_krem', 'kain_ungu', 'cat_biru', 'kuning')
def kios(R, x, y, hadap, i): # kios 2 x 2,3 m: dinding, kanopi, pintu gulung atau dagangan tergantung
    R.kotak(x, y, LT, 1.96, 2.2, 2.55, 'putih'); f = y + hadap * 1.1; R.kotak(x, f + hadap * .012, LT + 2.2, 1.9, .03, .36, KAIN[(i * 5 + 1) % 6])
    if i % 4 == 3: R.kotak(x, f + hadap * .01, LT + .05, 1.7, .03, 2.1, 'pintu_gulung'); return
    R.kotak(x, f + hadap * .006, LT + .05, 1.72, .012, 2.12, 'abu_gelap')
    for k in range(6): h = .62 + .1 * ((i * 7 + k * 3) % 5); q = x - .7 + k * .28; R.loft([[(q + a, f + hadap * b, z) for a, b in ((-.1 * w, .02), (.1 * w, .02), (.12 * w, .1), (-.12 * w, .1))][::-hadap] for z, w in ((LT + 2.05 - h, 1.05), (LT + 1.98, .9), (LT + 2.08, .3))], KAIN[(i + k * 5) % 6], True, True)
    R.kotak(x, f + hadap * .22, LT, 1.6, .42, .7, KAIN[(i * 3) % 6])
def sky(ujung):
    R = Rakit(); L = 8.0; x0, x1 = -L / 2, L / 2; ye, yw = -7.75, 8.2 # tepi timur, tepi barat
    rangka(R, 0); P = busurAtap()
    for y in TIANG: R.kotak(0, y, GEL, L, .05, .5, 'biru_muda'); [R.kotak(0, y, GEL + z, L, .24, .045, 'biru_muda') for z in (0, .455)] # gelagar I memanjang
    R.kotak(0, (ye + yw) / 2, GEL + .5, L, yw - ye, .1, 'triplek'); R.kotak(0, (ye + yw) / 2, GEL + .6, L, yw - ye, LT - GEL - .6, 'granit'); R.kotak(-2, .85, GEL + .3, .1, 14.4, .2, 'biru_muda'); R.kotak(2, .85, GEL + .3, .1, 14.4, .2, 'biru_muda')
    for (a, b) in ((-7.75, 1), (8.2, -1)): R.kotak(0, a + b * .02, GEL + .18, L, .08, .72, 'putih') # lisplang geladak
    for a, b in ((-6.3, 1.2), (1.2, 8.0)): [R.balok((s * 4, a, GEL + .28), (0, b, GEL + .28), .014, 'baja', 4) for s in (-1, 1)]; [R.kotak(x, (a + b) / 2, GEL + .4, 1.2, .3, .08, 'lampu_putih') for x in (-2.9,)] # ikatan angin, lampu tabung
    R.loft([[(x, y, z) for y, z in P] + [(x, y, z - .05) for y, z in reversed(P)] for x in (x0, x1)], 'atap_sky', True, True, False)
    for y in (8.15, -7.85): R.kotak(0, y, 8.55, L, .1, .3, 'biru_muda'); R.kotak(0, y, 8.75, L, .3, .05, 'atap_halte')
    [R.kotak(x, y, 8.42, 1.4, .16, .07, 'lampu_putih') for x in (-2, 2) for y in (3.6, -3.4)]; [R.balok((x, y, 8.49), (x, y, 9.4), .015, 'baja') for x in (-2.4, -1.6, 1.6, 2.4) for y in (3.6, -3.4)]
    pagarSky(R, x0, x1, yw - .1)
    if not ujung:
        pagarSky(R, x0, x1, ye + .1)
        for i in range(4): kios(R, x0 + 1 + 2 * i, 6.6, -1, i); kios(R, x0 + 1 + 2 * i, .55, 1, i + 5); kios(R, x0 + 1 + 2 * i, -1.7, -1, i + 9)
        # permukaan jalan: pemisah lajur berpagar kawat karatan di barat tiang tengah, pagar krem di tepi timur
        R.kotak(0, 1.2, 0, L, .62, .2, 'beton'); [R.balok((x0, 1.46, z), (x1, 1.46, z), .014, 'besi_karat', 4) for z in (.5, 1.0, 1.5, 2.0, 2.5, 3.0)]; [R.balok((x0 + i * .4 + .2, 1.46, .2), (x0 + i * .4 + .2, 1.46, 3.05), .009, 'besi_karat', 3) for i in range(20)]; [R.balok((x, 1.46, .2), (x, 1.46, 3.3), .03, 'besi_karat', 6) for x in (-2, 2)]
        for x in (-2, 2): [R.kotak(x, -6.02, z, 3.4, .07, .08, 'besi_putih') for z in (.22, 1.0)]; [R.kotak(x + a * 1.66, -6.02, .1, .1, .1, 1.05, 'besi_putih') for a in (-1, 1)]; [R.kotak(x - 1.55 + i * .28, -6.02, .28, .1, .035, .74, 'besi_putih') for i in range(12)]
        return R
    # ujung: gapura biru muda di atas kepala tangga; tangga menempel di sisi timur supaya kedua lajur tetap bebas
    rangka(R, 3.7, (-1,)); R.kotak(0, 1.2, 0, L, .62, .2, 'beton'); R.kotak(3.75, .2, 8.35, .5, 16.4, 1.1, 'biru_muda'); R.kotak(3.75, .2, 9.45, .3, 16.6, .1, 'putih'); [R.kotak(3.8, y, LT, .42, .5, 2.5, 'biru_muda') for y in (7.95, -7.6)]
    for a, b in ((-7.5, BUKA[0]), (BUKA[1], 7.9)) if BAGIAN == 'sambung' else ((-7.5, 7.9),): R.kotak(x1 - .12, (a + b) / 2, LT + 1.12, .06, b - a, .06, 'biru_muda'); R.kotak(x1 - .12, (a + b) / 2, LT, .1, b - a, .22, 'putih'); [R.kotak(x1 - .12, y, LT + .22, .035, .035, .9, 'putih') for y in np.arange(a + .1, b, .4)]
    n = 34; a0, a1 = 2.6, -8.6; ys = -9.15 # tangga turun ke arah tengah bentang, lebar 2,6 m
    for i in range(n): x = a0 + (a1 - a0) * (i + .5) / n; R.kotak(x, ys, LT * (1 - (i + 1) / n) - .1, abs(a1 - a0) / n + .02, 2.6, .12, 'granit')
    for y in (ys - 1.32, ys + 1.32):
        R.loft([[(x, y + t, z + h) for t, h in ((-.04, -.42), (.04, -.42), (.04, .14), (-.04, .14))] for x, z in ((a0, LT - .02), (a1, .28))], 'biru_muda', True, True)
        [R.balok((a0, y, LT + h), (a1, y, h + .02), r, 'putih' if h < 1 else 'biru_muda', 6) for h, r in ((1.1, .035), (.8, .015), (.5, .015), (.25, .015))]; [R.balok((a0 + (a1 - a0) * k / 10, y, LT * (1 - k / 10)), (a0 + (a1 - a0) * k / 10, y, LT * (1 - k / 10) + 1.1), .025, 'putih', 6) for k in range(11)]
    R.kotak(3.25, ys, LT - .16, 1.5, 2.72, .16, 'granit'); R.kotak(3.95, ys, LT, .08, 2.72, 1.12, 'putih'); R.kotak(3.25, ys - 1.32, LT, 1.4, .08, 1.12, 'putih') # bordes atas
    for x in (3.3, -2.6): z = LT - .16 if x > 0 else LT * (1 - (a0 - x) / (a0 - a1)) - .3; [R.kotak(x, y, 0, .2, .2, z, 'biru_muda') for y in (ys - 1.2, ys + 1.2)]; R.kotak(x, ys, z - .2, .2, 2.6, .2, 'biru_muda')
    pagarSky(R, x0, 2.5, ye + .1); return R
GAYA = dict(sky=sky, lama=lama, baru=baru, layang=layang, hi=lambda u: dua(u, 12, 7, 2.7, 5.1, 5.2, (6.8, 2.8, 12), 'sisik_halte', 'tembaga_halte'), dukuh=lambda u: dua(u, 8, 6, 2.7, 4.9, 5.0, (3.4, 3.2, 4), 'beton_putih', 'kayu'))
ekspor(GAYA[NAMA](BAGIAN in ('ujung', 'buntu', 'sambung')), 'halte_' + NAMA + {'ujung': '_u', 'turun': '_t', 'buntu': '_b', 'sambung': '_s'}.get(BAGIAN, ''), OUT, 2.5, 4)
