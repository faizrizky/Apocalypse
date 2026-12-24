# Atlas papan SPBU (totem harga, papan produk, muka pompa, huruf kanopi) digambar dengan PIL: python spbu-tex.py <folder keluar>
# Petaknya dipakai blender-spbu.py lewat petak.json (piksel, kiri atas). Harga hanya contoh.
import sys, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT, N = sys.argv[1], 2048; Z = 2 # digambar dua kali besar lalu dikecilkan
MERAH, PUTIH, BIRU, HIJAU, GELAP = (196, 18, 28, 255), (244, 244, 242, 255), (10, 92, 170, 255), (126, 184, 42, 255), (24, 25, 28, 255)
im = Image.new('RGBA', (N * Z, N * Z), (0, 0, 0, 0)); PETAK = {}; F = '/System/Library/Fonts/Supplemental/'
def huruf(t, s, f='Arial Bold.ttf'): return ImageFont.truetype(F + f, int(s * Z))
class Petak:
    def __init__(s, n, x, y, w, h, bg): PETAK[n] = [x, y, w, h]; s.x, s.y, s.w, s.h = x * Z, y * Z, w * Z, h * Z; s.im = Image.new('RGBA', (s.w, s.h), bg); s.d = ImageDraw.Draw(s.im)
    def kotak(s, x, y, w, h, c, r=0): s.d.rounded_rectangle([x * Z, y * Z, (x + w) * Z, (y + h) * Z], r * Z, c)
    def teks(s, x, y, t, u, c, f='Arial Bold.ttf', a='mm', lebar=None):
        k = huruf(t, u, f)
        while lebar and s.d.textlength(t, k) > lebar * Z: u -= 1; k = huruf(t, u, f)
        s.d.text((x * Z, y * Z), t, c, k, a)
    def mark(s, x, y, u): # tanda tiga warna yang disederhanakan
        for P, c in (([(.42, 0), (1, 0), (.86, .36), (.28, .36)], MERAH), ([(.14, .42), (.62, .42), (.36, 1), (-.12, 1)], BIRU), ([(.68, .42), (1.12, .42), (.92, .86), (.48, .86)], HIJAU)): s.d.polygon([((x + a * u) * Z, (y + b * u) * Z) for a, b in P], c)
    def selesai(s): im.paste(s.im, (s.x, s.y))
# totem 1,5 x 6,2 m
p = Petak('totem', 0, 0, 496, 2048, MERAH); p.kotak(0, 0, 496, 560, PUTIH); p.mark(150, 110, 190); p.teks(248, 420, 'PERTAMINA', 74, GELAP, lebar=430); p.kotak(0, 556, 496, 10, (150, 152, 155, 255)); p.teks(248, 624, 'SPBU 24 JAM', 50, PUTIH)
for i, (n, h) in enumerate([('PERTAMAX TURBO', '13.350'), ('PERTAMAX', '12.300'), ('PERTALITE', '10.000'), ('PERTAMINA DEX', '14.500'), ('DEXLITE', '13.900'), ('BIOSOLAR', '6.800')]):
    y = 690 + i * 176; p.kotak(0, y - 6, 496, 4, (120, 10, 16, 255)); p.kotak(0, y - 2, 496, 3, (226, 90, 92, 255)); p.teks(26, y + 40, n, 40, PUTIH, a='lm', lebar=440); p.kotak(170, y + 76, 300, 84, (14, 14, 16, 255), 8); p.teks(456, y + 119, h, 70, (255, 176, 52, 255), 'Arial Narrow Bold.ttf', 'rm'); p.teks(120, y + 119, 'Rp', 44, PUTIH)
