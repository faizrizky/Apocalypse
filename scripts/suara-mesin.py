# Suara mesin, gas, dan rem kendaraan, sambungan rel, serta riuh orang. Mesin dibangun dari letupan tiap silinder yang bergema di pipa knalpot; tidak ada rekaman yang diunduh.
# python3 scripts/suara-mesin.py assets/sfx/kota   (perlu numpy dan ffmpeg; riuh orang memakai orang.m4a hasil suara-indonesia.py)
import sys, os, json, numpy as np
ASLI = sys.argv[:]; sys.argv = [sys.argv[0], sys.argv[1], sys.argv[1]]; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'suara-kota.py')).read().split("save('jalan'")[0])
R = np.random.default_rng(11); putaran = lambda o: np.concatenate([o[-(SR // 10):], o, o[:SR // 10]]); st = lambda m, l=.25, d=173: np.stack([m, m * (1 - l) + np.roll(m, d) * l], 1).astype(np.float32)
def saring(x, H): n = len(x); f = np.maximum(1, np.fft.rfftfreq(n, 1 / SR)); return np.fft.irfft(np.fft.rfft(x) * H(f), n) # melingkar, jadi ujung dan pangkal putaran tetap menyambung
puncak = lambda f, c, q, a: a / np.sqrt(1 + (q * (f / c - c / f)) ** 2)
bising = lambda n, lo, hi: saring(R.standard_normal(n), lambda f: 1 / (1 + (lo / f) ** 4) / (1 + (f / hi) ** 4))
def mesin(rpm, sil, sec, pipa, redam, badan, letup=.0022, desis=.35, acak=.03, katup=0, sumbat=.25, desau=(0, 300, 3000), dorong=1.4, ketuk=0):
    # rpm putaran mesin 4 tak, sil silinder, pipa (panjang gema dtk, pantulan), redam = batas atas knalpot Hz, badan = [(Hz, tajam, kuat)], ketuk = bunyi pembakaran diesel
    sik = 120 / rpm; N = max(2, round(sec / sik)); n = int(N * sik * SR); x = np.zeros(n); kl = np.zeros(n); kt = np.zeros(n); beda = 1 + R.uniform(-.16, .16, sil)
    m = int(.05 * SR); t = np.arange(m) / SR
    for c in range(N):
        for s in range(sil):
            i = int((c + (s + R.uniform(-acak, acak)) / sil) * sik * SR) % n; a = beda[s] * R.uniform(1 - acak * 4, 1 + acak * 2); p = a * (np.exp(-t / letup) - .55 * np.exp(-t / (letup * 2.6))) + a * desis * R.standard_normal(m) * np.exp(-t / (letup * 1.7)); np.add.at(x, (i + np.arange(m)) % n, p)
            if ketuk: np.add.at(kt, (i + np.arange(m)) % n, a * R.standard_normal(m) * np.exp(-t / .0035))
            if katup: np.add.at(kl, (i + int(sik * SR * .3 / sil) + np.arange(400)) % n, R.uniform(.5, 1) * R.standard_normal(400) * np.exp(-np.arange(400) / 60))
    T, g = pipa; o = saring(x, lambda f: 1 / (1 + g * np.exp(-2j * np.pi * f * T) / (1 + (f / 2600) ** 2)) / (1 + (f / redam) ** 2.4) / (1 + (28 / f) ** 4))
    o /= np.abs(o).max(); o = np.tanh(o * dorong * 1.6) + sumbat * saring(o, lambda f: sum(puncak(f, *b) for b in badan)) * 2.2; o /= np.abs(o).max()
    if katup: o += katup * saring(kl, lambda f: puncak(f, 3400, 1.2, 1) + puncak(f, 6100, 2, .6)) / np.abs(kl).max()
    if ketuk: k = saring(kt, lambda f: puncak(f, 1150, 1.6, 1) + puncak(f, 2300, 1.8, .8) + puncak(f, 480, 1.4, .7)); o += ketuk * k / np.abs(k).max()
    if desau[0]: o += desau[0] * bising(n, *desau[1:]) * (1 + .25 * np.sin(2 * np.pi * N * sil * np.arange(n) / n)) / 3
    return putaran(o / np.abs(o).max())
def simpan(nama, o, laju='56k'): save(nama, st(o), .6, laju); print('   panjang putaran', round((len(o) - 2 * (SR // 10)) / SR, 3))
# mobil bensin 4 silinder: halus dan teredam; saat digas lebih terbuka dan berdesau di saringan udara
simpan('mesinMobil', mesin(1500, 4, 3, (.0125, .45), 260, [(95, 2, 1), (210, 2, .7), (420, 3, .3)], desis=.12, katup=.05, desau=(.10, 200, 2400), dorong=1))
simpan('gasMobil', mesin(3000, 4, 3, (.0125, .5), 620, [(120, 2, 1), (330, 2, .8), (760, 2, .5)], desis=.3, katup=.05, desau=(.34, 260, 2600), dorong=1.7))
# bus diesel 6 silinder: ketukan pembakaran, putaran rendah; digas: turbin bersiul
bus = mesin(700, 6, 3.4, (.021, .4), 210, [(60, 2, 1), (130, 2, .9), (300, 2, .5)], letup=.004, desis=.2, acak=.05, ketuk=.4, desau=(.10, 100, 1200), dorong=1.3); simpan('mesinBus', bus)
b = mesin(1500, 6, 3.2, (.021, .5), 420, [(75, 2, 1), (170, 2, .9), (420, 2, .7)], letup=.0034, desis=.35, acak=.035, ketuk=.5, desau=(.5, 200, 3200), dorong=2.2); g = SR // 10; n = len(b) - 2 * g; t = np.arange(n) / n; siul = sum(a * np.sin(2 * np.pi * round(f * n / SR) * t + .8 * np.sin(2 * np.pi * 9 * t)) for f, a in ((2850, .05), (2874, .03), (5700, .012))); simpan('gasBus', putaran(b[g:-g] + siul))
# motor satu silinder 110-125 cc: letupan jarang, knalpot standar teredam, rantai atau CVT mendesis
simpan('mesinMotor', mesin(1900, 1, 3, (.0062, .4), 520, [(140, 2, 1), (320, 2.4, .8), (900, 2, .4)], letup=.0028, desis=.3, acak=.05, katup=.16, desau=(.12, 900, 5200), dorong=1.4))
simpan('gasMotor', mesin(5200, 1, 3, (.0062, .5), 900, [(180, 2, 1), (430, 2, .9), (1200, 2, .6)], letup=.002, desis=.4, acak=.025, katup=.1, desau=(.34, 700, 5200), dorong=2))
# knalpot brong: pipa pendek tanpa peredam, letupannya tajam, pecah, dan jauh lebih keras
simpan('brong', mesin(4600, 1, 3, (.0041, .72), 5200, [(210, 2, 1), (680, 1.6, 1.1), (1900, 1.4, 1), (3400, 1.6, .5)], letup=.0011, desis=1.1, acak=.045, desau=(.1, 700, 5000), dorong=4.2, sumbat=.5), '64k')
brong = mesin(1700, 1, 2.8, (.0041, .7), 4600, [(190, 2, 1), (560, 1.6, 1.1), (1700, 1.4, .9)], letup=.0014, desis=1, acak=.09, dorong=3.6, sumbat=.5); simpan('brongLangsam', brong, '64k')
# rem angin bus: decit tromol sesaat lalu "pssst" katup dilepas
n = int(2.3 * SR); t = np.arange(n) / SR; e = lambda a, b, c: np.clip((t - a) / b, 0, 1) * np.exp(-np.maximum(0, t - a - b) / c)
decit = sum(a * np.sin(2 * np.pi * np.cumsum(f * (1 - .035 * t + .004 * np.sin(2 * np.pi * 23 * t))) / SR) for f, a in ((1720, .5), (3440, .22), (2310, .2), (5160, .08))) * np.clip(t / .25, 0, 1) * np.clip((1.15 - t) / .2, 0, 1) * (.75 + .25 * np.sin(2 * np.pi * 31 * t))
angin = bising(n, 1500, 9000) / 3 * (e(1.12, .015, .2) + .55 * e(1.62, .02, .13)) + bising(n, 200, 900) / 3 * .5 * e(1.12, .01, .06); save('remBus', st(.3 * decit + 1.6 * angin), .6, '64k')
# roda melewati sambungan rel ("jes"): hentakan bogi berat, besi berdenting pendek, lalu desis
n = int(.36 * SR); t = np.arange(n) / SR; jes = 1.1 * np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-t / .012)) / SR) * np.exp(-t / .055) + sum(a * np.sin(2 * np.pi * f * t + p) * np.exp(-t / d) for f, a, d, p in ((412, .3, .03, 0), (927, .26, .022, 1), (1630, .2, .018, 2), (2790, .12, .012, .5))) + 1.5 * bising(n, 1400, 7000) / 3 * np.exp(-t / .034) + .8 * bising(n, 250, 1100) / 3 * np.exp(-t / .05); jes *= np.minimum(1, t / .0015); save('jes', st(jes, .15, 61), .7, '64k')
# mobil listrik: hanya desir ban di aspal, berdenyut halus oleh kembangan ban, dan dengung tipis motor listriknya (suara pejalan kaki di bawah 30 km/j)
n0 = 4 * SR; t = np.arange(n0) / n0; ban = saring(R.standard_normal(n0), lambda f: puncak(f, 820, .9, 1) + puncak(f, 260, 1, .55) + puncak(f, 2400, .8, .28)); ban /= np.abs(ban).max(); alur = 1 + .16 * np.sin(2 * np.pi * 92 * t) + .10 * np.sin(2 * np.pi * 36 * t + 1); simpan('ban', putaran(ban * alur + .035 * np.sin(2 * np.pi * 4 * 612 * t) + .02 * np.sin(2 * np.pi * 4 * 917 * t)), '56k')
# strobo pengawal: rekaman "tot tot" pilihan pemilik game, https://www.myinstants.com/en/instant/tot-tot-47621/ (berkas mp3-nya argumen kedua). Satu putaran penuh 4,232 dtk mulai dtk 1,05; dengung 118 Hz dibuang
if len(ASLI) > 2: w = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', ASLI[2], '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout, np.float32); w = saring(w[int(1.05 * SR):int(5.282 * SR)], lambda f: 1 / (1 + (330 / f) ** 6)); simpan('strobo', putaran(w), '96k')
# derap kuda berladam di aspal: langkah trot dua ketuk, beberapa kuda tidak serempak
def ladam(): m = int(.12 * SR); q = np.arange(m) / SR; return (sum(a * np.sin(2 * np.pi * f * R.uniform(.96, 1.04) * q) * np.exp(-q / d) for f, a, d in ((1180, .5, .012), (2130, .34, .008), (3400, .18, .005), (420, .5, .016))) + .7 * R.standard_normal(m) * np.exp(-q / .004)) * np.minimum(1, q / .0006)
n = 6 * SR; kuda = np.zeros(n)
for e in range(7):
    v = R.uniform(.35, 1); f0 = R.uniform(0, .4); langkah = 16 + (e % 2)
    for i in range(langkah):
        for d, a in ((0, 1), (.022, .8)): q = ladam() * v * a * R.uniform(.7, 1); np.add.at(kuda, (int((i / langkah * 6 + f0 + d + R.uniform(-.012, .012)) * SR) + np.arange(len(q))) % n, q)
kuda = saring(kuda, lambda f: 1 / (1 + (f / 5200) ** 4) + .3 * puncak(f, 230, 1, 1)); simpan('kuda', putaran(kuda / np.abs(kuda).max()), '56k')
if len(ASLI) > 2: sys.exit() # 'baru': tanpa membuat ulang riuh orang
# riuh orang Jakarta: puluhan potongan obrolan bertumpuk dari segala arah, tanpa musik
P = json.load(open(f'{OUT}/suara-id.json'))['orang']; A = read('orang.m4a').mean(1); sec = 18; n = sec * SR; o = np.zeros((n, 2)); K = [k for k in P if k.startswith('obrol')]; print(len(K), 'potongan obrolan')
for i in range(150):
    a, b = P[K[R.integers(len(K))]]; q = A[int(a * SR):int(b * SR)]; r = R.uniform(.88, 1.14); q = np.interp(np.arange(0, len(q) - 1, r), np.arange(len(q)), q); m = len(q); jauh = R.uniform(.12, 1) ** 1.6; F = np.fft.rfft(q); f = np.fft.rfftfreq(m, 1 / SR); q = np.fft.irfft(F / (1 + (f / (900 + 3600 * jauh)) ** 2) / (1 + (160 / np.maximum(f, 1)) ** 2), m); u = R.uniform(.12, .88); ix = (R.integers(n) + np.arange(m)) % n
    for c, w in enumerate((np.cos(u * np.pi / 2), np.sin(u * np.pi / 2))): np.add.at(o[:, c], ix, q * jauh * w)
for d, g in ((.031, .3), (.067, .22), (.119, .16), (.193, .1)): o += g * np.roll(o, int(d * SR), 0)[:, ::-1]
save('ramai', np.vstack([o[-(SR // 10):], o, o[:SR // 10]]).astype(np.float32), .5)
