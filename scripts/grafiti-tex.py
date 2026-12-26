# Atlas grafiti untuk kota/grafiti.js: 8 karya besar (1024 x 512, 2 kolom x 4 baris) dan 8 coretan cepat (512 x 256, 4 kolom x 2 baris). Semua digambar sendiri.
# pakai: python3 scripts/grafiti-tex.py assets/city/tex/grafiti.webp
import sys, math, random
import numpy as np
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
# ---- gaya jalanan Jakarta (Street View Kebon Jeruk II, Sukarjo Wiryopranoto, KS Tubun, Jembatan Tiga; hanya dilihat): huruf gelembung satu warna yang tidak rata dengan garis tepi goyang, dan coretan tangan tipis
def derau(w, h, sel, R): g = np.random.default_rng(R.randint(0, 1 << 30)).random((max(2, h // sel + 2), max(2, w // sel + 2))); return np.asarray(Image.fromarray((g * 255).astype('uint8')).resize((w, h), Image.BICUBIC), 'f') / 255
def goyang(M, R, kuat, sel): # garis tangan tidak pernah lurus: titik digeser derau halus
    w, h = M.size; a = np.asarray(M); X, Y = np.meshgrid(np.arange(w), np.arange(h)); dx, dy = ((derau(w, h, sel, R) - .5) * 2 * kuat for _ in 'xy'); return Image.fromarray(a[np.clip(Y + dy, 0, h - 1).astype(int), np.clip(X + dx, 0, w - 1).astype(int)])
def lapis(A, m, warna, k=1): L = Image.new('RGBA', A.size, warna); L.putalpha(Image.fromarray(np.clip(np.asarray(m, 'f') * 255 * k, 0, 255).astype('uint8'))); A.alpha_composite(L) # bukan isi(): cat setengah tembus tidak boleh menghitam
def pudar(A, R, bawah, warna=.82): # matahari dan hujan: alfa turun tidak merata, bopeng tembok, warna mengusam
    w, h = A.size; a = np.asarray(A, 'f').copy(); n = derau(w, h, 150 * Q, R) * .6 + derau(w, h, 34 * Q, R) * .4; bopeng = np.clip((derau(w, h, 5 * Q, R) + derau(w, h, 16 * Q, R) * .7 - .4) * 9, 0, 1); a[..., 3] *= (bawah + (1 - bawah) * np.clip(n * 1.5 - .1, 0, 1)) * bopeng
    abu = a[..., :3].mean(-1, keepdims=True); a[..., :3] = abu + (a[..., :3] - abu) * warna; return Image.fromarray(a.clip(0, 255).astype('uint8'))
def lempar(teks, cat, garis, benih, kosong=0):
    w, h = 1024 * Q, 512 * Q; R = random.Random(benih); A = Image.new('RGBA', (w, h), (0, 0, 0, 0)); n = len(teks); lb = w * .84 / n; G = np.zeros((h, w), 'f'); C = np.zeros((h, w), 'f')
    for i in reversed(range(n)): # huruf kiri menutupi garis huruf kanannya
        L = Image.new('L', (w, h)); f = font(HITAM, round(h * .74)); l = f.getlength(teks[i]); t = Image.new('L', (h, h)); ImageDraw.Draw(t).text((h / 2, h / 2), teks[i], font=f, fill=255, anchor='mm'); sx = lb * R.uniform(1.12, 1.3) / l
        t = t.resize((round(h * sx), round(h * R.uniform(1.0, 1.22))), Image.BICUBIC).rotate(R.uniform(-13, 13), Image.BICUBIC, expand=True); L.paste(t, (round(w * .08 + lb * (i + .5) - t.width / 2), round(h * R.uniform(.47, .54) - t.height / 2)))
        L = goyang(gemuk(bulat(L, 15 * Q), 15 * Q), R, 15 * Q, 90 * Q); b = np.asarray(L.filter(ImageFilter.GaussianBlur(7 * Q)), 'f') / 255; dalam = np.clip((b - .5) * 12 + .5, 0, 1); tb = .15 + .22 * derau(w, h, 60 * Q, R)
        G = G * (1 - dalam); C = np.maximum(C, dalam); G = np.maximum(G, np.clip((tb - np.abs(b - .47)) * 9, 0, 1))
        if R.random() < .7: # sapuan pendek di dalam huruf
            d = Image.new('L', (w, h)); X, Y = w * .08 + lb * (i + R.uniform(.25, .6)), h * R.uniform(.28, .45); ImageDraw.Draw(d).line([(X, Y), (X + R.uniform(-8, 20) * Q, Y + R.uniform(30, 80) * Q)], fill=255, width=6 * Q); G = np.maximum(G, np.asarray(d.filter(ImageFilter.GaussianBlur(2 * Q)), 'f') / 255 * dalam * .8)
    if kosong < 1: # cat isi disapu cepat: bergaris miring, sering meleset dari tepinya
        X, Y = np.meshgrid(np.arange(w), np.arange(h)); u = (X * .9 + Y * .44 + derau(w, h, 200 * Q, R) * 60 * Q) / (15 * Q); s = np.interp(u, np.arange(400), np.random.default_rng(benih).random(400)); m = np.asarray(goyang(Image.fromarray((C * 255).astype('uint8')), R, 13 * Q, 46 * Q).filter(ImageFilter.GaussianBlur(4 * Q)), 'f') / 255; lapis(A, m * np.clip(s * 1.5 + .45 - kosong, .1, .95), cat)
    M = Image.fromarray((G * 255).astype('uint8')); semprot(A, M, garis, R, 1600, 13 * Q); lapis(A, G * (.8 + .2 * derau(w, h, 30 * Q, R)), garis); leleh(A, M, garis, R, 4); return pudar(A, R, .5)
# huruf coretan: garis pena dalam kotak 1 x 1, y ke bawah
PENA = {'A': [[(0, 1.05), (.45, 0), (.85, 1.05)], [(.1, .65), (.95, .55)]], 'B': [[(.12, -.05), (.1, 1), (.12, .05), (.7, .2), (.18, .48), (.85, .75), (.05, 1.02)]], 'E': [[(.85, 0), (.2, .08), (.15, .45), (.7, .42), (.18, .5), (.1, .95), (.9, .9)]], 'H': [[(.12, -.05), (.08, 1.05)], [(.05, .55), (.85, .42)], [(.85, -.1), (.75, 1.1)]],
        'K': [[(.15, -.08), (.1, 1.08)], [(.9, -.05), (.12, .55), (.95, 1.1)]], 'N': [[(.02, 1.08), (.14, 0), (.72, 1), (.92, -.18)]], 'O': [[(.6, .02), (.08, .3), (.15, .9), (.7, .95), (.85, .4), (.45, -.02), (.3, .1)]], 'R': [[(.05, 1.08), (.14, 0), (.8, .18), (.2, .52), (1.0, 1.15)]], 'P': [[(.05, 1.1), (.14, 0), (.85, .16), (.8, .42), (.12, .55)]], 'S': [[(.95, .02), (.35, 0), (.12, .32), (.8, .6), (.6, 1.02), (-.05, .92)]],
        'T': [[(-.08, .1), (1.05, -.05)], [(.52, 0), (.4, 1.12)]], 'U': [[(.1, 0), (.08, .8), (.45, 1.02), (.8, .7), (.88, -.05)]], 'Z': [[(0, .08), (.95, 0), (.02, .98), (1.08, .88)]], '3': [[(.1, .02), (.8, .1), (.35, .42), (.85, .75), (.05, 1.05)]], '2': [[(.05, .2), (.6, -.02), (.75, .4), (.02, 1), (1, .92)]], '7': [[(0, .05), (.9, 0), (.3, 1.1)]], '*': [[(.5, .1), (.5, .7)], [(.2, .25), (.8, .55)], [(.8, .22), (.2, .58)]]}
def halus(P, n=14): # Catmull-Rom
    P = [P[0], *P, P[-1]]; o = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]): o += [tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)) for t in (i / n for i in range(n))]
    return o + [P[-1]]
