#!/usr/bin/env python3
"""Gambar untuk pohon dekat. python3 scripts/pack-pohon.py palem <kerja>  (sebelum blender-palem.py), lalu  python3 scripts/pack-pohon.py atlas <model Poly Haven> <kerja> assets/city   (butuh Pillow, numpy)"""
import sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng = np.random.default_rng(8)
def kabur(n, h, w): # derau halus bertingkat 0..1
    a = np.zeros((h, w))
    for k in range(n): r = rng.random((4 * 2 ** k, max(2, 4 * 2 ** k * w // h))); a += np.asarray(Image.fromarray((r * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255 / 2 ** k
    return (a - a.min()) / np.ptp(a)
def rapikan(im): # warna daun diteruskan ke luar tepi, supaya mipmap tidak bergaris gelap
    a = np.asarray(im).astype(float); w = (a[..., 3] > 110).astype(float); c = a[..., :3] * w[..., None]
    for r in (2, 6, 18, 60): f = ImageFilter.BoxBlur(r); q = np.stack([np.asarray(Image.fromarray(c[..., k].clip(0, 255).astype('uint8')).filter(f), float) for k in range(3)], 2); n = np.asarray(Image.fromarray((w * 255).astype('uint8')).filter(f), float) / 255; b = (w < .5) & (n > .02); c[b] = q[b] / n[b][:, None]; w[b] = 1
    rata = c[w > 0].mean(0); c[w == 0] = rata; return Image.fromarray(np.dstack([c.clip(0, 255), a[..., 3]]).astype('uint8'), 'RGBA')
if sys.argv[1] == 'palem':
    out = sys.argv[2]; W, H = 1024, 2048; im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im) # satu pelepah: pangkal di bawah, anak daun menyirip dua sisi
    for sd in (-1, 1):
        for i in range(150):
            s = (i + rng.random() * .7) / 150; y = H * (.985 - .95 * s); L = W * .49 * min(1, (.35 + s * 3.2)) * (1 - max(0, s - .55) / .45 * .78) * (.9 + .12 * rng.random()); a = math.radians(24 + 34 * s + rng.normal(0, 2.4)); w = 7.5 + 5 * (1 - s); x0 = W / 2; g = .72 + .4 * rng.random(); col = np.array([58, 88, 34]) * g + np.array([26, 20, 4]) * (rng.random() < .12); P, Q = [], []
            for t in np.linspace(0, 1, 9): bx = x0 + sd * L * t * math.cos(a * (1 - .3 * t)); by = y - L * t * math.sin(a * (1 - .3 * t)) + 26 * t * t; e = w * math.sin(math.pi * min(1, t * .9 + .13)) ** .7 * (1 if t < .97 else .1); P.append((bx, by - e)); Q.append((bx, by + e * .5))
            d.polygon(P + Q[::-1], fill=(*[int(c) for c in col.clip(0, 255)], 255)); d.line([((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) for p, q in zip(P, Q)], fill=(*[int(c) for c in (col * 1.35).clip(0, 255)], 255), width=2)
    for k in range(60): t = k / 60; y0, y1 = H * (1 - t), H * (1 - t - 1 / 60) ; w = 11 * (1 - t * .85) + 1.5; d.polygon([(W / 2 - w, y0), (W / 2 + w, y0), (W / 2 + w, y1 - 1), (W / 2 - w, y1 - 1)], fill=(112, 124, 66, 255))
    im.resize((512, 1024), Image.LANCZOS).save(f'{out}/palem_daun.png')
    h, w = 1024, 512; n, m = kabur(7, h, w), kabur(5, h, w); y = np.arange(h)[:, None] / h; cc = np.sin(y * 2 * math.pi * 33 + 1.5 * (kabur(4, h, w) - .5)); gel = np.clip(cc, .72, 1) - .72; C = np.array([150, 141, 126]) * (.74 + .4 * n)[..., None] * (1 - .8 * gel)[..., None]; lum = np.clip((m - .62) * 4, 0, 1)[..., None]; C = C * (1 - lum * .45) + np.array([92, 98, 74]) * lum * .45
    hij = y < .16; g = np.array([84, 112, 46]) * (.85 + .3 * n)[..., None]; C = np.where(hij[..., None], g, C); Image.fromarray(C.clip(0, 255).astype('uint8')).save(f'{out}/palem_kayu.png') # atas: pelepah pembungkus yang hijau licin
    t = np.asarray(Image.fromarray(((.5 + .5 * n - gel * 1.4).clip(0, 1) * 255).astype('uint8')), float) / 255; gy, gx = np.gradient(t); N = np.dstack([-gx * 9, gy * 9, np.ones_like(t)]); N /= np.linalg.norm(N, axis=2)[..., None]; N[: int(h * .16)] = [0, 0, 1]; Image.fromarray(((N * .5 + .5) * 255).astype('uint8')).save(f'{out}/palem_kayu_n.png')
elif sys.argv[1] == 'kulit': # detail kulit kayu dari dekat (ambientCG Bark012, CC0): RG arah, B terang dikali celah, .5 = netral.  python3 scripts/pack-pohon.py kulit <folder Bark012_1K-JPG> assets/city
    d, OUT = sys.argv[2:4]; buka = lambda k, m: np.asarray(Image.open(f'{d}/Bark012_1K-JPG_{k}.jpg').convert(m), float) / 255; c, n, t = buka('Color', 'RGB') @ [.3, .59, .11], buka('NormalGL', 'RGB'), buka('Displacement', 'L')
    blur = lambda a, r: np.asarray(Image.fromarray((np.tile(a, (3, 3)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float)[len(a):2 * len(a), len(a):2 * len(a)] / 255
    lum = c / blur(c, 60) * np.clip(1 + (t - blur(t, 14)) * 3.2, .35, 1.25); Image.fromarray((np.dstack([n[..., 0], n[..., 1], (lum / lum.mean() * .5).clip(0, 1)]) * 255 + .5).astype('uint8')).save(f'{OUT}/pohon/kulit_rinci.webp', quality=86, method=6)
else:
    M, K, OUT = sys.argv[2:5]
    for kind, src in (('street', 'tree_small_02'), ('wide', 'jacaranda_tree')):
        A, R = Image.new('RGBA', (3072, 3072)), Image.new('RGBA', (3072, 3072), (128, 128, 255, 0))
        for q in range(4): at = (q % 2 * 1536, (1 - q // 2) * 1536); A.paste(Image.open(f'{K}/daun_{kind}_{q}.png').convert('RGBA'), at); R.paste(Image.open(f'{K}/relief_{kind}_{q}.png').convert('RGBA'), at)
        rapikan(A).save(f'{OUT}/pohon/{kind}_daun.webp', quality=80, method=6, exact=True); rapikan(R).convert('RGB').resize((1536, 1536), Image.BOX).save(f'{OUT}/pohon/{kind}_daun_n.webp', quality=84, method=6); f = f'{M}/{src}/textures/{src}' + ('_trunk' if kind == 'wide' else '')
        Image.open(f + '_diff_1k.jpg').convert('RGB').save(f'{OUT}/pohon/{kind}_kayu.webp', quality=84, method=6); Image.open(f + '_nor_gl_1k.jpg').convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{OUT}/pohon/{kind}_kayu_n.webp', quality=84, method=6)
    rapikan(Image.open(f'{K}/palem_daun.png').convert('RGBA')).save(f'{OUT}/pohon/palm_daun.webp', quality=86, method=6, exact=True); Image.open(f'{K}/palem_kayu.png').save(f'{OUT}/pohon/palm_kayu.webp', quality=84, method=6); Image.open(f'{K}/palem_kayu_n.png').resize((256, 512)).save(f'{OUT}/pohon/palm_kayu_n.webp', quality=84, method=6)
