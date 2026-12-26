# Gambar iklan untuk kota/reklame.js: 8 tema x 3 bentuk (melintang 2:1, tegak 1:2, spanduk 8:1). Merek dan nomor teleponnya rekaan; fotonya diambil dari game ini sendiri.
# pakai: python3 scripts/reklame-tex.py <folder foto png> assets/city/tex
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
FOTO, OUT = sys.argv[1:3]
F = '/System/Library/Fonts/'
def huruf(nama, uk): f, i = {'tebal': ('Avenir Next.ttc', 0), 'sedang': ('Avenir Next.ttc', 2), 'hitam': ('Avenir Next.ttc', 8), 'padat': ('Supplemental/DIN Condensed Bold.ttf', 0), 'serif': ('NewYork.ttf', 0)}[nama]; return ImageFont.truetype(F + f, uk, index=i)
def foto(n, w, h, cx=.5, cy=.5, z=1.): # potongan foto berpusat di (cx, cy), diperbesar z
    a = Image.open(f'{FOTO}/{n}.png').convert('RGB'); W, H = a.size; s = max(w / W, h / H) * z; cw, ch = w / s, h / s
    x, y = min(max(cx * W - cw / 2, 0), W - cw), min(max(cy * H - ch / 2, 0), H - ch); a = a.crop((round(x), round(y), round(x + cw), round(y + ch))).resize((w, h), Image.LANCZOS)
    return ImageEnhance.Contrast(ImageEnhance.Color(a).enhance(1.22)).enhance(1.08)
def teduh(a, warna, sisi, kuat=.92, panjang=.7): # gradasi warna dari satu sisi supaya tulisannya terbaca
    w, h = a.size; g = Image.linear_gradient('L') # 0 di atas, 255 di bawah
    g = {'bawah': g, 'atas': g.rotate(180), 'kiri': g.rotate(-90, expand=True), 'kanan': g.rotate(90, expand=True)}[sisi].resize((w, h)).point(lambda v: int(max(0, (v / 255 - (1 - panjang)) / panjang) ** 1.1 * 255 * kuat)); a.paste(Image.new('RGB', (w, h), warna), (0, 0), g); return a
def tulis(d, xy, t, nama, uk, warna='#fff', lebar=None, jangkar='ls', jarak=1.04): # turun baris di \n; mengecil bila melebihi lebar
    for b in t.split('\n'):
        k = uk
        while lebar and d.textlength(b, font=huruf(nama, k)) > lebar and k > 8: k -= 1
        d.text(xy, b, font=huruf(nama, k), fill=warna, anchor=jangkar); xy = (xy[0], xy[1] + uk * jarak)
def tombol(d, x, y, t, uk, dasar, warna): f = huruf('tebal', uk); w = d.textlength(t, font=f); d.rounded_rectangle((x, y, x + w + uk * 1.5, y + uk * 1.9), uk * .95, fill=dasar); d.text((x + uk * .75, y + uk * .95), t, font=f, fill=warna, anchor='lm')
def cangkir(a, x, y, s): # segelas kopi: tubuh kertas, tutup, selongsong, uap
    w, h = a.size; q = 3; L = Image.new('RGBA', (w * q, h * q)); d = ImageDraw.Draw(L); P = lambda *p: [(round((x + u * s) * q), round((y + v * s) * q)) for u, v in p]
    d.ellipse([*P((-.62, .92))[0], *P((.62, 1.12))[0]], fill=(40, 16, 6, 110))
    d.polygon(P((-.42, -.7), (.42, -.7), (.31, 1), (-.31, 1)), fill='#f7efe2'); d.polygon(P((.1, -.7), (.42, -.7), (.31, 1), (.12, 1)), fill='#e6d9c4'); d.polygon(P((-.385, -.2), (.385, -.2), (.335, .55), (-.335, .55)), fill='#7a4423'); d.polygon(P((.12, -.2), (.385, -.2), (.335, .55), (.13, .55)), fill='#65361a')
    d.rounded_rectangle([*P((-.47, -.84))[0], *P((.47, -.68))[0]], .04 * s * q, fill='#2b1a12'); d.rounded_rectangle([*P((-.4, -.95))[0], *P((.4, -.82))[0]], .04 * s * q, fill='#3a251a'); c = P((0, .17))[0]; r = .17 * s * q; d.pieslice((c[0] - r, c[1] - r, c[0] + r, c[1] + r), 180, 360, fill='#f0b45a')
    U = Image.new('RGBA', L.size); u = ImageDraw.Draw(U)
    for k in (-.18, .05, .25): u.line(P(*[(k + .07 * __import__('math').sin(t * 5 + k * 9), -1.05 - t * .8) for t in [i / 20 for i in range(21)]]), fill=(255, 255, 255, 120), width=round(.06 * s * q))
    L = Image.alpha_composite(U.filter(ImageFilter.GaussianBlur(.03 * s * q)), L); a.paste(L.resize((w, h), Image.LANCZOS), (0, 0), L.resize((w, h), Image.LANCZOS)); return a
