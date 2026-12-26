# Hyundai Ioniq 5 buatan sendiri: bodi loft berlipatan tegas, panel tempel (kaca, lis, lampu piksel), pelek, dan bahan PBR.
# Bentuk diamati dari foto Wikipedia dan model niev di Sketchfab (hanya dilihat, tidak diunduh). Ukuran pabrik 4635 x 1890 x 1605, sumbu 3000.
# Blender -b --factory-startup -P scripts/blender-ioniq5.py -- <folder hasil> [render]
import bpy, bmesh, sys, math
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]
L, R, SUMBU, LACAK = 4.635, .374, (.845, 3.845), .815
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
ip = lambda s, T: float(np.interp(s, *zip(*T)))
def mulus(a, b, v): t = min(max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t)

# ---------- bahan ----------
def lin(c): return tuple((v / 255) ** 2.2 for v in c) + (1,)
def bahan(nama, warna, kasar, logam=0., lapis=0., pendar=0., butir=None):
    m = bpy.data.materials.new(nama); m.use_nodes = True; nt = m.node_tree; P = nt.nodes['Principled BSDF']
    for k, v in (('Base Color', lin(warna)), ('Roughness', kasar), ('Metallic', logam), ('Coat Weight', lapis), ('Coat Roughness', .02)): P.inputs[k].default_value = v
    if pendar: P.inputs['Emission Color'].default_value = lin(warna); P.inputs['Emission Strength'].default_value = pendar
    if butir: # noise prosedural -> normal: serpih cat, serat plastik, aspal
        skala, kuat = butir; n = nt.nodes.new('ShaderNodeTexNoise'); t = nt.nodes.new('ShaderNodeTexCoord'); b = nt.nodes.new('ShaderNodeBump')
        n.inputs['Scale'].default_value = skala; n.inputs['Detail'].default_value = 2; b.inputs['Strength'].default_value = kuat; b.inputs['Distance'].default_value = .002
        nt.links.new(t.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs['Fac'], b.inputs['Height']); nt.links.new(b.outputs['Normal'], P.inputs['Normal'])
    return m
CAT = bahan('S_cat', (134, 139, 142), .32, .5, 1., butir=(900, .06))
KACA = bahan('kaca', (14, 17, 20), .02, .25)
HITAM = bahan('hitam_kilap', (10, 10, 12), .09, 0, .6)
PLASTIK = bahan('plastik', (24, 25, 26), .55, butir=(350, .25))
PERAK = bahan('perak', (196, 199, 202), .24, 1.)
PERAKD = bahan('perak_doff', (150, 153, 156), .42, .9, butir=(600, .1))
BAN = bahan('ban', (19, 19, 20), .82, butir=(220, .35))
LIS = bahan('lis', (17, 18, 19), .34, butir=(350, .1))
DALAM = bahan('dalam', (7, 7, 8), .7)
LAMPU = bahan('lampu', (235, 244, 255), .1, pendar=5.)
MERAH = bahan('merah', (150, 8, 12), .12, 0, 1., pendar=.6)
PUTIH = bahan('pelat', (222, 224, 222), .4)

def benda(nama, v, f, m, halus=True, tajam=34):
    me = bpy.data.meshes.new(nama); me.from_pydata(v, [], f)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for x in (m if isinstance(m, list) else [m]): me.materials.append(x)
    if halus: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(tajam))
    o = bpy.data.objects.new(nama, me); sc.collection.objects.link(o); return o

