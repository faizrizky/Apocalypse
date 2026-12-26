# Gedung negara dan kementerian di Jakarta, dibuat sendiri di atas denah OSM yang sama dengan peta (city.json); bentuk, warna, dan irama jendelanya mengikuti foto (daftar acuan di CREDITS.md).
# Blender -b --factory-startup -P scripts/blender-negara.py -- <folder keluaran> <bagian> <dari>   (daftar dibagi rata supaya bisa beberapa proses sekaligus) ; atau -- <folder> n <nomor gedung>...
# Koordinat rakitan: x = timur, y = utara, z = tinggi, meter dari pusat denah gedung utama. Bahan _d = rincian yang hanya digambar dari dekat.
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gedung import *
ARG = sys.argv[sys.argv.index('--') + 1:]

@gd(36432, 'Mahkamah Konstitusi')
def _(R): # podium klasik sembilan kolom berkubah, menara 16 lantai di belakangnya
    P = R.ring(36432); K = Kotak(P, T_); M = K.pot(.02, .55, .06, .94); D_ = K.pot(.5, .96); R.blok(M, 0, 56, 15, 'kaca_gelap', (P_, 1.5, .1), (P_, 3.4, 1.25, .45, 1.6)); R.pelat(K.pot(.07, .5, .14, .86), 56, 61, P_); R.blok(K.pot(.1, .47, .18, .82), 61, 66, 1, 'kaca_gelap', (P_, 1, .3), (P_, 3, .9, .4)); R.limasan(K.pot(.12, .45, .22, .78), 67, 5.5, 1, 'abu_tua', T_)
    R.blok(D_, 0, 17, 4, 'kaca_gelap', (P_, 1.2, .1), (P_, 3.6, 1.3, .3)); S = Sisi(R, D_, T_); R.serambi(S, S.L - .6, 4.6, 13.2, 9, .72, P_, True, 2.6, tangga=6); S.teks('MAHKAMAH KONSTITUSI', 13.75, 1.35, 'besi_hitam', 4.98, lebar=S.L - 3, fon='Times New Roman Bold'); S.lambang(0, 19.2, 1.9, 3.5); S.b(-3, 3, 2.4, 3.55, 16.2, 21.6, P_)
    x, y = K.t(.72, .5); r = K.B * .3; R.putar([(r + .8, 17.5), (r + .8, 19), (r, 19.1), (r, 22), (r + .4, 22), (r + .4, 22.5)], P_, 28, x, y, False); R.putar([(r * math.cos(k / 9 * math.pi / 2), 22.5 + r * .82 * math.sin(k / 9 * math.pi / 2)) for k in range(9)] + [(.3, 22.5 + r * .82)], 'abu_tua', 28, x, y); R.putar([(.5, 22.4 + r * .82), (.35, 23.8 + r * .82), (0, 25.6 + r * .82)], 'emas', 10, x, y); R.pintu(S, 7, 0, 4.4)
@gd(80, 'Mahkamah Agung', 81, 82)
def _(R): # empat sayap, balok besar di atas tiang persegi, menara bersirip berundak
    A, Q, M = R.ring(80), R.ring(81), R.ring(82); R.blok(A, 0, 16, 4, 'kaca_gelap', (P_, 1.3, .15), (P_, 4.4, 1, .7)); R.blok(Q, 0, 19.5, 4, 'kaca_gelap', (P_, 1.4, .3), (P_, 4.4, 1.1, .9)); K = Kotak(M, S_); R.blok(M, 19, 66, 13, 'kaca_gelap', (P_, 1.1, 0), (P_, 2.7, .85, .75, 2.4)); R.blok(geser(K.pot(.08, .92, .08, .92), 0), 66, 74, 2, 'kaca_gelap', (P_, 1.1, 0), (P_, 2.7, .85, .5, 1.8)); R.blok(K.pot(.2, .8, .2, .8), 74, 79, 1, 'kaca_gelap', (P_, 1.2, .1), (P_, 2.7, .85, .4)); R.mesin(M, 79.5, S_, 14)
    for d, L in ((S_, 44), (U_, 30)): S = Sisi(R, Q, d); w = min(L, S.L + 8); R.serambi(S, w, 7.5, 14.6, 8 if d == S_ else 6, .85, P_, False, 3.4, tangga=7); S.poligon([(-w / 2 - 1, 18.3), (w / 2 + 1, 18.3), (w / 2 - 3, 21.4), (-w / 2 + 3, 21.4)], 5.6, 8.2, P_); S.teks('MAHKAMAH AGUNG', 15.5, 1.7, 'besi_hitam', 7.9, lebar=w - 6, fon='Times New Roman Bold'); S.lambang(0, 10.4, 2, .4, 'emas', 'granit_gelap'); R.pintu(S, 8, 0, 4.6)
@gd(22953, 'Istana Negara')
def _(R): # bergaya Yunani Kuno, kolom Doria menghadap Jalan Veteran
    P = R.ring(22953); R.pelat(P, 0, .9, 'granit', .5); R.blok(P, .9, 8, 1, 'kaca_gelap', (P_, 1.5, .1), (P_, 3.3, 1.9, .05), para=1.5); S = Sisi(R, P, U_); R.serambi(S, S.L * .96, 5, 7.6, 14, .52, P_, True, 1.5, tangga=6); R.rinci(lambda: [S.b(a, a + .16, 4.9, 5.06, 9.45, 10.2, P_) for a in [-S.L * .47 + S.L * .94 * k / 60 for k in range(61)]]); S.b(-S.L * .48, S.L * .48, 4.8, 5.2, 10.2, 10.42, P_); S.poligon([(-7, 9.4), (7, 9.4), (0, 12.2)], 3.6, 5.3, P_); S.lambang(0, 10.5, .85, 5.3); Q = Sisi(R, P, S_); R.serambi(Q, min(24, Q.L), 4, 7.6, 8, .45, P_, True, 1.4, tangga=6); R.limasan(P, 9.6, 2.4, -1.2, 'genteng_tua', U_, .55); [R.pintu(S, 2.2, a, 3.6) for a in (-14, -7, 0, 7, 14)]
@gd(2370, 'Gedung Nusantara I DPR')
def _(R): # dua lempeng bergeser, tiang krem rapat sampai atap
    P = R.ring(2370); K = Kotak(P, (.7, -.7)); [R.pelat(P, 0, 5, 'granit_krem'), R.pelat(P, 5, 5.7, P_, .6)]
    for a0, a1, b0, b1, z in ((.06, .5, .04, .72, 92), (.46, .9, .28, .96, 88)): Q = K.pot(a0, a1, b0, b1); R.blok(Q, 5.6, z, 23, 'kaca_gelap', ('granit_krem', 1, -.1), ('granit_krem', 2.3, .8, .55, 1.5)); R.mesin(Q, z + .3, T_, 9)
    S = Sisi(R, P, (.7, -.7)); R.kanopi(S, 16, 7, 4.6)
