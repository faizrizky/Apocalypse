# Badan kereta Jakarta (KRL seri 205, MRT, LRT Jabodebek) menurut foto acuan; teksturnya dari scripts/kereta-tex.py. Sumbu: z = arah maju, y = atas (meter).
# Pakai: Blender -b --factory-startup -P scripts/blender-kereta.py -- <keluaran.glb> <folder tekstur> [<folder pratinjau>]
import bpy, sys, math
A = sys.argv[sys.argv.index('--') + 1:]
SPEC = {
  'krl': dict(L=19.6, W=2.8, y0=.95, y1=3.4, yt=3.78, doors=[-7.3, -2.43, 2.43, 7.3], dw=1.3, dy=(1.02, 2.95), win=[(-9.0, .9), (-5.55, 1.0), (-4.2, 1.0), (-.68, 1.0), (.68, 1.0), (4.2, 1.0), (5.55, 1.0), (9.0, .9)], wy=(1.95, 2.85), bog=6.8, ac=[(0, 4.2, 1.9, .34), (-6, 1.4, 1.2, .2), (6, 1.4, 1.2, .2)]),
  'mrt': dict(L=19.6, W=2.95, y0=.92, y1=3.35, yt=3.72, doors=[-7.1, -2.37, 2.37, 7.1], dw=1.4, dy=(1.0, 3.0), win=[(-9.1, .55), (-4.74, 1.9), (0, 1.9), (4.74, 1.9), (9.1, .55)], wy=(1.75, 2.85), bog=6.9, ac=[(-4.4, 4.4, 1.8, .26), (4.4, 4.4, 1.8, .26)]),
  'lrt': dict(L=16.6, W=2.65, y0=.9, y1=3.25, yt=3.45, doors=[-6, -2, 2, 6], dw=1.35, dy=(.98, 2.98), win=[(-7.55, .8), (-4, 1.5), (0, 1.5), (4, 1.5), (7.55, .8)], wy=(1.8, 2.85), bog=5.6, ac=[(-3.6, 3.6, 1.7, .5), (3.6, 3.6, 1.7, .5)]),
}
ROOF, DARK, STEEL, BLACK, RUST, RED = (330, 516, 1330, 816), (330, 820, 830, 1020), (834, 820, 1330, 1020), (1350, 526, 1530, 706), (1350, 730, 1530, 910), (1560, 526, 1740, 706)
clamp = lambda v, a, b: max(a, min(b, v))
class M:
    def __init__(s): s.v, s.f, s.uv, s.sm = [], [], [], []
    def quad(s, P, U, smooth=False):
        b = len(s.v); s.v += P; s.f.append(tuple(range(b, b + len(P)))); s.uv += U; s.sm.append(smooth)
    def box(s, c, d, sw, skip=''):
        x, y, z = c; a, b, e = d[0] / 2, d[1] / 2, d[2] / 2; X0, Y0, X1, Y1 = sw; k = lambda u, v: (X0 + clamp(u * 60, 0, X1 - X0), Y0 + clamp(v * 60, 0, Y1 - Y0))
        for n, P, w, h in [('t', [(-a, b, e), (a, b, e), (a, b, -e), (-a, b, -e)], d[0], d[2]), ('b', [(-a, -b, -e), (a, -b, -e), (a, -b, e), (-a, -b, e)], d[0], d[2]), ('r', [(a, -b, e), (a, -b, -e), (a, b, -e), (a, b, e)], d[2], d[1]), ('l', [(-a, -b, -e), (-a, -b, e), (-a, b, e), (-a, b, -e)], d[2], d[1]), ('f', [(-a, -b, e), (a, -b, e), (a, b, e), (-a, b, e)], d[0], d[1]), ('k', [(a, -b, -e), (-a, -b, -e), (-a, b, -e), (a, b, -e)], d[0], d[1])]:
            if n not in skip: s.quad([(x + p[0], y + p[1], z + p[2]) for p in P], [k(0, h), k(w, h), k(w, 0), k(0, 0)])
    def cyl(s, c, r, h, sw, n=14): # sumbu x
        x, y, z = c; m = ((sw[0] + sw[2]) / 2, (sw[1] + sw[3]) / 2); ring = [(math.cos(i / n * 6.2832) * r, math.sin(i / n * 6.2832) * r) for i in range(n)]
        for i in range(n): a, b = ring[i], ring[(i + 1) % n]; s.quad([(x - h / 2, y + a[1], z + a[0]), (x + h / 2, y + a[1], z + a[0]), (x + h / 2, y + b[1], z + b[0]), (x - h / 2, y + b[1], z + b[0])], [m] * 4)
        for g in (-1, 1): P = [(x + g * h / 2, y + p[1], z + p[0]) for p in ring]; s.quad(P if g < 0 else P[::-1], [m] * n)
    def bar(s, a, b, r, sw): # batang tipis bersisi 4
        import mathutils as mu; A_, B_ = mu.Vector(a), mu.Vector(b); d = (B_ - A_).normalized(); u = d.cross(mu.Vector((0, 0, 1)) if abs(d.z) < .9 else mu.Vector((1, 0, 0))).normalized(); w = d.cross(u); m = ((sw[0] + sw[2]) / 2, (sw[1] + sw[3]) / 2); R = [u * r, w * r, -u * r, -w * r]
        for i in range(4): s.quad([tuple(A_ + R[i]), tuple(A_ + R[(i + 1) % 4]), tuple(B_ + R[(i + 1) % 4]), tuple(B_ + R[i])], [m] * 4)

