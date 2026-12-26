# Atlas grafiti untuk kota/grafiti.js: 8 karya besar (1024 x 512, 2 kolom x 4 baris) dan 8 coretan cepat (512 x 256, 4 kolom x 2 baris). Semua digambar sendiri.
# pakai: python3 scripts/grafiti-tex.py assets/city/tex/grafiti.webp
import sys, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
F = '/System/Library/Fonts/'; HITAM = (F + 'Avenir Next.ttc', 8); Q = 2
def font(f, u): return ImageFont.truetype(f[0], u, index=f[1])
def bulat(m, r): return m.filter(ImageFilter.GaussianBlur(r)).point(lambda v: max(0, min(255, (v - 104) * 6))) # sudut membulat seperti huruf balon
def gemuk(m, r): # melebarkan bentuk r piksel, tepi bulat
    n = max(1, round(r / 6)); s = m
    for _ in range(n): s = s.filter(ImageFilter.GaussianBlur(r / n * .9)).point(lambda v: max(0, min(255, (v - 30) * 7)))
    return ImageChops.lighter(s, m)
def geser(m, dx, dy): o = Image.new('L', m.size); o.paste(m, (dx, dy)); return o
def isi(A, m, warna): A.paste(Image.new('RGBA', A.size, warna), (0, 0), m)
def gradasi(size, warna): # gradasi tegak dari beberapa warna
    w, h = size; g = Image.new('RGB', (1, 256)); n = len(warna) - 1
    for y in range(256): t = y / 255 * n; i = min(n - 1, int(t)); f = t - i; g.putpixel((0, y), tuple(round(a + (b - a) * f) for a, b in zip(warna[i], warna[i + 1])))
    return g.resize((w, h), Image.BILINEAR).convert('RGBA')
rgb = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
def semprot(A, m, warna, R, n, sebar): # butir cat di sekitar tepi
    e = ImageChops.subtract(gemuk(m, sebar), m); L = Image.new('L', A.size); d = ImageDraw.Draw(L); w, h = A.size
    for _ in range(n): x, y = R.uniform(0, w), R.uniform(0, h); r = R.uniform(.6, 3) * Q; d.ellipse((x - r, y - r, x + r, y + r), fill=R.randint(90, 230))
    isi(A, ImageChops.multiply(L, e), warna)
def leleh(A, m, warna, R, n): # lelehan cat dari tepi bawah bentuk
    w, h = A.size; px = m.load(); L = Image.new('L', A.size); d = ImageDraw.Draw(L)
    for _ in range(n):
        x = R.randint(10, w - 11); y = next((y for y in range(h - 8, 0, -4) if px[x, y] > 200), None)
        if y: p = R.uniform(24, 90) * Q; r = R.uniform(1.6, 3.4) * Q; d.line((x, y - 8, x, y + p), fill=255, width=round(r * 1.5)); d.ellipse((x - r, y + p - r, x + r, y + p + r * 1.6), fill=255)
    isi(A, L, warna)