def polos(w, h, a, b): g = Image.linear_gradient('L').resize((w, h)); return Image.composite(Image.new('RGB', (w, h), b), Image.new('RGB', (w, h), a), g)
# tema: (foto, pusat melintang, pusat tegak, pusat spanduk), warna, judul, kalimat, merek, tombol
def tema(i, w, h):
    lebar, m = w / h, round(min(w, h) * .075); T = [
        (('monas1', (.5, .55, 1.25), (.5, .5, 1.05), (.5, .52, 1)), '#0d2b52', 'Jakarta,\nkota kita', 'Rawat bersama. Rayakan bersama.', 'JAKARTA 500', None, '#ffd15c'),
        (('mbl_ioniq5', (.56, .56, 1.12), (.43, .6, 1), (.6, .6, 1)), '#10151c', 'Senyap.\nKencang.', 'Mobil listrik keluarga, 480 km sekali isi.', 'VOLTARA E5', 'Coba kendarai', '#7fe3c8'),
        (('mbl_skuter', (.6, .5, 1.1), (.5, .5, 1), (.62, .42, 1)), '#0c5a2a', 'Pesan. Datang.\nJalan.', 'Ojek, makanan, paket. Satu aplikasi.', 'LajuGo', 'Unduh gratis', '#b6f36a'),
        (('mbl_tunggal', (.62, .56, 1.3), (.56, .58, 1), (.6, .56, 1.1)), '#0b2f73', 'Satu kartu,\nsemua halte', 'Bus datang tiap 5 menit sampai malam.', 'TransKota', None, '#ffd23e'),
        (('kota2', (.5, .5, 1), (.42, .5, 1), (.5, .55, 1)), '#1a0b3d', 'Sinyal penuh\nsampai gang', '5G di seluruh penjuru kota.', 'NUSASEL 5G', 'Mulai 45 ribu', '#ff5fa2'),
        (('hi2', (.36, .5, 1), (.42, .5, 1), (.4, .5, 1)), '#3a2413', 'Bangun pagi\ndi tengah kota', 'Unit 2 kamar siap huni, 5 menit ke MRT.', 'Griya Bundaran', 'Lihat unit contoh', '#f4cf8c'),
        (None, '#e2783a', 'Manisnya\npas senja', 'Kopi susu gula aren, 18 ribu.', 'Kopi Senja', None, '#fff1d6'),
        (None, '#f4f5f7', 'Ruang iklan ini\ndisewakan', 'Hubungi pengelola titik', '(021) 555-0142', None, '#c2282d')][i]
    F_, warna, judul, isi, merek, tbl, aksen = T
    if i == 7: a = Image.new('RGB', (w, h), warna); d = ImageDraw.Draw(a); d.rectangle((m * .5, m * .5, w - m * .5, h - m * .5), outline='#c2282d', width=max(2, m // 6)); tinta = '#1d2126'
    elif i == 6: a = polos(w, h, '#f3a24e', '#a8431f'); r = min(w, h); g = Image.new('L', (w, h)); cx, cy = (w * .56, h * .5) if lebar > 5 else (w * .76, h * .5) if lebar > 1 else (w * .5, h * .66); ImageDraw.Draw(g).ellipse((cx - r * .46, cy - r * .46, cx + r * .46, cy + r * .46), fill=150); a.paste(Image.new('RGB', (w, h), '#ffd58a'), (0, 0), g); a = cangkir(a, cx, cy + (0 if lebar > 5 else r * .02), r * (.42 if lebar > 5 else .36)); d = ImageDraw.Draw(a); tinta = '#fff'
    else: n, L, P, S = F_; a = foto(n + ('_t' if lebar <= 1 and n in ('mbl_ioniq5', 'mbl_skuter') else ''), w, h, *(L if 1 < lebar < 5 else P if lebar <= 1 else S)); a = teduh(a, warna, 'kiri' if lebar > 1 else 'atas', .94, .72 if lebar > 5 else .66 if lebar > 1 else .5); a = teduh(a, warna, 'bawah', .8, .22) if lebar <= 1 else teduh(a, warna, 'kanan', .92, .34) if lebar > 5 else a; d = ImageDraw.Draw(a); tinta = '#fff'
    if lebar > 5: tulis(d, (m * 3, h * .47), judul.replace('\n', ' '), 'hitam', round(h * .36), tinta, w * .52); tulis(d, (m * 3, h * .8), isi, 'sedang', round(h * .19), tinta, w * .5); tulis(d, (w - m * 3, h * .62), merek, 'hitam', round(h * .34), aksen, w * .3, 'rs')
    elif lebar > 1: u = h * .165; tulis(d, (m * 1.2, h * .33), judul, 'hitam', round(u), tinta, w * .56, jarak=.98); tulis(d, (m * 1.2, h * .33 + u * 1.75), isi, 'sedang', round(h * .062), tinta, w * .5); tulis(d, (m * 1.2, h - m * 1.15), merek, 'hitam', round(h * .1), aksen, w * .5); tbl and tombol(d, w - w * .27, h - m * 2.4, tbl, round(h * .05), aksen, '#111')
    else: u = w * .165; tulis(d, (m, h * .13), judul, 'hitam', round(u), tinta, w - 2 * m, jarak=.98); tulis(d, (m, h * .13 + u * 1.75), isi, 'sedang', round(w * .062), tinta, w - 2 * m); tulis(d, (m, h - m * 1.4), merek, 'hitam', round(w * .125), aksen, w - 2 * m); tbl and tombol(d, m, h - w * .36, tbl, round(w * .055), aksen, '#111')
    return a
for nama, w, h, kol in (('melintang', 1024, 512, 2), ('tegak', 512, 1024, 4), ('spanduk', 1024, 128, 1)):
    A = Image.new('RGB', (w * kol, h * (8 // kol)))
    for i in range(8): A.paste(tema(i, w * 2, h * 2).resize((w, h), Image.LANCZOS), (i % kol * w, i // kol * h))
    A.save(f'{OUT}/reklame_{nama}.webp', quality=84, method=6)
