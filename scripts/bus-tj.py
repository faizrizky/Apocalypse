# Armada Transjakarta selain bus BRT: Metrotrans, Minitrans, Royaltrans, bus wisata tingkat (badan bus Cityline yang dipotong/ditinggikan) dan Mikrotrans (badan angkot).
# Corak dari foto armada asli di Wikimedia Commons (hanya acuan). pakai: python3 scripts/bus-tj.py <folder panggang blender-kendaraan.py> [nama...] -> assets/city/bus.bin.gz + assets/city/mobil/<nama>.webp
import sys, os, json, struct, gzip, importlib.util
from pathlib import Path
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mobil_bentuk as mb
from mobil_bentuk import MOBIL, LUKIS, kotak, bilah, HITAM, KACA, KROM, LENSA, MERAH, JINGGA
sp = importlib.util.spec_from_file_location('pak', Path(__file__).with_name('pack-kendaraan.py')); pak = importlib.util.module_from_spec(sp); sp.loader.exec_module(pak)
LED0, GELAP, PUTIH, EMAS, BIRU = (.008, .008, .009), (.13, .14, .15), (.93, .94, .95), (.86, .70, .36), (.055, .235, .60)
# ruas badan [dari s, sampai s, panjang baru]: hanya bagian yang lurus dimampatkan, jadi roda, muka, dan pantat tetap utuh; Z sama untuk tinggi
RUAS = {'minitrans': dict(s=[(3.3, 7.9, 3.55), (9.3, 11.5, .71)], skala=.93), 'tingkat': dict(z=[(1.55, 2.55, 1.92)], skala=1)}
def petakan(v, R):
    v = np.asarray(v, float); o = v.copy()
    for a, b, p in R: o += np.where(v > b, p - (b - a), np.where(v > a, (v - a) * (p / (b - a) - 1), 0))
    return o
def belah(V, k, batas): # segitiga yang melintasi bidang batas dibelah, supaya coraknya tidak bengkok ketika satu sisinya dimampatkan
    for c in batas:
        T = V.reshape(-1, 3, V.shape[1]); d = T[..., k] - c; lewat = (d.min(1) < -1e-4) & (d.max(1) > 1e-4); baru = [T[~lewat]]
        for t, e in zip(T[lewat], d[lewat]):
            P = []; # potong poligon menjadi dua sisi
            for sg in (1, -1):
                q = []
                for i in range(3):
                    a, b, x, y = t[i], t[(i + 1) % 3], e[i] * sg, e[(i + 1) % 3] * sg
                    if x >= 0: q.append(a)
                    if x * y < 0: q.append(a + (b - a) * (x / (x - y)))
                P += [np.stack([q[0], q[i], q[i + 1]]) for i in range(1, len(q) - 1)]
            baru.append(np.stack(P))
        V = np.concatenate(baru).reshape(-1, V.shape[1])
    return V
def bentuk(n): R = RUAS.get(n, {}); m = dict(MOBIL['bus']); S, Z = R.get('s', []), R.get('z', []); f = lambda s: float(petakan(s, S)); g = lambda z: float(petakan(z, Z)); m.update(L=f(12.0), H=g(3.42), roda=tuple(map(f, m['roda'])), lebar=[(g(z), w) for z, w in m['lebar']], ac=tuple(map(f, m['ac'])), spion=(m['spion'][0], g(m['spion'][1]))); return m
def muka(o, warna, led=2.76, atas=2.70, kaca=None): # kaca depan, papan trayek kosong (tulisannya dari game), lampu, gril, pelat
    k = kaca or 2.56; o.lap('dp', [(0, 1.18), (1.12, 1.24), (1.19, 1.42), (1.15, atas), (1.02, atas + .26), (0, atas + .32)], HITAM, .5, .08, t=-.004); o.lap('dp', [(0, 1.27), (1.05, 1.33), (1.11, 1.48), (1.08, k - .04), (0, k)], KACA, 0., .06); o.lap('dp', kotak(0, led, 1.72, .27), LED0, .5, .03, t=-.003)
    [o.lap('dp', [(a, 1.33), (a + .62, 1.52), (a + .62, 1.545), (a, 1.355)], (.02, .02, .022), .5, .004, t=.010, syarat=np.sign(o.L.p[..., 0]) == q) for a, q in ((.06, 1), (.10, -1))]
    o.lap('dp', [(.52, .98), (1.10, 1.12), (1.22, 1.10), (1.22, .80), (.62, .78)], HITAM, .5, .05, t=-.008, tepi=.015); [(o.lap('dp', kotak(u, z, .165, .165), KROM, .5, .08, t=.004), o.lap('dp', kotak(u, z, .118, .118), LENSA, .5, .058, lampu='d', t=.008)) for u, z in ((.76, .90), (.945, .93))]; o.lap('dp', [(.60, .825), (1.18, .845), (1.18, .825), (.62, .805)], LENSA, .5, .004, lampu='r', t=.003); o.lap('dp', [(1.06, 1.05), (1.20, 1.07), (1.20, .88), (1.08, .88)], JINGGA, .5, .02, lampu='s', t=.004)
    o.lap('dp', [(0, .74), (.46, .76), (.50, .66), (.44, .56), (0, .54)], HITAM, .5, .04, t=-.010, tepi=.015, pola=bilah(.045, .55, .4, 1)); o.celah('dp', [(0, .80), (.5, .82), (1.25, 1.14)], .012); o.lap('dp', kotak(0, .97, .16, .16), KROM, .5, .078, t=.006); o.lap('dp', kotak(0, .97, .12, .12), warna, .5, .058, t=-.004); o.pelat('dp', .47, 'B 7%03d TGC' % (sum(map(ord, o.nama)) % 900), True)
