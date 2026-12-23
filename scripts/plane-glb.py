"""Pesawat kargo untuk pembukaan Iron Man: assets/an26.glb dari "Antonov An-26 - full interior" (42manako, CC BY 4.0).
Titik nol = engsel pintu belakang di lantai kabin; x melintang, y ke atas, z ke ekor, dalam meter. Pintu belakang jadi simpul sendiri ("door").
Dibuang: garis tepi tak terlihat, roda pendarat (pesawatnya sedang terbang), rak tong di tengah kabin (menghalangi jalan keluar).
python3 scripts/plane-glb.py unduhan.glb assets/an26.glb (butuh Pillow)"""
import io, json, struct, sys
from array import array
from PIL import Image

raw = open(sys.argv[1], 'rb').read()
n = struct.unpack_from('<I', raw, 12)[0]
doc, data = json.loads(raw[20:20 + n]), raw[28 + n:]
K, HINGE, Q = 0.0243, (-4.25, 1.62, 6.5), 1500  # skala ke meter, engsel (meter, sebelum digeser), langkah per meter untuk posisi int16

def mul(a, b): return [sum(a[k * 4 + r] * b[c * 4 + k] for k in range(4)) for c in range(4) for r in range(4)]
def local(nd):
    if 'matrix' in nd: return nd['matrix']
    assert 'rotation' not in nd, 'simpul berputar belum didukung'
    s, t = nd.get('scale', [1, 1, 1]), nd.get('translation', [0, 0, 0])
    return [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, *t, 1]
