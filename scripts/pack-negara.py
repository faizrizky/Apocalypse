# Menggabungkan hasil scripts/blender-negara.py (satu GLB per gedung) menjadi assets/city/negara.bin.gz: semua gedung negara sekali unduh, satu bahan untuk semuanya (nomor bahan ikut di tiap titik).
# <python Blender> scripts/pack-negara.py <folder GLB berisi daftar.json> [umum]       (perlu numpy); umum: hasil scripts/blender-umum.py -> assets/city/umum.bin.gz
# Isi: uint32 panjang kepala | kepala JSON | int16 x,y,z,bahan (5 mm) | int8 nx,ny,nz + uint8 AO | uint16 indeks. Kepala: { b: [bahan], g: [{ i: gedung OSM, n: nama, l: gedung lain yang digantikan, c: pusat, r, h, v: titik, m: indeks, d: indeks rincian dekat }], tinggi: { gedung lain: tingginya }, sisa: [[gedung, nama, jenis, utama]] gedung pemerintah yang memakai dinding kota }
import gzip, json, os, re, struct, sys
import numpy as np
A = sys.argv[1]; NAMA = sys.argv[2] if len(sys.argv) > 2 else 'negara'; UM = NAMA == 'umum'; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); C = json.load(gzip.open(f'{R}/assets/city/city.json.gz')); B = C['b']; TIPE = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; BANYAK = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def glb(f):
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[28 + n:]
    def ambil(i): a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(TIPE[a['componentType']]); k = BANYAK[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); assert v.get('byteStride', t.itemsize * k) == t.itemsize * k; x = np.frombuffer(b, t, a['count'] * k, o).reshape(-1, k); return x / np.iinfo(t).max if a.get('normalized') else x
    for q in j['nodes']:
        if 'mesh' in q: p = j['meshes'][q['mesh']]['primitives'][0]; a = p['attributes']; yield q['name'].split('.')[0].split('__')[1], ambil(a['POSITION']), ambil(a['NORMAL']), ambil(a['COLOR_0'])[:, 0], ambil(p['indices'])[:, 0]
pusat = lambda i: np.array([B['c'][B['o'][i]:B['o'][i + 1]:2], B['c'][B['o'][i] + 1:B['o'][i + 1]:2]]).T / 4
def di(P, q): # titik q di dalam denah P
    x, y = q; a, b = P, np.roll(P, -1, 0); k = (a[:, 1] > y) != (b[:, 1] > y); return int(np.sum(x < (b[k, 0] - a[k, 0]) * (y - a[k, 1]) / (b[k, 1] - a[k, 1]) + a[k, 0])) % 2 == 1
D = json.load(open(f'{A}/daftar.json')); JNS = {d[0]: d[3] for d in D if len(d) > 3}; D = [d[:3] for d in D if os.path.exists(f'{A}/n{d[0]}.glb')]; AR = {int(q[1]): [round(float(q[2]), 3), round(-float(q[3]), 3)] for q in (l.split() for l in open(f'{A}/muka.txt'))} if UM else {}; bahan = []; G = []; V, N, I = [], [], []; nv = ni = 0; milik = {i for i, _, _ in D} | {x for _, _, l in D for x in l}
tengah = np.array([pusat(i).mean(0) for i in range(len(B['h']))]); tinggi = {} if UM else {23: 16, 94592: 0, 94118: 0} # 23: podium Bank Indonesia yang di OSM setinggi menaranya; dua lainnya inti menara Dinas Pendidikan dan kanopi KPK, sudah ada di modelnya
for i, nama, lain in D:
    P = pusat(i); c = P.mean(0); bag = {0: [], 1: []}; mulai = nv; dasar = 0; r = h = 0
    isi = list(glb(f'{A}/n{i}.glb')); sk = 200 if max(abs(b[1]).max() for b in isi) < 163 else 100 # titik per meter; gedung yang sangat lebar disimpan per sentimeter
    for nm, p, n, ao, ix in isi:
        rinci = bool(re.search(r'_d(_h)?$', nm)); m = re.sub(r'(_d|_h)+$', '', nm); bahan.append(m) if m not in bahan else 0; q = np.round(p * sk); assert abs(q).max() < 32767, (i, nama)
        V.append(np.column_stack([q, np.full(len(q), bahan.index(m))]).astype('<i2')); N.append(np.column_stack([np.round(n * 127).astype(np.int8).view(np.uint8), np.round(ao * 255).astype(np.uint8)])); bag[rinci].append(ix.astype(np.uint32) + dasar); dasar += len(q); r = max(r, np.hypot(p[:, 0], p[:, 2]).max()); h = max(h, p[:, 1].max() if not rinci else 0)
    assert dasar < 65536, (nama, dasar); u = [np.concatenate(bag[k]) if bag[k] else np.zeros(0, np.uint32) for k in (0, 1)]; I += u; nv += dasar
    G.append({'i': i, 'n': nama, 'l': lain, 'c': [round(float(x), 2) for x in c], 'r': round(float(r), 1), 'h': round(float(h), 1), 'v': [mulai, dasar], 'm': [ni, len(u[0])], 'd': [ni + len(u[0]), len(u[1])], **({'j': JNS[i], 'a': AR[i]} if UM else {}), **({'s': sk} if sk != 200 else {})}); ni += len(u[0]) + len(u[1])
    for j in np.nonzero(np.hypot(*(tengah - c).T) < r + 60)[0]: # gedung OSM lain yang bertumpuk dengan model ini
        if j not in milik and j not in tinggi and B['h'][j] > 1 and (di(P, tengah[j]) or di(pusat(j), c)): print('tumpuk', i, nama, '<-', j, 'h', B['h'][j], 'milik', B['h'][i])
