# Menggabung hasil blender-kendaraan.py: python3 scripts/pack-kendaraan.py <folder hasil> -> assets/city/mobil.bin.gz + assets/city/mobil/<nama>.webp (warna, A = kode) + <nama>_n.webp (RG normal, A: 1 bukan lampu, .7 lampu belakang, .4 lampu depan; di alfa supaya tidak kotor oleh kompresi warna)
import json, sys, struct, gzip, os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
FONT = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'; ITAL = '/System/Library/Fonts/Supplemental/Arial Bold Italic.ttf'
def tulisan(s, font=FONT, px=96): f = ImageFont.truetype(font, px); x0, y0, x1, y1 = f.getbbox(s); im = Image.new('L', (x1 - x0 + 4, y1 - y0 + 4)); ImageDraw.Draw(im).text((2 - x0, 2 - y0), s, 255, f); return np.asarray(im) / 255
# livery Indonesia digambar di ruang 3D: tiap piksel peta tahu letak dan arah permukaannya
class Livery:
    def __init__(s, rgb, code, nm, pos, ons): s.rgb, s.code, s.nm, s.p, s.n = rgb, code, nm, pos, ons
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
    def pelat(s, z, tdp='B 1408 JKT', zb=None):
        for m, zz in (('dp', z), ('bl', zb or z)): s.kotak(m, 0, zz, .46, .15, (.86, .87, .87)); s.teks(m, tdp, 0, zz, .075, (.03, .03, .03))
PLAT = {'kijang': (.50, 'B 1945 PKR', .72), 'kompak': (.40, 'B 2718 TFA', .56), 'march': (.42, 'B 1390 SOI', .74), 'pikap': (.40, 'B 9012 KCB', .70), 'hrv': (.52, 'B 2204 SJA', .74), 'fortuner': (.55, 'B 1177 RFS', .92), 'sedan': (.46, 'B 88 MNT', .84), 'carry': (.42, 'B 7012 KA', .62), 'taksi': (.42, 'B 1523 TX', .72), 'polisi': (.40, '2114-07', .50), 'ambulans': (.42, 'B 9118 PM', .52), 'boks': (.52, 'B 9306 UXA', .62), 'bus': (.62, 'B 7388 IS', .75), 'metro': (.45, 'B 7150 DG', .62), 'tunggal': (.62, 'B 7044 TGC', .75), 'gandeng': (.52, 'B 7566 IX', 1.12)}
def livery(n, L):
    x, y, z = np.abs(L.p[..., 0]), L.p[..., 1], L.p[..., 2]; sisi = np.abs(L.n[..., 0]) > .5; nk = L.code > .3
    if n == 'taksi':
        L.rgb[sisi & (L.code > .8) & (z > .40) & (z < .99) & (np.abs(y) < 2.25)] = .92; L.rgb[(L.n[..., 1] > .4) & (L.code > .6) & (z > .80)] = .92; w = sisi & (z > .60) & (z < .92) & (y > 1.72) & (y < 2.08); L.rgb[w] = .92; L.code[w] = 1
        for m in ('ki', 'ka'): L.teks(m, 'TAKSI', 0, .60, .17, (.95, .95, .95))
        L.teks('bl', 'TAKSI', 0, .88, .07, (.95, .95, .95))
    if n == 'polisi': # putih dengan sabuk biru tua, seperti sedan lalu lintas
        L.cat(nk & sisi & (z > .36) & (z < .62) & (np.abs(y) < 2.05) & (L.code > .6), (.03, .07, .24), 1); L.cat(nk & sisi & (z > .625) & (z < .65) & (np.abs(y) < 2.05) & (L.code > .6), (.85, .62, .05), 1)
        for m in ('ki', 'ka'): L.teks(m, 'POLISI', .05, .775, .17, (.03, .07, .24)); L.teks(m, 'LALU LINTAS', .05, .49, .11, (.93, .93, .93))
        L.teks('bl', 'POLISI', 0, .80, .10, (.03, .07, .24)); L.cat((L.n[..., 2] > .7) & (np.abs(L.p[..., 0]) < .55) & (y < -1.25) & nk & (L.code > .6), (.03, .07, .24), 1)
    if n == 'pemadam':
        for m in ('ki', 'ka'): s = 1 if m == 'ka' else -1; L.teks(m, 'PEMADAM KEBAKARAN', 1.4 * s, 2.36, .13, (.95, .95, .95)); L.teks(m, '113', -1.28 * s, 1.12, .24, (.98, .8, .1))
        L.teks('dp', '113', 0, 1.02, .16, (.98, .8, .1))
    if n == 'ambulans':
        r, g, b = L.rgb[..., 0], L.rgb[..., 1], L.rgb[..., 2]; w = nk & (r > .35) & (g > r * .62) & (b < r * .55); L.rgb[w] = (r[w] / max(np.percentile(r[w], 80), .1)).clip(.3, 1)[:, None] * .93
    if n in ('gandeng', 'tunggal'):
        w = (L.code > .8) & sisi; L.rgb[w] = .9; w = (L.code > .8) & ~sisi; L.rgb[w] = np.maximum(L.rgb[w], .8)
        q, zs, zt, lb, hb = (18, .88, 2.62, 1.80, .26) if n == 'gandeng' else (12, 1.12, 3.02, 1.70, .30)
        for m, us in (('ki', (-.27 * q, .2 * q)), ('ka', (-.2 * q, .27 * q))):
            for u in us: L.teks(m, 'transjakarta', u, zs, .3, (.96, .96, .96), font=ITAL)
        L.kotak('dp', 0, zt, lb, hb, (.008, .008, .008)); L.teks('dp', '1  BLOK M - KOTA' if n == 'gandeng' else '6A  RAGUNAN - MONAS', 0, zt, .13, (1, .62, .08), .45)
        L.teks('bl', 'transjakarta', 0, 1.95, .24, (.96, .96, .96), font=ITAL)
    if n == 'metro':
        w = nk & sisi & (z > .90) & (z < 1.44) & (y > .8) & (y < 4.75) & ((L.rgb.max(-1) < .3) | (np.ptp(L.rgb, axis=-1) < .15)); L.rgb[w] = (.93, .62, .05); w = np.hypot(y - np.where(y > 0, 1.92, -2.55), z - .45) < .45; L.rgb[w & (L.rgb[..., 2] > L.rgb[..., 0] * 1.4)] = .45
        for m, s in (('ki', -3.0), ('ka', .9)): L.teks(m, 'BUS KOTA', s, 1.24, .15, (.1, .1, .1))
        L.teks('dp', 'SENEN - BLOK M', 0, 2.24, .11, (.05, .05, .05))
    if n in PLAT: L.pelat(*PLAT[n])