p.kotak(0, 1750, 496, 4, (120, 10, 16, 255))
for i, t in enumerate(('TOILET', 'MUSHOLA', 'ATM', 'ANGIN')): p.kotak(24 + i * 114, 1786, 104, 104, PUTIH, 10); p.teks(76 + i * 114, 1838, t, 24, BIRU, lebar=94)
p.teks(248, 1968, 'PASTI PAS', 62, PUTIH, 'Arial Bold Italic.ttf'); p.selesai()
# huruf kanopi (tembus pandang)
p = Petak('kanopi', 512, 0, 1024, 150, (255, 255, 255, 0)); p.kotak(12, 10, 176, 130, PUTIH, 10); p.mark(50, 24, 104); p.teks(214, 78, 'PERTAMINA', 128, PUTIH, a='lm', lebar=790); p.selesai()
# papan produk di atas pulau
for i, (no, a, b) in enumerate([('1', 'PERTAMAX', 'PERTALITE'), ('2', 'PERTAMAX TURBO', 'PERTAMAX'), ('3', 'DEXLITE', 'PERTAMINA DEX'), ('4', 'PERTALITE', 'KHUSUS MOTOR')]):
    p = Petak(f'produk{i}', 512 + i % 2 * 516, 160 + i // 2 * 236, 508, 228, MERAH); p.kotak(0, 0, 508, 10, PUTIH); p.kotak(20, 34, 120, 164, PUTIH, 14); p.teks(80, 118, no, 150, MERAH, 'Arial Black.ttf'); p.teks(162, 78, a, 52, PUTIH, a='lm', lebar=330); p.teks(162, 152, b, 52, (255, 226, 60, 255) if i == 3 else PUTIH, a='lm', lebar=330); p.selesai()
# muka pompa 0,95 x 1,75 m (dua macam)
for i, prod in enumerate(([('PERTAMAX', BIRU), ('PERTALITE', (238, 238, 234, 255)), ('TURBO', MERAH)], [('DEXLITE', HIJAU), ('PERTALITE', (238, 238, 234, 255)), ('DEX', GELAP)])):
    p = Petak(f'pompa{i}', 512 + i * 400, 640, 392, 724, PUTIH); p.kotak(0, 0, 392, 96, MERAH); p.mark(24, 16, 60); p.teks(230, 50, 'PERTAMINA', 44, PUTIH, lebar=250)
    p.kotak(24, 116, 344, 236, (30, 32, 35, 255), 12)
    for j, (n, v) in enumerate((('RUPIAH', '100.000'), ('LITER', '10,000'), ('HARGA/L', '10.000'))): p.kotak(40, 130 + j * 72, 312, 62, (150, 168, 140, 255), 4); p.teks(50, 146 + j * 72, n, 17, GELAP, a='lm'); p.teks(344, 164 + j * 72, v, 50, (18, 22, 18, 255), 'Arial Narrow Bold.ttf', 'rm')
    for j, (n, c) in enumerate(prod): p.kotak(24 + j * 117, 372, 110, 70, c, 6); p.teks(79 + j * 117, 407, n, 26, GELAP if c[0] > 200 and c[1] > 200 else PUTIH, lebar=98)
    p.kotak(24, 462, 200, 70, (246, 200, 30, 255), 6); p.teks(124, 497, 'MATIKAN MESIN', 26, GELAP, lebar=180); p.d.ellipse([250 * Z, 458 * Z, 330 * Z, 538 * Z], PUTIH, (200, 20, 26, 255), 10 * Z); p.kotak(268, 494, 44, 10, GELAP); p.d.line([262 * Z, 470 * Z, 318 * Z, 526 * Z], (200, 20, 26, 255), 9 * Z)
    p.kotak(0, 560, 392, 164, (206, 208, 209, 255)); [p.kotak(30, 584 + j * 18, 332, 7, (120, 123, 126, 255)) for j in range(6)]; p.selesai()
# papan kecil dan kantor
for n, x, y, w, h, bg, t, c in [('antre', 512, 1376, 500, 120, MERAH, 'ANTRE MOTOR  →', PUTIH), ('masuk', 1024, 1376, 330, 120, HIJAU, 'MASUK', PUTIH), ('keluar', 1362, 1376, 330, 120, MERAH, 'KELUAR', PUTIH), ('kantor', 512, 1504, 1180, 130, MERAH, 'KANTOR   ·   TOILET   ·   MUSHOLA', PUTIH), ('toko', 512, 1642, 1180, 150, PUTIH, 'BRIGHT STORE', (20, 110, 60, 255))]: p = Petak(n, x, y, w, h, bg); p.teks(w / 2, h / 2, t, h * .62, c, lebar=w * .92); p.selesai()
im = im.resize((N, N), Image.LANCZOS); im.save(OUT + '/papan.png'); json.dump(PETAK, open(OUT + '/petak.json', 'w')); print('SELESAI papan', len(PETAK))