def pantat(o, warna, zk=(1.92, 2.62)):
    a, b = zk; o.lap('bl', [(0, a), (1.02, a), (1.06, a + .1), (1.0, b), (0, b + .04)], HITAM, .5, .06, t=-.004); o.lap('bl', [(0, a + .06), (.96, a + .06), (.99, a + .14), (.95, b - .06), (0, b - .02)], KACA, 0., .05); o.lap('bl', kotak(0, 1.08, 1.50, .62), (.07, .072, .076), .5, .04, t=-.010, tepi=.02, pola=bilah(.05, .55, .35, 1)); o.celah('bl', [(-.4, .70), (.86, .70), (.86, 1.80), (0, 1.80)], .012, .05)
    o.lap('bl', [(.98, .74), (1.20, .74), (1.20, 1.66), (1.02, 1.66)], HITAM, .5, .03, t=-.004); [(o.lap('bl', kotak(1.10, z, .13, .13), c, .5, .062, lampu=q, t=.006)) for z, c, q in ((1.56, MERAH, 'b'), (1.40, MERAH, 'b'), (1.24, JINGGA, 's'), (1.08, (.85, .85, .86), None), (.92, MERAH, 'b'))]; o.lap('bl', [(0, .1), (1.3, .1), (1.3, .50), (0, .50)], (.10, .105, .11), .5, 0, t=-.006); o.pelat('bl', .60, 'B 7%03d TGC' % (sum(map(ord, o.nama)) % 900), True)
def pintu(o, daftar, z0, kiri): # daun ganda berkaca penuh; hanya di sisi trotoar
    for c, w in daftar: o.lap('sisi', kotak(c, (2.62 + z0) / 2, w + .10, 2.62 - z0 + .06), HITAM, .5, .03, t=-.010, tepi=.02, syarat=kiri); [(o.lap('sisi', kotak(c + d * w / 4, (2.60 + z0) / 2, w / 2 - .035, 2.60 - z0 - .04), GELAP, .5, .03, t=.004, syarat=kiri), o.lap('sisi', kotak(c + d * w / 4, (2.60 + z0) / 2 + .02, w / 2 - .14, 2.60 - z0 - .22), KACA, 0., .04, t=-.004, syarat=kiri), o.lap('sisi', kotak(c + d * .06, 1.35, .025, .60), EMAS, .5, .008, t=.008, syarat=kiri)) for d in (-1, 1)]
def pita(o, a, b, z0, z1, tiang): # pita kaca hitam menerus dengan jendela di antara tiang
    o.lap('sisi', [(a, z0), (a + .22, z1 - .08), (a + .40, z1), (b - .10, z1), (b, z1 - .1), (b, z0)], HITAM, .5, .06, t=-.006); sd = lambda u, v: np.max([.035 - np.abs(u - c) for c in tiang], axis=0); o.lap('sisi', [(a + .12, z0 + .09), (a + .30, z1 - .14), (a + .44, z1 - .08), (b - .15, z1 - .08), (b - .09, z1 - .14), (b - .09, z0 + .09)], KACA, 0., .05, sd=sd, t=-.004, tepi=.014)
