#!/usr/bin/env python3
"""Model kedua Iron Man (Mark 50) dan Thor (Stormbreaker) dari FBX Marvel Future Fight ke GLB permainan.
  python3 scripts/mff-glb.py <folder MFF_IronMan_s04> assets/ironman2.glb
  python3 scripts/mff-glb.py <folder MFF_Thor_s08> assets/thor2.glb assets/thor.glb     (thor.glb = sumber gerakan diam, jalan, lari; butuh Pillow)
Rangka 3ds Max dirapikan: paha menempel ke pinggul (aslinya ke punggung), bahu ke dada (aslinya ke leher), tulang puntir dilebur ke lengan dan paha,
nama tulang memakai profil 'hik' (bones.js). Semua tulang tanpa putaran di pose bind; ruang: +y atas, +z depan, +x kiri."""
import array, glob, io, json, math, os, struct, sys, zlib
from PIL import Image, ImageChops, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]; THOR = len(sys.argv) > 3

# ---- vektor, kuaternion (x, y, z, w) ----
add = lambda a, b: [x + y for x, y in zip(a, b)]
sub = lambda a, b: [x - y for x, y in zip(a, b)]
mul = lambda a, k: [x * k for x in a]
dot = lambda a, b: sum(x * y for x, y in zip(a, b))
cross = lambda a, b: [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
unit = lambda a: mul(a, 1 / (math.sqrt(dot(a, a)) or 1))
lerp = lambda a, b, k: [x + (y - x) * k for x, y in zip(a, b)]
def ease(x, a, b): u = min(1, max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u)
def qmul(a, b): return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
conj = lambda q: [-q[0], -q[1], -q[2], q[3]]
def turn(q, v): t = mul(cross(q[:3], v), 2); return add(add(v, mul(t, q[3])), cross(q[:3], t))
def axis(a, ang): a = unit(a); s = math.sin(ang / 2); return [*mul(a, s), math.cos(ang / 2)]
def between(a, b): a, b = unit(a), unit(b); return unit([*cross(a, b), 1 + dot(a, b)])
def basis(x, y, z):  # putaran dengan kolom x, y, z
    m = [[x[i], y[i], z[i]] for i in range(3)]; t = m[0][0] + m[1][1] + m[2][2]
    if t > 0: s = math.sqrt(t + 1) * 2; return [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]
    i = max(range(3), key=lambda i: m[i][i]); j, k = (i + 1) % 3, (i + 2) % 3; s = math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]) * 2; q = [0] * 4
    q[i], q[j], q[k], q[3] = s / 4, (m[j][i] + m[i][j]) / s, (m[k][i] + m[i][k]) / s, (m[k][j] - m[j][k]) / s; return q

# ---- FBX biner ----
def fbx(path):
    d = open(path, 'rb').read(); H = '<QQQB' if struct.unpack_from('<I', d, 23)[0] >= 7500 else '<IIIB'
    def prop(p):
        t = chr(d[p]); p += 1
        if t in 'YCIFDL': f = '<' + {'Y': 'h', 'C': '?', 'I': 'i', 'F': 'f', 'D': 'd', 'L': 'q'}[t]; return struct.unpack_from(f, d, p)[0], p + struct.calcsize(f)
        if t in 'fdlib': _, packed, size = struct.unpack_from('<III', d, p); raw = d[p + 12:p + 12 + size]; return array.array({'l': 'q'}.get(t, t), zlib.decompress(raw) if packed else raw), p + 12 + size
        n = struct.unpack_from('<I', d, p)[0]; v = d[p + 4:p + 4 + n]; return (v.decode('utf8', 'replace') if t == 'S' else v), p + 4 + n
    def node(p):
        end, n, _, ln = struct.unpack_from(H, d, p); p += struct.calcsize(H)
        if not end: return None, p
        name, props, kids = d[p:p + ln].decode(), [], []; p += ln
        for _ in range(n): v, p = prop(p); props.append(v)
        while p < end:
            k, p = node(p)
            if not k: break
            kids.append(k)
        return (name, props, kids), end
    p, out = 27, {}
    while True:
        k, p = node(p)
        if not k: return out
        out[k[0]] = k
