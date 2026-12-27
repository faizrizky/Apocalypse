# Melengkapi hasil panggangan Blender supaya komponennya sama dengan bahan Poly Haven/ambientCG: arah permukaan (normal), kekasaran, dan AO. Disimpan jadi satu gambar <nama>_n.webp: RG normal, B kasar, A AO.
# 1) AO dari bentuk aslinya:  Blender -b --factory-startup -P scripts/lengkapi-pbr.py -- <folder kerja> [nama ...]
# 2) normal dan kasar dari warnanya (yang sudah punya _n hanya ditambah AO), lalu simpan:  python3 scripts/lengkapi-pbr.py <folder kerja>   (perlu numpy, PIL)
import sys, gzip, json, struct, os, time
import numpy as np
ASET = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'city')
# gambar: (glb, bentuk yang memakainya, jarak AO meter, kuat relief, kasar gelap dan terang)
DAFTAR = {
  'stasiun/peron': ('stasiun/peron', ['peron'], 1.2, 1.1, .5, .3), 'stasiun/inti': ('stasiun/inti', ['inti'], 1.2, 1.1, .5, .3), 'stasiun/ujung': ('stasiun/ujung', ['ujung'], 1.2, 1.1, .5, .3), 'stasiun/terowongan': ('stasiun/terowongan', ['terowongan'], 1.5, 2, .95, .8),
  'stasiun/gerbang': ('stasiun/gerbang', ['gerbang'], .8, 1.3, .7, .42), 'stasiun/gerbang_datar': ('stasiun/gerbang_datar', ['gerbang_datar'], .8, 1.3, .7, .42), 'bangunan/hiasan': ('bangunan/hiasan', ['hiasan'], .4, 1.6, .85, .55),
  **{f'stasiun/{k}_{p}': ('stasiun/stasiun', [f'{k}_{p}'], .5, 1, .6, .35) for k in ('krl', 'mrt', 'lrt') for p in ('tengah', 'ujung')},
  **{f'kereta/{k}': ('kereta/kereta', [f'{k}_tengah', f'{k}_ujung', f'{k}_panto'], .5, 0, 0, 0) for k in ('krl', 'mrt', 'lrt')},
  'bangunan/spbu': ('bangunan/spbu', ['spbu'], .8, 0, 0, 0), 'bangunan/spbu_lantai': ('bangunan/spbu', ['spbu_lantai'], .8, 0, 0, 0), 'bangunan/spbu_kantor': ('bangunan/spbu', ['spbu_kantor'], .8, 0, 0, 0),
  'bangunan/portal': ('bangunan/pintu', ['portal', 'portal_putar'], .5, 0, 0, 0), 'bangunan/muka': ('bangunan/pintu', ['muka'], .5, 0, 0, 0), 'bangunan/teras': ('bangunan/pintu', ['teras'], .5, 0, 0, 0) }
UKUR = {'stasiun/ujung': 2048, 'stasiun/peron': 1536, 'stasiun/inti': 1536}
DAUN = ['bugenvil_daun', 'palm_daun', 'pisang_daun'] # kartu daun: tulang dan lekuk helai dari gambarnya
TIPE = {5120: ('i1', 127), 5121: ('u1', 255), 5122: ('i2', 32767), 5123: ('u2', 65535), 5125: ('u4', 1), 5126: ('f4', 1)}

