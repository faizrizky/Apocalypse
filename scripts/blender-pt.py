# Tanda pengenal gedung perusahaan di Jakarta: mahkota atap menara yang siluetnya khas, dan huruf timbul logo (disederhanakan) untuk dipasang di dinding. Daftar gedung, letak, dan foto acuan: kota/perusahaan.js dan CREDITS.md.
# Blender -b --factory-startup -P scripts/blender-pt.py -- <folder keluaran> <nama>   (nama: salah satu MAHKOTA, atau pt_tulisan)
# Mahkota: u, v, h dalam meter dari pusat denah OSM gedungnya di ketinggian atap; u = searah rusuk terpanjang denah, v = kanannya.
import importlib, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
S = importlib.import_module('blender-stasiun-luar'); globals().update({k: v for k, v in vars(S).items() if not k.startswith('__')})
import bpy, bmesh
TAU = math.tau
def bingkai(R, C, r=.16, m='putih', tegak=True): # batang di sepanjang cincin-cincin C dan di antara sudutnya
    for c in C: [R.balok(c[k], c[(k + 1) % len(c)], r, m, 6) for k in range(len(c))]
    if tegak: [R.balok(a, b, r, m, 6) for A, B in zip(C, C[1:]) for a, b in zip(A, B) if math.dist(a, b) > .3]
def parapet(R, P, tinggi, m, t=.45, rangka=True): # tirai atap mengikuti denah P, tepi atasnya setinggi tinggi(u, v)
    n = len(P)
    for k in range(n):
        (a, b), (c, d) = P[k], P[(k + 1) % n]; L = math.dist((a, b), (c, d)); nu, nv = (d - b) / L * t, -(c - a) / L * t; j = max(1, round(L / 4)); Q = [(a + (c - a) * i / j, b + (d - b) * i / j) for i in range(j + 1)]
        R.loft([[(u, v, -.02), (u - nu, v - nv, -1.2), (u - nu, v - nv, tinggi(u, v)), (u, v, tinggi(u, v))] for u, v in Q], m, True, True)
        if rangka: R.rinci(lambda: [R.balok((u - nu * 2, v - nv * 2, 0), (u - nu * 2, v - nv * 2, tinggi(u, v)), .13, 'baja', 5) for u, v in Q] + [R.balok((u - nu * 2, v - nv * 2, tinggi(u, v) * .92), (u - nu * 11, v - nv * 11, 0), .1, 'baja', 5) for u, v in Q[1:-1:2]])
        R.balok((a, b, tinggi(a, b)), (c, d, tinggi(c, d)), .22, 'putih', 6)
def ruang_mesin(R, u, v, w, d, h, m='panel_abu'): # ruang mesin lift dengan kisi udara, menara pendingin
    R.bal(u - w / 2, u + w / 2, v - d / 2, v + d / 2, -1.2, h, m); R.bal(u - w / 2 - .2, u + w / 2 + .2, v - d / 2 - .2, v + d / 2 + .2, h, h + .3, 'putih'); R.rinci(lambda: [R.bal(u + s * w / 2 - .06 * (s < 0), u + s * w / 2 + .06 * (s > 0), v - d * .3, v + d * .3, h * .3, h * .8, 'kisi') for s in (-1, 1)])