def badan(o, dasar, ujung, a, b, serong=1.05, atap=2.80): # badan putih, muka dan belakang berwarna dengan batas serong
    L = o.m['L']; o.warna[o.B] = dasar; w = o.B & ((o.s < .45) | (o.s > L - .5) | (o.z > atap)); o.warna[w] = ujung; [o.lap('sisi', P, ujung, None, 0) for P in ([(-.2, 0), (a + serong, 0), (a, 1.6), (a, atap + .1), (-.2, atap + .1)], [(L + .2, 0), (b - serong * .4, 0), (b + serong * .35, 1.6), (b + serong * .35, atap + .1), (L + .2, atap + .1)])]
    o.lap('sisi', [(-.2, .2), (L + .2, .2), (L + .2, .40), (-.2, .40)], (.10, .105, .11), .5, 0, t=-.006)
def huruf_v(o, c, z0, z1, warna, lebar=.075, n=3, jarak=.17, bentang=1.15): # garis V khas Transjakarta melintasi pita kaca
    for i in range(n):
        for q in (-1, 1): d = i * jarak; o.lap('sisi', [(c + q * (d + .02), z0), (c + q * (d + .02 + lebar), z0), (c + q * (d + bentang + lebar), z1), (c + q * (d + bentang), z1)], warna[i % len(warna)], .5, 0, t=.001)
def merek(o, teks, s, z, H, c, **kw): [o.L_teks(m, teks, z, H, c, u=(s - o.m['L'] / 2) * (1 if m == 'ka' else -1), **kw) for m in ('ki', 'ka')]
def metrotrans(o):
    o.nama = 'metrotrans'; M, kiri = (.86, .20, .13), o.L.p[..., 0] > 0; badan(o, PUTIH, M, 1.85, 9.35); pita(o, .42, 11.5, 1.26, 2.74, (1.95, 3.35, 4.85, 6.95, 8.35, 9.75, 10.9)); huruf_v(o, 9.05, 1.30, 2.72, (EMAS, PUTIH, (.90, .42, .25)))
    pintu(o, ((1.13, 1.20), (5.9, 1.30)), .40, kiri); [o.celah('sisi', [(a, .42), (a, 1.22)], .012) for a in (3.4, 4.9, 6.9, 7.8, 9.7, 10.8)]; muka(o, M); pantat(o, M); merek(o, 'metrotrans', 4.25, .98, .21, BIRU); merek(o, 'Connecting the life of Jakarta', 4.25, .80, .055, (.25, .27, .30)); merek(o, 'JakLingko', 7.45, .92, .16, (.10, .11, .12)); o.L_teks('bl', 'metrotrans', 1.74, .15, PUTIH); o.L_teks('dp', 'TJ 0773', 1.10, .07, PUTIH, u=.0)
def minitrans(o):
    o.nama = 'minitrans'; M, kiri = (.90, .29, .11), o.L.p[..., 0] > 0; L = o.m['L']; badan(o, PUTIH, M, 1.75, 7.0); pita(o, .42, L - .5, 1.32, 2.74, (1.75, 3.2, 4.15, 5.75, 6.8, 7.9)); huruf_v(o, 6.75, 1.36, 2.72, (EMAS, (.80, .12, .08), EMAS), .06, 3, .14, .85)
    [o.lap('sisi', [(6.35 + i * .30, .42), (6.47 + i * .30, .42), (6.17 + i * .30, .86), (6.47 + i * .30, 1.28), (6.35 + i * .30, 1.28), (6.05 + i * .30, .86)], (.80, .12, .08), .5, 0) for i in range(2)]; pintu(o, ((4.95, 1.30),), .46, kiri); [o.celah('sisi', [(a, .42), (a, 1.28)], .012) for a in (3.2, 4.1, 5.8)]
    muka(o, M); pantat(o, M); merek(o, 'minitrans', 3.72, 1.02, .19, BIRU); merek(o, 'Connecting the life of Jakarta', 3.72, .85, .045, (.25, .27, .30)); o.L_teks('bl', 'minitrans', 1.74, .15, PUTIH); o.L_teks('dp', 'PSU 240013', 1.10, .06, PUTIH)
def royaltrans(o):
    o.nama = 'royaltrans'; M, kiri = (.33, .06, .15), o.L.p[..., 0] > 0; badan(o, (.90, .89, .88), M, 1.75, 8.9, 1.5); pita(o, .42, 11.45, 1.40, 2.74, (1.8, 3.3, 4.8, 7.0, 8.4, 9.8)); [o.lap('sisi', [(8.35 + i * .17, .42), (8.41 + i * .17, .42), (9.55 + i * .17, 1.38), (9.49 + i * .17, 1.38)], EMAS, .5, 0) for i in range(3)]
    pintu(o, ((1.12, .92), (6.1, 1.05)), .46, kiri); [o.celah('sisi', [(a, .42), (a, 1.36)], .012) for a in (3.4, 4.9, 7.0, 8.0, 9.8, 10.8)]; muka(o, M); pantat(o, M); merek(o, 'Royaltrans', 4.7, 1.0, .26, M, font=pak.ITAL); merek(o, 'by transjakarta', 4.95, .78, .07, BIRU); o.L_teks('bl', 'Royaltrans', 1.74, .16, EMAS, font=pak.ITAL)