doc = fbx(glob.glob(SRC + '/*.fbx')[0]); objs = {k[1][0]: k for k in doc['Objects'][2]}; into = {}
for c in doc['Connections'][2]: into.setdefault(c[1][2], []).append(c[1][1])
label = lambda i: objs[i][1][1].split('\0')[0]
kid = lambda k, n: next((x[1][0] for x in k[2] if x[0] == n), None)
def deep(k, n): return next((x[1][0] for L in k[2] for x in L[2] if x[0] == n), None)
swap = lambda v: [v[0], v[2], -v[1]]  # z ke atas -> y ke atas

# ---- rangka baru: nama -> (nama Max, induk) ----
side = lambda s: 'Left' if s == 'L' else 'Right'
SKEL = {'Hips': ('Bip001 Pelvis', None), 'Spine': ('Bip001 Spine', 'Hips'), 'Spine1': ('Bip001 Spine1', 'Spine'), 'Neck': ('Bip001 Neck', 'Spine1'), 'Head': ('Bip001 Head', 'Neck')}
for s in 'LR':
    n = side(s); chain = [('Shoulder', 'Clavicle', 'Spine1'), ('Arm', 'UpperArm', 'Shoulder'), ('ForeArm', 'Forearm', 'Arm'), ('Hand', 'Hand', 'ForeArm'), ('UpLeg', 'Thigh', 'Hips'), ('Leg', 'Calf', 'UpLeg'), ('Foot', 'Foot', 'Leg'), ('ToeBase', 'Toe0', 'Foot'), ('HandThumb1', 'Finger0', 'Hand'), ('HandThumb2', 'Finger01', 'HandThumb1')]
    for i, f in enumerate(['Middle'] if THOR else ['Index', 'Middle', 'Ring', 'Pinky']): chain += [(f'Hand{f}1', f'Finger{i + 1}', 'Hand'), (f'Hand{f}2', f'Finger{i + 1}1', f'Hand{f}1')]
    for a, b, p in chain: SKEL[n + a] = (f'Bip001 {s} {b}', p if p in ('Spine1', 'Hips') else n + p)
if THOR:
    for c in 'BLR':
        for i in range(1, 5): SKEL[f'Cloak{c}{i}'] = (f'Bone_cloak_{c}_0{i}', f'Cloak{c}{i - 1}' if i > 1 else 'Spine1')
    for c, ids in (('F', (1, 2, 3)), ('L', (4, 5)), ('R', (6, 7))):
        for i, k in enumerate(ids): SKEL[f'Cloth{c}{i + 1}'] = (f'cloth Bone00{k}', f'Cloth{c}{i}' if i else 'Hips')
    for c, a in zip('ABCDEF', (1, 4, 7, 10, 13, 16)):
        for i in range(3): SKEL[f'Hair{c}{i + 1}'] = (f'hair bone0{a + i:02d}', f'Hair{c}{i}' if i else 'Head')
back = {m: n for n, (m, _) in SKEL.items()}; at = {}
MERGE = {'Jaw Bone001': 'Head', **{b: 'Head' for b in ('Bone eye01', 'Bone eye02', 'Bone eye01(mirrored)', 'Bone eye02(mirrored)')}}
for s in 'LR': MERGE.update({f'Bip001 {s}UpArmTwist': side(s) + 'Arm', f'Bip001 {s}ThighTwist': side(s) + 'UpLeg', f'Bip001 {s} ForeTwist9': side(s) + 'ForeArm'})
def share(bone, v):  # tulang bantu zirah di pangkal paha dan bahu: dibagi menurut letak titiknya, supaya mengikuti kaki dan lengan tanpa robek
    if bone in ('Bone007', 'Bone010'): k = ease(-v[1], -1.1, -.86); s = 'Left' if bone == 'Bone007' else 'Right'; return [('Hips', 1 - k), (s + 'UpLeg', k)]
    if bone in ('Bone001', 'Bone004'): k = ease(abs(v[0]), .22, .34); s = 'Left' if bone == 'Bone001' else 'Right'; return [(s + 'Shoulder', 1 - k), (s + 'Arm', k)]
    return [(MERGE.get(bone) or back.get(bone) or bone, 1)]