def pt_wisma46(): # pucuk pena: kaca biru membulat naik ke tepi melengkung (v-), sirip rangka baja putih, tiang di ujungnya
    R = St(); D = [(-20.6, .9), (-19.5, 4.5), (-18.4, 6.4), (-12.8, 9.3), (-.3, 15.2), (7, 17.4), (14.3, 19), (20.6, 19.9)]
    lebar = lambda v: next(a + (b - a) * (v - p) / (q - p) for (p, a), (q, b) in zip(D, D[1:]) if v <= q + 1e-6); atas = lambda v: 15 * math.sqrt(max(0, 1 - ((v + 20.6) / 41.2) ** 2)); VV = [-20.6 + 41.2 * (1 - math.cos(k / 22 * math.pi / 2)) if k else -20.6 for k in range(23)]
    R.loft([[(-lebar(v), v, 0), (lebar(v), v, 0), (lebar(v), v, max(.05, atas(v))), (-lebar(v), v, max(.05, atas(v)))] for v in VV], 'kaca_biru', True, True); R.rinci(lambda: [R.balok((-lebar(v), v, atas(v) + .05), (lebar(v), v, atas(v) + .05), .09, 'putih', 5) for v in VV[2:-1:2]])
    T = [k / 16 for k in range(17)]; V_ = lambda t: 15 - 35.5 * t; puncak = lambda t: atas(V_(t)) + .6 + 18.5 * t ** 2.3; tengah = lambda t: atas(V_(t)) + (puncak(t) - atas(V_(t))) * .42; W = lambda t: 7.2 * (1 - t) ** .7 + .35
    for s in (-1, 1):
        R.loft([[(s * W(t), V_(t), tengah(t)), (s * W(t) + s * .25, V_(t), tengah(t)), (s * W(t) + s * .25, V_(t), puncak(t)), (s * W(t), V_(t), puncak(t))] for t in T], 'panel_abu', True, True)
        [R.balok((s * W(a), V_(a), f(a)), (s * W(b), V_(b), f(b)), .22, 'putih', 6) for f in (puncak, tengah, lambda t: atas(V_(t)) + .1) for a, b in zip(T, T[1:])]; [R.balok((s * W(t), V_(t), atas(V_(t))), (s * W(t), V_(t), tengah(t)), .14, 'putih', 5) for t in T[2:]]; [R.balok((s * W(a), V_(a), atas(V_(a))), (s * W(b), V_(b), tengah(b)), .12, 'putih', 5) for a, b in zip(T[2:], T[3:])]
    R.rinci(lambda: [R.balok((-W(t), V_(t), puncak(t)), (W(t), V_(t), puncak(t)), .12, 'putih', 5) for t in T]); R.putar([(.55, 30), (.5, 36), (.3, 36.3), (.26, 43), (.12, 43.2), (.08, 49), (0, 49.1)], 'baja', 12, 0, -20.4); [R.putar([(.62, h), (.62, h + .25), (.3, h + .3)], 'baja', 12, 0, -20.4) for h in (32, 34.2, 38, 41)]; R.putar([(0, 49), (.2, 49.1), (.2, 49.4), (0, 49.5)], 'lampu_merah', 8, 0, -20.4); return R
def pt_bca(): # kubah kaca di belakang dinding tinggi, dua tiang antena
    R = St(); E = lambda r, h, n=40: [(8 + 25 * r * math.cos(k / n * TAU), 1 + 16.5 * r * math.sin(k / n * TAU), h) for k in range(n)]; N = [(math.cos(a), 17 * math.sin(a)) for a in [i / 9 * math.pi / 2 for i in range(9)]]
    R.loft([E(1, 0), E(1, 3)], 'putih'); R.loft([E(r, h + 3) for r, h in N], 'kaca_hijau', True, False, True); [bingkai(R, [E(r + .004, h + 3.05)], .11, 'putih') for r, h in N[1:8:2]]; R.rinci(lambda: [R.balok(E(N[i][0], N[i][1] + 3.05)[k], E(N[i + 1][0], N[i + 1][1] + 3.05)[k], .07, 'putih', 5) for i in range(8) for k in range(0, 40, 4)])
    ruang_mesin(R, -26, -6, 14, 18, 7)
    for u, h in ((-21, 32), (-17.5, 27)): R.putar([(.5, 7), (.42, h * .6), (.22, h * .61), (.14, h), (0, h + .1)], 'baja', 10, u, -4); R.rinci(lambda: [R.putar([(.75, a), (.75, a + .3), (.3, a + .35)], 'putih', 10, u, -4) for a in (12, 15, 18)]); R.putar([(0, h), (.2, h + .1), (.2, h + .4), (0, h + .5)], 'lampu_merah', 8, u, -4)
    return R
