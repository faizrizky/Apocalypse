# Tambal lubang runcing di model dekat kendaraan (segitiga yang hilang saat diringankan di Blender) dengan potongan kecil LOD tengahnya yang utuh.
# python3 scripts/rapikan-kulit.py assets/city/mobil.bin.gz bus   setelah scripts/lod-mesh.mjs. Butuh numpy.
import gzip, json, struct, sys, numpy as np
F, *NAMA = sys.argv[1:]; KEMBAR = {'tunggal': 'bus'}; dt = np.dtype([('p', '<i2', 3), ('n', 'i1', 3), ('w', 'u1'), ('u', '<u2', 2)]); np.seterr(all='ignore')
def tertutup(O, D, T, N, jauh): # ada bidang yang menghadap ke asal sinar dalam jarak ini?
    ada = np.zeros(len(O), bool); lo, hi = T.min(1) - jauh, T.max(1) + jauh; kotak = np.unique(np.floor(O / .25).astype(int), axis=0, return_inverse=True)[1].ravel(); urut = np.argsort(kotak, kind='stable')
    for i in np.split(urut, np.flatnonzero(np.diff(kotak[urut])) + 1): # per kotak 25 cm, hanya bidang di sekitarnya
        j = ((lo < O[i].max(0)) & (hi > O[i].min(0))).all(1); t, a, e1, e2 = N[j], T[j, 0], T[j, 1] - T[j, 0], T[j, 2] - T[j, 0]
        if len(a): o, d = O[i, None], D[i, None]; p = np.cross(d, e2[None]); det = (p * e1).sum(-1); q = o - a; u = (q * p).sum(-1) / det; c = np.cross(q, e1[None]); v = (d * c).sum(-1) / det; k = (c * e2).sum(-1) / det; ada[i] = ((np.abs(det) > 1e-12) & (u >= -1e-3) & (v >= -1e-3) & (u + v <= 1.001) & (k > 0) & (k < jauh) & ((t[None] * d).sum(-1) < 0)).any(1)
    return ada
def segitiga(V, I, s): T = (V['p'] / s)[I]; N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); A = np.linalg.norm(N, axis=1); return T, N / np.maximum(A, 1e-12)[:, None], A / 2
def tambal(V, I, V1, I1, s, s1, sisi=.08):
    T, N, A = segitiga(V, I, s); b = (V['w'][I].max(1) == 0) & (A > 1e-7); T1 = np.concatenate([(V1['p'] / s1)[I1], V1['n'][I1] / 127, V1['u'][I1] / 65535], 2)[V1['w'][I1].max(1) == 0] # titik: letak, normal, uv
    while (p := np.linalg.norm(T1[:, [1, 2, 0], :3] - T1[:, :, :3], axis=2)).max() > sisi: # belah sisi terpanjang sampai semua potongan kecil
        m = p.max(1) > sisi; k = p[m].argmax(1); i = np.arange(m.sum()); q = T1[m]; a, c, d = q[i, k], q[i, (k + 1) % 3], q[i, (k + 2) % 3]; t = (a + c) / 2; T1 = np.concatenate([T1[~m], np.stack([a, t, d], 1), np.stack([t, c, d], 1)])
    P = T1[..., :3]; N1 = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); L = np.linalg.norm(N1, axis=1); T1, P, N1 = T1[L > 1e-9], P[L > 1e-9], (N1 / L[:, None])[L > 1e-9]
    C = P.mean(1); z = np.abs(P[..., 2]).max(); pusat = C * [0, 0, 1]; pusat[:, 1] = 1.6; pusat[:, 2] = pusat[:, 2].clip(1 - z, z - 1); kulit = ((C - pusat) * N1).sum(1) > .35 * np.linalg.norm(C - pusat, axis=1); kulit &= N1[:, 1] > -.5; T1, P, N1 = T1[kulit], P[kulit], N1[kulit] # hanya kulit yang menghadap ke luar, bukan lapisan dalam atau kolong
    bolong = np.zeros(len(P), bool)
    for w in ((1, 1, 1), (8, 1, 1), (1, 8, 1), (1, 1, 8)): C = np.einsum('i,kij->kj', np.array(w) / sum(w), P); bolong |= ~tertutup(C + .06 * N1, -N1, T[b], N[b], .2)
    C = P.mean(1); bolong &= ~tertutup(C + .01 * N1, N1, T[b], -N[b], .4) & ~tertutup(C + .01 * N1, N1, T[b], N[b], .4) # yang tertutup kulit lain di depannya tidak perlu
    T1, N1 = T1[bolong], N1[bolong]; W = np.zeros(len(T1) * 3, dt); Q = T1.reshape(-1, 8); W['p'] = np.round((Q[:, :3] - .006 * np.repeat(N1, 3, 0)) * s); W['n'] = np.round(Q[:, 3:6] / np.linalg.norm(Q[:, 3:6], axis=1)[:, None] * 127); W['u'] = np.round(Q[:, 6:] * 65535)
    U, ix = np.unique(W, return_inverse=True); print('potongan', len(T1), 'luas', round(float((np.linalg.norm(np.cross(T1[:, 1, :3] - T1[:, 0, :3], T1[:, 2, :3] - T1[:, 0, :3]), axis=1) / 2).sum()), 3), 'm2'); return np.concatenate([V, U]), np.concatenate([I, len(V) + ix.reshape(-1, 3)])
r = gzip.open(F).read(); n = struct.unpack('<I', r[:4])[0]; H = json.loads(r[4:4 + n]); isi = r[4 + n:]; B = bytearray()
for nama, h in H.items():
    if nama in KEMBAR: continue
    D = [(np.frombuffer(isi, dt, l['v'][1], l['v'][0]), np.frombuffer(isi, '<u2', l['i'][1], l['i'][0]).reshape(-1, 3)) for l in h['lod']]
    if nama in NAMA: print(nama); D[0] = tambal(*D[0], *D[1], h['lod'][0]['s'], h['lod'][1]['s']); assert len(D[0][0]) < 65536
    for l, (V, I) in zip(h['lod'], D):
        for key, x, c in (('v', V.tobytes(), len(V)), ('i', I.astype('<u2').tobytes(), I.size)): B += bytes(-len(B) % 4); l[key] = [len(B), c]; B += x
for a, b in KEMBAR.items(): H[a] = H[b]
j = json.dumps(H).encode(); j += b' ' * (-len(j) % 4); open(F, 'wb').write(gzip.compress(struct.pack('<I', len(j)) + j + bytes(B), 9))
