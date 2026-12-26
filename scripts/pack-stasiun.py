# Ramping GLB hasil blender-stasiun.py: normal dibuang (cahayanya sudah dipanggang) kecuali pada ruang yang memantul (_SIFAT), uv jadi uint16, penanda daun pintu jadi int8.  python3 scripts/pack-stasiun.py masuk.glb keluar.glb
import json, struct, sys
import numpy as np
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[20 + n + 8:]; T = {5123: '<u2', 5125: '<u4', 5126: '<f4'}; W = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
def baca(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(B, T[a['componentType']], a['count'] * W[a['type']], o).reshape(a['count'], -1)
out, acc, bv = b'', [], []
def tulis(d, ct, ty, norm=False, idx=False, batas=False):
    global out; r = d
    if ty != 'SCALAR' and d.dtype.itemsize * d.shape[1] % 4: r = np.zeros((len(d), -(-d.dtype.itemsize * d.shape[1] // 4) * 4 // d.dtype.itemsize), d.dtype); r[:, :d.shape[1]] = d
    v = dict(buffer=0, byteOffset=len(out), byteLength=r.nbytes, target=34963 if idx else 34962); (v.update(byteStride=r.dtype.itemsize * r.shape[1]) if not idx else None); bv.append(v); out += r.tobytes() + b'\0' * (-r.nbytes % 4)
    a = dict(bufferView=len(bv) - 1, componentType=ct, count=len(d), type=ty); (a.update(normalized=True) if norm else None); (a.update(min=d.min(0).tolist(), max=d.max(0).tolist()) if batas else None); acc.append(a); return len(acc) - 1
for m in j['meshes']:
    for p in m['primitives']:
        A = p['attributes']; uv = 'TEXCOORD_0' in A; g = baca(A['_GESER']); N = dict(POSITION=tulis(baca(A['POSITION']), 5126, 'VEC3', batas=True))
        if uv: N['TEXCOORD_0'] = tulis(np.round(np.clip(baca(A['TEXCOORD_0']), 0, 1) * 65535).astype('<u2'), 5123, 'VEC2', True)
        else: N['NORMAL'] = tulis(baca(A['NORMAL']), 5126, 'VEC3')
        if '_SIFAT' in A and uv and baca(A['_SIFAT']).any(): N['_SIFAT'] = tulis(np.round(baca(A['_SIFAT']) * [255, 255, 25]).astype('u1'), 5121, 'VEC3', True); N['NORMAL'] = tulis(np.round(baca(A['NORMAL']) * 127).astype('i1'), 5120, 'VEC3', True) # pantulan, kekasaran, jenis x 25
        if np.allclose(g, np.round(g)): N['_GESER'] = tulis(np.round(g).astype('i1'), 5120, 'VEC3')
        else: N['_GESER'] = tulis(g, 5126, 'VEC3')
        i = baca(p['indices']); s = i.max() < 65536; p['indices'] = tulis(i.astype('<u2' if s else '<u4'), 5123 if s else 5125, 'SCALAR', idx=True); p['attributes'] = N
j['accessors'], j['bufferViews'], j['buffers'] = acc, bv, [dict(byteLength=len(out))]; j['extensionsUsed'] = ['KHR_mesh_quantization']; j['extensionsRequired'] = ['KHR_mesh_quantization']
J = json.dumps(j, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4); open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J) + len(out)) + struct.pack('<I4s', len(J), b'JSON') + J + struct.pack('<I4s', len(out), b'BIN\0') + out)
