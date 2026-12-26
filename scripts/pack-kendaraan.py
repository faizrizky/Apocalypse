# Menggabung hasil blender-kendaraan.py: python3 scripts/pack-kendaraan.py <folder hasil> [nama yang gambarnya ditulis ulang...] -> assets/city/mobil.bin.gz + assets/city/mobil/<nama>.webp (warna, A = kode) + <nama>_n.webp (RG normal, A: 1 bukan lampu, .7 lampu belakang, .4 lampu depan; di alfa supaya tidak kotor oleh kompresi warna)
import json, sys, struct, gzip, os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
FONT = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'; ITAL = '/System/Library/Fonts/Supplemental/Arial Bold Italic.ttf'
def tulisan(s, font=FONT, px=96): f = ImageFont.truetype(font, px); x0, y0, x1, y1 = f.getbbox(s); im = Image.new('L', (x1 - x0 + 4, y1 - y0 + 4)); ImageDraw.Draw(im).text((2 - x0, 2 - y0), s, 255, f); return np.asarray(im) / 255
# livery Indonesia digambar di ruang 3D: tiap piksel peta tahu letak dan arah permukaannya
class Livery:
    def __init__(s, rgb, code, nm, pos, ons): s.rgb, s.code, s.nm, s.p, s.n = rgb, code, nm, pos, ons; s.lm = np.zeros(code.shape, np.float32) # lm > 0: kode lampu dari Lukis
    def bidang(s, muka): # (mendatar arah baca, tegak, topeng arah)
        x, y, z = s.p[..., 0], s.p[..., 1], s.p[..., 2]; nx, ny = s.n[..., 0], s.n[..., 1]
        return {'ki': (-y, z, nx < -.5), 'ka': (y, z, nx > .5), 'dp': (x, z, ny < -.45), 'bl': (-x, z, ny > .45)}[muka]
    def cat(s, w, c, k=None, n=False):
        w = np.broadcast_to(np.asarray(w, float), s.code.shape)[..., None]; s.rgb[:] = s.rgb * (1 - w) + np.array(c) * w; q = w[..., 0] > .5
        if k is not None: s.code[q] = k
        if n: s.nm[q, :2] = .5
    def kotak(s, muka, u, v, W, H, c, k=.5, syarat=True): a, b, m = s.bidang(muka); s.cat(m & (np.abs(a - u) < W / 2) & (np.abs(b - v) < H / 2) & syarat, c, k, True)
    def teks(s, muka, t, u, v, H, c, k=.5, font=FONT, kaca=False): # u,v = tengah, H = tinggi huruf (m)
        g = tulisan(t, font); a, b, m = s.bidang(muka); h, w = g.shape; W = H * w / h; i = ((a - u) / W + .5) * w; j = (.5 - (b - v) / H) * h; ok = m & (i >= 0) & (i < w - 1) & (j >= 0) & (j < h - 1) & (True if kaca else s.code > .3); f = np.zeros(s.code.shape); f[ok] = g[j[ok].astype(int), i[ok].astype(int)]; s.cat(f, c, k)
    def pelat(s, zd, t, zb=None, kuning=False, lebar=.455): # pelat putih (pribadi) atau kuning (angkutan umum), bingkai hitam, bulan-tahun kecil di bawah; zd/zb = tinggi depan/belakang, None = tidak dipasang
        dasar = (.93, .72, .06) if kuning else (.90, .91, .91); L2 = np.abs(s.p[..., 1]).max(); x, y, zz = s.p[..., 0], s.p[..., 1], s.p[..., 2]; k = lebar / .455
        for m, z, sg in (('dp', zd, -1), ('bl', zb, 1)):
            if z is None: continue
            dekat = (y * sg > L2 - .45) & (s.n[..., 1] * sg > -.2) # bilah gril yang miring ikut tertutup pelat
            for W, H, c in ((.48 * k, .165 * k, (.035, .036, .04)), (.455 * k, .145 * k, dasar)): s.cat(dekat & (np.abs(x) < W / 2) & (np.abs(zz - z) < H / 2), c, .5, True)
            g = tulisan(t); h, w = g.shape; hh = min(.066 * k, .40 * k * h / w); s.teks(m, t, 0, z + .012 * k, hh, (.04, .04, .04)); s.teks(m, '09 30', 0, z - .052 * k, .022 * k, (.04, .04, .04))
