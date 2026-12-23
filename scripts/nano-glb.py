#!/usr/bin/env python3
"""Senjata nano Iron Man Mark 50 (jurus 3, nano.js) dari FBX Marvel Future Fight: bilah melengkung tiga ruas dan meriam lengan.
  python3 scripts/nano-glb.py <folder MFF_IronMan_s04> assets/nano.glb
Bilah: tegak di +y, sel cahaya menghadap +z, engsel di sambungan ruasnya. Meriam: siku di titik asal, laras ke +z sepanjang 1."""
import os
code = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mff-glb.py')).read()
exec(code.split('# ---- rangka baru')[0]); exec('# ---- bahan ----' + code.split('# ---- bahan ----')[1].split('def material(')[0])  # pembaca FBX dan penulis GLB yang sama

g = next(objs[i] for m in objs if objs[m][0] == 'Model' and label(m) == 'hero_ironman01_S04_wp4' for i in into[m] if objs[i][0] == 'Geometry')
V = [swap(v) for v in zip(*[iter(kid(g, 'Vertices'))] * 3)]; N = [unit(swap(v)) for v in zip(*[iter(deep(g, 'Normals'))] * 3)]; UV = list(zip(*[iter(deep(g, 'UV'))] * 2)); tris, poly = [], []
for x in kid(g, 'PolygonVertexIndex'):
    poly.append(x if x >= 0 else ~x)
    if x < 0: tris += [(poly[0], poly[k], poly[k + 1]) for k in range(1, len(poly) - 1)]; poly = []
def piece(ok):  # potongan tersambung terbesar di antara segitiga yang lolos
    ts = [t for t in tris if all(ok(*V[i]) for i in t)]; up = {}; spot = {}
    def root(a):
        while up.setdefault(a, a) != a: a = up[a]
        return a
    for t in ts:
        for i in t: up[root(i)] = root(spot.setdefault(tuple(round(x, 4) for x in V[i]), i)); up[root(i)] = root(t[0])
    best = {}
    for t in ts: best.setdefault(root(t[0]), []).append(t)
    return max(best.values(), key=len)

base = Image.open(f'{SRC}/hero_ironman01_S04_wp4.png').convert('RGB').resize((512, 512), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 80, 2)); r, gr, b = base.split()
cyan = ImageChops.multiply(ImageChops.subtract(b, r).point([min(255, max(0, i - 45) * 4) for i in range(256)]), gr.point([min(255, max(0, i - 90) * 4) for i in range(256)])); white = ImageChops.darker(r, b).point([min(255, max(0, i - 150) * 5) for i in range(256)])
colour, black = tex(base), Image.new('RGB', base.size); materials = []
for name, lit in (('Meriam', cyan), ('Bilah', ImageChops.lighter(cyan, white))):
    materials.append({'name': name, 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': colour, 'metallicFactor': .7, 'roughnessFactor': .38}, 'emissiveTexture': tex(Image.composite(Image.new('RGB', base.size, (150, 225, 255)), black, lit.filter(ImageFilter.GaussianBlur(1)))), 'emissiveFactor': [1, 1, 1]})
meshes, nodes = [], []
def mesh(name, ts, place, spin, mat):
    used = sorted({i for t in ts for i in t}); new = {i: k for k, i in enumerate(used)}; print(name, len(used), 'titik', len(ts), 'segitiga')
    meshes.append({'primitives': [{'attributes': {'POSITION': acc([place(V[i]) for i in used], 'VEC3', bounds=True), 'NORMAL': acc([unit(spin(N[i])) for i in used], 'VEC3'), 'TEXCOORD_0': acc([(UV[i][0], 1 - UV[i][1]) for i in used], 'VEC2')}, 'indices': acc([new[i] for t in ts for i in t], 'SCALAR', 5125), 'material': mat}]}); nodes.append({'name': name, 'mesh': len(meshes) - 1})

arm = piece(lambda x, y, z: x > .3 and y < 1.5 and z > -.25); ids = {i for t in arm for i in t}
mid = lambda lo, hi: [(min(V[i][k] for i in ids if lo <= V[i][1] < hi) + max(V[i][k] for i in ids if lo <= V[i][1] < hi)) / 2 for k in range(3)]
z = unit(sub(mid(-.1, .2), mid(1.1, 1.4))); y = unit(sub([1, 0, 0], mul(z, z[0]))); x = cross(y, z); o = mid(1.1, 1.4); along = [dot(sub(V[i], o), z) for i in ids]; lo, hi = min(along), max(along)
into_arm = lambda v: [dot(v, x), dot(v, y), dot(v, z)]
mesh('Meriam', arm, lambda v: (lambda p: [p[0], p[1], (p[2] - lo) / (hi - lo)])(into_arm(sub(v, o))), into_arm, 0)

blade = piece(lambda x, y, z: .58 < x < .78 and y > 1.4 and z < -.04); ids = {i for t in blade for i in t}; c = [(min(V[i][k] for i in ids) + max(V[i][k] for i in ids)) / 2 for k in range(3)]; ys = sorted({round(V[i][1], 3) for i in ids}); print('tinggi titik bilah', ys)
LOW, HIGH = 1.75, 1.935; cy = lambda t: sum(V[i][1] for i in t) / 3
for name, ok, hinge in (('BilahTengah', lambda t: LOW <= cy(t) <= HIGH, None), ('BilahAtas', lambda t: cy(t) > HIGH, HIGH), ('BilahBawah', lambda t: cy(t) < LOW, LOW)):
    ts = [t for t in blade if ok(t)]; near = [V[i][2] for i in ids if hinge and abs(V[i][1] - hinge) < .03]; at = [c[0], hinge, max(near)] if hinge else c
    mesh(name, ts, lambda v: sub(v, at), lambda n: n, 1)
    if hinge: nodes[-1]['translation'] = sub(at, c); nodes[1].setdefault('children', []).append(len(nodes) - 1)

data = b''.join(chunks); doc = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0, 1]}], 'nodes': nodes, 'meshes': meshes, 'materials': materials, 'textures': [{'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(len(images))], 'images': images, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(data)}], 'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp']}
j = json.dumps(doc, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(data)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(data), 0x004E4942) + data); print(OUT, len(data) // 1024, 'KB')