def car(kind, head, far, panto=False):
    s, m = SPEC[kind], M(); E, hw, y0, y1, yt = s['L'] / 2, s['W'] / 2, s['y0'], s['y1'], s['yt']; row = 260 if head else 4
    wx = lambda y: hw * (1 - .03 * clamp((y - 1.7) / 1.7, 0, 1) ** 2 - .025 * clamp((1.5 - y) / .6, 0, 1) ** 2)
    if kind == 'krl': nose = lambda u, y: .1 * clamp((y - 2) / 1.6, 0, 1) + .1 * abs(u) ** 8 + .03 * u * u
    elif kind == 'mrt': nose = lambda u, y: .55 * clamp((y - 1.5) / 2.2, 0, 1) ** 1.4 + .12 * clamp(1.2 - y, 0, 1) + .34 * abs(u) ** 2.4
    else: nose = lambda u, y: .95 * clamp((y - 1.35) / 2.1, 0, 1) ** 1.5 + .2 * clamp(1.1 - y, 0, 1) + .5 * abs(u) ** 2.4
    ze = lambda u, y: E - (nose(u, y) if head else 0)
    # sisi: kisi menurut pintu dan jendela; pintu masuk 5 cm, jendela 2,5 cm
    R = [] if far else [(z - s['dw'] / 2, z + s['dw'] / 2, *s['dy'], .05) for z in s['doors']] + [(z - w / 2, z + w / 2, *s['wy'], .025) for z, w in s['win'] if not (head and z > E - 2.2)]
    Z = sorted({-E, E} | {v for r in R for v in r[:2]} | ({E - 1.2} if head else set())); Y = sorted({y0, y1, 1.7, 2.6} | {v for r in R for v in r[2:4]})
    dep = lambda i, j: max([r[4] for r in R if r[0] - 1e-6 <= Z[i] and Z[i + 1] <= r[1] + 1e-6 and r[2] - 1e-6 <= Y[j] and Y[j + 1] <= r[3] + 1e-6] or [0])
    for g in (1, -1):
        zc = lambda z, y: min(z, ze(1, y))
        for i in range(len(Z) - 1):
            mir = g > 0 and abs((Z[i] + Z[i + 1]) / 2) < 1.8 # tulisan di tengah tidak terbalik di sisi seberang
            if far and g > 0: mir = False
            U = lambda z, y: (((-z if mir else z) + E) * 100, row + (y1 - y) * 100)
            for j in range(len(Y) - 1):
                d = dep(i, j); P = [(g * (wx(Y[b]) - d), Y[b], zc(Z[a], Y[b])) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]; T = [U(p[2], p[1]) for p in P]
                m.quad(P if g < 0 else P[::-1], T if g < 0 else T[::-1])
                k = ((BLACK[0] + BLACK[2]) / 2, (BLACK[1] + BLACK[3]) / 2)
                for ii, jj, a, b in ((i + 1, j, (i + 1, j), (i + 1, j + 1)), (i, j + 1, (i, j + 1), (i + 1, j + 1))):
                    if ii >= len(Z) - 1 or jj >= len(Y) - 1: continue
                    e = dep(ii, jj)
                    if abs(e - d) < 1e-6: continue
                    q = lambda c, dd: (g * (wx(Y[c[1]]) - dd), Y[c[1]], zc(Z[c[0]], Y[c[1]])); Q = [q(a, d), q(b, d), q(b, e), q(a, e)]; m.quad(Q, [k] * 4); m.quad(Q[::-1], [k] * 4)
    # atap melengkung
    n = 6 if far else 12; xe = wx(y1); arc = lambda u: (xe * u, y1 + (yt - y1) * math.sqrt(max(0, 1 - abs(u) ** 2.6)))
    us = [-1 + 2 * i / n for i in range(n + 1)]; us = [math.copysign(abs(u) ** .75, u) for u in us]
    for a, b in zip(us, us[1:]):
        (xa, ya), (xb, yb) = arc(a), arc(b); za, zb = ze(a, ya), ze(b, yb); ua, ub = 520 + (a + 1) * 145, 520 + (b + 1) * 145
        m.quad([(xa, ya, -E), (xa, ya, za), (xb, yb, zb), (xb, yb, -E)], [(332, ua), (1328, ua), (1328, ub), (332, ub)], True)
    # muka atau dinding ujung
    yb = .5
    if head:
        nu, nv = (6, 5) if far else (14, 14); us = [-1 + 2 * i / nu for i in range(nu + 1)]; us = [math.copysign(abs(u) ** .8, u) for u in us]
        def pt(u, v): top = arc(u)[1]; y = yb + (top - yb) * v; x = u * (wx(y) if y < y1 else xe); return (x, y, ze(u, y))
        T = lambda p: (4 + clamp((p[0] + 1.6) * 100, 2, 318), 516 + clamp((4.4 - p[1]) * 100, 2, 398))
        for a, b in zip(us, us[1:]):
            for j in range(nv): P = [pt(a, j / nv), pt(b, j / nv), pt(b, (j + 1) / nv), pt(a, (j + 1) / nv)]; m.quad(P, [T(p) for p in P], True)
        for g in (1, -1): # rok samping kabin
            P = [(g * wx(yb), yb, ze(1, yb) - .7), (g * wx(yb), yb, ze(1, yb)), (g * wx(y0), y0, ze(1, y0)), (g * wx(y0), y0, ze(1, y0) - 1.1)]; k = ((RED[0] + RED[2]) / 2, (RED[1] + RED[3]) / 2) if kind != 'mrt' else (1000, 900); m.quad(P if g < 0 else P[::-1], [k] * 4)
    for g in ((-1,) if head else (1, -1)):
        P = [(-hw * .97, y0 - .1, g * E), (hw * .97, y0 - .1, g * E), (xe, y1, g * E)] + [(*arc(u), g * E) for u in us[::-1][1:-1]] + [(-xe, y1, g * E)]; T = [(850 + (p[0] + 1.6) * 100, 825 + (4 - p[1]) * 50) for p in P]; m.quad(P if g > 0 else P[::-1], T if g > 0 else T[::-1])
        m.box((0, 2.05, g * (E + .13)), (1.05, 2.0, .27), BLACK) # lorong antargerbong
    # rangka bawah
    m.box((0, y0 - .06, -.05 if head else 0), (s['W'] - .2, .14, s['L'] - (1.6 if head else .1)), DARK)
    for z in (-s['bog'], s['bog']):
        if far: m.box((0, .45, z), (2.2, .8, 3.0), DARK); continue
        for g in (-1, 1):
            m.box((g * 1.02, .52, z), (.16, .2, 2.7), DARK); m.box((g * 1.02, .66, z), (.24, .28, .5), DARK)
            for q in (-1.05, 1.05): m.cyl((g * .58, .43, z + q), .43, .13, STEEL, 18); m.cyl((g * 1.0, .43, z + q), .15, .3, RUST, 8)
        for q in (-1.05, 1.05): m.cyl((0, .43, z + q), .08, 1.2, DARK, 6)
        m.box((0, .62, z), (1.9, .22, .6), DARK)
    if far: m.box((0, .62, 0), (2.3, .56, s['bog'] * 1.1), DARK)
    else:
        for i, (z, l, h) in enumerate([(-3.6, 1.7, .5), (-1.6, 1.5, .58), (.35, 1.6, .46), (2.2, 1.3, .56), (3.7, 1.2, .42)]):
            for g in (-1, 1): m.box((g * .82, y0 - .12 - h / 2, z * s['bog'] / 6.8 + g * .2), (.72, h, l), (DARK, STEEL, DARK, BLACK, DARK)[i])
        if head: m.box((0, .78, E - .1), (.3, .3, .5), DARK); m.box((0, .78, E + .16), (.42, .42, .14), BLACK)
    for z, l, w, h in s['ac']:
        if head and z + l / 2 > E - 1.6: continue
        m.box((0, yt + h / 2 - .06, z), (w, h, l), STEEL if kind == 'lrt' else ROOF, 'b')
        if not far:
            for q in (-.28, .28): m.box((0, yt + h - .045, z + q * l), (w * .72, .04, l * .3), DARK, 'b')
    if panto and not far:
        z, y = 6.1 if kind == 'krl' else 0, yt + .12; y = yt + (.24 if kind == 'krl' else .12)
        for g in (-1, 1):
            m.box((g * .55, y, z), (.12, .1, 1.5), DARK); m.bar((g * .5, y + .05, z - .6), (g * .3, y + .6, z + .55), .025, STEEL); m.bar((g * .3, y + .6, z + .55), (g * .12, y + 1.12, z - .25), .02, STEEL)
        for q in (-.18, .18): m.box((0, y + 1.14, z - .25 + q), (1.7, .04, .05), BLACK)
    me = bpy.data.meshes.new('x'); me.from_pydata([(x, -z, y) for x, y, z in m.v], [], m.f); u = me.uv_layers.new(name='UVMap')
    for l, (a, b) in zip(u.data, m.uv): l.uv = (a / 2048, 1 - b / 1024)
    for p, sm in zip(me.polygons, m.sm): p.use_smooth = sm
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); smooth = [v for f in bm.faces if f.smooth for v in f.verts]; bmesh.ops.remove_doubles(bm, verts=list(set(smooth)), dist=.0005); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(f"{kind}_{'ujung' if head else 'panto' if panto else 'tengah'}{'_jauh' if far else ''}", me); bpy.context.scene.collection.objects.link(o); print(o.name, len(me.polygons), flush=True); return o