def read(i):
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]
    code, width = {5125: 'I', 5126: 'f'}[a['componentType']], {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    at, step = v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride', 0) or 4 * width
    out = array(code)
    if step == 4 * width: out.frombytes(data[at:at + a['count'] * step])
    else:
        for k in range(a['count']): out.frombytes(data[at + k * step:at + k * step + 4 * width])
    return out

# ruang pintu: di belakang engsel, di antara dinding, di bawah bidang miring lantainya (nilai >= 0 = di dalam). Segitiga di batasnya dipotong rapi
SIDES = [lambda p: p[2], lambda p: 4.35 - p[2], lambda p: 1.27 - p[0], lambda p: 1.27 + p[0], lambda p: 0.06 + p[2] * 0.47 - p[1]]
def cut(poly, side):  # titik = (x, y, z, nx, ny, nz, u, v); hasil: bagian dalam, bagian luar
    halves = [], []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        da, db = side(a), side(b); halves[da < 0].append(a)
        if (da < 0) != (db < 0): k = da / (da - db); c = tuple(u + (w - u) * k for u, w in zip(a, b)); halves[0].append(c); halves[1].append(c)
    return halves
def dropped(tri):
    low = max(p[1] for p in tri) < -0.62  # roda dan kakinya, di bawah perut pesawat
    rack = max(p[1] for p in tri) > 0.02 and all(abs(p[0]) < 0.95 and -0.05 < p[1] < 1.15 and -4.8 < p[2] < -1.2 for p in tri)
    return low or rack

groups = {}  # (pintu?, bahan) -> titik unik dan indeks
def walk(i, m):
    nd = doc['nodes'][i]; m = mul(m, local(nd))
    if 'mesh' in nd:
        for pr in doc['meshes'][nd['mesh']]['primitives']:
            mat = pr['material']
            if pr.get('mode', 4) != 4: continue
            P, N, ix = read(pr['attributes']['POSITION']), read(pr['attributes']['NORMAL']), read(pr['indices'])
            T = read(pr['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in pr['attributes'] and 'baseColorTexture' in doc['materials'][mat]['pbrMetallicRoughness'] else None
            def at(k):
                x, y, z = P[k * 3:k * 3 + 3]; return tuple((m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]) * K - HINGE[r] for r in range(3))
            def normal(k):
                x, y, z = N[k * 3:k * 3 + 3]; v = [m[r] * x + m[4 + r] * y + m[8 + r] * z for r in range(3)]; l = sum(c * c for c in v) ** 0.5 or 1; return tuple(round(c / l * 127) for c in v)
            for t in range(0, len(ix), 3):
                tri = [(*at(k), *normal(k), *((T[k * 2], T[k * 2 + 1]) if T else ())) for k in ix[t:t + 3]]
                if doc['materials'][mat]['name'] == 'Material__45' or dropped(tri): continue  # 45 = tong
                rest, pieces = tri, []
                for side in SIDES:
                    rest, outer = cut(rest, side)
                    if len(outer) > 2: pieces.append((False, outer))
                    if len(rest) < 3: break
                else: pieces.append((True, rest))
                if not any(d for d, _ in pieces): pieces = [(False, tri)]
                for door, poly in pieces:
                    seen, order = groups.setdefault((door, mat), ({}, []))
                    ids = [seen.setdefault((*(round(c * Q) for c in p[:3]), *(round(c) for c in p[3:6]), *p[6:]), len(seen)) for p in poly]
                    for k in range(1, len(ids) - 1): order += [ids[0], ids[k], ids[k + 1]]
    for c in nd.get('children', []): walk(c, m)
for i in doc['scenes'][doc.get('scene', 0)]['nodes']: walk(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])

body, views, accessors, materials, textures, images = b'', [], [], [], [], []
def view(chunk, stride=None):
    global body
    views.append({'buffer': 0, 'byteOffset': len(body), 'byteLength': len(chunk), **({'byteStride': stride} if stride else {})}); body += chunk + b'\0' * (-len(chunk) % 4); return len(views) - 1
mats = {}
def material(i):
    if i in mats: return mats[i]
    src = doc['materials'][i]; pbr = src['pbrMetallicRoughness']; out = {'name': src['name'], 'pbrMetallicRoughness': {k: v for k, v in pbr.items() if k == 'baseColorFactor'}, **({'alphaMode': 'BLEND'} if src.get('alphaMode') == 'BLEND' else {})}
    if 'baseColorTexture' in pbr:
        v = doc['bufferViews'][doc['images'][doc['textures'][pbr['baseColorTexture']['index']]['source']]['bufferView']]
        pic = Image.open(io.BytesIO(data[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB'); pic.thumbnail((1024, 1024), Image.LANCZOS)
        buf = io.BytesIO(); pic.save(buf, 'WEBP', quality=82)
        images.append({'mimeType': 'image/webp', 'bufferView': view(buf.getvalue())}); textures.append({'extensions': {'EXT_texture_webp': {'source': len(images) - 1}}}); out['pbrMetallicRoughness']['baseColorTexture'] = {'index': len(textures) - 1}
    materials.append(out); mats[i] = len(materials) - 1; return mats[i]
parts = {False: [], True: []}
for (door, mat), (verts, ix) in sorted(groups.items()):
    keys = list(verts); attr = {}
    pos = [k[:3] for k in keys]
    accessors.append({'bufferView': view(b''.join(struct.pack('<3hxx', *p) for p in pos), 8), 'componentType': 5122, 'count': len(pos), 'type': 'VEC3', 'min': [min(p[a] for p in pos) for a in range(3)], 'max': [max(p[a] for p in pos) for a in range(3)]}); attr['POSITION'] = len(accessors) - 1
    accessors.append({'bufferView': view(b''.join(struct.pack('<3bx', *k[3:6]) for k in keys), 4), 'componentType': 5120, 'normalized': True, 'count': len(keys), 'type': 'VEC3'}); attr['NORMAL'] = len(accessors) - 1
    if len(keys[0]) > 6: accessors.append({'bufferView': view(b''.join(struct.pack('<2f', *k[6:]) for k in keys)), 'componentType': 5126, 'count': len(keys), 'type': 'VEC2'}); attr['TEXCOORD_0'] = len(accessors) - 1
    small = len(keys) < 65536; accessors.append({'bufferView': view(struct.pack(f'<{len(ix)}{"H" if small else "I"}', *ix)), 'componentType': 5123 if small else 5125, 'count': len(ix), 'type': 'SCALAR'})
    parts[door].append({'attributes': attr, 'indices': len(accessors) - 1, 'material': material(mat)})
assert parts[True], 'pintu belakang tidak ketemu'
s = [1 / Q] * 3
out = {'asset': {'version': '2.0', 'copyright': 'Antonov An-26 - full interior oleh 42manako, CC BY 4.0'}, 'extensionsUsed': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'extensionsRequired': ['KHR_mesh_quantization', 'EXT_texture_webp'],
       'scene': 0, 'scenes': [{'nodes': [0, 1]}], 'nodes': [{'name': 'hull', 'mesh': 0, 'scale': s}, {'name': 'door', 'mesh': 1, 'scale': s}], 'meshes': [{'primitives': parts[False]}, {'primitives': parts[True]}],
       'materials': materials, 'textures': textures, 'images': images, 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(body)}]}
head = json.dumps(out, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
glb = struct.pack('<III', 0x46546C67, 2, 28 + len(head) + len(body)) + struct.pack('<II', len(head), 0x4E4F534A) + head + struct.pack('<II', len(body), 0x004E4942) + body
open(sys.argv[2], 'wb').write(glb)
print(f'{len(raw) / 1e6:.1f} -> {len(glb) / 1e6:.1f} MB; badan {sum(accessors[p["indices"]]["count"] for p in parts[False]) // 3} segitiga, pintu {sum(accessors[p["indices"]]["count"] for p in parts[True]) // 3}')
