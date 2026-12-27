# Kumpulan bahan pindaian Poly Haven dan ambientCG (CC0) untuk batu, tanah, dan benda lain: assets/bahan/foto_w.webp (warna, 1024) dan foto_n.webp (arah permukaan dan kasar, 1024), tiga belas lapis ditumpuk ke bawah.
# Warnanya disimpan sebagai perbandingan terhadap rata-ratanya (nilai = akar(rasio / 2)), jadi warna benda tetap dan yang bertambah hanya noda, karat, serat, dan goresannya.
# python -I scripts/foto-bahan.py <folder unduhan> assets/bahan   (perlu: numpy, pillow; berkas yang belum ada diunduh)
import sys, io, json, zipfile, urllib.request, pathlib, numpy as np
from PIL import Image
KERJA, KELUAR = map(pathlib.Path, sys.argv[1:3]); KERJA.mkdir(parents=True, exist_ok=True)
LAPIS = ['concrete_wall_008', 'painted_plaster_wall', 'green_metal_rust', 'rusty_metal_02', 'plywood', 'rough_linen', 'brown_mud', 'concrete_floor_worn_001', 'clay_plaster', 'rock_wall_10', 'metal_plate_02', 'Terrazzo005', 'Marble012'] # urutannya sama dengan LAPIS di inti/foto.js
def ambil(a, peta):
    f = KERJA / f'{a}_{peta}.jpg'
    if a[0].isupper(): # ambientCG: satu zip per bahan
        z = KERJA / f'{a}.zip'
        if not z.exists(): z.write_bytes(urllib.request.urlopen(urllib.request.Request(f'https://ambientcg.com/get?file={a}_1K-JPG.zip', headers={'User-Agent': 'asset-fetch/1.0'}), timeout=60).read())
        n = {'Diffuse': 'Color', 'nor_gl': 'NormalGL', 'Rough': 'Roughness'}[peta]; return Image.open(io.BytesIO(zipfile.ZipFile(z).read(f'{a}_1K-JPG_{n}.jpg'))).convert('RGB')
    if not f.exists(): buka = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'asset-fetch/1.0'}), timeout=60).read(); d = json.loads(buka('https://api.polyhaven.com/files/' + a)); k = next(k for k in d if k.lower() == peta.lower()); f.write_bytes(buka(d[k]['1k']['jpg']['url']))
    return Image.open(f).convert('RGB')
W, N = [], []
for a in LAPIS:
    w = np.asarray(ambil(a, 'Diffuse'), float) / 255; w = np.where(w <= .04045, w / 12.92, ((w + .055) / 1.055) ** 2.4); r = w / np.maximum(np.median(w.reshape(-1, 3), 0), .004); L = r @ [.3, .5, .2]; r = L[..., None] + (r - L[..., None]) * .55 # rona noda diperlunak
    r = np.clip(r, 0, 2.4); r /= r.reshape(-1, 3).mean(0); W.append(np.sqrt(np.clip(r / 2, 0, 1)))
    n = np.asarray(ambil(a, 'nor_gl'), float) / 255; k = np.asarray(ambil(a, 'Rough'), float)[..., 0] / 255; N.append(np.dstack([n[..., 0], n[..., 1], np.clip(.5 + (k - k.mean()), 0, 1)])); print(a, 'kasar rata-rata', round(k.mean(), 2))
simpan = lambda L, f, q: Image.fromarray((np.vstack(L) * 255 + .5).astype(np.uint8)).save(KELUAR / f, quality=q, method=6)
simpan(W, 'foto_w.webp', 72); simpan(N, 'foto_n.webp', 82)
