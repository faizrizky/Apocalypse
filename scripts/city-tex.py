# Tekstur kota: JPG 1k (Poly Haven, CC0) -> assets/city/tex/*.webp, plus warna rata-ratanya (linear) untuk city.js.
# pakai: python3 scripts/city-tex.py <folder unduhan>
import sys
from pathlib import Path
from PIL import Image

if sys.argv[1] == '--aaa':  # normal + kekasaran jalan dan trotoar, seng, tembok (Poly Haven, CC0)
    T, out = Path(sys.argv[2]), Path('assets/city/tex')
    im = lambda n: Image.open(T / f'{n}.jpg').convert('RGB')
    for name, src in {'paver': 'concrete_pavers_02', 'zinc': 'corrugated_iron_02', 'paint': 'painted_plaster_wall', 'concrete': 'concrete_wall_008'}.items():
        a = im(src + '_Diffuse'); a.save(out / f'{name}.webp', quality=82, method=6)
        lin = [((v / 255 + .055) / 1.055) ** 2.4 for px in a.resize((64, 64)).getdata() for v in px]; print(name, [round(sum(lin[i::3]) / 4096, 3) for i in range(3)])
    for name, src in {'asphalt_n': 'asphalt_02', 'paver_n': 'concrete_pavers_02', 'paint_n': 'painted_plaster_wall', 'concrete_n': 'concrete_wall_008'}.items():  # RG = normal, B = kekasaran
        r, g, _ = im(src + '_nor_gl').split(); Image.merge('RGB', (r, g, im(src + '_arm').split()[1])).save(out / f'{name}.webp', quality=88, method=6)
    im('clay_roof_tiles_02_nor_gl').save(out / 'roof_n.webp', quality=88, method=6)
    sys.exit()

SRC = Path(sys.argv[1])
for name, src in {'asphalt': 'asphalt_02', 'pave': 'concrete_pavement', 'roof': 'clay_roof_tiles_02'}.items():
    im = Image.open(SRC / f'{src}_diff_1k.jpg').convert('RGB')
    im.save(f'assets/city/tex/{name}.webp', quality=80, method=6)
    lin = [((v / 255 + .055) / 1.055) ** 2.4 for px in im.resize((64, 64)).getdata() for v in px]
    print(name, [round(sum(lin[i::3]) / 4096, 3) for i in range(3)])

# ambientCG (CC0): fasad (alpha 255 = dinding, 128 = kaca)
if len(sys.argv) > 2:
    A = Path(sys.argv[2]); col = lambda n, m='Color': Image.open(A / f'{n}_1K-JPG_{m}.jpg').convert('RGB')
    glass = {'006': lambda r, g, b: r + g + b < 450, '018A': lambda r, g, b: r - b < 14}
    for n, is_glass in glass.items():
        im = col(f'Facade{n}'); a = Image.new('L', im.size); a.putdata([128 if is_glass(*p) else 255 for p in im.getdata()]); im.putalpha(a)
        im.save(f'assets/city/tex/facade{n}.webp', quality=82, method=6, exact=True)
    print('fasad selesai')