def pt_astra(): # tirai yang meninggi ke sudut lancip, landasan helikopter, garis cahaya di dua sudut sampai ke bawah
    R = St(); P = [(-26.8, -19.6), (-20.3, -19.9), (8.5, -17.8), (14.3, -14.8), (19.3, -10), (22, -4.7), (23.5, .9), (23.7, 5.7), (22.2, 11.3), (18.2, 17), (26.8, 19.9), (-6.1, 19.9), (-13.2, 16.8), (-19.2, 11.1), (-22.1, 4.1), (-22.4, -2.2), (-19.3, -11.7), (-15.1, -15.1)]
    parapet(R, P, lambda u, v: 2.6 + 7.5 * max(0, (u * .8 + v * .6) / 33) ** 1.5 + 7.5 * max(0, -(u * .8 + v * .6) / 33) ** 1.5, 'kaca_gelap'); R.putar([(4, -1.2), (4, 4.2), (11.2, 6), (11.2, 6.5)], 'panel_abu', 40, 0, 0, False); R.putar([(9.2, 6.52), (9.2, 6.54), (8.6, 6.54), (8.6, 6.52)], 'kuning_cat', 40, 0, 0, False, False); [R.bal(a - .45, a + .45, -3, 3, 6.5, 6.53, 'putih') for a in (-1.9, 1.9)]; R.bal(-1.9, 1.9, -.45, .45, 6.5, 6.53, 'putih')
    R.rinci(lambda: [R.putar([(0, 6.5), (.12, 6.5), (.12, 6.75), (0, 6.8)], 'lampu_hijau', 6, 10.8 * math.cos(k / 16 * TAU), 10.8 * math.sin(k / 16 * TAU)) for k in range(16)]); [R.balok((s * 27, s * 19.85, -215), (s * 27, s * 19.85, 10), .3, 'lampu_putih', 6) for s in (-1, 1)]; return R
