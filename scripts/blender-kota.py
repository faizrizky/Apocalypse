# Perabot dan bangunan jalan buatan sendiri (daftar foto acuan di CREDITS.md): tandu, kerucut, pintu ambulans, dan seterusnya.
# Blender -b --factory-startup -P scripts/blender-kota.py -- <folder keluaran> <nama>   (satu proses per model; tanpa nama = cetak daftar)
# Koordinat: u = ke depan (z di game), v = ke kanan (-x di game), h = tinggi, dalam meter. Alat dan nama bahan sama dengan blender-stasiun-luar.py; akhiran _d = rincian kecil (LOD).
import importlib, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
S = importlib.import_module('blender-stasiun-luar'); globals().update({k: v for k, v in vars(S).items() if not k.startswith('__')})

def tandu(): # tandu lipat: dua batang aluminium, kain jingga melendut, tiga sabuk, kaki pendek
    R = St(); n = 14
    for v in (-.27, .27):
        R.balok((-1.12, v, 0), (1.12, v, 0), .017, 'baja', 10); [R.balok((a * .9, v, 0), (a * 1.13, v, 0), .024, 'hitam_kilap', 10) for a in (-1, 1)]
        R.rinci(lambda: [R.balok((u, v, 0), (u, v, -.1), .013, 'baja', 6) for u in (-.78, .78)] + [R.balok((u - .05, v, -.1), (u + .05, v, -.1), .016, 'hitam_kilap', 6) for u in (-.78, .78)])
    [R.balok((u, -.27, -.03), (u, .27, -.03), .013, 'baja', 8) for u in (-.78, 0, .78)]
    lengkung = lambda u: [(v, -.05 * (1 - (v / .27) ** 2) * (1 - .35 * (abs(u) / .88) ** 6)) for v in [-.285 + .57 * k / 12 for k in range(13)]]
    P = [[(u, v, h + .021) for v, h in lengkung(u)] + [(u, v, h + .008) for v, h in reversed(lengkung(u))] for u in [-.88 + 1.76 * i / n for i in range(n + 1)]]; R.loft(P, 'jingga_cat', True, True, True)
    R.loft([[(u, v * (1 - .1 * abs(k)), h + (.075 if v_ else .02)) for v, h, v_ in ((-.2, -.02, 0), (.2, -.02, 0), (.17, 0, 1), (-.17, 0, 1))] for k, u in ((-1, -.84), (-.6, -.82), (.6, -.6), (1, -.58))], 'putih', True, True, True) # bantal di ujung kepala
    return R
def kerucut(): # kerucut jalan jingga dengan dua gelang pantul dan tongkat untuk pita polisi
    R = St(); R.kotak(0, 0, 0, .38, .38, .035, 'hitam_kilap'); r = lambda h: .155 - .118 * (h - .035) / .70
    for a, b, m in ((.035, .26, 'jingga_cat'), (.26, .40, 'putih'), (.40, .50, 'jingga_cat'), (.50, .60, 'putih'), (.60, .735, 'jingga_cat')): R.putar([(r(a) + (.002 if m == 'putih' else 0), a), (r(b) + (.002 if m == 'putih' else 0), b)], m, 24, atas=b > .73)
    R.balok((0, 0, .70), (0, 0, 1.08), .014, 'kuning_cat', 8); R.putar([(.0, 1.07), (.026, 1.085), (.026, 1.11), (.0, 1.125)], 'hitam_kilap', 10); return R
def ambulans_buka(): # dipasang di belakang ambulans saat berhenti: dua daun pintu terbuka 105 derajat dan isi kabinnya
    R = St(); u0 = -.02; w, h0, h1 = .74, .62, 2.12 # u negatif = keluar dari mobil
    R.bal(u0 - .01, u0, -w, w, h0, h1, 'abu_tua'); R.bal(u0 - .10, u0, -w, w, h0 - .06, h0, 'baja_sikat'); [R.bal(u0 - .05, u0, v - .035, v + .035, h0, h1, 'hitam_kilap') for v in (-w, w)]; R.bal(u0 - .05, u0, -w, w, h1, h1 + .05, 'hitam_kilap')
    R.bal(u0 - .03, u0, -.7, -.34, h0 + .05, 1.18, 'besi_hitam'); R.bal(u0 - .045, u0, -.7, -.34, 1.18, 1.22, 'baja_sikat'); R.bal(u0 - .03, u0, -.7, .7, 1.72, 2.02, 'panel_abu'); R.bal(u0 - .035, u0, .36, .68, .72, 1.12, 'biru_cat'); R.bal(u0 - .02, u0, -.3, .3, h0, .70, 'hitam_kilap'); R.bal(u0 - .02, u0, -.45, .45, 2.05, 2.1, 'lampu_putih')
    def kecil():
        for v in (-.36, 0, .36): R.bal(u0 - .035, u0 - .03, v - .16, v + .16, 1.75, 1.99, 'biru_cat'); R.bal(u0 - .045, u0 - .03, v - .03, v + .03, 1.73, 1.75, 'baja')
        [R.balok((u0 - .05, v, h0 + .03), (u0 - .005, v, h0 + .03), .02, 'baja', 6) for v in (-.24, .24)]; R.putar([(.055, 1.3), (.06, 1.33), (.06, 1.62), (.03, 1.68), (.02, 1.72)], 'cat_hijau', 14, u0 - .02, .6); R.bal(u0 - .03, u0, -.12, .16, 1.28, 1.52, 'layar_biru')
    R.rinci(kecil)
    for s in (-1, 1): # daun pintu, engsel di sisi luar
        a = math.radians(105); c, q = math.cos(a), math.sin(a) # x dari engsel, t tebal daun
        T = lambda x, t: (u0 - x * q - t * -c, s * (w + .03 - x * c + t * q)); kotak = lambda x0, x1, t0, t1, a0, a1, m: R.loft([[(*T(x, t), h) for x, t in ((x0, t0), (x1, t0), (x1, t1), (x0, t1))] for h in (a0, a1)], m, True, True)
        kotak(0, .74, 0, .05, h0, h1, 'putih'); kotak(.06, .68, -.012, 0, h0 + .1, 1.35, 'panel_abu'); kotak(.08, .66, .05, .056, 1.5, 1.98, 'kaca'); kotak(.08, .66, -.006, 0, 1.5, 1.98, 'kaca'); kotak(.0, .74, .05, .054, 1.0, 1.28, 'cat_hijau'); kotak(.66, .70, .05, .085, 1.36, 1.44, 'hitam_kilap')
    return R
# ---- listrik aliran atas (foto pemasangan LAA KRL, stasiun Palmerah, MRT layang): titik asal laa_gantung, laa_pendek, laa_lengan = kawat kontak tepat di atas sumbu rel ----
def isolator(R, a, b, r=.055, n=4, m='coklat'): # batang isolator bersirip dari a ke b
    R.balok(a, b, r * .45, m, 8); [R.balok([p + (q - p) * (k + .3) / n for p, q in zip(a, b)], [p + (q - p) * (k + .55) / n for p, q in zip(a, b)], r, m, 10) for k in range(n)]
def laa_tiang(): # tiang beton pratekan 10 m, gelang baja, dan lengan kawat pengumpan di puncak
    R = St(); R.bal(-.36, .36, -.36, .36, -.4, .22, 'beton'); R.putar([(.205, .2), (.14, 10), (.02, 10.05)], 'beton', 16)
    def d():
        for h in (7.75, 8.1, 8.55, 9.55): R.putar([(.17, h), (.178, h), (.178, h + .09), (.15, h + .09)], 'baja_tua', 16)
        R.bal(-.03, .03, -.75, .75, 9.5, 9.58, 'baja_sikat'); [(isolator(R, (0, v, 9.58), (0, v, 9.98)), R.balok((0, v * .92, 9.5), (0, v * .2, 9.05), .02, 'baja_sikat', 5)) for v in (-.68, .68)]
    R.rinci(d); return R
def laa_balok(): # satu ruas 2,4 m gelagar kisi (alas h = 0): empat batang pokok siku dan silang di empat sisi
    R = St(); a, t = .22, .72; [R.balok((u, -1.2, h), (u, 1.2, h), .038, 'baja_sikat', 4) for u in (-a, a) for h in (0, t)]
    for u in (-a, a): [R.balok((u, -1.2 + .6 * k, 0 if k % 2 else t), (u, -.6 + .6 * k, t if k % 2 else 0), .024, 'baja_sikat', 4) for k in range(4)]
    R.rinci(lambda: ([R.balok((-a, -1.2 + .6 * k, h), (a, -.6 + .6 * k, h), .017, 'baja_sikat', 4) for k in range(4) for h in (0, t)], [R.bal(u - .012, u + .012, v - .08, v + .08, h - .07, h + .07, 'baja_tua') for u in (-a, a) for v in (-1.2, 0, 1.2) for h in (0, t)])); return R
def laa_gantung(): # gantungan V dari gelagar (alas gelagar di h = 2,3), tabung mendatar berisolator, lengan pengatur, penjepit kawat pemikul
    R = St(); [R.balok((0, .95 + s * .45, 2.3), (0, .95, 1.02), .03, 'baja_sikat', 6) for s in (-1, 1)]; isolator(R, (0, .9, .98), (0, .42, .98)); R.balok((0, .42, .98), (0, -.75, .98), .024, 'baja_sikat', 6); isolator(R, (0, 0, 2.3), (0, 0, 1.62)); R.balok((0, 0, 1.62), (0, 0, 1.2), .014, 'baja_tua', 5)
    R.rinci(lambda: (R.balok((0, -.62, .98), (0, -.62, .34), .016, 'baja_sikat', 5), R.balok((0, -.62, .36), (0, -.02, .05), .014, 'baja_sikat', 5), R.bal(-.05, .05, -.03, .03, 0, .07, 'baja_tua'), R.bal(-.06, .06, -.04, .04, 1.16, 1.24, 'baja_tua'))); return R
def laa_pendek(): # gantungan pendek di bawah atap atau lantai aula (langit-langit di h = 1,15): pelat, dua batang, isolator, kawat pemikul di h = 0,55
    R = St(); R.bal(-.16, .16, -.5, .5, 1.12, 1.16, 'baja_tua'); [isolator(R, (0, v, 1.12), (0, v * .9, .78)) for v in (-.4, .4)]; R.balok((0, -.5, .76), (0, .5, .76), .026, 'baja_sikat', 6); R.balok((0, 0, .76), (0, 0, .52), .016, 'baja_tua', 5)
    R.rinci(lambda: (R.balok((0, .46, .76), (0, .46, .3), .015, 'baja_sikat', 5), R.balok((0, .46, .32), (0, .02, .05), .013, 'baja_sikat', 5), R.bal(-.05, .05, -.03, .03, 0, .07, 'baja_tua'), R.bal(-.06, .06, -.04, .04, .5, .58, 'baja_tua'))); return R
def laa_pipa(): R = St(); R.balok((0, -.4, 0), (0, -.4, 1), .03, 'baja_sikat', 6); R.balok((0, .4, 0), (0, .4, 1), .03, 'baja_sikat', 6); return R # penyambung laa_pendek ke langit-langit yang lebih tinggi, setinggi 1 m (diskalakan)
def laa_lengan(): # lengan segitiga di satu tiang, tiang di v = 3,1
    R = St(); isolator(R, (0, 2.95, 1.72), (0, 2.5, 1.62)); R.balok((0, 2.5, 1.62), (0, 0, 1.24), .022, 'baja_sikat', 6); isolator(R, (0, 2.95, .42), (0, 2.5, .56)); R.balok((0, 2.5, .56), (0, 0, 1.2), .03, 'baja_sikat', 6)
    R.rinci(lambda: (R.balok((0, 1.5, .86), (0, 1.5, 1.46), .016, 'baja_sikat', 5), R.balok((0, 1.7, .8), (0, -.3, .42), .018, 'baja_sikat', 5), R.balok((0, 1.0, .6), (0, .02, .05), .013, 'baja_sikat', 5), R.bal(-.05, .05, -.03, .03, 0, .07, 'baja_tua'), R.bal(-.06, .06, -.04, .04, 1.16, 1.26, 'baja_tua'), [R.bal(-.12, .12, 2.94, 3.1, h, h + .1, 'baja_tua') for h in (.36, 1.68)])); return R
# ---- JPO: ruas 2 m (u -1..1), lantai di h = 0, setengah lebar 1,5; tiga gaya menurut foto JPO Karet Sudirman (sirip karat zigzag), Bundaran Senayan (rusuk putih miring), dan JPO lama beratap ----
def jpo_dek(R, m, gel='besi_hitam'):
    R.bal(-1, 1, -1.44, 1.44, -.05, 0, m); R.bal(-1, 1, -1.44, 1.44, -.12, -.05, 'abu_tua')
    for s in (-1, 1):
        R.bal(-1, 1, s * 1.5 - .02, s * 1.5 + .02, -.72, .1, gel); [R.bal(-1, 1, s * 1.5 - .13, s * 1.5 + .13, h, h + .035, gel) for h in (-.74, .08)]
        R.rinci(lambda: [R.bal(u - .012, u + .012, *sorted((s * 1.38, s * 1.5)), -.7, .08, gel) for u in (-.5, .5)])
    [R.bal(u - .06, u + .06, -1.48, 1.48, -.38, -.12, gel) for u in (-.5, .5)]
    R.rinci(lambda: (R.balok((-1, -1.4, -.3), (1, 1.4, -.3), .03, gel, 4), R.balok((-1, 1.4, -.3), (1, -1.4, -.3), .03, gel, 4), R.pipa([(-1, 1.2, -.42), (1, 1.2, -.42)], .045, 'baja', 8))) # ikatan angin dan pipa kabel
def jpo_pegangan(R, lampu='lampu_hangat'):
    for s in (-1, 1):
        v = s * 1.36; R.rinci(lambda: ([R.balok((-1, v, h), (1, v, h), r, 'baja_sikat', 8) for h, r in ((1.08, .026), (.82, .012), (.56, .012), (.3, .012))], [R.bal(u - .01, u + .01, v - .03, v + .03, 0, 1.08, 'baja_sikat') for u in (-.5, .5)], R.bal(-1, 1, *sorted((v + s * .01, v + s * .04)), 1.0, 1.035, lampu)))
def jpo_karat():
    R = St(); jpo_dek(R, 'dek_kayu'); jpo_pegangan(R)
    for s in (-1, 1): # pelat pipih zigzag condong keluar
        for i in range(8):
            u = -1 + i * .25; a, b = (u, u + .25) if i % 2 else (u + .25, u); p, q = (a, s * 1.56, -.5), (b, s * 1.74, 1.62); w = .055
            R.loft([[(c[0] - w, c[1], c[2]), (c[0] + w, c[1], c[2]), (c[0] + w, c[1] + s * .1, c[2]), (c[0] - w, c[1] + s * .1, c[2])][::s] for c in (p, q)], 'cat_karat', True, True)
        R.bal(-1, 1, *sorted((s * 1.72, s * 1.86)), 1.6, 1.66, 'cat_karat'); R.bal(-1, 1, *sorted((s * 1.54, s * 1.68)), -.55, -.48, 'cat_karat')
    return R
def jpo_putih():
    R = St(); jpo_dek(R, 'dek_kayu', 'putih'); jpo_pegangan(R, 'lampu_putih')
    for s in (-1, 1): # rusuk kotak putih, miring ke depan dan melengkung ke dalam di puncak
        for i in range(4):
            u = -.75 + i * .5; L = [(u - .28, 1.6, -.6), (u - .1, 1.82, .4), (u + .12, 1.84, 1.5), (u + .32, 1.62, 2.5), (u + .42, 1.3, 2.95)]; W = [(a - .05, a + .05, v - .13, v + .13, h) for a, v, h in L]
            R.loft([[(a, s * c, h), (b, s * c, h), (b, s * d, h), (a, s * d, h)][::s] for a, b, c, d, h in W], 'putih', True, True)
        R.pipa([(-1, s * 1.3, 2.95), (1, s * 1.3, 2.95)], .05, 'putih', 6)
    return R
def jpo_lama(): # JPO lama: pagar jeruji biru, atap gelombang melengkung di atas tiang pipa
    R = St(); jpo_dek(R, 'pelat_bordes', 'baja_tua')
    for s in (-1, 1):
        [R.balok((-1, s * 1.42, h), (1, s * 1.42, h), .03, 'biru_cat', 6) for h in (.12, 1.15, 1.75)]; R.rinci(lambda: [R.balok((-.95 + i * .14, s * 1.42, .12), (-.95 + i * .14, s * 1.42, 1.75), .009, 'biru_cat', 4) for i in range(15)])
        R.balok((0, s * 1.46, -.1), (0, s * 1.46, 2.55), .045, 'biru_cat', 8)
    b = busur(0, .95, 1.85, 1.85, 32, 148, 10); R.sapu(pelat(b[::-1], .03), -1, 1, 'seng_v'); R.pipa([(0, v, h - .06) for v, h in b], .03, 'biru_cat', 6); R.rinci(lambda: [R.balok((-1, v, h - .06), (1, v, h - .06), .02, 'baja_tua', 4) for v, h in b[1::2]])
    R.rinci(lambda: (R.bal(-.5, .5, -.06, .06, 2.64, 2.68, 'putih'), R.bal(-.48, .48, -.04, .04, 2.61, 2.64, 'lampu_putih')))
    return R
def jpo_jauh(m, tinggi, atap=None): # bentuk jauh: pelat dan dua sisi
    R = St(); R.bal(-1, 1, -1.5, 1.5, -.7, 0, 'besi_hitam'); [R.bal(-1, 1, *sorted((s * 1.6, s * 1.68)), -.5, tinggi, m) for s in (-1, 1)]
    if atap: R.sapu(pelat(busur(0, .95, 1.85, 1.85, 32, 148, 4)[::-1], .04), -1, 1, atap)
    return R
def jpo_tiang(): # tiang baja 5 m: umpak beton, dua batang melebar ke atas, dan gelagar kepala
    R = St(); R.loft([persegi_(.75, 0), persegi_(.75, .55), persegi_(.62, .7)], 'beton'); R.bal(-.45, .45, -.45, .45, .7, .75, 'besi_hitam')
    for s in (-1, 1): R.loft([[(-.17, s * .1, .75), (.17, s * .1, .75), (.17, s * .42, .75), (-.17, s * .42, .75)][::s], [(-.17, s * 1.0, 5.05), (.17, s * 1.0, 5.05), (.17, s * 1.35, 5.05), (-.17, s * 1.35, 5.05)][::s]], 'besi_hitam')
    R.bal(-.16, .16, -1.6, 1.6, 4.75, 5.1, 'besi_hitam'); R.bal(-.13, .13, -.5, .5, 2.3, 2.5, 'besi_hitam')
    R.rinci(lambda: [R.putar([(.035, .75), (.035, .83)], 'baja', 6, a * .36, b * .36) for a in (-1, 1) for b in (-1, 1)] + [R.bal(-.01, .01, *sorted((s * .2, s * .5)), .75, 1.05, 'besi_hitam') for s in (-1, 1)]); return R
def jpo_bordes(): # bordes persegi 3,1 m di simpang JPO dan kepala tangga
    R = St(); B = 1.55; R.bal(-B, B, -B, B, -.05, 0, 'pelat_bordes'); R.bal(-B, B, -B, B, -.12, -.05, 'abu_tua')
    for s in (-1, 1): R.bal(-B, B, *sorted((s * B, s * (B - .05))), -.72, .06, 'besi_hitam'); R.bal(*sorted((s * B, s * (B - .05))), -B + .05, B - .05, -.72, .06, 'besi_hitam'); R.bal(s * .5 - .06, s * .5 + .06, -B + .05, B - .05, -.38, -.12, 'besi_hitam')
    return R