# ---- bentuk: satu titik satu uv ----
WEAPON, meshes = 'BoneW_01', []
for i, g in objs.items():
    if g[0] != 'Geometry': continue
    skin = next((s for s in into.get(i, []) if objs.get(s, [0])[0] == 'Deformer'), None); mesh = next((m for m in objs if i in into.get(m, []) and objs[m][0] == 'Model'), None)
    if not skin or (not THOR and label(mesh) != 'hero_ironman01_S04'): continue  # senjata nano dan efek Iron Man tidak dipakai
    V = [swap(v) for v in zip(*[iter(kid(g, 'Vertices'))] * 3)]; N = [unit(swap(v)) for v in zip(*[iter(deep(g, 'Normals'))] * 3)]; UV = list(zip(*[iter(deep(g, 'UV'))] * 2)); W = [{} for _ in V]; lids = set()
    for c in into[skin]:
        bone = label(next(b for b in into[c] if objs[b][0] == 'Model')); link = kid(objs[c], 'TransformLink')
        if bone in back: at.setdefault(back[bone], list(link[12:15]))
        for j, w in zip(kid(objs[c], 'Indexes') or [], kid(objs[c], 'Weights') or []):
            if bone.startswith('Bone eye'): lids.add(j)
            for n, k in share(bone, V[j]): W[j][n] = W[j].get(n, 0) + w * k
    tris, poly = [], []
    for x in kid(g, 'PolygonVertexIndex'):
        poly.append(x if x >= 0 else ~x)
        if x < 0: tris += [(poly[0], poly[k], poly[k + 1]) for k in range(1, len(poly) - 1)]; poly = []
    meshes.append((label(mesh), V, N, UV, W, tris, lids))
assert all(b in at for b in SKEL), [b for b in SKEL if b not in at]
nodes = [{'name': 'Rangka'}]; index = {}; world = {}
def bone(name, parent, pos, q=(0, 0, 0, 1), s=1):  # pos di ruang model; q dan s hanya untuk senjata (induknya tidak berputar)
    index[name] = len(nodes); world[name] = (pos, list(q), s); nodes.append({'name': f'{name}_{len(nodes)}'}); up = nodes[index[parent]] if parent else nodes[0]; up.setdefault('children', []).append(index[name]); p, pq, ps = world[parent] if parent else ([0, 0, 0], [0, 0, 0, 1], 1)
    n = nodes[index[name]]; n['translation'] = mul(turn(conj(pq), sub(pos, p)), 1 / ps)
    if s != ps: n['scale'] = [s / ps] * 3
    if q != tuple(pq) and list(q) != pq: n['rotation'] = qmul(conj(pq), list(q))
for n, (_, p) in SKEL.items(): bone(n, p, at[n])

def palm(s):  # arah jari, arah hadap telapak, arah ibu jari (cara yang sama dengan rig.js)
    w, t = at[s + 'Hand'], at[s + 'HandThumb1']; f = unit(sub(at[s + 'HandMiddle1'], w)); t = sub(t, w); t = unit(sub(t, mul(f, dot(t, f)))); return f, mul(cross(t, f), 1 if s == 'Right' else -1), t
