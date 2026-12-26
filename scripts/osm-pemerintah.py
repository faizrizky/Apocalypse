# Daftar gedung pemerintahan: cocokkan data mentah OSM (Overpass) dengan nomor gedung di city.json -> assets/city/negara.json.gz
# pakai: python3 scripts/osm-pemerintah.py <folder osm mentah>
import sys, json, gzip, re, os, collections
OSM = sys.argv[1]; P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'city'); C = json.load(gzip.open(P + '/city.json.gz')); B = C['b']; CX, CZ = -1717.75, 104.75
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
for i in range(N):
    r = ring(i); x = sum(p[0] for p in r) / len(r); z = sum(p[1] for p in r) / len(r); pusat.append((x, z)); kisi[int(x // 100), int(z // 100)].append(i)
dekat = lambda x, z, r=1: (i for a in range(-r, r + 1) for b in range(-r, r + 1) for i in kisi.get((int(x // 100) + a, int(z // 100) + b), ()))
BUANG = re.compile(r'\b(R[TW]\.?\s?\d|RT|RW|Warga|Paguyuban|Karang Taruna|PKK|Posyandu|SD|SDN|SMP|SMPN|SMA|SMAN|SMK|SMKN|MTs|MAN|TK|PAUD|Sekolah|Puskesmas|Rumah Sakit|RSUD|Masjid|Mushola|Musholla|Gereja|Parkir|Halte|Stasiun|Pasar|Apartemen|Apartment|Mess|Kost|Hotel|Resto|Warung|ATM|PLN|Pertamina|Pegadaian|Pos Jaga|Lapangan|Taman|Yayasan|Toilet|Gardu|Makam|Universitas|Mandiri|BRI|BNI|BCA|OK! Bank|Indosat|Telkom|Indonesia Power|KAI|ICON|Pemasaran|Wisma Bakrie|Tour|Pelayanan Air|Uni-Eropa)\b|embassy|kedutaan|konsulat|kedubes|residence|kantor pos|estate|PT\.? ', re.I)
JENIS = [('istana', r'istana (merdeka|negara|wakil)|sekretariat (negara|presiden|kabinet|militer)|setneg|kantor staf'), ('kementerian', r'kement|kemen(ko|ko |pora|kes|kum|dik|aker|perin|dag|sos|hub|ag|lu|han)|direktorat jend|ditjen|dirjen|inspektorat|menteri|sapta pesona|manggala|\bgedung [a-f]\b kemen|vokasi'), ('hukum', r'mahkamah|pengadilan|kejaksaan|komisi yudisial|komisi pemberantasan|\bkpk\b|ombudsman|bnn|lembaga pemasyarakatan|rutan'), ('dewan', r'nusantara [iv]+|\bdprd?\b|\bmpr\b|\bdpd\b|dewan perwakilan'), ('tni', r'\btni\b|mabes(ad|al|au)?\b|kodam|kodim|koramil|korem|kostrad|kopassus|marinir|angkatan (darat|laut|udara)|puspom|pomdam|denpom|paspampres|markas besar tni|lemhan|ketahanan nasional'), ('polri', r'polri|polda|polres|polsek|polsub|polisi|brimob|kepolisian|bareskrim|korlantas|lantas'), ('pajak', r'pajak|\bkpp\b|kppp|\bdjp\b|bea (dan )?cukai|perbendaharaan|kekayaan negara|kpknl|kppn|uppp?d'), ('pemda', r'dinas|balai ?kota|wali ?kota|gubernur|kecamatan|camat|kelurahan|lurah|suku dinas|sudin|provinsi dki|dki jakarta|kantor urusan agama|\bkua\b|bapenda|satpol|pemadam|damkar|jakarta pusat|jakarta barat|jakarta selatan|disparekraf'), ('lembaga', r'badan|lembaga|komisi|dewan|arsip|perpustakaan nasional|lipi|lan\b|bappenas|bank indonesia|bpk|bpkp|bps|bmkg|lapan|bpjs|ombudsman|imigrasi|bulog|balai|pusat|kantor')]
jenis = lambda n, t: next((j for j, r in JENIS if re.search(r, n, re.I)), 'polri' if t.get('amenity') == 'police' else 'kementerian' if t.get('government') == 'ministry' else 'lembaga')
hasil = {}; lewat = 0
def taruh(i, n, j, utama, lt, bobot):
    a = hasil.get(i)
    if a is None or bobot > a[4]: hasil[i] = [n, j, utama, lt, bobot]
    elif lt and not a[3]: a[3] = lt
sudah = set()
for f in ['bld', 'u_bld', 'poi', 'misc', 'u_misc', 'tempat']:
    for e in json.load(open(f'{OSM}/{f}.json'))['elements']:
        if (e['type'], e['id']) in sudah: continue
        t = e.get('tags', {}); n = (t.get('name') or t.get('official_name') or t.get('operator') or '').strip(); bg = t.get('building'); g = t.get('office') == 'government' or bg in ('government_office', 'government', 'subdistrict_office', 'police', 'courthouse') or t.get('government') or t.get('amenity') in ('townhall', 'courthouse', 'police') or t.get('landuse') == 'military' or t.get('military')
        k = re.search(r'\b(kementerian|kementrian|kemenko|mahkamah|kejaksaan|istana (merdeka|negara|wakil)|sekretariat negara|dinas|kelurahan|kecamatan|polsek|polda|polres|mabes|kodim|koramil|direktorat jend|ditjen|badan p|komisi p|lembaga (administrasi|ilmu)|gedung nusantara|perpustakaan nasional|bank indonesia)', n, re.I)
        if not (g or (k and (bg or t.get('office') or t.get('amenity') or t.get('landuse')))): continue
        if BUANG.search(n) or t.get('office') in ('company', 'estate_agent', 'telecommunication', 'diplomatic', 'association', 'insurance') or bg in ('community_group_office', 'post_office', 'house', 'mosque', 'residential', 'apartments', 'garage', 'parking', 'transportation', 'commercial', 'retail') or t.get('amenity') in ('bank', 'embassy', 'place_of_worship', 'parking', 'atm'): lewat += 1; continue
        if t.get('diplomatic') or t.get('embassy'): continue
        sudah.add((e['type'], e['id'])); lt = re.sub(r'\D.*', '', t.get('building:levels', '')); lt = int(lt) if lt else 0; G = e.get('geometry') or next((m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer' and m.get('geometry')), None)
        if not G: continue # titik tanpa denah: kantor di dalam gedung lain, gedungnya tidak diubah
        p = [W(q['lat'], q['lon']) for q in G]; p = p[:-1] if len(p) > 3 and p[0] == p[-1] else p; x = sum(a[0] for a in p) / len(p); z = sum(a[1] for a in p) / len(p); j = jenis(n, t)
        if bg:
            c = [i for i in dekat(x, z) if abs(pusat[i][0] - x) + abs(pusat[i][1] - z) < 5]
            if c: taruh(min(c, key=lambda i: abs(pusat[i][0] - x) + abs(pusat[i][1] - z)), n, j, 1, lt, 3 if n else 1)
        elif luas(p) < 260000:
            c = [i for i in dekat(x, z, 4) if dalam(p, *pusat[i]) and B['h'][i] > 2]; c.sort(key=lambda i: -luas(ring(i)) * B['h'][i])
            for q, i in enumerate(c[:40]):
                if luas(ring(i)) > 60: taruh(i, n if q == 0 else '', j, int(q == 0), 0, 2 if q == 0 else .5)
nama = dict(map(tuple, C['names'])); L = []
for i, (n, j, u, lt, _) in sorted(hasil.items()):
    if BUANG.search(nama.get(i, '')): continue
    L.append([i, n or nama.get(i, ''), j, u, lt])
json.dump(L, gzip.open(P + '/negara.json.gz', 'wt', compresslevel=9), ensure_ascii=False, separators=(',', ':'))
print(len(L), 'gedung,', sum(1 for l in L if l[1]), 'bernama;', collections.Counter(l[2] for l in L), 'dilewati', lewat)