def jpo_pagar(): # pagar penutup satu sisi bordes, di u = 1,46
    R = St(); u = 1.46; [R.bal(u - .03, u + .03, v - .03, v + .03, 0, 1.2, 'besi_hitam') for v in (-1.5, -.5, .5, 1.5)]; R.balok((u, -1.52, 1.2), (u, 1.52, 1.2), .03, 'baja_sikat', 8)
    R.rinci(lambda: [R.balok((u, -1.5, h), (u, 1.5, h), .012, 'baja_sikat', 6) for h in (.15, .36, .57, .78, .99)]); return R
def jpo_anak(): # satu anak tangga, bibir kuning di sisi turun (u+)
    R = St(); R.bal(-.17, .15, -1.42, 1.42, -.18, .04, 'pelat_bordes'); R.bal(.15, .18, -1.42, 1.42, -.03, .045, 'kuning_cat'); return R
def persegi_(h, z): return [(u, v, z) for u, v in ((-h, -h), (h, -h), (h, h), (-h, h))]
# ---- halte bus tepi jalan (foto halte Sudirman): kanopi panel abu melengkung turun di satu ujung, panel rute, bangku, totem; jalan di u+ ----
def halte():
    R = St(); L = [(-3.7, 2.62), (2.5, 2.92)] + busur(2.5, 1.92, 1.05, 1.0, 88, 4, 9) + [(3.56, 1.0), (3.5, .02)]
    R.sapu(pelat(L, .16), -1.05, 1.25, 'kanopi'); R.rinci(lambda: (R.sapu(pelat(L[:2], .02), 1.25, 1.27, 'biru'), [R.sapu(pelat([(v, 2.62 + (v + 3.7) / 6.2 * .3 - .16), (v + 1.1, 2.62 + (v + 4.8) / 6.2 * .3 - .16)], .03), u - .07, u + .07, 'lampu_putih') for v in (-3.2, -1.2, .8) for u in (-.3, .6)]))
    for v in (-3.35, -.45): R.bal(-.95, -.8, v - .09, v + .09, 0, 2.62 + (v + 3.7) / 6.2 * .3 - .14, 'abu_tua'); R.rinci(lambda: R.bal(-1.02, -.73, v - .16, v + .16, 0, .03, 'baja'))
    R.bal(-.92, -.84, -3.1, 2.55, .32, 2.12, 'abu_tua') # dinding panel
    for i, n in enumerate(('iklan1', 'peta', 'iklan3')): rambu(R, -.82, 2.0 - i * 1.85, 1.62, 1.72, .43, n, 'u+'); rambu(R, -.94, 2.0 - i * 1.85, 1.3, 1.72, .43, 'iklan2', 'u-')
    rambu(R, -.82, 1.075, 1.08, 1.72, .43, 'jadwal', 'u+'); rambu(R, -.82, -.775, 1.08, 1.72, .43, 'garis', 'u+')
    R.rinci(lambda: [R.bal(-.84, -.8, v - .02, v + .02, .34, 2.1, 'baja_sikat') for v in (-3.08, -.88, .98, 2.53)] + [R.bal(-.84, -.8, -3.08, 2.53, h, h + .03, 'baja_sikat') for h in (.32, 2.09)])
    for v in (-1.9, 1.0): # bangku baja berlubang dua ruas dengan sandaran tangan
        R.bal(-.62, -.2, v - 1.15, v + 1.15, .43, .47, 'pelat_bordes'); [R.bal(-.46, -.36, v + a - .04, v + a + .04, 0, .43, 'abu_tua') for a in (-.8, .8)]; R.rinci(lambda: [R.pipa([(-.6, v + a, .47), (-.6, v + a, .68), (-.22, v + a, .68), (-.22, v + a, .47)], .016, 'baja_sikat', 6) for a in (-1.1, 0, 1.1)])
    R.bal(.72, .84, -3.55, -2.95, 0, 2.35, 'biru'); R.bal(.7, .86, -3.57, -2.93, 0, .12, 'abu_tua'); [rambu(R, .85 if a == 'u+' else .71, -3.25, 1.98 - i * .3, .56, .2, n, a) for a in ('u+', 'u-') for i, n in enumerate(('selamat', 'peta', 'arah_kota', 'arah_bogor'))]
    R.rinci(lambda: (R.putar([(.17, 0), (.2, .62), (.2, .66)], 'hijau_tua', 14, .1, 3.0, True, True), R.bal(-1.0, 1.2, -3.6, 3.5, -.02, .012, 'ubin_gelap'), R.bal(.98, 1.18, -3.6, 3.5, .012, .018, 'taktil')))
    return R
# ---- halte yang hanya rambu (foto rambu bus pengumpan Transjakarta dan rambu baru SMPN 14); muka u+ dan u- ----
def bis(R, u, v, h, w, s, m='biru', putih='putih'): # lambang bus dari samping, lebar w, di muka s
    z = lambda a, b, c, d, t, mm: R.bal(*sorted((u + s * .001, u + s * t)), v - s * w * (b - .5) if s > 0 else v + w * (a - .5), v - s * w * (a - .5) if s > 0 else v + w * (b - .5), h + w * c, h + w * d, mm)
    z(0, 1, .14, .52, .004, m); [z(.05 + i * .185, .05 + i * .185 + .15, .3, .46, .006, putih) for i in range(5)]
    for c in (.24, .76): R.balok((u + s * .0005, v + s * w * (.5 - c), h + w * .13), (u + s * .007, v + s * w * (.5 - c), h + w * .13), w * .095, m, 14); R.balok((u + s * .001, v + s * w * (.5 - c), h + w * .13), (u + s * .009, v + s * w * (.5 - c), h + w * .13), w * .042, putih, 10)
HURUF = dict(S=((1, 1, 0, 1), (0, 1, 0, .5), (0, .5, 1, .5), (1, .5, 1, 0), (1, 0, 0, 0)), T=((0, 1, 1, 1), (.5, 1, .5, 0)), O=((0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, 0), (1, 0, 0, 0)), P=((0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5)))
def tulis(R, u, v, h, t, teks, s, m='biru'): # huruf batang setinggi t
    w = t * .62; L = len(teks) * w * 1.42 - w * .42
    for i, c in enumerate(teks):
        for x0, y0, x1, y1 in HURUF[c]: a, b = -L / 2 + i * w * 1.42 + x0 * w, -L / 2 + i * w * 1.42 + x1 * w; R.balok((u + s * .003, v - s * a, h + y0 * t), (u + s * .003, v - s * b, h + y1 * t), t * .075, m, 4)
def halte_rambu(): # rambu lama: papan biru berbingkai putih bergambar bus dan STOP, pelat kecil di bawahnya
    R = St(); R.putar([(.17, -.05), (.17, .06), (.05, .1)], 'beton', 12); R.putar([(.036, .05), (.036, 3.18), (.0, 3.2)], 'baja', 12)
    R.bal(.036, .05, -.3, .3, 2.2, 3.1, 'biru'); R.bal(.05, .053, -.245, .245, 2.42, 3.04, 'putih'); R.bal(.034, .036, -.3, .3, 2.2, 3.1, 'baja'); bis(R, .053, 0, 2.66, .4, 1); tulis(R, .053, 0, 2.48, .13, 'STOP', 1)
    R.bal(.036, .046, -.25, .25, 1.88, 2.14, 'putih'); R.rinci(lambda: ([R.bal(-.05, .036, -.05, .05, h, h + .04, 'baja') for h in (2.34, 2.92, 1.98)], [R.bal(.046, .0475, -.25 + a, .25 - a, h, h + .012, 'hitam_kilap') for a, h in ((.004, 1.885), (.004, 2.123))], [R.bal(.046, .0475, -w, w, h, h + .035, 'hitam_kilap') for w, h in ((.07, 2.065), (.16, 2.0), (.19, 1.935))]))
    R.rinci(lambda: R.bal(-.55, .55, -1.1, 1.1, -.02, .012, 'taktil')); return R
def halte_bendera(): # rambu baru: tiang abu, kotak lambang di puncak, bendera nama biru, dan papan rute (tulisannya dari halte.js)
    R = St(); R.putar([(.2, -.05), (.2, .05), (.075, .09)], 'beton', 14); R.putar([(.055, .05), (.055, 3.34), (.0, 3.37)], 'abu_tua', 14)
    R.bal(-.03, .03, -.2, .2, 2.96, 3.3, 'biru'); R.bal(-.025, .025, .09, 1.35, 2.5, 2.88, 'biru'); R.bal(-.025, .025, .09, 1.35, 2.1, 2.48, 'biru'); R.bal(-.03, .03, -.42, -.07, 2.3, 2.66, 'biru')
    for s in (-1, 1): R.bal(*sorted((s * .03, s * .033)), -.39, -.1, 2.33, 2.63, 'putih'); bis(R, s * .033, -.245, 2.4, .24, s); R.bal(*sorted((s * .03, s * .034)), -.13, .13, 3.08, 3.12, 'putih'); R.bal(*sorted((s * .03, s * .034)), -.13, .02, 3.17, 3.21, 'putih'); R.bal(*sorted((s * .03, s * .034)), -.02, .13, 3.02, 3.06, 'putih')
    R.rinci(lambda: ([R.balok((0, .04, h), (0, .12, h), .016, 'baja', 6) for h in (2.58, 2.8, 2.18, 2.4)], [R.putar([(.062, h), (.062, h + .05)], 'baja', 14) for h in (2.36, 2.56, 2.78, 2.99)], R.bal(-.55, .55, -1.1, 1.1, -.02, .012, 'taktil'))); return R
# ---- kamera e-tilang (foto ETLE Sudirman, Thamrin, Merdeka Barat): pipa galvanis melintang 6 m di atas lajur, kamera peluru putih, kotak putih, lampu kilat bundar hitam. u+ = ke kendaraan yang datang, jalan di v- ----
def miring(R, o, p, a0, a1, v0, v1, t0, t1, m): c, q = math.cos(p), math.sin(p); R.loft([[(o[0] + a * c + t * q, o[1] + v, o[2] - a * q + t * c) for v, t in ((v0, t0), (v1, t0), (v1, t1), (v0, t1))] for a in (a0, a1)], m, True, True) # balok menunduk p dari o
def peluru(R, o, p=.3, yaw=0): # rumah kamera 0,5 m berpelindung matahari
    c, q = math.cos(yaw), math.sin(yaw); T = St(); miring(T, (0, 0, 0), p, -.27, .22, -.075, .075, 0, .15, 'putih'); miring(T, (0, 0, 0), p, -.3, .33, -.09, .09, .152, .166, 'putih'); [miring(T, (0, 0, 0), p, -.05, .31, s * .09 - .004, s * .09 + .004, .08, .166, 'putih') for s in (-1, 1)]
    miring(T, (0, 0, 0), p, .22, .226, -.062, .062, .014, .136, 'hitam_kilap'); d = (math.cos(p), 0, -math.sin(p)); n = (math.sin(p), 0, math.cos(p)); L = lambda a, t: (d[0] * a + n[0] * t, 0, d[2] * a + n[2] * t); T.balok(L(.2, .075), L(.245, .075), .046, 'baja_tua', 16); T.balok(L(.24, .075), L(.25, .075), .036, 'kaca', 16)
    T.balok((0, 0, -.12), (0, 0, .02), .024, 'putih', 8); T.bal(-.06, .06, -.05, .05, -.02, .01, 'putih')
    for (m, h), (V, F) in T.b.items(): W = [(-y, -x, z) for x, y, z in V]; R.tambah([(o[0] + u * c - v * q, o[1] + u * q + v * c, o[2] + z) for u, v, z in W], [tuple(reversed(f)) for f in F], m, h)
def kilat(R, o, p=.3): # corong lampu kilat; kacanya di depan digambar etle.js
    d = (math.cos(p), 0, -math.sin(p)); P = lambda a: tuple(x + a * k for x, k in zip(o, d)); R.balok(P(-.17), P(-.04), .07, 'putih', 14); R.balok(P(-.06), P(.05), .155, 'hitam_kilap', 22); R.balok(P(.05), P(.062), .163, 'baja_tua', 22); R.balok((o[0], o[1], o[2] - .2), (o[0], o[1], o[2]), .02, 'baja', 8)
def etle_tiang():
    R = St(); R.bal(-.34, .34, -.34, .34, -.2, .1, 'beton'); R.putar([(.21, .1), (.21, .13), (.135, .14), (.1, 6.5), (.0, 6.54)], 'baja', 18); R.balok((0, 0, 6.44), (0, -2.3, 6.05), .016, 'baja', 6); R.putar([(.145, 5.86), (.145, 6.14)], 'baja_tua', 18)
    R.bal(-.27, .27, .13, .45, 1.25, 2.1, 'putih'); R.loft([[(u, v, h) for u, v in ((-.31, .1), (.31, .1), (.31, .5), (-.31, .5))] for h in (2.1, 2.14)], 'putih', True, True); R.balok((.0, .13, 2.1), (0, .108, 5.9), .018, 'hitam_kilap', 8)
    R.balok((0, 0, 5.52), (.52, 0, 5.6), .028, 'putih', 10); R.putar([(.0, 5.58), (.07, 5.57), (.135, 5.5), (.15, 5.4), (.15, 5.32)], 'putih', 20, .52, 0); R.putar([(.138, 5.32), (.132, 5.24), (.09, 5.15), (.0, 5.11)], 'hitam_kilap', 20, .52, 0)
    R.rinci(lambda: ([R.putar([(.022, .13), (.022, .19), (0, .2)], 'baja_tua', 6, a * .165, b * .165) for a in (-1, 1) for b in (-1, 1)], [R.bal(-.2, .2, .45, .455, h, h + .018, 'abu_tua') for h in (1.36, 1.4, 1.44, 1.48)], R.bal(.17, .2, .45, .475, 1.7, 1.82, 'baja_tua'), R.bal(-.17, .05, .45, .455, 1.78, 1.94, 'biru_cat'), [R.putar([(.118, h), (.118, h + .03)], 'baja_tua', 14) for h in (1.4, 2.0, 3.4, 4.7)])); return R
def etle_lengan(): R = St(); R.balok((0, 0, 6), (0, -1, 6), .055, 'baja', 14); R.balok((-.03, 0, 5.93), (-.03, -1, 5.93), .013, 'hitam_kilap', 6); return R # 1 m, ditarik sepanjang lebar jalan
def etle_kamera(): # satu set per lajur
    R = St(); peluru(R, (0, 0, 6.2)); kilat(R, (.04, .5, 6.24)); miring(R, (0, -.52, 6.12), .3, -.06, .06, -.15, .15, 0, .34, 'putih'); miring(R, (0, -.52, 6.12), .3, .06, .066, -.135, .135, .02, .32, 'panel_abu')
    [R.bal(-.075, .075, v - .05, v + .05, 5.93, 6.07, 'baja_tua') for v in (0, .5, -.52)]; R.balok((0, -.52, 6.05), (0, -.52, 6.15), .022, 'baja', 8)
    R.rinci(lambda: ([R.pipa([(-.12, v, 6.2), (-.16, v + .05, 6.02), (-.08, v + .12, 5.92), (-.03, v + .2, 5.93)], .009, 'hitam_kilap', 5) for v in (0, .5, -.52)], [R.bal(-.09, .09, v + s * .035 - .008, v + s * .035 + .008, 5.92, 5.94, 'baja') for v in (0, .5, -.52) for s in (-1, 1)])); return R
def etle_simpang(): # tiang simpang (foto Sarinah): tiga kamera ke tiga arah, dua lemari, satu lampu kilat
    R = St(); R.bal(-.24, .24, -.24, .24, -.2, .08, 'beton'); R.putar([(.16, .08), (.16, .11), (.085, .12), (.07, 5.6), (.0, 5.64)], 'baja', 16)
    for h, a in ((5.2, 0), (4.95, 1.25), (4.7, 2.75)): c, q = math.cos(a), math.sin(a); R.balok((0, 0, h), (c * .42, q * .42, h + .02), .026, 'baja', 8); peluru(R, (c * .5, q * .5, h + .16), .32, a)
    kilat(R, (.2, -.22, 4.5)); R.balok((0, 0, 4.3), (.2, -.22, 4.3), .02, 'baja', 8)
    for s in (-1, 1): R.bal(-.2, .2, *sorted((s * .1, s * .42)), 2.7, 3.45, 'abu_tua'); R.bal(-.24, .24, *sorted((s * .08, s * .46)), 3.45, 3.49, 'abu_tua')
    R.rinci(lambda: ([R.pipa([(0, .08, 3.5), (.02, .13, 4.1), (0, .08, 4.6)], .012, 'hitam_kilap', 5), R.pipa([(0, -.08, 3.5), (-.03, -.14, 4.2), (0, -.08, 5.0)], .012, 'hitam_kilap', 5)], [R.bal(.2, .204, s * .26 - .1, s * .26 + .1, h, h + .015, 'hitam_kilap') for s in (-1, 1) for h in (2.8, 2.84, 2.88)], [R.putar([(.095, h), (.095, h + .03)], 'baja_tua', 12) for h in (2.8, 3.3, 4.7, 4.95, 5.2)])); return R
def etle_papan(): # papan hijau pinggir jalan 2,1 x 1,4 m; mukanya dilukis etle.js di u = .032
    R = St(); [R.balok((-.03, v, -.1), (-.03, v, 2.5), .03, 'baja', 10) for v in (-.72, .72)]; [R.balok((-.03, v, .9), (-.62, v, -.05), .02, 'baja', 8) for v in (-.72, .72)]; R.bal(0, .03, -1.05, 1.05, 1.1, 2.5, 'baja')
    R.rinci(lambda: [R.bal(-.03, 0, -1.0, 1.0, h, h + .04, 'baja_tua') for h in (1.3, 2.25)]); return R
# ---- rambu lalu lintas (foto rambu Dishub DKI: tiang pipa galvanis, daun aluminium bertepi lipat, dua rel dan klem di belakang); gambarnya dilukis rambu.js di u = .005 ----
def rambu_tiang():
    R = St(); R.putar([(.13, -.12), (.13, .04), (.1, .075), (.036, .08)], 'beton', 14, -.062, 0); R.putar([(.03, .05), (.03, 3.2), (.034, 3.2), (.034, 3.235), (.0, 3.25)], 'baja', 12, -.062, 0); return R
def daun_rambu(P, H, w, rel): # P garis luar (v, h) berpusat di 0; H tinggi pusat; w setengah panjang rel; rel letak rel
    R = St(); R.loft([[(u, v * s, H + h * s) for v, h in P] for u, s in ((-.004, .985), (.0, 1), (.013, 1), (.013, .982), (.004, .976))], 'baja', True, True)
    R.rinci(lambda: [(R.bal(-.03, -.004, -w, w, H + h - .018, H + h + .018, 'baja'), R.putar([(.032, H + h - .022), (.041, H + h - .022), (.041, H + h + .022), (.032, H + h + .022)], 'baja_tua', 10, -.062, 0), [R.putar([(.008, H + h - .008), (.008, H + h + .008), (0, H + h + .009)], 'baja_tua', 6, -.036, s * .055) for s in (-1, 1)]) for h in rel]); return R
def sudut_tumpul(a, b, r, n=5): return [(sx * (a - r) + r * math.cos(q), sy * (b - r) + r * math.sin(q)) for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for q in [math.pi / 2 * (i + k / n) for k in range(n + 1)]]
def rambu_bulat(): return daun_rambu([(.35 * math.cos(i / 32 * math.tau), .35 * math.sin(i / 32 * math.tau)) for i in range(32)], 2.84, .26, (-.17, .17))
def rambu_wajik(): c = math.sqrt(.5); return daun_rambu([((x - y) * c, (x + y) * c) for x, y in sudut_tumpul(.32, .32, .04)], 2.8, .2, (-.16, .16))
def rambu_kotak(): return daun_rambu(sudut_tumpul(.32, .32, .035), 2.84, .29, (-.2, .2))
def rambu_pelat(): return daun_rambu(sudut_tumpul(.32, .21, .025), 2.24, .29, (-.12, .12))
def rambu_ganjil(): return daun_rambu(sudut_tumpul(.32, .43, .025), 2.02, .29, (-.3, .3))
# ---- taman kecil di trotoar (foto Sudirman, Thamrin, Gatot Subroto): bedeng 2 x 0,84 m berbingkai kanstin, tanah merah gembur, lili paris, adam hawa, dan kacang hias berbunga kuning ----
import random
def tt_kanstin(R, a, b): # bibir beton bertepi tumpul dari a ke b (u, v)
    d = math.hypot(b[0] - a[0], b[1] - a[1]); nu, nv = -(b[1] - a[1]) / d, (b[0] - a[0]) / d; R.loft([[(p[0] + nu * w, p[1] + nv * w, h) for w, h in ((-.05, -.06), (-.05, .1), (-.034, .118), (.034, .118), (.05, .1), (.05, -.06))] for p in (a, b)], 'beton', True, True)
