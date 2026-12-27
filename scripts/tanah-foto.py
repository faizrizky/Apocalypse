# Rumput, tanah, dan halaman semen dari foto CC0 (ambientCG, Poly Haven): assets/city/ground_albedo.webp, ground_data.webp, tex/halaman.webp.
# python -I scripts/tanah-foto.py <folder unduhan: <aset>/ isi zip 1K-JPG ambientCG atau <peta>.jpg Poly Haven> assets/city   (perlu: numpy, pillow)
# albedo: 4 petak ditumpuk (rumput, rumput berdaun, tanah berumput, tanah kering). data: R, G arah permukaan, B celah (AO). halaman: R retak (gelap), G lumut, B noda semen
import sys, pathlib, numpy as np
np.seterr(all='ignore')
from PIL import Image, ImageFilter
D, K = map(pathlib.Path, sys.argv[1:3]); Y = np.array([.3, .55, .15])
def peta(a, *nama, wajib=True): # peta pertama yang ada
    for n in nama:
        for f in (D / a / f'{n}.jpg', D / a / f'{a}_1K-JPG_{n}.jpg'):
            if f.exists(): return Image.open(f).convert('RGB').resize((1024, 1024), Image.LANCZOS)
    if wajib: raise SystemExit(f'{a}: tidak ada {nama}')
F = lambda im: np.asarray(im, float) / 255
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4); srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, 1) ** (1 / 2.4) - .055)
# (aset, warna rata-rata tujuan sRGB, kontras): rata-ratanya dijaga karena pencahayaan dan warna kabut kota disetel terhadapnya
PETAK = [('Grass004', (96, 109, 48), 1), ('leafy_grass', (74, 90, 42), .9), ('Ground003', (140, 128, 84), .8), ('brown_mud_dry', (156, 139, 109), .6)]
W, N = [], []
for a, t, k in PETAK:
    w = lin(F(peta(a, 'diffuse', 'Color'))); L = w @ Y; w = w / w.reshape(-1, 3).mean(0); w = 1 + (w - 1) * k; W.append(srgb(np.clip(w * lin(np.array(t) / 255), 0, 1)))
    n = F(peta(a, 'nor_gl', 'NormalGL')); ao = peta(a, 'ao', 'AmbientOcclusion', wajib=False); ao = F(ao)[..., 0] if ao else np.clip(.35 + .65 * L / np.percentile(L, 85), 0, 1); # tanpa peta AO: sela gelapnya dari fotonya sendiri
    N.append(np.dstack([n[..., 0], n[..., 1], ao])); print(a, 'AO', round(ao.mean(), 2))
simpan = lambda v, f, q, s=None: (lambda im: (im.resize(s, Image.LANCZOS) if s else im).save(K / f, quality=q, method=6))(Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)))
simpan(np.vstack(W), 'ground_albedo.webp', 76); simpan(np.vstack(N), 'ground_data.webp', 74, (512, 2048))
d = peta('cracked_concrete', 'displacement'); d3 = Image.fromarray(np.tile(np.asarray(d), (3, 3, 1))); h = F(d)[..., 0]; b = F(d3.filter(ImageFilter.GaussianBlur(14)))[1024:2048, 1024:2048, 0]; r = h - b; r = np.clip(.72 + np.minimum(r, .02) / -np.percentile(r, 2) * .72, 0, 1)
g = lin(F(peta('aerial_grass_rock', 'diffuse'))); hj = g[..., 1] / (g[..., 2] + .02); q = np.percentile(hj, [52, 95]); g = np.clip(.22 + .6 * (hj - q[0]) / (q[1] - q[0]), 0, .85)
s = lin(F(peta('damaged_concrete_floor', 'diffuse'))) @ Y; s = np.sqrt(s); s = np.clip(.665 + (s - s.mean()) / s.std() * .085, 0, 1)
simpan(np.dstack([r, g, s]), 'tex/halaman.webp', 80)
