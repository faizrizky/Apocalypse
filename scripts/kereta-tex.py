# Tekstur badan kereta Jakarta (KRL seri 205, MRT, LRT Jabodebek), dilukis menurut foto acuan. 200 piksel = 1 meter, digambar dua kali lebih besar lalu diperkecil.
# <nama>.webp: warna, alpha 0 = kaca, 128 = bahan biasa, 150 = baja, 255 = cat mengilap (dibaca traffic.js). <nama>_n.webp: RG normal, B kekasaran (setengah ukuran).
# Pakai: python3 scripts/kereta-tex.py <folder keluaran>
import sys, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
out = sys.argv[1]; Q = 4; P = 100 * Q; W0, H0_ = 2048 * Q, 1024 * Q; HV = '/System/Library/Fonts/Helvetica.ttc'
font = lambda s, i=1: ImageFont.truetype(HV, int(s * Q), index=i)
SPEC = { # setengah panjang, pusat dan lebar pintu, jendela (pusat, lebar), y0 bawah dinding, y1 atas dinding
  'krl': dict(L=19.6, y0=.95, y1=3.4, doors=[-7.3, -2.43, 2.43, 7.3], dw=1.3, win=[(-9.0, .9), (-5.55, 1.0), (-4.2, 1.0), (-.68, 1.0), (.68, 1.0), (4.2, 1.0), (5.55, 1.0), (9.0, .9)], wy=(1.95, 2.85), dy=(1.02, 2.95), dwin=(1.9, 2.82)),
  'mrt': dict(L=19.6, y0=.92, y1=3.35, doors=[-7.1, -2.37, 2.37, 7.1], dw=1.4, win=[(-9.1, .55), (-4.74, 1.9), (0, 1.9), (4.74, 1.9), (9.1, .55)], wy=(1.75, 2.85), dy=(1.0, 3.0), dwin=(1.65, 2.82)),
  'lrt': dict(L=16.6, y0=.9, y1=3.25, doors=[-6.0, -2.0, 2.0, 6.0], dw=1.35, win=[(-7.55, .8), (-4, 1.5), (0, 1.5), (4, 1.5), (7.55, .8)], wy=(1.8, 2.85), dy=(.98, 2.98), dwin=(1.62, 2.85)),
}
GLASS = (14, 18, 21, 0); KARET = (15, 16, 17, 128); rs = np.random.RandomState(3)
class Lembar: # warna, tinggi (mm), kekasaran digambar bersamaan
    def __init__(s): s.im = Image.new('RGBA', (W0, H0_), (90, 92, 94, 128)); s.h = Image.new('F', (W0, H0_), 0.); s.r = Image.new('L', (W0, H0_), 170); s.pen()
    def pen(s): s.d, s.dh, s.dr = ImageDraw.Draw(s.im), ImageDraw.Draw(s.h), ImageDraw.Draw(s.r)
    def kotak(s, b, c=None, h=None, r=None, rad=0):
        b = [min(b[0], b[2]), min(b[1], b[3]), max(b[0], b[2]), max(b[1], b[3])]
        for d, v in ((s.d, c), (s.dh, h), (s.dr, r)):
            if v is not None: d.rounded_rectangle(b, rad, fill=v)
    def baja(s, b, base, k=2.2, alur=()): # baja tahan karat: gurat halus memanjang, belang lembut per lembar, tanpa kotak-kotak
        x0, y0, x1, y1 = map(int, b); h, w = y1 - y0, x1 - x0; g = rs.normal(0, 1, (h, 1)); halus = np.convolve(g[:, 0], np.ones(5) / 5, 'same')[:, None] * k
        lebar = np.array(Image.fromarray(rs.normal(0, 1, (4, 40)).astype('f')).resize((w, h), Image.BICUBIC)) * 3.2; gurat = np.array(Image.fromarray(rs.normal(0, 1, (h, w // 160 + 2)).astype('f')).resize((w, h), Image.BICUBIC)) * k * .9
        a = np.clip(np.array(base, 'f')[None, None] + (halus + lebar + gurat)[..., None], 0, 255); s.im.paste(Image.fromarray(np.dstack([a, np.full((h, w), 150.)]).astype('uint8')), (x0, y0)); s.r.paste(Image.fromarray(np.clip(92 + gurat * 3 + lebar * 2, 0, 255).astype('uint8')), (x0, y0))
        H = np.zeros((h, w), 'f'); yy = np.arange(h)[:, None]
        for y in alur: H += 5. * np.exp(-((yy - (y - y0)) / (.011 * P)) ** 2)
        s.h.paste(Image.fromarray(np.broadcast_to(H, (h, w)).copy()), (x0, y0)); s.pen()
def side(S, kind, row, head):
    s = SPEC[kind]; row *= Q; W = int(s['L'] * P); E = s['L'] / 2; Y = lambda y: int(row + (s['y1'] - y) * P); X = lambda z: int((z + E) * P); T, B = Y(s['y1']), Y(s['y0'])
    R = lambda z0, y0, z1, y1, c, r=70, h=None: S.kotak([X(z0), Y(y1), X(z1) - 1, Y(y0) - 1], c, h, r)
    if kind == 'krl':
        S.baja((0, T, W, B), (152, 155, 158), alur=[Y(v) for v in (1.06, 1.13, 1.2, 1.27, 1.34, 2.98, 3.05, 3.12)])
        R(-E, 3.2, E, 3.33, (170, 20, 27, 255)); R(-E, 1.5, E, 1.55, (226, 226, 224, 255)); R(-E, 1.57, E, 1.74, (178, 20, 28, 255)); R(-E, 1.76, E, 1.81, (226, 226, 224, 255))
        for z in np.arange(-E + 1.4, E, 2.45): S.kotak([X(z), T, X(z) + 3, B], (112, 114, 117, 150), -3., 140) # sambungan lembar
    if kind == 'mrt':
        S.baja((0, T, W, B), (190, 192, 194), 1.6); R(-E, 1.4, E, 1.54, (30, 78, 176, 255)); R(-E, 1.34, E, 1.39, (74, 180, 220, 255)); R(-E, .92, E, 1.0, (112, 114, 117, 128), 170)
        for z in np.arange(-E + .02, E, .98): S.kotak([X(z), T, X(z) + 4, B], (142, 144, 147, 150), -4., 150)
        for y in (1.02, 3.2): S.kotak([0, Y(y), W, Y(y) + 3], (150, 152, 154, 150), -3.)
    if kind == 'lrt':
        S.kotak([0, T, W, B], (224, 224, 221, 255), 0., 66); R(-E, 3.0, E, 3.25, (176, 22, 29, 255)); R(-E, 1.62, E, 3.0, (25, 27, 31, 255), 50); R(-E, .9, E, 1.42, (178, 22, 30, 255)); R(-E, .9, E, .97, (66, 68, 70, 128), 180)
        for z in np.arange(-E + .9, E, 1.98): S.kotak([X(z), T, X(z) + 3, B], (60, 20, 22, 200), -3.)
    def titik(z, y0, y1): # deret titik las
        for y in np.arange(y0, y1, .11): S.kotak([X(z) - 4, Y(y) - 4, X(z) + 4, Y(y) + 4], None, 1.6, 120, 4)
    def pane(z0, y0, z1, y1, frame, r=.07, sekat=False): # bingkai timbul, karet hitam, kaca
        t = .045; S.kotak([X(z0 - t), Y(y1 + t), X(z1 + t), Y(y0 - t)], frame, 7., 90, int((r + t) * P)); S.kotak([X(z0 - .014), Y(y1 + .014), X(z1 + .014), Y(y0 - .014)], KARET, 2., 215, int(r * P)); S.kotak([X(z0), Y(y1), X(z1), Y(y0)], GLASS, 0., 12, int(r * P * .9))
        if sekat: S.kotak([X(z0), Y(2.57), X(z1), Y(2.53)], frame, 6., 90)
    for z, w in s['win']:
        if head and z > E - 2.2: continue
        pane(z - w / 2, s['wy'][0], z + w / 2, s['wy'][1], (54, 56, 59, 128) if kind != 'krl' else (134, 137, 140, 150), .07, w > .8 and kind == 'krl')
        if kind != 'lrt': titik(z - w / 2 - .09, 1.95, 2.85); titik(z + w / 2 + .09, 1.95, 2.85)
    for i, z in enumerate(s['doors']):
        w = s['dw'] / 2; y0, y1 = s['dy']; S.kotak([X(z - w) - 14, Y(y1) - 14, X(z + w) + 14, Y(y0) + 10], KARET, -6., 220, 10); body = {'krl': (170, 173, 176), 'mrt': (200, 202, 204), 'lrt': (230, 230, 227)}[kind]
        if kind == 'lrt': S.kotak([X(z - w), Y(y1), X(z + w), Y(y0)], (*body, 255), 0., 66)
        else: S.baja((X(z - w), Y(y1), X(z + w), Y(y0)), body, 1.4)
        if kind == 'krl': R(z - w, 1.57, z + w, 1.74, (178, 20, 28, 255))
        if kind == 'mrt': R(z - w, 1.4, z + w, 1.54, (30, 78, 176, 255)); R(z - w, 1.34, z + w, 1.39, (74, 180, 220, 255))
        if kind == 'lrt': R(z - w, .98, z + w, 1.42, (178, 22, 30, 255))
        for g in (-1, 1):
            c = z + g * w / 2; q = w * .33; pane(c - q, s['dwin'][0], c + q, s['dwin'][1], (48, 50, 53, 128), .11)
            S.kotak([X(z + g * .055) - 9, Y(1.5), X(z + g * .055) + 9, Y(1.26)], (60, 62, 64, 150), -5., 80, 9) # tarikan pintu
            u = -.05 if kind == 'mrt' else 0; S.kotak([X(c) - 34, Y(1.36 + u), X(c) + 34, Y(1.19 + u)], (226, 178, 26, 128), .6, 150, 5); S.d.polygon([(X(c), Y(1.345 + u)), (X(c) - 26, Y(1.225 + u)), (X(c) + 26, Y(1.225 + u))], fill=(20, 20, 20, 128)); S.d.text((X(c), Y(1.262 + u)), '!', font=font(9), fill=(226, 178, 26, 128), anchor='mm') # awas tangan terjepit
        S.kotak([X(z) - 9, Y(y1), X(z) + 9, Y(y0)], KARET, -4., 225); S.kotak([X(z) - 1, Y(y1), X(z) + 1, Y(y0)], (4, 4, 4, 128), -9.)
        R(z - w, y0, z + w, y0 + .045, (196, 160, 24, 128), 160, 2.); S.kotak([X(z) - 26, Y(y1 + .1), X(z) + 26, Y(y1 + .06)], (200, 96, 20, 128), 3., 60, 6) # lampu pintu
        S.d.text((X(z + w + .17), Y(1.86 if kind == 'krl' else 3.08)), str(i + 1), font=font(8), fill=(30, 32, 34, 128), anchor='mm')
    if head: # pintu masinis dan jendela samping kabin
        z = E - 1.25; S.kotak([X(z - .37) - 6, Y(2.96) - 6, X(z + .37) + 6, Y(1.0) + 6], KARET, -5., 220, 8)
        if kind == 'lrt': R(z - .37, 1.0, z + .37, 2.96, (224, 224, 221, 255)); R(z - .37, 1.0, z + .37, 1.42, (178, 22, 30, 255))
        else: S.baja((X(z - .37), Y(2.96), X(z + .37), Y(1.0)), (172, 175, 178) if kind == 'krl' else (198, 200, 202), 1.4)
        pane(z - .22, 1.95, z + .22, 2.75, (48, 50, 53, 128)); pane(E - .62, 1.95, E - .3, 2.75, (48, 50, 53, 128)); S.kotak([X(z + .29) - 8, Y(1.62), X(z + .29) + 8, Y(1.4)], (70, 72, 74, 150), 6., 70, 8); S.kotak([X(z - .5) - 7, Y(2.7), X(z - .5) + 7, Y(1.2)], (150, 152, 154, 150), 9., 70, 7)
    t = {'krl': 'KAI Commuter', 'mrt': 'MRT JAKARTA', 'lrt': 'LRT Jabodebek'}[kind]; f = font(20); z = 1.02 if kind == 'krl' else 0; yy = {'krl': 1.42, 'mrt': 1.28, 'lrt': 1.32}[kind]; S.d.text((X(z) - f.getlength(t) / 2, Y(yy)), t, font=f, fill={'krl': (170, 20, 27, 255), 'mrt': (24, 50, 130, 255), 'lrt': (240, 240, 238, 255)}[kind])
    for z0, tx in ((-E + 1.05, {'krl': 'K1 1 10 41', 'mrt': 'K1 1 18 19', 'lrt': 'K1 1 19 07'}[kind]), (E - 3.4, 'AC')): S.d.text((X(z0), Y(1.07 if kind != 'lrt' else 1.1)), tx, font=font(7), fill=(24, 25, 27, 128) if kind != 'lrt' else (235, 235, 233, 128), anchor='mm')
def front(S, kind, x0, y0): # 3,2 x 4,0 m, proyeksi datar dari depan; y dunia 0,4..4,4
    x0 *= Q; y0 *= Q; d = S.d; X = lambda x: x0 + int((x + 1.6) * P); Y = lambda y: y0 + int((4.4 - y) * P); R = lambda a, b, c, e, f, r=0, h=None, k=70: S.kotak([X(a), Y(e), X(c), Y(b)], f, h, k, r * Q); led = (255, 92, 30, 128); poli = lambda p, f, k=60: (S.d.polygon([(X(a), Y(b)) for a, b in p], fill=f), S.dr.polygon([(X(a), Y(b)) for a, b in p], fill=k))
    def lamp(x, y, r, c): r *= Q; S.kotak([X(x) - r - 16, Y(y) - r - 16, X(x) + r + 16, Y(y) + r + 16], (52, 54, 57, 150), 8., 60, r + 16); S.kotak([X(x) - r, Y(y) - r, X(x) + r, Y(y) + r], c, 2., 20, r); q = int(r * .35); S.kotak([X(x) - q - r // 3, Y(y) - q - r // 3, X(x) - r // 3 + q, Y(y) - r // 3 + q], tuple(min(255, v + 22) for v in c[:3]) + (128,), None, 20, q)
    def kaca(a, b, c, e, r): S.kotak([X(a) - 14, Y(e) - 14, X(c) + 14, Y(b) + 14], KARET, 3., 215, r * Q + 14); R(a, b, c, e, GLASS, r, 0., 12)
    def wiper(x, y, x1, y1): S.d.line([X(x), Y(y), X(x1), Y(y1)], fill=(10, 10, 11, 128), width=10); S.d.line([X(x1) - 40, Y(y1) + 60, X(x1) + 24, Y(y1) - 90], fill=(10, 10, 11, 128), width=8)
    if kind == 'krl':
        S.baja((X(-1.6), Y(4.4), X(1.6), Y(.4)), (150, 153, 156), 1.6); R(-1.6, .4, 1.6, 1.02, (172, 20, 27, 255)); R(-1.36, 2.0, 1.36, 3.42, (28, 30, 34, 255), 16, 4., 50); R(-1.6, 1.58, 1.6, 1.95, (178, 20, 28, 255)); R(-1.6, 1.5, 1.6, 1.56, (228, 228, 226, 255)); R(-1.6, 1.96, 1.6, 2.0, (228, 228, 226, 255))
        kaca(-1.24, 2.36, -.42, 3.3, 10); kaca(-.32, 2.36, 1.24, 3.3, 10); d.text((X(-1.15), Y(3.24)), '1 0 8', font=font(18), fill=led); d.text((X(.02), Y(3.24)), 'BOGOR', font=font(18), fill=led); d.text((X(0), Y(1.8)), 'KAI', font=font(27), fill=(245, 245, 243, 255), anchor='mm'); d.text((X(0), Y(1.64)), 'Commuter', font=font(11), fill=(245, 245, 243, 255), anchor='mm')
        for s in (-1, 1): lamp(s * 1.05, 1.77, 11, (255, 250, 232, 128)); lamp(s * 1.05, 1.34, 7, (150, 12, 12, 128))
        wiper(-.9, 2.38, -.7, 2.9); wiper(.2, 2.38, .5, 2.9); R(-.75, .62, .75, .96, (20, 21, 22, 128), 4, -4., 200); S.kotak([X(-.37) - 3, Y(3.42), X(-.37) + 3, Y(1.0)], KARET, -4.)
    if kind == 'mrt':
        R(-1.6, .4, 1.6, 4.4, (196, 194, 190, 255), 0, 0., 60); poli([(-1.3, 3.75), (1.3, 3.75), (1.36, 2.2), (1.05, .55), (-1.05, .55), (-1.36, 2.2)], (22, 24, 34, 255), 45)
        pts = [(x, 1.78 + .42 * (x / 1.36) ** 2) for x in np.linspace(-1.36, 1.36, 60)]; poli(pts + [(1.05, .55), (-1.05, .55)], (24, 32, 122, 255), 50); S.d.line([(X(a), Y(b)) for a, b in pts], fill=(48, 196, 214, 255), width=26, joint='curve')
        kaca(-1.12, 2.3, .12, 3.02, 8); kaca(.26, 2.28, .86, 3.02, 8); kaca(.95, 2.3, 1.16, 3.02, 5); R(-.42, 3.2, .42, 3.5, (12, 12, 13, 128), 5, None, 40); d.text((X(0), Y(3.42)), '0518', font=font(10), fill=(255, 60, 40, 128), anchor='mm'); d.text((X(0), Y(3.28)), 'BUNDARAN HI', font=font(9), fill=(255, 60, 40, 128), anchor='mm')
        for s in (-1, 1): lamp(s * .78, 3.35, 9, (255, 250, 235, 128)); lamp(s * 1.03, 3.35, 9, (235, 236, 232, 128)); lamp(s * 1.2, 2.06, 4, (150, 14, 12, 128))
        S.kotak([X(.19) - 3, Y(3.1), X(.19) + 3, Y(.95)], KARET, -4.); wiper(-.9, 2.32, -.45, 2.62); d.text((X(.44), Y(2.06)), 'mrt', font=font(26), fill=(238, 240, 242, 128), anchor='mm'); R(-.62, .62, .62, 1.12, (14, 15, 16, 128), 14, -8., 210); R(-.2, .76, .2, .98, (120, 122, 124, 150), 3, 6., 90)
    if kind == 'lrt':
        R(-1.6, .4, 1.6, 4.4, (178, 22, 30, 255), 0, 0., 60); poli([(-1.12, 3.8), (1.12, 3.8), (1.24, 2.1), (.9, 1.2), (-.9, 1.2), (-1.24, 2.1)], (24, 26, 30, 255), 45); S.d.line([(X(x), Y(1.18 + .32 * (x / 1.5) ** 2)) for x in np.linspace(-1.5, 1.5, 60)], fill=(230, 230, 228, 255), width=64, joint='curve'); R(-.6, .5, .6, 1.02, (16, 17, 18, 128), 8, -6., 210)
        poli([(-1.0, 3.32), (1.0, 3.32), (.92, 2.3), (.5, 2.14), (-.5, 2.14), (-.92, 2.3)], GLASS, 12); d.text((X(0), Y(1.86)), 'KAI', font=font(28), fill=(240, 240, 240, 128), anchor='mm'); wiper(-.62, 2.2, -.2, 2.8)
        for s in (-1, 1): lamp(s * .98, 3.55, 9, (240, 240, 235, 128)); lamp(s * .18, 3.62, 8, (240, 240, 235, 128)); poli([(s * .82, 2.02), (s * 1.18, 2.28), (s * 1.16, 1.78), (s * .92, 1.62)], (186, 26, 32, 255)); lamp(s * 1.03, 2.0, 8, (255, 250, 235, 128)); lamp(s * 1.03, 1.82, 7, (240, 238, 225, 128))
for kind in SPEC:
    S = Lembar(); q4 = lambda *b: [v * Q for v in b]; roof = {'krl': (112, 114, 116), 'mrt': (134, 136, 138), 'lrt': (122, 124, 126)}[kind]; bagi = lambda a, b, n: [a * Q + (b - a) * Q * (i + .5) / n for i in range(n)]
    S.baja(q4(330, 516, 1330, 816), roof, 2.5, bagi(516, 816, 26)); S.baja(q4(330, 820, 830, 1020), (36, 37, 39), 2.5, bagi(820, 1020, 7)); S.baja(q4(834, 820, 1330, 1020), (126, 128, 130), 2.5, bagi(820, 1020, 22))
    for x in range(330, 1330, 98): S.kotak(q4(x, 516, x + 1.2, 816), (*[int(v * .7) for v in roof], 128), -4., 200)
    for b, c, r in ((q4(1340, 516, 1540, 716), (22, 23, 24, 128), 220), (q4(1340, 720, 1540, 920), (116, 88, 66, 128), 225), (q4(1550, 516, 1750, 716), (170, 20, 27, 255) if kind != 'mrt' else (24, 32, 122, 255), 66)): S.kotak(b, c, 0., r)
    for i in range(1360, 1540, 26): S.kotak(q4(i, 516, i + 8, 716), (12, 13, 14, 128), -9.) # lipatan karet antargerbong
    side(S, kind, 4, False); side(S, kind, 260, True); front(S, kind, 4, 516)
    kecil = lambda im, n: np.array(im.reduce(n)).astype('f'); a = np.array(S.im.resize((W0 // 2, H0_ // 2), Image.BOX)).astype('f'); rough = kecil(S.r, 2); H = np.array(S.h.resize((W0 // 2, H0_ // 2), Image.BOX)); tinggi = 256 * 2; p = P // 2
    # kaca tidak ikut dihaluskan ke bahan sebelahnya: kode alfa dari titik tengah
    al = np.array(S.im.getchannel('A').resize((W0 // 2, H0_ // 2), Image.NEAREST)); a[..., 3] = al
    s = SPEC[kind]; hh = (s['y1'] - s['y0']) * p; W = int(s['L'] * p)
    for r in (8, 520): # kotor: debu rem cokelat di bawah, lelehan hujan di bawah jendela dan talang, gelap di celah
        n = min(tinggi, int(hh) + 8); yy = np.arange(n)[:, None] / hh; b = a[r:r + n, :W, :3]; bawah = np.clip((yy - .66) / .34, 0, 1) ** 2.2 * .34; kolom = np.array(Image.fromarray(rs.rand(1, W // 14).astype('f')).resize((W, 1), Image.BICUBIC)); leleh = np.clip(kolom - .62, 0, 1) * 1.1 * np.clip((yy - .08) * 3, 0, 1) * (.35 + .65 * np.clip((yy - .55) * 4, 0, 1)); bercak = np.array(Image.fromarray(rs.rand(10, W // 40).astype('f')).resize((W, n), Image.BICUBIC)) - .5
        k = np.clip(bawah * (1 + bercak) + leleh * .28, 0, .55)[..., None] * (a[r:r + n, :W, 3:4] > 20); a[r:r + n, :W, :3] = b * (1 - k) + np.array([74, 62, 51]) * k; rough[r:r + n, :W] = np.clip(rough[r:r + n, :W] + k[..., 0] * 200, 0, 235)
    hl = np.array(Image.fromarray(np.clip(H * 8 + 128, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(7))).astype('f'); celah = np.clip((hl - 128 - H * 8) / 90, 0, .55)[..., None]; a[..., :3] *= np.where(a[..., 3:4] > 20, 1 - celah, 1)
    gx = np.gradient(H, axis=1); gy = np.gradient(H, axis=0); k = .28; nrm = np.dstack([-gx * k, gy * k, np.ones_like(H)]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    Image.fromarray(np.clip(a, 0, 255).astype('uint8'), 'RGBA').save(f'{out}/{kind}.webp', quality=86, method=6, exact=True); D = np.dstack([(nrm[..., 0] * .5 + .5) * 255, (nrm[..., 1] * .5 + .5) * 255, rough]).astype('uint8'); Image.fromarray(D, 'RGB').reduce(2).save(f'{out}/{kind}_n.webp', quality=88, method=6); print(kind, flush=True)
    if len(sys.argv) > 2: Image.fromarray(np.clip(a[..., :3], 0, 255).astype('uint8')).save(f'{sys.argv[2]}/{kind}.cek.png'); Image.fromarray(D, 'RGB').save(f'{sys.argv[2]}/{kind}_n.cek.png')