def tt_bak():
    R = St(); [tt_kanstin(R, (-1, s * .42), (1, s * .42)) for s in (-1, 1)]; A = random.Random(4); H = lambda i, j: .075 + (.03 * math.sin(i * 1.9 + j * 2.7) + .022 * math.sin(i * 4.1 - j * 1.3)) * (0 < i < 12) - .02 * (j in (0, 5))
    R.loft([[(-1 + i / 6, -.375 + j * .15, H(i, j)) for i in range(13)] for j in range(6)], 'tanah_merah', False, False, True); R.searah.add(('tanah_merah', True)); V, F = R.b[('tanah_merah', True)]; F[:] = [f for f in F if max(V[k][0] for k in f) - min(V[k][0] for k in f) < .5] # tanpa penutup lingkaran loft
    def serasah():
        for _ in range(34): u, v, q = A.uniform(-.95, .95), A.uniform(-.34, .34), A.uniform(0, 6.3); l = A.uniform(.02, .045); c, s = math.cos(q) * l, math.sin(q) * l; R.tambah([(u - c, v - s, .112), (u + s * .4, v - c * .4, .118), (u + c, v + s, .11), (u - s * .4, v + c * .4, .121)], [(0, 1, 2, 3)], A.choice(('daun_kering', 'daun_kering', 'kerikil')))
    R.rinci(serasah); return R
def tt_ujung(): R = St(); tt_kanstin(R, (0, -.47), (0, .47)); return R
def helai(R, A, p, q, L, W, m, n, tegak=1.0): # daun pita melengkung: tegak dari pangkal lalu merunduk
    c, s = math.cos(q), math.sin(q); X = lambda t: (.72 / tegak) * L * t ** 1.15; Z = lambda t: L * tegak * (1.45 * t - .95 * t * t); V = []
    for i in range(n + 1): t = i / n; w = W * (.55 + 1.5 * t * (1 - t) * 1.2) * (1 - t ** 5) + .001; V += [(p[0] + c * X(t) - s * w, p[1] + s * X(t) + c * w, p[2] + Z(t)), (p[0] + c * X(t) + s * w, p[1] + s * X(t) - c * w, p[2] + Z(t))]
    R.searah.add((m, True)); R.tambah(V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], m, True)
def tt_rumpun(L, W, warna, jarak, kasar, halus, tegak, benih):
    R = St(); A = random.Random(benih); P = [(-1 + jarak * (i + .5) + A.uniform(-.05, .05), v + A.uniform(-.04, .04), .07) for i in range(round(2 / jarak)) for v in ((-.25, 0, .25) if i % 2 else (-.13, .13))]
    def isi(n, seg, r): [helai(R, A, p, k / n * 6.283 + A.uniform(-.3, .3) + r, L * A.uniform(.75, 1.15), W * A.uniform(.8, 1.2), A.choice(warna), seg, tegak * A.uniform(.75, 1.35)) for p in P for k in range(n)]
    isi(kasar, 3, 0); R.rinci(lambda: isi(halus, 5, .4)); return R
def tt_lidah(): return tt_rumpun(.36, .016, ('daun_hijau', 'daun_pucat', 'daun_pucat'), .25, 7, 9, .95, 7)
def tt_adam(): return tt_rumpun(.25, .021, ('daun_ungu', 'daun_ungu', 'daun_hijau_tua'), .2, 6, 7, 1.15, 9)
def tt_bunga():
    R = St(); A = random.Random(12); H = lambda u, v: .13 + .05 * math.sin(u * 5.3 + 1) * math.cos(v * 8) + .03 * math.sin(u * 11 + v * 7); D = [(-.99 + i * .165, -.37 + j * .148) for j in range(6) for i in range(13)]; R.searah.add(('daun_hijau', True)); R.tambah([(u, v, H(u, v) - (.07 if j in (0, 5) else 0)) for (u, v), j in zip(D, [j for j in range(6) for _ in range(13)])], [(j * 13 + i, j * 13 + i + 1, j * 13 + i + 14, j * 13 + i + 13) for j in range(5) for i in range(12)], 'daun_hijau', True)
    def keping(u, v, h, l, m, n): # daun atau kelopak kecil, miring acak
        q, a, b = A.uniform(0, 6.3), A.uniform(-.5, .5), A.uniform(-.5, .5); R.searah.add((m, False)); P = [(l * math.cos(q + k / n * 6.283), l * (.62 if n == 4 and k % 2 else 1) * math.sin(q + k / n * 6.283)) for k in range(n)]; R.tambah([(u + x, v + y, h + x * a + y * b) for x, y in P], [tuple(range(n))], m)
    [keping(u, v, H(u, v) + .025, .021, 'bunga_kuning', 5) for u, v in [(A.uniform(-.95, .95), A.uniform(-.33, .33)) for _ in range(34)]]; [keping(u, v, H(u, v) + A.uniform(.0, .03), A.uniform(.03, .05), A.choice(('daun_hijau', 'daun_hijau_tua')), 4) for u, v in [(A.uniform(-.97, .97), A.uniform(-.38, .38)) for _ in range(110)]]
    R.rinci(lambda: [keping(u, v, H(u, v) + A.uniform(-.01, .04), A.uniform(.018, .034), A.choice(('daun_hijau', 'daun_hijau_tua', 'daun_hijau')), 4) for u, v in [(A.uniform(-.98, .98), A.uniform(-.4, .4)) for _ in range(420)]]); return R
def tt_lili(): return tt_rumpun(.6, .021, ('daun_hijau', 'daun_hijau', 'daun_hijau_tua'), .27, 8, 9, 1.05, 21) # lili tebal setinggi lutut (foto Prof. Dr. Satrio dan Gerbang Pemuda)
def tt_kucai(): # rumput hias tebal seperti karpet setinggi mata kaki
    R = St(); A = random.Random(31); P = [(-.97 + .1 * i + A.uniform(-.03, .03), -.36 + .12 * j + A.uniform(-.03, .03), .07) for i in range(20) for j in range(7)]; W = ('daun_hijau', 'daun_hijau_tua', 'daun_hijau', 'daun_hijau')
    [helai(R, A, p, A.uniform(0, 6.283), A.uniform(.18, .28), .024, A.choice(W), 2, 1.25 * A.uniform(.8, 1.2)) for p in P[::2] for _ in range(3)]; R.rinci(lambda: [helai(R, A, (p[0] + A.uniform(-.05, .05), p[1] + A.uniform(-.05, .05), .07), A.uniform(0, 6.283), A.uniform(.14, .27), .01, A.choice(W), 2, 1.25 * A.uniform(.7, 1.3)) for p in P for _ in range(6)]); return R
def tt_pagar(): # pagar tanaman terpangkas persegi (foto Rasuna Said, Satrio sisi timur, Pintu Satu Senayan)
    R = St(); A = random.Random(44); W, H = .33, .78; G = lambda u, s: .018 * math.sin(u * 9 + s * 5) + .014 * math.sin(u * 23 + s * 11); n = 16; PR = [(-1, .07), (-1, .32), (-1, .62), (-.86, .985), (0, 1.01), (.86, .985), (1, .62), (1, .32), (1, .07)]
    V = [(-1 + 2 * i / n, v * W + math.copysign(G(-1 + 2 * i / n, k), v), h * H + (G(-1 + 2 * i / n, k + 3) if k else 0)) for i in range(n + 1) for k, (v, h) in enumerate(PR)]; m = len(PR); R.searah.add(('daun_rapat', True)); R.tambah(V, [(i * m + k, (i + 1) * m + k, (i + 1) * m + k + 1, i * m + k + 1) for i in range(n) for k in range(m - 1)], 'daun_rapat', True)
    R.tambah([(s, v * (W - .02), h * H) for s in (-.995, .995) for v, h in PR], [tuple(range(m - 1, -1, -1)), tuple(range(m, 2 * m))], 'daun_rapat', False)
    def daun(j, l0, l1, B):
        for _ in range(j):
            u, k = A.uniform(-1, 1), A.random(); v, h, nv, nh = (A.uniform(-W, W), H, 0, 1) if k < .36 else (W * (1 if k < .68 else -1), A.uniform(.1, H - .02), 1 if k < .68 else -1, 0); l = A.uniform(l0, l1); q = A.uniform(0, 6.283); a, b = math.cos(q) * l, math.sin(q) * l; c = A.uniform(-.6, .9) * l; o = .012 + A.uniform(0, .03)
            P = ([(u + a, v + b, h + o + c), (u - b * .5, v + a * .5, h + o), (u - a, v - b, h + o - c * .3), (u + b * .5, v - a * .5, h + o)] if nh else [(u + a, v + nv * (o + abs(c)), h + b), (u - b * .5, v + nv * o, h + a * .5), (u - a, v + nv * o * .6, h - b), (u + b * .5, v + nv * o, h - a * .5)]); w = A.choice(B); R.searah.add((w, False)); R.tambah(P if (nh or nv < 0) else P[::-1], [(0, 1, 2, 3)], w)
    daun(300, .024, .04, ('daun_hijau', 'daun_hijau', 'daun_hijau_tua')); R.rinci(lambda: daun(1100, .016, .028, ('daun_hijau', 'daun_hijau', 'daun_hijau_tua'))); return R
# ---- jalan tol (foto GT Semanggi 2 dan Tebet 2): pulau gardu, palang, atap biru tua berlis kuning, dan portal papan nama; mobil melaju ke u+, pengemudi di kanan ----
def pulau(w, a, b, h): # garis luar pulau berujung bulat
    n = 7; return [(b - w + w * math.sin(q), w * -math.cos(q), h) for q in [math.pi * i / n for i in range(n + 1)]] + [(a + w - w * math.sin(q), w * math.cos(q), h) for q in [math.pi * i / n for i in range(n + 1)]]
def serong(R, o, sx, n, W, H, k=5, m=('kuning_cat', 'hitam_kilap')): # papan belang miring kuning hitam
    R.tempel([(-W / 2, 0), (W / 2, 0), (W / 2, H), (-W / 2, H)], o, sx, n, 0, .012, m[1]); g = (W + H) / k
    for i in range(k):
        a = -W / 2 - H + i * g; P = [(a, 0), (a + g / 2, 0), (a + g / 2 + H, H), (a + H, H)]; Q = []
        for sisi, arah in ((-W / 2, 1), (W / 2, -1)): # potong di tepi papan
            Q = []
            for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1]):
                d0, d1 = (x0 - sisi) * arah, (x1 - sisi) * arah
                if d0 >= 0: Q.append((x0, y0))
                if d0 * d1 < 0: t = d0 / (d0 - d1); Q.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
            P = Q
            if len(P) < 3: break
        if len(P) > 2: R.tempel(P, o, sx, n, .012, .02, m[0])
def tol_gardu():
    R = St(); R.loft([pulau(.6, -7, 7, 0), pulau(.6, -7, 7, .19), pulau(.55, -6.95, 6.95, .24)], 'beton')
    R.rinci(lambda: [R.bal(-6.4 + i, -5.4 + i, *sorted((s * .598, s * .606)), .015, .19, ('kuning_cat', 'hitam_kilap')[i % 2]) for i in range(12) for s in (-1, 1)])
    R.loft([[(-6.75, -.42, .2), (-5.3, -.5, .2), (-5.3, .5, .2), (-6.75, .42, .2)], [(-6.6, -.4, 1.05), (-5.3, -.48, 1.15), (-5.3, .48, 1.15), (-6.6, .4, 1.05)]], 'beton'); serong(R, (-6.70, 0, .32), (0, 1, 0), (-1, 0, 0), .74, .66)
    [R.pipa([(u, -.38, .2), (u, -.38, 1.15), (u, .38, 1.15), (u, .38, .2)], .045, 'kuning_cat', 8) for u in (-4.7, -1.0)]
    for u in (-2.6, 4.0): R.bal(u - .17, u + .17, .06, .40, .2, 5.5, 'abu_tua'); R.rinci(lambda: (R.bal(u - .26, u + .26, -.03, .49, .24, .28, 'baja_tua'), R.bal(u - .19, u + .19, .04, .42, .9, 1.5, 'kuning_cat')))
    # gardu petugas: panel putih di bawah, kaca keliling, atap datar
    R.bal(1.35, 3.45, -.5, .5, .24, 1.12, 'putih'); R.bal(1.38, 3.42, -.47, .47, 1.12, 2.25, 'kaca'); R.bal(1.2, 3.6, -.58, .58, 2.25, 2.48, 'tol_biru'); R.rinci(lambda: ([R.bal(u - .035, u + .035, *sorted((s * .44, s * .51)), 1.1, 2.26, 'baja_sikat') for u in (1.39, 2.4, 3.41) for s in (-1, 1)], [R.bal(1.34, 3.46, *sorted((s * .48, s * .525)), h, h + .05, 'baja_sikat') for h in (1.1, .62) for s in (-1, 1)], R.bal(1.6, 2.6, -.30, -.1, 2.21, 2.25, 'lampu_putih'), R.bal(1.9, 2.7, -.62, -.5, 1.1, 1.14, 'baja_sikat')))
    # mesin tol otomatis: layar, tatakan kartu, celah struk, topi
    R.loft([[(-.35, -.54, .24), (.2, -.54, .24), (.2, -.08, .24), (-.35, -.08, .24)], [(-.35, -.54, 1.42), (.2, -.54, 1.42), (.2, -.08, 1.42), (-.35, -.08, 1.42)], [(-.35, -.42, 1.72), (.2, -.42, 1.72), (.2, -.08, 1.72), (-.35, -.08, 1.72)]], 'biru_cat')
    R.rinci(lambda: (R.bal(-.42, .27, -.62, -.04, 1.72, 1.77, 'putih'), R.bal(-.27, .12, -.552, -.538, 1.12, 1.38, 'layar_biru'), R.bal(-.24, .09, -.60, -.538, .82, 1.0, 'kuning_cat'), R.bal(-.17, .02, -.607, -.60, .86, .96, 'hitam_kilap'), R.bal(-.2, .05, -.55, -.538, .62, .66, 'hitam_kilap'), R.bal(-.35, .2, -.546, -.54, .3, .5, 'putih')))
    # rumah palang, lampu isyarat, kamera
    R.bal(4.55, 4.92, -.5, -.12, .24, 1.12, 'kuning_cat'); R.rinci(lambda: (R.bal(4.52, 4.95, -.53, -.09, 1.12, 1.17, 'hitam_kilap'), serong(R, (4.735, -.5, .34), (1, 0, 0), (0, -1, 0), .33, .5, 3), R.putar([(.03, .24), (.03, 2.35)], 'baja', 8, 5.5, -.2), R.bal(5.42, 5.6, -.3, -.1, 1.75, 2.4, 'hitam_kilap'), R.putar([(.035, .24), (.035, 3.1)], 'baja', 8, -3.6, .1), R.bal(-3.72, -3.44, -.0, .2, 3.05, 3.2, 'putih')))
    R.rinci(lambda: (R.bal(5.40, 5.425, -.26, -.14, 2.18, 2.32, 'lampu_merah'), R.bal(5.40, 5.425, -.26, -.14, 1.86, 2.0, 'lampu_hijau')))
    for i, u in enumerate((-8.2, -9.4)): R.rinci(lambda: (R.loft([[(u - .5, -.22, 0), (u + .5, -.22, 0), (u + .5, .22, 0), (u - .5, .22, 0)], [(u - .5, -.2, .3), (u + .5, -.2, .3), (u + .5, .2, .3), (u - .5, .2, .3)], [(u - .48, -.09, .5), (u + .48, -.09, .5), (u + .48, .09, .5), (u - .48, .09, .5)], [(u - .46, -.07, .85), (u + .46, -.07, .85), (u + .46, .07, .85), (u - .46, .07, .85)]], 'cat_merah' if i else 'putih')))
    return R
def tol_lengan(): # poros di titik asal, batang ke v-
    R = St(); R.balok((-.03, 0, 0), (.1, 0, 0), .09, 'hitam_kilap', 12)
    for i in range(7): R.bal(-.02, .02, -.12 - (i + 1) * .44, -.12 - i * .44, -.05, .05, ('cat_merah', 'putih')[i % 2])
    R.bal(-.025, .025, -.12, .32, -.07, .07, 'hitam_kilap'); return R
def atap_tol(R, v0, v1): # irisan atap: langit-langit panel, lisplang biru, lis kuning, lampu
    R.bal(-5.4, 5.4, v0, v1, 5.5, 5.56, 'plafon'); R.bal(-5.5, 5.5, v0, v1, 6.42, 6.5, 'seng_atap')
    for s in (-1, 1): R.bal(*sorted((s * 5.38, s * 5.56)), v0, v1, 5.38, 6.4, 'tol_biru'); R.bal(*sorted((s * 5.3, s * 5.68)), v0, v1, 6.4, 6.72, 'kuning_cat'); R.bal(*sorted((s * 5.555, s * 5.57)), v0, v1, 5.44, 5.5, 'putih')
def tol_atap():
    R = St(); atap_tol(R, -2.3, 2.3); R.bal(-3.75, -3.45, -2.3, 2.3, 5.3, 5.5, 'abu_tua'); R.bal(2.85, 3.15, -2.3, 2.3, 5.3, 5.5, 'abu_tua')
    R.rinci(lambda: [(R.bal(u - .62, u + .62, -.12, .12, 5.42, 5.5, 'putih'), R.bal(u - .58, u + .58, -.09, .09, 5.405, 5.42, 'lampu_putih')) for u in (-1.8, 1.2, 4.2)])
    R.bal(-5.68, -5.56, -.5, .5, 5.42, 6.32, 'hitam_kilap'); R.rinci(lambda: R.tempel([(-.07, .72), (-.07, .36), (-.27, .36), (0, .08), (.27, .36), (.07, .36), (.07, .72)], (-5.68, 0, 5.47), (0, 1, 0), (-1, 0, 0), 0, .02, 'lampu_hijau')); return R
def tol_ujung(): # penutup sisi atap, ke v+; sisi satunya diputar setengah lingkaran
    R = St(); atap_tol(R, 0, 1.0); R.bal(-5.56, 5.56, .95, 1.12, 5.38, 6.4, 'tol_biru'); R.bal(-5.68, 5.68, .9, 1.24, 6.4, 6.72, 'kuning_cat'); return R
