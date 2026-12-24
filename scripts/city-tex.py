# Tekstur kota: JPG 1k (Poly Haven, CC0) -> assets/city/tex/*.webp, plus warna rata-ratanya (linear) untuk city.js.
# pakai: python3 scripts/city-tex.py <folder unduhan>
import sys
from pathlib import Path
from PIL import Image

SRC = Path(sys.argv[1])
for name, src in {'wall': 'white_plaster_02', 'asphalt': 'asphalt_02', 'pave': 'concrete_pavement', 'roof': 'clay_roof_tiles_02'}.items():
    im = Image.open(SRC / f'{src}_diff_1k.jpg').convert('RGB')
    im.save(f'assets/city/tex/{name}.webp', quality=80, method=6)
    lin = [((v / 255 + .055) / 1.055) ** 2.4 for px in im.resize((64, 64)).getdata() for v in px]
    print(name, [round(sum(lin[i::3]) / 4096, 3) for i in range(3)])

# ambientCG (CC0): fasad (alpha 255 = dinding, 128 = kaca), atlas pohon (kiri: rumpun daun, kanan: kulit kayu)
if len(sys.argv) > 2:
    import random
    from PIL import ImageChops
    A = Path(sys.argv[2]); col = lambda n, m='Color': Image.open(A / f'{n}_1K-JPG_{m}.jpg').convert('RGB')
    glass = {'001': lambda r, g, b: True, '005': lambda r, g, b: True, '006': lambda r, g, b: r + g + b < 450, '018A': lambda r, g, b: r - b < 14}
    for n, is_glass in glass.items():
        im = col(f'Facade{n}'); a = Image.new('L', im.size); a.putdata([128 if is_glass(*p) else 255 for p in im.getdata()]); im.putalpha(a)
        im.save(f'assets/city/tex/facade{n}.webp', quality=82, method=6, exact=True)
    random.seed(7)
    leaf = col('LeafSet010'); leaf.putalpha(col('LeafSet010', 'Opacity').convert('L'))
    w, h = leaf.size; parts = [p.crop(p.getbbox()) for p in (leaf.crop((x * w // 2, y * h // 2, (x + 1) * w // 2, (y + 1) * h // 2)) for x in (0, 1) for y in (0, 1))]
    green = parts[0].convert('RGB').resize((1, 1)).getpixel((0, 0))
    atlas = Image.new('RGBA', (1024, 512), tuple(v // 3 for v in (90, 120, 40)) + (0,))
    for i in range(260):
        p = random.choice(parts).copy(); s = random.randint(56, 92); p.thumbnail((s, s))
        k = .55 + .6 * i / 260  # daun belakang lebih gelap
        rgb = Image.eval(p.convert('RGB'), lambda v: min(255, int(v * k))); rgb.putalpha(p.getchannel('A')); p = rgb.rotate(random.random() * 360, expand=True, resample=Image.BICUBIC)
        while True:
            dx, dy = random.uniform(-1, 1), random.uniform(-1, 1)
            if dx * dx + dy * dy <= 1: break
        atlas.alpha_composite(p, (max(0, min(512 - p.width, int(256 + dx * 205 - p.width / 2))), max(0, min(512 - p.height, int(256 + dy * 205 - p.height / 2)))))
    atlas.paste(col('Bark012').resize((512, 512)).convert('RGBA'), (512, 0))
    atlas.save('assets/city/tex/tree.webp', quality=82, method=6, exact=True)
    assert atlas.getpixel((2, 2))[3] == 0 and atlas.getpixel((700, 200))[3] == 255
    print('fasad dan pohon selesai')
