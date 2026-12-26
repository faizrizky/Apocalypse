# Livery ambulans gawat darurat Jakarta (foto smartcity.jakarta.go.id): pita jingga menjadi hijau, tulisan AMBULANCE menjadi AMBULANS merah. Dijalankan sekali atas hasil pack-kendaraan.py: python3 scripts/cat-ambulans.py
import colorsys
from PIL import Image, ImageDraw, ImageFont
F = 'assets/city/mobil/ambulans.webp'; im = Image.open(F).convert('RGBA'); A = im.getchannel('A'); rgb = im.convert('RGB'); px = rgb.load(); W, H = im.size
LAMPU = ((0, 262, 18, 322), (194, 262, 220, 322), (354, 374, 404, 389), (500, 374, 554, 389), (832, 436, 848, 474), (934, 436, 950, 474), (380, 1000, 414, 1023), (492, 1000, 526, 1023), (876, 1012, 906, 1023), (768, 372, 794, 382), (780, 684, 800, 698)) # lampu merah dan sein: jangan ikut dicat
for y in range(H):
    for x in range(W):
        r, g, b = px[x, y]; h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if 10 < h * 360 < 34 and s > .06 and v > .1 and not any(a <= x <= c and e <= y <= d for a, e, c, d in LAMPU): k = min(1, s / .9); px[x, y] = tuple(int(255 * min(1, v / (.93 * (1 - k) + .8 * k)) * ((1 - k) * .93 + k * q)) for q in (74 / 255, 168 / 255, 40 / 255)) # tepi huruf ikut melembut
def tulis(x0, y0, x1, y1, t, putar, warna, isi=.96, tebal='Arial Bold Italic'):
    w, h = x1 - x0, y1 - y0; q = Image.new('L', (h, w) if putar else (w, h)); d = ImageDraw.Draw(q); s = q.size[1]; f = ImageFont.truetype(f'/System/Library/Fonts/Supplemental/{tebal}.ttf', s)
    while d.textlength(t, f) > q.size[0] * isi: s -= 1; f = ImageFont.truetype(f'/System/Library/Fonts/Supplemental/{tebal}.ttf', s)
    d.text((q.size[0] / 2, q.size[1] / 2), t, 255, f, anchor='mm'); q = q.rotate(putar, expand=True) if putar else q; rgb.paste(warna, (x0, y0), q)
merah, hijau = (196, 24, 28), (24, 92, 34)
for x0, y0, x1, y1, p in ((342, 450, 373, 666, 90), (535, 450, 565, 666, -90), (760, 410, 779, 519, 90), (868, 877, 888, 986, 90)): # sisi: hapus lalu tulis lagi
    rgb.paste((236, 236, 234), (x0, y0, x1, y1)); m = int((x1 - x0) * .68); kecil = (x0, y0, x1, y1)
    if p > 0: tulis(x0, y0, x0 + m, y1, 'AMBULANS', p, merah); tulis(x0 + m, y0, x1, y1, 'GAWAT DARURAT', p, hijau)
    else: tulis(x1 - m, y0, x1, y1, 'AMBULANS', p, merah); tulis(x0, y0, x1 - m, y1, 'GAWAT DARURAT', p, hijau)
for x0, y0, x1, y1 in ((34, 139, 179, 161), (853, 379, 928, 393)): rgb.paste((236, 236, 234), (x0, y0, x1, y1)); tulis(x0, y0, x1, y1, 'AMBULANS', 0, merah)
rgb.putalpha(A); rgb.save(F, quality=88, method=5, exact=True, alpha_quality=100)