def tol_gantri(): # portal papan 12 m: dua tiang pipa, dua batang rangka, belakang papan 8,4 x 2,4 m (papannya dilukis tol.js di muka u-)
    R = St()
    for s in (-1, 1): R.putar([(.42, 0), (.42, .5), (.36, .55)], 'beton', 14, 0, s * 6, False); R.putar([(.17, .5), (.15, 8.2), (.0, 8.24)], 'baja', 14, 0, s * 6); R.rinci(lambda: (R.putar([(.27, .55), (.27, .59)], 'baja_tua', 12, 0, s * 6, False), [R.bal(-.015, .015, *sorted((s * 6 + d * .17, s * 6 + d * .27)), .59, .85, 'baja') for d in (-1, 1)]))
    for h in (6.1, 7.9): R.balok((0, -6, h), (0, 6, h), .075, 'baja', 8); R.balok((.55, -6, h), (.55, 6, h), .06, 'baja', 8)
    R.rinci(lambda: [R.balok((0, -6 + i * 1.5, 6.1 if i % 2 else 7.9), (0, -4.5 + i * 1.5, 7.9 if i % 2 else 6.1), .035, 'baja', 6) for i in range(8)] + [R.balok((0, -6 + i * 1.5, h), (.55, -6 + i * 1.5, h), .03, 'baja', 6) for i in range(9) for h in (6.1, 7.9)] + [R.balok((.55, -6 + i * 1.5, 7.9 if i % 2 else 6.1), (.55, -4.5 + i * 1.5, 6.1 if i % 2 else 7.9), .03, 'baja', 6) for i in range(8)])
    R.bal(-.16, -.1, -4.2, 4.2, 5.8, 8.2, 'panel_abu'); R.rinci(lambda: [R.bal(-.1, -.07, -4.2, 4.2, h, h + .06, 'baja_tua') for h in (6.0, 7.0, 7.95)] + [(R.balok((-.1, v, 5.86), (-.95, v, 5.62), .025, 'baja', 6), R.bal(-1.1, -.85, v - .22, v + .22, 5.56, 5.64, 'lampu_putih')) for v in (-2.8, 0, 2.8)]); return R
