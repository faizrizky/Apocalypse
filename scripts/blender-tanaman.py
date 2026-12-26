# Tanaman pekarangan: rumpun pisang (tiga batang semu, daun lebar melengkung, daun kering menggantung) dan perdu (kubah kartu daun). Tinggi model 1.
# Gambarnya (pisang, bugenvil) ikut dilukis di sini. Blender -b --factory-startup -P scripts/blender-tanaman.py -- <kerja> assets/city/pohon
import bpy, math, sys, numpy as np
from mathutils import Matrix
K, OUT = sys.argv[sys.argv.index('--') + 1:][:2]; rng = np.random.default_rng(11); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; Z = np.array([0, 0, 1.])
class Kumpul:
    def __init__(s): s.V, s.U, s.F, s.N = [], [], [], []
    def jadi(s, nama, skala):
        me = bpy.data.meshes.new(nama); me.from_pydata([tuple(v * skala) for v in s.V], [], s.F); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.array([s.U[i] for f in s.F for i in f], np.float32).ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(s.F), bool)); o = bpy.data.objects.new(nama, me); sc.collection.objects.link(o)
        if s.N: me.normals_split_custom_set_from_vertices([tuple(n / np.linalg.norm(n)) for n in s.N])
        print(nama, 'segitiga', sum(len(f) - 2 for f in s.F))
def batang(k, p, arah, tinggi, r0, r1, sisi=11, ruas=7):
    b = len(k.V)
    for i in range(ruas + 1):
        t = i / ruas; c = p + Z * tinggi * t + arah * tinggi * .16 * t * t; r = (r0 + (r1 - r0) * t) * (1 + .35 * max(0, 1 - t * 9)) * (1 + .05 * math.sin(i * 2.1))
        for j in range(sisi + 1): a = j / sisi * 2 * math.pi; g = 1 + .07 * math.sin(a * 3 + i * .9) + .05 * math.sin(a * 5 - i); k.V.append(c + np.array([math.cos(a), math.sin(a), 0]) * r * (g if j < sisi else 1 + .07 * math.sin(i * .9) + .05 * math.sin(-i))); k.U.append((j / sisi, 1 - t))
    s = sisi + 1; k.F += [(b + i * s + j, b + i * s + j + 1, b + (i + 1) * s + j + 1, b + (i + 1) * s + j) for i in range(ruas) for j in range(sisi)]
    return p + Z * tinggi + arah * tinggi * .16
KOL = ((205, 200), (615, 195), (920, 97)) # sumbu dan setengah lebar tiap daun di gambar 1024
def helai(k, pos, az, naik, lengkung, L, jenis, pusat, ruas=8):
    h = np.array([math.cos(az), math.sin(az), 0]); sisi = np.array([-math.sin(az), math.cos(az), 0]); b = len(k.V); w0 = L * .135 * (.6 if jenis == 2 else 1); puntir = rng.normal(0, .45); pos = pos.copy(); cx, cw = KOL[jenis]
    for s in range(ruas + 1):
        t = s / ruas; e = naik - lengkung * max(0, t - .08) ** 1.45; dr = h * math.cos(e) + Z * math.sin(e); up = np.cross(dr, sisi); up = up if up @ Z >= 0 or e < -1.2 else -up; q = puntir * t; sd = sisi * math.cos(q) + up * math.sin(q); un = up * math.cos(q) - sisi * math.sin(q)
        for x in (-1, -.5, 0, .5, 1): # daun melipat ke bawah di sepanjang tulang tengah, tepinya bergelombang
            j = -.34 * abs(x) ** 1.6 * w0 * (.5 + t) + .05 * w0 * math.sin(s * 2.3 + x * 4 + az) * abs(x); k.V.append(pos + sd * x * w0 + un * j); k.U.append(((cx + x * cw) / 1024, .004 + t * .99)); k.N.append(un * .9 + (k.V[-1] - pusat) / .5 * .45 + Z * .3)
        pos = pos + dr * L / ruas
    k.F += [(b + s * 5 + c, b + s * 5 + c + 1, b + (s + 1) * 5 + c + 1, b + (s + 1) * 5 + c) for s in range(ruas) for c in range(4)]
