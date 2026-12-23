"""Iron Man: tulang jari (3 ruas x 5, modelnya tanpa bobot jari) dan tekstur zirah baru dari tekstur aslinya.
  python3 scripts/ironman-glb.py <glb asli> assets/ironman.glb     (butuh Pillow; aslinya: git show 959e8ec:assets/ironman.glb)
Tekstur: warna 2048 (merah logam, emas, baja; bayangan lukisannya diratakan), kekasaran/logam/AO baru, normal diperhalus dan ditambah alur panel, pernis (clearcoat)."""
import io, json, multiprocessing, random, struct, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

raw = open(sys.argv[1], 'rb').read(); n = struct.unpack_from('<I', raw, 12)[0]; doc, data = json.loads(raw[20:20 + n]), raw[28 + n:]
chunks = [data[v.get('byteOffset', 0):][:v['byteLength']] for v in doc['bufferViews']]
def read(i):
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; f = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; t = {5126: 'f', 5123: 'H', 5125: 'I'}[a['componentType']]
    size = struct.calcsize(t) * f; step = v.get('byteStride') or size
    return [struct.unpack_from(f'<{f}{t}', chunks[a['bufferView']], a.get('byteOffset', 0) + k * step) for k in range(a['count'])]
ease = lambda x, a, b: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (x - a) / (b - a))))

# ---- tulang jari. Kerangka tangan kiri: a sepanjang jari, z melintang (jempol di +), n ke punggung tangan; tangan kanan cerminannya ----
FINGERS = {  # [a, z] pangkal, ruas 2, ruas 3
    'Index': [(.178, .082), (.223, .099), (.255, .115)], 'Middle': [(.19, .043), (.245, .054), (.285, .065)],
    'Ring': [(.192, .004), (.235, .008), (.276, .012)], 'Pinky': [(.185, -.033), (.229, -.036), (.258, -.038)]}
TB, TT = (.100, .080, -.040), (.135, .150, -.105)  # jempol: pangkal, ujung
place = lambda a, z, n: (.63 + .7071 * (a + n), 1.17 + .7071 * (n - a), z)
depth = lambda a: -.008 - .16 * max(0, a - .19)
bones = {f + str(i + 1): place(a, z, depth(a)) for f, js in FINGERS.items() for i, (a, z) in enumerate(js)}
bones.update({f'Thumb{i + 1}': place(*(p + (q - p) * k for p, q in zip(TB, TT))) for i, k in enumerate((0, .38, .7))})
nodes, skin, attr = doc['nodes'], doc['skins'][0], doc['meshes'][0]['primitives'][0]['attributes']
name = {x['name']: i for i, x in enumerate(nodes)}; index = {}
for side, sign in (('Left', 1), ('Right', -1)):
    hand = name[f'mixamorig{side}Hand']; at = (sign * .68, 1.07, 0)
    for b, p in bones.items():
        key = f'mixamorig{side}Hand{b}'; p = (sign * p[0], *p[1:]); prev = f'{b[:-1]}{int(b[-1]) - 1}'
        if key not in name: nodes.append({'name': key}); name[key] = len(nodes) - 1; skin['joints'].append(name[key])
        parent, origin = (hand, at) if b[-1] == '1' else (name[f'mixamorig{side}Hand{prev}'], (sign * bones[prev][0], *bones[prev][1:]))
        nodes[name[key]]['translation'] = [p[i] - origin[i] for i in range(3)]
        kids = nodes[parent].setdefault('children', [])
        if name[key] not in kids: kids.append(name[key])
        index[side, b] = (skin['joints'].index(name[key]), p)
P, J, W = read(attr['POSITION']), read(attr['JOINTS_0']), read(attr['WEIGHTS_0']); ibm = read(skin['inverseBindMatrices'])
ibm = ibm[:26] + [None] * (len(skin['joints']) - 26)
for j, p in index.values(): ibm[j] = (1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, *(-c for c in p), 1)
moved = 0
for i, (x, y, z) in enumerate(P):
    side = 'Left' if x > 0 else 'Right'; hand = skin['joints'].index(name[f'mixamorig{side}Hand'])
    if not any(j == hand and w > .4 for j, w in zip(J[i], W[i])): continue
    x = abs(x); a = ((x - .63) - (y - 1.17)) * .7071; n_ = ((x - .63) + (y - 1.17)) * .7071; share = {}
    if a < .155 and (n_ < -.047 or z > .1):
        d = [q - p for p, q in zip(TB, TT)]; s = sum((c - p) * e for c, p, e in zip((a, z, n_), TB, d)) / sum(e * e for e in d)
        k1, k2, k3 = ease(s, -.05, .2), ease(s, .32, .44), ease(s, .64, .76); share = {'Thumb1': k1 - k1 * k2, 'Thumb2': k1 * k2 * (1 - k3), 'Thumb3': k1 * k2 * k3}
    elif a > .16:
        def line(js): k = 0 if a < js[1][0] else 1; (a0, z0), (a1, z1) = js[k], js[k + 1]; return z0 + (z1 - z0) * (a - a0) / (a1 - a0)
        f = min(FINGERS, key=lambda f: abs(z - line(FINGERS[f]))); js = FINGERS[f]
        k1, k2, k3 = (ease(a, q[0] - .008, q[0] + .008) for q in js); share = {f + '1': k1 * (1 - k2), f + '2': k1 * k2 * (1 - k3), f + '3': k1 * k2 * k3}
    total = sum(share.values())
    if total < .001: continue
    moved += 1; best = sorted([(hand, 1 - total)] + [(index[side, b][0], w) for b, w in share.items()], key=lambda q: -q[1])[:4]; whole = sum(w for _, w in best)
    J[i], W[i] = tuple(j for j, _ in best), tuple(w / whole for _, w in best)