# ---------- bentuk bodi ----------
ATAS = [(0, .835), (.06, .865), (.2, .915), (.47, .995), (.9, 1.065), (1.32, 1.135), (1.55, 1.24), (1.81, 1.375), (2.09, 1.492), (2.37, 1.560), (2.83, 1.592), (3.29, 1.572), (3.64, 1.525), (3.86, 1.482), (4.05, 1.435), (4.28, 1.27), (4.46, 1.11), (4.56, 1.04)]
PINGGANG = [(0, .80), (.47, .94), (.9, 1.01), (1.45, 1.095), (2.6, 1.15), (3.7, 1.195), (4.1, 1.17), (4.56, 1.0)]
DENAH = [(0, .835), (.10, .885), (.30, .922), (.6, .938), (1.2, .930), (2.3, .925), (3.3, .940), (3.9, .945), (4.3, .915), (4.56, .855)]
def bawah(s): # kolong dan lengkung roda
    z = ip(s, [(0, .30), (.3, .24), (1.3, .235), (3.4, .235), (4.3, .30), (4.56, .36)])
    for a in SUMBU:
        d = s - a
        if abs(d) < .455: z = max(z, R + math.sqrt(.455 ** 2 - d * d))
    return z
def lipatan(s, z): # ke dalam (m): lipatan diagonal khas pintu depan ke roda belakang, dan bidang pahatan di bawahnya
    garis = ip(s, [(1.25, 1.00), (3.42, .47)]); f = mulus(1.25, 1.7, s) * mulus(3.62, 3.35, s)
    d = .034 * mulus(garis, garis - .018, z) * mulus(.40, .75, z) * f
    g2 = ip(s, [(3.30, .50), (4.30, 1.04)]); d += .016 * mulus(g2 - .015, g2 + .005, z) * mulus(g2 + .12, g2 + .02, z) * mulus(3.35, 3.5, s) * mulus(4.5, 4.3, s)
    return d
def sisi(s, z): # setengah lebar bodi di (s, z), di bawah garis kaca
    w, zp = ip(s, DENAH), ip(s, PINGGANG); zt = min(zp, ip(s, ATAS) - .028)
    f = ip(z, [(.2, .925), (.33, .975), (.50, .990), (.70, 1.0), (.86, .995), (.95, .975)])
    if z > .95: f = .975 - .075 * mulus(.95, max(zt, .96) + .02, z)
    y = w * f - lipatan(s, z)
    for a in SUMBU: y += .012 * mulus(.60, .47, math.hypot(s - a, z - R)) # spatbor sedikit mengembang
    return y
def atas_kaca(s, z): # setengah lebar di atas garis kaca (tumblehome)
    zp = min(ip(s, PINGGANG), ip(s, ATAS) - .028); ya = sisi(s, zp)
    if z <= zp: return sisi(s, z)
    zr = max(ip(s, ATAS) - .075, zp + .004); yr = ya - min(.30, (zr - zp) * .62) - .03
    return ya + (yr - ya) * min((z - zp) / (zr - zp), 1)
def lentur(s, y, z): # ujung depan dan belakang: profil samping dan lengkung tampak atas
    q = min(abs(y) / .9, 1.1)
    d = ip(z, [(.2, .075), (.30, .035), (.55, .012), (.64, .0), (.74, .03), (.82, .10), (.88, .17)]) + .11 * q ** 2.6
    b = ip(z, [(.2, -.05), (.34, .01), (.55, .075), (.75, .06), (.95, .035), (1.06, .0), (1.2, -.01)]) - .09 * q ** 2.6
    return s + d * max(0, 1 - s / .55) + b * max(0, (s - 4.0) / .56)
def P(s, y, z): return (y, lentur(s, y, z) - L / 2, z)

