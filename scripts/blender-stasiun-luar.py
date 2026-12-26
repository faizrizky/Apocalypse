# Bangunan stasiun KRL, MRT, dan LRT Jakarta dilihat dari luar, dibuat sendiri menurut denah OSM dan foto Wikimedia Commons (daftar foto di CREDITS.md).
# Blender -b --factory-startup -P scripts/blender-stasiun-luar.py -- <folder keluaran> <nama>   (satu proses per model supaya bisa bersamaan; tanpa nama = cetak daftar)
# Koordinat rakitan: u = searah rel, v = ke kanan rel, h = tinggi. Bangunan utuh: h dari tanah. Petak (krl_*, lrt_*, mrt_*): h dari kepala rel, diulang tiap 8 m mengikuti lengkung rel oleh kota/stasiun.js.
# Bahan berakhiran _d = rincian kecil, hanya digambar dari dekat (LOD).
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rakit import Rakit, ekspor
ARG = sys.argv[sys.argv.index('--') + 1:]
def luas(P): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) / 2
def busur(cv, ch, rv, rh, a0, a1, n): return [(cv + rv * math.cos(math.radians(a0 + (a1 - a0) * i / n)), ch + rh * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
class St(Rakit):
    d = ''; o = (0, 0)
    def tambah(s, V, F, m, halus=False): super().tambah([(-(v - s.o[1]), -(u - s.o[0]), h) for u, v, h in V], [tuple(reversed(f)) for f in F], m + s.d, halus) # (u, v, h) bertangan kiri: urutan titik dibalik
    def rinci(s, f): s.d = '_d'; f(); s.d = ''
    def bal(s, u0, u1, v0, v1, h0, h1, m): s.kotak((u0 + u1) / 2, (v0 + v1) / 2, h0, u1 - u0, v1 - v0, h1 - h0, m)
    def sapu(s, P, u0, u1, m, halus=False): P = P if luas(P) > 0 else P[::-1]; s.loft([[(u, v, h) for v, h in P] for u in (u0, u1)], m, True, True, halus) # penampang (v, h) ditarik sepanjang u
    def sapuv(s, P, v0, v1, m, halus=False): P = P if luas(P) < 0 else P[::-1]; s.loft([[(u, v, h) for u, h in P] for v in (v0, v1)], m, True, True, halus) # penampang (u, h) ditarik sepanjang v
    def pipa(s, L, r, m, n=6): [s.balok(a, b, r, m, n) for a, b in zip(L, L[1:])]
    def limas(s, u0, u1, v0, v1, h0, h1, ku, kv, m='genteng', tepi=.28): # atap perisai: ku, kv = masuknya sisi atas; lisplang di tepi
        A = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]; B = [(u0 + ku, v0 + kv), (u1 - ku, v0 + kv), (u1 - ku, v1 - kv), (u0 + ku, v1 - kv)]
        s.loft([[(*p, h0) for p in A], [(*p, h1) for p in B]], m); s.loft([[(*p, h0 - tepi) for p in A], [(*p, h0) for p in A]], 'lisplang', False, True)
    def tiang(s, u, v, h0, h1, r, m, n=12): s.putar([(r, h0), (r, h1)], m, n, u, v)
def pelat(P, t): # garis terbuka (x, h) menjadi lembaran setebal t ke arah normal bawah
    N = []
    for i in range(len(P)):
        a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; n = (dy / l, -dx / l); N.append(n if dx * 1 >= 0 or abs(dx) < 1e-6 else (-n[0], -n[1]))
    return P + [(p[0] + n[0] * t, p[1] + n[1] * t) for p, n in reversed(list(zip(P, N)))]
class Dinding: # dinding dari p ke q (u, v); luar di sebelah kanan arah jalan
    def __init__(s, R, p, q): s.R = R; s.p = p; s.L = math.hypot(q[0] - p[0], q[1] - p[1]); s.e = ((q[0] - p[0]) / s.L, (q[1] - p[1]) / s.L); s.n = (s.e[1], -s.e[0])
    def t(s, a, o): return s.p[0] + s.e[0] * a + s.n[0] * o, s.p[1] + s.e[1] * a + s.n[1] * o
    def b(s, a0, a1, o0, o1, h0, h1, m): P = [s.t(a0, o1), s.t(a1, o1), s.t(a1, o0), s.t(a0, o0)]; s.R.loft([[(*c, h0) for c in P], [(*c, h1) for c in P]], m, bawah=True)
    def bidang(s, P, o, t, m, lubang=None): s.R.tempel(P, (*s.p, 0), (*s.e, 0), (*s.n, 0), o - t, o, m, lubang) # poligon (a, h) setebal t
    def jendela(s, h0, h1, n, w, a, z, m, kaca='kaca', kusen='putih', tebal=.35, a0=0, a1=None, bagi=(2, 2), pilar=None): # n jendela selebar w setinggi a mulai dari h0 + z, sungguh masuk ke dalam dinding
        a1 = s.L if a1 is None else a1; g = (a1 - a0) / n; s.b(a0, a1, -tebal, 0, h0, h0 + z, m); s.b(a0, a1, -tebal, 0, h0 + z + a, h1, m)
        for i in range(n + 1): x0 = a0 if i == 0 else a0 + g * i - (g - w) / 2; x1 = a1 if i == n else a0 + g * i + (g - w) / 2; s.b(x0, x1, -tebal, 0, h0 + z, h0 + z + a, m)
        s.b(a0 + .02, a1 - .02, -tebal + .02, -tebal + .07, h0 + z, h0 + z + a, kaca)
        def kecil():
            for i in range(n):
                c = a0 + g * (i + .5); s.b(c - w / 2 - .06, c + w / 2 + .06, -.02, .1, h0 + z - .1, h0 + z, kusen)
                for k in range(bagi[0] + 1): x = c - w / 2 + w * k / bagi[0]; s.b(x - .035, x + .035, -tebal + .05, -tebal + .15, h0 + z, h0 + z + a, kusen)
                for k in range(bagi[1] + 1): y = h0 + z + a * k / bagi[1]; s.b(c - w / 2, c + w / 2, -tebal + .05, -tebal + .15, y - .035, y + .035, kusen)
        s.R.rinci(kecil)
        if pilar:
            for i in range(n + 1): x = a0 + g * i; s.b(max(a0, x - .2), min(a1, x + .2), 0, .16, h0, h1, pilar)
def rel(R, L, h, m='baja', r=.035, tiap=1.5): # pagar pegangan
    def f():
        for a, b in zip(L, L[1:]):
            l = math.dist(a, b); n = max(1, round(l / tiap))
            for z in (h, h - .35, h - .7): R.balok((*a, z), (*b, z), r, m, 6)
            for i in range(n + 1): t = i / n; p = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); R.balok((*p, h - 1.1), (*p, h), r, m, 6)
    R.rinci(f)
def kuda(R, u, P, r, m, dalam=.7, n=None): # kuda-kuda baja: batang atas P (v, h), batang bawah sejajar, dan silang
    Q = [(v, h - dalam) for v, h in P]; R.pipa([(u, *p) for p in P], r, m)
    R.rinci(lambda: (R.pipa([(u, *p) for p in Q], r * .8, m), [R.balok((u, *P[i]), (u, *Q[i + (i % 2 == 0 and i + 1 < len(Q))]), r * .55, m, 5) for i in range(len(P))], [R.balok((u, *Q[i]), (u, *P[i + 1]), r * .55, m, 5) for i in range(len(P) - 1) if i % 2]))
def bawah_tangga(R, a, ha, b, hb, r, t, v0, v1, m): R.sapuv([(a, ha - r - t), (a, ha - r), (b, hb - r), (b, hb - r - t)], v0 + .01, v1 - .01, m) # pelat miring di bawah anak tangga, seperti tangga beton sungguhan
def tangga(R, u0, h0, v0, v1, turun, n, arah=1, m='granit', dalam=.3): # anak tangga searah u: menurun, atau naik bila turun negatif
    for i in range(n): a, b = u0 + arah * i * dalam, u0 + arah * (i + 1) * dalam; lo, hi = sorted((h0 - turun * i / n, h0 - turun * (i + 1) / n)); R.bal(min(a, b), max(a, b), v0, v1, lo - .2, hi, m)
    bawah_tangga(R, u0, h0, u0 + arah * n * dalam, h0 - turun, abs(turun) / n + .02, .22, v0, v1, m)

# ---- isi stasiun: perabot sesuai foto (gerbang tiket, loket merah KAI, mesin tiket, papan, lampu, plafon bilah). Lampunya dipanggang ke warna titik (rakit.ekspor dalam=...) ----
RAMBU = ['keluar', 'masuk', 'peron12', 'peron34', 'loket', 'mesin', 'toilet', 'musala', 'jadwal', 'peta', 'arah_kota', 'arah_bogor', 'kopi', 'roti', 'toko', 'dilarang', 'garis', 'iklan1', 'iklan2', 'iklan3', 'lift', 'mrt_keluar', 'mrt_peron', 'lrt_keluar', 'lrt_peron', 'selamat', 'p1', 'p2', 'mrt_arah1', 'mrt_arah2', 'lrt_arah1', 'lrt_arah2'] # urutan petak atlas, sama dengan kota/stasiun.js; petak 4 : 1, 4 kolom x 8 baris
def rambu(R, u, v, h, w, t, nama, arah): # papan berpusat (u, v, h), lebar w tinggi t, muka menghadap arah 'u+', 'u-', 'v+', 'v-'
    i = RAMBU.index(nama); k = min(1, w / t / 4); x0, y1 = (i % 4) / 4, 1 - (i // 4) / 8; a, b = {'u+': (0, 1), 'u-': (0, -1), 'v+': (-1, 0), 'v-': (1, 0)}[arah] # (a, b) = arah kanan pembaca di (u, v)
    P = [(u - a * s * w / 2, v - b * s * w / 2, h + z * t / 2) for s, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; U = [(x0 + .002, y1 - .1235), (x0 + .25 * k - .002, y1 - .1235), (x0 + .25 * k - .002, y1 - .0015), (x0 + .002, y1 - .0015)]
    R.papan.append(([(-(q[1] - R.o[1]), -(q[0] - R.o[0]), q[2]) for q in P], U))
class Lok: # kerangka setempat: x ke kanan, y ke depan, diputar k x 90 derajat
    def __init__(s, R, u, v, h, k=0): s.R, s.u, s.v, s.h, s.k = R, u, v, h, k % 4
    def p(s, x, y): a, b = [(x, y), (-y, x), (-x, -y), (y, -x)][s.k]; return s.u + a, s.v + b
    def b(s, x0, x1, y0, y1, z0, z1, m): (a, b), (c, d) = s.p(x0, y0), s.p(x1, y1); s.R.bal(min(a, c), max(a, c), min(b, d), max(b, d), s.h + z0, s.h + z1, m)
    def t(s, x, y, z0, z1, r, m, n=12): s.R.tiang(*s.p(x, y), s.h + z0, s.h + z1, r, m, n)
    def g(s, a, b, r, m, n=6): s.R.balok((*s.p(*a[:2]), s.h + a[2]), (*s.p(*b[:2]), s.h + b[2]), r, m, n)
    def l(s, P, x0, x1, m): s.R.loft([[(*s.p(x, y), s.h + z) for y, z in P] for x in ((x0, x1) if s.luas(P) else (x1, x0))], m, True, True) # penampang (y, z) ditarik sepanjang x
    def luas(s, P): return luas(P) > 0
    def r(s, x, y, z, w, t, nama, muka=1): rambu(s.R, *s.p(x, y), s.h + z, w, t, nama, (['v+', 'u-', 'v-', 'u+'] if muka > 0 else ['v-', 'u+', 'v+', 'u-'])[s.k]) # muka 1 = menghadap +y setempat
def gerbang_krl(R, u, v, h, n, k=0, lebar=.62, warna='lampu_hijau'): # gerbang ramping berpalang tiga (foto Tanah Abang dan BNI City), kepala hijau
    L = Lok(R, u, v, h, k); P = lebar + .24
    for i in range(n + 1):
        x = (i - n / 2) * P; L.b(x - .12, x + .12, -.52, -.36, 0, 1.0, 'baja_sikat'); L.b(x - .12, x + .12, .36, .52, 0, 1.0, 'baja_sikat'); L.b(x - .12, x + .12, -.36, .36, .62, 1.0, 'baja_sikat'); L.b(x - .125, x + .125, -.53, .53, .98, 1.03, warna.replace('lampu', 'cat'))
        def d():
            for s in (-1, 1): L.b(x - .08, x + .08, s * .42 - .06, s * .42 + .06, 1.03, 1.045, 'layar_biru'); L.b(x - .07, x + .07, s * .523 - .004, s * .523 + .004, .74, .88, warna if i % 3 != 1 or s < 0 else 'lampu_merah'); L.b(x - .07, x + .07, s * .523 - .003, s * .523 + .003, .52, .66, 'hitam_kilap')
            if i < n: L.g((x + .12, 0, .84), (x + P - .16, 0, .84), .02, 'baja_sikat'); L.g((x + .12, .05, .82), (x + .38, .22, .42), .02, 'baja_sikat'); L.g((x + .12, -.05, .82), (x + .38, -.22, .42), .02, 'baja_sikat')
        R.rinci(d)
    return n * P / 2 + .12
def gerbang_tiket(R, u, v, h, n, k=0, lebar=.62, warna='lampu_hijau'): # n lorong berjajar sepanjang x, orang lewat sepanjang y
    L = Lok(R, u, v, h, k); P = lebar + .3
    for i in range(n + 1):
        x = (i - n / 2) * P; L.b(x - .15, x + .15, -.8, .8, .06, .92, 'baja_sikat'); [L.t(x, s * .8, .06, .92, .15, 'baja_sikat') for s in (-1, 1)]; L.b(x - .13, x + .13, -.86, .86, 0, .06, 'besi_hitam'); L.b(x - .14, x + .14, -.86, .86, .92, .955, 'hitam_kilap')
        def d(): [(L.b(x - .09, x + .09, s * .66 - .09, s * .66 + .09, .955, .985, 'biru_cat'), L.b(x - .05, x + .05, s * .66 - .05, s * .66 + .05, .985, .99, warna), L.b(x - .06, x + .06, s * .952 - .004, s * .952 + .004, .66, .78, warna if s > 0 or i % 3 else 'lampu_merah')) for s in (-1, 1)]; [L.b(x + s * .152 - .003, x + s * .152 + .003, -.55, .55, .72, .75, warna) for s in (-1, 1)]
        R.rinci(d)
        if i < n: [L.b(x + a, x + b, -.03, .03, .3, .86, 'kaca_bening') for a, b in ((.15, .27), (P - .27, P - .15))]
    return n * P / 2 + .15
def pagar_aula(L, x0, x1, y, m='kaca_bening', t=1.1): # pagar kaca berbingkai baja di sepanjang x
    n = max(1, round((x1 - x0) / 1.5)); L.b(x0, x1, y - .012, y + .012, .12, t - .06, m); L.g((x0, y, t), (x1, y, t), .032, 'baja_sikat', 8); [L.t(x0 + (x1 - x0) * i / n, y, 0, t, .028, 'baja_sikat', 6) for i in range(n + 1)]
def loket(R, u, v, h, w, k=0, tinggi=3.0, dalam=2.4): # bilik putih bermeja, kaca, dan papan LOKET merah (foto Palmerah)
    L = Lok(R, u, v, h, k); n = max(2, round(w / 1.6)); L.b(-w / 2, w / 2, -.02, .12, 0, 1.02, 'putih'); L.b(-w / 2, w / 2, -.1, .42, 1.02, 1.07, 'baja_sikat'); L.b(-w / 2, w / 2, .02, .05, 1.07, 2.25, 'kaca_bening'); L.b(-w / 2 - .08, w / 2 + .08, -dalam, .3, 2.25, tinggi, 'putih'); L.b(-w / 2 - .1, w / 2 + .1, .28, .34, 2.32, tinggi - .08, 'merah'); L.b(-w / 2, w / 2, -.03, .13, 0, .12, 'besi_hitam')
    for s in (-1, 1): L.b(s * w / 2 - .06, s * w / 2 + .06, -dalam, .1, 0, 2.3, 'putih')
    L.b(-w / 2, w / 2, -dalam, -dalam + .1, 0, 2.3, 'krem'); L.b(-w / 2 + .3, w / 2 - .3, -1.4, -1.25, 2.2, 2.25, 'lampu_putih')
    def d(): [(L.b(x - .03, x + .03, 0, .1, 1.07, 2.25, 'baja_sikat')) for x in [-w / 2 + w * i / n for i in range(n + 1)]]; [(L.b(x - .28, x + .28, -.62, -.58, 1.2, 1.55, 'hitam_kilap'), L.b(x - .24, x + .24, -1.5, -1.05, .5, .58, 'besi_hitam'), L.b(x - .24, x + .24, -1.52, -1.46, .6, 1.2, 'besi_hitam'), L.b(x - .05, x + .05, -.6, -.5, 1.07, 1.2, 'besi_hitam')) for x in [-w / 2 + w * (i + .5) / n for i in range(n)]]
    R.rinci(d); [L.r(x, .345, (tinggi + 2.24) / 2, 1.9, .475, 'loket') for x in ([0] if w < 5 else [-w / 4, w / 4])]
def mesin_tiket(R, u, v, h, n, k=0):
    L = Lok(R, u, v, h, k)
    for i in range(n): x = (i - (n - 1) / 2) * 1.05; L.b(x - .42, x + .42, -.35, .35, 0, 1.75, 'merah' if i % 2 else 'putih'); L.b(x - .44, x + .44, -.36, .38, 1.75, 2.0, 'biru_cat'); L.b(x - .28, x + .22, .35, .37, 1.05, 1.45, 'hitam_kilap'); L.b(x - .25, x + .19, .37, .375, 1.08, 1.42, 'layar_biru'); R.rinci(lambda: (L.b(x + .27, x + .37, .35, .38, 1.1, 1.4, 'hitam_kilap'), L.b(x - .25, x + .25, .35, .39, .72, .86, 'baja_sikat'), L.b(x - .3, x + .3, .35, .36, .2, .5, 'hitam_kilap'))); L.r(x, .385, 1.875, .84, .21, 'mesin')
def bangku_tunggu(R, u, v, h, k=0, n=4): # kursi besi berlubang
    L = Lok(R, u, v, h, k); L.b(-n * .27, n * .27, -.03, .03, .33, .39, 'besi_hitam'); [(L.b(s * n * .2 - .03, s * n * .2 + .03, -.05, .05, 0, .36, 'besi_hitam'), L.b(s * n * .2 - .03, s * n * .2 + .03, -.3, .3, 0, .03, 'besi_hitam')) for s in (-1, 1)]
    for i in range(n): x = (i - (n - 1) / 2) * .54; Q = [(.27, .43), (.24, .45), (.05, .42), (-.16, .43), (-.22, .5), (-.29, .84), (-.31, .84), (-.245, .49), (-.17, .405), (.05, .395), (.24, .42)]; L.l(Q, x - .24, x + .24, 'baja_sikat')
def kios(R, u, v, h, w, k=0, nama='kopi', dalam=2.6, benih=1): # kios kecil: meja, rak penuh barang, papan menyala
    L = Lok(R, u, v, h, k); L.b(-w / 2, w / 2, -dalam, 0, 2.55, 2.75, 'putih'); L.b(-w / 2 - .05, w / 2 + .05, -.08, .08, 2.3, 2.95, {'kopi': 'hijau_tua', 'roti': 'coklat', 'toko': 'merah'}[nama]); L.r(0, .085, 2.625, min(w, 2.4), .6, nama); L.b(-w / 2, w / 2, -dalam, -dalam + .08, 0, 2.6, 'krem'); [L.b(s * w / 2 - .05, s * w / 2 + .05, -dalam, 0, 0, 2.6, 'putih') for s in (-1, 1)]
    L.b(-w / 2 + .1, w / 2 - (.9 if nama == 'toko' else .1), -.6, 0, 0, 1.0, 'kayu'); L.b(-w / 2 + .05, w / 2 - (.85 if nama == 'toko' else .05), -.65, .06, 1.0, 1.05, 'putih'); L.b(-w / 2 + .3, w / 2 - .3, -1.4, -1.2, 2.5, 2.55, 'lampu_hangat')
    def d():
        for z in (.4, .85, 1.3, 1.75): L.b(-w / 2 + .1, w / 2 - .1, -dalam + .08, -dalam + .45, z - .03, z, 'putih'); [L.b(x, x + .13, -dalam + .12, -dalam + .38, z, z + .18 + .1 * ((i * 7 + int(z * 10) + benih) % 4) / 3, ('merah', 'kuning_cat', 'hijau_tua', 'biru_cat', 'putih', 'coklat')[(i * 5 + int(z * 9) + benih) % 6]) for i, x in enumerate([-w / 2 + .15 + .16 * j for j in range(int((w - .3) / .16))])]
        L.b(-.5, 0, -.45, -.1, 1.05, 1.4, 'kaca_bening'); L.b(.25, .6, -.45, -.15, 1.05, 1.35, 'hitam_kilap')
    R.rinci(d)
def papan_gantung(R, u, v, h, w, nama, k=0, atap=1.0, t=None, balik=None): # balik: isi muka belakang bila berbeda; papan dua muka tergantung dua batang; h = pusat papan
    L = Lok(R, u, v, h, k); t = t or w / 4; L.b(-w / 2 - .02, w / 2 + .02, -.05, .05, -t / 2 - .02, t / 2 + .02, 'besi_hitam'); R.rinci(lambda: [L.t(s * w * .36, 0, t / 2, t / 2 + atap, .015, 'besi_hitam', 6) for s in (-1, 1)]); [L.r(0, s * .056, 0, w, t, nama if s > 0 else balik or nama, s) for s in (-1, 1)]
def lampu_lajur(R, a, b, h, lebar=.14, m='lampu_putih'): # lampu menerus dari a ke b (u, v), berumah
    u0, u1, v0, v1 = min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1]); s, t = (0, lebar / 2) if u1 - u0 > v1 - v0 else (lebar / 2, 0); R.bal(u0 - s, u1 + s, v0 - t, v1 + t, h, h + .03, m); R.bal(u0 - s * 1.5, u1 + s * 1.5, v0 - t * 1.5, v1 + t * 1.5, h + .03, h + .09, 'putih')