@gd(2368, 'Gedung Nusantara II DPR')
def _(R): P = R.ring(2368); R.blok(P, 0, 15.5, 4, 'kaca_gelap', (P_, 1.5, .5), (P_, 4.2, .6, .3)); R.kanopi(Sisi(R, P, (.7, .7)), 14, 7, 4.4)
@gd(2367, 'Gedung Nusantara III DPR')
def _(R): P = R.ring(2367); R.blok(P, 0, 36, 9, 'kaca_gelap', (P_, 1.4, .7), (P_, 4.2, .5, .75)); R.mesin(P, 36.4, (.7, -.7)); R.kanopi(Sisi(R, P, (.7, -.7)), 16, 7, 4.4)
@gd(2369, 'Gedung Nusantara IV DPR')
def _(R): P = R.ring(2369); R.blok(P, 0, 10, 2, 'kaca_gelap', (P_, 1.4, .6), (P_, 5, .7, .8)); R.limasan(P, 11.2, 6.5, 2.2, 'hijau_tua', (.7, -.7), .35)
@gd(3738, 'Gedung Merah Putih KPK', 3737)
def _(R): # tumpukan pita merah dan putih bersudut bulat, sirip kelabu di puncak
    A, P = R.ring(3737), R.ring(3738); R.blok(A, 0, 15, 3, 'kaca_gelap', (P_, 1.2, .4), ('granit_gelap', 5, 1, .6)); K = Kotak(P, Ba); h = 3.75
    R.loft([[(*p, z) for p in geser(P, -.6)] for z in (15, 62)], 'kaca_gelap', False); warna = ['putih', 'putih', 'merah', 'merah', 'merah', 'putih', 'merah', 'merah', 'putih', 'merah', 'putih', 'putih', 'putih']; [R.pelat(P, 15.4 + k * 3.6, 17.4 + k * 3.6, warna[k], .5) for k in range(13)]
    R.blok(geser(P, -.3), 62, 70, 1, 'kaca_gelap', ('panel_abu', .8, .3), ('panel_abu', 1.5, .35, 1, 2.6)); R.mesin(P, 70.5, S_, 8); S = Sisi(R, A, Ba); R.serambi(S, min(30, S.L), 7, 9.5, 6, .7, 'granit_gelap', False, 1.6, tangga=5); S.teks('KOMISI PEMBERANTASAN KORUPSI', 9.95, .95, P_, 7.4, lebar=min(28, S.L - 2)); [Sisi(R, P, d).teks('KPK', 57.6, 2.6, 'merah', .6) for d in (Ba, U_, S_)]
@gd(93739, 'Perpustakaan Nasional', 2902, 93740)
def _(R): # menara berbingkai putih dengan celah kaca di tengah, podium berbalkon lengkung
    P, Q, U = R.ring(93739), R.ring(2902), R.ring(93740); R.blok(U, 0, 19, 4, 'kaca', (P_, 1.2, .2), (P_, 4, .7, .2)); K = Kotak(P, U_); R.blok(P, 0, 98, 25, 'kaca_gelap', (P_, 1.5, -.1), (P_, 3.2, 1.3, .05)); S = Sisi(R, P, U_); L = S.L / 2
    for d in (U_, S_): q = Sisi(R, P, d); [q.b(a, b, -.5, 1.4, 0, 103, P_) for a, b in ((-L - .3, -L + 5.5), (L - 5.5, L + .3))]; q.b(-L, L, -.5, 1.4, 97, 104, P_); q.b(-3.4, 3.4, -.4, 1, 24, 97, 'kaca_biru'); q.lambang(0, 100.6, 2.2, 1.45)
    R.pelat(Q, 0, 4.6, 'granit'); z = 4.6
    for k in range(4): o = 1.8 + .9 * k; R.loft([[(*p, a) for p in geser(Q, -1.2)] for a in (z, z + 4.6)], 'kaca_gelap', False); R.pelat(Q, z, z + 1.35, P_, o * .55); R.rinci(lambda: R.pelat(Q, z + 1.35, z + 1.42, 'baja', o * .55 + .02)); z += 4.6
    R.pelat(Q, z, z + 1.2, P_, 2.6); T = Sisi(R, Q, U_); T.teks('PERPUSTAKAAN NASIONAL REPUBLIK INDONESIA', 23.1, .9, 'biru', 2.65, lebar=T.L - 2); R.kanopi(T, 18, 9, 5)
@gd(3055, 'Grha Literasi Perpusnas')
def _(R): P = R.ring(3055); R.blok(P, 0, 5.4, 1, 'kaca_gelap', (P_, 1.2, .1), (P_, 3, 1.7, .05), para=.2); R.limasan(P, 5.7, 6.2, 1.6, 'genteng', U_); S = Sisi(R, P, U_); R.serambi(S, min(14, S.L), 4, 5, 6, .32, P_, True, .9, 2.2)
@gd(2895, 'Balai Kota DKI Jakarta, Graha Ali Sadikin')
def _(R): # kaki miring berkisi putih, menara berpita datar
    P = R.ring(2895); K = Kotak(P, U_); M = K.pot(.02, .8, .04, .96); R.blok(M, 0, 93, 24, 'kaca_gelap', (P_, 1.35, .55), (P_, 7.2, .7, .3)); R.mesin(M, 93.4, U_, 12); S = Sisi(R, P, U_); w = S.L * .96; T = 26
    S.poligon([(-w / 2, 5), (w / 2, 5), (w / 2 - 3, T), (-w / 2 + 3, T)], -1.5, -.6, 'kaca_gelap'); n = 26
    for k in range(n + 1): a = -w / 2 + w * k / n; b = a * (1 - 6 / w); R.balok((*S.t(a, 2.6), 5), (*S.t(b, -.4), T), .2, P_, 4)
    for k in range(13): t = k / 12; S.b(-w / 2 + 3 * t - .2, w / 2 - 3 * t + .2, 2.5 - 3 * t, 2.9 - 3 * t, 5 + (T - 5) * t, 5.35 + (T - 5) * t, P_)
    [S.kolom(-w / 2 + 1.5 + (w - 3) * k / 6, 1.6, 0, 5, .55, P_, False) for k in range(7)]; S.lambang(0, 16, 2.6, 3, 'emas', 'biru'); R.kanopi(S, 14, 6, 4.4, tiang=False)
@gd(17930, 'Balai Kota DKI Jakarta')
def _(R): # balai kota lama: serambi kolom putih, atap genteng
    P = R.ring(17930); R.blok(P, 0, 6.2, 1, 'kaca_gelap', (P_, 1.3, .1), (P_, 3, 1.7, .05), para=.6); R.limasan(P, 6.8, 5, 1.3, 'genteng', U_, .25); S = Sisi(R, P, U_); R.serambi(S, S.L * .92, 6, 5.8, 10, .42, P_, True, 1.3, tangga=4); S.teks('BALAI KOTA DKI JAKARTA', 6.2, .8, 'besi_hitam', 6.4, lebar=S.L * .7); [R.pintu(S, 2.2, a, 3.2) for a in (-6, 0, 6)]