def kulit_kuda(L): # bulu cokelat gelap: kaki, moncong, dan telinga menghitam, bintik terang di perut dan pantat, arah bulu di peta normal; kain bertekstur anyaman
    R = np.random.default_rng(7); X, Z = L.p[..., 0], L.p[..., 2]; f = -L.p[..., 1] + .222 # f, Z = ukuran di blender-iring.py
    def derau(S, q): # derau 3D halus dari kisi acak
        g = R.random((64, 64, 64)).astype(np.float32); p = np.stack([a / s for a, s in zip((X, f, Z), S)], -1) + 100; i = np.floor(p).astype(int); t = p - i; t = t * t * (3 - 2 * t); out = 0
        for k in range(8): d = [(k >> j) & 1 for j in range(3)]; out = out + g[(i[..., 0] + d[0]) & 63, (i[..., 1] + d[1]) & 63, (i[..., 2] + d[2]) & 63] * np.prod([t[..., j] if d[j] else 1 - t[..., j] for j in range(3)], axis=0)
        return (out - .5) * q
    ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); r, g, b = L.rgb[..., 0], L.rgb[..., 1], L.rgb[..., 2]; mx = L.rgb.max(-1); bulu = (r > g * 1.12) & (g > b * 1.03) & (r < .42) & (mx > .05); L.rgb[bulu] /= np.maximum(mx[bulu], .02)[:, None] / np.clip(mx[bulu] / np.percentile(mx[bulu], 85), .35, 1.05)[:, None]
    gelap = np.maximum.reduce([ss(.82, .52, Z), ss(1.30, 1.44, f) * ss(1.80, 1.58, Z), ss(2.08, 2.18, Z)]); terang = ss(1.35, 1.0, Z) * ss(.8, 1.0, Z) + .5 * ss(-.55, -.8, f) * ss(1.0, 1.2, Z); w = 1 + derau((.10, .10, .10), .16) + derau((.045, .05, .045), .30) * (terang * .7 + .15) + derau((.012, .030, .006), .30) + derau((.006, .012, .004), .22)
    dasar = np.array([.29, .165, .105]) * (1 - gelap[..., None]) + np.array([.085, .066, .060]) * gelap[..., None] + terang[..., None] * np.array([.09, .05, .03]); naung = L.rgb.max(-1, keepdims=True); L.rgb[bulu] = (dasar * w[..., None] * (naung * .9 + .1))[bulu]; kuku = bulu & (Z < .085); L.rgb[kuku] = (np.array([.20, .17, .145]) * (1 + derau((.05, .05, .004), .5))[..., None] * (naung * .7 + .3))[kuku]
    rambut = ~bulu & (mx < .16) & ((f < -.78) | ((f > .30) & (Z > 1.45))); L.rgb[rambut] = (np.array([.075, .062, .055]) * (1 + derau((.007, .007, .05), 1.5))[..., None])[rambut]
    biru = b > np.maximum(r, g) * 1.5; tenun = ((np.floor((f + Z) / .006) + np.floor((f - Z) / .006)) % 2 - .5); L.rgb[biru] *= (1 + tenun * .14 + derau((.02, .02, .02), .25))[biru][:, None]; emas = (r > .45) & (b < r * .65); L.rgb[emas] *= (1 + derau((.008, .008, .008), .5))[emas][:, None]
    putih = (mx > .5) & (np.ptp(L.rgb, axis=-1) < .12); L.rgb[putih] *= (1 + .10 * np.sin(Z / .0105 * 1.0) * (Z < .5) + derau((.02, .02, .008), .16))[putih][:, None]
    nx, ny = derau((.012, .040, .006), .55), derau((.006, .025, .012), .55); L.nm[..., 0] = np.clip(L.nm[..., 0] + np.where(bulu | rambut, nx, np.where(biru, tenun * .06, 0)) * .5, .1, .9); L.nm[..., 1] = np.clip(L.nm[..., 1] + np.where(bulu | rambut, ny, np.where(biru, tenun * .06, 0)) * .5, .1, .9)
    L.code[:] = np.where(bulu, .5, np.where(rambut, .35, np.where(emas, .9, np.where(biru, .2, .65)))) # A = jenis bahan untuk pejabat.js: bulu, rambut, kain, tali/pelana, emas