def glb(f):
    d = gzip.open(os.path.join(ASET, f + '.glb.gz')).read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); biner = d[28 + n:]; out = {}
    def ambil(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t, bagi = TIPE[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; L = v.get('byteStride') or np.dtype(t).itemsize * k; at = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        q = np.ndarray((a['count'], k), t, biner, at, (L, np.dtype(t).itemsize)); return np.array(q, np.float64) / bagi if a.get('normalized') else np.array(q)
    for q in j['nodes']:
        if 'mesh' in q:
            p = j['meshes'][q['mesh']]['primitives'][0]; A = p['attributes']
            if 'TEXCOORD_0' in A: out[q['name']] = (ambil(A['POSITION']), ambil(A['TEXCOORD_0']), ambil(p['indices']).ravel().reshape(-1, 3))
    return out

try: import bpy
except ImportError: bpy = None
if bpy:
    K = sys.argv[sys.argv.index('--') + 1:]; OUT, pilih = K[0], K[1:]; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 64; S.render.bake.margin = 8; S.render.bake.use_clear = False; S.world = bpy.data.worlds.new('w')
    try: P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'METAL'; P.get_devices(); [setattr(q, 'use', True) for q in P.devices]; S.cycles.device = 'GPU'
    except Exception as e: print('CPU', e)
    G = {}
    for nama, (f, bagian, jarak, *_) in DAFTAR.items():
        if pilih and nama not in pilih: continue
        t0 = time.time(); G.setdefault(f, None); G[f] = G[f] or glb(f); w, h = (UKUR.get(nama, 512 if nama.startswith('stasiun/') and 'gerbang' not in nama else 1024),) * 2
        im = bpy.data.images.new(nama, w, h, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.zeros(w * h * 4, np.float32)); m = bpy.data.materials.new(nama); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
        for s in (s for s in bagian if s in G[f]):
            V, uv, I = G[f][s]; me = bpy.data.meshes.new(s); me.from_pydata([(x, -z, y) for x, y, z in V.tolist()], [], I.tolist()); L = me.uv_layers.new(name='u'); v = uv[I.ravel()].astype(np.float32).copy(); v[:, 1] = 1 - v[:, 1]; L.data.foreach_set('uv', v.ravel()) if len(me.loops) == len(v) else print('SISI HILANG', s)
            me.materials.append(m); o = bpy.data.objects.new(s, me); S.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); S.world.light_settings.distance = jarak; bpy.ops.object.bake(type='AO'); bpy.data.objects.remove(o)
        a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1]; np.save(f"{OUT}/{nama.replace('/', '-')}.npy", np.where(a[..., 3] > 0, a[..., 0], 1).astype(np.float32)); print('AO', nama, w, 'rata2', round(float(a[..., 0][a[..., 3] > 0].mean()), 3), round(time.time() - t0), 'dtk', flush=True)
else:
    from PIL import Image
    OUT = sys.argv[1]; 
    def kabur(a, r): # rata-rata kotak dua kali
        for ax in (0, 1, 0, 1): b = np.pad(a.astype(np.float64), [(r + 1, r) if k == ax else (0, 0) for k in (0, 1)], 'edge').cumsum(ax); a = (np.take(b, range(2 * r + 1, b.shape[ax]), ax) - np.take(b, range(b.shape[ax] - 2 * r - 1), ax)) / (2 * r + 1)
        return a.astype(np.float32)
    def relief(rgb, kuat, gelap, terang): # tinggi = terang gambar tanpa cahaya besarnya; gelap = celah, nat, dan noda
        L = rgb.astype(np.float32).mean(2) / 255; w = L.shape[1]; h = np.tanh((L - kabur(L, max(3, w // 90))) * 6) / 6; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * kuat * 4; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * kuat * 4; q = np.sqrt(gx * gx + gy * gy + 1)
        s = np.clip((L - .15) / .6, 0, 1); return np.stack([-gx / q * .5 + .5, -gy / q * .5 + .5, np.clip(gelap + (terang - gelap) * s - h * .8, .06, 1)], 2)
    simpan = lambda n, A, mode: (Image.fromarray(np.clip(np.rint(A * 255), 0, 255).astype(np.uint8), mode).save(os.path.join(ASET, n + '_n.webp'), quality=88, method=6, exact=True, alpha_quality=80), print(n, A.shape, os.path.getsize(os.path.join(ASET, n + '_n.webp')) // 1024, 'KB'))
    for nama, (_, _, _, kuat, gelap, terang) in DAFTAR.items():
        p = f"{OUT}/{nama.replace('/', '-')}.npy"
        if not os.path.exists(p): continue
        ao = np.load(p)
        if kuat: im = Image.open(os.path.join(ASET, nama + '.webp')).convert('RGB').resize(ao.shape[::-1], Image.LANCZOS); N = relief(np.asarray(im), kuat, gelap, terang)
        else: N = np.asarray(Image.open(os.path.join(ASET, nama + '_n.webp')).convert('RGB')).astype(np.float32) / 255; ao = np.asarray(Image.fromarray(ao).resize(N.shape[1::-1], Image.BILINEAR))
        simpan(nama, np.dstack([N, np.clip(ao, .08, 1)]), 'RGBA')
    for d in DAUN:
        im = Image.open(os.path.join(ASET, 'pohon', d + '.webp')).convert('RGBA'); A = np.asarray(im); a = A[..., 3:4] / 255.; rgb = A[..., :3] * a + (1 - a) * (A[..., :3] * a).sum((0, 1)) / a.sum(); simpan('pohon/' + d, relief(rgb, 1.6, .8, .55), 'RGB')