menara(2888, 'DPRD DKI Jakarta', S_, 19, None, 'kaca_biru', (P_, 1.1, .1), (P_, 4.6, 1.1, .5), 'DPRD PROVINSI DKI JAKARTA', antena=10)
menara(8526, 'Gedung Lama DPRD DKI Jakarta', S_, 3, None, 'kaca_gelap', (P_, 1.2, .5), (P_, 4.4, .8, .9))
@gd(36435, 'Kementerian Perhubungan, Gedung Karya', 93817)
def _(R): P = R.ring(36435); R.blok(P, 0, 90, 23, 'kaca_gelap', (P_, 1.75, .35), (P_, 11, 1.8, .2)); R.mesin(P, 90.5, T_, 12); [Sisi(R, P, d).lambang(0, 86, 2.6, .5, 'biru', P_) for d in (T_, S_)]; R.kanopi(Sisi(R, P, T_), 14, 6, 4.4)
@gd(36436, 'Kementerian Perhubungan')
def _(R): # blok belah ketupat berkisi putih miring di tepi Merdeka Barat
    P = R.ring(36436); R.blok(P, 4.5, 41, 9, 'kaca_gelap', (P_, 1.5, .9), (P_, 3.5, .5, .85, .4)); R.pelat(geser(P, -2.5), 0, 4.5, 'kaca'); [R.putar([(.6, 0), (.6, 4.6)], P_, 10, *p) for p in geser(P, -1.2)[::2]]; R.mesin(P, 41.4, T_); S = Sisi(R, P, T_); S.b(-10, 10, 1, 1.6, 4.6, 7, H_); S.teks('KEMENTERIAN PERHUBUNGAN', 5.2, 1.1, P_, 1.65, lebar=18)
menara(99, 'Kementerian Perhubungan, Gedung Cipta', T_, 7, None, 'kaca_gelap', (P_, 1.5, .5), (P_, 3.6, .5, .45), None)
menara(36437, 'Kementerian Perhubungan, Gedung Karsa', S_, 7, None, 'kaca_gelap', (P_, 1.5, .4), (P_, 3.6, .5, .35), None)
@gd(18952, 'Kementerian Pertahanan')
def _(R): # dua lantai putih mendatar, blok tengah lebih tinggi berlambang
    P = R.ring(18952); R.blok(P, 0, 9.5, 2, 'kaca_gelap', (P_, 1.5, .7), (P_, 3.4, .5, .1), para=1); S = Sisi(R, P, T_); K = Kotak(P, T_); w = 11; S.b(-w / 2, w / 2, -6, 2.4, 0, 15.5, P_); S.b(-w / 2 - .4, w / 2 + .4, -6.4, 2.8, 15.5, 16, P_); [S.b(a - .5, a + .5, 2.3, 2.6, 4.6, 12.4, 'kaca_gelap') for a in (-3, -1, 1, 3)]; S.lambang(0, 14, 1.1, 2.6); R.kanopi(S, 15, 7.5, 4.3, P_, tebal=1.9); S.teks('KEMENTERIAN PERTAHANAN', 4.65, .95, 'besi_hitam', 7.5, lebar=14); R.limasan(P, 10.6, 3.2, .9, 'genteng_tua', T_, .3)
menara(98, 'Gedung A. Yani Kementerian Pertahanan', T_, 19, None, 'kaca_gelap', (K_, 1.3, .15), (K_, 3.6, 1.2, .5), None, antena=10, limas=None)
menara(106, 'Gedung Kementerian Pertahanan', T_, 19, None, 'kaca_biru', (P_, 1.1, .1), (P_, 3.8, 1, .45), None, antena=10)
menara(105, 'Kementerian Pertahanan, Sekretariat Jenderal', T_, 7, None, 'kaca_gelap', (P_, 1.4, .5), (P_, 4, .7, .3), None, limas=4.5)
menara(18958, 'Gedung Urip Sumoharjo', T_, 2, None, 'kaca_gelap', (P_, 1.3, .5), (P_, 3.6, .7, .2), None, limas=4)
@gd(36430, 'Gedung Sapta Pesona')
def _(R): # dua sayap gelap bertemu di badan kaca, pita datar rapat
    P = R.ring(36430); K = Kotak(P, T_); R.pelat(P, 0, 5.2, 'granit_gelap', .3); R.blok(P, 5.2, 14, 2, 'kaca_gelap', ('abu_tua', 1.4, .5)); Q = geser(P, -2.4); R.blok(Q, 14, 97, 21, 'kaca_gelap', ('panel_abu', 1.45, .2), ('abu_tua', 9, 1.6, .5)); R.blok(K.pot(.2, .8, .3, .7), 97, 105, 2, 'kaca_gelap', ('abu_tua', 1.2, .2)); R.mesin(P, 105.4, T_, 16); S = Sisi(R, P, T_); R.kanopi(S, min(20, S.L), 9, 5.4, 'abu_tua'); S.teks('GEDUNG SAPTA PESONA', 6.4, 1.2, 'emas', .9, lebar=S.L - 2)
def bi(R, i): # menara kembar: kaca biru berbingkai krem, sudut menonjol, atap topi gelap
    P = R.ring(i); K = Kotak(P, T_); R.blok(P, 0, 92, 23, 'kaca_biru', (K_, .8, .05), (K_, 4.2, .9, .25)); [Sisi(R, P, d).b(-Sisi(R, P, d).L * .22, Sisi(R, P, d).L * .22, -.5, 1.5, 18, 95, 'kaca_biru') for d in (T_, Ba, U_, S_)]; [R.pelat(K.pot(a, a + .16, b, b + .16), 0, 96, 'granit_krem', .25) for a in (0, .84) for b in (0, .84)]; R.blok(K.pot(.1, .9, .1, .9), 92, 99, 2, 'kaca_gelap', (K_, 1.2, .4)); R.limasan(K.pot(.1, .9, .1, .9), 100, 10, 2, 'abu_tua', T_, .45); x, y = K.t(.5, .5); R.putar([(.4, 108), (.12, 122)], 'baja', 8, x, y); R.putar([(0, 122), (.22, 122.1), (.22, 122.4), (0, 122.5)], 'lampu_merah', 8, x, y); Sisi(R, P, T_).lambang(0, 90, 2.4, 1.6, 'emas')