def tulisan(d, teks, x, y, u, R, tebal, miring): # satu tarikan per huruf, lebar cat berubah menurut laju tangan
    lj = u * R.uniform(.62, .8)
    for c in teks:
        if c == ' ': x += lj * .5; continue
        b, dy = R.uniform(.85, 1.25), R.uniform(-.08, .08) * u
        for G in PENA[c]:
            P = halus([(x + (px + R.uniform(-.05, .05)) * lj * .95 + (1 - py) * miring * u, y + dy + (py + R.uniform(-.05, .05)) * u * b) for px, py in G]); f = R.uniform(0, 6)
            for i, (a, q) in enumerate(zip(P, P[1:])): d.line((*a, *q), fill=255, width=max(2, round(tebal * (.75 + .35 * math.sin(f + i * .16))))); r = tebal * .36; d.ellipse((q[0] - r, q[1] - r, q[0] + r, q[1] + r), fill=255)
        x += lj * R.uniform(.92, 1.12)
    return x
def cat(A, M, warna, R, lelehan): M = goyang(M, R, 4 * Q, 40 * Q).filter(ImageFilter.GaussianBlur(1.6 * Q)); semprot(A, M, warna, R, 1100, 9 * Q); lapis(A, np.asarray(M, 'f') / 255, warna); leleh(A, M, warna, R, lelehan)
def coretan(i):
    w, h = 512 * Q, 256 * Q; R = random.Random(90 + i); A = Image.new('RGBA', (w, h), (0, 0, 0, 0)); M = Image.new('L', (w, h)); d = ImageDraw.Draw(M); T = ['SRP', 'BEK*', '3223 HBA', 'OKTZ', 'NSK 77', 'REZT', 'TUBE', 'KOZ'][i]; u = min(h * .56, w * .8 / len(T) / .74)
    x1 = tulisan(d, T, w * .08, h * .5 - u * .55, u, R, R.uniform(8, 13) * Q, R.uniform(.05, .3)); y = h * .5 + u * .62
    if i in (0, 3, 6): d.line(halus([(w * .1, y), (x1 * .6, y - 6 * Q), (x1 + 20 * Q, y - 22 * Q), (x1 * .5, y + 16 * Q)]), fill=255, width=6 * Q)
    if i in (1, 5): X = x1 + 14 * Q; d.line(halus([(w * .12, y + 6 * Q), (X, y - 4 * Q)]), fill=255, width=7 * Q); d.line([(X - 26 * Q, y - 24 * Q), (X, y - 4 * Q), (X - 22 * Q, y + 18 * Q)], fill=255, width=7 * Q)
    cat(A, M, ['#1f3f93', '#16161a', '#16161a', '#16161a', '#8f2a20', '#16161a', '#27408c', '#d5d6d3'][i], R, 3); return pudar(A, R, .62)