KEMBAR = {'tunggal': 'bus'} # bentuk sama, livery lain: TransJakarta tunggal memakai badan bus
def perbesar(a, ok): # 2x: halus di dalam satu pulau, apa adanya di tepi pulau supaya letak permukaan tidak tercampur
    b = a.repeat(2, 0).repeat(2, 1); p = np.pad(b, ((1, 1), (1, 1), (0, 0)), mode='edge'); h = (p[:-2, 1:-1] + 2 * p[1:-1, 1:-1] + p[2:, 1:-1]) / 4; h = np.pad(h, ((0, 0), (1, 1), (0, 0)), mode='edge'); h = (h[:, :-2] + 2 * h[:, 1:-1] + h[:, 2:]) / 4
    return h if ok is None else np.where(np.abs(h - b).max(-1, keepdims=True) < ok, h, b)
TAJAM = {'tunggal', 'gandeng'} # badan panjang bertulisan: peta 2048
def gambar(n, asal, src, out):
    q = np.load(src / f'{asal}_peta.npz'); im = np.asarray(Image.open(src / f'{asal}.png').convert('RGBA'))[::-1].astype(np.float32) / 255; nm = np.asarray(Image.open(src / f'{asal}_n.png').convert('RGBA'))[::-1].astype(np.float32) / 255; pos, ons = q['pos'].astype(np.float32), q['ons'].astype(np.float32)
    if n in TAJAM: im, pos, ons = perbesar(im, None), perbesar(pos, .05), perbesar(ons, .3); nm = nm.repeat(2, 0).repeat(2, 1)
    L = Livery(im[..., :3].copy(), im[..., 3].copy(), nm.copy(), pos, ons); livery(n, L)
    sv = lambda a, f, px, ql: Image.fromarray((np.clip(a, 0, 1)[::-1] * 255 + .5).astype(np.uint8), 'RGBA').resize((px, px), Image.BOX).save(f, quality=ql, method=5, exact=True, alpha_quality=100)
    px = len(im); sv(np.dstack([L.rgb, L.code]), out / 'mobil' / f'{n}.webp', px, 84); L.nm[..., 3] = np.where(L.nm[..., 2] > .5, .4, 1 - .3 * (1 - L.nm[..., 3])); L.nm[..., 2] = .5; sv(L.nm, out / 'mobil' / f'{n}_n.webp', 512, 88)
    print(n, os.path.getsize(out / 'mobil' / f'{n}.webp') // 1000, os.path.getsize(out / 'mobil' / f'{n}_n.webp') // 1000, 'KB', flush=True)
if __name__ == '__main__':
    src = Path(sys.argv[1]); out = Path('assets/city'); (out / 'mobil').mkdir(exist_ok=True); head, blob = {}, bytearray(); names = sorted(p.stem[:-5] for p in src.glob('*_peta.npz'))
    for n in names:
        d = np.load(src / f'{n}.npz'); m = json.loads(str(d['meta'])); head[n] = {**m, 'lod': []}
        for k in range(3):
            P, N, U, I = (d[f'{a}{k}'] for a in 'pnui'); s = 32000 / max(m['L'], 1); v = np.zeros(len(P), dtype=[('p', '<i2', 3), ('n', 'i1', 3), ('w', 'u1'), ('u', '<u2', 2)]); v['p'] = np.round(P * s); v['n'] = np.round(N * 127); v['w'] = I; v['u'] = np.round(np.clip(U, 0, 1) * 65535)
            u, ix = np.unique(v, return_inverse=True); od = np.full(len(u), -1); seq = np.empty(len(u), int); c = 0 # urutan pertama dipakai dulu: lebih ramah tembolok GPU dan gzip
            for i in ix.ravel():
                if od[i] < 0: od[i] = c; seq[c] = i; c += 1
            vb, ib = u[seq].tobytes(), od[ix.ravel()].astype('<u2').tobytes(); assert len(u) < 65536
            blob += bytes(-len(blob) % 4); a = len(blob); blob += vb; blob += bytes(-len(blob) % 4); b = len(blob); blob += ib; head[n]['lod'].append({'s': s, 'v': [a, len(u)], 'i': [b, len(ix.ravel())]})
        gambar(n, n, src, out)
    for n, asal in KEMBAR.items(): head[n] = head[asal]; gambar(n, asal, src, out)
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); (out / 'mobil.bin.gz').write_bytes(gzip.compress(struct.pack('<I', len(h)) + h + bytes(blob), 9)); print('mobil.bin.gz', os.path.getsize(out / 'mobil.bin.gz') // 1000, 'KB')
