#!/usr/bin/env python3
"""Atlas warna dan normal untuk scripts/blender-orang.py (letak sel sama dengan SEL di sana). Pakai: python3 scripts/pack-orang.py <folder aset MakeHuman> assets/city/orang   (butuh Pillow, numpy)"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
A, OUT = sys.argv[1:3]; rng = np.random.default_rng(3)
SEL = dict(kulit=(0, 0, 1024, 1024), baju=(1024, 0, 768, 768), baju1=(1024, 0, 512, 512), baju2=(1536, 0, 512, 512), rambut=(1024, 768, 512, 256), sepatu=(1536, 768, 256, 256), mata=(1792, 768, 128, 128), alis=(1920, 768, 128, 128), bulu=(1792, 896, 128, 128), kain=(1920, 896, 128, 128))
M, F = 'skins/young_asian_male/young_lightskinned_male_diffuse3', 'skins/young_asian_female/young_lightskinned_female_diffuse3'
ORANG = {'pria1': (M, {'baju': 'male_casualsuit06'}, 'short01/short01', 'shoes05', 'eyebrow001'), 'pria2': ('skins/middleage_asian_male/middleage_lightskinned_male_diffuse2', {'baju': 'male_casualsuit03'}, 'short02/short02', 'shoes01', 'eyebrow006'), 'pria3': (M, {'baju': 'male_casualsuit05'}, 'short04/short04', 'shoes04', 'eyebrow009'),
         'polisi': (M, {'baju': 'male_casualsuit01'}, 'short01/short01', 'shoes03', 'eyebrow006'),
         'wanita1': (F, {'baju': 'female_elegantsuit01'}, 'long01/long01', 'shoes03', 'eyebrow002'), 'wanita2': (F, {'baju': 'female_casualsuit01'}, 'ponytail01/ponytail01', 'shoes06', 'eyebrow011'), 'wanita3': (F, {'baju1': 'toigo_fisherman_sweater', 'baju2': 'toigo_wool_pants'}, None, 'shoes03', 'eyebrow002')}
import glob, re, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from orang_bagian import CELANA
def tex(folder, kunci):
    m = open(glob.glob(f'{A}/{folder}/*.mhmat')[0], errors='replace').read(); r = re.search(rf'^\s*{kunci}Texture\s+(\S+)', m, re.M | re.I); return f'{A}/{folder}/{r.group(1)}' if r and glob.glob(f'{A}/{folder}/{r.group(1)}') else None
def isi(im): # warna di balik alfa: meluas dari tepinya supaya mipmap tidak bertepi gelap
    a = im.split()[-1]; b = im.convert('RGB'); w = Image.composite(b, Image.new('RGB', b.size), a.point(lambda v: 255 if v > 100 else 0)); c = np.asarray(w, float); k = np.asarray(a.point(lambda v: 255 if v > 100 else 0), float)[:, :, None] / 255; rata = (c * k).sum((0, 1)) / max(1, k.sum())
    for r in (3, 9, 27): q = np.asarray(Image.fromarray(c.astype('uint8')).filter(ImageFilter.BoxBlur(r)), float); n = np.asarray(Image.fromarray((k[:, :, 0] * 255).astype('uint8')).filter(ImageFilter.BoxBlur(r)), float)[:, :, None] / 255; baru = (n > .02) & (k < .5); c = np.where(baru, q / np.maximum(n, .02), c); k = np.where(baru, 1, k)
    out = Image.fromarray(np.clip(np.where(k > 0, c, rata), 0, 255).astype('uint8')); out.putalpha(a); return out
for nama, (kulit, baju, rambut, sepatu, alis) in ORANG.items():
    W = Image.new('RGBA', (2048, 1024), (90, 80, 72, 255)); N = Image.new('RGB', (2048, 1024), (128, 128, 255))
    def tempel(sel, im, nor=None):
        x, y, w, h = SEL[sel]; W.paste(im.convert('RGBA').resize((w, h), Image.LANCZOS), (x, y))
        if nor: N.paste(Image.open(nor).convert('RGB').resize((w, h), Image.LANCZOS), (x, y))
    im = Image.open(f'{A}/{kulit}.png').convert('RGB').resize((1024, 1024), Image.LANCZOS); m = Image.new('L', im.size); d = ImageDraw.Draw(m); d.rectangle((90, 215, 710, 600), fill=255); d.rectangle((250, 600, 520, 880), fill=255) # badan selalu tertutup baju: cukup warna rata
    im.paste(Image.new('RGB', im.size, im.getpixel((330, 160))), (0, 0), m.filter(ImageFilter.GaussianBlur(18))); tempel('kulit', im)
    for sel, n in baju.items():
        f = f'clothes/{n}'; im = Image.open(tex(f, 'diffuse')).convert('RGB'); ao = tex(f, 'ao'); a = np.asarray(im.resize((1024, 1024), Image.LANCZOS), float) / 255
        # atasan dijadikan abu-abu terang supaya warnanya bisa berbeda tiap orang; jins dan celana tetap berwarna asli
        L = a[:, :, 0] * .3 + a[:, :, 1] * .59 + a[:, :, 2] * .11; v, u = np.mgrid[0:1024, 0:1024] / 1024
        t = ~CELANA[n](u, v)
        if n == 'male_casualsuit06': a[t] = .86
        elif n == 'female_casualsuit01': a[t] = np.where(np.abs(L - np.median(L[t & (L < .7)])) < .12, L / np.median(L[t & (L < .7)]) * .8, .86)[t][:, None]; k = (u > .68) & (u < .9) & (v > .13) & (v < .33); a[k] = .8 + rng.normal(0, .015, k.sum())[:, None] # logo dada dihapus
        elif n != 'toigo_wool_pants':
            if n == 'male_casualsuit01': a = np.where(~t[:, :, None], np.clip(L / .3 * .62, 0, 1)[:, :, None], np.where((v < .31) & (u < .32), .06, np.clip(L / np.median(L[:, :300]) * .78, 0, 1))[:, :, None]) * np.ones(3); t &= False
            if t.any(): p = np.percentile(L[t & (L > .03)], 88); a[t] = np.clip(.18 + .72 * np.clip(L[t] / p, 0, 1.15), 0, 1)[:, None]
        if ao: a *= (np.asarray(Image.open(ao).convert('L').resize((1024, 1024)), float) / 255)[:, :, None] ** .8
        tempel(sel, Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')), tex(f, 'normalmap') or tex(f, 'normalMap'))
    if rambut: r = Image.open(f'{A}/hair/{rambut}_diffuse.png').convert('RGBA'); a = np.asarray(r).copy(); g = a[:, :, 0] * .3 + a[:, :, 1] * .59 + a[:, :, 2] * .11; a[:, :, :3] = np.clip(g[:, :, None] * [.62, .55, .52] * 1.5, 0, 255); tempel('rambut', isi(Image.fromarray(a.astype('uint8'), 'RGBA')))
    tempel('sepatu', Image.open(tex(f'clothes/{sepatu}', 'diffuse'))); tempel('mata', Image.open(f'{A}/eyes/materials/brown_eye.png').convert('RGB'))
    for sel, n in (('alis', f'eyebrows/{alis}/{alis}.png'), ('bulu', 'eyelashes/eyelashes01/eyelashes01.png')): a = np.asarray(Image.open(f'{A}/{n}').convert('RGBA')).copy(); a[:, :, :3] = [26, 20, 17]; tempel(sel, Image.fromarray(a, 'RGBA'))
    t = np.linspace(0, 1, 128); k = 205 + 14 * np.sin(t * 60)[None] * np.linspace(0, 1, 128)[:, None] + rng.normal(0, 5, (128, 128)); tempel('kain', Image.fromarray(np.stack([k] * 3, 2).clip(0, 255).astype('uint8')))
    W.save(f'{OUT}/{nama}.webp', quality=86, method=6, exact=True); N.resize((1024, 512), Image.LANCZOS).save(f'{OUT}/{nama}_n.webp', quality=80, method=6)