bpy.ops.wm.read_factory_settings(use_empty=True); O = {}
for k in SPEC:
    for far in (False, True):
        for head, p in ((True, False), (False, False), (False, True)):
            if (far or k == 'lrt') and p: continue
            o = car(k, head, far, p); O[o.name] = o
bpy.ops.export_scene.gltf(filepath=A[0], export_format='GLB', export_materials='NONE', export_yup=True, export_apply=True)
if len(A) > 2: # pratinjau
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .62, .8, 1)
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3; sun.rotation_euler = (.8, .2, .6); sc.collection.objects.link(sun); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    for n, o in O.items(): o.hide_render = True
    sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 16; sc.render.resolution_x = 900; sc.render.resolution_y = 420; sc.view_settings.view_transform = 'Standard'
    from mathutils import Vector
    for k in SPEC:
        mt = bpy.data.materials.new(k); mt.use_nodes = True; nt = mt.node_tree; im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(f'{A[1]}/{k}.webp'); im.image.alpha_mode = 'CHANNEL_PACKED'; b = nt.nodes['Principled BSDF']; nt.links.new(im.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .4
        P = [O[f'{k}_ujung'], O[f'{k}_tengah'] if k == 'lrt' else O[f'{k}_panto']]
        for i, o in enumerate(P): o.data.materials.clear(); o.data.materials.append(mt); o.hide_render = False; o.location.y = i * (SPEC[k]['L'] + .4)
        for t, (loc, look, ang) in enumerate([((-7.5, -18.5, 3.2), (0, -7, 1.9), 48), ((-9, 6, 4.5), (0, 0, 2), 70)]):
            cam.location = loc; cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(ang); sc.render.filepath = f'{A[2]}/kr_{k}{t}.png'; bpy.ops.render.render(write_still=True)
        for o in P: o.hide_render = True