PLAT = {'march': (.42, 'B 1390 SOI', .74), 'pikap': (.40, 'B 9012 KCB', .585), 'hrv': (.52, 'B 2204 SJA', .74), 'fortuner': (.56, 'B 1177 RFS', .92), 'sedan': (.45, 'B 88 MNT', .84), 'carry': (.64, 'B 1408 VTX', .90, True), 'ambulans': (.42, 'B 9118 PM', .52), 'boks': (.52, 'B 9306 UXA', .62, True), 'metro': (.45, 'B 7150 DG', .62, True), 'pemadam': (.62, 'B 9084 PQU', None), 'bajaj': (None, 'B 2091 QH', .43, True, .30), 'skuter': (.78, 'B 3621 SKD', .44, False, .24), 'motor': (.70, 'B 6174 PGH', .73, False, .22)}
# lampu model unduhan: aslinya satu gumpal menyala. LENSA = (x, z, jari-jari atau (lebar, tinggi)) lensa yang benar-benar menyala di dalam rumah lampu; SEIN = (muka, x, z, ukuran)
LENSA = {'hrv': [(.70, .885, .050), (.585, .838, .036)], 'sedan': [(.80, .685, .050), (.68, .655, .045)], 'fortuner': [(.605, 1.05, (.075, .062)), (.71, 1.06, (.075, .062)), (.66, 1.004, (.24, .013))], 'march': [(.645, .785, .050), (.535, .735, .034)], 'pikap': [(.575, .90, .075)], 'boks': [(.665, .905, (.37, .17))], 'motor': [(0, .865, (.20, .085))], 'pemadam': [(.815, 1.13, .115)], 'ambulans': [(.68, .64, (.17, .19))]}
FOTO = {'pikap', 'pemadam', 'ambulans', 'boks'} # rumah lampunya sudah tergambar di tekstur
SEIN = {'carry': [('dp', .40, .63, (.16, .062))], 'metro': [('dp', .86, .92, (.24, .085)), ('bl', .68, .90, (.16, .07))], 'bajaj': [('dp', .34, .82, .055)], 'skuter': [('dp', .165, .70, .036), ('bl', .09, .57, .024)], 'motor': [('dp', .21, .905, .045), ('bl', .17, .90, .040)], 'pikap': [('dp', .47, .83, (.07, .055))], 'hrv': [('bl', .66, .965, (.20, .030))], 'fortuner': [('bl', .70, 1.155, (.24, .030))], 'sedan': [('bl', .74, .755, (.34, .022))], 'march': [('bl', .66, .84, (.10, .035))], 'pemadam': [('bl', .85, .61, (.10, .10))]}
def lampu(n, L): # -> L.lm: .4 utama, .7 lampu belakang dan sein (sein dikenali dari warnanya yang jingga), 1 bukan lampu
    x, y, z = np.abs(L.p[..., 0]), L.p[..., 1], L.p[..., 2]; L2 = np.abs(y).max(); hd, tl = L.nm[..., 2] > .5, L.nm[..., 3] < .5; r, g, b = (L.rgb[..., i] for i in range(3)); mx = L.rgb.max(-1); L.lm[:] = 1
    dp, bl = (L.n[..., 1] < -.12) & (y < -L2 + 1.1), (L.n[..., 1] > .12) & (y > L2 - .9); bentuk = lambda u, v, q, k=1.: np.hypot(x - u, z - v) < q * k if np.isscalar(q) else (np.abs(x - u) < q[0] / 2 * k) & (np.abs(z - v) < q[1] / 2 * k)
    if n == 'sedan': hd = dp & (L.code < .3) & (z < .84) & (z > .5); L.rgb[hd] = (.34, .35, .37); L.nm[hd, :2] = .5 # tadinya dianggap kaca gelap
    if n == 'hrv':
        w = dp & (z < .47) & (r > g * 1.6); L.rgb[w] = (.07, .072, .078); tl = bl & (r > g * 1.5) & (r > .1) & (z > .78) & (z < 1.18) & (x > .28); L.rgb[tl] = (.40, .028, .034) # bibir bemper merah dihitamkan; lensa belakang utuh
    if n == 'fortuner': w = bl & (x < .19) & (z > .98) & (z < 1.13); L.rgb[w] = .90; L.code[w] = 1; L.nm[w, :2] = .5 # pelat bawaan model
    if n == 'boks': w = (np.abs(L.n[..., 1]) > .12) & (np.abs(y) > L2 - .9) & (((L.n[..., 1] < 0) & (np.abs(L.p[..., 0] - .49) < .20) & (np.abs(z - .65) < .11)) | ((L.n[..., 1] > 0) & (np.abs(L.p[..., 0] + .22) < .20) & (np.abs(z - .65) < .11))); L.rgb[w] = (.050, .052, .056); L.code[w] = .5; L.nm[w, :2] = .5
    if n == 'metro': w = bl & (x > .58) & (x < .80) & (z > .82) & (z < 1.12) & (r > g * 1.6); L.rgb[w] = (.50, .025, .03); tl = w; w = dp & (x < .46) & (np.abs(z - 2.21) < .10); L.rgb[w] = (.02, .02, .022); L.code[w] = .5; L.teks('dp', 'SENEN - BLOK M', 0, 2.21, .10, (.95, .93, .85), .5, kaca=True) # papan trayek
    if n == 'pemadam': w = hd & (z > 1.5); L.rgb[w] = (.10, .125, .14); L.code[w] = 0; w = (hd & (z <= 1.5)) | tl; L.code[w] = 1; hd = dp & (np.hypot(x - .815, z - 1.13) < .13); tl = bl & (np.abs(z - .61) < .055) & ((np.abs(x - .985) < .055) | (np.abs(x - .71) < .055)); L.rgb[bl & (np.abs(x - .985) < .05) & (np.abs(z - .61) < .05)] = (.50, .025, .03); L.rgb[bl & (np.abs(x - .71) < .05) & (np.abs(z - .61) < .05)] = (.80, .80, .81)
    if n == 'motor': w = tl & (L.p[..., 1] > 0); lensa = w & (x < .115) & (np.abs(z - .905) < .040); L.rgb[w & ~lensa & (r > g * 1.6)] = (.05, .05, .055); L.rgb[lensa] = (.50, .025, .03); tl = lensa
    if n == 'skuter': tl = bl & (z > .50) & (z < .68) & (x < .07) & (r > g * 1.6) & (r > .15)
    jingga = (r > .30) & (g > r * .22) & (g < r * .72) & (b < g * .75); merah = (r > g * 2) & (r > b * 1.8) & (r > .10); lens = LENSA.get(n)
    if lens:
        nyala = np.zeros_like(hd)
        if n not in FOTO: L.rgb[hd] = L.rgb[hd] * .30 + np.array([.05, .052, .056])
        for q in lens:
            w = bentuk(*q) & hd; nyala |= w
            if n not in FOTO: cincin = bentuk(*q, 1.28) & hd & ~w; L.rgb[cincin] = (.70, .71, .73); L.rgb[w] = (.82, .85, .89)
        L.lm[nyala] = .4
    else: L.lm[hd & ~jingga] = .4
    L.lm[(hd | tl) & jingga] = .7; L.lm[tl & merah & ~jingga] = .7
    for m, u, v, q in SEIN.get(n, ()): w = bentuk(u, v, q) & ({'dp': dp, 'bl': bl}[m] | (n in ('skuter', 'motor')) & ((y < 0) == (m == 'dp'))); w &= (jingga if n == 'motor' else True); L.rgb[w] = (.85, .38, .05); L.code[w] = .5; L.lm[w] = .7