gd(93791, 'Menara Sjafruddin Prawiranegara')(lambda R: bi(R, 93791)); gd(93790, 'Menara Radius Prawiro')(lambda R: bi(R, 93790))
@gd(48621, 'Bank Indonesia, Gedung Utama')
def _(R): P = R.ring(48621); R.blok(P, 0, 19, 5, 'kaca_gelap', ('granit_krem', 1.4, .1), ('granit_krem', 3.6, 1.6, .3)); S = Sisi(R, P, T_); R.serambi(S, min(34, S.L), 7, 13, 8, .8, 'granit_krem', True, 2.8, tangga=5); S.teks('BANK INDONESIA', 13.7, 1.6, 'emas', 7.4, lebar=26, fon='Times New Roman Bold'); R.limasan(P, 20.2, 7, 1.6, 'abu_tua', T_, .2)
for i, n in ((96, 16), (18621, 8), (93789, 7)): menara(i, 'Bank Indonesia, ' + {96: 'Gedung Tipikal', 18621: 'Gedung C', 93789: 'Gedung Arsip'}[i], T_, n, None, 'kaca_biru', (K_, 1.2, .1), (K_, 3.8, 1.2, .35), None, limas=6)
@gd(176, 'Kementerian BUMN')
def _(R): # kaca biru, tirai segi enam putih di muka utara
    P = R.ring(176); R.blok(P, 0, 78, 20, 'kaca_biru', ('panel_abu', .5, .05), (P_, 6, .5, .3)); R.mesin(P, 78.4, U_, 10)
    for d in (U_, Ba):
        S = Sisi(R, P, d); r = 1.9; w = S.L / 2 - r; H = lambda a, z: [(a + r * .93 * math.cos(k * math.pi / 3), z + r * .93 * math.sin(k * math.pi / 3)) for k in range(6)]; z0 = 18
        for i in range(int(2 * w / (1.5 * r)) + 1):
            for j in range(17): q = H(-w + i * 1.5 * r, z0 + j * r * 1.732 + (i % 2) * r * .866); [R.balok((*S.t(*(q[k][0], .75)), q[k][1]), (*S.t(q[(k + 1) % 6][0], .75), q[(k + 1) % 6][1]), .11, P_, 3) for k in range(3)]
        S.teks('KEMENTERIAN BUMN', 70.5, 2, P_, .5, lebar=S.L - 4)
    R.kanopi(Sisi(R, P, U_), 16, 7, 4.8)
menara(94471, 'Menara Danareksa', U_, 21, None, 'kaca_biru', ('panel_abu', .9, .1), (P_, 5.5, 1, .4), 'MENARA DANAREKSA', antena=12)
menara(2897, 'Lembaga Ketahanan Nasional', U_, 8, None, 'kaca_gelap', (P_, 1.4, .3), (P_, 3.8, .9, .5), None)
@gd(2036, 'Lembaga Ketahanan Nasional, Gedung Depan')
def _(R): P = R.ring(2036); R.blok(P, 0, 7.5, 2, 'kaca_gelap', (P_, 1.2, .3), (P_, 3.4, 1, .4)); R.limasan(P, 8.6, 5.5, 1.4, 'genteng_tua', U_); S = Sisi(R, P, U_); R.serambi(S, min(18, S.L), 5, 6.6, 6, .42, P_, True, 1.3, 2.6); S.teks('LEMHANNAS RI', 6.95, .8, 'emas', 5.4, lebar=14)
for i in (1312, 2035):
    @gd(i, 'Istana Wakil Presiden' + (', Gedung Utama I' if i == 2035 else ', Gedung Utama II'))
    def _(R, i=i): P = R.ring(i); R.blok(P, 0, 6, 1, 'kaca_gelap', (P_, 1.4, .1), (P_, 3.2, 1.8, .05), para=1); S = Sisi(R, P, U_); R.serambi(S, S.L * .9, 4.5, 5.6, 8 if S.L > 18 else 6, .42, P_, True, 1.4, 2.4 if i == 2035 else 0, tangga=4); S.lambang(0, 8, .8, 5.2) if i == 2035 else None; R.limasan(P, 7, 3.4, -.4, 'genteng_tua', U_, .4); [R.pintu(S, 2, a, 3.2) for a in (-4, 0, 4)]
menara(17940, 'Kementerian ESDM', U_, 4, None, 'kaca_gelap', (P_, 1.4, .3), (P_, 4, 1, .5), 'KEMENTERIAN ENERGI DAN SUMBER DAYA MINERAL', 'besi_hitam', limas=5, tt=1)
menara(97, 'Kementerian ESDM, Gedung Heritage', U_, 11, None, 'kaca_biru', (P_, 1.2, .2), (P_, 4, .9, .4), None)
@gd(86, 'Kementerian Dalam Negeri')
def _(R): # kisi putih dalam delapan lantai, serambi rendah lebar bertuliskan nama
    P = R.ring(86); R.blok(P, 0, 32.5, 8, 'kaca_gelap', (P_, 1.35, 1), (P_, 3.3, .55, 1.05)); R.mesin(P, 33, S_); S = Sisi(R, P, S_); w = min(34, S.L); R.serambi(S, w, 8, 4.8, 6, .5, P_, False, 2.3, tangga=3); S.teks('KEMENTERIAN DALAM NEGERI', 5.3, 1.25, 'besi_hitam', 8.4, lebar=w - 3); R.pintu(S, 8)
menara(2124, 'Kementerian Dalam Negeri, Gedung B', S_, 7, None, 'kaca_gelap', (P_, 1.35, .8), (P_, 3.3, .55, .85), None)
menara(17877, 'Kementerian Dalam Negeri, Gedung C', S_, 7, None, 'kaca_gelap', (P_, 1.35, .8), (P_, 3.3, .55, .85), None)
@gd(2126, 'Markas Besar TNI Angkatan Darat')
def _(R): # serambi tiang tinggi putih, dinding hijau berlambang
    P = R.ring(2126); R.blok(P, 0, 18.5, 5, 'kaca_gelap', (P_, 1.4, .5), (P_, 4, .7, .6)); S = Sisi(R, P, S_); R.serambi(S, S.L * .9, 6.5, 13.5, 12, .55, P_, False, 2.4, tangga=5); S.teks('MARKAS BESAR TNI ANGKATAN DARAT', 14, 1.25, 'emas', 6.9, lebar=S.L * .8); S.b(-8, 8, -1, .9, 18.5, 27, 'hijau_tua'); S.lambang(0, 22.8, 2.8, .95); R.pintu(S, 8, 0, 4)
@gd(23137, 'Markas Besar TNI AD, Gedung Oval')
def _(R): P = R.ring(23137); R.blok(P, 0, 26, 7, 'kaca_gelap', (P_, 1.5, .7), (P_, 5, .6, .75)); S = Sisi(R, P, Ba); R.mesin(P, 26.4, Ba)
menara(101, 'Markas Besar TNI AD, Gedung Belakang', S_, 4, None, 'kaca_gelap', (P_, 1.4, .5), (P_, 4, .7, .5), None)
menara(1209, 'Kantor Sekretariat Militer', S_, 7, None, 'kaca_gelap', (P_, 1.4, .4), (P_, 3.6, .8, .5), None)
def setneg(R, i, d, z, n, nama=None): # tiang persegi besar menjulang, topi atap datar menjorok
    P = R.ring(i); R.blok(P, 0, z, n, 'kaca_gelap', (P_, 1.2, -.1), (P_, 4.6, 1, 1.5, 0), para=.6); R.pelat(P, z - .9, z + 1.1, P_, 2.2); S = Sisi(R, P, d); R.mesin(P, z + 1.1, d, h=2.4); R.kanopi(S, min(14, S.L * .6), 7, 4.4, tebal=1.2)
    if nama: S.teks(nama, z - .5, 1.05, 'besi_hitam', 2.25, lebar=S.L * .8)