NB, NG, NA = 34, 8, 14 # jumlah ruas cincin: bawah..pinggang, pinggang..tepi atap, tepi atap..tengah
def cincin(s):
    zb, zp = bawah(s), min(ip(s, PINGGANG), ip(s, ATAS) - .028); zt = ip(s, ATAS); zr = max(zt - .075, zp + .004)
    zb = min(zb, zp - .05)
    g = min(max(ip(s, [(1.25, 1.00), (3.42, .47)]), zb + .07), zp - .06) # satu baris tepat di garis lipatan, satu di bawahnya
    pts = [(sisi(s, z), z) for z in [*np.linspace(zb, g - .018, 15), *np.linspace(g, zp, NB - 13)]]
    ya = pts[-1][0]; yr = atas_kaca(s, zr)
    pts += [(ya + (yr - ya) * t, zp + (zr - zp) * t) for t in np.linspace(0, 1, NG + 1)[1:]]
    for t in np.linspace(0, 1, NA + 1)[1:]: # pojok atap membulat lalu melandai ke tengah
        y = yr * (1 - t); z = zr + (zt - zr) * (1 - (1 - min(t * 2.4, 1)) ** 2) * (.9 + .1 * t)
        pts.append((y, z))
    return pts
S = sorted(set(np.round(np.concatenate([np.arange(0, L - .075, .022), [4.56], *[np.linspace(a - .47, a + .47, 40) for a in SUMBU]]), 4)))
C = [cincin(s) for s in S]; K = len(C[0])
V = []; F = []; M = []
for s, c in zip(S, C):
    for sd in (1, -1): V += [P(s, sd * y, z) for y, z in c]
def idx(i, sd, k): return i * 2 * K + (0 if sd > 0 else K) + k
for i in range(len(S) - 1):
    s = (S[i] + S[i + 1]) / 2
    for sd in (1, -1):
        for k in range(K - 1):
            F.append((idx(i, sd, k), idx(i + 1, sd, k), idx(i + 1, sd, k + 1), idx(i, sd, k + 1)))
            puncak = k >= NB + NG
            m = 0
            if puncak and (1.34 < s < 2.30 or 4.07 < s < 4.44) and k >= NB + NG + 1: m = 1 # kaca depan dan belakang
            elif puncak and 2.42 < s < 3.62 and k >= NB + NG + 3: m = 2 # atap kaca
            elif k >= NB and s > 4.07 and s < 4.44: m = 2
            M.append(m)
for i in range(len(S) - 1): F.append((idx(i, 1, 0), idx(i, -1, 0), idx(i + 1, -1, 0), idx(i + 1, 1, 0))); M.append(2) # kolong tertutup: pemanggang game butuh badan rapat
for i, awal in ((0, True), (len(S) - 1, False)): # tutup depan dan belakang
    c, s = C[i], S[i]; N = 24; base = len(V)
    for y, z in c: V += [P(s, y * (1 - 2 * u / N), z) for u in range(N + 1)]
    for k in range(K - 1):
        for u in range(N):
            a = base + k * (N + 1) + u; F.append((a, a + 1, a + N + 2, a + N + 1)); M.append(0)
bodi = benda('bodi', V, F, [CAT, KACA, HITAM], tajam=30)
bodi.data.polygons.foreach_set('material_index', M[:len(bodi.data.polygons)]) if len(bodi.data.polygons) == len(M) else None
assert len(bodi.data.polygons) == len(M), (len(bodi.data.polygons), len(M))

# ---------- panel tempel ----------
def pecah(poli, maks=.035):
    pts = [Vector((a, b, 0)) for a, b in poli]
    bm = bmesh.new(); vs = [bm.verts.new(p) for p in pts]
    for t in tessellate_polygon([pts]):
        try: bm.faces.new([vs[i] for i in t])
        except ValueError: pass
    for _ in range(9):
        e = [e for e in bm.edges if e.calc_length() > maks]
        if not e: break
        bmesh.ops.subdivide_edges(bm, edges=e, cuts=1); bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.verts.index_update(); v = [(p.co.x, p.co.y) for p in bm.verts]; f = [[p.index for p in x.verts] for x in bm.faces]; bm.free(); return v, f
def samping(poli, m, off=.004, dua=True, nama='p'):
    v, f = pecah(poli)
    for sd in ((1, -1) if dua else (1,)): benda(nama, [P(s, sd * (atas_kaca(s, z) + off), z) for s, z in v], f, m)
