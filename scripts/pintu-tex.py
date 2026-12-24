# Atlas gambar pintu masuk (layar iklan mal, poster dan stiker minimarket) digambar dengan PIL: python pintu-tex.py <folder keluar>. Iklannya karangan, tanpa merek.
import sys, json, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT, N, Z = sys.argv[1], 1024, 2; F = '/System/Library/Fonts/Supplemental/'; im = Image.new('RGBA', (N * Z, N * Z), (0, 0, 0, 0)); PETAK = {}; R = random.Random(5)
def petak(n, x, y, w, h, a, b, sudut=0): # latar gradasi dua warna dengan bulatan cahaya
    PETAK[n] = [x, y, w, h]; g = Image.linear_gradient('L').resize((w * Z, h * Z)); s = Image.composite(Image.new('RGB', g.size, b), Image.new('RGB', g.size, a), g); L = Image.new('L', g.size, 0); d = ImageDraw.Draw(L)
    for _ in range(7): r = R.uniform(.08, .3) * w * Z; q = (R.random() * w * Z, R.random() * h * Z); d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=R.randint(18, 60))
    s.paste((255, 255, 255), (0, 0), L.filter(ImageFilter.GaussianBlur(w * Z / 26))); return s.convert('RGBA'), ImageDraw.Draw(s)
def teks(s, x, y, t, u, c, lebar, f='Arial Black.ttf'):
    d = ImageDraw.Draw(s); k = ImageFont.truetype(F + f, int(u * Z))
    while d.textlength(t, k) > lebar * Z: u -= 1; k = ImageFont.truetype(F + f, int(u * Z))
    d.text((x * Z, y * Z), t, c, k, 'mm')
def taruh(n, s): im.paste(s, (PETAK[n][0] * Z, PETAK[n][1] * Z))
def tas(s, x, y, u, c): # siluet tas belanja
    d = ImageDraw.Draw(s); d.rounded_rectangle([(x - u * .4) * Z, y * Z, (x + u * .4) * Z, (y + u) * Z], 8 * Z, c); d.arc([(x - u * .2) * Z, (y - u * .28) * Z, (x + u * .2) * Z, (y + u * .28) * Z], 180, 360, c, int(u * .05 * Z))
s, _ = petak('layar0', 0, 0, 256, 700, (214, 26, 84), (92, 14, 122)); teks(s, 128, 90, 'MIDNIGHT', 44, 'white', 220); teks(s, 128, 142, 'SALE', 84, (255, 226, 90), 220); tas(s, 100, 260, 130, (255, 255, 255)); tas(s, 168, 300, 110, (255, 214, 60)); teks(s, 128, 500, '70%', 92, 'white', 230); teks(s, 128, 566, 'DISKON SAMPAI', 24, 'white', 220, 'Arial Bold.ttf'); teks(s, 128, 650, 'LANTAI 1 - 5', 24, (255, 226, 90), 210, 'Arial Bold.ttf'); taruh('layar0', s)
s, _ = petak('layar1', 256, 0, 256, 700, (12, 74, 128), (6, 160, 150)); teks(s, 128, 84, 'FOOD', 74, 'white', 220); teks(s, 128, 152, 'FESTIVAL', 48, (255, 232, 120), 220); d = ImageDraw.Draw(s)
for r, c in ((92, (250, 248, 240)), (74, (236, 226, 204)), (56, (196, 74, 32)), (34, (240, 176, 60))): d.ellipse([(128 - r) * Z, (320 - r) * Z, (128 + r) * Z, (320 + r) * Z], fill=c)
teks(s, 128, 486, 'KULINER', 42, 'white', 220); teks(s, 128, 532, 'NUSANTARA', 42, 'white', 220); teks(s, 128, 640, 'ATRIUM UTAMA', 26, (255, 232, 120), 220, 'Arial Bold.ttf'); taruh('layar1', s)
s, _ = petak('layar2', 512, 0, 512, 150, (18, 20, 46), (180, 40, 110)); teks(s, 170, 58, 'GRAND SALE', 54, 'white', 300); teks(s, 170, 108, 'Belanja, makan, nonton', 26, (255, 226, 90), 300, 'Arial Bold.ttf'); teks(s, 410, 76, '50%', 84, (255, 226, 90), 180); taruh('layar2', s)
for i, (a, b, t, u) in enumerate([((226, 32, 34), (250, 120, 30), 'HEMAT', 'Minyak goreng 2 L'), ((20, 92, 176), (40, 170, 220), 'PROMO', 'Beli 2 gratis 1'), ((20, 130, 60), (140, 200, 50), 'SEGAR', 'Susu dan yogurt'), ((250, 190, 20), (240, 120, 20), 'MURAH', 'Sabun cuci 800 g')]): # poster A1
    s, _ = petak(f'poster{i}', 512 + i * 128, 160, 124, 176, a, b); teks(s, 62, 30, t, 26, 'white', 110); d = ImageDraw.Draw(s); d.rounded_rectangle([24 * Z, 54 * Z, 100 * Z, 124 * Z], 10 * Z, 'white'); d.rounded_rectangle([44 * Z, 62 * Z, 80 * Z, 118 * Z], 8 * Z, a); d.rectangle([44 * Z, 80 * Z, 80 * Z, 100 * Z], fill=b); teks(s, 62, 140, u, 13, 'white', 112, 'Arial Bold.ttf'); teks(s, 62, 160, 'Rp ' + ('32.900', '15.000', '9.500', '18.700')[i], 19, 'white', 112); taruh(f'poster{i}', s)
s, _ = petak('buka', 512, 346, 220, 90, (240, 240, 238), (228, 228, 226)); teks(s, 110, 32, 'BUKA 24 JAM', 26, (200, 24, 30), 200); teks(s, 110, 66, 'TARIK   |   PULL', 18, (40, 42, 48), 200, 'Arial Bold.ttf'); taruh('buka', s)
s, _ = petak('selamat', 740, 346, 284, 90, (30, 32, 36), (30, 32, 36)); teks(s, 142, 45, 'SELAMAT DATANG', 28, (214, 210, 200), 260, 'Arial Bold.ttf'); taruh('selamat', s)
s, _ = petak('es', 512, 446, 256, 128, (22, 120, 200), (120, 210, 240)); teks(s, 128, 48, 'ES KRIM', 46, 'white', 230); teks(s, 128, 94, 'mulai Rp 5.000', 22, (255, 240, 130), 220, 'Arial Bold.ttf'); taruh('es', s)
s, _ = petak('gas', 780, 446, 244, 128, (236, 236, 232), (222, 222, 216)); teks(s, 122, 46, 'LPG & GALON', 30, (18, 110, 60), 224); teks(s, 122, 92, 'Tukar isi ulang di sini', 19, (40, 42, 48), 220, 'Arial Bold.ttf'); taruh('gas', s)
im = im.resize((N, N), Image.LANCZOS); im.save(OUT + '/pintu_layar.png'); json.dump(PETAK, open(OUT + '/petak.json', 'w'))