def rapikan_ioniq(L, maks=24): # sisa panggangan: bintik cat di bingkai hitam dibuang, garis lampu bawah yang putus digambar ulang dari letak 3D-nya
    t = L.rgb.max(-1); I, J = np.nonzero((L.code > .6) & (t > .12)); h, w = t.shape; di = [(np.clip(I + a, 0, h - 1), np.clip(J + b, 0, w - 1)) for a in range(-2, 3) for b in range(-2, 3)]
    med = np.median(np.stack([L.rgb[q] for q in di]), axis=0); kode = np.median(np.stack([L.code[q] for q in di]), axis=0); m = med.max(-1)
    calon = {(int(I[k]), int(J[k])): k for k in np.flatnonzero((t[I, J] - m > .12) & (m < .5))}
    while calon: # hanya gumpalan kecil: bidang cat sungguhan yang besar dibiarkan
        q, g = [next(iter(calon))], []; idx = [calon.pop(q[0])]
        while q:
            i, j = q.pop(); g.append((i, j))
            for d in ((i + a, j + b) for a in (-1, 0, 1) for b in (-1, 0, 1)):
                if d in calon: idx.append(calon.pop(d)); q.append(d)
        if len(g) <= maks:
            for (i, j), k in zip(g, idx): L.rgb[i, j] = med[k]; L.code[i, j] = kode[k]
    x, y, z = np.abs(L.p[..., 0]), L.p[..., 1], L.p[..., 2]; u = np.clip((x - .45) / .35, 0, 1); blk = (y > 1.9) & (L.n[..., 1] > .3) & (x > .43) & (x < .82) & (z > .605) & (z < .755)
    lama = blk & (L.rgb[..., 0] > L.rgb[..., 1] * 1.6); L.rgb[lama] = .925; L.code[lama] = 1
    for i in range(4):
        a = np.clip((.0065 - np.abs(z - (.631 + i * .028 + u * (.0035 + i * .002)))) / .004 + .5, 0, 1) * (blk & (x > .45) & (x < .80)); w_ = a > 0
        L.rgb[w_] += (np.array([.42, .03, .035]) - L.rgb[w_]) * a[w_, None]; L.code[w_] += (.5 - L.code[w_]) * a[w_]