def tingkat(o): # bus wisata Jakarta Explorer: dua lantai, merah dengan bidang putih
    o.nama = 'tingkat'; M, kiri = (.80, .09, .09), o.L.p[..., 0] > 0; badan(o, M, M, .5, 11.5, 0, 3.7); o.lap('sisi', [(3.6, .40), (8.9, .40), (7.2, 3.86), (5.4, 3.86)], PUTIH, None, 0); [o.lap('sisi', kotak(c, 2.42, .62, .56), M, .5, .28) for c in (6.05, 6.75)]; [o.lap('sisi', kotak(c, 2.42, .36, .30), PUTIH, .5, .15) for c in (6.05, 6.75)]
    pita(o, .42, 11.45, 1.22, 2.02, (1.8, 3.4, 5.0, 6.9, 8.4, 9.9)); pita(o, .50, 11.4, 2.70, 3.60, (1.9, 3.3, 4.7, 6.1, 7.5, 8.9, 10.2)); z = 2.02
    for c, w in ((1.13, 1.0), (5.9, 1.2)): o.lap('sisi', kotak(c, 1.22, w + .1, 1.70), HITAM, .5, .03, t=-.01, tepi=.02, syarat=kiri); [o.lap('sisi', kotak(c + d * w / 4, 1.22, w / 2 - .10, 1.44), KACA, 0., .04, t=-.003, syarat=kiri) for d in (-1, 1)]
    muka(o, M, 2.30, 2.05, 2.06); o.lap('dp', [(0, 2.62), (1.10, 2.62), (1.08, 3.60), (.98, 3.72), (0, 3.80)], HITAM, .5, .08, t=-.004); o.lap('dp', [(0, 2.70), (1.03, 2.70), (1.01, 3.54), (0, 3.68)], KACA, 0., .06); pantat(o, M, (2.72, 3.50)); merek(o, 'JAKARTA EXPLORER', 2.7, 2.36, .20, PUTIH); merek(o, 'transjakarta', 9.7, .84, .19, PUTIH); o.L_teks('bl', 'BUS WISATA', 2.30, .20, PUTIH); o.L_teks('bl', 'GRATIS / FREE', 2.02, .10, EMAS)
def mikrotrans(L): # angkot putih JakLingko: sapuan biru-hijau di sudut belakang bawah, kap, dan pintu belakang
    x, y, z = L.p[..., 0], L.p[..., 1], L.p[..., 2]; f = -y; r, g, b = (L.rgb[..., i] for i in range(3)); mx = L.rgb.max(-1); cat = (L.code > .75); L.rgb[cat] = np.clip(mx[cat] / np.percentile(mx[cat], 80), .35, 1)[:, None] * np.array([.95, .955, .955]); sisi, bl, dp = np.abs(L.n[..., 0]) > .5, L.n[..., 1] > .4, L.n[..., 1] < -.2
    BM, TS, HJ = (.10, .42, .78), (.10, .66, .74), (.55, .76, .30); lengkung = lambda c, z0, k: (z - z0) - k * (f - c) ** 2
    for c, z0, k, w in ((-1.05, .55, 2.6, BM), (-1.18, .52, 3.4, TS), (-1.34, .50, 4.6, HJ)): L.cat(cat & sisi & (np.abs(lengkung(c, z0, k)) < .055 + .03 * (z - .4)) & (z < 1.02) & (f < c + .45), w)
    for i, w in enumerate((BM, TS, (.35, .62, .88))): t = z - .74 - .16 * np.sin(x * 2.6 + i * .8); L.cat(cat & bl & (np.abs(t + i * .10) < .055), w); L.cat(cat & dp & (z < 1.02) & (np.abs(z - .80 - .10 * np.sin(x * 3 + i * .9) + i * .055) < .032), w)
    for m, s in (('ki', 1), ('ka', -1)): L.teks(m, 'mikrotrans', s * -.06, .80, .095, BIRU, 1); L.teks(m, 'JakLingko', s * -.08, .67, .07, (.10, .55, .66), 1); L.teks(m, 'LSG-1333', s * .62, .98, .055, (.12, .13, .15), 1)
    L.teks('bl', 'Transportasi lebih hemat', 0, 1.0, .045, BIRU, 1)