def muka(poli, m, off=.004, cermin=False, nama='d'): # tampak depan (y, z)
    v, f = pecah(poli, .03)
    for sd in ((1, -1) if cermin else (1,)):
        benda(nama, [(sd * y, lentur(0, sd * y, z) - L / 2 - off, z) for y, z in v], f, m)
def pantat(poli, m, off=.004, cermin=False, nama='b'):
    v, f = pecah(poli, .03)
    for sd in ((1, -1) if cermin else (1,)):
        benda(nama, [(sd * y, lentur(4.56, sd * y, z) - L / 2 + off, z) for y, z in v], f, m)
def pita(garis, w): # polyline -> poligon selebar w
    g = [Vector(p) for p in garis]; atas, bwh = [], []
    for i, p in enumerate(g):
        d = (g[min(i + 1, len(g) - 1)] - g[max(i - 1, 0)]).normalized(); n = Vector((-d.y, d.x)) * w / 2
        atas.append(tuple(p + n)); bwh.append(tuple(p - n))
    return atas + bwh[::-1]
def rapat(g, n=14): return [tuple(Vector(a).lerp(Vector(b), t / n)) for a, b in zip(g, g[1:]) for t in range(n)] + [g[-1]]

# kaca samping: bingkai hitam, dua kaca, pilar B, kaca segitiga belakang
def turun(q): return [(a, min(b, ip(a, ATAS) - .092)) for a, b in rapat(q + q[:1], 5)[:-1]]
DLO = [(1.47, 1.105), (1.72, 1.285), (2.02, 1.425), (2.38, 1.500), (2.85, 1.515), (3.20, 1.495), (3.42, 1.455), (3.78, 1.225), (3.68, 1.175), (2.6, 1.14)]
samping(turun(DLO), HITAM, .004)
samping(turun([(1.54, 1.125), (1.80, 1.292), (2.06, 1.412), (2.40, 1.478), (2.55, 1.482), (2.55, 1.162), (2.0, 1.140)]), KACA, .006)
samping(turun([(2.66, 1.165), (2.66, 1.486), (3.18, 1.474), (3.34, 1.440), (3.30, 1.185)]), KACA, .006)
samping(turun([(3.38, 1.190), (3.42, 1.425), (3.70, 1.228), (3.62, 1.195)]), KACA, .006)
for a in SUMBU: # lis spatbor hitam bersudut
    luar = [(a - .525, .30), (a - .505, .60), (a - .33, .825), (a - .10, .885), (a + .20, .875), (a + .415, .735), (a + .515, .49), (a + .525, .30)]
    dalam = [(a + .452 * math.cos(t), R + .452 * math.sin(t)) for t in np.linspace(math.radians(-9), math.radians(189), 28)]
    samping(rapat(luar, 6) + dalam, LIS, .010)
samping(rapat([(1.42, .235), (3.27, .235)]) + rapat([(3.27, .355), (1.42, .355)]), PLASTIK, .008) # ambang bawah
samping(pita(rapat([(1.40, .375), (3.30, .372)]), .030), PERAKD, .010)
samping(rapat([(1.43, .395), (3.29, .392)]) + [(3.02, .500), (1.78, .515)], PLASTIK, .005) # panel berbilah
for i in range(4): samping(pita(rapat([(1.74 + i * .03, .485 - i * .024), (3.02 + i * .04, .470 - i * .022)]), .007), PERAKD, .008)
def celah(g, w=.007): samping(pita(rapat(g), w), DALAM, .0035)
celah([(1.40, 1.085), (1.33, .93), (1.32, .60), (1.40, .40)]); celah([(2.605, 1.15), (2.615, .40)]); celah([(3.74, 1.19), (3.72, .98), (3.50, .80), (3.36, .60), (3.30, .40)])
celah([(.30, .862), (.9, .978), (1.42, 1.066)], .005) # tepi kap
for s0, z0 in ((2.20, .93), (3.28, .965)): # gagang rata
    samping([(s0, z0), (s0 + .27, z0 + .006), (s0 + .265, z0 + .045), (s0 + .005, z0 + .040)], DALAM, .005)
    samping([(s0 + .012, z0 + .008), (s0 + .258, z0 + .013), (s0 + .255, z0 + .037), (s0 + .015, z0 + .033)], CAT, .009)