def livery(n, L):
    x, y, z = np.abs(L.p[..., 0]), L.p[..., 1], L.p[..., 2]; sisi = np.abs(L.n[..., 0]) > .5; nk = L.code > .3
    if n == 'pemadam':
        for m in ('ki', 'ka'): s = 1 if m == 'ka' else -1; L.teks(m, 'PEMADAM KEBAKARAN', 1.4 * s, 2.36, .13, (.95, .95, .95)); L.teks(m, '113', -1.28 * s, 1.12, .24, (.98, .8, .1))
        L.teks('dp', '113', 0, 1.02, .16, (.98, .8, .1))
    if n == 'ambulans':
        r, g, b = L.rgb[..., 0], L.rgb[..., 1], L.rgb[..., 2]; w = nk & (r > .35) & (g > r * .62) & (b < r * .55); L.rgb[w] = (r[w] / max(np.percentile(r[w], 80), .1)).clip(.3, 1)[:, None] * .93
    if n == 'metro':
        w = nk & sisi & (z > .90) & (z < 1.44) & (y > .8) & (y < 4.75) & ((L.rgb.max(-1) < .3) | (np.ptp(L.rgb, axis=-1) < .15)); L.rgb[w] = (.93, .62, .05); w = np.hypot(y - np.where(y > 0, 1.92, -2.55), z - .45) < .45; L.rgb[w & (L.rgb[..., 2] > L.rgb[..., 0] * 1.4)] = .45
        for m, s in (('ki', -3.0), ('ka', .9)): L.teks(m, 'BUS KOTA', s, 1.24, .15, (.1, .1, .1))
    if n == 'moge': # motor besar patwal: putih, sabuk kotak-kotak biru, pita merah biru di kotak samping, POLISI di kaca
        putih = (L.code > .8); BIRU, MERAH_ = (.03, .10, .42), (.62, .03, .04); f = -y
        L.cat(putih & sisi & (np.abs(z - .86 - f * .05) < .034) & (f > .02) & (f < .86) & ((np.floor(f / .034) + np.floor((z - .86 - f * .05) / .034 + 9)) % 2 > .5), BIRU, 1); L.cat(putih & sisi & (np.abs(z - .630) < .028) & (f < -.50) & (f > -1.0) & (x > .30) & ((np.floor(f / .034) + np.floor((z - .630) / .028 + 9)) % 2 > .5), BIRU, 1)
        t = f + (z - .64) * .55; w = putih & (x > .27) & (z > .50) & (z < .80); L.cat(w & (np.abs(t + 1.02) < .032), MERAH_, 1); L.cat(w & (np.abs(t + 1.085) < .026), BIRU, 1); t = f - (z - .6) * .9; w = putih & (x > .12) & (z < .80) & (z > .40) & (f > -.05); L.cat(w & (np.abs(t - .36) < .030), MERAH_, 1); L.cat(w & (np.abs(t - .425) < .024), BIRU, 1)
        for m, s in (('ki', 1), ('ka', -1)): L.teks(m, 'POLISI', s * -.70, .705, .065, BIRU)
        L.teks('bl', 'POLISI', 0, .755, .045, BIRU); kc = (np.abs((f - .685) * .80 + (z - 1.04) * .60 + x * x * 1.5) < .035) & (z > 1.005) & (x < .27); L.rgb[kc] = (.05, .07, .085); L.code[kc] = 0; L.nm[kc, :2] = .5 # kaca depan
        L.teks('dp', 'POLISI', 0, 1.19, .085, (.90, .91, .92), .45, kaca=True); L.kotak('bl', 0, .62, .24, .12, (.86, .87, .87)); L.teks('bl', '3108-07', 0, .62, .05, (.03, .03, .03)); w = L.code < .3; L.rgb[w] = np.maximum(L.rgb[w], (.10, .13, .15))
    if n == 'kuda': kulit_kuda(L)
    if n == 'ioniq5': rapikan_ioniq(L)
    if n not in LUKIS and n != 'kuda': lampu(n, L)
    if n in PLAT: L.pelat(*PLAT[n])