BUAT = dict(metrotrans=metrotrans, minitrans=minitrans, royaltrans=royaltrans, tingkat=tingkat); ASAL = {'mikrotrans': 'carry'}
if __name__ == '__main__':
    src, out = Path(sys.argv[1]), Path('assets/city'); hanya = set(sys.argv[2:]); tmp = Path(os.environ.get('TMPDIR', '/tmp')) / 'bus-tj'; tmp.mkdir(exist_ok=True); head, blob = {}, bytearray()
    for n in (*BUAT, *ASAL):
        asal = ASAL.get(n, 'bus'); R = RUAS.get(n, {}); S, Z, k = R.get('s', []), R.get('z', []), R.get('skala', 1); L0, L1 = 12.0, float(petakan(12.0, S))
        if n in BUAT:
            MOBIL[n] = {**bentuk(n), 'pelek': 'bis'}; LUKIS[n] = BUAT[n]; pak.TAJAM.add(n); d = np.load(src / 'bus.npz'); m = json.loads(str(d['meta'])); fs, fz = (lambda a: petakan(a + L0 / 2, S) - L1 / 2), (lambda a: petakan(a, Z)); q = np.load(src / 'bus_peta.npz'); pos = q['pos'].astype(np.float32); pos[..., 1], pos[..., 2] = fs(pos[..., 1]), fz(pos[..., 2]) # peta: y mundur, z tegak; dilukis di ukuran sebelum diskala
            np.savez(tmp / f'{n}_peta.npz', pos=pos, ons=q['ons'], code=q['code']); [(tmp / f'{n}{e}.png').unlink(missing_ok=True) or os.symlink(src.resolve() / f'bus{e}.png', tmp / f'{n}{e}.png') for e in ('', '_n')]
            if RUAS.get(n): # jaring game: x kiri, y tegak, z maju
                g = lambda z: -fs(-np.asarray(z, float)) * k; h = lambda y: fz(np.asarray(y, float)) * k; roda = [[a * k, b * k, float(g(c)), e] for a, b, c, e in m['roda']]; head[n] = {**m, 'L': round(L1 * k, 3), 'W': MOBIL['bus']['W'] * k, 'H': round(float(h(m['H'])), 3), 'hd': [m['hd'][0] * k, float(h(m['hd'][1])), float(g(m['hd'][2]))], 'tl': [m['tl'][0] * k, float(h(m['tl'][1])), float(g(m['tl'][2]))], 'roda': roda, 'lod': []}
                for j in range(3):
                    V = np.column_stack([d[f'{a}{j}'].astype(float) for a in 'pnui']); V = belah(V, 2, [L0 / 2 - b for r in S for b in r[:2]]); V = belah(V, 1, [b for r in Z for b in r[:2]]); P = np.stack([V[:, 0] * k, h(V[:, 1]), g(V[:, 2])], -1); N, U, I = V[:, 3:6], V[:, 6:8], np.round(V[:, 8]).astype(int); s = 32000 / head[n]['L']; v = np.zeros(len(P), dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('w', 'u1'), ('u', '<u2', 2)]); v['p'] = np.round(P * s); v['n'] = np.round(N * 127); v['w'] = I; v['u'] = np.round(np.clip(U, 0, 1) * 65535); u, ix = np.unique(v, return_inverse=True); vb, ib = u.tobytes(), ix.ravel().astype('<u2').tobytes(); assert len(u) < 65536
                    blob += bytes(-len(blob) % 4); a = len(blob); blob += vb; blob += bytes(-len(blob) % 4); b = len(blob); blob += ib; head[n]['lod'].append({'s': s, 'v': [a, len(u)], 'i': [b, len(ix.ravel())]})
        elif not hanya or n in hanya:
            LV = pak.livery; pak.livery = lambda nama, L: (LV(asal, L), pak.lampu(asal, L), mikrotrans(L), L.pelat(.64, 'B 1122 VUA', .90, True)); LP = pak.gambar; q = src
            for e in ('_peta.npz', '.png', '_n.png'): (tmp / f'{n}{e}').unlink(missing_ok=True); os.symlink((src / f'{asal}{e}').resolve(), tmp / f'{n}{e}')
            pak.gambar(n, n, tmp, out); pak.livery = LV; continue
        if n in BUAT and (not hanya or n in hanya): pak.gambar(n, n, tmp, out)
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); (out / 'bus.bin.gz').write_bytes(gzip.compress(struct.pack('<I', len(h)) + h + bytes(blob), 9)); print('bus.bin.gz', os.path.getsize(out / 'bus.bin.gz') // 1000, 'KB')