samping([(3.98, .90), (4.12, .90), (4.12, 1.01), (3.98, 1.01), (3.98, .90)], DALAM, .002, False); samping([(3.988, .908), (4.112, .908), (4.112, 1.002), (3.988, 1.002)], CAT, .004, False)

# muka: pita lampu hitam, empat "U" piksel, garis perak V, gril bawah
muka([(-.845, .712), (.845, .712), (.855, .842), (-.855, .842)], HITAM, .006)
samping([(.02, .715), (.36, .735), (.42, .80), (.36, .840), (.06, .842)], HITAM, .008)
for u in (.475, .700):
    muka([(u, .732), (u + .165, .732), (u + .165, .808), (u + .130, .808), (u + .130, .762), (u + .035, .762), (u + .035, .808), (u, .808)], LAMPU, .012, True)
muka([(0, .625), (.075, .700), (.85, .708), (.85, .678), (.10, .668), (0, .592)], PERAK, .008, True)
muka(pita([(.002, .612), (.062, .680)], .010), DALAM, .010, True)
muka([(0, .475), (.52, .470), (.86, .520), (.865, .535), (.50, .492), (0, .497)], DALAM, .004, True)
muka([(0, .255), (.66, .255), (.855, .470), (.845, .485), (.55, .455), (0, .452)], HITAM, .006, True)
muka([(0, .300), (.55, .300), (.80, .465), (.855, .470), (.62, .262), (0, .262)], PERAK, .012, True)
muka([(0, .315), (.50, .315), (.56, .425), (0, .425)], DALAM, .009, True)
for y in (0, .30): muka([(y - .008, .315), (y + .008, .315), (y + .008, .425), (y - .008, .425)], PERAKD, .012, y > 0)
muka([(-.20, .500), (.20, .500), (.20, .590), (-.20, .590)], HITAM, .010); muka([(-.19, .508), (.19, .508), (.19, .582), (-.19, .582)], PUTIH, .013)
muka([(-.19, .508), (-.155, .508), (-.155, .582), (-.19, .582)], bahan('biru', (24, 60, 150), .4), .015)

# belakang: pita lampu piksel, tulisan, bemper
pantat([(-.83, .880), (.83, .880), (.85, 1.005), (-.85, 1.005)], HITAM, .006)
samping([(4.30, .885), (4.50, .885), (4.50, .998), (4.34, .998)], HITAM, .006)
for j in range(3):
    for i in range(9):
        y, z = .42 + i * .042, .905 + j * .028
        pantat([(y, z), (y + .030, z), (y + .030, z + .018), (y, z + .018)], MERAH, .010, True)
for i in range(4): pantat([(.45, .625 + i * .028), (.80, .630 + i * .030), (.80, .642 + i * .030), (.45, .637 + i * .028)], MERAH, .008, True)
pantat([(0, .30), (.86, .33), (.86, .50), (.55, .46), (0, .44)], PLASTIK, .008, True)
pantat([(0, .285), (.62, .285), (.80, .36), (.62, .335), (0, .335)], PERAKD, .014, True)
pantat([(-.21, .66), (.21, .66), (.21, .77), (-.21, .77)], PUTIH, .009)

def teks(isi, ukuran, letak, putar, m):
    c = bpy.data.curves.new(isi, 'FONT'); c.body = isi; c.size = ukuran; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = .0015; c.space_character = 1.15
    o = bpy.data.objects.new(isi, c); sc.collection.objects.link(o); o.location = letak; o.rotation_euler = putar; c.materials.append(m); return o