def aus(A, R, kuat): # cat yang gugur dan pudar
    w, h = A.size; N = Image.effect_noise((w // 10, h // 10), 90).resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2)); g = N.point(lambda v: 255 if v > 128 - 118 + kuat * 3 else max(0, 255 - (128 - 118 + kuat * 3 - v) * 9)); A.putalpha(ImageChops.multiply(A.getchannel('A'), g)); return A
def karya(teks, warna, luar, blok, awan, benih, miring=.12, f=HITAM):
    w, h = 1024 * Q, 512 * Q; R = random.Random(benih); M = Image.new('L', (w, h)); huruf = []; n = len(teks); uk = 330 * Q
    lebar = [font(f, uk).getlength(c) for c in teks]; total = sum(lebar) * .84; k = min(1, w * .78 / total); uk = round(uk * k); x = (w - sum(lebar) * k * .84) / 2 - lebar[0] * k * .08
    for i, c in enumerate(teks): # tiap huruf diputar, digeser, dan saling menindih
        L = Image.new('L', (uk * 2, uk * 2)); ImageDraw.Draw(L).text((uk, uk), c, font=font(f, round(uk * R.uniform(.98, 1.16))), fill=255, anchor='mm'); L = L.transform(L.size, Image.AFFINE, (1, miring, -miring * uk, 0, 1 / R.uniform(1.08, 1.3), uk * .12), Image.BICUBIC).rotate(R.uniform(-11, 11), Image.BICUBIC); L = bulat(L, 9 * Q)
        y = h / 2 + math.sin(i / max(1, n - 1) * math.pi) * -.05 * h + R.uniform(-.03, .03) * h; O = Image.new('L', (w, h)); O.paste(L, (round(x + lebar[i] * k * .5 - uk), round(y - uk))); huruf.append(O); M = ImageChops.lighter(M, O); x += lebar[i] * k * .84
    A = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    a = Image.new('L', (w, h)); d = ImageDraw.Draw(a) # awan warna di belakang
    for _ in range(26): X, Y, r = R.uniform(.24, .76) * w, h * .54 + R.uniform(-.2, .2) * h, R.uniform(.09, .19) * h; d.ellipse((X - r * 1.5, Y - r, X + r * 1.5, Y + r), fill=255)
    a = bulat(a, 10 * Q); isi(A, a, awan); B = Image.new('L', (w, h)); d = ImageDraw.Draw(B)
    for _ in range(22): X, Y, r = R.uniform(.08, .92) * w, h * .54 + R.uniform(-.32, .32) * h, R.uniform(5, 24) * Q; d.ellipse((X - r, Y - r, X + r, Y + r), outline=255, width=round(2.5 * Q))
    isi(A, B, awan); semprot(A, a, awan, R, 3200, 34 * Q)
    T = gemuk(M, 13 * Q); S = T
    for i in range(1, 15): S = ImageChops.lighter(S, geser(T, round(-i * 2.1 * Q), round(i * 2.1 * Q))) # tebal huruf
    isi(A, gemuk(S, 7 * Q), luar); isi(A, S, blok); isi(A, T, '#0d0d10')
    G = gradasi((w, h), [rgb(c) for c in warna]); d = ImageDraw.Draw(G)
    for _ in range(46): X, Y, r = R.uniform(0, w), R.uniform(.45, .85) * h, R.uniform(4, 26) * Q; d.ellipse((X - r, Y - r, X + r, Y + r), fill=(*rgb(warna[-1]), 255), outline=(*rgb(warna[0]), 255), width=Q)
    for i, O in enumerate(huruf): # huruf kiri di atas huruf kanannya
        O2 = huruf[-1 - i]; isi(A, gemuk(O2, 9 * Q), '#0d0d10'); A.paste(G, (0, 0), O2); kilau = ImageChops.subtract(O2, geser(O2, 7 * Q, 9 * Q)); kilau = ImageChops.multiply(kilau, Image.linear_gradient('L').rotate(180).resize((w, h)).point(lambda v: 255 if v > 120 else 0)); isi(A, kilau.filter(ImageFilter.GaussianBlur(.8 * Q)), '#ffffff')
        gelap = ImageChops.subtract(O2, geser(O2, -10 * Q, -12 * Q)); isi(A, gelap.point(lambda v: int(v * .3)), '#000000')
    leleh(A, T, '#0d0d10', R, 7); leleh(A, a, awan, R, 9); d = ImageDraw.Draw(A)
    for _ in range(5): # kilap bintang
        X, Y, r = R.uniform(.12, .88) * w, R.uniform(.2, .5) * h, R.uniform(14, 30) * Q; d.polygon([(X + math.cos(k * math.pi / 4) * (r if k % 2 == 0 else r * .16), Y + math.sin(k * math.pi / 4) * (r if k % 2 == 0 else r * .16)) for k in range(8)], fill='#ffffff')
    return aus(A, R, 2)
def awanMega(d, x, y, s, W, balik=1): # megamendung: lapisan lengkung bertingkat
    for i, c in enumerate(W):
        k = 1 - i * .15; P = []
        for cx, cy, r in ((-1.5, .1, .5), (-.8, -.35, .62), (.1, -.6, .78), (1, -.3, .6), (1.6, .12, .46)): d.ellipse((x + (cx * k * balik - r * k) * s, y + (cy * k - r * k) * s, x + (cx * k * balik + r * k) * s, y + (cy * k + r * k) * s), fill=c)
        d.rounded_rectangle((x - 1.95 * k * s, y - .1 * k * s, x + 1.95 * k * s, y + .55 * k * s), .3 * k * s, fill=c)
def bingkaiMural(R, w, h): # tepi mural tidak lurus: sapuan rol cat
    m = Image.new('L', (w, h)); d = ImageDraw.Draw(m); d.rectangle((26 * Q, 26 * Q, w - 26 * Q, h - 26 * Q), fill=255)
    for _ in range(70): s = R.randint(0, 3); t = R.uniform(0, 1); p = R.uniform(4, 24) * Q; b = R.uniform(8, 30) * Q; X, Y = ((t * w, 26 * Q) if s == 0 else (t * w, h - 26 * Q) if s == 1 else (26 * Q, t * h) if s == 2 else (w - 26 * Q, t * h)); d.rectangle((X - (b if s < 2 else p), Y - (p if s < 2 else b), X + (b if s < 2 else p), Y + (p if s < 2 else b)), fill=255)
    return bulat(m, 2 * Q)
def tulisMural(A, t, x, y, u, warna, garis): d = ImageDraw.Draw(A); f = font(HITAM, u); d.text((x + 5 * Q, y + 6 * Q), t, font=f, fill='#0d0d10', anchor='mm', stroke_width=5 * Q, stroke_fill='#0d0d10'); d.text((x, y), t, font=f, fill=warna, anchor='mm', stroke_width=4 * Q, stroke_fill=garis)
def muralMonas():
    w, h = 1024 * Q, 512 * Q; R = random.Random(4); A = gradasi((w, h), [rgb('#f6a03c'), rgb('#ef5b3a'), rgb('#8f2a52')]); d = ImageDraw.Draw(A); cx, cy = w * .5, h * .72
    for i in range(24): a, b = i * math.pi / 12, (i + .5) * math.pi / 12; d.polygon([(cx, cy), (cx + math.cos(a) * w, cy + math.sin(a) * w), (cx + math.cos(b) * w, cy + math.sin(b) * w)], fill='#f7c04e')
    d.ellipse((cx - h * .36, cy - h * .36, cx + h * .36, cy + h * .36), fill='#fbe3a1')
    for x, l, t in [(.05, .06, .3), (.12, .05, .46), (.18, .07, .36), (.27, .05, .54), (.33, .06, .4), (.63, .06, .43), (.7, .05, .57), (.76, .08, .38), (.86, .05, .5), (.92, .07, .34)]:
        d.rectangle(((x - l / 2) * w, h * (1 - t), (x + l / 2) * w, h), fill='#3b1c48')
        for yy in range(int(h * (1 - t)) + 14 * Q, int(h * .8), 22 * Q):
            for xx in range(int((x - l / 2) * w) + 8 * Q, int((x + l / 2) * w) - 10 * Q, 15 * Q):
                if R.random() < .5: d.rectangle((xx, yy, xx + 7 * Q, yy + 10 * Q), fill='#f7c04e')
    d.polygon([(cx - 13 * Q, h * .7), (cx + 13 * Q, h * .7), (cx + 7 * Q, h * .2), (cx - 7 * Q, h * .2)], fill='#f8f2e4'); d.polygon([(cx - 70 * Q, h * .7), (cx + 70 * Q, h * .7), (cx + 34 * Q, h * .79), (cx - 34 * Q, h * .79)], fill='#f8f2e4'); d.rectangle((cx - 20 * Q, h * .17, cx + 20 * Q, h * .2), fill='#f8f2e4'); d.polygon([(cx, h * .055), (cx + 16 * Q, h * .13), (cx + 11 * Q, h * .17), (cx - 11 * Q, h * .17), (cx - 16 * Q, h * .13)], fill='#ffcf33')
    BIRU = ['#0f2f6b', '#1f56a8', '#4a8fd6', '#a9d3f2', '#f4fafc']
    for x, y, s in [(.02, .94, 74), (.24, 1, 84), (.5, 1.02, 92), (.76, 1, 84), (.98, .94, 74)]: awanMega(d, x * w, y * h, s * Q, BIRU)
    tulisMural(A, 'JAKARTA', w * .25, h * .2, 84 * Q, '#ffffff', '#b3271e'); tulisMural(A, 'KITA', w * .77, h * .2, 84 * Q, '#ffd23e', '#b3271e'); A.putalpha(bingkaiMural(R, w, h)); return aus(A, R, 4)
def muralOndel():
    w, h = 1024 * Q, 512 * Q; R = random.Random(5); A = gradasi((w, h), [rgb('#19a7a0'), rgb('#0d6f86')]); d = ImageDraw.Draw(A)
    for x in range(-2, 24): 
        for y in range(-1, 12): X, Y, r = (x + (y % 2) * .5) * 52 * Q, y * 46 * Q, 20 * Q; d.polygon([(X, Y - r), (X + r, Y), (X, Y + r), (X - r, Y)], outline='#4fd0c0', width=3 * Q)
    for cx, muka, baju, kumis in [(.27, '#c2382c', '#f2b01e', 1), (.73, '#f6f0e2', '#d6337c', 0)]:
        X, Y, r = cx * w, h * .56, 118 * Q
        for i in range(17): a = math.pi * (1.06 + i * .0555); L = r * R.uniform(1.62, 1.86); x2, y2 = X + math.cos(a) * L, Y + math.sin(a) * L; d.line((X, Y - r * .5, x2, y2), fill='#f3e3b0', width=3 * Q); [d.ellipse((X + (x2 - X) * t - 8 * Q, Y - r * .5 + (y2 - Y + r * .5) * t - 8 * Q, X + (x2 - X) * t + 8 * Q, Y - r * .5 + (y2 - Y + r * .5) * t + 8 * Q), fill=['#e53935', '#ffd23e', '#43a047', '#1e88e5', '#ff7043'][(i + k) % 5]) for k, t in enumerate((.7, .85, 1))]
        d.rounded_rectangle((X - r * 1.35, Y + r * .82, X + r * 1.35, h + 60 * Q), 40 * Q, fill=baju); d.polygon([(X - r * .5, Y + r * .8), (X + r * .5, Y + r * .8), (X, Y + r * 1.7)], fill='#0d0d10'); d.ellipse((X - r * .86, Y - r, X + r * .86, Y + r * 1.05), fill=muka, outline='#0d0d10', width=7 * Q); d.pieslice((X - r * .92, Y - r * 1.1, X + r * .92, Y + r * .5), 180, 360, fill='#0d0d10'); d.pieslice((X - r, Y - r * 1.2, X + r, Y + r * .1), 180, 360, fill='#f4c22b', outline='#0d0d10', width=6 * Q)
        for k in range(-3, 4): d.ellipse((X + k * r * .26 - 9 * Q, Y - r * .72 - 9 * Q + abs(k) * 3 * Q, X + k * r * .26 + 9 * Q, Y - r * .72 + 9 * Q + abs(k) * 3 * Q), fill='#d3202b')
        for s in (-1, 1): ex = X + s * r * .36; d.ellipse((ex - 27 * Q, Y - r * .3, ex + 27 * Q, Y + r * .02), fill='#ffffff', outline='#0d0d10', width=5 * Q); d.ellipse((ex - 11 * Q, Y - r * .24, ex + 11 * Q, Y - r * .04), fill='#0d0d10'); d.arc((ex - 38 * Q, Y - r * .56, ex + 38 * Q, Y - r * .06), 200, 340, fill='#0d0d10', width=9 * Q)
        d.polygon([(X, Y - r * .02), (X + 19 * Q, Y + r * .32), (X - 19 * Q, Y + r * .32)], fill='#0d0d10' if not kumis else '#7e1c14'); d.chord((X - r * .4, Y + r * .32, X + r * .4, Y + r * .82), 0, 180, fill='#7e0f16', outline='#0d0d10', width=5 * Q); d.rectangle((X - r * .3, Y + r * .57, X + r * .3, Y + r * .65), fill='#ffffff')
        if kumis: d.arc((X - r * .52, Y + r * .24, X - 2 * Q, Y + r * .6), 190, 340, fill='#0d0d10', width=13 * Q); d.arc((X + 2 * Q, Y + r * .24, X + r * .52, Y + r * .6), 200, 350, fill='#0d0d10', width=13 * Q)
    tulisMural(A, 'BETAWI', w * .5, h * .845, 66 * Q, '#ffd23e', '#0d0d10'); A.putalpha(bingkaiMural(R, w, h)); return aus(A, R, 4)
def muralKali():
    w, h = 1024 * Q, 512 * Q; R = random.Random(6); A = gradasi((w, h), [rgb('#0a3d7a'), rgb('#0f86b8'), rgb('#3bc6c0')]); d = ImageDraw.Draw(A)
    for y in range(7): # gelombang bertingkat
        Y = h * (.52 + y * .085); c = ['#0c5c9c', '#1277b4', '#1f94c4', '#36afcb', '#5fcbd0', '#8fdfd8', '#c2f0e6'][y]; P = [(x, Y + math.sin(x / (62 * Q) + y * 1.3) * 17 * Q) for x in range(0, w + 8 * Q, 8 * Q)]; d.polygon([*P, (w, h), (0, h)], fill=c); d.line(P, fill='#eafcf7', width=3 * Q)
    for X, Y, s, c, b, k in [(.2, .42, 1.25, '#ff7a2f', '#ffffff', 1), (.72, .36, 1.5, '#ffd23e', '#ff5a4d', -1), (.47, .64, .85, '#ff5a8a', '#ffffff', 1), (.9, .68, .8, '#ff7a2f', '#ffffff', -1)]:
        X *= w; Y *= h; u = 62 * Q * s; d.polygon([(X - k * u * .9, Y), (X - k * u * 1.75, Y - u * .62), (X - k * u * 1.45, Y), (X - k * u * 1.75, Y + u * .62)], fill=c, outline='#0d0d10', width=4 * Q); d.polygon([(X - k * u * .35, Y - u * .5), (X + k * u * .1, Y - u * 1.05), (X + k * u * .45, Y - u * .5)], fill=b, outline='#0d0d10', width=4 * Q); d.ellipse((X - u * 1.12, Y - u * .66, X + u * 1.12, Y + u * .66), fill=c, outline='#0d0d10', width=5 * Q)
        for j in (-.35, .15): d.arc((X + k * j * u - u * .3, Y - u * .5, X + k * j * u + u * .3, Y + u * .5), 290 if k > 0 else 110, 70 if k > 0 else 250, fill=b, width=9 * Q)
        ex = X + k * u * .68; d.ellipse((ex - 12 * Q * s, Y - u * .28 - 4 * Q, ex + 12 * Q * s, Y - u * .28 + 20 * Q * s), fill='#ffffff', outline='#0d0d10', width=3 * Q); d.ellipse((ex - 4 * Q * s, Y - u * .22, ex + 6 * Q * s, Y - u * .22 + 10 * Q * s), fill='#0d0d10')
    for _ in range(60): x, y, r = R.uniform(0, w), R.uniform(.08, .7) * h, R.uniform(3, 11) * Q; d.ellipse((x - r, y - r, x + r, y + r), outline='#dff8f4', width=2 * Q)
    tulisMural(A, 'JAGA CILIWUNG', w * .5, h * .17, 84 * Q, '#ffffff', '#0a3d7a'); A.putalpha(bingkaiMural(R, w, h)); return aus(A, R, 4)
def coretan(i):
    w, h = 512 * Q, 256 * Q; R = random.Random(40 + i); A = Image.new('RGBA', (w, h), (0, 0, 0, 0)); M = Image.new('L', (w, h)); d = ImageDraw.Draw(M); warna = ['#121216', '#c3271f', '#1d3f9e', '#e9e7df', '#1b7a43', '#121216', '#d9d6cc', '#a01a68'][i]; T = ['Rozz', 'KIDZ 77', 'Nekat', 'HALU', 'gaspol', 'Boy Kali', 'SAVE BUMI', 'Ndoro'][i]
    f = [(F + 'Supplemental/Brush Script.ttf', 0), (F + 'Supplemental/Chalkduster.ttf', 0), (F + 'Supplemental/SignPainter.ttc', 0), HITAM, (F + 'Supplemental/Brush Script.ttf', 0), (F + 'Supplemental/Bradley Hand Bold.ttf', 0), (F + 'Supplemental/Phosphate.ttc', 0), (F + 'Supplemental/SignPainter.ttc', 0)][i]; u = 190 * Q
    while font(f, u).getlength(T) > w * .84: u -= 4
    d.text((w / 2, h * .5), T, font=font(f, u), fill=255, anchor='mm', stroke_width=(2 if i not in (3, 6) else 0) * Q, stroke_fill=255); M = M.rotate(R.uniform(-7, 9), Image.BICUBIC); M = bulat(M, 2.4 * Q); d = ImageDraw.Draw(M)
    if i in (0, 2, 4, 7): P = [(w * (.12 + t / 24 * .76), h * (.8 + math.sin(t / 24 * 5 + i) * .035 - t / 24 * .06)) for t in range(25)]; d.line(P, fill=255, width=7 * Q, joint='curve')
    if i in (0, 5): X, Y = w * .5, h * .15; d.line([(X - 34 * Q, Y + 16 * Q), (X - 30 * Q, Y - 16 * Q), (X - 12 * Q, Y + 4 * Q), (X, Y - 24 * Q), (X + 12 * Q, Y + 4 * Q), (X + 30 * Q, Y - 16 * Q), (X + 34 * Q, Y + 16 * Q)], fill=255, width=6 * Q, joint='curve') # mahkota
    if i in (3, 6): isi(A, gemuk(M, 11 * Q), '#121216')
    semprot(A, gemuk(M, 3 * Q), warna, R, 1500, 13 * Q); isi(A, M.filter(ImageFilter.GaussianBlur(1.3 * Q)), warna); leleh(A, M, warna, R, 5); return aus(A, R, 6)
def karyaKe(i): return K[i]().resize((1024, 512), Image.LANCZOS) if i < 8 else coretan(i - 8).resize((512, 256), Image.LANCZOS)
K = [lambda: karya('JAKARTA', ['#ffe14a', '#ff7a2f', '#ff2e7e'], '#ffffff', '#5b1a8f', '#39c5e8', 1), lambda: karya('SANTUY', ['#c7f6ff', '#2fa8ff', '#1a3fd0'], '#ffffff', '#0b1a4a', '#ff8ac2', 2), lambda: karya('GASPOL', ['#f2ff6a', '#5fdc3a', '#0a8f4c'], '#101014', '#f4f4f0', '#ffb02e', 3), lambda: karya('NEKAT', ['#ffffff', '#c9ced6', '#7c838f'], '#e8262a', '#101014', '#2a2d34', 9), muralMonas, muralOndel, muralKali, lambda: karya('BETAWI', ['#ffd3ec', '#ff5fb0', '#8d2be0'], '#fff36b', '#1a0b3d', '#38e0b0', 12)]
if __name__ == '__main__':
    from multiprocessing import get_context
    A = Image.new('RGBA', (2048, 2560), (0, 0, 0, 0))
    with get_context('fork').Pool(6) as P:
        for i, g in enumerate(P.imap(karyaKe, range(16))): A.paste(g, (i % 2 * 1024, i // 2 * 512) if i < 8 else ((i - 8) % 4 * 512, 2048 + (i - 8) // 4 * 256))
    A.save(sys.argv[1], quality=70, alpha_quality=70, method=5)
