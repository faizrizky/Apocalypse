# Jalan besar yang di data OSM tercatat setinggi tanah padahal memotong rel: dijadikan jembatan (ANGKAT) atau diberi palang (PALANG). Aman dijalankan berulang.
# python -I scripts/silang-rel.py assets/city/city.json.gz assets/city/kereta.json.gz   lalu jalankan ulang scripts/trotoar.py
import gzip, json, math, sys
C, R = sys.argv[1:3]; d, k = json.load(gzip.open(C)), json.load(gzip.open(R)); r, S = d['r'], 4  # 4 satuan data per meter
# nama, titik potong dengan rel, arah jalan, setengah bagian datar, panjang turunan ke belakang dan ke depan, tinggi geladak; letaknya mengikuti tanjakan di Street View (hanya dilihat)
ANGKAT = [('Jalan Jenderal Sudirman', (-517, 2065), (-.217, .976), 15, (118, 82), 6.6)]
PALANG = [(-2408, -5701), (-2263, -5741), (-1985, -5813), (-1722, -5881), (408, -5721)]
if not d.get('angkat'):
    garis = [[(r['c'][q], r['c'][q + 1]) for q in range(r['o'][i], r['o'][i + 1], 2)] for i in range(len(r['k']))]; d['angkat'] = []
    for nama, (px, pz), (dx, dz), datar, (blk, dpn), H in ANGKAT:
        l = math.hypot(dx, dz); dx, dz = dx / l, dz / l; t = lambda p: (p[0] / S - px) * dx + (p[1] / S - pz) * dz; g = lambda p: abs((p[0] / S - px) * dz - (p[1] / S - pz) * dx); a, b = -datar - blk, datar + dpn; kena = []
        for i in range(len(garis)):
            G = garis[i]
            if not (r['k'][i] == 8 or d['street'][r['n'][i]] == nama) or r['y'][i] or not any(a < t(p) < b and g(p) < 45 for p in G) or not all(g(p) < 45 for p in G if a < t(p) < b): continue
            if abs(t(G[-1]) - t(G[0])) < .8 * sum(math.dist(p, q) for p, q in zip(G, G[1:])) / S * .5: continue  # hanya yang searah
            potong = []  # belah di ujung tanjakan supaya ruas panjang tidak ikut dianggap jalan layang
            for j in range(len(G) - 1):
                u, v = t(G[j]), t(G[j + 1]); potong.append((*G[j], 1) if j and min(abs(u - a), abs(u - b)) <= 2 else tuple(G[j]))
                for e in sorted((a, b), reverse=u > v):
                    if min(u, v) + 2 < e < max(u, v) - 2: f = (e - u) / (v - u); potong.append((round(G[j][0] + (G[j + 1][0] - G[j][0]) * f), round(G[j][1] + (G[j + 1][1] - G[j][1]) * f), 1))
            potong.append(G[-1]); bagian, kini = [], []
            for p in potong:
                kini.append(p[:2])
                if len(p) == 3: bagian.append(kini); kini = [p[:2]]
            bagian.append(kini); garis[i] = bagian[0]; ids = [i]
            for B in bagian[1:]:
                ids.append(len(garis)); garis.append(B)
                for f in ('k', 'w', 'y', 'ln', 'ow', 'n'): r[f].append(r[f][i])
            for n in ids:
                m = t(garis[n][len(garis[n]) // 2 - 1]) / 2 + t(garis[n][len(garis[n]) // 2]) / 2
                if a - 1 < m < b + 1: r['y'][n] = 1; kena.append(n)
        d['angkat'].append([px * S, pz * S, dx, dz, datar, blk, dpn, H, kena]); print(nama, kena)
    r['c'], r['o'] = [], [0]
    for G in garis:
        for p in G: r['c'] += p
        r['o'].append(len(r['c']))
    json.dump(d, gzip.open(C, 'wt', 9, encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
for p in PALANG:
    if all(math.dist(p, q[:2]) > 25 for q in k['cross']): k['cross'].append(list(p)); print('palang', p)
json.dump(k, gzip.open(R, 'wt', 9, encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
