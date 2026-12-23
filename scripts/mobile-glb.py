"""Versi ringan model untuk HP: tekstur dikecilkan dan jadi WebP, geometri dan animasi tidak disentuh.
Tekstur asli Thor makan ~840 MB memori GPU dan truk ~570 MB; tab HP mati di beberapa ratus MB ("Aw, Snap!").
Jalankan ulang tiap kali salah satu model ini diganti: python3 scripts/mobile-glb.py (butuh Pillow)"""
import io, json, struct
from pathlib import Path
from PIL import Image

ASSETS = Path(__file__).parent.parent / 'assets'
COLOR, OTHER = {'thor': 1024, 'zeus': 1024}, 512  # sisi terpanjang tekstur warna, dan tekstur lain (normal, kekasaran, dll.)

def pad(b, fill): return b + fill * (-len(b) % 4)

def convert(name):
    raw = (ASSETS / f'{name}.glb').read_bytes()
    n = struct.unpack_from('<I', raw, 12)[0]
    doc, data = json.loads(raw[20:20 + n]), raw[28 + n:]
    source = lambda i: doc['textures'][i].get('source', doc['textures'][i].get('extensions', {}).get('EXT_texture_webp', {}).get('source'))
    color = {source(t['index']) for m in doc['materials'] if (t := m.get('pbrMetallicRoughness', {}).get('baseColorTexture'))}
    images, pixels = {}, 0
    for i, im in enumerate(doc['images']):
        v = doc['bufferViews'][im['bufferView']]
        pic = Image.open(io.BytesIO(data[v.get('byteOffset', 0):][:v['byteLength']]))
        pic = pic.convert('RGBA' if 'A' in pic.getbands() or 'transparency' in pic.info else 'RGB')
        size = COLOR.get(name, OTHER) if i in color else OTHER
        pic.thumbnail((size, size), Image.LANCZOS)
        out = io.BytesIO(); pic.save(out, 'WEBP', quality=85, exact=True)
        images[im['bufferView']] = out.getvalue(); im['mimeType'] = 'image/webp'
        pixels += pic.width * pic.height
    body = b''
    for i, v in enumerate(doc['bufferViews']):
        chunk = images.get(i) or data[v.get('byteOffset', 0):][:v['byteLength']]
        v['byteOffset'], v['byteLength'] = len(body), len(chunk)
        body += pad(chunk, b'\0')
    doc['buffers'] = [{'byteLength': len(body)}]
    head = pad(json.dumps(doc, separators=(',', ':')).encode(), b' ')
    glb = struct.pack('<III', 0x46546C67, 2, 28 + len(head) + len(body)) + struct.pack('<II', len(head), 0x4E4F534A) + head + struct.pack('<II', len(body), 0x004E4942) + body
    (ASSETS / 'mobile').mkdir(exist_ok=True)
    (ASSETS / 'mobile' / f'{name}.glb').write_bytes(glb)
    print(f'{name}: {len(raw) / 1e6:.1f} -> {len(glb) / 1e6:.1f} MB, tekstur {pixels * 4 * 4 / 3 / 1e6:.0f} MB di GPU')

for name in ['ural', 'drone', 'zeus', 'gipsy', 'goku', 'thor', 'ironman', 'buddha', 'biju', 'kurama-biju', 'an26']: convert(name)