if THOR:  # Stormbreaker di kerangka palu thor.js: gagang +y, kepala di 0,33, ujung gagang -0,4, kepala memanjang di z (mata kapak +z)
    V = next(m for m in meshes if m[0].endswith('04')); ids = [i for i, w in enumerate(V[4]) if w.get(WEAPON, 0) > .5]; P = [V[1][i] for i in ids]
    low = min(p[1] for p in P); high = max(p[1] for p in P); rod = [p for p in P if p[1] < lerp([low], [high], .6)[0]]; mid = [sum(p[k] for p in rod) / len(rod) for k in range(3)]; head = [p for p in P if p[1] > lerp([low], [high], .75)[0]]
    centre = (min(p[1] for p in head) + high) / 2; U = (centre - low) / .75; SIZE = .8; f, n, t = palm('Right')
    q = basis(cross(t, f), t, f); hold = add(add(at['RightHand'], mul(sub(at['RightHandMiddle1'], at['RightHand']), .9)), mul(n, .035)); origin = add(hold, mul(t, .1 * U * SIZE))  # titik genggam GRIP = -0,1
    for name, up in (('weapon_r', 'RightHand'), ('Weapon_Align', 'weapon_r'), ('Weapon_Hammer', 'Weapon_Align')): bone(name, up, origin, q, U * SIZE)
    for name, z in (('Hammer2', -1), ('Hammer3', 1)): bone(name, 'Weapon_Align', add(origin, turn(q, [0, .33 * U * SIZE, z * .3 * U * SIZE])), q, U * SIZE)
    for i in ids:
        x, y, z = sub(V[1][i], [mid[0], centre - .33 * U, mid[2]]); V[1][i] = add(origin, mul(turn(q, [-z, y, x]), SIZE)); a, b, c = V[2][i]; V[2][i] = turn(q, [-c, b, a]); V[4][i] = {'Weapon_Hammer': 1}
    print('kapak: satuan', round(U * SIZE, 3), 'gagang', round(high - low, 2))

# ---- bahan ----
chunks, views, accs = [], [], []
def blob(b): chunks.append(b + b'\0' * (-len(b) % 4)); views.append({'buffer': 0, 'byteOffset': sum(map(len, chunks[:-1])), 'byteLength': len(b)}); return len(views) - 1
def acc(rows, kind, ct=5126, bounds=False):
    f = {5126: 'f', 5123: 'H', 5121: 'B', 5125: 'I'}[ct]; flat = [x for r in rows for x in (r if hasattr(r, '__len__') else (r,))]
    a = {'bufferView': blob(array.array(f, flat).tobytes()), 'componentType': ct, 'count': len(rows), 'type': kind}
    if bounds: a['min'], a['max'] = ([m(r[k] for r in rows) for k in range(len(rows[0]))] for m in (min, max)) if hasattr(rows[0], '__len__') else ([min(rows)], [max(rows)])
    accs.append(a); return len(accs) - 1