for acc, fmt, rows in ((attr['JOINTS_0'], '<4H', J), (attr['WEIGHTS_0'], '<4f', W), (skin['inverseBindMatrices'], '<16f', ibm)):
    chunks[doc['accessors'][acc]['bufferView']] = b''.join(struct.pack(fmt, *r) for r in rows); doc['accessors'][acc]['count'] = len(rows)
assert moved > 1500 and all(abs(sum(w) - 1) < 1e-3 for w in W), moved

# ---- tekstur ----
N = 2048; random.seed(7)
pic = lambda i: Image.open(io.BytesIO(chunks[doc['images'][i]['bufferView']])).convert('RGB')
base = pic(0); inside = Image.merge('RGB', [base.convert('L').point(lambda v: 255 if v > 5 else 0).filter(ImageFilter.MedianFilter(5))] * 3).split()[0].resize((N, N), Image.BILINEAR)
base = base.resize((N, N), Image.LANCZOS); r, g, b = base.split(); top = ImageChops.lighter(ImageChops.lighter(r, g), b)
soft = lambda im, k: im.filter(ImageFilter.GaussianBlur(k))
wide, cover = soft(ImageChops.multiply(top, inside), 26).tobytes(), soft(inside, 26).tobytes()
grain = soft(Image.effect_noise((N // 2, N // 2), 60).resize((N, N), Image.BICUBIC), 1.2).tobytes()
cloud = Image.effect_noise((32, 32), 90).resize((N, N), Image.BICUBIC).tobytes()
scratch = Image.new('L', (N, N)); pen = ImageDraw.Draw(scratch)
for _ in range(1500): x, y, l, t = random.random() * N, random.random() * N, random.randint(6, 46), random.gauss(.6, .5); pen.line((x, y, x + l, y + l * t), fill=random.randint(40, 150))
scratch = soft(scratch, .7).tobytes()
V, IN = top.tobytes(), inside.tobytes()
groove = bytes(min(255, max(0, int((.74 - v * c / 255 / max(w, 1)) * 620))) if m > 200 else 0 for v, w, c, m in zip(V, wide, cover, IN))
steel = bytes(255 if m > 200 and 14 < v < 100 and (v - min(p, q, s)) < v * .22 else 0 for v, m, p, q, s in zip(V, IN, r.tobytes(), g.tobytes(), b.tobytes()))
steel = soft(Image.frombytes('L', (N, N), steel).filter(ImageFilter.MedianFilter(5)), 1.5); dark = steel.tobytes()
line = Image.frombytes('L', (N, N), groove); line = ImageChops.multiply(line, ImageChops.invert(steel.filter(ImageFilter.MinFilter(9)))); groove = line.tobytes()
hard = line.point(lambda v: 255 if v > 150 else 0).filter(ImageFilter.MedianFilter(5)); halo = soft(hard, 8); seam = soft(ImageChops.subtract(halo.point(lambda v: 255 if v > 14 else 0), halo.point(lambda v: 255 if v > 23 else 0)), .8); seam = ImageChops.multiply(seam, inside.filter(ImageFilter.MinFilter(9))).tobytes()
hollow = soft(line, 9).tobytes()
RED, GOLD, STEEL = (138, 6, 12), (214, 154, 78), (92, 96, 104); R_, G_, B_ = r.tobytes(), g.tobytes(), b.tobytes()
def paint(rows):
  start, stop = rows; color, orm = bytearray((stop - start) * 3), bytearray((stop - start) * 3)
  for i in range(start, stop):
    if IN[i] < 60: continue
    v, m, low = V[i], wide[i] * 255 / max(cover[i], 1), min(R_[i], G_[i], B_[i]); lit = v > 185 and low > v * .62
    ln, dk, se = groove[i] / 255, dark[i] / 255, seam[i] / 255; k = (i - start) * 3; x, y = i % N, i // N
    if lit: color[k:k + 3] = bytes((R_[i], G_[i], B_[i])); orm[k:k + 3] = bytes((255, 70, 0)); continue
    gold = ease(G_[i] / max(R_[i], 1), .45, .62) * (1 - dk) * ease(v, 30, 70); thigh = 0
    if dk > 0 and 170 < x < 376 and 1196 < y < 1546: thigh, gold, dk = dk, max(gold, dk), 0  # pelat paha hitam jadi emas seperti di filmnya
    shade = (min(1.2, max(.72, v / max(m, 1))) if dk < .5 else 1) * (max(m + (120 - m) * thigh, 20) / 96) ** .42 * (1 - .28 * se) * (.94 + .12 * cloud[i] / 255); shade = min(1.25, max(.45, shade))
    keep = 1 - .9 * ln
    for c in range(3): color[k + c] = min(255, int(((RED[c] * (1 - gold) + GOLD[c] * gold) * (1 - dk) + STEEL[c] * dk) * shade * keep))
    rough = (.3 * (1 - gold) + .24 * gold) * (1 - dk) + .4 * dk + .1 * (cloud[i] / 255 - .5) + .06 * (grain[i] / 255 - .5) + .3 * scratch[i] / 255 + .1 * se
    orm[k:k + 3] = bytes((int(255 * (1 - .65 * min(1, hollow[i] / 150))), min(255, max(30, int(255 * (rough * (1 - ln) + .8 * ln)))), int(255 * (1 - .6 * ln))))
  return bytes(color), bytes(orm)
with multiprocessing.get_context('fork').Pool(6) as pool: parts = pool.map(paint, [(N * y, N * min(N, y + 128)) for y in range(0, N, 128)])
color, orm = (b''.join(p[c] for p in parts) for c in (0, 1))
bump = soft(Image.frombytes('L', (N, N), bytes(max(0, 255 - int(g_ * .55) - int(s_ * .22)) for g_, s_ in zip(groove, seam))), 1.1).tobytes(); normal = bytearray(soft(pic(2).resize((N, N), Image.BICUBIC), .8).tobytes())
for i in range(N, N * N - N):
    dx, dy = bump[i + 1] - bump[i - 1], bump[i + N] - bump[i - N]
    if dx or dy: k = i * 3; normal[k] = min(255, max(0, normal[k] - int(dx * .8))); normal[k + 1] = min(255, max(0, normal[k + 1] + int(dy * .8)))
def bleed(buf):  # tepi pulau UV dilebarkan supaya mipmap tidak memasukkan warna hitam
    im = Image.frombytes('RGB', (N, N), bytes(buf)); out = im; keep = inside.point(lambda v: 255 if v > 200 else 0)
    for _ in range(6): out = Image.composite(im, out.filter(ImageFilter.MaxFilter(5)), keep)
    return out
def store(i, im, q): f = io.BytesIO(); im.save(f, 'WEBP', quality=q, method=4); chunks[doc['images'][i]['bufferView']] = f.getvalue(); doc['images'][i]['mimeType'] = 'image/webp'
doc['bufferViews'].append({'buffer': 0}); chunks.append(b''); doc['images'].append({'bufferView': len(chunks) - 1})
store(0, bleed(color), 90); store(1, pic(1), 95); store(2, Image.frombytes('RGB', (N, N), bytes(normal)), 92); store(3, bleed(orm), 88)
if len(sys.argv) > 3: bleed(color).save(sys.argv[3] + '-warna.png'); bleed(orm).save(sys.argv[3] + '-orm.png')
doc['textures'] = [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(4)]
m = doc['materials'][0]; m['pbrMetallicRoughness'] = {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 3}}; m['occlusionTexture'] = {'index': 3}; m['normalTexture'] = {'index': 2, 'scale': .85}
m['extensions'] = {'KHR_materials_clearcoat': {'clearcoatFactor': .7, 'clearcoatRoughnessFactor': .12}}; doc['extensionsUsed'] = ['EXT_texture_webp', 'KHR_materials_clearcoat']; doc['extensionsRequired'] = ['EXT_texture_webp']

body = b''
for v, c in zip(doc['bufferViews'], chunks): v['byteOffset'], v['byteLength'] = len(body), len(c); body += c + b'\0' * (-len(c) % 4)
doc['buffers'] = [{'byteLength': len(body)}]; head = json.dumps(doc, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(head) + len(body)) + struct.pack('<II', len(head), 0x4E4F534A) + head + struct.pack('<II', len(body), 0x004E4942) + body)
print(f'{moved} titik ikut jari; {len(raw) / 1e6:.1f} -> {(28 + len(head) + len(body)) / 1e6:.1f} MB')
