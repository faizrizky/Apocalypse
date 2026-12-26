# Gedung layanan umum Jakarta: sekolah, kampus, rumah sakit, kantor polisi, pos pemadam, dan mal; di atas denah OSM (assets/city/umum.json.gz dari scripts/osm-umum.py). Rumah sakit, kampus, dan mal besar mengikuti foto gedungnya; sekolah, pos, dan yang kecil mengikuti ciri jenisnya di foto Jakarta.
# Blender -b --factory-startup -P scripts/blender-umum.py -- <folder keluaran> <bagian> <dari> ; atau -- <folder> n <nomor gedung>... ; atau -- <folder> daftar
# Bahan c_rrggbb = cat, g_rrggbb = panel bersambungan, l_rrggbb = lampu atau layar menyala.
import json, gzip, math, os, sys, re
AK = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AK)
from gedung import *
ARG = sys.argv[sys.argv.index('--') + 1:]; U = json.load(gzip.open(AK + '/../assets/city/umum.json.gz')); NG = json.load(gzip.open(AK + '/../assets/city/negara.json.gz'))
hc = lambda i, k=0: (lambda s: s - math.floor(s))(math.sin(i * 12.9898 + k * 78.233 + 4.1) * 43758.5453)
pilih = lambda l, q: l[int(q * len(l)) % len(l)]; N = len(B['h'])
# ---- sekeliling: jalan terdekat dan ruang kosong di depan tiap sisi
PS = [(lambda r: (sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r)))(cincin(i)) for i in range(N)]; KG = {}
for i, (x, y) in enumerate(PS): KG.setdefault((int(x // 60), int(y // 60)), []).append(i)
RD = {}; R_ = C['r']
for k in range(len(R_['k'])):
    if R_['k'][k] > 6 or R_['y'][k]: continue
    q = [(R_['c'][o] / 4, -R_['c'][o + 1] / 4) for o in range(R_['o'][k], R_['o'][k + 1], 2)]
    for a, b in zip(q, q[1:]):
        n = max(1, int(math.dist(a, b) / 6))
        for t in range(n + 1): x, y = a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n; RD.setdefault((int(x // 60), int(y // 60)), []).append((x, y, R_['w'][k] / 2, R_['k'][k]))
sek = lambda D, x, y, r=1: (v for a in range(-r, r + 1) for b in range(-r, r + 1) for v in D.get((int(x // 60) + a, int(y // 60) + b), ()))
def sisi2(i): # [(panjang, normal keluar, jarak ke tepi jalan, ruang kosong)] tiap sisi denah
    P = rapikan(cincin(i)); T = [cincin(j) for j in sek(KG, *PS[i]) if j != i and B['h'][j] > .4 and math.dist(PS[j], PS[i]) < 110]; J = list(sek(RD, *PS[i], 2)); H = []
    for a, b in zip(P, P[1:] + P[:1]):
        L = math.dist(a, b); n = ((b[1] - a[1]) / L, -(b[0] - a[0]) / L); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        dj = min([math.dist((x, y), m) - w + (0 if k < 6 else 6) for x, y, w, k in J if (x - m[0]) * n[0] + (y - m[1]) * n[1] > .3 * math.dist((x, y), m)] or [99]); bebas = 0
        for t in range(1, 15):
            q = (m[0] + n[0] * t * 2, m[1] + n[1] * t * 2)
            if t * 2 > dj or any(di_dalam(p, *q) for p in T): break
            bebas = t * 2
        H.append((L, n, dj, bebas))
    return H
def muka(i, H=None): # arah gedung menghadap: sisi panjang yang paling dekat jalan
    H = H or sisi2(i); m = max(h[0] for h in H); return min((h for h in H if h[0] > .35 * m), key=lambda h: h[2] - h[0] * .35 - min(h[3], 12) * .5)[1]
# ---- unsur bersama
def plus(R, S, a, z, r, m, o=.1): w = r * .34; S.poligon([(a - w, z - r), (a + w, z - r), (a + w, z - w), (a + r, z - w), (a + r, z + w), (a + w, z + w), (a + w, z + r), (a - w, z + r), (a - w, z + w), (a - r, z + w), (a - r, z - w), (a - w, z - w)], o, o + .14, m)
def papan(R, S, isi, z, t, alas, huruf, o=.12, a=0, lebar=None): w = min(lebar or S.L * .86, len(isi) * t * .8 + t); S.b(a - w / 2, a + w / 2, 0, o, z - t * .3, z + t * 1.3, alas); S.teks(isi, z, t, huruf, o, a, lebar=w - t * .8)
def nama_atap(R, S, isi, z, t, m, lebar): S.teks(isi, z, t, m, .12, lebar=lebar); w = min(lebar, len(isi) * t * .8) / 2; R.rinci(lambda: S.b(-w, w, -.3, -.2, z, z + .12, 'baja')) # huruf berdiri di bibir atap, seperti kebanyakan rumah sakit dan kampus
def atap(R, P, z, d, tua=.7, over=1.4, m='genteng', maks=3.6): # atap perisai bila denahnya sederhana, selain itu dak
    K = Kotak(P, d); g = min(K.A, K.B)
    try: assert tua > 0 and len(P) < 15 and luas(P) > .55 * K.A * K.B; R.limasan(P, z, min(maks, g * .5 * tua), over, m, d); return True
    except Exception: R.pelat(P, z, z + .9, 'putih', .12); R.pelat(P, z + .9, z + .95, 'beton', -.3); R.mesin(P, z + .9, d, h=2.6); return False
def dinding(R, P, z1, n, cat, bukaan='kaca_gelap', aks=None, spasi=3.4, pilar=1.6, pita=1.8, dasar='granit', para=.8, tonjol=.05): # tembok dicat berjendela petak
    R.blok(P, 0, z1, n, bukaan, (cat, pita, 0), (cat, spasi, pilar, tonjol), t=.2, para=para, dasar=(dasar, .5))
    if aks: [R.pelat(P, z1 * k / n - .16, z1 * k / n + .1, aks, .1) for k in range(1, n + 1)]
def selasar(R, S, z1, n, rel, tiang, dalam=1.9, langkah=3.6): # selasar sekolah bertingkat: pelat lantai, pagar tembok, tiang, pintu kelas
    h = z1 / n; w = S.L / 2 - .1; j = max(1, round(2 * w / langkah))
    for k in range(1, n + 1): S.b(-w, w, 0, dalam, k * h - .28, k * h, 'beton'); k < n and (S.b(-w, w, dalam - .14, dalam, k * h, k * h + .95, rel), S.b(-w, w, dalam - .2, dalam + .06, k * h + .95, k * h + 1.03, tiang))
    [S.b(-w + 2 * w * k / j - .17, -w + 2 * w * k / j + .17, dalam - .36, dalam - .02, 0, z1, tiang) for k in range(j + 1)]
    R.rinci(lambda: [(S.b(x - .5, x + .5, 0, .1, k * h + .02, k * h + 2.15, rel), S.b(x - .62, x + .62, 0, .06, k * h + .02, k * h + 2.28, tiang)) for k in range(n) for x in [-w + 2 * w * (e + .5) / j for e in range(0, j, 2)]])
# ---- sekolah
CAT = { # (tembok, pagar selasar dan lis, tiang, genteng): warna yang berulang di foto sekolah Jakarta
 'sd': [('c_e9e0c4', 'c_7c2f2c', 'c_e9e0c4', 'genteng'), ('c_e7e6d2', 'c_3f8a55', 'c_dfe3c8', 'genteng'), ('c_efeee8', 'c_b83a32', 'c_efeee8', 'genteng'), ('c_dfe7cf', 'c_2f7d4c', 'c_f0c84a', 'genteng_tua'), ('c_ece6d6', 'c_d9822b', 'c_ece6d6', 'genteng')],
 'smp': [('c_ecefee', 'c_2c6fb3', 'c_ecefee', 'genteng_tua'), ('c_e6e9dc', 'c_2f8f4e', 'c_e8c53a', 'genteng'), ('c_eef0ee', 'c_3f86c4', 'c_e58a3a', 'genteng'), ('c_e9e4d2', 'c_1f5f8f', 'c_e9e4d2', 'genteng')],
 'sma': [('c_eceeee', 'c_24407c', 'c_eceeee', 'genteng_tua'), ('c_e6e1d3', 'c_6b4630', 'c_e6e1d3', 'genteng_tua'), ('c_e9ecec', 'c_5a6a78', 'c_d9d9d4', 'genteng'), ('c_eeeadc', 'c_1f6b46', 'c_eeeadc', 'genteng')],
 'sekolah': [('c_efede6', 'c_8b3a2c', 'c_efede6', 'genteng'), ('c_e4e7e6', 'c_4c6f8e', 'c_e4e7e6', 'genteng_tua'), ('c_ebe3cf', 'c_4f7a52', 'c_ebe3cf', 'genteng')] }
def sekolah(R, i, nama, jenis):
    P = R.ring(i); z1 = max(3.8, B['h'][i]); n = max(1, round(z1 / 3.8)); H = sisi2(i); d = muka(i, H); q = hc(i); cat, rel, tg, gt = pilih(CAT[jenis], q); m = max(h[0] for h in H)
    dinding(R, P, z1, n, cat, 'kaca_gelap', rel if hc(i, 1) < .6 else None, 3.2, 1.35, 1.75, rel if hc(i, 2) < .5 else 'granit', .3)
    lap = sorted((h for h in H if h[0] > max(9, .45 * m) and h[3] >= 5), key=lambda h: -min(h[3], 20) - h[0] * .3)[:2]; [selasar(R, Sisi(R, P, h[1]), z1, n, rel, tg) for h in lap]
    if hc(i, 3) < (.85 if z1 < 16 else .35): atap(R, P, z1 + .32, d, .62, 2.3 if lap else 1.3, gt, 3.4)
    else: atap(R, P, z1, d, 0)
    S = Sisi(R, P, d)
    if S.L > 14 and not any(h[1] == d for h in lap): R.kanopi(S, min(7, S.L * .3), 3, 3.1, rel, tebal=.45)
# ---- polisi
def polisi(R, i, nama, _):
    P = R.ring(i); z1 = max(3.6, B['h'][i]); n = max(1, round(z1 / 3.8)); H = sisi2(i); d = muka(i, H); S = Sisi(R, P, d); A = luas(P); bersih = re.sub(r'(?i)\b(kantor|metro(politan)?|sektor|polsek|polri|polisi|pol|sub|sektor|polsubsektor|polsub|pos|polantas|subsektor|tambora polsubsektor)\b\.?', ' ', nama); bersih = re.sub(r'\s+', ' ', bersih).strip().upper()
    if A < 260 and n < 4: # pos polisi: kotak berkaca, lis biru tua dan kuning
        dinding(R, P, z1, n, 'c_e8e9e6', 'kaca_biru', None, 2.6, .5, 1.2, 'c_1d2c4f', .5); R.pelat(P, z1 - .25, z1 + .75, 'c_1d2c4f', .35); R.pelat(P, z1 + .1, z1 + .28, 'c_f0c22e', .38); S.teks('POLISI', z1 + .32, min(.62, S.L * .11), 'c_f0c22e', .4, lebar=S.L * .8)
        R.kanopi(S, S.L * .8, 1.6, min(2.9, z1 - .5), 'c_1d2c4f', tebal=.22, tiang=False); R.rinci(lambda: (S.b(-.5, 0, -1.2, -.9, z1 + .95, z1 + 1.2, 'lampu_merah'), S.b(0, .5, -1.2, -.9, z1 + .95, z1 + 1.2, 'l_3f7dff')))
    else: # polsek: tembok krem, kolom cokelat, kaca kebiruan, huruf emas
        cat, kol = pilih([('c_e6dcc0', 'c_6a4a34'), ('c_ebe6d6', 'c_7a5a3c'), ('c_dfe0da', 'c_4a4d52')], hc(i)); dinding(R, P, z1, n, cat, 'kaca_biru', kol, 3.6, 1.1, 1.5, 'granit_gelap', .9); R.pelat(P, z1 + .2, z1 + .9, kol, .25)
        w = min(S.L * .5, 13); [S.b(-w / 2 + w * k / 3 - .3, -w / 2 + w * k / 3 + .3, 2.9, 3.5, 0, 3.7, kol) for k in range(4)]; S.b(-w / 2 - .8, w / 2 + .8, -.1, 4, 3.7, 5, 'granit_gelap'); S.teks(('POLSEK ' + bersih) if bersih else 'KEPOLISIAN', 4, .7, 'emas', 4.02, lebar=w); R.pintu(S, 3.4, 0, 2.7); S.lambang(0, min(z1 - 1.4, 7.4), 1, .3, 'emas', 'c_1d2c4f') if n > 1 else None
        atap(R, P, z1 + .9, d, .55 if hc(i, 2) < .5 else 0, .9, 'genteng_tua', 3)
# ---- pemadam
def damkar(R, i, nama, _):
    P = R.ring(i); z1 = max(4.6, B['h'][i]); h1 = 4.6; n = max(1, round((z1 - h1) / 3.6) + 1) if z1 > 7 else 1; H = sisi2(i); d = muka(i, H); S = Sisi(R, P, d); biru, merah = 'c_2f5f9f', 'c_c3272b'; cat = biru if hc(i) < .6 else 'c_e9e7e0'
    dinding(R, P, z1, n, cat, 'kaca_gelap', None, 3.4, 1.5, 1.8, 'c_3a3f46', .9); R.pelat(P, z1 - .1, z1 + 1, merah, .12); j = max(1, min(6, int((S.L - .8) / 4.6))); w = j * 4.6
    S.b(-w / 2 - .35, w / 2 + .35, -.3, .3, 0, h1, cat)
    for k in range(j): # pintu garasi: sebagian terbuka
        x = -w / 2 + 4.6 * (k + .5); buka = hc(i, k + 5) < .45; S.b(x - 1.95, x + 1.95, -.2, .34, 0, 3.95, 'besi_hitam'); S.b(x - 1.95, x + 1.95, .28, .42, 3.1 if buka else .05, 3.95, merah); R.rinci(lambda: [S.b(x - 1.95, x + 1.95, .42, .45, z, z + .05, 'c_8e1b1f') for z in [.05 + .32 * e for e in range(12)] if z > (3.1 if buka else 0)])
    [S.b(-w / 2 + 4.6 * k - .32, -w / 2 + 4.6 * k + .32, .1, .62, 0, h1, merah) for k in range(j + 1)]; S.b(-w / 2 - .5, w / 2 + .5, 0, .7, h1 - .55, h1 + .55, merah); S.teks('PEMADAM KEBAKARAN' if S.L > 9 else 'DAMKAR', h1 - .3, .58, 'c_f2f2ee', .72, lebar=min(w, S.L) * .92)
    if z1 > 8 and S.L > 10: papan(R, S, 'PANTANG PULANG SEBELUM PADAM', z1 - 1.5, .42, 'c_f0c22e', 'c_22262c', .3)
    if luas(P) > 200: # menara latih
        K = Kotak(P, d); x, y = K.t(.16, .12); t = z1 + 7; [R.kotak(x + a * 1.35, y + b * 1.35, 0, .4, .4, t, merah) for a in (-1, 1) for b in (-1, 1)]; [R.kotak(x, y, z1 + k * 2.4, 3.1, 3.1, .22, 'beton') for k in range(1, 3)]; R.kotak(x, y, t, 3.6, 3.6, .3, merah); R.kotak(x, y + 1.35, z1, 2.7, .12, 7, 'c_e9e7e0')
    atap(R, P, z1 + 1, d, 0) if luas(P) > 90 else None
# ---- rumah sakit
RS = { # gedung: (huruf, warna huruf, tembok, aksen, kaca, gaya)
 17: ('RSAB Harapan Kita', 'c_1f7a6a', 'c_eef0ec', 'g_4f9a92', 'kaca_gelap', 'ombak'), 28597: ('IGD RSAB Harapan Kita', 'c_1f7a6a', 'c_eef0ec', 'g_4f9a92', 'kaca_gelap', ''), 561: ('RSAB Harapan Kita', 'c_1f7a6a', 'c_eef0ec', 'g_4f9a92', 'kaca_gelap', ''), 28037: ('RUMAH SAKIT KANKER DHARMAIS', 'c_1f5f9f', 'c_eceae4', 'c_7a4a38', 'kaca_gelap', 'balkon'),
 16841: ('RSUD TARAKAN', 'c_1f8a6a', 'g_e6ecee', 'c_c3272b', 'kaca_hijau', 'pita'), 16874: ('RSUD TARAKAN', 'c_1f8a6a', 'g_e3e7e8', 'c_2f8a5a', 'kaca_biru', 'kerangka'), 151195: ('RS HUSADA', 'c_f0f0ec', 'c_d9a189', 'c_c98a70', 'kaca_biru', 'lengkung'), 144787: ('RS HUSADA', 'c_1f5f9f', 'c_e2b49e', 'c_c98a70', 'kaca_biru', ''), 14930: ('RUMAH SAKIT PELNI', 'c_24407c', 'c_efefea', 'c_24407c', 'kaca_gelap', 'loji'),
 11031: ('Siloam Hospitals', 'c_f2f4f2', 'g_2f6a62', 'c_1f7a4a', 'kaca_hijau', 'kaca'), 269: ('RUMAH SAKIT MMC', 'c_24407c', 'c_f0f1ef', 'c_2f62a6', 'kaca_gelap', 'pita'), 9402: ('RS MEDISTRA', 'c_1f7a5a', 'c_f0f1f0', 'c_4a78b0', 'kaca_gelap', 'petak'), 420: ('RS SUMBER WARAS', 'c_3a4a5a', 'g_d9d6cc', 'c_b7b2a4', 'kaca_biru', 'pita'), 532: ('MURNI TEGUH', 'c_2f8ac0', 'g_4a4c4e', 'c_c3272b', 'kaca_gelap', 'kaca'),
 1829: ('mayapada hospital', 'c_1f4a8a', 'c_f1f3f3', 'c_3f8ab8', 'kaca_hijau', 'lengkung'), 36421: ('Budi Kemuliaan', 'c_2f8a4a', 'c_f0ead0', 'c_a9d2a6', 'kaca_gelap', 'petak'), 864: ('RUMAH SAKIT JAKARTA', 'c_2a3a4a', 'c_e9eaea', 'c_8f979c', 'kaca_gelap', 'lengkung'), 52893: ('RUMAH SAKIT TNI AL Dr. MINTOHARDJO', 'c_24407c', 'c_ecebe2', 'c_a8432f', 'kaca_gelap', 'loji'), 52887: ('RSGM LADOKGI', 'c_24407c', 'c_e9ebec', 'c_3f6f9f', 'kaca_gelap', 'pita'),
 18929: ('RSUD TANAH ABANG', 'c_f0f0ec', 'c_f0efe6', 'c_2f8a4a', 'kaca_gelap', 'petak'), 95222: ('RSUD TAMAN SARI', 'c_f0f0ec', 'c_e9eeee', 'c_3f9aa0', 'kaca_biru', 'kerangka'), 95140: ('RSUD SAWAH BESAR', 'c_24407c', 'c_eef0ef', 'c_2f62a6', 'kaca_gelap', 'pita'), 2115: ('HEARTOLOGY', 'c_c3272b', 'g_e8eaea', 'c_c3272b', 'kaca_biru', 'kaca'), 6461: ('RUMAH SEHAT SUNDA KELAPA', 'c_2f8a4a', 'c_f0f0ea', 'c_2f8a4a', 'kaca_hijau', 'pita'),
 14255: ('RS ABDI WALUYO', 'c_2f3fc0', 'c_efeee8', 'c_9aa4aa', 'kaca_gelap', 'loji'), 14248: ('YPK MANDIRI', 'c_24407c', 'c_eceae0', 'c_7fae5a', 'kaca_gelap', 'petak'), 43590: ('RS PUSAT PERTAMINA', 'c_c3272b', 'c_eceeee', 'c_24407c', 'kaca_gelap', 'pita'), 38: ('RS PERTAMINA TANJUNG DUREN', 'c_24407c', 'c_eceeee', 'c_c3272b', 'kaca_biru', 'pita') }
def rs(R, i, nama, _):
    P = R.ring(i); z1 = max(4, B['h'][i]); H = sisi2(i); d = muka(i, H); S = Sisi(R, P, d); A = luas(P); q = hc(i); tulis, th, cat, aks, kaca, gaya = RS.get(i) or (re.sub(r'(?i)rumah sakit (umum|khusus)?', 'RS', nama).strip().upper()[:26] or 'RUMAH SAKIT', pilih(['c_24407c', 'c_1f7a5a', 'c_c3272b'], q), pilih(['c_eef0ee', 'c_ecebe2', 'c_e6eef0'], hc(i, 1)), pilih(['c_3f86a8', 'c_2f8a5a', 'c_5a86b8', 'c_9ac0b4'], hc(i, 2)), 'kaca_gelap', pilih(['pita', 'petak', 'kerangka'], hc(i, 3)))
    n = max(1, round(z1 / 3.9)); puncak = z1
    if gaya == 'kaca': R.blok(P, 0, z1, n, kaca, (cat, .5, .02), (cat, 1.6, .12, .06), t=.12, dasar=('granit_gelap', 5))
    elif gaya == 'balkon': R.blok(P, 0, z1, n, kaca, (cat, 1.1, .1), (cat, 7.2, 1.1, .5), t=.6); [R.pelat(P, z1 * k / n - .1, z1 * k / n + .85, aks, .55) for k in range(1, n)]
    elif gaya == 'petak': dinding(R, P, z1, n, cat, kaca, None, 3.6, 1.9, 2.1, 'granit', 1); R.pelat(P, z1 - .1, z1 + .6, aks, .1); R.pelat(P, z1 + .6, z1 + .63, 'beton', -.3)
    elif gaya == 'kerangka': R.blok(P, 0, z1, n, kaca, (cat, .9, .05), (cat, 7.2, .8, .55, 1.2), t=.3, para=1.2)
    elif gaya == 'loji': dinding(R, P, z1, n, cat, kaca, None, 3, 1.3, 1.6, aks, .3); atap(R, P, z1 + .32, d, .75, 1.7, 'genteng', 4.4)
    else: R.blok(P, 0, z1, n, kaca, (cat, 2, .12), (cat, 7.2, .5, .1) if gaya == 'pita' else (cat, 3.6, 1.5, .2), t=.3, para=1.2); R.pelat(P, z1 + .35, z1 + 1, aks, .2); R.pelat(P, z1 + 1, z1 + 1.03, 'beton', -.3)
    if gaya == 'ombak': # atap kaca bergelombang di atas muka panjang
        E = [(-S.L / 2 + S.L * k / 24, z1 + 1.2 + 2.4 * (1 + math.sin(k / 24 * TAU * 1.25 - 1))) for k in range(25)]; S.poligon([(-S.L / 2, z1)] + E + [(S.L / 2, z1)], -9, .5, aks); puncak = z1 + 5
    if gaya == 'lengkung': # menara tengah melengkung
        r = min(S.L * .22, 11); x, y = S.t(0, -r * .35); [R.putar([(r, z1 * k / n - (.9 if k else 0)), (r, z1 * k / n + .9)], cat, 28, x, y, False) for k in range(n + 1)]; R.putar([(r - .3, 0), (r - .3, z1)], kaca, 28, x, y, False); R.putar([(r + .3, z1 + .4), (r + .3, z1 + 2.2), (r, z1 + 2.3)], cat, 28, x, y, False)
    if gaya != 'loji': R.mesin(P, z1 + (.4 if gaya != 'kaca' else 1), d, h=3.4)
    o = .75 if gaya == 'balkon' else .62 if gaya == 'kerangka' else .3; rr = min(S.L * .22, 11); oo = o if gaya != 'lengkung' else rr * .65 + .4
    t = min(1.7, max(.7, S.L * .05)); zt = z1 - t * 1.5 if z1 > 9 else z1 - .1; zt, oo = (z1 + .4, 1.8) if gaya == 'loji' else (zt, oo) if gaya in ('lengkung', 'ombak') else (z1 + 1.2, .12); S.teks(tulis, zt, t, th, oo, lebar=S.L * .8 if gaya != 'lengkung' else rr * 1.3) if oo != .12 else nama_atap(R, S, tulis, zt, t, th, S.L * .7)
    plus(R, S, -S.L * .5 + t * 1.6, zt + t * .5, t * .75, 'c_c3272b' if 'c3272b' not in th else 'c_1f7a4a', oo if gaya == 'loji' or oo == .12 else o) if S.L > 14 else None
    w = min(13, S.L * .45); R.kanopi(S, w, 6 if A > 600 else 3, 4 if z1 > 7 else 3, aks if gaya != 'kaca' else 'g_e8eaea', tebal=.8)
    if S.L > 24: a = S.L * .33; S.b(a - 3.2, a + 3.2, 0, 4, 3.4, 4.5, 'c_c3272b'); S.teks('IGD', 3.6, .72, 'l_ffffff', 4.02, a); [S.b(a + e * 2.9 - .15, a + e * 2.9 + .15, 3.4, 3.7, 0, 3.4, 'c_c3272b') for e in (-1, 1)]; R.pintu(S, 3.2, a, 2.8)
# ---- kampus
KP = { # gedung: (huruf, warna huruf, tembok, aksen, kaca, gaya)
 83191: ('UNIVERSITAS TARUMANAGARA', 'c_7a1f2b', 'g_e9ebec', 'g_8f969c', 'kaca_biru', 'untar'), 83197: ('UNIVERSITAS TRISAKTI', 'c_2a3a4a', 'c_efefec', 'c_efefec', 'kaca_gelap', 'sirip'), 83205: ('TRISAKTI SCHOOL OF MANAGEMENT', 'c_24407c', 'c_eceeee', 'c_24407c', 'kaca_biru', 'pita'), 16448: ('UNIKA ATMA JAYA', 'c_2a3a4a', 'c_f0f0ee', 'c_b8412f', 'kaca_gelap', 'petak'), 9758: ('ATMA JAYA', 'c_2a3a4a', 'c_f0f0ee', 'c_b8412f', 'kaca_gelap', 'petak'), 16446: ('', '', 'c_a8563f', 'c_f0f0ee', 'kaca_gelap', 'pita'), 9768: ('ATMA JAYA', 'c_f0f0ee', 'g_8a8f94', 'c_b8412f', 'kaca_biru', 'pita'),
 11055: ('PERBANAS INSTITUTE', 'c_24407c', 'c_7fc0d8', 'c_2f5fb0', 'kaca_biru', 'silinder'), 11057: ('', '', 'c_eef0f0', 'c_7fc0d8', 'kaca_biru', 'silinder'), 11053: ('ABFI PERBANAS', 'c_24407c', 'c_d9d9d2', 'c_2f5fb0', 'kaca_gelap', 'pita'), 1993: ('UNIVERSITAS MOESTOPO', 'c_24407c', 'c_efefea', 'c_a8432f', 'kaca_gelap', 'tritis'), 144102: ('UNIVERSITAS BUNDA MULIA', 'c_f0f0ec', 'c_e6d3a2', 'c_2f5fc0', 'kaca_biru', 'rangka'), 1992: ('BINUS UNIVERSITY', 'c_e07a1f', 'g_e8eaea', 'c_e07a1f', 'kaca_biru', 'pita'),
 14441: ('UNIVERSITAS BAKRIE', 'c_8e1b2f', 'c_eceae4', 'c_8e1b2f', 'kaca_biru', 'pita'), 44206: ('UNIVERSITAS AL AZHAR INDONESIA', 'c_1f6b46', 'c_ecebe0', 'c_1f6b46', 'kaca_gelap', 'tritis'), 1688: ('PASCASARJANA UNIVERSITAS BRAWIJAYA', 'c_24407c', 'c_e8e9e6', 'c_24407c', 'kaca_biru', 'pita'), 1604: ('UNIVERSITAS NEGERI JAKARTA', 'c_1f6b46', 'c_e6e8dc', 'c_1f6b46', 'kaca_gelap', 'petak') }
def kampus(R, i, nama, _):
    P = R.ring(i); z1 = max(4, B['h'][i]); n = max(1, round(z1 / 3.9)); H = sisi2(i); d = muka(i, H); S = Sisi(R, P, d); pn = nama.upper() if not re.match(r'(?i)(gedung|unit)\b', nama) else ''
    tulis, th, cat, aks, kaca, gaya = KP.get(i) or (pn[:32], pilih(['c_24407c', 'c_6a2a2a', 'c_1f6b46', 'c_2a3a4a'], hc(i)), pilih(['c_eceeec', 'c_e6e0ce', 'c_dfe3e4', 'g_d9dadb'], hc(i, 1)), pilih(['c_24407c', 'c_8b3a2c', 'c_3f6f9f', 'c_1f6b46', 'c_70757c'], hc(i, 2)), pilih(['kaca_gelap', 'kaca_biru'], hc(i, 3)), pilih(['pita', 'petak', 'sirip', 'tritis'] if z1 > 6 else ['petak', 'tritis'], hc(i, 4)))
    o = .3
    if gaya == 'sirip': R.blok(P, 0, z1, n, kaca, (cat, 1.7, .55), None, t=.5, para=1.6); o = .72 # lempeng putih mendatar, melebar ke atas
    elif gaya == 'petak': dinding(R, P, z1, n, cat, kaca, None, 3, 1.7, 1.7, aks, 1); [R.pelat(P, z1 * k / n - .9, z1 * k / n - .55, aks, .08) for k in range(1, n + 1)]
    elif gaya == 'tritis': dinding(R, P, z1, n, cat, kaca, None, 3.2, 1.2, 1.5, aks, .3); [R.pelat(P, z1 * k / n - .2, z1 * k / n + .12, aks, .9) for k in range(1, n)]; atap(R, P, z1 + .32, d, .7, 1.6, 'genteng', 4); o = .2
    elif gaya == 'rangka': # rangka biru di atas kaca, balkon krem, lis kuning
        R.blok(P, 0, z1, n, kaca, (cat, 1.3, .2), (aks, 8, 1.1, .7, 3, 7), t=.4, para=1.4); [R.pelat(P, z1 * k / n + .75, z1 * k / n + .95, 'c_f0b22e', .28) for k in range(1, n)]; o = .95
    elif gaya == 'silinder':
        R.blok(P, 0, z1, n, kaca, (cat, 1.7, .15), (cat, 3.2, 1.1, .15), t=.3); K = Kotak(P, d); r = min(K.B * .24, 7)
        for b in (.2, .8): x, y = K.t(.94, b); R.putar([(r - .25, 0), (r - .25, z1 + 1)], kaca, 24, x, y, False); [R.putar([(r, z1 * k / n - .85), (r, z1 * k / n + .75)], aks, 24, x, y, False) for k in range(n + 1)]; R.putar([(r + .4, z1 + .9), (r + .4, z1 + 1.6), (r * .2, z1 + 4), (0, z1 + 4)], aks, 24, x, y, False)
        o = .3
    elif gaya == 'untar': # podium kaca berbingkai putih tebal, menara di belakang
        K = Kotak(P, d); R.blok(P, 0, 19, 5, kaca, (cat, .7, .05), (cat, 2.4, .25, .15), t=.3); R.pelat(P, 18.6, 21.4, cat, 1.1); M = rapikan(K.pot(.05, .5, .2, .8)); R.blok(M, 19, z1, round((z1 - 19) / 3.9), kaca, (cat, .8, .1), (aks, 5, .6, .4, 2), t=.3); [S.b(a - .7, a + .7, .2, 1.2, 0, 19, cat) for a in (-S.L * .47, S.L * .47)]; z1 = 19.8; o = 1.15
    else: R.blok(P, 0, z1, n, kaca, (cat, 1.6, .2), (cat, 7, .7, .25), t=.35, para=1.3); R.pelat(P, z1 + .5, z1 + 1.32, aks, .28); R.pelat(P, z1 + 1.32, z1 + 1.35, 'beton', -.3)
    if gaya not in ('tritis', 'untar'): R.mesin(P, z1 + .4, d, h=3.4)
    if tulis: t = min(1.7, max(.55, S.L * .045)); nama_atap(R, S, tulis, z1 + {'sirip': 1.65, 'rangka': 1.45, 'pita': 1.36}.get(gaya, 1.05), t, th, S.L * .8) if gaya in ('sirip', 'petak', 'rangka', 'pita') else S.teks(tulis, z1 - t * 1.25 if gaya != 'untar' else 19.1, t, th, o, lebar=S.L * (.24 if gaya == 'silinder' else .84))
    R.kanopi(S, min(11, S.L * .4), 4.5 if S.L > 16 else 2.4, 3.9 if z1 > 7 else 2.9, aks, tebal=.6)
# ---- mal dan pusat dagang
ML = { # gedung: dict(tulis, huruf, kulit, kaca, atrium jari-jari, unsur khas); hias = [(a0, a1, z0, z1, bahan)] sebagai pecahan lebar dan tinggi muka
 94128: dict(t='GRAND INDONESIA', h='emas', k='g_c9c0ac', kc='kaca_biru', r=15, hias=[(.62, .8, .3, .92, 'l_3a5fd0')]), 93689: dict(t='PLAZA INDONESIA', h='emas', k='g_d3c7ae', kc='kaca_gelap', garis=1), 115: dict(t='SENAYAN CITY', h='c_3a4a4a', k='g_dfe0da', kc='kaca_hijau', kaca=1), 143: dict(t='PLAZA SENAYAN', h='emas', k='g_d8b48e', kc='kaca_hijau', r=14, kubah='c_3f9a98', lis='c_3f9a98'), 117: dict(t='Sarinah', h='l_ff3a30', k='g_e6e2d6', kc='kaca_gelap', sirip='c_b8954a'),
 1179: dict(t='PACIFIC PLACE', h='c_2a3a4a', k='g_e3e2dc', kc='kaca_biru', r=16), 1564: dict(t='TAMAN ANGGREK', h='l_ffffff', k='g_8f8a94', kc='kaca_gelap', led=1), 2116: dict(t='Central Park', h='l_4fd08a', k='g_d9cdb6', kc='kaca_biru', r=17), 149: dict(t='fX SUDIRMAN', h='c_f2f2ee', k='g_e4e6e6', kc='kaca_biru', r=13, hias=[(.1, .3, .25, .8, 'c_3f8fd0')]), 2020: dict(t='KUNINGAN CITY', h='l_ffffff', k='kayu_bilah', kc='kaca_hijau', r=14), 82059: dict(t='LOTTE MALL', h='c_c3272b', k='g_e3cf9a', kc='kaca_hijau', kaca=1),
 311: dict(t='MALL AMBASADOR', h='c_b8412f', k='g_dcdcd4', kc='kaca_hijau', r=8, atap='c_a35a3a', lis='c_c8473a'), 306: dict(t='ITC KUNINGAN', h='c_c3272b', k='g_dcdcd4', kc='kaca_hijau', lis='c_c8473a'), 419: dict(t='ITC ROXY MAS', h='c_c3272b', k='c_e6dcc2', kc='kaca_biru', r=9, hias=[(.08, .3, .45, .85, 'c_2f62b0'), (.7, .92, .45, .85, 'c_e8e4da')]), 95685: dict(t='MANGGA DUA SQUARE', h='c_c3272b', k='g_e6e8ea', kc='kaca_biru', hias=[(.02, .2, .2, .97, 'c_f0b22e'), (.2, .42, .1, .72, 'c_c3272b'), (.42, .6, .15, .8, 'c_2f62b0'), (.86, .98, .1, .97, 'c_c3272b')]),
 95080: dict(t='WTC MANGGA DUA', h='l_ff5a3a', k='g_3f6fb8', kc='kaca_hijau', r=12, kubah='c_3f9a88', hias=[(.3, .7, .0, .2, 'c_e8a82e')]), 95089: dict(t='ITC MANGGA DUA', h='c_c3272b', k='c_e6e2d4', kc='kaca_biru', lis='c_c3272b'), 95095: dict(t='LTC GLODOK', h='c_c3272b', k='g_f0bf2e', kc='kaca_biru', hias=[(.0, .12, 0, 1, 'c_2f3f9f'), (.88, 1, 0, 1, 'c_c8372b')]), 2447: dict(t='GAJAH MADA PLAZA', h='l_ffe2b4', k='g_d8c9a8', kc='kaca_gelap', sirip='c_b59a5e', r=10), 331: dict(t='THAMRIN CITY', h='c_c3272b', k='c_ecdcae', kc='kaca_biru', r=16, hias=[(.05, .14, 0, .95, 'c_e8a83a'), (.86, .95, 0, .95, 'c_e8a83a')]),
 97413: dict(t='SEASONS CITY', h='l_ffffff', k='g_a9b0b6', kc='kaca_biru', z=32, r=13), 1180: dict(t='plaza festival', h='c_7ab82e', k='g_9a9a92', kc='kaca_gelap', r=10, piramida=1), 93983: dict(t='SPARK', h='l_4fb0ff', k='g_8f9498', kc='kaca_biru', jala=1), 136: dict(t='LIPPO MALL NUSANTARA', h='c_c3272b', k='g_d9dadb', kc='kaca_hijau', kaca=1), 203: dict(t='CITYWALK SUDIRMAN', h='l_ffffff', k='g_dcdedf', kc='kaca_biru', hias=[(.6, .74, .3, .9, 'l_b03a8a'), (.78, .9, .3, .9, 'l_3a5fd0')]), 95100: dict(t='GLODOK PLAZA', h='c_c3272b', k='c_e9e7de', kc='kaca_biru', r=9, hias=[(.8, .95, 0, 1, 'c_b83a3f')]),
 95102: dict(t='HARCO GLODOK', h='c_f2f2ee', k='g_3a4a5a', kc='kaca_biru', hias=[(.06, .3, .3, .92, 'c_c3272b'), (.32, .5, .3, .62, 'c_2f8a4a'), (.32, .5, .64, .92, 'c_c3272b'), (.52, .74, .3, .92, 'c_c3272b')]), 150220: dict(t='PASAR PAGI MANGGA DUA', h='c_f2f2ee', k='c_e6e4dc', kc='kaca_gelap', gerbang='c_c8372b', lis='c_c8372b'), 146: dict(t='RATU PLAZA', h='c_3a3a3a', k='g_dedcd2', kc='kaca_gelap'), 260: dict(t='PLAZA SLIPI JAYA', h='c_c3272b', k='c_dfe3e4', kc='kaca_biru', lis='c_2f62b0'), 262: dict(t='SETIABUDI ONE', h='c_2a3a4a', k='g_c9c4b8', kc='kaca_gelap', garis=1), 252: dict(t='JAKARTA DESIGN CENTER', h='c_24407c', k='g_dfe3e6', kc='kaca_biru'), 24900: dict(t='ROXY SQUARE', h='c_c3272b', k='g_dcd6c6', kc='kaca_biru', r=10), 95164: dict(t='MAL MANGGA DUA', h='c_c3272b', k='c_e6dfcb', kc='kaca_biru', r=9, lis='c_3f8a6a'),
 95098: dict(t='GRAND PARAGON', h='emas', k='g_d3c7ae', kc='kaca_gelap', r=9), 94028: dict(t='BELLAGIO', h='emas', k='c_e6d8ba', kc='kaca_gelap', lis='c_a3743a'), 28: dict(t='ISTANA PASAR BARU', h='c_c3272b', k='c_e8dcc0', kc='kaca_gelap', gerbang='c_c3272b'), 2641: dict(t='NEO SOHO', h='l_ffffff', k='g_c9ccce', kc='kaca_biru', kaca=1), 95688: dict(t='HARCO MANGGA DUA', h='c_c3272b', k='c_e4e2da', kc='kaca_biru', lis='c_2f62b0'), 95112: dict(t='CITYWALK GAJAH MADA', h='c_f2f2ee', k='g_b9b3a6', kc='kaca_biru', z=22), 94100: dict(t='AGORA MALL', h='emas', k='g_b7a88f', kc='kaca_gelap', z=24, kaca=1) }
def mal(R, i, nama, _):
    P = R.ring(i); q = ML.get(i, {}); zg = B['h'][i]; z1 = q.get('z', zg); z1 = max(z1, 7); H = sisi2(i); d = muka(i, H); S = Sisi(R, P, d); L = S.L; k = q.get('k') or pilih(['g_dedcd4', 'g_cfd4d6', 'c_e6dfcb', 'g_c9bda6'], hc(i)); kc = q.get('kc', 'kaca_biru'); w0 = 5.2; aks = q.get('lis') or pilih(['c_c3272b', 'c_2f62b0', 'c_3f8a6a', 'c_70757c'], hc(i, 2)); n = max(1, round((z1 - w0) / 5))
    R.blok(P, 0, w0, 1, 'kaca', ('granit_gelap', .7, .15), ('granit', 6, .9, .2), t=.5, para=0); R.loft([[(*p, z) for p in geser(P, o)] for z, o in ((w0, 0), (z1 + 1.1, 0), (z1 + 1.1, -.35), (z1 + .3, -.35))], k, False); R.pelat(P, z1 + .2, z1 + .56, 'beton', -.36) # etalase di bawah, kulit panel di atas
    if q.get('kaca'): R.blok(P, w0, z1, n, kc, (k, .7, .3), (k, 3, .2, .35), t=-.15, para=1.1)
    if q.get('garis'): [R.pelat(P, z, z + .35, 'c_a89878', .12) for z in [w0 + 2.2 * e for e in range(1, int((z1 - w0) / 2.2))]]
    if q.get('lis') or not q: [R.pelat(P, z, z + .5, aks, .22) for z in [w0 + (z1 - w0) * e / n for e in range(n + 1)]]; [R.pelat(P, z + .5, z + 1.9, 'kaca_gelap', .06) for z in [w0 + (z1 - w0) * e / n for e in range(n)]]
    if q.get('sirip'): # kisi tegak keemasan di atas etalase
        for a, b in zip(P, P[1:] + P[:1]):
            l = math.dist(a, b); m = int(l / 1.1); e = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); f = (e[1], -e[0])
            for j in range(m): c = (j + .5) / m * l; g = .3 + .5 * (j % 3 == 0); z0_ = w0 + 1.2 + (j * 7 % 5) * .5; T = [(a[0] + e[0] * (c + x) + f[0] * y, a[1] + e[1] * (c + x) + f[1] * y) for x, y in ((-.12, g + .3), (-.12, 0), (.12, 0), (.12, g + .3))]; T = T if luas(T) > 0 else T[::-1]; R.loft([[(*p, z0_) for p in T], [(*p, z1 + .4 - (j * 3 % 4) * .4) for p in T]], q['sirip'])
    if q.get('led'): # selubung layar LED: pita warna tegak yang menyala
        W = ['l_ff9a4a', 'l_ff7a3a', 'l_f0563a', 'l_e8443a', 'l_d63a62', 'l_c23a8a', 'l_9a3ab0', 'l_6a3ad0']; g = 0
        for a, b in zip(P, P[1:] + P[:1]):
            l = math.dist(a, b); m = max(1, int(l / 1.6)); e = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); f = (e[1], -e[0])
            for j in range(m): g += 1; c0, c1 = l * j / m + .08, l * (j + 1) / m - .08; T = [(a[0] + e[0] * c + f[0] * y, a[1] + e[1] * c + f[1] * y) for c, y in ((c0, .3), (c0, .02), (c1, .02), (c1, .3))]; T = T if luas(T) > 0 else T[::-1]; R.loft([[(*p, w0 + 1.4) for p in T], [(*p, z1 - .4) for p in T]], W[max(0, min(7, int(3.6 + 3.4 * math.sin(g * .045) + hc(g) * 1.2)))])
    if q.get('jala'): # cangkang anyaman melengkung
        for e in range(26): a = -L / 2 + L * e / 25; t = 1 - ((a + L * .1) / (L * .62)) ** 2; S.b(a - .18, a + .18, .3, 1.1, 3, 3 + (z1 + 5) * max(.25, t), 'c_d9dcde')
        for e in range(1, 7): z = 3 + (z1 + 3) * e / 7; S.b(-L * .46, L * .42, .35, .7, z, z + .3, 'c_d9dcde')
    if not any(q.get(e) for e in ('kaca', 'led', 'jala', 'sirip', 'garis')): # dinding panel berlis tegak, dengan papan iklan penyewa di muka
        R.blok(P, w0, z1, 1, k, (k, .8, .14), (k, 9, .8, .2, 0, 6), t=-.1, para=1.1); m = int(L / 9)
        if not q.get('hias') and z1 - w0 > 6: [(S.b(-L / 2 + 9 * e + 1.4, -L / 2 + 9 * e + 7.6, .1, .34, w0 + 1.6, z1 - 1.6 - (hc(i, e) * 2), 'besi_hitam'), S.b(-L / 2 + 9 * e + 1.6, -L / 2 + 9 * e + 7.4, .34, .38, w0 + 1.8, z1 - 1.8 - (hc(i, e) * 2), pilih(['l_d8322e', 'l_2f5fd0', 'l_e8b03a', 'l_e8e4dc', 'l_2f8a6a', 'l_c23a8a', 'l_38404a'], hc(i, e + 31)))) for e in range(m) if abs(-L / 2 + 9 * e + 4.5) > max(16, q.get('r', 0) + 5) and hc(i, e + 60) < .55]
    r = min(q.get('r', 0), L * .3); o = .56 if q.get('hias') else .4
    if r: # atrium kaca membulat di muka
        x, y = S.t(0, -r * .45); zr = z1 + 3; R.putar([(r, w0 - .3), (r, zr)], kc, 36, x, y, False); [R.putar([(r + .15, z), (r + .15, z + .55)], q.get('lis', k), 36, x, y, False) for z in [w0 - .3 + (zr - w0) * e / 5 for e in range(6)]]; [R.putar([(.4, 0), (.4, w0)], k, 12, *S.t(math.sin(e) * r * .9, -r * .45 + math.cos(e) * r * .9)) for e in (-.9, -.45, 0, .45, .9)]; o = r * .55 + .5
        [R.rinci(lambda e=e: R.balok((x + math.cos(e) * (r + .05), y + math.sin(e) * (r + .05), w0), (x + math.cos(e) * (r + .05), y + math.sin(e) * (r + .05), zr), .07, 'baja')) for e in [TAU * j / 30 for j in range(30)]]
        if q.get('kubah'): R.putar([(r + 1.4, zr), (r + 1.4, zr + .6), (r * .72, zr + 2.6), (r * .72, zr + 4.6), (r * .85, zr + 4.8), (r * .2, zr + 8), (0, zr + 8.2)], q['kubah'], 36, x, y, False)
        if q.get('atap'): S.poligon([(-r, zr), (r, zr), (0, zr + 7)], -r * .4, r * .4, q['atap'])
    if q.get('piramida'): x, y = S.t(L * .22, -9); R.loft([[(x + a * 8, y + b * 8, z1 + 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(x + a * .2, y + b * .2, z1 + 9) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]], 'kaca_muda')
    if q.get('gerbang'): g = q['gerbang']; w = min(9, L * .16); S.poligon([(-w, 0), (-w, z1 - w * .5)] + [(-w * math.cos(e / 12 * math.pi), z1 - w * .5 + w * .9 * math.sin(e / 12 * math.pi)) for e in range(1, 12)] + [(w, z1 - w * .5), (w, 0)], 0, 2.4, g); S.poligon([(-w * .72, 0), (-w * .72, z1 - w * .6)] + [(-w * .72 * math.cos(e / 12 * math.pi), z1 - w * .6 + w * .65 * math.sin(e / 12 * math.pi)) for e in range(1, 12)] + [(w * .72, z1 - w * .6), (w * .72, 0)], 2.4, 2.5, kc); o = 2.55
    for a0, a1, b0, b1, m in q.get('hias', []): S.b(-L / 2 + L * a0, -L / 2 + L * a1, 0, .5, w0 + (z1 + 1 - w0) * b0 if b0 else .2, w0 + (z1 + 1 - w0) * b1, m)
    tulis = q.get('t') or re.sub(r'(?i)^(pd )?pasar jaya\s*', '', nama).upper()[:26]; t = min(3.2, max(.8, L * .045)); lebar = (r * 1.25 if r else L * .7); zt = z1 - t * 1.6 if not q.get('sirip') else w0 + .1
    if tulis and r and not q.get('sirip'): w = min(lebar, len(tulis) * t * .8) / 2 + .7; S.b(-w, w, r * .3, o, zt - t * .35, zt + t * 1.35, 'g_f0f0ec' if q.get('h', 'c_c3272b')[:4] not in ('emas', 'c_f2', 'l_ff') else 'granit_gelap'); o += .03 # papan nama di muka atrium
    if tulis: S.teks(tulis, zt, t if not q.get('sirip') else 1.9, q.get('h', 'c_c3272b'), o if not q.get('sirip') else o + .55, lebar=lebar)
    w = min(26, L * .4); zk = 4.4; ok = o + 6.5; S.b(-w / 2, w / 2, -.2, ok, zk, zk + .7, q.get('lis', 'putih')); S.b(-w / 2 + .3, w / 2 - .3, 0, ok - .3, zk - .06, zk, 'putih'); [S.kolom(e * (w / 2 - 1), ok - 1, 0, zk, .38, 'granit') for e in (-1, -.33, .33, 1)]; R.rinci(lambda: [S.b(-w / 2 + w * (e + .5) / 7 - .35, -w / 2 + w * (e + .5) / 7 + .35, ok * .55, ok * .55 + .3, zk - .1, zk - .05, 'lampu_hangat') for e in range(7)]); S.b(-w * .3, w * .3, -.4, o * .2 + .3, .05, 3.6, 'kaca')
    if zg > z1 + 8: K = Kotak(P, d); M = rapikan(K.pot(.12, .8, .14, .86)); R.blok(M, z1 + 1, zg, round((zg - z1) / 3.6), 'kaca_biru', (P_, 1.2, .2), (P_, 3.6, 1.2, .25), t=.3); R.mesin(M, zg, d)
    else: # atap: rumah lift, pendingin udara, dan pipa
        R.mesin(P, z1 + .45, d, h=4.2); K = Kotak(P, d); D_ = geser(P, -3) if len(P) < 60 else P
        def ac():
            for a in range(1, 8):
                for b in range(1, 8):
                    x, y = K.t(a / 8 + .02, b / 8 + .02)
                    if hc(i + a, b) < .42 and all(di_dalam(D_, x + e, y + f) for e in (-3, 3) for f in (-2, 2)): R.kotak(x, y, z1 + .45, 3.4, 2.2, 1.9, 'panel_abu'); R.putar([(.8, z1 + 2.35), (.8, z1 + 2.6)], 'kisi', 12, x, y)
        R.rinci(ac)
BUAT = {'sd': sekolah, 'smp': sekolah, 'sma': sekolah, 'sekolah': sekolah, 'polisi': polisi, 'damkar': damkar, 'rs': rs, 'kampus': kampus, 'mal': mal}
nm = dict(map(tuple, C['names'])); SUDAH = {} # gedung -> [nama, jenis]
A_ = lambda i: abs(luas(cincin(i)))
for i, n, j, u, lt, k in U['g']:
    if j not in BUAT or not n or not u or B['h'][i] < 2.4 or A_(i) < (40 if j in ('polisi', 'damkar') else 110): continue
    if j == 'mal' and (A_(i) < 900 or (B['h'][i] > 60 and i not in ML)): continue
    if j == 'polisi' and (B['h'][i] > 16 or A_(i) > 1500): continue
    SUDAH[i] = [n, j]
for i, n, j, u, lt in NG: # kantor polisi yang sudah tercatat sebagai gedung pemerintah
    if re.search(r'\bpol(sek|sub|isi)|\bpos pol|\bpol sub', n, re.I) and B['h'][i] < 12 and i not in SUDAH and B['h'][i] > 2.4: SUDAH[i] = [n, 'polisi']
for i in list(ML) + list(RS) + list(KP): SUDAH.setdefault(i, [nm.get(i, ''), 'mal' if i in ML else 'rs' if i in RS else 'kampus'])
if ARG[1] == 'daftar': json.dump([[i, n, [], j] for i, (n, j) in sorted(SUDAH.items())], open(ARG[0] + '/daftar.json', 'w'), ensure_ascii=False); print('UMUM', len(SUDAH), {j: sum(v[1] == j for v in SUDAH.values()) for j in BUAT})
else:
    for i in [int(x) for x in ARG[2:]] if ARG[1] == 'n' else sorted(SUDAH, key=lambda i: -A_(i))[int(ARG[1])::int(ARG[2])]:
        if ARG[1] != 'n' and os.path.exists(f'{ARG[0]}/n{i}.glb'): continue
        try: FON.clear(); [bpy.data.meshes.remove(m) for m in list(bpy.data.meshes)]; R = G(i); BUAT[SUDAH[i][1]](R, i, *SUDAH[i]); print('MUKA', i, *muka(i)); ekspor(R, f'n{i}', ARG[0], 34, 6, ('beton',))
        except Exception as e: import traceback; print('GAGAL', i, SUDAH[i], repr(e), traceback.format_exc()[-400:].replace('\n', ' | '), flush=True)