kayu, daun = Kumpul(), Kumpul() # satuan meter, lalu dibagi tinggi keseluruhan
for (x, y), t, r, n, L in (((0, 0), 2.35, .115, 9, 2.15), ((.46, .2), 1.6, .09, 7, 1.75), ((-.3, .42), .8, .06, 5, 1.2)):
    arah = np.array([x, y, 0]) * .8; pc = batang(kayu, np.array([x, y, -.06]), arah, t, r, r * .55); off = rng.random() * 6.28
    for i in range(n): u = i / (n - 1); helai(daun, pc - Z * (.05 + .16 * u) * t * .5, off + i * 2.39996 + rng.normal(0, .15), math.radians(82 - 44 * u + rng.normal(0, 5)), math.radians(48 + 62 * u) * (.85 + .3 * rng.random()), L * (.8 + .2 * math.sin(math.pi * min(1, .3 + u * .7))) * (.92 + .16 * rng.random()), 0 if rng.random() < .55 else 1, pc)
    if t > 1: # daun tua kering menempel di batang
        for i in range(3): helai(daun, pc - Z * (.16 + .1 * i) * t, off + 1 + i * 2.2, math.radians(8), math.radians(105), L * .55, 2, pc, 5)
H = max(v[2] for v in daun.V); kayu.jadi('pisang_kayu', 1 / H); daun.jadi('pisang_daun', 1 / H); print('PISANG tinggi', H)
kayu, daun = Kumpul(), Kumpul()
for i in range(7): a = i * 2.4 + rng.random(); batang(kayu, np.array([math.cos(a), math.sin(a), 0]) * .05, np.array([math.cos(a), math.sin(a), 0]) * (1.6 + rng.random()), .55, .012, .005, 5, 3)
for i in range(46): # kartu rumpun daun menghadap keluar, dari tanah sampai puncak
    v = (i + .5) / 46; a = i * 2.39996; el = math.asin(v * .98); r = .30 + .07 * rng.random(); n = np.array([math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)]); c = np.array([n[0] * r * 1.25, n[1] * r * 1.25, .13 + n[2] * .62 * (.82 + .22 * rng.random())]); m = n + rng.normal(0, .42, 3); m /= np.linalg.norm(m); s = np.cross(m, Z if abs(m[2]) < .9 else np.array([1., 0, 0])); s /= np.linalg.norm(s); t = np.cross(s, m); q = rng.random() * 6.28; s, t = s * math.cos(q) + t * math.sin(q), t * math.cos(q) - s * math.sin(q); S = .2 + .05 * rng.random(); b = len(daun.V); k = rng.integers(4)
    for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): daun.V.append(c + s * x * S + t * y * S - n * .03 * (abs(x) + abs(y))); daun.U.append(((k % 2 + .5 + x * .49) / 2, (k // 2 + .5 + y * .49) / 2)); daun.N.append(n + Z * .35 + (s * x + t * y) * .25)
    daun.F.append((b, b + 1, b + 2, b + 3))
for v in daun.V: v[2] = max(v[2], .01)
H = max(v[2] for v in daun.V); kayu.jadi('perdu_kayu', 1 / H); daun.jadi('perdu_daun', 1 / H)
for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=K + '/tanaman.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True)

# ---- gambar: dihitung per piksel ----
def kabur(n, h, w): # derau halus bertingkat 0..1
    a = np.zeros((h, w)); Y, X = np.mgrid[0:h, 0:w]
    for k in range(n):
        g = 4 * 2 ** k; r = rng.random((g + 1, g + 1)); y, x = Y / h * g, X / w * g; i, j = y.astype(int), x.astype(int); fy, fx = y - i, x - j; fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        a += ((r[i, j] * (1 - fx) + r[i, j + 1] * fx) * (1 - fy) + (r[i + 1, j] * (1 - fx) + r[i + 1, j + 1] * fx) * fy) / 2 ** k
    return (a - a.min()) / np.ptp(a)
def simpan(nama, C, A=None): # C 0..255 baris atas dulu
    h, w = C.shape[:2]; im = bpy.data.images.new(nama, w, h, alpha=A is not None); im.alpha_mode = 'CHANNEL_PACKED'; P = np.ones((h, w, 4), np.float32); P[..., :3] = np.clip(C, 0, 255) / 255; P[..., 3] = 1 if A is None else np.clip(A, 0, 1); im.pixels.foreach_set(P[::-1].ravel()); im.filepath_raw = f'{OUT}/{nama}.webp'; im.file_format = 'WEBP'; im.save(quality=86); print(nama, w, h)
def normal(t, kuat): gy, gx = np.gradient(t); N = np.dstack([-gx * kuat, gy * kuat, np.ones_like(t)]); return (N / np.linalg.norm(N, axis=2)[..., None] * .5 + .5) * 255
W = 1024; Y, X = np.mgrid[0:W, 0:W] + .5; T = 1 - Y / W; C = np.zeros((W, W, 3)); A = np.zeros((W, W)); awan = kabur(6, W, W); halus = kabur(8, W, W)
for (cx, cw), warna, robek, kering in ((KOL[0], (62, 90, 32), .2, 0), (KOL[1], (80, 98, 36), .5, .22), (KOL[2], (112, 82, 46), .8, 1)):
    sd = np.sign(X - cx); v = np.abs(X - cx) / cw; L = np.clip((T - .1) / .13, 0, 1) ** .55 * (1 - np.clip((T - .72) / .28, 0, 1) ** 2.4) * (.955 + .045 * np.sin(T * 47 + sd)); n = 104 # tangkai 10%, melebar cepat, ujung membulat
    q = (T - .034 * v - .02 * v * v + .006 * (awan - .5)) * n + 200 * (sd > 0); i = np.floor(q).astype(int); f = q - i; R = rng.random((400, 4)); r = R[np.clip(i, 0, 399)]; r2 = R[np.clip(i + 1, 0, 399)] # helai di antara tulang samping
    celah = np.where(r[..., 0] < robek, (.12 + .5 * r[..., 1]) * np.clip((v - .15 - .6 * r[..., 2]) / .6, 0, 1), 0); lebar = L * (1 - .1 * r[..., 3] * (r[..., 0] < robek)); a = np.clip((lebar - v) * cw / 1.4 + .5, 0, 1) * np.clip((f - celah) * 9 / 1.4 + .5, 0, 1)
    tul = 1 + .3 * np.exp(-((f - .5) / .12) ** 2) - .16 * np.exp(-((f - .02) / .1) ** 2); c = np.array(warna) * (tul * (.78 + .34 * r[..., 3]) * (.72 + .5 * awan))[..., None]
    tepi = np.clip((v / np.maximum(L, .05) - (.93 - .5 * kering * r2[..., 1])) * 9, 0, 1) * (.25 + .75 * (halus > .42)) * (.35 + kering); c = c * (1 - np.clip(tepi, 0, 1)[..., None]) + np.array([122, 92, 46]) * (.6 + .7 * halus)[..., None] * np.clip(tepi, 0, 1)[..., None] # tepi menguning lalu kering
    g = (13 * (1 - T) + 2.5) * (cw / 200) ** .5; m = np.clip(g - np.abs(X - cx) + .5, 0, 1); bulat = 1 - .45 * (np.abs(X - cx) / g).clip(0, 1) ** 2; c = c * (1 - m[..., None]) + np.array([146, 164, 80] if kering < 1 else [124, 96, 58]) * bulat[..., None] * m[..., None]; a = np.maximum(a, m * (T < .985))
    di = np.abs(X - cx) < cw + 5; C[di] = c[di]; A = np.where(di, a, A)
rata = C[A > .5].mean(0); C[(C.sum(2) == 0)] = rata; simpan('pisang_daun', C, A)
h, w = 512, 256; awan = kabur(6, h, w); r = rng.random((8, 129)); y, x = np.mgrid[0:h, 0:w]; j = x // 2; k = y / h * 7; i = k.astype(int); serat = r[i, j] * (1 - k + i) + r[i + 1, j] * (k - i); b = np.clip((kabur(5, h, w) - .5 + .35 * y / h) * 4, 0, 1)[..., None] # pelepah: hijau kekuningan, makin ke bawah makin cokelat
simpan('pisang_kayu', (np.array([98, 112, 52]) * (1 - b) + np.array([84, 58, 34]) * b) * (.55 + .4 * awan + .3 * serat)[..., None] * .8); simpan('pisang_kayu_n', normal(serat * .5 + awan * 1.4, 5))
im = bpy.data.images.load(f'{OUT}/street_daun.webp'); im.alpha_mode = 'CHANNEL_PACKED'; w, h = im.size; D = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(D); D = D.reshape(h, w, 4)[::-1] # bugenvil: braktea merah muda bergerombol di antara daun pohon jalan
g = 74; J = rng.random((g + 2, g + 2, 3)); y, x = np.mgrid[0:h, 0:w]; y, x = y / h * g, x / w * g; i, j = y.astype(int), x.astype(int); dk = np.full((h, w), 9.); r = np.zeros((h, w))
for a in (-1, 0, 1): # sel Voronoi seukuran satu braktea, jadi tepinya tidak kotak
    for c in (-1, 0, 1): q = J[(i + a) % g, (j + c) % g]; e = (i + a + q[..., 0] - y) ** 2 + (j + c + q[..., 1] - x) ** 2; m = e < dk; dk = np.where(m, e, dk); r = np.where(m, q[..., 2], r)
b = np.clip((r * .75 + kabur(4, h, w) * .5 - .6) * 7, 0, 1)[..., None]; lum = D[..., :3].mean(2, keepdims=True) * 255; simpan('bugenvil_daun', D[..., :3] * 255 * (1 - b) + np.minimum(lum * np.array([1.95, .5, 2.05]) + [18, 2, 20], 225) * b, D[..., 3])
