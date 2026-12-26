# Daftar gedung layanan umum (polisi, rumah sakit, pemadam, SD, SMP, SMA, kampus, mal): cocokkan data mentah OSM (Overpass) dengan nomor gedung di city.json -> assets/city/umum.json.gz
# pakai: python3 -I scripts/osm-umum.py <hasil overpass.json> <keluaran.json.gz>
# Isi: { g: [[gedung, nama, jenis, utama (1 = muka kompleks), lantai menurut OSM, nomor kompleks]], lap: [[x, z, arah panjang, setengah panjang, setengah lebar, jenis]] lapangan olahraga di halaman sekolah dan kampus (meter dunia) }
import sys, json, gzip, re, os, collections, math
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'city'); C = json.load(gzip.open(P + '/city.json.gz')); B = C['b']; T = C['types']; CX, CZ = -1717.75, 104.75
W = lambda la, lo: (1225.25 + (lo - 106.82305) * 110670, 1151.25 + (-6.19497 - la) * 110574)
ring = lambda i: [(B['c'][k] / 4 - CX, B['c'][k + 1] / 4 - CZ) for k in range(B['o'][i], B['o'][i + 1], 2)]
def dalam(p, x, z):
    c = False; j = len(p) - 1
    for i in range(len(p)):
        if (p[i][1] > z) != (p[j][1] > z) and x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]: c = not c
        j = i
    return c