images, materials = [], []
def tex(img, **o): b = io.BytesIO(); img.save(b, 'WEBP', method=6, **(o or {'quality': 90})); images.append({'mimeType': 'image/webp', 'bufferView': blob(b.getvalue())}); return {'index': len(images) - 1}
def material(name, file, metal, rough, lift=1, bump=1.6, glow=False, cache={}):
    """metal, rough = (nilai di bagian kusam, nilai di bagian mengilap) menurut peta kilap aslinya"""
    base = Image.open(f'{SRC}/{file}.png').convert('RGB'); gloss = Image.open(f'{SRC}/{file}_sp.png').convert('RGB'); N = 1024
    if file not in cache:
        big = base.resize((N, N), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2, 90, 2)); hi = base.convert('L').resize((N, N), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.8)); hi = ImageChops.subtract(hi, hi.filter(ImageFilter.GaussianBlur(14)), 1, 128)
        dx, dy = (ImageChops.subtract(ImageChops.offset(hi, *a), ImageChops.offset(hi, *b), 1 / bump, 128) for a, b in (((1, 0), (-1, 0)), ((0, -1), (0, 1))))  # relief halus dari garis panel yang dilukis
        calm = [round(128 + (1 if i > 128 else -1) * max(0, abs(i - 128) - 4)) for i in range(256)]; rim = Image.new('L', (N, N), 0); rim.paste(255, (40, 40, N - 40, N - 40)); rim = rim.filter(ImageFilter.GaussianBlur(10))  # bintik tekstur dibuang; di tepi gambar relief memudar, di sanalah separuh badan bertemu cerminannya
        dx, dy = (Image.composite(d.point(calm), Image.new('L', (N, N), 128), rim) for d in (dx, dy))
        cache[file] = [tex(big.point([round(255 * (i / 255) ** lift) for i in range(256)] * 3)), tex(Image.merge('RGB', (dx, dy, Image.new('L', (N, N), 235))), quality=88)]
        if glow:  # reaktor, mata, dan garis nano: biru muda terang
            r, g, b = big.split(); lit = ImageChops.multiply(ImageChops.subtract(b, r).point([min(255, max(0, i - 50) * 4) for i in range(256)]), g.point([min(255, max(0, i - 110) * 4) for i in range(256)])).filter(ImageFilter.GaussianBlur(1)); cache[file].append(tex(Image.composite(big, Image.new('RGB', (N, N)), lit)))
    shine = gloss.split()[1 if not THOR else 0].resize((N // 2, N // 2), Image.BICUBIC) if not THOR else gloss.convert('L').resize((N // 2, N // 2), Image.BICUBIC)
    ramp = lambda a, b: shine.point([round(255 * (a + (b - a) * min(1, i / 170))) for i in range(256)])
    m = {'name': name, 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': cache[file][0], 'metallicRoughnessTexture': tex(Image.merge('RGB', (Image.new('L', shine.size, 255), ramp(*rough), ramp(*metal))), quality=85)}, 'normalTexture': {**cache[file][1], 'scale': 0.7}}
    if glow: m.update(emissiveTexture=cache[file][2], emissiveFactor=[1, 1, 1], extensions={'KHR_materials_emissive_strength': {'emissiveStrength': 2.2}})
    materials.append(m); return len(materials) - 1
parts = []
for name, V, N, UV, W, tris, lids in meshes:
    kind = name[-2:]; groups = {}
    top = [max(w, key=w.get) for w in W]
    for t in tris:
        b = [top[i] for i in t]
        g = 'Tubuh' if not THOR else {'01': 'Body', '02': 'Equip'}.get(kind) or (('Eyes_01' if lids.issuperset(t) else 'Hair' if sum(x.startswith('Hair') for x in b) > 1 else 'Head') if kind == '03' else 'Hammer' if b[0] == 'Weapon_Hammer' else 'Cape'); groups.setdefault(g, []).append(t)
    for g, ts in groups.items():
        used = sorted({i for t in ts for i in t}); new = {i: k for k, i in enumerate(used)}; J, K = [], []
        for i in used: best = sorted(W[i].items(), key=lambda x: -x[1])[:4]; s = sum(w for _, w in best); best += [('Hips', 0)] * (4 - len(best)); J.append([index[n] - 1 for n, _ in best]); K.append([w / s for _, w in best])
        mat = {'Tubuh': ('hero_ironman01_S04', (.82, .95), (.5, .2), .8, 1.6, True), 'Body': ('hero_thor01_s08_01', (.1, .75), (.72, .34), .72), 'Equip': ('hero_thor01_s08_02', (.45, .95), (.62, .26), .8), 'Head': ('hero_thor01_s08_03', (0, 0), (.78, .55), .9, .8), 'Hair': ('hero_thor01_s08_03', (0, 0), (.8, .5), .9, .8), 'Eyes_01': ('hero_thor01_s08_03', (0, 0), (.3, .2), .9, .1), 'Cape': ('hero_thor01_s08_04', (0, 0), (.92, .75), .85, .6), 'Hammer': ('hero_thor01_s08_04', (.55, .9), (.6, .3), .75)}[g]
        parts.append({'attributes': {'POSITION': acc([V[i] for i in used], 'VEC3', bounds=True), 'NORMAL': acc([N[i] for i in used], 'VEC3'), 'TEXCOORD_0': acc([(UV[i][0], 1 - UV[i][1]) for i in used], 'VEC2'), 'JOINTS_0': acc(J, 'VEC4', 5123), 'WEIGHTS_0': acc(K, 'VEC4')}, 'indices': acc([new[i] for t in ts for i in t], 'SCALAR', 5125), 'material': material(g, *mat)})
        print(g, len(used), 'titik', len(ts), 'segitiga')
ibm = []
for n in index:
    p, q, s = world[n]; c = [mul(turn(conj(q), e), 1 / s) for e in ([1, 0, 0], [0, 1, 0], [0, 0, 1])]; o = mul(turn(conj(q), p), -1 / s); ibm.append([*c[0], 0, *c[1], 0, *c[2], 0, *o, 1])
ibm = acc(ibm, 'MAT4'); meshnodes = []
for p in parts: nodes.append({'name': materials[p['material']]['name'], 'mesh': len(meshnodes), 'skin': 0}); meshnodes.append(len(nodes) - 1)

# ---- gerakan: thor.glb -> badan ini (selisih terhadap pose istirahat, ruas lengan dan kaki disejajarkan dulu) ----
animations = []
if THOR:
    raw = open(sys.argv[3], 'rb').read(); n = struct.unpack_from('<I', raw, 12)[0]; g = json.loads(raw[20:20 + n]); body = raw[28 + n:]; G = g['nodes']; parent = {c: i for i, x in enumerate(G) for c in x.get('children', [])}
    def read(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; assert a['componentType'] == 5126 and v.get('byteStride', 4 * k) == 4 * k
        f = array.array('f', body[(o := v.get('byteOffset', 0) + a.get('byteOffset', 0)):o + 4 * k * a['count']]); return list(zip(*[iter(f)] * k)) if k > 1 else list(f)
    def matq(m): s = [math.sqrt(dot(m[i:i + 3], m[i:i + 3])) for i in (0, 4, 8)]; return list(m[12:15]), basis(*(mul(m[i:i + 3], 1 / s[k]) for k, i in enumerate((0, 4, 8)))), s
    rest = [matq(x['matrix']) if 'matrix' in x else (x.get('translation', [0, 0, 0]), x.get('rotation', [0, 0, 0, 1]), x.get('scale', [1, 1, 1])) for x in G]
    find = lambda key: next(i for i, x in enumerate(G) if x.get('name', '').startswith(key))
    def pose(local):  # posisi dan putaran dunia tiap simpul (skalanya seragam)
        memo = {}
        def go(i):
            if i not in memo:
                t, q, s = local(i); p = parent.get(i)
                if p is None: memo[i] = (list(t), list(q), s[0])
                else: P, Q, S = go(p); memo[i] = (add(P, mul(turn(Q, t), S)), qmul(Q, q), S * s[0])
            return memo[i]
        return go
    R = pose(lambda i: rest[i]); low = lambda s: 'l' if s == 'Left' else 'r'
    pairs = {'Hips': 'pelvis_', 'Spine': 'spine_03_', 'Spine1': 'spine_05_', 'Neck': 'neck_01_', 'Head': 'head_'}
    for s in ('Left', 'Right'): pairs.update({s + a: f'{b}_{low(s)}_' for a, b in (('Shoulder', 'clavicle'), ('Arm', 'upperarm'), ('ForeArm', 'lowerarm'), ('Hand', 'hand'), ('UpLeg', 'thigh'), ('Leg', 'calf'), ('Foot', 'foot'), ('ToeBase', 'ball'))})
    pairs = {k: find(v) for k, v in pairs.items()}; src = lambda n: R(pairs[n])[0]; fix = {}
    flat = lambda v: [v[0], 0, v[2]]
    for s in ('Left', 'Right'):
        for a, b in (('Arm', 'ForeArm'), ('ForeArm', 'Hand'), ('UpLeg', 'Leg'), ('Leg', 'Foot')): fix[s + a] = between(sub(at[s + b], at[s + a]), sub(src(s + b), src(s + a)))
        fix[s + 'Foot'] = fix[s + 'ToeBase'] = between(flat(sub(at[s + 'ToeBase'], at[s + 'Foot'])), flat(sub(src(s + 'ToeBase'), src(s + 'Foot'))))
        w, k = src(s + 'Hand'), low(s); f = unit(sub(R(find(f'middle_01_{k}_'))[0], w)); t = sub(R(find(f'thumb_01_{k}_'))[0], w); t = unit(sub(t, mul(f, dot(t, f)))); F, _, T = palm(s)
        fix[s + 'Hand'] = qmul(basis(f, t, cross(f, t)), conj(basis(F, T, cross(F, T))))
    hips = lambda P: (P('LeftUpLeg')[1] + P('RightUpLeg')[1]) / 2; floor = min(src('LeftToeBase')[1], src('RightToeBase')[1]) - at['LeftToeBase'][1]; ratio = hips(at.get) / (hips(src) - floor)
    for clip in g['animations']:
        if not clip['name'].startswith(('Idle', 'Walk', 'Run')): continue
        tracks = {}; end = 0
        for c in clip['channels']: sm = clip['samplers'][c['sampler']]; ts = read(sm['input']); end = max(end, ts[-1]); tracks[c['target']['node'], c['target']['path']] = (ts, read(sm['output']))
        def value(i, path, t, base):
            if (i, path) not in tracks: return base
            ts, vs = tracks[i, path]; k = next((k for k in range(len(ts) - 1) if t < ts[k + 1]), len(ts) - 1)
            if k == len(ts) - 1: return vs[k]
            u = max(0, (t - ts[k]) / (ts[k + 1] - ts[k])); a, b = vs[k], vs[k + 1]; return lerp(a, b, u) if path != 'rotation' else unit(lerp(a, mul(b, -1) if dot(a, b) < 0 else b, u))
        times = [i / 30 for i in range(int(end * 30 + 1e-4) + 1)]; rot = {n: [] for n in pairs}; pos = []
        for t in times:
            Q = pose(lambda i: (value(i, 'translation', t, rest[i][0]), value(i, 'rotation', t, rest[i][1]), rest[i][2])); W = {}
            for n, i in pairs.items(): W[n] = qmul(qmul(Q(i)[1], conj(R(i)[1])), fix.get(n, [0, 0, 0, 1]))
            for n in pairs:
                up = SKEL[n][1]; q = unit(qmul(conj(W[up]), W[n]) if up else W[n]); last = rot[n][-1] if rot[n] else q; rot[n].append(mul(q, -1) if dot(q, last) < 0 else q)
            pos.append([at['Hips'][0], at['Hips'][1] + (Q(pairs['Hips'])[0][1] - src('Hips')[1]) * ratio, at['Hips'][2]])
        T = acc(times, 'SCALAR', bounds=True); samplers, channels = [], []
        def track(name, path, rows, kind, time=T): samplers.append({'input': time, 'output': acc(rows, kind)}); channels.append({'sampler': len(samplers) - 1, 'target': {'node': index[name], 'path': path}})
        for n, r in rot.items(): track(n, 'rotation', r, 'VEC4')
        track('Hips', 'translation', pos, 'VEC3')
        for s, k in (('Right', 1), ('Left', .45)):  # kanan menggenggam gagang, kiri setengah mengepal
            f, nrm, t = palm(s); a = cross(f, nrm)
            for b, ang in ((f'{s}HandMiddle1', 1.35), (f'{s}HandMiddle2', 1.35), (f'{s}HandThumb1', .5), (f'{s}HandThumb2', .6)): track(b, 'rotation', [axis(a, ang * k)] * len(times), 'VEC4')
        animations.append({'name': clip['name'], 'samplers': samplers, 'channels': channels}); print(clip['name'], len(times), 'bingkai')

data = b''.join(chunks); gltf = {'asset': {'version': '2.0', 'generator': 'mff-glb.py'}, 'extensionsUsed': ['EXT_texture_webp', 'KHR_materials_emissive_strength'], 'scene': 0, 'scenes': [{'nodes': [0, *meshnodes]}], 'nodes': nodes, 'meshes': [{'name': materials[p['material']]['name'], 'primitives': [p]} for p in parts], 'skins': [{'joints': list(index.values()), 'inverseBindMatrices': ibm, 'skeleton': 0}],
    'materials': materials, 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(len(images))], 'images': images, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(data)}]}
if animations: gltf['animations'] = animations
J = json.dumps(gltf, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(data)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(data), 0x004E4942) + data); print(OUT, os.path.getsize(OUT) // 1024, 'KB', len(index), 'tulang')
