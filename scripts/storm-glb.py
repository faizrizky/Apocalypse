"""Model ekstrak gim (DAE + tekstur PNG) -> GLB: rangka ikut, tanpa animasi (gerakannya dibuat kode).
  python3 scripts/storm-glb.py biju "<folder Naruto Bijuu Mode>"
  python3 scripts/storm-glb.py kurama-biju "<folder Kurama Biju Mode>"      (butuh Pillow). Sesudahnya: python3 scripts/mobile-glb.py"""
import io, json, struct, sys
import xml.etree.ElementTree as ET
from array import array
from pathlib import Path
from PIL import Image, ImageChops

NAME, SRC = sys.argv[1], Path(sys.argv[2]); OUT = Path(__file__).parent.parent / 'assets' / f'{NAME}.glb'
DAE, TEXTURE = {'biju': ('Naruto.dae', 'Textures/T_Chr0121_%s.png'), 'kurama-biju': ('Kurama.dae', 'textures/T_Chr2121_%s.png')}[NAME]
NS = '{http://www.collada.org/2005/11/COLLADASchema}'
root = ET.parse(SRC / DAE).getroot()
floats = lambda e: [float(x) for x in e.text.split()]
ids = {e.get('id'): e for e in root.iter() if e.get('id')}
ref = lambda s: ids[s.lstrip('#')]
source = lambda s: floats(ref(s).find(NS + 'float_array'))

# (warna, emisi, normal, orm, warna pengali emisi). Kulit menyala keemasan seperti di anime. None = potongan yang tidak dipakai (senjata, bayangan mata)
CLOTH = ('cloth_C', 'cloth_e', 'cloth_N', 'cloth_ORM', (255, 255, 255))
SKIN = ('skin_C', 'skin_E', 'skin_N', 'skin_ORM', (255, 190, 70))
HAIR = ('hair_C', 'hair_E', 'hair_N', 'hair_ORM', (255, 255, 255))
# Kurama: lapisan bulu memakai UV badan/ekornya sendiri, jadi warnanya dari body_C/tail_C dan helai bulunya dari peta M (dipotong per piksel);
# fur_C hanya helai untuk garis-garis hitam (fur_black) dan jumbai pipi (fur_face). (warna atau RGB polos, peta helai, normal, orm)
KURAMA = {'fur_body': ('body_C', 'body_M', 'body_N', None), 'fur_tail': ('tail_C', 'tail_M', 'tail_N', None), 'fur_black': ((20, 13, 8), 'fur_C', 'fur_N', None), 'fur_face': ((214, 160, 62), 'fur_C', 'fur_N', None), '_body': ('body_C', None, 'body_N', 'body_ORM'), '_tail': ('tail_C', None, 'tail_N', 'tail_ORM')}
def material(name):
    if NAME == 'kurama-biju': key = next(k for k in KURAMA if k in name); return key.strip('_'), KURAMA[key]
    for key, m in [('Cloth', CLOTH), ('Skin', SKIN), ('oral', SKIN), ('hair', HAIR), ('eyeball', ('eye_C', 'eye_E', None, None, (255, 255, 255))), ('eyelens', ('eyelight_C', 'eyelight_C', None, None, (255, 255, 255))), ('ball', ('weapon_C', None, 'weapon_N', 'weapon_ORM', None)), ('hatigane', ('hatigane_C', 'hatigane_E', 'hatigane_N', 'hatigane_ORM', (255, 255, 255)))]:
        if key in name: return key if key != 'oral' else 'Skin', m
    return None, None

gltf = dict(asset={'version': '2.0', 'generator': 'storm-glb.py'}, scene=0, scenes=[{'nodes': [0]}], nodes=[], meshes=[], materials=[], textures=[], images=[], samplers=[{}], accessors=[], bufferViews=[], skins=[])
body = b''
def view(data):
    global body
    gltf['bufferViews'].append({'buffer': 0, 'byteOffset': len(body), 'byteLength': len(data)}); body += data + b'\0' * (-len(data) % 4)
    return len(gltf['bufferViews']) - 1