def pt_sinarmas(): # lentera: kotak kaca menyala, delapan tiang, atap kisi yang menjorok
    R = St(); R.bal(-11.5, 11.5, -11, 11, 0, 13.5, 'kaca_susu'); bingkai(R, [[(a * 11.6, b * 11.1, h) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for h in (.1, 4.5, 9, 13.4)], .16, 'abu_tua')
    [R.bal(a * 15.4 - .9, a * 15.4 + .9, b * 14.2 - .9, b * 14.2 + .9, 0, 15, 'putih') for a in (-1, 1) for b in (-1, 1)]; [R.bal(a * 15.4 - .5, a * 15.4 + .5, b * 5 - .5, b * 5 + .5, 0, 15, 'putih') for a in (-1, 1) for b in (-1, 1)]
    for h in (15, 17.2): [R.bal(-21.5, 21.5, v - .35, v + .35, h, h + .7, 'putih') for v in (-20.8, -14.2, -7.1, 0, 7.1, 14.2, 20.8)]; [R.bal(u - .35, u + .35, -20.8, 20.8, h, h + .7, 'putih') for u in (-21.2, -15.4, -7.7, 0, 7.7, 15.4, 21.2)]
    R.bal(-21, 21, -20.5, 20.5, 16.2, 16.5, 'kaca_susu'); R.rinci(lambda: [R.bal(u - .8, u + .8, v - .8, v + .8, 14.9, 15, 'lampu_putih') for u in (-11.5, 0, 11.5) for v in (-10.6, 0, 10.6)]); return R
def pt_telkom(): # empat sudut meninggi seperti kelopak, di antaranya cekung; lampu merah di tepinya
    R = St(); P = [(23, -14.4), (24.5, 17.6), (17.7, 23.5), (-13.2, 24), (-22.1, 16.3), (-24.5, -16), (-19.4, -24), (14.6, -24)]; f = lambda u, v: 3.2 + 12 * (min(abs(u), 22) / 22 * min(abs(v), 22) / 22) ** 2.2; parapet(R, P, f, 'kaca_gelap')
    for k in range(8):
        (a, b), (c, d) = P[k], P[(k + 1) % 8]; L = math.dist(P[k], P[(k + 1) % 8]); n = round(L / 1.6); R.rinci(lambda: [R.balok((a + (c - a) * i / n + (d - b) / L * .2, b + (d - b) * i / n - (c - a) / L * .2, -3), (a + (c - a) * i / n + (d - b) / L * .2, b + (d - b) * i / n - (c - a) / L * .2, f(a + (c - a) * i / n, b + (d - b) * i / n)), .12, 'putih', 4) for i in range(n + 1)])
    [R.putar([(0, f(u, v)), (.35, f(u, v) + .1), (.35, f(u, v) + .8), (0, f(u, v) + .9)], 'lampu_merah', 8, u, v) for u, v in P[1::2]]; ruang_mesin(R, 0, 0, 20, 17, 6); return R
def pt_mandiri(): # tiga tingkat kaca biru segi delapan, tiap tingkat bertudung miring dan berangka putih
    R = St(); O = lambda r, h: [(r * a, r * b, h) for a, b in ((-.62, -1), (.62, -1), (1, -.62), (1, .62), (.62, 1), (-.62, 1), (-1, .62), (-1, -.62))]
    for r0, r1, h0, h1 in ((19, 15.5, 0, 5.2), (15.5, 11.5, 5.2, 9.8), (11.5, 7, 9.8, 14.4)): C = [O(r0, h0), O(r0, h0 + 2.6), O(r1, h1)]; R.loft(C, 'kaca_biru'); bingkai(R, C, .2); R.rinci(lambda: [R.balok(tuple(a + (b - a) * t for a, b in zip(C[1][k], C[1][(k + 1) % 8])), tuple(a + (b - a) * t for a, b in zip(C[2][k], C[2][(k + 1) % 8])), .1, 'putih', 5) for k in range(8) for t in (.33, .67)])
    R.putar([(.3, 14.4), (.2, 21), (0, 21.1)], 'baja', 8); return R
def pt_bri(): # tabung kaca bercincin di atas gedung kedua
    R = St(); n = 40; R.putar([(16.5, 0), (16.5, 6.2)], 'kaca_hijau', n, 0, 0, False); R.putar([(19, 6.2), (19.4, 6.4), (19.4, 7.6), (19, 7.8), (15, 7.8)], 'panel_abu', n, 0, 0, False); R.putar([(18.6, 0), (18.6, .9), (18, .9)], 'putih', n, 0, 0, False); [R.balok((18.2 * math.cos(k / 20 * TAU), 18.2 * math.sin(k / 20 * TAU), 0), (18.2 * math.cos(k / 20 * TAU), 18.2 * math.sin(k / 20 * TAU), 6.3), .28, 'putih', 8) for k in range(20)]
    R.putar([(9, 7.8), (9, 10.4), (8.4, 10.7)], 'panel_abu', 24, 0, 0, False); R.rinci(lambda: [R.balok((a, b, 10.6), (a, b, h), .12, 'baja', 6) for a, b, h in ((-4, 2, 19), (3, -3, 16), (0, 5, 15))]); return R
def pt_bei(): # puncak batu krem berundak, sirip tegak berjarum baja di sudut dan tengah sisinya
    R = St(); [R.bal(-a, a, -a, a, h0, h1, 'granit_krem') for a, h0, h1 in ((10.5, 0, 4), (7.6, 4, 8), (4.6, 8, 11.5))]; [R.bal(-a - .25, a + .25, -a - .25, a + .25, h - .5, h, 'baja') for a, h in ((10.5, 4), (7.6, 8), (4.6, 11.5))]
    for a, b, k in [(x, y, 1) for x in (-11.8, 11.8) for y in (-11.8, 11.8)] + [(0, y, .8) for y in (-12.6, 12.6)] + [(x, 0, .8) for x in (-12.6, 12.6)]: R.loft([[(a + s * r, b + t * r, h * k) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for r, h in ((1.15, -6), (1.15, 5), (.8, 8.5), (.35, 10))], 'granit_krem'); R.putar([(.18, 9.8 * k), (.1, 15 * k), (0, 15.2 * k)], 'baja', 8, a, b)
    R.putar([(.4, 11.5), (.2, 20), (0, 20.1)], 'baja', 8); return R
def pt_autograph(): # tirai kaca beratap miring: bidang puncaknya satu lempeng miring
    R = St(); P = [(-26.4, -25.5), (26.1, -25.5), (26.4, 25.3), (-26.1, 25.5)]; parapet(R, P, lambda u, v: 9 + .16 * u + .11 * v, 'kaca_muda', .5); [R.bal(-26.2, 26.2, v - .5, v + .5, -1.2, 5 + .11 * v, 'kaca_muda') for v in (-8.5, 8.5)]; ruang_mesin(R, 0, 0, 22, 12, 5); R.putar([(.4, 5), (.25, 22), (0, 22.2)], 'baja', 10, -6, 0); return R
def pt_luminary():
    R = St(); P = [(-27.7, -25.7), (27.7, -25.7), (27.7, 6.8), (18.6, 6.6), (6.3, 25.7), (-27.7, 25.4)]; parapet(R, P, lambda u, v: 7 - .13 * u - .05 * v, 'kaca_muda', .5); ruang_mesin(R, -6, -4, 20, 14, 5)
    R.bal(27.4, 36, -18, -4, -36, -27, 'kaca_gelap'); bingkai(R, [[(a, b, h) for a, b in ((27.6, -18), (36, -18), (36, -4), (27.6, -4))] for h in (-36, -31.5, -27)], .25); return R # kotak pandang yang menjorok
MAHKOTA = {k: v for k, v in list(globals().items()) if k.startswith('pt_')}

# ---- huruf dan logo (disederhanakan). Tinggi huruf besar = 1; ditulis dari kiri; ('t', teks, huruf, warna[, ukuran, naik]) atau ('p', poligon, warna[, maju]) relatif ke pena, lalu ('j', jarak)
HV = '/System/Library/Fonts/Supplemental/'; AB, AK, AR, AI, AN, GB, TB = 'Arial Bold', 'Arial Black', 'Arial Rounded Bold', 'Arial Bold Italic', 'Arial Narrow Bold', 'Georgia Bold', 'Trebuchet MS Bold'
bulat = lambda x, y, r, n=22, r2=None: [(x + r * math.cos(k / n * TAU), y + (r2 or r) * math.sin(k / n * TAU)) for k in range(n)]; pita = lambda f, g, n=12: [f(k / n) for k in range(n + 1)] + [g(1 - k / n) for k in range(n + 1)]
P_, BM, BT = '#f6f8fa', '#e02028', '#0c55b0'
gelombang = [('p', pita(lambda t: (2.1 + 1.9 * t, 1.12 + .26 * math.sin(t * TAU * 1.0) + .22 * t), lambda t: (2.1 + 1.9 * t, .98 + .2 * math.sin(t * TAU * 1.0 - .2) + .22 * t)), '#f7b718')]
TULISAN = {
 'bca': [('p', bulat(.5, .5, .5), P_), ('p', bulat(.5, .5, .4), BT, .03), *[('p', bulat(.5 + .17 * math.cos(a), .52 + .17 * math.sin(a), .13, 12), P_, .05) for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)], ('j', 1.2), ('t', 'BCA', AI, P_, 1.12)],
 'astra': [('p', [(0, 1.12), (.03, .36), (.42, .7), (1.5, .98), (.62, 1.0)], P_), ('j', .75), ('t', 'ASTRA', AB, P_, .86, -.1)], 'bni': [('p', [(0, 0), (.98, 0), (.98, 1), (0, 1)], '#f0641e'), ('t', '46', AB, P_, .62, .19, .04), ('j', 1.22), ('t', 'BNI', AK, '#0b8d99')],
 'bri': [('p', [(.12, 0), (.92, 0), (1.04, .12), (1.04, .88), (.92, 1), (.12, 1), (0, .88), (0, .12)], BT), ('p', [(.22, .2), (.62, .2), (.82, .36), (.7, .52), (.8, .66), (.6, .8), (.22, .8)], P_, .04), ('j', 1.25), ('t', 'BRI', AB, P_)],
 'mandiri': [('t', 'mandiri', AB, P_, 1), *gelombang], 'telkom': [('p', bulat(.6, .5, .62), BM), ('p', bulat(.68, .42, .34), P_, .04), ('p', bulat(.6, .52, .24), '#9aa1a8', .07), ('j', 1.45), ('t', 'Telkom', AB, BM), ('j', .25), ('t', 'Indonesia', AN, P_, .8)],
 'telkom_logo': [('p', bulat(.6, .5, .62), BM), ('p', bulat(.68, .42, .34), P_, .04), ('p', bulat(.6, .52, .24), '#9aa1a8', .07)],
 'telkomsel': [('p', bulat(.6, .5, .6, 6), BM), ('p', bulat(.6, .5, .3, 6), P_, .04), ('j', 1.4), ('t', 'TELKOMSEL', AB, BM)], 'pertamina': [('p', [(0, .42), (.34, .42), (.6, 1.0), (.26, 1.0)], BT), ('p', [(.42, .42), (1.0, .42), (1.22, .92), (.64, .92)], BM), ('p', [(.14, 0), (.76, 0), (.92, .34), (.3, .34)], '#a9c52f'), ('j', 1.45), ('t', 'PERTAMINA', AB, BT, .8, .1)],
 'indosat': [('p', bulat(.5, .5, .52), '#ffd400'), ('p', bulat(.5, .5, .2), BM, .04), ('j', 1.25), ('t', 'indosat', AR, '#ffd400', 1.1)], 'sinarmas': [('t', 'sinarmas', AB, BM), ('j', .4), ('t', 'MSIG', AB, P_)], 'sml': [('t', 'sinarmas', AB, BM), ('j', .3), ('t', 'land', AB, P_)],
 'indofood': [('p', bulat(2.72, .5, 3.05, 40, .92), P_, -.03), ('t', 'Indofood', AI, BM)], 'tokopedia': [('p', bulat(.5, .46, .5), '#3fb24d'), ('p', bulat(.33, .52, .17, 14), P_, .04), ('p', bulat(.67, .52, .17, 14), P_, .04), ('p', bulat(.33, .52, .07, 10), '#15181b', .07), ('p', bulat(.67, .52, .07, 10), '#15181b', .07), ('j', 1.2), ('t', 'tokopedia', AR, '#4cc45b')],
 'xl': [('t', 'XL', AK, P_, 1.15), ('j', .2), ('t', 'axiata', AB, '#36c5e8', .75)], 'sctv': [('t', 'SCTV', AK, P_), ('p', bulat(3.55, .5, .32, 18), '#f0962e', .02)], 'mnc': [('p', bulat(.5, .5, .5), BT), ('p', bulat(.62, .5, .28), P_, .04), ('j', 1.2), ('t', 'MNC', AK, P_)], 'tempo': [('t', 'TEMPO SCAN', AB, P_)],
 'prudential': [('t', 'PRUDENTIAL', AB, BM)], 'aia': [('p', [(0, 0), (.5, 1), (1, 0), (.72, 0), (.5, .5), (.28, 0)], BM), ('j', 1.2), ('t', 'AIA', AB, BM)], 'axa': [('p', [(0, 0), (1, 0), (1, 1), (0, 1)], '#1530a5'), ('p', [(.5, 0), (.64, 0), (1, 1), (.86, 1)], BM, .04), ('j', 1.2), ('t', 'AXA', AK, P_)],
 'dbs': [('p', [(.0, .0), (.5, .3), (1, 0), (.7, .5), (1, 1), (.5, .7), (0, 1), (.3, .5)], BM), ('j', 1.2), ('t', 'DBS', AB, P_)], 'uob': [*[('p', [(.0 + k * .3, 0), (.18 + k * .3, 0), (.18 + k * .3, 1), (0 + k * .3, 1)], BM) for k in (0, 1, 2)], ('p', [(0, .42), (.78, .42), (.78, .58), (0, .58)], BM, .02), ('j', 1.1), ('t', 'UOB', AB, P_)], 'smbc': [('t', 'SMBC', AB, '#9fd32a'), ('j', .3), ('t', 'INDONESIA', AN, P_, .7)],
 'sequis': [('t', 'Sequis', GB, P_)], 'muamalat': [('t', 'Bank Muamalat', AB, '#c79be0')], 'danamon': [('p', pita(lambda t: (t * 1.1, .5 + .5 * math.sin(t * math.pi)), lambda t: (t * 1.1, .2 + .45 * math.sin(t * math.pi))), '#f08c1e'), ('j', 1.25), ('t', 'Danamon', AB, '#f59a2c')], 'ocbc': [('p', bulat(.5, .5, .5), BM), ('p', [(.2, .42), (.7, .42), (.8, .58), (.3, .58)], P_, .04), ('j', 1.2), ('t', 'OCBC', AB, BM)],
 'panin': [('p', [(0, 0), (.9, 0), (.9, 1), (0, 1)], '#1b5fc2'), ('p', [(.2, .15), (.42, .15), (.42, .85), (.2, .85)], P_, .04), ('p', [(.5, .45), (.74, .45), (.74, .85), (.5, .85)], P_, .04), ('j', 1.15), ('t', 'PaninBank', AB, P_)], 'artha': [('t', 'ARTHA GRAHA', AB, '#e8bf5a')], 'btn': [('t', 'BTN', AK, '#2f7fe0'), ('p', [(3.0, 0), (3.5, 0), (3.95, 1), (3.45, 1)], '#f08c1e')],
 'mega': [('p', [(0, 0), (.36, 0), (.36, .55), (.62, .2), (.88, .55), (.88, 0), (1.24, 0), (1.24, 1), (.95, 1), (.62, .55), (.29, 1), (0, 1)], '#f7a51c'), ('j', 1.5), ('t', 'BANK MEGA', AB, '#f7a51c')], 'krakatau': [('t', 'KRAKATAU STEEL', AB, BM)], 'kompas': [('t', 'KOMPAS', TB, '#3f9be8'), ('j', .3), ('t', 'GRAMEDIA', TB, P_, .8)], 'pupuk': [('t', 'PUPUK INDONESIA', AB, '#f0a01e')],
 'bpjs': [('p', [(.5, 0), (1, .3), (1, .8), (.5, 1), (0, .8), (0, .3)], '#1f9a4c'), ('j', 1.2), ('t', 'BPJS Ketenagakerjaan', AB, '#2fb35d')], 'pln': [('p', [(0, 0), (.86, 0), (.86, 1), (0, 1)], '#ffe100'), ('p', [(.52, .95), (.2, .48), (.42, .48), (.3, .05), (.66, .58), (.44, .58)], BM, .04), ('j', 1.1), ('t', 'PLN', AB, '#29a7d8'), ('j', .25), ('t', 'Indonesia Power', AN, P_, .75)],
 'gkbi': [('t', 'GKBI', GB, '#8a5a24')], 'kadin': [('t', 'KADIN', AB, '#1c4fa0')], 'sampoerna': [('t', 'SAMPOERNA STRATEGIC', GB, '#7a4e1c')], 'gama': [('t', 'GAMA TOWER', AB, P_)], 'idx': [('p', bulat(.62, .5, .62), '#a81622'), *[('p', pita(lambda t, y=y: (.14 + .96 * t, y + .12 * math.sin(t * math.pi)), lambda t, y=y: (.14 + .96 * t, y - .07 + .12 * math.sin(t * math.pi))), P_, .04) for y in (.18, .42, .66)], ('j', 1.5), ('t', 'IDX', AK, BM), ('j', .3), ('t', 'Bursa Efek Indonesia', AN, '#2b2f36', .72)],
 'energy': [('t', 'THE ENERGY', AB, P_)], 'lion': [('t', 'Lion', AI, BM, 1.1), ('j', .15), ('t', 'Air', AI, BM, 1.1)], 'anz': [('t', 'ANZ', AB, '#39a0e0')], 'kai': [('t', 'K', AI, '#3b3fa6', 1.2), ('t', 'A', AI, '#f0702a', 1.2), ('t', 'I', AI, '#3b3fa6', 1.2)], 'maybank': [('p', [(-.15, -.2), (3.75, -.2), (3.75, 1.2), (-.15, 1.2)], '#ffc72a', -.03), ('t', 'Maybank', AB, '#1c1d1f', .82, .08)], 'sarinah': [('t', 'SARINAH', AB, BM)], 'cimb': [('p', [(0, 0), (.95, 0), (.95, 1), (0, 1)], '#a3111d'), ('p', [(.2, .2), (.75, .5), (.2, .8)], P_, .04), ('j', 1.15), ('t', 'CIMB NIAGA', AB, BM)],
 'equity': [('t', 'EQUITY TOWER', AN, P_)], 'treasury': [('t', 'TREASURY TOWER', AN, P_)], 'wtc': [('t', 'WORLD TRADE CENTER', AN, P_)], 'pcp': [('t', 'PACIFIC CENTURY PLACE', AN, P_)], 'bumn': [('t', 'KEMENTERIAN BUMN', AN, BT)], 'intiland': [('t', 'INTILAND', AB, '#2b3036')], 'bi': [('t', 'BANK INDONESIA', TB, '#1f4f9a')], 'bukopin': [('t', 'KB', AK, '#ffbc1f'), ('j', .25), ('t', 'BANK', AB, '#3a3d42')], 'medco': [('t', 'SMESCO', AB, BM)], 'rni': [('t', 'ID FOOD', AK, '#2f8f4a')], 'rajawali': [('t', 'RAJAWALI PLACE', AN, P_)],
}
def tulisan(OUT):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    lin = lambda s: [((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in [int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]]; fon = {}; total = 0; TB_ = .16 # tebal huruf
    def bidang(teks, f): # jaring huruf bertinggi huruf besar 1, menghadap -y, lebar majunya
        if f not in fon: fon[f] = bpy.data.fonts.load(HV + f + '.ttf')
        def buat(s, tebal): cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.font = fon[f]; cu.resolution_u = 3; cu.extrude = tebal; o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return me
        H = max(v.co.y for v in buat('H', 0).vertices); k = 1 / H; me = buat(teks, TB_ / 2 / k); x0 = min(v.co.x for v in me.vertices); lebar = (max(v.co.x for v in me.vertices) - x0) * k; return [((v.co.x - x0) * k, (v.co.z * k - TB_ / 2), v.co.y * k) for v in me.vertices], [tuple(p.vertices) for p in me.polygons], lebar # z teks (tebal) menjadi sumbu keluar, 0 = muka depan
    jadi = []
    for nama, isi in TULISAN.items():
        V, F, C, x = [], [], [], 0; lebih = 0
        for q in isi:
            if q[0] == 'j': x += q[1]; continue
            if q[0] == 't': ti, uk, naik, maju = q[1], *((q[4:] + (1, 0, 0)[len(q[4:]):])); P, G, L = bidang(ti, q[2]); P = [(x + a * uk, -(t * uk + maju), b * uk + naik) for a, t, b in P]; lebar = L * uk + .1 if nama != 'bni' or ti != '46' else 0
            else:
                maju = q[3] if len(q) > 3 else 0; n = len(q[1]); A = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q[1], q[1][1:] + q[1][:1])); Q = q[1] if A > 0 else q[1][::-1]; P = [(x + a, -maju, b) for a, b in Q] + [(x + a, TB_, b) for a, b in Q]; G = [tuple(range(n))] + [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)]; lebar = 0
            if q[0] == 't' and nama == 'bni' and ti == '46': P = [(a + .12, b, c) for a, b, c in P]
            o = len(V); V += P; w = lin(q[3] if q[0] == 't' else q[2]); F += [tuple(i + o for i in g) for g in G]; C += [w] * len(G); x += lebar
        me = bpy.data.meshes.new(nama); me.from_pydata(V, [], F); me.update(); bm = bmesh.new(); bm.from_mesh(me); la = bm.loops.layers.float_color.new('Color'); hapus = []
        for f, w in zip(bm.faces, C):
            f.normal_update(); d = -f.normal.y
            if d < -.7: hapus.append(f); continue # punggung huruf menempel di dinding
            for l in f.loops: l[la] = (*w, 1.0) if d > .7 else (*[c * .45 for c in w], 0.0) # alfa: muka depan yang menyala
        bmesh.ops.delete(bm, geom=hapus, context='FACES'); bmesh.ops.triangulate(bm, faces=bm.faces[:]); x0, x1 = min(v.co.x for v in bm.verts), max(v.co.x for v in bm.verts); [setattr(v.co, 'x', v.co.x - (x0 + x1) / 2) for v in bm.verts]; bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('pt__' + nama, me); bpy.context.scene.collection.objects.link(o); me.color_attributes.active_color = me.color_attributes['Color']; me.materials.append(bpy.data.materials.new('m')); jadi.append(o); total += len(me.polygons); print('TULISAN', nama, len(me.polygons), round(x1 - x0, 2))
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in jadi]; bpy.ops.export_scene.gltf(filepath=f'{OUT}/pt_tulisan.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_yup=True); print('MONUMEN pt_tulisan segitiga', total)
if __name__ == '__main__':
    if len(ARG) < 2: print('NAMA', *MAHKOTA, 'pt_tulisan')
    elif ARG[1] == 'pt_tulisan': tulisan(ARG[0])
    else: ekspor(MAHKOTA[ARG[1]](), ARG[1], ARG[0], 6, 9, ('putih', 'panel_abu', 'granit_krem'), False)
