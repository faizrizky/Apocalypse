# Suara mesin dan rel kereta. Motor KRL, MRT, dan LRT disintesis menurut cara kerjanya (gigi dan motor DC untuk KRL seri 205; inverter VVVF untuk MRT dan LRT); detak rel dan rem dari rekaman SSE_Library_TRAINS (CC0).
# python3 scripts/suara-kereta.py <folder berisi rel_luar.flac, rel_dalam.flac, rem.flac> assets/sfx/kota
import sys, os, numpy as np
sys.argv = [sys.argv[0], *sys.argv[1:3]]; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'suara-kota.py')).read().split("save('jalan'")[0])
R = np.random.default_rng(4); st = lambda m, l=.35: np.stack([m, m * (1 - l) + np.roll(m, 211) * l], 1).astype(np.float32)
def bising(n, lo, hi, q=4): f = np.fft.rfftfreq(n, 1 / SR); F = np.fft.rfft(R.standard_normal(n)) / (1 + (lo / np.maximum(f, 1)) ** q) / (1 + (f / hi) ** q); o = np.fft.irfft(F, n); return o / np.abs(o).max()
def putaran(o): p = SR // 10; return np.concatenate([o[-p:], o, o[:p]]) # 0,1 detik pengaman, sama seperti loop()
D = 6.0; n = int(D * SR); t = np.arange(n) / SR; bulat = lambda f: round(f * D) / D # tiap nada genap satu putaran supaya sambungannya tidak terdengar
nada = lambda L, vib=0: sum(a * np.sin(2 * np.pi * bulat(f) * t + p + vib * np.sin(2 * np.pi * bulat(.5) * t)) for f, a, p in L)
# KRL 205 di 12 m/s: dengung gigi 430 Hz dengan harmonik, geraman motor, desau rel
krl = nada([(430, .5, 0), (860, .22, 1), (1290, .09, 2), (215, .34, .4), (107, .3, 1.2), (71, .22, 0), (441, .16, 0), (419, .16, 2)], .25) * (1 + .18 * np.sin(2 * np.pi * bulat(5.5) * t));
save('motorKrl', st(putaran(krl + .55 * bising(n, 40, 300) * np.minimum(1, np.minimum(t, D - t) / .4))), .5, '56k')
# MRT dan LRT di 12 m/s: motor AC lebih halus, nada gigi tinggi tipis
mrt = nada([(612, .3, 0), (1224, .12, 1), (306, .22, .3), (1836, .05, 2), (92, .3, 0), (620, .12, 1)], .15); save('motorMrt', st(putaran(mrt + .5 * bising(n, 50, 420) * np.minimum(1, np.minimum(t, D - t) / .4))), .42, '56k')
def berangkat(dur, a, pembawa, tahap, gigi): # inverter: frekuensi pembawa tetap lalu berpindah tahap mengikuti putaran motor ("pindah gigi")
    n = int(dur * SR); t = np.arange(n) / SR; v = a * t; fe = np.maximum(1.5, v * 3.9); f = np.full(n, float(pembawa[0])); s0 = 0
    for s, k in tahap: m = v >= s; f[m] = fe[m] * k
    m = v < tahap[0][0]; f[m] = np.interp(v[m], [0, tahap[0][0]], pembawa); ph, pe = 2 * np.pi * np.cumsum(f) / SR, 2 * np.pi * np.cumsum(fe) / SR; o = .5 * np.sin(ph) + .34 * np.sin(ph + 2 * pe) + .34 * np.sin(ph - 2 * pe) + .16 * np.sin(2 * ph + pe) + .16 * np.sin(2 * ph - pe) + .3 * np.sin(6 * pe) + .12 * np.sin(2 * np.pi * np.cumsum(v * gigi) / SR)
    e = np.minimum(1, t / .25) * np.interp(v, [0, 4, 9, a * dur], [1, .85, .45, 0]); o = np.tanh(o * 1.2) * e; o += .25 * bising(n, 60, 700) * np.minimum(1, v / 8) * np.minimum(1, (dur - t) / 1.5); d = int(.004 * SR); o[d:] += .3 * o[:-d]; return st(o * np.minimum(1, (dur - t) / 1.2))
save('berangkatMrt', berangkat(13, .9, (1050, 1050), [(3.2, 45), (4.6, 27), (6.4, 15), (8.2, 9), (9.8, 5)], 51), .5, '64k'); save('berangkatLrt', berangkat(12, .9, (700, 1350), [(4.4, 33), (6.0, 21), (7.8, 11), (9.4, 7)], 58), .5, '64k')
save('relLuar', loop(read('rel_luar.flac'), 9, 1.2), .55); save('relDalam', loop(read('rel_dalam.flac'), 10, 1.2), .5); save('rem', shot(read('rem.flac'), 0, 4.6, .08, .9), .5)