# ---- pagar, gerbang, pos satpam, pembatas jalan (foto Street View 64 titik di seluruh peta dan foto pagar besi tempa, BRC, hollow, pos satpam; daftar di CREDITS.md) ----
# Pagar: modul 2 m sepanjang v (-1..1), muka luar u+; tiang di v = -1. cat_besi dan cat_tembok diwarnai per petak di pagar.js.
PI2 = math.pi / 2
def pilar(R, v, w, h, m='cat_tembok', topi=.05, u=0): R.bal(u - w / 2, u + w / 2, v - w / 2, v + w / 2, -.4, h, m); R.loft([[(u + a * k, v + b * k, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for k, z in ((w / 2 + topi, h), (w / 2 + topi, h + .06), (.02, h + .06 + w * .28))], m, True, True)
def jeruji(R, v0, v1, h0, h1, tiap, r, m='cat_besi', u=0, n=4): k = max(1, round((v1 - v0) / tiap)); [R.balok((u, v0 + (v1 - v0) * (i + .5) / k, h0), (u, v0 + (v1 - v0) * (i + .5) / k, h1), r, m, n) for i in range(k)]
def tombak(R, v0, v1, h, tiap, u=0, m='emas'): k = max(1, round((v1 - v0) / tiap)); [R.putar([(.009, h - .01), (.024, h + .035), (.0, h + .13)], m, 4, u, v0 + (v1 - v0) * (i + .5) / k, False) for i in range(k)]
def gulung(R, v, h, r, u=0, arah=1, m='cat_besi'): L = [(u, v + arah * (r * (1 - .72 * t / 14)) * math.cos(t * .62), h + (r * (1 - .72 * t / 14)) * math.sin(t * .62)) for t in range(15)]; R.pipa(L, .008, m, 4) # ulir besi tempa
def pg_besi(): # kantor pemerintah: tembok batu rendah, jeruji berujung tombak emas, pilar batu
    R = St(); R.bal(-.12, .12, -1, 1, -.4, .5, 'granit'); R.bal(-.16, .16, -1, 1, .5, .57, 'beton'); pilar(R, -1, .4, 2.15, 'granit')
    for h in (.7, 1.86): R.bal(-.02, .02, -.8, 1, h, h + .045, 'cat_besi')
    jeruji(R, -.8, .8, .57, 2.12, .13, .0115); R.rinci(lambda: (tombak(R, -.8, .8, 2.12, .13), [R.putar([(.021, 1.24), (.027, 1.28), (.021, 1.32)], 'emas', 6, 0, -.8 + 1.6 * (i + .5) / 12, False) for i in range(0, 12, 2)], R.bal(.2, .206, -1.12, -.88, 1.35, 1.6, 'baja_sikat'))); return R
def pg_bata(): # tembok bata berpilar dan lampu bola di tiap pilar
    R = St(); R.bal(-.14, .14, -1, 1, -.4, .35, 'batu_kali'); R.bal(-.1, .1, -.78, .78, .35, 1.62, 'bata'); R.bal(-.15, .15, -.8, .8, 1.62, 1.7, 'beton'); pilar(R, -1, .44, 1.92, 'bata', .05)
    R.rinci(lambda: (R.putar([(.03, 2.08), (.045, 2.12), (.03, 2.16)], 'besi_hitam', 8, 0, -1), R.putar([(.0, 2.14), (.09, 2.2), (.11, 2.28), (.09, 2.36), (.0, 2.42)], 'lampu_hangat', 12, 0, -1), jeruji(R, -.78, .78, 1.7, 2.05, .16, .009), R.bal(-.014, .014, -.78, .78, 2.02, 2.05, 'cat_besi'))); return R
def pg_tembok(): # tembok plester 2,3 m dengan kepala miring, kolom praktis, besi siku dan kawat duri
    R = St(); R.bal(-.1, .1, -1, 1, .0, 2.25, 'cat_tembok'); R.bal(-.115, .115, -1, 1, -.4, .38, 'beton'); R.sapuv([(-.15, 2.25), (.15, 2.25), (.15, 2.3), (0, 2.37), (-.15, 2.3)], -1, 1, 'beton'); R.bal(-.13, .13, -1.13, -.87, -.4, 2.25, 'cat_tembok')
    R.rinci(lambda: ([R.balok((0, -1, 2.3), (.24, -1, 2.72), .014, 'baja_tua', 4)], [R.pipa([(.24 * k, -1 + i * .25, 2.3 + .42 * k + (.012 if i % 2 else 0)) for i in range(9)], .0045, 'baja_tua', 3) for k in (.35, .68, .98)], [R.bal(.1, .108, v - .06, v + .06, .62, .66, 'hitam_kilap') for v in (-.4, .5)])); return R
def pg_brc(): # pagar BRC galvanis: kawat las, lipatan segitiga di atas dan bawah
    R = St(); R.balok((0, -1, -.3), (0, -1, 1.98), .026, 'baja', 8); R.bal(-.09, .09, -1.09, -.91, -.3, .08, 'beton')
    L = [(0, .22), (.1, .08), (-.02, .06), (0, .22), (0, .7), (0, 1.2), (0, 1.72), (.1, 1.9), (-.02, 1.92), (0, 1.72)]
    for u, h in ((0, .22), (.1, .08), (0, .7), (0, 1.2), (0, 1.72), (.1, 1.9)): R.balok((u, -1, h), (u, 1, h), .006, 'baja', 4)
    for i in range(13): v = -.96 + 1.92 * i / 12; R.pipa([(u, v, h) for u, h in L[:4]] + [(0, v, 1.72)] + [(u, v, h) for u, h in L[7:]], .0048, 'baja', 3)
    R.rinci(lambda: ([R.bal(-.035, .035, -1.035, -.965, h, h + .05, 'baja_tua') for h in (.3, 1.0, 1.7)], R.putar([(.03, 1.98), (.0, 2.01)], 'hitam_kilap', 8, 0, -1))); return R
def pg_seng(): # pagar proyek dan lahan kosong: seng gelombang di rangka kayu
    R = St(); n = 26; P = [(-1 + 2 * i / n, .018 * (1 if i % 2 else -1)) for i in range(n + 1)]; R.loft([[(u, v, h) for v, u in P] + [(u - .004, v, h) for v, u in reversed(P)] for h in (.04, 2.15)], 'cat_besi', True, True); R.bal(-.09, -.03, -1.03, -.97, -.3, 2.2, 'coklat')
    R.rinci(lambda: [R.bal(-.07, -.03, -1, 1, h, h + .06, 'coklat') for h in (.4, 1.75)]); return R
def pg_bak(): # bak tanaman granit di muka gedung kaca; tanamannya dari trees.js
    R = St(); R.bal(-.42, .42, -1, 1, -.4, .42, 'granit'); R.bal(-.46, .46, -1, 1, .42, .48, 'granit_gelap'); R.bal(-.36, .36, -1, 1, .47, .49, 'tanah'); return R
def pr_dasar(R, h, m='cat_tembok'): R.bal(-.075, .075, -1, 1, -.35, h, m); R.bal(-.095, .095, -1, 1, h, h + .04, 'beton'); pilar(R, -1, .24, h + 1.25, m, .03)
def pr_hollow(): # tembok rendah + besi hollow tegak
    R = St(); pr_dasar(R, .55); [R.bal(-.016, .016, -.88, 1, h, h + .035, 'cat_besi') for h in (.66, 1.68)]; k = 15; [R.bal(-.01, .01, -.88 + 1.76 * (i + .5) / k - .011, -.88 + 1.76 * (i + .5) / k + .011, .59, 1.68, 'cat_besi') for i in range(k)]; return R
def pr_plat(): # minimalis: bilah mendatar rapat di atas tembok batu alam
    R = St(); pr_dasar(R, .62, 'batu_alam'); [R.bal(-.012, .012, -.88, 1, .7 + i * .125, .7 + i * .125 + .092, 'dek_kayu') for i in range(9)]; R.rinci(lambda: [R.bal(-.03, -.012, v - .02, v + .02, .66, 1.84, 'besi_hitam') for v in (-.85, 0, .85)]); return R
def pr_klasik(): # klasik: jeruji, ulir, bola emas
    R = St(); pr_dasar(R, .5); [R.bal(-.014, .014, -.88, 1, h, h + .03, 'cat_besi') for h in (.6, 1.3, 1.62)]; jeruji(R, -.88, .88, .54, 1.72, .15, .009); R.rinci(lambda: (tombak(R, -.88, .88, 1.72, .15), [gulung(R, v, 1.0, .13, 0, a) for v, a in ((-.45, 1), (-.15, -1), (.45, 1), (.75, -1))], [R.putar([(.0, 1.44), (.028, 1.475), (.0, 1.51)], 'emas', 6, 0, -.8 + .3 * i, False) for i in range(6)])); return R
def pr_roster(): # tembok 1,7 m dengan pita roster beton berlubang
    R = St(); pr_dasar(R, .95); R.bal(-.075, .075, -1, 1, 1.62, 1.78, 'cat_tembok'); R.bal(-.11, .11, -1, 1, 1.78, 1.83, 'beton')
    for i in range(6): v = -.88 + i * .313; R.bal(-.06, .06, v, v + .035, .99, 1.62, 'beton'); R.balok((0, v + .03, 1.0), (0, v + .3, 1.61), .022, 'beton', 4); R.balok((0, v + .3, 1.0), (0, v + .03, 1.61), .022, 'beton', 4)
    return R
# gerbang rumah 3 m (v -1,5..1,5) di atas rel, muka u+
def rangka_daun(R, w, h, m='cat_besi', t=.02): [R.bal(-t, t, *sorted((s * w, s * (w - .05))), .07, h, m) for s in (-1, 1)]; [R.bal(-t, t, -w, w, z, z + .05, m) for z in (.07, h - .05)]
def roda(R, w): R.rinci(lambda: ([R.balok((-.02, v, .05), (.02, v, .05), .045, 'baja_tua', 10) for v in (-w * .7, w * .7)], R.bal(-.02, .02, -w, w, .0, .02, 'baja_tua'), R.bal(.02, .05, w - .22, w - .14, .92, 1.12, 'baja_sikat')))
def pr_g_hollow():
    R = St(); rangka_daun(R, 1.48, 1.72); R.bal(-.008, .008, -1.44, 1.44, .12, .62, 'cat_besi'); R.bal(-.018, .018, -1.44, 1.44, .62, .66, 'cat_besi'); [R.bal(-.01, .01, -1.42 + 2.84 * i / 23 - .011, -1.42 + 2.84 * i / 23 + .011, .66, 1.68, 'cat_besi') for i in range(24)]; roda(R, 1.48); return R
def pr_g_plat():
    R = St(); rangka_daun(R, 1.48, 1.9); [R.bal(-.012, .012, -1.44, 1.44, .13 + i * .122, .13 + i * .122 + .1, 'cat_besi') for i in range(14)]; [R.bal(.012, .02, v - .025, v + .025, .1, 1.86, 'cat_besi') for v in (-.72, 0, .72)]; roda(R, 1.48); return R
def pr_g_klasik():
    R = St()
    for s in (-1, 1):
        a, b = sorted((s * .02, s * 1.47)); [R.bal(-.02, .02, x, x + .045, .06, 1.75, 'cat_besi') for x in (a, b - .045)]; [R.bal(-.018, .018, a, b, z, z + .04, 'cat_besi') for z in (.06, .7, 1.71)]; R.bal(-.008, .008, a, b, .1, .7, 'cat_besi'); jeruji(R, a, b, .74, 1.95, .12, .009)
        R.rinci(lambda: (tombak(R, a, b, 1.95, .12), [gulung(R, (a + b) / 2 + q * .22, 1.25, .17, .012, q) for q in (-1, 1)], [R.tempel([(x, y) for x, y in ((-.24, -.18), (.24, -.18), (.24, .18), (-.24, .18))], (.012, (a + b) / 2 + q * .36, .4), (0, 1, 0), (1, 0, 0), 0, .01, 'emas', [(-.215, -.155), (.215, -.155), (.215, .155), (-.215, .155)]) for q in (-1, 1)], R.balok((.02, s * .1, 1.05), (.06, s * .1, 1.05), .02, 'baja_sikat', 8)))
    return R
# gerbang besar 6 m: dua pilar; daun gesernya terbuka ke balik pagar
def pg_pilar():
    R = St()
    for s in (-1, 1): pilar(R, s * 3.1, .62, 2.55, 'granit', .07); R.rinci(lambda: (R.bal(.31, .33, s * 3.1 - .17, s * 3.1 + .17, 1.5, 1.95, 'baja_sikat'), R.putar([(.05, 2.72), (.05, 2.8), (.13, 2.86), (.15, 3.0), (.1, 3.1), (.0, 3.16)], 'lampu_hangat', 12, 0, s * 3.1), R.bal(-.33, .33, s * 3.1 - .33, s * 3.1 + .33, .3, .36, 'granit_gelap')))
    R.bal(-.03, .03, -2.8, 8.6, -.1, .015, 'baja_tua'); return R
def pg_daun(): # daun geser 5,8 m
    R = St(); rangka_daun(R, 2.9, 2.0, t=.028); R.bal(-.01, .01, -2.86, 2.86, .12, .74, 'cat_besi'); R.bal(-.024, .024, -2.86, 2.86, .74, .79, 'cat_besi'); jeruji(R, -2.86, 2.86, .79, 2.14, .14, .012); [R.bal(-.024, .024, v - .025, v + .025, .1, 2.0, 'cat_besi') for v in (-1.45, 0, 1.45)]
    R.rinci(lambda: (tombak(R, -2.86, 2.86, 2.14, .14), [R.balok((0, v, .06), (.001, v, .061), .055, 'baja_tua', 10) for v in (-2.2, 2.2)], [R.balok((.014, v, .14), (.014, v + 1.38, .72), .012, 'cat_besi', 4) for v in (-2.84, -1.42, .03, 1.46)])); return R
def pg_pos(): # pos satpam 2 x 2 m: panel, kaca tiga sisi, atap datar menjorok, AC, lampu
    R = St(); w = 1.0; R.bal(-w - .12, w + .12, -w - .12, w + .12, -.3, .1, 'beton'); R.bal(-w, w, -w, w, .1, 1.0, 'panel_abu'); [R.bal(a - .05, a + .05, b - .05, b + .05, 1.0, 2.35, 'putih') for a in (-w + .05, w - .05) for b in (-w + .05, w - .05)]
    R.bal(-w + .03, w - .03, -w + .03, w - .03, 1.0, 2.35, 'kaca_gelap'); R.bal(-w, w, -w, w, 2.35, 2.55, 'putih'); R.bal(-w - .38, w + .38, -w - .38, w + .38, 2.55, 2.68, 'cat_besi'); R.bal(-w - .3, w + .3, -w - .3, w + .3, 2.68, 2.74, 'seng_atap')
    R.rinci(lambda: ([R.bal(*sorted((s * (w - .01), s * (w + .02))), -w, w, h, h + .05, 'putih') for s in (-1, 1) for h in (.98, 1.66)], [R.bal(-w, w, *sorted((s * (w - .01), s * (w + .02))), h, h + .05, 'putih') for s in (-1, 1) for h in (.98, 1.66)], [R.bal(*sorted((s * (w - .01), s * (w + .02))), -.025, .025, 1.0, 2.35, 'putih') for s in (-1, 1)], R.bal(-.42, .42, -w - .03, -w, .12, 2.1, 'baja_sikat'), R.bal(-.34, .34, -w - .036, -w - .03, 1.2, 1.95, 'kaca_gelap'), R.balok((.32, -w - .06, 1.05), (.32, -w - .06, 1.2), .012, 'hitam_kilap', 6),
        R.bal(-w - .32, -w, .2, .85, 1.8, 2.25, 'putih'), R.putar([(.17, 0), (.17, .012)], 'hitam_kilap', 14, -w - .16, .52), R.bal(-.5, .5, w + .1, w + .2, 2.49, 2.55, 'lampu_putih'), R.bal(w + .3, w + .385, -.75, .75, 2.57, 2.66, 'putih'))); return R
def pg_portal(): # palang parkir: kotak mesin jingga dan lengan 3,2 m belang merah putih ke v+
    R = St(); R.bal(-.16, .16, -.16, .16, 0, 1.0, 'jingga_cat'); R.bal(-.18, .18, -.18, .18, 1.0, 1.05, 'hitam_kilap'); R.bal(.16, .2, -.05, .05, .84, .94, 'hitam_kilap'); [R.bal(.17, .205, .1 + i * .4, .5 + i * .4, .85, .93, ('cat_merah', 'putih')[i % 2]) for i in range(8)]; R.bal(.15, .22, 3.36, 3.42, 0, .84, 'baja')
    R.rinci(lambda: (R.bal(-.14, .14, -.166, -.16, .55, .8, 'hitam_kilap'), R.putar([(.05, 1.05), (.05, 1.13), (.0, 1.16)], 'lampu_merah', 10))); return R
def tiang_bendera(): R = St(); [R.bal(-w, w, -w, w, h, h + .16, 'granit') for w, h in ((.75, -.05), (.5, .11))]; R.putar([(.05, .2), (.032, 8.0)], 'baja', 10); R.rinci(lambda: (R.putar([(.0, 7.97), (.07, 8.05), (.0, 8.13)], 'emas', 10), R.balok((.05, 0, 1.0), (.045, 0, 7.9), .004, 'putih', 3))); return R
# ---- pembatas dan perabot jalan ----
def jl_separator(): # separator busway: beton 2 m sepanjang u, kepala belang kuning
    R = St(); R.loft([[(u, v, h) for v, h in ((-.22, -.1), (.22, -.1), (.22, .12), (.12, .42), (-.12, .42), (-.22, .12))] for u in (-.98, .98)], 'beton', True, True); [R.bal(-.95 + i * .65, -.95 + i * .65 + .6, -.123, .123, .36, .424, 'kuning_cat') for i in range(3)]; R.rinci(lambda: [R.bal(-.12, .12, *sorted((s * .2, s * .225)), -.1, .05, 'hitam_kilap') for s in (-1, 1)]); return R
def jl_mcb(): # pembatas beton lepas 1,2 m bertanaman, putih, kaki belang (Sudirman)
    R = St(); R.loft([[(u, v, h) for v, h in ((-.3, 0), (.3, 0), (.3, .16), (.19, .32), (.17, .78), (-.17, .78), (-.19, .32), (-.3, .16))] for u in (-.6, .6)], 'putih', True, True); [R.bal(-.58 + i * .3, -.43 + i * .3, *sorted((s * .29, s * .306)), .02, .15, 'hitam_kilap') for i in range(4) for s in (-1, 1)]; return R
def jl_air(): # pembatas plastik berisi air
    R = St(); P = lambda k: [(-.27 * k, 0), (.27 * k, 0), (.27 * k, .1), (.17 * k, .3), (.12 * k, .78), (-.12 * k, .78), (-.17 * k, .3), (-.27 * k, .1)]; R.loft([[(u, v, h) for v, h in P(k)] for u, k in ((-.6, .86), (-.55, 1), (-.2, 1), (-.16, .82), (.16, .82), (.2, 1), (.55, 1), (.6, .86))], 'merah_plastik', True, True); R.rinci(lambda: ([R.bal(u - .13, u + .13, *sorted((s * .135, s * .15)), .5, .62, 'putih') for u in (-.37, .37) for s in (-1, 1)], [R.putar([(.05, .77), (.05, .81), (.0, .815)], 'hitam_kilap', 8, u, 0) for u in (-.37, .37)])); return R
def jl_bangku(): # bangku taman: kaki besi tuang, bilah kayu; duduk menghadap u+
    R = St()
    for v in (-.62, .62): R.pipa([(.28, v, 0), (.24, v, .42), (-.2, v, .42), (-.33, v, .9)], .024, 'besi_hitam', 6); R.pipa([(-.2, v, .42), (-.3, v, 0)], .024, 'besi_hitam', 6); R.pipa([(.24, v, .42), (.26, v, .64), (-.24, v, .64)], .018, 'besi_hitam', 6)
    [R.bal(-.18 + i * .115, -.09 + i * .115, -.8, .8, .43, .465, 'kayu') for i in range(4)]; [R.loft([[(-.215 - i * .043 + a, v, .56 + i * .12 + b) for a, b in ((0, 0), (.028, .01), (-.006, .1), (-.034, .09))] for v in (-.8, .8)], 'kayu', True, True) for i in range(3)]; return R
# ---- lapak pedagang (foto Jalan Jatibaru dan Blok F Tanah Abang): terpal melendut di empat bambu, rak baju, meja lipat, manekin berkerudung; payung besar delapan warna. u+ = menghadap jalan ----
KAIN = ('kain_merah', 'kain_biru', 'kain_krem', 'kain_ungu', 'kain_hijau', 'kain_putih', 'hitam_kilap')
def baju(R, u, v, h, m, l=.17, t=.62): # sepotong baju di gantungan: bahu, lengan, dan kelim yang mengembang
    R.loft([[(u - .025, v - w, z), (u + .025, v - w * .94, z), (u + .03, v + w * .94, z), (u - .02, v + w, z)] for z, w in ((h - t, l * 1.08), (h - t * .55, l * .92), (h - .12, l * 1.18), (h - .03, l * .8), (h, l * .28))], m, True, True, True)
def tumpuk(R, A, u0, u1, v0, v1, h): # tumpukan baju terlipat di meja
    n = max(1, round((v1 - v0) / .3)); [R.loft([[(u + a * .11, v0 + (i + .5) * .3 + b * .12, h + k * .035 + z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z in (0, .03)], A.choice(KAIN[:6]), True, True) for i in range(n) for u in (u0 + .13, u1 - .13) for k in range(A.randint(2, 6))]
def manekin(R, u, v, h, m): # kepala manekin dengan kerudung menutup bahu
    R.putar([(.17, h), (.165, h + .08), (.095, h + .2), (.1, h + .3), (.085, h + .4), (.0, h + .45)], m, 12, u, v); R.putar([(.0, h + .2), (.06, h + .24), (.062, h + .32), (.0, h + .37)], 'kain_krem', 10, u + .055, v)
def lp_terpal():
    R = St(); A = random.Random(7); H = lambda u, v: 2.42 - .16 * u - .17 * math.sin((u + 1.35) / 2.75 * math.pi) * math.sin((v + 1.6) / 3.2 * math.pi) + .025 * math.sin(v * 5 + u * 3)
    N, M = 9, 11; V = [(-1.35 + 2.75 * i / (N - 1), -1.6 + 3.2 * j / (M - 1), H(-1.35 + 2.75 * i / (N - 1), -1.6 + 3.2 * j / (M - 1)) - (.13 + .05 * math.sin(j * 2.1) if i == N - 1 else 0)) for i in range(N) for j in range(M)]
    R.tambah(V, [(i * M + j, (i + 1) * M + j, (i + 1) * M + j + 1, i * M + j + 1) for i in range(N - 1) for j in range(M - 1)], 'cat_besi', True); R.searah.add(('cat_besi', True))
    [R.balok((u, v, 0), (u, v, H(u, v) + .04), .024, 'kayu', 6) for u in (-1.2, 1.15) for v in (-1.45, 1.45)]; [R.balok((u, -1.5, H(u, 0) + .12), (u, 1.5, H(u, 0) + .12), .02, 'kayu', 5) for u in (-1.2, 1.15)]
    for u, h in ((-1.05, 1.95), (-.45, 1.62)): R.balok((u, -1.4, h), (u, 1.4, h), .016, 'baja', 6); [R.balok((u, v, 0), (u, v, h), .016, 'baja', 6) for v in (-1.38, 1.38)]; [baju(R, u, -1.25 + .185 * k, h - .05, KAIN[A.randrange(7)], .16, .62 + .2 * A.random()) for k in range(14)]
    R.bal(.15, .85, -1.3, 1.3, .7, .735, 'dek_kayu'); R.bal(.84, .855, -1.3, 1.3, .12, .72, 'kain_biru'); [R.balok((u, v, 0), (u, v, .7), .018, 'baja_tua', 5) for u in (.2, .8) for v in (-1.22, 1.22)]; tumpuk(R, A, .16, .84, -1.25, .3, .735); [manekin(R, .5, .52 + k * .36, .735, KAIN[(k * 2 + 1) % 6]) for k in range(3)]
    R.rinci(lambda: ([R.balok((-1.05, -1.25 + .185 * k, 1.9), (-1.05, -1.25 + .185 * k, 1.97), .005, 'baja', 4) for k in range(14)], R.bal(-.2, .06, -1.2, -.5, .0, .42, 'jingga_cat'), R.bal(-.2, .06, -.4, .1, .0, .3, 'dek_kayu'), R.putar([(.15, 0), (.13, .42), (.16, .44), (.0, .45)], 'merah_plastik', 10, -.1, .8))); return R
def lp_payung():
    R = St(); A = random.Random(12); W = ('kain_merah', 'kuning_cat', 'kain_hijau', 'kain_biru'); n = 5
    for k in range(8): # delapan bidang payung, tepinya melengkung turun di antara rusuk
        a0, a1 = k * math.tau / 8, (k + 1) * math.tau / 8; V = []
        for i in range(n + 1):
            r = 1.25 * i / n
            for j in range(5): t = j / 4; a = a0 + (a1 - a0) * t; q = r * (1 - .1 * math.sin(math.pi * t) * i / n); V.append((q * math.cos(a), q * math.sin(a), 2.62 - .62 * (r / 1.25) ** 1.7 - .05 * math.sin(math.pi * t) * i / n))
        R.tambah(V, [(i * 5 + j, (i + 1) * 5 + j, (i + 1) * 5 + j + 1, i * 5 + j + 1) for i in range(n) for j in range(4)], W[k % 4], True)
    [R.searah.add((m, True)) for m in W]; R.balok((0, 0, 0), (0, 0, 2.68), .024, 'baja_sikat', 8); R.putar([(.26, 0), (.26, .09), (.05, .13)], 'beton', 14)
    for s in (-1, 1): # rak baju beroda di kiri dan kanan
        R.balok((-.6, s * .95, 1.6), (.6, s * .95, 1.6), .016, 'baja', 6); [R.balok((u, s * .95, .05), (u, s * .95, 1.6), .016, 'baja', 6) for u in (-.58, .58)]; [R.balok((u, s * .95 - .25, .06), (u, s * .95 + .25, .06), .016, 'baja', 6) for u in (-.58, .58)]; [baju(R, -.5 + .125 * k, s * .95, 1.56, KAIN[A.randrange(7)], .19, .6 + .25 * A.random()) for k in range(9)]
    R.bal(.1, .7, -.6, .6, .62, .65, 'dek_kayu'); R.bal(.69, .705, -.6, .6, .1, .64, 'kain_merah'); [R.balok((u, v, 0), (u, v, .62), .016, 'baja_tua', 5) for u in (.14, .66) for v in (-.55, .55)]; tumpuk(R, A, .1, .7, -.6, .6, .65)
    R.rinci(lambda: ([R.balok((0, 0, 2.0), (.8 * math.cos(a), .8 * math.sin(a), 2.3), .007, 'baja', 4) for a in [k * math.tau / 8 for k in range(8)]], R.putar([(.15, 0), (.13, .42), (.16, .44), (.0, .45)], 'merah_plastik', 10, -.45, .1))); return R
def jb_pagar(): # pagar jembatan kota (foto Jalan KS Tubun di atas rel): tiang dan ambang beton, silang bercat, dan bingkai bujur sangkar di tengahnya
    R = St(); D = lambda P, a, b, m: R.loft([[(u, v, h) for u, h in P] for v in (a, b)], m, True, True)
    for s in (-1, 1): R.loft([[(s * 1.0, -.1 - w, h), (s * .88, -.1 - w, h), (s * .88, .1 + w, h), (s * 1.0, .1 + w, h)] for h, w in ((-.15, .03), (.12, .02), (.9, 0))], 'cat_tembok', True, True)
    R.loft([[(u, v, h) for v, h in ((-.13, .88), (.13, .88), (.15, .92), (.15, 1.0), (.11, 1.035), (-.11, 1.035), (-.15, 1.0), (-.15, .92))] for u in (-1, 1)], 'cat_tembok', True, True); R.bal(-1, 1, -.12, .12, -.15, .1, 'cat_tembok')
    for a, b in ((-1, -1), (-1, 1), (1, -1), (1, 1)): p, q = (a * .88, .49 + b * .37), (a * .17, .49 + b * .13); n = (.05 * b, -.09 * a); D([(p[0] - n[0], p[1] - n[1]), (q[0] - n[0], q[1] - n[1]), (q[0] + n[0], q[1] + n[1]), (p[0] + n[0], p[1] + n[1])], -.045, .045, 'cat_besi')
    for x0, x1, h0, h1 in ((-.2, .2, .29, .37), (-.2, .2, .61, .69), (-.2, -.12, .37, .61), (.12, .2, .37, .61)): R.bal(x0, x1, -.06, .06, h0, h1, 'putih')
    return R
# ---- isi jalan kampung (Street View Benhil, Tambora, Krendang, Sawah Lio, Pekapuran; foto hanya dilihat) ----
def kata(R, teks, u, v, h, t, s, m, lebar=None, fon='Arial Bold', naik=.012): # tulisan bertinggi t di muka s (+1 = menghadap u+), tengah di v
    import bpy, numpy as np
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = teks; cu.font = bpy.data.fonts.load(f'/System/Library/Fonts/Supplemental/{fon}.ttf'); cu.resolution_u = 1; o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    P = np.array([q.co for q in me.vertices]); k = t / np.ptp(P[:, 1]); P[:, 0] -= (P[:, 0].min() + P[:, 0].max()) / 2; P[:, 1] -= P[:, 1].min(); a = lebar / np.ptp(P[:, 0]) if lebar else k; R.tambah([(u + s * naik, v - s * x * a, h + y * k) for x, y, _ in P], [tuple(f.vertices) if s > 0 else tuple(reversed(f.vertices)) for f in me.polygons], m); R.searah.add((m, False))
def gp_gapura(): # gapura gang RT/RW: dua tiang tembok merah putih, lengkung, dan papan ucapan. Setengah lebar 2,3 m pada skala 1
    R = St(); K = lambda c, d, h0, h1, m: R.bal(-d, d, c - d, c + d, h0, h1, m)
    for s in (-1, 1):
        c = s * 2.3; K(c, .3, -.1, .42, 'cat_besi'); K(c, .27, .42, .5, 'putih'); K(c, .21, .5, 2.62, 'putih'); [K(c, .225, h, h + .1, 'cat_besi') for h in (.62, 2.36)]; [R.bal(e * .212 - .006, e * .212 + .006, c - .1, c + .1, .86, 2.24, 'cat_besi') for e in (-1, 1)]; K(c, .27, 2.62, 2.7, 'cat_besi'); K(c, .31, 2.7, 2.78, 'putih')
        R.loft([[(a * h, c + b * h, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for h, z in ((.24, 2.78), (.2, 2.9), (.05, 3.08))], 'cat_besi'); R.rinci(lambda: R.putar([(.03, 3.06), (.07, 3.12), (.07, 3.18), (.0, 3.25)], 'emas', 10, 0, c))
    n = 18; L = lambda r, k: [((2.3 - r) * math.cos(math.pi * i / n), 2.55 + (1.12 - r * .8) * math.sin(math.pi * i / n) ** .8) for i in range(n + 1)]
    for a, b, t, m in ((-.02, .09, .11, 'cat_besi'), (.09, .3, .08, 'putih'), (.3, .37, .1, 'cat_besi')): A, B = L(a, 0), L(b, 0); [R.loft([[(d * t, *p) for p in (A[i], A[i + 1], B[i + 1], B[i])] for d in (-1, 1)], m, True, True) for i in range(n)]
    R.bal(-.05, .05, -1.35, 1.35, 2.92, 3.24, 'cat_besi'); R.bal(-.06, .06, -1.39, 1.39, 3.24, 3.28, 'putih'); R.bal(-.06, .06, -1.39, 1.39, 2.88, 2.92, 'putih')
    for s in (-1, 1): kata(R, 'SELAMAT DATANG', s * .05, 0, 3.0, .15, s, 'putih', 2.35)
    R.loft([[(d, v, h) for v, h in ((-.34, 3.62), (.34, 3.62), (.24, 3.86), (0, 4.14), (-.24, 3.86))] for d in (-.09, .09)], 'cat_besi', True, True); R.loft([[(d, v, h) for v, h in ((-.2, 3.69), (.2, 3.69), (.14, 3.84), (0, 4.0), (-.14, 3.84))] for d in (-.1, .1)], 'putih', True, True); return R
def gp_besi(): # portal besi di mulut jalan kampung: dua tiang rangka dan balok rangka 4,3 m bercat, warnanya per tempat
    R = St(); m = 'cat_besi'
    for s in (-1, 1):
        c = s * 2.9; R.bal(-.24, .24, c - .24, c + .24, -.1, .3, 'beton'); [R.balok((a, c + b, .3), (a, c + b, 4.7), .035, m, 6) for a in (-.16, .16) for b in (-.16, .16)]
        for k in range(7): h = .35 + k * .62; [R.balok((a, c - .16 * e, h), (a, c + .16 * e, h + .62), .016, m, 4) for a, e in ((-.16, 1 if k % 2 else -1), (.16, -1 if k % 2 else 1))]; [R.balok((-.16, c + b, h), (.16, c + b, h), .016, m, 4) for b in (-.16, .16)]
    for a in (-.16, .16):
        [R.balok((a, -3.06, h), (a, 3.06, h), .035, m, 6) for h in (4.1, 4.7)]; V = [-2.74 + k * .548 for k in range(11)]; [R.balok((a, p, 4.1 if k % 2 else 4.7), (a, q, 4.7 if k % 2 else 4.1), .018, m, 4) for k, (p, q) in enumerate(zip(V, V[1:]))]
    [R.balok((-.16, v, h), (.16, v, h), .016, m, 4) for v in (-2.7, -1.6, -.55, .55, 1.6, 2.7) for h in (4.1, 4.7)]; R.bal(-.19, .19, -.9, .9, 4.18, 4.62, 'kuning_cat'); [kata(R, 'MAKS 2,5 m', s * .19, 0, 4.31, .18, s, 'hitam_kilap', 1.5) for s in (-1, 1)]; return R
def gp_palang(): # palang bambu/besi di mulut jalan perumahan: lengan belang terangkat dengan pemberat, dua batang bersiku, tiang tumpu di seberang (Jalan Kediri, hanya dilihat). Setengah lebar 2,9 m
    R = St(); m = 'cat_besi'; t = math.radians(63); c, s = math.cos(t), math.sin(t); A = lambda r, n=0, u=0: (u, -2.9 + c * r - s * n, 1.05 + s * r + c * n)
    for u in (-.13, .13): [R.balok((u, -2.9, -.1 + k * .3), (u, -2.9, .2 + k * .3), .045, (m, 'hitam_kilap')[k % 2], 8) for k in range(4)]
    R.bal(-.2, .2, -3.08, -2.72, -.1, .07, 'beton'); R.balok((-.2, -2.9, 1.05), (.2, -2.9, 1.05), .025, 'baja', 8); n = 11; r0, r1 = -.95, 5.5
    for k in range(n): a, b = r0 + (r1 - r0) * k / n, r0 + (r1 - r0) * (k + 1) / n; R.balok(A(a), A(b), .042, (m, 'hitam_kilap')[k % 2], 8); k < n - 1 and k > 1 and R.balok(A(a, -.3), A(b, -.3), .022, m, 6)
    [R.balok(A(a), A(a, -.3), .018, m, 5) for a in (.25, 1.4, 2.6, 3.75, 4.9)]; R.balok(A(4.93, -.3), A(5.45), .022, m, 6); R.loft([[A(r, a * .15, b * .13) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for r in (-1.05, -.62)], 'beton', True, True)
    [R.balok((0, 2.9, -.1 + k * .28), (0, 2.9, .18 + k * .28), .045, (m, 'hitam_kilap')[k % 2], 8) for k in range(4)]; R.bal(-.16, .16, 2.74, 3.06, -.1, .06, 'beton'); [R.balok((0, 2.9, 1.0), (e * .1, 2.9, 1.2), .02, m, 6) for e in (-1, 1)]
    R.rinci(lambda: (R.balok(A(5.45), (0, 2.6, 1.3), .005, 'putih', 3), R.balok((0, 2.6, 1.3), (0, 2.88, .95), .005, 'putih', 3))); return R
def gerbang_atap(R, tutup): # dua tiang tembok bergelang dan rangka kayu di bawah atap pelana selebar jalan; tutup(u0, h0, u1, h1) memasang satu lereng. Setengah lebar 2,9 m
    K = lambda c, d, h0, h1, m: R.bal(-d, d, c - d, c + d, h0, h1, m)
    for c in (-2.9, 2.9):
        K(c, .27, -.15, .5, 'plester'); K(c, .24, .5, .55, 'plester'); K(c, .16, .55, 3.0, 'putih'); [K(c, .168, .8 + i * .56, 1.08 + i * .56, 'cat_besi') for i in range(4)]; K(c, .2, 3.0, 3.06, 'putih'); K(c, .24, 3.06, 3.14, 'putih')
        R.loft([[(u, c - .05, h) for u, h in ((-.62, 3.3), (0, 3.78), (.62, 3.3), (.5, 3.3), (0, 3.68), (-.5, 3.3))], [(u, c + .05, h) for u, h in ((-.62, 3.3), (0, 3.78), (.62, 3.3), (.5, 3.3), (0, 3.68), (-.5, 3.3))]], 'kayu', True, True); R.bal(-.6, .6, c - .05, c + .05, 3.14, 3.24, 'kayu'); R.bal(-.05, .05, c - .05, c + .05, 3.24, 3.7, 'kayu')
    for u, h in ((-.5, 3.24), (.5, 3.24), (0, 3.62)): R.bal(u - .045, u + .045, -3.35, 3.35, h, h + .12, 'kayu')
    [tutup(e * .02, 3.86, e * .78, 3.27) for e in (-1, 1)]; [R.bal(*sorted((e * .765, e * .79)), -3.42, 3.42, 3.1, 3.25, 'cat_besi') for e in (-1, 1)]
    for e in (-1, 1): R.loft([[(u, e * v, h) for u, h in ((-.79, 3.1), (0, 3.72), (.79, 3.1), (.79, 3.25), (0, 3.88), (-.79, 3.25))] for v in (3.4, 3.425)], 'cat_besi', True, True)
    R.rinci(lambda: [R.balok((u, v, 3.27), (u * .1, v, 3.76), .018, 'kayu', 4) for u in (-.7, .7) for v in (-2.2, -1.45, -.72, 0, .72, 1.45, 2.2)])
def gp_atap(): # gerbang jalan beratap genteng (Pemandangan III, Anggrek Garuda; Street View, hanya dilihat): lima jalur genteng bertumpuk tiap lereng dan bubungan
    R = St()
    def tutup(u0, h0, u1, h1):
        n = 5; du, dh = (u1 - u0) / n, (h1 - h0) / n
        for i in range(n): seng(R, u0 + du * i, h0 + dh * i - .012, u0 + du * (i + 1.18), h0 + dh * (i + 1.18) + .02, -3.44, 3.44, 'genteng_tua', 46, .017)
    gerbang_atap(R, tutup); T = [math.pi * k / 6 for k in range(7)]
    for i in range(12): v0 = -3.46 + i * .5767; R.loft([[(r * math.cos(t), v, 3.82 + r * math.sin(t)) for t in T] for v, r in ((v0, .1), (v0 + .6, .085))], 'genteng_tua', True, True)
    return R
def gp_seng(): # gerbang jalan beratap seng putih dengan nok cokelat (Olahraga V; Street View, hanya dilihat)
    R = St(); gerbang_atap(R, lambda u0, h0, u1, h1: seng(R, u0, h0, u1, h1, -3.46, 3.46, 'putih', 52, .02)); R.loft([[(u, v, h) for u, h in ((-.2, 3.76), (0, 3.91), (.2, 3.76), (.2, 3.78), (0, 3.935), (-.2, 3.78))] for v in (-3.48, 3.48)], 'cat_karat', True, True); return R
def bambu(R, P, r, m='dek_kayu'): # batang bambu beruas lewat titik P
    for a, b in zip(P, P[1:]): R.balok(a, b, r, m, 7); r *= .93
def gp_umbul(): # umbul-umbul: bambu 5 m berujung lengkung, kain memanjang bergelombang dengan lis putih (Komando III, Taman Jati Petamburan; hanya dilihat)
    R = St(); L = [(0, 0, h) for h in (-.2, .9, 2.0, 3.1, 4.0)] + [(0, .84 * (1 - math.cos(a)), 4.0 + .95 * math.sin(a)) for a in (.35, .7, 1.05, 1.4, 1.75)]; bambu(R, L, .028)
    N, M = 22, 7; tepi = lambda h: 0.03 if h < 4 else .84 * (1 - math.sqrt(max(0, 1 - ((h - 4) / .95) ** 2))); V = []
    for i in range(N):
        h = 1.25 + 3.62 * i / (N - 1); a = tepi(h); b = .8 + .05 * math.sin(h * 3.1); b = max(a + .05, b if h < 4.2 else .84)
        for j in range(M): t = j / (M - 1); V.append((.075 * t * math.sin(h * 3.4 + t * 2.2) + .03 * math.sin(h * 8 + t * 4) * t, a + (b - a) * t, h - .12 * t * (1 - i / N) + .02 * math.sin(t * 9 + h)))
    F = lambda pilih: [(i * M + j, i * M + j + 1, (i + 1) * M + j + 1, (i + 1) * M + j) for i in range(N - 1) for j in range(M - 1) if pilih(i, j)]; lis = lambda i, j: j == M - 2 or i in (0, 9, 10)
    R.tambah(V, F(lambda i, j: not lis(i, j)), 'cat_tembok', True); R.tambah(V, F(lis), 'kain_putih', True); [R.searah.add((m, True)) for m in ('cat_tembok', 'kain_putih')]; R.rinci(lambda: [R.balok((0, 0, h), (0, .06, h), .006, 'putih', 3) for h in (1.3, 2.0, 2.7, 3.4)]); return R
def gp_bendera(): # tiang bambu 3,4 m di depan rumah; kain merah putihnya berkibar dari pagar.js
    R = St(); bambu(R, [(0, 0, -.15), (0, 0, .9), (0, 0, 1.8), (0, 0, 2.65), (0, 0, 3.4)], .024); R.rinci(lambda: [R.balok((0, 0, h), (.02, .03, h), .006, 'putih', 3) for h in (2.78, 3.26)]); return R
def gp_rumbai(): # rumbai bendera kecil merah putih bersilang di atas gang; tiga tiang bambu berbalut kain bersusun (Juraganan I, Uranium; Street View, hanya dilihat). Panjang 5,2 m, disambung berselang-seling
    R = St(); A = random.Random(3); T = [(-2.6, -2.2), (0, 2.2), (2.6, -2.2)]; H = 3.72
    for u, v in T:
        bambu(R, [(u, v, h) for h in (-.15, 1.0, 2.0, 3.0, 3.95)], .026)
        for k in range(6): h = 1.32 + k * .4; a = A.random(); R.loft([[(u + r * (1 + .22 * math.sin(3 * t + a * 6)) * math.cos(t), v + r * (1 + .22 * math.sin(3 * t + a * 6)) * math.sin(t), z) for t in [i / 9 * math.tau for i in range(9)]] for r, z in ((.095, h), (.085, h + .1), (.05, h + .3), (.03, h + .41))], 'kain_putih' if k % 2 else 'kain_merah', False, False, True)
    for (u0, v0), (u1, v1) in zip(T, T[1:]):
        P = lambda t: (u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, H - 1.5 * t * (1 - t)); L = math.hypot(u1 - u0, v1 - v0); n = 19; e = .098 / L; R.rinci(lambda: [R.balok(P(i / 8), P((i + 1) / 8), .005, 'putih', 3) for i in range(8)])
        for i in range(n): t = (i + .5) / n; a, b = P(t - e), P(t + e); s = .1 * A.random() + .03; c = ((a[0] + b[0]) / 2 + s, (a[1] + b[1]) / 2 + s * .5, a[2] - .27); R.tambah([a, b, c], [(0, 1, 2)], 'putih' if i % 2 else 'cat_merah')
    return R
def gp_pos(): # pos keamanan RW: tembok putih berlis merah, alas batu, atap dak merah menjorok, papan kuning, jendela, pintu cokelat; muka u+ (Jalan Danau Dibawah, hanya dilihat)
    R = St(); a, b = .85, 1.05; R.bal(-a - .06, a + .06, -b - .06, b + .06, -.1, .5, 'batu_kali'); R.bal(-a, a, -b, b, .5, 2.5, 'putih'); R.bal(-a - .012, a + .012, -b - .012, b + .012, .5, .6, 'cat_besi'); R.bal(-a - .3, a + .5, -b - .3, b + .3, 2.5, 2.72, 'cat_besi'); R.bal(-a - .24, a + .44, -b - .24, b + .24, 2.72, 2.74, 'beton')
    R.bal(a, a + .02, .1, .86, .0, 1.98, 'kayu'); R.bal(a + .02, a + .035, .17, .79, .12, 1.9, 'dek_kayu'); R.bal(a, a + .03, -.84, .02, .93, 1.86, 'kayu'); R.bal(a + .03, a + .036, -.78, -.04, .99, 1.8, 'kaca_gelap'); R.bal(a, a + .16, -.88, .06, .86, .92, 'granit'); R.bal(a + .06, a + .5, .05, .9, -.1, .12, 'beton')
    R.bal(a, a + .03, -.92, .92, 2.02, 2.42, 'kuning_cat'); kata(R, 'POS KEAMANAN', a + .034, 0, 2.24, .115, 1, 'cat_merah', 1.6); kata(R, 'TAMU WAJIB LAPOR 1 x 24 JAM', a + .034, 0, 2.09, .065, 1, 'hitam_kilap', 1.7)
    for e in (-1, 1): R.bal(-.5, .4, *sorted((e * b, e * (b + .025))), 1.0, 1.8, 'kayu'); R.bal(-.44, .34, *sorted((e * (b + .025), e * (b + .031))), 1.06, 1.74, 'kaca_gelap')
    R.rinci(lambda: (R.bal(a + .036, a + .044, -.43, -.39, .99, 1.8, 'kayu'), R.putar([(.022, 1.0), (.022, 1.05)], 'emas', 8, a + .05, .24), R.bal(a + .1, a + .2, -.35, .35, 2.45, 2.5, 'lampu_putih'), [R.bal(a + .035, a + .04, .2 + i * .3, .46 + i * .3, h, h + .5, 'kayu') for i in range(2) for h in (.25, 1.25)])); return R
def jl_cermin(): # cermin cembung di tikungan: tiang jingga bergelang putih, cermin 80 cm bertudung; muka u+
    R = St(); R.putar([(.14, -.05), (.14, .08), (.05, .12)], 'beton', 12); hs = (.05, .7, .95, 1.6, 1.85, 2.62); [R.putar([(.038, a), (.038, b)], m, 12, atas=b > 2.6) for a, b, m in zip(hs, hs[1:], ('jingga_cat', 'putih', 'jingga_cat', 'putih', 'jingga_cat'))]; n = 28; c = 2.3
    cincin = lambda r, u: [(u, r * math.cos(k / n * math.tau), c + r * math.sin(k / n * math.tau)) for k in range(n)]
    R.loft([cincin(r, .1 + .1 * math.sqrt(max(0, 1 - (r / .42) ** 2))) for r in (.4, .36, .29, .2, .1, .01)], 'cermin', True, False, True); R.loft([cincin(.4, .1), cincin(.44, .125), cincin(.46, .1), cincin(.45, .05), cincin(.3, .04)], 'jingga_cat', True, False, True)
    T = [k / 16 * math.pi for k in range(17)]; R.loft([[(u, r * math.cos(t), c + r * math.sin(t)) for t in T] + [(u, (r - .012) * math.cos(t), c + (r - .012) * math.sin(t)) for t in reversed(T)] for u, r in ((.06, .465), (.27, .5))], 'jingga_cat', True, True); R.balok((0, 0, c - .1), (.06, 0, c - .1), .03, 'baja', 6); return R
def seng(R, u0, h0, u1, h1, v0, v1, m='seng_karat', n=26, a=.018): # lembar seng gelombang miring dari (u0, h0) ke (u1, h1)
    P = [(v0 + (v1 - v0) * i / n, a * (1 if i % 2 else -1)) for i in range(n + 1)]; R.loft([[(u, v, h + z) for v, z in P] + [(u, v, h + z - .006) for v, z in reversed(P)] for u, h in ((u0, h0), (u1, h1))], m, True, True)
def terpal(R, u0, h0, u1, h1, v0, v1, turun=.1, N=7, M=9, m='cat_besi'): # kain terpal melendut
    V = []
    for i in range(N):
        for j in range(M): a, b = i / (N - 1), j / (M - 1); V.append((u0 + (u1 - u0) * a, v0 + (v1 - v0) * b, h0 + (h1 - h0) * a - turun * math.sin(a * math.pi) * (.5 + .5 * math.sin(b * math.pi)) + .02 * math.sin(b * 17 + a * 5) - (.12 + .04 * math.sin(j * 2.3) if i == N - 1 else 0)))
    R.tambah(V, [(i * M + j, (i + 1) * M + j, (i + 1) * M + j + 1, i * M + j + 1) if (u1 > u0) else (i * M + j, i * M + j + 1, (i + 1) * M + j + 1, (i + 1) * M + j) for i in range(N - 1) for j in range(M - 1)], m, True); R.searah.add((m, True))
def bangku(R, u, v, w, m='dek_kayu'): R.bal(u - .13, u + .13, v - w / 2, v + w / 2, .42, .455, m); [R.balok((u + a, v + b * (w / 2 - .08), 0), (u + a * .8, v + b * (w / 2 - .08), .42), .018, 'kayu', 4) for a in (-.11, .11) for b in (-1, 1)]
def wr_seng(): # warung semi permanen: rangka kayu, dinding triplek dan seng, atap seng karat, terpal di depan, toples, saset bergantung, galon, tabung gas; muka u+
    R = St(); A = random.Random(5); [R.balok((u, v, 0), (u, v, h), .032, 'kayu', 4) for u, h in ((-.95, 2.3), (.75, 2.62)) for v in (-1.45, 0, 1.45)]; seng(R, -1.1, 2.3, 1.05, 2.7, -1.62, 1.62); [R.balok((u, -1.55, h), (u, 1.55, h), .025, 'kayu', 4) for u, h in ((-.95, 2.28), (.75, 2.59))]
    R.bal(-.97, -.94, -1.45, 1.45, .0, 2.25, 'dek_kayu'); [R.loft([[(u, v + d, h) for u, h in ((-.95, 0), (.35, 0), (.35, 1.0 if v > 0 else 2.45), (-.95, 1.0 if v > 0 else 2.25))] for d in (-.012, .012)], 'cat_tembok', True, True) for v in (-1.46, 1.46)]
    terpal(R, .85, 2.55, 2.15, 2.12, -1.6, 1.6); [R.balok((2.1, v, 0), (2.1, v, 2.14), .02, 'kayu', 5) for v in (-1.5, 1.5)]
    R.bal(.38, .44, -1.45, 1.45, 0, .92, 'biru_cat'); R.bal(.0, .52, -1.5, 1.5, .92, .96, 'dek_kayu'); R.bal(-.93, -.66, -1.4, 1.4, 1.0, 1.03, 'dek_kayu'); R.bal(-.93, -.66, -1.4, 1.4, 1.5, 1.53, 'dek_kayu')
    for k in range(6): v = -1.2 + k * .27; R.putar([(.085, .96), (.09, 1.0), (.09, 1.16), (.07, 1.2)], ('kaca_bening', 'jingga_cat', 'kaca_bening', 'kuning_cat', 'kaca_bening', 'krem')[k], 10, .32, v); R.putar([(.075, 1.2), (.075, 1.24), (0, 1.25)], 'cat_merah' if k % 2 else 'hijau_tua', 10, .32, v)
    for k in range(13): m = KAIN[A.randrange(6)]; v = -1.3 + k * .2; R.bal(-.86, -.74, v - .05, v + .05, 1.03, 1.03 + .16 + .14 * A.random(), m); R.bal(-.86, -.74, v - .06, v + .06, 1.53, 1.53 + .14 + .16 * A.random(), KAIN[A.randrange(6)])
    for k in range(12): v = -1.35 + k * .245; R.bal(.7, .705, v - .055, v + .055, 2.5 - .5 - .22 * A.random(), 2.5, ('cat_merah', 'kuning_cat', 'hijau_tua', 'biru_cat', 'putih', 'jingga_cat')[k % 6]) # renceng saset
    R.balok((.2, .4, 2.5), (.2, .4, 2.24), .006, 'hitam_kilap', 4); R.putar([(.0, 2.12), (.04, 2.15), (.045, 2.19), (.02, 2.25)], 'lampu_putih', 8, .2, .4); bangku(R, 1.0, -.55, 1.5)
    R.putar([(.14, 0), (.15, .05), (.15, .3), (.12, .4), (.05, .44), (.05, .5), (0, .5)], 'biru_cat', 14, .75, 1.2); R.putar([(.13, 0), (.15, .04), (.15, .26), (.11, .34), (.06, .36), (.07, .44), (0, .44)], 'hijau_pucat', 14, .78, .8); R.putar([(.13, 0), (.105, .42), (.15, .43), (.15, .46), (0, .46)], 'merah_plastik', 10, 1.45, .75); return R
def wr_tenda(): # warung tenda pecel lele: rangka pipa, terpal berpuncak, spanduk kain bertulisan di depan dan samping, meja panjang, bangku plastik, gerobak kompor; muka u+
    R = St(); [R.balok((u, v, 0), (u, v, 2.25), .022, 'baja_tua', 6) for u in (-1.35, 1.35) for v in (-1.9, 1.9)]; R.balok((0, -2.0, 2.85), (0, 2.0, 2.85), .022, 'baja_tua', 6); [R.balok((0, v, 2.85), (e * 1.5, v, 2.2), .018, 'baja_tua', 5) for v in (-1.9, 1.9) for e in (-1, 1)]
    terpal(R, 0, 2.9, 1.75, 2.2, -2.1, 2.1, .06); terpal(R, 0, 2.9, -1.75, 2.2, -2.1, 2.1, .06)
    K = lambda V, f: R.tambah([f(a, h) for a, h in V], [tuple(range(len(V)))], 'kain_putih'); gel = lambda a: .025 * math.sin(a * 9)
    for v0, v1, h0, h1 in ((-1.9, 1.9, .55, 1.62),): n = 16; X = [v0 + (v1 - v0) * i / n for i in range(n + 1)]; [R.loft([[(1.4 + gel(X[i]) + d, X[i], h0), (1.4 + gel(X[i + 1]) + d, X[i + 1], h0), (1.4 + gel(X[i + 1]) + d, X[i + 1], h1), (1.4 + gel(X[i]) + d, X[i], h1)] for d in (0, .01)], 'kain_putih', True, True) for i in range(n)]
    for s in (-1, 1): R.loft([[(u, s * 1.92 + d, h) for u, h in ((-1.3, .55), (1.3, .55), (1.3, 1.62), (-1.3, 1.62))] for d in (0, .01 * s)], 'kain_putih', True, True)
    kata(R, 'PECEL LELE', 1.44, 0, 1.18, .3, 1, 'cat_merah', 3.2, naik=.02); kata(R, 'AYAM GORENG  -  NASI UDUK', 1.44, 0, .92, .13, 1, 'biru_cat', 3.2, naik=.02); kata(R, 'SEDIA: LALAPAN, TAHU, TEMPE', 1.44, 0, .7, .1, 1, 'hijau_tua', 2.9, naik=.02)
    R.bal(-.25, .45, -1.5, 1.2, .72, .75, 'dek_kayu'); [R.balok((u, v, 0), (u, v, .72), .02, 'baja_tua', 5) for u in (-.18, .38) for v in (-1.4, 1.1)]; [R.putar([(.13, 0), (.105, .42), (.15, .43), (.15, .46), (0, .46)], ('merah_plastik', 'biru_cat')[k % 2], 9, u, -1.25 + k * .55) for k in range(5) for u in (-.55, .78)]
    R.bal(-1.2, -.6, .3, 1.7, .1, .85, 'cat_merah'); R.bal(-1.24, -.56, .26, 1.74, .85, .89, 'baja_sikat'); R.putar([(.1, .93), (.24, 1.0), (.27, 1.04), (.24, 1.03), (.05, .96), (0, .955)], 'besi_hitam', 16, -.9, .7); R.bal(-1.15, -.7, 1.15, 1.65, .89, 1.3, 'kaca'); [R.putar([(.03, .75), (.035, .88), (.012, .95), (.012, .98), (0, .98)], m, 8, .1, v) for v, m in ((-1.0, 'cat_merah'), (-.88, 'hitam_kilap'), (.4, 'cat_merah'), (.5, 'hijau_tua'))]
    for v in (-.9, .8): R.balok((0, v, 2.84), (0, v, 2.45), .006, 'hitam_kilap', 4); R.putar([(.0, 2.3), (.045, 2.34), (.05, 2.39), (.02, 2.46)], 'lampu_putih', 8, 0, v)
    return R
def jb_tembok(): # tembok beton rendah di tepi kali 2 m, bercat merah atau biru (Street View Jalan Tambora VIII)
    R = St(); R.loft([[(u, v, h) for v, h in ((-.2, -.15), (.2, -.15), (.17, .12), (.15, .66), (.18, .7), (.18, .8), (.14, .83), (-.14, .83), (-.18, .8), (-.18, .7), (-.15, .66), (-.17, .12))] for u in (-1, -.34, .34, 1)], 'cat_tembok', True, True); return R
def jb_rel(): # pagar pipa di tepi kali: tiang pipa dan tiga batang mendatar di atas bibir beton
    R = St(); R.bal(-1, 1, -.11, .11, -.15, .16, 'beton'); [R.balok((u, 0, .1), (u, 0, 1.02), .03, 'cat_besi', 8) for u in (-.98,)]; [R.balok((-1, 0, h), (1, 0, h), r, 'cat_besi', 8) for h, r in ((1.02, .03), (.72, .02), (.42, .02))]; return R
def jl_bolar(): R = St(); R.putar([(.13, -.1), (.13, .04), (.1, .08), (.095, .62), (.12, .66), (.13, .74), (.09, .84), (.0, .88)], 'beton', 16); R.rinci(lambda: R.putar([(.098, .5), (.104, .5), (.104, .57), (.098, .57)], 'kuning_cat', 16)); return R
def jl_sampah(): # tiga tong pilah di rangka
    R = St()
    for i, m in enumerate(('cat_hijau', 'kuning_cat', 'cat_merah')): v = (i - 1) * .46; R.putar([(.15, .18), (.185, .78), (.195, .8), (.17, .8)], m, 14, 0, v, atas=False); R.putar([(.19, .8), (.17, .92), (.06, .98), (.0, .99)], m, 14, 0, v); R.rinci(lambda: R.bal(.13, .19, v - .09, v + .09, .83, .9, 'hitam_kilap'))
    R.pipa([(0, -.76, 0), (0, -.76, 1.02), (0, .76, 1.02), (0, .76, 0)], .022, 'baja', 6); R.bal(-.05, .05, -.76, .76, .1, .13, 'baja'); return R
def gang_jemuran(): # jemuran di depan rumah: dua tiang bambu, tali, baju
    R = St(); [R.pipa([(-.25, v, 0), (0, v, 1.85), (.25, v, 0)], .02, 'kayu', 6) for v in (-1.2, 1.2)]; R.balok((0, -1.35, 1.8), (0, 1.35, 1.8), .018, 'kayu', 6)
    for i, (m, w, h, t) in enumerate((('biru_cat', .5, .62, 1), ('putih', .46, .6, 1), ('cat_merah', .5, .66, 1), ('krem', .34, .85, 0), ('hijau_pucat', .52, .6, 1))):
        c = -1.0 + i * .5; n = 6; baju = [(-w / 2, 0), (-w / 2 - .1, -.2), (-w / 2 - .02, -.24), (-w / 2 + .05, -.15), (-w / 2 + .05, -h), (w / 2 - .05, -h), (w / 2 - .05, -.15), (w / 2 + .02, -.24), (w / 2 + .1, -.2), (w / 2, 0)] if t else [(-w / 2, 0), (-w / 2, -h), (w / 2, -h), (w / 2, 0)]
        R.loft([[(.02 * s + .035 * math.sin(v * 9 + i) * -h_, c + v * .86, 1.82 + h_) for v, h_ in baju] for s in (-1, 1)], m, True, True)
    return R
def gang_kanopi(): # tritis seng gelombang 3 m di atas teras gang: rangka hollow, dua tiang; dinding di u = 0, menjorok ke u+
    R = St(); n = 30; f = lambda u: 2.95 - u * .16; P = [(-1.5 + 3 * i / n, .016 * (1 if i % 2 else -1)) for i in range(n + 1)]; R.loft([[(u, v, f(u) + z) for v, z in P] + [(u, v, f(u) + z - .006) for v, z in reversed(P)] for u in (0, 1.75)], 'seng_karat', True, True)
    [R.balok((u, -1.48, f(u) - .06), (u, 1.48, f(u) - .06), .02, 'baja_tua', 4) for u in (.05, .9, 1.7)]; [R.balok((.02, v, f(.02) - .06), (1.72, v, f(1.72) - .06), .02, 'baja_tua', 4) for v in (-1.46, 0, 1.46)]; [R.balok((1.66, v, 0), (1.66, v, f(1.66) - .06), .024, 'baja_tua', 6) for v in (-1.44, 1.44)]; return R
def gang_pot(): # deret pot tanah liat, ember cat, dan bak semen di tepi gang; daunnya menyusul di pagar.js
    R = St()
    for v, r, h, m in ((-.8, .17, .3, 'genteng'), (-.38, .15, .34, 'putih'), (.02, .19, .27, 'genteng'), (.46, .16, .3, 'biru_cat'), (.86, .2, .33, 'beton')): R.putar([(r * .72, 0), (r * .98, h - .05), (r * 1.08, h - .05), (r * 1.08, h), (r * .92, h), (r * .9, h - .04)], m, 14, 0, v, atas=False); R.putar([(r * .91, h - .045), (0, h - .02)], 'tanah', 12, 0, v)
    return R
def gerobak(): # gerobak kaki lima: kotak kayu bercat, kaca, atap, roda sepeda, terpal
    R = St(); R.bal(-.42, .42, -.75, .75, .5, 1.0, 'cat_besi'); R.bal(-.46, .46, -.79, .79, 1.0, 1.05, 'baja_sikat'); [R.bal(a - .02, a + .02, b - .02, b + .02, 1.05, 1.95, 'cat_besi') for a in (-.4, .4) for b in (-.72, .72)]; R.bal(-.36, .36, -.7, .1, 1.08, 1.55, 'kaca'); R.loft([[(u, v, h) for u, h in ((-.62, 1.92), (0, 2.12), (.62, 1.92), (.62, 1.89), (0, 2.09), (-.62, 1.89))] for v in (-.95, .95)], 'seng_biru', True, True)
    [R.pipa([(s * .46, .45 + .3 * math.cos(a * math.pi / 8), .31 + .3 * math.sin(a * math.pi / 8)) for a in range(17)], .018, 'hitam_kilap', 5) for s in (-1, 1)]; R.balok((-.46, .45, .31), (.46, .45, .31), .014, 'baja', 6); R.balok((-.36, -.66, 0), (-.36, -.66, .5), .02, 'kayu', 4); R.balok((.36, -.66, 0), (.36, -.66, .5), .02, 'kayu', 4); [R.balok((s * .36, -.75, .92), (s * .36, -1.15, .96), .018, 'kayu', 6) for s in (-1, 1)]; R.balok((-.4, -1.15, .96), (.4, -1.15, .96), .018, 'kayu', 6)
    R.rinci(lambda: ([R.balok((s * .46, .45, .31), (s * .46, .45 + .29 * math.cos(a * math.pi / 5), .31 + .29 * math.sin(a * math.pi / 5)), .004, 'baja', 3) for s in (-1, 1) for a in range(10)], [R.putar([(.05, 1.05), (.05, 1.22), (.02, 1.3), (.02, 1.36)], m, 10, .1, v) for v, m in ((.25, 'cat_merah'), (.38, 'hijau_tua'), (.51, 'jingga_cat'))], R.putar([(.14, 1.05), (.15, 1.24), (.0, 1.26)], 'baja_sikat', 14, -.12, .48))); return R
# ---- taman Monas (Street View Maret 2017 dan Juni 2020, hanya dilihat) ----
def tm_pot(): # pot beton krem 90 cm berbibir, untuk bunga kertas
    R = St(); R.loft([[(x * w, y * w, h) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, h in ((.3, 0), (.3, .08), (.25, .1), (.36, .62), (.45, .64), (.45, .78), (.38, .78), (.37, .7))], 'krem', False, True); R.bal(-.37, .37, -.37, .37, .66, .7, 'tanah'); R.rinci(lambda: [R.bal(*((-.2, .2, *sorted((s * .3, s * .345))) if k else (*sorted((s * .3, s * .345)), -.2, .2)), .24, .48, 'putih') for s in (-1, 1) for k in (0, 1)]); return R
def tm_lampu(): # lampu taman 4,2 m: tiang besi hitam di umpak, dua lengan melengkung, dua lentera bola
    R = St(); R.loft([[(x * w, y * w, h) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, h in ((.22, -.1), (.22, .22), (.16, .3))], 'beton', True, True); R.putar([(.12, .3), (.12, .5), (.08, .62), (.065, 1.0), (.05, 3.7), (.07, 3.74), (.03, 4.05), (.0, 4.2)], 'besi_hitam', 12)
    for s in (-1, 1): R.pipa([(0, 0, 3.55), (0, s * .22, 3.78), (0, s * .45, 3.82), (0, s * .55, 3.72)], .022, 'besi_hitam', 6); R.putar([(.05, 3.42), (.17, 3.5), (.18, 3.62), (.1, 3.71)], 'lampu_hangat', 12, 0, s * .55); R.putar([(.2, 3.62), (.13, 3.73), (.03, 3.8)], 'besi_hitam', 12, 0, s * .55)
    return R
def tm_sorot(): # tiang sorot 18 m dengan enam lampu di mahkota bundar
    R = St(); R.bal(-.4, .4, -.4, .4, -.2, .18, 'beton'); R.putar([(.21, .18), (.16, 6), (.12, 12), (.085, 18)], 'baja_tua', 12); R.rinci(lambda: R.bal(.12, .24, -.12, .12, 1.0, 1.7, 'panel_abu')); R.pipa([(.75 * math.cos(a), .75 * math.sin(a), 17.6) for a in [i / 14 * math.tau for i in range(15)]], .035, 'baja', 6); [R.balok((0, 0, 17.4), (.75 * math.cos(i * math.pi / 2), .75 * math.sin(i * math.pi / 2), 17.6), .025, 'baja', 5) for i in range(4)]
    for i in range(6): a = i / 6 * math.tau; c, s = math.cos(a), math.sin(a); W = lambda k, d, h: [(c * (.85 + d) - s * v * k, s * (.85 + d) + c * v * k, 17.62 + h + z * k) for v, z in ((-.26, -.2), (.26, -.2), (.26, .2), (-.26, .2))]; R.loft([W(.6, -.14, .06), W(1, .06, 0)], 'baja_tua', True, True); R.loft([W(.88, .061, 0), W(.88, .075, 0)], 'lampu_putih')
    return R
def tm_hoarding(): # pagar proyek MRT 2 x 2,4 m: panel baja putih dengan pita biru, kaki beton
    R = St(); R.loft([[(-.02 + .02 * (i % 4 in (1, 2)), -1 + i / 24 * 2, h) for i in range(25)] + [(.03, 1, h), (.03, -1, h)] for h in (.12, 1.55)], 'putih', False, False); R.loft([[(-.02 + .02 * (i % 4 in (1, 2)), -1 + i / 24 * 2, h) for i in range(25)] + [(.03, 1, h), (.03, -1, h)] for h in (1.55, 2.1)], 'biru_cat', False, False); R.loft([[(-.02 + .02 * (i % 4 in (1, 2)), -1 + i / 24 * 2, h) for i in range(25)] + [(.03, 1, h), (.03, -1, h)] for h in (2.1, 2.4)], 'putih', True, False)
    R.rinci(lambda: ([R.balok((.06, v, 0), (.06, v, 2.35), .03, 'baja', 6) for v in (-.98, 0)], [R.balok((.06, v, 1.7), (.85, v, .1), .025, 'baja', 5) for v in (-.98,)], R.bal(.6, 1.05, -1.15, -.8, -.05, .25, 'beton'))); return R
# ---- lahan kosong (kota/lahan.js): alat proyek, alat bermain RPTRA, dan makam TPU menurut foto proyek gedung Jakarta, RPTRA, dan TPU Karet Bivak ----
def rangka(R, P, Q, w, t, n, m, r=.055, r2=.032): # batang rangka persegi dari P ke Q (bidang u-h), lebar w (v), tebal t, n ruas
    d = [q - p for p, q in zip(P, Q)]; L = math.hypot(d[0], d[1]); e = (d[0] / L, d[1] / L); k = (-e[1], e[0]); T = lambda i, a, b: (P[0] + d[0] * i / n + k[0] * t * b, a * w / 2, P[1] + d[1] * i / n + k[1] * t * b)
    [R.balok(T(0, a, b), T(n, a, b), r, m, 4) for a in (-1, 1) for b in (-.5, .5)]
    for i in range(n): z = i % 2; [R.balok(T(i, a, -.5 if z else .5), T(i + 1, a, .5 if z else -.5), r2, m, 3) for a in (-1, 1)]; [R.balok(T(i, -1 if z else 1, b), T(i + 1, 1 if z else -1, b), r2, m, 3) for b in (-.5, .5)]
def py_krane(): # menara krane lengan mendongak: tiang rangka kuning 39 m, kabin merah, lengan 42 m, pemberat beton
    R = St(); R.bal(-3, 3, -3, 3, -.3, .7, 'beton'); rangka(R, (0, .7), (0, 39), 1.9, 1.9, 20, 'kuning_cat', .095, .05); R.putar([(1.25, 39), (1.25, 39.7), (.9, 39.8), (.9, 40.3)], 'baja_tua', 16); R.bal(-7.2, 1.6, -1.1, 1.1, 40.3, 40.75, 'cat_merah'); R.bal(-7, -4.6, -.95, .95, 40.75, 43, 'beton'); R.bal(-4.3, -2.4, -.9, .9, 40.75, 42.1, 'cat_merah')
    R.bal(.1, 1.9, 1.15, 2.5, 40.0, 42.1, 'cat_merah'); R.bal(1.9, 1.93, 1.25, 2.4, 40.6, 41.95, 'kaca_gelap'); R.bal(.3, 1.7, 2.5, 2.53, 40.7, 41.9, 'kaca_gelap')
    a = math.radians(58); J = (1.2 + 42 * math.cos(a), 40.7 + 42 * math.sin(a)); rangka(R, (1.2, 40.7), J, 1.3, 1.2, 22, 'kuning_cat', .07, .036); [R.balok((-1.2, v, 40.75), (-2.8, v * .4, 49), .11, 'cat_merah', 4) for v in (-.8, .8)]; [R.balok((-6.4, v, 40.75), (-2.8, v * .4, 49), .08, 'cat_merah', 4) for v in (-.8, .8)]
    [R.balok((-2.8, v, 49), (J[0] - .4, v, J[1]), .03, 'baja_tua', 4) for v in (-.3, .3)]; R.balok((J[0] + .3, 0, J[1]), (J[0] + .3, 0, 24), .025, 'baja_tua', 4); R.bal(J[0] + .05, J[0] + .55, -.16, .16, 23.1, 24, 'kuning_cat'); R.bal(J[0] - .1, J[0] + .1, -.1, .1, J[1] + .5, J[1] + .75, 'lampu_merah'); return R
def py_ekskavator(): # ekskavator 20 ton kuning: rantai, rumah mesin, kabin kaca di kiri, lengan dan keruk menapak tanah
    R = St()
    for s in (-1, 1):
        P = [(-1.95, .5), (-1.7, .12), (-1.45, .02), (1.45, .02), (1.75, .14), (2.0, .52), (1.72, .86), (1.4, .93), (-1.4, .93), (-1.7, .86)]; R.sapuv(P, *sorted((s * .8, s * 1.4)), 'hitam_kilap'); R.sapuv([(u * .86, .47 + (h - .47) * .62) for u, h in P], *sorted((s * 1.36, s * 1.415)), 'baja_tua')
        R.rinci(lambda: [R.bal(u - .035, u + .035, *sorted((s * .78, s * 1.42)), h, h + .03, 'baja_tua') for u in [-1.4 + .2 * k for k in range(15)] for h in (.0, .93)])
    R.putar([(.75, .8), (.75, 1.08), (.6, 1.1)], 'baja_tua', 18); R.bal(-1.1, 1.1, -.8, .8, .45, .82, 'besi_hitam'); R.bal(-2.5, 1.45, -1.3, 1.3, 1.08, 1.3, 'besi_hitam')
    R.sapuv([(-2.75, 1.25), (-.45, 1.25), (-.45, 2.25), (-2.45, 2.25), (-2.75, 1.95)], -1.32, 1.32, 'kuning_cat'); R.bal(-.45, 1.3, .35, 1.32, 1.3, 2.0, 'kuning_cat')
    R.sapuv([(-.35, 1.3), (1.42, 1.3), (1.5, 1.95), (1.05, 3.0), (-.35, 3.0)], -1.32, -.36, 'kuning_cat'); R.sapuv([(-.2, 2.0), (1.28, 2.0), (.95, 2.86), (-.2, 2.86)], -1.335, -.345, 'kaca_gelap'); R.loft([[(1.515, v, 1.98) for v in (-1.22, -.46)] + [(1.12, v, 2.9) for v in (-.46, -1.22)], [(1.53, v, 1.98) for v in (-1.22, -.46)] + [(1.135, v, 2.9) for v in (-.46, -1.22)]], 'kaca_gelap', True, True)
    R.balok((-1.7, .7, 2.25), (-1.7, .7, 2.75), .07, 'besi_hitam', 8)
    lengan = lambda L, w, v0: R.loft([[(u - n[0] * t, v0 + k * w, h - n[1] * t) for k, t in ((-1, -t_), (1, -t_), (1, t_), (-1, t_))] for u, h, t_, n in L], 'kuning_cat', True, True)
    lengan([(1.0, 1.75, .2, (-.75, .66)), (2.5, 3.5, .36, (-.6, .8)), (3.9, 4.35, .3, (-.25, .97)), (6.2, 4.05, .16, (.2, .98))], .22, .1); lengan([(5.75, 4.75, .14, (.95, .3)), (6.2, 3.95, .27, (.97, .25)), (6.75, 1.5, .13, (.97, .22))], .17, .1)
    [R.balok((1.3, .1 + v, 1.55), (3.1, .1 + v, 3.55), .075, 'baja', 8) for v in (-.33, .33)]; R.balok((3.3, .1, 4.65), (5.7, .1, 4.75), .08, 'baja', 8); R.balok((6.0, .1, 4.35), (6.95, .1, 2.0), .06, 'baja', 8)
    R.sapuv([(6.7, 1.6), (7.05, 1.35), (7.0, .55), (6.55, .08), (5.95, .1), (5.75, .42), (5.95, .5), (6.4, .5), (6.62, .85)], -.5, .7, 'baja_tua'); R.rinci(lambda: [R.bal(5.62, 5.85, v - .04, v + .04, .3, .42, 'baja') for v in (-.42, -.16, .1, .36, .62)]); return R
def py_kontainer(): # kontainer kantor proyek 20 kaki: dinding bergelombang biru, pintu, jendela berteralis, AC, tangga
    R = St(); a, b, H = 3.03, 1.22, 2.6; n = 60; G = lambda s: [(-a + 2 * a * i / n, s * (b - .035 * (i % 4 in (1, 2)))) for i in range(n + 1)]
    R.loft([[(u, v, h) for u, v in G(1)[::-1] + G(-1)] for h in (.28, H + .06)], 'biru_cat', False, False); R.bal(-a - .02, a + .02, -b - .02, b + .02, .12, .3, 'besi_hitam'); R.bal(-a - .02, a + .02, -b - .02, b + .02, H + .04, H + .16, 'biru_cat'); [R.bal(*sorted((s * a, s * (a + .02))), -b, b, .3, H + .04, 'biru_cat') for s in (-1, 1)]; [R.bal(u - .09, u + .09, v - .09, v + .09, 0, H + .16, 'biru_cat') for u in (-a + .05, a - .05) for v in (-b + .05, b - .05)]
    R.bal(-2.3, -1.4, b - .01, b + .03, .32, 2.4, 'putih'); R.bal(-2.2, -1.5, b + .03, b + .04, 1.45, 2.2, 'kaca_gelap'); [(R.bal(u - .5, u + .5, b - .01, b + .03, 1.2, 2.15, 'putih'), R.bal(u - .44, u + .44, b + .03, b + .04, 1.26, 2.09, 'kaca_gelap')) for u in (.1, 1.9)]; R.bal(-2.45, -1.25, b, b + .7, .0, .2, 'dek_kayu'); R.bal(-.9, -.1, -b - .32, -b, 1.6, 2.15, 'putih'); R.bal(-2.7, -1.0, b, b + .9, 2.5, 2.53, 'seng_atap')
    R.rinci(lambda: ([R.bal(u - .5 + .12 * k, u - .485 + .12 * k, b + .05, b + .065, 1.24, 2.11, 'besi_hitam') for u in (.1, 1.9) for k in range(1, 9)])); return R
def py_bahan(): # tumpukan bahan: gundukan pasir, susunan bata, ikatan besi beton, papan cor
    R = St(); A = random.Random(3); n = 18; PR = [(1, 0), (.86, .28), (.6, .72), (.34, 1.06), (.12, 1.22), (.02, 1.25)]; g = [[1 + A.uniform(-.09, .09) for _ in range(n)] for _ in PR]; R.loft([[(-1.1 + 1.55 * r * g[k][i] * math.cos(i / n * math.tau), -.6 + 1.35 * r * g[k][i] * math.sin(i / n * math.tau), h * (1 + (g[k][i] - 1) * .7) - .03) for i in range(n)] for k, (r, h) in enumerate(PR)], 'kerikil', False, True, True)
    [R.bal(.9 + .02 * A.random(), 1.9 + .02 * A.random(), -1.4 + j * .72, -.72 + j * .72, .1 + k * .3, .39 + k * .3, 'bata') for j in range(2) for k in range(3 - j)]; R.bal(.85, 1.95, -1.45, .05, 0, .1, 'kayu')
    for k in range(3):
        for i in range(7 - k * 2): R.balok((-1.6, .95 + (i + k) * .075, .16 + k * .065), (2.4 + A.uniform(-.1, .1), .95 + (i + k) * .075 + A.uniform(-.03, .03), .16 + k * .065), .036, 'baja_tua', 5)
    [R.bal(u - .05, u + .05, .85, 1.6, 0, .12, 'kayu') for u in (-1.2, .3, 1.8)]; [R.bal(-.2 + A.uniform(-.05, .05), .7 + A.uniform(-.03, .03), -1.5, .3, .06 + k * .05, .1 + k * .05, 'dek_kayu') for k in range(9)]; return R
def tm_main(): # alat bermain RPTRA: menara perosotan atap merah, ayunan kuning dua dudukan, dan jungkat-jungkit
    R = St(); u0, v0 = -2.6, -1.6; t = 1.55; [R.balok((u0 + a, v0 + b, 0), (u0 + a, v0 + b, 2.75), .05, 'kuning_cat', 8) for a in (-.55, .55) for b in (-.55, .55)]; R.bal(u0 - .6, u0 + .6, v0 - .6, v0 + .6, t - .07, t, 'biru_cat')
    R.loft([[(u0 + a * w, v0 + b * w, h) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, h in ((.85, 2.7), (.78, 2.76), (.32, 3.25), (.3, 3.45), (.0, 3.7))], 'merah_plastik', True, True); [R.bal(u0 - .57, u0 + .57, *sorted((v0 + s * .55, v0 + s * .6)), t + .05, t + .75, 'merah_plastik') for s in (-1, 1)]
    L = [(u0 + .6, t), (u0 + 1.0, t - .1), (u0 + 1.9, .85), (u0 + 2.7, .32), (u0 + 3.25, .2), (u0 + 3.6, .2)]; R.loft([[(u, v0 + b, h + c) for b, c in ((-.3, .22), (-.26, .22), (-.22, .02), (.22, .02), (.26, .22), (.3, .22), (.26, -.05), (-.26, -.05))] for u, h in L], 'merah_plastik', True, True, True); R.balok((u0 + 1.9, v0, 0), (u0 + 1.9, v0, .82), .04, 'kuning_cat', 8)
    [R.balok((u0 - .62 - .5 * (1 - k), v0 + s * .3, 0 + t * 0), (u0 - .62, v0 + s * .3, t + .7), .03, 'kuning_cat', 6) for s in (-1, 1) for k in (0,)]; [R.balok((u0 - 1.12 + .5 * h / (t + .7), v0 - .3, h), (u0 - 1.12 + .5 * h / (t + .7), v0 + .3, h), .022, 'biru_cat', 6) for h in (.3, .6, .9, 1.2, 1.5)]
    a0, a1, w = -1.6, 1.9, 2.0; [R.balok((u, w + s * .75, 0), (u, w, 2.35), .045, 'kuning_cat', 8) for u in (a0, a1) for s in (-1, 1)]; R.balok((a0 - .1, w, 2.35), (a1 + .1, w, 2.35), .05, 'biru_cat', 8)
    for u in (-.75, 1.05): [R.balok((u + s * .22, w, 2.33), (u + s * .22, w + .12, .5), .012, 'baja_tua', 4) for s in (-1, 1)]; R.bal(u - .25, u + .25, w, w + .22, .46, .5, 'merah_plastik')
    R.balok((2.6, -1.5, .62), (2.6 + .0, 1.2, .48), .055, 'cat_hijau', 8); R.putar([(.2, 0), (.1, .3), (.09, .5)], 'kuning_cat', 10, 2.6, -.15); [(R.bal(2.42, 2.78, v - .16, v + .16, h, h + .05, 'merah_plastik'), R.balok((2.45, v - s * .3, h + .28), (2.75, v - s * .3, h + .28), .018, 'baja', 6), R.balok((2.6, v - s * .3, h), (2.6, v - s * .3, h + .28), .018, 'baja', 6)) for s, v, h in ((-1, -1.35, .66), (1, 1.05, .53))]; return R
def mk_dasar(R, m, w=.5, l=1.0, h=.32): # gundukan makam berumput pangkas rapat
    n = 8; PR = [(-1, 0), (-.96, .6), (-.7, .97), (0, 1.06), (.7, .97), (.96, .6), (1, 0)]; k_ = len(PR); V = [(u * l * (1 if abs(u) < .99 else 1), v * w * (1 - .1 * max(0, abs(u) - .8) / .2), q * h * (1 - max(0, abs(u) - .82) / .18 * .55) + .012 * math.sin(u * 13 + v * 7)) for u in [-1 + 2 * i / n for i in range(n + 1)] for v, q in PR]
    R.searah.add((m, True)); R.tambah(V, [(i * k_ + j, (i + 1) * k_ + j, (i + 1) * k_ + j + 1, i * k_ + j + 1) for i in range(n) for j in range(k_ - 1)], m, True); R.tambah([(s * l, v * w * .9, q * h * .45) for s in (-1, 1) for v, q in PR], [tuple(range(k_ - 1, -1, -1)), tuple(range(k_, 2 * k_))], m)
def mk_rumput(): # makam TPU Karet Bivak: gundukan rumput terpangkas, nisan granit hitam rebah di kepala
    R = St(); mk_dasar(R, 'rumput_pangkas'); R.bal(.68, 1.02, -.3, .3, 0, .36, 'granit_gelap'); R.loft([[(.66, -.27, .36), (.66, .27, .36), (.72, .27, .34), (.72, -.27, .34)], [(.9, -.27, .62), (.9, .27, .62), (.97, .27, .6), (.97, -.27, .6)]], 'hitam_kilap', True, True); return R
def mk_keramik(): # makam berbingkai keramik dengan dua nisan tegak
    R = St(); [R.bal(-1.02, 1.02, *sorted((s * .38, s * .54)), 0, .34, 'ubin_putih') for s in (-1, 1)]; [R.bal(*sorted((s * .86, s * 1.02)), -.38, .38, 0, .34, 'ubin_putih') for s in (-1, 1)]; R.bal(-.88, .88, -.4, .4, .1, .27, 'rumput_pangkas')
    for s in (-1, 1): R.loft([[(s * .94 - .035, v * k, h) for v in (-.2, .2)] + [(s * .94 + .035, v * k, h) for v in (.2, -.2)] for k, h in ((1, .34), (1, .72), (.8, .84), (.25, .93))], 'granit_gelap' if s > 0 else 'ubin_putih', True, True)
    return R
def mk_salib(): # makam Kristen: bingkai batu dan salib putih
    R = St(); R.bal(-1, 1, -.5, .5, 0, .24, 'granit'); R.bal(-.86, .7, -.36, .36, .24, .27, 'rumput_pangkas'); R.bal(.74, .98, -.2, .2, .24, .4, 'ubin_putih'); R.bal(.81, .91, -.055, .055, .4, 1.3, 'putih'); R.bal(.812, .908, -.3, .3, .92, 1.03, 'putih'); return R
# isi halaman gedung (kota/halaman.js): dinding di u = 0, benda menjorok ke u+
def hl_carport(): # carport rumah 3,2 x 4,9 m: dua tiang baja hitam, rangka hollow, atap polikarbonat susu bergelombang miring ke depan
    R = St(); f = lambda u: 3.02 - u * .075; n = 26; P = [(-1.6 + 3.2 * i / n, .012 * (1 if i % 2 else -1)) for i in range(n + 1)]
    R.loft([[(u, v, f(u) + .05 + z) for v, z in P] + [(u, v, f(u) + .044 + z) for v, z in reversed(P)] for u in (.0, 5.0)], 'kaca_susu', True, True)
    for v in (-1.52, 1.52): R.bal(4.5, 4.58, v - .04, v + .04, 0, f(4.54) - .04, 'besi_hitam'); R.balok((.02, v, f(.02) - .05), (4.96, v, f(4.96) - .05), .045, 'besi_hitam', 4); R.bal(4.42, 4.66, v - .12, v + .12, 0, .012, 'besi_hitam')
    [R.balok((u, -1.52, f(u) - .02), (u, 1.52, f(u) - .02), .026, 'besi_hitam', 4) for u in (.06, .85, 1.65, 2.45, 3.25, 4.05, 4.93)]
    R.sapuv([(4.98, f(5) - .02), (5.1, f(5) - .02), (5.12, f(5) + .1), (5.1, f(5) + .1), (5.08, f(5) + .0), (4.98, f(5) + .0)], -1.62, 1.62, 'seng_hitam'); R.pipa([(5.05, 1.5, f(5)), (4.62, 1.58, f(5) - .25), (4.62, 1.58, .1)], .035, 'putih', 8) # talang dan pipa airnya
    R.rinci(lambda: [R.balok((u, v, f(u) - .1), (u + .55 * k, v, f(u) - .6), .02, 'besi_hitam', 4) for v in (-1.52, 1.52) for u, k in ((3.98, 1),)] + [R.putar([(.0, f(2.2) - .1), (.11, f(2.2) - .09), (.11, f(2.2) - .05), (.0, f(2.2) - .04)], 'lampu_putih', 14, 2.2, 0)]); return R
def hl_lobi(): # kanopi turun penumpang 9 x 6,5 m: empat tiang baja abu, balok I, atap kaca, langit-langit bilah kayu dengan lampu tanam, lantai granit satu anak tangga dengan ram
    R = St(); h = 4.3; R.bal(0, 2.3, -4.6, 4.6, 0, .15, 'granit_gelap'); R.sapuv([(2.3, 0), (3.3, 0), (2.3, .15)], -4.6, -3.2, 'granit_gelap')
    for v in (-3.7, 3.7):
        for u in (1.9, 5.7): R.putar([(.2, .0), (.2, .5), (.13, .54), (.13, h)], 'baja_sikat', 18, u, v); R.putar([(.27, 0), (.27, .14)], 'granit_gelap', 18, u, v)
        R.bal(.0, 6.4, v - .11, v + .11, h, h + .34, 'panel_abu')
    [R.bal(u - .06, u + .06, -4.5, 4.5, h + .08, h + .3, 'panel_abu') for u in (.12, 1.7, 3.3, 4.9, 6.34)]
    R.bal(-.02, 6.6, -4.7, 4.7, h + .34, h + .37, 'kaca_susu'); [R.bal(*q, h + .22, h + .52, 'baja_sikat') for q in ((6.5, 6.6, -4.7, 4.7), (0, 6.5, -4.7, -4.6), (0, 6.5, 4.6, 4.7))]
    R.bal(.2, 1.62, -3.5, 3.5, h + .02, h + .07, 'kayu_bilah'); [R.putar([(.0, h - .004), (.09, h), (.09, h + .02)], 'lampu_hangat', 12, .9, v, atas=False) for v in (-2.6, -.9, .9, 2.6)]
    R.rinci(lambda: [R.bal(.35, 1.75, -.6, .6, .15, .162, 'hitam_kilap')] + [R.putar([(.03, .0), (.045, .0), (.045, .02), (.03, .85), (.0, .86)], 'baja_sikat', 10, 2.12, v) for v in (-1.5, 1.5, -2.9, 2.9)] + [R.balok((2.12, a, .8), (2.12, b, .8), .012, 'kain_merah', 6) for a, b in ((-2.9, -1.5), (1.5, 2.9))]); return R
def hl_motor(): # parkir motor beratap 6 x 2,6 m: tiang tunggal di belakang, lengan miring, atap spandek biru, palang tempat bersandar
    R = St(); f = lambda u: 2.35 + u * .14; n = 40; P = [(-3 + 6 * i / n, .014 * (1 if i % 2 else -1)) for i in range(n + 1)]; R.loft([[(u, v, f(u) + .08 + z) for v, z in P] + [(u, v, f(u) + .074 + z) for v, z in reversed(P)] for u in (-.1, 2.65)], 'seng_biru', True, True)
    for v in (-2.8, 0, 2.8): R.bal(.05, .15, v - .05, v + .05, 0, f(.1), 'baja_tua'); R.balok((.1, v, f(.1)), (2.55, v, f(2.55)), .04, 'baja_tua', 4); R.balok((.12, v, 1.6), (1.15, v, f(1.15) - .02), .028, 'baja_tua', 4); R.bal(-.05, .25, v - .15, v + .15, 0, .1, 'beton')
    [R.balok((u, -2.95, f(u) + .045), (u, 2.95, f(u) + .045), .024, 'baja_tua', 4) for u in (.1, .9, 1.75, 2.5)]; R.pipa([(.28, -2.8, .1), (.28, -2.8, .52), (.28, 2.8, .52), (.28, 2.8, .1)], .03, 'kuning_cat', 8)
    R.rinci(lambda: [R.balok((.3, -1.9, f(.3) - .05), (.3, 1.9, f(.3) - .05), .02, 'lampu_putih', 8)]); return R
def hl_drum(): # sudut gudang: palet kayu bertumpuk, tiga drum, dan karung
    R = St()
    for k in range(4):
        z = k * .145; [R.bal(u - .05, u + .05, -.6, .6, z + .022, z + .1, 'kayu') for u in (-.45, 0, .45)]; [R.bal(-.5, .5, v - .05, v + .05, z + .1, z + .122, 'kayu') for v in (-.55, -.28, 0, .28, .55)]; R.rinci(lambda: [R.bal(-.5, .5, v - .05, v + .05, z, z + .022, 'kayu') for v in (-.55, 0, .55)])
    for u, v, m in ((-.2, 1.1, 'biru_cat'), (.42, 1.22, 'merah'), (.02, 1.72, 'biru_cat')): R.putar([(.285, 0), (.29, .02), (.285, .28), (.3, .3), (.285, .32), (.285, .57), (.3, .59), (.285, .61), (.29, .87), (.27, .88), (.27, .86), (0, .86)], m, 22, u, v)
    for u, v, z in ((-.2, -1.05, .0), (.35, -1.1, .0), (.08, -1.08, .16)): R.loft([[(u + a * w, v + b * w * 1.4, z + h) for a, b in ((-.2, -.2), (.2, -.2), (.24, 0), (.2, .2), (-.2, .2), (-.24, 0))] for w, h in ((.8, 0), (1.05, .05), (1.05, .11), (.8, .16))], 'kain_putih', True, True, True)
    return R
PAGAR = dict(hl_carport=hl_carport, hl_lobi=hl_lobi, hl_motor=hl_motor, hl_drum=hl_drum, pg_besi=pg_besi, pg_bata=pg_bata, pg_tembok=pg_tembok, pg_brc=pg_brc, pg_seng=pg_seng, pg_bak=pg_bak, pr_hollow=pr_hollow, pr_plat=pr_plat, pr_klasik=pr_klasik, pr_roster=pr_roster, pr_g_hollow=pr_g_hollow, pr_g_plat=pr_g_plat, pr_g_klasik=pr_g_klasik, pg_pilar=pg_pilar, pg_daun=pg_daun, pg_pos=pg_pos, pg_portal=pg_portal, tiang_bendera=tiang_bendera,
    jl_separator=jl_separator, jl_mcb=jl_mcb, jl_air=jl_air, jl_bangku=jl_bangku, jl_bolar=jl_bolar, jl_sampah=jl_sampah, gang_jemuran=gang_jemuran, gang_kanopi=gang_kanopi, gang_pot=gang_pot, gerobak=gerobak, tm_pot=tm_pot, tm_lampu=tm_lampu, tm_sorot=tm_sorot, tm_hoarding=tm_hoarding, tm_main=tm_main, py_krane=py_krane, py_ekskavator=py_ekskavator, py_kontainer=py_kontainer, py_bahan=py_bahan, mk_rumput=mk_rumput, mk_keramik=mk_keramik, mk_salib=mk_salib)
KOTA = dict(**PAGAR, jb_pagar=jb_pagar, jb_rel=jb_rel, jb_tembok=jb_tembok, gp_gapura=gp_gapura, gp_besi=gp_besi, gp_palang=gp_palang, gp_pos=gp_pos, gp_atap=gp_atap, gp_seng=gp_seng, gp_umbul=gp_umbul, gp_bendera=gp_bendera, gp_rumbai=gp_rumbai, jl_cermin=jl_cermin, wr_seng=wr_seng, wr_tenda=wr_tenda, lp_terpal=lp_terpal, lp_payung=lp_payung, tol_gardu=tol_gardu, tol_lengan=tol_lengan, tol_atap=tol_atap, tol_ujung=tol_ujung, tol_gantri=tol_gantri, jpo_karat=jpo_karat, jpo_putih=jpo_putih, jpo_lama=jpo_lama, jpo_karat_jauh=lambda: jpo_jauh('cat_karat', 1.55), jpo_putih_jauh=lambda: jpo_jauh('putih', 2.4), jpo_lama_jauh=lambda: jpo_jauh('biru_cat', 1.7, 'seng_v'), jpo_tiang=jpo_tiang, jpo_bordes=jpo_bordes, jpo_pagar=jpo_pagar, jpo_anak=jpo_anak, halte=halte, halte_rambu=halte_rambu, halte_bendera=halte_bendera, etle_tiang=etle_tiang, etle_lengan=etle_lengan, etle_kamera=etle_kamera, etle_simpang=etle_simpang, etle_papan=etle_papan, tt_lili=tt_lili, tt_kucai=tt_kucai, tt_pagar=tt_pagar, tt_bak=tt_bak, tt_ujung=tt_ujung, tt_lidah=tt_lidah, tt_adam=tt_adam, tt_bunga=tt_bunga, rambu_tiang=rambu_tiang, rambu_bulat=rambu_bulat, rambu_wajik=rambu_wajik, rambu_kotak=rambu_kotak, rambu_pelat=rambu_pelat, rambu_ganjil=rambu_ganjil,
    tandu=tandu, kerucut=kerucut, ambulans_buka=ambulans_buka, laa_tiang=laa_tiang, laa_balok=laa_balok, laa_gantung=laa_gantung, laa_pendek=laa_pendek, laa_pipa=laa_pipa, laa_lengan=laa_lengan)
if __name__ == '__main__':
    if len(ARG) < 2: print('NAMA', *KOTA)
    else: kecil = ARG[1] in ('tandu', 'kerucut', 'ambulans_buka', 'tol_lengan') or ARG[1].startswith(('laa_', 'jpo_', 'pg_', 'pr_', 'jl_', 'gang_', 'gerobak', 'tm_', 'halte_', 'etle_', 'rambu_', 'tt_', 'jb_', 'lp_', 'gp_', 'wr_', 'mk_', 'hl_')) and ARG[1] not in ('laa_tiang', 'jpo_tiang', 'tm_sorot'); ekspor(KOTA[ARG[1]](), ARG[1], ARG[0], .6 if kecil else 3, 1 if kecil else 5, ('putih', 'jingga_cat') if kecil else ('plester', 'putih', 'beton', 'granit', 'panel_abu', 'keramik'), ARG[1] == 'kerucut' or not kecil)
