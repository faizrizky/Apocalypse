# Titik reklame untuk kota/reklame.js: gabungan pengumuman resmi Pemprov DKI (2025, 2026) dan katalog publik vendor (epb.co.id, firstboard.com, ivi.co.id).
# Hanya fakta yang dipakai: koordinat, ukuran, bentuk. pakai: python3 -I scripts/reklame-titik.py titik.jsonl assets/city/reklame.json
import json, math, re, sys
SRC, OUT = sys.argv[1:3]
S, N, W, E = -6.24, -6.12913, 106.79, 106.834
def ukuran(r): # -> (lebar, tinggi, videotron) dalam meter
    t = r['ukuran'] + ' ' + r['judul']; led = bool(re.search(r'videotron|\bled\b', t, re.I)); H = re.search(r'([\d.,]+)\s*m\s*\(H\)\s*x\s*([\d.,]+)\s*m\s*\(W\)', t); f = lambda s: float(s.replace(',', '.').strip('.'))
    if H: h, w = f(H[1]), f(H[2])
    else:
        m = re.search(r'([\d.,]+)\s*x\s*([\d.,]+)', t)
        if not m: j = jenis(r); return (12, 2, led) if j in ('jpo', 'layang') else (2, 4, True) if j == 'pilar' else None if not re.search('vertical|horizontal', t, re.I) else ((5, 10, led) if re.search('vertical', t, re.I) else (8, 4, led)) # ukuran lazim bila halamannya tidak menyebut
        w, h = sorted((f(m[1]), f(m[2]))) if re.search('vertical', t, re.I) else sorted((f(m[1]), f(m[2])), reverse=True)
    if re.search('vertical', t, re.I) and w > h: w, h = h, w # sebagian halaman menukar H dan W
    return (w, h, led)
def jenis(r): t = r['judul'].lower(); return 'jpo' if re.search(r'\bjpo\b|penyeberangan', t) else 'pilar' if re.search('understation|pillar|pilar', t) else 'layang' if re.search(r'(?<!depan )fly ?over|\bfo\b', t) else 'bawah' if 'underpass' in t else 'papan'
def jumlah(r): m = re.match(r'(\d+) (?:panel|sided)', r['judul'].lower()); return int(m[1]) if m and jenis(r) == 'pilar' else 1
L = []
for r in map(json.loads, open(SRC)):
    if not r['lat'] or not (S <= r['lat'] <= N and W <= r['lon'] <= E): continue
    u = ukuran(r)
    if not u or not (.5 <= u[0] <= 95 and .5 <= u[1] <= 50): continue
    L.append([r['lat'], r['lon'], *u, jenis(r), 2 if re.search(r'\b2 sisi|two side|2 muka', (r['ukuran'] + r['judul']).lower()) else 1, bool(re.search(r'\d', r['ukuran'])), jumlah(r)])
semua = len(L)
# satu papan sering dijual beberapa vendor: titik dalam 14 m dengan bentuk sama dianggap papan yang sama, yang punya ukuran pasti didahulukan
L.sort(key=lambda q: not q[7]); jadi = []; jarak = lambda a, b: math.hypot((a[0] - b[0]) * 110574, (a[1] - b[1]) * 110670)
for q in L:
    if not any(jarak(q, p) < 14 and (q[2] > q[3]) == (p[2] > p[3]) and q[5] == p[5] for p in jadi): jadi.append(q)
# titik resmi: (lat, lon, lebar, tinggi, videotron, jenis, sisi, jumlah, jari-jari lengkung)
RESMI = [(-6.16687, 106.79048, 12, 1.5, 0, 'jpo', 2), (-6.1661505, 106.797638, 12, 1.5, 0, 'jpo', 2), (-6.150276, 106.794267, 10, 1.5, 0, 'jpo', 2), (-6.135335, 106.82952, 14, 1.5, 0, 'jpo', 2), (-6.136004, 106.826472, 14, 1.5, 0, 'jpo', 2),
    (-6.22315, 106.79005, 12, 2, 0, 'layang', 2), (-6.20402, 106.8005, 6, 2, 0, 'layang', 1), (-6.20316, 106.82295, 16, 2.5, 0, 'bawah', 1), (-6.203011, 106.822338, 16, 2.5, 0, 'bawah', 1), (-6.187474, 106.815506, 14, 2, 0, 'bawah', 2), (-6.187934, 106.815438, 14, 2, 0, 'bawah', 2),
    (-6.20501151, 106.80106742, 1.6, 3.2, 1, 'papan', 2), (-6.231685, 106.81015, 1.6, .8, 1, 'papan', 2), (-6.18275, 106.832083, 3, 4, 1, 'papan', 1), (-6.1932, 106.8226, 10, 20, 1, 'papan', 1), (-6.19429, 106.82237, 18, 12, 1, 'papan', 1, 1, 13), (-6.1954, 106.8223, 18, 10, 1, 'papan', 1), (-6.1941, 106.82282, 93, 2.4, 1, 'papan', 1), # The Thamrin, The Curved, Grand Indonesia, The Ribbon
    (-6.2235, 106.8262, 2, 4.2, 1, 'pilar', 2, 16), (-6.2164, 106.8186, 2, 4.2, 1, 'pilar', 2, 10)] # dua terakhir: pilar JLNT Casablanca P50-P57 dan P13-P17, letaknya perkiraan karena pengumumannya hanya menyebut nomor pilar
for r in RESMI:
    for p in [p for p in jadi if jarak(r, p) < 14 and (r[2] > r[3]) == (p[2] > p[3])]: jadi.remove(p)
    jadi.append([*r[:7], True, *(r[7:] or (1,))])
J = ['papan', 'jpo', 'layang', 'bawah', 'pilar']; json.dump([[round(a, 6), round(o, 6), w, h, int(v), J.index(j), s, *n] for a, o, w, h, v, j, s, _, *n in jadi], open(OUT, 'w'), separators=(',', ':'))
import collections
print(semua, 'entri di dalam peta ->', len(jadi), 'papan;', collections.Counter(q[5] for q in jadi), 'videotron', sum(1 for q in jadi if q[4]), 'tanpa ukuran pasti', sum(1 for q in jadi if not q[7]))
print(collections.Counter((q[2], q[3]) for q in jadi).most_common(24))