for i, d, z, n, t, nm in ((87, S_, 13, 3, 'Gedung I Kementerian Sekretariat Negara', None), (89, Ba, 16, 4, 'Gedung II Kementerian Sekretariat Negara', None), (88, Ba, 19, 5, 'Sekretariat Kabinet', 'SEKRETARIAT KABINET'), (22965, U_, 14, 3, 'Kementerian Sekretariat Negara', 'KEMENTERIAN SEKRETARIAT NEGARA'), (22955, U_, 22, 5, 'Kementerian Sekretariat Negara, Gedung Utama', None), (90, T_, 9, 2, 'Kementerian Sekretariat Negara, Sayap Timur', None)): gd(i, t)(lambda R, i=i, d=d, z=z, n=n, nm=nm: setneg(R, i, d, z, n, nm))
menara(23385, 'Kemenko Pembangunan Manusia dan Kebudayaan', T_, 15, None, 'kaca_biru', (P_, 1.3, .2), (P_, 4.6, .9, .4), 'KEMENKO PMK', 'biru', antena=8)
menara(535, 'Radio Republik Indonesia', T_, 8, None, 'kaca_gelap', (P_, 1.5, .6), (P_, 4, .5, .65), 'RADIO REPUBLIK INDONESIA', 'biru', antena=22)
menara(527, 'Kementerian Komunikasi dan Digital', T_, 10, None, 'kaca_gelap', (P_, 1.4, .3), (P_, 3.6, .9, .4), 'KEMENTERIAN KOMUNIKASI DAN DIGITAL', 'biru', tt=1)
menara(23391, 'Kementerian Komunikasi dan Digital, Menara', S_, 14, None, 'kaca_biru', (P_, 1.2, .1), (P_, 3.8, .9, .35), None, antena=14)
menara(30666, 'Kemenko Bidang Perekonomian', T_, 16, None, 'kaca_biru', ('panel_abu', 1.1, .1), (P_, 4.4, 1, .45), 'KEMENKO PEREKONOMIAN', 'biru', antena=8)
menara(421, 'Kementerian Desa dan Pembangunan Daerah Tertinggal', S_, 11, None, 'kaca_gelap', (P_, 1.3, .2), (P_, 3.6, .9, .4), None)
@gd(26926, 'Kementerian Luar Negeri')
def _(R): P = R.ring(26926); R.blok(P, 0, 43, 11, 'kaca_gelap', (P_, 1.75, .8), (P_, 6.5, .5, .1)); R.mesin(P, 43.4, Ba, 10); S = Sisi(R, P, (-.8, -.5)); R.kanopi(S, 18, 8, 4.8, tebal=1.4); S.teks('KEMENTERIAN LUAR NEGERI', 5, .95, 'biru', 8, lebar=16)
@gd(94397, 'Gedung Pancasila')
def _(R): # Volksraad lama: serambi kolom Ionia dua lantai
    P = R.ring(94397); R.blok(P, 0, 10.5, 2, 'kaca_gelap', (P_, 1.1, .1), (P_, 3.4, 1.8, .1), para=1); S = Sisi(R, P, (-.8, -.5)); R.serambi(S, S.L * .82, 5.5, 9, 8, .52, P_, True, 1.8, tangga=6); R.limasan(P, 11.4, 5, .9, 'genteng_tua', (-.8, -.5), .2); S.teks('GEDUNG PANCASILA', 9.4, .9, 'emas', 5.9, lebar=14); [R.pintu(S, 2, a, 3.4) for a in (-6, 0, 6)]
menara(84, 'Kementerian Agama', (-.5, -.85), 8, None, 'kaca_gelap', (P_, 1.4, .4), (P_, 3.8, .9, .6), 'KEMENTERIAN AGAMA REPUBLIK INDONESIA', 'hijau_tua', tt=1.2)
@gd(1735, 'Markas Kostrad')
def _(R): P = R.ring(1735); R.blok(P, 0, 17.5, 4, 'kaca_gelap', (P_, 1.4, .5), (P_, 4, .7, .6)); S = Sisi(R, P, S_); R.serambi(S, S.L * .5, 6, 9, 8, .5, P_, False, 2, tangga=4); S.teks('MARKAS KOMANDO STRATEGIS ANGKATAN DARAT', 9.4, .9, 'emas', 6.4, lebar=S.L * .46)
menara(107, 'Badan Pendapatan Daerah DKI Jakarta', T_, 16, None, 'kaca_biru', (P_, 1.2, .1), (P_, 4.6, 1, .4), 'BAPENDA DKI JAKARTA', 'biru', antena=8)
menara(18615, 'Ditjen Renhan Kementerian Pertahanan', S_, 10, None, 'kaca_gelap', (P_, 1.4, .3), (P_, 3.8, .9, .4), None, limas=4)
# Senayan dan Gatot Subroto
def manggala(R, i, z, n, d): # dinding ujung beton putih polos, kisi mendatar rapat di muka panjang
    P = R.ring(i); K = Kotak(P, d); R.blok(P, 4.5 if z > 20 else 0, z, n, 'kaca_gelap', ('coklat' if z > 20 else P_, .55, .5), (P_, 9, 1.4, .8) if z > 20 else (P_, 4.5, .8, .6)); R.rinci(lambda: [R.pelat(P, (4.5 if z > 20 else 0) + (z - (4.5 if z > 20 else 0)) * (k + .5) / n, (4.5 if z > 20 else 0) + (z - (4.5 if z > 20 else 0)) * (k + .5) / n + .12, 'kisi_coklat', .7) for k in range(n)])
    if z > 40: [R.pelat(K.pot(-.01, 1.01, a, a + .1), 0, z + 2.6, P_) for a in (-.02, .92)]
    if z > 20: R.mesin(P, z + .4, d, 6)
    R.kanopi(Sisi(R, P, d), 14, 7, 4.3)
for i, z, n, d, nm in ((2380, 63, 16, T_, 'Manggala Wanabakti Blok I'), (94638, 63, 16, T_, 'Manggala Wanabakti Blok VII'), (94637, 29, 7, S_, 'Manggala Wanabakti Blok IV'), (28544, 7.5, 2, T_, 'Manggala Wanabakti Blok II'), (94635, 7.5, 2, Ba, 'Manggala Wanabakti Blok V'), (94636, 9, 1, T_, 'Auditorium Rimbawan')): gd(i, 'Kementerian Kehutanan, ' + nm)(lambda R, i=i, z=z, n=n, d=d: manggala(R, i, z, n, d))
@gd(550, 'Kementerian Pendidikan, Gedung E')
def _(R): P = R.ring(550); R.blok(P, 0, 79, 19, 'kaca_gelap', (P_, 1.5, .95), (P_, 3.2, .45, .9)); R.mesin(P, 79.4, (.6, -.8), 10); [Sisi(R, P, d).lambang(0, 74, 2.6, 1.1, 'biru', P_) for d in ((.6, -.8), (-.6, .8))]; R.kanopi(Sisi(R, P, (.6, -.8)), 14, 7, 4.4)
@gd(567, 'Kementerian Pendidikan, Gedung A')
def _(R): # kotak ubin putih melayang di atas lantai dasar, nama kementerian sepanjang dindingnya
    P = R.ring(567); R.blok(geser(P, -2.4), 0, 5, 1, 'kaca', (P_, .8, 0), (P_, 5, .8, .3), para=0); R.pelat(P, 5, 14.6, 'sisik', 1); R.pelat(P, 14.6, 15.4, P_, 1.3); R.pelat(P, 4.6, 5.1, P_, 1.3); S = Sisi(R, P, (.6, -.8)); S.teks('KEMENTERIAN PENDIDIKAN', 10.6, 1.7, 'biru', 1.05, lebar=S.L - 8); S.teks('REPUBLIK INDONESIA', 7.6, 1.4, 'biru', 1.05, lebar=S.L - 18); S.lambang(-S.L / 2 + 3.4, 10.4, 1.7, 1.1, 'emas', 'biru'); R.mesin(P, 15.4, (.6, -.8), h=2.6)