luas = lambda p: abs(sum(p[k - 1][0] * p[k][1] - p[k][0] * p[k - 1][1] for k in range(len(p)))) / 2
N = len(B['h']); pusat = []; kisi = collections.defaultdict(list)
for i in range(N): r = ring(i); x = sum(p[0] for p in r) / len(r); z = sum(p[1] for p in r) / len(r); pusat.append((x, z)); kisi[int(x // 100), int(z // 100)].append(i)
dekat = lambda x, z, r=1: (i for a in range(-r, r + 1) for b in range(-r, r + 1) for i in kisi.get((int(x // 100) + a, int(z // 100) + b), ()))
NEGARA = {n[0] for n in json.load(gzip.open(P + '/negara.json.gz'))}
SEKOLAH = [('sma', r'\bSM[AKU](N|S|K|LB)?\b|SMEA|\bSTM\b|\bMAN?\b|aliyah|kejuruan|menengah atas|menengah umum|menengah ilmu|high school|kanisius|analis kesehatan'), ('smp', r'\bSM?L?TP\b|\bSMP(N|K|LB|IT)?\b|\bMTsN?\b|tsanawiyah|menengah pertama'), ('sd', r'\bSD(N|S|K|IT|LB|I)?\b|\bMIN?\b|ibtida|sekolah dasar|\bSLB'), ('tk', r'\bTK\b|\bPAUD\b|\bKB\b|kindergarten|preschool|playgroup|kelompok bermain|taman kanak|\bRA\b')]
BUKAN = re.compile(r'^halte |kursus|course|taekwon|music|studio|ILP|language|sakamoto|kumon|bimbel|bimbingan|english|physiotherapy|main entrance|side entrance|pintu masuk|pos satpam|parkir|kantin|mushol|masjid|toilet|lapangan|kapel|gereja|\\bBRI\\b|\\bBNI\\b|baznas|bank dki|koperasi|rumah duka|biara|asrama|apart|tower [A-Z]|office tower|erasmus|heaven|pasar jaya. pd|litbang', re.I)
def jenis(n, t):
    a = t.get('amenity'); b = t.get('building')
    if a == 'fire_station' or b == 'fire_station' or re.search(r'pemadam|damkar|balakar', n, re.I): return 'damkar'
    if a == 'police' or b == 'police' or re.search(r'\bpolsek\b|\bpolsub|\bpos pol|polres', n, re.I): return 'polisi'
    if t.get('shop') == 'mall' or b == 'mall': return 'mal'
    if a == 'hospital' or b == 'hospital': return 'rs'
    if a == 'clinic' or b == 'clinic': return 'puskesmas' if re.search('puskesmas', n, re.I) else 'klinik'
    if a in ('university', 'college') or b in ('university', 'college'): return 'kampus'
    if a == 'kindergarten' or b == 'kindergarten': return 'tk'
    if a == 'school' or b == 'school': return next((j for j, r in SEKOLAH if re.search(r, n, re.I)), 'sekolah')
hasil = {}; komp = 0; tanpa = []; LUASAN = []; nama = dict(map(tuple, C['names']))
def taruh(i, n, j, utama, lt, bobot, k):
    if i in NEGARA or B['h'][i] < 1 or BUKAN.search(nama.get(i, '')) or T[B['t'][i]] in ('mosque', 'church', 'parking', 'roof', 'apartments'): return
    a = hasil.get(i)
    if a is None or bobot > a[5]: hasil[i] = [n or (a[0] if a else ''), j, utama, lt or (a[3] if a else 0), k, bobot]
    elif n and not a[0]: a[0] = n
for e in json.load(open(sys.argv[1]))['elements']:
    t = e.get('tags', {}); n = (t.get('name') or t.get('official_name') or t.get('operator') or '').strip(); j = jenis(n, t)
    if not j or BUKAN.search(n) or t.get('highway') or t.get('railway'): continue
    lt = re.sub(r'\D.*', '', t.get('building:levels', '')); lt = int(lt) if lt else 0; komp += 1; bg = t.get('building')
    G = e.get('geometry') or next((m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')), None)
    if G:
        p = [W(q['lat'], q['lon']) for q in G]; p = p[:-1] if len(p) > 3 and p[0] == p[-1] else p; x = sum(a[0] for a in p) / len(p); z = sum(a[1] for a in p) / len(p)
        if bg:
            c = [i for i in dekat(x, z) if abs(pusat[i][0] - x) + abs(pusat[i][1] - z) < 5]
            if c: taruh(min(c, key=lambda i: abs(pusat[i][0] - x) + abs(pusat[i][1] - z)), n, j, 1, lt, 4 if n else 2, komp); continue
        if luas(p) < 200000:
            if j in ('sd', 'smp', 'sma', 'sekolah', 'kampus'): LUASAN.append((p, j))
            c = [i for i in dekat(x, z, 4) if dalam(p, *pusat[i]) and B['h'][i] > 2 and luas(ring(i)) > 60 and not BUKAN.search(nama.get(i, '')) and T[B['t'][i]] not in ('mosque', 'church', 'parking', 'roof')]; c.sort(key=lambda i: -luas(ring(i)) * B['h'][i] ** .5)
            for q, i in enumerate(c[:40]): taruh(i, n if q == 0 else '', j, int(q == 0), 0, 3 if q == 0 else 1, komp)
            if c: continue
        if n: tanpa.append((j, n))
    elif 'lat' in e:
        x, z = W(e['lat'], e['lon']); c = [i for i in dekat(x, z) if B['h'][i] > 2 and dalam(ring(i), x, z)] or sorted((i for i in dekat(x, z) if B['h'][i] > 2 and luas(ring(i)) > 40 and math.dist(pusat[i], (x, z)) < 28), key=lambda i: math.dist(pusat[i], (x, z)))[:1]
        if c and (j not in ('klinik', 'tk') or T[B['t'][c[0]]] in ('clinic', 'kindergarten', 'school')): taruh(c[0], n, j, 1, lt, 2.5 if n else 1.5, komp)
        elif n: tanpa.append((j, n))
for i in range(N): # gedung yang di OSM hanya bertanda jenis bangunan
    t = T[B['t'][i]]
    if i not in hasil and t in ('school', 'hospital', 'university', 'college', 'police', 'fire_station', 'kindergarten', 'clinic') and B['h'][i] > 2 and not BUKAN.search(nama.get(i, '')): komp += 1; j = jenis(nama.get(i, ''), {'building': t}); taruh(i, nama.get(i, ''), j, int(i in nama), 0, 1, komp)
L = [[i, n or nama.get(i, ''), j, u, lt, k] for i, (n, j, u, lt, k, _) in sorted(hasil.items())]
# lapangan: persegi terbesar di halaman yang bebas bangunan dan jalan
R = C['r']; jl = collections.defaultdict(list)
for k in range(len(R['k'])):
    if R['k'][k] > 6 or R['y'][k]: continue
    q = [(R['c'][o] / 4 - CX, R['c'][o + 1] / 4 - CZ) for o in range(R['o'][k], R['o'][k + 1], 2)]
    for a, b in zip(q, q[1:]):
        n = max(1, int(math.dist(a, b) / 5))
        for t in range(n + 1): x = a[0] + (b[0] - a[0]) * t / n; z = a[1] + (b[1] - a[1]) * t / n; jl[int(x // 20), int(z // 20)].append((x, z, R['w'][k] / 2 + 1.5))
pgr = collections.defaultdict(list); Q = C['bar'] # pagar dan tembok OSM, titik tiap meter
for k in range(len(Q['k'])):
    q = [(Q['c'][o] / 4 - CX, Q['c'][o + 1] / 4 - CZ) for o in range(Q['o'][k], Q['o'][k + 1], 2)]
    for a, b in zip(q, q[1:]):
        n = max(1, int(math.dist(a, b)))
        for t in range(n + 1): x = a[0] + (b[0] - a[0]) * t / n; z = a[1] + (b[1] - a[1]) * t / n; pgr[int(x // 20), int(z // 20)].append((x, z))
def cari(pj): # dijalankan paralel, satu halaman per tugas
    p, j = pj; xs = [q[0] for q in p]; zs = [q[1] for q in p]; cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
    if luas(p) < 500: return None
    SEK = [ring(i) for i in dekat(cx, cz, 3) if B['h'][i] > .4]; SEK = [(min(q[0] for q in r), max(q[0] for q in r), min(q[1] for q in r), max(q[1] for q in r), r) for r in SEK]
    TB = [q for a in range(int(min(xs) // 20), int(max(xs) // 20) + 1) for b in range(int(min(zs) // 20), int(max(zs) // 20) + 1) for q in pgr.get((a, b), ())]
    def bebas(x, z):
        if not dalam(p, x, z): return False
        if any(math.dist((x, z), q[:2]) < q[2] for a in (-1, 0, 1) for b in (-1, 0, 1) for q in jl.get((int(x // 20) + a, int(z // 20) + b), ())): return False
        return not any(x0 <= x <= x1 and z0 <= z <= z1 and dalam(r, x, z) for x0, x1, z0, z1, r in SEK)
    e = max(zip(p, p[1:] + p[:1]), key=lambda q: math.dist(*q)); a0 = math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]); best = None
    for hl, hw in ((14, 7.5), (12, 6.5), (9, 5), (7.5, 4.2)): # basket penuh, basket kecil, futsal mini, voli
        for a in (a0, a0 + math.pi / 2):
            u = (math.cos(a), math.sin(a)); v = (-u[1], u[0]); x = min(xs)
            while x < max(xs):
                z = min(zs)
                while z < max(zs):
                    d = math.dist((x, z), (cx, cz))
                    if (not best or d < best[0]) and all(bebas(x + u[0] * s * (hl + 1) + v[0] * t * (hw + 1), z + u[1] * s * (hl + 1) + v[1] * t * (hw + 1)) for s in (0, 1, -1, .5, -.5) for t in (0, 1, -1)) and not any(abs((q[0] - x) * u[0] + (q[1] - z) * u[1]) < hl + 1 and abs((q[0] - x) * v[0] + (q[1] - z) * v[1]) < hw + 1 for r in [TB] + [r for *_, r in SEK] for q in r): best = (d, x, z, a, hl, hw)
                    z += 3
                x += 3
        if best: return [round(best[1], 2), round(best[2], 2), round(best[3], 4), best[4], best[5], j]
LAP = []
if __name__ == '__main__':
    from multiprocessing import get_context
    with get_context('fork').Pool(6) as pool:
        for l in pool.imap(cari, LUASAN, 4):
            if l and all(math.dist(l[:2], m[:2]) > l[3] + m[3] for m in LAP): LAP.append(l)
json.dump({'g': L, 'lap': LAP}, gzip.open(sys.argv[2], 'wt', compresslevel=9), ensure_ascii=False, separators=(',', ':'))
print(len(L), 'gedung;', collections.Counter(l[2] for l in L)); print('bernama', collections.Counter(l[2] for l in L if l[1])); print('tanpa denah', len(tanpa), '; lapangan', len(LAP), collections.Counter(l[3] for l in LAP))