def tong_sampah(R, u, v, h, k=0): L = Lok(R, u, v, h, k); [(L.t(x, 0, 0, .78, .17, 'baja_sikat', 14), L.t(x, 0, .7, .765, .174, m, 14)) for x, m in ((-.4, 'hijau_tua'), (0, 'kuning_cat'), (.4, 'biru_cat'))]
def kolom_baja(R, u, v, h0, h1, r=.42): R.tiang(u, v, h0, h1, r, 'baja_sikat', 24); R.tiang(u, v, h0, h0 + .25, r + .05, 'granit', 24) # kolom berselubung baja di atas umpak (foto Palmerah)
def lantai_ubin(R, u0, u1, v0, v1, h, m='ubin', pandu=()): # lapisan ubin mengilap, pita pandu kuning bertitik
    R.bal(u0, u1, v0, v1, h, h + .02, m); [R.bal(*q, h + .02, h + .028, 'taktil') for q in pandu]

def lubang_petak(u0, u1, v0, v1, L): # potong persegi panjang menjadi bagian-bagian di sekeliling lubang L [(a, b, c, d)]
    P = [(u0, u1, v0, v1)]
    for a, b, c, d in L: P = [q for x0, x1, y0, y1 in P for q in ([(x0, x1, y0, y1)] if a >= x1 or b <= x0 or c >= y1 or d <= y0 else [(x0, max(x0, a), y0, y1), (min(x1, b), x1, y0, y1), (max(x0, a), min(x1, b), y0, max(y0, c)), (max(x0, a), min(x1, b), min(y1, d), y1)]) if q[1] - q[0] > .01 and q[3] - q[2] > .01]
    return P
def lubang_tangga(T): return [(min(u, u + a * 10.9), max(u, u + a * 10.9), v - .95, v + .95) for u, v, a in T]
def balok_aula(R, T, u0, u1, v0, v1, h0, h1, m): [R.bal(*q, h0, h1, m) for q in lubang_petak(u0, u1, v0, v1, lubang_tangga(T))] # balok lantai terputus di lubang tangga: kepala tidak terbentur
def turun_peron(R, u, v, h, a, nama, hp=1.35): # tangga dari aula (h) ke peron, lewat lubang lantai; a = arah turun sepanjang u
    n, L = 36, 10.8; d = L / n; F = lambda i: h - (h - hp) * i / n
    for i in range(n): x = sorted((u + a * i * d, u + a * (i + 1) * d)); R.bal(*x, v - .85, v + .85, F(i + 1) - .16, F(i + 1), 'granit'); R.rinci(lambda: R.bal(*sorted((u + a * i * d, u + a * (i * d + .05))), v - .85, v + .85, F(i + 1), F(i + 1) + .005, 'kuning_cat'))
    bawah_tangga(R, u, h, u + a * L, hp, (h - hp) / n + .02, .18, v - .85, v + .85, 'beton')
    for s in (-1, 1): # pipi tangga, pegangan, pagar kaca di sekeliling lubang
        R.sapuv([(u, h - .35), (u, h + .12), (u + a * L, hp + .12), (u + a * L, hp - .3)], v + s * .9 - .05, v + s * .9 + .05, 'panel_abu'); R.sapuv([(u, h + .12), (u, h + .92), (u + a * L, hp + .92), (u + a * L, hp + .12)], v + s * .9 - .012, v + s * .9 + .012, 'kaca_bening'); R.balok((u, v + s * .9, h + .98), (u + a * L, v + s * .9, hp + .98), .03, 'baja_sikat', 8)
        x0, x1 = sorted((u, u + a * 10.9)); K = Lok(R, x0, v + s * 1.0, h, 3); [K.t(0, (x1 - x0) * j / 7, 0, 1.1, .028, 'baja_sikat', 6) for j in range(8)]; R.balok((x0, v + s * 1.0, h + 1.1), (x1, v + s * 1.0, h + 1.1), .032, 'baja_sikat', 8); R.bal(x0, x1, v + s * 1.0 - .012, v + s * 1.0 + .012, h + .1, h + 1.04, 'kaca_bening')
    e = u + a * 10.9; R.bal(e - .012, e + .012, v - 1, v + 1, h + .1, h + 1.04, 'kaca_bening'); R.balok((e, v - 1, h + 1.1), (e, v + 1, h + 1.1), .032, 'baja_sikat', 8); papan_gantung(R, u - a * .5, v, h + 2.75, 2.0, nama, 1, .5)
def dinding_isi(R, u0, u1, v, muka, h, isi): # benda menempel di dinding sepanjang u; muka = arah hadap (+1 ke +v); isi = [(u, jenis, lebar)]
    k = 0 if muka > 0 else 2
    for u, j, w in isi:
        if j == 'loket': loket(R, u, v + muka * 2.4, h, w, k)
        elif j == 'mesin': mesin_tiket(R, u, v + muka * .4, h, w, k)
        elif j in ('kopi', 'roti', 'toko'): kios(R, u, v + muka * 2.6, h, w, k, j, 2.6, int(u) % 9)
        elif j == 'bangku': bangku_tunggu(R, u, v + muka * .55, h, k, w); 
        elif j == 'sampah': tong_sampah(R, u, v + muka * .35, h, k)
        elif j == 'iklan': L = Lok(R, u, v, h, k); L.b(-w / 2 - .05, w / 2 + .05, 0, .1, 1.0, 1.1 + w / 4 + .05, 'besi_hitam'); L.r(0, .106, 1.05 + w / 8, w, w / 4, f'iklan{int(u) % 3 + 1}')
        else: L = Lok(R, u, v, h, k); t = w / 4 if j != 'peta' else w / 2.2; L.b(-w / 2 - .03, w / 2 + .03, 0, .06, 1.75 - t / 2 - .03, 1.75 + t / 2 + .03, 'baja_sikat'); L.r(0, .066, 1.75, w, t, j)