menara(558, 'Kementerian Pendidikan, Gedung C', (.6, -.8), 18, None, 'kaca_gelap', (P_, 1.5, .8), (P_, 3.2, .45, .8), None, antena=8)
menara(563, 'Kementerian Pendidikan, Gedung F', (.6, -.8), 4, None, 'kaca_gelap', (P_, 1.4, .6), (P_, 3.4, .6, .6), None)
menara(545, 'Kementerian Pendidikan, Gedung B', (.6, -.8), 5, None, 'kaca_gelap', (P_, 1.4, .6), (P_, 3.4, .6, .6), None)
@gd(538, 'Kantor Pusat Direktorat Jenderal Pajak')
def _(R): # beton abu kecokelatan, celah kaca biru, puncak berundak meruncing
    P = R.ring(538); K = Kotak(P, T_); m = 'granit_krem'; R.blok(geser(P, 1), 0, 14, 3, 'kaca_gelap', (m, 1.6, .2), (m, 4.5, 1.7, .5)); R.blok(K.pot(.06, .94, .06, .94), 14, 92, 21, 'kaca_biru', (m, 1, -.1), (m, 3.4, 1.35, .4, 3)); [R.pelat(K.pot(a, a + .2, b, b + .2), 14, 97, m, .3) for a in (.0, .8) for b in (.0, .8)]; R.blok(K.pot(.16, .84, .16, .84), 92, 101, 2, 'kaca_biru', (m, 1, 0), (m, 3.2, 1.3, .4, 3.4)); R.blok(K.pot(.28, .72, .28, .72), 101, 108, 1, 'kaca_biru', (m, 1, 0), (m, 3, 1.2, .4, 3.4)); R.mesin(P, 108, T_, 14); S = Sisi(R, P, (.8, .6)); R.kanopi(S, 18, 8, 5, m); [Sisi(R, P, d).teks('DIREKTORAT JENDERAL PAJAK', 88, 1.8, P_, .4, lebar=K.B * .6) for d in ((.8, .6), (-.8, -.6))]
@gd(83242, 'Kementerian Pekerjaan Umum')
def _(R): # bidang batu kelabu dan tirai kaca biru melengkung, kaki melebar
    P = R.ring(83242); K = Kotak(P, S_); R.blok(K.pot(0, 1, -.06, 1.06), 0, 13, 3, 'kaca_gelap', ('granit', 1.6, .3), ('granit', 5, 2, .5)); R.blok(P, 13, 70, 15, 'kaca_biru', (P_, .7, .3), ('panel_abu', 7, .6, .35)); [R.pelat(K.pot(.02, .98, b, b + .2), 13, 73.5, 'granit', .7) for b in (0, .8)]; R.mesin(P, 70.6, S_, 8)
    for d in (S_, U_): S = Sisi(R, P, d); S.teks('KEMENTERIAN PEKERJAAN UMUM', 10.6, 1.1, 'kuning_cat', 1.4, lebar=S.L * .9); R.kanopi(S, 16, 8, 4.8)
for i, n, d in ((1988, 8, S_), (89906, 6, S_), (93754, 8, S_), (89907, 7, S_), (94551, 8, S_), (89904, 4, S_)): menara(i, 'Kementerian Pekerjaan Umum' + {1988: ', Ditjen Bina Marga', 93754: ', BPIW', 89907: ', Ditjen Sumber Daya Air'}.get(i, ''), d, n, None, 'kaca_biru', (P_, 1.2, .3), ('panel_abu', 4.2, .9, .4), None)
menara(1671, 'Kementerian ATR/BPN, Ditjen Tata Ruang', S_, 8, None, 'kaca_gelap', (P_, 1.4, .3), (P_, 3.8, 1, .5), 'KEMENTERIAN ATR/BPN', 'coklat', tt=1.2)
menara(1670, 'Kementerian Agraria dan Tata Ruang', T_, 4, None, 'kaca_gelap', (P_, 1.4, .4), (P_, 4, .9, .6), 'KEMENTERIAN AGRARIA DAN TATA RUANG', 'coklat', limas=5, tt=1)
@gd(94494, 'Mabes Polri, Gedung Bhayangkara')
def _(R): P = R.ring(94494); R.blok(P, 0, 14, 4, 'kaca_gelap', (K_, 1.3, .2), (K_, 3.8, 1.2, .4)); S = Sisi(R, P, S_); R.serambi(S, 22, 7, 8.6, 6, .55, K_, False, 2.4, tangga=4); S.teks('MARKAS BESAR KEPOLISIAN NEGARA RI', 9.2, 1, 'emas', 7.4, lebar=20); S.lambang(0, 13.6, 1.6, 6.9, 'emas', 'kuning_cat'); S.b(-3, 3, 5.5, 6.95, 10.9, 16, K_)
for i, n, d in ((93975, 10, Ba), (1656, 11, S_), (1915, 4, S_), (1918, 3, S_)): menara(i, 'Mabes Polri' + (', Gedung Presisi' if i == 93975 else ''), d, n, None, 'kaca_gelap', (K_, 1.3, .2), (K_, 3.6, 1.1, .45), 'MABES POLRI' if i == 93975 else None, 'coklat')
for i, n in ((1916, 16), (1917, 4), (1673, 4)): menara(i, 'Kompleks Kebayoran', S_, n, None, 'kaca_gelap', (P_, 1.3, .3), (P_, 3.8, 1, .4), None)
@gd(92, 'Polda Metro Jaya, Gedung Promoter')
def _(R): # batu kelabu, tirai kaca di tengah berbingkai tinggi
    P = R.ring(92); R.blok(P, 0, 22.5, 5, 'kaca_gelap', ('granit', 1.7, .1), ('granit', 4.2, 1.7, .3)); S = Sisi(R, P, (.6, .8)); w = min(20, S.L * .5); S.b(-w / 2 - 2, w / 2 + 2, -1, 2.6, 0, 26, 'granit'); S.b(-w / 2, w / 2, 0, 2.7, 5, 21.4, 'kaca'); [S.b(-w / 2 + w * k / 8 - .1, -w / 2 + w * k / 8 + .1, 2.6, 2.85, 5, 21.4, 'baja') for k in range(9)]; S.teks('POLDA METRO JAYA', 22.6, 1.7, 'emas', 2.65, lebar=w + 2); R.kanopi(S, w, 9, 4.8, 'granit', tebal=1.2); S.lambang(0, 17.4, 1.9, 2.9, 'emas')