def accessor(values, code, comp, kind, n, **extra):
    a = {'bufferView': view(array(code, values).tobytes()), 'componentType': comp, 'count': len(values) // n, 'type': kind, **extra}
    gltf['accessors'].append(a); return len(gltf['accessors']) - 1
def texture(img):
    b = io.BytesIO(); img.save(b, 'WEBP', quality=88)
    gltf['images'].append({'bufferView': view(b.getvalue()), 'mimeType': 'image/webp'}); gltf['textures'].append({'source': len(gltf['images']) - 1, 'sampler': 0})
    return {'index': len(gltf['textures']) - 1}
def load(name):
    im = Image.open(SRC / (TEXTURE % name)).convert('RGB'); im.thumbnail((1024, 1024), Image.LANCZOS); return im

# bola mata asli cekung dan irisnya duduk di pojok dalam, di balik kelopak (di gimnya diatur shader mata): dicembungkan dan dipusatkan di bukaan kelopak
EYES = {'eyeball': 0, 'eyelens': 0.002}
def eye(p, front):
    side = 1 if p[0] > 0 else -1; dx, dz = p[0] - side * 0.066, p[2] - 3.876; n = [dx, -0.09, dz]; size = sum(x * x for x in n) ** 0.5
    return [side * 0.095 + dx, -0.151 - front + 0.5 * (-0.064 - p[1]), 3.843 + dz], [x / size for x in n]

made = {}
def material_index(key, spec):
    if key in made: return made[key]
    if NAME == 'kurama-biju':
        c, strands, n, orm = spec; img = load(c) if isinstance(c, str) else Image.new('RGB', (1024, 1024), c)
        if strands: img = Image.merge('RGBA', (*img.split(), load(strands).convert('L').resize(img.size)))
        t = texture(img); m = {'name': key, 'doubleSided': bool(strands), 'pbrMetallicRoughness': {'baseColorTexture': t, 'metallicFactor': 0, 'roughnessFactor': 1}, 'emissiveTexture': t, 'emissiveFactor': [1, 1, 1]}
        if strands: m.update(alphaMode='MASK', alphaCutoff=0.32)
        if n: r, g, b = load(n).split(); m['normalTexture'] = texture(Image.merge('RGB', (r, ImageChops.invert(g), b)))
        if orm: o = texture(load(orm)); m['pbrMetallicRoughness']['metallicRoughnessTexture'] = o; m['occlusionTexture'] = o
        gltf['materials'].append(m); made[key] = len(gltf['materials']) - 1; return made[key]
    c, e, n, orm, tint = spec; color = load(c)
    if key == 'eyelens': # kilau mata: hanya titik terangnya yang tampak, sisanya tembus pandang
        gltf['materials'].append({'name': key, 'doubleSided': True, 'alphaMode': 'BLEND', 'emissiveFactor': [1, 1, 1], 'pbrMetallicRoughness': {'baseColorTexture': texture(Image.merge('RGBA', (*Image.new('RGB', color.size, 'white').split(), color.convert('L')))), 'metallicFactor': 0, 'roughnessFactor': 1}})
        made[key] = len(gltf['materials']) - 1; return made[key]
    m = {'name': key, 'doubleSided': key in ('Cloth', 'hair', 'eyeball'), 'pbrMetallicRoughness': {'baseColorTexture': texture(color), 'metallicFactor': 0, 'roughnessFactor': 1 if orm else 0.4}}
    if e: m.update(emissiveTexture=texture(ImageChops.multiply(ImageChops.multiply(color, load(e).resize(color.size)), Image.new('RGB', color.size, tint))), emissiveFactor=[1, 1, 1])
    if n: r, g, b = load(n).split(); m['normalTexture'] = texture(Image.merge('RGB', (r, ImageChops.invert(g), b))) # normal gaya DirectX -> OpenGL
    if orm: t = texture(load(orm)); m['pbrMetallicRoughness']['metallicRoughnessTexture'] = t; m['occlusionTexture'] = t
    gltf['materials'].append(m); made[key] = len(gltf['materials']) - 1; return made[key]

# simpul: akar memutar Z-atas ke Y-atas, lalu Armature dan tulangnya apa adanya
node_of = {}
def add(e):
    m = floats(e.find(NS + 'matrix')); i = len(gltf['nodes']); node = {'name': e.get('name'), 'matrix': [m[r * 4 + c] for c in range(4) for r in range(4)]}
    gltf['nodes'].append(node); node_of[e.get('name')] = i
    kids = [add(c) for c in e.findall(NS + 'node') if c.get('type') == 'JOINT' and not c.get('name').startswith(('UTILITY', 'THROW'))]
    if kids: node['children'] = kids
    return i
gltf['nodes'].append({'name': NAME, 'rotation': [-0.5 ** 0.5, 0, 0, 0.5 ** 0.5]})
gltf['nodes'][0]['children'] = [add(next(n for n in root.iter(NS + 'node') if n.get('name') == 'Armature'))]

parts, inverse, joints = {}, {}, []
for ctrl in root.iter(NS + 'controller'):
    skin = ctrl.find(NS + 'skin'); mesh = ref(skin.get('source')).find(NS + 'mesh'); shape = floats(skin.find(NS + 'bind_shape_matrix'))
    inp = {i.get('semantic'): i.get('source') for i in skin.find(NS + 'joints')}
    names = ref(inp['JOINT']).find(NS + 'Name_array').text.split(); inv = source(inp['INV_BIND_MATRIX'])
    for i, n in enumerate(names):
        if n not in inverse: inverse[n] = inv[i * 16:i * 16 + 16]; joints.append(n)
    vw = skin.find(NS + 'vertex_weights'); weights = source([i.get('source') for i in vw.findall(NS + 'input') if i.get('semantic') == 'WEIGHT'][0])
    flat, at, influence = [int(x) for x in vw.find(NS + 'v').text.split()], 0, []
    for c in map(int, vw.find(NS + 'vcount').text.split()):
        w = sorted(((weights[flat[at + k * 2 + 1]], joints.index(names[flat[at + k * 2]])) for k in range(c)), reverse=True)[:4]; at += c * 2
        total = sum(x for x, _ in w) or 1; w = [(x / total, j) for x, j in w] + [(0, 0)] * (4 - len(w)); influence.append(w)
    pos = source(mesh.find(f'{NS}vertices/{NS}input').get('source'))
    for poly in mesh.findall(NS + 'polylist'):
        key, spec = material(poly.get('material'))
        if not spec: continue
        inputs = {i.get('semantic'): (int(i.get('offset')), i.get('source')) for i in poly.findall(NS + 'input')}; stride = max(o for o, _ in inputs.values()) + 1
        nor, uv, idx = source(inputs['NORMAL'][1]), source(inputs['TEXCOORD'][1]), [int(x) for x in poly.find(NS + 'p').text.split()]
        part = parts.setdefault(key, {'spec': spec, 'P': [], 'N': [], 'T': [], 'J': [], 'W': [], 'I': [], 'seen': {}})
        world = lambda v: [sum(shape[r * 4 + c] * pos[v * 3 + c] for c in range(3)) for r in range(3)]
        # kulit punya pelat gelap yang menutup lubang mata tepat di depan bola mata (yang cekung ke dalam): dibuang, kalau tidak matanya hitam
        plate = lambda c: key == 'Skin' and all(0.03 < abs(x) < 0.16 and -0.15 < y < -0.1 and 3.79 < z < 3.9 for x, y, z in c)
        idx = [x for t in range(0, len(idx), stride * 3) if not plate([world(idx[t + q * stride]) for q in range(3)]) for x in idx[t:t + stride * 3]]
        for k in range(0, len(idx), stride):
            v, n, t = idx[k], idx[k + inputs['NORMAL'][0]], idx[k + inputs['TEXCOORD'][0]]; id = (ctrl.get('id'), v, *(round(x, 2) for x in nor[n * 3:n * 3 + 3]), *(round(x, 5) for x in uv[t * 2:t * 2 + 2]))  # indeks normal unik per sudut: digabung menurut nilainya
            if id not in part['seen']:
                part['seen'][id] = len(part['P']) // 3; p = pos[v * 3:v * 3 + 3]
                at3, nrm = [sum(shape[r * 4 + c] * p[c] for c in range(3)) + shape[r * 4 + 3] for r in range(3)], nor[n * 3:n * 3 + 3]
                if key in EYES: at3, nrm = eye(at3, EYES[key])
                part['P'] += at3; part['N'] += nrm; part['T'] += [uv[t * 2], 1 - uv[t * 2 + 1]]
                part['J'] += [j for _, j in influence[v]]; part['W'] += [w for w, _ in influence[v]]
            part['I'].append(part['seen'][id])

gltf['skins'].append({'joints': [node_of[n] for n in joints], 'inverseBindMatrices': accessor([inverse[n][r * 4 + c] for n in joints for c in range(4) for r in range(4)], 'f', 5126, 'MAT4', 16)})
for key, q in parts.items():
    P = q['P']; lo, hi = [min(P[k::3]) for k in range(3)], [max(P[k::3]) for k in range(3)]
    attributes = {'POSITION': accessor(P, 'f', 5126, 'VEC3', 3, min=lo, max=hi), 'NORMAL': accessor(q['N'], 'f', 5126, 'VEC3', 3), 'TEXCOORD_0': accessor(q['T'], 'f', 5126, 'VEC2', 2), 'JOINTS_0': accessor(q['J'], 'H', 5123, 'VEC4', 4), 'WEIGHTS_0': accessor(q['W'], 'f', 5126, 'VEC4', 4)}
    gltf['meshes'].append({'name': key, 'primitives': [{'attributes': attributes, 'indices': accessor(q['I'], 'H' if len(P) // 3 < 65536 else 'I', 5123 if len(P) // 3 < 65536 else 5125, 'SCALAR', 1), 'material': material_index(key, q['spec'])}]})
    gltf['nodes'].append({'name': key, 'mesh': len(gltf['meshes']) - 1, 'skin': 0}); gltf['nodes'][0]['children'].append(len(gltf['nodes']) - 1)
    print(key, len(P) // 3, 'titik', len(q['I']) // 3, 'segitiga', [round(x, 2) for x in lo + hi])

gltf['buffers'] = [{'byteLength': len(body)}]
head = json.dumps(gltf, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
OUT.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(head) + len(body)) + struct.pack('<II', len(head), 0x4E4F534A) + head + struct.pack('<II', len(body), 0x004E4942) + body)
print(OUT.name, round(OUT.stat().st_size / 1e6, 1), 'MB,', len(joints), 'tulang')