US = json.load(gzip.open(f'{R}/assets/city/umum.json.gz')) if UM else None; sisa = [[n[0], n[1], n[2], n[3]] for n in US['g'] if n[0] not in milik and n[1] and n[3] and B['h'][n[0]] > 2.4] if UM else [n[:4] for n in json.load(gzip.open(f'{R}/assets/city/negara.json.gz')) if n[0] not in milik]
if UM: # tabel bahan sendiri per jenis gedung (paling banyak 64: jatah uniform ponsel); warna yang paling mirip digabung
    KEL = {'sd': 0, 'smp': 0, 'sma': 0, 'sekolah': 0, 'polisi': 1, 'damkar': 1, 'rs': 2, 'kampus': 3, 'mal': 4}; VA = np.concatenate(V); hx = lambda n: np.array([int(n[2:][q:q + 2], 16) for q in (0, 2, 4)], float); cat = lambda n: bool(re.match(r'[cgl]_[0-9a-f]{6}$', n)); TB = []
    for t in range(5):
        jml = np.zeros(len(bahan), int); GR = [g for g in G if KEL[g['j']] == t]
        for g in GR: jml += np.bincount(VA[g['v'][0]:sum(g['v']), 3], minlength=len(bahan))
        ke = np.arange(len(bahan)); ada = [int(q) for q in np.nonzero(jml)[0]]
        while len(ada) > 64: d, a, b = min((np.abs(hx(bahan[a]) - hx(bahan[b])).sum(), a, b) for a in ada for b in ada if a < b and bahan[a][0] == bahan[b][0] and cat(bahan[a]) and cat(bahan[b])); a, b = (a, b) if jml[a] >= jml[b] else (b, a); jml[a] += jml[b]; ke[ke == b] = a; ada.remove(b)
        baru = np.zeros(len(bahan), int); baru[ada] = np.arange(len(ada)); TB.append([bahan[q] for q in ada]); print('tabel', t, len(ada), 'bahan')
        for g in GR: q = slice(g['v'][0], sum(g['v'])); VA[q, 3] = baru[ke[VA[q, 3]]]; g['t'] = t
    # titik kembar disatukan, diurutkan menurut pemakaian, lalu disimpan sebagai selisih per saluran dan dipisah bita rendah/tinggi: jauh lebih padat di gzip
    NA = np.concatenate(N); IA = np.concatenate(I).astype(np.int64); V, N, I, nv = [], [], [], 0
    for g in G:
        v0, vn = g['v']; ix = IA[g['m'][0]:g['d'][0] + g['d'][1]]; r = np.column_stack([VA[v0:v0 + vn], NA[v0:v0 + vn]]).astype(np.int32); u, inv = np.unique(r, axis=0, return_inverse=True); ix = inv.ravel()[ix]; _, awal = np.unique(ix, return_index=True); urut = np.unique(ix)[np.argsort(awal)]; ke = np.zeros(len(u), int); ke[urut] = np.arange(len(urut)); r = u[urut]
        g['v'] = [nv, len(r)]; nv += len(r); V.append(np.diff(r[:, :4], axis=0, prepend=0).astype('<i2')); N.append(np.diff(r[:, 4:], axis=0, prepend=0).astype(np.uint8)); I.append(np.diff(ke[ix], prepend=0).astype('<i2'))
    bahan = TB; pisah = lambda a: a.view(np.uint8).reshape(-1, 2).T.tobytes()
    V = [np.frombuffer(b''.join(pisah(np.concatenate(V)[:, q].copy()) for q in range(4)), np.uint8)]; N = [np.frombuffer(np.concatenate(N).T.tobytes(), np.uint8)]; I = [np.frombuffer(pisah(np.concatenate(I)), np.uint8)]
k = json.dumps({**({'p': 1} if UM else {}), 'b': bahan, 'g': G, 'tinggi': tinggi, 'sisa': sisa, **({'lap': US['lap']} if UM else {})}, separators=(',', ':'), ensure_ascii=False).encode(); k += b' ' * (-len(k) % 4); I = np.concatenate(I).astype(np.uint8 if UM else '<u2')
with open(f'{R}/assets/city/{NAMA}.bin.gz', 'wb') as f: f.write(gzip.compress(struct.pack('<I', len(k)) + k + np.concatenate(V).tobytes() + np.concatenate(N).tobytes() + I.tobytes(), 9, mtime=0))
print('gedung', len(G), 'titik', nv, 'segitiga', ni // 3, 'bahan', sum(map(len, bahan)) if UM else len(bahan), 'MB', round(os.path.getsize(f'{R}/assets/city/{NAMA}.bin.gz') / 1e6, 2))