menara(560, 'Polda Metro Jaya, Gedung Utama', (.6, .8), 20, None, 'kaca_gelap', ('panel_abu', 1.3, .2), ('granit', 4, 1.2, .5), 'POLDA METRO JAYA', antena=20)
menara(93, 'Polda Metro Jaya, Biro Operasi', (.6, .8), 5, None, 'kaca_gelap', ('granit', 1.4, .1), ('granit', 3.8, 1.1, .4), None)
menara(83154, 'Polda Metro Jaya, Gedung Pelayanan', (-.6, .8), 8, None, 'kaca_gelap', ('panel_abu', 1.3, .1), ('granit', 3.8, 1, .4), None)
@gd(2016, 'TVRI')
def _(R): P = R.ring(2016); R.blok(P, 0, 19, 4, 'kaca_gelap', (P_, 2.2, .3), ('panel_abu', 6, 1.2, .3)); S = Sisi(R, P, S_); S.teks('TVRI', 13, 3.4, 'biru', .5, a=-S.L * .3); R.kanopi(S, 16, 7, 4.6); R.mesin(P, 19.4, S_, 16)
@gd(28560, 'Menara TVRI')
def _(R): P = R.ring(28560); R.blok(P, 0, 43, 10, 'kaca_gelap', (P_, 1.5, .3), (P_, 5, .9, .3)); K = Kotak(P, S_); x, y = K.t(.5, .5); Q = lambda r, z: [(x + r * a, y + r * b, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; J = [(4.5 * (1 - k / 12) + .5, 44 + k * 6) for k in range(12)]; [R.balok(a, b, .16 if k % 2 else .2, 'cat_merah' if k % 2 else P_, 4) for k, ((r, z), (s, u)) in enumerate(zip(J, J[1:])) for a, b in list(zip(Q(r, z), Q(s, u))) + [(Q(r, z)[j], Q(s, u)[(j + 1) % 4]) for j in range(4)] + [(Q(r, z)[j], Q(r, z)[(j + 1) % 4]) for j in range(4)]]; R.putar([(.4, 110), (.3, 124)], 'cat_merah', 8, x, y); R.putar([(0, 124), (.3, 124.1), (.3, 124.5), (0, 124.6)], 'lampu_merah', 8, x, y)
menara(28564, 'Kementerian Pemuda dan Olahraga', S_, 10, None, 'kaca_biru', (P_, 1.3, .3), (P_, 4.4, 1, .4), 'KEMENPORA', 'merah')
menara(93843, 'Gedung Dr KRT Radjiman Wedyodiningrat', (.6, -.8), 20, None, 'kaca_biru', (P_, 1.2, .1), (P_, 4.6, .9, .4), None, antena=8)
# Thamrin, Kuningan, Gatot Subroto timur
for i, n, t, z in ((1316, 21, 'Gedung BPPT I, Kemenko Maritim', None), (2043, 19, 'Gedung BPPT II, Kementerian Haji dan Umrah', None)): menara(i, t, T_, n, z, 'kaca_gelap', (P_, 1.6, .7), (P_, 6, .7, .75), {1316: 'GEDUNG B.J. HABIBIE', 2043: 'KEMENTERIAN HAJI DAN UMRAH'}[i], {1316: 'merah', 2043: 'emas'}[i], antena=9)
menara(180, 'Badan Pengawas Pemilu', T_, 10, None, 'kaca_gelap', (P_, 1.4, .3), (P_, 3.8, .9, .5), 'BADAN PENGAWAS PEMILU', 'merah', tt=1.3)
@gd(8720, 'Kementerian Perindustrian')
def _(R): # sirip putih tegak dari kaki ke atap, pelipit tebal di puncak
    P = R.ring(8720); R.pelat(P, 0, 1, 'granit', .6); R.blok(P, 1, 88, 21, 'kaca_gelap', ('abu_tua', 1.1, -.3), (P_, 2.6, .8, .85, 0), para=0); R.pelat(P, 87.4, 95, P_, .95); R.pelat(P, 5, 6.4, P_, 1.1); R.mesin(P, 95, S_, 8); [(Sisi(R, P, d).teks('KEMENTERIAN PERINDUSTRIAN', 90, 1.9, 'besi_hitam', 1, lebar=Sisi(R, P, d).L * .8), Sisi(R, P, d).lambang(-Sisi(R, P, d).L * .42, 91.2, 1.7, 1, 'merah')) for d in ((-.6, .8), (-.8, -.6))]; R.kanopi(Sisi(R, P, (-.6, .8)), 16, 8, 4.8)
@gd(112, 'Gedung Mina Bahari, Kementerian Kelautan dan Perikanan')
def _(R): P = R.ring(112); R.blok(P, 0, 63, 16, 'kaca_biru', (P_, 1.2, .9), (P_, 3.6, .4, .9)); S = Sisi(R, P, Ba); [S.b(-S.L * .5 - 1, S.L * .5 + 1, -.4, 3.2 - abs(k - 1) * .8, 6 + k * 3.4, 7.2 + k * 3.4, P_) for k in range(4)]; S.teks('KEMENTERIAN KELAUTAN DAN PERIKANAN', 6.2, .9, 'biru', 2.5, lebar=S.L * .9); R.mesin(P, 63.4, Ba, 9); R.kanopi(S, 14, 8, 4.6)
@gd(91, 'Kementerian Kesehatan')
def _(R): # delapan lantai berpita putih menjorok, makin ke bawah makin lebar
    P = R.ring(91); n = 8; h = 3.7; [(R.loft([[(*p, z) for p in geser(P, -1.2)] for z in (k * h, k * h + h)], 'kaca_gelap', False), R.loft([[(*p, z) for p in geser(P, o)] for z, o in ((k * h + h - 1.7, .55 - k * .06), (k * h + h, 1.25 - k * .06))], P_, True, True)) for k in range(n)]; R.pelat(P, n * h, n * h + 1.2, P_, -.4); R.mesin(P, n * h + .6, Ba, 8); S = Sisi(R, P, Ba); S.teks('KEMENTERIAN KESEHATAN REPUBLIK INDONESIA', h * 2 - 1.35, 1.05, 'hijau_tua', 1.3, lebar=min(44, S.L * .8)); R.kanopi(S, 18, 8, 4.4, tebal=1.2)
menara(313, 'Direktorat Jenderal Imigrasi', Ba, 15, None, 'kaca_biru', (P_, 1.2, .2), (P_, 4.4, 1.1, .5), 'DIREKTORAT JENDERAL IMIGRASI', 'biru', antena=9, tt=1.3)
menara(9685, 'Kementerian Hukum', Ba, 7, None, 'kaca_gelap', (P_, 1.4, .5), (P_, 3.8, .8, .7), 'KEMENTERIAN HUKUM REPUBLIK INDONESIA', 'biru', tt=1.2)
menara(9686, 'Kementerian Hak Asasi Manusia', Ba, 9, None, 'kaca_biru', (P_, 1.3, .3), (P_, 4, .9, .4), 'KEMENTERIAN HAM', 'biru', tt=1.3)
menara(12125, 'Direktorat Jenderal Administrasi Hukum Umum', Ba, 8, None, 'kaca_gelap', (P_, 1.3, .3), (P_, 3.8, .9, .4), 'DITJEN AHU', 'biru', tt=1.4)
menara(2025, 'Direktorat Jenderal Peraturan Perundang-undangan', Ba, 4, None, 'kaca_gelap', (P_, 1.3, .3), (P_, 3.6, .9, .4), None)
menara(1708, 'Ombudsman Republik Indonesia', Ba, 8, None, 'kaca_biru', (P_, 1.3, .2), (P_, 4, .9, .4), 'OMBUDSMAN RI', 'merah', tt=1.4)
menara(104, 'Gedung ACLC KPK', Ba, 9, None, 'kaca_gelap', (K_, 1.4, .2), (K_, 3.8, 1.1, .5), 'KOMISI PEMBERANTASAN KORUPSI', 'merah', tt=1.2)
menara(279, 'Ditjen Migas Kementerian ESDM', T_, 18, None, 'kaca_biru', (P_, 1.1, .1), (P_, 4.6, .9, .4), 'DITJEN MIGAS', 'biru', antena=9)
menara(494, 'Kementerian ESDM, Gatot Subroto', (-.6, .8), 5, None, 'kaca_gelap', (P_, 1.4, .5), (P_, 4, .8, .6), 'KEMENTERIAN ESDM', 'biru')
menara(8727, 'Badan Urusan Logistik', (-.6, .8), 15, None, 'kaca_biru', (P_, 1.3, .3), (P_, 4, 1, .5), 'PERUM BULOG', 'biru', antena=8)
menara(94597, 'Kejaksaan Tinggi DKI Jakarta', T_, 16, None, 'kaca_biru', (K_, 1.3, .2), (K_, 4.2, 1.2, .5), 'KEJAKSAAN TINGGI DKI JAKARTA', 'coklat', antena=8, tt=1.2)
menara(94591, 'Dinas Pendidikan DKI Jakarta', S_, 14, None, 'kaca_biru', (P_, 1.2, .2), (P_, 4.2, 1, .4), 'DINAS PENDIDIKAN DKI JAKARTA', 'biru', tt=1.2)
menara(12600, 'Lembaga Kebijakan Pengadaan Barang/Jasa Pemerintah', Ba, 11, None, 'kaca_biru', (P_, 1.2, .3), (P_, 4.4, .8, .4), 'LKPP', 'merah')
menara(1663, 'Kementerian Transmigrasi', S_, 3, None, 'kaca_gelap', (P_, 1.4, .4), (P_, 4, .9, .5), None, limas=4.5)
@gd(14466, 'Bappenas')
def _(R): # gedung loji 1925: putih, jendela tinggi, sudut membulat
    P = R.ring(14466); R.blok(P, 0, 9, 2, 'kaca_gelap', (P_, 1.5, .25), (P_, 3, 1.3, .1), para=1.6); S = Sisi(R, P, U_); S.b(-9, 9, -1, 1.4, 0, 12, P_); [S.b(a - .8, a + .8, 1.3, 1.5, 4.6, 9.2, 'kaca_gelap') for a in (-6, -3, 0, 3, 6)]; S.teks('KEMENTERIAN PPN / BAPPENAS', 10, .85, 'besi_hitam', 1.45, lebar=16); R.kanopi(S, 9, 4.5, 3.8)
menara(16855, 'Dinas Teknis Abdul Muis', T_, 16, None, 'kaca_gelap', (P_, 1.3, .3), (P_, 4, 1, .5), 'PEMERINTAH PROVINSI DKI JAKARTA', 'biru', antena=8, tt=1.2)
menara(29871, 'Kantor Wali Kota Jakarta Pusat, Suku Dinas', T_, 6, None, 'kaca_gelap', (P_, 1.4, .4), (P_, 3.8, .9, .5), 'WALI KOTA JAKARTA PUSAT', 'biru', limas=4.5, tt=1.2)
menara(29872, 'Kantor Wali Kota Jakarta Pusat', S_, 6, None, 'kaca_gelap', (P_, 1.4, .4), (P_, 3.8, .9, .5), 'WALI KOTA JAKARTA PUSAT', 'biru', limas=4.5, tt=1.2)
menara(1594, 'Pengadilan Negeri Jakarta Barat', T_, 4, None, 'kaca_gelap', (P_, 1.3, .2), (P_, 3.8, 1.2, .5), 'PENGADILAN NEGERI JAKARTA BARAT', 'besi_hitam', limas=5.5, tt=1.1)
menara(33646, 'Polres Metro Jakarta Barat', T_, 3, None, 'kaca_gelap', (K_, 1.3, .3), (K_, 4, 1, .5), 'POLRES METRO JAKARTA BARAT', 'coklat', limas=5, tt=1.1)
menara(247, 'BRIN Kawasan Sains Gatot Subroto', T_, 12, None, 'kaca_biru', (P_, 1.5, .6), None, 'BRIN', 'merah')
menara(166, 'Badan Nasional Pengelola Perbatasan', S_, 7, None, 'kaca_gelap', (P_, 1.4, .3), (P_, 3.6, .9, .4), 'BNPP', 'merah')
menara(2125, 'Lembaga Administrasi Negara', U_, 11, None, 'kaca_biru', (P_, 1.2, .2), (P_, 4, .9, .4), 'LEMBAGA ADMINISTRASI NEGARA', 'biru', tt=1.1)
menara(524, 'Ditjen Pemasyarakatan', U_, 6, None, 'kaca_gelap', (P_, 1.4, .4), (P_, 3.6, .9, .5), 'DITJEN PEMASYARAKATAN', 'biru', tt=1.1)
menara(23101, 'Gedung Krida Bakti Setneg', U_, 7, None, 'kaca_gelap', (P_, 1.4, .3), (P_, 3.8, .9, .6), 'GEDUNG KRIDA BAKTI', 'emas', tt=1.1)

SUDAH = [i for i in D if B['h'][i] > .4]
if ARG[1] == 'daftar': # kota/negara.js memakai letak dan ukuran ini
    json.dump([[i, D[i][0], D[i][2]] for i in SUDAH], open(ARG[0] + '/daftar.json', 'w'), ensure_ascii=False)
    print('NEGARA', len(SUDAH))
else:
    L = [int(x) for x in ARG[2:]] if ARG[1] == 'n' else SUDAH[int(ARG[1])::int(ARG[2])]
    for i in L:
        FON.clear(); [bpy.data.meshes.remove(m) for m in list(bpy.data.meshes)]; R = G(i); D[i][1](R); ekspor(R, f'n{i}', ARG[0], 14, 6, ('beton',))