def aula_krl(R, u0, u1, v0, v1, h, hl, pusat, T=(), nl=6, loket_di=1, lampu=(-.3, .3), ubin='ubin', gantung=None, kolom=(), warna='lampu_hijau', tepi=True): # aula di atas rel: bagian umum di pusat [a, b] diapit dua baris gerbang; sisanya ruang berbayar bertangga ke peron
    a, b = pusat; vc = (v0 + v1) / 2; W = v1 - v0; ada = [x for x in (a, b) if u0 + 2 < x < u1 - 2]; Lb = lubang_tangga(T)
    for q in lubang_petak(u0, u1, v0, v1, Lb): R.bal(*q, h, h + .02, ubin)
    pandu = [(u0 + 1, u1 - 1, vc - .15, vc + .15)] + [(x + s * 1.3 - .15, x + s * 1.3 + .15, vc - 3, vc + 3) for x in ada for s in (-1, 1)]; [R.bal(*q, h + .02, h + .028, 'taktil') for P in pandu for q in lubang_petak(*P, Lb)]
    for u, v, s in T: turun_peron(R, u, v, h + .02, s, 'peron12' if v < vc else 'peron34'); R.bal(u - s * 1.3 - .15, u - s * 1.3 + .15, v - .9, v + .9, h + .02, h + .028, 'taktil')
    for x, arah in ((a, -1), (b, 1)):
        if x not in ada: continue
        t = gerbang_krl(R, x, vc, h + .02, nl, 1, warna=warna); K = Lok(R, x, vc, h + .02, 1); pagar_aula(K, t + .05, W / 2 - .1, 0); pagar_aula(K, -W / 2 + .1, -t - .05, 0); papan_gantung(R, x + arah * -.9, vc - 1.6, h + 2.9, 2.6, 'masuk', 1, .8); papan_gantung(R, x + arah * -.9, vc + 1.6, h + 2.9, 2.6, 'keluar', 1, .8)
    s = loket_di; vd = v1 if s > 0 else v0; vo = v0 if s > 0 else v1; m = (max(a, u0) + min(b, u1)) / 2; w = min(b, u1) - max(a, u0)
    if tepi:
        dinding_isi(R, u0, u1, vd, -s, h + .02, [(m - w * .22, 'loket', min(6.4, w * .42)), (m + w * .2, 'mesin', 4), (m + w * .38, 'peta', 2.2)]); dinding_isi(R, u0, u1, vo, s, h + .02, [(m - w * .27, 'kopi', 3.4), (m + w * .27, 'roti', 3.4), (m, 'jadwal', 2.6)])
        for x0, x1 in ((u0, a), (b, u1)): # ruang berbayar: bangku, iklan, toko kecil, tempat sampah di kedua sisi
            for i, u in enumerate([x for x in range(math.ceil(x0) + 4, math.floor(x1) - 3, 5)]):
                for vv, d in ((v1, -1), (v0, 1)):
                    if any(p - 1 < u < q + 1 and (r < vv + d * 3 < t or r < vv + d * 1.2 < t) for p, q, r, t in Lb): continue
                    j = (i * 2 + (d > 0)) % 6; dinding_isi(R, u0, u1, vv, d, h + .02, [(u, ('bangku', 'iklan', 'toko', 'bangku', 'sampah', 'jadwal')[j], (5, 2.8, 3.6, 5, 1, 2.6)[j])])
    for f in lampu: # lampu menerus tergantung sepanjang aula
        v = vc + W * f
        for i in range(max(1, int((u1 - u0 - 2) / 6))): c = u0 + 1 + (i + .5) * (u1 - u0 - 2) / max(1, int((u1 - u0 - 2) / 6)); lampu_lajur(R, (c - 2.4, v), (c + 2.4, v), hl); R.rinci(lambda: [R.tiang(c + x, v, hl + .08, hl + (gantung or .1), .012, 'besi_hitam', 5) for x in (-1.8, 1.8)] if gantung else None)
    for u in range(math.ceil(u0) + 9, math.floor(u1) - 6, 18):
        if not any(abs(u - x) < 4 for x in ada): papan_gantung(R, u, vc, h + 3.0, 2.8, 'keluar' if a < u < b else ('peron12' if (u // 18) % 2 else 'arah_kota'), 1, .8)
    for u, v in kolom: kolom_baja(R, u, v, h + .02, hl + 1)
def langit_bawah(R, u0, u1, v0, v1, h, V, T=()): # T: tangga aula, lampu di lubangnya ditiadakan; sisi bawah lantai aula: plafon peron dan lampu tabung di atas tiap peron
    for v in V: [lampu_lajur(R, (u - 1.2, v), (u + 1.2, v), h - .1, .1) for u in range(math.ceil(u0) + 3, math.floor(u1) - 1, 6) if not any(a - 1.4 < u < b + 1.4 and c - .1 < v < d + .1 for a, b, c, d in lubang_tangga(T))]

LUB = (-3.4, 1.52)
# ---- petak KRL layang: Gondangdia, Juanda, Sawah Besar, Mangga Besar, Jayakarta, Gambir (dinding keramik bersirip, lantai tunggu di bawah rel) ----
def krl_petak(lubang=False):
    R = St()
    if not lubang: R.bal(-4, 4, -9, 9, -5.75, -5.4, 'beton'); R.bal(-4, 4, -8.9, 8.9, -5.4, -5.385, 'ubin'); R.bal(-4, 4, -.15, .15, -5.385, -5.377, 'taktil'); [bangku_tunggu(R, 0, v, -5.385, 0 if v < 0 else 2, 5) for v in (-8.2, 8.2)]
    else: # lubang tangga dari lobi (krl_lobi), pusat lobi di u = -8; berpagar kecuali di ujung atas tangga
        R.bal(-4, LUB[0], -9, 9, -5.75, -5.4, 'beton'); R.bal(LUB[1], 4, -9, 9, -5.75, -5.4, 'beton')
        for a, b in ((-9, -4.75), (-1.05, 1.05), (4.75, 9)): R.bal(LUB[0], LUB[1], a, b, -5.75, -5.4, 'beton')
        for s in (-1, 1):
            for v in (1.05, 4.75): R.bal(LUB[0] - .06, LUB[1], v * s - .03, v * s + .03, -5.4, -4.4, 'panel_abu'); R.bal(LUB[0] - .06, LUB[1], v * s - .05, v * s + .05, -4.4, -4.32, 'baja')
            R.bal(LUB[0] - .06, LUB[0], *sorted((1.05 * s, 4.75 * s)), -5.4, -4.4, 'panel_abu'); R.bal(LUB[0] - .08, LUB[0] + .02, *sorted((1.05 * s, 4.75 * s)), -4.4, -4.32, 'baja')
    for s in (-1, 1):
        V = lambda P: [(v * s, h) for v, h in P]; B = lambda v0, v1: (min(v0 * s, v1 * s), max(v0 * s, v1 * s))
        R.sapu(V([(9, -5.78), (9.5, -5.78), (10.75, -4.35), (10.75, -4.05), (10.2, -3.75), (9, -3.75)]), -4, 4, 'keramik')
        R.bal(-4, 4, *B(9.1, 9.4), -3.75, -.5, 'kisi'); R.bal(-4, 4, *B(9.15, 9.55), -3.75, -3.0, 'keramik')
        for k in range(5): u = -3.2 + 1.6 * k; R.sapu(V([(9.4, -3.8), (10.3, -3.8), (10.8, -.5), (9.4, -.5)]), u - .2, u + .2, 'keramik')
        R.sapu(V([(9, -.55), (10.95, -.55), (11.35, -.15), (10.55, 1.3), (9, 1.3)]), -4, 4, 'aksen')
        R.bal(-4, 4, *B(8.62, 8.86), .7, 2.2, 'aksen'); R.bal(-4, 4, *B(8.58, 8.92), 2.2, 2.3, 'keramik')
        R.rinci(lambda: (R.bal(-3.9, 3.9, *B(10.62, 10.78), -3.98, -3.86, 'baja'), [R.bal(-1.3, 1.3, *B(c - .14, c + .14), -5.86, -5.78, 'lampu_putih') for c in (3, 7)], [R.bal(u - .05, u + .05, *B(9.4, 9.46), -2.95, -.5, 'besi_hitam') for u in (-2.4, -.8, .8, 2.4)]))
    return R
def krl_kaki(): R = St(); R.bal(-.45, .45, 8.1, 9.0, -13, -5.75, 'keramik'); R.bal(-.6, .6, 7.95, 9.15, -13, -9.0, 'aksen'); return R # tiang samping, hanya dipasang di luar badan jalan
def krl_atap():
    R = St()
    for s in (-1, 1):
        V = lambda P: [(v * s, h) for v, h in P]; B = lambda v0, v1: (min(v0 * s, v1 * s), max(v0 * s, v1 * s))
        R.sapu(V([(12.7, 4.1), (3, 6.4), (3, 6.27), (12.7, 3.97)]), -4, 4, 'seng_atap'); R.bal(-4, 4, *B(12.66, 12.84), 3.86, 4.24, 'tiang_cat'); R.bal(-4, 4, *B(2.95, 3.05), 6.35, 7.05, 'kaca_susu')
        R.tiang(0, 6.95 * s, 1.05, 5.4, .15, 'tiang_cat'); R.balok((0, 6.95 * s, 3.7), (0, 10 * s, 4.7), .08, 'tiang_cat', 6); R.balok((0, 6.95 * s, 3.7), (0, 4.3 * s, 6.0), .08, 'tiang_cat', 6); R.balok((0, 12.5 * s, 4.0), (0, 3 * s, 6.22), .13, 'tiang_cat', 4)
        R.rinci(lambda: [R.balok((-4, v * s, h), (4, v * s, h), .05, 'tiang_cat', 4) for v, h in ((11.4, 4.22), (9.3, 4.72), (7.2, 5.22), (5.1, 5.72))])
    R.sapu(pelat(busur(0, 7.0, 3.25, 1.35, 180, 0, 10), .07), -4, 4, 'kaca_susu', False)
    for u in (-2, 2): R.pipa([(u, *p) for p in busur(0, 6.9, 3.15, 1.3, 180, 0, 10)], .06, 'tiang_cat')
    R.rinci(lambda: R.pipa([(0, -3, 6.3), (0, 3, 6.3)], .07, 'tiang_cat'))
    return R
def krl_ujung(): # penutup lantai tunggu di ujung stasiun, luar = +u
    R = St(); R.bal(0, .35, -9, 9, -5.75, -.95, 'keramik'); [R.bal(.35, .7, v - .25, v + .25, -5.75, -.95, 'aksen') for v in (-9, -4.5, 0, 4.5, 9)]; R.bal(.33, .42, -8, 8, -3.4, -1.9, 'kisi'); return R
def krl_lobi(): # aula masuk di bawah lantai tunggu
    R = St(); R.bal(-14, 14, -8.4, 8.4, -13, -9.32, 'granit')
    for s in (-1, 1):
        W = Dinding(R, *(((-13.6, -7.8), (13.6, -7.8)) if s < 0 else ((13.6, 7.8), (-13.6, 7.8))))
        for i in range(8):
            a = 27.2 * i / 7; W.b(max(0, a - .35), min(27.2, a + .35), -.5, .1, -9.35, -5.75, 'keramik')
            if i < 7 and i not in (2, 3, 4): W.b(a + .3, a + 27.2 / 7 - .3, -.25, -.18, -9.35, -5.75, 'kaca_bening'); W.b(a + .3, a + 27.2 / 7 - .3, -.3, -.1, -7.0, -6.85, 'besi_hitam'); W.b(a + .3, a + 27.2 / 7 - .3, -.3, -.1, -9.35, -9.1, 'aksen')
        W.b(7.8, 19.4, -.2, 1.7, -6.35, -6.1, 'aksen'); W.b(7.8, 19.4, 1.62, 1.78, -6.6, -6.0, 'keramik')
    for u in (-13.6, 13.6): R.bal(u - .15, u + .15, -7.8, 7.8, -9.35, -5.75, 'keramik')
    R.bal(-13.4, 13.4, -7.3, 7.3, -9.32, -9.3, 'ubin'); [R.bal(*q, -9.3, -9.292, 'taktil') for q in ((-13, -1.4, -.15, .15), (1.4, 13, -.15, .15), (-1.9, -1.6, -5.4, 5.4), (1.6, 1.9, -5.4, 5.4), (-.15, .15, -7.2, -5.6), (-.15, .15, 5.6, 7.2))]; R.bal(-4.9, 4.9, -7.3, 7.3, -5.84, -5.78, 'kayu_bilah'); [R.bal(*sorted((q * 4.9, q * 13.4)), -1.1, 1.1, -5.84, -5.78, 'kayu_bilah') for q in (-1, 1)]; [R.bal(*sorted((q * 4.9, q * 13.4)), *sorted((s * 4.8, s * 7.3)), -5.84, -5.78, 'kayu_bilah') for q in (-1, 1) for s in (-1, 1)]
    gerbang_krl(R, 0, 0, -9.3, 9, 1); K = Lok(R, 0, 0, -9.3, 1); [pagar_aula(K, x0, x1, 0) for x0, x1 in ((4.15, 5.5), (-5.5, -4.15))]; papan_gantung(R, 1.0, -1.6, -6.75, 2.4, 'peron12', 1, .3); papan_gantung(R, 1.0, 1.6, -6.75, 2.4, 'keluar', 1, .3)
    for q, isi_ in ((-1, 'loket'), (1, 'kopi')): kk = 3 if q < 0 else 1; (loket(R, q * 11.2, 0, -9.3, 2.1, kk, 2.7, 2.0) if q < 0 else kios(R, q * 11.0, 0, -9.3, 2.1, kk, 'roti', 2.2)); L = Lok(R, q * 13.4, 6.1, -9.3, kk); L.b(-1.1, 1.1, 0, .08, 1.4, 2.0, 'besi_hitam'); L.r(0, .085, 1.7, 2.1, .525, 'iklan1' if q < 0 else 'jadwal'); L = Lok(R, q * 13.4, -6.1, -9.3, kk); L.r(0, .02, 1.7, 2.0, .9, 'peta')
    for s in (-1, 1): tangga(R, 5 * s, -9.32, 1.2, 4.6, -3.92, 15, s); tangga(R, 5 * s, -9.32, -4.6, -1.2, -3.92, 15, s); [pagar(R, 5 * s, -9.32, 9.5 * s, -5.4, v) for v in (-4.63, -1.17, 1.17, 4.63)]
    [R.bal(u - .9, u + .9, v - .08, v + .08, -5.87, -5.84, 'lampu_putih') for u in (-10.5, -3.2, 3.2, 10.5) for v in (-6.2, 0, 6.2)]
    return R
def gambir_atap(): # atap genteng bertingkat, denahnya dari OSM; tajug di tengah
    R = St(); T = 'genteng'
    R.limas(-86, 86, -13.2, 13.2, 4.3, 7.7, 5, 9.4, T); R.limas(-46, 46, -16, 16, 6.6, 9.9, 6, 11.5, T); R.limas(-21.5, 21.5, -24, 24, 6.0, 11.4, 11, 13, T)
    for a, b, h0, h1 in ((41, 6.5, 7.7, 8.0), (40, 4.6, 9.9, 10.2)): R.bal(-a - 40 * (h0 < 8), a + 40 * (h0 < 8), -.35, .35, h0 - .1, h1 + .15, 'lisplang')
    R.loft([[(*p, 11.4) for p in ((-10.5, -11), (10.5, -11), (10.5, 11), (-10.5, 11))], [(*p, 12.7) for p in ((-10.5, -11), (10.5, -11), (10.5, 11), (-10.5, 11))]], 'kisi'); R.limas(-12.4, 12.4, -12.9, 12.9, 12.7, 19.2, 8.2, 12.4, T); R.bal(-4.4, 4.4, -.4, .4, 19.1, 19.7, 'lisplang')
    for u in (-4.2, 4.2): R.putar([(.42, 19.2), (.5, 19.8), (.2, 20.3), (.06, 21.3)], 'lisplang', 8, u, 0)
    for s in (-1, 1): # sayap tengah: lantai tunggu melebar, tiang silinder hijau
        B = lambda a, b: (min(a * s, b * s), max(a * s, b * s))
        R.bal(-18, 18, *B(9.4, 21.5), -5.75, -5.35, 'beton'); R.bal(-18, 18, *B(21.2, 21.5), -5.35, -4.1, 'keramik'); R.bal(-18.2, 18.2, *B(21.1, 22.6), -6.1, -5.35, 'aksen'); R.bal(-18, 18, *B(21.2, 21.4), -4.1, -.6, 'kaca'); R.bal(-18, 18, *B(9.4, 21.9), -.6, .1, 'aksen')
        R.bal(-18, 18, *B(21.2, 21.5), .1, 1.1, 'keramik')
        for u in (-17.4, -10.5, -3.5, 3.5, 10.5, 17.4): R.tiang(u, 20.4 * s, -13, 6.2, .5, 'keramik', 16); R.tiang(u, 12.2 * s, -13, -5.7, .5, 'keramik', 16); R.rinci(lambda: R.balok((u, 20.4 * s, 4.6), (u, 23.4 * s, 6.0), .14, 'tiang_cat', 4)); R.bal(u - .08, u + .08, *B(21.4, 21.5), -4.1, -.6, 'putih')
        for u in (-18, 18): R.bal(u - .12, u + .12, *B(9.4, 21.4), -5.4, .1, 'keramik')
    R.bal(-3, 3, -25.5, -21, -6.3, -6.0, 'aksen')
    return R

# ---- petak LRT Jabodebek: cangkang melengkung bersisik, langit-langit jingga, rangka putih; jembatan masuk jingga ----
def lrt_petak():
    R = St(); L = lambda r, a0=16, a1=164, n=20: busur(0, 1.7, 9.35 + r, 7.1 + r, a1, a0, n)
    R.sapu(pelat(L(0), .1), -4, 4, 'sisik'); [R.sapu(pelat(L(-.22, a, b, n), .05), -4, 4, m) for a, b, n, m in ((26, 58, 6, 'kayu_bilah'), (58, 62, 1, 'kaca_susu'), (62, 118, 9, 'kayu_bilah'), (118, 122, 1, 'kaca_susu'), (122, 154, 6, 'kayu_bilah'))]
    for u in (-4, 0): R.pipa([(u, *p) for p in [(-8.62, .95)] + L(-.42, 14, 166, 18) + [(8.62, .95)]], .12, 'putih')
    def d():
        for u in (-2, 2): R.pipa([(u, *p) for p in L(-.36, 26, 154, 14)], .055, 'putih')
        for u in (-4, 0): P, Q = L(-.42, 20, 160, 14), L(-1.0, 26, 154, 14); R.pipa([(u, *p) for p in Q], .07, 'putih'); [R.balok((u, *P[i]), (u, *Q[i]), .035, 'putih', 5) for i in range(15)]; [R.balok((u, *Q[i]), (u, *P[i + 1]), .035, 'putih', 5) for i in range(14)]
        for a in (30, 60, 120, 150): p = busur(0, 1.7, 8.93, 6.68, a, a, 1)[0]; R.balok((-4, *p), (4, *p), .05, 'putih', 5)
        R.bal(-4, 4, -.7, .7, 7.55, 7.9, 'putih'); [R.bal(-3.6, 3.6, v - .07, v + .07, 7.49, 7.55, 'lampu_putih') for v in (-.45, .45)]
    R.rinci(d)
    for s in (-1, 1):
        B = lambda a, b: (min(a * s, b * s), max(a * s, b * s)); R.bal(-4, 4, *B(8.42, 8.72), -1.5, 1.05, 'panel_abu'); R.bal(-4, 4, *B(8.4, 8.86), -1.75, -1.0, 'jingga'); R.bal(-4, 4, *B(8.5, 8.56), 1.05, 1.95, 'panel_abu'); R.bal(-4, 4, *B(8.46, 8.6), 2.18, 2.27, 'baja'); R.rinci(lambda: [R.bal(u - .04, u + .04, *B(8.5, 8.58), 1.95, 2.2, 'baja') for u in (-3, -1, 1, 3)])
        for u in (-4, 0): R.balok((u, 8.6 * s, 1), (u, 9.0 * s, 3.4), .1, 'putih', 6)
    return R
def lrt_ujung(): # bingkai mulut cangkang, luar = +u
    R = St(); P = busur(0, 1.7, 9.5, 7.25, 172, 8, 24); Q = busur(0, 1.7, 8.75, 6.5, 172, 8, 24); R.sapu(P + Q[::-1], -.15, .5, 'putih'); return R
def lrt_aula(): # lantai tiket di bawah peron
    R = St(); R.bal(-4, 4, -7.6, 7.6, -6.9, -6.5, 'beton'); R.bal(-4, 4, -7.9, 7.9, -2.75, -2.4, 'panel_abu'); R.bal(-4, 4, -7.4, 7.4, -6.5, -6.485, 'ubin'); [R.bal(-4, 4, v - .15, v + .15, -6.485, -6.477, 'taktil') for v in (-4.8, 4.8)]; R.bal(-4, -3.4, -7.4, 7.4, -6.485, -6.477, 'ubin_gelap'); R.bal(-4, 4, -7.4, 7.4, -2.85, -2.78, 'kayu_bilah'); [lampu_lajur(R, (-3.4, v), (3.4, v), -2.95, .12) for v in (-4.6, 0, 4.6)]
    return R
def lrt_turun(v0): # petak lantai tiket berlubang dengan tangga ke halte Transjakarta di bawahnya: kotak putih bergaris hitam miring (Street View Rasuna Said); v0 = letak sumbu halte. Atap halte dibuka oleh halte_*_t (blender-halte.py)
    R = St(); D = 6.95; n = 40; g = .29; k = D / (n * g); S = lambda u: -6.5 - (u + 4) * k; hb = -10.85; U = lambda h: -4 - (h + 6.5) / k; ujung = 6.95; a, b = v0 - 1, v0 + 1
    for (u0, u1, p, q) in ((-4, 4, -7.6, a), (-4, 4, b, 7.6), (.4, 4, a, b)): R.bal(u0, u1, p, q, -6.9, -6.5, 'beton'); R.bal(u0, u1, max(p, -7.4), min(q, 7.4), -6.5, -6.485, 'ubin')
    [R.bal(-4, 4, v - .15, v + .15, -6.485, -6.477, 'taktil') for v in (-4.8, 4.8)]; [R.bal(-4, -3.4, p, q, -6.485, -6.477, 'ubin_gelap') for p, q in ((-7.4, a), (b, 7.4))]
    R.bal(-4, 4, -7.9, 7.9, -2.75, -2.4, 'panel_abu'); R.bal(-4, 4, -7.4, 7.4, -2.85, -2.78, 'kayu_bilah'); [lampu_lajur(R, (-3.4, v), (3.4, v), -2.95, .12) for v in (-4.6, 0, 4.6)]
    for h, m in ((-6.55, 'maya_lantai'), (-2.8, 'maya_plafon')): [R.bal(u, u + 8, -7.4, 7.4, h, h + .05, m) for u in (-12.02, 4.02)]
    [R.bal(u - 3, u + 3, v - .06, v + .06, -2.97, -2.93, 'maya_lampu') for u in (-8, 8) for v in (-4.6, 0, 4.6)]
    tangga(R, -4, -6.5, v0 - .85, v0 + .85, D, n, 1, 'ubin', g); R.rinci(lambda: [R.bal(-4 + g * i, -3.95 + g * i, v0 - .85, v0 + .85, -6.5 - D / n * i, -6.494 - D / n * i, 'kuning') for i in range(n)])
    for s in (-1, 1):
        B = lambda x, y: sorted((v0 + s * x, v0 + s * y)); bawah = lambda h: U(h + .42) # tepi bawah papan samping tangga
        R.sapuv([(-4, -6.9), (ujung, -6.9), (ujung, hb), (bawah(hb), hb)], *B(.95, 1.05), 'putih'); R.sapuv([(-4, -6.92), (bawah(hb), hb), (U(hb - .12), hb), (U(-7.04), -6.92)], *B(1.05, 1.09), 'besi_hitam')
        R.bal(bawah(hb), ujung + .1, *B(1.05, 1.09), hb, hb + .3, 'besi_hitam'); R.bal(U(-8.9), ujung + .1, *B(1.05, 1.085), -9.0, -8.75, 'besi_hitam')
        R.sapuv([(-4, S(-4) - .3), (bawah(-13.45), -13.45), (7.62, -13.45), (7.62, S(7.6) + .12), (-4, S(-4) + .12)], *B(.85, .95), 'besi_hitam'); R.sapuv([(U(hb - .12), hb), (7.55, S(7.55) + .12), (7.55, S(7.55) + .92), (U(hb - .92), hb)], *B(.89, .91), 'kaca_bening')
        R.rinci(lambda: (R.balok((-4, v0 + s * .78, S(-4) + .92), (7.6, v0 + s * .78, S(7.6) + .92), .025, 'baja_sikat', 8), [R.balok((u, v0 + s * .84, S(u) + .92), (u, v0 + s * .78, S(u) + .92), .015, 'baja', 5) for u in (-3.5, -1, 1.5, 4, 6.5)], R.balok((7.55, v0 + s * .9, S(7.55)), (7.55, v0 + s * .9, S(7.55) + .95), .035, 'baja_sikat', 8)))
        L = Lok(R, 0, v0 + s * 1.08, -6.485); pagar_aula(L, -4, .45, 0)
    pagar_aula(Lok(R, .48, v0, -6.485, 1), -1.08, 1.08, 0); R.bal(ujung, ujung + .1, v0 - 1.05, v0 + 1.05, hb, -6.9, 'putih'); R.bal(ujung + .1, ujung + .14, v0 - 1.09, v0 + 1.09, hb, hb + .3, 'besi_hitam')
    R.bal(-4.06, -3.94, v0 - 1.3, v0 + 1.3, -3.75, -3.2, 'biru_cat'); [R.balok((-4, v0 + x, -3.2), (-4, v0 + x, -2.85), .02, 'baja_sikat', 6) for x in (-1.1, 1.1)]; [R.bal(u - .5, u + .5, v0 - .06, v0 + .06, -6.99, -6.93, 'lampu_putih') for u in (1.6, 3.6, 5.6)]
    return R
def mrt_aula(): # lantai tiket MRT layang: ubin krem bergaris granit gelap, plafon logam putih, lampu garis (foto lobi Bundaran HI)
    R = St(); R.bal(-4, 4, -8, 8, -5.55, -5.53, 'ubin'); R.bal(-4, -3.4, -8, 8, -5.53, -5.522, 'ubin_gelap'); [R.bal(-4, 4, v - .15, v + .15, -5.53, -5.522, 'taktil') for v in (-4.8, 4.8)]; R.bal(-4, 4, -8, 8, -2.85, -2.79, 'plafon'); [lampu_lajur(R, (-3.5, v), (3.5, v), -2.9, .12) for v in (-6.2, -2.2, 2.2, 6.2)]; return R
def mrt_aula_ujung(): # dinding penutup ujung lantai tiket, luar = +u
    R = St(); R.bal(-.12, .12, -8, 8, -5.55, -2.4, 'plafon'); L = Lok(R, -.13, 0, -5.53, 1); [(L.b(x - 1.5, x + 1.5, 0, .1, .8, 1.75, 'besi_hitam'), L.r(x, .105, 1.275, 2.9, .85, n)) for x, n in ((-4.4, 'iklan1'), (0, 'iklan3'), (4.4, 'iklan2'))]; return R
def kolom_aula(): R = St(); kolom_baja(R, 0, 0, 0, 1, 1); return R
# perabot lantai tiket: modul selebar 3,6 m menempel dinding (v = 0), lantai h = 0, ruangan ke arah -v; bahan maya_* hanya ikut memantulkan cahaya saat dipanggang
def ruang_maya(R, dinding=True): R.bal(-9, 9, -16, 0, -.05, 0, 'maya_lantai'); R.bal(-9, 9, -16, 0, 2.95, 3.0, 'maya_plafon'); [R.bal(-8, 8, v - .06, v + .06, 2.88, 2.92, 'maya_lampu') for v in (-13.8, -9.8, -5.8, -1.8)]; dinding and R.bal(-9, 9, .02, .1, 0, 3, 'maya_dinding')
def aula_mesin(): R = St(); ruang_maya(R); mesin_tiket(R, 0, -.42, 0, 3, 2); L = Lok(R, 0, -.05, 0, 2); L.b(-1.7, 1.7, 0, .1, 2.12, 2.6, 'besi_hitam'); L.r(0, .105, 2.36, 1.9, .475, 'mesin'); return R
def aula_loket(): R = St(); ruang_maya(R); loket(R, 0, -2.0, 0, 3.4, 2, 2.6, 1.95); return R
def aula_kopi(): R = St(); ruang_maya(R); kios(R, 0, -2.3, 0, 3.5, 2, 'kopi', 2.25, 1); return R
def aula_toko(): R = St(); ruang_maya(R); kios(R, 0, -2.3, 0, 3.5, 2, 'toko', 2.25, 3); return R
def aula_duduk(): R = St(); ruang_maya(R); bangku_tunggu(R, 0, -.55, 0, 2, 5); tong_sampah(R, 1.75, -.35, 0, 1); L = Lok(R, 0, -.03, 0, 2); L.b(-1.55, 1.55, 0, .08, 1.15, 2.1, 'besi_hitam'); L.r(0, .085, 1.625, 3.0, .85, 'iklan2'); return R
def aula_peta():
    R = St(); ruang_maya(R); L = Lok(R, 0, -.03, 0, 2); L.b(-1.7, .5, 0, .08, .75, 2.0, 'besi_hitam'); L.r(-.6, .085, 1.375, 2.1, 1.15, 'peta'); L.b(-1.7, .5, 0, .1, 2.08, 2.5, 'besi_hitam'); L.r(-.6, .105, 2.29, 1.6, .4, 'jadwal')
    L.b(.75, 1.7, 0, .75, .08, 1.9, 'merah'); L.b(.8, 1.4, .75, .76, .75, 1.8, 'kaca_bening'); L.b(.85, 1.35, .7, .752, .8, 1.75, 'layar_biru'); L.b(1.45, 1.65, .75, .765, .95, 1.45, 'hitam_kilap'); L.b(.8, 1.65, .75, .76, .25, .55, 'hitam_kilap')
    R.rinci(lambda: [L.b(.88 + .12 * i, .96 + .12 * i, .752, .756, .84 + .23 * j, .98 + .23 * j, ('cat_merah', 'kuning_cat', 'hijau_tua', 'biru_cat', 'putih')[(i * 2 + j) % 5]) for i in range(4) for j in range(4)]); return R
def aula_gerbang(w, jalur, keluar): # sebaris gerbang tiket melintang aula: dua kelompok lorong, pagar kaca di antaranya; sisi -u = belum bayar
    R = St(); ruang_maya(R); R.b.pop(('maya_dinding', False), None); L = Lok(R, 0, 0, 0, 1)
    for v in (-3, 3):
        gerbang_tiket(R, 0, v, 0, 3, 1); K = Lok(R, 0, v, 2.28, 1); K.b(-1.22, 1.22, -.05, .05, -.32, .32, 'besi_hitam'); [K.t(x, 0, .3, .7, .02, 'besi_hitam', 6) for x in (-.9, .9)]; K.r(0, .056, 0, 2.4, .6, jalur, 1); K.r(0, -.056, 0, 2.4, .6, keluar, -1)
    [pagar_aula(L, a, b, 0) for a, b in ((-w, -4.6), (-1.4, 1.4), (4.6, w))]; return R
# gerbang peron setinggi dada: satu modul sepanjang satu gerbong, bukaannya tepat di pintu kereta (PINTU di kota/kereta.js); v = jarak dari as rel, h dari kepala rel; daunnya model sendiri karena bergeser
GP = {'mrt': (20, (-7.1, -2.37, 2.37, 7.1), .95, 1.3), 'lrt': (17, (-6, -2, 2, 6), .92, 1.25)} # panjang gerbong, titik pintu, setengah bukaan, tinggi
def gerbang_peron(j):
    R = St(); P, Z, w, t = GP[j]; h = 1.05; B = [-P / 2] + [x for z in Z for x in (z - w, z + w)] + [P / 2]
    for i in range(0, len(B), 2):
        a, b = B[i], B[i + 1]; R.bal(a, b, 1.74, 1.94, h, h + .5, 'panel_abu'); R.bal(a, b, 1.72, 1.96, h + t - .1, h + t, 'baja_sikat'); R.bal(a + .08, b - .08, 1.83, 1.85, h + .5, h + t - .1, 'kaca_bening'); [R.bal(x, x + .1, 1.72, 1.96, h, h + t - .1, 'panel_abu') for x in (a, b - .1)]
        def d(): R.bal(a + .1, b - .1, 1.941, 1.946, h + .3, h + .42, 'biru_cat' if j == 'lrt' else 'kuning_cat'); [R.bal(x - .03, x + .03, 1.96, 1.966, h + t - .3, h + t - .24, 'lampu_hijau') for x in ([b - .05] if i < len(B) - 2 else [])]
        R.rinci(d)
    def lantai(): [(R.bal(z - w, z + w, 1.96, 2.02, h + .004, h + .012, 'kuning_cat'), [R.bal(z + s * 1.15 - .16, z + s * 1.15 + .16, 2.1, 2.75, h + .004, h + .012, 'biru_cat' if j == 'lrt' else 'cat_hijau') for s in (-1, 1)]) for z in Z]
    R.rinci(lantai); return R
def daun_peron(j): R = St(); w, t = GP[j][2:]; R.bal(.01, w, -.035, .035, .04, .4, 'panel_abu'); R.bal(.01, w, -.035, .035, t - .16, t - .1, 'baja_sikat'); R.bal(.01, .07, -.035, .035, .4, t - .16, 'baja_sikat'); R.bal(w - .06, w, -.035, .035, .4, t - .16, 'baja_sikat'); R.bal(.07, w - .06, -.01, .01, .4, t - .16, 'kaca_bening'); return R
def isi_peron(j): # papan peron, bangku, dan iklan; dipasang tiap beberapa petak
    R = St()
    for s, n in ((-1, 'p1'), (1, 'p2')):
        papan_gantung(R, 0, 6.3 * s, 3.85, 2.0, n, 1, 2.3); papan_gantung(R, 2.6, 6.3 * s, 3.85, 2.4, 'lift', 1, 2.3); k = 2 if s > 0 else 0; bangku_tunggu(R, -1.6, 7.72 * s, 1.05, k, 5); tong_sampah(R, .4, 7.9 * s, 1.05, k + 1); L = Lok(R, 2.4, 8.36 * s, 1.05, k); L.b(-1.55, 1.55, 0, .1, .95, 1.9, 'besi_hitam'); L.r(0, .105, 1.425, 3.0, .85, 'iklan1' if s > 0 else 'iklan3')
    return R
def lrt_aula_sisi(pintu=False): # dinding lantai tiket di sisi +v; pintu = terbuka ke jembatan selebar 5,2 m
    R = St(); R.bal(-4, 4, 7.5, 7.95, -3.5, -2.4, 'jingga')
    for a, b in ((-4, -2.6), (2.6, 4)) if pintu else ((-4, 4),): R.bal(a, b, 7.5, 7.85, -7.05, -5.6, 'jingga'); R.bal(a, b, 7.4, 7.5, -5.6, -3.5, 'kaca_bening')
    R.rinci(lambda: [R.bal(u - .05, u + .05, 7.48, 7.6, -5.6, -3.5, 'besi_hitam') for u in ((-3, 3) if pintu else (-3, -1, 1, 3))]); return R
def mrt_sisi(pintu=False): # dinding lantai tiket MRT di sisi +v; pintu = terbuka ke jembatan selebar 5,2 m
    R = St(); R.bal(-4, 4, 8.0, 8.3, -2.6, -1.7, 'panel_abu')
    for a, b in ((-4, -2.6), (2.6, 4)) if pintu else ((-4, 4),): R.bal(a, b, 8.0, 8.3, -6.1, -4.6, 'panel_abu'); R.bal(a, b, 8.05, 8.12, -4.6, -2.6, 'kaca_bening')
    R.rinci(lambda: [R.bal(u - .05, u + .05, 8.1, 8.25, -4.6, -2.6, 'putih') for u in ((-3, 3) if pintu else (-3, -1, 1, 3))]); return R

# ---- menara tangga di ujung peron: petak setinggi 3,5 m yang ditumpuk; u = 0 di ujung peron, h = 0 di lantai peron, simetris kiri kanan ----
def pagar(R, u0, h0, u1, h1, v, t=.03): R.sapuv([(u0, h0 - .28), (u1, h1 - .28), (u1, h1 + 1.0), (u0, h0 + 1.0)], v - t, v + t, 'panel_abu'); R.balok((u0, v, h0 + 1.06), (u1, v, h1 + 1.06), .04, 'baja', 6)
def pagar_lintang(R, u, h): R.bal(u - .03, u + .03, -1.7, 1.7, h - .2, h + 1.0, 'panel_abu'); R.balok((u, -1.7, h + 1.06), (u, 1.7, h + 1.06), .04, 'baja', 6)
def tangga_petak():
    R = St(); R.bal(0, 1.6, -1.72, 1.72, -.2, 0, 'beton'); R.bal(4.5, 5.9, -1.72, 1.72, -1.95, -1.75, 'beton')
    tangga(R, 1.6, 0, .08, 1.66, 1.75, 10, 1, 'beton', .29); tangga(R, 4.5, -1.75, -1.66, -.08, 1.75, 10, -1, 'beton', .29)
    pagar(R, 1.6, 0, 4.5, -1.75, 1.69); pagar(R, 1.6, -3.5, 4.5, -1.75, -1.69); pagar(R, 1.6, 0, 4.5, -1.75, .05); pagar(R, 1.6, -3.5, 4.5, -1.75, -.05)
    for s in (-1, 1): pagar(R, 4.5, -1.75, 5.9, -1.75, 1.69 * s)
    pagar_lintang(R, 5.87, -1.75)
    for u in (.1, 5.8): [R.bal(u - .11, u + .11, v - .11, v + .11, -3.5, 0, 'tiang_cat') for v in (-1.86, 1.86)]
    R.rinci(lambda: ([R.bal(1.6 + .29 * i, 1.65 + .29 * i, .1, 1.64, -.175 * i, -.175 * i + .006, 'kuning') for i in range(10)], [R.bal(4.45 - .29 * i, 4.5 - .29 * i, -1.64, -.1, -1.75 - .175 * i, -1.744 - .175 * i, 'kuning') for i in range(10)], R.bal(4.9, 5.5, -.6, .6, -2.02, -1.95, 'lampu_putih'))); return R
def tangga_tengah(): R = St(); pagar_lintang(R, .03, 0); [pagar(R, 0, 0, 1.6, 0, 1.69 * s) for s in (-1, 1)]; return R # bordes antara: tertutup di sisi peron
def tangga_atas():
    R = St(); [pagar(R, 0, 0, 1.6, 0, 1.69 * s) for s in (-1, 1)]; [R.bal(u - .11, u + .11, v - .11, v + .11, 0, 2.95, 'tiang_cat') for u in (.1, 5.8) for v in (-1.86, 1.86)]
    R.sapu([(2.3, 2.95), (0, 3.3), (-2.3, 2.95), (-2.3, 2.83), (0, 3.18), (2.3, 2.83)], -.35, 6.4, 'atap_putih'); R.rinci(lambda: [R.bal(u - .5, u + .5, -.1, .1, 3.05, 3.12, 'lampu_putih') for u in (1, 4.5)]); return R
def tangga_dasar(): R = St(); R.bal(-.5, 6.2, -2.1, 2.1, -.6, .05, 'granit'); return R
def lrt_aula_ujung(): R = St(); R.bal(-.15, .15, -7.6, 7.6, -6.9, -2.45, 'panel_abu'); R.bal(.1, .25, -7.8, 7.8, -7.05, -5.6, 'jingga'); R.bal(.1, .25, -7.8, 7.8, -3.5, -2.4, 'jingga'); return R
def lrt_aula_ujung_buka(): # ujung yang tersambung ke JPM Dukuh Atas: bukaan selebar 5,2 m
    R = St(); R.bal(.1, .25, -7.8, 7.8, -3.5, -2.4, 'jingga'); R.bal(-.15, .15, -2.6, 2.6, -3.7, -2.45, 'panel_abu')
    for s in (-1, 1): v = sorted((s * 2.6, s * 7.6)); R.bal(-.15, .15, *v, -6.9, -2.45, 'panel_abu'); R.bal(.1, .25, *sorted((s * 2.6, s * 7.8)), -7.05, -5.6, 'jingga')
    return R
def lrt_jembatan(tertutup=(-1, 1)): # jembatan masuk menyilang jalan, petak 4 m sepanjang v (0..4); tertutup: sisi yang berdinding
    R = St(); R.bal(-2.7, 2.7, 0, 4, -6.9, -6.5, 'beton')
    R.sapuv([(-3.0, -2.75), (0, -2.2), (3.0, -2.75), (3.0, -2.95), (-3.0, -2.95)], 0, 4, 'atap_putih')
    for s in (-1, 1):
        B = lambda a, b: (min(a * s, b * s), max(a * s, b * s)); R.bal(*B(2.6, 2.95), 0, 4, -3.6, -2.8, 'jingga')
        if s not in tertutup: R.bal(*B(2.6, 2.9), 0, 4, -7.15, -6.5, 'jingga'); continue
        R.bal(*B(2.6, 2.9), 0, 4, -7.15, -5.55, 'jingga'); R.bal(*B(2.62, 2.7), 0, 4, -5.55, -3.6, 'kaca'); R.bal(*B(2.6, 2.86), 0, 4, -5.6, -5.0, 'panel_abu'); R.rinci(lambda: [R.bal(*B(2.68, 2.8), v - .05, v + .05, -5.0, -3.6, 'besi_hitam') for v in (1, 3)])
    R.rinci(lambda: R.bal(-.08, .08, .6, 3.4, -3.05, -2.97, 'lampu_putih'))
    return R
def lrt_jembatan_a(): return lrt_jembatan((-1,)) # sisi +u terbuka ke lorong CSW
def lrt_jembatan_b(): return lrt_jembatan((1,))
def lrt_tangga(): # menara ujung jembatan (v 0..5) dan tangga tertutup berzigzag turun searah +u sampai trotoar (h -14,5)
    R = St(); G = -14.5; R.bal(-2.8, 2.8, 0, 5, -6.9, -6.5, 'beton'); R.bal(-3.0, 3.0, 0, 5.2, -2.95, -2.7, 'panel_abu'); R.bal(-2.9, -2.6, 0, 5, -7.15, -2.9, 'jingga'); R.bal(-2.9, 2.9, 4.8, 5.1, -7.15, -5.5, 'jingga'); R.bal(-2.9, 2.9, 4.8, 5.1, -3.6, -2.7, 'jingga'); R.bal(-2.7, 2.7, 4.86, 4.94, -5.5, -3.6, 'kaca')
    for u, v in ((-2.3, .6), (-2.3, 4.4), (2.3, .6), (2.3, 4.4)): R.bal(u - .28, u + .28, v - .28, v + .28, G - .6, -6.9, 'jingga')
    n, a, b = 44, 2.8, 16.0
    tangga(R, a, -6.5, .5, 4.5, 8.0, n, 1, 'beton', (b - a) / n)
    for v in (.3, 4.7):
        t = .16
        for (dh0, dh1), m in (((-.75, .95), 'jingga'), ((.95, 2.35), 'kaca'), ((2.35, 3.2), 'jingga')): R.sapuv([(a, -6.5 + dh0), (b, G + dh0), (b + 5, G + max(0, dh0)), (b + 5, G + dh1), (b, G + dh1), (a, -6.5 + dh1)] if dh0 > 0 else [(a, -6.5 + dh0), (b, G + dh0 - .3), (b, G + dh1), (a, -6.5 + dh1)], v - t, v + t, m)
    R.sapuv([(a - .2, -3.05), (b, G + 3.45), (b + 5.2, G + 3.45), (b + 5.2, G + 3.25), (b, G + 3.25), (a - .2, -3.25)], -.1, 5.1, 'atap_putih')
    R.sapuv([(b + 4.6, G - .4), (b + 5.3, G - .4), (b + 6.0, G + 3.7), (b + 4.2, G + 3.7), (b + 4.2, G + 2.9), (b + 4.9, G + 2.9)], -.25, .55, 'jingga'); R.sapuv([(b + 4.6, G - .4), (b + 5.3, G - .4), (b + 6.0, G + 3.7), (b + 4.2, G + 3.7), (b + 4.2, G + 2.9), (b + 4.9, G + 2.9)], 4.45, 5.25, 'jingga'); R.bal(b + 4.2, b + 6.0, -.25, 5.25, G + 2.95, G + 3.7, 'jingga'); R.bal(b, b + 6.4, .4, 4.6, G - .4, G + .06, 'granit')
    R.rinci(lambda: ([R.balok((a, v, -5.5), (b, v, G + 1.0), .03, 'baja', 6) for v in (.62, 2.5, 4.38)], [R.bal(b + .6 + k * 1.6, b + 1.6 + k * 1.6, 2.4, 2.6, G + 3.17, G + 3.24, 'lampu_putih') for k in range(3)]))
    return R
def mrt_petak(): # MRT ASEAN: dua sayap atap perak pada rangka baja putih, celah cahaya di tengah
    R = St(); R.sapu([(3.4, 8.75), (-3.4, 8.75), (-3.4, 8.62), (3.4, 8.62)], -4, 4, 'kaca_susu'); R.bal(-4, 4, -8.2, 8.2, -5.95, -5.55, 'beton'); R.bal(-.45, .45, -7.8, 7.8, -6.7, -5.95, 'beton')
    for s in (-1, 1):
        B = lambda a, b: (min(a * s, b * s), max(a * s, b * s)); P = [(11.6, 3.5), (9.8, 5.1), (7.4, 6.6), (4.9, 7.6), (2.7, 8.1)]; V = lambda P: [(v * s, h) for v, h in P]
        R.sapu(V(P) + [(v * s, h - .12) for v, h in reversed(P)], -4, 4, 'sisik'); R.bal(-4, 4, *B(2.72, 2.8), 8.05, 8.64, 'kaca_susu'); R.bal(-4, 4, *B(11.5, 11.7), 3.3, 3.62, 'putih')
        R.pipa([(0, *p) for p in V([(v, h - .2) for v, h in P])], .11, 'putih'); R.balok((0, 8.5 * s, 1), (0, 9.7 * s, 4.9), .15, 'putih', 8); Q = V([(9.4, 3.9), (7.0, 5.5), (4.6, 6.6), (2.4, 7.1), (0, 7.2)])
        def d(): R.pipa([(0, *q) for q in Q], .08, 'putih'); W = V([(v, h - .2) for v, h in P]); [R.balok((0, *Q[i]), (0, *W[i]), .045, 'putih', 5) for i in range(5)]; [R.balok((0, *Q[i]), (0, *W[i + 1]), .045, 'putih', 5) for i in range(4)]; [R.balok((-4, v, h - .25), (4, v, h - .25), .05, 'putih', 5) for v, h in V(P)[1:4]]; R.bal(-3, 3, *B(4.6, 4.74), 5.9, 5.97, 'lampu_putih')
        R.rinci(d)
        R.bal(-4, 4, *B(8.42, 8.75), -1.7, 1.05, 'putih'); R.bal(-4, 4, *B(8.4, 8.82), -1.0, -.55, 'panel_abu'); R.bal(-4, 4, *B(8.5, 8.56), 1.05, 1.95, 'putih'); R.bal(-4, 4, *B(8.46, 8.6), 2.18, 2.27, 'baja'); R.rinci(lambda: [R.bal(u - .04, u + .04, *B(8.5, 8.58), 1.95, 2.2, 'baja') for u in (-3, -1, 1, 3)]); R.sapu(V([(v, h - .14) for v, h in P]) + [(v * s, h - .17) for v, h in reversed(P)], -4, 4, 'putih');
    return R

# ---- bangunan utuh ----
def kota(): # Stasiun Jakarta Kota (BEOS, art deco 1929): denah OSM 113 x 210 m, muka di u = +38,8
    R = St(); P, A, C = 'plester', 'abu_tua', 1.5
    R.bal(-10, 29.4, -55, 57, -.8, .12, 'granit'); R.bal(29.4, 44, -11, 14, -.8, .1, 'granit')
    # sayap muka dua lantai
    for v0, v1 in ((-51.5, C - 13.4), (C + 13.4, 53.8)):
        W = Dinding(R, (29.4, v0), (29.4, v1)); n = round((v1 - v0) / 4.6); W.jendela(0, 5.2, n, 2.9, 3.0, 1.0, P, bagi=(3, 2)); W.jendela(5.2, 10.4, n, 2.9, 2.5, 1.2, P, bagi=(3, 2)); W.b(0, W.L, 0, .12, 0, .95, A); W.b(0, W.L, -.1, 1.1, 4.55, 4.85, 'putih'); W.b(0, W.L, 0, .14, 5.2, 5.55, A); W.b(0, W.L, 0, .18, 9.35, 9.7, A); W.b(0, W.L, -.5, .45, 10.4, 10.85, 'putih')
        for i in range(n + 1): x = min(W.L - .3, max(.3, W.L * i / n)); W.b(x - .3, x + .3, 0, .22, .95, 9.35, P)
        R.limas(12, 29.9, v0 - .3, v1 + .3, 10.85, 14.6, 8.6, 6)
    for s, v0, v1 in ((-1, -55, -45.3), (1, 44.1, 57.2)): # blok ujung aula
        for p, q in (((-8.3, v0), (29.4, v0)), ((29.4, v1), (-8.3, v1))):
            if (s < 0) == (p[1] == v0): W = Dinding(R, p, q); W.jendela(0, 5.2, 8, 2.6, 2.8, 1.1, P, bagi=(3, 2)); W.jendela(5.2, 10.4, 8, 2.6, 2.4, 1.3, P, bagi=(3, 2)); W.b(0, W.L, 0, .12, 0, .95, A); W.b(0, W.L, 0, .16, 9.35, 9.7, A); W.b(0, W.L, -.5, .4, 10.4, 10.85, 'putih')
        W = Dinding(R, (-8.3, v1), (-8.3, v0)); W.jendela(0, 10.4, 3, 2.2, 6.5, 1.4, P, bagi=(2, 5)); R.limas(-8.8, 12.4, v0 - .4, v1 + .4, 10.85, 13.4, 5, (v1 - v0) / 2 - .4)
        W = Dinding(R, (29.4, v0), (29.4, v1)) # sudut muka
        if s < 0: W.b(0, 3.6, -.35, 0, 0, 10.4, P)
        else: W.b(9.6, 13.1, -.35, 0, 0, 10.4, P)
    # isi aula: ubin krem tua berpola, gerbang ke peron, loket di dinding muka, kios, bangku, lampu gantung (foto Jakarta Kota)
    R.bal(-8, 12.4, -45, 44, .12, .14, 'ubin_tua'); R.bal(12.4, 38, C - 8.4, C + 8.4, .12, .14, 'ubin_tua'); [R.bal(-7.9, 12.3, v - .2, v + .2, .14, .145, 'ubin_gelap') for v in range(-42, 44, 6)]; R.bal(3.2, 3.5, -44, 43, .14, .148, 'taktil'); R.bal(-6.2, 36, C - .15, C + .15, .14, .148, 'taktil')
    for v in (-22, C, 25): t = gerbang_krl(R, -5.6, v, .14, 8, 1); papan_gantung(R, -4.6, v - 1.8, 3.1, 2.6, 'peron12' if v < 0 else 'peron34', 1, 2.0); papan_gantung(R, -4.6, v + 1.8, 3.1, 2.6, 'keluar', 1, 2.0)
    K = Lok(R, -5.6, 0, .14, 1); [pagar_aula(K, a, b, 0) for a, b in ((-44.5, -25.6), (-18.4, C - 3.6), (C + 3.6, 21.4), (28.6, 43.5))]
    for v, j, w in ((-38, 'toko', 6), (-30, 'roti', 4), (-24, 'kopi', 4), (30, 'kopi', 4), (37, 'toko', 6)): kios(R, 12.2, v, .14, w, 1, j, 2.4, abs(v) % 7)
    loket(R, 10.8, -14.6, .14, 6.2, 1); loket(R, 10.8, 17.6, .14, 6.2, 1); mesin_tiket(R, 11.6, 23.6, .14, 4, 1); L = Lok(R, 11.9, -19.4, .14, 1); L.b(-1.5, 1.5, -.1, 0, .8, 2.6, 'baja_sikat'); L.r(0, .01, 1.7, 2.8, .7, 'jadwal')
    [bangku_tunggu(R, 3.4 + s * 1.2, v, .14, 1 if s < 0 else 3, 5) for v in (-34, -27, 29, 36) for s in (-1, 1)]; [tong_sampah(R, 3.4, v, .14, 1) for v in (-10, 12)]
    for v in range(-40, 42, 9): R.rinci(lambda: R.tiang(2, v, 9.4, 16.2, .015, 'besi_hitam', 5)); R.putar([(.1, 9.6), (.62, 9.25), (.62, 9.15)], 'baja_tua', 16, 2, v, False); R.tiang(2, v, 9.12, 9.16, .5, 'lampu_hangat', 14)
    [R.bal(-8.1, -7.7, v - 1.4, v + 1.4, 4.75, 4.85, 'lampu_hangat') for v in range(-40, 44, 9)]; [R.tiang(u, C, 8.55, 8.6, .55, 'lampu_hangat', 14) for u in (17, 24, 31)]; R.rinci(lambda: [R.tiang(u, C, 8.6, 17.5, .015, 'besi_hitam', 5) for u in (17, 24, 31)])
    # aula melintang: kubah tong baja, terbuka ke peron di u = -8
    c, r = 2.0, 10.6; Z = busur(c, 8.8, r, 8.4, 180, 0, 22); R.sapuv(pelat(Z, .16), -46, 45, 'genteng_tua', True)
    for i in range(11): v = -45 + 9 * i - (i == 10) * .4; R.pipa([(x, v, h) for x, h in busur(c, 8.6, r - .35, 8.2, 180, 0, 16)], .17, 'baja_tua', 6); R.bal(-8.75, -8.2, v - .3, v + .3, 0, 8.9, 'baja_tua')
    R.bal(-8.9, -8.1, -46, 45, 7.4, 8.9, P); R.bal(-9.3, -8.0, -46, 45, 8.75, 9.05, 'putih'); R.bal(-8.55, -8.45, -45, 44, 5.2, 7.4, 'kaca'); R.rinci(lambda: [R.bal(-8.62, -8.38, v - .05, v + .05, 5.2, 7.4, 'putih') for v in range(-45, 45, 2)]); R.bal(-8.6, -8.3, -45, 44, 5.0, 5.25, 'baja_tua')
    for s, v in ((-1, -45.8), (1, 44.8)): # dinding ujung aula berjendela lengkung
        W = Dinding(R, *(((c - r, v), (c + r, v)) if s < 0 else ((c + r, v), (c - r, v)))); Q = [(0, 8.8)] + [(x, h) for x, h in busur(r, 8.8, r, 8.3, 180, 0, 20)][1:]; J = [(r + 4.4 * math.cos(math.radians(a)), 11.2 + 4.4 * math.sin(math.radians(a))) for a in [180 - 9 * i for i in range(21)]]
        W.bidang(Q, 0, .3, P); W.bidang(J, .06, .05, 'kaca'); W.bidang([(r + (x - r) * 1.12, 11.2 + (h - 11.2) * 1.12) for x, h in J], .12, .1, A, J); R.rinci(lambda: [W.b(r + x - .06, r + x + .06, .05, .14, 11.2, 11.2 + math.sqrt(max(0, 4.4 ** 2 - x * x)), 'putih') for x in (-3.2, -1.9, -.65, .65, 1.9, 3.2)])
    # muka tengah: tong masuk dan jendela lengkung besar bertingkap
    W = Dinding(R, (38.8, C - 13.4), (38.8, C + 13.4)); m = 13.4; r1, r2, r3 = 5.9, 7.6, 8.7; hs = 9.6
    lk = lambda r, y=hs, n=24: [(m - r * math.cos(math.pi * i / n), y + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
    luar = [(m - r3, 4.7), *lk(r3), (m + r3, 4.7)]; dalam = [(m - r1, 6.0), *lk(r1), (m + r1, 6.0)]; tengah = [(m - r2, 5.3), *lk(r2), (m + r2, 5.3)]
    W.bidang(luar, .5, 1.6, P, tengah); W.bidang(tengah, .22, .7, A, dalam); W.bidang(dalam, -.35, .06, 'kaca'); W.bidang([(m - r3 - .55, hs), *lk(r3 + .55), (m + r3 + .55, hs)], .72, .5, 'putih', [(m - r3, hs), *lk(r3), (m + r3, hs)])
    for x in (-4.6, -3.1, -1.55, 0, 1.55, 3.1, 4.6): W.b(m + x - (.16 if abs(x) in (1.55, 4.6) else .1), m + x + (.16 if abs(x) in (1.55, 4.6) else .1), -.36, .05, 6.0, hs + math.sqrt(r1 * r1 - x * x) - .05, 'putih')
    R.rinci(lambda: [W.b(m - (r1 if y < hs else math.sqrt(max(.1, r1 * r1 - (y - hs) ** 2))), m + (r1 if y < hs else math.sqrt(max(.1, r1 * r1 - (y - hs) ** 2))), -.36, -.12, y - .05, y + .05, 'putih') for y in [6.0 + .85 * k for k in range(11)]])
    for s in (-1, 1): # bahu kiri-kanan bergaris tegak
        a0, a1 = (0, m - r3) if s < 0 else (m + r3, 2 * m); W.b(a0, a1, -9.4, 0, 0, 12.6, P); W.b(a0 - .15, a1 + .15, -9.5, .3, 12.6, 13.1, 'putih'); W.b(a0, a1, 0, .15, 0, 1.0, A); W.b(a0, a1, 0, .12, 11.5, 11.9, A)
        for k in range(3): x = a0 + (a1 - a0) * (k + 1) / 4; W.b(x - .16, x + .16, 0, .22, 5.2, 11.5, A)
    W.b(m - r3, m + r3, -9.4, -8.9, 0, 4.7, P); W.b(m - r3, m + r3, -1.6, .5, 4.3, 5.35, P)
    for i in range(6): x = m - r3 + 2 * r3 * i / 5; W.b(x - .38, x + .38, -.9, .3, 0, 4.3, A)
    for i in range(5): x = m - r3 + 2 * r3 * i / 5 + .38; W.b(x, x + 2 * r3 / 5 - .76, -1.0, -.94, 2.9, 4.3, 'kaca'); W.b(x, x + 2 * r3 / 5 - .76, -1.05, -.85, 2.8, 2.95, 'putih')
    W.b(m - r3 - 1, m + r3 + 1, .3, 5.2, 4.55, 4.85, 'putih'); W.b(m - r3 - 1, m + r3 + 1, 5.1, 5.3, 4.4, 5.0, A); [R.tiang(43.2, C + v, 0, 4.6, .16, 'baja_tua', 10) for v in (-9, -4.5, 4.5, 9)]
    q = busur(0, hs, r3 + .5, r3 + .5, 180, 0, 24); R.sapu([(C + v, h) for v, h in pelat(q, .22)], 3, 38.4, 'genteng_tua', True); R.sapu([(C + v, h) for v, h in pelat(busur(0, hs, r3 - .1, r3 - .1, 180, 0, 20), .12)], 12, 37.4, 'krem', True)
    for u in (14, 19, 24, 29, 34): R.pipa([(u, C + v, h) for v, h in busur(0, hs - .1, r3 - .4, r3 - .4, 180, 0, 14)], .3, 'krem', 4); [R.bal(u - .35, u + .35, C + s * (r3 - .3) - .35, C + s * (r3 - .3) + .35, 0, hs, 'krem') for s in (-1, 1)]
    for s in (-1, 1): W = Dinding(R, *(((29.4, C - 13.4), (38.8, C - 13.4)) if s < 0 else ((38.8, C + 13.4), (29.4, C + 13.4)))); W.jendela(0, 10.4, 2, 2.4, 6.4, 1.5, P, bagi=(2, 5), tebal=.3)
    # sayap panjang di kiri-kanan peron
    for v0, v1, u0 in ((46, 54, -131), (-52, -44.5, -172)):
        for p, q in (((u0, v0), (-10, v0)), ((-10, v1), (u0, v1))): W = Dinding(R, p, q); W.jendela(0, 5.4, round((-10 - u0) / 4), 2.0, 2.3, 1.4, P, bagi=(2, 2)); W.b(0, W.L, 0, .1, 0, .8, A); W.b(0, W.L, -.4, .35, 5.4, 5.7, 'putih')
        W = Dinding(R, (u0, v1), (u0, v0)); W.b(0, W.L, -.3, 0, 0, 5.4, P); R.limas(u0 - .4, -9.6, v0 - .5, v1 + .5, 5.7, 7.9, 3, (v1 - v0) / 2 - .1, 'genteng_tua')
    return R
def tanahabang(): # gedung baru 2025: aula panjang di atas rel dan drum bundar berkisi; titik asal u 121, v 39
    R = St(); R.o = (121, 39); m0, m1 = 31, 233; T = [(84, 12.0, -1), (84, 20.0, -1), (52, 12.0, -1), (52, 20.0, -1)]
    for k in range(18): u = m0 + 2 + k * 11.7; [R.tiang(u, v, -.8, 7.4, .5, 'putih') for v in (8.6, 24.4, 38.2)]; balok_aula(R, T, u - .4, u + .4, 7.2, 39, 6.7, 7.5, 'beton')
    [R.bal(*q, 7.5, 8.1, 'beton') for q in lubang_petak(m0, m1, 7, 39.2, lubang_tangga(T))]
    aula_krl(R, m0 + .4, m1 - .4, 7.5, 38.8, 8.1, 12.86, (94, 240), T, 12, 1, (), ubin='ubin', kolom=[(u, v) for u in range(43, 230, 23) for v in (16, 30.4) if not 90 < u < 152 or v < 20]); R.bal(m0 + .3, m1 - .3, 7.4, 38.9, 13.0, 13.08, 'kayu_bilah')
    for u in range(100, 230, 10): j = u // 10 % 4; [dinding_isi(R, m0, m1, v, d, 8.12, [(u, ('bangku', 'iklan', 'bangku', 'toko')[(j + (d > 0)) % 4], (5, 2.8, 5, 3.6)[(j + (d > 0)) % 4])]) for v, d in ((38.8, -1), (7.5, 1)) if not (d < 0 and (108 < u < 140 or abs(u - 191) < 6 or abs(u - 215) < 5)) and not (d > 0 and min(abs(u - 125.7), abs(u - 200.4), abs(u - 163.3)) < 5)]
    for i, u in enumerate(range(36, 230, 6)): [R.bal(u - .8, u + .8, v - .08, v + .08, 12.97, 13.0, 'lampu_putih') for v in ((11.5, 23, 34.5) if i % 2 else (17, 29))]
    for v in range(12, 38, 9): [R.bal(*q, 8.12, 8.125, 'granit') for u in range(40, 228, 14) for q in lubang_petak(u, u + 3.2, v, v + .5, lubang_tangga(T))]
    langit_bawah(R, m0, m1, 8, 39, 6.7, (12, 20, 34), T); R.sapu(pelat(busur(23.1, 13.2, 17.8, 3.6, 172, 8, 18), .3), m0 - 2.5, m1 + 2.5, 'atap_putih'); R.bal(m0 - 2.6, m1 + 2.6, 5.2, 5.6, 13.3, 14.1, 'putih'); R.bal(m0 - 2.6, m1 + 2.6, 40.6, 41, 13.3, 14.1, 'putih'); R.bal(m0, m1, 21.6, 24.6, 16.7, 17.25, 'kaca_susu')
    for v, s in ((7, -1), (39.2, 1)): # dinding kisi kayu tegak di depan kaca
        B = lambda a, b: (min(v + a * s, v + b * s), max(v + a * s, v + b * s)); Z = ((m0, 113), (129, m1)) if s > 0 else ((m0, m1),); [(R.bal(*z, *B(-.4, -.3), 8.1, 13.6, 'kisi_coklat'), R.bal(*z, *B(-.1, .3), 7.3, 8.5, 'putih')) for z in Z]; R.rinci(lambda: [R.bal(m0 + .4 + i * .9, m0 + .55 + i * .9, *B(-.05, .3), 8.5, 13.4, 'coklat') for i in range(224) if s < 0 or not 112.7 < m0 + .4 + i * .9 < 129]); R.bal(m0, m1, *B(-.1, .35), 13.2, 13.5, 'coklat')
    for u in (m0, m1): R.bal(u - .15, u + .15, 7, 39.2, 8.1, 13.6, 'kaca'); R.bal(u - .25, u + .25, 7, 39.2, 7.3, 8.4, 'putih'); R.sapu([(23.1 + 16 * math.cos(math.radians(a)), 13.4 + 3 * math.sin(math.radians(a))) for a in range(0, 181, 15)], u - .1, u + .1, 'kaca'); R.rinci(lambda: [R.bal(u - .22, u + .22, v - .06, v + .06, 8.1, 14.2, 'putih') for v in range(9, 38, 3)])
    cu, cv = 120.9, 51.6; ring = lambda r0, r1, h0, h1, m, n=72: R.putar([(r0, h0), (r1, h0), (r1, h1), (r0, h1)], m, n, cu, cv, False, False)
    R.putar([(27, -.8), (27, .1)], 'granit', 48, cu, cv, False); [R.tiang(cu + 22 * math.cos(a), cv + 22 * math.sin(a), 0, 7, .45, 'putih') for a in [math.tau * (i + .5) / 16 for i in range(16)]]; K = lambda i: (cu + 14.5 * math.cos(math.tau * i / 40), cv + 14.5 * math.sin(math.tau * i / 40)) # dinding kaca lobi, pintu lebar di sisi jalan (sudut 90 derajat)
    for i in range(40): W = Dinding(R, K(i), K(i + 1)); buka = 8 <= i < 12; W.b(0, W.L, -.02, .02, 3.3 if buka else .1, 7, 'kaca'); (W.b(0, W.L, -.12, .12, 3.1, 3.4, 'baja_sikat') if buka else None); R.rinci(lambda: R.tiang(*K(i), 3.3 if 8 < i < 12 else 0, 7, .08, 'putih', 6))
    for i in range(30): u = cu - 26 + (i + .5) * 52 / 30; r = math.sqrt(max(0, 25.7 ** 2 - (abs(u - cu) - .87) ** 2)); [R.bal(*q, 7, 7.5, 'beton') for q in lubang_petak(u - .867, u + .867, cv - r, cv + r, [(cu - 4.6, cu + 4.6, cv - 7, cv + 7)])]; r2 = min(r, math.sqrt(max(0, 14.2 ** 2 - (abs(u - cu) - .87) ** 2)) if abs(u - cu) < 14 else 0); [R.bal(*q, 6.62, 6.7, 'kayu_bilah') for q in lubang_petak(u - .867, u + .867, cv - r2, cv + r2, [(cu - 4.8, cu + 4.8, cv - 7.2, cv + 7.2)]) if r2 > 1]; [R.bal(*q, 7.5, 7.52, 'ubin') for q in lubang_petak(u - .867, u + .867, cv - r + .6, cv + r - .6, [(cu - 4.6, cu + 4.6, cv - 7, cv + 7)]) if r > 1]
    R.putar([(14.2, .1), (14.2, .13)], 'ubin_gelap', 48, cu, cv, False); gerbang_krl(R, cu, cv + 10.2, .13, 9, 0, warna='lampu_hijau'); [pagar_aula(Lok(R, cu, cv + 10.2, .13), *q, 0) for q in ((4.1, 9.6), (-9.6, -4.1))]; papan_gantung(R, cu - 2.4, cv + 9.2, 3.0, 3.0, 'masuk', 0, 3.2); papan_gantung(R, cu + 2.4, cv + 9.2, 3.0, 3.0, 'keluar', 0, 3.2)
    for x, m in ((-3.3, 'baja_sikat'), (0, 'granit'), (3.3, 'baja_sikat')): # tangga dan eskalator naik ke lantai aula
        w = 1.25 if x else 1.5; [R.bal(cu + x - w, cu + x + w, cv + 6.8 - 13.6 * i / 40, cv + 6.8 - 13.6 * (i - 1) / 40, .13 + 7.37 * (i - 1) / 40 - .12, .13 + 7.37 * i / 40, m) for i in range(1, 41)]; R.sapu([(cv + 6.8, -.2), (cv + 6.8, .08), (cv - 6.8, 7.45), (cv - 6.8, 7.17)], cu + x - w, cu + x + w, 'beton')
        for q in (-1, 1): R.sapu([(cv + 7.4, .1), (cv + 7.4, .5), (cv + 6.8, .5), (cv - 6.8, 7.9), (cv - 6.8, 7.1)], cu + x + q * (w + .06) - .05, cu + x + q * (w + .06) + .05, 'panel_abu'); R.sapu([(cv + 6.8, .5), (cv + 6.8, 1.1), (cv - 6.8, 8.5), (cv - 6.8, 7.9)], cu + x + q * (w + .06) - .012, cu + x + q * (w + .06) + .012, 'kaca'); R.balok((cu + x + q * (w + .06), cv + 6.8, 1.14), (cu + x + q * (w + .06), cv - 6.8, 8.54), .04, 'hitam_kilap', 8)
    for a in range(0, 360, 30): a = math.radians(a + 15); u, v = cu + 11.6 * math.cos(a), cv + 11.6 * math.sin(a); (R.bal(u - .8, u + .8, v - .08, v + .08, 6.58, 6.62, 'lampu_putih') if abs(u - cu) < 11.4 else None); kolom_baja(R, cu + 8.6 * math.cos(a), cv + 8.6 * math.sin(a), .13, 6.7, .36) if abs(math.cos(a)) > .6 else None
    for u, k, j in ((cu - 11.6, 3, 'roti'), (cu + 11.6, 1, 'kopi')): kios(R, u, cv - .5, .13, 3.6, k, j, 2.0)
    loket(R, cu - 7.6, cv - 9.4, .13, 4.6, 0); mesin_tiket(R, cu + 7.4, cv - 10.6, .13, 4, 0); L = Lok(R, cu, cv - 9.6, .13); L.b(-2.6, 2.6, -.2, 0, 0, 2.6, 'krem'); L.r(0, .02, 1.7, 3.6, .9, 'jadwal')
    R.bal(113, 129, 38.8, 39.5, 11.9, 13.6, 'kisi_coklat'); R.bal(112.8, 129.2, 38.7, 39.6, 11.75, 11.95, 'coklat'); [R.bal(u - .25, u + .25, 38.7, 39.6, 7.5, 11.9, 'baja_sikat') for u in (113, 129)] # bukaan aula ke drum, turun empat undak
    R.bal(113, 129, 38.6, 39.2, 7.5, 8.12, 'granit'); [(R.bal(113, 129, 39.1, 39.55 + .36 * i, 7.5, 7.97 - .15 * i, 'granit'), R.rinci(lambda: R.bal(113, 129, 39.49 + .36 * i, 39.55 + .36 * i, 7.97 - .15 * i, 7.975 - .15 * i, 'kuning_cat'))) for i in range(3)]; papan_gantung(R, 121, 38.4, 11.2, 3.2, 'peron12', 0, 1.4, balik='keluar')
    H2 = 7.52 # lantai atas drum: plafon bilah kayu berlampu, kolom baja, pagar lubang tangga, kios, dan kursi
    for i in range(30): u = cu - 26 + (i + .5) * 52 / 30; r = math.sqrt(max(0, 24.2 ** 2 - (abs(u - cu) + .87) ** 2)); (R.bal(u - .867, u + .867, max(39.0, cv - r), cv + r, 13.2, 13.28, 'kayu_bilah') if r > 1 else None)
    for r, n in ((4, 4), (10, 10), (16, 16), (21, 20)): [R.bal(cu + r * math.cos(a) - .8, cu + r * math.cos(a) + .8, cv + r * math.sin(a) - .08, cv + r * math.sin(a) + .08, 13.15, 13.2, 'lampu_putih') for a in [math.tau * (i + .5) / n for i in range(n)] if cv + r * math.sin(a) > 40]
    [kolom_baja(R, cu + 18 * math.cos(a), cv + 18 * math.sin(a), H2, 13.2) for a in [math.radians(q) for q in (-10, 30, 70, 110, 150, 190)]]
    pagar_aula(Lok(R, cu, cv, H2), -4.65, 4.65, 7.05); [pagar_aula(Lok(R, cu + q * 4.65, cv, H2, 1), -6.9, 7.05, 0) for q in (-1, 1)]; papan_gantung(R, cu, cv - 8.6, 10.4, 3.2, 'peron12', 0, 2.3, balik='keluar')
    kios(R, cu - 7, cv + 18.6, H2, 4.2, 2, 'kopi', 2.6, 4); kios(R, cu + 7, cv + 18.6, H2, 4.2, 2, 'roti', 2.6, 2); [bangku_tunggu(R, cu + q * 11, cv + w, H2, 1 if q < 0 else 3, 5) for q in (-1, 1) for w in (-3, 3)]; [tong_sampah(R, cu + q * 11, cv + 6.4, H2, 1 if q < 0 else 3) for q in (-1, 1)]
    L = Lok(R, cu, cv + 19.6, H2, 2); L.b(-1.45, 1.45, -.06, .06, 0, 2.2, 'besi_hitam'); L.r(0, .066, 1.5, 2.6, .65, 'iklan2'); L.r(0, .066, .8, 2.6, .65, 'jadwal')
    ring(25.6, 26.6, 6.8, 8.7, 'putih'); R.putar([(24.3, 8.7), (24.3, 14)], 'kaca', 72, cu, cv, False); ring(24.4, 24.7, 11.1, 11.4, 'putih'); ring(25.7, 26.5, 8.7, 8.95, 'besi_hitam'); ring(25.7, 26.5, 13.9, 14.2, 'besi_hitam')
    for i in range(168): a = math.tau * i / 168; p = (cu + 26.1 * math.cos(a), cv + 26.1 * math.sin(a)); R.balok((*p, 8.8), (*p, 14.05), .15 if i % 2 else .11, 'coklat' if (i // 7) % 3 == 0 else 'abu_tua', 4)
    R.putar([(27.2, 14.2), (27.2, 14.6), (20, 15.5), (9, 16.5), (0, 16.9)], 'atap_putih', 72, cu, cv, False)
    R.sapuv([(cu - 6, 4.9), (cu, 5.5), (cu + 6, 4.9), (cu + 6, 4.7), (cu - 6, 4.7)], cv + 25, cv + 40, 'atap_putih'); [R.tiang(cu + s * 5, cv + v, -.5, 4.8, .16, 'putih', 8) for s in (-1, 1) for v in (29, 34, 39)]
    return R
def tanahabang_lama(): # gedung lama di atas rel, atap genteng merah; titik asal u -131, v -5,5
    R = St(); R.o = (-131, -5.5); u0, u1, v0, v1 = -153, -110, -25.3, 14.2
    for u in (-151.5, -141.5, -131.5, -121.5, -111.5):
        for v in (-25, -17.2, .3, 14): R.tiang(u, v, -.8, 7.4, .42, 'biru_cat', 14)
        R.bal(u - .35, u + .35, v0, v1, 6.6, 7.4, 'beton')
    T = []; [R.bal(*q, 7.4, 8.0, 'beton') for q in lubang_petak(u0, u1, v0, v1, lubang_tangga(T))]; aula_krl(R, u0 + .4, u1 - .4, v0 + 3.9, v1 - 3.9, 8.0, 12.9, (-160, -90), T, 7, 1, (), ubin='ubin', gantung=.3, kolom=[], warna='lampu_merah')
    for q in (-1, 1): R.sapu([(-5.55 + q * 1.1, 14.6), (-5.55 + q * 15.9, 11.9), (-5.55 + q * 15.9, 11.82), (-5.55 + q * 1.1, 14.52)], u0 + .3, u1 - .3, 'logam_bilah'); [R.balok((u, -5.55 + q * a, 14.5 - (a - 1.1) * .1824), (u + 2.6, -5.55 + q * a, 14.5 - (a - 1.1) * .1824), .07, 'lampu_putih', 4) for u in range(-150, -112, 5) for a in (4.5, 10.5)]
    R.bal(u0 + .3, u1 - .3, -6.65, -4.45, 14.6, 14.66, 'kaca_susu'); [R.bal(u - .06, u + .06, -6.7, -4.4, 14.4, 14.6, 'kuning_cat') for u in range(-152, -110, 2)]; R.bal(u0 + .35, u1 - .35, -21.45, -21.3, 8, 12, 'travertin'); R.bal(u0 + .35, u1 - .35, 10.25, 10.4, 8, 12, 'travertin')
    for u in (-143, -131.5, -120): [(R.bal(u - .45, u + .45, v - .45, v + .45, 8, 13.6, 'travertin'), R.bal(u - .5, u + .5, v - .5, v + .5, 8, 8.25, 'granit')) for v in (-11.5, .4)]
    langit_bawah(R, u0, u1, v0, v1, 6.6, (-15, 8), T); [R.bal(-153 + .3, -153.0 + .5, -21, 10, 8, 14, 'travertin')]
    for v, s in ((v0, -1), (v1, 1)): # tabung lisplang putih bergaris merah, serambi, pilaster
        B = lambda a, b: (min(v + a * s, v + b * s), max(v + a * s, v + b * s)); R.sapu([(v + s * (.2 + 1.25 * math.cos(a)), 8.5 + 1.15 * math.sin(a)) for a in [math.tau * i / 14 for i in range(14)]], u0 - 3, u1 + 3, 'plester', True); R.bal(u0 - 3.02, u1 + 3.02, *B(1.3, 1.5), 8.35, 8.62, 'merah')
        W = Dinding(R, *(((u0, v), (u1, v)) if s < 0 else ((u1, v), (u0, v)))); W.b(0, W.L, -3.6, -3.4, 8, 12.4, 'plester'); W.b(1, W.L - 1, -3.38, -3.3, 9.2, 11.4, 'kaca'); [W.b(43 * i / 8 - .3, 43 * i / 8 + .3, -.7, -.1, 8, 12.4, 'biru_cat') for i in range(9)]; W.b(-1, W.L + 1, -4, .9, 12.2, 12.5, 'plester'); W.b(0, W.L, -3.3, -3.0, 12.5, 14.3, 'plester'); [W.b(43 * i / 8 + .5, 43 * (i + 1) / 8 - .5, -3.02, -2.9, 12.8, 13.9, 'kisi') for i in range(8)]
        R.rinci(lambda: [R.balok((u0 + 43 * i / 8, v - s * .3, 13.0), (u0 + 43 * i / 8, v + s * 2.6, 14.2), .1, 'putih', 4) for i in range(9)])
    for u, a in ((u0, -1), (u1, 1)): W = Dinding(R, *(((u, v1), (u, v0)) if a < 0 else ((u, v0), (u, v1)))); W.jendela(8, 14.3, 7, 3.6, 2.4, 1.4, 'plester', bagi=(3, 2)); W.b(0, W.L, 0, .3, 7.2, 8.4, 'plester')
    R.limas(u0 - 4, u1 + 4, v0 - 4, v1 + 4, 14.4, 17.6, 11, 11); R.limas(u0 + 9, u1 - 9, v0 + 8.5, v1 - 8.5, 18.0, 23.4, 9, 10.4); R.loft([[(*p, 17.4) for p in ((u0 + 10, v0 + 9.5), (u1 - 10, v0 + 9.5), (u1 - 10, v1 - 9.5), (u0 + 10, v1 - 9.5))], [(*p, 18.0) for p in ((u0 + 10, v0 + 9.5), (u1 - 10, v0 + 9.5), (u1 - 10, v1 - 9.5), (u0 + 10, v1 - 9.5))]], 'kisi'); R.bal(-134.6, -127.4, -6, -5, 23.3, 23.8, 'lisplang')
    for s in (-1, 1): tangga(R, -131.5 + s * 5, 8, v1 + 1.3, v1 + 4.6, 8, 40, s, 'beton', .32); R.sapuv([(-131.5 + s * 5, 11), (-131.5 + s * 18, 3.4), (-131.5 + s * 18, 3.2), (-131.5 + s * 5, 10.8)], v1 + 1, v1 + 4.9, 'atap_putih')
    R.bal(-137, -126, v1 + 1.2, v1 + 4.6, 7.5, 8, 'beton'); [R.tiang(u, v1 + 4.3, -.5, 7.5, .3, 'biru_cat') for u in (-136, -127)]
    return R
def palmerah(): # aula tong baja biru di atas rel, 123 x 24 m; titik asal u 49
    R = St(); R.o = (49, 0); u0, u1, H = -12.5, 110.8, 7.4; T = [(40, -6.0, -1), (40, 10.4, -1), (64.5, -6.0, 1), (64.5, 10.4, 1)]
    for k in range(16): u = u0 + 1.2 + k * (u1 - u0 - 2.4) / 15; [(R.bal(u - .5, u + .5, v - .5, v + .5, -.8, 10.4, 'putih'), R.bal(u - .53, u + .53, v - .53, v + .53, 7.9, 8.9, 'baja_sikat')) for v in (-11.8, 11.8)]; balok_aula(R, T, u - .3, u + .3, -11.8, 11.8, H - .75, H, 'biru_cat')
    [R.bal(*q, H, H + .5, 'beton') for q in lubang_petak(u0, u1, -12, 12, lubang_tangga(T))]; aula_krl(R, u0 + 1.8, u1 - 1.8, -11.6, 11.6, H + .5, 13.4, (43, 62), T, 7, 1, (-.27, .27), gantung=2.2); langit_bawah(R, u0, u1, -12, 12, H - .75, (-4.4, 9.2), T); [R.bal(u0 - .1, u1 + .1, *sorted((12 * s, 12.35 * s)), H - .9, H + .7, 'biru_cat') for s in (-1, 1)]; [R.bal(*sorted((u, u + a * .35)), -12.3, 12.3, H - .9, H + .7, 'biru_cat') for u, a in ((u0, -1), (u1, 1))]
    for s in (-1, 1): W = Dinding(R, *(((u0, -12), (u1, -12)) if s < 0 else ((u1, 12), (u0, 12)))); W.jendela(H + .5, 10.6, 30, 3.0, 1.5, .9, 'putih', bagi=(3, 1), tebal=.25)
    A = lambda r, n=20: busur(0, 10.4, 13.1 + r, 8.6 + r, 178, 2, n); R.sapu(pelat(A(0, 24), .14), u0 - 3, u1 + 3, 'seng_biru', True); R.sapu(pelat(A(-.18, 24), .04), u0 - 2.6, u1 + 2.6, 'krem', True)
    for k in range(24): u = u0 - 2.4 + k * (u1 - u0 + 4.8) / 23; kuda(R, u, A(-.4, 16), .1, 'biru_cat', .75)
    R.rinci(lambda: [R.balok((u0 - 2.4, v, h), (u1 + 2.4, v, h), .05, 'biru_cat', 5) for v, h in A(-.34, 8)])
    for u, a in ((u0 + 1.6, -1), (u1 - 1.6, 1)): # dinding kaca ujung, bingkai merah, serambi
        Q = [(12.4 * math.cos(math.radians(t)), 10.4 + 7.9 * math.sin(math.radians(t))) for t in range(0, 181, 9)]; R.sapu([(-12.4, 10.4), *Q[::-1][1:-1], (12.4, 10.4)], u - .06, u + .06, 'kaca')
        R.rinci(lambda: ([R.bal(u - .14, u + .14, v - .05, v + .05, 10.4, 10.4 + 7.9 * math.sqrt(max(0, 1 - (v / 12.4) ** 2)), 'putih') for v in [-12 + 1.2 * i for i in range(21)]], [R.bal(u - .14, u + .14, -12.4 * math.sqrt(1 - ((h - 10.4) / 7.9) ** 2), 12.4 * math.sqrt(1 - ((h - 10.4) / 7.9) ** 2), h - .05, h + .05, 'putih') for h in (11.6, 12.8, 14, 15.2, 16.4, 17.5)]))
        R.bal(u - .2, u + .2, -12.4, 12.4, 10.1, 10.6, 'merah'); [R.bal(u - .22, u + .22, v - .2, v + .2, H + .5, 10.4, 'merah') for v in (-9, -4.5, 0, 4.5, 9)]; rel(R, [(u + a * 1.4, -11.8), (u + a * 1.4, 11.8)], H + 1.6, 'putih')
    # gedung masuk di sisi jalan
    R.bal(25.7, 98, -19.2, -12.4, -.6, .1, 'granit'); W = Dinding(R, (25.7, -19), (98, -19)); W.jendela(0, 5.2, 14, 3.2, 2.4, 1.5, 'putih', bagi=(3, 2)); W.jendela(5.2, 10.6, 14, 4.2, 1.7, 2.2, 'putih', bagi=(4, 1)); W.b(0, W.L, 0, .15, 0, .5, 'biru_cat'); W.b(0, W.L, 0, .15, 4.9, 5.3, 'biru_cat')
    for u, p, q in ((25.7, (25.7, -12), (25.7, -19)), (98, (98, -19), (98, -12))): W = Dinding(R, p, q); W.jendela(0, 10.6, 2, 2, 7, 2, 'putih', bagi=(2, 6))
    R.sapu([(-20.4, 10.5), (-11.8, 11.3), (-11.8, 11.1), (-20.4, 10.3)], 24.8, 98.9, 'seng_atap'); R.sapu([(-23.2, 4.3), (-19, 5.0), (-19, 4.85), (-23.2, 4.15)], 40, 84, 'seng_atap'); [R.balok((u, -20.6, 0), (u, -22.6, 4.25), .14, 'putih', 8) for u in range(42, 84, 8)]
    return R
def sudirman(): # aula di atas rel setinggi jalan, atap lengkung, sayap panel abu dan merah
    R = St(); H = 7.4; T = [(-9, -6.4, -1), (-9, 6.6, -1)]
    for u in (-24, -12, 0, 12, 23.4): [R.bal(u - .45, u + .45, v - .45, v + .45, -.8, H, 'beton') for v in (-9.4, 13.2)]; balok_aula(R, T, u - .35, u + .35, -9.6, 13.4, H - .8, H, 'beton')
    [R.bal(*q, H, H + .5, 'beton') for q in lubang_petak(-24.6, 24, -9.7, 13.6, lubang_tangga(T))]; aula_krl(R, -24.2, 23.6, -9.3, 13.2, H + .5, 13.0, (-5, 30), T, 6, 1, (-.28, 0, .28), gantung=1.6); langit_bawah(R, -24, 24, -9, 13, H - .8, (-6.2, 6.4), T)
    for p, q in (((-24.6, -9.7), (24, -9.7)), ((24, -9.7), (24, 13.6)), ((24, 13.6), (-24.6, 13.6)), ((-24.6, 13.6), (-24.6, -9.7))): W = Dinding(R, p, q); n = max(4, round(W.L / 4)); W.jendela(H, 12.2, n, W.L / n - .5, 1.7, 1.5, 'panel_abu', bagi=(3, 1)); W.b(-.1, W.L + .1, 0, .16, H + 3.5, H + 3.9, 'merah'); W.b(-.1, W.L + .1, 0, .2, H - .8, H + .3, 'panel_abu')
    Q = busur(1.95, 12.2, 13.4, 3.2, 176, 4, 16); R.sapu(pelat(Q, .28), -26.4, 25.8, 'atap_putih', True); [R.sapu([(1.95 - 11.6, 12.2), *busur(1.95, 12.2, 11.6, 2.7, 176, 4, 12), (1.95 + 11.6, 12.2)], u - .08, u + .08, 'panel_abu') for u in (-24.4, 23.8)]
    R.bal(-24.75, -24.6, -4, 8, 12.35, 13.9, 'kisi'); R.bal(23.95, 24.1, -4, 8, 12.35, 13.9, 'kisi')
    for v0, v1, s in ((9.9, 13.5, 1), (-13.2, -9.6, -1)): # sayap serong merah di kiri-kanan rel
        for a in (-1, 1):
            U = (lambda x: -24.6 - x) if a < 0 else (lambda x: 24 + x); L = 46 if a < 0 else 18
            R.sapuv([(U(0), 6.2), (U(L), 6.2), (U(L + 4), 10.2), (U(0), 10.2)], v0, v1, 'panel_abu'); f = v0 if s > 0 else v1; R.sapuv([(U(L - 9), 6.1), (U(L + .1), 6.1), (U(L + 4.1), 10.3), (U(L - 5), 10.3)], f - .1, f + .1, 'merah'); R.sapuv([(U(-.5), 10.2), (U(L + 5), 10.2), (U(L + 5), 10.5), (U(-.5), 10.9)], v0 - .5, v1 + .5, 'seng_atap')
            for x in range(4, L, 9): R.bal(U(x) - .3, U(x) + .3, (v0 + v1) / 2 - .3, (v0 + v1) / 2 + .3, -.8, 6.2, 'beton')
            R.rinci(lambda: [R.bal(*sorted((U(x), U(x) + .06)), f - .06, f + .06, 6.3, 10.1, 'besi_hitam') for x in range(2, L - 10, 3)])
    # pintu masuk jalan: kanopi bersirip putih
    R.bal(-20, 20, 13.7, 22.8, -.7, .1, 'granit'); W = Dinding(R, (20, 21), (-20, 21)); W.jendela(0, 5.4, 9, 3.6, 3.2, .4, 'panel_abu', bagi=(3, 2)); [R.bal(u - .3, u + .3, 21.6, 22.2, 0, 5.4, 'baja_tua') for u in (-18, -9, 0, 9, 18)]; R.bal(-21, 21, 13.6, 23, 5.4, 5.7, 'atap_putih')
    for k in range(4): R.bal(-21.4 - .1 * k, 21.4 + .1 * k, 22.9 + .1 * k, 23.15 + .1 * k, 5.3 + .42 * k, 5.52 + .42 * k, 'putih')
    for u in (-20, 20): R.bal(u - .15, u + .15, 13.6, 21, 0, 5.4, 'panel_abu')
    return R
def bnicity(): # rangka beton jangkung beratap di atas rel, balok biru, gedung kaca di ujung timur
    R = St(); u0, u1 = -92, 92
    for k in range(22): u = u0 + 2 + k * (u1 - u0 - 4) / 21; [R.bal(u - .55, u + .55, v - .75, v + .75, -.8, 12.4, 'beton') for v in (-11.4, 11.4)]; R.bal(u - .3, u + .3, -11.4, 11.4, 11.5, 12.4, 'beton')
    for v in (-12.2, 12.2): R.bal(u0 - .5, u1 + .5, v - .35, v + .35, 12.0, 13.5, 'biru_cat'); R.bal(u0 - .5, u1 + .5, v - .45, v + .45, 13.5, 13.75, 'putih')
    for u in (u0 - .3, u1 + .3): R.bal(u - .35, u + .35, -12.4, 12.4, 12.0, 13.5, 'biru_cat')
    R.sapu([(-12.9, 13.7), (0, 15.6), (12.9, 13.7), (12.9, 13.55), (0, 15.45), (-12.9, 13.55)], u0 - 1.5, u1 + 1.5, 'seng_atap'); R.bal(u0 + 6, u1 - 6, -1.6, 1.6, 15.4, 16.1, 'kaca_susu')
    for k in range(22): u = u0 + 2 + k * (u1 - u0 - 4) / 21; kuda(R, u, [(-11.6, 13.45), (-7.6, 14.05), (-3.8, 14.6), (0, 15.2), (3.8, 14.6), (7.6, 14.05), (11.6, 13.45)], .09, 'hijau_pucat', 1.0)
    # lantai atas berkaca di sisi jalan dan gedung ujung
    R.bal(20, 86, 9.0, 11.0, 7.3, 7.8, 'beton'); W = Dinding(R, (86, 11.0), (20, 11.0)); W.jendela(0, 6.6, 12, 4.6, 4.6, .6, 'putih', bagi=(4, 3)); W.jendela(6.6, 11.5, 12, 4.8, 3.2, 1.0, 'putih', bagi=(4, 2))
    R.bal(92, 116, -11, 13, -.8, .1, 'granit')
    for p, q in (((92.4, -10.5), (115, -10.5)), ((115, -10.5), (115, 12.5)), ((115, 12.5), (92.4, 12.5)), ((92.4, 12.5), (92.4, -10.5))):
        W = Dinding(R, p, q)
        if p[0] == q[0]: W.b(0, W.L, -.3, 0, 7.4, 14, 'putih'); W.b(1, W.L - 1, 0, .05, 8.6, 12.8, 'kaca'); R.rinci(lambda: [W.b(1 + i * 1.5, 1.1 + i * 1.5, .05, .16, 8.6, 12.8, 'putih') for i in range(14)]); W.b(0, W.L, 0, .2, 7.3, 8.0, 'biru_cat') # rel lewat di bawahnya
        else: W.jendela(0, 7.4, 5, 3.9, 4.8, .8, 'putih', bagi=(3, 3)); W.jendela(7.4, 14, 5, 3.9, 3.8, 1.4, 'putih', bagi=(3, 2)); W.b(0, W.L, 0, .2, 7.3, 8.0, 'biru_cat')
    T = [(104.6, 6.6, -1), (104.6, -5.0, -1)]; [R.bal(*q, 7.4, 7.9, 'beton') for q in lubang_petak(92.4, 115, -10.5, 12.5, lubang_tangga(T))]; aula_krl(R, 92.9, 114.7, -10.2, 12.2, 7.9, 12.9, (107, 130), T, 5, 1, (-.3, 0, .3), ubin='ubin_putih', tepi=False, gantung=1.0)
    bangku_tunggu(R, 112, -4, 7.92, 1, 5); bangku_tunggu(R, 112, 5, 7.92, 1, 4)
    dinding_isi(R, 93, 115, 12.15, -1, 7.92, [(111, 'loket', 5), (97, 'iklan', 3.4), (101.5, 'bangku', 5)]); dinding_isi(R, 93, 115, -10.15, 1, 7.92, [(96.5, 'kopi', 3.6), (102, 'jadwal', 2.4), (109.8, 'mesin', 3), (113, 'peta', 1.8)])
    for u in range(94, 115, 3): # rangka ruang jingga
        A = [(v, 14 + 2.45 * math.sqrt(max(0, 1 - ((v - 1) / 11.5) ** 2)) - .1) for v in [-9.6 + 2.65 * i for i in range(9)]]; R.pipa([(u, *q) for q in A], .06, 'jingga_cat'); B = [((A[i][0] + A[i + 1][0]) / 2, min(A[i][1], A[i + 1][1]) - .75) for i in range(8)]; R.pipa([(u + 1.5, *q) for q in B], .06, 'jingga_cat'); R.rinci(lambda: [R.balok((u + e, *A[i + z]), (u + 1.5, *B[i]), .035, 'jingga_cat', 5) for i in range(8) for z in (0, 1) for e in (0, 3) if u + e < 115])
    # aula bawah di balik kaca sisi jalan
    R.bal(92.6, 114.8, -10.2, 12.2, .1, .12, 'ubin_putih'); gerbang_krl(R, 100, 9.6, .12, 4, 1); [lampu_lajur(R, (95, v), (113, v), 7.2) for v in (-8, 10.5)]; dinding_isi(R, 93, 115, -10.15, 1, .12, [(99, 'toko', 5), (107, 'roti', 4)])
    langit_bawah(R, u0, u1, -12, 12, 11.45, (-6.2, 6.4), T); R.sapu(pelat(busur(1, 14, 13.4, 2.9, 176, 4, 14), .25), 91, 117, 'atap_putih', True); [R.sapu([(-10.5, 14), *busur(1, 14, 11.5, 2.5, 176, 4, 10), (12.5, 14)], u - .1, u + .1, 'putih') for u in (92.6, 114.8)]
    return R
def duri(): # aula dua lantai beratap lengkung kembar di atas rel; blok samping sampai tanah
    R = St(); H = 7.4; u0, u1 = -24, 22.5; T = [(6, -17.2, -1), (6, 6.0, -1)]
    for u in (-23.4, -12, 0, 11, 22): [R.bal(u - .4, u + .4, v - .4, v + .4, -.8, H, 'abu_tua') for v in (-25.4, -17.6, -4.4, 17.4)]; balok_aula(R, T, u - .35, u + .35, -26, 32, H - .8, H, 'beton')
    [R.bal(*q, H, H + .5, 'beton') for q in lubang_petak(u0, u1, -26, 32, lubang_tangga(T))]; aula_krl(R, u0 + .4, u1 - .4, -25.6, 31.6, H + .5, 13.2, (9, 40), T, 8, 1, (-.36, -.12, .12, .36), kolom=[(u, v) for u in (-12, 10) for v in (-9, 17)], gantung=1.2); langit_bawah(R, u0, u1, -26, 32, H - .8, (-17, -4, 6, 17), T)
    for p, q in (((u0, -26), (u1, -26)), ((u1, -26), (u1, 32)), ((u1, 32), (u0, 32)), ((u0, 32), (u0, -26))): W = Dinding(R, p, q); n = round(W.L / 5.8); W.jendela(H, 13, n, 4.4, 2.6, 1.4, 'putih', bagi=(4, 2), pilar='abu_tua'); W.b(0, W.L, 0, .22, H - .7, H + .5, 'abu_tua')
    for p, q in (((u1, 17.8), (u1, 31.6)), ((u1, 31.6), (u0, 31.6)), ((u0, 31.6), (u0, 17.8)), ((u0, 17.8), (u1, 17.8))): W = Dinding(R, p, q); W.jendela(0, H - .6, round(W.L / 5.2), 3.8, 4.4, .5, 'putih', bagi=(3, 3), pilar='abu_tua')
    R.bal(u0 - 1, u1 + 1, 17, 33, -.8, .1, 'granit')
    for a, b in ((u0 - 1.6, -1.2), (.2, u1 + 1.6)): c = (a + b) / 2; r = (b - a) / 2; R.sapuv(pelat(busur(c, 13, r, 3.1, 172, 8, 14), .26), -28, 35, 'seng_v', True); [R.sapuv([(c - r + .6, 13), *busur(c, 13, r - .6, 2.75, 172, 8, 12), (c + r - .6, 13)], v - .1, v + .1, 'putih') for v in (-25.8, 31.8)]; R.rinci(lambda: [R.pipa([(x, v, h - .3) for x, h in busur(c, 13, r, 3.1, 172, 8, 10)], .1, 'abu_tua') for v in (-27, 34)])
    R.sapuv([(-24, 5.2), (22.5, 5.2), (22.5, 5.0), (-24, 5.0)], 32, 35.4, 'atap_putih'); [R.tiang(u, 35, -.5, 5, .16, 'abu_tua', 8) for u in (-22, -11, 0, 11, 21)]
    for p, q in (((-36, 8.2), (-24.2, 8.2)), ((-24.2, 28.8), (-36, 28.8)), ((-36, 28.8), (-36, 8.2))): W = Dinding(R, p, q); W.jendela(0, 4.6, round(W.L / 4), 2.6, 2.2, 1.2, 'putih', bagi=(3, 2)); W.jendela(4.6, 9, round(W.L / 4), 2.6, 1.8, 1.4, 'putih', bagi=(3, 2)); W.b(0, W.L, -.3, .6, 9, 9.4, 'abu_tua')
    R.bal(-36, -24, 8, 29, 8.9, 9.2, 'beton')
    return R
def angke(): # dua sayap ruko berkeramik kuning-biru, pintu putih berbalkon di tengah; muka di v = +17,8
    R = St(); R.bal(-83, 84, 4.2, 20.5, -.7, .1, 'granit')
    for u0, u1 in ((-82.3, -6.2), (6.6, 83)):
        W = Dinding(R, (u1, 17.8), (u0, 17.8)); n = round(W.L / 4.75); W.jendela(4, 7.6, n, 2.9, 1.7, 1.0, 'krem', bagi=(3, 2)); g = W.L / n; W.b(0, W.L, -.1, .9, 3.75, 4.0, 'beton')
        for i in range(n): m = 'kuning' if i % 2 else 'biru'; W.b(g * i, g * i + .45, -.35, .05, 0, 3.8, m); W.b(g * (i + 1) - .45, g * (i + 1), -.35, .05, 0, 3.8, m); W.b(g * i + .45, g * (i + 1) - .45, -.35, .03, 0, 1.1, m); W.b(g * i + .45, g * (i + 1) - .45, -.3, -.22, 1.1, 3.1, 'kaca' if i % 3 else 'kisi'); W.b(g * i + .45, g * (i + 1) - .45, -.35, .03, 3.1, 3.8, 'kuning')
        W = Dinding(R, (u0, 4.6), (u1, 4.6)); W.jendela(0, 7.6, n, 2.4, 3.6, 1.4, 'krem', bagi=(2, 3)); [Dinding(R, p, q).b(0, 13.2, -.3, 0, 0, 7.6, 'krem') for p, q in (((u1, 4.6), (u1, 17.8)), ((u0, 17.8), (u0, 4.6)))]
        R.sapu([(3.6, 7.6), (11.2, 9.9), (18.9, 7.6), (18.9, 7.45), (11.2, 9.72), (3.6, 7.45)], u0 - .6, u1 + .6, 'seng_atap'); [R.sapu([(4.6, 7.6), (11.2, 9.7), (17.8, 7.6)], u - .15, u + .15, 'krem') for u in (u0 + .15, u1 - .15)]
    W = Dinding(R, (6.8, 19.2), (-6.4, 19.2)); W.jendela(0, 4.2, 5, 1.9, 2.9, .1, 'putih', bagi=(2, 2)); W.b(-.4, W.L + .4, -1.6, .5, 4.2, 6.2, 'putih'); W.b(-.5, W.L + .5, .2, .6, 6.2, 6.4, 'putih'); W.b(-.5, W.L + .5, .2, .6, 7.2, 7.4, 'putih'); [W.b(k * .5 - .3, k * .5 - .12, .3, .5, 6.4, 7.2, 'putih') for k in range(28)]; [W.b(x - .2, x + .2, .1, .7, 6.2, 7.7, 'putih') for x in (-.3, 6.6, 13.5)]
    W.b(0, W.L, -5.4, -5.1, 6.2, 10.2, 'plester'); W.b(2, W.L - 2, -5.12, -5.04, 7, 9.2, 'kaca'); [R.bal(u - .15, u + .15, 4.6, 19.2, 0, 6.2, 'putih') for u in (-6.3, 6.7)]; R.bal(-6.4, 6.8, 4.6, 19, 6.0, 6.3, 'beton')
    R.sapu([(20.8, 11.4), (8, 10.4), (8, 10.25), (20.8, 11.25)], -8, 8.4, 'seng_hitam'); [R.balok((u, 19.0, 6.3), (u, 19.0, 11.2), .08, 'baja_tua', 6) for u in (-6, 0, 6.4)]; R.rinci(lambda: [R.balok((u, 8.4, 10.1), (u, 20.6, 11.1), .06, 'baja_tua', 5) for u in range(-7, 9, 2)]); [R.bal(-5.6, 6, 20.4 + .32 * k, 20.75 + .32 * k, -.6, .1 - .15 * (k + 1), 'granit') for k in range(3)]
    return R
def bandan(): # jembatan penyeberangan beratap merah di atas peron, rumah stasiun rendah
    R = St(); H = 7.4; a, b = -36, -31.4
    R.bal(a, b, -36, -8, H, H + .35, 'beton'); [R.tiang(u, v, -.8, H, .24, 'biru_cat', 10) for u in (a + .4, b - .4) for v in (-35, -17.6, -9)]
    for s, u in ((-1, a), (1, b)): R.bal(u - .06, u + .06, -36, -8, H + .35, H + 1.4, 'biru_cat'); R.bal(u + s * .5 - .1, u + s * .5 + .1, -37, -7, H + 3.0, H + 3.75, 'merah_tua'); [R.tiang(u, v, H, H + 3.2, .08, 'biru_cat', 8) for v in range(-35, -7, 4)]
    R.sapuv([(a - .6, H + 3.4), ((a + b) / 2, H + 4.2), (b + .6, H + 3.4), (b + .6, H + 3.28), ((a + b) / 2, H + 4.08), (a - .6, H + 3.28)], -37, -7, 'seng_v'); [R.bal(a - .6, b + .6, v - .08, v + .08, H + 3.0, H + 3.7, 'merah_tua') for v in (-37, -7)]
    for v0, v1, h in ((-19.4, -16.4, 1.1), (-36, -33, 0), (-11, -8, 0)): # tangga turun ke peron dan halaman
        tangga(R, b, H + .3, v0, v1, H + .3 - h, 36, 1, 'beton', .32); e = b + 36 * .32; R.sapuv([(b, H + 3.4), (e, h + 3.2), (e, h + 3.0), (b, H + 3.2)], v0 - .3, v1 + .3, 'seng_atap'); [R.sapuv([(b, H + 2.9), (e, h + 2.7), (e, h + 3.3), (b, H + 3.5)], v - .06, v + .06, 'merah_tua') for v in (v0 - .3, v1 + .3)]; [R.sapuv([(b, H + .2), (e, h - .1), (e, h + 1.0), (b, H + 1.35)], v - .05, v + .05, 'biru_cat') for v in (v0, v1)]; [R.tiang(b + 36 * .32 * t, v, 0, H + 3.2 - (H - h) * t, .08, 'biru_cat', 8) for t in (.33, .66, 1) for v in (v0, v1)]
    R.bal(-13.2, 4, -13.4, 9.6, -.7, .12, 'granit')
    for p, q in (((-12.6, -13), (3.4, -13)), ((3.4, -13), (3.4, 9.2)), ((3.4, 9.2), (-12.6, 9.2)), ((-12.6, 9.2), (-12.6, -13))): W = Dinding(R, p, q); W.jendela(0, 4.4, round(W.L / 4), 2.4, 2.4, 1.0, 'plester', bagi=(2, 2)); W.b(0, W.L, 0, .08, 0, .8, 'biru_cat'); W.b(-.8, W.L + .8, .7, .85, 4.2, 4.9, 'merah_tua')
    R.limas(-13.4, 4.2, -13.8, 10, 4.9, 7.4, 8, 7, 'seng_v')
    return R
M = dict(lrt_turun_setiabudi=lambda: lrt_turun(.2), lrt_turun_rasunasaid=lambda: lrt_turun(1.52), lrt_turun_kuningan=lambda: lrt_turun(.61), mrt_aula=mrt_aula, mrt_aula_ujung=mrt_aula_ujung, kolom_aula=kolom_aula, aula_mesin=aula_mesin, aula_loket=aula_loket, aula_kopi=aula_kopi, aula_toko=aula_toko, aula_duduk=aula_duduk, aula_peta=aula_peta, mrt_gerbang=lambda: aula_gerbang(7.95, 'mrt_peron', 'mrt_keluar'), lrt_gerbang=lambda: aula_gerbang(7.4, 'lrt_peron', 'lrt_keluar'), mrt_gerbang_peron=lambda: gerbang_peron('mrt'), lrt_gerbang_peron=lambda: gerbang_peron('lrt'), mrt_daun=lambda: daun_peron('mrt'), lrt_daun=lambda: daun_peron('lrt'), mrt_isi=lambda: isi_peron('mrt'), lrt_isi=lambda: isi_peron('lrt'), krl_petak=krl_petak, krl_petak_lubang=lambda: krl_petak(True), lrt_aula_sisi=lrt_aula_sisi, lrt_aula_pintu=lambda: lrt_aula_sisi(True), mrt_sisi=mrt_sisi, mrt_pintu=lambda: mrt_sisi(True), tangga_petak=tangga_petak, tangga_tengah=tangga_tengah, tangga_atas=tangga_atas, tangga_dasar=tangga_dasar, krl_kaki=krl_kaki, krl_atap=krl_atap, krl_ujung=krl_ujung, krl_lobi=krl_lobi, gambir_atap=gambir_atap, lrt_petak=lrt_petak, lrt_ujung=lrt_ujung, lrt_aula=lrt_aula, lrt_aula_ujung=lrt_aula_ujung, lrt_aula_ujung_buka=lrt_aula_ujung_buka, lrt_jembatan=lrt_jembatan, lrt_jembatan_a=lrt_jembatan_a, lrt_jembatan_b=lrt_jembatan_b, lrt_tangga=lrt_tangga, mrt_petak=mrt_petak, kota=kota, tanahabang=tanahabang, tanahabang_lama=tanahabang_lama, palmerah=palmerah, sudirman=sudirman, bnicity=bnicity, duri=duri, angke=angke, bandan=bandan)
if __name__ != '__main__': pass # dipakai sebagai kumpulan alat oleh blender-kota.py
elif len(ARG) < 2: print('NAMA', *M)
else:
    utuh = ARG[1] in ('kota', 'tanahabang', 'tanahabang_lama', 'palmerah', 'sudirman', 'bnicity', 'duri', 'angke', 'bandan'); LANTAI = {'plafon': 1.35} | {m: 2.4 for m in ('ubin', 'ubin_putih', 'ubin_gelap', 'ubin_tua', 'kayu_bilah', 'logam_bilah', 'travertin')}
    ekspor(M[ARG[1]](), ARG[1], ARG[0], 5 if utuh else 2.7, 5, ('plester', 'putih', 'keramik', 'aksen', 'beton', 'granit', 'panel_abu', 'genteng', 'genteng_tua', 'krem', 'kisi_coklat', 'jingga', 'jingga_dalam', 'atap_putih', 'seng_v'), utuh, LANTAI, 8 if ARG[1] in ('krl_petak', 'krl_atap', 'lrt_petak', 'lrt_aula', 'lrt_aula_sisi', 'mrt_petak', 'mrt_sisi', 'mrt_aula') else 0)