from mobil_bentuk import LUKIS, MOBIL, Lukis # mobil buatan sendiri: kaca, lampu, celah, dan relief dilukis per piksel
MOBIL['tunggal'] = MOBIL['bus']; KEMBAR = {'tunggal': 'bus'} # bentuk sama, livery lain: TransJakarta tunggal memakai badan bus
def perbesar(a, ok): # 2x: halus di dalam satu pulau, apa adanya di tepi pulau supaya letak permukaan tidak tercampur
    b = a.repeat(2, 0).repeat(2, 1); p = np.pad(b, ((1, 1), (1, 1), (0, 0)), mode='edge'); h = (p[:-2, 1:-1] + 2 * p[1:-1, 1:-1] + p[2:, 1:-1]) / 4; h = np.pad(h, ((0, 0), (1, 1), (0, 0)), mode='edge'); h = (h[:, :-2] + 2 * h[:, 1:-1] + h[:, 2:]) / 4
    return h if ok is None else np.where(np.abs(h - b).max(-1, keepdims=True) < ok, h, b)
TAJAM = {'tunggal', 'gandeng', *LUKIS} # badan panjang bertulisan dan mobil yang dilukis: peta 2048
def gambar(n, asal, src, out):
    q = np.load(src / f'{asal}_peta.npz'); im = np.asarray(Image.open(src / f'{asal}.png').convert('RGBA'))[::-1].astype(np.float32) / 255; nm = np.asarray(Image.open(src / f'{asal}_n.png').convert('RGBA'))[::-1].astype(np.float32) / 255; pos, ons = q['pos'].astype(np.float32), q['ons'].astype(np.float32)
    if n in TAJAM: im, pos, ons = perbesar(im, None), perbesar(pos, .05), perbesar(ons, .3); nm = nm.repeat(2, 0).repeat(2, 1)
    L = Livery(im[..., :3].copy(), im[..., 3].copy(), nm.copy(), pos, ons); livery(n, L); ukuran = 512
    if n in LUKIS: q = Lukis(L, MOBIL[n]); LUKIS[n](q); q.selesai(); ukuran = 1024
    sv = lambda a, f, px, ql: Image.fromarray((np.clip(a, 0, 1)[::-1] * 255 + .5).astype(np.uint8), 'RGBA').resize((px, px), Image.BOX).save(f, quality=ql, method=5, exact=True, alpha_quality=100)
    px = len(L.code) if n in LUKIS else len(im); sv(np.dstack([L.rgb, L.code]), out / 'mobil' / f'{n}.webp', px, 84); L.nm[..., 3] = np.where(L.lm > 0, L.lm, 1); L.nm[..., 2] = .5; sv(L.nm, out / 'mobil' / f'{n}_n.webp', ukuran, 88)
    print(n, os.path.getsize(out / 'mobil' / f'{n}.webp') // 1000, os.path.getsize(out / 'mobil' / f'{n}_n.webp') // 1000, 'KB', flush=True)
if __name__ == '__main__':
    src = Path(sys.argv[1]); out = Path('assets/city'); (out / 'mobil').mkdir(exist_ok=True); head, blob = {}, bytearray(); names = sorted(p.stem[:-5] for p in src.glob('*_peta.npz'))
    hanya = set(sys.argv[2:]) # nama yang gambarnya ditulis ulang; kosong = semua (ambulans.webp dicat lagi oleh cat-ambulans.py)
    for n in names:
        d = np.load(src / f'{n}.npz'); m = json.loads(str(d['meta'])); m['W'] = MOBIL[n]['W'] if n in MOBIL else m['W']; head[n] = {**m, 'lod': []}
        for k in range(3):
            P, N, U, I = (d[f'{a}{k}'] for a in 'pnui'); s = 32000 / max(m['L'], 1); v = np.zeros(len(P), dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('w', 'u1'), ('u', '<u2', 2)]); v['p'] = np.round(P * s); v['n'] = np.round(N * 127); v['w'] = I; v['u'] = np.round(np.clip(U, 0, 1) * 65535)
            u, ix = np.unique(v, return_inverse=True); od = np.full(len(u), -1); seq = np.empty(len(u), int); c = 0 # urutan pertama dipakai dulu: lebih ramah tembolok GPU dan gzip
            for i in ix.ravel():
                if od[i] < 0: od[i] = c; seq[c] = i; c += 1
            vb, ib = u[seq].tobytes(), od[ix.ravel()].astype('<u2').tobytes(); assert len(u) < 65536
            blob += bytes(-len(blob) % 4); a = len(blob); blob += vb; blob += bytes(-len(blob) % 4); b = len(blob); blob += ib; head[n]['lod'].append({'s': s, 'v': [a, len(u)], 'i': [b, len(ix.ravel())]})
        if not hanya or n in hanya: gambar(n, n, src, out)
    for n, asal in KEMBAR.items():
        head[n] = head[asal]
        if not hanya or n in hanya: gambar(n, asal, src, out)
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); (out / 'mobil.bin.gz').write_bytes(gzip.compress(struct.pack('<I', len(h)) + h + bytes(blob), 9)); print('mobil.bin.gz', os.path.getsize(out / 'mobil.bin.gz') // 1000, 'KB')