teks('B 1555 IOQ', .062, (.015, lentur(0, 0, .545) - L / 2 - .017, .545), (math.radians(90), 0, 0), DALAM)
teks('IONIQ 5', .060, (0, lentur(4.56, 0, .942) - L / 2 + .016, .942), (math.radians(90), 0, math.pi), PERAK)

# spion, spoiler, antena, talang atap
def bulat(nama, pusat, ukuran, m, p=3.2, n=20):
    v, f = [], []
    for i in range(n + 1):
        a = -math.pi / 2 + math.pi * i / n
        for j in range(n * 2):
            b = math.pi * j / n; e = lambda c: math.copysign(abs(c) ** (2 / p), c)
            v.append((pusat[0] + ukuran[0] * e(math.cos(a)) * e(math.cos(b)), pusat[1] + ukuran[1] * e(math.cos(a)) * e(math.sin(b)), pusat[2] + ukuran[2] * e(math.sin(a))))
    for i in range(n):
        for j in range(n * 2): a, b = i * n * 2 + j, i * n * 2 + (j + 1) % (n * 2); f.append((a, b, b + n * 2, a + n * 2))
    return benda(nama, v, f, m, tajam=50)
def batang(nama, a, b, r, m):
    a, b = Vector(a), Vector(b); bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=r, depth=(b - a).length, location=(a + b) / 2)
    o = bpy.context.object; o.name = nama; o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler(); o.data.materials.append(m); o.data.shade_smooth(); return o
for sd in (1, -1):
    y0 = 1.55 - L / 2
    bulat('spion', (sd * .965, y0, 1.175), (.125, .080, .068), CAT)
    bulat('spion_dasar', (sd * .955, y0 + .012, 1.108), (.115, .070, .030), HITAM)
    bulat('spion_sein', (sd * 1.005, y0 - .066, 1.150), (.075, .020, .008), PERAK)
    batang('spion_kaki', (sd * .84, y0 - .02, 1.09), (sd * .94, y0, 1.12), .026, HITAM)
def sayap(): # spoiler atap menjorok
    v, f = [], []; T = [(3.80, 1.512, 1.478), (3.98, 1.492, 1.450), (4.20, 1.455, 1.438)]
    for i in range(17):
        y = -.60 + 1.2 * i / 16; t = .045 * (abs(y) / .6) ** 2
        for s, za, zb in T: v += [(y * (1 - .06 * (s - 3.8)), s - L / 2, za - t), (y * (1 - .06 * (s - 3.8)), s - L / 2, zb - t)]
    for i in range(16):
        a, b = i * 6, (i + 1) * 6
        for k in range(2): f += [(a + 2 * k, b + 2 * k, b + 2 * k + 2, a + 2 * k + 2), (a + 2 * k + 1, a + 2 * k + 3, b + 2 * k + 3, b + 2 * k + 1)]
        f.append((a + 4, b + 4, b + 5, a + 5))
    for a in (0, 16 * 6): f.append((a, a + 2, a + 4, a + 5, a + 3, a + 1))
    benda('spoiler', v, f, HITAM, tajam=40)
sayap()
bulat('antena', (0, 3.55 - L / 2, 1.578), (.022, .11, .024), HITAM, 2.2, 12)
for a, b in (((.40, 1.80, .02), (.16, 1.42, .02)), ((-.02, 1.66, .02), (-.34, 1.38, .02))): # wiper
    q = [(y, s - L / 2, ip(s, ATAS) + .006 - .02 * (y / .8) ** 2) for y, s, _ in (a, b)]; batang('wiper', q[0], q[1], .005, DALAM)

# logo H di kap (oval + huruf miring)
def logo(letak, putar, r, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=r * .09, major_segments=40); o = bpy.context.object; o.scale = (1, .66, .5); o.location = letak; o.rotation_euler = putar; o.data.materials.append(m)
    t = teks('H', r * 1.25, letak, putar, m); t.data.shear = .3