def tumpuk(): # tembok yang sudah berkali-kali dicoret: banyak tangan, banyak warna, yang lama sudah pudar
    w, h = 1024 * Q, 512 * Q; R = random.Random(7); A = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for j, (T, warna) in enumerate([('BEN', '#8b8d8c'), ('KZ 3', '#5d6f9e'), ('TRS', '#9a4a40'), ('OKS', '#24489c'), ('NUZ', '#1a1a1e'), ('RAT 7', '#1a1a1e'), ('SB', '#1f3f93'), ('HEK*', '#1a1a1e'), ('Z2', '#a3271e'), ('TOK', '#1a1a1e')]):
        M = Image.new('L', (w, h)); u = h * R.uniform(.2, .44); tulisan(ImageDraw.Draw(M), T, w * R.uniform(.02, .9 - .19 * len(T)), h * R.uniform(.04, .92) - u * .5 if j else h * .3, u, R, R.uniform(6, 12) * Q, R.uniform(0, .3)); B = Image.new('RGBA', (w, h), (0, 0, 0, 0)); cat(B, M, warna, R, 2); A.alpha_composite(pudar(B, R, .3 + j * .06))
    return A
K = [lambda: lempar('SRPK', '#dcdeda', '#15151a', 1), lambda: lempar('TUZ', '#86aed0', '#1c2f66', 2, .55), lambda: lempar('OKEB', '#b7bcc0', '#101014', 3, .1), lambda: lempar('NSKR', '#ffffff', '#141418', 4, 1), lambda: pudar(muralMonas(), random.Random(14), .62, .74), lambda: pudar(muralOndel(), random.Random(15), .62, .74), lambda: pudar(muralKali(), random.Random(16), .62, .74), tumpuk]
def karyaKe(i): return K[i]().resize((1024, 512), Image.LANCZOS) if i < 8 else coretan(i - 8).resize((512, 256), Image.LANCZOS)
if __name__ == '__main__':
    from multiprocessing import get_context
    A = Image.new('RGBA', (2048, 2560), (0, 0, 0, 0))
    with get_context('fork').Pool(6) as P:
        for i, g in enumerate(P.imap(karyaKe, range(16))): A.paste(g, (i % 2 * 1024, i // 2 * 512) if i < 8 else ((i - 8) % 4 * 512, 2048 + (i - 8) // 4 * 256))
    A.save(sys.argv[1], quality=55, alpha_quality=60, method=6)