logo((0, lentur(.20, 0, .915) - L / 2, .925), (math.radians(20), 0, 0), .058, PERAK)

# ---------- roda ----------
def putar(nama, prof, m, pusat, sd, seg=96, tajam=40): # prof: (jarak ke luar dari tengah ban, jari-jari)
    v = [(pusat[0] + sd * x, pusat[1] + r * math.cos(t), pusat[2] + r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, seg, endpoint=False) for x, r in prof]
    n = len(prof); f = [(i * n + j, i * n + j + 1, (i + 1) % seg * n + j + 1, (i + 1) % seg * n + j) for i in range(seg) for j in range(n - 1)]
    return benda(nama, v, f, m, tajam=tajam)
def keping(nama, titik, x0, x1, m, pusat, sd): # prisma dari titik polar (r, sudut), dari kedalaman x0 ke x1
    q = [(pusat[1] + r * math.cos(t), pusat[2] + r * math.sin(t)) for r, t in titik]; n = len(q)
    v = [(pusat[0] + sd * x, a, b) for x in (x1, x0) for a, b in q]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return benda(nama, v, f, m, halus=False)
for s in SUMBU:
    for sd in (1, -1):
        c = (sd * LACAK, s - L / 2, R)
        putar('ban', [(-.125, .262), (-.128, .31), (-.115, .352), (-.085, .372), (-.052, .374), (-.050, .364), (-.040, .364), (-.038, .374), (-.006, .374), (-.004, .364), (.006, .364), (.008, .374), (.040, .374), (.042, .364), (.052, .364), (.054, .374), (.085, .372), (.112, .355), (.128, .318), (.124, .285), (.112, .268)], BAN, c, sd)
        putar('dinding', [(.112, .270), (.115, .262)], BAN, c, sd)
        putar('velg_bibir', [(.075, .262), (.116, .266), (.121, .258), (.116, .248), (.085, .244)], PERAK, c, sd)
        putar('velg_dalam', [(.085, .246), (-.03, .235), (-.04, .06), (-.04, .0)], DALAM, c, sd)
        putar('cakram', [(.0, .08), (.012, .08), (.012, .19), (.0, .19)], PERAKD, c, sd, 48)
        putar('piring', [(.072, .178), (.094, .172), (.090, .05), (.100, .045), (.104, .0)], HITAM, c, sd)
        for i in range(20): # bilah perak miring di lingkar luar, bergantian panjang
            t = 2 * math.pi * i / 20; pj = .158 if i % 2 == 0 else .186
            keping('bilah', [(pj, t + .03), (.250, t + .17 * sd), (.250, t + .30 * sd), (pj + .012, t + .12)] if sd > 0 else [(pj, t - .03), (pj + .012, t - .12), (.250, t - .30), (.250, t - .17)], .062, .112 if i % 2 == 0 else .108, PERAK, c, sd)
            keping('ruji', [(.165, t + .13), (.250, t - .02), (.250, t + .08), (.170, t + .19)], .05, .092, HITAM, c, sd)
        for r0, r1, n in ((.064, .092, 12), (.096, .128, 18), (.132, .170, 24)): # tengah: segitiga timbul berlapis
            for i in range(n):
                t = 2 * math.pi * (i + (n == 18) * .5) / n; d = math.pi / n * .82
                keping('piksel', [(r0, t), (r1, t - d), (r1, t + d)], .086, .102, PLASTIK, c, sd)
        logo((c[0] + sd * .108, c[1], c[2]), (math.radians(90), 0, sd * math.pi / 2), .038, PERAK)
        t = np.linspace(-.12, math.pi + .12, 33); n = len(t) # rumah roda: setengah lingkaran saja, tidak menembus tanah
        v = [(c[0] - sd * .20, c[1], c[2])] + [(c[0] + sd * x, c[1] + .448 * math.cos(a), c[2] + .448 * math.sin(a)) for x in (-.20, .10) for a in t]
        benda('rumah_roda', v, [(0, i + 1, i + 2) for i in range(n - 1)] + [(1 + i, 1 + n + i, 2 + n + i, 2 + i) for i in range(n - 1)], DALAM)
benda('kolong', [(x, s - L / 2, .24) for x, s in ((-.62, .25), (.62, .25), (.62, 4.35), (-.62, 4.35))], [(0, 1, 2, 3)], DALAM, halus=False)

# teks dan torus jadi mesh, supaya ikut terekspor
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = bodi; bpy.ops.object.convert(target='MESH')
bpy.context.view_layer.update()
tri = sum(len(p.vertices) - 2 for o in sc.collection.objects if o.type == 'MESH' for p in o.data.polygons)
lo = np.min([o.matrix_world @ Vector(c) for o in sc.collection.objects for c in o.bound_box], axis=0); hi = np.max([o.matrix_world @ Vector(c) for o in sc.collection.objects for c in o.bound_box], axis=0)
print('IONIQ5 segitiga', tri, 'ukuran', np.round(hi - lo, 3))
assert abs((hi - lo)[1] - L) < .12 and abs((hi - lo)[2] - 1.605) < .06 and 1.85 < (hi - lo)[0] < 2.3, 'ukuran melenceng dari spesifikasi'
warna_cat = CAT.node_tree.nodes['Principled BSDF'].inputs['Base Color']; asli = tuple(warna_cat.default_value)
warna_cat.default_value = (.85, .85, .85, 1) # di game cat diwarnai per mobil, jadi petanya putih
bpy.ops.export_scene.gltf(filepath=OUT + '/ev_ioniq5.glb', export_format='GLB'); warna_cat.default_value = asli

if 'render' in A:
    lantai = bahan('aspal', (105, 100, 96), .85, butir=(60, 1.))
    benda('lantai', [(-60, -60, -.002), (60, -60, -.002), (60, 60, -.002), (-60, 60, -.002)], [(0, 1, 2, 3)], lantai, halus=False)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
    t = nt.nodes.new('ShaderNodeTexCoord'); x = nt.nodes.new('ShaderNodeSeparateXYZ'); g = nt.nodes.new('ShaderNodeValToRGB'); mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs[1].default_value = -.1; mr.inputs[2].default_value = .9; nt.links.new(t.outputs['Generated'], x.inputs[0]); nt.links.new(x.outputs['Z'], mr.inputs[0]); nt.links.new(mr.outputs[0], g.inputs[0])
    e = g.color_ramp.elements; e[0].position = .08; e[0].color = lin((74, 78, 66)); e[1].position = .14; e[1].color = lin((88, 92, 78)) # deretan pohon di cakrawala
    for p, c in ((.22, (235, 238, 242)), (.45, (205, 220, 240)), (1., (150, 180, 225))): e.new(p).color = lin(c)
    nt.links.new(g.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.1
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 2.2; l.angle = .06; so = bpy.data.objects.new('s', l); sc.collection.objects.link(so); so.rotation_euler = (math.radians(48), 0, math.radians(25))
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'
    sc.cycles.samples = 64; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    for nama, pos, tuju, lensa, res in (('foto', (6.6, -6.1, 1.35), (.05, -.12, .72), 72, (1248, 660)), ('samping', (12, 0, 1.0), (0, 0, .78), 80, (1400, 620)), ('belakang', (4.6, 6.6, 1.8), (0, .4, .75), 65, (1200, 700)), ('depan', (0, -9, 1.0), (0, 0, .75), 80, (900, 700))):
        cam.lens = lensa; co.location = pos; co.rotation_euler = (Vector(tuju) - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = f'{OUT}/{nama}.png'; bpy.ops.render.render(write_still=True)
